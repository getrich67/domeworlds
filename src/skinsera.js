// COPIED from Sealwatch src/sera.js by tools/port-sw.mjs: do not edit here (edit Sealwatch's, or the patch in port-sw.mjs).
// Sera, the Tide Singer, made the new way (2026-12-05; the user: "let's update the next hero, the same, hair one single
// mesh", and "make her eyes glow, but nicely"). The same sea-singer as Domeworlds' (whose copy in dw/heroes.js stays):
// a corset of sea-glass with a scallop of pearl over a glowing pearl at the heart, silver gorget and belt, scallop shells
// and fins on the shoulders, a crest of three silver fins, a skirt of scale petals in two layers, sea-glass greaves and
// bracers, fins of light on her back, three drops of water circling her, a halo of water. Now sculpted, with a face and
// softly glowing eyes, hair in ONE mesh (deep blue to sea-green, swept back, a lock by each cheek, two streams of water
// down her back that part at the ends), and bones: she still glides, her skirt and hair sway.
import * as THREE from 'three';
import { skinPalette } from './skinpal.js';
import { P, taper, both, cyl, cone, ball, ring, lathe, lit, oct } from './skinart.js';
import { ss, knot, tint, sculpt, noise } from './skinsculpt.js';
import { mats, kit, fuseAll, stroke, trunk, face, oneHairSteps, skinBodySteps, skeleton, runSteps } from './skinherokit.js';

const PI = Math.PI, H = PI / 2, TAU = 2 * PI;
const _e = new THREE.Color();
const K0 = { pearl: 0xd4f2ec, teal: 0x23a594, deep: 0x0f5f63, navy: 0x0c2232, navy2: 0x07131d, silver: 0xe8f2ff, silver2: 0x9aa8b8, hair: 0x2b3f9e, hair2: 0x18245e, tip: 0x37d2c4, skin: 0xe8ddd6, skin2: 0xc6b4ab, blush: 0xeab6b8, glow: 0x5ff0d0, glow2: 0x9ff6ff, crease: 0x3a2e36 };
let K = K0;
// a Domeworlds costume's colours: which of hers (or his) each palette key stands for (port-sw.mjs, from makeSera)
const ROLE = {'armor': 'pearl', 'teal': 'teal', 'deep': 'deep', 'suit': 'navy', 'gold': 'silver', 'hair': 'hair', 'tip': 'tip', 'glow': 'glow'};

