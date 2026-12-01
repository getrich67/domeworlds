// Every model in the game is built here from primitives: no model or texture files.
import * as THREE from 'three';
import { part, mergeParts, glow, fbm, clamp, rand, TAU } from './util.js';
// the machines (bosses and ships) are built in ships.js, the teardown way
export { makeMothership, makeAbductor } from './ships.js';
import { outline, lathe, flyAway, piece, pbr } from './ships.js';
import { decorMars, marsGround } from './mars.js';
import { decorLuminary, lumGround } from './luminaries.js';

const G = {
  sphere: (r = 1, w = 12, h = 8) => new THREE.SphereGeometry(r, w, h),
  cap: (r, l, cs = 4, rs = 8) => new THREE.CapsuleGeometry(r, l, cs, rs),
  cone: (r, h, s = 8) => new THREE.ConeGeometry(r, h, s),
  box: (x, y, z) => new THREE.BoxGeometry(x, y, z),
  cyl: (rt, rb, h, s = 10) => new THREE.CylinderGeometry(rt, rb, h, s),
  torus: (r, t, rs = 6, ts = 24) => new THREE.TorusGeometry(r, t, rs, ts),
  oct: (r) => new THREE.OctahedronGeometry(r, 0),
  ico: (r, d = 0) => new THREE.IcosahedronGeometry(r, d),
  dode: (r) => new THREE.DodecahedronGeometry(r, 0),
};

