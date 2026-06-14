/* ============================================================
   CarPrices.ae — SEO landing page engine (seo.html)
   Dynamic, search-optimised category pages built from the shared
   inventory. URL params drive the page:
     ?type=brand&val=Toyota
     ?type=body&val=SUV
     ?type=pt&val=ev
     ?type=running           (cheapest to run)
     ?type=budget&val=120000 (under budget)
   AI writes the intro + FAQ (with FAQPage JSON-LD). Local fallback.
   ============================================================ */
(function () {
  'use strict';
  var CARS = window.CARS || [];
  var PT = window.PTLABEL || { ice: 'Petrol', hybrid: 'Hybrid', ev: 'Electric' };
  var PR = window.PRLABEL || { great: 'Great price', good: 'Good price', fair: 'Fair price' };
  var fmt = window.fmtAED || function (n) { return Math.round(n).toLocaleString(); };

  function param(k) { return new URLSearchParams(location.search).get(k); }
  var type = param('type') || 'running';
  var val = param('val') || '';

  /* ---- resolve config ---- */
  function build() {
    var list, h1, kw, intro, crumb;
    if (type === 'brand') {
      list = CARS.filter(function (c) { return c.brand.toLowerCase() === val.toLowerCase(); });
      h1 = val + ' Prices in the UAE (2025)'; kw = val.toLowerCase() + ' prices uae'; crumb = val;
    } else if (type === 'body') {
      list = CARS.filter(function (c) { return c.body.toLowerCase() === val.toLowerCase(); });
      h1 = 'Best ' + val + 's in the UAE, Ranked by True Cost'; kw = 'best ' + val.toLowerCase() + ' uae'; crumb = val + 's';
    } else if (type === 'pt') {
      list = CARS.filter(function (c) { return c.pt === val; });
      h1 = 'Best ' + (PT[val] || val) + ' Cars in the UAE'; kw = 'best ' + (PT[val] || val).toLowerCase() + ' cars uae'; crumb = PT[val] || val;
    } else if (type === 'budget') {
      var b = +val || 150000;
      list = CARS.filter(function (c) { return c.priceFrom <= b; });
      h1 = 'Best New Cars in the UAE Under AED ' + fmt(b); kw = 'cars under ' + Math.round(b / 1000) + 'k uae'; crumb = 'Under AED ' + fmt(b);
    } else {
      list = CARS.slice(); h1 = 'Cheapest Cars to Run in the UAE (2025)'; kw = 'cheapest cars to run uae'; crumb = 'Lowest running cost';
    }
    if (!list.length) list = CARS.slice();
    list.sort(function (a, b) { return a.tc - b.tc; });
    return { list: list, h1: h1, kw: kw, crumb: crumb };
  }

  var cfg = build();

  /* ---- meta / title ---- */
  document.title = cfg.h1 + ' · CarPrices.ae';
  document.getElementById('seoH1').textContent = cfg.h1;
  document.getElementById('seoCrumb').textContent = cfg.crumb;
  document.getElementById('seoKw').textContent = '↗ ' + cfg.kw;
  var cheapest = cfg.list[0];
  var metaDesc = 'Compare ' + cfg.crumb.toLowerCase() + ' in the UAE by true cost to own. ' + cfg.list.length + ' models ranked — ' + cheapest.brand + ' ' + cheapest.model + ' leads at AED ' + fmt(cheapest.tc) + '/mo all-in.';
  var md = document.querySelector('meta[name=description]'); if (md) md.setAttribute('content', metaDesc);

  /* ---- intro (AI) ---- */
  function localIntro() {
    return 'Looking at ' + cfg.crumb.toLowerCase() + ' in the UAE? We ranked ' + cfg.list.length + ' models by the number that actually matters \u2014 the true cost to own, not just the sticker. That folds in finance, fuel or charging, insurance, Salik and depreciation. The ' + cheapest.brand + ' ' + cheapest.model + ' comes out cheapest to live with at about AED ' + fmt(cheapest.tc) + ' a month, all in. Compare the full list below, then get competing dealer offers in one click.';
  }
  function setIntro(txt) { document.getElementById('seoIntro').textContent = txt; }
  setIntro(localIntro());
  if (window.claude && window.claude.complete) {
    var p = 'Write a 3-4 sentence SEO intro for a UAE car page titled "' + cfg.h1 + '". Mention that cars are ranked by true cost to own (finance, fuel, insurance, Salik, depreciation) and that the ' + cheapest.brand + ' ' + cheapest.model + ' is cheapest to run at ~AED ' + fmt(cheapest.tc) + '/mo. Natural, helpful, UAE-specific. Plain text only.';
    window.claude.complete({ messages: [{ role: 'user', content: p }] }).then(function (raw) {
      var t = String(raw || '').replace(/[*#`]/g, '').replace(/\s+/g, ' ').trim();
      if (t.length > 40) setIntro(t);
    }).catch(function () {});
  }

  /* ---- ranked list ---- */
  document.getElementById('seoCount').textContent = cfg.list.length;
  document.getElementById('seoList').innerHTML = cfg.list.map(function (c, i) {
    var name = c.brand + ' ' + c.model + ' ' + c.year;
    return '<div class="seo-row">' +
      '<div class="sr-rank">' + (i + 1) + '</div>' +
      '<div class="sr-th' + (c.img ? '' : ' ph') + '"' + (c.img ? ' style="background-image:url(\'' + c.img + '\');background-size:cover;background-position:center"' : '') + '>' + (c.img ? '' : '<span class="ph-tag">' + c.brand + ' ' + c.model + '</span>') + '</div>' +
      '<div class="sr-main"><div class="sr-nm"><a href="' + (c.href || 'model.html') + '">' + c.brand + ' ' + c.model + '</a> <span class="sr-yr">' + c.year + '</span></div>' +
        '<div class="sr-meta">' + PT[c.pt] + ' · ' + c.body + ' · ' + c.seats + ' seats · ' + (c.pt === 'ev' ? 'Electric' : c.fuel + ' L/100km') + '</div></div>' +
      '<div class="sr-price"><div class="srp-from">From</div><div class="srp-amt">AED ' + fmt(c.priceFrom) + '</div>' +
        '<span class="pbadge ' + c.priceRating + '" style="margin-top:4px"><span class="pb-dot"></span>' + PR[c.priceRating] + '</span></div>' +
      '<div class="sr-true"><div class="srt-v">AED ' + fmt(c.tc) + '</div><div class="srt-k">true / mo</div>' +
        '<button class="btn btn-primary btn-sm" data-lead="best-price" data-lead-car="' + name + '" style="margin-top:8px">Best price</button></div>' +
      '</div>';
  }).join('');

  /* ---- related SEO links ---- */
  var links = [
    { t: 'Best SUVs in the UAE', u: 'seo.html?type=body&val=SUV' },
    { t: 'Best Sedans in the UAE', u: 'seo.html?type=body&val=Sedan' },
    { t: 'Cheapest cars to run', u: 'seo.html?type=running' },
    { t: 'Best electric cars', u: 'seo.html?type=pt&val=ev' },
    { t: 'Best hybrids', u: 'seo.html?type=pt&val=hybrid' },
    { t: 'Toyota prices', u: 'seo.html?type=brand&val=Toyota' },
    { t: 'Cars under AED 120k', u: 'seo.html?type=budget&val=120000' },
    { t: 'EV vs petrol cost', u: 'compare.html' }
  ];
  document.getElementById('seoLinks').innerHTML = links.map(function (l) { return '<a href="' + l.u + '">' + l.t + '</a>'; }).join('');

  /* ---- FAQ (AI + schema) ---- */
  function localFaqs() {
    return [
      { q: 'What is the cheapest ' + cfg.crumb.toLowerCase() + ' to own in the UAE?', a: 'Ranked by true cost to own, the ' + cheapest.brand + ' ' + cheapest.model + ' leads at about AED ' + fmt(cheapest.tc) + '/month once finance, fuel, insurance, Salik and depreciation are included.' },
      { q: 'Why rank by true cost instead of price?', a: 'The sticker price hides most of what you pay. Two cars at the same price can differ by thousands a year once fuel, insurance, tolls and depreciation are counted \u2014 true cost shows the honest monthly figure.' },
      { q: 'Can I get a better price than listed?', a: 'Yes. Every car here has authorised dealers competing. Request offers and dealers send their best out-the-door price \u2014 buyers commonly save several thousand dirhams.' },
      { q: 'Are these prices and costs accurate for the UAE?', a: 'Figures are illustrative estimates modelled on UAE rates (Salik, fuel, insurance, registration and typical resale). Confirm exact pricing and finance terms with a dealer.' }
    ];
  }
  function renderFaqs(faqs) {
    document.getElementById('seoFaq').innerHTML = faqs.map(function (f, i) {
      return '<div class="faq-item' + (i === 0 ? ' open' : '') + '"><button class="faq-q">' + f.q + '<span class="faq-ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg></span></button><div class="faq-a"><div class="faq-a-in">' + f.a + '</div></div></div>';
    }).join('');
    document.querySelectorAll('#seoFaq .faq-q').forEach(function (q) { q.addEventListener('click', function () { q.closest('.faq-item').classList.toggle('open'); }); });
    try {
      var data = { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faqs.map(function (f) { return { '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } }; }) };
      var s = document.createElement('script'); s.type = 'application/ld+json'; s.textContent = JSON.stringify(data); document.head.appendChild(s);
    } catch (e) {}
  }
  renderFaqs(localFaqs());

  /* ItemList schema for the ranking (SEO) */
  try {
    var il = { '@context': 'https://schema.org', '@type': 'ItemList', itemListElement: cfg.list.slice(0, 10).map(function (c, i) {
      return { '@type': 'ListItem', position: i + 1, name: c.brand + ' ' + c.model + ' ' + c.year };
    }) };
    var s2 = document.createElement('script'); s2.type = 'application/ld+json'; s2.textContent = JSON.stringify(il); document.head.appendChild(s2);
  } catch (e) {}
})();
