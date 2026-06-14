/* ============================================================
   CarPrices.ae — WhatsApp instant handoff
   Floating button on every page + window.cpWhatsApp(message) helper
   used by the lead funnel / VDP for car-specific handoff.
   (Demo number — replace with the real business WhatsApp line.)
   ============================================================ */
(function () {
  'use strict';
  var NUMBER = '971500000000'; // demo UAE business number

  var WA_ICON = '<svg viewBox="0 0 32 32" fill="currentColor"><path d="M16 3C9 3 3.5 8.5 3.5 15.5c0 2.4.7 4.7 1.9 6.7L3 29l7-1.8c1.9 1 4 1.6 6 1.6 7 0 12.5-5.5 12.5-12.5S23 3 16 3Zm0 22.5c-1.8 0-3.6-.5-5.1-1.4l-.4-.2-4.2 1.1 1.1-4-.2-.4a10 10 0 0 1-1.6-5.6C5.6 9.7 10.3 5 16 5s10.4 4.7 10.4 10.5S21.7 25.5 16 25.5Zm5.7-7.8c-.3-.2-1.8-.9-2.1-1-.3-.1-.5-.2-.7.2-.2.3-.8 1-1 1.2-.2.2-.4.2-.7.1-1.8-.9-3-1.6-4.2-3.6-.3-.5.3-.5.9-1.6.1-.2 0-.4 0-.6l-1-2.3c-.3-.6-.5-.5-.7-.6h-.6c-.2 0-.6.1-.9.4-.3.3-1.2 1.2-1.2 2.9s1.2 3.3 1.4 3.6c.2.2 2.4 3.7 5.9 5.2 2.2.9 3 1 4.1.9.7-.1 1.8-.7 2.1-1.5.3-.7.3-1.4.2-1.5-.1-.2-.3-.2-.6-.4Z"/></svg>';

  window.cpWhatsApp = function (message) {
    var text = encodeURIComponent(message || "Hi CarPrices.ae — I'd like help choosing a car.");
    window.open('https://wa.me/' + NUMBER + '?text=' + text, '_blank', 'noopener');
  };

  function init() {
    if (document.querySelector('.wa-launcher')) return;
    var b = document.createElement('button');
    b.className = 'wa-launcher';
    b.setAttribute('aria-label', 'Chat on WhatsApp');
    b.innerHTML = '<span class="wa-ic">' + WA_ICON + '</span><span class="wa-label">WhatsApp us</span>';
    b.addEventListener('click', function () {
      window.cpWhatsApp("Hi CarPrices.ae 👋 I'm browsing cars and would like some help.");
    });
    document.body.appendChild(b);

    // lift above the mobile lead bar on the VDP
    if (document.querySelector('.mobile-leadbar')) {
      var mq = window.matchMedia('(max-width: 940px)');
      var apply = function () { b.style.bottom = mq.matches ? '84px' : '22px'; };
      apply(); mq.addEventListener('change', apply);
    }
  }

  // expose the icon for inline buttons
  window.CP_WA_ICON = WA_ICON;

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
