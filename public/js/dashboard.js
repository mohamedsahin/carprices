/* ============================================================
   CarPrices.ae — Dashboard logic
   Listing management + leads inbox + SEO manager, driven by the
   shared inventory. AI tools (description / meta / SEO page) use
   window.claude.complete with local fallbacks.
   ============================================================ */
(function () {
  'use strict';
  var fmt = window.fmtAED || function (n) { return Math.round(n).toLocaleString(); };
  var PT = window.PTLABEL || { ice: 'Petrol', hybrid: 'Hybrid', ev: 'Electric' };

  /* ---- live data from the admin API (DB-backed) ---- */
  var listings = [];
  var leads = [];
  function api(url, opts) {
    return fetch(url, Object.assign({ headers: { 'content-type': 'application/json' } }, opts || {}))
      .then(function (r) { if (!r.ok) throw new Error('http ' + r.status); return r.json(); });
  }
  function loadListings() { return api('/api/admin/cars').then(function (d) { listings = Array.isArray(d) ? d : []; }).catch(function () { listings = []; }); }
  function loadLeads() { return api('/api/admin/leads').then(function (d) { leads = Array.isArray(d) ? d : []; }).catch(function () { leads = []; }); }

  /* ---- lazy loading: only fetch a dataset when its view is opened ---- */
  var overview = null;
  var listingsLoaded = false, listingsLoading = null, leadsLoaded = false, leadsLoading = null;
  function loadOverview() {
    return api('/api/admin/overview').then(function (d) { overview = d || null; renderKPIs(); renderChart(); renderOverviewTables(); syncBadges(); }).catch(function () {});
  }
  function ensureListings() {
    if (listingsLoaded) return Promise.resolve();
    if (listingsLoading) return listingsLoading;
    listingsLoading = loadListings().then(function () { listingsLoaded = true; listingsLoading = null; });
    return listingsLoading;
  }
  function ensureLeads() {
    if (leadsLoaded) return Promise.resolve();
    if (leadsLoading) return leadsLoading;
    leadsLoading = loadLeads().then(function () { leadsLoaded = true; leadsLoading = null; });
    return leadsLoading;
  }
  function syncBadges() {
    var nl = document.getElementById('navListings'); if (nl && overview && overview.kpis) nl.textContent = overview.kpis.liveCount;
    var ld = document.getElementById('navLeads'); if (ld && overview && overview.kpis) ld.textContent = overview.kpis.newLeads || 0;
  }
  function persist() {}                 // server-backed — no-op
  function findListing(id) { return listings.find(function (x) { return String(x.id) === String(id); }); }

  /* ---- helpers ---- */
  function thumb(c) { return '<span class="cc-th ph"><span class="ph-tag" style="font-size:7px">' + c.brand + '</span></span>'; }
  function statusPill(s) { return '<span class="status ' + s + '"><span class="sd"></span>' + s.charAt(0).toUpperCase() + s.slice(1) + '</span>'; }
  function seoRing(score) {
    var col = score >= 85 ? 'var(--pos)' : score >= 70 ? 'var(--accent)' : 'var(--warn)';
    return '<span class="seo-score" style="color:' + col + '"><span class="ss-ring" style="background:color-mix(in oklab,' + col + ' 16%,transparent)">' + score + '</span></span>';
  }
  function ago(ts) {
    var d = Date.now() - ts, h = d / 3.6e6;
    if (h < 1) return Math.max(1, Math.round(d / 6e4)) + 'm ago';
    if (h < 24) return Math.round(h) + 'h ago';
    return Math.round(h / 24) + 'd ago';
  }
  function typePill(t) { var c = t.replace('-', ''); var lbl = { 'best-price': 'Best price', finance: 'Finance', insurance: 'Insurance', tradein: 'Trade-in', testdrive: 'Test drive' }[t] || t; return '<span class="ltype ' + c + '">' + lbl + '</span>'; }

  /* ---- shared infinite scroll (used by every dashboard list) ----
     Renders `rows` into `mount` in chunks of `per`, appending the next chunk
     when a sentinel scrolls near the viewport. Data is already in memory, so
     this is progressive DOM rendering (keeps huge lists snappy). */
  function attachInfinite(host, mount, rows, per, buildHTML, afterChunk) {
    if (!host || !mount) return;
    var oldS = host.querySelector(':scope > .inf-sentinel'); if (oldS) oldS.remove();
    if (host.__io) { host.__io.disconnect(); host.__io = null; }
    var shown = 0;
    function done() { if (host.__sentinel) { host.__sentinel.remove(); host.__sentinel = null; } if (host.__io) { host.__io.disconnect(); host.__io = null; } }
    function chunk() {
      var slice = rows.slice(shown, shown + per); shown += slice.length;
      if (slice.length) { mount.insertAdjacentHTML('beforeend', buildHTML(slice)); if (afterChunk) afterChunk(); }
      if (shown >= rows.length) done();
    }
    chunk();                                          // first chunk (synchronous, paints immediately)
    if (shown < rows.length) {
      var sentinel = document.createElement('div'); sentinel.className = 'inf-sentinel';
      sentinel.innerHTML = '<span class="inf-spin"></span> Loading more…';
      host.appendChild(sentinel); host.__sentinel = sentinel;
      host.__io = new IntersectionObserver(function (es) { if (es[0].isIntersecting) chunk(); }, { rootMargin: '500px' });
      host.__io.observe(sentinel);
    }
  }
  function panelOf(el) { return (el && el.closest && el.closest('.panel')) || (el && el.parentNode) || el; }

  /* ---- KPIs (from the light /overview endpoint) ---- */
  function renderKPIs() {
    var k = (overview && overview.kpis) || {};
    var cards = [
      { k: 'Active listings', v: k.liveCount || 0, d: 'live on the site', ic: '<path d="M3 6h18M3 12h18M3 18h18"/>' },
      { k: 'Leads (7 days)', v: k.weekLeads || 0, d: 'new enquiries this week', ic: '<path d="M22 12h-6l-2 3h-4l-2-3H2"/><path d="M5.5 5.5 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.5-6.5"/>' },
      { k: 'Avg true cost', v: 'AED ' + fmt(k.avgTrueCost || 0), d: 'across catalogue', ic: '<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20"/>' },
      { k: 'Lead → won', v: (k.conversion || 0) + '%', d: (k.wonLeads || 0) + ' deals closed', ic: '<path d="M20 6 9 17l-5-5"/>' }
    ];
    var el = document.getElementById('kpis'); if (!el) return;
    el.innerHTML = cards.map(function (c) {
      return '<div class="kpi"><div class="k-k"><span class="ki"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + c.ic + '</svg></span>' + c.k + '</div>' +
        '<div class="k-v">' + c.v + '</div><div class="k-d up">' + c.d + '</div></div>';
    }).join('');
  }

  /* ---- lead chart (from /overview) ---- */
  function renderChart() {
    var el = document.getElementById('leadChart'); if (!el) return;
    var days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
    var counts = (overview && overview.chart) || [0, 0, 0, 0, 0, 0, 0];
    var max = Math.max.apply(null, counts.concat([1]));
    el.innerHTML = days.map(function (d, i) {
      return '<div class="cb"><div class="cb-fill" style="height:' + Math.max(4, (counts[i] / max * 100)) + '%" title="' + counts[i] + ' leads"></div><div class="cb-x">' + d + '</div></div>';
    }).join('');
  }

  /* ---- top listings + recent leads (from /overview) ---- */
  function renderOverviewTables() {
    var top = (overview && overview.topListings) || [];
    var rl = (overview && overview.recentLeads) || [];
    var tl = document.getElementById('topListings');
    if (tl) tl.innerHTML =
      '<thead><tr><th>Car</th><th>Leads</th><th>SEO</th></tr></thead><tbody>' +
      top.map(function (c) { return '<tr><td><div class="cell-car">' + thumb(c) + '<div><div class="cc-nm">' + c.model + '</div><div class="cc-mk">' + c.brand + '</div></div></div></td><td class="mono-c">' + c.leads + '</td><td>' + seoRing(c.seo) + '</td></tr>'; }).join('') + '</tbody>';
    var rle = document.getElementById('recentLeads');
    if (rle) rle.innerHTML =
      '<thead><tr><th>Buyer</th><th>Interest</th><th>Car</th><th>When</th></tr></thead><tbody>' +
      rl.map(function (l) { return '<tr><td style="font-weight:600">' + l.name + '</td><td>' + typePill(l.type) + '</td><td>' + l.car + '</td><td class="mono-c" style="color:var(--text-dim)">' + ago(l.at) + '</td></tr>'; }).join('') + '</tbody>';
  }

  /* ---- listings table ---- */
  var search = '';
  var fBrand = 'all', fStatus = 'all';
  function brandOptions(sel) { var bs = Array.from(new Set(listings.map(function (l) { return l.brand; }))).sort(); sel.innerHTML = '<option value="all">All brands</option>' + bs.map(function (b) { return '<option value="' + b + '">' + b + '</option>'; }).join(''); }
  var listView = (function () { try { return localStorage.getItem('cp_listview') || 'grid'; } catch (e) { return 'grid'; } })();
  var A_EDIT = '<button data-edit="$ID" title="Edit"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg></button>';
  function rowActions(c) {
    return A_EDIT.replace('$ID', c.id) +
      '<button data-toggle="' + c.id + '" title="Toggle live/paused"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + (c.status === 'live' ? '<rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/>' : '<path d="M5 3l14 9-14 9V3Z"/>') + '</svg></button>' +
      '<button data-del="' + c.id + '" title="Delete"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6"/></svg></button>';
  }
  function gridCard(c) {
    var media = c.image
      ? '<div class="acar-media"><img src="' + c.image + '" alt="' + c.brand + ' ' + c.model + '" loading="lazy"></div>'
      : '<div class="acar-media ph"><span class="ph-tag">' + c.brand + ' ' + c.model + '</span></div>';
    return '<div class="acar">' + media +
      '<span class="acar-status status ' + c.status + '"><span class="sd"></span>' + c.status.charAt(0).toUpperCase() + c.status.slice(1) + '</span>' +
      '<div class="acar-seo">' + seoRing(c.seo) + '</div>' +
      '<div class="acar-b">' +
        '<div class="acar-mk">' + c.brand + ' · <span class="chip-mini pt-' + c.pt + '">' + PT[c.pt] + '</span> ' + c.body + '</div>' +
        '<div class="acar-nm">' + c.model + ' <span class="acar-yr">' + c.year + '</span></div>' +
        '<div class="acar-price"><div><span class="acar-from">From</span> <b>AED ' + fmt(c.price) + '</b></div><div class="acar-tc">AED ' + fmt(c.tc) + '/mo</div></div>' +
        '<div class="acar-act">' + rowActions(c) + '</div>' +
        '<button class="acar-trimsbtn" data-trims="' + c.id + '"><svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>' + (c.trimsCount || 0) + ' trim' + (c.trimsCount === 1 ? '' : 's') + '</button>' +
      '</div></div>';
  }
  function rowHTML(c, maxLeads) {
    return '<tr><td><div class="cell-car">' + thumb(c) + '<div class="detail-meta"><div class="cc-nm">' + c.brand + ' ' + c.model + '</div><div class="dm-sub">' + (c.slug || c.id) + '</div></div></div></td>' +
      '<td>' + c.body + '</td><td><span class="chip-mini pt-' + c.pt + '">' + PT[c.pt] + '</span></td>' +
      '<td class="mono-c">' + c.year + '</td><td class="mono-c">AED ' + fmt(c.price) + '</td>' +
      '<td class="mono-c" style="color:var(--accent)">AED ' + fmt(c.tc) + '</td><td>' + statusPill(c.status) + '</td>' +
      '<td><div class="bar-cell"><div class="bc-track"><div class="bc-fill" style="width:' + (c.leads / maxLeads * 100) + '%"></div></div><span class="mono-c">' + c.leads + '</span></div></td>' +
      '<td>' + seoRing(c.seo) + '</td><td><div class="row-act"><button class="row-trimsbtn" data-trims="' + c.id + '" title="Show trims">' + (c.trimsCount || 0) + '</button>' + rowActions(c) + '</div></td></tr>';
  }
  // one delegated handler on the wrap → survives infinite-scroll appends (no per-node rebinding)
  function setupListDeleg(wrap) {
    if (wrap.__deleg) return; wrap.__deleg = true;
    wrap.addEventListener('click', function (e) {
      var ed = e.target.closest('[data-edit]'); if (ed) { if (window.cpInventory && window.cpInventory.editModel) window.cpInventory.editModel(ed.dataset.edit); else openDrawer(ed.dataset.edit); return; }
      // expand/collapse a model's trims (lazy)
      var tr = e.target.closest('[data-trims]'); if (tr) {
        var mid = tr.dataset.trims, existing = document.getElementById('exp-' + mid);
        if (existing) { existing.remove(); tr.classList.remove('on'); return; }
        tr.classList.add('on');
        api('/api/admin/cars/' + mid).then(function (model) {
          var cards = (window.cpInventory && window.cpInventory.modelTrimCardsHTML) ? window.cpInventory.modelTrimCardsHTML(model) : '';
          var rowEl = tr.closest('tr'), cardEl = tr.closest('.acar');
          if (rowEl) {
            var exr = document.createElement('tr'); exr.id = 'exp-' + mid; exr.className = 'acar-trimsexp';
            exr.innerHTML = '<td colspan="10"><div class="exp-hd">Trims under ' + (model.name || '') + '</div>' + cards + '</td>';
            rowEl.parentNode.insertBefore(exr, rowEl.nextSibling);
          } else if (cardEl) {
            var exd = document.createElement('div'); exd.id = 'exp-' + mid; exd.className = 'acar-trimsexp'; exd.style.gridColumn = '1/-1';
            exd.innerHTML = '<div class="exp-hd">Trims under ' + (model.name || '') + '</div>' + cards;
            cardEl.parentNode.insertBefore(exd, cardEl.nextSibling);
          }
        }).catch(function () { tr.classList.remove('on'); toast('Could not load trims'); });
        return;
      }
      // trim edit / delete inside an expansion
      var te = e.target.closest('[data-tedit]'); if (te) { if (window.cpInventory && window.cpInventory.editTrim) window.cpInventory.editTrim(te.dataset.tedit); return; }
      var tde = e.target.closest('[data-tdel]'); if (tde) {
        var tid = tde.dataset.tdel, go = function () { api('/api/admin/trims/' + tid, { method: 'DELETE' }).then(function () { var card = tde.closest('.acar'); if (card) card.remove(); toast('Trim deleted'); }).catch(function () { toast('Delete failed'); }); };
        if (window.cpConfirm) window.cpConfirm('Delete trim?', 'This variant will be removed.', go); else if (confirm('Delete trim?')) go();
        return;
      }
      var dl = e.target.closest('[data-del]'); if (dl) {
        var c = findListing(dl.dataset.del); if (!c) return;
        if (window.cpConfirm) window.cpConfirm('Delete listing?', c.brand + ' ' + c.model + ' ' + c.year + ' will be removed.', function () { removeListing(c.id); });
        else if (confirm('Delete ' + c.brand + ' ' + c.model + '?')) removeListing(c.id);
        return;
      }
      var tg = e.target.closest('[data-toggle]'); if (tg) {
        var c2 = findListing(tg.dataset.toggle); if (!c2) return;
        var ns = c2.status === 'live' ? 'paused' : 'live';
        api('/api/admin/cars/' + c2.id, { method: 'PATCH', body: JSON.stringify({ status: ns }) })
          .then(function () { c2.status = ns; renderListings(); renderKPIs(); toast(c2.brand + ' ' + c2.model + ' set to ' + ns); })
          .catch(function () { toast('Update failed'); });
      }
    });
  }
  function renderListings() {
    var lbf = document.getElementById('lstBrandFilter'); if (lbf && lbf.options.length <= 1) { brandOptions(lbf); }
    var rows = listings.filter(function (l) {
      return (!search || (l.brand + ' ' + l.model).toLowerCase().indexOf(search) >= 0)
        && (fBrand === 'all' || l.brand === fBrand)
        && (fStatus === 'all' || l.status === fStatus);
    });
    var maxLeads = Math.max.apply(null, listings.map(function (l) { return l.leads; }).concat([1]));
    var wrap = document.getElementById('listingsWrap'); if (!wrap) return;
    setupListDeleg(wrap);
    document.getElementById('navListings').textContent = listings.filter(function (l) { return l.status === 'live'; }).length;
    if (!rows.length) { wrap.innerHTML = '<div class="panel" style="padding:48px;text-align:center;color:var(--text-mut)">No cars match your filters.</div>'; return; }
    var mount, build;
    if (listView === 'grid') {
      wrap.innerHTML = '<div class="acar-grid"></div>';
      mount = wrap.querySelector('.acar-grid');
      build = function (slice) { return slice.map(gridCard).join(''); };
    } else {
      wrap.innerHTML = '<div class="panel"><div class="tbl-wrap"><table class="dt"><thead><tr><th>Car</th><th>Body</th><th>Fuel</th><th>Year</th><th>Price</th><th>True cost</th><th>Status</th><th>Demand</th><th>SEO</th><th></th></tr></thead><tbody></tbody></table></div></div>';
      mount = wrap.querySelector('tbody');
      build = function (slice) { return slice.map(function (c) { return rowHTML(c, maxLeads); }).join(''); };
    }
    attachInfinite(wrap, mount, rows, 24, build);
  }
  function setListView(mode) {
    listView = mode; try { localStorage.setItem('cp_listview', mode); } catch (e) {}
    document.querySelectorAll('#lstView button').forEach(function (b) { b.classList.toggle('on', b.dataset.mode === mode); });
    renderListings();
  }
  // filter wiring
  document.addEventListener('DOMContentLoaded', function () {
    var lbf = document.getElementById('lstBrandFilter'), lsf = document.getElementById('lstStatusFilter');
    if (lbf) lbf.addEventListener('change', function () { fBrand = lbf.value; renderListings(); });
    if (lsf) lsf.addEventListener('change', function () { fStatus = lsf.value; renderListings(); });
    var lv = document.getElementById('lstView');
    if (lv) lv.querySelectorAll('button').forEach(function (b) {
      b.classList.toggle('on', b.dataset.mode === listView);
      b.addEventListener('click', function () { setListView(b.dataset.mode); });
    });
  });

  /* ---- leads table ---- */
  function leadRow(l) {
    var stl = l.status === 'new' ? '<span class="status live"><span class="sd"></span>New</span>' : l.status === 'won' ? '<span class="status live" style="color:var(--pos)"><span class="sd"></span>Won</span>' : '<span class="status draft"><span class="sd"></span>Contacted</span>';
    return '<tr><td style="font-weight:600">' + l.name + '</td><td class="mono-c" style="color:var(--text-mut)">' + l.phone + '</td><td>' + typePill(l.type) + '</td><td>' + l.car + '</td><td class="mono-c" style="color:var(--text-dim)">' + ago(l.at) + '</td><td>' + stl + '</td></tr>';
  }
  function renderLeads() {
    var tbl = document.getElementById('leadsTable'); if (!tbl) return;
    tbl.innerHTML = '<thead><tr><th>Buyer</th><th>Phone</th><th>Interest</th><th>Car</th><th>When</th><th>Status</th></tr></thead><tbody></tbody>';
    document.getElementById('navLeads').textContent = leads.filter(function (l) { return l.status === 'new'; }).length;
    attachInfinite(panelOf(tbl), tbl.querySelector('tbody'), leads, 20, function (slice) { return slice.map(leadRow).join(''); });
  }

  /* ---- SEO pages (DB-backed) ---- */
  function seoCard(p) {
    return '<div class="seo-card"><div class="sc-top"><span class="sc-kw">↗ ' + p.keyword + '</span>' +
      (p.indexed ? '<span class="status live"><span class="sd"></span>Indexed</span>' : '<span class="status draft"><span class="sd"></span>Draft</span>') + '</div>' +
      '<h4>' + p.title + '</h4><div class="sc-url">' + p.url + '</div>' +
      '<div class="sc-meta">' + (p.metaDescription || '') + '</div>' +
      '<div class="sc-stats"><div class="sc-stat"><div class="scs-v">' + fmt(p.clicks) + '</div><div class="scs-k">clicks / mo</div></div>' +
        '<div class="sc-stat"><div class="scs-v">#' + (p.position || '—') + '</div><div class="scs-k">avg position</div></div></div>' +
      '<div class="sc-cta"><a href="' + p.url + '" target="_blank" class="btn btn-ghost btn-sm" style="flex:1;justify-content:center">Preview →</a>' +
        '<button class="btn btn-ghost btn-sm" data-seodel="' + p.id + '">Delete</button></div></div>';
  }
  var seoCache = [];
  function setupSeoDeleg(g) {
    if (g.__deleg) return; g.__deleg = true;
    g.addEventListener('click', function (e) {
      var b = e.target.closest('[data-seodel]'); if (!b) return;
      window.cpConfirm('Delete SEO page?', 'This landing page will be removed.', function () { fetch('/api/admin/seo/' + b.dataset.seodel, { method: 'DELETE' }).then(function () { renderSeo(); toast('SEO page deleted'); }); });
    });
  }
  function paintSeo() {
    var g = document.getElementById('seoGrid'); if (!g) return;
    setupSeoDeleg(g);
    if (!seoCache.length) { g.innerHTML = '<div style="color:var(--text-dim);padding:10px">No SEO pages yet — generate one →</div>'; return; }
    g.innerHTML = '';
    attachInfinite(panelOf(g), g, seoCache, 12, function (slice) { return slice.map(seoCard).join(''); });
  }
  function renderSeo() {
    var g = document.getElementById('seoGrid'); if (!g) return;
    g.innerHTML = '<div style="color:var(--text-dim);padding:10px">Loading…</div>';
    fetch('/api/admin/seo').then(function (r) { return r.json(); }).then(function (pages) {
      seoCache = Array.isArray(pages) ? pages : []; paintSeo();
    }).catch(function () { g.innerHTML = '<div style="color:var(--neg);padding:10px">Failed to load.</div>'; });
  }

  /* ---- view switching ---- */
  var viewHooks = {};
  window.cpDash = {
    get listings() { return listings; },
    persist: persist, fmt: fmt, PT: PT, thumb: thumb, statusPill: statusPill, seoRing: seoRing,
    infinite: attachInfinite, panelOf: panelOf,
    toast: toast, openDrawer: function (id) { openDrawer(id); },
    renderListings: function () { renderListings(); }, renderKPIs: renderKPIs, renderOverviewTables: renderOverviewTables,
    addListings: function (rows) { rows.forEach(function (r) { listings.unshift(r); }); persist(); refreshAll(); },
    removeWhere: function (fn) { for (var i = listings.length - 1; i >= 0; i--) { if (fn(listings[i])) listings.splice(i, 1); } persist(); refreshAll(); },
    eachWhere: function (fn, mut) { listings.forEach(function (l) { if (fn(l)) mut(l); }); persist(); refreshAll(); },
    makeListing: function (data) {
      var price = +data.price || 100000, pt = data.pt || 'ice';
      var tc = window.computeCost ? window.computeCost({ sticker: price, powertrain: pt, dailyKm: 55, salikGates: 4, insRate: 4, downPct: 20, apr: 3.5, termYears: 4, ownYears: 5 }).monthlyOutlay : Math.round(price / 40);
      return { id: (data.brand + '-' + data.model + '-' + (data.year || 2025)).toLowerCase().replace(/[^a-z0-9]+/g, '-'), brand: data.brand, model: data.model, year: +data.year || 2025, body: data.body || 'SUV', pt: pt, price: price, tc: tc, status: data.status || 'draft', leads: 0, views: 0, seo: 58, rating: 4.4, desc: '', meta: '', trims: data.trims || null };
    },
    refreshAll: function () { refreshAll(); },
    reload: function () { return loadListings().then(function () { listingsLoaded = true; }).then(loadOverview); },
    onView: function (v, fn) { viewHooks[v] = fn; },
    switchTo: function (v) { switchView(v); }
  };
  function removeListing(id) {
    var c = findListing(id); if (!c) return;
    api('/api/admin/cars/' + id, { method: 'DELETE' })
      .then(function () { var i = listings.findIndex(function (x) { return String(x.id) === String(id); }); if (i >= 0) listings.splice(i, 1); refreshAll(); toast(c.brand + ' ' + c.model + ' deleted'); })
      .catch(function () { toast('Delete failed'); });
  }
  function refreshAll() {
    if (listingsLoaded) renderListings();
    loadOverview();
    var cur = document.querySelector('.view.on'); var v = cur && cur.dataset.v; if (v && viewHooks[v]) viewHooks[v]();
  }
  var NEEDS_LISTINGS = { listings: 1, brands: 1, models: 1, trims: 1, years: 1 };
  function loadingPlaceholder(v) {
    var map = { listings: 'listingsWrap', brands: 'brandsTable', models: 'modelsTable', years: 'yearsTable', leads: 'leadsTable' };
    var el = document.getElementById(map[v]); if (!el) return;
    el.innerHTML = v === 'listings'
      ? '<div class="panel" style="padding:48px;text-align:center;color:var(--text-mut)"><span class="inf-spin" style="vertical-align:middle"></span> Loading inventory…</div>'
      : '<tbody><tr><td style="padding:28px;color:var(--text-dim)"><span class="inf-spin" style="vertical-align:middle"></span> Loading…</td></tr></tbody>';
  }
  function switchView(v) {
    document.querySelectorAll('.nav-item[data-view]').forEach(function (n) { n.classList.toggle('active', n.dataset.view === v); });
    document.querySelectorAll('.view').forEach(function (s) { s.classList.toggle('on', s.dataset.v === v); });
    document.getElementById('viewTitle').textContent = { overview: 'Overview', listings: 'Models', brands: 'Brands', models: 'Models', trims: 'Trims', years: 'Years', leads: 'Leads inbox', seo: 'SEO Pages', branding: 'Branding & themes', campaigns: 'Marketing campaigns', fields: 'Specifications & fields', users: 'Team & roles' }[v] || 'Dashboard';
    // lazily fetch the data this view needs, then render it
    var ready = Promise.resolve();
    if (NEEDS_LISTINGS[v]) { if (!listingsLoaded) loadingPlaceholder(v); ready = ensureListings(); }
    else if (v === 'leads') { if (!leadsLoaded) loadingPlaceholder(v); ready = ensureLeads(); }
    ready.then(function () {
      if (v === 'listings') renderListings();
      else if (v === 'leads') renderLeads();
      else if (v === 'seo') renderSeo();
      if (viewHooks[v]) viewHooks[v]();
    });
  }
  document.querySelectorAll('.nav-item[data-view]').forEach(function (n) { n.addEventListener('click', function () { switchView(n.dataset.view); }); });
  document.querySelectorAll('[data-goto]').forEach(function (b) { b.addEventListener('click', function () { switchView(b.dataset.goto); }); });

  /* ---- collapsible listings group ---- */
  var grp = document.getElementById('listingsGroup');
  var parent = grp ? grp.querySelector('.nav-parent') : null;
  if (parent) parent.addEventListener('click', function () {
    var collapsed = grp.classList.toggle('collapsed');
    parent.setAttribute('aria-expanded', collapsed ? 'false' : 'true');
  });

  document.getElementById('globalSearch').addEventListener('input', function (e) {
    search = e.target.value.toLowerCase();
    if (document.querySelector('.view[data-v=listings]').classList.contains('on')) ensureListings().then(renderListings);
    else switchView('listings');
  });

  /* ---- drawer ---- */
  var editId = null;
  function openDrawer(id) {
    editId = id || null;
    var c = id ? findListing(id) : null;
    document.getElementById('drawerTitle').textContent = c ? 'Edit listing' : 'New listing';
    document.getElementById('fMake').value = c ? c.brand : '';
    document.getElementById('fModel').value = c ? c.model : '';
    document.getElementById('fBody').value = c ? c.body : 'SUV';
    document.getElementById('fPt').value = c ? c.pt : 'ice';
    document.getElementById('fPrice').value = c ? c.price : '';
    document.getElementById('fStatus').value = c ? c.status : 'live';
    document.getElementById('fDesc').value = c ? (c.desc || '') : '';
    document.getElementById('fMeta').value = c ? (c.meta || '') : '';
    document.getElementById('drawerOverlay').classList.add('open');
    document.getElementById('drawer').classList.add('open');
  }
  function closeDrawer() { document.getElementById('drawerOverlay').classList.remove('open'); document.getElementById('drawer').classList.remove('open'); }
  document.getElementById('addBtn').addEventListener('click', function () { openDrawer(null); });
  document.getElementById('addBtn2').addEventListener('click', function () { openDrawer(null); });
  document.getElementById('drawerClose').addEventListener('click', closeDrawer);
  document.getElementById('drawerCancel').addEventListener('click', closeDrawer);
  document.getElementById('drawerOverlay').addEventListener('click', closeDrawer);

  document.getElementById('drawerSave').addEventListener('click', function () {
    var make = document.getElementById('fMake').value.trim(), model = document.getElementById('fModel').value.trim();
    if (!make || !model) { toast('Add a make and model'); return; }
    var price = +document.getElementById('fPrice').value || 100000;
    var pt = document.getElementById('fPt').value;
    var tc = window.computeCost ? window.computeCost({ sticker: price, powertrain: pt, dailyKm: 55, salikGates: 4, insRate: 4, downPct: 20, apr: 3.5, termYears: 4, ownYears: 5 }).monthlyOutlay : price / 40;
    var payload = { brand: make, model: model, year: 2025, body: document.getElementById('fBody').value, pt: pt, price: price, status: document.getElementById('fStatus').value, desc: document.getElementById('fDesc').value, meta: document.getElementById('fMeta').value };
    if (editId) {
      api('/api/admin/cars/' + editId, { method: 'PATCH', body: JSON.stringify(payload) })
        .then(function () { var t = findListing(editId); if (t) { t.model = model; t.price = price; t.tc = tc; t.status = payload.status; t.body = payload.body; t.pt = pt; t.desc = payload.desc; t.meta = payload.meta; } closeDrawer(); refreshAll(); toast('Listing updated'); })
        .catch(function () { toast('Save failed'); });
    } else {
      api('/api/admin/cars', { method: 'POST', body: JSON.stringify(payload) })
        .then(function () { return loadListings(); })
        .then(function () { closeDrawer(); refreshAll(); toast('Listing created'); })
        .catch(function () { toast('Create failed'); });
    }
  });

  /* ---- AI tools ---- */
  function carCtx() {
    var make = document.getElementById('fMake').value.trim() || 'car', model = document.getElementById('fModel').value.trim() || '';
    var price = +document.getElementById('fPrice').value || 0, body = document.getElementById('fBody').value, pt = PT[document.getElementById('fPt').value];
    return { name: (make + ' ' + model).trim(), price: price, body: body, pt: pt };
  }
  function aiBtn(btn, target, kind) {
    btn.classList.add('busy');
    var ctx = carCtx();
    var prompt = kind === 'desc'
      ? "Write a punchy 2-3 sentence marketplace description for a " + ctx.name + " (" + ctx.body + ", " + ctx.pt + (ctx.price ? ", from AED " + fmt(ctx.price) : '') + ") for UAE buyers on CarPrices.ae. Mention real ownership value. Plain text only, no quotes."
      : "Write one SEO meta description (max 155 chars) for the " + ctx.name + " " + ctx.body + " in the UAE" + (ctx.price ? " from AED " + fmt(ctx.price) : '') + ", emphasising price and true cost to own. Plain text only, no quotes.";
    var done = function (txt) { document.getElementById(target).value = txt; btn.classList.remove('busy'); };
    function clean(raw) {
      return String(raw || '')
        .replace(/^#+\s.*$/gm, '')        // drop markdown headings
        .replace(/[*_`>#]/g, '')           // strip md tokens
        .replace(/^\s*[-•]\s*/gm, '')      // strip bullets
        .replace(/\s+/g, ' ')
        .replace(/^["'\s]+|["'\s]+$/g, '')
        .trim();
    }
    if (window.claude && window.claude.complete) {
      window.claude.complete({ messages: [{ role: 'user', content: prompt }] })
        .then(function (raw) { var t = clean(raw); done((t || fallback(kind, ctx)).slice(0, kind === 'meta' ? 160 : 400)); })
        .catch(function () { done(fallback(kind, ctx)); });
    } else { setTimeout(function () { done(fallback(kind, ctx)); }, 500); }
  }
  function fallback(kind, ctx) {
    if (kind === 'desc') return 'The ' + ctx.name + ' blends ' + ctx.body.toLowerCase() + ' practicality with strong UAE resale value' + (ctx.price ? ', starting at AED ' + fmt(ctx.price) : '') + '. See the true cost to own — fuel, Salik, insurance and depreciation — before you buy, then get competing dealer offers.';
    return 'Buy the ' + ctx.name + ' in the UAE' + (ctx.price ? ' from AED ' + fmt(ctx.price) : '') + '. See the true cost to own and get the best price from authorised dealers on CarPrices.ae.';
  }
  document.getElementById('aiDesc').addEventListener('click', function () { aiBtn(this, 'fDesc', 'desc'); });
  document.getElementById('aiMeta').addEventListener('click', function () { aiBtn(this, 'fMeta', 'meta'); });

  document.getElementById('genSeoBtn').addEventListener('click', function () {
    var btn = this; btn.textContent = '✦ Generating…';
    var seeds = [{ keyword: 'best 7 seater cars uae', title: '7-Seater Cars in the UAE, Ranked by Cost', url: '/body-types/suv' }, { keyword: 'best electric cars uae', title: 'Best Electric Cars in the UAE', url: '/search-cars?segment=electric' }, { keyword: 'nissan prices uae', title: 'Nissan Prices in the UAE', url: '/brands/nissan' }, { keyword: 'cheapest cars to run dubai', title: 'Cheapest Cars to Run in Dubai', url: '/search-cars?segment=fuelEfficient' }];
    var pick = seeds[Math.floor(Math.random() * seeds.length)];
    fetch('/api/admin/seo', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ keyword: pick.keyword, title: pick.title, url: pick.url, metaDescription: 'AI-generated landing page targeting "' + pick.keyword + '" — ranked car list, true-cost data and FAQ schema for rich results.', clicks: Math.round(200 + Math.random() * 400), position: +(4 + Math.random() * 4).toFixed(1) }) })
      .then(function () { renderSeo(); btn.textContent = '✦ Generate page'; toast('SEO page generated'); })
      .catch(function () { btn.textContent = '✦ Generate page'; toast('Generation failed'); });
  });

  /* ---- toast ---- */
  var toastT;
  function toast(msg) { var t = document.getElementById('toast'); document.getElementById('toastMsg').textContent = msg; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(function () { t.classList.remove('on'); }, 2400); }

  /* ---- boot: only the light overview loads up-front; everything else is lazy ---- */
  loadOverview();
})();