// ---------------------------------------------------------------------------
// Textures painted in code once at load (canvas), then reused every frame.
// ---------------------------------------------------------------------------
function pHash(x, y, p) {
  x = ((x % p) + p) % p;
  y = ((y % p) + p) % p;
  let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
function pNoise(x, y, p) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = pHash(xi, yi, p), b = pHash(xi + 1, yi, p), c = pHash(xi, yi + 1, p), d = pHash(xi + 1, yi + 1, p);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
// seamless fractal noise on a size×size tile
function tileNoise(x, y, size, base, oct) {
  let s = 0, a = 0.5, f = base;
  for (let i = 0; i < oct; i++) {
    s += a * pNoise((x / size) * f, (y / size) * f, f);
    f *= 2;
    a *= 0.5;
  }
  return s;
}

let groundAniso = 4;
export function setGroundAniso(n) {
  groundAniso = Math.max(1, Math.min(16, n || 4));
}

export function groundDetail(decor) {
  const S = 512;
  const cv = document.createElement('canvas');
  cv.width = cv.height = S;
  const ctx = cv.getContext('2d');
  const img = ctx.createImageData(S, S);
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const n = tileNoise(x, y, S, 4, 4);
      const m = tileNoise(x + 37, y + 91, S, 16, 2);
      let v;
      if (decor === 'giza') {
        // wind ripples in the sand + grains
        const rip = Math.sin(((x + n * 90) / S) * Math.PI * 2 * 12) * 0.5 + 0.5;
        v = 0.9 + rip * 0.06 * (0.4 + n) + (m - 0.5) * 0.2;
      } else if (decor === 'ice') {
        // frost with thin cracks
        const crack = Math.abs(n - 0.5) < 0.006 ? -0.1 : 0;
        const streak = Math.sin(((x + y * 0.3 + n * 40) / S) * Math.PI * 2 * 6) * 0.04;
        v = 0.92 + (m - 0.5) * 0.22 + crack + streak;
      } else if (decor === 'cydonia' || decor === 'olympus' || decor === 'canyon') {
        v = marsGround(decor, n, m, x, y, S);
      } else if (decor === 'sun' || decor === 'moon') {
        v = lumGround(decor, n, m, x, y, S);
      } else {
        // old stone tiles with moss
        const tx = (x % 128) < 3 || (y % 128) < 3 ? -0.28 : 0;
        v = 0.88 + (n - 0.5) * 0.3 + (m - 0.5) * 0.15 + tx;
      }
      if (pHash(x * 7, y * 13, 9973) > 0.985) v += 0.18; // sparkle grains
      const c = Math.max(0, Math.min(255, v * 255));
      const i = (y * S + x) * 4;
      img.data[i] = img.data[i + 1] = img.data[i + 2] = c;
      img.data[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(cv);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = groundAniso;
  return tex;
}

export function sigilTexture() {
  const S = 512;
  const cv = document.createElement('canvas');
  cv.width = cv.height = S;
  const ctx = cv.getContext('2d');
  ctx.translate(S / 2, S / 2);
  const R = S * 0.105; // one "flower of life" circle
  ctx.strokeStyle = '#ffffff';
  ctx.shadowColor = '#ffffff';
  const ring = (x, y, r, w, blur, alpha) => {
    ctx.globalAlpha = alpha;
    ctx.lineWidth = w;
    ctx.shadowBlur = blur;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.stroke();
  };
  for (const pass of [[6, 18, 0.35], [2, 0, 0.9]]) {
    ring(0, 0, R, pass[0], pass[1], pass[2]);
    for (let i = 0; i < 6; i++) ring(Math.cos((i / 6) * Math.PI * 2) * R, Math.sin((i / 6) * Math.PI * 2) * R, R, pass[0], pass[1], pass[2]);
    ring(0, 0, R * 2, pass[0], pass[1], pass[2]);
    ring(0, 0, R * 2.15, pass[0] * 0.6, pass[1], pass[2] * 0.6);
  }
  // runes around the edge
  ctx.shadowBlur = 8;
  ctx.globalAlpha = 0.7;
  ctx.fillStyle = '#ffffff';
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    ctx.save();
    ctx.rotate(a);
    ctx.fillRect(R * 2.32, -3, i % 3 === 0 ? 14 : 6, 6);
    ctx.restore();
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

let _poolTex = null;
export function lightPool(color, radius = 3.2) {
  if (!_poolTex) {
    const S = 128;
    const cv = document.createElement('canvas');
    cv.width = cv.height = S;
    const ctx = cv.getContext('2d');
    const g = ctx.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
    g.addColorStop(0, 'rgba(255,255,255,0.9)');
    g.addColorStop(0.35, 'rgba(255,255,255,0.35)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, S, S);
    _poolTex = new THREE.CanvasTexture(cv);
  }
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(radius * 2, radius * 2).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ map: _poolTex, color: glow(color, 0.55), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })
  );
  m.position.y = 0.06;
  return m;
}

// ---------------------------------------------------------------------------
// Enemies (merged, vertex-coloured, drawn as instanced hordes). Face +Z.
// ---------------------------------------------------------------------------
export function scalelingGeo() {
  const skin = 0x3f9442, dark = 0x24562a, belly = 0xb5d27a, claw = 0xe8e0c0;
  const body = mergeParts([
    part(G.cap(0.11, 0.3), dark, [-0.16, 0.28, 0]),
    part(G.cap(0.11, 0.3), dark, [0.16, 0.28, 0]),
    part(G.cap(0.3, 0.42, 4, 10), skin, [0, 0.82, 0], [0.25, 0, 0], [1, 1, 0.9]),
    part(G.sphere(0.24, 10, 8), belly, [0, 0.76, 0.15], [0.25, 0, 0], [1, 1.25, 0.55]),
    part(G.sphere(0.22, 10, 8), skin, [0, 1.3, 0.12], [0, 0, 0], [1, 0.85, 1.1]),
    part(G.box(0.24, 0.14, 0.3), skin, [0, 1.24, 0.36]),
    part(G.cone(0.13, 0.7, 6), skin, [0, 0.55, -0.42], [-2.1, 0, 0]),
    part(G.cone(0.06, 0.18, 4), dark, [0, 1.15, -0.22], [-0.6, 0, 0]),
    part(G.cone(0.06, 0.16, 4), dark, [0, 0.95, -0.3], [-0.6, 0, 0]),
    part(G.cone(0.07, 0.2, 4), dark, [0, 1.45, -0.05], [-0.4, 0, 0]),
    part(G.cap(0.07, 0.34), skin, [-0.36, 0.86, 0.14], [0.9, 0, 0.3]),
    part(G.cap(0.07, 0.34), skin, [0.36, 0.86, 0.14], [0.9, 0, -0.3]),
    part(G.cone(0.05, 0.12, 4), claw, [-0.42, 0.7, 0.34], [1.6, 0, 0]),
    part(G.cone(0.05, 0.12, 4), claw, [0.42, 0.7, 0.34], [1.6, 0, 0]),
  ]);
  const glowGeo = mergeParts([
    part(G.sphere(0.045, 6, 5), glow(0xffc23a, 2.4), [-0.1, 1.34, 0.31]),
    part(G.sphere(0.045, 6, 5), glow(0xffc23a, 2.4), [0.1, 1.34, 0.31]),
  ]);
  return { body, glow: glowGeo };
}

// Grey Drone: a small turned saucer (the Abductor's little cousin). A dark rim band stands in for
// an ink outline (it is drawn by the hundred, so it gets no outline shell), a sensor eye
// underneath, twin antennae, and one accent: the teal dome and light ring.
// Draco Flamer: a scaleling bred for fire: rust-red scales, a horned brow, a glowing throat sac
// (the accent) that flares before it breathes.
export function flamerGeo() {
  const skin = 0x9a3a1e, dark = 0x4a1a10, belly = 0xe0a060, horn = 0xe8dcc0;
  const body = mergeParts([
    part(G.cap(0.12, 0.3), dark, [-0.17, 0.28, 0]),
    part(G.cap(0.12, 0.3), dark, [0.17, 0.28, 0]),
    part(G.cap(0.32, 0.44, 4, 10), skin, [0, 0.84, 0], [0.3, 0, 0], [1, 1, 0.9]),
    part(G.sphere(0.25, 10, 8), belly, [0, 0.78, 0.16], [0.3, 0, 0], [1, 1.25, 0.55]),
    part(G.sphere(0.23, 10, 8), skin, [0, 1.34, 0.14], [0, 0, 0], [1, 0.85, 1.15]),
    part(G.box(0.26, 0.15, 0.34), skin, [0, 1.27, 0.4]),
    part(G.cone(0.05, 0.26, 4), horn, [-0.12, 1.55, 0.06], [-0.6, 0, 0.3]),
    part(G.cone(0.05, 0.26, 4), horn, [0.12, 1.55, 0.06], [-0.6, 0, -0.3]),
    part(G.cone(0.14, 0.7, 6), skin, [0, 0.56, -0.44], [-2.1, 0, 0]),
    ...[1.2, 1.0, 0.8].map((y, i) => part(G.cone(0.07, 0.2, 4), dark, [0, y, -0.2 - i * 0.08], [-0.6, 0, 0])),
    part(G.cap(0.07, 0.34), skin, [-0.37, 0.88, 0.14], [0.9, 0, 0.3]),
    part(G.cap(0.07, 0.34), skin, [0.37, 0.88, 0.14], [0.9, 0, -0.3]),
  ]);
  const glowGeo = mergeParts([
    part(G.sphere(0.045, 6, 5), glow(0xffd23a, 2.6), [-0.1, 1.38, 0.34]),
    part(G.sphere(0.045, 6, 5), glow(0xffd23a, 2.6), [0.1, 1.38, 0.34]),
    part(G.sphere(0.12, 8, 6), glow(0xff6a1a, 2.2), [0, 1.15, 0.36], [0, 0, 0], [1, 0.8, 0.7]),
  ]);
  return { body, glow: glowGeo };
}

export function droneGeo() {
  const hull = 0xb0b9c4, panel = 0x7d8691, steel = 0x3f464f, ink = 0x14181d;
  const body = mergeParts([
    part(lathe([[0, -0.14], [0.26, -0.14], [0.34, -0.1], [0.6, -0.03], [0.64, 0], [0.6, 0.04], [0.4, 0.1], [0.28, 0.13], [0, 0.13]], 20), hull, [0, 1.15, 0]),
    part(lathe([[0.62, -0.05], [0.67, -0.03], [0.67, 0.03], [0.62, 0.05]], 20), ink, [0, 1.15, 0]),
    part(lathe([[0.32, 0], [0.32, -0.06], [0.22, -0.13], [0, -0.15]], 14), steel, [0, 1.01, 0]),
    ...[0, 1, 2, 3].map((i) => part(G.box(0.22, 0.03, 0.08), panel, [Math.cos((i / 4) * TAU + 0.4) * 0.46, 1.215, Math.sin((i / 4) * TAU + 0.4) * 0.46], [0, -(i / 4) * TAU - 0.4, 0])),
    part(G.cyl(0.02, 0.02, 0.34, 4), steel, [0.16, 1.42, -0.12], [-0.3, 0, -0.25]),
    part(G.cyl(0.02, 0.02, 0.34, 4), steel, [-0.16, 1.42, -0.12], [-0.3, 0, 0.25]),
  ]);
  const glowGeo = mergeParts([
    part(new THREE.SphereGeometry(0.24, 14, 8, 0, TAU, 0, Math.PI / 2), glow(0x3dffc2, 1.0), [0, 1.27, 0], [0, 0, 0], [1, 0.8, 1]),
    part(G.torus(0.5, 0.025, 4, 28), glow(0x7dffd8, 2.6), [0, 1.2, 0], [Math.PI / 2, 0, 0]),
    part(G.sphere(0.08, 8, 6), glow(0xffffff, 3), [0, 0.86, 0]),
    part(G.sphere(0.03, 5, 4), glow(0x7dffd8, 3), [0.21, 1.58, -0.17]),
    part(G.sphere(0.03, 5, 4), glow(0x7dffd8, 3), [-0.21, 1.58, -0.17]),
  ]);
  return { body, glow: glowGeo };
}

// bare = without the built-in armour boxes (the Warlord wears real armour pieces instead)
export function bruteGeo(bare = false) {
  const skin = 0x50663a, dark = 0x2b3520, armor = 0x5b4a6e, bone = 0xe6dcc0;
  const body = mergeParts([
    part(G.cap(0.2, 0.45), dark, [-0.3, 0.45, 0]),
    part(G.cap(0.2, 0.45), dark, [0.3, 0.45, 0]),
    part(G.cap(0.55, 0.6, 4, 12), skin, [0, 1.35, 0], [0.2, 0, 0], [1.1, 1, 0.9]),
    ...(bare ? [] : [part(G.box(0.9, 0.6, 0.3), armor, [0, 1.45, 0.42], [0.2, 0, 0]), part(G.box(1.3, 0.25, 0.5), armor, [0, 1.85, 0.05])]),
    part(G.sphere(0.32, 12, 10), skin, [0, 2.1, 0.25], [0, 0, 0], [1, 0.85, 1.15]),
    part(G.box(0.36, 0.16, 0.36), skin, [0, 1.98, 0.5]),
    part(G.cone(0.08, 0.45, 5), bone, [-0.22, 2.36, 0.1], [-0.5, 0, 0.5]),
    part(G.cone(0.08, 0.45, 5), bone, [0.22, 2.36, 0.1], [-0.5, 0, -0.5]),
    part(G.cap(0.16, 0.55), skin, [-0.72, 1.4, 0.15], [0.6, 0, 0.25]),
    part(G.cap(0.16, 0.55), skin, [0.72, 1.4, 0.15], [0.6, 0, -0.25]),
    part(G.sphere(0.21, 10, 8), dark, [-0.82, 1.0, 0.48]),
    part(G.sphere(0.21, 10, 8), dark, [0.82, 1.0, 0.48]),
    part(G.cone(0.22, 1.0, 6), skin, [0, 0.8, -0.65], [-2.1, 0, 0]),
    part(G.cone(0.1, 0.3, 4), dark, [0, 1.95, -0.35], [-0.5, 0, 0]),
    part(G.cone(0.1, 0.3, 4), dark, [0, 1.6, -0.5], [-0.5, 0, 0]),
    part(G.cone(0.1, 0.28, 4), dark, [0, 1.25, -0.55], [-0.5, 0, 0]),
  ]);
  const glowGeo = mergeParts([
    part(G.sphere(0.06, 6, 5), glow(0xff3a3a, 4), [-0.13, 2.16, 0.55]),
    part(G.sphere(0.06, 6, 5), glow(0xff3a3a, 4), [0.13, 2.16, 0.55]),
    part(G.torus(0.13, 0.025, 4, 16), glow(0xff5a2a, 3), [0, 1.5, 0.6], [0.2, 0, 0]),
  ]);
  return { body, glow: glowGeo };
}

// ---- new enemy kinds --------------------------------------------------------
export function spitterGeo() {
  const skin = 0x6a5aa0, dark = 0x3a2f60, sac = 0x9adf4a;
  const body = mergeParts([
    part(G.cap(0.1, 0.3), dark, [-0.18, 0.27, 0]),
    part(G.cap(0.1, 0.3), dark, [0.18, 0.27, 0]),
    part(G.cap(0.32, 0.4, 4, 10), skin, [0, 0.78, -0.05], [0.55, 0, 0], [1, 1, 0.9]),
    part(G.sphere(0.24, 10, 8), skin, [0, 1.08, 0.32], [0, 0, 0], [1, 0.8, 1.2]),
    part(G.cone(0.16, 0.5, 6), skin, [0, 1.12, 0.62], [Math.PI / 2, 0, 0]),
    part(G.cone(0.12, 0.6, 6), skin, [0, 0.55, -0.45], [-2.0, 0, 0]),
    part(G.cone(0.06, 0.28, 4), dark, [0, 1.25, -0.05], [-0.4, 0, 0]),
    part(G.cone(0.06, 0.24, 4), dark, [0, 1.05, -0.3], [-0.6, 0, 0]),
  ]);
  const glowGeo = mergeParts([
    part(G.sphere(0.2, 10, 8), glow(sac, 1.6), [0, 0.86, 0.36], [0, 0, 0], [1, 0.9, 0.8]),
    part(G.sphere(0.04, 6, 5), glow(0xffe04a, 3), [-0.1, 1.16, 0.52]),
    part(G.sphere(0.04, 6, 5), glow(0xffe04a, 3), [0.1, 1.16, 0.52]),
  ]);
  return { body, glow: glowGeo };
}

export function exploderGeo() {
  const skin = 0x8a3a20, dark = 0x4a1a10;
  const body = mergeParts([
    part(G.sphere(0.5, 14, 10), skin, [0, 0.72, 0], [0, 0, 0], [1, 0.9, 1]),
    part(G.cap(0.08, 0.2), dark, [-0.25, 0.2, 0.1]),
    part(G.cap(0.08, 0.2), dark, [0.25, 0.2, 0.1]),
    part(G.cap(0.08, 0.2), dark, [0, 0.2, -0.25]),
    part(G.sphere(0.18, 10, 8), skin, [0, 1.12, 0.28]),
  ]);
  const glowGeo = mergeParts([
    part(G.torus(0.48, 0.035, 4, 24), glow(0xffa030, 3), [0, 0.72, 0], [Math.PI / 2, 0, 0]),
    part(G.torus(0.42, 0.03, 4, 24), glow(0xffa030, 3), [0, 0.72, 0], [0, 0, 0]),
    part(G.sphere(0.05, 6, 5), glow(0xffe04a, 3), [-0.07, 1.16, 0.44]),
    part(G.sphere(0.05, 6, 5), glow(0xffe04a, 3), [0.07, 1.16, 0.44]),
  ]);
  return { body, glow: glowGeo };
}

export function guardGeo() {
  const skin = 0x3f7a52, armor = 0x5b5f6e, dark = 0x24402e;
  const body = mergeParts([
    part(G.cap(0.12, 0.32), dark, [-0.18, 0.3, 0]),
    part(G.cap(0.12, 0.32), dark, [0.18, 0.3, 0]),
    part(G.cap(0.34, 0.45, 4, 10), skin, [0, 0.86, 0], [0.15, 0, 0]),
    part(G.box(0.7, 0.45, 0.35), armor, [0, 1.05, 0.05]),
    part(G.sphere(0.22, 10, 8), armor, [0, 1.42, 0.1], [0, 0, 0], [1, 0.9, 1.1]),
    part(G.cone(0.07, 0.3, 4), 0xc9a060, [0, 1.68, 0.05], [-0.3, 0, 0]),
    part(G.cone(0.13, 0.6, 6), skin, [0, 0.55, -0.42], [-2.1, 0, 0]),
    part(G.cap(0.07, 0.3), skin, [-0.38, 0.95, 0.25], [1.2, 0, 0.3]),
  ]);
  // the energy shield held in front
  const glowGeo = mergeParts([
    part(G.box(0.95, 1.05, 0.05), glow(0x6fe7ff, 1.1), [0.08, 0.95, 0.62], [0, 0, 0]),
    part(G.torus(0.5, 0.03, 4, 6), glow(0x9ff4ff, 2.6), [0.08, 0.95, 0.66], [0, 0, Math.PI / 6], [1, 1.1, 1]),
    part(G.box(0.24, 0.04, 0.02), glow(0xff4a3a, 3), [0, 1.44, 0.32]),
  ]);
  return { body, glow: glowGeo };
}

export function splitterGeo(small = false) {
  const c1 = 0x9a92b8, c2 = 0x6f6890;
  const k = small ? 0.55 : 1;
  const blobs = small ? [[0, 0.5, 0, 0.36]] : [[0, 0.62, 0, 0.42], [-0.32, 0.42, -0.1, 0.3], [0.32, 0.42, -0.1, 0.3]];
  const body = mergeParts([
    ...blobs.map(([x, y, z, r], i) => part(G.ico(r, 1), i ? c2 : c1, [x, y, z])),
    part(G.cap(0.07 * k, 0.25 * k), c2, [-0.15 * k, 0.15, 0.15 * k]),
    part(G.cap(0.07 * k, 0.25 * k), c2, [0.15 * k, 0.15, 0.15 * k]),
  ]);
  const glowGeo = mergeParts([
    ...blobs.map(([x, y, z, r]) => part(G.torus(r * 0.95, 0.025, 4, 18), glow(0xc9a6ff, 2.6), [x, y, z], [Math.PI / 2, 0, 0])),
    part(G.sphere(0.06, 6, 5), glow(0x3dffc2, 3), [-0.1 * k, blobs[0][1] + 0.1, blobs[0][3] * 0.9]),
    part(G.sphere(0.06, 6, 5), glow(0x3dffc2, 3), [0.1 * k, blobs[0][1] + 0.1, blobs[0][3] * 0.9]),
  ]);
  return { body, glow: glowGeo };
}

export function swarmerGeo() {
  const g = scalelingGeo();
  g.body.scale(0.55, 0.55, 0.55);
  g.glow.scale(0.55, 0.55, 0.55);
  return g;
}

// ---------------------------------------------------------------------------
// Heroes (groups with jointed limbs, animated each frame).
// ---------------------------------------------------------------------------
function limb(parent, x, y, z) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  parent.add(g);
  return g;
}
function mesh(geo, mat, x = 0, y = 0, z = 0, parent = null) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  if (parent) parent.add(m);
  return m;
}
function footRing(color) {
  const m = new THREE.Mesh(
    new THREE.RingGeometry(0.48, 0.6, 40).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: glow(color, 1.4), transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false })
  );
  m.position.y = 0.04;
  return m;
}

