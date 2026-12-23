/* =========================================================
   Aureon service viewer: four procedural architectural models,
   each driven through the five stages by one value s (0 to 4).
   0 Assess, 1 Protect, 2 Prepare, 3 Apply, 4 Refine.
   Paint is a shader wipe on the real surfaces, not a texture swap.
   ========================================================= */
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const clamp01 = (v) => Math.min(1, Math.max(0, v));
const seg = (s, a, b) => clamp01((s - a) / (b - a));
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const easeOut = (t) => 1 - Math.pow(1 - t, 3);
const lerp = (a, b, t) => a + (b - a) * t;

/* ---------- textures ---------- */
function canvasTex(w, h, draw, repeat = [1, 1]) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(...repeat);
  t.anisotropy = 4;
  return t;
}
let seed = 3;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

const woodFloor = () => canvasTex(256, 256, (g, w, h) => {
  const rows = 8, rh = h / rows;
  for (let r = 0; r < rows; r++) {
    let x = -rnd() * 120;
    while (x < w) {
      const len = 90 + rnd() * 120, v = rnd() * 22;
      g.fillStyle = `rgb(${168 + v},${140 + v * 0.8},${110 + v * 0.6})`;
      g.fillRect(x, r * rh, len, rh);
      g.strokeStyle = 'rgba(70,45,25,0.18)';
      for (let k = 0; k < 4; k++) { g.beginPath(); const yy = r * rh + 3 + rnd() * (rh - 6); g.moveTo(x, yy); g.lineTo(x + len, yy + (rnd() - 0.5) * 3); g.stroke(); }
      g.fillStyle = 'rgba(40,25,15,0.55)';
      g.fillRect(x, r * rh, 1.5, rh);
      x += len;
    }
    g.fillStyle = 'rgba(40,25,15,0.5)';
    g.fillRect(0, r * rh + rh - 1.5, w, 1.5);
  }
}, [2.2, 2.2]);

const sidingMap = () => canvasTex(64, 256, (g, w, h) => {
  const n = 8, bh = h / n;
  for (let i = 0; i < n; i++) {
    const grd = g.createLinearGradient(0, i * bh, 0, i * bh + bh);
    grd.addColorStop(0, '#ffffff'); grd.addColorStop(0.82, '#eeeeee'); grd.addColorStop(1, '#bdbdbd');
    g.fillStyle = grd; g.fillRect(0, i * bh, w, bh);
    g.fillStyle = '#9a9a9a'; g.fillRect(0, i * bh + bh - 2, w, 2);
  }
}, [6, 4]);

const shingles = () => canvasTex(256, 256, (g) => {
  g.fillStyle = '#272b30'; g.fillRect(0, 0, 256, 256);
  const rows = 9, rh = 256 / rows, sw = 28;
  for (let r = 0; r < rows; r++) {
    const off = (r % 2) * sw / 2;
    for (let x = -sw; x < 256 + sw; x += sw) {
      const v = 40 + Math.floor(rnd() * 16);
      g.fillStyle = `rgb(${v},${v + 3},${v + 8})`;
      g.fillRect(x + off + 1, r * rh + 1, sw - 2, rh - 3);
    }
  }
}, [3, 2]);

const tile = () => canvasTex(256, 256, (g) => {
  for (let y = 0; y < 4; y++) for (let x = 0; x < 2; x++) {
    const v = 214 + rnd() * 14;
    g.fillStyle = `rgb(${v},${v - 3},${v - 9})`;
    g.fillRect(x * 128 + 1, y * 64 + 1, 126, 62);
  }
}, [4, 4]);

const grass = () => canvasTex(256, 256, (g) => {
  g.fillStyle = '#3a4137'; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 5200; i++) { const v = rnd() * 26; g.fillStyle = `rgba(${58 + v},${68 + v},${54 + v * 0.7},0.55)`; g.fillRect(rnd() * 256, rnd() * 256, 1, 2 + rnd() * 3); }
}, [4, 4]);

/* long wood grain in grey, multiplied under the paint or stain colour */
const grain = () => canvasTex(512, 64, (g, w, h) => {
  g.fillStyle = '#e6e6e6'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 90; i++) {
    const y = rnd() * h, v = 150 + rnd() * 70;
    g.strokeStyle = `rgba(${v},${v},${v},0.55)`; g.lineWidth = 0.6 + rnd() * 1.6;
    g.beginPath(); g.moveTo(0, y);
    for (let x = 0; x <= w; x += 32) g.lineTo(x, y + Math.sin(x * 0.02 + i) * 2 + (rnd() - 0.5) * 1.5);
    g.stroke();
  }
  for (let k = 0; k < 3; k++) { const x = rnd() * w, y = rnd() * h; g.fillStyle = 'rgba(120,120,120,0.35)'; g.beginPath(); g.ellipse(x, y, 7, 3, 0, 0, Math.PI * 2); g.fill(); }
}, [1, 1]);

/* an irregular soft-edged stain, used for wall damage, peeling paint and grime */
const blotches = [0, 1, 2].map(() => canvasTex(128, 128, (g, w) => {
  const cx = w / 2, cy = w / 2, n = 22, base = 34 + rnd() * 10;
  const r = Array.from({ length: n }, () => base * (0.7 + rnd() * 0.55));
  g.filter = 'blur(2px)';
  g.fillStyle = '#ffffff';
  g.beginPath();
  for (let i = 0; i <= n; i++) { const a = (i / n) * Math.PI * 2, rr = r[i % n]; i ? g.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr) : g.moveTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); }
  g.fill();
  g.filter = 'none';
  g.globalCompositeOperation = 'destination-out';
  for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(0,0,0,${rnd() * 0.5})`; g.beginPath(); g.arc(cx + (rnd() - 0.5) * 70, cy + (rnd() - 0.5) * 70, 2 + rnd() * 7, 0, Math.PI * 2); g.fill(); }
}));
const contactTex = () => canvasTex(128, 128, (g, w) => {
  const grd = g.createRadialGradient(w / 2, w / 2, 4, w / 2, w / 2, w / 2);
  grd.addColorStop(0, 'rgba(0,0,0,0.75)'); grd.addColorStop(0.55, 'rgba(0,0,0,0.35)'); grd.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = grd; g.fillRect(0, 0, w, w);
});

/* ---------- materials ---------- */
const M = (hex, o = {}) => new THREE.MeshStandardMaterial({ color: hex, roughness: o.r ?? 0.82, metalness: o.m ?? 0, transparent: !!o.t, opacity: o.o ?? 1, map: o.map ?? null, side: o.side ?? THREE.FrontSide, emissive: o.e ?? 0x000000, emissiveIntensity: o.ei ?? 0, depthWrite: o.dw ?? true });

/* A paintable surface: the new colour wipes over the old one along a world axis,
   with a faint wet edge. axis 0 x, 1 y. dir -1 runs the wipe from max to min. */
function paintMat(oldHex, newHex, { axis = 0, min = -4, max = 4, dir = 1, map = null, r = 0.8 } = {}) {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: r, map });
  const u = {
    uOld: { value: new THREE.Color(oldHex) }, uNew: { value: new THREE.Color(newHex) },
    uWipe: { value: 0 }, uMin: { value: dir > 0 ? min : -max }, uMax: { value: dir > 0 ? max : -min },
    uAxis: { value: axis }, uDir: { value: dir },
  };
  m.userData.u = u;
  m.userData.oldBase = new THREE.Color(oldHex);
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = 'varying vec3 vWP;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvWP = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = 'uniform vec3 uOld; uniform vec3 uNew; uniform float uWipe, uMin, uMax, uAxis, uDir; varying vec3 vWP;\n' +
      sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
        float co = uDir * (uAxis < 0.5 ? vWP.x : vWP.y);
        float edge = mix(uMin - 0.15, uMax + 0.15, uWipe);
        float painted = 1.0 - smoothstep(edge - 0.05, edge + 0.05, co);
        float wet = (1.0 - smoothstep(0.0, 0.22, abs(co - edge))) * step(0.002, uWipe) * step(uWipe, 0.998);
        diffuseColor.rgb *= mix(uOld, uNew, painted) * (1.0 + wet * 0.28);`);
  };
  m.customProgramCacheKey = () => 'paint';
  return m;
}
const wipe = (mat, v) => { mat.userData.u.uWipe.value = v; };
const ageOld = (mat, hex, t) => { mat.userData.u.uOld.value.copy(mat.userData.oldBase).lerp(new THREE.Color(hex), t); };

