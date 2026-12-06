// COPIED from Sealwatch src/vesper.js by tools/port-sw.mjs: do not edit here (edit Sealwatch's, or the patch in port-sw.mjs).
// Vesper, the Sentinel of Venus, made the new way (2026-12-05; the user: "good, next hero"). The same Sentinel as
// Domeworlds' (whose copy in dw/heroes.js stays): a breastplate of pearl over plum with copper at the collar and belt, a
// rose gem over her heart in a five-pointed copper setting with seams of rose light meeting at it, pauldrons of pearl and
// copper, a copper circlet of five points and a star on the brow, a long skirt of plates (wine under pearl, rose light at
// every hem), pearl greaves and vambraces, the Spear of Dawn, wings of rose light, the Rose of Venus behind her head. Now
// sculpted, with a face and softly glowing rose eyes, hair in ONE mesh (pale rose-gold to rose, swept back, a lock by each
// cheek, two long streams down her back that part at the ends), and bones: her skirt, hair and wings move.
import * as THREE from 'three';
import { skinPalette } from './skinpal.js';
import { P, taper, both, cyl, cone, ball, ring, lathe, lit, oct } from './skinart.js';
import { ss, knot, tint, sculpt, noise } from './skinsculpt.js';
import { mats, kit, fuseAll, stroke, trunk, face, oneHairSteps, skinBodySteps, skeleton, runSteps } from './skinherokit.js';

const PI = Math.PI, H = PI / 2, TAU = 2 * PI;
const _e = new THREE.Color();
const K0 = { pearl: 0xfff4ea, pearl2: 0xe8d6cc, copper: 0xd99a72, copper2: 0x9a6040, rose: 0xff8fa0, plum: 0x4a2a52, plum2: 0x2c1834, wine: 0x8a3e5e, silver: 0xfffaf4, hair: 0xf0bf9a, hair2: 0xc88a6c, tip: 0xff7f9c, skin: 0xf0e0d6, skin2: 0xd2bcb0, blush: 0xf0b0b8, glow: 0xff9ab0, glow2: 0xffd0dc, crease: 0x4a3038 };
let K = K0;
// a Domeworlds costume's colours: which of hers (or his) each palette key stands for (port-sw.mjs, from makeVesper)
const ROLE = {'armor': 'pearl', 'gold': 'copper', 'rose': 'rose', 'suit': 'plum', 'suit2': 'wine', 'hair': 'hair', 'tip': 'tip', 'glow': 'glow'};

