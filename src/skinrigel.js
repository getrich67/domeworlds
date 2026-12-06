// COPIED from Sealwatch src/rigel.js by tools/port-sw.mjs: do not edit here (edit Sealwatch's, or the patch in port-sw.mjs).
// Rigel, the Hunter of Orion's Belt, made the new way (2026-12-05; the user: "do Rigel"). The same hunter as Domeworlds'
// (whose copy in dw/heroes.js stays): a fitted coat of hunter's blue over a silver chest-plate, his hood lying down on his
// shoulders, a crimson scarf, the Belt's three stars as a brooch over his heart, a silver pauldron on the left, a strap
// across his chest to the quiver of light-arrows on his back, coat tails parted at the front, tall boots, a longbow of blue
// crystal in his left hand with a string of light, a halo of the Belt's three stars. Now sculpted, with a face and softly
// glowing blue eyes, short dark hair in ONE mesh with a fringe swept to one side, an archer's bracer on his bow arm, and
// bones: the coat tails and the scarf's end stream as he runs. In a match the bow is put away (parts.staff).
import * as THREE from 'three';
import { skinPalette } from './skinpal.js';
import { P, taper, box, cyl, cone, ball, ring, lathe, lit, oct } from './skinart.js';
import { ss, knot, tint, sculpt, noise } from './skinsculpt.js';
import { mats, kit, fuseAll, stroke, tube, trunk, face, oneHairSteps, skinBodySteps, skeleton, runSteps } from './skinherokit.js';

const PI = Math.PI, H = PI / 2, TAU = 2 * PI;
const _e = new THREE.Color();
const K0 = { coat: 0x4a5aa8, coat2: 0x34407e, coat3: 0x262e5c, silver: 0xe6ecfa, silver2: 0x9aa6c8, plate: 0xa8b4d8, hair: 0x2c2640, hair2: 0x15111f, sheen: 0x5c5486, skin: 0xe8d2c2, skin2: 0xc4a490, blush: 0xd8a49c, boot: 0x2c3150, boot2: 0x1b1f36, scarf: 0x9a3a4e, scarf2: 0x5e2232, leather: 0x4a3430, leather2: 0x2c1e1c, glow: 0x7fa8ff, glow2: 0xcfe0ff, crease: 0x4a3a40 };
let K = K0;
// a Domeworlds costume's colours: which of hers (or his) each palette key stands for (port-sw.mjs, from makeRigel)
const ROLE = {'suit': 'coat', 'suit2': 'coat2', 'gold': 'silver', 'armor': 'plate', 'hair': 'hair', 'boot': 'boot', 'scarf': 'scarf', 'glow': 'glow'};

