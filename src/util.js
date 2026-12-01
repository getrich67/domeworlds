import * as THREE from 'three';

export const TAU = Math.PI * 2;
let _dot = null;
export function softDot() {
  if (_dot) return _dot;
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,255,255,1)');
  gr.addColorStop(0.35, 'rgba(255,255,255,0.75)');
  gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr;
  g.fillRect(0, 0, 64, 64);
  _dot = new THREE.CanvasTexture(c);
  _dot.colorSpace = THREE.SRGBColorSpace;
  return _dot;
}
export function fmtNum(n) {
  n = Math.floor(+n || 0);
  if (n < 1000) return String(n);
  const short = (v, d) => String(Math.floor(v * 10 ** d) / 10 ** d);
  if (n < 1e6) return short(n / 1e3, n < 1e5 ? 1 : 0) + 'K';
  if (n < 1e9) return short(n / 1e6, n < 1e8 ? 1 : 0) + 'M';
  return short(n / 1e9, 1) + 'B';
}
// an exact whole number with thousands marks (12,345): for scores, where every point counts
export const fmtInt = (n) => Math.floor(+n || 0).toLocaleString('en-US');
export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const lerp = (a, b, t) => a + (b - a) * t;
export const rand = (a = 0, b = 1) => a + Math.random() * (b - a);
export const randInt = (a, b) => Math.floor(rand(a, b + 1));
export const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
export const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
// how much to zoom for one wheel event: a mouse notch is about 12%, a trackpad's small steps are small
export const wheelFactor = (e, k = 0.0011) => Math.exp(clamp((e.deltaMode === 1 ? e.deltaY * 33 : e.deltaY) || 0, -240, 240) * k);
export const dist2 = (ax, az, bx, bz) => (ax - bx) * (ax - bx) + (az - bz) * (az - bz);
export const easeOut = (t) => 1 - (1 - t) * (1 - t);
export const easeOutBack = (t) => {
  const c1 = 1.70158, c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
};

export function shuffle(a) {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function weightedPick(obj) {
  let total = 0;
  for (const k in obj) total += obj[k];
  let r = Math.random() * total;
  for (const k in obj) {
    r -= obj[k];
    if (r <= 0) return k;
  }
  return Object.keys(obj)[0];
}

export function angleLerp(a, b, t) {
  const d = ((((b - a + Math.PI) % TAU) + TAU) % TAU) - Math.PI;
  return a + d * t;
}

export function fmtTime(s) {
  s = Math.max(0, Math.ceil(s));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return m + ':' + String(r).padStart(2, '0');
}

// ---- deterministic value noise -------------------------------------------
function hash(x, y) {
  let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}
export function vnoise(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y);
  const xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1);
  return lerp(lerp(a, b, u), lerp(c, d, u), v);
}
export function fbm(x, y, oct = 4) {
  let s = 0, a = 0.5, f = 1;
  for (let i = 0; i < oct; i++) {
    s += a * vnoise(x * f, y * f);
    f *= 2;
    a *= 0.5;
  }
  return s;
}

// ---- geometry helpers -----------------------------------------------------
// A "part" is one primitive with its own colour and transform. mergeParts bakes
// many parts into a single vertex-coloured geometry (one draw call, instancable).
export function glow(hex, k = 3) {
  return new THREE.Color(hex).multiplyScalar(k);
}
export function part(geo, color, pos = [0, 0, 0], rot = [0, 0, 0], scale = [1, 1, 1]) {
  return { geo, color, pos, rot, scale };
}

const _m = new THREE.Matrix4();
const _q = new THREE.Quaternion();
const _e = new THREE.Euler();
const _s = new THREE.Vector3();
const _p = new THREE.Vector3();

export function mergeParts(parts) {
  const positions = [], normals = [], colors = [];
  const c = new THREE.Color();
  for (const p of parts) {
    const g = p.geo.index ? p.geo.toNonIndexed() : p.geo.clone();
    _e.set(p.rot[0], p.rot[1], p.rot[2]);
    _q.setFromEuler(_e);
    _p.set(p.pos[0], p.pos[1], p.pos[2]);
    _s.set(p.scale[0], p.scale[1], p.scale[2]);
    _m.compose(_p, _q, _s);
    g.applyMatrix4(_m);
    const pa = g.attributes.position.array;
    const na = g.attributes.normal.array;
    if (p.color instanceof THREE.Color) c.copy(p.color);
    else c.set(p.color);
    for (let i = 0; i < pa.length; i += 3) {
      positions.push(pa[i], pa[i + 1], pa[i + 2]);
      normals.push(na[i], na[i + 1], na[i + 2]);
      colors.push(c.r, c.g, c.b);
    }
    g.dispose();
    p.geo.dispose();
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  out.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  out.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  out.computeBoundingSphere();
  return out;
}

export function disposeTree(root) {
  root.traverse((o) => {
    if (o.geometry) o.geometry.dispose();
    if (o.material) {
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      for (const m of mats) {
        if (m.map) m.map.dispose();
        m.dispose();
      }
    }
  });
}