// a costume's cinematic piece, built on the hero's body
function costumeExtra(cos, body, glowCol) {
  if (!cos || !cos.extra) return {};
  const add = (geo, mat, x, y, z, parent) => mesh(geo, mat, x, y, z, parent);
  const light = (o = 0.8) => new THREE.MeshBasicMaterial({ color: glow(glowCol, 2.4), transparent: true, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  if (cos.extra === 'wings') {
    // two fans of light feathers, folded back over the shoulders
    const wings = [];
    for (const sx of [-1, 1]) {
      const w = limb(body, sx * 0.14, 1.42, -0.16);
      for (let j = 0; j < 6; j++) {
        const len = 0.86 - j * 0.08;
        const g = new THREE.PlaneGeometry(0.15, len);
        g.translate(0, len / 2, 0);
        const f = add(g, light(0.8 - j * 0.09), 0, 0, 0, w);
        f.rotation.z = -sx * (0.45 + j * 0.24);
      }
      w.rotation.x = -1.05;
      wings.push(w);
    }
    return { wings };
  }
  if (cos.extra === 'crown') {
    // a crown of light points over the head
    const crown = limb(body, 0, 1.9, -0.02);
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * TAU;
      const c = add(G.cone(0.03, 0.16 + (i % 2) * 0.08, 4), light(0.95), Math.cos(a) * 0.15, 0, Math.sin(a) * 0.15, crown);
      c.rotation.z = -Math.cos(a) * 0.3;
      c.rotation.x = Math.sin(a) * 0.3;
    }
    return { crown };
  }
  if (cos.extra === 'aurora' || cos.extra === 'embers') {
    // ribbons of aurora (or a ring of embers) circling the hero
    const orbit = limb(body, 0, 1.05, 0);
    if (cos.extra === 'aurora') {
      for (const [r, tilt] of [[0.55, 0.5], [0.62, -0.4]]) add(G.torus(r, 0.02, 5, 48), light(0.55), 0, 0, 0, orbit).rotation.set(Math.PI / 2 + tilt, tilt, 0);
    } else {
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * TAU;
        add(G.oct(0.06 + (i % 3) * 0.02), light(0.95), Math.cos(a) * 0.62, Math.sin(i * 2.1) * 0.35, Math.sin(a) * 0.62, orbit);
      }
    }
    return { orbit };
  }
  return {};
}

