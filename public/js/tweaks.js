/* ============================================================
   CarPrices.ae — Tweaks (vanilla, cross-page via localStorage)
   Host protocol: posts __edit_mode_available, listens for
   __activate_edit_mode / __deactivate_edit_mode, posts
   __edit_mode_dismissed on close.
   ============================================================ */
(function () {
  'use strict';
  var KEY = 'cp_tweaks_v1';
  var DEFAULTS = { accent: 'blue', hero: 'scroll', edges: 'soft' };

  var ACCENTS = {
    blue:    { name: 'Electric Blue', sw: '#2e9bff', a: '#2e9bff', a6: '#1f86ec', a7: '#1768c2', glow: '46 155 255' },
    emerald: { name: 'Oasis Emerald', sw: '#0fa37a', a: '#0fa37a', a6: '#0c8e6a', a7: '#0a7456', glow: '15 163 122' },
    teal:    { name: 'Gulf Teal',     sw: '#15bda6', a: '#15bda6', a6: '#0fa892', a7: '#0b8676', glow: '21 189 166' },
    amber:   { name: 'Desert Amber',  sw: '#e0a23c', a: '#e0a23c', a6: '#cf8f29', a7: '#a9711d', glow: '224 162 60' },
    indigo:  { name: 'Royal Indigo',  sw: '#6366f1', a: '#6366f1', a6: '#5457e8', a7: '#4145c9', glow: '99 102 241' },
    crimson: { name: 'Crimson',       sw: '#e5484d', a: '#e5484d', a6: '#d23640', a7: '#b02530', glow: '229 72 77' },
  };

  function load() {
    try { return Object.assign({}, DEFAULTS, JSON.parse(localStorage.getItem(KEY) || '{}')); }
    catch (e) { return Object.assign({}, DEFAULTS); }
  }
  function save(t) { try { localStorage.setItem(KEY, JSON.stringify(t)); } catch (e) {} }

  var state = load();
  var isLanding = !!document.getElementById('hero');
  var isDataPage = document.body.hasAttribute('data-datapage');

  function apply(t) {
    var r = document.documentElement;
    if (t.accentSet && t.accentSet.length === 4) {
      r.style.setProperty('--accent', t.accentSet[0]);
      r.style.setProperty('--accent-600', t.accentSet[1]);
      r.style.setProperty('--accent-700', t.accentSet[2]);
      r.style.setProperty('--accent-glow', t.accentSet[3]);
    } else {
      var ac = ACCENTS[t.accent] || ACCENTS.blue;
      r.style.setProperty('--accent', ac.a);
      r.style.setProperty('--accent-600', ac.a6);
      r.style.setProperty('--accent-700', ac.a7);
      r.style.setProperty('--accent-glow', ac.glow);
    }

    if (t.edges === 'sharp') {
      r.style.setProperty('--r-sm', '2px'); r.style.setProperty('--r-md', '4px');
      r.style.setProperty('--r-lg', '6px'); r.style.setProperty('--r-xl', '8px');
    } else {
      ['--r-sm','--r-md','--r-lg','--r-xl'].forEach(function(v){ r.style.removeProperty(v); });
    }

    if (isLanding) {
      document.body.setAttribute('data-hero', t.hero);
      if (window.__heroUpdate) window.__heroUpdate();
    }
  }

  function setTweak(k, v) { if (k === 'accent') { delete state.accentSet; } state[k] = v; save(state); apply(state); paintActive(); }

  /* ---------- panel UI ---------- */
  var style = document.createElement('style');
  style.textContent =
    '#cp-tweaks{position:fixed;right:18px;bottom:18px;z-index:9999;width:300px;max-width:calc(100vw - 36px);' +
    'background:#11141a;color:#f4f6fb;border:1px solid #262c38;border-radius:16px;box-shadow:0 24px 70px rgba(0,0,0,.5);' +
    'font-family:"Hanken Grotesk",system-ui,sans-serif;display:none;overflow:hidden}' +
    '#cp-tweaks.open{display:block;animation:cpfade .2s ease}' +
    '@keyframes cpfade{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}' +
    '#cp-tweaks .cpt-head{display:flex;align-items:center;justify-content:space-between;padding:14px 16px;border-bottom:1px solid #262c38}' +
    '#cp-tweaks .cpt-title{font-family:"Schibsted Grotesk",sans-serif;font-weight:700;font-size:14px;display:flex;align-items:center;gap:8px}' +
    '#cp-tweaks .cpt-title .d{width:8px;height:8px;border-radius:50%;background:var(--accent,#2e9bff)}' +
    '#cp-tweaks .cpt-x{width:26px;height:26px;border-radius:8px;border:1px solid #262c38;color:#9aa3b2;cursor:pointer;font-size:14px;line-height:1;display:grid;place-items:center}' +
    '#cp-tweaks .cpt-x:hover{color:#fff;border-color:#3a4250}' +
    '#cp-tweaks .cpt-body{padding:6px 16px 16px;max-height:70vh;overflow:auto}' +
    '#cp-tweaks .cpt-sec{font-family:"JetBrains Mono",monospace;font-size:10px;letter-spacing:.12em;text-transform:uppercase;color:#646d7e;margin:16px 0 10px}' +
    '#cp-tweaks .cpt-sw{display:flex;gap:8px}' +
    '#cp-tweaks .cpt-sw button{flex:1;height:34px;border-radius:9px;border:2px solid transparent;box-shadow:0 0 0 1px #262c38 inset;cursor:pointer;transition:transform .12s}' +
    '#cp-tweaks .cpt-sw button:hover{transform:scale(1.06)}' +
    '#cp-tweaks .cpt-sw button[data-on="1"]{border-color:#fff;box-shadow:0 0 0 1px #fff inset}' +
    '#cp-tweaks .cpt-an{font-size:11px;color:#9aa3b2;margin-top:8px;font-family:"JetBrains Mono",monospace}' +
    '#cp-tweaks .cpt-seg{display:flex;background:#0b0d12;border:1px solid #262c38;border-radius:999px;padding:3px;gap:2px}' +
    '#cp-tweaks .cpt-seg button{flex:1;font-size:12px;font-weight:600;padding:7px 8px;border-radius:999px;color:#9aa3b2;cursor:pointer;border:none;background:none;transition:all .15s}' +
    '#cp-tweaks .cpt-seg button[data-on="1"]{background:#1b2029;color:#fff}' +
    '#cp-tweaks .cpt-note{font-size:10px;color:#646d7e;margin-top:14px;line-height:1.5;font-family:"JetBrains Mono",monospace}';
  document.head.appendChild(style);

  var panel = document.createElement('div');
  panel.id = 'cp-tweaks';
  var heroSection = isLanding
    ? '<div class="cpt-sec">Hero treatment</div>' +
      '<div class="cpt-seg" data-grp="hero">' +
      '<button data-v="scroll">Scroll 3D</button><button data-v="static">Static</button></div>'
    : '';
  panel.innerHTML =
    '<div class="cpt-head"><div class="cpt-title"><span class="d"></span>Tweaks</div>' +
    '<button class="cpt-x" aria-label="Close">\u2715</button></div>' +
    '<div class="cpt-body">' +
      '<div class="cpt-sec">Accent color</div>' +
      '<div class="cpt-sw" data-grp="accent">' +
        Object.keys(ACCENTS).map(function(k){ return '<button data-v="'+k+'" style="background:'+ACCENTS[k].sw+'"></button>'; }).join('') +
      '</div><div class="cpt-an" id="cpt-accent-name"></div>' +
      heroSection +
      '<div class="cpt-sec">Edges</div>' +
      '<div class="cpt-seg" data-grp="edges">' +
      '<button data-v="soft">Soft</button><button data-v="sharp">Sharp</button></div>' +
      '<div class="cpt-note">Choices persist across all pages of the prototype.</div>' +
    '</div>';
  document.body.appendChild(panel);

  function paintActive() {
    panel.querySelectorAll('[data-grp]').forEach(function(grp){
      var key = grp.dataset.grp;
      grp.querySelectorAll('button').forEach(function(b){
        b.dataset.on = (b.dataset.v === state[key]) ? '1' : '0';
      });
    });
    var an = document.getElementById('cpt-accent-name');
    if (an) an.textContent = (ACCENTS[state.accent] || ACCENTS.blue).name;
  }

  panel.querySelectorAll('[data-grp]').forEach(function(grp){
    grp.addEventListener('click', function(e){
      var b = e.target.closest('button'); if (!b) return;
      setTweak(grp.dataset.grp, b.dataset.v);
    });
  });
  panel.querySelector('.cpt-x').addEventListener('click', function(){
    panel.classList.remove('open');
    try { window.parent.postMessage({ type: '__edit_mode_dismissed' }, '*'); } catch (e) {}
  });

  /* ---------- host protocol ---------- */
  window.addEventListener('message', function(e){
    var t = e && e.data && e.data.type;
    if (t === '__activate_edit_mode') { panel.classList.add('open'); }
    else if (t === '__deactivate_edit_mode') { panel.classList.remove('open'); }
  });
  try { window.parent.postMessage({ type: '__edit_mode_available' }, '*'); } catch (e) {}

  // initial apply + paint
  apply(state);
  paintActive();
  window.__cpApplyTweaks = function(){ apply(state); };
})();
