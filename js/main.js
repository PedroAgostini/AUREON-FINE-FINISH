/* Aureon Fine Finish · site behavior */
(() => {
  const root = document.documentElement;
  root.classList.add('js');

  /* Real Google reviews go here once collected. Never invent reviews.
     Shape: { text: "Quote from the review", name: "First name L.", town: "Town, MA" } */
  const REVIEWS = [
    /* Excerpts copied word for word from Aureon's Google Business Profile (5 of 25 visible without sign-in).
       "…" marks a cut. "town" holds the project described in the review, since towns are not public. */
    { name: 'Robert F.', town: 'Brick whitewash, front door and railings', text: 'Thiago and his team did an amazing job whitewashing the brick on my home, as well as painting the front door - and without being asked they surprised me by painting the iron handrails on my front step to match the door! … The work was clean and efficient, and I would absolutely recommend Aureon Fine Finish for any painting needs.' },
    { name: 'Deanna D.', town: 'Exterior painting and staining', text: 'They were extremely reliable showing up for the job, very pleasant and friendly to work with, clean and organized, and they did a wonderful job with the exterior painting and staining. They matched the colors we needed and did an impeccable job with the finish work.' },
    { name: 'Deborah O.', town: 'Interior, exterior and a 1940 bathroom', text: 'Outstanding work on interior painting, exterior painting, and complete renovation of a 1940 bathroom from the studs. … The results are Impeccable with extra attention to problems ignored by previous contractors.' },
    { name: 'Margarita B.', town: 'Fence, doors, ceilings and railings', text: 'This was a complex job that involved a large fence, handcrafted doors and ceilings, and intricate railings and cable rails. The team was professional and meticulous, and the end result is stunning.' },
    { name: 'Trish M.', town: 'Wood porches and floors', text: 'Needed our wood porches and floors done and we are so glad we hired you!! … Easy to deal with, outstanding work with care absolutely no hassle and very reasonable price.' },
  ];

  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];

  const y = $('[data-year]');
  if (y) y.textContent = new Date().getFullYear();

  /* nav: scrolled state + mobile menu */
  const nav = $('[data-nav]');
  const toggle = $('[data-menu-toggle]');
  const menu = $('[data-menu]');
  const setMenu = (open) => {
    toggle.setAttribute('aria-expanded', String(open));
    menu.hidden = !open;
    $('[data-icon-open]', toggle).toggleAttribute('hidden', open);
    $('[data-icon-close]', toggle).toggleAttribute('hidden', !open);
  };
  toggle?.addEventListener('click', () => setMenu(toggle.getAttribute('aria-expanded') !== 'true'));
  menu?.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && toggle?.getAttribute('aria-expanded') === 'true') { setMenu(false); toggle.focus(); }
  });

  /* mobile dock: show after the hero, hide over the form */
  const dock = $('[data-dock]');
  const estimate = $('#estimate');
  let formVisible = false;
  let lastY = window.scrollY;
  function onScroll() {
    const sy = window.scrollY;
    nav?.classList.toggle('is-scrolled', sy > 24);
    /* hide on scroll down, return on scroll up */
    const dy = sy - lastY;
    if (Math.abs(dy) > 6) {
      const keep = sy < 120 || toggle?.getAttribute('aria-expanded') === 'true' || nav?.contains(document.activeElement);
      nav?.classList.toggle('is-hidden', dy > 0 && !keep);
      lastY = sy;
    }
    dock?.classList.toggle('is-on', sy > window.innerHeight * 0.7 && !formVisible);
  }
  if (estimate && 'IntersectionObserver' in window) {
    new IntersectionObserver(([e]) => { formVisible = e.isIntersecting; onScroll(); }, { threshold: 0.15 }).observe(estimate);
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  nav?.addEventListener('focusin', () => nav.classList.remove('is-hidden'));
  onScroll();

  /* reviews: real ones from REVIEWS. Until those exist, bracketed placeholders show the layout.
     Placeholders are marked in the markup and must be replaced before launch. */
  const list = $('[data-reviews]');
  if (list) {
    const esc = (v) => String(v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const star = '<svg><use href="#i-star"/></svg>';
    const PLACEHOLDER = { text: '[Paste a real Google review here. Two to four sentences read best, ideally naming the room or surface that was painted.]', name: '[First name L.]', town: '[Town, MA]', ph: true };
    const items = REVIEWS.length ? REVIEWS : Array.from({ length: 6 }, () => PLACEHOLDER);
    list.innerHTML = items.map((r) => `
      <figure class="review${r.ph ? ' review--placeholder' : ''}"${r.ph ? ' data-placeholder' : ''}>
        <div class="review__top">
          <span class="stars" role="img" aria-label="5 out of 5 stars">${star.repeat(5)}</span>
          <span class="review__src">Google</span>
        </div>
        <blockquote>${esc(r.text)}</blockquote>
        <figcaption>
          <span class="review__av" aria-hidden="true">${r.ph ? '' : esc(r.name.trim().charAt(0))}</span>
          <span class="review__who"><cite>${esc(r.name)}</cite>${r.town ? `<span>${esc(r.town)}</span>` : ''}</span>
        </figcaption>
      </figure>`).join('');
  }

  /* service cards preselect the service in step one of the estimate form */
  $$('[data-service]').forEach((a) => a.addEventListener('click', () => {
    const group = $('[data-form]')?.elements.service;
    if (group) group.value = a.dataset.service;
  }));

  /* services index: hover/focus a row to swap the sticky photo */
  const svcItems = $$('.svc__item');
  const slides = $$('.svc__slide');
  const setSvc = (key) => {
    svcItems.forEach((i) => i.classList.toggle('is-active', i.dataset.svc === key));
    slides.forEach((s) => {
      const on = s.dataset.svc === key;
      if (!on && s.classList.contains('is-active')) s.classList.add('was-active');
      else if (on) s.classList.remove('was-active');
      s.classList.toggle('is-active', on);
    });
    setTimeout(() => slides.forEach((s) => { if (!s.classList.contains('is-active')) s.classList.remove('was-active'); }), 950);
  };
  svcItems.forEach((i) => {
    i.addEventListener('mouseenter', () => { if (matchMedia('(min-width: 1000px)').matches) setSvc(i.dataset.svc); });
    i.addEventListener('focusin', () => setSvc(i.dataset.svc));
  });

  /* service-area map: real vector map (MapLibre + OpenFreeMap/OpenStreetMap), restyled in the brand palette,
     loaded only when the section is near */
  const TOWNS = {
    Andover: [42.6583, -71.1368], Arlington: [42.4154, -71.1565], Boxford: [42.6612, -70.9967],
    Brookline: [42.3318, -71.1212], Burlington: [42.5048, -71.1956], Lexington: [42.4473, -71.2245],
    Lynnfield: [42.5387, -71.0481], Marblehead: [42.5001, -70.8578], Medford: [42.4184, -71.1062],
    Melrose: [42.4584, -71.0662], Newton: [42.3370, -71.2092], Rockport: [42.6556, -70.6203],
    Roslindale: [42.2832, -71.1270], Saugus: [42.4646, -71.0101], Stoneham: [42.4801, -71.0995],
    Swampscott: [42.4709, -70.9176], Wakefield: [42.5065, -71.0726], 'West Roxbury': [42.2793, -71.1495],
  };
  const HQ = 'Saugus';
  const lngLat = (name) => [TOWNS[name][1], TOWNS[name][0]];
  const mapEl = $('[data-map]');
  const buttons = $$('[data-towns] button');
  const card = $('.areas__card');
  const wideMap = matchMedia('(min-width: 900px)');
  let map = null, markers = {}, active = null, allBounds = null;

  /* keep pins clear of the overlaid card on wide screens */
  const pad = () => (wideMap.matches && card
    ? { top: 110, bottom: 70, left: 70, right: card.offsetWidth + 110 }
    : { top: 36, bottom: 70, left: 28, right: 28 });

  /* brand restyle of the OpenFreeMap "dark" style, layer by layer */
  const C = { land: '#171717', water: '#0B0B0B', green: '#1C1C1C', town: '#1E1E1E', bldg: '#232323',
    road: '#212121', roadHi: '#272727', motor: '#303030', rail: '#1E1E1E', line: '#353535',
    label: '#999999', labelHi: '#CACACA', halo: '#171717' };
  const restyle = () => {
    const set = (id, prop, val) => { if (map.getLayer(id)) try { map.setPaintProperty(id, prop, val); } catch {} };
    const hide = (id) => { if (map.getLayer(id)) map.setLayoutProperty(id, 'visibility', 'none'); };
    map.getStyle().layers.forEach(({ id, type }) => {
      if (id === 'background') return set(id, 'background-color', C.land);
      if (/^water$|ice_shelf|glacier/.test(id)) return set(id, 'fill-color', C.water);
      if (id === 'waterway') return set(id, 'line-color', C.water);
      if (/wood|park/.test(id)) { set(id, 'fill-color', C.green); return set(id, 'fill-opacity', 0.55); }
      if (/residential/.test(id)) { set(id, 'fill-color', C.town); return set(id, 'fill-opacity', 0.7); }
      if (id === 'building') { set(id, 'fill-color', C.bldg); return set(id, 'fill-outline-color', C.bldg); }
      if (/aeroway|pier/.test(id)) return set(id, type === 'fill' ? 'fill-color' : 'line-color', C.town);
      if (/casing/.test(id)) { set(id, 'line-color', C.land); return set(id, 'line-opacity', 0.6); }
      if (/motorway/.test(id) && type === 'line') { set(id, 'line-color', C.motor); return set(id, 'line-opacity', 0.85); }
      if (/major/.test(id) && type === 'line') { set(id, 'line-color', C.roadHi); return set(id, 'line-opacity', 0.8); }
      if (/highway|road/.test(id) && type === 'line') { set(id, 'line-color', C.road); return set(id, 'line-opacity', 0.75); }
      if (/dashline/.test(id)) return set(id, 'line-color', C.land);
      if (/rail/.test(id)) return set(id, 'line-color', C.rail);
      if (/boundary/.test(id)) return set(id, 'line-color', C.line);
      if (/oneway|highway_name|water_name/.test(id)) return hide(id);
      if (type === 'symbol') {
        /* our 18 towns carry their own pins and labels, so the base map stays quiet under them */
        if (/^place_/.test(id)) set(id, 'text-opacity', ['case', ['in', ['coalesce', ['get', 'name_en'], ['get', 'name']], ['literal', Object.keys(TOWNS)]], 0, 1]);
        set(id, 'text-color', /city|town/.test(id) ? C.labelHi : C.label);
        set(id, 'text-halo-color', C.halo); set(id, 'text-halo-width', 1.4); set(id, 'text-halo-blur', 0.5);
        set(id, 'icon-opacity', 0);
      }
    });
  };

  /* a circle polygon (km radius) for the reach ring */
  const ring = (center, km, n = 96) => {
    const [lng, lat] = center, pts = [];
    for (let i = 0; i <= n; i++) {
      const a = (i / n) * 2 * Math.PI;
      pts.push([lng + (km / (111.32 * Math.cos(lat * Math.PI / 180))) * Math.cos(a), lat + (km / 110.57) * Math.sin(a)]);
    }
    return { type: 'Feature', properties: {}, geometry: { type: 'Polygon', coordinates: [pts] } };
  };

  const setActive = (town) => {
    active = town;
    buttons.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.town === town)));
    Object.entries(markers).forEach(([name, m]) => m.getElement().classList.toggle('is-active', name === town));
    mapEl?.classList.toggle('has-active', Boolean(town));
    if (!map || !map.getLayer('routes')) return;
    map.setPaintProperty('routes', 'line-opacity', town ? ['case', ['==', ['get', 'town'], town], 1, 0.12] : 0.55);
    map.setPaintProperty('routes', 'line-width', town ? ['case', ['==', ['get', 'town'], town], 2.6, 1.2] : 1.3);
    if (town) map.flyTo({ center: lngLat(town), zoom: 12.4, pitch: 50, bearing: -18, padding: pad(), speed: 0.9, curve: 1.5 });
    else map.fitBounds(allBounds, { padding: pad(), pitch: 38, bearing: -12, duration: 1400 });
  };

  const initMap = () => {
    if (map || !window.maplibregl || !mapEl) return;
    allBounds = new maplibregl.LngLatBounds();
    Object.keys(TOWNS).forEach((n) => allBounds.extend(lngLat(n)));
    map = new maplibregl.Map({
      container: mapEl,
      style: 'https://tiles.openfreemap.org/styles/dark',
      bounds: allBounds, fitBoundsOptions: { padding: pad() },
      pitch: 38, bearing: -12, maxPitch: 60,
      cooperativeGestures: true,       /* ctrl/cmd + scroll to zoom, two fingers to pan: page scroll is never trapped */
      attributionControl: { compact: true },
      dragRotate: true, keyboard: false,
    });
    map.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), 'bottom-left');

    map.on('style.load', () => {
      restyle();
      map.addSource('reach', { type: 'geojson', data: ring(lngLat(HQ), 42) });
      map.addLayer({ id: 'reach-fill', type: 'fill', source: 'reach', paint: { 'fill-color': '#D4A84B', 'fill-opacity': 0.04 } });
      map.addLayer({ id: 'reach-line', type: 'line', source: 'reach', paint: { 'line-color': '#D4A84B', 'line-opacity': 0.55, 'line-width': 1.2, 'line-dasharray': [1, 3] } });
      map.addSource('routes', { type: 'geojson', data: { type: 'FeatureCollection', features: Object.keys(TOWNS).filter((n) => n !== HQ).map((n) => ({
        type: 'Feature', properties: { town: n }, geometry: { type: 'LineString', coordinates: [lngLat(HQ), lngLat(n)] } })) } });
      map.addLayer({ id: 'routes', type: 'line', source: 'routes', layout: { 'line-cap': 'round' },
        paint: { 'line-color': '#D4A84B', 'line-width': 1.3, 'line-opacity': 0, 'line-opacity-transition': { duration: 900 } } });
      requestAnimationFrame(() => map.setPaintProperty('routes', 'line-opacity', 0.55));
      map.fitBounds(allBounds, { padding: pad(), pitch: 38, bearing: -12, duration: 0 });
    });

    Object.keys(TOWNS).forEach((name, i) => {
      const hq = name === HQ;
      const el = document.createElement('div');
      el.className = `mpin${hq ? ' mpin--hq' : ''}`;
      el.innerHTML = `<span class="mpin__dot" style="--i:${i}"></span><span class="mpin__label">${hq ? 'Saugus HQ' : name}</span>`;
      el.addEventListener('click', (e) => { e.stopPropagation(); setActive(active === name ? null : name); });
      markers[name] = new maplibregl.Marker({ element: el, anchor: 'center' }).setLngLat(lngLat(name)).addTo(map);
    });

    let t;
    addEventListener('resize', () => { clearTimeout(t); t = setTimeout(() => { if (!active) map.fitBounds(allBounds, { padding: pad(), duration: 0 }); }, 200); });
    map.once('load', () => { mapEl.classList.add('is-ready'); if (active) setActive(active); });
  };

  const loadMap = () => {
    if (window.maplibregl) return initMap();
    const css = document.createElement('link');
    css.rel = 'stylesheet'; css.href = 'assets/vendor/maplibre/maplibre-gl.css';
    document.head.append(css);
    const js = document.createElement('script');
    js.src = 'assets/vendor/maplibre/maplibre-gl.js';
    js.onload = initMap;
    document.head.append(js);
  };
  if (mapEl) {
    /* position check instead of an observer: proven reliable on this page */
    const near = () => {
      if (mapEl.getBoundingClientRect().top > innerHeight + 900) return;
      removeEventListener('scroll', near); removeEventListener('resize', near);
      loadMap();
    };
    addEventListener('scroll', near, { passive: true });
    addEventListener('resize', near);
    near();
  }

  buttons.forEach((b) => {
    b.setAttribute('aria-pressed', 'false');
    b.addEventListener('click', () => setActive(b.getAttribute('aria-pressed') === 'true' ? null : b.dataset.town));
    b.addEventListener('mouseenter', () => markers[b.dataset.town]?.getElement().classList.add('is-hover'));
    b.addEventListener('mouseleave', () => markers[b.dataset.town]?.getElement().classList.remove('is-hover'));
  });

  /* form: attribution + validation + async submit */
  const form = $('[data-form]');
  if (!form) return;

  const params = new URLSearchParams(location.search);
  const store = (k, v) => { try { if (v) sessionStorage.setItem(k, v); return sessionStorage.getItem(k) || ''; } catch { return v || ''; } };
  $$('[data-utm]', form).forEach((input) => { input.value = store('aff_' + input.dataset.utm, params.get(input.dataset.utm)); });
  const ref = $('[data-referrer]', form);
  if (ref) ref.value = store('aff_ref', document.referrer && !document.referrer.includes(location.host) ? document.referrer : '');

  const rules = {
    service: (v) => v !== '',
    zip: (v) => /^\d{5}$/.test(v.trim()),
    name: (v) => v.trim().length > 1,
    phone: (v) => v.replace(/\D/g, '').length >= 10,
    email: (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()),
  };
  /* works for text inputs and radio groups (RadioNodeList) alike */
  const check = (name) => {
    const el = form.elements[name];
    const ok = rules[name](el.value || '');
    const target = el instanceof RadioNodeList ? $(`[data-group="${name}"]`, form) : el;
    target?.setAttribute('aria-invalid', String(!ok));
    const err = document.getElementById('e-' + name);
    if (err) err.hidden = ok;
    return ok;
  };
  Object.keys(rules).forEach((n) => {
    const el = form.elements[n];
    if (el instanceof RadioNodeList) {
      [...el].forEach((r) => r.addEventListener('change', () => check(n)));
      return;
    }
    el?.addEventListener('blur', () => { if (el.value) check(n); });
    el?.addEventListener('input', () => { if (el.getAttribute('aria-invalid') === 'true') check(n); });
  });

  /* steps */
  const steps = $$('[data-step]', form);
  const prog = $$('[data-fprog] li', form);
  const say = $('[data-step-say]', form);
  const stepRules = steps.map((st) => Object.keys(rules).filter((n) => {
    const el = form.elements[n];
    const node = el instanceof RadioNodeList ? el[0] : el;
    return node && st.contains(node);
  }));
  let cur = 0;
  const show = (i, focus = true) => {
    cur = i;
    steps.forEach((st, k) => st.classList.toggle('is-current', k === i));
    prog.forEach((li, k) => { li.classList.toggle('is-current', k === i); li.classList.toggle('is-done', k < i); });
    form.style.setProperty('--fp', String(i / (steps.length - 1)));
    if (say) say.textContent = `Step ${i + 1} of ${steps.length}`;
    if (focus) {
      const title = $('.fstep__title', steps[i]);
      title?.focus({ preventScroll: true });
      const top = form.getBoundingClientRect().top;
      if (top < 80) scrollTo({ top: scrollY + top - 110, behavior: 'smooth' });
    }
    (window.dataLayer = window.dataLayer || []).push({ event: 'estimate_step', step: i + 1 });
  };
  const validStep = (i) => {
    const bad = stepRules[i].filter((n) => !check(n));
    if (bad.length) {
      const el = form.elements[bad[0]];
      (el instanceof RadioNodeList ? el[0] : el).focus();
    }
    return !bad.length;
  };
  $$('[data-next]', form).forEach((b) => b.addEventListener('click', () => { if (validStep(cur)) show(cur + 1); }));
  $$('[data-back]', form).forEach((b) => b.addEventListener('click', () => show(cur - 1)));
  form.classList.add('is-stepped');
  show(0, false);

  const status = $('[data-status]', form);
  const btn = $('[data-submit]', form);
  const label = $('[data-submit-label]', form);
  const done = $('[data-done]', form);
  const setStatus = (msg, kind) => { status.textContent = msg; status.className = 'form__status' + (kind ? ' is-' + kind : ''); };

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    /* Enter inside an early step moves forward instead of submitting */
    if (cur < steps.length - 1) { if (validStep(cur)) show(cur + 1); return; }
    for (let i = 0; i < steps.length; i++) {
      if (!validStep(i)) {
        if (i !== cur) { show(i); validStep(i); } else setStatus('Please fix the highlighted fields.', 'err');
        return;
      }
    }

    /* antispam (js/antispam.js): drop bot submissions but show them the normal success state */
    const spam = window.AureonAntispam?.verdict();
    if (spam) {
      steps.forEach((st) => st.classList.remove('is-current'));
      $('[data-fprog]', form)?.setAttribute('hidden', '');
      done.hidden = false;
      return;
    }

    btn.disabled = true;
    label.textContent = 'Sending...';
    setStatus('', '');
    try {
      const res = await fetch(form.action, { method: 'POST', headers: { Accept: 'application/json' }, body: new FormData(form) });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || data.success === false) throw new Error(data.message || 'Request failed');
      window.AureonAntispam?.record();
      form.reset();
      steps.forEach((st) => st.classList.remove('is-current'));
      $('[data-fprog]', form)?.setAttribute('hidden', '');
      done.hidden = false;
      done.focus();
      (window.dataLayer = window.dataLayer || []).push({ event: 'generate_lead', form: 'estimate' });
    } catch {
      setStatus('Something went wrong on our end. Please call (781) 813-9906 or try again.', 'err');
      label.textContent = 'Request My Free Estimate';
      btn.disabled = false;
    }
  });
})();