export function makeLyra(cos = null) {
  const group = new THREE.Group();
  const body = new THREE.Group();
  group.add(body);
  const P = (cos && cos.pal) || {};
  const M = {
    armor: new THREE.MeshStandardMaterial({ color: P.armor ?? 0x8fb8f0, roughness: 0.4, metalness: 0.2 }),
    gold: new THREE.MeshStandardMaterial({ color: P.gold ?? 0xe0b85c, roughness: 0.3, metalness: 0.55 }),
    skin: new THREE.MeshStandardMaterial({ color: 0xc9dcf0, roughness: 0.6 }),
    hair: new THREE.MeshStandardMaterial({ color: P.hair ?? 0xffe2a0, roughness: 0.7 }),
    suit: new THREE.MeshStandardMaterial({ color: P.suit ?? 0x1b2450, roughness: 0.6 }),
    cape: new THREE.MeshStandardMaterial({ color: P.cape ?? 0x12b3d6, roughness: 0.55, side: THREE.DoubleSide, emissive: P.cape ?? 0x000000, emissiveIntensity: cos ? 0.25 : 0 }),
    glow: new THREE.MeshBasicMaterial({ color: glow(P.glow ?? 0x6fe7ff, 2.6) }),
    gglow: new THREE.MeshBasicMaterial({ color: glow(P.gglow ?? 0xffd27a, 2.4) }),
  };
  const legL = limb(body, -0.11, 0.9, 0), legR = limb(body, 0.11, 0.9, 0);
  for (const L of [legL, legR]) {
    mesh(G.cap(0.085, 0.6), M.suit, 0, -0.4, 0, L);
    mesh(G.box(0.15, 0.13, 0.26), M.gold, 0, -0.8, 0.04, L);
    mesh(G.torus(0.09, 0.014, 4, 16), M.glow, 0, -0.62, 0, L).rotation.x = Math.PI / 2;
  }
  const torso = mesh(G.cap(0.2, 0.32, 4, 12), M.armor, 0, 1.2, 0, body);
  torso.scale.set(1, 1, 0.75);
  mesh(G.sphere(0.16, 12, 8), M.gold, 0, 1.28, 0.11, body).scale.set(1.1, 0.8, 0.4);
  mesh(G.cone(0.27, 0.34, 10), M.armor, 0, 0.93, 0, body);
  mesh(G.torus(0.2, 0.022, 5, 28), M.glow, 0, 1.0, 0, body).rotation.x = Math.PI / 2;
  mesh(G.box(0.03, 0.3, 0.02), M.glow, 0, 1.22, 0.16, body);
  for (const sx of [-1, 1]) mesh(G.sphere(0.115, 10, 8), M.gold, sx * 0.27, 1.42, 0, body);
  // cape: gives Lyra a strong colour read from the top-down camera
  const cape = limb(body, 0, 1.42, -0.14);
  const capeGeo = new THREE.PlaneGeometry(0.46, 0.9, 1, 4);
  capeGeo.translate(0, -0.45, 0);
  const cp = capeGeo.attributes.position;
  for (let i = 0; i < cp.count; i++) {
    const k = -cp.getY(i);
    cp.setX(i, cp.getX(i) * (1 + k * 0.5));
    cp.setZ(i, -Math.abs(cp.getX(i)) * 0.35 * k);
  }
  capeGeo.computeVertexNormals();
  mesh(capeGeo, M.cape, 0, 0, 0, cape);
  mesh(G.box(0.6, 0.06, 0.08), M.gold, 0, 0, 0.02, cape);
  const armL = limb(body, -0.29, 1.4, 0), armR = limb(body, 0.29, 1.4, 0);
  for (const A of [armL, armR]) {
    mesh(G.cap(0.06, 0.42), M.armor, 0, -0.27, 0, A);
    mesh(G.torus(0.068, 0.016, 4, 16), M.glow, 0, -0.42, 0, A).rotation.x = Math.PI / 2;
    mesh(G.sphere(0.06, 8, 6), M.skin, 0, -0.54, 0, A);
  }
  mesh(G.cap(0.06, 0.06), M.skin, 0, 1.5, 0, body);
  mesh(G.sphere(0.16, 16, 12), M.skin, 0, 1.66, 0, body);
  const hair = mesh(new THREE.SphereGeometry(0.175, 16, 10, 0, TAU, 0, Math.PI * 0.55), M.hair, 0, 1.68, -0.02, body);
  hair.rotation.x = -0.35;
  mesh(G.cap(0.055, 0.34), M.hair, 0, 1.48, -0.2, body).rotation.x = 0.35;
  for (const sx of [-1, 1]) mesh(G.sphere(0.024, 6, 5), M.glow, sx * 0.058, 1.67, 0.145, body);
  const halo = mesh(G.torus(0.21, 0.014, 6, 40), M.gglow, 0, 1.97, -0.04, body);
  halo.rotation.x = Math.PI / 2 - 0.25;
  const crystal = mesh(G.oct(0.11), M.glow, 0.45, 1.75, 0, group);
  crystal.scale.set(1, 1.7, 1);
  const ring = footRing(P.glow ?? 0x6fe7ff);
  group.add(ring);
  return { group, phase: 0, fall: 0, parts: { body, legL, legR, armL, armR, crystal, halo, ring, cape, ...costumeExtra(cos, body, P.glow ?? 0x6fe7ff) } };
}

export function makeOru(cos = null) {
  const group = new THREE.Group();
  const body = new THREE.Group();
  group.add(body);
  const P = (cos && cos.pal) || {};
  const M = {
    obs: new THREE.MeshStandardMaterial({ color: P.obs ?? 0x2e2840, roughness: 0.35, metalness: 0.3 }),
    stone: new THREE.MeshStandardMaterial({ color: P.stone ?? 0x6b6178, roughness: 0.8 }),
    gold: new THREE.MeshStandardMaterial({ color: P.gold ?? 0xe0b85c, roughness: 0.3, metalness: 0.55 }),
    glow: new THREE.MeshBasicMaterial({ color: glow(P.glow ?? 0xb48cff, 3) }),
    gglow: new THREE.MeshBasicMaterial({ color: glow(P.gglow ?? 0xffd27a, 2.4) }),
  };
  const legL = limb(body, -0.17, 0.8, 0), legR = limb(body, 0.17, 0.8, 0);
  for (const L of [legL, legR]) {
    mesh(G.cap(0.13, 0.42), M.obs, 0, -0.38, 0, L);
    mesh(G.box(0.22, 0.14, 0.32), M.gold, 0, -0.73, 0.05, L);
  }
  const torso = mesh(G.ico(0.4, 0), M.obs, 0, 1.15, 0, body);
  torso.scale.set(1, 1.1, 0.8);
  mesh(G.torus(0.34, 0.035, 5, 28), M.gold, 0, 0.95, 0, body).rotation.x = Math.PI / 2;
  mesh(G.oct(0.12), M.glow, 0, 1.2, 0.3, body).scale.set(1, 1.3, 0.6);
  for (const [x, y, z, rz, s] of [[-0.2, 1.55, -0.25, 0.35, 1], [0.05, 1.7, -0.3, -0.1, 1.3], [0.24, 1.5, -0.22, -0.4, 0.9]]) {
    const c = mesh(G.oct(0.12 * s), M.glow, x, y, z, body);
    c.scale.set(1, 2.4, 1);
    c.rotation.z = rz;
  }
  for (const sx of [-1, 1]) mesh(G.dode(0.16), M.stone, sx * 0.42, 1.45, 0, body);
  const armL = limb(body, -0.45, 1.38, 0), armR = limb(body, 0.45, 1.38, 0);
  for (const A of [armL, armR]) {
    mesh(G.cap(0.1, 0.4), M.obs, 0, -0.3, 0, A);
    mesh(G.sphere(0.12, 10, 8), M.gold, 0, -0.6, 0, A);
  }
  const head = mesh(G.box(0.28, 0.3, 0.28), M.obs, 0, 1.78, 0, body);
  head.rotation.y = Math.PI / 4;
  mesh(G.box(0.24, 0.045, 0.05), M.glow, 0, 1.8, 0.17, body);
  for (const sx of [-1, 0, 1]) mesh(G.cone(0.04, 0.18, 4), M.gold, sx * 0.1, 2.01, 0, body);
  const halo = mesh(G.torus(0.24, 0.014, 6, 6), M.gglow, 0, 2.15, 0, body);
  halo.rotation.x = Math.PI / 2;
  const crystal = mesh(G.oct(0.13), M.glow, 0.5, 1.8, 0, group);
  crystal.scale.set(1, 1.8, 1);
  const ring = footRing(P.glow ?? 0xb48cff);
  group.add(ring);
  return { group, phase: 0, fall: 0, parts: { body, legL, legR, armL, armR, crystal, halo, ring, ...costumeExtra(cos, body, P.glow ?? 0xb48cff) } };
}

// Sera, the Tide Singer: a slender singer of the Sirian tides, sea-green and silver, with
// wings of sea-light
export function makeSera(cos = null) {
  return makeLyra(cos || { pal: { armor: 0x4fc8b8, gold: 0xcfe8ff, hair: 0x23407a, suit: 0x0c2a36, cape: 0x1fb8a8, glow: 0x5ff0d0, gglow: 0x9ff6ff }, extra: 'wings' });
}

