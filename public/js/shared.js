/* ============================================================
   CarPrices.ae — shared utilities (vanilla, lightweight)
   ============================================================ */
(function () {
  'use strict';

  /* ---- AED formatting ---- */
  window.fmtAED = function (n, dp) {
    if (dp == null) dp = 0;
    return Number(n).toLocaleString('en-AE', { minimumFractionDigits: dp, maximumFractionDigits: dp });
  };

  /* ---- Scroll reveal ---- */
  function initReveal() {
    var els = document.querySelectorAll('.reveal');
    if (!('IntersectionObserver' in window) || els.length === 0) {
      els.forEach(function (e) { e.classList.add('in'); });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -8% 0px' });
    els.forEach(function (e) { io.observe(e); });
  }

  /* ---- Count up (when visible) ---- */
  window.countUp = function (el, to, opts) {
    opts = opts || {};
    var dur = opts.dur || 1400, dp = opts.dp || 0, prefix = opts.prefix || '', suffix = opts.suffix || '';
    var from = opts.from || 0, start = null;
    function step(ts) {
      if (!start) start = ts;
      var p = Math.min((ts - start) / dur, 1);
      var e = 1 - Math.pow(1 - p, 3); // easeOutCubic
      var val = from + (to - from) * e;
      el.textContent = prefix + window.fmtAED(val, dp) + suffix;
      if (p < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  };

  function initCounters() {
    var els = document.querySelectorAll('[data-count]');
    if (!('IntersectionObserver' in window)) {
      els.forEach(function (e) { e.textContent = (e.dataset.prefix || '') + window.fmtAED(+e.dataset.count, +e.dataset.dp || 0) + (e.dataset.suffix || ''); });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) {
          window.countUp(en.target, +en.target.dataset.count, {
            dur: +en.target.dataset.dur || 1400,
            dp: +en.target.dataset.dp || 0,
            prefix: en.target.dataset.prefix || '',
            suffix: en.target.dataset.suffix || ''
          });
          io.unobserve(en.target);
        }
      });
    }, { threshold: 0.6 });
    els.forEach(function (e) { io.observe(e); });
  }

  /* ---- Mobile nav ---- */
  function initNav() {
    var burger = document.querySelector('.nav-burger');
    var sheet = document.querySelector('.nav-sheet');
    if (!burger || !sheet) return;
    burger.addEventListener('click', function () {
      var open = sheet.classList.toggle('open');
      burger.setAttribute('aria-expanded', open ? 'true' : 'false');
      document.body.style.overflow = open ? 'hidden' : '';
    });
    sheet.querySelectorAll('a').forEach(function (a) {
      a.addEventListener('click', function () { sheet.classList.remove('open'); document.body.style.overflow = ''; });
    });
  }

  document.addEventListener('DOMContentLoaded', function () {
    initReveal();
    initCounters();
    initNav();
  });
})();