/* ---------- geometry helpers ---------- */
function box(w, h, d, mat, x, y, z, parent, shadow = true) {
  const min = Math.min(w, h, d);
  const geo = min >= 0.05 ? new RoundedBoxGeometry(w, h, d, 2, Math.min(0.035, min * 0.22)) : new THREE.BoxGeometry(w, h, d);
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.castShadow = shadow; m.receiveShadow = true;
  if (parent) parent.add(m);
  return m;
}
function cyl(rt, rb, h, mat, x, y, z, parent, seg = 18) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat);
  m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true;
  if (parent) parent.add(m);
  return m;
}
function fade(objs, v) {
  objs.forEach((o) => {
    o.visible = v > 0.01;
    o.traverse((c) => { if (c.material && c.material.transparent) c.material.opacity = (c.material.userData.baseO ?? 1) * v; });
  });
}
const tmat = (hex, o = 1, extra = {}) => { const m = M(hex, { t: true, o, ...extra }); m.userData.baseO = o; return m; };

const GOLD = new THREE.MeshStandardMaterial({ color: 0xe2ad45, metalness: 1, roughness: 0.25 });
const GOLD_GLOW = new THREE.MeshBasicMaterial({ color: 0xf0c66a, transparent: true, opacity: 1, depthWrite: false });
GOLD_GLOW.userData.baseO = 1;

/* inspection markers: gold rings that pulse over the problems found */
function markers(parent, list) {
  const g = new THREE.Group();
  list.forEach(([x, y, z, rx = 0, ry = 0]) => {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.018, 8, 48), GOLD_GLOW.clone());
    ring.material.userData.baseO = 1;
    ring.position.set(x, y, z); ring.rotation.set(rx, ry, 0);
    const dot = new THREE.Mesh(new THREE.CircleGeometry(0.04, 16), ring.material);
    dot.position.copy(ring.position); dot.rotation.copy(ring.rotation);
    g.add(ring, dot);
  });
  parent.add(g);
  return g;
}
function plinth(parent, w, d) {
  box(w, 0.32, d, M(0x1b1e22, { r: 0.6 }), 0, -0.16, 0, parent);
  box(w + 0.02, 0.012, 0.012, GOLD, 0, 0.004, d / 2, parent, false);
  box(0.012, 0.012, d + 0.02, GOLD, w / 2, 0.004, 0, parent, false);
}
function roller(parent, color) {
  const g = new THREE.Group();
  const nap = cyl(0.11, 0.11, 0.62, M(color, { r: 0.95 }), 0, 0, 0, g);
  nap.rotation.z = Math.PI / 2;
  cyl(0.015, 0.015, 0.4, M(0x9aa1a8, { m: 0.8, r: 0.3 }), 0.33, -0.2, 0, g).rotation.z = 0.3;
  cyl(0.03, 0.03, 0.9, M(0x2a2a2a), 0.42, -0.75, 0, g);
  parent.add(g);
  return g;
}
function ladder(parent, h = 4) {
  const g = new THREE.Group();
  const al = M(0xb9bfc4, { m: 0.7, r: 0.35 });
  box(0.06, h, 0.06, al, -0.28, h / 2, 0, g);
  box(0.06, h, 0.06, al, 0.28, h / 2, 0, g);
  for (let y = 0.3; y < h; y += 0.32) box(0.56, 0.035, 0.05, al, 0, y, 0, g);
  parent.add(g);
  return g;
}
const leaf = M(0x47553f, { r: 0.92 });
function shrub(parent, x, z, s = 1) {
  const g = new THREE.Group();
  [[0, 0.36, 0, 0.42], [-0.26, 0.28, 0.08, 0.3], [0.27, 0.27, -0.05, 0.31], [0.05, 0.3, 0.24, 0.28]].forEach(([px, py, pz, r]) => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(r, 24, 16), leaf);
    m.position.set(px, py * 0.85, pz); m.scale.y = 0.85; m.castShadow = true; m.receiveShadow = true;
    g.add(m);
  });
  g.scale.setScalar(s);
  g.position.set(x, 0, z);
  parent.add(g);
  return g;
}
function stain(parent, mat, size, x, y, z, rx = 0, ry = 0) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size * (0.7 + rnd() * 0.4)), mat[Math.floor(rnd() * mat.length)]);
  m.position.set(x, y, z); m.rotation.set(rx, ry, rnd() * Math.PI); m.renderOrder = 2;
  parent.add(m);
  return m;
}
/* one stain colour, three blotch shapes sharing it */
function stainMats(hex, o = 1) {
  const base = tmat(hex, o, { r: 1, dw: false });
  return blotches.map((tex) => { const m = base.clone(); m.map = tex; m.userData.baseO = o; return m; });
}
const setStain = (mats, hex, opacity) => mats.forEach((m) => { m.color.set(hex); m.opacity = opacity; });
function contact(parent, w, d, y = 0.115, o = 0.6) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshBasicMaterial({ map: contactTex(), transparent: true, opacity: o, depthWrite: false }));
  m.rotation.x = -Math.PI / 2; m.position.y = y; m.renderOrder = 1;
  parent.add(m);
  return m;
}

/* =========================================================
   INTERIOR: a living room corner, accent wall in deep navy
   ========================================================= */
