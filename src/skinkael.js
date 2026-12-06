// COPIED from Sealwatch src/kael.js by tools/port-sw.mjs: do not edit here (edit Sealwatch's, or the patch in port-sw.mjs).
// Kael, the Sun Knight, made the new way (2026-12-05; the user: "good, next hero"). The same knight as Domeworlds' (whose
// copy in dw/heroes.js stays): a cuirass of bronze with a sun on the breast and molten seams, gold at the neck and belt,
// plates over the hips, pauldrons of three lames crowned with sun-spikes, a closed helm with a burning visor and a crest of
// sun-blades, a heavy crimson cape and a tabard, the Sun Shield on his left arm, the Dawnspear, a corona behind his head
// and embers rising round him. Now sculpted (a muscled cuirass with its lines cut in, a shaped helm whose visor glows
// softly), and with bones: a heavy tread, the cape and the tabard swinging.
import * as THREE from 'three';
import { skinPalette } from './skinpal.js';
import { P, taper, both, box, cyl, cone, ball, ring, lathe, lit, oct } from './skinart.js';
import { ss, tint, sculpt, noise } from './skinsculpt.js';
import { softDot } from './util.js';
import { mats, kit, fuseAll, stroke, trunk, skinBodySteps, skeleton, runSteps } from './skinherokit.js';

const PI = Math.PI, H = PI / 2, TAU = 2 * PI;
const _e = new THREE.Color();
const K0 = { bronze: 0x8f5a2a, bronzeHi: 0xc08a4a, bronzeDk: 0x5a3416, gold: 0xf5c75a, gold2: 0xb8862e, iron: 0x3a2c22, iron2: 0x1c1410, cloth: 0x9c2a22, clothDk: 0x4a0f0d, ivory: 0xeadcbc, molten: 0xffc890, glow: 0xffb347 };
let K = K0;
// a Domeworlds costume's colours: which of hers (or his) each palette key stands for (port-sw.mjs, from makeKael)
const ROLE = {'obs': 'bronze', 'obsHi': 'bronzeHi', 'gold': 'gold', 'iron': 'iron', 'cloth': 'cloth', 'clothDk': 'clothDk', 'ivory': 'ivory', 'glow': 'glow'};

// the helm (made again: the user found the ball and its bar of light ugly): taller than wide, a faceplate that juts and
// narrows to a pointed chin, a T-shaped opening (a slit for the eyes under an overhanging brow, a slit down for breath),
// cheek guards, a raised crest from the brow over the top. eyeDir: where each eye sits in the slit
const HC = [0, 1.82, 0.01], HR = [0.165, 0.2, 0.18];
const EYE_Y = 0.03, EYE_X = 0.3;
function helm(v, u, full) {
  let x = u.x * HR[0], y = u.y * HR[1], z = u.z * HR[2], k = 0, dent = 0;
  const front = ss(0.15, 0.75, u.z), low = ss(0.05, -0.85, u.y);
  z += 0.03 * front * low + 0.01 * front; x *= 1 - 0.3 * low * ss(0.0, 0.8, u.z); y -= 0.02 * low * front;
  if (full) {
    dent -= 0.016 * (1 - ss(0, 0.06, Math.abs(u.x))) * ss(0.2, 0.55, u.y); // the crest
    dent -= 0.012 * (1 - ss(0, 0.05, Math.abs(u.y - 0.14))) * front * (1 - ss(0.5, 0.75, Math.abs(u.x))); // the brow, over the eyes
    const slit = (1 - ss(0.035, 0.06, Math.abs(u.y - EYE_Y))) * (1 - ss(0.5, 0.62, Math.abs(u.x))) * ss(0.35, 0.6, u.z); // the eye slit
    const breath = (1 - ss(0.04, 0.07, Math.abs(u.x))) * (1 - ss(-0.02, 0.02, u.y)) * ss(-0.62, -0.5, u.y) * ss(0.4, 0.7, u.z); // the slit down
    const open = Math.max(slit, breath); dent += 0.03 * open; k = Math.max(k, open);
    const cg = (1 - ss(0, 0.025, Math.abs(Math.abs(u.x) - 0.6))) * ss(0.08, -0.25, u.y) * ss(-0.1, 0.4, u.z); k = Math.max(k, 0.55 * cg); // cheek guards
    const rim = (1 - ss(0, 0.025, Math.abs(u.y - 0.4))); dent -= 0.005 * rim; // the band of the circlet
  }
  v.set(HC[0] + x - u.x * dent, HC[1] + y - u.y * dent, HC[2] + z - u.z * dent); return k;
}
// how near a point of the helm is to the edge of its T opening (for a gold edge)
function helmEdge(u) {
  const slit = (1 - ss(0.06, 0.085, Math.abs(u.y - EYE_Y))) * (1 - ss(0.62, 0.7, Math.abs(u.x))) * ss(0.35, 0.6, u.z), inS = (1 - ss(0.035, 0.06, Math.abs(u.y - EYE_Y))) * (1 - ss(0.5, 0.62, Math.abs(u.x))) * ss(0.35, 0.6, u.z);
  const br = (1 - ss(0.07, 0.095, Math.abs(u.x))) * (1 - ss(0.0, 0.04, u.y)) * ss(-0.66, -0.55, u.y) * ss(0.4, 0.7, u.z), inB = (1 - ss(0.04, 0.07, Math.abs(u.x))) * (1 - ss(-0.02, 0.02, u.y)) * ss(-0.62, -0.5, u.y) * ss(0.4, 0.7, u.z);
  return Math.max(0, Math.max(slit, br) - Math.max(inS, inB));
}