// Kael, the Sun Warden: a heavy warden of the old sun temples, bronze and gold, crowned in light
export function makeKael(cos = null) {
  return makeOru(cos || { pal: { obs: 0x5a3d22, stone: 0xb8894a, gold: 0xffd27a, glow: 0xffb347, gglow: 0xffe08a }, extra: 'crown' });
}

// every hero's model by id
export const HERO_MODELS = { lyra: makeLyra, oru: makeOru, sera: makeSera, kael: makeKael };

export function animateHero(H, t, move, dt, dead, blink, lean = 0) {
  const p = H.parts;
  const run = Math.min(1, move);
  H.phase += dt * (3.5 + 14.5 * run); // a quicker stride at speed: the feet keep up with the ground
  const sw = Math.sin(H.phase) * 0.75 * run;
  p.legL.rotation.x = sw;
  p.legR.rotation.x = -sw;
  p.armL.rotation.x = -sw * 0.8;
  p.armR.rotation.x = sw * 0.8;
  p.armL.rotation.z = -0.12;
  p.armR.rotation.z = 0.12;
  p.body.position.y = Math.abs(Math.cos(H.phase)) * 0.06 * run + Math.sin(t * 2) * 0.02 * (1 - run);
  p.body.rotation.x = run * 0.16;
  p.body.rotation.z = lean;
  p.crystal.position.set(Math.cos(t * 2.2) * 0.55, 1.75 + Math.sin(t * 3) * 0.1, Math.sin(t * 2.2) * 0.4);
  p.crystal.rotation.y = t * 3;
  p.halo.rotation.z = t * 1.5;
  const rs = 1 + Math.sin(t * 4) * 0.06;
  p.ring.scale.set(rs, 1, rs);
  if (p.cape) p.cape.rotation.x = 0.12 + run * 0.55 + Math.sin(t * 6) * 0.06 * (0.3 + run);
  // costume pieces: wings breathe (and sweep back when running), crowns and orbits turn
  if (p.wings) {
    const f = 0.35 + Math.sin(t * 3.2) * 0.16 - run * 0.25;
    p.wings[0].rotation.y = f;
    p.wings[1].rotation.y = -f;
  }
  if (p.crown) p.crown.rotation.y = t * 0.8;
  if (p.orbit) p.orbit.rotation.y = t * 1.7;
  if (dead) {
    H.fall = Math.min(1, H.fall + dt * 1.6);
    p.body.rotation.x = -H.fall * 1.45;
    p.body.position.y = 0.1 * H.fall;
    p.crystal.position.y = 1.75 - H.fall * 1.4;
    p.ring.material.opacity = 0.65 * (1 - H.fall);
  }
  H.group.visible = !blink || Math.floor(t * 28) % 2 === 0;
}

// ---------------------------------------------------------------------------
// Boss, spire, beacon
// ---------------------------------------------------------------------------
// Draco Warlord: a towering reptilian in machined armour (chest plate, pauldrons, horned crown,
// belt) with a war-hammer. The burning rune heart is the accent: it shows through a hole in the
// chest plate, and at half health the armour flies off and the heart blazes in the open.
const WAR = { armour: 0x55476b, trim: 0xc9a24e, bone: 0xe6dcc0, steel: 0x3a3f46, rune: 0xff4a1a };
export function makeWarlord() {
  const group = new THREE.Group();
  const inner = new THREE.Group();
  group.add(inner);
  const g = bruteGeo(true);
  const bodyMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, metalness: 0 });
  const body = new THREE.Mesh(g.body, bodyMat);
  body.scale.setScalar(2.3);
  inner.add(body);
  outline(body, 0.025);
  const gl = new THREE.Mesh(g.glow, new THREE.MeshBasicMaterial({ vertexColors: true }));
  gl.scale.setScalar(2.3);
  inner.add(gl);
  const armourMat = pbr({ vertexColors: true, roughness: 0.5, metalness: 0.2 });
  const mk = (geo, x, y, z, ink = 0.04) => {
    const m = new THREE.Mesh(geo, armourMat);
    m.position.set(x, y, z);
    inner.add(m);
    outline(m, ink);
    return m;
  };

  // the rune heart (the accent) sits behind a round hole in the chest plate
  const runeMat = new THREE.MeshBasicMaterial({ color: glow(WAR.rune, 3) });
  const heart = new THREE.Group();
  heart.position.set(0, 3.45, 0.95);
  heart.rotation.x = 0.2;
  inner.add(heart);
  heart.add(new THREE.Mesh(G.sphere(0.3, 16, 12), runeMat));
  const rune = new THREE.Mesh(G.torus(0.42, 0.06, 6, 28), runeMat);
  heart.add(rune);

  // chest plate: a beveled shield with a hole for the heart
  const sh = new THREE.Shape();
  [[-0.95, 0.75], [0.95, 0.75], [0.82, -0.35], [0, -0.85], [-0.82, -0.35]].forEach(([x, y], i) => (i ? sh.lineTo(x, y) : sh.moveTo(x, y)));
  sh.closePath();
  const hole = new THREE.Path();
  hole.absarc(0, 0.02, 0.3, 0, TAU, true);
  sh.holes.push(hole);
  const chestGeo = new THREE.ExtrudeGeometry(sh, { depth: 0.2, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.06, bevelSegments: 2, curveSegments: 16 });
  const chest = mk(mergeParts([
    part(chestGeo, WAR.armour, [0, 0, 0]),
    part(G.torus(0.36, 0.05, 6, 28), WAR.trim, [0, 0.02, 0.27]),
  ]), 0, 3.45, 0.82);
  chest.rotation.x = 0.2;

  // pauldrons: turned shells with bone spikes
  const pauldron = (sx) => mergeParts([
    part(lathe([[0, 0.55], [0.35, 0.5], [0.6, 0.3], [0.72, 0], [0.74, -0.16], [0.6, -0.22]], 20), WAR.armour, [0, 0, 0]),
    part(lathe([[0.74, -0.1], [0.78, -0.12], [0.78, -0.2], [0.74, -0.22]], 20), WAR.trim, [0, 0, 0]),
    part(G.cone(0.1, 0.55, 5), WAR.bone, [sx * 0.25, 0.62, 0], [0, 0, -sx * 0.5]),
    part(G.cone(0.08, 0.4, 5), WAR.bone, [sx * 0.5, 0.42, -0.2], [-0.3, 0, -sx * 0.9]),
  ]);
  const pauldrons = [-1, 1].map((sx) => {
    const p = mk(pauldron(sx), sx * 1.65, 3.95, 0.1);
    p.rotation.z = -sx * 0.35;
    return p;
  });

  // a horned crown band round the head
  const crown = mk(mergeParts([
    part(lathe([[0.6, 0], [0.66, 0.04], [0.66, 0.2], [0.58, 0.26], [0.56, 0.02]], 24), WAR.trim, [0, 0, 0], [0, 0, 0], [1, 1, 1.15]),
    ...[-0.5, -0.25, 0, 0.25, 0.5].map((x) => part(G.cone(0.09, 0.75 - Math.abs(x) * 0.5, 5), WAR.trim, [x, 0.5 - Math.abs(x) * 0.25, 0.45 - Math.abs(x) * 0.35], [-0.25, 0, -x * 0.6])),
  ]), 0, 5.1, 0.5, 0.03);

  // a belt of plates
  const belt = mk(mergeParts([
    part(lathe([[1.28, -0.2], [1.34, -0.14], [1.34, 0.14], [1.28, 0.2], [1.2, 0], [1.28, -0.2]], 28), WAR.steel, [0, 0, 0], [0, 0, 0], [1, 1, 0.85]),
    part(new THREE.BoxGeometry(0.5, 0.42, 0.12), WAR.trim, [0, 0, 1.14]),
  ]), 0, 2.55, 0.05, 0.03);

  // the war-hammer: turned shaft, a heavy head with bone spikes (stays in hand)
  const hammer = new THREE.Group();
  hammer.position.set(2.05, 2.45, 0.7);
  hammer.rotation.set(2.2, 0, -0.25);
  inner.add(hammer);
  const hm = new THREE.Mesh(mergeParts([
    part(lathe([[0, -1.6], [0.1, -1.6], [0.1, 1.3], [0.15, 1.38], [0.15, 1.5], [0, 1.55]], 10), WAR.steel, [0, 0, 0]),
    part(new THREE.BoxGeometry(0.95, 0.5, 0.5), WAR.armour, [0, 1.7, 0]),
    part(new THREE.BoxGeometry(1.05, 0.12, 0.56), WAR.trim, [0, 1.7, 0]),
    part(G.cone(0.12, 0.45, 5), WAR.bone, [0.62, 1.7, 0], [0, 0, -Math.PI / 2]),
    part(G.cone(0.12, 0.45, 5), WAR.bone, [-0.62, 1.7, 0], [0, 0, Math.PI / 2]),
  ]), armourMat);
  hammer.add(hm);
  outline(hm, 0.035);

  const aura = new THREE.Mesh(
    new THREE.RingGeometry(2.2, 2.6, 48).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: glow(WAR.rune, 1.8), transparent: true, opacity: 0.7, blending: THREE.AdditiveBlending, depthWrite: false })
  );
  aura.position.y = 0.06;
  group.add(aura);

  const armour = [
    piece(chest, [0, 3, 6], [2.2, 0.4, 0.6]),
    piece(pauldrons[0], [-5, 4, 0.5], [0.4, 0.8, 2]),
    piece(pauldrons[1], [5, 4, 0.5], [0.4, -0.8, -2]),
    piece(crown, [0.5, 7, -1], [-1.5, 2, 0.5]),
    piece(belt, [0, 0.5, 3], [0.8, 0, 0.3]),
  ];
  let brokeAt = -1;
  const update = (B, t) => {
    const f = B.flash > 0 ? 0.25 : 0;
    bodyMat.emissive.setRGB(f, f * 0.5, f * 0.5);
    armourMat.emissive.setRGB(f * 0.6, f * 0.4, f * 0.4);
    const k = B.broken ? 1 : 0;
    runeMat.color.set(WAR.rune).multiplyScalar(2.2 + Math.sin(t * 6) * 1 + k * 1.5);
    rune.rotation.z = t * 2;
    heart.scale.setScalar(1 + k * (0.35 + Math.sin(t * 9) * 0.08));
    const walk = B.act ? 0 : Math.sin(B.t * 4);
    inner.rotation.z = walk * 0.05;
    inner.rotation.x = B.act && B.act.type === 'charge' ? (B.act.t < 0.8 ? -0.15 : 0.35) : 0.05;
    hammer.rotation.x = 2.2 + (B.act && B.act.type === 'slam' ? -1.2 * Math.max(0, Math.sin(Math.min(1, B.act.t / 0.6) * Math.PI)) : 0);
    aura.scale.setScalar(1 + Math.sin(t * 3) * 0.06);
    aura.material.opacity = 0.5 + (B.act && B.act.type === 'slam' ? 0.4 : 0) + k * 0.2;
    if (B.broken) {
      if (brokeAt < 0) brokeAt = B.t;
      flyAway(armour, B.t - brokeAt);
    }
  };
  return { group, inner, update, armoured: true };
}

