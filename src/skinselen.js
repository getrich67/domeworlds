// COPIED from Sealwatch src/selen.js by tools/port-sw.mjs: do not edit here (edit Sealwatch's, or the patch in port-sw.mjs).
// Selen, the Far-Side Keeper, made the new way (2026-12-05; the user: "next hero"). The Moon's own keeper, as in Domeworlds
// (whose copy in dw/heroes.js stays; her colours there were turned to white and gold so she stands out on the Moon's grey
// ground): a long gown white at the waist deepening to gold at the hem, a gold gorget, a gold belt, a full moon glowing at
// her breast, seams of gold light with small crescents, a gold crescent at each shoulder, long pale-gold hair, a round
// hand-mirror of moonlight, the eclipse behind her head (a black disc, a burning gold rim, a corona), the plates of her
// Mirror Ward circling her waist. Now sculpted: a face with warm eyes of light that glow softly, fine brows, no lid lines;
// her hair in ONE mesh, swept back with a lock by each cheek and two long streams down her back, tipped with moonlight; and
// bones: her hair streams, the gown's hem moves with her legs, its line of light bending with it. In a match the mirror is
// put away (parts.staff).
import * as THREE from 'three';
import { skinPalette } from './skinpal.js';
import { P, taper, box, cyl, cone, ball, ring, lathe, lit, oct } from './skinart.js';
import { ss, knot, tint, sculpt, noise } from './skinsculpt.js';
import { mats, kit, fuseAll, stroke, trunk, face, oneHairSteps, skinBodySteps, skeleton, runSteps } from './skinherokit.js';

const PI = Math.PI, H = PI / 2, TAU = 2 * PI;
const _e = new THREE.Color();
const K0 = { gown: 0xfff6e2, gown2: 0xf0dcb4, gold: 0xffc23a, gold2: 0xb8801e, deep: 0xe2a434, trim: 0xffd36a, skin: 0xeee2da, skin2: 0xd0c0b6, blush: 0xf0b8b0, hair: 0xffe6a0, hair2: 0xd8b060, tip: 0xfffaec, boot: 0xb8801e, boot2: 0x7a5414, glow: 0xffe2a0, glow2: 0xfff2cc, crease: 0x5a4430 };
let K = K0;
// a Domeworlds costume's colours: which of hers (or his) each palette key stands for (port-sw.mjs, from makeSelen)
const ROLE = {'suit': 'gown', 'suit2': 'gown2', 'gold': 'trim', 'hair': 'hair', 'boot': 'boot', 'glow': 'glow', 'armor': 'gold'};