export function sera(...a) { return runSteps(seraSteps(...a)); } // (built at once; seraSteps builds the same in small steps)
export function* seraSteps(cos = null) {
  K = skinPalette(K0, cos, ROLE);
  const group = new THREE.Group(), body = new THREE.Group(); group.add(body);
  yield;
  const PIECES = [], add = (kt, rule, off = null) => { for (const k in kt) for (const g of kt[k]) PIECES.push({ g, key: k, rule, off }); };
  yield;
  const T = trunk({ wx: [0.11, 0.135, 0.125, 0.1, 0.104, 0.138, 0.156, 0.148, 0.094, 0.048], fz: [0.08, 0.09, 0.09, 0.08, 0.085, 0.108, 0.115, 0.088, 0.058, 0.042], bz: [0.085, 0.095, 0.085, 0.075, 0.08, 0.09, 0.095, 0.085, 0.058, 0.042], y0: 0.88, y1: 1.52 });
  yield;
  const bust = (a, h) => 0.013 * (1 - ss(0, 0.2, Math.hypot(Math.abs(Math.sin(a)) - 0.36, h - 0.74))) * ss(-0.3, 0.3, Math.cos(a));
  yield;
  const b = kit();
  yield;
  // the suit, the corset of sea-glass (deep at the waist to pearl at the bust, silver at its edges)
  b.cl.push(T.body((c, v) => tint(c, K.navy, K.navy2, 0.3 + 0.2 * Math.sin(v.y * 120))), P(ball(0.105, 16, 10), K.navy, [0, 0.9, 0], [0, 0, 0], [1.05, 0.6, 0.85]));
  yield;
  b.ar.push(T.shell(0.18, 0.9, 0.014, (c, v, t) => { tint(c, K.deep, K.pearl, 0.9 * ss(0.1, 1, t) + 0.12 * (noise(v.x * 9, v.y * 9, v.z * 9) - 0.5)); if (t > 0.95 || t < 0.04) c.lerp(_e.set(K.silver), 0.85); }, bust));
  yield;
  // a gorget of silver lames, the scallop of pearl fanning up from the heart, the pearl of light, the belt and its clasp
  for (let i = 0; i < 2; i++) b.ar.push(P(new THREE.TorusGeometry(0.15 - i * 0.008, 0.014, 5, 24, PI), K.silver, [0, 1.445 - i * 0.042, 0], [H, 0, 0], [1, 1, 0.76]));
  yield;
  for (let i = 0; i < 7; i++) b.ar.push(P(cone(0.02, 0.15, 4), K.pearl, [Math.sin((i - 3) * 0.32) * 0.064, 1.3 + Math.cos((i - 3) * 0.32) * 0.064, 0.14], [0, 0, -(i - 3) * 0.32], [1, 1, 0.45], K.silver));
  yield;
  b.ar.push(P(ring(0.128, 0.02, 6, 30), K.silver, [0, 1.03, 0.004], [H, 0, 0], [1, 1, 0.76]), ...[0, 1, 2, 3, 4].map((i) => P(cone(0.018, 0.11, 4), K.silver, [0, 1.05, 0.105], [0, 0, (i - 2) * 0.42])));
  yield;
  b.gl.push(P(ball(0.036, 14, 10), lit(0xffffff, 2.2), [0, 1.285, 0.15]), P(ring(0.13, 0.006, 4, 30), lit(K.glow2, 2.2), [0, 1.47, 0], [H, 0, 0], [1, 1, 0.8]), P(ring(0.132, 0.006, 4, 30), lit(K.glow2, 2.2), [0, 1.03, 0.004], [H, 0, 0], [1, 1, 0.78]));
  yield;
  b.soft.push(P(ball(0.07, 12, 8), lit(K.glow, 0.5), [0, 1.285, 0.15], [0, 0, 0], [1, 1, 0.35]));
  yield;
  for (const s of [1, -1]) { let prev = null; for (let i = 0; i <= 5; i++) { const t = i / 5, hh = 0.32 + 0.45 * t, a = s * (0.95 - 0.35 * t), p = T.at(hh, a, 0.019 + bust(a, hh)), q = new THREE.Vector3(p[0], p[1], p[2]); if (prev) b.gl.push(stroke(prev, q, 0.004, lit(K.glow2, 2))); prev = q; } }
  yield;
  // shoulders: two scallop shells each, a fin of silver sweeping up and back with a point of light
  for (const s of [1, -1]) {
    for (let i = 0; i < 2; i++) { const g = sculpt(new THREE.SphereGeometry(1, 18, 8, 0, TAU, 0, H), (v, u) => { const r = 1 + 0.05 * Math.pow(Math.abs(Math.sin(Math.atan2(u.x, u.z) * 7)), 0.5); v.set(u.x * (0.115 - i * 0.026) * 1.1 * r, u.y * (0.115 - i * 0.026) * 0.7, u.z * (0.115 - i * 0.026) * r); return 0; }, (c, v, u) => tint(c, i ? K.teal : K.pearl, i ? K.deep : K.silver, 0.6 - 0.5 * u.y + 0.15 * Math.pow(Math.abs(Math.sin(Math.atan2(u.x, u.z) * 7)), 3))); g.rotateZ(-s * (0.45 + i * 0.2)); g.translate(s * (0.24 + i * 0.03), 1.43 - i * 0.05, 0); b.ar.push(g); }
    b.ar.push(P(cone(0.028, 0.28, 4), K.silver, [s * 0.3, 1.57, -0.05], [-0.35, 0, -s * 0.6], [1, 1, 1], K.pearl)); b.gl.push(P(oct(0.02), lit(0xffffff, 2.4), [s * 0.375, 1.69, -0.1]));
  }
  yield;
  // neck, the face and its glowing eyes, the pearl on the brow, the crest of three silver fins
  const fc = face({ hc: [0, 1.675, 0.012], hr: [0.112, 0.136, 0.126], skin: K.skin, skin2: K.skin2, blush: K.blush, crease: K.crease, eye: K.glow, eye2: 0x168c80, lash: 0x1b2244, chin: 0.38 });
  yield;
  b.sk.push(sculpt(lathe([[0.04, 1.49], [0.038, 1.55], [0.044, 1.6]], 16), () => 0, (c) => c.set(K.skin)), fc.skin()); fc.eyes(b, { lids: false }); fc.brows(b, { c: 0x22306e, c2: 0x141c4a, w: 0.05, arch: 0.05, lift: 0.012 }); // (fine arched brows, the deep blue of her hair; no lid lines: the user, 2026-12-05)
  yield;
  { const u = new THREE.Vector3(0, 0.5, 0.86).normalize(), p = new THREE.Vector3(); fc.at(p, u, false); b.gl.push(P(oct(0.02), lit(0xffffff, 2.4), [p.x, p.y + 0.012, p.z + 0.03], [0, 0, 0], [1, 1.4, 0.6])); }
  yield;
  b.ar.push(P(cone(0.03, 0.3, 4), K.silver, [0, 1.9, -0.05], [-0.55, 0, 0], [1, 1, 1], K.pearl), ...both((s) => [P(cone(0.023, 0.22, 4), K.silver, [s * 0.085, 1.86, -0.035], [-0.4, 0, -s * 0.55], [1, 1, 1], K.pearl)]));
  yield;
  add(b, 'torso');
  yield;
  // the hair: one mesh. Swept back from the face, a lock by each cheek, two streams of water down her back that part at the ends
  const tieD = new THREE.Vector3(0, 0.2, -1).normalize(), tp = new THREE.Vector3(); fc.at(tp, tieD, false); tp.addScaledVector(tieD, 0.03);
  yield;
  const curve = new THREE.CatmullRomCurve3([tp.clone(), tp.clone().add(new THREE.Vector3(0, -0.04, -0.06)), new THREE.Vector3(0, 1.48, -0.215), new THREE.Vector3(0.01, 1.28, -0.235), new THREE.Vector3(0, 1.1, -0.215), new THREE.Vector3(0.01, 0.94, -0.18)]);
  yield;
  const hair = yield* oneHairSteps({ fc, tie: tieD, curve,
    hl: (ph) => knot([0, 0.6, 1.2, 1.6, 2.4, PI], [0.56, 0.42, -0.02, -0.32, -0.6, -0.7], Math.abs(ph)),
    hang: (ph, el0) => { const lw = Math.exp(-(((Math.abs(ph) - 1.02) / 0.24) ** 2)); return [el0 - 0.07 + (-1.75 - el0 + 0.07) * lw, 0]; },
    radius: (s) => 0.06 * (1 - 0.75 * Math.pow(s, 1.3)) * (1 + 0.2 * Math.exp(-(((s - 0.08) / 0.07) ** 2))),
    section: (f, s) => { const c = Math.cos(f), part = ss(0.35, 1, s); return [1.45, 0.62 * (1 + (Math.pow(Math.abs(c), 0.6) - 1) * ss(0.5, 0.95, s)), Math.tanh(c * 6) * 0.05 * part]; },
    paint: (c, s, q, f) => { if (s >= 0) tint(c, K.hair, K.tip, ss(0.3, 1, s) + 0.12 * Math.pow(Math.abs(Math.sin(f * 9)), 3)); else { tint(c, K.hair, K.hair2, 0.25 * Math.pow(Math.abs(Math.sin(f * 16)), 3)); c.lerp(_e.set(K.tip), 0.75 * ss(0.84, 1, q)); c.lerp(_e.set(0x6a7ad8), 0.28 * (1 - ss(0, 0.1, Math.abs(q - 0.3)))); } } });
  yield;
  PIECES.push({ g: hair.geo, key: 'hair', rule: 'hair', off: null });
  yield;
  { const p = curve.getPointAt(0.13), tg = curve.getTangentAt(0.13), g = ring(0.06, 0.009, 6, 24); g.scale(1.45, 0.65, 1); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), tg)); PIECES.push({ g: P(g, K.silver, [p.x, p.y, p.z]), key: 'ar', rule: 'hair', off: null }); }
  yield;
  // the skirt: two layers of scale petals with rounded tips, midnight under sea-green, flaring at the hem, beads of silver
  const sk = kit();
  yield;
  const petal = (w0, len, r0, flare, a, c1, c2) => { const g = sculpt(new THREE.PlaneGeometry(1, 1, 4, 10), (v, u) => { const k = 0.5 - u.y, tip = k > 0.78 ? Math.sqrt(Math.max(0, 1 - ((k - 0.78) / 0.22) ** 2)) : 1, w = w0 * (1 + 0.9 * k) * tip; v.set(u.x * w, -k * len, r0 + flare * k * k + 0.02 * k - 0.4 * (u.x * w) ** 2); return 0; }, (c, v, u) => tint(c, c1, c2, 0.5 - u.y)); g.rotateY(a); return g; };
  yield;
  for (let i = 0; i < 10; i++) sk.cl2.push(petal(0.13, 0.46, 0.125, 0.15, (i / 10) * TAU + 0.31, K.navy, K.deep));
  yield;
  for (let i = 0; i < 10; i++) sk.cl2.push(petal(0.15, 0.54, 0.142, 0.19, (i / 10) * TAU, K.tip, K.teal));
  yield;
  for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU; sk.ar.push(P(ball(0.016, 8, 6), K.silver, [Math.sin(a) * 0.35, -0.51, Math.cos(a) * 0.35])); }
  yield;
  add(sk, 'skirt', new THREE.Vector3(0, 1.0, 0));
  yield;
  // legs: slender, silver at the knee, sea-glass greaves with a ring of light, silver boots with a fin at the heel
  const SK = skeleton(body, { hip: 0.92, spine: 1.06, chest: 1.26, neck: 1.5, sx: 0.25, sy: 1.4, lx: 0.1 }), B = SK.B;
  yield;
  for (const [n, x] of [['L', -0.1], ['R', 0.1]]) {
    const p = kit();
    p.cl.push(sculpt(lathe([[0.001, 0.05], [0.074, 0], [0.076, -0.12], [0.058, -0.4], [0.05, -0.46], [0.052, -0.6], [0.042, -0.82], [0.001, -0.84]].sort((a, c) => a[1] - c[1]), 14), (v, u) => { if (u.z < 0 && u.y < -0.46 && u.y > -0.72) v.z *= 1.18; return 0; }, (c, v) => tint(c, K.navy, K.navy2, 0.3 + 0.2 * Math.sin(v.y * 120))));
    { const g = sculpt(new THREE.SphereGeometry(1, 14, 8, 0, TAU, 0, 1.8), (v, u) => { v.set(u.x * 0.055, u.y * 0.055, u.z * 0.042); return 0; }, (c, v, u) => tint(c, K.silver, K.silver2, 0.5 - 0.5 * u.y)); g.rotateX(H - 0.15); g.translate(0, -0.45, 0.04); p.ar.push(g); }
    p.ar.push(sculpt(new THREE.CylinderGeometry(0.062, 0.05, 0.3, 18, 4, true), (v, u) => { const a = Math.atan2(u.x, u.z), kk = 1 + 0.1 * (1 - ss(0, 0.5, Math.abs(a))); v.x *= kk; v.z *= kk; v.y -= 0.65; return 0; }, (c, v, u) => { tint(c, K.deep, K.teal, 0.5 - u.y); if (Math.abs(u.y) > 0.42) c.lerp(_e.set(K.silver), 0.8); }));
    p.ar.push(sculpt(new THREE.SphereGeometry(1, 18, 12), (v, u) => { v.set(u.x * 0.05, -0.845 + Math.max(u.y, -0.55) * 0.055, 0.035 + u.z * (u.z > 0 ? 0.115 : 0.06)); return 0; }, (c, v, u) => tint(c, K.silver, K.silver2, 0.4 * ss(0.4, -0.5, u.y))), P(cone(0.026, 0.17, 4), K.silver, [0, -0.79, -0.085], [-2.2, 0, 0], [1, 1, 1], K.pearl));
    p.gl.push(P(ring(0.06, 0.009, 4, 18), lit(0xffffff, 2.2), [0, -0.56, 0], [H, 0, 0]));
    add(p, 'leg' + n, new THREE.Vector3(x, 0.92, 0));
  }
  yield;
  // arms: navy sleeves, silver elbows, sea-glass bracers with a fin of silver, a ring of light at the wrist, bare hands
  for (const [n, s] of [['L', -1], ['R', 1]]) {
    const p = kit();
    p.cl.push(sculpt(lathe([[0.001, 0.05], [0.052, 0], [0.05, -0.12], [0.042, -0.26], [0.04, -0.3], [0.038, -0.46], [0.033, -0.5], [0.001, -0.52]].sort((a, c) => a[1] - c[1]), 14), () => 0, (c, v) => tint(c, K.navy, K.navy2, 0.3 + 0.2 * Math.sin(v.y * 120))));
    p.ar.push(P(ball(0.048, 12, 8), K.silver, [0, -0.29, -0.006], [0, 0, 0], [1, 1, 0.9], K.silver2));
    p.ar.push(sculpt(new THREE.CylinderGeometry(0.05, 0.043, 0.17, 16, 3, true), (v, u) => { const a = Math.atan2(u.x, u.z), kk = 1 + 0.12 * (1 - ss(0, 0.6, Math.abs(a))); v.x *= kk; v.z *= kk; v.y -= 0.41; return 0; }, (c, v, u) => { tint(c, K.deep, K.teal, 0.5 - u.y); if (Math.abs(u.y) > 0.4) c.lerp(_e.set(K.silver), 0.8); }), P(cone(0.02, 0.22, 3), K.silver, [s * 0.05, -0.38, -0.03], [0, 0, s * 0.35], [1, 1, 1], K.pearl));
    p.gl.push(P(ring(0.045, 0.008, 4, 16), lit(0xffffff, 2.2), [0, -0.505, 0], [H, 0, 0]));
    p.sk.push(sculpt(new THREE.SphereGeometry(1, 12, 10), (v, u) => { v.set(u.x * 0.032, -0.53 + u.y * 0.038, 0.008 + u.z * 0.022); return 0; }, (c) => c.set(K.skin)));
    for (const k of [-1, 0, 1]) p.sk.push(...taper([k * 0.015, -0.555, 0.012], [k * 0.016, -0.598, 0.03], 0.0085, 0.007, K.skin, null, 6));
    p.sk.push(...taper([0.025, -0.53, 0.018], [0.02, -0.562, 0.044], 0.0082, 0.007, K.skin, null, 6));
    add(p, 'arm' + n, new THREE.Vector3(s * 0.25, 1.4, 0));
  }
  yield;
  // the bones that are hers: the skirt, and the hair's two streams (tied together; they part at the ends)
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
  // what stays whole: fins of light on her back, the drops circling her, the halo, the pearl that follows her, the ring, the staff
  const M = mats(), wings = [];
  yield;
  for (const s of [-1, 1]) {
    const w = new THREE.Group(); w.position.set(s * 0.08, 1.38 - 1.26, -0.12); B.chest.add(w);
    const spines = [], tips = [];
    for (let j = 0; j < 5; j++) { const len = 0.95 - j * 0.12, a = -s * (0.25 + j * 0.3), g = cone(0.012, len, 4); g.translate(0, len / 2, 0); spines.push(P(g, lit(0xffffff, 1.6), [0, 0, 0], [0, 0, a])); tips.push(new THREE.Vector3(-Math.sin(a) * len, Math.cos(a) * len, 0)); }
    const pos = [], col = [], c0 = new THREE.Color(0x3ff0d8).multiplyScalar(0.55), c1 = new THREE.Color(0x0a4a50).multiplyScalar(0.3);
    for (let j = 0; j < tips.length - 1; j++) { const a = tips[j], bb = tips[j + 1], m = a.clone().add(bb).multiplyScalar(0.42); for (const [p, q] of [[a, m], [m, bb]]) { pos.push(0, 0, 0, p.x, p.y, p.z, q.x, q.y, q.z); col.push(c0.r, c0.g, c0.b, c1.r, c1.g, c1.b, c1.r, c1.g, c1.b); } }
    const mg = new THREE.BufferGeometry(); mg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); mg.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); mg.computeVertexNormals();
    w.add(new THREE.Mesh(mg, M.soft), new THREE.Mesh(fuseAll(spines), M.gl)); w.rotation.x = -1.05; wings.push(w);
  }
  yield;
  const orbs = new THREE.Group(); orbs.position.set(0, 1.1, 0); body.add(orbs); const drops = [];
  yield;
  for (let i = 0; i < 3; i++) { const d = new THREE.Group(); d.add(new THREE.Mesh(fuseAll([P(ball(0.04, 10, 8), lit(0xffffff, 2.2), [0, 0, 0], [0, 0, 0], [1, 1.25, 1])]), M.gl), new THREE.Mesh(fuseAll([P(ball(0.085, 10, 8), new THREE.Color(0x1a6a64))]), M.soft)); orbs.add(d); drops.push(d); }
  yield;
  const hs = [P(ring(0.2, 0.011, 6, 44), lit(K.glow2, 2.2))]; for (let i = 0; i < 8; i++) hs.push(P(oct(0.022), lit(0xffffff, 2.2), [Math.cos((i / 8) * TAU) * 0.2, Math.sin((i / 8) * TAU) * 0.2, 0], [0, 0, (i / 8) * TAU], [1, 1.5, 1]));
  yield;
  const halo = new THREE.Mesh(fuseAll(hs), M.gl); halo.position.set(0, 1.98 - 1.5, -0.06); halo.rotation.x = H - 0.25; B.head.add(halo);
  yield;
  const crystal = new THREE.Mesh(fuseAll([P(ball(0.07, 14, 10), lit(K.glow, 2.4), [0, 0, 0], [0, 0, 0], [0.8, 1.3, 0.8])]), M.gl); crystal.position.set(0.45, 1.75, 0); group.add(crystal);
  yield;
  const fr = new THREE.Mesh(new THREE.RingGeometry(0.48, 0.6, 40).rotateX(-H), new THREE.MeshBasicMaterial({ color: new THREE.Color(K.glow).multiplyScalar(1.4), transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false })); fr.position.y = 0.04; group.add(fr);
  yield;
  const staff = new THREE.Group(); staff.position.set(0, -0.07, 0.04); staff.rotation.x = -0.25; B.handR.add(staff);
  yield;
  staff.add(new THREE.Mesh(fuseAll([P(cyl(0.017, 0.017, 1.55, 8), K.silver, [0, 0.18, 0]), P(new THREE.TorusGeometry(0.13, 0.02, 6, 28, PI * 1.35), K.silver, [0, 1.0, 0], [0, 0, -PI * 0.175 + PI], [1, 1, 1], K.pearl), P(cone(0.03, 0.12, 4), K.silver, [0, -0.63, 0], [PI, 0, 0])]), M.ar), new THREE.Mesh(fuseAll([P(ball(0.062, 14, 10), lit(0xffffff, 2.2), [0, 1.0, 0])]), M.gl));
  yield;
  const HR = { group, phase: 0, fall: 0, parts: { body, legL: B.legL, legR: B.legR, armL: B.armL, armR: B.armR, crystal, halo, ring: fr, wings, staff, fore: new Map([[B.armL, B.foreL], [B.armR, B.foreR]]), bones: B } };
  yield;
  // she glides: a short stride, floating a hand above the ground, toes pointed; the skirt sways, the hair ripples like water,
  // the drops circle her
  HR.parts.anim = (t, run, dt, dead) => {
    const ph = HR.phase, c = Math.cos(ph), up = dead ? 0 : 1;
    if (!dead) { B.legL.rotation.x *= 0.5; B.legR.rotation.x *= 0.5; body.position.y += 0.06 + Math.sin(t * 2.2) * 0.035; }
    // a knee bends while its leg swings forward through the air (its rotation.x falling: cos(phase) < 0 for the left leg), and is near straight while the foot is down and pushes back; the other way round they walked as if backwards (the user, 2026-12-05)
    const kL = up * (run * (0.05 + 0.5 * Math.max(0, -c)) + 0.08), kR = up * (run * (0.05 + 0.5 * Math.max(0, c)) + 0.08);
    B.shinL.rotation.x = kL; B.shinR.rotation.x = kR; B.footL.rotation.x = 0.35 * up - kL * 0.3; B.footR.rotation.x = 0.35 * up - kR * 0.3;
    B.hips.rotation.set(0, Math.sin(ph) * 0.05 * run, Math.sin(t * 1.3) * 0.02 * up);
    B.chest.rotation.set(Math.sin(t * 1.8) * 0.02 * up, -Math.sin(ph) * 0.07 * run, 0);
    B.head.rotation.set(0, Math.sin(t * 0.7) * 0.07 * (1 - run) * up, Math.sin(t * 1.1) * 0.03 * up);
    B.foreL.rotation.x = -(0.15 + 0.4 * run) * up; B.foreR.rotation.x = -(0.15 + 0.4 * run) * up;
    B.skirt.rotation.set(run * 0.25 + Math.sin(t * 3) * 0.03, Math.sin(t * 1.7) * 0.08, 0);
    B.tail0.rotation.set(0.05 + 0.22 * run + Math.sin(t * 3.4) * 0.05, 0, Math.sin(t * 2.1) * 0.06);
    B.tail1.rotation.set(0.05 + 0.2 * run + Math.sin(t * 3.4 - 0.9) * 0.08, 0, Math.sin(t * 2.1 - 0.8) * 0.08);
    B.tail2.rotation.set(0.04 + 0.18 * run + Math.sin(t * 3.4 - 1.8) * 0.1, 0, Math.sin(t * 2.1 - 1.6) * 0.1);
    orbs.rotation.y = t * 1.4; drops.forEach((d, i) => { const a = (i / 3) * TAU; d.position.set(Math.cos(a) * 0.62, Math.sin(t * 2.6 + i * 2) * 0.22 + (i - 1) * 0.18, Math.sin(a) * 0.62); });
  };
  yield;
  return HR;
}
export { K as COLOURS }; // (its colour table: a costume recolours it while a look is built, render.js dressSteps; 2026-12-06)
