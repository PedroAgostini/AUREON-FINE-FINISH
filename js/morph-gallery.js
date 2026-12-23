/* Morph gallery: the project photos dissolve into each other through noise
   instead of cutting or cross-fading. Ported to plain WebGL from the
   "Morph Gallery" component on 21st.dev (React original), then tuned for
   Aureon: the dissolve front carries a thin warm "wet paint" edge, each photo
   has a focal point so tall shots keep the door or the post in frame, and
   the autoplay timer is drawn under the active thumbnail.

   One full-screen shader pass over two textures. An fbm noise field gives
   every pixel a threshold and the progress value sweeps past those
   thresholds, biased by the brightness of the incoming photo, so its lit
   areas come through first.

   Markup contract (see index.html, #work):
   [data-morph]               region, focusable, takes arrow keys and swipes
     .morph__stage            click left half = previous, right half = next
     [data-morph-canvas]      the WebGL canvas
     [data-morph-fallback]    stacked <img data-focus="x y">, one per photo
     [data-morph-cursor]      arrow that follows a fine pointer over the stage
     [data-morph-prev/next]   arrows
     [data-morph-n]           current number
     [data-morph-go="i"]      thumbnail buttons; the active one shows the timer
     [data-morph-live]        polite live region

   Without WebGL (or before the textures land) the stacked images cross-fade,
   so the gallery always works. Reduced motion: instant swaps, no autoplay. */

const VERT = `
attribute vec2 a_position;
varying vec2 v_uv;
void main() {
  v_uv = a_position * 0.5 + 0.5;
  gl_Position = vec4(a_position, 0.0, 1.0);
}`;

const FRAG = `
precision highp float;
uniform sampler2D u_from;
uniform sampler2D u_to;
uniform float u_progress;
uniform vec2 u_resolution;
uniform float u_fromAspect;
uniform float u_toAspect;
uniform vec2 u_fromFocus;
uniform vec2 u_toFocus;
uniform float u_scale;
uniform float u_direction;
uniform float u_edge;
uniform float u_drift;
uniform float u_glow;
uniform float u_fit;
uniform vec3 u_bg;
varying vec2 v_uv;

vec3 permute(vec3 x) { return mod(((x * 34.0) + 1.0) * x, 289.0); }

float snoise(vec2 v) {
  const vec4 C = vec4(0.211324865405187, 0.366025403784439, -0.577350269189626, 0.024390243902439);
  vec2 i  = floor(v + dot(v, C.yy));
  vec2 x0 = v - i + dot(i, C.xx);
  vec2 i1 = (x0.x > x0.y) ? vec2(1.0, 0.0) : vec2(0.0, 1.0);
  vec4 x12 = x0.xyxy + C.xxzz;
  x12.xy -= i1;
  i = mod(i, 289.0);
  vec3 p = permute(permute(i.y + vec3(0.0, i1.y, 1.0)) + i.x + vec3(0.0, i1.x, 1.0));
  vec3 m = max(0.5 - vec3(dot(x0, x0), dot(x12.xy, x12.xy), dot(x12.zw, x12.zw)), 0.0);
  m = m * m; m = m * m;
  vec3 x  = 2.0 * fract(p * C.www) - 1.0;
  vec3 h  = abs(x) - 0.5;
  vec3 ox = floor(x + 0.5);
  vec3 a0 = x - ox;
  m *= 1.79284291400159 - 0.85373472095314 * (a0 * a0 + h * h);
  vec3 g;
  g.x  = a0.x  * x0.x  + h.x  * x0.y;
  g.yz = a0.yz * x12.xz + h.yz * x12.yw;
  return 130.0 * dot(m, g);
}

float fbm(vec2 v) {
  float value = 0.0, amplitude = 0.5;
  for (int i = 0; i < 5; i++) { value += amplitude * snoise(v); v *= 2.0; amplitude *= 0.5; }
  return value;
}

/* reflect instead of clamping, so the drift never smears edge pixels */
vec2 mirror(vec2 uv) { return 1.0 - abs(1.0 - mod(uv, 2.0)); }

/* cover: fill the canvas around a focal point, kept inside the image.
   contain: show the whole photo on the background colour. */
vec4 sampleImg(sampler2D tex, vec2 uv, float imgAspect, vec2 focus) {
  float canvasAspect = u_resolution.x / u_resolution.y;
  if (u_fit < 0.5) {
    vec2 scale = (canvasAspect > imgAspect) ? vec2(1.0, imgAspect / canvasAspect) : vec2(canvasAspect / imgAspect, 1.0);
    vec2 center = clamp(focus, scale * 0.5, 1.0 - scale * 0.5);
    return texture2D(tex, mirror((uv - 0.5) * scale + center));
  }
  vec2 scale = (canvasAspect > imgAspect) ? vec2(canvasAspect / imgAspect, 1.0) : vec2(1.0, imgAspect / canvasAspect);
  vec2 p = (uv - 0.5) * scale + 0.5;
  if (p.x < 0.0 || p.x > 1.0 || p.y < 0.0 || p.y > 1.0) return vec4(u_bg, 1.0);
  return texture2D(tex, p);
}

void main() {
  float adjusted = u_progress * (1.0 + 2.0 * u_edge) - u_edge;
  float noise = fbm(v_uv * u_scale + vec2(0.0, u_progress * u_direction)) * 0.5 + 0.5;
  noise = smoothstep(0.0, 2.0, length(sampleImg(u_to, v_uv, u_toAspect, u_toFocus).rgb) + noise);
  float mixFactor = 1.0 - smoothstep(adjusted - u_edge, adjusted + u_edge, noise);
  vec4 a = sampleImg(u_from, v_uv + vec2(0.0, noise * u_progress * u_drift * u_direction), u_fromAspect, u_fromFocus);
  vec4 b = sampleImg(u_to, v_uv + vec2(0.0, noise * (1.0 - u_progress) * -0.5 * u_drift * u_direction), u_toAspect, u_toFocus);
  vec4 color = mix(a, b, mixFactor);

  /* the advancing front reads as a wet edge of warm paint, never a glow */
  float band = 1.0 - abs(mixFactor * 2.0 - 1.0);
  float luma = dot(color.rgb, vec3(0.299, 0.587, 0.114));
  vec3 warm = vec3(0.83, 0.63, 0.24) * (0.45 + 0.75 * luma);
  color.rgb = mix(color.rgb, warm, pow(band, 2.2) * 0.5 * sin(3.14159 * u_progress) * u_glow);
  gl_FragColor = color;
}`;