function buildInterior() {
  const g = new THREE.Group();
  plinth(g, 9.4, 7.4);
  box(8.4, 0.08, 6.4, M(0xffffff, { map: woodFloor(), r: 0.55 }), 0, 0.04, 0, g);

  const back = paintMat(0xa6a397, 0x2f3b4d, { axis: 0, min: -4.2, max: 4.2, r: 0.9 });
  const side = paintMat(0xb1ada2, 0xeee9df, { axis: 1, min: 0.1, max: 3.5, dir: -1, r: 0.92 });
  const trim = paintMat(0xd2cbbb, 0xf7f5f0, { axis: 0, min: -4.2, max: 4.2, r: 0.45 });
  box(8.4, 3.4, 0.16, back, 0, 1.78, -3.12, g);
  box(0.16, 3.4, 6.4, side, -4.12, 1.78, 0.08, g);
  box(8.24, 0.16, 0.05, trim, 0.08, 0.16, -3.02, g);
  box(0.05, 0.16, 6.3, trim, -4.02, 0.16, 0.1, g);
  box(8.24, 0.12, 0.08, trim, 0.08, 3.4, -3.0, g);
  box(0.08, 0.12, 6.3, trim, -4.0, 3.4, 0.1, g);

  /* window on the side wall, daylight behind it */
  const win = new THREE.Group();
  box(0.06, 1.7, 1.6, M(0xcfe2ee, { e: 0xbfd8ea, ei: 0.9, r: 0.1 }), 0, 0, 0, win, false);
  box(0.1, 1.86, 0.08, trim, 0.02, 0, -0.84, win);
  box(0.1, 1.86, 0.08, trim, 0.02, 0, 0.84, win);
  box(0.1, 0.08, 1.76, trim, 0.02, 0.93, 0, win);
  box(0.18, 0.08, 1.9, trim, 0.06, -0.93, 0, win);
  box(0.08, 1.7, 0.04, trim, 0.02, 0, 0, win);
  box(0.08, 0.04, 1.6, trim, 0.02, 0.1, 0, win);
  win.position.set(-4.0, 1.9, -0.6);
  g.add(win);

  /* door and art on the accent wall */
  box(1.0, 2.2, 0.06, paintMat(0xc9c2b2, 0xf4f2ed, { axis: 0, min: 2, max: 3.4, r: 0.4 }), 2.7, 1.18, -3.0, g);
  box(0.08, 2.34, 0.08, trim, 2.16, 1.2, -2.98, g);
  box(0.08, 2.34, 0.08, trim, 3.24, 1.2, -2.98, g);
  box(1.16, 0.1, 0.08, trim, 2.7, 2.34, -2.98, g);
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.045, 12, 10), GOLD); knob.position.set(3.05, 1.1, -2.94); g.add(knob);
  const frameM = new THREE.MeshStandardMaterial({ color: 0x8c7a5a, metalness: 0.4, roughness: 0.5 });
  box(1.5, 1.0, 0.06, frameM, -0.6, 2.15, -3.0, g);
  const artTex = canvasTex(256, 170, (c, w, h) => {
    c.fillStyle = '#d9d1c1'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#c4a06a'; c.beginPath(); c.arc(w * 0.62, h * 0.48, 46, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#3a4656'; c.fillRect(24, h * 0.58, w * 0.5, 8);
    c.strokeStyle = '#8a7a62'; c.lineWidth = 2; c.beginPath(); c.moveTo(30, 40); c.bezierCurveTo(80, 10, 140, 90, 220, 50); c.stroke();
  });
  box(1.32, 0.82, 0.02, M(0xffffff, { map: artTex }), -0.6, 2.15, -2.96, g, false);

  /* sofa, table, rug, floor lamp */
  const fab = M(0x9aa39d, { r: 0.95 });
  const sofa = new THREE.Group();
  box(2.7, 0.42, 1.0, fab, 0, 0.36, 0, sofa);
  box(2.7, 0.7, 0.24, fab, 0, 0.72, -0.4, sofa);
  box(0.24, 0.56, 1.0, fab, -1.35, 0.5, 0, sofa);
  box(0.24, 0.56, 1.0, fab, 1.35, 0.5, 0, sofa);
  box(0.8, 0.16, 0.6, M(0xc8bba7, { r: 0.95 }), -0.55, 0.65, 0.05, sofa);
  box(0.8, 0.16, 0.6, M(0xd3cabd, { r: 0.95 }), 0.4, 0.65, 0.05, sofa);
  sofa.position.set(0.3, 0, -2.2);
  g.add(sofa);
  box(3.2, 0.015, 2.1, M(0xc9c0b0, { r: 1 }), 0.3, 0.09, -0.9, g, false);
  contact(g, 3.6, 1.8, 0.1, 0.5).position.set(0.3, 0.1, -2.15);
  const wood = M(0x5b4636, { r: 0.6 });
  box(1.4, 0.06, 0.7, wood, 0.3, 0.46, -0.8, g);
  [[-0.32, -1.08], [0.92, -1.08], [-0.32, -0.52], [0.92, -0.52]].forEach(([x, z]) => box(0.05, 0.38, 0.05, wood, x, 0.27, z, g));
  const lampPole = cyl(0.025, 0.025, 1.7, M(0x2a2622, { m: 0.6, r: 0.4 }), 2.0, 0.93, -2.3, g);
  const shade = cyl(0.2, 0.28, 0.32, M(0xefe6d4, { e: 0xffd59a, ei: 0, r: 0.9 }), 2.0, 1.86, -2.3, g);
  const lamp = new THREE.PointLight(0xffc98a, 0, 7, 1.6);
  lamp.position.set(2.0, 1.75, -2.2); g.add(lamp);
  void lampPole;

  /* stage props */
  const sheet = box(3.0, 1.0, 1.25, tmat(0xeee8dc, 0.96, { r: 1 }), 0.3, 0.5, -2.2, g);
  const cloth = [
    box(8.0, 0.012, 1.4, tmat(0xe6dfd1, 0.95, { r: 1 }), 0.1, 0.095, -2.3, g, false),
    box(1.3, 0.012, 6.0, tmat(0xe6dfd1, 0.95, { r: 1 }), -3.35, 0.096, 0.1, g, false),
  ];
  const tapeM = tmat(0x3a7cc8, 1, { r: 0.7 });
  const tape = [
    box(8.2, 0.035, 0.07, tapeM, 0.08, 0.26, -2.98, g, false),
    box(0.07, 0.035, 6.2, tapeM, -3.98, 0.26, 0.1, g, false),
    box(0.07, 1.92, 0.07, tapeM, -3.95, 1.9, -1.48, g, false),
    box(0.07, 1.92, 0.07, tapeM, -3.95, 1.9, 0.28, g, false),
    box(0.07, 2.3, 0.07, tapeM, 2.1, 1.2, -2.94, g, false),
  ];
  const flawM = stainMats(0x7a766c, 0.85);
  const flaws = new THREE.Group();
  [[-2.6, 1.3], [-1.1, 2.7], [1.0, 1.1], [3.6, 2.9]].forEach(([x, y]) => stain(flaws, flawM, 0.62, x, y, -3.03));
  [[-1.6, 2.6], [1.8, 1.0]].forEach(([z, y]) => stain(flaws, flawM, 0.6, -4.03, y, z, 0, Math.PI / 2));
  g.add(flaws);
  const mk = markers(g, [[-2.6, 1.3, -2.96], [-1.1, 2.7, -2.96], [1.0, 1.1, -2.96], [3.6, 2.9, -2.96], [-3.96, 2.6, -1.6, 0, Math.PI / 2], [-3.96, 1.0, 1.8, 0, Math.PI / 2]]);
  const rol = roller(g, 0x2f3b4d);

  return {
    group: g,
    dyn: [sheet, ...cloth, ...tape],
    camera: { pos: [8.2, 5.4, 9.4], target: [-0.4, 1.4, -0.8] },
    update(s, time) {
      const protect = ease(seg(s, 0.35, 1)) * (1 - ease(seg(s, 3.25, 3.85)));
      sheet.visible = protect > 0.01;
      sheet.scale.set(1, Math.max(0.01, protect), 1);
      sheet.position.y = 0.5 * protect + 0.02;
      sheet.material.opacity = 0.96 * Math.min(1, protect * 1.4);
      fade(cloth, protect);
      const tapeT = ease(seg(s, 0.6, 1.1)) * (1 - ease(seg(s, 3.1, 3.5)));
      fade(tape, tapeT);
      tape.forEach((t, i) => { t.scale.x = i === 0 ? Math.max(0.01, tapeT) : 1; t.scale.z = i === 1 ? Math.max(0.01, tapeT) : 1; });

      const prep = seg(s, 1.3, 2.0);
      const fo = 0.85 * (1 - seg(s, 2.3, 2.75));
      setStain(flawM, new THREE.Color(0x7a766c).lerp(new THREE.Color(0xe6e1d5), prep), fo);
      flaws.visible = fo > 0.01;
      ageOld(back, 0xb6b3a8, prep * 0.6);
      ageOld(side, 0xc2bfb5, prep * 0.6);

      const mkT = 1 - seg(s, 0.9, 1.6);
      fade([mk], mkT);
      mk.children.forEach((c, i) => { if (i % 2 === 0) c.scale.setScalar(1 + Math.sin(time * 3 + i) * 0.12); });

      const apply = seg(s, 2.2, 3.0);
      wipe(back, ease(apply));
      wipe(side, ease(seg(s, 2.35, 3.05)));
      wipe(trim, ease(seg(s, 2.9, 3.4)));
      g.children.forEach((c) => { if (c.material?.userData?.u && c.material !== back && c.material !== side && c.material !== trim) wipe(c.material, ease(seg(s, 2.95, 3.4))); });
      rol.visible = apply > 0.001 && apply < 0.999;
      rol.position.set(lerp(-3.7, 3.4, ease(apply)), 1.7 + Math.sin(time * 5) * 0.9, -2.8);

      const refine = ease(seg(s, 3.3, 4));
      lamp.intensity = refine * 6;
      shade.material.emissiveIntensity = refine * 0.9;
      frameM.color.set(0x8c7a5a).lerp(new THREE.Color(0xd9a646), refine);
      frameM.metalness = lerp(0.4, 1, refine);
    },
  };
}

