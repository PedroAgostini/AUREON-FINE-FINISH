/* Aureon home v2: scroll, motion, 3D loading, estimate form.
   GSAP, ScrollTrigger and Lenis load as deferred globals before this module runs. */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const html = document.documentElement;
const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const { gsap, ScrollTrigger, Lenis } = window;
const hasGsap = !!(gsap && ScrollTrigger);

function webglOK() {
  try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch { return false; }
}
const canGL = webglOK();
if (!canGL) html.classList.add('no-webgl');

/* ---------------- smooth scroll ---------------- */
let lenis = null;
if (hasGsap) {
  gsap.registerPlugin(ScrollTrigger);
  if (!reduce && Lenis) {
    lenis = new Lenis({ lerp: 0.1, smoothWheel: true });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add((t) => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
  }
}

/* ---------------- header, menu, anchors ---------------- */
const hdr = $('[data-hdr]');
const burger = $('[data-burger]');
const nav = $('#nav');
let lastY = scrollY;
function onScroll() {
  const y = scrollY;
  hdr.classList.toggle('is-solid', y > 40);
  const open = burger.getAttribute('aria-expanded') === 'true';
  hdr.classList.toggle('is-hidden', !open && y > innerHeight * 0.9 && y > lastY + 2);
  if (y < lastY - 2) hdr.classList.remove('is-hidden');
  lastY = y;
}
addEventListener('scroll', onScroll, { passive: true });
onScroll();

function setMenu(open) {
  burger.setAttribute('aria-expanded', String(open));
  nav.classList.toggle('is-open', open);
  hdr.classList.toggle('is-open', open);
  if (lenis) open ? lenis.stop() : lenis.start();
}
burger.addEventListener('click', () => setMenu(burger.getAttribute('aria-expanded') !== 'true'));
addEventListener('keydown', (e) => { if (e.key === 'Escape' && nav.classList.contains('is-open')) { setMenu(false); burger.focus(); } });

$$('a[href^="#"]').forEach((a) => a.addEventListener('click', (e) => {
  const id = a.getAttribute('href');
  const el = id === '#top' ? document.body : $(id);
  if (!el) return;
  e.preventDefault();
  setMenu(false);
  if (a.dataset.pick) pickService(a.dataset.pick);
  if (lenis) lenis.scrollTo(id === '#top' ? 0 : el, { offset: id === '#estimate' ? -90 : 0, duration: 1.4 });
  else el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
  if (id === '#estimate') setTimeout(() => $('[data-step].is-on input:not([type=hidden])')?.focus({ preventScroll: true }), lenis ? 1450 : 500);
}));

/* section highlighting in the nav */
const navLinks = $$('.nav a[href^="#"]');
const navObs = new IntersectionObserver((entries) => entries.forEach((en) => {
  if (!en.isIntersecting) return;
  navLinks.forEach((l) => l.classList.toggle('is-here', l.getAttribute('href') === '#' + en.target.id));
}), { rootMargin: '-45% 0px -50% 0px' });
['standard', 'work', 'services', 'reviews', 'faq'].forEach((id) => { const el = document.getElementById(id); if (el) navObs.observe(el); });

/* ---------------- hero video ---------------- */
const video = $('[data-hero-video]');
if (video) {
  const saveData = navigator.connection?.saveData;
  if (reduce || saveData) { video.removeAttribute('autoplay'); video.pause(); }
  else video.play?.().catch(() => {});
}

/* ---------------- entrance ---------------- */
/* The hero opens from a framed window while the footage settles, the header drops in
   and the headline lines rise out of their masks. On the first visit of a session it
   follows the loader, where the mark draws itself (CSS, see .intro). */
function heroIn() {
  if (!hasGsap || reduce) return;
  gsap.timeline({ defaults: { ease: 'expo.out' } })
    .fromTo('[data-hero-media]', { clipPath: 'inset(9% 7% 9% 7%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.6, ease: 'expo.inOut', clearProps: 'clipPath' }, 0)
    .from('.hero__video', { scale: 1.28, duration: 2.2 }, 0)
    .from('.hero__frame', { opacity: 0, scale: 1.04, duration: 1.6 }, 0.6)
    .from('.hdr', { yPercent: -100, opacity: 0, duration: 1.1, clearProps: 'transform,opacity' }, 0.6)
    .from('.hero__title .ln > *', { yPercent: 110, duration: 1.3, stagger: 0.12 }, 0.55)
    .from(['.hero__lead', '.hero__acts', '.hero__rail'], { y: 22, opacity: 0, duration: 1.1, stagger: 0.1 }, 0.85);
}
if (html.classList.contains('has-intro')) {
  html.classList.add('intro-lock');
  lenis?.stop();
  /* the mark needs about 1.5s once it starts drawing (see the inline script after
     .intro); a slow script load never adds to it. Fonts get a little longer. */
  const drawn = (window.__introGo || Promise.resolve()).then(() => new Promise((r) => setTimeout(r, Math.max(0, (window.__introAt || 0) + 1550 - performance.now()))));
  const fonts = Promise.race([document.fonts?.ready ?? Promise.resolve(), new Promise((r) => setTimeout(r, 2600))]);
  Promise.all([drawn, fonts]).then(() => {
    html.classList.add('is-loaded');
    html.classList.remove('intro-lock');
    lenis?.start();
    try { sessionStorage.setItem('aureon-intro', '1'); } catch {}
    heroIn();
  });
} else heroIn();

/* ---------------- ribbon: enough copies to cover the screen plus the one leaving ---------------- */
const track = $('[data-ribbon]');
let period = 0;
if (track) {
  const set = track.firstElementChild;
  const fill = () => {
    period = set.getBoundingClientRect().width;
    if (!period) return;
    const need = Math.ceil(innerWidth / period) + 1;
    while (track.children.length < need) track.append(set.cloneNode(true));
  };
  fill();
  new ResizeObserver(fill).observe(set);
  addEventListener('resize', fill);
}

/* ---------------- motion ---------------- */
if (hasGsap && !reduce) {
  html.classList.add('js-motion');

  /* hero: the footage slows and deepens as it leaves */
  gsap.to('[data-hero-media]', { yPercent: 18, scale: 1.08, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
  gsap.to('.hero__body', { y: -90, opacity: 0.15, ease: 'none', scrollTrigger: { trigger: '.hero', start: '35% top', end: 'bottom top', scrub: true } });

  /* reveals */
  ScrollTrigger.batch('[data-reveal]', { start: 'top 88%', once: true, onEnter: (els) => els.forEach((el, i) => setTimeout(() => el.classList.add('is-in'), i * 90)) });

  /* image drift inside its frame */
  $$('[data-par]').forEach((img) => {
    const box = img.closest('.why__photo, .close') || img.parentElement;
    gsap.fromTo(img, { yPercent: -6 }, { yPercent: 6, ease: 'none', scrollTrigger: { trigger: box, start: 'top bottom', end: 'bottom top', scrub: true } });
  });

  /* ribbon: endless in both directions, scroll pushes it */
  if (track) {
    let x = 0, push = 1, dir = 1;
    ScrollTrigger.create({ trigger: track, start: 'top bottom', end: 'bottom top', onUpdate: (s) => {
      dir = s.direction < 0 ? -1 : 1;
      push = Math.max(push, 1 + Math.min(4, Math.abs(s.getVelocity()) / 400));
    } });
    let speed = 1;
    gsap.ticker.add((t, ms) => {
      if (!period) return;
      const dt = Math.min(ms, 64) / 1000;
      push += (1 - push) * Math.min(1, dt * 2.5);
      speed += (dir * push - speed) * Math.min(1, dt * 6);
      x = (((x + speed * dt * Math.max(34, innerWidth * 0.032)) % period) + period) % period;
      track.style.transform = `translate3d(${-x}px,0,0)`;
    });
  }
  addEventListener('load', () => ScrollTrigger.refresh());
}

/* ---------------- THE STANDARD: mark assembles on scroll ---------------- */
const standard = $('[data-standard]');
const beats = $$('[data-beat]');
const word = $('[data-mark3d-word]');
const BEAT_AT = [0, 0.3, 0.58];
let mark = null;

function standardUI(p) {
  let i = 0;
  BEAT_AT.forEach((a, k) => { if (p >= a) i = k; });
  beats.forEach((b, k) => { b.classList.toggle('is-on', k <= i); b.classList.toggle('is-now', k === i); });
  if (word) {
    const w = Math.min(1, Math.max(0, (p - 0.84) / 0.14));
    word.style.opacity = w;
    word.style.transform = `translateY(${(1 - w) * 18}px)`;
    word.style.filter = `blur(${(1 - w) * 6}px) saturate(0.8) brightness(0.94)`;
  }
}

function loadMark() {
  return import('./logo3d.js').then(({ createMarkScene }) => createMarkScene($('[data-mark3d-canvas]')));
}

if (standard) {
  if (!canGL) {
    standard.classList.add('is-static');
  } else if (reduce || !hasGsap) {
    standard.classList.add('is-static');
    loadMark().then((m) => { mark = m; m.jumpTo(1); }).catch(() => html.classList.add('no-webgl'));
  } else {
    let progress = 0, visible = false;
    ScrollTrigger.create({
      trigger: standard,
      pin: '[data-standard-pin]',
      start: 'top top',
      end: () => '+=' + Math.round(innerHeight * (innerWidth < 960 ? 2.2 : 2.8)),
      scrub: 0.6,
      onUpdate: (self) => { progress = self.progress; standardUI(progress); mark?.setProgress(progress); },
    });
    standardUI(0);
    new IntersectionObserver(([en]) => { visible = en.isIntersecting; mark?.setActive(visible); }, { rootMargin: '300px 0px' }).observe(standard);
    standard.addEventListener('pointermove', (e) => {
      if (!mark || e.pointerType !== 'mouse') return;
      mark.setPointer((e.clientX / innerWidth) * 2 - 1, -((e.clientY / innerHeight) * 2 - 1));
    });
    /* start loading while the hero is on screen so the mark is ready on arrival */
    const go = () => loadMark().then((m) => { mark = m; m.jumpTo(progress); m.setActive(visible); }).catch((err) => { console.warn('[Aureon] mark unavailable', err); html.classList.add('no-webgl'); standard.classList.add('is-static'); });
    'requestIdleCallback' in window ? requestIdleCallback(go, { timeout: 1200 }) : setTimeout(go, 600);
  }
}

/* ---------------- WORK: grid opens the dissolve viewer ---------------- */
const lb = $('[data-lb]');
const tiles = $$('[data-open]');
if (lb && tiles.length && typeof lb.showModal === 'function') {
  const viewer = $('[data-morph]', lb);
  let opener = null;
  tiles.forEach((t) => t.addEventListener('click', () => {
    opener = t;
    lb.showModal();
    lenis?.stop();
    viewer.__morph?.jump(+t.dataset.open);
    requestAnimationFrame(() => viewer.__morph?.resize());
  }));
  $('[data-lb-close]', lb).addEventListener('click', () => lb.close());
  lb.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') { e.preventDefault(); viewer.__morph?.go(viewer.__morph.index - 1); }
    if (e.key === 'ArrowRight') { e.preventDefault(); viewer.__morph?.go(viewer.__morph.index + 1); }
  });
  lb.addEventListener('close', () => { lenis?.start(); opener?.focus({ preventScroll: true }); });
}

/* ---------------- REVIEWS: cards ----------------
   The gold stroke behind each key phrase paints in the first time its card
   is mostly on screen (on phones that includes swiping it into view). */
const rev = $('#reviews');
const rvCards = $$('[data-rv-panel]');
if (rev && rvCards.length) {
  const seen = new IntersectionObserver((entries) => entries.forEach((en) => {
    if (en.isIntersecting) { en.target.classList.add('is-seen'); seen.unobserve(en.target); }
  }), { threshold: 0.35 });
  rvCards.forEach((c) => seen.observe(c));
  rev.classList.add('is-ready');
}

/* ---------------- SERVICES: 3D viewer ---------------- */
const COPY = {
  interior: { name: 'Interior Painting', fallback: 'assets/img/living-room-interior-painting-900.webp', steps: [
    'We read the walls, trim and existing paint, and mark every crack, patch and stain before we write the scope.',
    'Furniture is covered, floors get drop cloths and every edge is masked before a brush comes out.',
    'Cracks and holes are filled, sanded smooth and spot primed so the finish coat lies flat.',
    'Two even coats, cut in by hand at the ceiling, trim and corners. Here the accent wall goes deep navy.',
    'Tape and covers come off, the room is cleaned and we walk it with you before we call it done.'] },
  exterior: { name: 'Exterior Painting', fallback: 'assets/img/red-door-portico-entry-900.webp', steps: [
    'We walk the siding, trim and weather side of the house and mark peeling paint and bare wood.',
    'Shrubs and walkways are covered, windows protected and ladders set where they will not mark the house.',
    'Loose paint is scraped, edges feathered and bare spots primed so the new coat bonds and lasts.',
    'Siding goes on side to side with attention to every lap, then trim, shutters and the front door.',
    'Covers come down, the site is cleaned and the porch lights come on over a finished house.'] },
  cabinets: { name: 'Cabinet Refinishing', fallback: 'assets/img/kitchen-cabinets-navy-island-900.webp', steps: [
    'We check the doors, boxes and old finish, and agree on the colors and sheen before anything comes apart.',
    'Doors and drawers come off and get labeled. Counters, floors and appliances are covered.',
    'Every surface is degreased and sanded so the new finish grips instead of peeling.',
    'Bright white on the perimeter and a deep navy island, sprayed and brushed to a factory-smooth finish.',
    'Doors go back on, aligned and adjusted, with new hardware set before the final walkthrough.'] },
  deck: { name: 'Deck Finishing', fallback: 'assets/img/crew-exterior-900.webp', steps: [
    'We check the boards, railings and stairs for weathering, loose fasteners and old coatings.',
    'The house wall, planters and anything near the deck are covered before cleaning starts.',
    'Boards are washed and sanded back to sound wood so the stain soaks in evenly.',
    'Stain goes on with the grain, board by board, and the railing is painted to match the house.',
    'A final pass for drips and edges, then the lanterns come on over a deck ready for the season.'] },
};
const STAGE_NAMES = ['Assess', 'Protect', 'Prepare', 'Apply', 'Refine'];

const svc = $('[data-svc]');
if (svc) {
  const tabs = $$('.svc-tab', svc);
  const stgs = $$('[data-stage]', svc);
  const t = $('[data-stage-t]', svc), p = $('[data-stage-p]', svc);
  const fallback = $('[data-viewer-fallback]', svc);
  const playBtn = $('[data-stage-play]', svc);
  const viewerEl = $('.viewer', svc);
  let kind = 'interior', stage = 0, viewer = null, playTimer = 0;

  function paint() {
    t.textContent = STAGE_NAMES[stage];
    p.textContent = COPY[kind].steps[stage];
    stgs.forEach((b, i) => { b.classList.toggle('is-on', i === stage); b.classList.toggle('is-done', i < stage); b.setAttribute('aria-pressed', String(i === stage)); });
  }
  function setStage(i, fromPlay = false) {
    stage = (i + 5) % 5;
    if (!fromPlay) stopPlay();
    paint();
    viewer?.setStage(stage);
  }
  function setKind(k) {
    kind = k;
    tabs.forEach((b) => { const on = b.dataset.kind === k; b.classList.toggle('is-on', on); b.setAttribute('aria-selected', String(on)); b.tabIndex = on ? 0 : -1; });
    fallback.src = COPY[k].fallback;
    paint();
    viewer?.setKind(k);
  }
  function stopPlay() { clearInterval(playTimer); playTimer = 0; playBtn.setAttribute('aria-pressed', 'false'); playBtn.textContent = 'Play all stages'; }
  playBtn.addEventListener('click', () => {
    if (playTimer) return stopPlay();
    playBtn.setAttribute('aria-pressed', 'true'); playBtn.textContent = 'Pause';
    setStage(0, true);
    playTimer = setInterval(() => { if (stage === 4) return stopPlay(); setStage(stage + 1, true); }, 2600);
  });

  tabs.forEach((b, i) => {
    b.addEventListener('click', () => { stopPlay(); setKind(b.dataset.kind); setStage(0); });
    b.addEventListener('keydown', (e) => {
      const d = e.key === 'ArrowDown' || e.key === 'ArrowRight' ? 1 : e.key === 'ArrowUp' || e.key === 'ArrowLeft' ? -1 : 0;
      if (!d) return;
      e.preventDefault();
      const nb = tabs[(i + d + tabs.length) % tabs.length];
      nb.focus(); nb.click();
    });
  });
  stgs.forEach((b) => b.addEventListener('click', () => setStage(+b.dataset.stage)));
  $('[data-stage-prev]', svc).addEventListener('click', () => setStage(stage - 1));
  $('[data-stage-next]', svc).addEventListener('click', () => setStage(stage + 1));
  $('[data-viewer-canvas]', svc).addEventListener('pointerdown', () => viewerEl.classList.add('is-touched'), { once: true });
  paint();

  if (canGL) {
    let started = false, visible = false;
    const start = () => {
      if (started) return;
      started = true;
      import('./service3d.js').then(({ createViewer }) => {
        viewer = createViewer($('[data-viewer-canvas]', svc));
        viewer.setKind(kind, { instant: true });
        viewer.setStage(stage, { instant: true });
        viewer.setActive(visible);
      }).catch((err) => { console.warn('[Aureon] viewer unavailable', err); html.classList.add('no-webgl'); });
    };
    new IntersectionObserver(([en]) => {
      visible = en.isIntersecting;
      if (visible) start();
      viewer?.setActive(visible);
    }, { rootMargin: '600px 0px' }).observe(svc);
    /* auto play once the first time the viewer is mostly on screen */
    if (!reduce) {
      const once = new IntersectionObserver(([en]) => {
        if (en.intersectionRatio > 0.55) { once.disconnect(); setTimeout(() => { if (stage === 0 && !playTimer) playBtn.click(); }, 900); }
      }, { threshold: [0.55] });
      once.observe($('.viewer', svc));
    }
  }
}

/* ---------------- estimate form ---------------- */
const form = $('[data-form]');
function pickService(v) {
  const r = form && $$('input[name="service"]', form).find((i) => i.value === v);
  if (r) r.checked = true;
}
if (form) {
  const steps = $$('[data-step]', form);
  const prog = $('[data-prog]', form);
  const progLabels = $$('.form__prog span', form);
  const label = $('[data-step-label]', form);
  const back = $('[data-back]', form), next = $('[data-next]', form), submit = $('[data-submit]', form);
  const status = $('[data-status]', form), done = $('[data-done]', form);
  let cur = 0;

  const params = new URLSearchParams(location.search);
  $$('[data-utm]', form).forEach((i) => { i.value = params.get(i.dataset.utm) || ''; });

  const rules = {
    service: () => !!form.querySelector('input[name="service"]:checked'),
    zip: (v) => /^\d{5}$/.test(v.trim()),
    name: (v) => v.trim().length > 1,
    phone: (v) => v.replace(/\D/g, '').replace(/^1/, '').length === 10,
    email: (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()),
  };
  function check(stepEl) {
    let ok = true, first = null;
    Object.keys(rules).forEach((k) => {
      const err = $(`[data-err="${k}"]`, stepEl);
      if (!err) return;
      const input = form.elements[k];
      const val = input && input.value !== undefined ? input.value : '';
      const good = rules[k](val);
      err.classList.toggle('is-on', !good);
      const fld = err.closest('.fld');
      fld?.classList.toggle('is-invalid', !good);
      const el = k === 'service' ? $$('input[name="service"]', form)[0] : form.elements[k];
      el?.setAttribute?.('aria-invalid', String(!good));
      if (!good) { ok = false; first = first || el; }
    });
    first?.focus();
    return ok;
  }
  function show(i) {
    cur = i;
    steps.forEach((s, k) => { s.hidden = k !== i; s.classList.toggle('is-on', k === i); });
    progLabels.forEach((l, k) => l.classList.toggle('is-on', k <= i));
    prog.style.width = `${((i + 1) / 3) * 100}%`;
    label.textContent = `Step ${i + 1} of 3`;
    back.hidden = i === 0;
    next.hidden = i === 2;
    submit.hidden = i !== 2;
    $('input:not([type=hidden]):not(.hp), textarea', steps[i])?.focus({ preventScroll: true });
  }
  next.addEventListener('click', () => { if (check(steps[cur])) show(cur + 1); });
  back.addEventListener('click', () => show(cur - 1));
  form.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && e.target.tagName === 'INPUT' && cur < 2) { e.preventDefault(); next.click(); }
  });
  $('#f-phone', form)?.addEventListener('input', (e) => {
    const d = e.target.value.replace(/\D/g, '').replace(/^1/, '').slice(0, 10);
    e.target.value = d.length > 6 ? `(${d.slice(0, 3)}) ${d.slice(3, 6)}-${d.slice(6)}` : d.length > 3 ? `(${d.slice(0, 3)}) ${d.slice(3)}` : d;
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!check(steps[2])) return;
    status.textContent = '';
    const finish = () => {
      $$('.form__prog, [data-step], .form__nav, .form__fine, [data-status]', form).forEach((el) => (el.hidden = true));
      done.hidden = false; done.focus();
      (window.dataLayer = window.dataLayer || []).push({ event: 'estimate_submit' });
    };
    if (window.AureonAntispam?.verdict()) { finish(); return; }
    form.classList.add('is-sending');
    submit.firstChild.textContent = 'Sending ';
    try {
      const res = await fetch(form.action, { method: 'POST', headers: { Accept: 'application/json' }, body: new FormData(form) });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || json.success === false) throw new Error(json.message || 'send failed');
      window.AureonAntispam?.record();
      finish();
    } catch {
      status.textContent = 'We could not send your request. Please call (781) 813-9906 or try again in a minute.';
    } finally {
      form.classList.remove('is-sending');
      submit.firstChild.textContent = 'Request my estimate ';
    }
  });
}

/* ---------------- mobile dock ---------------- */
const dock = $('[data-dock]');
if (dock) {
  let pastHero = false, onForm = false;
  const quiet = new Set(); /* sections that carry their own moment or their own CTA */
  const sync = () => dock.classList.toggle('is-on', pastHero && !onForm && !quiet.size);
  new IntersectionObserver(([en]) => { pastHero = !en.isIntersecting; sync(); }).observe($('.hero'));
  new IntersectionObserver(([en]) => { onForm = en.isIntersecting; sync(); }, { threshold: 0.1 }).observe($('#estimate'));
  const qObs = new IntersectionObserver((ens) => { ens.forEach((en) => (en.isIntersecting ? quiet.add(en.target) : quiet.delete(en.target))); sync(); }, { rootMargin: '-35% 0px -35% 0px' });
  [$('#standard'), $('.close')].forEach((el) => el && qObs.observe(el));
}

$$('[data-year]').forEach((el) => (el.textContent = new Date().getFullYear()));
