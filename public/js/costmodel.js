/* ============================================================
   CarPrices.ae — shared cost-of-ownership model (illustrative)
   All figures are rough UAE placeholders for design preview.

   Concept used across the whole app:
   - "True monthly cost"  = cash that leaves your account each month
                            = Loan EMI + Fuel/Charging + Insurance
                              + Salik + Reg/Service
   - Depreciation is shown SEPARATELY as the invisible wealth loss.
   - "Net cost over N yrs" = all cash paid (incl down) minus resale value.
   ============================================================ */
(function () {
  'use strict';

  var RATES = {
    salikGate: 4, commuteDays: 26,
    petrol: 2.99, elec: 0.30, regPerYear: 420,
  };

  var PT = {
    ice:    { l100: 9.8, kwh100: 0,    servYear: 2600, insMul: 1.00, retY1: 0.80, retAnn: 0.885, label: 'Petrol' },
    hybrid: { l100: 5.0, kwh100: 0,    servYear: 2050, insMul: 1.02, retY1: 0.82, retAnn: 0.895, label: 'Hybrid' },
    ev:     { l100: 0,   kwh100: 17.5, servYear: 1050, insMul: 1.12, retY1: 0.74, retAnn: 0.865, label: 'Electric' },
  };

  function emi(principal, apr, months) {
    if (principal <= 0 || months <= 0) return 0;
    var r = apr / 100 / 12;
    if (r === 0) return principal / months;
    return principal * r / (1 - Math.pow(1 + r, -months));
  }
  function retention(p, years) {
    if (years <= 0) return 1;
    return p.retY1 * Math.pow(p.retAnn, Math.max(0, years - 1));
  }

  /* inputs: {sticker, powertrain, dailyKm, salikGates, insRate, downPct, termYears, apr, ownYears} */
  window.computeCost = function (inp) {
    var p = PT[inp.powertrain] || PT.ice;
    var ownY = inp.ownYears || 5;
    var monthlyKm = (inp.dailyKm || 0) * 30.4;

    var fuel = p.kwh100 > 0
      ? monthlyKm / 100 * p.kwh100 * RATES.elec
      : monthlyKm / 100 * p.l100 * RATES.petrol;
    var salik = (inp.salikGates || 0) * RATES.salikGate * RATES.commuteDays;
    var insurance = inp.sticker * (inp.insRate / 100) * p.insMul / 12;
    var regService = (RATES.regPerYear + p.servYear) / 12;

    var down = inp.sticker * (inp.downPct / 100);
    var principal = Math.max(0, inp.sticker - down);
    var termMonths = (inp.termYears || 0) * 12;
    var emiVal = emi(principal, inp.apr, termMonths);

    // cash outlay components (the headline "true monthly cost")
    var components = [
      { key: 'loan',      label: 'Loan EMI',      value: emiVal,     color: 'var(--accent)' },
      { key: 'fuel',      label: p.kwh100 > 0 ? 'Charging' : 'Fuel', value: fuel, color: '#5ad1e0' },
      { key: 'insurance', label: 'Insurance',     value: insurance,  color: 'var(--warn)' },
      { key: 'salik',     label: 'Salik tolls',   value: salik,      color: '#9b8cff' },
      { key: 'service',   label: 'Reg + service', value: regService, color: 'var(--pos)' },
    ];
    var running = fuel + salik + insurance + regService;
    var monthlyOutlay = emiVal + running;

    // depreciation (separate — invisible wealth loss)
    var resale = inp.sticker * retention(p, ownY);
    var depTotal = inp.sticker - resale;
    var depMonthly = depTotal / (ownY * 12);

    // totals over ownership
    var ownMonths = ownY * 12;
    var emiMonths = Math.min(termMonths, ownMonths);
    var cashPaid = down + emiVal * emiMonths + running * ownMonths;
    var netCost = cashPaid - resale; // what it really cost after you sell

    return {
      components: components,
      running: running,
      emi: emiVal,
      monthlyOutlay: monthlyOutlay,
      trueMonthly: monthlyOutlay,
      depMonthly: depMonthly,
      depTotal: depTotal,
      resale: resale,
      down: down,
      cashPaid: cashPaid,
      netCost: netCost,
      ownYears: ownY,
      label: p.label,
    };
  };

  window.COSTMODEL = { RATES: RATES, PT: PT, retention: retention, emi: emi };
})();