/* =========================================================
   EXTERIOR: a two-story colonial, navy siding and a red door
   ========================================================= */
function buildExterior() {
  const g = new THREE.Group();
  plinth(g, 10, 8);
  box(9.6, 0.1, 7.6, M(0xffffff, { map: grass(), r: 1 }), 0, 0.05, 0, g, false);
  box(1.1, 0.11, 2.6, M(0xa8a49b, { r: 0.9 }), 0, 0.06, 2.6, g, false);

  const W = 6.6, H = 3.9, D = 4.0, Z = -0.9, FZ = Z + D / 2;
  const siding = paintMat(0x8d9690, 0x37455a, { axis: 0, min: -W / 2, max: W / 2, map: sidingMap(), r: 0.85 });
  box(W, H, D, siding, 0, 0.1 + H / 2, Z, g);
  const roofShape = new THREE.Shape([new THREE.Vector2(-D / 2 - 0.35, 0), new THREE.Vector2(D / 2 + 0.35, 0), new THREE.Vector2(0, 1.9)]);
  const roofGeo = new THREE.ExtrudeGeometry(roofShape, { depth: W + 0.5, bevelEnabled: false });
  roofGeo.translate(0, 0, -(W + 0.5) / 2);
  const roof = new THREE.Mesh(roofGeo, M(0xffffff, { map: shingles(), r: 0.9 }));
  roof.rotation.y = Math.PI / 2; roof.position.set(0, 0.1 + H, Z); roof.castShadow = true; g.add(roof);
  const trim = paintMat(0xcbc4b1, 0xf6f4ef, { axis: 0, min: -W / 2, max: W / 2, r: 0.5 });
  box(W + 0.12, 0.14, 0.14, trim, 0, 0.1 + H, FZ + 0.02, g);
  box(0.14, H, 0.14, trim, -W / 2, 0.1 + H / 2, FZ, g);
  box(0.14, H, 0.14, trim, W / 2, 0.1 + H / 2, FZ, g);
  box(0.14, H, 0.14, trim, W / 2, 0.1 + H / 2, Z - D / 2, g);

  const glass = M(0x1d252c, { r: 0.15, e: 0xffc983, ei: 0 });
  const shut = paintMat(0x4c5153, 0x1b1e22, { axis: 0, min: -W / 2, max: W / 2, r: 0.6 });
  const windowAt = (x, y) => {
    box(0.72, 1.06, 0.05, glass, x, y, FZ + 0.02, g, false);
    box(0.86, 0.09, 0.08, trim, x, y + 0.56, FZ + 0.04, g);
    box(0.92, 0.08, 0.14, trim, x, y - 0.56, FZ + 0.06, g);
    box(0.08, 1.1, 0.08, trim, x - 0.4, y, FZ + 0.04, g);
    box(0.08, 1.1, 0.08, trim, x + 0.4, y, FZ + 0.04, g);
    box(0.04, 1.02, 0.07, trim, x, y, FZ + 0.04, g);
    box(0.72, 0.04, 0.07, trim, x, y + 0.08, FZ + 0.04, g);
    box(0.3, 1.1, 0.05, shut, x - 0.62, y, FZ + 0.04, g);
    box(0.3, 1.1, 0.05, shut, x + 0.62, y, FZ + 0.04, g);
  };
  [-2.35, -1.2, 1.2, 2.35].forEach((x) => windowAt(x, 1.35));
  [-2.35, -1.2, 0, 1.2, 2.35].forEach((x) => windowAt(x, 3.05));

  /* door with portico */
  const door = paintMat(0x6d5547, 0x8f1f2b, { axis: 0, min: -0.5, max: 0.5, r: 0.35 });
  box(0.92, 1.9, 0.06, door, 0, 1.05, FZ + 0.03, g);
  box(1.12, 0.1, 0.1, trim, 0, 2.05, FZ + 0.05, g);
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.045, 12, 10), GOLD); knob.position.set(0.3, 1.0, FZ + 0.09); g.add(knob);
  cyl(0.09, 0.1, 2.25, trim, -0.78, 1.2, FZ + 0.95, g);
  cyl(0.09, 0.1, 2.25, trim, 0.78, 1.2, FZ + 0.95, g);
  box(2.0, 0.16, 1.2, trim, 0, 2.38, FZ + 0.58, g);
  const ped = new THREE.Mesh(new THREE.ExtrudeGeometry(new THREE.Shape([new THREE.Vector2(-1.05, 0), new THREE.Vector2(1.05, 0), new THREE.Vector2(0, 0.55)]), { depth: 1.2, bevelEnabled: false }), trim);
  ped.position.set(0, 2.46, FZ - 0.02); ped.castShadow = true; g.add(ped);
  [[0.06, 1.9], [0.22, 1.7], [0.38, 1.5]].forEach(([y, w], i) => box(w, 0.16, 0.4, M(0xa3a09a, { r: 0.85 }), 0, y + 0.02, FZ + 1.25 + i * 0.34 - 0.3, g));
  const porch = [new THREE.PointLight(0xffbd73, 0, 5, 1.6), new THREE.PointLight(0xffbd73, 0, 5, 1.6)];
  porch[0].position.set(-0.6, 1.9, FZ + 0.3); porch[1].position.set(0.6, 1.9, FZ + 0.3); g.add(...porch);
  const sconce = M(0x1a1a1a, { e: 0xffc983, ei: 0 });
  box(0.12, 0.22, 0.1, sconce, -0.62, 1.7, FZ + 0.08, g); box(0.12, 0.22, 0.1, sconce, 0.62, 1.7, FZ + 0.08, g);

  const shrubs = [shrub(g, -2.3, FZ + 0.6, 1.1), shrub(g, -1.4, FZ + 0.55, 0.9), shrub(g, 1.5, FZ + 0.55, 0.95), shrub(g, 2.4, FZ + 0.6, 1.15)];

  /* stage props */
  const plastic = tmat(0xdbe6ee, 0.42, { r: 0.15, dw: false });
  const covers = shrubs.map((sh) => box(1.2 * sh.scale.x, 0.85 * sh.scale.x, 1.1 * sh.scale.x, plastic, sh.position.x, 0.44 * sh.scale.x, sh.position.z, g, false));
  const cloth = [box(6.4, 0.012, 1.3, tmat(0xe6dfd1, 0.95, { r: 1 }), 0, 0.12, FZ + 0.66, g, false)];
  const lad = ladder(g, 4.1); lad.rotation.x = -0.24; lad.position.set(-2.0, 0.1, FZ + 1.0);
  const peelM = stainMats(0xd8d2c4, 1);
  const peel = new THREE.Group();
  [[-2.9, 2.2], [-0.8, 0.6], [0.6, 3.6], [1.8, 2.25], [2.9, 0.9], [-1.8, 3.7]].forEach(([x, y]) => stain(peel, peelM, 0.55, x, y, FZ + 0.012));
  g.add(peel);
  const cs = contact(g, W + 2.2, D + 2.6, 0.112, 0.55); cs.position.z = Z;
  const mk = markers(g, [[-2.9, 2.2, FZ + 0.06], [0.6, 3.6, FZ + 0.06], [2.9, 0.9, FZ + 0.06], [-0.8, 0.6, FZ + 0.06]]);

  return {
    group: g,
    dyn: [...covers, ...cloth],
    camera: { pos: [8.4, 5.6, 12.6], target: [0, 2.6, -0.4] },
    update(s, time) {
      const protect = ease(seg(s, 0.35, 1)) * (1 - ease(seg(s, 3.25, 3.85)));
      fade(covers, protect); covers.forEach((c) => (c.scale.y = Math.max(0.01, protect)));
      fade(cloth, protect);
      const ladT = seg(s, 0.6, 1.1) * (1 - seg(s, 3.2, 3.6));
      lad.visible = ladT > 0.01;
      lad.scale.y = Math.max(0.01, easeOut(ladT));

      const prep = seg(s, 1.3, 2.0);
      const po = 1 - seg(s, 2.3, 2.8);
      setStain(peelM, new THREE.Color(0xd8d2c4).lerp(new THREE.Color(0xf3f1ec), prep), po);
      peel.visible = po > 0.01;
      ageOld(siding, 0x9fa7a2, prep * 0.5);
      fade([mk], 1 - seg(s, 0.9, 1.6));
      mk.children.forEach((c, i) => { if (i % 2 === 0) c.scale.setScalar(1 + Math.sin(time * 3 + i) * 0.12); });

      const apply = ease(seg(s, 2.2, 3.0));
      wipe(siding, apply);
      if (apply > 0 && apply < 1) lad.position.x = lerp(-3.0, 3.0, apply);
      else if (s < 2.2) lad.position.x = -2.0;
      const refT = ease(seg(s, 2.95, 3.5));
      wipe(trim, refT); wipe(shut, refT); wipe(door, ease(seg(s, 3.2, 3.7)));

      const refine = ease(seg(s, 3.4, 4));
      porch.forEach((l) => (l.intensity = refine * 2.2));
      sconce.emissiveIntensity = refine * 1.2;
      glass.emissiveIntensity = refine * 0.22;
    },
  };
}

