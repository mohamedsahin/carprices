/* ============================================================
   CarPrices.ae — Marketing Campaigns (admin)
   Create themed promo campaigns, track reach/clicks/leads/ROI, and
   launch one to the live site (reuses the branding banner + theme).
   ============================================================ */
(function () {
  'use strict';
  if (!document.querySelector('.view[data-v="campaigns"]')) return;
  var fmt = window.fmtAED || function (n) { return Math.round(n).toLocaleString(); };

  function hexToRgb(h) { h = h.replace('#', ''); if (h.length === 3) h = h.split('').map(function (c) { return c + c; }).join(''); var n = parseInt(h, 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
  function rgbToHex(r, g, b) { return '#' + [r, g, b].map(function (v) { return Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0'); }).join(''); }
  function darken(h, a) { var c = hexToRgb(h); return rgbToHex(c[0] * (1 - a), c[1] * (1 - a), c[2] * (1 - a)); }
  function quad(h) { var c = hexToRgb(h); return [h, darken(h, 0.12), darken(h, 0.28), c[0] + ' ' + c[1] + ' ' + c[2]]; }

  var camps = [];
  function api(url, opts) { return fetch(url, Object.assign({ headers: { 'content-type': 'application/json' } }, opts || {})).then(function (r) { if (!r.ok) throw new Error('http ' + r.status); return r.json(); }); }
  function mapC(c) { return { id: c.id, name: c.name, banner: c.banner || '', cta: c.cta || '', color: c.color || '#2e9bff', channels: c.channels || [], status: c.status || 'scheduled', budget: c.budget || 0, spent: c.spent || 0, impressions: c.impressions || 0, clicks: c.clicks || 0, leads: c.leads || 0, start: c.startsAt ? String(c.startsAt).slice(0, 10) : '', end: c.endsAt ? String(c.endsAt).slice(0, 10) : '', published: [] }; }
  function load() { return api('/api/admin/campaigns').then(function (d) { camps = d.map(mapC); }).catch(function () { camps = []; }); }
  function persist() {}  // server-backed
  function findC(id) { return camps.find(function (x) { return String(x.id) === String(id); }); }
  function revenue(c) { return c.leads * 1850; } // illustrative AED value per lead
  function roi(c) { return c.spent > 0 ? Math.round((revenue(c) - c.spent) / c.spent * 100) : 0; }

  /* ---- ad-platform integrations (Google Ads + Meta) ---- */
  var PLATFORMS = { google: { name: 'Google Ads', logo: 'google', mark: '<span style="background:conic-gradient(from -45deg,#ea4335,#fbbc05,#34a853,#4285f4);-webkit-background-clip:text;background-clip:text;color:transparent;font-weight:900">G</span>' }, meta: { name: 'Meta Business', logo: 'meta', mark: '∞' } };
  var integ = (function () { try { return JSON.parse(localStorage.getItem('cp_integrations') || 'null') || { google: null, meta: null }; } catch (e) { return { google: null, meta: null }; } })();
  function saveInteg() { try { localStorage.setItem('cp_integrations', JSON.stringify(integ)); } catch (e) {} }
  function acctId(p) { return (p === 'google' ? '512-' : 'act_') + Math.floor(1e9 + Math.random() * 9e9); }

  function renderInteg() {
    var box = document.getElementById('integrations');
    box.innerHTML = ['google', 'meta'].map(function (k) {
      var p = PLATFORMS[k], conn = integ[k];
      return '<div class="intg-card"><div class="intg-logo ' + p.logo + '">' + (k === 'google' ? p.mark : '<span style="color:#fff;font-weight:900">' + p.mark + '</span>') + '</div>' +
        '<div class="intg-info"><div class="in-nm">' + p.name + '</div>' +
          (conn ? '<div class="in-st ok"><span class="sd"></span>Connected · ' + conn + '</div>' : '<div class="in-st"><span class="sd"></span>Not connected</div>') +
        '</div>' +
        '<button class="btn ' + (conn ? 'btn-ghost' : 'btn-primary') + ' btn-sm" data-conn="' + k + '">' + (conn ? 'Disconnect' : 'Connect') + '</button></div>';
    }).join('');
    box.querySelectorAll('[data-conn]').forEach(function (b) {
      b.addEventListener('click', function () {
        var k = b.dataset.conn;
        if (integ[k]) { integ[k] = null; toast(PLATFORMS[k].name + ' disconnected'); }
        else { b.textContent = 'Connecting…'; setTimeout(function () { integ[k] = acctId(k); saveInteg(); renderInteg(); toast(PLATFORMS[k].name + ' connected'); }, 700); return; }
        saveInteg(); renderInteg();
      });
    });
  }

  /* ---- KPIs ---- */
  function renderKpis() {
    var live = camps.filter(function (c) { return c.status === 'live'; });
    var reach = camps.reduce(function (s, c) { return s + c.impressions; }, 0);
    var leads = camps.reduce(function (s, c) { return s + c.leads; }, 0);
    var spent = camps.reduce(function (s, c) { return s + c.spent; }, 0);
    var cpl = leads ? Math.round(spent / leads) : 0;
    var totRoi = spent ? Math.round((leads * 1850 - spent) / spent * 100) : 0;
    var cards = [
      { k: 'Live campaigns', v: live.length, d: camps.length + ' total', ic: '<path d="M3 11l18-5v12L3 14Z"/>' },
      { k: 'Total reach', v: reach >= 1e6 ? (reach / 1e6).toFixed(1) + 'M' : Math.round(reach / 1e3) + 'k', d: 'impressions', ic: '<circle cx="12" cy="12" r="3"/><path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/>' },
      { k: 'Campaign leads', v: fmt(leads), d: 'AED ' + fmt(cpl) + ' / lead', ic: '<path d="M22 12h-6l-2 3h-4l-2-3H2"/>' },
      { k: 'Blended ROI', v: totRoi + '%', d: 'AED ' + fmt(spent) + ' spent', ic: '<path d="M3 17l6-6 4 4 8-8"/>' }
    ];
    document.getElementById('campKpis').innerHTML = cards.map(function (c) {
      return '<div class="kpi"><div class="k-k"><span class="ki"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + c.ic + '</svg></span>' + c.k + '</div><div class="k-v">' + c.v + '</div><div class="k-d up">' + c.d + '</div></div>';
    }).join('');
  }

  /* ---- cards ---- */
  function statusPill(s) { var m = { live: ['live', 'Live'], active: ['live', 'Live'], scheduled: ['draft', 'Scheduled'], ended: ['paused', 'Ended'], paused: ['paused', 'Paused'] }[s] || ['draft', s]; return '<span class="status ' + m[0] + '"><span class="sd"></span>' + m[1] + '</span>'; }
  function setupCampDeleg(box) {
    if (box.__deleg) return; box.__deleg = true;
    box.addEventListener('click', function (e) {
      var l = e.target.closest('[data-launch]'); if (l) { launch(l.getAttribute('data-launch')); return; }
      var p = e.target.closest('[data-pause]'); if (p) { pause(p.getAttribute('data-pause')); return; }
      var ed = e.target.closest('[data-edit]'); if (ed) { openDrawer(ed.getAttribute('data-edit')); return; }
    });
  }
  function campCardHTML(c) {
      var ctr = c.impressions ? (c.clicks / c.impressions * 100).toFixed(1) : '0.0';
      var r = roi(c), spentPct = Math.min(100, c.budget ? c.spent / c.budget * 100 : 0);
      return '<div class="camp-card' + (c.status === 'live' ? ' live' : '') + '">' +
        '<div class="cc-head"><span class="cc-swatch" style="background:linear-gradient(135deg,' + c.color + ',' + darken(c.color, 0.25) + ')"></span>' +
          '<div class="cc-id"><div class="cc-name">' + c.name + '</div><div class="cc-dates">' + c.start + ' → ' + c.end + '</div></div>' +
          statusPill(c.status) + '</div>' +
        '<div class="cc-head" style="padding-top:0"><div class="cc-chans">' + c.channels.map(function (ch) { return '<span class="cc-chan">' + ch + '</span>'; }).join('') + '</div></div>' +
        (c.published && c.published.length ? '<div class="cc-head" style="padding-top:0"><div class="intg-pub">' + c.published.map(function (p) { return '<span class="sync-pill synced"><svg viewBox="0 0 24 24" width="9" height="9" fill="none" stroke="currentColor" stroke-width="3"><path d="m20 6-11 11-5-5"/></svg>Synced to ' + PLATFORMS[p].name + '</span>'; }).join('') + '</div></div>' : '') +
        '<div class="cc-metrics">' +
          '<div class="cc-metric"><div class="cm-v">' + (c.impressions >= 1e3 ? Math.round(c.impressions / 1e3) + 'k' : c.impressions) + '</div><div class="cm-k">Reach</div></div>' +
          '<div class="cc-metric"><div class="cm-v">' + ctr + '%</div><div class="cm-k">CTR</div></div>' +
          '<div class="cc-metric"><div class="cm-v">' + fmt(c.leads) + '</div><div class="cm-k">Leads</div></div>' +
          '<div class="cc-metric"><div class="cm-v ' + (r >= 0 ? 'pos' : '') + '">' + (r >= 0 ? '+' : '') + r + '%</div><div class="cm-k">ROI</div></div>' +
        '</div>' +
        '<div class="cc-foot"><div class="cc-roi"><div class="ccr-k">Budget · <b>AED ' + fmt(c.spent) + '</b> of ' + fmt(c.budget) + '</div><div class="ccr-track"><div class="ccr-fill" style="width:' + spentPct + '%"></div></div></div>' +
          '<div class="cc-actions">' +
            (c.status === 'live'
              ? '<button class="btn btn-ghost btn-sm" data-pause="' + c.id + '">Pause</button>'
              : '<button class="btn btn-primary btn-sm" data-launch="' + c.id + '">Launch</button>') +
            '<button class="btn btn-ghost btn-sm" data-edit="' + c.id + '">Edit</button>' +
          '</div></div>' +
        '</div>';
  }
  function renderCards() {
    var box = document.getElementById('campCards');
    setupCampDeleg(box);
    var build = function (slice) { return slice.map(campCardHTML).join(''); };
    if (window.cpDash && window.cpDash.infinite) {
      box.innerHTML = '';
      window.cpDash.infinite(window.cpDash.panelOf(box), box, camps, 9, build);
    } else {
      box.innerHTML = build(camps);
    }
  }

  /* ---- channel performance ---- */
  function renderChannels() {
    var agg = {};
    camps.forEach(function (c) { var per = c.channels.length; c.channels.forEach(function (ch) { agg[ch] = agg[ch] || { leads: 0, spent: 0 }; agg[ch].leads += Math.round(c.leads / per); agg[ch].spent += Math.round(c.spent / per); }); });
    var rows = Object.keys(agg).map(function (k) { return { ch: k, leads: agg[k].leads, spent: agg[k].spent }; }).sort(function (a, b) { return b.leads - a.leads; });
    var max = Math.max.apply(null, rows.map(function (r) { return r.leads; }).concat([1]));
    document.getElementById('chanList').innerHTML = rows.map(function (r) {
      return '<div class="chan-row"><div class="chan-nm">' + r.ch + '</div>' +
        '<div class="chan-track"><div class="chan-fill" style="width:' + (r.leads / max * 100) + '%"></div></div>' +
        '<div class="chan-v">' + fmt(r.leads) + '<small>AED ' + fmt(r.spent) + '</small></div></div>';
    }).join('');
  }

  /* ---- launch / pause (drives live site) ---- */
  function applyTheme(color) {
    var q = quad(color), t = {};
    try { t = JSON.parse(localStorage.getItem('cp_tweaks_v1') || '{}'); } catch (e) {}
    t.accentSet = q; t.accent = 'custom';
    try { localStorage.setItem('cp_tweaks_v1', JSON.stringify(t)); } catch (e) {}
    var r = document.documentElement;
    r.style.setProperty('--accent', q[0]); r.style.setProperty('--accent-600', q[1]); r.style.setProperty('--accent-700', q[2]); r.style.setProperty('--accent-glow', q[3]);
  }
  function launch(id) {
    var c = findC(id); if (!c) return;
    var q = quad(c.color);
    var ops = camps.filter(function (x) { return x.status === 'live' && String(x.id) !== String(id); })
      .map(function (x) { return api('/api/admin/campaigns/' + x.id, { method: 'PATCH', body: JSON.stringify({ status: 'ended' }) }); });
    ops.push(api('/api/admin/campaigns/' + id, { method: 'PATCH', body: JSON.stringify({ status: 'live' }) }));
    // drive the global site brand + promo banner from this campaign
    ops.push(api('/api/admin/config', { method: 'PUT', body: JSON.stringify({ accent: q[0], accent600: q[1], accent700: q[2], accentGlow: q[3], campActive: true, campLabel: c.banner, campCta: c.cta, campEmoji: '🎯', campHref: '/search-cars' }) }));
    applyTheme(c.color);
    Promise.all(ops).then(function () { load().then(renderAll); toast('“' + c.name + '” is live on the site'); }).catch(function () { toast('Launch failed'); });
  }
  function pause(id) {
    var c = findC(id); if (!c) return;
    Promise.all([
      api('/api/admin/campaigns/' + id, { method: 'PATCH', body: JSON.stringify({ status: 'ended' }) }),
      api('/api/admin/config', { method: 'PUT', body: JSON.stringify({ campActive: false }) }),
    ]).then(function () { load().then(renderAll); toast('Campaign paused — banner removed'); }).catch(function () { toast('Failed'); });
  }

  /* ---- drawer ---- */
  var drawer = document.getElementById('campDrawer'), editId = null;
  document.getElementById('cColor').addEventListener('input', function () { document.getElementById('cColorSw').style.background = this.value; });
  document.querySelectorAll('#cChannels .chip').forEach(function (ch) { ch.addEventListener('click', function () { ch.setAttribute('aria-pressed', ch.getAttribute('aria-pressed') === 'true' ? 'false' : 'true'); }); });
  function renderPublishRows(c) {
    var pub = (c && c.published) ? c.published.slice() : [];
    var wrap = document.getElementById('cPublishWrap');
    wrap.innerHTML = '<label>Publish to ad platforms</label>' + ['google', 'meta'].map(function (k) {
      var conn = !!integ[k], on = pub.indexOf(k) >= 0;
      return '<div class="pub-row' + (conn ? '' : ' disabled') + '" data-pub="' + k + '">' +
        '<span class="pr-l"><span class="intg-logo ' + PLATFORMS[k].logo + '">' + (k === 'google' ? PLATFORMS[k].mark : '<span style="color:#fff;font-weight:900">' + PLATFORMS[k].mark + '</span>') + '</span>' + PLATFORMS[k].name + '</span>' +
        (conn ? '<label class="switch"><input type="checkbox" ' + (on ? 'checked' : '') + ' data-pubchk="' + k + '"><span class="sl"></span></label>'
              : '<span class="cc-chan">connect first</span>') + '</div>';
    }).join('');
  }

  function openDrawer(id) {
    editId = id || null;
    var c = id ? findC(id) : null;
    document.getElementById('campDrawerTitle').textContent = c ? 'Edit campaign' : 'New campaign';
    document.getElementById('cName').value = c ? c.name : '';
    document.getElementById('cBanner').value = c ? c.banner : '';
    document.getElementById('cCta').value = c ? c.cta : 'Shop deals';
    document.getElementById('cColor').value = c ? c.color : '#1f9e7a';
    document.getElementById('cColorSw').style.background = c ? c.color : '#1f9e7a';
    document.getElementById('cBudget').value = c ? c.budget : '';
    document.getElementById('cStart').value = c ? c.start : '';
    document.getElementById('cEnd').value = c ? c.end : '';
    var chans = c ? c.channels : ['Google', 'Meta'];
    document.querySelectorAll('#cChannels .chip').forEach(function (ch) { ch.setAttribute('aria-pressed', chans.indexOf(ch.dataset.v) >= 0); });
    renderPublishRows(c);
    document.getElementById('cLaunchNow').checked = false;
    document.getElementById('drawerOverlay').classList.add('open');
    drawer.classList.add('open');
  }
  function closeDrawer() { document.getElementById('drawerOverlay').classList.remove('open'); drawer.classList.remove('open'); }
  document.getElementById('newCampBtn').addEventListener('click', function () { openDrawer(null); });
  document.getElementById('campDrawerClose').addEventListener('click', closeDrawer);
  document.getElementById('campDrawerCancel').addEventListener('click', closeDrawer);
  document.getElementById('drawerOverlay').addEventListener('click', closeDrawer);

  document.getElementById('campDrawerSave').addEventListener('click', function () {
    var name = document.getElementById('cName').value.trim();
    if (!name) { toast('Name your campaign'); return; }
    var chans = []; document.querySelectorAll('#cChannels .chip[aria-pressed="true"]').forEach(function (ch) { chans.push(ch.dataset.v); });
    var data = {
      name: name, banner: document.getElementById('cBanner').value || (name + ' — special offers'),
      cta: document.getElementById('cCta').value || 'Shop deals', color: document.getElementById('cColor').value,
      channels: chans.length ? chans : ['Google'], budget: +document.getElementById('cBudget').value || 25000,
      startsAt: document.getElementById('cStart').value || null, endsAt: document.getElementById('cEnd').value || null
    };
    var launchNow = document.getElementById('cLaunchNow').checked;
    var pubSel = []; document.querySelectorAll('#cPublishWrap [data-pubchk]').forEach(function (chk) { if (chk.checked) pubSel.push(chk.dataset.pubchk); });
    if (pubSel.length) syncToast(pubSel);
    if (editId) {
      api('/api/admin/campaigns/' + editId, { method: 'PATCH', body: JSON.stringify(data) }).then(function () { closeDrawer(); if (launchNow) launch(editId); else load().then(renderAll); toast('Campaign updated'); }).catch(function () { toast('Save failed'); });
    } else {
      data.status = launchNow ? 'live' : 'scheduled';
      api('/api/admin/campaigns', { method: 'POST', body: JSON.stringify(data) }).then(function (res) { closeDrawer(); load().then(function () { if (launchNow && res.id) launch(res.id); else renderAll(); }); toast('Campaign created'); }).catch(function () { toast('Create failed'); });
    }
  });

  function toast(msg) { var t = document.getElementById('toast'); if (!t) return; document.getElementById('toastMsg').textContent = msg; t.classList.add('on'); clearTimeout(window.__cT); window.__cT = setTimeout(function () { t.classList.remove('on'); }, 2400); }

  function syncToast(platforms) { toast('Syncing to ' + platforms.map(function (p) { return PLATFORMS[p].name; }).join(' + ') + '…'); }

  function renderAll() { renderInteg(); renderKpis(); renderCards(); renderChannels(); }
  // lazy: only fetch campaigns when the Campaigns view is first opened
  var campsLoaded = false;
  function ensureCamps() { if (campsLoaded) { renderAll(); return; } campsLoaded = true; load().then(renderAll); }
  if (window.cpDash && window.cpDash.onView) window.cpDash.onView('campaigns', ensureCamps);
  else load().then(renderAll);
})();
