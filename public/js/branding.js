/* ============================================================
   CarPrices.ae — Branding & Themes manager (admin)
   Lets ops switch the platform palette (presets / custom), set the
   default light/dark mode, and run campaign themes with a live
   banner. Persists to the SAME storage every page reads:
     cp_tweaks_v1.accentSet = [accent, accent600, accent700, glow]
     cp_theme               = 'dark' | 'light'
     cp_campaign            = { active, label, cta, href, emoji }
   ============================================================ */
(function () {
  'use strict';
  var root = document.querySelector('.view[data-v="branding"]');
  if (!root) return;

  var PRESETS = [
    { id: 'blue', name: 'Electric Blue', set: ['#2e9bff', '#1f86ec', '#1768c2', '46 155 255'] },
    { id: 'emerald', name: 'Oasis Emerald', set: ['#0fa37a', '#0c8e6a', '#0a7456', '15 163 122'] },
    { id: 'teal', name: 'Gulf Teal', set: ['#15bda6', '#0fa892', '#0b8676', '21 189 166'] },
    { id: 'amber', name: 'Desert Amber', set: ['#e0a23c', '#cf8f29', '#a9711d', '224 162 60'] },
    { id: 'indigo', name: 'Royal Indigo', set: ['#6366f1', '#5457e8', '#4145c9', '99 102 241'] },
    { id: 'crimson', name: 'Crimson', set: ['#e5484d', '#d23640', '#b02530', '229 72 77'] }
  ];

  var CAMPAIGNS = [
    { id: 'ramadan', label: 'Ramadan', emoji: '🌙', accent: '#1f9e7a', banner: 'Ramadan Offers — up to AED 15,000 off', cta: 'Shop deals' },
    { id: 'national', label: 'National Day', emoji: '🇦🇪', accent: '#0e7a4f', banner: 'UAE National Day — 53 exclusive deals', cta: 'View offers' },
    { id: 'summer', label: 'Summer Sale', emoji: '☀️', accent: '#e0a23c', banner: 'Summer Sale — beat the heat, beat the price', cta: 'Grab a deal' },
    { id: 'eid', label: 'Eid', emoji: '✨', accent: '#7a5cff', banner: 'Eid Mubarak — gift yourself a new ride', cta: 'Explore' }
  ];

  /* working selection (not yet applied) */
  var sel = { set: PRESETS[1].set.slice(), name: 'Oasis Emerald', mode: 'dark' };
  var camp = { id: null, on: false };

  /* ---- colour helpers (derive shades from a custom hex) ---- */
  function hexToRgb(h) { h = h.replace('#', ''); if (h.length === 3) h = h.split('').map(function (c) { return c + c; }).join(''); var n = parseInt(h, 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
  function rgbToHex(r, g, b) { return '#' + [r, g, b].map(function (v) { return Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0'); }).join(''); }
  function darken(hex, amt) { var c = hexToRgb(hex); return rgbToHex(c[0] * (1 - amt), c[1] * (1 - amt), c[2] * (1 - amt)); }
  function quad(hex) { var c = hexToRgb(hex); return [hex, darken(hex, 0.12), darken(hex, 0.28), c[0] + ' ' + c[1] + ' ' + c[2]]; }

  /* ---- live preview (scoped CSS vars on the preview wrap) ---- */
  function paintPreview() {
    var bp = document.getElementById('brandPreview');
    bp.style.setProperty('--accent', sel.set[0]);
    bp.style.setProperty('--accent-600', sel.set[1]);
    bp.style.setProperty('--accent-700', sel.set[2]);
    bp.style.setProperty('--accent-glow', sel.set[3]);
    var banner = document.getElementById('bpBanner');
    if (camp.on && camp.id) {
      var c = CAMPAIGNS.find(function (x) { return x.id === camp.id; });
      banner.classList.remove('off');
      banner.innerHTML = c.emoji + ' ' + (document.getElementById('campLabel').value || c.banner) + ' <span class="bp-bcta">' + (document.getElementById('campCta').value || c.cta) + ' →</span>';
    } else { banner.classList.add('off'); }
  }

  /* ---- preset grid ---- */
  document.getElementById('presetGrid').innerHTML = PRESETS.map(function (p) {
    return '<button class="preset" data-id="' + p.id + '" aria-pressed="' + (p.name === sel.name) + '">' +
      '<span class="pre-sw"><span style="background:' + p.set[0] + '"></span><span style="background:' + p.set[1] + '"></span><span style="background:' + p.set[2] + '"></span></span>' +
      '<span class="pre-nm">' + p.name + '</span><span class="pre-check">✓ Selected</span></button>';
  }).join('');
  function selectPreset(id) {
    var p = PRESETS.find(function (x) { return x.id === id; }); if (!p) return;
    sel.set = p.set.slice(); sel.name = p.name;
    document.querySelectorAll('#presetGrid .preset').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.id === id); });
    paintPreview();
  }
  document.querySelectorAll('#presetGrid .preset').forEach(function (b) { b.addEventListener('click', function () { selectPreset(b.dataset.id); }); });

  /* ---- mode ---- */
  var modeSeg = document.getElementById('modeSeg');
  modeSeg.querySelectorAll('button').forEach(function (b) {
    b.addEventListener('click', function () {
      modeSeg.querySelectorAll('button').forEach(function (x) { x.setAttribute('aria-pressed', 'false'); });
      b.setAttribute('aria-pressed', 'true'); sel.mode = b.dataset.v;
    });
  });

  /* ---- custom colour ---- */
  var colorInput = document.getElementById('customColor');
  function paintCustomChips() {
    var q = quad(colorInput.value);
    document.getElementById('cpSw').style.background = colorInput.value;
    document.getElementById('customShades').innerHTML = q.slice(0, 3).map(function (c) { return '<span style="background:' + c + '"></span>'; }).join('');
  }
  colorInput.addEventListener('input', paintCustomChips);
  paintCustomChips();
  document.getElementById('useCustom').addEventListener('click', function () {
    sel.set = quad(colorInput.value); sel.name = document.getElementById('customName').value.trim() || 'Custom';
    document.querySelectorAll('#presetGrid .preset').forEach(function (b) { b.setAttribute('aria-pressed', 'false'); });
    paintPreview(); toast('Custom theme ready — preview updated');
  });

  /* ---- campaign ---- */
  document.getElementById('campPresets').innerHTML = CAMPAIGNS.map(function (c) {
    return '<button class="camp-chip" data-id="' + c.id + '" aria-pressed="false">' + c.emoji + ' ' + c.label + '</button>';
  }).join('');
  document.querySelectorAll('#campPresets .camp-chip').forEach(function (b) {
    b.addEventListener('click', function () {
      var c = CAMPAIGNS.find(function (x) { return x.id === b.dataset.id; });
      var already = b.getAttribute('aria-pressed') === 'true';
      document.querySelectorAll('#campPresets .camp-chip').forEach(function (x) { x.setAttribute('aria-pressed', 'false'); });
      if (already) { camp.id = null; }
      else {
        b.setAttribute('aria-pressed', 'true'); camp.id = c.id;
        // campaign sets accent + turns banner on + prefills text
        sel.set = quad(c.accent); sel.name = c.label + ' campaign';
        document.querySelectorAll('#presetGrid .preset').forEach(function (p) { p.setAttribute('aria-pressed', 'false'); });
        document.getElementById('campOn').checked = true; camp.on = true;
        document.getElementById('campLabel').value = c.banner;
        document.getElementById('campCta').value = c.cta;
      }
      paintPreview();
    });
  });
  document.getElementById('campOn').addEventListener('change', function (e) { camp.on = e.target.checked; paintPreview(); });
  document.getElementById('campLabel').addEventListener('input', paintPreview);
  document.getElementById('campCta').addEventListener('input', paintPreview);

  /* ---- apply / reset ---- */
  function currentCampaign() {
    if (!camp.on) return { active: false };
    var c = camp.id ? CAMPAIGNS.find(function (x) { return x.id === camp.id; }) : null;
    return { active: true, label: document.getElementById('campLabel').value || (c ? c.banner : 'Special offers'), cta: document.getElementById('campCta').value || (c ? c.cta : ''), emoji: c ? c.emoji : '', href: '/search-cars' };
  }
  document.getElementById('applyBrand').addEventListener('click', function () {
    try { localStorage.setItem('cp_theme', sel.mode); } catch (e) {}
    // apply to this admin doc immediately
    var r = document.documentElement;
    r.style.setProperty('--accent', sel.set[0]); r.style.setProperty('--accent-600', sel.set[1]);
    r.style.setProperty('--accent-700', sel.set[2]); r.style.setProperty('--accent-glow', sel.set[3]);
    if (window.cpTheme) window.cpTheme.set(sel.mode);
    // persist globally (DB) so all visitors get this brand + banner
    var cc = currentCampaign();
    fetch('/api/admin/config', { method: 'PUT', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ accent: sel.set[0], accent600: sel.set[1], accent700: sel.set[2], accentGlow: sel.set[3], campActive: !!cc.active, campLabel: cc.label || '', campCta: cc.cta || '', campEmoji: cc.emoji || '', campHref: cc.href || '/search-cars' }) })
      .then(function () { paintActive(); toast('Applied “' + sel.name + '” to the live site'); })
      .catch(function () { toast('Could not save brand'); });
  });
  document.getElementById('resetBrand').addEventListener('click', function () {
    fetch('/api/admin/config', { method: 'PUT', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ accent: '#2e9bff', accent600: '#1f86ec', accent700: '#1768c2', accentGlow: '46 155 255', campActive: false, campLabel: '', campCta: '', campEmoji: '', campHref: '' }) }).catch(function () {});
    var r = document.documentElement;
    r.style.setProperty('--accent', '#2e9bff'); r.style.setProperty('--accent-600', '#1f86ec');
    r.style.setProperty('--accent-700', '#1768c2'); r.style.setProperty('--accent-glow', '46 155 255');
    if (window.cpTheme) window.cpTheme.set('dark');
    selectPreset('blue'); sel.mode = 'dark';
    modeSeg.querySelectorAll('button').forEach(function (x) { x.setAttribute('aria-pressed', x.dataset.v === 'dark'); });
    document.getElementById('campOn').checked = false; camp = { id: null, on: false };
    document.querySelectorAll('#campPresets .camp-chip').forEach(function (x) { x.setAttribute('aria-pressed', 'false'); });
    paintPreview(); paintActive();
    toast('Reset to default brand');
  });

  function paintActive() {
    var a;
    try { var t = JSON.parse(localStorage.getItem('cp_tweaks_v1') || '{}'); a = t.accentSet; } catch (e) {}
    var c; try { c = JSON.parse(localStorage.getItem('cp_campaign') || 'null'); } catch (e) {}
    var el = document.getElementById('brandActive');
    el.innerHTML = 'Live: <b>' + sel.name + '</b> · ' + sel.mode + ' mode' + (c && c.active ? ' · 🎯 campaign on' : '');
  }

  function toast(msg) {
    var t = document.getElementById('toast'); if (!t) return;
    document.getElementById('toastMsg').textContent = msg; t.classList.add('on');
    clearTimeout(window.__brandToast); window.__brandToast = setTimeout(function () { t.classList.remove('on'); }, 2400);
  }

  /* boot: reflect any already-applied brand */
  (function init() {
    try {
      var t = JSON.parse(localStorage.getItem('cp_tweaks_v1') || '{}');
      if (t.accentSet && t.accentSet.length === 4) { sel.set = t.accentSet.slice(); sel.name = 'Active theme'; }
    } catch (e) {}
    sel.mode = (function () { try { return localStorage.getItem('cp_theme') || 'dark'; } catch (e) { return 'dark'; } })();
    modeSeg.querySelectorAll('button').forEach(function (x) { x.setAttribute('aria-pressed', x.dataset.v === sel.mode); });
    paintPreview(); paintActive();
  })();
})();