/* =========================================================
   CABINETS: oak kitchen to white perimeter and a navy island
   ========================================================= */
function buildCabinets() {
  const g = new THREE.Group();
  plinth(g, 9.4, 7.4);
  box(8.4, 0.08, 6.4, M(0xffffff, { map: tile(), r: 0.35 }), 0, 0.04, 0, g);
  box(8.4, 3.4, 0.16, M(0xe9e5dd, { r: 0.92 }), 0, 1.78, -3.12, g);
  box(8.4, 0.9, 0.04, M(0xf2f0eb, { r: 0.3 }), 0, 1.42, -3.02, g, false);

  const oak = 0xa08463;
  const perim = paintMat(oak, 0xf0eee8, { axis: 1, min: 0.1, max: 2.9, r: 0.5 });
  const isl = paintMat(oak, 0x26324a, { axis: 1, min: 0.1, max: 1.0, r: 0.45 });
  const stone = M(0xf3f1ec, { r: 0.25 });

  box(7.4, 0.86, 0.6, perim, 0, 0.53, -2.72, g);
  box(7.4, 0.1, 0.5, M(0x1c1c1c), 0, 0.13, -2.66, g);
  box(7.6, 0.06, 0.68, stone, 0, 0.99, -2.7, g);
  const uppers = [[-2.4, 2.4], [2.4, 2.4]];
  uppers.forEach(([x]) => box(2.6, 1.0, 0.36, perim, x, 2.36, -2.86, g));
  /* window over the sink */
  box(1.6, 1.2, 0.05, M(0xcfe2ee, { e: 0xbfd8ea, ei: 0.9, r: 0.1 }), 0, 2.2, -3.02, g, false);
  const wt = M(0xf6f4ef, { r: 0.4 });
  box(1.76, 0.08, 0.08, wt, 0, 2.82, -2.99, g); box(1.8, 0.08, 0.14, wt, 0, 1.58, -2.97, g);
  box(0.08, 1.2, 0.08, wt, -0.84, 2.2, -2.99, g); box(0.08, 1.2, 0.08, wt, 0.84, 2.2, -2.99, g);
  cyl(0.02, 0.02, 0.4, M(0xb8bec4, { m: 0.9, r: 0.25 }), 0, 1.2, -2.85, g);

  /* island */
  box(3.2, 0.88, 1.1, isl, 0, 0.53, 0.25, g);
  box(3.5, 0.07, 1.4, stone, 0, 1.0, 0.25, g);

  /* doors: each knows its home and its place in the exploded view */
  const doors = [];
  const pulls = [];
  let slot = 0;
  const addDoor = (w, h, x, y, z, mat) => {
    const d = box(w, h, 0.035, mat, x, y, z, g);
    const rx = 2.0 + slot * 0.135; slot++;
    d.userData = { home: new THREE.Vector3(x, y, z), away: new THREE.Vector3(rx, 0.3 + h / 2, 1.95), slot };
    doors.push(d);
    const p = box(0.03, Math.min(0.32, h * 0.45), 0.03, GOLD, x + w * 0.36, y, z + 0.04, g, false);
    p.userData.home = p.position.clone();
    pulls.push(p);
  };
  for (let i = 0; i < 8; i++) addDoor(0.88, 0.72, -3.24 + i * 0.925, 0.56, -2.4, perim);
  for (let i = 0; i < 4; i++) addDoor(1.24, 0.94, i < 2 ? -3.04 + i * 1.28 : 1.76 + (i - 2) * 1.28, 2.36, -2.66, perim);
  for (let i = 0; i < 4; i++) addDoor(0.74, 0.74, -1.17 + i * 0.78, 0.55, 0.82, isl);
  /* drying rack the doors stand in, edge on, labelled by slot */
  const rack = new THREE.Group();
  const steel = M(0x8d949b, { m: 0.8, r: 0.35 });
  box(2.4, 0.04, 0.04, steel, 3.0, 0.3, 1.5, rack); box(2.4, 0.04, 0.04, steel, 3.0, 0.3, 2.4, rack);
  [1.82, 4.18].forEach((x) => { box(0.04, 0.3, 0.04, steel, x, 0.15, 1.5, rack); box(0.04, 0.3, 0.04, steel, x, 0.15, 2.4, rack); box(0.04, 0.04, 0.94, steel, x, 0.3, 1.95, rack); });
  g.add(rack);

  /* pendants */
  const pend = [];
  [-1.0, 0, 1.0].forEach((x) => {
    cyl(0.006, 0.006, 0.9, M(0x111111), x, 2.95, 0.25, g, 6);
    const sh = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.28, 24, 1, true), new THREE.MeshStandardMaterial({ color: 0x15171a, side: THREE.DoubleSide, roughness: 0.4, emissive: 0xffc06e, emissiveIntensity: 0 }));
    sh.position.set(x, 2.38, 0.25); g.add(sh);
    const l = new THREE.PointLight(0xffc98a, 0, 4.5, 1.7); l.position.set(x, 2.2, 0.25); g.add(l);
    pend.push([sh, l]);
  });

  const paper = [box(7.5, 0.01, 0.66, tmat(0xd7c8a8, 0.95, { r: 1 }), 0, 1.03, -2.7, g, false), box(3.4, 0.01, 1.36, tmat(0xd7c8a8, 0.95, { r: 1 }), 0, 1.04, 0.25, g, false), box(8.0, 0.012, 2.4, tmat(0xe6dfd1, 0.95, { r: 1 }), 0, 0.09, -1.3, g, false)];
  const mk = markers(g, [[-2.8, 0.6, -2.36], [0.9, 2.4, -2.62], [-0.4, 0.55, 0.88]]);
  contact(g, 4.4, 2.4, 0.09, 0.45).position.set(0, 0.09, 0.25);

  return {
    group: g,
    dyn: [...doors, ...pulls, ...paper, rack],
    camera: { pos: [6.2, 4.3, 8.2], target: [0, 1.3, -0.6] },
    update(s, time) {
      const out = ease(seg(s, 0.3, 1.1)) * (1 - ease(seg(s, 3.15, 3.85)));
      rack.visible = out > 0.01;
      rack.scale.y = Math.max(0.01, out);
      doors.forEach((d, i) => {
        const { home, away } = d.userData;
        const t = ease(clamp01(out * 1.4 - (i / doors.length) * 0.4));
        d.position.lerpVectors(home, away, t);
        d.position.y += Math.sin(t * Math.PI) * 1.4;
        d.rotation.set(0, (Math.PI / 2) * t, 0);
      });
      pulls.forEach((p, i) => { p.visible = s > 3.5; p.position.copy(doors[i].position).add(new THREE.Vector3(doors[i].geometry.parameters.width * 0.36, 0, 0.04)); p.scale.y = ease(seg(s, 3.55, 3.95)) || 0.01; });
      fade(paper, ease(seg(s, 0.6, 1.1)) * (1 - ease(seg(s, 3.2, 3.6))));
      fade([mk], 1 - seg(s, 0.8, 1.4));
      mk.children.forEach((c, i) => { if (i % 2 === 0) c.scale.setScalar(1 + Math.sin(time * 3 + i) * 0.12); });

      const prep = seg(s, 1.3, 2.0);
      ageOld(perim, 0xc2a985, prep); ageOld(isl, 0xc2a985, prep);
      const apply = ease(seg(s, 2.2, 3.0));
      wipe(perim, apply); wipe(isl, ease(seg(s, 2.3, 3.05)));

      const refine = ease(seg(s, 3.4, 4));
      pend.forEach(([sh, l]) => { sh.material.emissiveIntensity = refine * 0.4; l.intensity = refine * 4; });
    },
  };
}

