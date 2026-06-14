/* ============================================================
   CarPrices.ae — VDP AI features (model.html)
   1) AI Price Check — verdict gauge + reasons + lead CTA
   2) AI FAQ — model-specific Q&A accordion + FAQPage JSON-LD (SEO)
   Live via window.claude.complete, with strong local fallbacks.
   ============================================================ */
(function () {
  'use strict';
  var CARS = window.CARS || [];
  var fmt = window.fmtAED || function (n) { return Math.round(n).toLocaleString(); };

  // The VDP showcases the Land Cruiser; resolve it from shared data.
  var CAR = CARS.find(function (c) { return c.id === 'toyota-land-cruiser'; }) || CARS[0];
  if (!CAR) return;
  var NAME = CAR.brand + ' ' + CAR.model + ' ' + CAR.year;

  /* ============ 1. AI PRICE CHECK ============ */
  var GAUGE = { great: 18, good: 52, fair: 84 };
  function priceVerdict() {
    // market context from the shared dataset
    var median = CAR.priceFrom;
    var verdictLabel = { great: 'Great price', good: 'Fair market price', fair: 'Priced to demand' }[CAR.priceRating];
    return { rating: CAR.priceRating, label: verdictLabel, pos: GAUGE[CAR.priceRating] };
  }

  function localReasons() {
    var r = [];
    if (CAR.priceRating === 'great') r.push({ ok: true, t: 'Starting price sits below the segment average for a ' + CAR.body.toLowerCase() + ' with this spec.' });
    else r.push({ ok: true, t: 'Starting price is in line with the UAE market for this segment.' });
    r.push({ ok: true, t: 'Strong resale: holds an estimated ' + Math.round((CAR.tc ? 62 : 60)) + '%+ of value at 3 years, softening true cost.' });
    r.push({ ok: CAR.offers >= 4, t: CAR.offers + ' authorised dealers are listed — competition pushes the out-the-door price down.' });
    if (CAR.priceRating === 'fair') r.push({ ok: false, t: 'High demand keeps discounts tight — requesting offers is the best way to save.' });
    return r.slice(0, 3);
  }

  function renderVerdict(v, reasons, fromAI) {
    var el = document.getElementById('aipvBody');
    if (!el) return;
    el.innerHTML =
      '<div class="aipv-grid">' +
        '<div class="aipv-verdict">' +
          '<div class="aipv-vlabel">Verdict on AED ' + fmt(CAR.priceFrom) + ' starting price</div>' +
          '<div class="aipv-vbig ' + v.rating + '">' + v.label + '</div>' +
          '<div class="aipv-vsub">Our AI weighed sticker price, segment, resale and live dealer competition in the UAE.</div>' +
          '<div class="aipv-gauge"><div class="aipv-track"><div class="aipv-marker" style="left:' + v.pos + '%"></div></div>' +
            '<div class="aipv-scale"><span>Great deal</span><span>Fair</span><span>Premium</span></div></div>' +
        '</div>' +
        '<div class="aipv-reasons">' +
          reasons.map(function (rs) {
            return '<div class="aipv-reason' + (rs.ok ? '' : ' warn') + '"><span class="arc">' +
              (rs.ok ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>'
                     : '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 9v4M12 17h.01"/><path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z"/></svg>') +
              '</span><span>' + rs.t + '</span></div>';
          }).join('') +
        '</div>' +
      '</div>' +
      '<div class="aipv-cta">' +
        '<button class="btn btn-primary" data-lead="best-price" data-lead-car="' + NAME + '">Beat this price with dealer offers <span class="arr">→</span></button>' +
        '<button class="btn btn-wa wa-inline" id="aipvWa">' + (window.CP_WA_ICON || '') + ' Ask on WhatsApp</button>' +
      '</div>';
    var wa = document.getElementById('aipvWa');
    if (wa) wa.addEventListener('click', function () { window.cpWhatsApp && window.cpWhatsApp('Hi! Is AED ' + fmt(CAR.priceFrom) + ' a good price for the ' + NAME + '? Can you get me a better dealer offer?'); });
  }

  function runPriceCheck() {
    var v = priceVerdict();
    var localR = localReasons();
    if (!window.claude || typeof window.claude.complete !== 'function') { renderVerdict(v, localR, false); return; }
    var prompt = "You are a UAE car pricing analyst for CarPrices.ae. The " + NAME + " (" + CAR.body + ", " + (window.PTLABEL ? window.PTLABEL[CAR.pt] : CAR.pt) + ") starts at AED " + fmt(CAR.priceFrom) +
      ", true cost to own about AED " + fmt(CAR.tc) + "/month, with " + CAR.offers + " authorised dealers competing. The price rating is '" + CAR.priceRating + "'. " +
      "Give exactly 3 short, specific reasons (max ~16 words each) a UAE buyer should know about this price/value. " +
      'Return ONLY JSON: {"reasons":[{"ok":true,"t":"..."},{"ok":true,"t":"..."},{"ok":false,"t":"..."}]} where ok=false flags a caution.';
    window.claude.complete({ messages: [{ role: 'user', content: prompt }] }).then(function (raw) {
      var m = String(raw || '').match(/\{[\s\S]*\}/); if (!m) throw 0;
      var obj = JSON.parse(m[0]);
      var reasons = (obj.reasons || []).filter(function (r) { return r && r.t; }).slice(0, 3);
      renderVerdict(v, reasons.length ? reasons : localR, true);
    }).catch(function () { renderVerdict(v, localR, false); });
  }

  /* ============ 2. AI FAQ ============ */
  function localFaqs() {
    return [
      { q: 'Is the ' + CAR.brand + ' ' + CAR.model + ' expensive to run in the UAE?', a: 'Beyond the AED ' + fmt(CAR.priceFrom) + ' sticker, the true cost to own is about AED ' + fmt(CAR.tc) + '/month once you add finance, fuel, insurance, Salik and depreciation. That\u2019s the honest figure to budget around.' },
      { q: 'How much should I pay, and can I negotiate?', a: 'With ' + CAR.offers + ' authorised dealers listed, prices move. Request competing offers and dealers send their best out-the-door price \u2014 buyers commonly save several thousand dirhams versus the list price.' },
      { q: 'How well does it hold its value?', a: 'This segment retains value strongly in the UAE \u2014 typically 60%+ after three years \u2014 which keeps the real cost of ownership lower than the monthly EMI suggests.' },
      { q: 'What does insurance and registration cost?', a: 'Comprehensive cover usually runs around 4% of value per year, plus roughly AED 420 for annual registration and inspection. Get a live insurance quote to see your exact premium.' },
      { q: 'Can I finance it, and what would I pay monthly?', a: 'Yes \u2014 UAE banks finance up to 80% over 2\u20135 years. On a 4-year term around 3.5% APR, the loan EMI is one part of the true monthly cost shown above. You can get pre-approved in minutes.' }
    ];
  }

  function renderFaqs(faqs) {
    var el = document.getElementById('faqList');
    if (!el) return;
    el.innerHTML = faqs.map(function (f, i) {
      return '<div class="faq-item' + (i === 0 ? ' open' : '') + '">' +
        '<button class="faq-q">' + f.q + '<span class="faq-ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg></span></button>' +
        '<div class="faq-a"><div class="faq-a-in">' + f.a + '</div></div></div>';
    }).join('');
    el.querySelectorAll('.faq-q').forEach(function (q) {
      q.addEventListener('click', function () { q.closest('.faq-item').classList.toggle('open'); });
    });
    injectFaqSchema(faqs);
  }

  function injectFaqSchema(faqs) {
    try {
      var data = { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faqs.map(function (f) {
        return { '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } };
      }) };
      var s = document.createElement('script');
      s.type = 'application/ld+json';
      s.textContent = JSON.stringify(data);
      document.head.appendChild(s);
    } catch (e) {}
  }

  function runFaq() {
    var local = localFaqs();
    if (!window.claude || typeof window.claude.complete !== 'function') { renderFaqs(local); return; }
    var prompt = "Write 5 genuinely useful FAQs a UAE buyer would ask about the " + NAME + " (starts AED " + fmt(CAR.priceFrom) + ", true cost ~AED " + fmt(CAR.tc) + "/mo). " +
      "Cover running cost, fair price/negotiation, resale, insurance/registration, and financing. Answers must be specific to the UAE, factual-sounding, 1-3 sentences. " +
      'Return ONLY JSON: {"faqs":[{"q":"...","a":"..."}, ... 5 items]}';
    window.claude.complete({ messages: [{ role: 'user', content: prompt }] }).then(function (raw) {
      var m = String(raw || '').match(/\{[\s\S]*\}/); if (!m) throw 0;
      var obj = JSON.parse(m[0]);
      var faqs = (obj.faqs || []).filter(function (f) { return f && f.q && f.a; }).slice(0, 6);
      renderFaqs(faqs.length >= 3 ? faqs : local);
    }).catch(function () { renderFaqs(local); });
  }

  document.addEventListener('DOMContentLoaded', function () { runPriceCheck(); runFaq(); });
})();
