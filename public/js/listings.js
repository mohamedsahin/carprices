/* ============================================================
   CarPrices.ae — Listings metadata + import/export
   Adds Brands / Models / Trims / Years views (derived from the
   listings) and CSV import/export. Hooks into window.cpDash.
   ============================================================ */
(function () {
  'use strict';
  var D = window.cpDash;
  if (!D) return;
  var fmt = D.fmt, PT = D.PT;
  function api(url, opts) { return fetch(url, Object.assign({ headers: { 'content-type': 'application/json' } }, opts || {})).then(function (r) { if (!r.ok) throw new Error('http ' + r.status); return r.json(); }); }
  function reload(then) { (D.reload ? D.reload() : Promise.resolve()).then(function () { if (then) then(); }); }
  function findById(id) { return D.listings.find(function (x) { return String(x.id) === String(id); }); }

  /* ---------- reusable modal + confirm ---------- */
  (function injectModalStyle() {
    var s = document.createElement('style');
    s.textContent =
      '.cpm-ov{position:fixed;inset:0;z-index:1200;background:color-mix(in oklab,#05070b 62%,transparent);backdrop-filter:blur(4px);display:none;align-items:center;justify-content:center;padding:20px}' +
      '.cpm-ov.open{display:flex}' +
      '.cpm{width:100%;max-width:420px;background:var(--surface);border:1px solid var(--line-2);border-radius:var(--r-xl);box-shadow:var(--shadow-lg);overflow:hidden;animation:aif-fade .2s var(--ease)}' +
      '.cpm-h{display:flex;align-items:center;justify-content:space-between;padding:18px 20px;border-bottom:1px solid var(--line)}' +
      '.cpm-h h3{font-size:var(--t-h4)}' +
      '.cpm-b{padding:18px 20px;max-height:62vh;overflow:auto}' +
      '.cpm-b p.cpm-msg{color:var(--text-mut);font-size:var(--t-sm);line-height:1.5}' +
      '.cpm-f{padding:14px 20px;border-top:1px solid var(--line);display:flex;gap:10px}' +
      '.cpm-f .btn{flex:1;justify-content:center}' +
      '.cpm.cpm-wide{max-width:980px}' +
      '.cpm-b .ed-sec{margin:18px 0 8px;font-family:var(--font-mono);font-size:10px;letter-spacing:.12em;text-transform:uppercase;color:var(--accent);border-top:1px solid var(--line);padding-top:14px}' +
      '.cpm-b .ed-sec:first-child{margin-top:0;border-top:none;padding-top:0}' +
      '.ed-grid{display:grid;grid-template-columns:1fr 1fr;gap:10px 14px}' +
      '.ed-grid.c3{grid-template-columns:1fr 1fr 1fr}' +
      '.ed-grid .span2{grid-column:1/-1}' +
      '.dfield label{display:block;font-size:11px;font-weight:600;color:var(--text-mut);margin-bottom:5px}' +
      '.dfield input,.dfield select,.dfield textarea{width:100%;padding:8px 10px;border:1px solid var(--line-2);border-radius:var(--r-md);background:var(--bg-2);color:var(--text);font-size:var(--t-sm);font-family:inherit}' +
      '.dfield textarea{min-height:64px;resize:vertical}' +
      '.ed-toggles{display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px 14px}' +
      '.ed-tog{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:7px 11px;border:1px solid var(--line);border-radius:var(--r-md);background:var(--bg-2);font-size:12px;cursor:pointer;user-select:none}' +
      '.ed-tog input{width:auto;margin:0}' +
      '.ed-tog.on{border-color:var(--accent);color:var(--accent)}' +
      '.mt-grid{grid-template-columns:repeat(auto-fill,minmax(180px,1fr))}' +
      '.acar.mt-pick{position:relative}' +
      '.acar.mt-pick.high{border-color:var(--accent);box-shadow:0 0 0 1px var(--accent)}' +
      '.mt-star{position:absolute;top:8px;left:8px;width:30px;height:30px;border-radius:50%;border:1px solid var(--line-2);background:color-mix(in oklab,var(--bg) 80%,transparent);backdrop-filter:blur(6px);color:var(--text-dim);cursor:pointer;font-size:15px;line-height:1;display:grid;place-items:center;z-index:2}' +
      '.mt-star.on{background:var(--accent);color:#fff;border-color:var(--accent)}';
    document.head.appendChild(s);
  })();
  function modalEl() {
    var ov = document.getElementById('cpmOverlay');
    if (ov) return ov;
    ov = document.createElement('div'); ov.id = 'cpmOverlay'; ov.className = 'cpm-ov';
    ov.innerHTML = '<div class="cpm"><div class="cpm-h"><h3></h3><button class="tb-icon" data-x><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 6l12 12M18 6 6 18"/></svg></button></div><div class="cpm-b"></div><div class="cpm-f"></div></div>';
    ov.querySelector('[data-x]').addEventListener('click', closeModal);
    ov.addEventListener('click', function (e) { if (e.target === ov) closeModal(); });
    document.body.appendChild(ov);
    return ov;
  }
  function closeModal() { var ov = document.getElementById('cpmOverlay'); if (ov) ov.classList.remove('open'); }
  function openModal(title, bodyHTML, footButtons, wide) {
    var ov = modalEl();
    ov.querySelector('.cpm').classList.toggle('cpm-wide', !!wide);
    ov.querySelector('.cpm-h h3').textContent = title;
    ov.querySelector('.cpm-b').innerHTML = bodyHTML;
    var f = ov.querySelector('.cpm-f'); f.innerHTML = '';
    footButtons.forEach(function (b) { var el = document.createElement('button'); el.className = 'btn ' + (b.cls || 'btn-ghost'); el.textContent = b.label; el.addEventListener('click', b.on); f.appendChild(el); });
    ov.classList.add('open');
    var first = ov.querySelector('.cpm-b input, .cpm-b select'); if (first) setTimeout(function () { first.focus(); }, 50);
    return ov;
  }
  window.cpConfirm = function (title, msg, onYes) {
    openModal(title, '<p class="cpm-msg">' + msg + '</p>', [
      { label: 'Cancel', cls: 'btn-ghost', on: closeModal },
      { label: 'Delete', cls: 'btn-primary', on: function () { closeModal(); onYes(); } }
    ]);
    var ov = document.getElementById('cpmOverlay'); var del = ov.querySelector('.cpm-f .btn-primary'); if (del) del.style.background = 'var(--neg)';
  };
  function field(label, id, val, type, opts) {
    if (type === 'select') return '<div class="dfield"><label>' + label + '</label><select id="' + id + '">' + opts.map(function (o) { var v = o.v || o, t = o.t || o; return '<option value="' + v + '"' + (String(v) === String(val) ? ' selected' : '') + '>' + t + '</option>'; }).join('') + '</select></div>';
    return '<div class="dfield"><label>' + label + '</label><input id="' + id + '" type="' + (type || 'text') + '" value="' + (val == null ? '' : String(val).replace(/"/g, '&quot;')) + '" /></div>';
  }
  function val(id) { var e = document.getElementById(id); return e ? e.value.trim() : ''; }
  window.cpUI = { modal: openModal, close: closeModal, field: field, val: val };

  /* ============================================================
     Rich editor helpers (full spec sheets for trims/models/brands)
     ============================================================ */
  function esc(v) { return v == null ? '' : String(v).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;'); }
  function efield(label, id, v, type, span) { return '<div class="dfield' + (span ? ' span2' : '') + '"><label>' + label + '</label><input id="' + id + '" type="' + (type || 'text') + '" value="' + esc(v) + '" /></div>'; }
  function earea(label, id, v) { return '<div class="dfield span2"><label>' + label + '</label><textarea id="' + id + '">' + esc(v) + '</textarea></div>'; }
  function esel(label, id, v, opts, span) { return '<div class="dfield' + (span ? ' span2' : '') + '"><label>' + label + '</label><select id="' + id + '">' + opts.map(function (o) { var ov = o.v, t = o.t; return '<option value="' + esc(ov) + '"' + (String(ov) === String(v == null ? '' : v) ? ' selected' : '') + '>' + esc(t) + '</option>'; }).join('') + '</select></div>'; }
  function etog(label, id, v) { return '<label class="ed-tog' + (v ? ' on' : '') + '"><span>' + label + '</span><input type="checkbox" id="' + id + '"' + (v ? ' checked' : '') + ' onchange="this.closest(\'.ed-tog\').classList.toggle(\'on\',this.checked)"></label>'; }
  function elist(label, id, arr) { return '<div class="dfield span2"><label>' + label + ' <span style="color:var(--text-dim);font-weight:400">(one per line)</span></label><textarea id="' + id + '">' + esc((arr || []).join('\n')) + '</textarea></div>'; }
  function sec(title) { return '<div class="ed-sec">' + title + '</div>'; }
  function gv(id) { var e = document.getElementById(id); var s = e ? e.value.trim() : ''; return s === '' ? null : s; }
  function gnum(id) { var s = gv(id); return s == null ? null : (Number(s.replace(/,/g, '')) || null); }
  function gint(id) { var s = gv(id); return s == null ? null : (parseInt(s, 10) || null); }
  function gbool(id) { var e = document.getElementById(id); return !!(e && e.checked); }
  function glist(id) { var e = document.getElementById(id); if (!e) return []; return e.value.split('\n').map(function (x) { return x.trim(); }).filter(Boolean); }

  var btCache = null;
  function loadBodyTypes() { if (btCache) return Promise.resolve(btCache); return api('/api/admin/body-types').then(function (r) { btCache = r || []; return btCache; }).catch(function () { btCache = []; return btCache; }); }

  // every trim feature/category flag (key must match the Prisma column) + label
  var TRIM_FLAGS = [
    { k: 'haveAbs', l: 'ABS' }, { k: 'haveFrontAirbags', l: 'Front airbags' }, { k: 'haveSideAirbags', l: 'Side airbags' },
    { k: 'haveRearAirbags', l: 'Rear airbags' }, { k: 'haveFrontParkAssist', l: 'Front park assist' }, { k: 'haveRearParkAssist', l: 'Rear park assist' },
    { k: 'haveRearParkingCamera', l: 'Rear camera' }, { k: 'have360ParkingCamera', l: '360° camera' }, { k: 'haveCruiseControl', l: 'Cruise control' },
    { k: 'haveAdaptiveCruiseControl', l: 'Adaptive cruise' }, { k: 'haveLaneChangeAssist', l: 'Lane assist' }, { k: 'haveLeatherInterior', l: 'Leather interior' },
    { k: 'haveFabricInterior', l: 'Fabric interior' }, { k: 'haveAppleCarPlay', l: 'Apple CarPlay' }, { k: 'haveAndroidAuto', l: 'Android Auto' },
    { k: 'haveRearSeatEntertainment', l: 'Rear entertainment' }, { k: 'haveCooledSeats', l: 'Cooled seats' }, { k: 'haveClimateControl', l: 'Climate control' },
    { k: 'haveMusic', l: 'Premium audio' }, { k: 'haveTechnology', l: 'Tech package' }, { k: 'havePerformance', l: 'Performance' },
    { k: 'isLuxury', l: 'Luxury' }, { k: 'isPremiumLuxury', l: 'Premium luxury' }, { k: 'isAffordableLuxury', l: 'Affordable luxury' },
    { k: 'isSafety', l: 'Safety pick' }, { k: 'isFuelEfficient', l: 'Fuel efficient' }, { k: 'isOffRoad', l: 'Off-road' },
    { k: 'isDuneBashing', l: 'Dune bashing' }, { k: 'isSpacious', l: 'Spacious' }, { k: 'isElectric', l: 'Electric' },
    { k: 'isManualTransmission', l: 'Manual' }, { k: 'isDiscontinued', l: 'Discontinued' },
  ];

  function L() { return D.listings; }
  // one delegated click handler per table → survives infinite-scroll appends
  function deleg(el, map) {
    if (!el || el.__deleg) return; el.__deleg = true;
    el.addEventListener('click', function (e) {
      for (var attr in map) { var b = e.target.closest('[' + attr + ']'); if (b) { map[attr](b.getAttribute(attr), b); return; } }
    });
  }
  function statusPill(s) { return D.statusPill(s); }
  function uniq(a) { return Array.from(new Set(a)); }
  function brandFilterFill(sel) { if (!sel) return; var v = sel.value || 'all'; sel.innerHTML = '<option value="all">All brands</option>' + uniq(L().map(function (l) { return l.brand; })).sort().map(function (b) { return '<option value="' + b + '">' + b + '</option>'; }).join(''); sel.value = v; }

  function defaultTrims(c) {
    var p = c.price, top = Math.round(p * 1.42 / 1000) * 1000, mid = Math.round((p + top) / 2 / 1000) * 1000;
    return [
      { name: c.model + ' Base', tier: 'Base', price: p },
      { name: c.model + ' Mid', tier: 'Mid', price: mid },
      { name: c.model + ' Top', tier: 'Top', price: top }
    ];
  }
  function trimsFor(c) { if (c.trims && c.trims.length) return c.trims; return defaultTrims(c); }

  /* ============================================================
     CRUD operations (Brands / Models / Trims / Years cascade onto cars)
     ============================================================ */
  function reId(c) { c.id = (c.brand + '-' + c.model + '-' + c.year).toLowerCase().replace(/[^a-z0-9]+/g, '-'); }

  // BRANDS
  function newBrand() {
    openModal('New brand', field('Brand name', 'mB', '') + field('First model', 'mM', '') + field('Body', 'mBody', 'SUV', 'select', ['SUV', 'Sedan', 'Coupe', 'Van']) + field('Powertrain', 'mPt', 'ice', 'select', [{ v: 'ice', t: 'Petrol' }, { v: 'hybrid', t: 'Hybrid' }, { v: 'ev', t: 'Electric' }]) + field('Price (AED)', 'mPrice', '120000', 'number') + field('Year', 'mYear', '2025', 'number'), [
      { label: 'Cancel', on: closeModal }, { label: 'Create', cls: 'btn-primary', on: function () { if (!val('mB') || !val('mM')) return; D.addListings([D.makeListing({ brand: val('mB'), model: val('mM'), body: val('mBody'), pt: val('mPt'), price: val('mPrice'), year: val('mYear'), status: 'live' })]); closeModal(); renderBrands(); D.toast('Brand added'); } }
    ]);
  }
  function editBrand(slug, name) {
    api('/api/admin/brands/' + slug).then(function (br) {
      br = br || {};
      var body =
        sec('Identity') +
        '<div class="ed-grid">' +
          efield('Brand name', 'bName', br.name != null ? br.name : name) +
          efield('Country', 'bCountry', br.country) +
          efield('Logo URL', 'bLogo', br.logoUrl, 'text', true) +
          efield('Cover image URL', 'bCover', br.coverUrl, 'text', true) +
          '<div class="dfield span2"><label>Popular</label><div class="ed-toggles" style="grid-template-columns:1fr 1fr 1fr">' + etog('Show in popular brands', 'bPop', br.isPopular) + '</div></div>' +
        '</div>' +
        sec('Description & brand section') +
        '<div class="ed-grid">' + earea('Description', 'bDesc', br.description) + earea('Brand section (editorial block)', 'bSection', br.brandSection) + '</div>' +
        sec('SEO') +
        '<div class="ed-grid">' + efield('Meta title', 'bMeta', br.metaTitle, 'text', true) + earea('Meta description', 'bMetaDesc', br.metaDescription) + '</div>';
      openModal('Edit brand — ' + (br.name || name), body, [
        { label: 'Cancel', on: closeModal },
        { label: 'Save', cls: 'btn-primary', on: function () {
          api('/api/admin/brands/' + slug, { method: 'PATCH', body: JSON.stringify({
            name: gv('bName'), country: gv('bCountry'), logoUrl: gv('bLogo'), coverUrl: gv('bCover'),
            isPopular: gbool('bPop'), description: gv('bDesc'), brandSection: gv('bSection'),
            metaTitle: gv('bMeta'), metaDescription: gv('bMetaDesc'),
          }) }).then(function () { closeModal(); reload(renderBrands); D.toast('Brand saved'); }).catch(function () { D.toast('Save failed'); });
        } }
      ], true);
    }).catch(function () { D.toast('Failed to load brand'); });
  }
  function delBrand(slug, name) {
    var n = L().filter(function (l) { return l.brand === name; }).length;
    window.cpConfirm('Delete brand?', 'This removes ' + name + ' and all ' + n + ' of its model' + (n > 1 ? 's' : '') + ' (and their trims).', function () { api('/api/admin/brands/' + slug, { method: 'DELETE' }).then(function () { reload(renderBrands); D.toast(name + ' deleted'); }).catch(function () { D.toast('Delete failed'); }); });
  }

  // MODELS
  function newModel() { D.openDrawer(null); }
  function editModel(id) {
    Promise.all([api('/api/admin/cars/' + id), loadBodyTypes()]).then(function (res) {
      var m = res[0] || {}, bts = res[1] || [];
      var btOpts = [{ v: '', t: '— none —' }].concat(bts.map(function (b) { return { v: b.id, t: b.name }; }));
      var trims = m.trims || [];
      var selHigh = (trims.find(function (t) { return t.highTrim; }) || {}).id || null;
      function mtCard(tr) {
        var pt = tr.isElectric || /electric/i.test(tr.fuelType || '') ? 'ev' : /hybrid/i.test(tr.fuelType || '') ? 'hybrid' : 'ice';
        var media = tr.featuredImage ? '<div class="acar-media"><img src="' + tr.featuredImage + '" alt="' + esc(tr.name) + '" loading="lazy"></div>' : '<div class="acar-media ph"><span class="ph-tag">' + esc(tr.name) + '</span></div>';
        return '<div class="acar mt-pick' + (tr.highTrim ? ' high' : '') + '" data-mt="' + tr.id + '">' + media +
          '<button type="button" class="mt-star' + (tr.highTrim ? ' on' : '') + '" data-hightrim="' + tr.id + '" title="Set as the high trim (fronts the model card)">★</button>' +
          '<div class="acar-b">' +
            '<div class="acar-mk"><span class="chip-mini pt-' + pt + '">' + PT[pt] + '</span> ' + (tr.year || '—') + '</div>' +
            '<div class="acar-nm">' + esc(tr.name) + '</div>' +
            '<div class="acar-price"><b>' + (tr.price ? 'AED ' + fmt(tr.price) : '—') + '</b></div>' +
            '<button type="button" class="btn btn-ghost btn-sm" data-opentrim="' + tr.id + '" style="width:100%;justify-content:center;margin-top:6px">Edit trim</button>' +
          '</div></div>';
      }
      var trimList = trims.length
        ? '<div style="font-size:11px;color:var(--text-dim);margin-bottom:10px">Tap ★ to set the flagship shown on the model card · tap a trim to edit it.</div><div class="acar-grid mt-grid">' + trims.map(mtCard).join('') + '</div>'
        : '<div style="color:var(--text-dim);font-size:13px">No trims under this model yet.</div>';
      var body =
        sec('Identity') +
        '<div class="ed-grid">' +
          efield('Model name', 'mName', m.name) +
          efield('Slug', 'mSlug', m.slug) +
          esel('Body type', 'mBody', m.bodyTypeId, btOpts) +
          esel('Status', 'mStatus', (m.status || 'LIVE').toLowerCase(), [{ v: 'live', t: 'Live' }, { v: 'paused', t: 'Paused' }, { v: 'draft', t: 'Draft' }]) +
          efield('Price from (AED)', 'mPrice', m.minPrice, 'number') +
          efield('Featured image URL', 'mImg', m.featuredImage, 'text', true) +
        '</div>' +
        sec('Flags') +
        '<div class="ed-toggles">' + etog('Featured', 'mFeat', m.isFeatured) + etog('Electric featured', 'mEFeat', m.isElectricFeatured) + '</div>' +
        sec('SEO & description') +
        '<div class="ed-grid">' + efield('Meta title', 'mMeta', m.metaTitle, 'text', true) + earea('Description', 'mDesc', m.description) + '</div>' +
        sec('Trims' + (trims.length ? ' (' + trims.length + ')' : '')) + trimList;
      openModal('Edit model — ' + (m.name || ''), body, [
        { label: 'Cancel', on: closeModal },
        { label: 'Save', cls: 'btn-primary', on: function () {
          api('/api/admin/cars/' + id, { method: 'PATCH', body: JSON.stringify({
            name: gv('mName'), slug: gv('mSlug'), bodyTypeId: gv('mBody'), status: gv('mStatus'),
            price: gnum('mPrice'), featuredImage: gv('mImg'), isFeatured: gbool('mFeat'), isElectricFeatured: gbool('mEFeat'),
            metaTitle: gv('mMeta'), description: gv('mDesc'), highTrimId: selHigh,
          }) }).then(function () { closeModal(); reload(function () { if (D.renderListings) D.renderListings(); }); D.toast('Model saved'); }).catch(function () { D.toast('Save failed'); });
        } }
      ], true);
      // pick the high trim (one per model)
      document.querySelectorAll('[data-hightrim]').forEach(function (b) { b.addEventListener('click', function (e) {
        e.preventDefault(); e.stopPropagation(); selHigh = b.dataset.hightrim;
        document.querySelectorAll('.mt-star').forEach(function (s) { s.classList.toggle('on', s.dataset.hightrim === selHigh); });
        document.querySelectorAll('.mt-pick').forEach(function (c) { c.classList.toggle('high', c.dataset.mt === selHigh); });
      }); });
      // open a trim editor directly from the model
      document.querySelectorAll('[data-opentrim]').forEach(function (b) { b.addEventListener('click', function () { closeModal(); editTrim(b.dataset.opentrim); }); });
    }).catch(function () { D.toast('Failed to load model'); });
  }
  function delModel(id) {
    var c = findById(id); if (!c) return;
    window.cpConfirm('Delete model?', 'Removes ' + c.brand + ' ' + c.model + ' and its trims.', function () { api('/api/admin/cars/' + id, { method: 'DELETE' }).then(function () { reload(function () { if (D.renderListings) D.renderListings(); }); D.toast(c.model + ' deleted'); }).catch(function () { D.toast('Delete failed'); }); });
  }

  // TRIMS (real variants from the database)
  var trimCache = [];
  function editTrim(id) {
    Promise.all([api('/api/admin/trims/' + id), loadBodyTypes(), (window.cpFields ? window.cpFields.ensure() : Promise.resolve())]).then(function (res) {
      var t = res[0] || {}, bts = res[1] || [];
      var btOpts = [{ v: '', t: '— none —' }].concat(bts.map(function (b) { return { v: b.id, t: b.name }; }));
      var body =
        sec('Identity') +
        '<div class="ed-grid c3">' +
          efield('Trim name', 'tName', t.name) + efield('Slug', 'tSlug', t.slug) + efield('Main slug', 'tMainSlug', t.mainSlug) +
          efield('Year', 'tYear', t.year, 'number') + efield('Price (AED)', 'tPrice', t.price, 'number') + esel('Body type', 'tBody', t.bodyTypeId, btOpts) +
        '</div>' +
        '<div class="ed-toggles" style="margin-top:10px">' + etog('Flagship / high trim', 'tHighTrim', t.highTrim) + '</div>' +
        sec('Powertrain') +
        '<div class="ed-grid c3">' +
          efield('Engine', 'tEngine', t.engine) + efield('Cylinders', 'tCylinders', t.cylinders) + efield('Displacement (cc)', 'tDisplacement', t.displacement, 'number') +
          efield('Drive', 'tDrive', t.drive) + efield('Power (hp)', 'tPower', t.power, 'number') + efield('Torque', 'tTorque', t.torque) +
          efield('Transmission', 'tTransmission', t.transmission) + efield('Gearbox', 'tGearBox', t.gearBox) + efield('0–100 (s)', 'tZeroToHundred', t.zeroToHundred, 'number') +
          efield('Top speed (km/h)', 'tTopSpeed', t.topSpeed, 'number') + efield('Fuel type', 'tFuelType', t.fuelType) + efield('Fuel tank (L)', 'tFuelTankSize', t.fuelTankSize) +
          efield('Fuel econ (km/L)', 'tFuelConsumption', t.fuelConsumption, 'number') + efield('Motor', 'tMotor', t.motor) + efield('Motor type', 'tMotorType', t.motorType) +
          efield('Battery (kWh)', 'tBatteryCapacity', t.batteryCapacity) + efield('Charging time', 'tChargingTime', t.chargingTime) + efield('Battery warranty', 'tBatteryWarranty', t.batteryWarranty) +
          efield('Range (km)', 'tRange', t.range, 'number') +
        '</div>' +
        sec('Body & dimensions') +
        '<div class="ed-grid c3">' +
          efield('Doors', 'tDoors', t.doors, 'number') + efield('Seating', 'tSeatingCapacity', t.seatingCapacity) + efield('Airbags', 'tAirbags', t.airbags, 'number') +
          efield('Length (mm)', 'tLength', t.length, 'number') + efield('Width (mm)', 'tWidth', t.width, 'number') + efield('Height (mm)', 'tHeight', t.height, 'number') +
          efield('Wheelbase (mm)', 'tWheelbase', t.wheelbase, 'number') + efield('Weight (kg)', 'tWeight', t.weight, 'number') + efield('Cargo space', 'tCargoSpace', t.cargoSpace) +
          efield('Wheels', 'tWheels', t.wheels) + efield('Tyres front', 'tTyresFront', t.tyresFront) + efield('Tyres rear', 'tTyresRear', t.tyresRear) +
          efield('Front brakes', 'tFrontBrakes', t.frontBrakes) + efield('Rear brakes', 'tRearBrakes', t.rearBrakes) +
        '</div>' +
        sec('Features & equipment') +
        '<div class="ed-toggles">' + TRIM_FLAGS.map(function (f) { return etog(f.l, 't_' + f.k, t[f.k]); }).join('') + '</div>' +
        sec('Key features & media') +
        '<div class="ed-grid">' +
          elist('Key features', 'tKeyFeatures', t.keyFeatures) +
          efield('Featured image URL', 'tFeaturedImage', t.featuredImage, 'text', true) +
          elist('Gallery image URLs', 'tGallery', t.galleryImages) +
        '</div>' +
        sec('SEO & description') +
        '<div class="ed-grid">' +
          efield('Meta title', 'tMetaTitle', t.metaTitle, 'text', true) +
          earea('Meta description', 'tMetaDescription', t.metaDescription) +
          earea('Description', 'tDescription', t.description) +
        '</div>' +
        (window.cpFields ? window.cpFields.sectionHTML(t) : '');
      openModal('Edit trim — ' + (t.name || ''), body, [
        { label: 'Cancel', on: closeModal },
        { label: 'Save', cls: 'btn-primary', on: function () {
          var payload = {
            name: gv('tName'), slug: gv('tSlug'), mainSlug: gv('tMainSlug'), year: gint('tYear'), price: gnum('tPrice'),
            bodyTypeId: gv('tBody'), highTrim: gbool('tHighTrim'),
            engine: gv('tEngine'), cylinders: gv('tCylinders'), displacement: gnum('tDisplacement'),
            drive: gv('tDrive'), power: gnum('tPower'), torque: gv('tTorque'),
            transmission: gv('tTransmission'), gearBox: gv('tGearBox'), zeroToHundred: gnum('tZeroToHundred'),
            topSpeed: gnum('tTopSpeed'), fuelType: gv('tFuelType'), fuelTankSize: gv('tFuelTankSize'),
            fuelConsumption: gnum('tFuelConsumption'), motor: gv('tMotor'), motorType: gv('tMotorType'),
            batteryCapacity: gv('tBatteryCapacity'), chargingTime: gv('tChargingTime'), batteryWarranty: gv('tBatteryWarranty'),
            range: gnum('tRange'), doors: gint('tDoors'), seatingCapacity: gv('tSeatingCapacity'), airbags: gint('tAirbags'),
            length: gnum('tLength'), width: gnum('tWidth'), height: gnum('tHeight'), wheelbase: gnum('tWheelbase'), weight: gnum('tWeight'),
            cargoSpace: gv('tCargoSpace'), wheels: gv('tWheels'), tyresFront: gv('tTyresFront'), tyresRear: gv('tTyresRear'),
            frontBrakes: gv('tFrontBrakes'), rearBrakes: gv('tRearBrakes'),
            keyFeatures: glist('tKeyFeatures'), featuredImage: gv('tFeaturedImage'), galleryImages: glist('tGallery'),
            metaTitle: gv('tMetaTitle'), metaDescription: gv('tMetaDescription'), description: gv('tDescription'),
          };
          TRIM_FLAGS.forEach(function (f) { payload[f.k] = gbool('t_' + f.k); });
          if (window.cpFields) Object.assign(payload, window.cpFields.collect());
          api('/api/admin/trims/' + id, { method: 'PATCH', body: JSON.stringify(payload) }).then(function () { closeModal(); renderTrims(); D.toast('Trim saved'); }).catch(function () { D.toast('Save failed'); });
        } }
      ], true);
    }).catch(function () { D.toast('Failed to load trim'); });
  }
  function delTrim(id) {
    var t = trimCache.find(function (x) { return String(x.id) === String(id); }) || {};
    window.cpConfirm('Delete trim?', (t.name || 'This variant') + ' will be removed.', function () { api('/api/admin/trims/' + id, { method: 'DELETE' }).then(function () { renderTrims(); D.toast('Trim deleted'); }).catch(function () { D.toast('Delete failed'); }); });
  }

  // YEARS (bulk operations across trims + model year arrays)
  function newYear() { D.openDrawer(null); }
  function editYear(year) {
    openModal('Re-year listings', '<p class="cpm-msg">Moves every ' + year + ' trim to a new model year.</p>' + field('New model year', 'mY', year, 'number'), [
      { label: 'Cancel', on: closeModal }, { label: 'Save', cls: 'btn-primary', on: function () { var ny = +val('mY'); if (!ny || ny === year) { closeModal(); return; } api('/api/admin/years', { method: 'PATCH', body: JSON.stringify({ from: year, to: ny }) }).then(function () { closeModal(); reload(renderYears); D.toast('Re-yeared ' + year + ' → ' + ny); }).catch(function () { D.toast('Failed'); }); } }
    ]);
  }
  function delYear(year) {
    window.cpConfirm('Delete model year?', 'Removes all ' + year + ' trims and clears ' + year + ' from every model.', function () { api('/api/admin/years?year=' + year, { method: 'DELETE' }).then(function () { reload(renderYears); D.toast(year + ' removed'); }).catch(function () { D.toast('Failed'); }); });
  }

  function actBtns(editAttr, delAttr) {
    return '<div class="row-act">' +
      '<button ' + editAttr + ' title="Edit"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg></button>' +
      '<button ' + delAttr + ' title="Delete"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6"/></svg></button>' +
    '</div>';
  }

  /* ---------- BRANDS ---------- */
  function renderBrands() {
    var map = {};
    L().forEach(function (c) {
      var b = map[c.brand] || (map[c.brand] = { brand: c.brand, slug: c.brandSlug, models: {}, listings: 0, leads: 0, tcsum: 0, live: 0 });
      b.models[c.model] = 1; b.listings++; b.leads += c.leads || 0; b.tcsum += c.tc || 0; if (c.status === 'live') b.live++;
    });
    var rows = Object.keys(map).map(function (k) { return map[k]; }).sort(function (a, b) { return b.leads - a.leads; });
    var maxLeads = Math.max.apply(null, rows.map(function (r) { return r.leads; }).concat([1]));
    var tbl = document.getElementById('brandsTable');
    deleg(tbl, {
      'data-brandview': function (v) { var bf = document.getElementById('lstBrandFilter'); if (bf) { bf.value = v; bf.dispatchEvent(new Event('change')); } D.switchTo('listings'); },
      'data-brandmodels': function (v) { var bf = document.getElementById('lstBrandFilter'); if (bf) { bf.value = v; bf.dispatchEvent(new Event('change')); } D.switchTo('listings'); },
      'data-bedit': function (slug, b) { editBrand(slug, b.getAttribute('data-bn')); },
      'data-bdel': function (slug, b) { delBrand(slug, b.getAttribute('data-bn')); },
    });
    tbl.innerHTML = '<thead><tr><th>Brand</th><th>Models</th><th>Listings</th><th>Live</th><th>Avg true cost</th><th>Demand</th><th></th></tr></thead><tbody></tbody>';
    D.infinite(D.panelOf(tbl), tbl.querySelector('tbody'), rows, 20, function (slice) {
      return slice.map(function (b) {
        var avg = Math.round(b.tcsum / b.listings);
        return '<tr><td><div class="cell-car"><span class="cc-th ph"><span class="ph-tag" style="font-size:7px">' + b.brand + '</span></span><div class="detail-meta"><div class="cc-nm">' + b.brand + '</div><div class="dm-sub">' + Object.keys(b.models).length + ' model lines</div></div></div></td>' +
          '<td class="mono-c">' + Object.keys(b.models).length + '</td>' +
          '<td class="mono-c">' + b.listings + '</td>' +
          '<td class="mono-c">' + b.live + '</td>' +
          '<td class="mono-c" style="color:var(--accent)">AED ' + fmt(avg) + '</td>' +
          '<td><div class="bar-cell"><div class="bc-track"><div class="bc-fill" style="width:' + (b.leads / maxLeads * 100) + '%"></div></div><span class="mono-c">' + fmt(b.leads) + '</span></div></td>' +
          '<td><div class="row-act">' +
            '<button data-brandmodels="' + b.brand + '" title="View models"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/></svg></button>' +
            '<button data-brandview="' + b.brand + '" title="View cars"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg></button>' +
            '<button data-bedit="' + (b.slug || '') + '" data-bn="' + b.brand + '" title="Edit brand"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg></button>' +
            '<button data-bdel="' + (b.slug || '') + '" data-bn="' + b.brand + '" title="Delete"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6"/></svg></button>' +
          '</div></td></tr>';
      }).join('');
    });
    var nb = document.getElementById('newBrandBtn'); if (nb && !nb.__w) { nb.__w = 1; nb.addEventListener('click', newBrand); }
  }

  /* ---------- MODELS ---------- */
  function renderModels() {
    if (!document.getElementById('modelsTable')) return; // models table replaced by the card grid
    var sel = document.getElementById('modelBrandFilter'); brandFilterFill(sel);
    var bf = sel ? sel.value : 'all';
    var map = {};
    L().forEach(function (c) {
      if (bf !== 'all' && c.brand !== bf) return;
      var key = c.brand + '|' + c.model;
      var m = map[key] || (map[key] = { id: c.id, brand: c.brand, model: c.model, body: c.body, pt: c.pt, years: {}, min: Infinity, max: 0, leads: 0, count: 0, live: 0 });
      m.years[c.year] = 1; m.min = Math.min(m.min, c.price); m.max = Math.max(m.max, c.price); m.leads += c.leads || 0; m.count++; if (c.status === 'live') m.live++;
    });
    var rows = Object.keys(map).map(function (k) { return map[k]; }).sort(function (a, b) { return a.brand.localeCompare(b.brand) || a.model.localeCompare(b.model); });
    var tbl = document.getElementById('modelsTable');
    deleg(tbl, {
      'data-medit': function (id) { editModel(id); },
      'data-mdel': function (id) { delModel(id); },
    });
    tbl.innerHTML = '<thead><tr><th>Model</th><th>Body</th><th>Fuel</th><th>Trims</th><th>Years</th><th>Price range</th><th>Leads</th><th></th></tr></thead><tbody></tbody>';
    D.infinite(D.panelOf(tbl), tbl.querySelector('tbody'), rows, 20, function (slice) {
      return slice.map(function (m) {
        var ys = Object.keys(m.years).sort();
        var range = m.min === m.max ? 'AED ' + fmt(m.min) : 'AED ' + fmt(m.min) + ' <small>– ' + fmt(m.max) + '</small>';
        return '<tr><td><div class="cell-car"><span class="cc-th ph"><span class="ph-tag" style="font-size:7px">' + m.brand + ' ' + m.model + '</span></span><div class="detail-meta"><div class="cc-nm">' + m.model + '</div><div class="dm-sub">' + m.brand + '</div></div></div></td>' +
          '<td>' + m.body + '</td>' +
          '<td><span class="chip-mini pt-' + m.pt + '">' + PT[m.pt] + '</span></td>' +
          '<td class="mono-c">3</td>' +
          '<td class="mono-c">' + ys.join(', ') + '</td>' +
          '<td class="range-cell">' + range + '</td>' +
          '<td class="mono-c">' + fmt(m.leads) + '</td>' +
          '<td><div class="row-act">' +
            '<button data-medit="' + m.id + '" title="Edit"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg></button>' +
            '<button data-mdel="' + m.id + '" title="Delete"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6"/></svg></button>' +
          '</div></td></tr>';
      }).join('');
    });
    var nm2 = document.getElementById('newModelBtn'); if (nm2 && !nm2.__w) { nm2.__w = 1; nm2.addEventListener('click', newModel); }
    if (sel && !sel.__wired) { sel.__wired = true; sel.addEventListener('change', renderModels); }
  }

  /* ---------- TRIMS ---------- */
  var trimView = (function () { try { return localStorage.getItem('cp_trimview') || 'grid'; } catch (e) { return 'grid'; } })();
  var T_EDIT = '<button data-tedit="$ID" title="Edit"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg></button>';
  var T_DEL = '<button data-tdel="$ID" title="Delete"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6"/></svg></button>';
  function groupTrims(rows) {
    var groups = [], cur = null;
    rows.forEach(function (t) {
      if (!cur || cur.modelId !== t.modelId) { cur = { modelId: t.modelId, brand: t.brand, model: t.model, items: [] }; groups.push(cur); }
      cur.items.push(t);
    });
    return groups;
  }
  function trimCard(t) {
    var media = t.image
      ? '<div class="acar-media"><img src="' + t.image + '" alt="' + t.model + ' ' + t.name + '" loading="lazy"></div>'
      : '<div class="acar-media ph"><span class="ph-tag">' + t.model + ' ' + t.name + '</span></div>';
    return '<div class="acar">' + media +
      (t.highTrim ? '<span class="acar-status status live"><span class="sd"></span>High trim</span>' : '') +
      '<div class="acar-b">' +
        '<div class="acar-mk"><span class="chip-mini pt-' + t.pt + '">' + PT[t.pt] + '</span> ' + t.year + '</div>' +
        '<div class="acar-nm">' + t.name + '</div>' +
        '<div class="acar-price"><div><b>' + (t.price ? 'AED ' + fmt(t.price) : '—') + '</b></div></div>' +
        '<div class="acar-act">' + T_EDIT.replace('$ID', t.id) + T_DEL.replace('$ID', t.id) + '</div>' +
      '</div></div>';
  }
  function groupGrid(g) {
    return '<div class="trim-grp"><div class="grp-hd"><span class="grp-ttl">' + g.brand + ' ' + g.model + '</span><span class="grp-sub">' + g.items.length + ' trim' + (g.items.length > 1 ? 's' : '') + '</span></div>' +
      '<div class="acar-grid">' + g.items.map(trimCard).join('') + '</div></div>';
  }
  function groupList(g) {
    return '<div class="panel" style="margin-bottom:16px"><div class="panel-head"><h3>' + g.brand + ' ' + g.model + '</h3><span class="ph-sub">' + g.items.length + ' trim' + (g.items.length > 1 ? 's' : '') + '</span></div>' +
      '<div class="tbl-wrap"><table class="dt"><thead><tr><th>Trim</th><th>Fuel</th><th>Year</th><th>Price</th><th></th></tr></thead><tbody>' +
      g.items.map(function (t) {
        return '<tr><td><div class="cc-nm">' + t.name + (t.highTrim ? ' <span class="chip-mini" style="color:var(--accent)">high</span>' : '') + '</div></td>' +
          '<td><span class="chip-mini pt-' + t.pt + '">' + PT[t.pt] + '</span></td><td class="mono-c">' + t.year + '</td>' +
          '<td class="mono-c">' + (t.price ? 'AED ' + fmt(t.price) : '—') + '</td>' +
          '<td>' + actBtns('data-tedit="' + t.id + '"', 'data-tdel="' + t.id + '"') + '</td></tr>';
      }).join('') + '</tbody></table></div></div>';
  }
  function setTrimView(mode) {
    trimView = mode; try { localStorage.setItem('cp_trimview', mode); } catch (e) {}
    document.querySelectorAll('#trimView button').forEach(function (b) { b.classList.toggle('on', b.dataset.mode === mode); });
    renderTrims();
  }
  function renderTrims() {
    var sel = document.getElementById('trimBrandFilter'); brandFilterFill(sel);
    if (sel && !sel.__wired) { sel.__wired = true; sel.addEventListener('change', renderTrims); }
    var tv = document.getElementById('trimView');
    if (tv && !tv.__w) { tv.__w = 1; tv.querySelectorAll('button').forEach(function (b) { b.classList.toggle('on', b.dataset.mode === trimView); b.addEventListener('click', function () { setTrimView(b.dataset.mode); }); }); }
    var bf = sel ? sel.value : 'all';
    var wrap = document.getElementById('trimsWrap'); if (!wrap) return;
    deleg(wrap, { 'data-tedit': function (id) { editTrim(id); }, 'data-tdel': function (id) { delTrim(id); } });
    wrap.innerHTML = '<div class="panel" style="padding:28px;color:var(--text-dim)"><span class="inf-spin" style="vertical-align:middle"></span> Loading trims…</div>';
    api('/api/admin/trims?brand=' + encodeURIComponent(bf)).then(function (rows) {
      trimCache = rows;
      if (!rows.length) { wrap.innerHTML = '<div class="panel" style="padding:28px;color:var(--text-dim)">No trims' + (bf !== 'all' ? ' for ' + bf : '') + '.</div>'; return; }
      var groups = groupTrims(rows);
      wrap.innerHTML = '<div id="trimGroups"></div>';
      var mount = document.getElementById('trimGroups');
      var build = trimView === 'grid' ? function (s) { return s.map(groupGrid).join(''); } : function (s) { return s.map(groupList).join(''); };
      D.infinite(wrap, mount, groups, 8, build);
    }).catch(function () { wrap.innerHTML = '<div class="panel" style="padding:28px;color:var(--neg)">Failed to load trims.</div>'; });
    var nt = document.getElementById('newTrimBtn'); if (nt && !nt.__w) { nt.__w = 1; nt.addEventListener('click', function () { D.toast('Add trims from a model edit screen'); }); }
  }

  /* ---------- YEARS ---------- */
  function renderYears() {
    var map = {};
    L().forEach(function (c) {
      var y = map[c.year] || (map[c.year] = { year: c.year, models: {}, brands: {}, count: 0, leads: 0, min: Infinity, max: 0, live: 0 });
      y.models[c.brand + c.model] = 1; y.brands[c.brand] = 1; y.count++; y.leads += c.leads || 0; y.min = Math.min(y.min, c.price); y.max = Math.max(y.max, c.price); if (c.status === 'live') y.live++;
    });
    var rows = Object.keys(map).map(function (k) { return map[k]; }).sort(function (a, b) { return b.year - a.year; });
    var maxLeads = Math.max.apply(null, rows.map(function (r) { return r.leads; }).concat([1]));
    var tbl = document.getElementById('yearsTable');
    deleg(tbl, {
      'data-yedit': function (y) { editYear(+y); },
      'data-ydel': function (y) { delYear(+y); },
    });
    tbl.innerHTML = '<thead><tr><th>Year</th><th>Brands</th><th>Models</th><th>Listings</th><th>Live</th><th>Price range</th><th>Demand</th><th></th></tr></thead><tbody></tbody>';
    D.infinite(D.panelOf(tbl), tbl.querySelector('tbody'), rows, 20, function (slice) {
      return slice.map(function (y) {
        var range = y.min === y.max ? 'AED ' + fmt(y.min) : 'AED ' + fmt(y.min) + ' <small>– ' + fmt(y.max) + '</small>';
        return '<tr><td><div class="cell-car"><span class="cc-th ph" style="display:grid;place-items:center"><span style="font-family:var(--font-display);font-weight:800;font-size:13px">' + y.year + '</span></span><div class="detail-meta"><div class="cc-nm">Model year ' + y.year + '</div></div></div></td>' +
          '<td class="mono-c">' + Object.keys(y.brands).length + '</td>' +
          '<td class="mono-c">' + Object.keys(y.models).length + '</td>' +
          '<td class="mono-c">' + y.count + '</td>' +
          '<td class="mono-c">' + y.live + '</td>' +
          '<td class="range-cell">' + range + '</td>' +
          '<td><div class="bar-cell"><div class="bc-track"><div class="bc-fill" style="width:' + (y.leads / maxLeads * 100) + '%"></div></div><span class="mono-c">' + fmt(y.leads) + '</span></div></td>' +
          '<td>' + actBtns('data-yedit="' + y.year + '"', 'data-ydel="' + y.year + '"') + '</td></tr>';
      }).join('');
    });
    var ny2 = document.getElementById('newYearBtn'); if (ny2 && !ny2.__w) { ny2.__w = 1; ny2.addEventListener('click', newYear); }
  }

  /* ---------- EXPORT (CSV) ---------- */
  function dl(name, text) {
    var blob = new Blob([text], { type: 'text/csv;charset=utf-8' });
    var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
  }
  function csv(rows) { return rows.map(function (r) { return r.map(function (c) { var s = String(c == null ? '' : c); return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; }).join(','); }).join('\n'); }

  function exportCars() {
    var head = ['id', 'brand', 'model', 'year', 'body', 'powertrain', 'price', 'true_cost', 'status', 'leads', 'seo_score'];
    var rows = [head].concat(L().map(function (c) { return [c.id, c.brand, c.model, c.year, c.body, c.pt, c.price, Math.round(c.tc), c.status, c.leads, c.seo]; }));
    dl('carprices-listings.csv', csv(rows)); D.toast('Exported ' + L().length + ' cars');
  }
  function exportBrands() {
    var map = {}; L().forEach(function (c) { var b = map[c.brand] || (map[c.brand] = { models: {}, n: 0, leads: 0 }); b.models[c.model] = 1; b.n++; b.leads += c.leads; });
    var rows = [['brand', 'models', 'listings', 'leads']].concat(Object.keys(map).map(function (k) { return [k, Object.keys(map[k].models).length, map[k].n, map[k].leads]; }));
    dl('carprices-brands.csv', csv(rows)); D.toast('Exported brands');
  }
  function exportModels() {
    var rows = [['brand', 'model', 'body', 'powertrain', 'year', 'price', 'leads']].concat(L().map(function (c) { return [c.brand, c.model, c.body, c.pt, c.year, c.price, c.leads]; }));
    dl('carprices-models.csv', csv(rows)); D.toast('Exported models');
  }
  function exportTrims() {
    var rows = [['brand', 'model', 'trim', 'tier', 'year', 'price', 'status']];
    L().forEach(function (c) { trimsFor(c).forEach(function (t) { rows.push([c.brand, c.model, t.name, t.tier, c.year, t.price, c.status]); }); });
    dl('carprices-trims.csv', csv(rows)); D.toast('Exported trims');
  }
  function exportYears() {
    var map = {}; L().forEach(function (c) { var y = map[c.year] || (map[c.year] = { n: 0, leads: 0 }); y.n++; y.leads += c.leads; });
    var rows = [['year', 'listings', 'leads']].concat(Object.keys(map).sort().map(function (k) { return [k, map[k].n, map[k].leads]; }));
    dl('carprices-years.csv', csv(rows)); D.toast('Exported years');
  }

  /* ---------- IMPORT (CSV) ---------- */
  function parseCSV(text) {
    var lines = text.replace(/\r/g, '').split('\n').filter(function (l) { return l.trim(); });
    if (!lines.length) return [];
    function splitLine(line) { var out = [], cur = '', q = false; for (var i = 0; i < line.length; i++) { var ch = line[i]; if (q) { if (ch === '"') { if (line[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += ch; } else { if (ch === '"') q = true; else if (ch === ',') { out.push(cur); cur = ''; } else cur += ch; } } out.push(cur); return out; }
    var head = splitLine(lines[0]).map(function (h) { return h.trim().toLowerCase(); });
    return lines.slice(1).map(function (l) { var cells = splitLine(l); var o = {}; head.forEach(function (h, i) { o[h] = (cells[i] || '').trim(); }); return o; });
  }
  function normPt(v) { v = (v || '').toLowerCase(); if (v.indexOf('elec') >= 0 || v === 'ev' || v === 'bev') return 'ev'; if (v.indexOf('hyb') >= 0) return 'hybrid'; return 'ice'; }
  function rowToListing(o) {
    var brand = o.brand || o.make || 'Unknown', model = o.model || 'Model';
    var price = parseInt(String(o.price || o['price_from'] || '100000').replace(/[^\d]/g, ''), 10) || 100000;
    var pt = normPt(o.powertrain || o.fuel || o.pt);
    var year = parseInt(o.year, 10) || 2025;
    var body = o.body || 'SUV';
    var status = (['live', 'paused', 'draft'].indexOf((o.status || '').toLowerCase()) >= 0) ? o.status.toLowerCase() : 'draft';
    var tc = window.computeCost ? window.computeCost({ sticker: price, powertrain: pt, dailyKm: 55, salikGates: 4, insRate: 4, downPct: 20, apr: 3.5, termYears: 4, ownYears: 5 }).monthlyOutlay : Math.round(price / 40);
    return { id: (brand + '-' + model + '-' + year).toLowerCase().replace(/[^a-z0-9]+/g, '-'), brand: brand, model: model, year: year, body: body, pt: pt, price: price, tc: tc, status: status, leads: 0, views: 0, seo: 58, rating: 4.4, desc: o.description || '', meta: o.meta || '' };
  }

  var pendingRows = [];
  function openImport() { pendingRows = []; document.getElementById('impPreview').innerHTML = ''; document.getElementById('impConfirm').disabled = true; document.getElementById('impCount').textContent = ''; document.getElementById('impFile').value = ''; document.getElementById('drawerOverlay').classList.add('open'); document.getElementById('impDrawer').classList.add('open'); }
  function closeImport() { document.getElementById('drawerOverlay').classList.remove('open'); document.getElementById('impDrawer').classList.remove('open'); }
  function handleFile(file) {
    if (!file) return;
    var rd = new FileReader();
    rd.onload = function () {
      var parsed = parseCSV(String(rd.result));
      pendingRows = parsed.map(rowToListing).filter(function (r) { return r.brand && r.model; });
      var prev = pendingRows.slice(0, 6);
      document.getElementById('impPreview').innerHTML = pendingRows.length ?
        '<div class="imp-preview"><div class="ipv-head">' + pendingRows.length + ' rows detected · preview</div><table><thead><tr><th>Brand</th><th>Model</th><th>Year</th><th>Fuel</th><th>Price</th><th>Status</th></tr></thead><tbody>' +
          prev.map(function (r) { return '<tr><td>' + r.brand + '</td><td>' + r.model + '</td><td>' + r.year + '</td><td>' + PT[r.pt] + '</td><td>AED ' + fmt(r.price) + '</td><td>' + r.status + '</td></tr>'; }).join('') +
          (pendingRows.length > 6 ? '<tr><td colspan="6" style="color:var(--text-dim)">+ ' + (pendingRows.length - 6) + ' more…</td></tr>' : '') +
        '</tbody></table></div>' :
        '<div class="imp-sample" style="color:var(--neg)">No valid rows found. Check the header row has brand &amp; model columns.</div>';
      document.getElementById('impConfirm').disabled = !pendingRows.length;
      document.getElementById('impCount').textContent = pendingRows.length ? '(' + pendingRows.length + ')' : '';
    };
    rd.readAsText(file);
  }
  function confirmImport() {
    if (!pendingRows.length) return;
    D.addListings(pendingRows);
    closeImport(); D.renderListings(); D.renderKPIs(); D.renderOverviewTables();
    D.toast('Imported ' + pendingRows.length + ' cars');
    pendingRows = [];
  }
  function sampleCSV() {
    var rows = [['brand', 'model', 'year', 'body', 'powertrain', 'price', 'status'],
      ['Toyota', 'Camry', '2025', 'Sedan', 'hybrid', '128000', 'live'],
      ['Genesis', 'GV80', '2025', 'SUV', 'ice', '295000', 'draft'],
      ['BYD', 'Seal', '2025', 'Sedan', 'ev', '155000', 'live']];
    dl('carprices-import-sample.csv', csv(rows));
  }

  /* ---------- wire ---------- */
  function on(id, fn) { var el = document.getElementById(id); if (el) el.addEventListener('click', fn); }
  function boot() {
    D.onView('brands', renderBrands); D.onView('models', renderModels); D.onView('trims', renderTrims); D.onView('years', renderYears);
    on('expBtn', exportCars); on('expBrandsBtn', exportBrands); on('expModelsBtn', exportModels); on('expTrimsBtn', exportTrims); on('expYearsBtn', exportYears);
    on('impBtn', openImport); on('impCancel', closeImport); on('impDrawerClose', closeImport); on('impConfirm', confirmImport);
    var sl = document.getElementById('impSampleLink'); if (sl) sl.addEventListener('click', function (e) { e.preventDefault(); sampleCSV(); });
    var drop = document.getElementById('impDrop'), fileInput = document.getElementById('impFile');
    if (fileInput) fileInput.addEventListener('change', function () { handleFile(fileInput.files[0]); });
    if (drop) {
      ['dragenter', 'dragover'].forEach(function (ev) { drop.addEventListener(ev, function (e) { e.preventDefault(); drop.classList.add('drag'); }); });
      ['dragleave', 'drop'].forEach(function (ev) { drop.addEventListener(ev, function (e) { e.preventDefault(); drop.classList.remove('drag'); }); });
      drop.addEventListener('drop', function (e) { if (e.dataTransfer.files[0]) handleFile(e.dataTransfer.files[0]); });
    }
  }
  // build trim cards for an expanded model (model GET → trims)
  function modelTrimCardsHTML(model) {
    var trims = (model && model.trims) || [];
    if (!trims.length) return '<div style="padding:14px;color:var(--text-dim);font-size:13px">No trims under this model yet.</div>';
    return '<div class="acar-grid">' + trims.map(function (t) {
      var pt = t.isElectric || /electric/i.test(t.fuelType || '') ? 'ev' : /hybrid/i.test(t.fuelType || '') ? 'hybrid' : 'ice';
      return trimCard({ id: t.id, name: t.name, model: model.name, year: t.year || '—', price: t.price || 0, pt: pt, image: t.featuredImage, highTrim: t.highTrim });
    }).join('') + '</div>';
  }
  // expose the rich editors + trim-card builder for the Models card grid (dashboard.js)
  window.cpInventory = { editModel: editModel, editTrim: editTrim, delModel: delModel, modelTrimCardsHTML: modelTrimCardsHTML };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