/* =========================================================
   DECK: weathered gray boards to a warm cedar stain
   ========================================================= */
function buildDeck() {
  const g = new THREE.Group();
  plinth(g, 10, 8);
  box(9.6, 0.1, 7.6, M(0xffffff, { map: grass(), r: 1 }), 0, 0.05, 0, g, false);
  box(8.6, 3.6, 0.22, M(0x37455a, { map: sidingMap(), r: 0.85 }), 0, 1.9, -3.2, g);
  const wt = M(0xf6f4ef, { r: 0.45 });
  box(1.0, 2.1, 0.06, M(0x1d252c, { r: 0.15 }), 1.6, 2.0, -3.07, g, false);
  box(1.16, 0.1, 0.1, wt, 1.6, 3.1, -3.05, g);
  box(0.1, 2.2, 0.1, wt, 1.05, 2.0, -3.05, g); box(0.1, 2.2, 0.1, wt, 2.15, 2.0, -3.05, g);
  box(1.4, 1.1, 0.06, M(0x1d252c, { r: 0.15 }), -2.0, 2.3, -3.07, g, false);
  box(1.56, 0.1, 0.1, wt, -2.0, 2.9, -3.05, g); box(1.6, 0.1, 0.14, wt, -2.0, 1.72, -3.03, g);

  const DH = 0.95, X0 = -3.6, X1 = 3.6, Z0 = -3.05, Z1 = 1.3;
  const boards = paintMat(0x8f8b83, 0x5e3d2a, { axis: 0, min: X0, max: X1, r: 0.85, map: grain() });
  const frame = paintMat(0x8f8b83, 0x503421, { axis: 0, min: X0, max: X1, r: 0.8 });
  for (let z = Z0 + 0.14; z < Z1; z += 0.29) {
    const b = box(X1 - X0, 0.06, 0.26, boards, 0, DH + (rnd() - 0.5) * 0.006, z, g);
    b.rotation.y = (rnd() - 0.5) * 0.004;
  }
  box(X1 - X0 + 0.1, 0.24, 0.06, frame, 0, DH - 0.14, Z1 + 0.02, g);
  box(0.06, 0.24, Z1 - Z0, frame, X1 + 0.03, DH - 0.14, (Z0 + Z1) / 2, g);
  box(0.06, 0.24, Z1 - Z0, frame, X0 - 0.03, DH - 0.14, (Z0 + Z1) / 2, g);
  const cedar = M(0x6a4b36, { r: 0.7 });
  [[X0, Z1], [-1.2, Z1], [1.2, Z1], [X1, Z1], [X1, -0.9], [X0, -0.9]].forEach(([x, z]) => box(0.16, DH + 1.0, 0.16, cedar, x, (DH + 1.0) / 2, z, g));

  /* railing on the front and the right side, stairs in the middle */
  const rail = paintMat(0xa29f96, 0x1d1f23, { axis: 0, min: X0, max: X1 + 0.2, r: 0.55 });
  const railH = DH + 0.92;
  const runs = [[X0, -0.55, Z1], [0.55, X1, Z1]];
  runs.forEach(([a, b, z]) => {
    box(b - a, 0.07, 0.12, rail, (a + b) / 2, railH, z, g);
    box(b - a, 0.05, 0.06, rail, (a + b) / 2, DH + 0.12, z, g);
    for (let x = a + 0.15; x < b; x += 0.22) box(0.035, 0.8, 0.035, rail, x, DH + 0.5, z, g);
  });
  box(0.12, 0.07, Z1 - (-3.0), rail, X1, railH, (Z1 - 3.0) / 2, g);
  for (let z = -2.85; z < Z1; z += 0.22) box(0.035, 0.8, 0.035, rail, X1, DH + 0.5, z, g);
  for (let i = 0; i < 3; i++) { const top = DH - 0.24 * (i + 1); box(1.1, top, 0.34, boards, 0, top / 2 + 0.05, Z1 + 0.2 + i * 0.34, g); }

  const lanterns = [];
  [[X0, Z1], [X1, Z1]].forEach(([x, z]) => {
    const m = M(0x1a1a1a, { e: 0xffc983, ei: 0 });
    box(0.2, 0.26, 0.2, m, x, DH + 1.15, z, g);
    const l = new THREE.PointLight(0xffbd73, 0, 4.5, 1.7); l.position.set(x, DH + 1.2, z + 0.2); g.add(l);
    lanterns.push([m, l]);
  });
  const pots = [[-3.2, -2.6], [3.0, -2.6]].map(([x, z]) => {
    cyl(0.25, 0.2, 0.4, M(0x2b2b2b, { r: 0.6 }), x, DH + 0.23, z, g);
    return shrub(g, x, z, 0.8);
  });
  pots.forEach((p) => (p.position.y += DH + 0.22));

  /* stage props */
  const plastic = tmat(0xdbe6ee, 0.42, { r: 0.15, dw: false });
  const covers = [box(8.4, 1.0, 0.08, plastic, 0, DH + 0.5, -3.02, g, false), ...pots.map((p) => box(0.9, 0.9, 0.9, plastic, p.position.x, p.position.y, p.position.z, g, false))];
  const grimeM = stainMats(0x4f4c45, 0.75);
  const grime = new THREE.Group();
  [[-2.4, -1.6], [-0.6, 0.6], [1.6, -2.2], [2.7, 0.3], [-1.6, 1.0]].forEach(([x, z]) => stain(grime, grimeM, 0.9 + rnd() * 0.4, x, DH + 0.034, z, -Math.PI / 2));
  g.add(grime);
  contact(g, 9, 6.2, 0.112, 0.5).position.set(0, 0.112, -0.9);
  const mk = markers(g, [[-2.4, DH + 0.05, -1.6, -Math.PI / 2], [1.6, DH + 0.05, -2.2, -Math.PI / 2], [2.7, DH + 0.05, 0.3, -Math.PI / 2]]);
  const pad = roller(g, 0x5e3d2a); pad.rotation.set(-Math.PI / 2, 0, Math.PI / 2);

  return {
    group: g,
    dyn: [...covers],
    camera: { pos: [8.0, 6.4, 9.8], target: [0, 1.1, -0.8] },
    update(s, time) {
      const protect = ease(seg(s, 0.35, 1)) * (1 - ease(seg(s, 3.25, 3.85)));
      fade(covers, protect); covers.forEach((c) => (c.visible = protect > 0.01));
      fade([mk], 1 - seg(s, 0.9, 1.6));
      mk.children.forEach((c, i) => { if (i % 2 === 0) c.scale.setScalar(1 + Math.sin(time * 3 + i) * 0.12); });

      const prep = seg(s, 1.3, 2.0);
      setStain(grimeM, 0x4f4c45, 0.75 * (1 - prep));
      grime.visible = prep < 0.99;
      ageOld(boards, 0xc9a982, prep); ageOld(frame, 0xc9a982, prep);

      const apply = ease(seg(s, 2.2, 3.0));
      wipe(boards, apply); wipe(frame, ease(seg(s, 2.3, 3.05)));
      pad.visible = apply > 0.001 && apply < 0.999;
      pad.position.set(lerp(X0, X1, apply), DH + 0.16, -1.0 + Math.sin(time * 4) * 1.6);
      wipe(rail, ease(seg(s, 2.95, 3.55)));

      const refine = ease(seg(s, 3.3, 4));
      boards.roughness = lerp(0.85, 0.38, refine);
      lanterns.forEach(([m, l]) => { m.emissiveIntensity = refine * 1.1; l.intensity = refine * 3; });
    },
  };
}

