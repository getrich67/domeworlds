// COPIED from Sealwatch src/ysra.js by tools/port-sw.mjs: do not edit here (edit Sealwatch's, or the patch in port-sw.mjs).
// Ysra, the Warm-Blooded, made the new way (2026-12-05; the user: "new heroes to make ... Ysra and Ilen"). From Domeworlds
// (makeYsra; its copy in dw/heroes.js is her light body): a young Draco who refused the cold signal. Amber scales, a cream
// belly, a crest of soft horns, a red wrap at her shoulders, a tail, an ember of the old warmth in her left hand, embers
// drifting round her. Now sculpted: a Draco's head with a short snout, golden eyes that glow softly under fine ridges of
// darker scale, horns that curve back; the belly ridged, plates down her back and her tail; clawed hands and feet; and
// bones: her tail sways in four parts, the wrap's end swings, the ember turns in her hand. In a match the ember is put
// away (parts.staff); the drifting embers stay.
import * as THREE from 'three';
import { skinPalette } from './skinpal.js';
import { P, taper, box, cyl, cone, ball, ring, lathe, lit, oct } from './skinart.js';
import { ss, knot, tint, sculpt, noise } from './skinsculpt.js';
import { mats, kit, fuseAll, stroke, tube, trunk, skinBodySteps, skeleton, runSteps } from './skinherokit.js';

const PI = Math.PI, H = PI / 2, TAU = 2 * PI;
const _e = new THREE.Color();
const K0 = { scale: 0xf29c4a, scale2: 0xcc7a3a, scale3: 0x9a5426, belly: 0xffe0b0, belly2: 0xe2b884, wrap: 0x9a2a20, wrap2: 0x5e1610, horn: 0xf4e2c0, horn2: 0xc4a87a, claw: 0x4a2a1a, glow: 0xffa860, glow2: 0xffe6c0, ember: 0xffc070, eye: 0xffc030, eye2: 0xb86a10, crease: 0x6a3418 };
let K = K0;
// a Domeworlds costume's colours: which of hers (or his) each palette key stands for (port-sw.mjs, from makeYsra)
const ROLE = {'suit': 'scale', 'suit2': 'scale2', 'gold': 'belly', 'armor': 'wrap', 'hair': 'horn', 'boot': 'claw', 'glow': 'glow'};
// a soft lattice of scales: 0 at a scale's middle, toward 1 at its rim (the colour darkens there)
const scales = (a, y, n = 9, m = 34) => Math.pow(Math.abs(Math.sin(a * n + y * m) * Math.sin(a * n - y * m)), 0.6);

