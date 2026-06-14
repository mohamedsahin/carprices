/* ============================================================
   CarPrices.ae — global theme manager (light/dark, persisted)
   Single source of truth for the theme class on <html>.
   An early inline <head> script applies the class pre-paint to
   avoid a flash; this wires the toggle buttons after load.
   ============================================================ */
(function () {
  'use strict';
  var KEY = 'cp_theme';

  function get() {
    try { return localStorage.getItem(KEY) || 'light'; } catch (e) { return 'light'; }
  }
  function apply(t) {
    var r = document.documentElement;
    r.classList.remove('theme-light', 'theme-dark');
    r.classList.add(t === 'light' ? 'theme-light' : 'theme-dark');
    document.querySelectorAll('[data-theme-toggle]').forEach(function (b) {
      b.setAttribute('aria-pressed', String(t === 'dark'));
      b.setAttribute('data-theme', t);
    });
    document.dispatchEvent(new CustomEvent('cp-theme', { detail: { theme: t } }));
  }
  function set(t) {
    try { localStorage.setItem(KEY, t); } catch (e) {}
    apply(t);
  }

  window.cpTheme = {
    get: get,
    set: set,
    toggle: function () { set(get() === 'dark' ? 'light' : 'dark'); }
  };

  document.addEventListener('DOMContentLoaded', function () {
    apply(get());
    document.querySelectorAll('[data-theme-toggle]').forEach(function (b) {
      b.addEventListener('click', function () { window.cpTheme.toggle(); });
    });
    initCampaign();
  });

  /* ---- campaign banner (set from the admin branding panel) ---- */
  function initCampaign() {
    if (document.querySelector('.dash')) return; // not on admin
    var c;
    try { c = JSON.parse(localStorage.getItem('cp_campaign') || 'null'); } catch (e) { return; }
    if (!c || !c.active || !c.label) return;
    try { if (sessionStorage.getItem('cp_campaign_dismiss') === c.label) return; } catch (e) {}
    var b = document.createElement('div');
    b.className = 'cp-campaign-banner';
    b.innerHTML = '<span class="cpb-txt">' + (c.emoji ? c.emoji + ' ' : '') + c.label + '</span>' +
      (c.cta ? '<a class="cpb-cta" href="' + (c.href || 'browse.html') + '">' + c.cta + ' →</a>' : '') +
      '<button class="cpb-x" aria-label="Dismiss">✕</button>';
    b.querySelector('.cpb-x').addEventListener('click', function () {
      b.remove(); try { sessionStorage.setItem('cp_campaign_dismiss', c.label); } catch (e) {}
    });
    document.body.insertBefore(b, document.body.firstChild);
  }
})();