/* merge every static mesh that shares a material into one draw call */
function bake(group, dyn) {
  const keep = new Set(dyn);
  const buckets = new Map();
  group.children.slice().forEach((c) => {
    if (!c.isMesh || keep.has(c) || Array.isArray(c.material) || c.material.transparent) return;
    c.updateMatrix();
    const geo = (c.geometry.index ? c.geometry.toNonIndexed() : c.geometry.clone()).applyMatrix4(c.matrix);
    if (!geo.attributes.uv || !geo.attributes.normal) return;
    Object.keys(geo.attributes).forEach((a) => { if (!['position', 'normal', 'uv'].includes(a)) geo.deleteAttribute(a); });
    geo.clearGroups();
    const k = c.material.uuid;
    if (!buckets.has(k)) buckets.set(k, { mat: c.material, geos: [], shadow: c.castShadow });
    buckets.get(k).geos.push(geo);
    group.remove(c);
  });
  buckets.forEach(({ mat, geos, shadow }) => {
    const merged = mergeGeometries(geos, false);
    geos.forEach((g) => g.dispose());
    if (!merged) return;
    const m = new THREE.Mesh(merged, mat);
    m.castShadow = shadow; m.receiveShadow = true;
    group.add(m);
  });
}

const BUILDERS = { interior: buildInterior, exterior: buildExterior, cabinets: buildCabinets, deck: buildDeck };

