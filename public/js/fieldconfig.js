/* ============================================================
   CarPrices.ae — Flexible inventory fields (AutoHub-style)
   Manage custom Specifications, Features and Additional Fields,
   and expose helpers so the trim editor can render + save values.
   ============================================================ */
(function () {
  'use strict';
  var D = window.cpDash;
  function api(url, opts) { return fetch(url, Object.assign({ headers: { 'content-type': 'application/json' } }, opts || {})).then(function (r) { if (!r.ok) throw new Error('http ' + r.status); return r.json(); }); }
  function toast(m) { if (D && D.toast) D.toast(m); }
  function esc(v) { return v == null ? '' : String(v).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;'); }

  /* local form builders (reuse the .dfield / .ed-grid / .ed-tog styles already injected) */
  function fld(label, id, v, type) { return '<div class="dfield"><label>' + label + '</label><input id="' + id + '" type="' + (type || 'text') + '" value="' + esc(v) + '"></div>'; }
  function area(label, id, v) { return '<div class="dfield span2"><label>' + label + '</label><textarea id="' + id + '">' + esc(v) + '</textarea></div>'; }
  function selFld(label, id, v, opts) { return '<div class="dfield"><label>' + label + '</label><select id="' + id + '">' + opts.map(function (o) { return '<option value="' + esc(o.v) + '"' + (String(o.v) === String(v == null ? '' : v) ? ' selected' : '') + '>' + esc(o.t) + '</option>'; }).join('') + '</select></div>'; }
  function togFld(label, id, v) { return '<label class="ed-tog' + (v ? ' on' : '') + '"><span>' + label + '</span><input type="checkbox" id="' + id + '"' + (v ? ' checked' : '') + ' onchange="this.closest(\'.ed-tog\').classList.toggle(\'on\',this.checked)"></label>'; }
  function gv(id) { var e = document.getElementById(id); var s = e ? e.value.trim() : ''; return s === '' ? null : s; }
  function gb(id) { var e = document.getElementById(id); return !!(e && e.checked); }
  function glines(id) { var e = document.getElementById(id); if (!e) return []; return e.value.split('\n').map(function (x) { return x.trim(); }).filter(Boolean); }
  var UI = function () { return window.cpUI; };
  var TYPE_OPTS = [{ v: 'text', t: 'Text' }, { v: 'number', t: 'Number' }, { v: 'select', t: 'Dropdown' }, { v: 'boolean', t: 'Yes / No' }];

  /* ---------- caches (shared with the trim editor) ---------- */
  var specDefs = [], featureDefs = [], fieldDefs = [], loaded = false;
  function loadDefs(force) {
    if (loaded && !force) return Promise.resolve();
    return Promise.all([api('/api/admin/specs'), api('/api/admin/features'), api('/api/admin/fields')]).then(function (r) {
      specDefs = r[0] || []; featureDefs = r[1] || []; fieldDefs = r[2] || []; loaded = true;
    }).catch(function () { specDefs = []; featureDefs = []; fieldDefs = []; loaded = true; });
  }

  /* ============================================================
     Management view (Specifications / Features / Additional fields)
     ============================================================ */
  var tab = 'specs';
  function tbl() { return document.getElementById('cfgTable'); }
  function rowActions(item) {
    if (item.builtin) return '<span class="chip-mini" title="Standard field — present on every trim">built-in</span>';
    return '<div class="row-act"><button data-cfgedit="' + item.id + '" title="Edit"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg></button>' +
      '<button data-cfgdel="' + item.id + '" title="Delete"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6"/></svg></button></div>';
  }
  function renderCfg() {
    var t = tbl(); if (!t) return;
    t.innerHTML = '<tbody><tr><td style="padding:24px;color:var(--text-dim)">Loading…</td></tr></tbody>';
    loadDefs(true).then(function () {
      if (tab === 'specs') {
        t.innerHTML = '<thead><tr><th>Specification</th><th>Group</th><th>Type</th><th>Unit</th><th>Options</th><th>Used</th><th></th></tr></thead><tbody>' +
          (specDefs.length ? specDefs.map(function (s) {
            return '<tr><td><div class="cc-nm">' + esc(s.name) + (s.featured ? ' <span class="chip-mini" style="color:var(--accent)">featured</span>' : '') + '</div></td>' +
              '<td>' + esc(s.group || '—') + '</td><td><span class="chip-mini">' + s.type + '</span></td><td>' + esc(s.unit || '—') + '</td>' +
              '<td style="color:var(--text-dim);font-size:11px">' + esc((s.options || []).join(', ') || '—') + '</td><td class="mono-c">' + s.used + '</td><td>' + rowActions(s) + '</td></tr>';
          }).join('') : '<tr><td colspan="7" style="padding:24px;color:var(--text-dim)">No specifications yet — add one.</td></tr>') + '</tbody>';
      } else if (tab === 'features') {
        t.innerHTML = '<thead><tr><th>Feature</th><th>Group</th><th>Trims using</th><th></th></tr></thead><tbody>' +
          (featureDefs.length ? featureDefs.map(function (f) {
            return '<tr><td><div class="cc-nm">' + esc(f.name) + '</div></td><td>' + esc(f.group || '—') + '</td><td class="mono-c">' + f.used + '</td><td>' + rowActions(f) + '</td></tr>';
          }).join('') : '<tr><td colspan="4" style="padding:24px;color:var(--text-dim)">No features yet — add one.</td></tr>') + '</tbody>';
      } else {
        t.innerHTML = '<thead><tr><th>Field</th><th>Type</th><th>Options</th><th>On site</th><th>Used</th><th></th></tr></thead><tbody>' +
          (fieldDefs.length ? fieldDefs.map(function (f) {
            return '<tr><td><div class="cc-nm">' + esc(f.name) + '</div></td><td><span class="chip-mini">' + f.type + '</span></td>' +
              '<td style="color:var(--text-dim);font-size:11px">' + esc((f.options || []).join(', ') || '—') + '</td><td>' + (f.showOnSite ? 'Yes' : 'No') + '</td><td class="mono-c">' + f.used + '</td><td>' + rowActions(f) + '</td></tr>';
          }).join('') : '<tr><td colspan="6" style="padding:24px;color:var(--text-dim)">No additional fields yet — add one.</td></tr>') + '</tbody>';
      }
      t.querySelectorAll('[data-cfgedit]').forEach(function (b) { b.addEventListener('click', function () { openCfgModal(b.dataset.cfgedit); }); });
      t.querySelectorAll('[data-cfgdel]').forEach(function (b) { b.addEventListener('click', function () { delCfg(b.dataset.cfgdel); }); });
    });
  }

  function endpoint() { return tab === 'specs' ? '/api/admin/specs' : tab === 'features' ? '/api/admin/features' : '/api/admin/fields'; }
  function currentList() { return tab === 'specs' ? specDefs : tab === 'features' ? featureDefs : fieldDefs; }

  function openCfgModal(id) {
    var item = id ? currentList().find(function (x) { return x.id === id; }) || {} : {};
    var body, save;
    if (tab === 'specs') {
      body = '<div class="ed-grid">' + fld('Name', 'cName', item.name) + fld('Group (section)', 'cGroup', item.group) +
        selFld('Type', 'cType', item.type || 'text', TYPE_OPTS) + fld('Unit (e.g. hp, L, mm)', 'cUnit', item.unit) +
        '</div>' + area('Dropdown options (one per line, for type = Dropdown)', 'cOptions', (item.options || []).join('\n')) +
        '<div class="ed-toggles" style="margin-top:8px">' + togFld('Featured on spec sheet', 'cFeat', item.featured) + '</div>' +
        '<div class="ed-grid" style="margin-top:8px">' + fld('Display order', 'cOrder', item.order || 0, 'number') + '</div>';
      save = function () { return { name: gv('cName'), group: gv('cGroup'), type: gv('cType'), unit: gv('cUnit'), options: glines('cOptions'), featured: gb('cFeat'), order: Number(gv('cOrder')) || 0 }; };
    } else if (tab === 'features') {
      body = '<div class="ed-grid">' + fld('Name', 'cName', item.name) + fld('Group (e.g. Safety)', 'cGroup', item.group) + fld('Display order', 'cOrder', item.order || 0, 'number') + '</div>';
      save = function () { return { name: gv('cName'), group: gv('cGroup'), order: Number(gv('cOrder')) || 0 }; };
    } else {
      body = '<div class="ed-grid">' + fld('Name', 'cName', item.name) + selFld('Type', 'cType', item.type || 'text', TYPE_OPTS) + '</div>' +
        area('Dropdown options (one per line)', 'cOptions', (item.options || []).join('\n')) +
        '<div class="ed-toggles" style="margin-top:8px">' + togFld('Show on website', 'cShow', item.showOnSite == null ? true : item.showOnSite) + '</div>' +
        '<div class="ed-grid" style="margin-top:8px">' + fld('Display order', 'cOrder', item.order || 0, 'number') + '</div>';
      save = function () { var o = { name: gv('cName'), type: gv('cType'), options: glines('cOptions'), showOnSite: gb('cShow'), order: Number(gv('cOrder')) || 0 }; return o; };
    }
    var label = tab === 'specs' ? 'specification' : tab === 'features' ? 'feature' : 'field';
    UI().modal((id ? 'Edit ' : 'New ') + label, body, [
      { label: 'Cancel', on: UI().close },
      { label: 'Save', cls: 'btn-primary', on: function () {
        var payload = save(); if (!payload.name) { toast('Name required'); return; }
        var url = endpoint() + (id ? '/' + id : ''), method = id ? 'PATCH' : 'POST';
        api(url, { method: method, body: JSON.stringify(payload) }).then(function () { UI().close(); renderCfg(); toast('Saved'); }).catch(function () { toast('Save failed'); });
      } }
    ], true);
  }
  function delCfg(id) {
    var item = currentList().find(function (x) { return x.id === id; }) || {};
    window.cpConfirm('Delete?', '“' + (item.name || 'This item') + '” will be removed' + (item.used ? ' from ' + item.used + ' trim(s)' : '') + '.', function () {
      api(endpoint() + '/' + id, { method: 'DELETE' }).then(function () { renderCfg(); toast('Deleted'); }).catch(function () { toast('Delete failed'); });
    });
  }

  function bootCfg() {
    if (!document.querySelector('.view[data-v="fields"]')) return;
    document.querySelectorAll('.cfg-tab').forEach(function (b) {
      b.addEventListener('click', function () { tab = b.dataset.cfg; document.querySelectorAll('.cfg-tab').forEach(function (x) { x.classList.toggle('on', x === b); }); renderCfg(); });
    });
    var add = document.getElementById('cfgAddBtn'); if (add) add.addEventListener('click', function () { openCfgModal(null); });
    if (D && D.onView) D.onView('fields', renderCfg);
  }

  /* ============================================================
     Trim editor integration
     ============================================================ */
  function valInput(prefix, def, current) {
    var id = prefix + def.id;
    if (def.type === 'boolean') return '<label class="ed-tog' + (current === 'true' ? ' on' : '') + '"><span>' + esc(def.name) + '</span><input type="checkbox" id="' + id + '"' + (current === 'true' ? ' checked' : '') + ' onchange="this.closest(\'.ed-tog\').classList.toggle(\'on\',this.checked)"></label>';
    var label = def.name + (def.unit ? ' (' + def.unit + ')' : '');
    if (def.type === 'select') return selFld(label, id, current, [{ v: '', t: '—' }].concat((def.options || []).map(function (o) { return { v: o, t: o }; })));
    return fld(label, id, current, def.type === 'number' ? 'number' : 'text');
  }

  window.cpFields = {
    ensure: loadDefs,
    // HTML for the dynamic trim sections — CUSTOM defs only (built-ins are edited
    // in the main spec sheet above). `trim` carries customSpecs/customFeatures/customFields.
    sectionHTML: function (trim) {
      var cSpecs = specDefs.filter(function (d) { return !d.builtin; });
      var cFeats = featureDefs.filter(function (d) { return !d.builtin; });
      var cFields = fieldDefs;
      var specVals = {}; (trim.customSpecs || []).forEach(function (s) { specVals[s.specDefId] = s.value; });
      var fieldVals = {}; (trim.customFields || []).forEach(function (f) { fieldVals[f.fieldDefId] = f.value; });
      var featSet = {}; (trim.customFeatures || []).forEach(function (f) { featSet[f.featureDefId] = true; });
      var html = '';
      if (cSpecs.length) {
        html += '<div class="ed-sec">Custom specifications</div><div class="ed-grid c3">' +
          cSpecs.map(function (d) { return valInput('cs_', d, specVals[d.id]); }).join('') + '</div>';
      }
      if (cFeats.length) {
        html += '<div class="ed-sec">Custom features</div><div class="ed-toggles">' +
          cFeats.map(function (d) { return '<label class="ed-tog' + (featSet[d.id] ? ' on' : '') + '"><span>' + esc(d.name) + '</span><input type="checkbox" id="cf_' + d.id + '"' + (featSet[d.id] ? ' checked' : '') + ' onchange="this.closest(\'.ed-tog\').classList.toggle(\'on\',this.checked)"></label>'; }).join('') + '</div>';
      }
      if (cFields.length) {
        html += '<div class="ed-sec">Additional fields</div><div class="ed-grid c3">' +
          cFields.map(function (d) { return valInput('cx_', d, fieldVals[d.id]); }).join('') + '</div>';
      }
      return html;
    },
    collect: function () {
      var customSpecs = specDefs.filter(function (d) { return !d.builtin; }).map(function (d) {
        var v = d.type === 'boolean' ? (gb('cs_' + d.id) ? 'true' : 'false') : gv('cs_' + d.id);
        return v == null || v === '' ? null : { specDefId: d.id, value: v };
      }).filter(Boolean);
      var customFeatures = featureDefs.filter(function (d) { return !d.builtin && gb('cf_' + d.id); }).map(function (d) { return d.id; });
      var customFields = fieldDefs.map(function (d) {
        var v = d.type === 'boolean' ? (gb('cx_' + d.id) ? 'true' : 'false') : gv('cx_' + d.id);
        return v == null || v === '' ? null : { fieldDefId: d.id, value: v };
      }).filter(Boolean);
      return { customSpecs: customSpecs, customFeatures: customFeatures, customFields: customFields };
    },
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bootCfg); else bootCfg();
})();
