/* ============================================================
   CarPrices.ae — embedded Home AI Funnel
   A self-contained, no-navigation flow that converts a visitor
   into a lead inline: intake → AI match → deal + true cost →
   minimal lead capture → success. Live AI with local fallback.
   ============================================================ */
(function () {
  'use strict';
  var root = document.getElementById('aif');
  if (!root) return;

  var CARS = window.CARS || [];
  var PT = window.PTLABEL || { ice: 'Petrol', hybrid: 'Hybrid', ev: 'Electric' };
  var PR = window.PRLABEL || { great: 'Great price', good: 'Good price', fair: 'Fair price' };
  var fmt = window.fmtAED || function (n) { return Math.round(n).toLocaleString(); };

  var tcs = CARS.map(function (c) { return c.tc; });
  var MINTC = Math.min.apply(null, tcs), MAXTC = Math.max.apply(null, tcs);

  var STEPS = ['intake', 'thinking', 'results', 'deal', 'lead', 'success'];
  var RAIL = { intake: 0, thinking: 1, results: 1, deal: 2, lead: 3, success: 3 };

  var state = { budget: 250000, picks: [], car: null, flow: 'best-price', lastNeeds: '' };

  function $(s) { return root.querySelector(s); }
  function show(step) {
    root.setAttribute('data-step', step);
    root.querySelectorAll('.aif-step').forEach(function (el) { el.classList.toggle('on', el.dataset.s === step); });
    var rail = $('#aifRail').children, idx = RAIL[step];
    for (var i = 0; i < rail.length; i++) rail[i].classList.toggle('on', i <= idx);
  }

  /* ---------- intake ---------- */
  var budget = $('#aifBudget');
  function setFill(el) { var mn = +el.min, mx = +el.max, v = +el.value; el.style.setProperty('--fill', ((v - mn) / (mx - mn) * 100) + '%'); }
  setFill(budget);
  budget.addEventListener('input', function () { state.budget = +budget.value; setFill(budget); $('#aifBudVal').textContent = 'AED ' + fmt(state.budget); });

  $('#aifChips').querySelectorAll('.aif-chip').forEach(function (ch) {
    ch.addEventListener('click', function () { ch.setAttribute('aria-pressed', ch.getAttribute('aria-pressed') === 'true' ? 'false' : 'true'); });
  });

  function composeNeeds() {
    var hints = [];
    root.querySelectorAll('.aif-chip[aria-pressed="true"]').forEach(function (c) { hints.push(c.dataset.hint); });
    var more = ($('#aifMore').value || '').trim();
    var needs = '';
    if (hints.length) needs += 'Looking for ' + hints.join(', ') + '. ';
    if (more) needs += more + '. ';
    needs += 'Budget around AED ' + fmt(state.budget) + '.';
    return needs;
  }

  $('#aifGo').addEventListener('click', function () { run(composeNeeds()); });
  $('#aifReset').addEventListener('click', reset);
  $('#aifAgain').addEventListener('click', reset);
  $('#aifBack').addEventListener('click', function () { show('results'); });
  $('#aifLeadBack').addEventListener('click', function () { show('deal'); });

  function reset() {
    root.querySelectorAll('.aif-chip').forEach(function (c) { c.setAttribute('aria-pressed', 'false'); });
    $('#aifMore').value = ''; budget.value = 250000; state.budget = 250000; setFill(budget); $('#aifBudVal').textContent = 'AED 250,000';
    show('intake');
  }

  /* ---------- run pipeline ---------- */
  var THINK_LINES = ['Reading your needs…', 'Scanning 18 UAE models…', 'Calculating true cost to own…', 'Ranking your best matches…'];
  function run(needs) {
    state.lastNeeds = needs;
    show('thinking');
    var line = $('#aifThinkLine'), i = 0; line.textContent = THINK_LINES[0];
    var iv = setInterval(function () { i++; if (i < THINK_LINES.length) { line.style.opacity = 0; setTimeout(function () { line.textContent = THINK_LINES[i]; line.style.opacity = 1; }, 150); } }, 650);
    var minDelay = new Promise(function (r) { setTimeout(r, 2400); });
    var ai = matchAI(needs).catch(function () { return null; });
    Promise.all([ai, minDelay]).then(function (arr) {
      clearInterval(iv);
      state.picks = normalize(arr[0], needs);
      renderResults();
      show('results');
    });
  }

  /* ---------- AI match ---------- */
  function matchAI(needs) {
    if (!window.claude || typeof window.claude.complete !== 'function') return Promise.reject(new Error('no ai'));
    var inv = CARS.map(function (c) { return c.id + '|' + c.brand + ' ' + c.model + '|' + c.body + '|' + PT[c.pt] + '|AED' + c.priceFrom + '|true AED' + Math.round(c.tc) + '/mo|' + c.seats + 'seats|' + c.power + 'hp'; }).join('\n');
    var msg = "You are CarPrices.ae's AI car finder for the UAE. From the inventory below, pick the 3 best cars for this buyer, ordered best-first. Weigh budget, use-case, seats, powertrain and especially trueMonthly (all-in true cost to own).\n\nBuyer: \"" + needs + "\"\n\nInventory (id|name|body|fuel|price|trueMonthly|seats|power):\n" + inv + "\n\nReturn ONLY JSON: {\"ids\":[\"id\",\"id\",\"id\"]} using exact ids, best first.";
    return window.claude.complete({ messages: [{ role: 'user', content: msg }] }).then(function (raw) {
      var m = String(raw || '').match(/\{[\s\S]*\}/); if (!m) throw new Error('parse');
      var obj = JSON.parse(m[0]);
      if (!obj || !Array.isArray(obj.ids)) throw new Error('shape');
      return obj.ids;
    });
  }

  function normalize(ids, needs) {
    var picks = [];
    if (Array.isArray(ids)) ids.forEach(function (id) {
      var c = CARS.find(function (x) { return x.id === String(id).toLowerCase(); });
      if (c && picks.indexOf(c) < 0) picks.push(c);
    });
    if (picks.length < 3) localMatch(needs).forEach(function (c) { if (picks.length < 3 && picks.indexOf(c) < 0) picks.push(c); });
    return picks.slice(0, 3);
  }

  /* ---------- local fallback ---------- */
  function localMatch(needs) {
    var t = (needs || '').toLowerCase();
    var budget = state.budget;
    var has = function (a) { return a.some(function (k) { return t.indexOf(k) >= 0; }); };
    var wEco = has(['running cost', 'economy', 'economical', 'efficient', 'fuel', 'cheap', 'low cost', 'lowest']);
    var wFam = has(['family', 'kids', '7 seat', 'seven', 'space', 'luggage']);
    var wOff = has(['off-road', 'desert', '4x4', '4wd', 'mountain']);
    var wEV = has(['electric', ' ev', 'tesla']);
    var wLux = has(['luxury', 'premium', 'executive']);
    var wFirst = has(['first car', 'affordable', 'starter']);
    var scored = CARS.map(function (c) {
      var s = 0, eco = (MAXTC - c.tc) / (MAXTC - MINTC);
      if (c.priceFrom <= budget) s += 3; else if (c.priceFrom <= budget * 1.12) s += 0.5; else s -= 5;
      if (wEco) s += eco * 4;
      if (wFam) s += c.seats >= 7 ? 3 : c.seats >= 5 ? 1 : 0;
      if (wOff) s += c.body === 'SUV' ? 3 : -1;
      if (wEV) s += c.pt === 'ev' ? 6 : -2;
      if (wLux) s += ['BMW', 'Mercedes', 'Lexus'].indexOf(c.brand) >= 0 ? 3 : 0;
      if (wFirst) s += eco * 1.5 + (c.priceFrom < 120000 ? 2 : 0);
      if (!wEco && !wFam && !wOff && !wEV && !wLux && !wFirst) s += eco * 2 + (c.priceFrom <= budget ? 1.5 : 0);
      s += c.rating * 0.25;
      return { c: c, s: s };
    });
    scored.sort(function (a, b) { return b.s - a.s; });
    return scored.slice(0, 3).map(function (o) { return o.c; });
  }

  /* ---------- results ---------- */
  function renderResults() {
    $('#aifResN').textContent = state.picks.length;
    $('#aifRows').innerHTML = state.picks.map(function (c, i) {
      return '<button class="aif-row' + (i === 0 ? ' best' : '') + '" data-id="' + c.id + '">' +
        '<span class="ar-thumb ph"><span class="ar-rank">' + (i + 1) + '</span></span>' +
        '<span class="ar-mid"><span class="ar-nm">' + c.brand + ' ' + c.model + '</span>' +
        '<span class="ar-meta">From AED ' + fmt(c.priceFrom) + ' · <b>AED ' + fmt(c.tc) + '/mo</b></span></span>' +
        '<span class="ar-right"><span class="ar-pr ' + c.priceRating + '">' + PR[c.priceRating].replace(' price', '') + '</span><span class="ar-go">→</span></span>' +
        '</button>';
    }).join('');
    $('#aifRows').querySelectorAll('.aif-row').forEach(function (b) {
      b.addEventListener('click', function () { openDeal(b.dataset.id); });
    });
  }

  /* ---------- deal ---------- */
  function openDeal(id) {
    var c = CARS.find(function (x) { return x.id === id; }); if (!c) return;
    state.car = c;
    $('#aifDealMk').textContent = c.brand + ' · ' + PT[c.pt] + ' ' + c.body;
    $('#aifDealNm').textContent = c.model + ' ' + c.year;
    $('#aifDealPrice').textContent = 'AED ' + fmt(c.priceFrom);
    $('#aifDealTrue').textContent = 'AED ' + fmt(c.tc);
    var conf = $('#aifConf');
    conf.className = 'aif-conf ' + c.priceRating;
    var below = c.priceRating === 'great' ? '6–9% below market' : c.priceRating === 'good' ? 'fair vs market' : 'priced to demand';
    conf.textContent = (c.priceRating === 'great' ? '★ ' : '') + PR[c.priceRating] + ' · ' + below;

    var r = window.computeCost ? window.computeCost({ sticker: c.priceFrom, powertrain: c.pt, dailyKm: 55, salikGates: 4, insRate: 4, downPct: 20, apr: 3.5, termYears: 4, ownYears: 5 }) : null;
    if (r) {
      var total = r.monthlyOutlay;
      $('#aifDealBar').innerHTML = r.components.map(function (k) { return '<span style="width:' + (k.value / total * 100) + '%;background:' + k.color + '"></span>'; }).join('');
      $('#aifDealLeg').innerHTML = r.components.map(function (k) { return '<span><i style="background:' + k.color + '"></i>' + k.label + '</span>'; }).join('');
    }
    show('deal');
  }

  root.querySelectorAll('.aif-pick').forEach(function (b) {
    b.addEventListener('click', function () { openLead(b.dataset.flow); });
  });

  /* ---------- lead (inline) ---------- */
  var FLOW = {
    'best-price': { ico: 'tag', title: 'Get the best price', sub: 'Up to 5 authorised dealers send their lowest offer. No obligation.', cta: 'Get my offers', succ: ['Dealers prepare their best out-the-door price', 'You compare offers by SMS & email', 'Pick a dealer — zero obligation'], st: "You're in — dealers notified", sb: "We've sent your request to authorised dealers for the {car}. Expect their best prices shortly." },
    finance: { ico: 'card', title: 'Get pre-approved', sub: 'Compare car-loan offers from UAE banks in minutes.', cta: 'Get my rates', succ: ['Partner banks review your profile', 'You receive indicative rates & EMIs', 'Accept the best — no impact to view'], st: 'Pre-approval underway', sb: "We're matching you with partner banks for the {car}. Indicative offers are on the way." },
    testdrive: { ico: 'wheel', title: 'Book a test drive', sub: 'Pick a dealer near you — they confirm your slot.', cta: 'Request test drive', succ: ['A dealer confirms date & branch', 'Bring Emirates ID & licence', 'Drive it — then talk numbers'], st: 'Test drive requested', sb: "A dealer will confirm your {car} test-drive slot by SMS shortly." }
  };
  var ICONS = {
    tag: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M20.59 13.41 11 3.83A2 2 0 0 0 9.59 3.24L4 3a1 1 0 0 0-1 1l.24 5.59a2 2 0 0 0 .59 1.41l9.59 9.59a2 2 0 0 0 2.82 0l4.59-4.59a2 2 0 0 0 0-2.82Z"/></svg>',
    card: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20"/></svg>',
    wheel: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="3"/></svg>'
  };

  function openLead(flow) {
    state.flow = flow;
    var f = FLOW[flow], c = state.car;
    $('#aifLeadIco').innerHTML = ICONS[f.ico];
    $('#aifLeadTitle').textContent = f.title;
    $('#aifLeadSub').textContent = f.sub;
    $('#aifSubmit').innerHTML = f.cta + ' <span class="arr">→</span>';
    if (c) {
      $('#aifLeadCar').textContent = c.brand + ' ' + c.model + ' ' + c.year;
      $('#aifLeadCarMt').textContent = 'From AED ' + fmt(c.priceFrom) + ' · AED ' + fmt(c.tc) + '/mo true';
    }
    $('#aifName').closest('.aif-field').classList.remove('invalid');
    $('#aifPhone').closest('.aif-field').classList.remove('invalid');
    show('lead');
  }

  $('#aifSubmit').addEventListener('click', submitLead);
  $('#aifPhone').addEventListener('keydown', function (e) { if (e.key === 'Enter') submitLead(); });

  function submitLead() {
    var nameF = $('#aifName').closest('.aif-field'), phoneF = $('#aifPhone').closest('.aif-field');
    var name = $('#aifName').value.trim(), phone = $('#aifPhone').value.replace(/\D/g, '');
    var ok = true;
    if (name.length < 2) { nameF.classList.add('invalid'); ok = false; } else nameF.classList.remove('invalid');
    if (!/^0?5\d{8}$/.test(phone) && !(phone.length >= 8 && phone.length <= 9)) { phoneF.classList.add('invalid'); ok = false; } else phoneF.classList.remove('invalid');
    if (!ok) return;

    try {
      var leads = JSON.parse(localStorage.getItem('cp_leads') || '[]');
      leads.push({ type: state.flow, car: state.car ? state.car.id : null, name: name, phone: phone, at: Date.now() });
      localStorage.setItem('cp_leads', JSON.stringify(leads));
    } catch (e) {}

    var f = FLOW[state.flow], carName = state.car ? state.car.brand + ' ' + state.car.model : 'car';
    $('#aifSuccTitle').textContent = f.st;
    $('#aifSuccBody').textContent = f.sb.replace('{car}', carName);
    $('#aifSuccSteps').innerHTML = f.succ.map(function (s, i) { return '<div class="ass"><span class="assn">' + (i + 1) + '</span><span>' + s + '</span></div>'; }).join('');
    var wa = $('#aifWa');
    if (wa) { wa.innerHTML = (window.CP_WA_ICON || '') + ' Continue on WhatsApp'; wa.onclick = function () {
      window.cpWhatsApp && window.cpWhatsApp('Hi CarPrices.ae! I just requested ' + (state.flow === 'finance' ? 'finance pre-approval' : state.flow === 'testdrive' ? 'a test drive' : 'the best price') + ' for the ' + carName + '. My name is ' + name + '.');
    }; }
    show('success');
  }

  // boot
  show('intake');
})();