export function rigel(...a) { return runSteps(rigelSteps(...a)); } // (built at once; rigelSteps builds the same in small steps)
export function* rigelSteps(cos = null) {
  K = skinPalette(K0, cos, ROLE);
  const group = new THREE.Group(), body = new THREE.Group(); group.add(body);
  yield;
  const PIECES = [], add = (kt, rule, off = null) => { for (const k in kt) for (const g of kt[k]) PIECES.push({ g, key: k, rule, off }); };
  yield;
  const T = trunk({ wx: [0.13, 0.152, 0.146, 0.136, 0.146, 0.166, 0.182, 0.172, 0.104, 0.05], fz: [0.095, 0.104, 0.102, 0.097, 0.098, 0.11, 0.116, 0.097, 0.065, 0.045], bz: [0.095, 0.104, 0.097, 0.09, 0.098, 0.108, 0.116, 0.1, 0.065, 0.045], y0: 0.88, y1: 1.53 });
  yield;
  const chestR = (a, h) => 0.007 * (1 - ss(0, 0.22, Math.hypot(Math.abs(Math.sin(a)) - 0.34, h - 0.72))) * ss(-0.3, 0.3, Math.cos(a));
  yield;
  const b = kit();
  yield;
  // the coat (deep at the waist, hunter's blue above), the silver chest-plate over its front, the belt and its buckle
  b.cl.push(T.shell(0.0, 1.0, 0.004, (c, v, t) => tint(c, K.coat2, K.coat, ss(0.08, 0.85, t) + 0.1 * (noise(v.x * 11, v.y * 11, v.z * 11) - 0.5))), P(ball(0.12, 16, 10), K.coat2, [0, 0.9, 0], [0, 0, 0], [1.05, 0.6, 0.85]));
  yield;
  b.ar.push(T.shell(0.5, 0.87, 0.02, (c, v, t, a) => { tint(c, K.plate, K.silver, ss(0.05, 1, t)); if (t > 0.9 || t < 0.1 || Math.abs(Math.abs(a) - 0.98) < 0.05) c.lerp(_e.set(K.silver), 0.85); }, chestR, -1.04, 2.08));
  yield;
  b.ar.push(P(ring(0.147, 0.016, 6, 30), K.silver, [0, 1.04, 0.004], [H, 0, 0], [1, 1, 0.78], K.silver2));
  yield;
  { const bz = T.at(0.25, 0, 0.026)[2]; b.ar.push(P(box(0.05, 0.036, 0.012), K.silver, [0, 1.04, bz], [0, 0, 0], [1, 1, 1], K.silver2)); }
  yield;
  // the Belt's three stars as a brooch over his heart, each with a soft glow, a silver bar behind them
  const bz0 = T.at(0.69, -0.42, 0.02 + chestR(-0.42, 0.69))[2] + 0.004;
  yield;
  b.ar.push(P(box(0.11, 0.012, 0.008), K.silver, [-0.075, 1.334, bz0 - 0.003], [0, 0, -0.22]));
  yield;
  for (let i = -1; i <= 1; i++) {
    const x = -0.075 + i * 0.04, y = 1.334 + i * 0.009;
    b.gl.push(P(oct(0.016), lit(0xffffff, 2.2), [x, y, bz0 + 0.006], [0, 0, 0], [1, 1.3, 0.5], lit(K.glow2, 2)));
    b.soft.push(sculpt(new THREE.SphereGeometry(1, 10, 6), (v, u) => { v.set(x + u.x * 0.03, y + u.y * 0.03, bz0 + 0.012 + u.z * 0.003); return 0; }, (c, v, u) => c.copy(lit(K.glow, 0.22)).multiplyScalar(Math.pow(Math.max(0, 1 - Math.hypot(u.x, u.y)), 1.8))));
  }
  yield;
  // the strap across his chest, from the left hip up to the right shoulder (the quiver hangs from it behind)
  b.ar.push(sculpt(new THREE.PlaneGeometry(1, 1, 2, 22), (v, u) => {
    const t = u.y + 0.5, h = 0.18 + 0.8 * t, a = -0.78 + 1.75 * t, /* (-x is his left) */ w = -u.x * 0.085, hh = h + w * 0.9, aa = a + w * 0.7;
    const p = T.at(Math.min(0.97, hh), aa, 0.028 + chestR(aa, hh) + 0.014 * ss(0.4, 0.55, hh) * ss(0.92, 0.86, hh)); v.set(p[0], p[1], p[2]); return 0;
  }, (c, v, u) => { tint(c, K.leather, K.leather2, 0.3 + 0.4 * ss(0.3, 0.5, Math.abs(u.x))); if (Math.abs(Math.abs(u.x) - 0.36) < 0.05) c.lerp(_e.set(0xc8b090), 0.45); }));
  yield;
  // his hood, down: a soft roll round the back of the neck, deepest behind; the crimson scarf wound above it, its end hanging
  const roll = (R, rz, y, rOf, col) => sculpt(new THREE.PlaneGeometry(1, 1, 36, 10), (v, u) => {
    const th = (u.x + 0.5) * TAU, ph = (u.y + 0.5) * TAU, r = rOf(th), cx = Math.sin(th), cz = Math.cos(th);
    v.set(cx * (R + r * Math.cos(ph)), y + r * Math.sin(ph) * 0.9, cz * (R + r * Math.cos(ph)) * rz - 0.012); return 0;
  }, col);
  yield;
  b.cl2.push(roll(0.15, 0.92, 1.47, (th) => 0.004 + 0.058 * ss(0.12, 0.95, (1 - Math.cos(th)) / 2) * (1 + 0.12 * Math.sin(th * 5)), (c, v, u) => { const th = (u.x + 0.5) * TAU; tint(c, K.coat, K.coat2, 0.25 + 0.35 * Math.pow(Math.abs(Math.sin(th * 4)), 3) + 0.25 * ss(0.2, -0.3, Math.sin((u.y + 0.5) * TAU))); }));
  yield;
  b.cl.push(roll(0.06, 1, 1.535, (th) => 0.024 + 0.01 * ss(0.6, 1, Math.cos(th)), (c, v, u) => { const th = (u.x + 0.5) * TAU; tint(c, K.scarf, K.scarf2, 0.2 + 0.3 * Math.pow(Math.abs(Math.sin(th * 6 + u.y * 3)), 3)); }));
  yield;
  // the scarf's end, from the knot under his chin down over the chest-plate, fringed; on its own bone, so it streams
  const sc = kit();
  yield;
  sc.cl2.push(sculpt(new THREE.PlaneGeometry(1, 1, 3, 14), (v, u) => {
    const t = 0.5 - u.y, w = 0.05 + 0.012 * t, x = 0.05 + u.x * w + 0.02 * t, y = 1.49 - t * 0.3, p = T.at((y - 0.88) / 0.65, Math.atan2(x, 0.12) * 0.9, 0.05 + 0.02 * ss(0, 0.3, t));
    v.set(x, y, p[2] + 0.004); return 0;
  }, (c, v, u) => { const t = 0.5 - u.y; tint(c, K.scarf, K.scarf2, 0.25 + 0.3 * Math.pow(Math.abs(Math.sin(u.x * 9)), 2)); if (t > 0.9) c.lerp(_e.set(K.scarf2), 0.6 * Math.abs(Math.sin(u.x * 40))); }));
  yield;
  add(sc, 'scarf');
  yield;
  // the pauldron on his left: two silver lames edged bright; the right shoulder only coat
  for (let i = 0; i < 2; i++) { const r = 0.125 - i * 0.025, g = sculpt(new THREE.SphereGeometry(1, 18, 8, 0, TAU, 0, H), (v, u) => { v.set(u.x * r * 1.1, u.y * r * 0.7, u.z * r); return 0; }, (c, v, u) => { tint(c, i ? K.coat2 : K.plate, K.silver, 0.65 - 0.55 * u.y); c.lerp(_e.set(K.silver), 0.85 * ss(0.12, 0.04, u.y)); }); g.rotateZ(0.5 + i * 0.22); g.translate(-(0.26 + i * 0.03), 1.425 - i * 0.05, 0); b.ar.push(g); }
  yield;
  { const g = sculpt(new THREE.SphereGeometry(1, 14, 8, 0, TAU, 0, H), (v, u) => { v.set(u.x * 0.105, u.y * 0.062, u.z * 0.098); return 0; }, (c, v, u) => tint(c, K.coat, K.coat2, 0.6 - 0.5 * u.y)); g.rotateZ(-0.5); g.translate(0.252, 1.43, 0); b.cl.push(g); }
  yield;
  // neck, a young man's face, blue eyes that glow softly
  const fc = face({ hc: [0, 1.685, 0.012], hr: [0.114, 0.138, 0.128], skin: K.skin, skin2: K.skin2, blush: K.blush, crease: K.crease, eye: K.glow, eye2: 0x3a58d0, lash: 0x1a1626, chin: 0.26 });
  yield;
  b.sk.push(sculpt(lathe([[0.045, 1.5], [0.043, 1.56], [0.049, 1.61]], 16), () => 0, (c) => c.set(K.skin)), fc.skin()); fc.eyes(b, { lids: false }); fc.brows(b, { c: K.hair, c2: K.hair2, w: 0.075, arch: 0.035, tilt: 0.01 }); // (dark brows, like his hair)
  yield;
  add(b, 'torso');
  yield;
  // the hair: one mesh, short and dark, full on top, a fringe swept to his right over the brow, short over the ears and neck
  const tieD = new THREE.Vector3(0, -0.15, -1).normalize(), tp = new THREE.Vector3(); fc.at(tp, tieD, false); tp.addScaledVector(tieD, 0.024);
  yield;
  const curve = new THREE.CatmullRomCurve3([tp.clone(), tp.clone().add(new THREE.Vector3(0, -0.02, -0.016)), tp.clone().add(new THREE.Vector3(0, -0.05, -0.02))]);
  yield;
  const hair = yield* oneHairSteps({ fc, tie: tieD, curve, alpha: 0.5,
    hl: (ph) => knot([0, 0.5, 0.95, 1.3, 1.65, 2.3, PI], [0.52, 0.5, 0.32, 0.2, 0.12, -0.2, -0.42], Math.abs(ph)),
    hang: (ph, el0) => { const fr = Math.exp(-(((ph - 0.3) / 0.55) ** 2)) * ss(-0.55, 0.2, ph); return [el0 - 0.05 - 0.3 * fr, 0.42 * fr]; }, /* the fringe, from the parting on his left swept across to his right (+x), longest there */
    radius: (s) => 0.03 * (1 - 0.92 * s),
    capOff: (k, d) => { const top = ss(-0.1, 0.7, d.y), part = Math.exp(-(((Math.atan2(d.x, d.y) + 0.42) / 0.07) ** 2)) * ss(0.3, 0.8, d.y) * ss(-0.2, 0.3, d.z); return 0.004 + 0.02 * (1 - ss(0.5, 1, k)) * (0.6 + 0.4 * top) * (1 - 0.6 * part) + 0.006 * ss(0.3, 0, k); }, /* (a parting on his left: the hair dips there) */
    paint: (c, s, q, f) => { tint(c, K.hair, K.hair2, 0.15 + 0.35 * Math.pow(Math.abs(Math.sin(f * 22)), 3) + 0.15 * Math.pow(Math.abs(Math.sin(f * 7 + 2)), 5) + (s >= 0 ? 0.25 : 0.3 * ss(0.5, 0.05, q))); c.lerp(_e.set(K.sheen), 0.35 * (1 - ss(0, 0.12, Math.abs(q - 0.36)))); if (s < 0 && q < 0.8) { const ang = f; c.lerp(_e.set(K.sheen), 0.0 * ang); } } });
  yield;
  PIECES.push({ g: hair.geo, key: 'hair', rule: 'hair', off: null });
  yield;
  // the coat's tails: plates round the back and sides, parted at the front, a line of blue-white light at each hem
  const ct = kit();
  yield;
  const plate = (w0, len, r0, flare, a, c1, c2) => { const g = sculpt(new THREE.PlaneGeometry(1, 1, 3, 10), (v, u) => { const k = 0.5 - u.y, w = w0 * (1 + 0.45 * k); v.set(u.x * w, -k * len, r0 + flare * k * k + 0.02 * k - 0.3 * (u.x * w) ** 2); return 0; }, (c, v, u) => tint(c, c1, c2, 0.5 - u.y)); g.rotateY(a); return g; };
  yield;
  for (let i = 0; i < 8; i++) { const a = PI * 0.36 + (i / 7) * PI * 1.28, len = 0.66 - Math.abs(i - 3.5) * 0.025; ct.cl2.push(plate(0.17, len, 0.15, 0.16, a, K.coat, K.coat2)); const r = 0.15 + 0.16 + 0.02 + 0.006, g = cyl(0.004, 0.004, 0.19, 4); g.rotateZ(H); g.rotateY(a); ct.gl.push(P(g, lit(K.glow2, 1.8), [Math.sin(a) * r, -len + 0.012, Math.cos(a) * r])); }
  yield;
  add(ct, 'coat', new THREE.Vector3(0, 1.02, 0));
  yield;
  // legs: dark breeches, tall boots with silver cuffs, a ring of light at the ankle
  const SK = skeleton(body, { hip: 0.92, spine: 1.06, chest: 1.27, neck: 1.51, sx: 0.26, sy: 1.4, lx: 0.1 }), B = SK.B;
  yield;
  for (const [n, x] of [['L', -0.1], ['R', 0.1]]) {
    const p = kit();
    p.cl.push(sculpt(lathe([[0.001, 0.05], [0.077, 0], [0.078, -0.12], [0.061, -0.4], [0.053, -0.46], [0.001, -0.5]].sort((a, c) => a[1] - c[1]), 14), () => 0, (c, v) => tint(c, K.coat2, K.coat3, 0.3 + 0.2 * Math.sin(v.y * 110))));
    p.cl.push(sculpt(lathe([[0.001, -0.42], [0.068, -0.43], [0.07, -0.5], [0.062, -0.62], [0.054, -0.82], [0.001, -0.83]].sort((a, c) => a[1] - c[1]), 14), (v, u) => { if (u.z < 0 && u.y < -0.5 && u.y > -0.72) v.z *= 1.15; return 0; }, (c, v, u) => tint(c, K.boot, K.boot2, 0.3 + 0.3 * ss(-0.5, -0.8, v.y))));
    p.cl.push(sculpt(new THREE.SphereGeometry(1, 18, 12), (v, u) => { v.set(u.x * 0.052, -0.85 + Math.max(u.y, -0.55) * 0.055, 0.035 + u.z * (u.z > 0 ? 0.12 : 0.06)); return 0; }, (c, v, u) => tint(c, K.boot, K.boot2, 0.4 * ss(0.4, -0.5, u.y))));
    p.ar.push(P(ring(0.071, 0.014, 5, 18), K.silver, [0, -0.45, 0], [H, 0, 0], [1, 1, 1], K.silver2));
    p.gl.push(P(ring(0.058, 0.008, 4, 18), lit(0xffffff, 2), [0, -0.83, 0.015], [H, 0, 0]));
    add(p, 'leg' + n, new THREE.Vector3(x, 0.92, 0));
  }
  yield;
  // arms: coat sleeves, silver bracers, a ring of light at the wrist, bare hands; on the bow arm (left) an archer's leather
  // bracer laced over the silver
  for (const [n, s] of [['L', -1], ['R', 1]]) {
    const p = kit();
    p.cl.push(sculpt(lathe([[0.001, 0.05], [0.056, 0], [0.054, -0.12], [0.047, -0.26], [0.045, -0.3], [0.043, -0.46], [0.037, -0.5], [0.001, -0.52]].sort((a, c) => a[1] - c[1]), 14), () => 0, (c, v) => tint(c, K.coat, K.coat2, 0.3 + 0.25 * ss(-0.1, -0.45, v.y))));
    p.ar.push(sculpt(new THREE.CylinderGeometry(0.062, 0.055, 0.13, 16, 2, true), (v) => { v.y -= 0.43; return 0; }, (c, v, u) => tint(c, K.plate, K.silver, 0.5 - u.y)));
    if (s < 0) p.cl.push(sculpt(new THREE.CylinderGeometry(0.066, 0.06, 0.11, 16, 3, true, -0.9, 1.8 + PI), (v, u) => { v.y -= 0.42; return 0; }, (c, v, u) => { tint(c, K.leather, K.leather2, 0.35 + 0.3 * u.y); if (Math.abs(Math.sin(u.y * 26)) > 0.85) c.lerp(_e.set(0xd8c4a0), 0.5); }));
    p.gl.push(P(ring(0.056, 0.008, 4, 16), lit(0xffffff, 2), [0, -0.5, 0], [H, 0, 0]));
    p.sk.push(sculpt(new THREE.SphereGeometry(1, 12, 10), (v, u) => { v.set(u.x * 0.034, -0.53 + u.y * 0.04, 0.008 + u.z * 0.023); return 0; }, (c) => c.set(K.skin)));
    for (const k of [-1, 0, 1]) p.sk.push(...taper([k * 0.016, -0.555, 0.012], [k * 0.017, -0.6, 0.03], 0.009, 0.0075, K.skin, null, 6));
    p.sk.push(...taper([0.026, -0.53, 0.018], [0.021, -0.563, 0.045], 0.0086, 0.0074, K.skin, null, 6));
    add(p, 'arm' + n, new THREE.Vector3(s * 0.26, 1.4, 0));
  }
  yield;
  SK.bone('coat', B.hips, 0, 0.1, 0); SK.bone('scarf', B.chest, 0.05, 1.47 - 1.27, 0.12);
  yield;
  const rules = { ...SK.rules, coat: (x, y) => { const w = ss(-0.04, -0.2, y); return [['hips', 1 - w], ['coat', w]]; }, scarf: (x, y) => { const w = ss(1.46, 1.3, y); return [['chest', 1 - w], ['scarf', w]]; }, hair: () => [['head', 1]] };
  yield;
  yield* skinBodySteps(group, body, B, PIECES, rules);
  yield;
  // what stays whole: the quiver on his back with its arrows of light, the crystal longbow, the halo of the Belt, his star, the ring
  const M = mats();
  yield;
  const quiver = new THREE.Group(); quiver.position.set(0.1, 1.3 - 1.27, -0.17); quiver.rotation.set(0.15, 0, -0.3); B.chest.add(quiver);
  yield;
  quiver.add(new THREE.Mesh(fuseAll([sculpt(lathe([[0.001, -0.3], [0.05, -0.29], [0.056, -0.1], [0.06, 0.18], [0.062, 0.2], [0.001, 0.2]].sort((a, c) => a[1] - c[1]), 14), () => 0, (c, v) => { tint(c, K.leather, K.leather2, 0.35 + 0.3 * Math.sin(v.y * 40)); if (Math.abs(v.y + 0.05) < 0.012 || Math.abs(v.y - 0.12) < 0.012) c.set(K.silver2); }), P(ring(0.062, 0.008, 5, 18), K.silver, [0, 0.2, 0], [H, 0, 0])]), M.ar));
  yield;
  { const shafts = []; for (let i = 0; i < 5; i++) { const x = -0.03 + i * 0.015, z = (i % 2 ? 0.012 : -0.01); shafts.push(P(cyl(0.004, 0.004, 0.2, 4), lit(K.glow2, 1.7), [x, 0.28, z]), P(oct(0.014), lit(0xffffff, 2), [x, 0.39, z], [0, 0, 0], [0.6, 1.5, 0.6])); } quiver.add(new THREE.Mesh(fuseAll(shafts), M.gl)); }
  yield;
  const bow = new THREE.Group(); bow.position.set(0, -0.065, -0.12); bow.rotation.set(0.1, 0, 0.12); B.handL.add(bow); // (its grip in his hand, the string behind)
  yield;
  { const lim = (sgn) => new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0, 0.15), new THREE.Vector3(0, sgn * 0.22, 0.135), new THREE.Vector3(0, sgn * 0.44, 0.08), new THREE.Vector3(0, sgn * 0.58, 0.02), new THREE.Vector3(0, sgn * 0.65, 0.045)]); /* braced: the grip farthest from the string, the tips flicking forward */
    bow.add(new THREE.Mesh(fuseAll([tube(lim(1), 0.02, 24, 0.35, 6, lit(K.glow2, 1.9), lit(K.glow, 2.2)), tube(lim(-1), 0.02, 24, 0.35, 6, lit(K.glow2, 1.9), lit(K.glow, 2.2)), P(cyl(0.0025, 0.0025, 1.18, 3), lit(0xffffff, 2.2), [0, 0, 0.022])]), M.gl));
    bow.add(new THREE.Mesh(fuseAll([P(cyl(0.024, 0.024, 0.15, 10), K.silver, [0, 0, 0.15], [0, 0, 0], [1, 1, 1], K.silver2), P(ring(0.026, 0.006, 4, 12), K.silver, [0, 0.075, 0.15], [H, 0, 0]), P(ring(0.026, 0.006, 4, 12), K.silver, [0, -0.075, 0.15], [H, 0, 0])]), M.ar)); }
  yield;
  const hs = []; for (let i = -1; i <= 1; i++) hs.push(P(oct(0.04), lit(0xffffff, 2.2), [i * 0.16, i * 0.03, 0], [0, 0, 0], [1, 1.4, 1]));
  yield;
  hs.push(P(new THREE.TorusGeometry(0.24, 0.005, 4, 48), lit(K.glow2, 2), [0, 0, 0]));
  yield;
  const halo = new THREE.Mesh(fuseAll(hs), M.gl); halo.position.set(0, 1.9 - 1.51, -0.2); B.head.add(halo);
  yield;
  const crystal = new THREE.Mesh(fuseAll([P(oct(0.11), lit(K.glow, 2.4), [0, 0, 0], [0, 0, 0], [1, 1.6, 1])]), M.gl); crystal.position.set(0.45, 1.75, 0); group.add(crystal);
  yield;
  const fr = new THREE.Mesh(new THREE.RingGeometry(0.48, 0.6, 40).rotateX(-H), new THREE.MeshBasicMaterial({ color: new THREE.Color(K.glow).multiplyScalar(1.4), transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false })); fr.position.y = 0.04; group.add(fr);
  yield;
  const HR = { group, phase: 0, fall: 0, parts: { body, legL: B.legL, legR: B.legR, armL: B.armL, armR: B.armR, crystal, halo, ring: fr, staff: bow, quiver, fore: new Map([[B.armL, B.foreL], [B.armR, B.foreR]]), bones: B } };
  yield;
  // a hunter's light stride: the coat tails and the scarf's end stream back, the bow sways in his hand, the Belt turns
  HR.parts.anim = (t, run, dt, dead) => {
    const ph = HR.phase, c = Math.cos(ph), up = dead ? 0 : 1;
    if (!dead) { B.legL.rotation.x *= 0.8; B.legR.rotation.x *= 0.8; }
    // a knee bends while its leg swings forward through the air (its rotation.x falling: cos(phase) < 0 for the left leg), and is near straight while the foot is down and pushes back; the other way round they walked as if backwards (the user, 2026-12-05)
    const kL = up * (run * (0.12 + 0.95 * Math.max(0, -c)) + 0.05), kR = up * (run * (0.12 + 0.95 * Math.max(0, c)) + 0.05);
    B.shinL.rotation.x = kL; B.shinR.rotation.x = kR; B.footL.rotation.x = -kL * 0.5 - B.legL.rotation.x * 0.35; B.footR.rotation.x = -kR * 0.5 - B.legR.rotation.x * 0.35;
    B.hips.rotation.set(0, Math.sin(ph) * 0.08 * run, Math.sin(ph) * 0.04 * run);
    B.chest.rotation.set(Math.sin(t * 1.7) * 0.018 * up, -Math.sin(ph) * 0.1 * run, 0);
    B.head.rotation.set(0, Math.sin(t * 0.7) * 0.07 * (1 - run) * up, 0);
    B.foreL.rotation.x = -(0.15 + 0.5 * run) * up; B.foreR.rotation.x = -(0.15 + 0.5 * run) * up;
    B.coat.rotation.x = up * (run * 0.28 + Math.sin(t * 3) * 0.025);
    B.scarf.rotation.set(up * (run * 0.5 + Math.sin(t * 2.4) * 0.05), 0, up * Math.sin(ph) * 0.12 * run);
    halo.rotation.z = t * 0.35;
    if (bow.parent) bow.rotation.z = 0.12 + Math.sin(t * 1.4) * 0.04;
  };
  yield;
  return HR;
}
export { K as COLOURS }; // (its colour table: a costume recolours it while a look is built, render.js dressSteps; 2026-12-06)