/* =========================================================
   Viewer
   ========================================================= */
export function createViewer(canvas, { onStage } = {}) {
  const small = window.matchMedia('(max-width: 860px)').matches;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.setClearColor(0x000000, 0);

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(renderer), 0.04).texture;
  scene.environmentIntensity = 0.35;

  const hemi = new THREE.HemisphereLight(0xe9edf2, 0x3a332c, 0.9);
  const sun = new THREE.DirectionalLight(0xfff0dc, 2.4);
  sun.position.set(-7, 12, 9);
  sun.castShadow = true;
  sun.shadow.mapSize.set(small ? 1024 : 1536, small ? 1024 : 1536);
  Object.assign(sun.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, near: 1, far: 40 });
  sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.03;
  scene.add(hemi, sun);

  const camera = new THREE.PerspectiveCamera(34, 1, 0.3, 120);
  const controls = new OrbitControls(camera, canvas);
  Object.assign(controls, { enableDamping: true, dampingFactor: 0.08, enableZoom: false, enablePan: false, rotateSpeed: 0.6, minPolarAngle: 0.55, maxPolarAngle: 1.36, minAzimuthAngle: -0.45, maxAzimuthAngle: 1.45 });

  const models = {};
  let kind = null, model = null, sCur = 0, sTarget = 0;
  let active = false, raf = 0, last = 0;
  const camFrom = { p: new THREE.Vector3(), t: new THREE.Vector3() }, camTo = { p: new THREE.Vector3(), t: new THREE.Vector3() };
  let camT = 1, userMoved = false, idle = 0;

  function get(k) {
    if (!models[k]) { const m = BUILDERS[k](); bake(m.group, m.dyn || []); m.group.visible = false; scene.add(m.group); models[k] = m; }
    return models[k];
  }

  function setKind(k, { instant = false } = {}) {
    if (k === kind) return;
    const next = get(k);
    const first = !model;
    const swap = () => {
      if (model) model.group.visible = false;
      kind = k; model = next; model.group.visible = true;
      sCur = sTarget;
      model.update(sCur, 0);
      camFrom.p.copy(camera.position); camFrom.t.copy(controls.target);
      camTo.p.set(...model.camera.pos); camTo.t.set(...model.camera.target);
      if (instant || first) { camera.position.copy(camTo.p); controls.target.copy(camTo.t); camT = 1; } else camT = 0;
      userMoved = false; idle = 0;
      canvas.style.opacity = '';
    };
    if (instant || first) { swap(); return; }
    canvas.style.opacity = 0;
    setTimeout(swap, 260);
  }

  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.fov = camera.aspect < 1 ? 48 : camera.aspect < 1.3 ? 40 : 34;
    camera.updateProjectionMatrix();
  }

  controls.addEventListener('start', () => { userMoved = true; camT = 1; });

  const clock = new THREE.Clock();
  let reported = -1;
  function frame(now) {
    if (!active) { raf = 0; return; }
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 0.016;
    last = now;
    const time = clock.getElapsedTime();
    /* stage value moves at a steady pace so a jump plays the stages in between */
    const diff = sTarget - sCur;
    if (Math.abs(diff) > 0.0005) sCur += Math.sign(diff) * Math.min(Math.abs(diff), dt * (0.9 + Math.abs(diff) * 0.6));
    else sCur = sTarget;
    const shown = Math.round(sCur);
    if (shown !== reported && Math.abs(sCur - shown) < 0.12) { reported = shown; onStage?.(shown); }
    if (camT < 1) {
      camT = Math.min(1, camT + dt / 1.1);
      const e = ease(camT);
      camera.position.lerpVectors(camFrom.p, camTo.p, e);
      controls.target.lerpVectors(camFrom.t, camTo.t, e);
    } else if (!userMoved && model) {
      /* a slow idle drift so the model reads as an object */
      idle = Math.min(1, idle + dt / 4);
      const [bx, by, bz] = model.camera.pos;
      camera.position.set(bx + Math.sin(time * 0.2) * 0.7 * idle, by, bz + (Math.cos(time * 0.2) - 1) * 0.3 * idle);
    }
    controls.update();
    model?.update(sCur, time);
    renderer.render(scene, camera);
    raf = requestAnimationFrame(frame);
  }

  const ro = new ResizeObserver(resize);
  ro.observe(canvas);
  resize();

  return {
    setKind,
    setStage(i, { instant = false } = {}) { sTarget = i; if (instant) { sCur = i; model?.update(sCur, 0); } },
    renderStill(i) { sTarget = sCur = i; model?.update(i, 0); controls.update(); renderer.render(scene, camera); },
    setActive(on) { active = on; if (on && !raf) { last = 0; raf = requestAnimationFrame(frame); } },
    dispose() { active = false; ro.disconnect(); controls.dispose(); renderer.dispose(); pmrem.dispose(); },
  };
}