const OPTS = { duration: 1600, noiseScale: 3.0, edge: 0.14, drift: 0.28, glow: 1, dwell: 6000 };

const easeInOutQuint = (t) => {
  const x = Math.min(Math.max(t, 0), 1);
  return x < 0.5 ? 16 * x ** 5 : 1 - (-2 * x + 2) ** 5 / 2;
};

function compile(gl, type, src) {
  const s = gl.createShader(type);
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) || 'shader compile failed');
  return s;
}

function link(gl) {
  const p = gl.createProgram();
  const v = compile(gl, gl.VERTEX_SHADER, VERT), f = compile(gl, gl.FRAGMENT_SHADER, FRAG);
  gl.attachShader(p, v); gl.attachShader(p, f); gl.linkProgram(p);
  gl.deleteShader(v); gl.deleteShader(f);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) || 'link failed');
  return p;
}

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.decoding = 'async';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('could not load ' + src));
    img.src = src;
  });
}

function initMorph(root) {
  const stage = root.querySelector('.morph__stage');
  const canvas = root.querySelector('[data-morph-canvas]');
  const imgs = [...root.querySelectorAll('[data-morph-fallback] img')];
  const thumbs = [...root.querySelectorAll('[data-morph-go]')];
  const num = root.querySelector('[data-morph-n]');
  const live = root.querySelector('[data-morph-live]');
  const capT = root.querySelector('[data-morph-t]'), capD = root.querySelector('[data-morph-d]');
  const cursor = root.querySelector('[data-morph-cursor]');
  const n = imgs.length;
  if (!n || !stage) return;

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
  const ds = root.dataset;
  const contain = ds.morphFit === 'contain';
  const dwell = ds.morphAutoplay === '0' ? 0 : OPTS.dwell;
  const bg = (ds.morphBg || '#0b0c0e').match(/\w\w/g).map((h) => parseInt(h, 16) / 255);
  let active = 0;

  /* focal points: "x y" as fractions from the top left; GL wants y from the bottom */
  const focus = imgs.map((el) => {
    const parts = (el.dataset.focus || '').split(/\s+/).map(Number);
    const x = Number.isFinite(parts[0]) ? parts[0] : 0.5, y = Number.isFinite(parts[1]) ? parts[1] : 0.5;
    el.style.objectPosition = `${x * 100}% ${y * 100}%`;
    return [x, 1 - y];
  });

  /* ---- WebGL state ---- */
  let gl = null, uniforms = {}, textures = [], aspects = [], glReady = false;
  let from = 0, to = 0, progress = 1, startedAt = 0, direction = 1, raf = 0;

  const pick = (i) => textures[i] || textures.find(Boolean) || null;

  function resize() {
    if (!gl) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.round(canvas.clientWidth * dpr), h = Math.round(canvas.clientHeight * dpr);
    if (!w || !h || (canvas.width === w && canvas.height === h)) return;
    canvas.width = w; canvas.height = h;
    gl.viewport(0, 0, w, h);
    requestDraw();
  }

  function draw() {
    raf = 0;
    if (!glReady) return;
    if (progress < 1) {
      progress = reduced.matches ? 1 : easeInOutQuint((performance.now() - startedAt) / OPTS.duration);
    }
    const fromTex = pick(from), toTex = pick(to);
    if (!fromTex || !toTex) return;
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, fromTex); gl.uniform1i(uniforms.from, 0);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, toTex); gl.uniform1i(uniforms.to, 1);
    gl.uniform1f(uniforms.progress, progress);
    gl.uniform2f(uniforms.resolution, canvas.width, canvas.height);
    gl.uniform1f(uniforms.fromAspect, aspects[from] || 1);
    gl.uniform1f(uniforms.toAspect, aspects[to] || 1);
    gl.uniform2f(uniforms.fromFocus, focus[from][0], focus[from][1]);
    gl.uniform2f(uniforms.toFocus, focus[to][0], focus[to][1]);
    gl.uniform1f(uniforms.scale, OPTS.noiseScale);
    gl.uniform1f(uniforms.direction, direction);
    gl.uniform1f(uniforms.edge, OPTS.edge);
    gl.uniform1f(uniforms.drift, OPTS.drift);
    gl.uniform1f(uniforms.glow, OPTS.glow);
    gl.uniform1f(uniforms.fit, contain ? 1 : 0);
    gl.uniform3f(uniforms.bg, bg[0], bg[1], bg[2]);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    /* only keep the loop alive while a dissolve is running */
    if (progress < 1) requestDraw();
  }
  function requestDraw() { if (!raf) raf = requestAnimationFrame(draw); }

  function setupGL() {
    gl = canvas.getContext('webgl', { alpha: false, antialias: false, preserveDrawingBuffer: false });
    if (!gl) return;
    try {
      const program = link(gl);
      gl.useProgram(program);
      const buf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
      const loc = gl.getAttribLocation(program, 'a_position');
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
      ['from', 'to', 'progress', 'resolution', 'fromAspect', 'toAspect', 'fromFocus', 'toFocus', 'scale', 'direction', 'edge', 'drift', 'glow', 'fit', 'bg']
        .forEach((k) => (uniforms[k] = gl.getUniformLocation(program, 'u_' + k)));
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    } catch (err) {
      console.warn('[Aureon] gallery shader unavailable', err);
      gl = null;
      return;
    }
    new ResizeObserver(resize).observe(canvas);
    /* upload each photo as it arrives; the canvas shows once the current one is in */
    imgs.forEach((el, i) => {
      loadImage(el.currentSrc || el.src).then((img) => {
        const tex = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        textures[i] = tex;
        aspects[i] = img.naturalWidth / Math.max(img.naturalHeight, 1);
        if ((!glReady && textures[active]) || (glReady && i === active && !root.classList.contains('is-gl'))) {
          glReady = true;
          from = to = active; progress = 1;
          resize(); requestDraw();
          root.classList.add('is-gl');
        }
      }, () => {});
    });
    canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); glReady = false; root.classList.remove('is-gl'); });
  }

  /* ---- navigation ---- */
  function go(next) {
    const i = ((next % n) + n) % n;
    if (i === active) return;
    const prev = active;
    active = i;
    if (glReady && textures[i]) {
      /* start from whatever dominates the screen right now, even mid-dissolve */
      from = progress < 0.5 ? from : to;
      to = i;
      progress = 0; startedAt = performance.now();
      direction = ((i - prev + n) % n) * 2 <= n ? 1 : -1;
      requestDraw();
    }
    paint(i);
  }

  /* jump without a dissolve, e.g. when the viewer opens on a chosen photo */
  function jump(i) {
    active = ((i % n) + n) % n;
    from = to = active; progress = 1;
    requestDraw();
    paint(active, true);
  }

  function paint(i, quiet) {
    imgs.forEach((el, k) => el.classList.toggle('is-on', k === i));
    thumbs.forEach((b, k) => b.setAttribute('aria-current', String(k === i)));
    /* the photo is not uploaded yet: let the stacked image show through */
    if (glReady) root.classList.toggle('is-gl', !!textures[i]);
    const strip = thumbs[i]?.closest('ul');
    if (strip && strip.scrollWidth > strip.clientWidth) {
      const b = thumbs[i];
      strip.scrollTo({ left: b.offsetLeft - (strip.clientWidth - b.offsetWidth) / 2, behavior: reduced.matches || quiet ? 'auto' : 'smooth' });
    }
    if (num) num.textContent = String(i + 1).padStart(2, '0');
    if (capT) capT.textContent = imgs[i].dataset.title || '';
    if (capD) capD.textContent = imgs[i].dataset.desc || '';
    if (live && !quiet) live.textContent = `${imgs[i].alt}, ${i + 1} of ${n}`;
  }

  root.querySelector('[data-morph-prev]')?.addEventListener('click', () => go(active - 1));
  root.querySelector('[data-morph-next]')?.addEventListener('click', () => go(active + 1));
  thumbs.forEach((b) => b.addEventListener('click', () => go(+b.dataset.morphGo)));
  if (ds.morphKeys !== '0') root.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') { e.preventDefault(); go(active - 1); }
    if (e.key === 'ArrowRight') { e.preventDefault(); go(active + 1); }
  });
  root.__morph = { go, jump, get index() { return active; }, resize: () => resize() };

  /* stage: swipe or drag past 48px, or a plain click on either half */
  const side = (x) => (x - stage.getBoundingClientRect().left < stage.clientWidth / 2 ? -1 : 1);
  let sx = null;
  stage.addEventListener('pointerdown', (e) => { if (e.button === 0) sx = e.clientX; });
  stage.addEventListener('pointercancel', () => (sx = null));
  stage.addEventListener('pointerup', (e) => {
    if (sx === null) return;
    const dx = e.clientX - sx; sx = null;
    if (Math.abs(dx) > 48) go(active + (dx < 0 ? 1 : -1));
    else if (Math.abs(dx) < 8) go(active + side(e.clientX));
  });

  /* arrow that trails a fine pointer and points where a click will go */
  if (cursor) {
    let tx = 0, ty = 0, cx = 0, cy = 0, craf = 0, shown = false;
    const follow = () => {
      cx += (tx - cx) * 0.22; cy += (ty - cy) * 0.22;
      cursor.style.transform = `translate3d(${cx}px, ${cy}px, 0)`;
      craf = Math.abs(tx - cx) + Math.abs(ty - cy) > 0.3 ? requestAnimationFrame(follow) : 0;
    };
    stage.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse' || !finePointer.matches) return;
      const r = stage.getBoundingClientRect();
      tx = e.clientX - r.left; ty = e.clientY - r.top;
      if (!shown || reduced.matches) { cx = tx; cy = ty; shown = true; }
      cursor.classList.toggle('is-prev', side(e.clientX) < 0);
      root.classList.add('is-pointing');
      if (!craf) craf = requestAnimationFrame(follow);
    });
    stage.addEventListener('pointerleave', () => { root.classList.remove('is-pointing'); shown = false; });
  }

  /* ---- autoplay: the timer is the CSS line under the active thumbnail;
     when it finishes, advance. Paused off screen, on hover, while a keyboard
     user is inside and in background tabs. Off with reduced motion. ---- */
  let onScreen = false, hovered = false, focused = false;
  const keyboardInside = () => root.matches(':focus-visible') || !!root.querySelector(':focus-visible');
  function syncPlay() {
    root.classList.toggle('is-auto', !reduced.matches && dwell > 0);
    root.classList.toggle('is-paused', !onScreen || hovered || focused || document.hidden);
  }
  root.style.setProperty('--dwell', dwell + 'ms');
  thumbs.forEach((b) => b.addEventListener('animationend', (e) => {
    if (e.animationName === 'morph-dwell' && b.getAttribute('aria-current') === 'true' && !reduced.matches) go(active + 1);
  }));
  root.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') { hovered = true; syncPlay(); } });
  root.addEventListener('pointerleave', () => { hovered = false; syncPlay(); });
  root.addEventListener('focusin', () => { focused = keyboardInside(); syncPlay(); });
  root.addEventListener('focusout', () => setTimeout(() => { focused = keyboardInside(); syncPlay(); }));
  document.addEventListener('visibilitychange', syncPlay);
  reduced.addEventListener?.('change', syncPlay);

  /* start WebGL near the viewport; the stage opens once it is really in view */
  let started = false;
  if (ds.morphReveal !== '0') root.classList.add('is-pre');
  const near = new IntersectionObserver(([en]) => {
    if (en.isIntersecting && !started) { started = true; setupGL(); near.disconnect(); }
  }, { rootMargin: '300px 0px' });
  near.observe(root);
  new IntersectionObserver(([en]) => {
    onScreen = en.intersectionRatio > 0.45;
    if (en.intersectionRatio > 0.12) root.classList.remove('is-pre');
    syncPlay();
  }, { threshold: [0, 0.12, 0.45, 0.7] }).observe(root);

  syncPlay();
  if (num) num.textContent = '01';
}

document.querySelectorAll('[data-morph]').forEach(initMorph);