export function vesper(...a) { return runSteps(vesperSteps(...a)); } // (built at once; vesperSteps builds the same in small steps)
export function* vesperSteps(cos = null) {
  K = skinPalette(K0, cos, ROLE);
  const group = new THREE.Group(), body = new THREE.Group(); group.add(body);
  yield;
  const PIECES = [], add = (kt, rule, off = null) => { for (const k in kt) for (const g of kt[k]) PIECES.push({ g, key: k, rule, off }); };
  yield;
  const T = trunk({ wx: [0.11, 0.135, 0.125, 0.1, 0.105, 0.14, 0.158, 0.15, 0.094, 0.048], fz: [0.08, 0.09, 0.09, 0.08, 0.085, 0.108, 0.116, 0.088, 0.058, 0.042], bz: [0.085, 0.095, 0.085, 0.075, 0.08, 0.09, 0.095, 0.085, 0.058, 0.042], y0: 0.88, y1: 1.52 });
  yield;
  const bust = (a, h) => 0.013 * (1 - ss(0, 0.2, Math.hypot(Math.abs(Math.sin(a)) - 0.36, h - 0.74))) * ss(-0.3, 0.3, Math.cos(a));
  yield;
  const b = kit();
  yield;
  // the plum suit, the breastplate of pearl over wine, copper at its edges
  b.cl.push(P(ball(0.105, 16, 10), K.plum, [0, 0.9, 0], [0, 0, 0], [1.05, 0.6, 0.85]));
  yield;
  b.ar.push(T.shell(0.0, 1.0, 0.014, (c, v, t) => { tint(c, K.wine, K.pearl, 0.92 * ss(0.12, 0.85, t) + 0.1 * (noise(v.x * 8, v.y * 8, v.z * 8) - 0.5)); if (t > 0.965 || t < 0.04) c.lerp(_e.set(K.copper), 0.9); }, bust));
  yield;
  // copper at the collar and the belt, each with a ring of rose light
  b.ar.push(P(ring(0.13, 0.022, 6, 30), K.copper, [0, 1.46, 0], [H, 0, 0], [1, 1, 0.8], K.copper2), P(ring(0.128, 0.022, 6, 30), K.copper, [0, 1.03, 0.004], [H, 0, 0], [1, 1, 0.78], K.copper2));
  yield;
  b.gl.push(P(ring(0.134, 0.006, 4, 30), lit(K.glow2, 2), [0, 1.472, 0], [H, 0, 0], [1, 1, 0.8]), P(ring(0.132, 0.006, 4, 30), lit(K.glow2, 2), [0, 1.042, 0.004], [H, 0, 0], [1, 1, 0.78]));
  yield;
  // the rose gem over her heart in a five-pointed setting of copper, a soft glow round it; seams of rose light meeting at it
  const gz = T.at(0.6, 0, 0.014 + bust(0, 0.6))[2] + 0.016;
  yield;
  b.gl.push(P(new THREE.DodecahedronGeometry(0.05, 0), lit(0xffffff, 1.6), [0, 1.27, gz], [0, 0, 0], [1, 1, 0.7], lit(K.glow, 2.2)));
  yield;
  b.soft.push(sculpt(new THREE.SphereGeometry(1, 14, 8), (v, u) => { v.set(u.x * 0.11, 1.27 + u.y * 0.11, gz + 0.02 + u.z * 0.004); return 0; }, (c, v, u) => c.copy(lit(K.glow, 0.45)).multiplyScalar(Math.pow(Math.max(0, 1 - Math.hypot(u.x, u.y)), 1.7))));
  yield;
  for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU; b.ar.push(P(cone(0.02, 0.1, 3), K.copper, [Math.sin(a) * 0.085, 1.27 + Math.cos(a) * 0.085, gz - 0.006], [0, 0, -a], [1, 1, 0.45], K.silver)); }
  yield;
  for (const s of [1, -1]) { let prev = null; for (let i = 0; i <= 5; i++) { const t = i / 5, hh = 0.86 - 0.24 * t, a = s * (0.75 - 0.62 * t), p = T.at(hh, a, 0.019 + bust(a, hh)), q = new THREE.Vector3(p[0], p[1], p[2]); if (prev) b.gl.push(stroke(prev, q, 0.0045, lit(K.glow2, 1.9))); prev = q; } }
  yield;
  { let prev = null; for (let i = 0; i <= 4; i++) { const hh = 0.5 - 0.22 * (i / 4), p = T.at(hh, 0, 0.019 + bust(0, hh)), q = new THREE.Vector3(p[0], p[1], p[2]); if (prev) b.gl.push(stroke(prev, q, 0.0045, lit(K.glow2, 1.9))); prev = q; } }
  yield;
  // pauldrons: two lames of pearl and wine edged in copper, a point of copper rising from each
  for (const s of [1, -1]) {
    for (let i = 0; i < 2; i++) { const r = 0.12 - i * 0.03, g = sculpt(new THREE.SphereGeometry(1, 18, 8, 0, TAU, 0, H), (v, u) => { v.set(u.x * r * 1.1, u.y * r * 0.7, u.z * r); return 0; }, (c, v, u) => { tint(c, i ? K.wine : K.pearl, i ? K.copper : K.silver, 0.6 - 0.5 * u.y); c.lerp(_e.set(K.copper), 0.9 * ss(0.12, 0.04, u.y)); }); g.rotateZ(-s * (0.45 + i * 0.2)); g.translate(s * (0.245 + i * 0.03), 1.42 - i * 0.05, 0); b.ar.push(g); }
    b.ar.push(P(cone(0.026, 0.24, 4), K.copper, [s * 0.305, 1.56, -0.04], [-0.25, 0, -s * 0.5], [1, 1, 1], K.silver));
  }
  yield;
  // neck, face, rose eyes that glow softly, a small star on the brow, the copper circlet of five points
  const fc = face({ hc: [0, 1.675, 0.012], hr: [0.112, 0.136, 0.126], skin: K.skin, skin2: K.skin2, blush: K.blush, crease: K.crease, eye: K.glow, eye2: 0xc0506a, lash: 0x3a1c2a, chin: 0.38 });
  yield;
  b.sk.push(sculpt(lathe([[0.04, 1.49], [0.038, 1.55], [0.044, 1.6]], 16), () => 0, (c) => c.set(K.skin)), fc.skin()); fc.eyes(b, { lids: false }); fc.brows(b, { c: 0xa8684e, c2: 0x784434, w: 0.05, arch: 0.05, lift: 0.012 }); // (fine arched brows, a deeper copper than her hair so they read on her pale skin; no lid lines)
  yield;
  { const u = new THREE.Vector3(0, 0.5, 0.86).normalize(), p = new THREE.Vector3(); fc.at(p, u, false); b.gl.push(P(oct(0.02), lit(0xffffff, 2.2), [p.x, p.y + 0.01, p.z + 0.03], [0, 0, 0], [1, 1.3, 0.6])); }
  yield;
  { const pts = []; for (let i = 0; i <= 30; i++) { const a = -2.2 + (4.4 * i) / 30, u = new THREE.Vector3(Math.sin(a), 0.5, Math.cos(a)).normalize(), p = new THREE.Vector3(); fc.at(p, u, false); pts.push(p.addScaledVector(u, 0.034)); } for (let i = 0; i < pts.length - 1; i++) b.ar.push(stroke(pts[i], pts[i + 1], 0.0075, K.copper));
    for (let i = 0; i < 5; i++) { const p = pts[5 + i * 5], L = i === 2 ? 0.12 : 0.08; b.ar.push(P(cone(0.014, L, 3), K.copper, [p.x, p.y + L / 2, p.z], [-0.25, 0, (i - 2) * -0.25], [1, 1, 1], K.silver)); } }
  yield;
  add(b, 'torso');
  yield;
  // the hair: one mesh, pale rose-gold to rose. Swept back from the face, a lock by each cheek, two long streams down her back
  const tieD = new THREE.Vector3(0, 0.2, -1).normalize(), tp = new THREE.Vector3(); fc.at(tp, tieD, false); tp.addScaledVector(tieD, 0.03);
  yield;
  const curve = new THREE.CatmullRomCurve3([tp.clone(), tp.clone().add(new THREE.Vector3(0, -0.04, -0.06)), new THREE.Vector3(0, 1.46, -0.215), new THREE.Vector3(0.01, 1.24, -0.24), new THREE.Vector3(0, 1.02, -0.22), new THREE.Vector3(0.01, 0.84, -0.19)]);
  yield;
  const hair = yield* oneHairSteps({ fc, tie: tieD, curve,
    hl: (ph) => knot([0, 0.6, 1.2, 1.6, 2.4, PI], [0.56, 0.42, -0.02, -0.32, -0.6, -0.7], Math.abs(ph)),
    hang: (ph, el0) => { const lw = Math.exp(-(((Math.abs(ph) - 1.02) / 0.24) ** 2)); return [el0 - 0.07 + (-1.8 - el0 + 0.07) * lw, 0]; },
    radius: (s) => 0.06 * (1 - 0.76 * Math.pow(s, 1.3)) * (1 + 0.2 * Math.exp(-(((s - 0.08) / 0.07) ** 2))),
    section: (f, s) => { const c = Math.cos(f), part = ss(0.35, 1, s); return [1.45, 0.62 * (1 + (Math.pow(Math.abs(c), 0.6) - 1) * ss(0.5, 0.95, s)), Math.tanh(c * 6) * 0.05 * part]; },
    paint: (c, s, q, f) => { if (s >= 0) tint(c, K.hair, K.tip, ss(0.35, 1, s) + 0.1 * Math.pow(Math.abs(Math.sin(f * 9)), 3)); else { tint(c, K.hair, K.hair2, 0.3 * Math.pow(Math.abs(Math.sin(f * 16)), 3)); c.lerp(_e.set(K.tip), 0.7 * ss(0.84, 1, q)); c.lerp(_e.set(0xffe2c8), 0.3 * (1 - ss(0, 0.1, Math.abs(q - 0.3)))); } } });
  yield;
  PIECES.push({ g: hair.geo, key: 'hair', rule: 'hair', off: null });
  yield;
  { const p = curve.getPointAt(0.13), tg = curve.getTangentAt(0.13), g = ring(0.06, 0.009, 6, 24); g.scale(1.45, 0.65, 1); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), tg)); PIECES.push({ g: P(g, K.copper, [p.x, p.y, p.z]), key: 'ar', rule: 'hair', off: null }); }
  yield;
  // the long skirt of plates: wine under pearl, rounded at the hem, a line of rose light at every pearl hem
  const sk = kit();
  yield;
  const plate = (w0, len, r0, flare, a, c1, c2) => { const g = sculpt(new THREE.PlaneGeometry(1, 1, 4, 10), (v, u) => { const k = 0.5 - u.y, tip = k > 0.85 ? Math.sqrt(Math.max(0, 1 - ((k - 0.85) / 0.15) ** 2)) * 0.4 + 0.6 : 1, w = w0 * (1 + 0.7 * k) * tip; v.set(u.x * w, -k * len, r0 + flare * k * k + 0.02 * k - 0.35 * (u.x * w) ** 2); return 0; }, (c, v, u) => tint(c, c1, c2, 0.5 - u.y)); g.rotateY(a); return g; };
  yield;
  for (let i = 0; i < 9; i++) sk.cl2.push(plate(0.14, 0.5, 0.125, 0.11, (i / 9) * TAU + 0.35, K.plum, K.wine));
  yield;
  for (let i = 0; i < 9; i++) sk.cl2.push(plate(0.15, 0.6, 0.142, 0.15, (i / 9) * TAU, K.pearl, K.pearl2));
  yield;
  for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU, r = 0.142 + 0.15 + 0.02 + 0.006, g = cyl(0.004, 0.004, 0.12, 4); g.rotateZ(H); g.rotateY(a); sk.gl.push(P(g, lit(K.glow2, 1.9), [Math.sin(a) * r, -0.585, Math.cos(a) * r])); }
  yield;
  add(sk, 'skirt', new THREE.Vector3(0, 1.0, 0));
  yield;
  // legs: plum, copper at the knee, greaves of wine to pearl, pearl boots with a copper point
  const SK = skeleton(body, { hip: 0.92, spine: 1.06, chest: 1.26, neck: 1.5, sx: 0.25, sy: 1.4, lx: 0.1 }), B = SK.B;
  yield;
  for (const [n, x] of [['L', -0.1], ['R', 0.1]]) {
    const p = kit();
    p.cl.push(sculpt(lathe([[0.001, 0.05], [0.074, 0], [0.076, -0.12], [0.058, -0.4], [0.05, -0.46], [0.052, -0.6], [0.042, -0.82], [0.001, -0.84]].sort((a, c) => a[1] - c[1]), 14), (v, u) => { if (u.z < 0 && u.y < -0.46 && u.y > -0.72) v.z *= 1.18; return 0; }, (c, v) => tint(c, K.plum, K.plum2, 0.3 + 0.2 * Math.sin(v.y * 120))));
    { const g = sculpt(new THREE.SphereGeometry(1, 14, 8, 0, TAU, 0, 1.8), (v, u) => { v.set(u.x * 0.055, u.y * 0.055, u.z * 0.042); return 0; }, (c, v, u) => tint(c, K.copper, K.copper2, 0.5 - 0.5 * u.y)); g.rotateX(H - 0.15); g.translate(0, -0.45, 0.04); p.ar.push(g); }
    p.ar.push(sculpt(new THREE.CylinderGeometry(0.062, 0.05, 0.3, 18, 4, true), (v, u) => { const a = Math.atan2(u.x, u.z), kk = 1 + 0.1 * (1 - ss(0, 0.5, Math.abs(a))); v.x *= kk; v.z *= kk; v.y -= 0.65; return 0; }, (c, v, u) => { tint(c, K.wine, K.pearl, 0.5 - u.y); if (Math.abs(u.y) > 0.42) c.lerp(_e.set(K.copper), 0.85); }));
    p.ar.push(sculpt(new THREE.SphereGeometry(1, 18, 12), (v, u) => { v.set(u.x * 0.05, -0.845 + Math.max(u.y, -0.55) * 0.055, 0.035 + u.z * (u.z > 0 ? 0.115 : 0.06)); return 0; }, (c, v, u) => tint(c, K.pearl, K.pearl2, 0.4 * ss(0.4, -0.5, u.y))), P(cone(0.026, 0.11, 4), K.copper, [0, -0.86, 0.165], [H, 0, 0]));
    p.gl.push(P(ring(0.06, 0.009, 4, 18), lit(0xffffff, 2.1), [0, -0.56, 0], [H, 0, 0]));
    add(p, 'leg' + n, new THREE.Vector3(x, 0.92, 0));
  }
  yield;
  // arms: plum sleeves, copper elbows, vambraces of wine to pearl, a ring of rose light at the wrist, bare hands
  for (const [n, s] of [['L', -1], ['R', 1]]) {
    const p = kit();
    p.cl.push(sculpt(lathe([[0.001, 0.05], [0.052, 0], [0.05, -0.12], [0.042, -0.26], [0.04, -0.3], [0.038, -0.46], [0.033, -0.5], [0.001, -0.52]].sort((a, c) => a[1] - c[1]), 14), () => 0, (c, v) => tint(c, K.plum, K.plum2, 0.3 + 0.2 * Math.sin(v.y * 120))));
    p.ar.push(P(ball(0.048, 12, 8), K.copper, [0, -0.29, -0.006], [0, 0, 0], [1, 1, 0.9], K.copper2));
    p.ar.push(sculpt(new THREE.CylinderGeometry(0.05, 0.043, 0.17, 16, 3, true), (v, u) => { const a = Math.atan2(u.x, u.z), kk = 1 + 0.12 * (1 - ss(0, 0.6, Math.abs(a))); v.x *= kk; v.z *= kk; v.y -= 0.41; return 0; }, (c, v, u) => { tint(c, K.wine, K.pearl, 0.5 - u.y); if (Math.abs(u.y) > 0.4) c.lerp(_e.set(K.copper), 0.8); }));
    p.gl.push(P(ring(0.045, 0.008, 4, 16), lit(K.glow2, 2), [0, -0.505, 0], [H, 0, 0]));
    p.sk.push(sculpt(new THREE.SphereGeometry(1, 12, 10), (v, u) => { v.set(u.x * 0.032, -0.53 + u.y * 0.038, 0.008 + u.z * 0.022); return 0; }, (c) => c.set(K.skin)));
    for (const k of [-1, 0, 1]) p.sk.push(...taper([k * 0.015, -0.555, 0.012], [k * 0.016, -0.598, 0.03], 0.0085, 0.007, K.skin, null, 6));
    p.sk.push(...taper([0.025, -0.53, 0.018], [0.02, -0.562, 0.044], 0.0082, 0.007, K.skin, null, 6));
    add(p, 'arm' + n, new THREE.Vector3(s * 0.25, 1.4, 0));
  }
  yield;
  // her own bones: the skirt and the hair's two streams
  SK.bone('skirt', B.hips, 0, 0.08, 0);
  yield;
  const TS = [0.25, 0.52, 0.78], tq = TS.map((s) => curve.getPointAt(s)), TSAMP = Array.from({ length: 61 }, (_, i) => [i / 60, curve.getPointAt(i / 60)]);
  yield;
  SK.bone('tail0', B.head, tq[0].x, tq[0].y - 1.5, tq[0].z); SK.bone('tail1', B.tail0, tq[1].x - tq[0].x, tq[1].y - tq[0].y, tq[1].z - tq[0].z); SK.bone('tail2', B.tail1, tq[2].x - tq[1].x, tq[2].y - tq[1].y, tq[2].z - tq[1].z);
  yield;
  const rules = { ...SK.rules,
    skirt: (x, y) => { const w = ss(-0.04, -0.2, y); return [['hips', 1 - w], ['skirt', w]]; },
    hair: (x, y, z) => { let best = 1e9, bs = 0; for (const [s, p] of TSAMP) { const d = (p.x - x) ** 2 + (p.y - y) ** 2 + (p.z - z) ** 2; if (d < best) { best = d; bs = s; } }
      const wt = Math.sqrt(best) < 0.12 ? ss(0.1, 0.25, bs) : 0; let tw = [0, 0, 1];
      if (bs <= TS[0]) tw = [1, 0, 0]; else if (bs <= TS[1]) { const f = (bs - TS[0]) / (TS[1] - TS[0]); tw = [1 - f, f, 0]; } else if (bs <= TS[2]) { const f = (bs - TS[1]) / (TS[2] - TS[1]); tw = [0, 1 - f, f]; }
      return [['head', 1 - wt], ['tail0', wt * tw[0]], ['tail1', wt * tw[1]], ['tail2', wt * tw[2]]]; } };
  yield* skinBodySteps(group, body, B, PIECES, rules);
  yield;
  // what stays whole: wings of rose light, the Rose of Venus behind her head, her star, the ring, the Spear of Dawn
  const M = mats(), wings = [];
  yield;
  for (const s of [-1, 1]) {
    const w = new THREE.Group(); w.position.set(s * 0.08, 1.4 - 1.26, -0.12); B.chest.add(w);
    const spines = [], tips = [];
    for (let j = 0; j < 6; j++) { const len = 1.05 - j * 0.11, a = -s * (0.2 + j * 0.26), g = cone(0.011, len, 4); g.translate(0, len / 2, 0); spines.push(P(g, lit(0xffffff, 1.6), [0, 0, 0], [0, 0, a])); tips.push(new THREE.Vector3(-Math.sin(a) * len, Math.cos(a) * len, 0)); }
    const pos = [], col = [], c0 = new THREE.Color(0xff8fa0).multiplyScalar(0.5), c1 = new THREE.Color(0x4a1a30).multiplyScalar(0.25);
    for (let j = 0; j < tips.length - 1; j++) { const a = tips[j], bb = tips[j + 1], m = a.clone().add(bb).multiplyScalar(0.44); for (const [p, q] of [[a, m], [m, bb]]) { pos.push(0, 0, 0, p.x, p.y, p.z, q.x, q.y, q.z); col.push(c0.r, c0.g, c0.b, c1.r, c1.g, c1.b, c1.r, c1.g, c1.b); } }
    const mg = new THREE.BufferGeometry(); mg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); mg.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); mg.computeVertexNormals();
    w.add(new THREE.Mesh(mg, M.soft), new THREE.Mesh(fuseAll(spines), M.gl)); w.rotation.x = -1.0; wings.push(w);
  }
  yield;
  const hs = [P(ring(0.24, 0.01, 6, 48), lit(K.glow2, 2.1))];
  yield;
  for (let i = 0; i < 5; i++) { const a0 = (i / 5) * TAU, a1 = ((i + 2) / 5) * TAU, A = new THREE.Vector3(Math.sin(a0) * 0.24, Math.cos(a0) * 0.24, 0), Bq = new THREE.Vector3(Math.sin(a1) * 0.24, Math.cos(a1) * 0.24, 0); hs.push(stroke(A, Bq, 0.006, lit(K.glow2, 2.1)), P(oct(0.02), lit(0xffffff, 2.2), [A.x, A.y, 0])); }
  yield;
  const halo = new THREE.Mesh(fuseAll(hs), M.gl); halo.position.set(0, 1.9 - 1.5, -0.2); B.head.add(halo);
  yield;
  const crystal = new THREE.Mesh(fuseAll([P(oct(0.11), lit(K.glow, 2.4), [0, 0, 0], [0, 0, 0], [1, 1.6, 1])]), M.gl); crystal.position.set(0.45, 1.75, 0); group.add(crystal);
  yield;
  const fr = new THREE.Mesh(new THREE.RingGeometry(0.48, 0.6, 40).rotateX(-H), new THREE.MeshBasicMaterial({ color: new THREE.Color(K.glow).multiplyScalar(1.4), transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false })); fr.position.y = 0.04; group.add(fr);
  yield;
  const staff = new THREE.Group(); staff.position.set(0, -0.07, 0.04); staff.rotation.x = -0.22; B.handR.add(staff);
  yield;
  { const sm = [P(cyl(0.018, 0.018, 1.75, 8), K.pearl, [0, 0.28, 0]), P(cone(0.03, 0.12, 4), K.copper, [0, -0.63, 0], [PI, 0, 0])];
    for (const y of [-0.3, 0.05, 1.08]) sm.push(P(ring(0.026, 0.009, 4, 14), K.copper, [0, y, 0], [H, 0, 0]));
    for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU, L = i === 0 ? 0.3 : 0.16; sm.push(P(cone(0.034, L, 4), K.copper, [Math.sin(a) * (0.05 + L / 2), 1.22 + Math.cos(a) * (0.05 + L / 2), 0], [0, 0, -a], [1, 1, 0.45], K.silver)); }
    staff.add(new THREE.Mesh(fuseAll(sm), M.ar), new THREE.Mesh(fuseAll([P(ball(0.045, 12, 10), lit(0xffffff, 2.1), [0, 1.22, 0])]), M.gl)); }
  yield;
  const HR = { group, phase: 0, fall: 0, parts: { body, legL: B.legL, legR: B.legR, armL: B.armL, armR: B.armR, crystal, halo, ring: fr, wings, staff, fore: new Map([[B.armL, B.foreL], [B.armR, B.foreR]]), bones: B } };
  yield;
  // a Sentinel's walk: a measured stride, the skirt swaying, the hair streaming, the wings beating slowly, the Rose turning
  HR.parts.anim = (t, run, dt, dead) => {
    const ph = HR.phase, c = Math.cos(ph), up = dead ? 0 : 1;
    if (!dead) { B.legL.rotation.x *= 0.8; B.legR.rotation.x *= 0.8; }
    // a knee bends while its leg swings forward through the air (its rotation.x falling: cos(phase) < 0 for the left leg), and is near straight while the foot is down and pushes back; the other way round they walked as if backwards (the user, 2026-12-05)
    const kL = up * (run * (0.1 + 0.9 * Math.max(0, -c)) + 0.05), kR = up * (run * (0.1 + 0.9 * Math.max(0, c)) + 0.05);
    B.shinL.rotation.x = kL; B.shinR.rotation.x = kR; B.footL.rotation.x = -kL * 0.5 - B.legL.rotation.x * 0.35; B.footR.rotation.x = -kR * 0.5 - B.legR.rotation.x * 0.35;
    B.hips.rotation.set(0, Math.sin(ph) * 0.06 * run, Math.sin(ph) * 0.04 * run);
    B.chest.rotation.set(Math.sin(t * 1.8) * 0.02 * up, -Math.sin(ph) * 0.08 * run, 0);
    B.head.rotation.set(0, Math.sin(t * 0.7) * 0.07 * (1 - run) * up, 0);
    B.foreL.rotation.x = -(0.15 + 0.45 * run) * up; B.foreR.rotation.x = -(0.15 + 0.45 * run) * up;
    B.skirt.rotation.set(run * 0.22 + Math.sin(t * 3) * 0.025, Math.sin(t * 1.6) * 0.06, 0);
    B.tail0.rotation.set(0.05 + 0.25 * run + Math.sin(t * 3.2) * 0.05, 0, Math.sin(t * 2) * 0.06);
    B.tail1.rotation.set(0.05 + 0.2 * run + Math.sin(t * 3.2 - 0.9) * 0.07, 0, Math.sin(t * 2 - 0.8) * 0.08);
    B.tail2.rotation.set(0.04 + 0.18 * run + Math.sin(t * 3.2 - 1.8) * 0.09, 0, Math.sin(t * 2 - 1.6) * 0.09);
    if (!dead) { const f = Math.sin(t * 2.4) * 0.08 - run * 0.15; wings[0].rotation.z = f; wings[1].rotation.z = -f; }
    halo.rotation.z = t * 0.5; if (staff.parent) staff.rotation.z = Math.sin(t * 1.4) * 0.04;
  };
  yield;
  return HR;
}
export { K as COLOURS }; // (its colour table: a costume recolours it while a look is built, render.js dressSteps; 2026-12-06)