export function kael(...a) { return runSteps(kaelSteps(...a)); } // (built at once; kaelSteps builds the same in small steps)
export function* kaelSteps(cos = null) {
  K = skinPalette(K0, cos, ROLE);
  const group = new THREE.Group(), body = new THREE.Group(); group.add(body);
  yield;
  const PIECES = [], add = (kt, rule, off = null) => { for (const k in kt) for (const g of kt[k]) PIECES.push({ g, key: k, rule, off }); };
  yield;
  const T = trunk({ wx: [0.21, 0.27, 0.29, 0.3, 0.33, 0.37, 0.385, 0.36, 0.27, 0.15], fz: [0.18, 0.22, 0.23, 0.23, 0.25, 0.29, 0.3, 0.27, 0.2, 0.12], bz: [0.17, 0.2, 0.2, 0.2, 0.22, 0.25, 0.27, 0.25, 0.19, 0.12], y0: 0.84, y1: 1.6 });
  yield;
    const b = kit();
  yield;
  // the relief of the cuirass: a breast, six plates of the belly, a groove down the middle (how raised each point is)
  const relief = (a, h) => { const sa = Math.sin(a), fr = ss(-0.3, 0.3, Math.cos(a)); let abs = 0;
    for (const ah of [0.5, 0.4, 0.3]) abs = Math.max(abs, 0.011 * (1 - ss(0, 0.075, Math.hypot(Math.abs(sa) - 0.11, h - ah))));
    return (0.03 * (1 - ss(0, 0.24, Math.hypot(Math.abs(sa) - 0.34, (h - 0.73) * 1.2))) + abs - 0.006 * (1 - ss(0, 0.03, Math.abs(sa))) * ss(0.25, 0.35, h) * (1 - ss(0.8, 0.88, h))) * fr; };
  // (no undersuit under the cuirass: where the cuirass slopes into the neck it showed through as a dark band)
  b.cl.push(P(ball(0.24, 16, 10), K.iron, [0, 0.88, 0], [0, 0, 0], [1.05, 0.6, 0.85]));
  yield;
  // the cuirass up to the collar: bronze, raised parts brighter, gold rays inlaid from the sun over the breast, gold rims
  b.ar.push(T.shell(0.12, 1.0, 0.012, (c, v, t, a) => {
    const h = 0.12 + t * 0.88, r = relief(a, h), fr = ss(-0.3, 0.3, Math.cos(a));
    tint(c, K.bronzeDk, K.bronze, 0.5 + 0.5 * ss(0.12, 0.85, t)); c.lerp(_e.set(K.bronzeHi), Math.max(0, Math.min(1, r / 0.022)) * 0.75);
    const da = Math.atan2(v.y - 1.3, v.x), dr = Math.hypot(v.x, v.y - 1.3), ray = fr * ss(0.2, 0.23, dr) * (1 - ss(0.33, 0.4, dr)) * Math.pow(Math.max(0, Math.cos(da * 6)), 60);
    c.lerp(_e.set(K.gold), 0.85 * ray); if ((t > 0.9 && t < 0.925) || (t > 0.1 && t < 0.125)) c.lerp(_e.set(K.gold2), 0.6);
    if (t > 0.965 || t < 0.04) c.lerp(_e.set(K.gold), 0.9);
  }, relief));
  yield;
  // (no molten seam under the breast: it ran behind the sun and read as a white bar)
  // a collar of two bronze lames edged in gold, so the cuirass meets the helm
  b.ar.push(P(lathe([[0.175, 1.55], [0.165, 1.59], [0.145, 1.62]], 28), K.bronze, [0, 0, 0], [0, 0, 0], [1, 1, 0.85], K.bronzeHi), P(lathe([[0.145, 1.6], [0.132, 1.64], [0.112, 1.67]], 28), K.bronze, [0, 0, 0], [0, 0, 0], [1, 1, 0.85], K.bronzeHi),
    P(ring(0.172, 0.009, 5, 30), K.gold, [0, 1.552, 0], [H, 0, 0], [1, 1, 0.85]), P(ring(0.142, 0.008, 5, 30), K.gold, [0, 1.603, 0], [H, 0, 0], [1, 1, 0.85]));
  yield;
  // the sun on his breast: a medallion of gold (a rim, a dark field, twelve bevelled rays, an inner ring) round a molten heart
  const sz = T.at(0.605, 0, 0.012 + relief(0, 0.605))[2] + 0.026;
  yield;
  b.ar.push(P(cyl(0.112, 0.112, 0.06, 32), K.iron2, [0, 1.3, sz - 0.02], [H, 0, 0]), P(ring(0.118, 0.013, 6, 36), K.gold, [0, 1.3, sz + 0.008]), P(ring(0.068, 0.009, 5, 28), K.gold, [0, 1.3, sz + 0.012]));
  yield;
  for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU + PI / 12, L = i % 2 ? 0.085 : 0.14; b.ar.push(P(cone(0.026, L, 4), K.gold, [Math.cos(a) * (0.128 + L / 2), 1.3 + Math.sin(a) * (0.128 + L / 2), sz + 0.004], [0, 0, a - H], [1, 1, 0.45], 0xffe7a8)); }
  yield;
  b.gl.push(sculpt(new THREE.SphereGeometry(1, 20, 14), (v, u) => { v.set(u.x * 0.055, 1.3 + u.y * 0.055, sz + 0.012 + Math.max(0, u.z) * 0.024); return 0; }, (c, v, u) => { const r = Math.hypot(u.x, u.y); c.copy(lit(0xffffff, 1.9)).lerp(_e.copy(lit(K.glow, 1.8)), ss(0.15, 0.6, r)).lerp(_e.copy(lit(0xff6a18, 1.3)), ss(0.65, 1, r)); }));
  yield;
  b.soft.push(sculpt(new THREE.SphereGeometry(1, 16, 8), (v, u) => { v.set(u.x * 0.13, 1.3 + u.y * 0.13, sz + 0.03 + u.z * 0.004); return 0; }, (c, v, u) => c.copy(lit(K.glow, 0.38)).multiplyScalar(Math.pow(Math.max(0, 1 - Math.hypot(u.x, u.y)), 1.8))));
  yield;
  // the belt of gold with a sun on its buckle; plates hanging over the hips, edged in gold
  b.ar.push(T.shell(0.15, 0.22, 0.03, (c, v, t) => tint(c, K.gold, K.gold2, 0.6 * Math.abs(t - 0.5))));
  yield;
  { const bz = T.at(0.18, 0, 0.03)[2] + 0.02; b.ar.push(P(box(0.13, 0.11, 0.04), K.gold, [0, 0.98, bz], [0, 0, 0], [1, 1, 1], K.gold2)); b.gl.push(P(ball(0.022, 10, 8), lit(K.glow, 2), [0, 0.98, bz + 0.024], [0, 0, 0], [1, 1, 0.5])); }
  yield;
  for (const a of [0.42, -0.42, PI - 0.5, PI + 0.5, 1.35, -1.35]) b.ar.push(sculpt(new THREE.CylinderGeometry(1, 1, 1, 6, 4, true, a - 0.3, 0.6), (v, u) => { const t = u.y + 0.5, an = Math.atan2(u.x, u.z), r = 0.3 + 0.07 * (1 - t); v.set(Math.sin(an) * r, 0.68 + t * 0.29, Math.cos(an) * r * 0.82); return 0; }, (c, v, u) => { tint(c, K.bronze, K.bronzeHi, u.y + 0.5); if (u.y < -0.42) c.set(K.gold); }));
  yield;
  // pauldrons: three lames of bronze with gold rims and rivets, a small sun on the top lame, crowned with sun-spikes
  for (const s of [1, -1]) {
    for (let i = 0; i < 3; i++) {
      const r = 0.21 - i * 0.035, pos = [s * (0.45 + i * 0.035), 1.5 - i * 0.075, 0], rz = -s * (0.4 + i * 0.22);
      const g = sculpt(new THREE.SphereGeometry(1, 22, 8, 0, TAU, 0, H), (v, u) => { v.set(u.x * r * 1.15, u.y * r * 0.75, u.z * r); return 0; }, (c, v, u) => { tint(c, i % 2 ? K.bronze : K.bronzeHi, i % 2 ? K.bronzeHi : K.bronze, 0.7 * (1 - u.y)); c.lerp(_e.set(K.bronzeDk), 0.6 * (1 - ss(0, 0.04, Math.abs(u.y - 0.22)))); c.lerp(_e.set(K.gold), 0.9 * ss(0.12, 0.04, u.y)); });
      g.rotateZ(rz); g.translate(...pos); b.ar.push(g);
      if (i === 0) { const rim = ring(r * 1.13, 0.008, 5, 32); rim.scale(1.03, 1, 0.9); rim.rotateX(H); rim.rotateZ(rz); rim.translate(...pos); b.ar.push(P(rim, K.gold)); }
      for (let j = 0; j < 7; j++) { const aa = (j / 7) * TAU, rv = ball(0.01, 6, 4); rv.translate(Math.cos(aa) * r * 1.05, 0.012, Math.sin(aa) * r * 0.92); rv.rotateZ(rz); rv.translate(...pos); b.ar.push(P(rv, K.gold)); }
    }
    { const top = new THREE.Vector3(s * 0.45, 1.5, 0).add(new THREE.Vector3(0, 0.21 * 0.75, 0).applyAxisAngle(new THREE.Vector3(0, 0, 1), -s * 0.4)); for (let j = 0; j < 8; j++) { const aa = (j / 8) * TAU, g = cone(0.012, 0.05, 3); g.rotateZ(aa - H); g.translate(Math.cos(aa) * 0.045, 0, Math.sin(aa) * 0.045); g.rotateX(0); g.translate(top.x, top.y + 0.004, top.z); b.ar.push(P(g, K.gold)); } b.gl.push(P(ball(0.022, 10, 8), lit(K.glow, 2), [top.x, top.y + 0.01, top.z], [0, 0, 0], [1, 0.6, 1])); }
    for (let i = 0; i < 3; i++) b.ar.push(P(cone(0.03, 0.22 - i * 0.04, 4), K.gold, [s * (0.4 + i * 0.075), 1.66 - i * 0.03, -0.03], [0, 0, -s * (0.25 + i * 0.25)]));
  }
  yield;
  // the helm: bronze, its T opening edged in gold, a gold crest, a gold circlet with a small sun on the brow, the crest of
  // sun-blades; inside the slit two eyes of light, deep under the brow, each with a soft halo
  b.ar.push(sculpt(new THREE.SphereGeometry(1, 36, 28), (v, u) => helm(v, u, true), (c, v, u, k) => { tint(c, K.bronze, K.bronzeHi, ss(-0.5, 0.8, u.y) * 0.8); c.lerp(_e.set(K.gold), 0.85 * Math.min(1, helmEdge(u) * 1.4)); c.lerp(_e.set(K.gold), 0.8 * (1 - ss(0, 0.06, Math.abs(u.x))) * ss(0.25, 0.5, u.y)); c.lerp(_e.set(0x0e0806), 0.92 * k); }));
  yield;
  { const pts = []; for (let i = 0; i <= 36; i++) { const a = (i / 36) * TAU, u = new THREE.Vector3(Math.sin(a), 0.4, Math.cos(a)).normalize(), p = new THREE.Vector3(); helm(p, u, true); pts.push(p.addScaledVector(u, 0.006)); } for (let i = 0; i < pts.length - 1; i++) b.ar.push(stroke(pts[i], pts[i + 1], 0.01, K.gold)); }
  yield;
  { const u = new THREE.Vector3(0, 0.36, 0.93).normalize(), p = new THREE.Vector3(); helm(p, u, true); p.addScaledVector(u, 0.012); for (let j = 0; j < 8; j++) { const aa = (j / 8) * TAU, g = cone(0.007, j % 2 ? 0.022 : 0.034, 3); g.translate(0, (j % 2 ? 0.022 : 0.034) / 2 + 0.014, 0); g.rotateZ(aa); g.scale(1, 1, 0.4); g.translate(p.x, p.y, p.z); b.ar.push(P(g, K.gold)); } b.gl.push(P(ball(0.012, 10, 8), lit(K.glow, 2.2), [p.x, p.y, p.z + 0.004], [0, 0, 0], [1, 1, 0.5])); }
  yield;
  for (let i = 0; i < 7; i++) { const a = PI * (0.15 + (i / 6) * 0.7), L = i === 3 ? 0.34 : i % 2 ? 0.24 : 0.28, g = cone(1, 1, 4); g.scale(0.022, L, 0.01); b.ar.push(P(g, K.gold, [Math.cos(a) * (0.15 + L / 2), 1.88 + Math.sin(a) * (0.15 + L / 2), -0.07], [0, 0, a - H], [1, 1, 1], 0xffe7a8)); }
  yield;
  for (const s of [1, -1]) {
    const E = new THREE.Vector3(s * EYE_X, EYE_Y, 0.95).normalize(), p = new THREE.Vector3(); helm(p, E, true);
    const at = (g, out) => { g.rotateZ(-s * 0.12); g.rotateY(s * 0.3); g.translate(p.x + E.x * out, p.y + E.y * out, p.z + E.z * out); return g; };
    b.gl.push(at(sculpt(new THREE.SphereGeometry(1, 16, 10), (v, u) => { v.set(u.x * 0.026, u.y * 0.011 * (u.y > 0 ? 0.85 : 1) * (1 - 0.35 * u.x * u.x), u.z * 0.006); return 0; }, (c, v, u) => { const r = Math.hypot(u.x * 1.1, u.y * 2); c.copy(lit(0xffffff, 1.8)).lerp(_e.copy(lit(K.glow, 1.7)), ss(0.15, 0.6, r)).lerp(_e.copy(lit(0xff7a20, 1.25)), ss(0.6, 1, r)); }), 0.006));
    b.soft.push(at(sculpt(new THREE.SphereGeometry(1, 14, 8), (v, u) => { v.set(u.x * 0.042, u.y * 0.022, u.z * 0.004); return 0; }, (c, v, u) => c.copy(lit(K.glow, 0.45)).multiplyScalar(Math.pow(Math.max(0, 1 - Math.hypot(u.x, u.y)), 1.6))), 0.012));
  }
  yield;
  add(b, 'torso');
  yield;
  // the cape: heavy crimson, folds, a gold bar at the shoulders and a sun on its back
  const cp = kit();
  yield;
  const capeG = sculpt(new THREE.PlaneGeometry(1, 1, 12, 16), (v, u) => { const t = 0.5 - u.y, w = 0.62 + 0.3 * t, x = u.x * w; v.set(x, -t * 1.08, -0.02 - 0.34 * x * x * (0.5 + t) - 0.05 * t + 0.016 * Math.sin(u.x * 14) * t); return 0; }, (c, v, u) => { const t = 0.5 - u.y; tint(c, K.cloth, K.clothDk, 0.15 + 0.4 * t + 0.35 * Math.pow(Math.abs(Math.sin(u.x * 14)), 3) * t); if (t > 0.95) c.lerp(_e.set(K.gold), 0.8); });
  yield;
  cp.cl2.push(capeG); cp.ar.push(P(box(0.7, 0.06, 0.08), K.gold, [0, 0, 0.02]), P(cyl(0.07, 0.07, 0.02, 16), K.gold, [0, -0.42, -0.135], [H, 0, 0]), ...Array.from({ length: 8 }, (_, i) => { const a = (i / 8) * TAU; return P(cone(0.018, 0.09, 3), K.gold, [Math.cos(a) * 0.11, -0.42 + Math.sin(a) * 0.11, -0.14], [0, 0, a - H]); }));
  yield;
  add(cp, 'cape', new THREE.Vector3(0, 1.52, -0.25));
  yield;
  // the tabard: crimson in front, bordered in gold, a sun stitched on it
  const tb = kit();
  yield;
  tb.cl2.push(sculpt(new THREE.PlaneGeometry(1, 1, 3, 8), (v, u) => { const t = 0.5 - u.y; v.set(u.x * (0.22 + 0.03 * t), -0.02 - t * 0.52, 0.006 * Math.sin(u.x * 9)); return 0; }, (c, v, u) => tint(c, K.cloth, K.clothDk, 0.5 - u.y)));
  yield;
  tb.ar.push(P(box(0.022, 0.52, 0.016), K.gold, [-0.115, -0.28, 0.006]), P(box(0.022, 0.52, 0.016), K.gold, [0.115, -0.28, 0.006]), P(box(0.25, 0.026, 0.016), K.gold, [0, -0.54, 0.006]), P(cyl(0.052, 0.052, 0.016, 16), K.gold, [0, -0.25, 0.012], [H, 0, 0]));
  yield;
  add(tb, 'tabard', new THREE.Vector3(0, 0.97, 0.27));
  yield;
  // legs: iron under bronze greaves, gold at the knee with a spike, molten rings, heavy sabatons
  const SK = skeleton(body, { hip: 0.82, spine: 1.0, chest: 1.25, neck: 1.62, sx: 0.48, sy: 1.42, lx: 0.17 }), B = SK.B;
  yield;
  for (const [n, x] of [['L', -0.17], ['R', 0.17]]) {
    const p = kit();
    p.cl.push(sculpt(lathe([[0.001, 0.05], [0.125, 0], [0.128, -0.1], [0.105, -0.34], [0.095, -0.4], [0.098, -0.52], [0.085, -0.72], [0.001, -0.74]].sort((a, c) => a[1] - c[1]), 14), () => 0, (c) => c.set(K.iron)));
    { const g = sculpt(new THREE.SphereGeometry(1, 14, 8, 0, TAU, 0, 1.8), (v, u) => { v.set(u.x * 0.09, u.y * 0.085, u.z * 0.07); return 0; }, (c, v, u) => tint(c, K.gold, K.gold2, 0.5 - 0.5 * u.y)); g.rotateX(H - 0.15); g.translate(0, -0.41, 0.05); p.ar.push(g); }
    p.ar.push(P(cone(0.03, 0.11, 4), K.gold, [0, -0.41, 0.14], [H, 0, 0]));
    p.ar.push(sculpt(new THREE.CylinderGeometry(0.118, 0.1, 0.32, 18, 4, true), (v, u) => { const a = Math.atan2(u.x, u.z), kk = 1 + 0.08 * (1 - ss(0, 0.5, Math.abs(a))); v.x *= kk; v.z *= kk; v.y -= 0.6; return 0; }, (c, v, u) => { tint(c, K.bronze, K.bronzeHi, 0.5 - u.y); if (u.y > 0.42) c.lerp(_e.set(K.gold), 0.85); }));
    p.ar.push(sculpt(new THREE.SphereGeometry(1, 18, 12), (v, u) => { v.set(u.x * 0.1, -0.76 + Math.max(u.y, -0.5) * 0.07, 0.05 + u.z * (u.z > 0 ? 0.17 : 0.09)); return 0; }, (c, v, u) => { tint(c, K.bronze, K.bronzeHi, 0.4 * ss(0.4, -0.5, u.y)); if (u.z > 0.7) c.lerp(_e.set(K.gold), 0.8); }));
    p.gl.push(P(ring(0.106, 0.009, 4, 22), lit(K.molten, 2.1), [0, -0.68, 0], [H, 0, 0]));
    add(p, 'leg' + n, new THREE.Vector3(x, 0.82, 0));
  }
  yield;
  // arms: iron, gold at the elbow, bronze vambraces, gold gauntlets, a molten ring at the wrist
  for (const [n, s] of [['L', -1], ['R', 1]]) {
    const p = kit();
    p.cl.push(sculpt(lathe([[0.001, 0.06], [0.095, 0], [0.092, -0.12], [0.08, -0.26], [0.078, -0.3], [0.076, -0.46], [0.07, -0.52], [0.001, -0.54]].sort((a, c) => a[1] - c[1]), 14), () => 0, (c) => c.set(K.iron)));
    p.ar.push(P(ring(0.096, 0.016, 4, 22), K.gold, [0, -0.3, 0], [H, 0, 0]));
    p.ar.push(sculpt(new THREE.CylinderGeometry(0.1, 0.086, 0.22, 16, 3, true), (v, u) => { const a = Math.atan2(u.x, u.z), kk = 1 + 0.08 * (1 - ss(0, 0.6, Math.abs(a))); v.x *= kk; v.z *= kk; v.y -= 0.42; return 0; }, (c, v, u) => { tint(c, K.bronze, K.bronzeHi, 0.5 - u.y); if (Math.abs(u.y) > 0.42) c.lerp(_e.set(K.gold), 0.8); }));
    p.ar.push(sculpt(new THREE.SphereGeometry(1, 14, 10), (v, u) => { const f = (q) => Math.sign(q) * Math.pow(Math.abs(q), 0.6); v.set(f(u.x) * 0.07, -0.6 + f(u.y) * 0.07, 0.01 + f(u.z) * 0.07); return 0; }, (c, v, u) => tint(c, K.gold, K.gold2, 0.4 * (1 - u.y))));
    p.gl.push(P(ring(0.088, 0.009, 4, 22), lit(K.molten, 2.1), [0, -0.53, 0], [H, 0, 0]));
    add(p, 'arm' + n, new THREE.Vector3(s * 0.48, 1.42, 0));
  }
  yield;
  // his own bones: the cape and the tabard
  SK.bone('cape0', body, 0, 1.52, -0.25); SK.bone('cape1', B.cape0, 0, -0.36, 0); SK.bone('cape2', B.cape1, 0, -0.36, 0); SK.bone('tabard', B.hips, 0, 0.97 - 0.82, 0.27);
  yield;
  const rules = { ...SK.rules,
    cape: (x, y) => { const t = Math.max(0, Math.min(2, -y / 0.36)), i = Math.min(1, Math.floor(t)), f = t - i; return [['cape' + i, 1 - f], ['cape' + (i + 1), f]]; },
    tabard: (x, y) => { const w = ss(-0.03, -0.15, y); return [['hips', 1 - w], ['tabard', w]]; } };
  yield;
  yield* skinBodySteps(group, body, B, PIECES, rules);
  yield;
  // what stays whole: the Sun Shield on his left forearm, the Dawnspear in his right hand (put away when he fights with a
  // gun: it is parts.staff), the corona, the sun-shard, the embers, the ring
  const M = mats();
  yield;
  const shield = new THREE.Group(); shield.position.set(-0.14, -0.42 + 0.2784, 0.02); shield.rotation.y = -H; B.foreL.add(shield);
  yield;
  { const sm = [P(cyl(0.34, 0.34, 0.05, 32), K.bronze, [0, 0, 0], [H, 0, 0], [1, 1, 1], K.bronzeHi), P(ring(0.34, 0.03, 6, 40), K.gold)], sg = [P(ball(0.08, 14, 10), lit(0xffffff, 2.1), [0, 0, 0.03], [0, 0, 0], [1, 1, 0.5]), P(ring(0.19, 0.01, 4, 32), lit(K.molten, 2), [0, 0, 0.03])];
    for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU, L = i % 2 ? 0.08 : 0.13; sm.push(P(cone(0.02, L, 3), K.gold, [Math.cos(a) * (0.1 + L / 2), Math.sin(a) * (0.1 + L / 2), 0.035], [0, 0, a - H], [1, 1, 0.5])); }
    shield.add(new THREE.Mesh(fuseAll(sm), M.ar), new THREE.Mesh(fuseAll(sg), M.gl)); }
  yield;
  const staff = new THREE.Group(); staff.position.set(0, -0.1, 0.06); staff.rotation.x = -0.2; B.handR.add(staff);
  yield;
  { const sm = [P(cyl(0.024, 0.024, 2.0, 8), K.iron, [0, 0.3, 0]), P(ring(0.13, 0.022, 6, 30), K.gold, [0, 1.36, 0]), P(cone(0.05, 0.34, 4), K.gold, [0, 1.66, 0], [0, 0, 0], [1, 1, 1], K.ivory), P(cone(0.035, 0.1, 4), K.gold, [0, -0.74, 0], [PI, 0, 0])];
    for (const y of [-0.05, 0.1, 1.15]) sm.push(P(ring(0.032, 0.01, 4, 14), K.gold, [0, y, 0], [H, 0, 0]));
    for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; sm.push(P(cone(0.016, 0.09, 3), K.gold, [Math.cos(a) * 0.2, 1.36 + Math.sin(a) * 0.2, 0], [0, 0, a - H], [1, 1, 0.6])); }
    staff.add(new THREE.Mesh(fuseAll(sm), M.ar), new THREE.Mesh(fuseAll([P(ball(0.055, 12, 10), lit(0xffffff, 2.1), [0, 1.36, 0])]), M.gl)); }
  yield;
  const cs = [P(ring(0.27, 0.012, 6, 48), lit(0xffe08a, 2))]; for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU, L = i % 2 ? 0.12 : 0.2; cs.push(P(cone(0.016, L, 3), lit(0xffe08a, 2), [Math.cos(a) * (0.29 + L / 2), Math.sin(a) * (0.29 + L / 2), 0], [0, 0, a - H], [1, 1, 0.4])); }
  yield;
  const halo = new THREE.Mesh(fuseAll(cs), M.gl); halo.position.set(0, 1.86 - 1.62, -0.24); B.head.add(halo);
  yield;
  const crystal = new THREE.Mesh(fuseAll([P(oct(0.13), lit(K.glow, 2.4), [0, 0, 0], [0, 0, 0], [1, 1.8, 1])]), M.gl); crystal.position.set(0.55, 1.95, 0); group.add(crystal);
  yield;
  const NE = 22, ep = new Float32Array(NE * 3), embers = []; for (let i = 0; i < NE; i++) embers.push({ a: Math.random() * TAU, r: 0.35 + Math.random() * 0.4, y: Math.random() * 2.4, s: 0.35 + Math.random() * 0.45 });
  yield;
  const eg = new THREE.BufferGeometry(); eg.setAttribute('position', new THREE.BufferAttribute(ep, 3));
  yield;
  const emberPts = new THREE.Points(eg, new THREE.PointsMaterial({ size: 0.07, map: softDot(), color: new THREE.Color(K.glow).multiplyScalar(2), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); emberPts.frustumCulled = false; group.add(emberPts);
  yield;
  const fr = new THREE.Mesh(new THREE.RingGeometry(0.48, 0.6, 40).rotateX(-H), new THREE.MeshBasicMaterial({ color: new THREE.Color(K.glow).multiplyScalar(1.4), transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false })); fr.position.y = 0.04; group.add(fr);
  yield;
  const HR2 = { group, phase: 0, fall: 0, parts: { body, legL: B.legL, legR: B.legR, armL: B.armL, armR: B.armR, crystal, halo, ring: fr, cape: B.cape0, shield, staff, embers: emberPts, fore: new Map([[B.armL, B.foreL], [B.armR, B.foreR]]), bones: B } };
  yield;
  // a heavy tread: shorter swing, knees that bend under the weight, the hips rolling; the tabard and cape swing; embers rise
  HR2.parts.anim = (t, run, dt, dead) => {
    for (let i = 0; i < NE; i++) { const e = embers[i]; e.y += dt * e.s; e.a += dt * 0.6; if (e.y > 2.5) { e.y = 0.1; e.r = 0.35 + Math.random() * 0.4; } ep[i * 3] = Math.cos(e.a) * e.r; ep[i * 3 + 1] = dead ? -10 : e.y; ep[i * 3 + 2] = Math.sin(e.a) * e.r; }
    eg.attributes.position.needsUpdate = true;
    const ph = HR2.phase, c = Math.cos(ph), up = dead ? 0 : 1;
    if (!dead) { B.legL.rotation.x *= 0.85; B.legR.rotation.x *= 0.85; }
    // a knee bends while its leg swings forward through the air (its rotation.x falling: cos(phase) < 0 for the left leg), and is near straight while the foot is down and pushes back; the other way round they walked as if backwards (the user, 2026-12-05)
    const kL = up * (run * (0.12 + 0.95 * Math.max(0, -c)) + 0.06), kR = up * (run * (0.12 + 0.95 * Math.max(0, c)) + 0.06);
    B.shinL.rotation.x = kL; B.shinR.rotation.x = kR; B.footL.rotation.x = -kL * 0.5 - B.legL.rotation.x * 0.35; B.footR.rotation.x = -kR * 0.5 - B.legR.rotation.x * 0.35;
    B.hips.rotation.set(0, Math.sin(ph) * 0.07 * run, Math.sin(ph) * 0.05 * run);
    B.chest.rotation.set(Math.sin(t * 1.5) * 0.015 * up, -Math.sin(ph) * 0.09 * run, 0);
    B.head.rotation.set(0, Math.sin(t * 0.6) * 0.05 * (1 - run) * up, 0);
    B.foreL.rotation.x = -(0.2 + 0.5 * run) * up; B.foreR.rotation.x = -(0.15 + 0.5 * run) * up;
    B.tabard.rotation.x = up * (-run * 0.4 - Math.abs(Math.sin(t * 5)) * 0.05 * run);
    B.cape1.rotation.x = 0.04 + 0.14 * run + Math.sin(t * 5 + 1) * 0.03 * (0.3 + run); B.cape2.rotation.x = 0.03 + 0.12 * run + Math.sin(t * 5 + 2) * 0.04 * (0.3 + run);
    if (staff.parent) staff.rotation.z = Math.sin(t * 1.3) * 0.04;
  };
  yield;
  return HR2;
}
export { K as COLOURS }; // (its colour table: a costume recolours it while a look is built, render.js dressSteps; 2026-12-06)
