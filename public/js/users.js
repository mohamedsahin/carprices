/* ============================================================
   CarPrices.ae — Dashboard: Team & roles (admin users + RBAC)
   Manages admin accounts/permissions via /api/admin/users, and
   tailors the nav to the signed-in user's permissions.
   ============================================================ */
(function () {
  'use strict';
  var D = window.cpDash, UI = window.cpUI;
  function api(url, opts) {
    return fetch(url, Object.assign({ headers: { 'content-type': 'application/json' } }, opts || {}))
      .then(function (r) { if (!r.ok) return r.json().then(function (e) { throw new Error(e.error || 'error'); }, function () { throw new Error('error'); }); return r.json(); });
  }
  function toast(m) { if (D && D.toast) D.toast(m); else alert(m); }

  var PERMS = ['cars', 'leads', 'seo', 'branding', 'campaigns', 'users'];
  var ROLES = ['SUPER_ADMIN', 'ADMIN', 'EDITOR', 'VIEWER'];
  var ROLE_LBL = { SUPER_ADMIN: 'Super admin', ADMIN: 'Admin', EDITOR: 'Editor', VIEWER: 'Viewer' };
  var EDIT_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>';
  var DEL_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6"/></svg>';

  function rolePill(r) { var c = r === 'SUPER_ADMIN' ? 'live' : r === 'ADMIN' ? 'paused' : 'draft'; return '<span class="status ' + c + '"><span class="sd"></span>' + (ROLE_LBL[r] || r) + '</span>'; }

  function render() {
    var tbl = document.getElementById('usersTable'); if (!tbl) return;
    tbl.innerHTML = '<tbody><tr><td style="padding:20px;color:var(--text-dim)">Loading…</td></tr></tbody>';
    api('/api/admin/users').then(function (users) {
      tbl.innerHTML = '<thead><tr><th>User</th><th>Role</th><th>Permissions</th><th>Status</th><th>Last login</th><th></th></tr></thead><tbody>' +
        users.map(function (u) {
          var perms = u.role === 'SUPER_ADMIN' ? 'All areas' : (u.permissions.length ? u.permissions.join(', ') : '—');
          var last = u.lastLoginAt ? new Date(u.lastLoginAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }) : '—';
          return '<tr><td><div class="detail-meta"><div class="cc-nm">' + u.name + '</div><div class="dm-sub">' + u.email + '</div></div></td>' +
            '<td>' + rolePill(u.role) + '</td>' +
            '<td style="font-family:var(--font-mono);font-size:11px;color:var(--text-mut)">' + perms + '</td>' +
            '<td>' + (u.active ? '<span class="status live"><span class="sd"></span>Active</span>' : '<span class="status draft"><span class="sd"></span>Disabled</span>') + '</td>' +
            '<td class="mono-c" style="color:var(--text-dim)">' + last + '</td>' +
            '<td><div class="row-act"><button data-uedit="' + u.id + '" title="Edit">' + EDIT_ICON + '</button><button data-udel="' + u.id + '" title="Delete">' + DEL_ICON + '</button></div></td></tr>';
        }).join('') + '</tbody>';
      tbl.querySelectorAll('[data-uedit]').forEach(function (b) { b.addEventListener('click', function () { openForm(users.find(function (x) { return String(x.id) === b.dataset.uedit; })); }); });
      tbl.querySelectorAll('[data-udel]').forEach(function (b) { b.addEventListener('click', function () {
        var u = users.find(function (x) { return String(x.id) === b.dataset.udel; });
        window.cpConfirm('Delete user?', u.name + ' (' + u.email + ') will lose access.', function () { api('/api/admin/users/' + u.id, { method: 'DELETE' }).then(function () { render(); toast('User deleted'); }).catch(function (e) { toast(e.message); }); });
      }); });
    }).catch(function () { tbl.innerHTML = '<tbody><tr><td style="padding:20px;color:var(--neg)">Failed to load users.</td></tr></tbody>'; });
  }

  function permChecks(sel) {
    return '<div class="dfield"><label>Permissions</label><div class="uperms" style="display:grid;grid-template-columns:1fr 1fr;gap:6px 14px;margin-top:4px">' +
      PERMS.map(function (p) { return '<label style="display:flex;align-items:center;gap:8px;font-size:var(--t-sm);text-transform:capitalize"><input type="checkbox" value="' + p + '"' + ((sel || []).indexOf(p) >= 0 ? ' checked' : '') + ' style="width:16px;height:16px;accent-color:var(--accent)"/>' + p + '</label>'; }).join('') +
      '</div></div>';
  }

  function openForm(u) {
    var isEdit = !!u;
    var body = UI.field('Full name', 'uName', u ? u.name : '') +
      (isEdit ? '' : UI.field('Email', 'uEmail', '')) +
      UI.field(isEdit ? 'New password (leave blank to keep)' : 'Password', 'uPass', '', 'password') +
      UI.field('Role', 'uRole', u ? u.role : 'VIEWER', 'select', ROLES.map(function (r) { return { v: r, t: ROLE_LBL[r] }; })) +
      permChecks(u ? u.permissions : []) +
      '<p class="cpm-msg" style="margin-top:8px">Super admins have every permission. For other roles, tick the areas they can manage.</p>';
    UI.modal(isEdit ? 'Edit user' : 'New user', body, [
      { label: 'Cancel', on: UI.close },
      { label: isEdit ? 'Save' : 'Create', cls: 'btn-primary', on: function () {
        var perms = Array.prototype.slice.call(document.querySelectorAll('.uperms input:checked')).map(function (c) { return c.value; });
        var payload = { name: UI.val('uName'), role: UI.val('uRole'), permissions: perms };
        var pass = UI.val('uPass'); if (pass) payload.password = pass;
        if (isEdit) {
          api('/api/admin/users/' + u.id, { method: 'PATCH', body: JSON.stringify(payload) }).then(function () { UI.close(); render(); toast('User updated'); }).catch(function (e) { toast(e.message); });
        } else {
          payload.email = UI.val('uEmail');
          if (!payload.email || !payload.name || !pass) { toast('Name, email and password are required'); return; }
          api('/api/admin/users', { method: 'POST', body: JSON.stringify(payload) }).then(function () { UI.close(); render(); toast('User created'); }).catch(function (e) { toast(e.message); });
        }
      } }
    ]);
  }

  /* ---- RBAC: identity + nav tailoring ---- */
  function applyMe() {
    api('/api/admin/me').then(function (m) {
      var nm = document.getElementById('suName'); if (nm) nm.textContent = m.name;
      var rl = document.getElementById('suRole'); if (rl) rl.textContent = ROLE_LBL[m.role] || m.role;
      var av = document.getElementById('suAv'); if (av) av.textContent = (m.name || 'A').split(/\s+/).map(function (s) { return s[0]; }).join('').slice(0, 2).toUpperCase();
      var all = m.role === 'SUPER_ADMIN';
      function can(p) { return all || (m.perms || []).indexOf(p) >= 0; }
      var map = { leads: 'leads', seo: 'seo', branding: 'branding', campaigns: 'campaigns', users: 'users' };
      Object.keys(map).forEach(function (v) { if (!can(map[v])) { var n = document.querySelector('.nav-item[data-view=' + v + ']'); if (n) n.style.display = 'none'; } });
      if (!can('cars')) { var g = document.getElementById('listingsGroup'); if (g) g.style.display = 'none'; }
    }).catch(function () {});
  }

  function boot() {
    if (!D || !UI) return;
    D.onView('users', render);
    var nb = document.getElementById('newUserBtn'); if (nb) nb.addEventListener('click', function () { openForm(null); });
    var lo = document.getElementById('logoutBtn'); if (lo) lo.addEventListener('click', function () { fetch('/api/auth/logout', { method: 'POST' }).then(function () { window.location.href = '/login'; }); });
    applyMe();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
