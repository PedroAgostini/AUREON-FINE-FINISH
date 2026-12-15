/* Shared behavior for secondary pages (legal, 404, card) */
(() => {
  document.documentElement.classList.add('js');
  const y = document.querySelector('[data-year]');
  if (y) y.textContent = new Date().getFullYear();

  /* contact card: native share sheet when available */
  const share = document.querySelector('[data-share]');
  if (share) {
    if (navigator.share) {
      share.hidden = false;
      share.addEventListener('click', () => navigator.share({ title: 'Aureon Fine Finish Co.', text: 'High-end painting across Greater Boston and the North Shore', url: location.origin + '/redirect' }).catch(() => {}));
    }
  }

  /* clean-cache: clear what JavaScript can reach, then go home with a fresh request */
  const cc = document.querySelector('[data-clean-cache]');
  if (cc) {
    const say = (t) => { cc.textContent = t; };
    (async () => {
      try {
        if ('caches' in window) { const keys = await caches.keys(); await Promise.all(keys.map((k) => caches.delete(k))); }
        if (navigator.serviceWorker) { const regs = await navigator.serviceWorker.getRegistrations(); await Promise.all(regs.map((r) => r.unregister())); }
        try { localStorage.clear(); sessionStorage.clear(); } catch {}
        say('Done. Taking you to the latest version of the site.');
      } catch {
        say('Cache cleared as far as this browser allows. Taking you home.');
      }
      setTimeout(() => location.replace('/?fresh=' + Date.now()), 1400);
    })();
  }
})();
