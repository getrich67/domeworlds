// COPIED from Sealwatch src/sculpt.js by tools/port-sw.mjs: do not edit here (edit Sealwatch's, or the patch in port-sw.mjs).
// Sculpting in code: a geometry shaped point by point, its normals smoothed across seams, each point painted.
// Used by the creatures that are drawn closer to life (the Grey, the Draco).
import * as THREE from 'three';

export const part = () => ({ sk: [], ar: [], gl: [] });
export const ss = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export function knot(xs, ys, x) { if (x <= xs[0]) return ys[0]; for (let i = 1; i < xs.length; i++) if (x <= xs[i]) { let t = (x - xs[i - 1]) / (xs[i] - xs[i - 1]); t = t * t * (3 - 2 * t); return ys[i - 1] + (ys[i] - ys[i - 1]) * t; } return ys[ys.length - 1]; }
const _u = new THREE.Vector3(), _v = new THREE.Vector3(), _c = new THREE.Color(), _d = new THREE.Color();
export const tint = (out, a, b, t) => out.set(a).lerp(_d.set(b), Math.max(0, Math.min(1, t)));

// shape a geometry point by point, smooth its normals across seams, paint each point: ready to fuse
export function sculpt(geo, shape, paint) { return runSteps(sculptSteps(geo, shape, paint)); }
// run a building generator to its end at once (the same work done in small steps: see sculptSteps, herokit's *Steps)
export function runSteps(gen) { let r; do r = gen.next(); while (!r.done); return r.value; }
// the same as sculpt, pausing (yield) every few hundred points, so a big piece can be built a little at a time between
// frames (the remade heroes are built on the menu without a stutter, 2026-12-05)
export function* sculptSteps(geo, shape, paint, every = 500) {
  const p = geo.attributes.position, n = p.count, col = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    _u.fromBufferAttribute(p, i); _v.copy(_u);
    const k = shape(_v, _u) || 0; p.setXYZ(i, _v.x, _v.y, _v.z);
    paint(_c, _v, _u, k); col[i * 3] = _c.r; col[i * 3 + 1] = _c.g; col[i * 3 + 2] = _c.b;
    if (i % every === every - 1) yield;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  if (geo.attributes.normal) geo.deleteAttribute('normal');
  geo.computeVertexNormals(); yield;
  const nm = geo.attributes.normal, spot = new Map();
  for (let i = 0; i < n; i++) {
    const key = Math.round(p.getX(i) * 2e4) + ',' + Math.round(p.getY(i) * 2e4) + ',' + Math.round(p.getZ(i) * 2e4);
    let a = spot.get(key); if (!a) spot.set(key, (a = [0, 0, 0, []]));
    a[0] += nm.getX(i); a[1] += nm.getY(i); a[2] += nm.getZ(i); a[3].push(i);
    if (i % (every * 4) === every * 4 - 1) yield;
  }
  for (const a of spot.values()) if (a[3].length > 1) { const l = Math.hypot(a[0], a[1], a[2]) || 1; for (const i of a[3]) nm.setXYZ(i, a[0] / l, a[1] / l, a[2] / l); }
  yield;
  const out = geo.index ? geo.toNonIndexed() : geo;
  if (out.attributes.uv) out.deleteAttribute('uv');
  return out;
}
// the same surface seen from inside, a little darker (the lining of a coat, the inside of a helmet)
export function inside(g, dark = 0.55) {
  const out = g.clone();
  for (const name of ['position', 'normal', 'color']) { const a = out.attributes[name].array; for (let i = 0; i < a.length; i += 9) for (let j = 0; j < 3; j++) { const t = a[i + 3 + j]; a[i + 3 + j] = a[i + 6 + j]; a[i + 6 + j] = t; } }
  const nr = out.attributes.normal.array; for (let i = 0; i < nr.length; i++) nr[i] = -nr[i];
  const cl = out.attributes.color.array; for (let i = 0; i < cl.length; i++) cl[i] *= dark;
  return out;
}

// small value noise and scale cells, for mottled hide
function hash(x, y, z) { const n = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return n - Math.floor(n); }
export function noise(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z), xf = x - xi, yf = y - yi, zf = z - zi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf), w = zf * zf * (3 - 2 * zf);
  const L = (a, b, t) => a + (b - a) * t, h = (i, j, k) => hash(xi + i, yi + j, zi + k);
  return L(L(L(h(0, 0, 0), h(1, 0, 0), u), L(h(0, 1, 0), h(1, 1, 0), u), v), L(L(h(0, 0, 1), h(1, 0, 1), u), L(h(0, 1, 1), h(1, 1, 1), u), v), w);
}
// the nearest scale: [its own shade 0..1, how near the edge 0..1]
export function cells(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z); let f1 = 9, f2 = 9, id = 0;
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (let k = -1; k <= 1; k++) {
    const cx = xi + i, cy = yi + j, cz = zi + k, px = cx + hash(cx, cy, cz), py = cy + hash(cy, cz, cx), pz = cz + hash(cz, cx, cy), d = (px - x) ** 2 + (py - y) ** 2 + (pz - z) ** 2;
    if (d < f1) { f2 = f1; f1 = d; id = hash(cx * 1.7, cy * 2.3, cz * 3.1); } else if (d < f2) f2 = d;
  }
  return [id, 1 - ss(0, 0.35, Math.sqrt(f2) - Math.sqrt(f1))];
}