export function chestGeo() {
  return mergeParts([
    part(G.box(0.7, 0.42, 0.48), new THREE.Color(0xb8862e).multiplyScalar(1.3), [0, 0.21, 0]),
    part(G.cyl(0.24, 0.24, 0.7, 10, 1), new THREE.Color(0xd9a640).multiplyScalar(1.4), [0, 0.42, 0], [0, 0, Math.PI / 2], [1, 1, 1]),
    part(G.box(0.74, 0.07, 0.52), glow(0xffd27a, 2.6), [0, 0.42, 0]),
    part(G.box(0.12, 0.16, 0.06), glow(0xfff2c0, 3), [0, 0.36, 0.26]),
    part(G.box(0.08, 0.46, 0.5), glow(0xffd27a, 2), [-0.33, 0.24, 0]),
    part(G.box(0.08, 0.46, 0.5), glow(0xffd27a, 2), [0.33, 0.24, 0]),
  ]);
}

export function makeSpire() {
  const group = new THREE.Group();
  mesh(G.cyl(0.32, 0.42, 0.28, 6), new THREE.MeshStandardMaterial({ color: 0xe0b85c, roughness: 0.3, metalness: 0.55 }), 0, 0.14, 0, group);
  const crystal = mesh(G.oct(0.26), new THREE.MeshBasicMaterial({ color: glow(0xb48cff, 3) }), 0, 1.0, 0, group);
  crystal.scale.set(1, 2.2, 1);
  const ring = mesh(G.torus(0.42, 0.02, 4, 24), new THREE.MeshBasicMaterial({ color: glow(0xb48cff, 2) }), 0, 0.5, 0, group);
  ring.rotation.x = Math.PI / 2;
  return { group, crystal, ring };
}

export function makeBeacon() {
  const group = new THREE.Group();
  const stone = new THREE.MeshLambertMaterial({ color: 0x9fb2c2 });
  mesh(G.cyl(2.2, 2.5, 0.35, 8), stone, 0, 0.17, 0, group);
  const ob = mesh(G.cyl(0.42, 0.75, 4.2, 4), stone, 0, 2.4, 0, group);
  ob.rotation.y = Math.PI / 4;
  const capMat = new THREE.MeshBasicMaterial({ color: glow(0x8ff0ff, 2) });
  const cap = mesh(G.cone(0.6, 0.8, 4), capMat, 0, 4.9, 0, group);
  cap.rotation.y = Math.PI / 4;
  const coreMat = new THREE.MeshBasicMaterial({ color: glow(0x8ff0ff, 2.5) });
  const ring1 = mesh(G.torus(1.1, 0.05, 4, 40), coreMat, 0, 2.4, 0, group);
  const ring2 = mesh(G.torus(1.4, 0.04, 4, 40), coreMat, 0, 2.4, 0, group);
  return { group, capMat, coreMat, ring1, ring2 };
}

