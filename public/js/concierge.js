/* ============================================================
   CarPrices.ae — AI Car Concierge workflow
   Pipeline: needs → (Claude) structured picks → ranked by true
   cost → explained shortlist → lead conversion.
   Falls back to a local heuristic recommender if the AI call is
   unavailable, rate-limited, or returns anything unexpected.
   ============================================================ */
(function () {
  'use strict';

  var CARS = window.CARS || [];
  var PT = window.PTLABEL || { ice: 'Petrol', hybrid: 'Hybrid', ev: 'Electric' };
  var fmt = window.fmtAED || function (n) { return Math.round(n).toLocaleString(); };

  var tcs = CARS.map(function (c) { return c.tc; });
  var MINTC = Math.min.apply(null, tcs), MAXTC = Math.max.apply(null, tcs);
  var prices = CARS.map(function (c) { return c.priceFrom; });
  var MINP = Math.min.apply(null, prices), MAXP = Math.max.apply(null, prices);

  var state = { budget: 250000, use: 'any', lastNeeds: '' };

  /* ---------- intake wiring ---------- */
  var promptEl = document.getElementById('prompt');
  var budgetEl = document.getElementById('budget');
  function setFill(el) { var mn = +el.min, mx = +el.max, v = +el.value; el.style.setProperty('--fill', ((v - mn) / (mx - mn) * 100) + '%'); }
  setFill(budgetEl);
  budgetEl.addEventListener('input', function () {
    state.budget = +budgetEl.value; setFill(budgetEl);
    document.getElementById('budVal').textContent = 'AED ' + fmt(state.budget);
  });

  document.querySelectorAll('#quickChips .qchip').forEach(function (ch) {
    ch.addEventListener('click', function () {
      ch.setAttribute('aria-pressed', ch.getAttribute('aria-pressed') === 'true' ? 'false' : 'true');
    });
  });
  var useSeg = document.getElementById('useSeg');
  useSeg.querySelectorAll('button').forEach(function (b) {
    b.addEventListener('click', function () {
      useSeg.querySelectorAll('button').forEach(function (x) { x.setAttribute('aria-pressed', 'false'); });
      b.setAttribute('aria-pressed', 'true'); state.use = b.dataset.v;
    });
  });
  document.querySelectorAll('.examples button').forEach(function (b) {
    b.addEventListener('click', function () { promptEl.value = b.dataset.ex; promptEl.focus(); });
  });

  function composeNeeds() {
    var base = (promptEl.value || '').trim();
    var hints = [];
    document.querySelectorAll('#quickChips .qchip[aria-pressed="true"]').forEach(function (c) { hints.push(c.dataset.hint); });
    if (state.use !== 'any') hints.push('mainly for ' + state.use + ' use');
    hints.push('budget around AED ' + fmt(state.budget));
    var needs = base;
    if (hints.length) needs += (needs ? '. ' : '') + 'Preferences: ' + hints.join('; ') + '.';
    return needs;
  }

  document.getElementById('goBtn').addEventListener('click', function () {
    var needs = composeNeeds();
    if (!needs || needs.length < 8) { promptEl.focus(); promptEl.placeholder = 'Tell us a little about how you drive and what you need…'; return; }
    run(needs);
  });

  /* ---------- workflow ---------- */
  var thinking = document.getElementById('thinking');
  var results = document.getElementById('results');

  function scrollToFlow() {
    var y = thinking.getBoundingClientRect().top + window.scrollY - 84;
    window.scrollTo({ top: y, behavior: 'smooth' });
  }

  function animateSteps() {
    var steps = Array.prototype.slice.call(document.querySelectorAll('.tstep'));
    steps.forEach(function (s) { s.classList.remove('active', 'done'); });
    return new Promise(function (res) {
      var i = 0;
      steps[0].classList.add('active');
      var iv = setInterval(function () {
        steps[i].classList.remove('active'); steps[i].classList.add('done');
        i++;
        if (i < steps.length) steps[i].classList.add('active');
        else { clearInterval(iv); res(); }
      }, 720);
    });
  }

  function run(needs) {
    state.lastNeeds = needs;
    results.classList.remove('on');
    thinking.classList.add('on');
    scrollToFlow();
    var minDelay = animateSteps();
    var ai = callAI(needs).catch(function () { return null; });

    Promise.all([ai, minDelay]).then(function (arr) {
      var aiRes = arr[0];
      var out = normalize(aiRes, needs);
      thinking.classList.remove('on');
      renderResults(out, needs);
    });
  }

  /* ---------- AI call ---------- */
  function compactInventory() {
    return CARS.map(function (c) {
      return {
        id: c.id, make: c.brand, model: c.model, year: c.year,
        body: c.body, fuel: PT[c.pt], price: c.priceFrom,
        trueMonthly: Math.round(c.tc), seats: c.seats, hp: c.power,
        lkm: c.fuel, rating: c.rating
      };
    });
  }

  function callAI(needs) {
    if (!window.claude || typeof window.claude.complete !== 'function') {
      return Promise.reject(new Error('AI unavailable'));
    }
    var inv = JSON.stringify(compactInventory());
    var msg =
      "You are CarPrices.ae's AI car-buying concierge for the United Arab Emirates. " +
      "A buyer describes their needs. Recommend the THREE best-fit cars, chosen ONLY from the inventory below (use the exact id). " +
      "Reason like an expert: weigh budget, use-case, space/seats, powertrain and especially the 'trueMonthly' figure (the all-in true cost to own per month in AED). " +
      "Prefer cars within budget and genuinely suited to the described life.\n\n" +
      "Buyer's needs: \"" + needs + "\"\n\n" +
      "Inventory (JSON): " + inv + "\n\n" +
      "Respond with ONLY a valid JSON object, no markdown, no prose, in exactly this shape:\n" +
      '{"summary":"2 friendly sentences naming the standout pick and why","picks":[{"id":"<id>","reason":"one concise sentence tying to budget, use and true cost","tags":["short label","short label"]}],"followups":["short refinement","short refinement","short refinement"]}';

    return window.claude.complete({ messages: [{ role: 'user', content: msg }] }).then(function (text) {
      var obj = extractJSON(text);
      if (!obj) throw new Error('parse');
      return obj;
    });
  }

  function extractJSON(text) {
    if (!text) return null;
    var m = text.match(/\{[\s\S]*\}/);
    if (!m) return null;
    try { return JSON.parse(m[0]); } catch (e) { return null; }
  }

  /* ---------- normalize / merge with fallback ---------- */
  function normalize(aiRes, needs) {
    var local = localRecommend(needs);
    var fromAI = false;
    var picks = [];

    if (aiRes && Array.isArray(aiRes.picks)) {
      aiRes.picks.forEach(function (p) {
        var car = CARS.find(function (c) { return c.id === (p && p.id); });
        if (car && !picks.some(function (x) { return x.car.id === car.id; })) {
          picks.push({ car: car, reason: clean(p.reason), tags: Array.isArray(p.tags) ? p.tags.slice(0, 2) : autoTags(car) });
        }
      });
    }
    if (picks.length) fromAI = true;

    // top up to 3 from local heuristic
    for (var i = 0; i < local.length && picks.length < 3; i++) {
      if (!picks.some(function (x) { return x.car.id === local[i].car.id; })) picks.push(local[i]);
    }
    picks = picks.slice(0, 3);

    var summary = (aiRes && typeof aiRes.summary === 'string' && aiRes.summary.length > 10)
      ? clean(aiRes.summary)
      : localSummary(picks, needs);
    var followups = (aiRes && Array.isArray(aiRes.followups) && aiRes.followups.length)
      ? aiRes.followups.slice(0, 3).map(clean)
      : ['Cheaper to run', 'More space', 'Show me an EV'];

    return { picks: picks, summary: summary, followups: followups, fromAI: fromAI };
  }
  function clean(s) { return String(s || '').replace(/\s+/g, ' ').trim(); }

  /* ---------- local heuristic recommender (fallback) ---------- */
  function localRecommend(needs) {
    var t = (needs || '').toLowerCase();
    var budget = parseBudget(t) || state.budget;
    var has = function (arr) { return arr.some(function (k) { return t.indexOf(k) >= 0; }); };

    var wantEco = has(['running cost', 'cheap to run', 'economical', 'economy', 'fuel', 'efficient', 'low cost', 'lowest']);
    var wantFamily = has(['family', 'kids', 'children', 'seven', '7 seat', '7-seat', 'seats', 'space', 'luggage', 'boot', 'spacious']) || state.use === 'family';
    var wantOff = has(['off-road', 'offroad', 'off road', 'desert', '4x4', '4wd', 'adventure', 'mountain', 'dune']);
    var wantEV = has(['electric', ' ev', 'tesla', 'battery']);
    var wantHybrid = has(['hybrid']);
    var wantLux = has(['luxury', 'premium', 'executive', 'high-end', 'prestige']);
    var wantFirst = has(['first car', 'affordable', 'budget', 'cheap', 'starter', 'new resident']);
    var wantHwy = has(['commute', 'highway', 'long drive', 'motorway']) || state.use === 'highway';
    var wantCity = has(['city', 'park', 'parking', 'compact', 'small']) || state.use === 'city';

    var scored = CARS.map(function (c) {
      var s = 0;
      if (c.priceFrom <= budget) s += 3; else if (c.priceFrom <= budget * 1.12) s += 0.5; else s -= 5;
      var ecoScore = (MAXTC - c.tc) / (MAXTC - MINTC); // 1 = cheapest to run
      var cheapScore = (MAXP - c.priceFrom) / (MAXP - MINP);
      if (wantEco) s += ecoScore * 4;
      if (wantFamily) s += (c.seats >= 7 ? 3 : c.seats >= 5 ? 1 : 0);
      if (wantOff) s += (c.body === 'SUV' ? 3 : -1) + (c.power > 320 ? 1 : 0);
      if (wantEV) s += (c.pt === 'ev' ? 6 : -2);
      if (wantHybrid) s += (c.pt === 'hybrid' ? 5 : 0);
      if (wantLux) s += (['BMW', 'Mercedes', 'Lexus'].indexOf(c.brand) >= 0 ? 3 : 0);
      if (wantFirst) s += cheapScore * 3 + ecoScore * 1.5;
      if (wantHwy) s += ecoScore * 2 + (c.body === 'Sedan' || c.body === 'SUV' ? 0.5 : 0);
      if (wantCity) s += (c.body === 'Sedan' ? 1.5 : 0) + ecoScore * 1 + (c.priceFrom < 130000 ? 1 : 0);
      if (!wantEco && !wantFamily && !wantOff && !wantEV && !wantHybrid && !wantLux && !wantFirst && !wantHwy && !wantCity) {
        s += ecoScore * 2 + (c.priceFrom <= budget ? 1.5 : 0); // sensible default
      }
      s += c.rating * 0.25;
      return { car: c, s: s, flags: { wantEco: wantEco, wantFamily: wantFamily, wantOff: wantOff, wantEV: wantEV, wantHybrid: wantHybrid, wantLux: wantLux, wantFirst: wantFirst } };
    });
    scored.sort(function (a, b) { return b.s - a.s; });
    return scored.slice(0, 3).map(function (o) {
      return { car: o.car, reason: localReason(o.car, o.flags), tags: autoTags(o.car) };
    });
  }

  function parseBudget(t) {
    var k = t.match(/(\d{2,3})\s*k\b/);
    if (k) return parseInt(k[1], 10) * 1000;
    var full = t.match(/(\d{2,3}[, ]?\d{3})/);
    if (full) return parseInt(full[1].replace(/[, ]/g, ''), 10);
    return 0;
  }
  function localReason(c, f) {
    var tc = 'AED ' + fmt(c.tc) + '/mo true cost';
    if (f.wantEV && c.pt === 'ev') return 'An EV with low charging costs — about ' + tc + ' all-in, with strong tech and refinement.';
    if (f.wantFamily && c.seats >= 7) return c.seats + ' seats and serious space, at ' + tc + ' — practical for family duty.';
    if (f.wantOff && c.body === 'SUV') return 'Capable ' + c.power + ' hp SUV built for desert and weekend trips, ' + tc + '.';
    if (f.wantLux) return 'Premium ' + c.brand + ' feel without runaway costs — ' + tc + '.';
    if (f.wantFirst) return 'Affordable to buy and run at ' + tc + ' — an easy, low-risk first car.';
    if (f.wantEco) return 'One of the cheapest here to live with — just ' + tc + ' once everything is counted.';
    return 'A well-rounded pick at ' + tc + ', balancing price, space and running cost.';
  }
  function localSummary(picks, needs) {
    if (!picks.length) return 'Here are some strong options from the UAE line-up, ranked by what they truly cost to own.';
    var top = picks[0].car;
    return 'Based on your needs, the ' + top.brand + ' ' + top.model + ' stands out — about AED ' + fmt(top.tc) +
      '/month all-in. Here are three matches ranked by true cost to own, not just sticker price.';
  }
  function autoTags(c) {
    var tags = [];
    if (c.tc <= MINTC + (MAXTC - MINTC) * 0.34) tags.push('Low running cost');
    if (c.seats >= 7) tags.push('7 seats');
    if (c.pt === 'ev') tags.push('Electric');
    else if (c.pt === 'hybrid') tags.push('Hybrid');
    if (c.body === 'SUV' && tags.length < 2) tags.push('SUV');
    if (c.priceRating === 'great' && tags.length < 2) tags.push('Great price');
    if (!tags.length) tags.push(PT[c.pt]);
    return tags.slice(0, 2);
  }

  /* ---------- render ---------- */
  function recCard(p, rank) {
    var c = p.car;
    var name = c.brand + ' ' + c.model + ' ' + c.year;
    var rankCls = rank === 1 ? '' : rank === 2 ? 'r2' : 'r3';
    var rankLbl = rank === 1 ? '#1 best fit' : '#' + rank + ' match';
    var href = c.href || 'model.html';
    var mediaStyle = c.img ? ' style="background-image:url(\'' + c.img + '\');background-size:cover;background-position:center"' : '';
    return '<div class="rec-card' + (rank === 1 ? ' top' : '') + '">' +
      '<div class="rec-media' + (c.img ? '' : ' ph') + '"' + mediaStyle + '>' +
        '<span class="rec-rank ' + rankCls + '">' + rankLbl + '</span>' +
        (c.img ? '' : '<span class="ph-tag">' + c.brand + ' ' + c.model + '</span>') +
        '<a href="' + href + '" class="lc-media-link" aria-label="View ' + name + '"></a>' +
      '</div>' +
      '<div class="rec-body">' +
        '<span class="rec-mk">' + c.brand + ' · ' + PT[c.pt] + ' ' + c.body + ' · ' + c.year + '</span>' +
        '<div class="rec-titlerow"><h3><a href="' + href + '">' + c.model + '</a></h3>' +
          '<div class="rec-price"><div class="rp-from">From</div><div class="rp-amt">AED ' + fmt(c.priceFrom) + '</div></div></div>' +
        '<div class="rec-true"><span class="rt-v">AED ' + fmt(c.tc) + '</span><span class="rt-k">true cost / month</span></div>' +
        '<div class="rec-why"><div class="rw-ico"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v4M12 17v4M3 12h4M17 12h4M5.6 5.6l2.8 2.8M15.6 15.6l2.8 2.8M18.4 5.6l-2.8 2.8M8.4 15.6l-2.8 2.8"/></svg></div>' +
          '<div><div class="rw-k">Why this fits you</div><div class="rw-t">' + p.reason + '</div></div></div>' +
        '<div class="rec-tags">' + p.tags.map(function (t) { return '<span class="rtag">' + t + '</span>'; }).join('') + '</div>' +
        '<div class="rec-cta">' +
          '<button class="btn btn-primary" data-lead="best-price" data-lead-car="' + name + '">Get best price</button>' +
          '<a href="' + href + '" class="btn btn-ghost">View details</a>' +
        '</div>' +
      '</div></div>';
  }

  function renderResults(out, needs) {
    document.getElementById('summaryText').textContent = out.summary;
    document.getElementById('summarySrc').textContent = out.fromAI
      ? '✦ Generated by CarPrices.ae AI from your needs'
      : '✦ Matched from your needs and our true-cost model';
    document.getElementById('recGrid').innerHTML = out.picks.map(function (p, i) { return recCard(p, i + 1); }).join('');

    var fu = document.getElementById('followups');
    fu.innerHTML = out.followups.map(function (f) {
      var label = f.length > 40 ? f.slice(0, 38).replace(/\s+\S*$/, '') + '…' : f;
      return '<button class="qchip" data-fu="' + f.replace(/"/g, '&quot;') + '" title="' + f.replace(/"/g, '&quot;') + '">' + label + '</button>';
    }).join('');
    fu.querySelectorAll('button').forEach(function (b) {
      b.addEventListener('click', function () { run(state.lastNeeds + ' Also: ' + b.dataset.fu + '.'); });
    });

    var names = out.picks.map(function (p) { return p.car.brand + ' ' + p.car.model; }).join(', ');
    document.getElementById('allOffersBtn').setAttribute('data-lead-car', names);

    results.classList.add('on');
    try { localStorage.setItem('cp_concierge_last', JSON.stringify({ needs: needs })); } catch (e) {}
  }

  /* ---------- refine ---------- */
  document.getElementById('refineBtn').addEventListener('click', function () {
    var v = document.getElementById('refineInput').value.trim();
    if (!v) return;
    document.getElementById('refineInput').value = '';
    run(state.lastNeeds + ' Also: ' + v + '.');
  });
  document.getElementById('refineInput').addEventListener('keydown', function (e) {
    if (e.key === 'Enter') document.getElementById('refineBtn').click();
  });
  document.getElementById('compareBtn').addEventListener('click', function () { window.location.href = 'compare.html'; });
})();
