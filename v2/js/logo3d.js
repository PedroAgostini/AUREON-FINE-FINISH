/* The Aureon mark, assembled in 3D from the official artwork.
   The mark is cut into three layers (ring, silver A, gold brushstroke) taken from the
   brand file, so the finished state is the real logo, pixel for pixel. Each layer is
   given depth with a stack of darker copies behind its face, so it reads as solid
   metal while it turns.

   progress 0 to 1 (driven by scroll):
   0.00 to 0.32  the ring draws itself from the top down to its two tapered tips
   0.28 to 0.60  the silver A turns in from depth and lands in the ring
   0.56 to 0.84  the brushstroke is painted across, left to right
   0.84 to 1.00  a glint crosses the finished mark */
import * as THREE from 'three';

const clamp01 = (v) => Math.min(1, Math.max(0, v));
const seg = (p, a, b) => clamp01((p - a) / (b - a));
const lerp = (a, b, t) => a + (b - a) * t;
const easeOut = (t) => 1 - Math.pow(1 - t, 3);
const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

const SIZE = 11;            // plane size in world units (the art is a 1100px square)
const BASE = new URL('../assets/brand/mark3d/', import.meta.url);

const vert = /* glsl */`
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }`;

/* uMode 0: plain, 1: ring drawn from the top, 2: brushstroke painted left to right */
const frag = /* glsl */`
  uniform sampler2D map;
  uniform float uMode, uReveal, uGlint, uShade, uOpacity, uSide;
  varying vec2 vUv;
  const float PI = 3.14159265;
  void main() {
    vec4 c = texture2D(map, vUv);
    float edge = 0.0;
    if (uMode > 0.5 && uMode < 1.5) {
      vec2 d = vUv - vec2(0.4997, 0.4996);
      float fromTop = abs(atan(d.x, d.y));
      float head = uReveal * (PI + 0.25);
      float m = smoothstep(head, head - 0.08, fromTop);
      edge = smoothstep(head - 0.16, head - 0.02, fromTop) * m;
      c.a *= m;
    } else if (uMode > 1.5) {
      float x = vUv.x + (vUv.y - 0.5) * 0.18;
      float head = mix(0.12, 1.0, uReveal);
      float m = smoothstep(head, head - 0.05, x);
      edge = smoothstep(head - 0.08, head - 0.01, x) * m;
      c.a *= m;
    }
    if (uSide > 0.5) {
      if (c.a < 0.5) discard;
      gl_FragColor = vec4(c.rgb * uShade, 1.0);
    } else {
      float lum = dot(c.rgb, vec3(0.299, 0.587, 0.114));
      float band = exp(-pow((vUv.x * 0.8 + vUv.y * 0.6 - uGlint) * 9.0, 2.0));
      vec3 col = c.rgb + band * smoothstep(0.25, 0.9, lum) * 0.55 + edge * vec3(1.0, 0.82, 0.45) * 0.9;
      gl_FragColor = vec4(col, c.a * uOpacity);
    }
    #include <colorspace_fragment>
  }`;

function layer(tex, { mode = 0, depth = 0.16, slices = 9, shade = [0.42, 0.26] }) {
  const group = new THREE.Group();
  const geo = new THREE.PlaneGeometry(SIZE, SIZE);
  const uniforms = () => ({
    map: { value: tex }, uMode: { value: mode }, uReveal: { value: 1 }, uGlint: { value: -2 },
    uShade: { value: 1 }, uOpacity: { value: 1 }, uSide: { value: 0 },
  });
  const mats = [];
  /* the sides: darker copies stepping back, opaque, so they hide what is behind them */
  for (let i = slices; i >= 1; i--) {
    const m = new THREE.ShaderMaterial({ vertexShader: vert, fragmentShader: frag, uniforms: uniforms() });
    m.uniforms.uSide.value = 1;
    m.uniforms.uShade.value = lerp(shade[0], shade[1], i / slices);
    const mesh = new THREE.Mesh(geo, m);
    mesh.position.z = -depth * (i / slices);
    group.add(mesh);
    mats.push(m);
  }
  const face = new THREE.ShaderMaterial({ vertexShader: vert, fragmentShader: frag, uniforms: uniforms(), transparent: true, depthWrite: false });
  const faceMesh = new THREE.Mesh(geo, face);
  group.add(faceMesh);
  mats.push(face);
  return {
    group, face: faceMesh,
    set(key, v) { mats.forEach((m) => { if (key !== 'uOpacity' || m === face) m.uniforms[key].value = v; }); },
  };
}

function loadTex(loader, name) {
  return new Promise((res, rej) => loader.load(new URL(name, BASE).href, (t) => {
    t.colorSpace = THREE.SRGBColorSpace;
    res(t);
  }, undefined, rej));
}