/* Motion: intro, reveals, kinetic band, timeline, hero parallax */
(() => {
  const root = document.documentElement;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* intro: runs once per session, then removes itself */
  const intro = document.querySelector('[data-intro]');
  const endIntro = () => {
    root.classList.add('intro-done');
    intro?.remove();
    try { sessionStorage.setItem('aureon-intro', '1'); } catch {}
  };
  if (root.classList.contains('has-intro') && intro) {
    intro.addEventListener('animationend', (e) => { if (e.target === intro) endIntro(); });
    setTimeout(endIntro, 3200); /* safety net */
  } else {
    intro?.remove();
  }

  /* one-shot reveals: photos (roller wipe), heading brushstrokes, map pins.
     Checked by position on every frame, so it never depends on observer timing. */
  let pending = [...document.querySelectorAll('[data-reveal], .h2, #areas')];
  const revealRead = () => {             /* read phase: returns elements to reveal */
    if (!pending.length) return null;
    const limit = innerHeight * 0.9, hit = [];
    pending = pending.filter((t) => (t.getBoundingClientRect().top < limit ? (hit.push(t), false) : true));
    return hit;
  };
  const revealWrite = (hit) => hit?.forEach((t) => t.classList.add('is-in'));
  if (reduce) pending.forEach((t) => t.classList.add('is-in'));
  else revealWrite(revealRead());

  /* portfolio gallery: pinned + scroll-driven on wide screens, native swipe otherwise */
  const gal = document.querySelector('[data-gallery]');
  const galTrack = gal?.querySelector('[data-gal-track]');
  const galView = gal?.querySelector('.gal__viewport');
  const galItems = gal ? [...gal.querySelectorAll('.gal__item')] : [];
  const galImgs = galItems.map((f) => f.querySelector('img'));
  const wide = matchMedia('(min-width: 900px)');
  let galDist = 0, galPinned = false, galGeo = [], galVW = 0, galX = 0;

  const galMeasure = () => {
    if (!gal || !galTrack) return;
    galPinned = wide.matches && !reduce;
    gal.classList.toggle('gal--pinned', galPinned);
    if (galPinned) {
      galVW = galView.clientWidth;
      galDist = Math.max(0, galTrack.scrollWidth - galVW);
      galGeo = galItems.map((f) => f.offsetLeft + f.offsetWidth / 2); /* centers, cached */
      gal.style.height = `${innerHeight + galDist}px`;
    } else {
      galDist = 0;
      gal.style.height = '';
      galTrack.style.transform = '';
      galImgs.forEach((img) => { if (img) img.style.transform = ''; });
    }
  };
  if (gal && galTrack) {
    galMeasure();
    addEventListener('resize', galMeasure);
    wide.addEventListener?.('change', galMeasure);
    addEventListener('load', galMeasure);
    document.fonts?.ready.then(galMeasure);
    /* mouse drag on narrow windows: a native swipe row does not scroll with a mouse */
    let drag = null;
    galView.addEventListener('pointerdown', (e) => {
      if (galPinned || e.pointerType !== 'mouse' || e.button !== 0) return;
      drag = { x: e.clientX, left: galView.scrollLeft, moved: false, id: e.pointerId };
    });
    galView.addEventListener('pointermove', (e) => {
      if (!drag) return;
      const dx = e.clientX - drag.x;
      if (!drag.moved && Math.abs(dx) < 6) return;
      if (!drag.moved) {
        drag.moved = true;
        try { galView.setPointerCapture(drag.id); } catch {}
        galView.classList.add('is-dragging');
      }
      galView.scrollLeft = drag.left - dx;
    });
    const dragEnd = () => {
      if (!drag) return;
      const moved = drag.moved;
      drag = null;
      if (!moved) return;
      const edge = parseFloat(getComputedStyle(galView).scrollPaddingLeft) || 0;
      const at = galView.scrollLeft + edge;
      let target = 0, best = Infinity;
      [...galTrack.children].forEach((el) => {
        const d = Math.abs(el.offsetLeft - at);
        if (d < best) { best = d; target = el.offsetLeft - edge; }
      });
      if (!galView.classList.contains('is-looping')) galView.scrollTo({ left: target, behavior: 'smooth' });
      setTimeout(() => galView.classList.remove('is-dragging'), 450);
      galView.addEventListener('click', (ev) => { ev.preventDefault(); ev.stopPropagation(); }, { capture: true, once: true });
      setTimeout(() => galView.dispatchEvent(new Event('click')), 0);
    };
    galView.addEventListener('pointerup', dragEnd);
    galView.addEventListener('pointercancel', dragEnd);
    galView.addEventListener('dragstart', (e) => e.preventDefault());

    /* phones and narrow windows: endless row that drifts on its own and wraps without a seam.
       Two hidden copies of the set follow the originals. The drift is a compositor animation
       of the track (smooth, sub-pixel); swipes use native scrolling on top of it. */
    if (!reduce) {
      const originals = [...galTrack.children];
      for (let k = 0; k < 2; k++) originals.forEach((el) => {
        const c = el.cloneNode(true);
        c.classList.add('gal__clone');
        c.setAttribute('aria-hidden', 'true');
        c.inert = true;
        c.querySelectorAll('[id]').forEach((n) => n.removeAttribute('id'));
        galTrack.appendChild(c);
      });
      const firstClone = galTrack.children[originals.length];
      const SPEED = 34; /* px per second */
      let setW = 0, anim = null, touching = false, seen = false, resumeT = 0;
      const canRun = () => anim && seen && !touching && !drag && !galPinned;
      const loopMeasure = () => {
        galView.classList.toggle('is-looping', !galPinned);
        if (galPinned) { anim?.cancel(); anim = null; return; }
        const w = firstClone.offsetLeft - originals[0].offsetLeft;
        if (!w || (w === setW && anim)) return;
        const progress = anim ? (anim.currentTime % anim.effect.getTiming().duration) / anim.effect.getTiming().duration : 0;
        anim?.cancel();
        setW = w;
        galView.scrollLeft = setW;
        anim = galTrack.animate(
          [{ transform: 'translate3d(0,0,0)' }, { transform: `translate3d(${-setW}px,0,0)` }],
          { duration: (setW / SPEED) * 1000, iterations: Infinity, easing: 'linear' }
        );
        anim.currentTime = progress * (setW / SPEED) * 1000;
        if (!canRun()) anim.pause();
      };
      /* keep the native scroll inside the middle copy; the jump is invisible because the copies match */
      const rewrap = () => {
        if (galPinned || !setW || touching) return;
        const x = galView.scrollLeft;
        if (x >= setW * 1.5) galView.scrollLeft = x - setW;
        else if (x < setW * 0.5) galView.scrollLeft = x + setW;
      };
      const pause = () => { clearTimeout(resumeT); anim?.pause(); };
      const resume = (wait = 2000) => {
        clearTimeout(resumeT);
        resumeT = setTimeout(() => { if (canRun()) anim.play(); }, wait);
      };
      galView.addEventListener('touchstart', () => { touching = true; pause(); }, { passive: true });
      galView.addEventListener('touchend', () => { touching = false; resume(); }, { passive: true });
      galView.addEventListener('touchcancel', () => { touching = false; resume(); }, { passive: true });
      galView.addEventListener('wheel', () => { pause(); resume(); }, { passive: true });
      galView.addEventListener('pointerdown', (e) => { if (e.pointerType === 'mouse') pause(); });
      galView.addEventListener('pointerup', (e) => { if (e.pointerType === 'mouse') resume(); });
      galView.addEventListener('focusin', pause);
      galView.addEventListener('focusout', () => resume());
      let settle = 0;
      galView.addEventListener('scroll', () => { clearTimeout(settle); settle = setTimeout(rewrap, 140); }, { passive: true });
      new IntersectionObserver(([e]) => {
        seen = e.isIntersecting;
        if (seen) resume(400); else pause();
      }).observe(galView);
      loopMeasure();
      addEventListener('resize', loopMeasure);
      wide.addEventListener?.('change', loopMeasure);
      addEventListener('load', loopMeasure);
    }

    /* keyboard: focusing the CTA scrolls the page to the spot where it is on screen */
    galTrack.addEventListener('focusin', (e) => {
      if (!galPinned || !galDist) return;
      const el = e.target.closest('.gal__item, .gal__cta');
      if (!el) return;
      galView.scrollLeft = 0;
      const x = el.offsetLeft - (galVW - el.offsetWidth) / 2;
      const p = Math.min(1, Math.max(0, x / galDist));
      galX = p * galDist;
      scrollTo({ top: gal.getBoundingClientRect().top + scrollY + p * galDist, behavior: 'instant' });
    });
  }

  if (reduce) return;

  /* kinetic bands: constant drift, accelerated by scroll velocity, opposite directions */
  const bands = [...document.querySelectorAll('[data-band]')].map((el) => {
    el.innerHTML += el.innerHTML; /* duplicate for a seamless loop */
    return { el, dir: parseFloat(el.dataset.speed) || 1, x: 0, half: 0, marks: el.querySelectorAll('.band__mark') };
  });
  const bandWrap = document.querySelector('.band');
  const fill = document.querySelector('[data-steps-fill]');
  const steps = document.querySelector('.steps__list');
  const heroImg = document.querySelector('.hero__video, .hero__media img');
  /* hero video: honour reduced motion and data saver by holding the poster frame */
  const heroVid = document.querySelector('[data-hero-video]');
  if (heroVid && (matchMedia('(prefers-reduced-motion: reduce)').matches || navigator.connection?.saveData)) {
    heroVid.removeAttribute('autoplay'); heroVid.pause(); heroVid.preload = 'none';
  }

  let lastY = scrollY, vel = 0, heroY = scrollY, lastP = -1;
  /* hero parallax only on wide, fine-pointer screens: on phones it costs frames and fights touch scrolling */
  const heroPara = matchMedia('(min-width: 900px) and (pointer: fine)').matches;
  let heroCap = 0;
  const heroCapMeasure = () => { heroCap = heroImg ? Math.max(0, -heroImg.offsetTop) * 0.9 : 0; };
  heroCapMeasure(); addEventListener('resize', heroCapMeasure);
  const measure = () => bands.forEach((b) => { b.half = b.el.scrollWidth / 2; });
  measure();
  addEventListener('resize', measure);
  document.fonts?.ready.then(measure);

  const near = (r) => r.bottom > -100 && r.top < innerHeight + 100;

  const tick = () => {
    /* ---- read phase: every layout read happens here, before any write ---- */
    const y = scrollY, vh = innerHeight;
    const hit = revealRead();
    const bandOn = bandWrap ? near(bandWrap.getBoundingClientRect()) : false;
    const gr = galPinned && galDist ? gal.getBoundingClientRect() : null;
    const sr = fill && steps ? steps.getBoundingClientRect() : null;

    /* ---- write phase ---- */
    revealWrite(hit);
    vel += ((y - lastY) - vel) * 0.12;
    lastY = y;

    if (bandOn) {
      const boost = Math.min(Math.abs(vel) * 0.35, 14);
      bands.forEach((b) => {
        if (!b.half) return;
        b.x -= (0.6 + boost) * b.dir;
        if (b.x <= -b.half) b.x += b.half;
        if (b.x > 0) b.x -= b.half;
        b.el.style.transform = `translate3d(${b.x.toFixed(1)}px,0,0)`;
        const rot = `rotate(${((-b.x * 0.35) % 360).toFixed(1)}deg)`;
        b.marks.forEach((m) => { m.style.transform = rot; });
      });
    }

    /* hero parallax, eased so wheel steps glide instead of jump */
    if (heroImg && heroPara && y < vh * 1.3) {
      heroY += (y - heroY) * 0.14;
      /* capped by the media's top overflow so a fast flick up never opens a gap above the video */
      const shift = Math.min(heroY * 0.18, heroCap);
      heroImg.style.transform = `translate3d(0,${shift.toFixed(1)}px,0) scale(1.04)`;
    } else heroY = Math.min(y, vh * 1.3);

    /* gallery: eased horizontal travel with per-photo parallax */
    if (gr && gr.bottom > 0 && gr.top < vh) {
      const target = Math.min(1, Math.max(0, -gr.top / galDist)) * galDist;
      galX += (target - galX) * 0.12;
      if (Math.abs(target - galX) < 0.2) galX = target;
      galTrack.style.transform = `translate3d(${(-galX).toFixed(1)}px,0,0)`;
      galImgs.forEach((img, i) => {
        if (!img) return;
        /* -1..1, clamped so the shift never exceeds the image's 8% overhang */
        const off = Math.max(-1, Math.min(1, (galGeo[i] - galX - galVW / 2) / galVW));
        img.style.transform = `translate3d(${(off * -5).toFixed(2)}%,0,0)`;
      });
    }

    if (sr) {
      const p = Math.min(1, Math.max(0, (vh * 0.85 - sr.top) / (sr.height + vh * 0.35)));
      if (Math.abs(p - lastP) > 0.001) { fill.style.setProperty('--p', p.toFixed(3)); lastP = p; }
    }
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
})();