// ---------------------------------------------------------------------------
// Arena: ground, light wall, sacred-geometry sigil, sky and themed decor.
// ---------------------------------------------------------------------------
export function buildArena(scene, th, R, avoid = []) {
  const animated = [];
  const size = R * 2 + 110;
  const geo = new THREE.PlaneGeometry(size, size, 120, 120);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;
  const cols = new Float32Array(pos.count * 3);
  const c1 = new THREE.Color(th.ground[0]), c2 = new THREE.Color(th.ground[1]), c = new THREE.Color();
  const dusk = new THREE.Color(th.fog);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i);
    const n = fbm(x * 0.05 + 100, z * 0.05 + 100, 4);
    const fine = fbm(x * 0.35 + 7, z * 0.35 + 3, 2);
    const ripple = Math.sin(x * 0.9 + z * 0.35 + n * 6) * 0.5 + 0.5;
    const r = Math.hypot(x, z);
    c.copy(c1).lerp(c2, clamp(n * 1.9 - 0.45 + (fine - 0.5) * 0.5 + ripple * 0.12, 0, 1));
    c.multiplyScalar(0.95 + fine * 0.3);
    if (r > R) {
      const k = clamp((r - R - 2) / 14, 0, 1);
      pos.setY(i, Math.pow(fbm(x * 0.03, z * 0.03, 3), 1.6) * 9 * k);
      // beyond the wall: the colour drains toward the dusk and the light falls away
      const o = clamp((r - R) / 5, 0, 1);
      c.lerp(dusk, 0.55 * o).multiplyScalar(1 - 0.45 * o - 0.2 * k);
    }
    cols[i * 3] = c.r;
    cols[i * 3 + 1] = c.g;
    cols[i * 3 + 2] = c.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  geo.computeVertexNormals();
  // fine surface detail: a tiling texture painted once at load (no per-frame cost)
  const detail = groundDetail(th.decor);
  detail.repeat.set(size / 8, size / 8);
  // the same texture drives a bump map, so ripples/cracks/tiles catch the light
  const ground = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true, map: detail, bumpMap: detail, bumpScale: 3 }));
  scene.add(ground);
  const casters = [];
  const before = new Set(scene.children);

  // light wall around the arena
  const wallMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    uniforms: { uTime: { value: 0 }, uColor: { value: new THREE.Color(th.accent) } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'uniform float uTime; uniform vec3 uColor; varying vec2 vUv; void main(){ float a = pow(1.0 - vUv.y, 2.2) * 0.5; a *= 0.55 + 0.45 * sin(vUv.x * 260.0 + uTime * 2.0); gl_FragColor = vec4(uColor * 1.8, a); }',
  });
  const wall = new THREE.Mesh(new THREE.CylinderGeometry(R, R, 3.2, 160, 1, true), wallMat);
  wall.position.y = 1.6;
  scene.add(wall);
  const base = new THREE.Mesh(G.torus(R, 0.07, 4, 160), new THREE.MeshBasicMaterial({ color: glow(th.accent, 3) }));
  base.rotation.x = Math.PI / 2;
  base.position.y = 0.06;
  scene.add(base);
  animated.push((dt, t) => (wallMat.uniforms.uTime.value = t));

  // beyond the wall: a slow mist lies over the land outside (the hilltops rise through it),
  // so the arena reads as a lit place in a darker world
  const mistC = new THREE.Color(th.fog).lerp(new THREE.Color(th.accent), 0.18).multiplyScalar(1.6);
  const mistMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, fog: false,
    uniforms: { uTime: { value: 0 }, uC: { value: mistC }, uR: { value: R } },
    vertexShader: 'varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `uniform float uTime; uniform vec3 uC; uniform float uR; varying vec3 vW;
      float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(h(i), h(i + vec2(1.0, 0.0)), f.x), mix(h(i + vec2(0.0, 1.0)), h(i + vec2(1.0, 1.0)), f.x), f.y); }
      float fbm(vec2 p){ float v = 0.0, a = 0.5; for (int i = 0; i < 4; i++){ v += a * n2(p); p *= 2.03; a *= 0.5; } return v; }
      void main(){
        float r = length(vW.xz);
        float edge = smoothstep(uR + 0.4, uR + 7.0, r);
        vec2 q = vW.xz * 0.055;
        float m = fbm(q + vec2(uTime * 0.035, -uTime * 0.025) + fbm(q * 1.7 - uTime * 0.02));
        float a = edge * (0.6 + 0.35 * smoothstep(0.25, 0.8, m));
        gl_FragColor = vec4(uC * (0.75 + 0.55 * m), a);
      }`,
  });
  const mist = new THREE.Mesh(new THREE.RingGeometry(R + 0.2, R + 120, 160, 8).rotateX(-Math.PI / 2), mistMat);
  mist.position.y = 2.4;
  mist.renderOrder = 1;
  scene.add(mist);
  animated.push((dt, t) => (mistMat.uniforms.uTime.value = t));

  // sacred-geometry sigil: a soft glowing decal painted once
  const sigMat = new THREE.MeshBasicMaterial({
    map: sigilTexture(), color: glow(th.accent, 1.4), transparent: true, opacity: 0.55,
    blending: THREE.AdditiveBlending, depthWrite: false,
  });
  const sigil = new THREE.Mesh(new THREE.PlaneGeometry(14, 14).rotateX(-Math.PI / 2), sigMat);
  sigil.position.y = 0.05;
  scene.add(sigil);
  animated.push((dt, t) => {
    sigMat.opacity = 0.42 + Math.sin(t * 1.2) * 0.12;
    sigil.rotation.y = t * 0.03;
  });

  // floating dust / light motes around the player
  const MN = 160, mp = new Float32Array(MN * 3);
  for (let i = 0; i < MN; i++) {
    mp[i * 3] = rand(-18, 18);
    mp[i * 3 + 1] = rand(0.3, 6);
    mp[i * 3 + 2] = rand(-18, 18);
  }
  const mg = new THREE.BufferGeometry();
  mg.setAttribute('position', new THREE.BufferAttribute(mp, 3));
  const motes = new THREE.Points(mg, new THREE.PointsMaterial({
    color: glow(th.accent, 1.2), size: 0.12, transparent: true, opacity: 0.7,
    blending: THREE.AdditiveBlending, depthWrite: false,
  }));
  motes.frustumCulled = false;
  scene.add(motes);
  animated.push((dt, t, px = 0, pz = 0) => {
    motes.position.set(px, Math.sin(t * 0.5) * 0.3, pz);
    motes.rotation.y = t * 0.05;
  });

  // stars
  const sp = [];
  for (let i = 0; i < 900; i++) {
    const a = Math.random() * TAU, e = Math.random() * 1.3 + 0.1;
    sp.push(Math.cos(a) * Math.cos(e) * 170, Math.sin(e) * 170, Math.sin(a) * Math.cos(e) * 170);
  }
  const sg = new THREE.BufferGeometry();
  sg.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3));
  scene.add(new THREE.Points(sg, new THREE.PointsMaterial({ color: 0xffffff, size: 1.6, sizeAttenuation: false, fog: false })));

  const obstacles = [];
  if (th.decor === 'giza') decorGiza(scene, R, obstacles, avoid);
  if (th.decor === 'ice') animated.push(decorIce(scene, R, obstacles, avoid));
  if (th.decor === 'atlantis') animated.push(decorAtlantis(scene, R, obstacles, avoid));
  if (th.decor === 'sun' || th.decor === 'moon') {
    const f = decorLuminary(th.decor, scene, R, obstacles, avoid, { freeSpot, placeProp });
    if (f) animated.push(f);
  }
  if (th.decor === 'cydonia' || th.decor === 'olympus' || th.decor === 'canyon') {
    const f = decorMars(th.decor, scene, R, obstacles, avoid, { freeSpot, placeProp });
    if (f) animated.push(f);
  }
  // solid decor (pyramids, blocks, columns, ice) casts shadows
  for (const o of scene.children) {
    if (!before.has(o) && o.isMesh && o.material && !o.material.transparent && !o.material.isMeshBasicMaterial) casters.push(o);
  }
  return { ground, casters, obstacles, update: (dt, t, px, pz) => animated.forEach((f) => f(dt, t, px, pz)) };
}

function pyramid(scene, x, z, s, mat, capColor) {
  const m = new THREE.Mesh(G.cone(s, s * 0.95, 4), mat);
  m.rotation.y = Math.PI / 4;
  m.position.set(x, s * 0.475 - 0.2, z);
  scene.add(m);
  const cap = new THREE.Mesh(G.cone(s * 0.08, s * 0.076, 4), new THREE.MeshBasicMaterial({ color: glow(capColor, 3) }));
  cap.rotation.y = Math.PI / 4;
  cap.position.set(x, s * 0.95 - 0.2 - s * 0.034, z);
  scene.add(cap);
}

// ---- solid props inside the arena (they collide) ----------------------------
// find a free spot: away from the centre, portals, other props and the wall
function freeSpot(R, obs, avoid, minR, rad) {
  for (let tries = 0; tries < 60; tries++) {
    const a = Math.random() * TAU, r = rand(minR, R - 4);
    const x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (obs.some((o) => Math.hypot(o.x - x, o.z - z) < o.r + rad + 2.5)) continue;
    if (avoid.some(([ax, az]) => Math.hypot(ax - x, az - z) < rad + 4)) continue;
    return [x, z];
  }
  return null;
}
function placeProp(scene, obs, geo, glowGeo, mat, glowMat, x, z, rot, rad) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = rot;
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = true;
  m.receiveShadow = true;
  g.add(m);
  if (glowGeo) g.add(new THREE.Mesh(glowGeo, glowMat));
  scene.add(g);
  obs.push({ x, z, r: rad });
  return m;
}
const SAND = [0xd8b780, 0xc4a06a, 0xe6cc98, 0xb99462];
const sandC = () => SAND[Math.floor(Math.random() * SAND.length)];

function ruinColumn() {
  const parts = [part(G.box(1.5, 0.35, 1.5), 0xb99462, [0, 0.17, 0]), part(G.box(1.25, 0.2, 1.25), 0xc9a873, [0, 0.45, 0])];
  const n = 1 + Math.floor(Math.random() * 3);
  for (let i = 0; i < n; i++) {
    parts.push(part(G.cyl(0.48, 0.52, 0.72, 12), sandC(), [rand(-0.04, 0.04), 0.9 + i * 0.73, rand(-0.04, 0.04)], [0, rand(0, 1), 0]));
    parts.push(part(G.torus(0.5, 0.04, 4, 16), 0x9c7a4a, [0, 0.55 + i * 0.73, 0], [Math.PI / 2, 0, 0]));
  }
  // broken top and a fallen capital
  parts.push(part(G.cyl(0.46, 0.5, 0.3, 10), sandC(), [0.06, 0.62 + n * 0.73, 0], [0.12, 0, 0.25]));
  parts.push(part(G.box(1.1, 0.38, 1.1), 0xd2b07a, [1.35, 0.19, 0.5], [0.15, 0.6, 0.18]));
  return { geo: mergeParts(parts), glow: null, r: 0.85 };
}
function ruinBlocks() {
  const parts = [];
  const n = 2 + Math.floor(Math.random() * 3);
  for (let i = 0; i < n; i++) {
    const w = rand(1.1, 1.7), h = rand(0.6, 1.0), d = rand(0.9, 1.3);
    const x = (i - n / 2) * 0.9 + rand(-0.2, 0.2), stack = i === 1 && Math.random() < 0.6;
    const y = stack ? 0.95 + h / 2 : h / 2;
    parts.push(part(G.box(w, h, d), sandC(), [stack ? x - 0.9 : x, y, rand(-0.3, 0.3)], [rand(-0.06, 0.06), rand(-0.4, 0.4), rand(-0.08, 0.08)]));
    parts.push(part(G.box(w * 1.02, 0.08, d * 1.02), 0x9c7a4a, [stack ? x - 0.9 : x, y + h * 0.18, 0], [0, 0, 0]));
  }
  const glowGeo = mergeParts([part(G.box(0.5, 0.06, 0.02), glow(0x6fe7ff, 2), [0, 0.45, 0.62])]);
  return { geo: mergeParts(parts), glow: glowGeo, r: 1.5 };
}
function ruinObelisk() {
  const parts = [
    part(G.box(1.4, 0.4, 1.4), 0xb99462, [0, 0.2, 0]),
    part(G.box(1.05, 0.3, 1.05), 0xc9a873, [0, 0.55, 0]),
    part(G.cyl(0.3, 0.5, 4.4, 4), 0xd8b780, [0, 2.9, 0], [0, Math.PI / 4, 0]),
  ];
  const glowParts = [part(G.cone(0.34, 0.55, 4), glow(0xffd27a, 2.6), [0, 5.35, 0], [0, Math.PI / 4, 0])];
  for (let i = 0; i < 5; i++) glowParts.push(part(G.box(0.18, 0.12, 0.02), glow(0x6fe7ff, 2.2), [0, 1.6 + i * 0.6, 0.4 - i * 0.025]));
  return { geo: mergeParts(parts), glow: mergeParts(glowParts), r: 0.8 };
}

function decorGiza(scene, R, obs, avoid) {
  const sand = new THREE.MeshLambertMaterial({ color: 0xc2a06a });
  pyramid(scene, -30, -42, 14, sand, 0xffd27a);
  pyramid(scene, -4, -52, 19, sand, 0xffd27a);
  pyramid(scene, 24, -44, 11, sand, 0xffd27a);
  pyramid(scene, 46, 6, 9, sand, 0xffd27a);
  pyramid(scene, -48, 12, 10, sand, 0xffd27a);
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, flatShading: true });
  const gmat = new THREE.MeshBasicMaterial({ vertexColors: true });
  const kinds = [ruinColumn, ruinColumn, ruinColumn, ruinBlocks, ruinBlocks, ruinBlocks, ruinObelisk, ruinObelisk, ruinColumn, ruinBlocks];
  for (const make of kinds) {
    const p = make();
    const spot = freeSpot(R, obs, avoid, 9, p.r);
    if (spot) placeProp(scene, obs, p.geo, p.glow, mat, gmat, spot[0], spot[1], rand(0, TAU), p.r);
  }
  const moon = new THREE.Mesh(G.sphere(7, 24, 16), new THREE.MeshBasicMaterial({ color: 0xe9eeff, fog: false }));
  moon.position.set(-50, 55, -150);
  scene.add(moon);
}

function iceCluster() {
  const parts = [];
  const cols = [0xeaf8ff, 0xbfe6ff, 0x9fd4f5, 0x7fc0e8];
  const n = 4 + Math.floor(Math.random() * 3);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU + rand(-0.3, 0.3), off = i === 0 ? 0 : rand(0.4, 0.9);
    const h = i === 0 ? rand(2.4, 3.4) : rand(1.0, 2.2);
    parts.push(part(G.oct(0.45), cols[i % cols.length], [Math.cos(a) * off, h * 0.42, Math.sin(a) * off], [Math.cos(a) * 0.35 * (i ? 1 : 0), rand(0, 1), Math.sin(a) * 0.35 * (i ? 1 : 0)], [1, h, 1]));
  }
  const glowGeo = mergeParts([part(G.oct(0.16), glow(0x8ff0ff, 2.4), [0, 1.0, 0], [0, 0, 0], [1, 2.4, 1])]);
  return { geo: mergeParts(parts), glow: glowGeo, r: 1.2 };
}

function decorIce(scene, R, obs, avoid) {
  const ice = new THREE.MeshLambertMaterial({ color: 0xbfe6ff, emissive: 0x16344a });
  const imat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.18, metalness: 0.1, flatShading: true, emissive: 0x0d2a40 });
  const gmat = new THREE.MeshBasicMaterial({ vertexColors: true });
  for (let i = 0; i < 9; i++) {
    const p = iceCluster();
    const spot = freeSpot(R, obs, avoid, 8, p.r);
    if (spot) placeProp(scene, obs, p.geo, p.glow, imat, gmat, spot[0], spot[1], rand(0, TAU), p.r);
  }
  for (let i = 0; i < 70; i++) {
    const a = Math.random() * TAU, r = rand(R + 3, R + 45);
    const h = rand(2, 9);
    const s = new THREE.Mesh(G.oct(1), ice);
    s.scale.set(rand(0.6, 1.4), h, rand(0.6, 1.4));
    s.position.set(Math.cos(a) * r, h * 0.4, Math.sin(a) * r);
    s.rotation.set(rand(-0.3, 0.3), Math.random() * 3, rand(-0.3, 0.3));
    scene.add(s);
  }
  // snowfall around the player
  const N = 500, arr = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) {
    arr[i * 3] = rand(-30, 30);
    arr[i * 3 + 1] = rand(0, 22);
    arr[i * 3 + 2] = rand(-30, 30);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(arr, 3));
  const pts = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xffffff, size: 0.18, transparent: true, opacity: 0.8 }));
  pts.frustumCulled = false;
  scene.add(pts);
  return (dt, t, px = 0, pz = 0) => {
    for (let i = 0; i < N; i++) {
      arr[i * 3 + 1] -= dt * 2.2;
      arr[i * 3] += Math.sin(t + i) * dt * 0.6;
      if (arr[i * 3 + 1] < 0) arr[i * 3 + 1] = 22;
    }
    pts.position.set(px, 0, pz);
    g.attributes.position.needsUpdate = true;
  };
}

function marbleColumn(h) {
  const parts = [
    part(G.box(1.5, 0.3, 1.5), 0xb8d2ca, [0, 0.15, 0]),
    part(G.cyl(0.5, 0.58, h, 14), 0xd6ebe4, [0, 0.3 + h / 2, 0]),
  ];
  for (let i = 0; i < 4; i++) parts.push(part(G.torus(0.53, 0.035, 4, 18), 0x9fc4b8, [0, 0.5 + (i * h) / 4, 0], [Math.PI / 2, 0, 0]));
  if (h > 3) parts.push(part(G.box(1.3, 0.3, 1.3), 0xc6ded6, [0, 0.45 + h, 0]));
  else parts.push(part(G.cyl(0.5, 0.5, 0.25, 10), 0xc6ded6, [0.05, 0.4 + h, 0], [0.2, 0, 0.3]));
  const glowGeo = mergeParts([part(G.torus(0.6, 0.03, 4, 24), glow(0x5fffd8, 2), [0, 0.35, 0], [Math.PI / 2, 0, 0])]);
  return { geo: mergeParts(parts), glow: glowGeo, r: 0.8 };
}

function decorAtlantis(scene, R, obs, avoid) {
  const marble = new THREE.MeshLambertMaterial({ color: 0xcfe3dc });
  const mmat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, flatShading: true });
  const gmat = new THREE.MeshBasicMaterial({ vertexColors: true });
  // a ring of temple columns, with gaps you can use for cover
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU + 0.13;
    const r = 22;
    const x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (avoid.some(([ax, az]) => Math.hypot(ax - x, az - z) < 4)) continue;
    const p = marbleColumn(i % 3 === 0 ? rand(1.2, 2.4) : rand(4, 5.5));
    placeProp(scene, obs, p.geo, p.glow, mmat, gmat, x, z, rand(0, TAU), p.r);
  }
  for (let i = 0; i < 26; i++) {
    const a = Math.random() * TAU, r = rand(R + 4, R + 40);
    const h = rand(3, 12);
    const col = new THREE.Mesh(G.cyl(0.9, 1.1, h, 10), marble);
    col.position.set(Math.cos(a) * r, h / 2 - 0.5, Math.sin(a) * r);
    col.rotation.z = rand(-0.25, 0.25);
    scene.add(col);
  }
  const cry = new THREE.MeshBasicMaterial({ color: glow(0x5fffd8, 2.2) });
  for (let i = 0; i < 22; i++) {
    const a = Math.random() * TAU, r = rand(R * 0.45, R - 4);
    const s = new THREE.Mesh(G.oct(0.35), cry);
    s.scale.set(1, rand(1.6, 3), 1);
    s.position.set(Math.cos(a) * r, 0.5, Math.sin(a) * r);
    scene.add(s);
  }
  const N = 260, arr = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) {
    arr[i * 3] = rand(-R, R);
    arr[i * 3 + 1] = rand(0, 18);
    arr[i * 3 + 2] = rand(-R, R);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(arr, 3));
  const pts = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xaefff0, size: 0.22, transparent: true, opacity: 0.6 }));
  pts.frustumCulled = false;
  scene.add(pts);
  return (dt, t) => {
    for (let i = 0; i < N; i++) {
      arr[i * 3 + 1] += dt * (1 + (i % 5) * 0.3);
      arr[i * 3] += Math.sin(t * 2 + i) * dt * 0.3;
      if (arr[i * 3 + 1] > 18) arr[i * 3 + 1] = 0;
    }
    g.attributes.position.needsUpdate = true;
  };
}