export function ysra(...a) { return runSteps(ysraSteps(...a)); } // (built at once; ysraSteps builds the same in small steps)
export function* ysraSteps(cos = null) {
  K = skinPalette(K0, cos, ROLE);
  const group = new THREE.Group(), body = new THREE.Group(); group.add(body);
  yield;
  const PIECES = [], add = (kt, rule, off = null) => { for (const k in kt) for (const g of kt[k]) PIECES.push({ g, key: k, rule, off }); };
  yield;
  const T = trunk({ wx: [0.13, 0.142, 0.13, 0.116, 0.128, 0.148, 0.158, 0.152, 0.1, 0.05], fz: [0.098, 0.102, 0.098, 0.092, 0.1, 0.114, 0.118, 0.096, 0.066, 0.046], bz: [0.096, 0.104, 0.094, 0.088, 0.092, 0.098, 0.104, 0.094, 0.064, 0.046], y0: 0.88, y1: 1.52 });
  yield;
  const b = kit();
  yield;
  // the body: amber scales, deeper at the waist; a cream belly down the front, ridged across like a Draco's
  b.cl.push(T.shell(0.0, 1.0, 0.004, (c, v, t, a) => { const fr = 1 - ss(0.38, 0.62, Math.abs(a)), bel = fr * ss(0.05, 0.16, t) * (1 - ss(0.86, 0.95, t)); tint(c, K.scale2, K.scale, 0.15 + 0.75 * ss(0.05, 0.8, t)); c.lerp(_e.set(K.scale3), 0.32 * scales(a, t)); c.lerp(_e.set(K.belly), bel); c.lerp(_e.set(K.belly2), bel * 0.45 * Math.pow(Math.abs(Math.sin(t * 38)), 6)); }, (a, h) => 0.006 * (1 - ss(0.3, 0.6, Math.abs(a))) * ss(0.1, 0.3, h) * (1 - ss(0.8, 0.95, h))), P(ball(0.12, 16, 10), K.scale2, [0, 0.9, 0], [0, 0, 0], [1.05, 0.6, 0.85]));
  yield;
  // plates down her back, small and soft
  for (let i = 0; i < 5; i++) { const h = 0.86 - i * 0.16, p = T.at(h, PI, 0.0), g = P(cone(0.026 - i * 0.002, 0.075 - i * 0.006, 4), K.scale3, [0, 0, 0], [0, PI / 4, 0], [1, 1, 0.55], K.scale2); g.rotateX(-1.05); g.translate(p[0], p[1], p[2] - 0.01); b.ar.push(g); }
  yield;
  // the red wrap round her shoulders: soft cloth in folds
  b.cl.push(sculpt(new THREE.TorusGeometry(0.188, 0.046, 10, 40), (v, u) => { const a = Math.atan2(u.y, u.x), f = 1 + 0.16 * Math.sin(a * 7) * Math.sin(a * 3 + 1), d = Math.hypot(u.x, u.y), k = (d - 0.188) * f; v.set(Math.cos(a) * (0.188 + k), Math.sin(a) * (0.188 + k), u.z * f); return 0; }, (c, v, u) => { const a = Math.atan2(u.y, u.x); tint(c, K.wrap, K.wrap2, 0.2 + 0.45 * Math.max(0, -Math.sin(a * 7) * Math.sin(a * 3 + 1)) + 0.25 * ss(0.01, -0.04, u.z)); }).rotateX(H).scale(1, 1, 0.84).translate(0, 1.43, 0.004));
  yield;
  // neck (scaled, a little thick: a Draco's)
  b.sk.push(sculpt(lathe([[0.052, 1.5], [0.05, 1.56], [0.056, 1.61]], 16), () => 0, (c, v) => { tint(c, K.scale, K.scale2, 0.3); }));
  yield;
  add(b, 'torso');
  yield;
  // the wrap's end hanging down her back, a little to the left; it swings
  const wk = kit();
  yield;
  wk.cl2.push(sculpt(new THREE.PlaneGeometry(1, 1, 3, 10), (v, u) => { const t = 0.5 - u.y, y = 1.42 - t * 0.36, hh = (y - 0.88) / 0.64, x = -0.07 + u.x * (0.13 + 0.03 * t) + 0.04 * t, wxh = Math.abs(T.at(hh, H, 0)[0]) || 0.15, aa = PI - Math.asin(Math.max(-1, Math.min(1, x / wxh))), p = T.at(hh, aa, 0.022 + 0.02 * t); v.set(p[0], y, p[2] + 0.004 * Math.sin(u.x * 9)); return 0; }, (c, v, u) => tint(c, K.wrap, K.wrap2, 0.2 + 0.3 * (0.5 - u.y) + 0.2 * Math.pow(Math.abs(Math.sin(u.x * 9)), 3))));
  yield;
  add(wk, 'wrap');
  yield;
  // the head: a Draco's, round at the crown, a short snout, cream beneath; nostrils, the line of the mouth
  const HC = new THREE.Vector3(0, 1.68, 0.01);
  yield;
  const headAt = (v, u) => { const f = ss(0.15, 0.9, u.z) * (1 - ss(0.2, 0.62, u.y)) * (1 - ss(0.55, 0.95, Math.abs(u.x))), low = ss(-0.1, -0.9, u.y); v.set(HC.x + u.x * 0.118 * (1 - 0.38 * f) * (1 - 0.2 * low), HC.y + u.y * 0.13 - 0.018 * f - 0.012 * low * (1 - f), HC.z + u.z * 0.126 + 0.088 * f * (1 - 0.45 * ss(-0.2, -0.9, u.y))); return f; };
  yield;
  const hd = kit();
  yield;
  hd.sk.push(sculpt(new THREE.SphereGeometry(1, 32, 24), headAt, (c, v, u, f) => { const under = ss(-0.05, -0.5, u.y) * ss(-0.2, 0.4, u.z); tint(c, K.scale, K.scale2, 0.15 + 0.25 * ss(0.3, -0.6, u.z)); c.lerp(_e.set(K.scale3), 0.25 * scales(Math.atan2(u.x, u.z), u.y * 0.4, 7, 22) * (1 - f)); c.lerp(_e.set(K.belly), Math.max(under, 0.85 * f * ss(-0.05, -0.32, u.y))); c.lerp(_e.set(K.crease), 0.75 * f * (1 - ss(0.012, 0.04, Math.abs(u.y + 0.27))) * ss(0.4, 0.75, u.z)); }));
  yield;
  const onHead = (d, out = 0) => { const v = new THREE.Vector3(), u = d.clone().normalize(); headAt(v, u); return v.addScaledVector(v.clone().sub(HC).normalize(), out); };
  yield;
  for (const s of [1, -1]) hd.ar.push(P(ball(0.0075, 8, 6), K.crease, onHead(new THREE.Vector3(s * 0.12, -0.2, 1), -0.002).toArray(), [0, 0, 0], [1, 0.7, 1]));
  yield;
  // the eyes: golden, glowing softly (a bright core, a halo), set at the sides of the brow above the snout
  const toward = (g, d, p) => { g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), d)); return g.translate(p.x, p.y, p.z); };
  yield;
  for (const s of [1, -1]) {
    const E = new THREE.Vector3(s * 0.5, 0.16, 0.85).normalize(), p = onHead(E, 0.0);
    hd.gl.push(toward(sculpt(new THREE.SphereGeometry(1, 16, 10), (v, u) => { v.set(u.x * 0.023, u.y * 0.013 * (u.y > 0 ? 1 : 0.8) * (1 - 0.35 * u.x * u.x), u.z * 0.006); return 0; }, (c, v, u) => { const r = Math.hypot(u.x * 1.1, u.y * 2); c.copy(lit(0xffffff, 1.9)).lerp(_e.copy(lit(K.eye, 1.7)), ss(0.15, 0.6, r)).lerp(_e.copy(lit(K.eye2, 1.15)), ss(0.6, 1, r)); }).rotateZ(-s * 0.18), E, p));
    hd.soft.push(toward(sculpt(new THREE.SphereGeometry(1, 14, 8), (v, u) => { v.set(u.x * 0.036, u.y * 0.022, u.z * 0.004); return 0; }, (c, v, u) => c.copy(lit(K.eye, 0.42)).multiplyScalar(Math.pow(Math.max(0, 1 - Math.hypot(u.x, u.y)), 1.6))).rotateZ(-s * 0.18), E, onHead(E, 0.004)));
    // a fine ridge of darker scale over each eye (her brow), the inner end lower
    const B0 = onHead(new THREE.Vector3(s * 0.3, 0.36, 0.9), 0.002), B1 = onHead(new THREE.Vector3(s * 0.62, 0.36, 0.72), 0.002);
    hd.cl.push(...taper([B0.x, B0.y + 0.003, B0.z], [B1.x, B1.y - 0.002, B1.z], 0.0065, 0.0038, K.scale3, K.scale2, 6)); /* (the inner end a touch higher: a gentle look, not a frown) */
  }
  yield;
  // the crest of soft horns: one in the middle, two pairs beside it, all curving back, rounded at the tip
  const horn = (d0, len, r, lift, out) => { const p0 = onHead(d0, -0.01), dir = p0.clone().sub(HC).normalize(), back = new THREE.Vector3(0, 0, -1), side = new THREE.Vector3(Math.sign(d0.x) * out, 0, 0);
    const c = new THREE.CatmullRomCurve3([p0, p0.clone().addScaledVector(dir, len * 0.22).addScaledVector(back, len * 0.2).addScaledVector(side, len * 0.1), p0.clone().addScaledVector(dir, len * 0.3).addScaledVector(back, len * 0.6).addScaledVector(side, len * 0.22).add(new THREE.Vector3(0, lift * len, 0)), p0.clone().addScaledVector(dir, len * 0.22).addScaledVector(back, len * 1.0).addScaledVector(side, len * 0.3).add(new THREE.Vector3(0, lift * len * 0.4, 0))]);
    hd.cl.push(tube(c, r, 12, 0.32, 8, K.horn2, K.horn), P(ball(r * 0.33, 8, 6), K.horn, c.getPointAt(1).toArray())); }; /* (matte: as metal they read grey) */
  yield;
  horn(new THREE.Vector3(0, 0.9, -0.15), 0.17, 0.03, 0.15, 0);
  yield;
  for (const s of [1, -1]) { horn(new THREE.Vector3(s * 0.38, 0.82, -0.3), 0.14, 0.026, 0.12, 0.4); horn(new THREE.Vector3(s * 0.66, 0.5, -0.4), 0.1, 0.021, 0.05, 0.6); }
  yield;
  add(hd, 'head');
  yield;
  // the tail: from the small of her back, down and behind her, the tip lifting a little; amber above with darker bands,
  // cream beneath, small plates along its ridge
  const tailC = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0.99, -0.06), new THREE.Vector3(0, 0.93, -0.2), new THREE.Vector3(0, 0.82, -0.36), new THREE.Vector3(0, 0.71, -0.52), new THREE.Vector3(0, 0.64, -0.68), new THREE.Vector3(0, 0.65, -0.83)]);
  yield;
  const X = new THREE.Vector3(1, 0, 0), tq = new THREE.Vector3(), tn = new THREE.Vector3(), tp = new THREE.Vector3();
  yield;
  const tailR = (s) => 0.082 * (1 - 0.86 * Math.pow(s, 0.9));
  yield;
  const tk = kit();
  yield;
  tk.cl.push(sculpt(new THREE.CylinderGeometry(1, 1, 1, 16, 40, true), (v, u) => { const s = 0.5 - u.y, a = Math.atan2(u.x, u.z), r = tailR(s); tailC.getPointAt(s, tp); tailC.getTangentAt(s, tq); tn.crossVectors(X, tq).normalize(); v.copy(tp).addScaledVector(X, -Math.sin(a) * r) /* (-x: so its faces point out; +x turned it inside out) */.addScaledVector(tn, Math.cos(a) * r * (Math.cos(a) < 0 ? 0.88 : 1)); return 0; }, (c, v, u) => { const s = 0.5 - u.y, a = Math.atan2(u.x, u.z), under = ss(-0.2, -0.6, Math.cos(a)); tint(c, K.scale, K.scale2, 0.2 + 0.5 * Math.pow(Math.abs(Math.sin(s * 26)), 4)); c.lerp(_e.set(K.scale3), 0.25 * scales(a, s * 0.5, 5, 30)); c.lerp(_e.set(K.belly), under * 0.9); }));
  yield;
  { tailC.getPointAt(1, tp); tk.cl.push(P(ball(tailR(1), 10, 8), K.scale2, tp.toArray())); }
  yield;
  for (let i = 0; i < 6; i++) { const s = 0.14 + i * 0.12, r = tailR(s); tailC.getPointAt(s, tp); tailC.getTangentAt(s, tq); tn.crossVectors(X, tq).normalize(); const g = P(cone(0.02 * (1 - i * 0.1), 0.06 * (1 - i * 0.1), 4), K.scale3, [0, 0, 0], [0, PI / 4, 0], [0.55, 1, 1], K.scale2); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), tn.clone().addScaledVector(tq, -0.6).normalize())); g.translate(tp.x + tn.x * r * 0.9, tp.y + tn.y * r * 0.9, tp.z + tn.z * r * 0.9); tk.ar.push(g); }
  yield;
  add(tk, 'tail');
  yield;
  const SK = skeleton(body, { hip: 0.92, spine: 1.06, chest: 1.27, neck: 1.51, sx: 0.24, sy: 1.4, lx: 0.08 }), B = SK.B;
  yield;
  // arms: amber, a band of the red wrap at the elbow, clawed hands
  for (const [n, s] of [['L', -1], ['R', 1]]) {
    const p = kit();
    p.cl.push(sculpt(lathe([[0.001, 0.05], [0.052, 0], [0.05, -0.12], [0.044, -0.26], [0.042, -0.3], [0.04, -0.44], [0.034, -0.49], [0.001, -0.51]].sort((a, c) => a[1] - c[1]), 16), () => 0, (c, v) => { tint(c, K.scale, K.scale2, 0.15 + 0.5 * ss(-0.1, -0.48, v.y)); c.lerp(_e.set(K.scale3), 0.22 * scales(Math.atan2(v.x, v.z), v.y, 4, 40)); }));
    p.cl.push(P(ring(0.05, 0.014, 6, 18), K.wrap, [0, -0.3, 0], [H, 0, 0], [1, 1, 1], K.wrap2), P(ring(0.047, 0.01, 6, 18), K.wrap2, [0, -0.33, 0], [H, 0, 0]));
    p.sk.push(sculpt(new THREE.SphereGeometry(1, 12, 10), (v, u) => { v.set(u.x * 0.034, -0.53 + u.y * 0.04, 0.008 + u.z * 0.023); return 0; }, (c) => c.set(K.scale)));
    for (const k of [-1, 0, 1]) { p.sk.push(...taper([k * 0.016, -0.555, 0.012], [k * 0.017, -0.595, 0.028], 0.009, 0.0072, K.scale, null, 6)); p.ar.push(...taper([k * 0.017, -0.595, 0.028], [k * 0.018, -0.615, 0.042], 0.0068, 0.0016, K.claw, null, 5)); }
    p.sk.push(...taper([s * -0.026, -0.53, 0.018], [s * -0.021, -0.56, 0.042], 0.0084, 0.007, K.scale, null, 6)); p.ar.push(...taper([s * -0.021, -0.56, 0.042], [s * -0.02, -0.575, 0.054], 0.0066, 0.0016, K.claw, null, 5));
    add(p, 'arm' + n, new THREE.Vector3(s * 0.24, 1.4, 0));
  }
  yield;
  // legs: amber thighs, deeper shins, clawed feet
  for (const [n, x] of [['L', -0.08], ['R', 0.08]]) {
    const p = kit();
    p.cl.push(sculpt(lathe([[0.001, 0.05], [0.072, 0], [0.074, -0.12], [0.058, -0.4], [0.052, -0.46], [0.001, -0.5]].sort((a, c) => a[1] - c[1]), 14), () => 0, (c, v) => { tint(c, K.scale, K.scale2, 0.2 + 0.2 * ss(-0.1, -0.4, v.y)); c.lerp(_e.set(K.scale3), 0.22 * scales(Math.atan2(v.x, v.z), v.y, 5, 36)); }));
    p.cl.push(sculpt(lathe([[0.001, -0.42], [0.058, -0.43], [0.057, -0.52], [0.05, -0.64], [0.045, -0.8], [0.001, -0.82]].sort((a, c) => a[1] - c[1]), 14), () => 0, (c, v) => { tint(c, K.scale2, K.scale3, 0.2 + 0.3 * ss(-0.5, -0.8, v.y)); c.lerp(_e.set(K.scale3), 0.25 * scales(Math.atan2(v.x, v.z), v.y, 5, 36)); }));
    p.cl.push(sculpt(new THREE.SphereGeometry(1, 16, 10), (v, u) => { v.set(u.x * 0.054, -0.85 + Math.max(u.y, -0.55) * 0.05, 0.035 + u.z * (u.z > 0 ? 0.105 : 0.055)); return 0; }, (c, v, u) => tint(c, K.scale2, K.scale3, 0.3 * ss(0.4, -0.5, u.y))));
    for (const k of [-1, 0, 1]) p.ar.push(...taper([k * 0.026, -0.872, 0.12], [k * 0.032, -0.888, 0.165], 0.012, 0.002, K.claw, null, 5));
    add(p, 'leg' + n, new THREE.Vector3(x, 0.92, 0));
  }
  yield;
  SK.bone('wrap', B.chest, -0.06, 1.42 - 1.27, -0.12);
  yield;
  const TS = [0.0, 0.3, 0.55, 0.8], tpts = TS.map((s) => tailC.getPointAt(s));
  yield;
  SK.bone('tail0', B.hips, tpts[0].x, tpts[0].y - 0.92, tpts[0].z); for (let i = 1; i < 4; i++) SK.bone('tail' + i, B['tail' + (i - 1)], tpts[i].x - tpts[i - 1].x, tpts[i].y - tpts[i - 1].y, tpts[i].z - tpts[i - 1].z);
  yield;
  const TSAMP = Array.from({ length: 61 }, (_, i) => [i / 60, tailC.getPointAt(i / 60)]);
  yield;
  const rules = { ...SK.rules,
    head: () => [['head', 1]],
    wrap: (x, y) => { const w = ss(1.4, 1.22, y); return [['chest', 1 - w], ['wrap', w]]; },
    tail: (x, y, z) => { let best = 1e9, bs = 0; for (const [s, p] of TSAMP) { const d = (p.x - x) ** 2 + (p.y - y) ** 2 + (p.z - z) ** 2; if (d < best) { best = d; bs = s; } }
      const out = [['hips', 1 - ss(0.0, 0.08, bs)]]; for (let i = 0; i < 4; i++) { const a = TS[i], nx = TS[i + 1] ?? 9, pv = TS[i - 1] ?? -0.01; const w = bs < a ? ss(pv, a, bs) : 1 - ss(a, nx, bs); out.push(['tail' + i, Math.max(0, w) * ss(0.0, 0.08, bs)]); } return out; } };
  yield;
  yield* skinBodySteps(group, body, B, PIECES, rules);
  yield;
  // what stays whole: the ember of the old warmth in her left hand (it turns, its glow breathes), the embers drifting round
  // her, the empty halo mount, her star, the ring
  const M = mats();
  yield;
  const staff = new THREE.Group(); staff.position.set(0, -0.075, 0.035); B.handL.add(staff);
  yield;
  const ember = new THREE.Mesh(fuseAll([P(oct(0.055), lit(K.ember, 2.1), [0, 0, 0], [0, 0, 0], [1, 1.25, 1], lit(K.glow2, 2.3))]), M.gl); staff.add(ember);
  yield;
  const emberGlow = new THREE.Mesh(fuseAll([P(ball(0.13, 12, 10), lit(K.glow, 0.32), [0, 0, 0])]), M.soft); staff.add(emberGlow);
  yield;
  const motes = []; for (let i = 0; i < 4; i++) { const d = new THREE.Mesh(fuseAll([P(oct(0.026), lit(K.glow2, 2.1), [0, 0, 0], [0, 0, 0], [1, 1.4, 1], lit(K.glow, 2.2))]), M.gl); d.add(new THREE.Mesh(fuseAll([P(ball(0.06, 10, 8), lit(K.glow, 0.22), [0, 0, 0])]), M.soft)); body.add(d); motes.push(d); }
  yield;
  const halo = new THREE.Group(); halo.position.set(0, 1.7 - 1.51, 0); B.head.add(halo); // (an empty mount: the game turns and swells a hero's halo; her embers rise instead)
  yield;
  const crystal = new THREE.Mesh(fuseAll([P(oct(0.11), lit(K.glow, 2.4), [0, 0, 0], [0, 0, 0], [1, 1.6, 1])]), M.gl); crystal.position.set(0.45, 1.75, 0); group.add(crystal);
  yield;
  const fr = new THREE.Mesh(new THREE.RingGeometry(0.48, 0.6, 40).rotateX(-H), new THREE.MeshBasicMaterial({ color: new THREE.Color(K.glow).multiplyScalar(1.4), transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false })); fr.position.y = 0.04; group.add(fr);
  yield;
  const HR = { group, phase: 0, fall: 0, parts: { body, legL: B.legL, legR: B.legR, armL: B.armL, armR: B.armR, crystal, halo, ring: fr, tail: B.tail0, staff, fore: new Map([[B.armL, B.foreL], [B.armR, B.foreR]]), bones: B } };
  yield;
  // a light, quick step: the tail sways behind her in a wave, the wrap's end swings, the ember turns, embers rise round her
  HR.parts.anim = (t, run, dt, dead) => {
    const ph = HR.phase, c = Math.cos(ph), up = dead ? 0 : 1;
    if (!dead) { B.legL.rotation.x *= 0.85; B.legR.rotation.x *= 0.85; }
    // a knee bends while its leg swings forward through the air (its rotation.x falling: cos(phase) < 0 for the left leg), near straight while the foot is down
    const kL = up * (run * (0.1 + 0.85 * Math.max(0, -c)) + 0.05), kR = up * (run * (0.1 + 0.85 * Math.max(0, c)) + 0.05);
    B.shinL.rotation.x = kL; B.shinR.rotation.x = kR; B.footL.rotation.x = -kL * 0.5 - B.legL.rotation.x * 0.35; B.footR.rotation.x = -kR * 0.5 - B.legR.rotation.x * 0.35;
    B.hips.rotation.set(0, Math.sin(ph) * 0.07 * run, Math.sin(ph) * 0.04 * run);
    B.chest.rotation.set(0.03 * up + Math.sin(t * 1.6) * 0.015 * up, -Math.sin(ph) * 0.08 * run, 0);
    B.head.rotation.set(0, Math.sin(t * 0.7) * 0.1 * (1 - run) * up, 0);
    B.foreL.rotation.x = -(0.3 + 0.4 * run) * up; B.foreR.rotation.x = -(0.2 + 0.4 * run) * up;
    const sw = run > 0.1 ? 7 : 2;
    B.tail0.rotation.set(up * (0.05 * run + Math.sin(t * 1.3) * 0.03), up * Math.sin(t * sw) * (0.15 + run * 0.2), 0);
    for (let i = 1; i < 4; i++) B['tail' + i].rotation.set(up * (-0.04 * run), up * Math.sin(t * sw - i * 0.7) * (0.14 + run * 0.08), 0);
    B.wrap.rotation.set(up * (run * 0.3 + Math.sin(t * 2.4) * 0.04), 0, 0);
    ember.rotation.y = t * 2; emberGlow.scale.setScalar(1 + 0.15 * Math.sin(t * 3.4));
    for (let i = 0; i < 4; i++) { const u = (t * 0.45 + i / 4) % 1, a = t * 1.3 + i * 1.6; motes[i].position.set(Math.cos(a) * 0.45, 0.85 + u * 1.15, Math.sin(a) * 0.45); motes[i].scale.setScalar(dead ? 0.001 : 1 - u * 0.65); }
    if (staff.parent) staff.rotation.x = -(B.armL.rotation.x + B.foreL.rotation.x) * 0.3;
  };
  yield;
  return HR;
}
export { K as COLOURS }; // (its colour table: a costume recolours it while a look is built, render.js dressSteps; 2026-12-06)