export function selen(...a) { return runSteps(selenSteps(...a)); } // (built at once; selenSteps builds the same in small steps)
export function* selenSteps(cos = null) {
  K = skinPalette(K0, cos, ROLE);
  const group = new THREE.Group(), body = new THREE.Group(); group.add(body);
  yield;
  const PIECES = [], add = (kt, rule, off = null) => { for (const k in kt) for (const g of kt[k]) PIECES.push({ g, key: k, rule, off }); };
  yield;
  const T = trunk({ wx: [0.13, 0.142, 0.132, 0.118, 0.13, 0.15, 0.16, 0.152, 0.098, 0.046], fz: [0.096, 0.1, 0.094, 0.086, 0.094, 0.11, 0.116, 0.092, 0.062, 0.042], bz: [0.096, 0.104, 0.094, 0.088, 0.092, 0.098, 0.104, 0.094, 0.062, 0.042], y0: 0.88, y1: 1.52 });
  yield;
  const b = kit();
  yield;
  // the bodice: white, a faint pearl sheen, a gold belt; the gorget a gold collar with a crescent at its front
  b.cl.push(T.shell(0.0, 1.0, 0.005, (c, v, t, a) => { tint(c, K.gown2, K.gown, ss(0.0, 0.5, t)); c.lerp(_e.set(0xffffff), 0.2 * Math.pow(Math.abs(Math.sin(a * 3 + t * 4)), 6)); }), P(ball(0.115, 16, 10), K.gown2, [0, 0.9, 0], [0, 0, 0], [1.05, 0.6, 0.85]));
  yield;
  b.ar.push(P(ring(0.138, 0.016, 6, 30), K.gold, [0, 1.04, 0.004], [H, 0, 0], [1, 1, 0.8], K.gold2));
  yield;
  b.ar.push(P(ring(0.15, 0.032, 8, 30), K.gold, [0, 1.44, 0], [H, 0, 0], [1, 1, 0.8], K.gold2)); // the gorget: her ring of gold at the base of the neck, as in her design (the seams rise into it)
  yield;
  /* (no crescent pendant: the seams meet the gorget there, as in her design) */
  yield;
  // the full moon at her breast, with a soft glow; seams of gold light down the front, two small crescents along each
  const mz = T.at(0.66, 0, 0.012)[2] + 0.012;
  yield;
  b.gl.push(P(ball(0.03, 14, 10), lit(0xffffff, 2), [0, 1.3, mz], [0, 0, 0], [1, 1, 0.6], lit(K.glow2, 1.8)));
  yield;
  b.soft.push(sculpt(new THREE.SphereGeometry(1, 14, 8), (v, u) => { v.set(u.x * 0.085, 1.3 + u.y * 0.085, mz + 0.012 + u.z * 0.004); return 0; }, (c, v, u) => c.copy(lit(K.glow, 0.24)).multiplyScalar(Math.pow(Math.max(0, 1 - Math.hypot(u.x, u.y)), 1.7))));
  yield;
  const seamBar = (cx, cy, len, lean, r, col) => { const out = []; for (const sd of [1, -1]) { let prev = null; for (let i = 0; i <= 8; i++) { const k = i / 8, y = cy + len / 2 - len * k, hh = (y - 0.88) / 0.64, x = sd * (cx - Math.sin(lean) * (len / 2 - len * k)), wxh = Math.abs(T.at(Math.max(0, Math.min(1, hh)), H, 0)[0]) || 0.15, aa = Math.asin(Math.max(-1, Math.min(1, x / wxh))), p = T.at(Math.max(0, Math.min(1, hh)), aa, 0.009), q = new THREE.Vector3(p[0], p[1], p[2]); if (prev) out.push(stroke(prev, q, r, col)); prev = q; } } return out; };
  b.gl.push(...seamBar(0.065, 1.2, 0.5, 0.06, 0.006, lit(K.glow2, 1.9))); // seams of gold light, from the gorget down past the belt, as built in Domeworlds
  for (const s of [1, -1]) for (let i = 0; i < 2; i++) { const y = 1.3 - i * 0.18, hh = (y - 0.88) / 0.64, x = s * (0.07 - 0.003 * i), wxh = Math.abs(T.at(hh, H, 0)[0]) || 0.15, p = T.at(hh, Math.asin(Math.max(-1, Math.min(1, x / wxh))), 0.016); b.gl.push(P(new THREE.TorusGeometry(0.022, 0.006, 4, 12, PI * 1.2), lit(0xffffff, 2), [p[0], p[1], p[2]], [0, 0, s > 0 ? 0.6 : PI - 0.6], [1, 1, 0.5])); } // (small crescents of light along them)
  yield;
  // a gold crescent on each shoulder, horns up and out
  // (the crescent is cut once and copied for the other shoulder, a step between: two cut at once took 93 ms on the iPhone, 2026-12-05)
  const sh = new THREE.Shape(); sh.absarc(0, 0, 0.062, 0, TAU, false); const cut = new THREE.Path(); cut.absarc(0, 0.026, 0.052, 0, TAU, true); sh.holes.push(cut); // a crescent moon: a disc with a disc cut from its top, horns up
  const moon = sculpt(new THREE.ExtrudeGeometry(sh, { depth: 0.01, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.004, bevelSegments: 2, curveSegments: 28 }), (v) => { v.z -= 0.005; return 0; }, (c, v) => tint(c, K.gold, K.gold2, 0.25 + 0.35 * ss(0.0, -0.06, v.y)));
  yield;
  for (const s of [1, -1]) {
    const cap = sculpt(new THREE.SphereGeometry(1, 16, 8, 0, TAU, 0, H), (v, u) => { v.set(u.x * 0.095, u.y * 0.055, u.z * 0.09); return 0; }, (c, v, u) => tint(c, K.gown, K.gown2, 0.5 - 0.4 * u.y)); cap.rotateZ(s * 0.5); cap.translate(s * 0.24, 1.43, 0); b.cl.push(cap);
    const g = moon.clone(); g.rotateY(s * 0.55); g.translate(s * 0.25, 1.53, 0.0); b.ar.push(g); // standing on each shoulder, turned a little outward
  }
  yield;
  // neck, her face, warm eyes of light that glow softly, fine gold-brown brows
  const fc = face({ hc: [0, 1.68, 0.012], hr: [0.11, 0.134, 0.126], skin: K.skin, skin2: K.skin2, blush: K.blush, crease: K.crease, eye: K.glow, eye2: 0xc08a30, lash: 0x5a4020, chin: 0.36 });
  yield;
  b.sk.push(sculpt(lathe([[0.04, 1.49], [0.038, 1.55], [0.044, 1.6]], 16), () => 0, (c) => c.set(K.skin)), fc.skin()); fc.eyes(b, { lids: false }); fc.brows(b, { c: 0xb08440, c2: 0x7e5a26, w: 0.05, arch: 0.05, lift: 0.012 });
  yield;
  add(b, 'torso');
  yield;
  // the hair: one mesh, pale gold, tipped with moonlight; swept back, a lock by each cheek, two long streams down her back
  const tieD = new THREE.Vector3(0, 0.2, -1).normalize(), tp = new THREE.Vector3(); fc.at(tp, tieD, false); tp.addScaledVector(tieD, 0.03);
  yield;
  const curve = new THREE.CatmullRomCurve3([tp.clone(), tp.clone().add(new THREE.Vector3(0, -0.045, -0.045)), new THREE.Vector3(0, 1.45, -0.175), new THREE.Vector3(0.004, 1.24, -0.185), new THREE.Vector3(0, 1.03, -0.172), new THREE.Vector3(0.004, 0.8200000000000001, -0.15)]); // (lying close down her back, not floating off it; the user liked it, 2026-12-05)
  yield;
  const hair = yield* oneHairSteps({ fc, tie: tieD, curve,
    hl: (ph) => knot([0, 0.6, 1.2, 1.6, 2.4, PI], [0.56, 0.42, -0.02, -0.32, -0.6, -0.7], Math.abs(ph)),
    hang: (ph, el0) => { const lw = Math.exp(-(((Math.abs(ph) - 1.02) / 0.24) ** 2)); return [el0 - 0.07 + (-1.85 - el0 + 0.07) * lw, 0]; },
    radius: (s) => 0.074 * (1 - 0.5 * Math.pow(s, 1.4)) * (1 + 0.15 * Math.exp(-(((s - 0.08) / 0.07) ** 2))), // (a full fall of hair, tapering only near the ends)
    section: (f, s) => { const c = Math.cos(f), part = ss(0.6, 1, s); return [1.8, 0.52 * (1 + (Math.pow(Math.abs(c), 0.6) - 1) * ss(0.7, 0.98, s)), Math.tanh(c * 6) * 0.025 * part]; }, // (wide and flat against her back, parting a little only at the very ends)
    paint: (c, s, q, f) => { if (s >= 0) tint(c, K.hair, K.tip, ss(0.45, 1, s) + 0.1 * Math.pow(Math.abs(Math.sin(f * 9)), 3)); else { tint(c, K.hair, K.hair2, 0.16 * Math.pow(Math.abs(Math.sin(f * 16)), 3) + 0.08 * Math.pow(Math.abs(Math.sin(f * 5 + 1)), 4)); c.lerp(_e.set(K.tip), 0.75 * ss(0.84, 1, q)); c.lerp(_e.set(0xffffff), 0.3 * (1 - ss(0, 0.1, Math.abs(q - 0.3)))); } } });
  yield;
  PIECES.push({ g: hair.geo, key: 'hair', rule: 'hair', off: null });
  yield;
  { const tp2 = curve.getPointAt(0.03); const tg = new THREE.Vector3(); curve.getTangentAt(0.03, tg); const g = ring(0.05, 0.011, 6, 22); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), tg)); g.translate(tp2.x, tp2.y, tp2.z); const kt = kit(); kt.ar.push(P(g, K.gold, [0, 0, 0], [0, 0, 0], [1, 1, 1], K.gold2)); add(kt, 'hair'); }
  yield;
  // the gown: closed to the ground (to mid-shin since 2026-12-05: the user could not see the legs walk), wide at the hem, white at the waist deepening to gold, a line of light at the hem; its
  // lower part follows the legs inside it, the light bending with it (glb)
  const gk = kit();
  yield;
  // (one continuous gown, not separate plates: plates read as a stiff lampshade with slits, the user, 2026-12-05) soft folds
  // deepening toward the hem, white at the waist into gold, a line of light at the hem that follows the folds
  const GL = 0.66, gr = (a, k) => 0.148 + 0.1 * k + 0.05 * k * k + 0.011 * Math.sin(a * 12) * ss(0.05, 0.7, k);
  gk.cl2.push(sculpt(new THREE.CylinderGeometry(1, 1, 1, 60, 18, true), (v, u) => { const a = Math.atan2(u.x, u.z), k = 0.5 - u.y, r = gr(a, k); v.set(Math.sin(a) * r, -k * GL, Math.cos(a) * r * 0.94); return 0; },
    (c, v, u) => { const a = Math.atan2(u.x, u.z), k = 0.5 - u.y; tint(c, K.gown, K.deep, ss(0.15, 1, k)); c.lerp(_e.set(0xffffff), 0.14 * Math.pow(Math.max(0, Math.sin(a * 12)), 2)); c.lerp(_e.set(K.gold2), 0.18 * Math.pow(Math.max(0, -Math.sin(a * 12)), 2) * k); }));
  yield;
  gk.glb.push(sculpt(new THREE.TorusGeometry(1, 0.004, 4, 120), (v, u) => { const a = Math.atan2(u.x, u.y), r = gr(a, 1) + 0.004, d = Math.hypot(u.x, u.y) - 1; v.set(Math.sin(a) * (r + d), -GL + 0.008 + u.z, Math.cos(a) * (r + d) * 0.94); return 0; }, (c) => c.copy(lit(K.glow2, 1.8))));
  add(gk, 'gown', new THREE.Vector3(0, 1.0, 0));
  yield;
  // legs: slippers of gold under the gown
  const SK = skeleton(body, { hip: 0.92, spine: 1.06, chest: 1.27, neck: 1.51, sx: 0.24, sy: 1.4, lx: 0.08 }), B = SK.B;
  yield;
  for (const [n, x] of [['L', -0.08], ['R', 0.08]]) {
    const p = kit();
    p.cl.push(sculpt(lathe([[0.001, 0.05], [0.066, 0], [0.068, -0.12], [0.054, -0.4], [0.048, -0.46], [0.001, -0.5]].sort((a, c) => a[1] - c[1]), 12), () => 0, (c) => c.set(K.gown2)));
    p.cl.push(sculpt(lathe([[0.001, -0.44], [0.058, -0.45], [0.058, -0.52], [0.052, -0.62], [0.046, -0.82], [0.001, -0.83]].sort((a, c) => a[1] - c[1]), 12), () => 0, (c, v) => tint(c, K.boot, K.boot2, 0.25 + 0.3 * ss(-0.5, -0.8, v.y))));
    p.cl.push(sculpt(new THREE.SphereGeometry(1, 16, 10), (v, u) => { v.set(u.x * 0.044, -0.85 + Math.max(u.y, -0.55) * 0.05, 0.035 + u.z * (u.z > 0 ? 0.11 : 0.055)); return 0; }, (c, v, u) => tint(c, K.boot, K.boot2, 0.4 * ss(0.4, -0.5, u.y))));
    add(p, 'leg' + n, new THREE.Vector3(x, 0.92, 0));
  }
  yield;
  // arms: long sleeves, white, flaring a little at the wrist with a gold lining, a gold bracelet, slender hands
  for (const [n, s] of [['L', -1], ['R', 1]]) {
    const p = kit();
    p.cl.push(sculpt(lathe([[0.001, 0.05], [0.052, 0], [0.05, -0.12], [0.043, -0.26], [0.042, -0.32], [0.05, -0.42], [0.064, -0.49], [0.066, -0.5]].sort((a, c) => a[1] - c[1]), 16), () => 0, (c, v) => tint(c, K.gown, K.gown2, 0.2 + 0.4 * ss(-0.2, -0.48, v.y))));
    p.cl2.push(sculpt(new THREE.CylinderGeometry(0.064, 0.044, 0.14, 16, 2, true), (v) => { v.y -= 0.43; return 0; }, (c, v, u) => tint(c, K.deep, K.gold2, 0.5 - u.y)));
    p.ar.push(P(ring(0.045, 0.009, 5, 16), K.gold, [0, -0.5, 0], [H, 0, 0], [1, 1, 1], K.gold2));
    p.sk.push(sculpt(new THREE.SphereGeometry(1, 12, 10), (v, u) => { v.set(u.x * 0.03, -0.52 + u.y * 0.037, 0.007 + u.z * 0.02); return 0; }, (c) => c.set(K.skin)));
    for (const k of [-1, 0, 1]) p.sk.push(...taper([k * 0.014, -0.545, 0.011], [k * 0.015, -0.59, 0.027], 0.0078, 0.0064, K.skin, null, 6));
    p.sk.push(...taper([0.023, -0.52, 0.016], [0.018, -0.551, 0.04], 0.0074, 0.0062, K.skin, null, 6));
    add(p, 'arm' + n, new THREE.Vector3(s * 0.24, 1.4, 0));
  }
  yield;
  SK.bone('gown', B.hips, 0, 0.08, 0);
  yield;
  const TS = [0.25, 0.52, 0.78], tq = TS.map((s) => curve.getPointAt(s)), TSAMP = Array.from({ length: 61 }, (_, i) => [i / 60, curve.getPointAt(i / 60)]);
  yield;
  SK.bone('tail0', B.head, tq[0].x, tq[0].y - 1.51, tq[0].z); SK.bone('tail1', B.tail0, tq[1].x - tq[0].x, tq[1].y - tq[0].y, tq[1].z - tq[0].z); SK.bone('tail2', B.tail1, tq[2].x - tq[1].x, tq[2].y - tq[1].y, tq[2].z - tq[1].z);
  yield;
  const rules = { ...SK.rules,
    gown: (x, y, z) => { const low = ss(-0.02, -0.34, y), side = ss(-0.12, 0.12, x), w = 0.9 * low; return [['gown', 1 - w], ['legL', w * (1 - side)], ['legR', w * side]]; },
    hair: (x, y, z) => { let best = 1e9, bs = 0; for (const [s, p] of TSAMP) { const d = (p.x - x) ** 2 + (p.y - y) ** 2 + (p.z - z) ** 2; if (d < best) { best = d; bs = s; } }
      const wt = Math.sqrt(best) < 0.12 ? ss(0.1, 0.25, bs) : 0; let tw = [0, 0, 1];
      if (bs <= TS[0]) tw = [1, 0, 0]; else if (bs <= TS[1]) { const f = (bs - TS[0]) / (TS[1] - TS[0]); tw = [1 - f, f, 0]; } else if (bs <= TS[2]) { const f = (bs - TS[1]) / (TS[2] - TS[1]); tw = [0, 1 - f, f]; }
      return [['head', 1 - wt], ['tail0', wt * tw[0]], ['tail1', wt * tw[1]], ['tail2', wt * tw[2]]]; } };
  yield* skinBodySteps(group, body, B, PIECES, rules);
  yield;
  // what stays whole: the hand-mirror of moonlight, the eclipse behind her head, the Mirror Ward's plates, her star, the ring
  const M = mats();
  yield;
  const mirror = new THREE.Group(); mirror.position.set(0, -0.06, 0.05); mirror.rotation.set(0.2, 0.5, 0.15); B.handL.add(mirror);
  yield;
  { const fr = [P(cyl(0.015, 0.017, 0.17, 8), K.gold, [0, 0.02, 0], [0, 0, 0], [1, 1, 1], K.gold2), P(ball(0.02, 8, 6), K.gold, [0, -0.07, 0]), P(ring(0.095, 0.015, 6, 32), K.gold, [0, 0.2, 0], [0, 0, 0], [1, 1, 1], K.gold2)];
    for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; fr.push(P(oct(0.014), K.trim, [Math.sin(a) * 0.112, 0.2 + Math.cos(a) * 0.112, 0], [0, 0, -a], [1, 1.4, 0.6])); }
    mirror.add(new THREE.Mesh(fuseAll(fr), M.ar), new THREE.Mesh(fuseAll([P(new THREE.CircleGeometry(0.086, 28), lit(0xffffff, 1.9), [0, 0.2, 0.004], [0, 0, 0], [1, 1, 1], lit(K.glow2, 1.6)), P(new THREE.CircleGeometry(0.086, 28), lit(0xffffff, 1.9), [0, 0.2, -0.004], [0, PI, 0], [1, 1, 1], lit(K.glow2, 1.6))]), M.gl), new THREE.Mesh(fuseAll([P(new THREE.CircleGeometry(0.15, 28), lit(K.glow, 0.25), [0, 0.2, 0.006])]), M.soft)); }
  yield;
  const eclipse = new THREE.Group(); eclipse.position.set(0, 1.74 - 1.51, -0.17); B.head.add(eclipse);
  yield;
  const disc = new THREE.Mesh(new THREE.CircleGeometry(0.2, 40), new THREE.MeshBasicMaterial({ color: 0x05060c })); disc.position.z = -0.005;
  yield;
  const rim = new THREE.Mesh(fuseAll([P(new THREE.TorusGeometry(0.205, 0.015, 6, 48), lit(0xffffff, 2.2), [0, 0, 0], [0, 0, 0], [1, 1, 1], lit(K.trim, 2.2))]), M.gl);
  yield;
  const coronaMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(K.glow).multiplyScalar(1.4), transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  yield;
  const corona = new THREE.Mesh(new THREE.RingGeometry(0.21, 0.34, 48), coronaMat); eclipse.add(disc, rim, corona);
  yield;
  const ward = new THREE.Group(); ward.position.set(0, 1.05, 0); body.add(ward);
  yield;
  const plateMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffe8b0).multiplyScalar(1.6), transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  yield;
  const plates = []; for (let i = 0; i < 5; i++) { const pl = new THREE.Mesh(new THREE.CircleGeometry(0.085, 6), plateMat); ward.add(pl); plates.push(pl); }
  yield;
  const crystal = new THREE.Mesh(fuseAll([P(oct(0.11), lit(K.glow, 2.4), [0, 0, 0], [0, 0, 0], [1, 1.6, 1])]), M.gl); crystal.position.set(0.45, 1.75, 0); group.add(crystal);
  yield;
  const fr = new THREE.Mesh(new THREE.RingGeometry(0.48, 0.6, 40).rotateX(-H), new THREE.MeshBasicMaterial({ color: new THREE.Color(K.glow).multiplyScalar(1.4), transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false })); fr.position.y = 0.04; group.add(fr);
  yield;
  const HR = { group, phase: 0, fall: 0, parts: { body, legL: B.legL, legR: B.legR, armL: B.armL, armR: B.armR, crystal, halo: ward, ring: fr, staff: mirror, eclipse, fore: new Map([[B.armL, B.foreL], [B.armR, B.foreR]]), bones: B } };
  yield;
  // a keeper's even step: the gown sways, its hem with her legs, the hair streams, the eclipse turns, the Ward circles
  HR.parts.anim = (t, run, dt, dead) => {
    const ph = HR.phase, c = Math.cos(ph), up = dead ? 0 : 1;
    if (!dead) { B.legL.rotation.x *= 0.6; B.legR.rotation.x *= 0.6; } /* (the robe follows the legs more, 0.9 from near the waist, and the stride is shorter: at 0.5 and 0.75 a leg came through the robe at a full run; Domeworlds' fix, 2026-12-06) */
    // a knee bends while its leg swings forward through the air (its rotation.x falling: cos(phase) < 0 for the left leg), near straight while the foot is down
    const kL = up * (run * (0.1 + 0.85 * Math.max(0, -c)) + 0.05), kR = up * (run * (0.1 + 0.85 * Math.max(0, c)) + 0.05);
    B.shinL.rotation.x = kL; B.shinR.rotation.x = kR; B.footL.rotation.x = -kL * 0.5 - B.legL.rotation.x * 0.35; B.footR.rotation.x = -kR * 0.5 - B.legR.rotation.x * 0.35;
    B.hips.rotation.set(0, Math.sin(ph) * 0.07 * run, Math.sin(ph) * 0.04 * run);
    B.chest.rotation.set(Math.sin(t * 1.5) * 0.016 * up, -Math.sin(ph) * 0.08 * run, 0);
    B.head.rotation.set(0, Math.sin(t * 0.6) * 0.07 * (1 - run) * up, 0);
    B.foreL.rotation.x = -(0.2 + 0.4 * run) * up; B.foreR.rotation.x = -(0.2 + 0.4 * run) * up;
    B.gown.rotation.x = up * (run * 0.16 + Math.sin(t * 2.4) * 0.02);
    B.tail0.rotation.set(0.02 + 0.07 * run + Math.sin(t * 3.2) * 0.05, 0, Math.sin(t * 2) * 0.06);
    B.tail1.rotation.set(0.02 + 0.05 * run + Math.sin(t * 3.2 - 0.9) * 0.07, 0, Math.sin(t * 2 - 0.8) * 0.08);
    B.tail2.rotation.set(0.02 + 0.04 * run + Math.sin(t * 3.2 - 1.8) * 0.09, 0, Math.sin(t * 2 - 1.6) * 0.09);
    eclipse.rotation.z = t * 0.2; coronaMat.opacity = 0.28 + Math.sin(t * 2.2) * 0.08;
    for (let i = 0; i < plates.length; i++) { const a = t * 1.3 + (i / plates.length) * TAU; plates[i].position.set(Math.cos(a) * 0.5, Math.sin(t * 2 + i) * 0.06, Math.sin(a) * 0.5); plates[i].rotation.set(0, -a + H, 0); }
    if (mirror.parent) mirror.rotation.y = 0.5 + Math.sin(t * 1.1) * 0.15;
  };
  yield;
  return HR;
}
export { K as COLOURS }; // (its colour table: a costume recolours it while a look is built, render.js dressSteps; 2026-12-06)
