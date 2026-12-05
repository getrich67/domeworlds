// COPIED from Sealwatch src/art.js by tools/port-sw.mjs: do not edit here (edit Sealwatch's, or the patch in port-sw.mjs).
// The art kit: shapes made in code, painted, and fused into a few meshes. No model or texture files.
import * as THREE from 'three';

export const TAU = Math.PI * 2;
const _a = new THREE.Color(), _b = new THREE.Color();

// the plain shapes
export const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
export const cyl = (rt, rb, h, seg = 8) => new THREE.CylinderGeometry(rt, rb, h, seg);
export const cone = (r, h, seg = 6) => new THREE.ConeGeometry(r, h, seg);
export const ball = (r, w = 8, h = 6) => new THREE.SphereGeometry(r, w, h);
export const cap = (r, len, seg = 8) => new THREE.CapsuleGeometry(r, len, 3, seg);
export const oct = (r) => new THREE.OctahedronGeometry(r, 0);
export const ico = (r, d = 0) => new THREE.IcosahedronGeometry(r, d);
export const ring = (r, t, rs = 5, ts = 16, arc = TAU) => new THREE.TorusGeometry(r, t, rs, ts, arc);
export const lathe = (pts, seg = 10) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg);

// one piece: a shape scaled, turned (x, then y, then z), moved and painted. With two colours it fades from the
// first at its lowest point to the second at its highest
export function P(geo, color, pos = [0, 0, 0], rot = [0, 0, 0], scale = [1, 1, 1], color2 = null) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  if (scale[0] !== 1 || scale[1] !== 1 || scale[2] !== 1) g.scale(scale[0], scale[1], scale[2]);
  if (rot[0]) g.rotateX(rot[0]); if (rot[1]) g.rotateY(rot[1]); if (rot[2]) g.rotateZ(rot[2]);
  g.translate(pos[0], pos[1], pos[2]);
  const p = g.attributes.position, c = new Float32Array(p.count * 3);
  _a.set(color); _b.set(color2 === null ? color : color2);
  let y0 = Infinity, y1 = -Infinity;
  if (color2 !== null) for (let i = 0; i < p.count; i++) { const y = p.getY(i); if (y < y0) y0 = y; if (y > y1) y1 = y; }
  for (let i = 0; i < p.count; i++) {
    const k = color2 === null ? 0 : (p.getY(i) - y0) / (y1 - y0 || 1);
    c[i * 3] = _a.r + (_b.r - _a.r) * k; c[i * 3 + 1] = _a.g + (_b.g - _a.g) * k; c[i * 3 + 2] = _a.b + (_b.b - _a.b) * k;
  }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  return g;
}
// a rounded bar from one point to another (a limb, a strut, a cable)
const _up = new THREE.Vector3(0, 1, 0), _d = new THREE.Vector3(), _q = new THREE.Quaternion(), _e = new THREE.Euler();
export function bar(a, b, r, color, color2 = null, seg = 6) {
  _d.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); const L = _d.length();
  _e.setFromQuaternion(_q.setFromUnitVectors(_up, _d.normalize()), 'ZYX');
  return P(cap(r, Math.max(0.005, L - 2 * r), seg), color, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], [_e.x, _e.y, _e.z], [1, 1, 1], color2);
}
// a limb that narrows from one point to the next (r0 at a, r1 at b), with a round joint at a
export function taper(a, b, r0, r1, color, color2 = null, seg = 10) {
  _d.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); const L = _d.length();
  _e.setFromQuaternion(_q.setFromUnitVectors(_up, _d.normalize()), 'ZYX');
  const rot = [_e.x, _e.y, _e.z];
  return [P(cyl(r1, r0, L, seg), color, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], rot, [1, 1, 1], color2), P(ball(r0, seg, 8), color2 === null ? color : color, a)];
}
// many pieces into one geometry (one draw call)
export function fuse(list) {
  let n = 0; for (const g of list) n += g.attributes.position.count;
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3);
  let at = 0;
  for (const g of list) {
    if (!g.attributes.normal) g.computeVertexNormals();
    pos.set(g.attributes.position.array, at); nor.set(g.attributes.normal.array, at); col.set(g.attributes.color.array, at);
    at += g.attributes.position.count * 3; g.dispose();
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  out.setAttribute('color', new THREE.BufferAttribute(col, 3));
  out.computeBoundingSphere();
  return out;
}
// the same pieces mirrored left to right
export const both = (fn) => [...fn(1), ...fn(-1)];
// a colour brighter than white, for light that should burn through the tone mapping
export const lit = (hex, k = 2.4) => new THREE.Color(hex).multiplyScalar(k);

// the surfaces: faceted and lit, or pure light
export const facet = (o = {}) => new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.62, metalness: 0.18, ...o });
export const smooth = (o = {}) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0.2, ...o });
export const light = (o = {}) => new THREE.MeshBasicMaterial({ vertexColors: true, ...o });

// a soft round dot, for glows, flashes and blob shadows
let _dot = null;
export function dot() {
  if (_dot) return _dot;
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.35, 'rgba(255,255,255,0.5)'); r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r; g.fillRect(0, 0, 64, 64);
  return (_dot = new THREE.CanvasTexture(c));
}
// a four-pointed flash
let _star = null;
export function star() {
  if (_star) return _star;
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d'); g.translate(64, 64);
  const r = g.createRadialGradient(0, 0, 0, 0, 0, 60); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.25, 'rgba(255,255,255,0.6)'); r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r;
  for (let i = 0; i < 4; i++) { g.rotate(Math.PI / 4); g.beginPath(); g.ellipse(0, 0, i % 2 ? 60 : 34, i % 2 ? 7 : 5, 0, 0, TAU); g.fill(); }
  g.beginPath(); g.arc(0, 0, 20, 0, TAU); g.fill();
  return (_star = new THREE.CanvasTexture(c));
}