export async function createMarkScene(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.setClearColor(0x000000, 0);

  const loader = new THREE.TextureLoader();
  const texs = await Promise.all(['ring.webp', 'a.webp', 'brush.webp'].map((n) => loadTex(loader, n)));
  texs.forEach((t) => (t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy())));
  const [tRing, tA, tBrush] = texs;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(26, 1, 1, 200);

  const mark = new THREE.Group();
  scene.add(mark);

  /* layers sit at different depths for parallax; each is scaled so that, seen head on,
     all three line up exactly with the artwork */
  const Z = { ring: 0, a: 0.42, brush: 0.78 };
  const ring = layer(tRing, { mode: 1, depth: 0.22, slices: 10 });
  const A = layer(tA, { depth: 0.34, slices: 12, shade: [0.5, 0.28] });
  const brush = layer(tBrush, { mode: 2, depth: 0.12, slices: 6, shade: [0.5, 0.3] });
  ring.face.renderOrder = 1; A.face.renderOrder = 2; brush.face.renderOrder = 3;

  const ringPivot = new THREE.Group(); ringPivot.add(ring.group); mark.add(ringPivot);
  const aPivot = new THREE.Group(); aPivot.add(A.group); mark.add(aPivot);
  const brushPivot = new THREE.Group(); brushPivot.add(brush.group); mark.add(brushPivot);

  let dist = 50;
  let target = 0, cur = 0, active = false, raf = 0, last = 0;
  const ptr = { x: 0, y: 0, tx: 0, ty: 0 };

  function place(pivot, z) {
    /* keep the projected size equal to the ring's when seen head on */
    pivot.children[0].position.z = z;
    pivot.children[0].scale.setScalar((dist - z) / dist);
  }

  function apply(p, time) {
    /* ring: drawn from the top down both sides to the tips */
    const rT = easeInOut(seg(p, 0, 0.32));
    ring.set('uReveal', rT);
    ringPivot.visible = rT > 0.001;
    ringPivot.rotation.z = lerp(-0.35, 0, easeOut(seg(p, 0, 0.36)));

    /* the A turns in from depth */
    const aT = easeOut(seg(p, 0.28, 0.6));
    aPivot.visible = aT > 0.001;
    aPivot.position.set(lerp(1.2, 0, aT), lerp(-1.6, 0, aT), lerp(-7, 0, aT));
    aPivot.rotation.set(lerp(0.5, 0, aT), lerp(-1.25, 0, aT), lerp(0.12, 0, aT));
    A.set('uOpacity', clamp01(aT * 3));

    /* brushstroke painted across */
    const bT = seg(p, 0.56, 0.84);
    brush.set('uReveal', easeInOut(bT));
    brushPivot.visible = bT > 0.001;
    brushPivot.position.z = lerp(0.9, 0, easeOut(seg(p, 0.56, 0.74)));

    /* glint across the finished mark */
    const g = seg(p, 0.84, 1);
    const gx = g > 0 && g < 1 ? lerp(-0.4, 1.9, g) : -2;
    ring.set('uGlint', gx); A.set('uGlint', gx); brush.set('uGlint', gx);

    /* whole mark turns from three quarter to frontal; pointer adds a little parallax */
    const settle = easeInOut(seg(p, 0, 0.92));
    const sway = Math.sin(time * 0.45) * 0.03 * (1 - settle);
    mark.rotation.y = lerp(0.62, 0, settle) + sway + ptr.x * 0.14;
    mark.rotation.x = lerp(-0.2, 0, settle) - ptr.y * 0.09;
    mark.position.y = lerp(-0.3, 0, settle);

  }

  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    /* fit the 11 unit artwork with a small margin */
    const vFov = THREE.MathUtils.degToRad(camera.fov);
    const needH = Math.max(SIZE * 1.04, (SIZE * 1.04) / camera.aspect);
    dist = needH / 2 / Math.tan(vFov / 2);
    camera.position.set(0, 0, dist);
    camera.lookAt(0, 0, 0);
    camera.updateProjectionMatrix();
    place(ringPivot, Z.ring); place(aPivot, Z.a); place(brushPivot, Z.brush);
  }

  const clock = new THREE.Clock();
  function frame(now) {
    if (!active) { raf = 0; return; }
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 0.016;
    last = now;
    const k = 1 - Math.pow(0.0008, dt);
    cur += (target - cur) * k;
    ptr.x += (ptr.tx - ptr.x) * k * 0.6;
    ptr.y += (ptr.ty - ptr.y) * k * 0.6;
    apply(cur, clock.getElapsedTime());
    renderer.render(scene, camera);
    raf = requestAnimationFrame(frame);
  }

  const ro = new ResizeObserver(resize);
  ro.observe(canvas);
  resize();

  return {
    setProgress(p) { target = clamp01(p); },
    jumpTo(p) { target = cur = clamp01(p); apply(cur, 0); renderer.render(scene, camera); },
    setPointer(x, y) { ptr.tx = x; ptr.ty = y; },
    setActive(on) {
      active = on;
      if (on && !raf) { last = 0; raf = requestAnimationFrame(frame); }
    },
    dispose() {
      active = false; ro.disconnect();
      texs.forEach((t) => t.dispose());
      renderer.dispose();
    },
  };
}
