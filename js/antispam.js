/* Aureon antispam: client-side filters in front of Web3Forms.
   Layers: honeypot field, time trap, real-interaction check, link and keyword rules, local rate limit.
   main.js asks AureonAntispam.verdict() before sending. A non-empty verdict means the request is
   dropped while the visitor sees the normal success message, so bots learn nothing. */
(() => {
  const form = document.querySelector('[data-form]');
  if (!form) return;

  const opened = Date.now();
  let interacted = false;
  const mark = () => { interacted = true; };
  ['pointerdown', 'keydown', 'touchstart', 'input'].forEach((ev) => form.addEventListener(ev, mark, { once: true, passive: true }));

  const MIN_MS = 4000;                       // nobody fills three steps in under 4 seconds
  const LINK = /(https?:\/\/|www\.|\[url|<a\s|\.ru\b|\.xyz\b)/gi;
  const WORDS = /\b(seo|backlinks?|guest post|rank(ing)? (your|my) (site|website)|crypto|bitcoin|forex|casino|viagra|cialis|loan offer|web design services|lead generation services)\b/i;
  const SCRIPT = /[\u0400-\u04FF\u0600-\u06FF\u4E00-\u9FFF]/;  // Cyrillic, Arabic, CJK: not this audience
  const KEY = 'aureon-sends';
  const LIMIT = 3, WINDOW = 60 * 60 * 1000; // 3 sends per hour per browser

  const sends = () => {
    try { return JSON.parse(localStorage.getItem(KEY) || '[]').filter((t) => Date.now() - t < WINDOW); } catch { return []; }
  };

  window.AureonAntispam = {
    verdict() {
      const d = new FormData(form);
      if (d.get('botcheck')) return 'honeypot';
      if (Date.now() - opened < MIN_MS) return 'too-fast';
      if (!interacted) return 'no-interaction';
      const name = String(d.get('name') || '');
      const text = `${name} ${d.get('message') || ''}`;
      if (new RegExp(LINK.source, 'i').test(name)) return 'link-in-name';
      if ((text.match(LINK) || []).length > 1) return 'links';
      if (WORDS.test(text) || SCRIPT.test(text)) return 'content';
      if (sends().length >= LIMIT) return 'rate';
      return '';
    },
    record() {
      try { localStorage.setItem(KEY, JSON.stringify([...sends(), Date.now()])); } catch {}
    },
  };
})();
