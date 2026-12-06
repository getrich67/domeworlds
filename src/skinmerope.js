// COPIED from Sealwatch src/merope.js by tools/port-sw.mjs: do not edit here (edit Sealwatch's, or the patch in port-sw.mjs).
// Merope, the Hidden Sister, made the new way (2026-12-05; the user: "next hero"). As in Domeworlds (whose copy in
// dw/heroes.js stays): the faintest of the Seven Sisters, who veiled her own light so the false light never found her to
// copy. A gown of pale starlight deepening to violet at the hem, a rose-silver collar, belt and shoulder caps, a small star
// of light at her breast and a violet stone at her belt, seams of lilac light, long silver-lilac hair with a lock over each
// shoulder, a veil of night sewn with small stars from her head down her back, the circlet of the Seven Sisters over her
// brow (six bright, her own the faintest), a hooded lantern of hidden light. Now sculpted: a face with lilac eyes that glow
// softly, fine silver-lilac brows (no lid lines); her hair in ONE mesh, its locks falling to her breast; the gown one cloth
// to mid-shin, its hem moving with her legs; and bones: the veil streams behind her in three parts. In a match the lantern
// is put away (parts.staff).
import * as THREE from 'three';
import { skinPalette } from './skinpal.js';
import { P, taper, box, cyl, cone, ball, ring, lathe, lit, oct } from './skinart.js';
import { ss, knot, tint, sculpt, noise } from './skinsculpt.js';
import { mats, kit, fuseAll, stroke, trunk, face, oneHairSteps, skinBodySteps, skeleton, runSteps } from './skinherokit.js';

const PI = Math.PI, H = PI / 2, TAU = 2 * PI;
const _e = new THREE.Color();
const K0 = { gown: 0xf6f0ff, gown2: 0xd8ccf0, violet: 0x8a4fd6, violet2: 0x5e2fa0, trim: 0xf2bde4, trim2: 0xb886b0, veil: 0x352c78, veil2: 0x5e4cb0, skin: 0xeee0dc, skin2: 0xd2c0c0, blush: 0xf0b6c4, hair: 0xe6dcff, hair2: 0xb0a0dc, tip: 0xfaf6ff, boot: 0x5e3a9e, boot2: 0x3a2068, glow: 0xc9a6ff, glow2: 0xffd8f2, crease: 0x4a3a58 };
let K = K0;
// a Domeworlds costume's colours: which of hers (or his) each palette key stands for (port-sw.mjs, from makeMerope)
const ROLE = {'suit': 'gown', 'suit2': 'violet', 'armor': 'trim', 'veil': 'veil', 'veil2': 'veil2', 'hair': 'hair', 'boot': 'boot', 'glow': 'glow'};

export function merope(...a) { return runSteps(meropeSteps(...a)); } // (built at once; meropeSteps builds the same in small steps)
export function* meropeSteps(cos = null) {
  K = skinPalette(K0, cos, ROLE);
  const group = new THREE.Group(), body = new THREE.Group(); group.add(body);
  yield;
  const PIECES = [], add = (kt, rule, off = null) => { for (const k in kt) for (const g of kt[k]) PIECES.push({ g, key: k, rule, off }); };
  yield;
  const T = trunk({ wx: [0.13, 0.142, 0.13, 0.116, 0.128, 0.148, 0.156, 0.15, 0.098, 0.046], fz: [0.096, 0.1, 0.094, 0.086, 0.094, 0.11, 0.116, 0.092, 0.062, 0.042], bz: [0.096, 0.104, 0.094, 0.088, 0.092, 0.098, 0.104, 0.094, 0.062, 0.042], y0: 0.88, y1: 1.52 });
  yield;
  const b = kit();
  yield;
  // the bodice, pale at the breast and violet at the waist; a rose-silver collar and belt, a violet stone at the belt
  b.cl.push(T.shell(0.0, 1.0, 0.005, (c, v, t, a) => { tint(c, K.violet, K.gown, ss(0.05, 0.6, t)); c.lerp(_e.set(0xffffff), 0.15 * Math.pow(Math.abs(Math.sin(a * 3 + t * 4)), 6) * t); }), P(ball(0.115, 16, 10), K.violet, [0, 0.9, 0], [0, 0, 0], [1.05, 0.6, 0.85]));
  yield;
  b.ar.push(P(ring(0.14, 0.016, 6, 30), K.trim, [0, 1.04, 0.004], [H, 0, 0], [1, 1, 0.78], K.trim2));
  yield;
  b.ar.push(P(ring(0.145, 0.028, 8, 30), K.trim, [0, 1.44, 0], [H, 0, 0], [1, 1, 0.8], K.trim2)); // the collar: her ring of rose-silver at the base of the neck, as in her design (the lines rise into it)
  yield;
  { const bz = T.at(0.25, 0, 0.03)[2]; b.ar.push(P(oct(0.03), K.violet, [0, 1.04, bz + 0.004], [0, 0, 0], [1, 1.3, 0.6], K.violet2)); }
  yield;
  // the star of light at her breast with a soft glow
  const sz = T.at(0.66, 0, 0.012)[2] + 0.012;
  yield;
  b.gl.push(P(oct(0.034), lit(0xffffff, 2.2), [0, 1.31, sz], [0, 0, 0], [1, 1.4, 0.5], lit(K.glow2, 1.8)));
  yield;
  b.soft.push(sculpt(new THREE.SphereGeometry(1, 14, 8), (v, u) => { v.set(u.x * 0.06, 1.31 + u.y * 0.06, sz + 0.012 + u.z * 0.004); return 0; }, (c, v, u) => c.copy(lit(K.glow, 0.16)).multiplyScalar(Math.pow(Math.max(0, 1 - Math.hypot(u.x, u.y)), 1.7))));
  yield;
  // seams of lilac light down the front, as in her design: two straight lines close together, rising from the belt to the
  // collar on either side of her breast star, leaning in a little toward the top (the user: the old lines suit her)
  const seamBar = (cx, cy, len, lean, r, col) => { const out = []; for (const sd of [1, -1]) { let prev = null; for (let i = 0; i <= 8; i++) { const k = i / 8, y = cy + len / 2 - len * k, hh = (y - 0.88) / 0.64, x = sd * (cx - Math.sin(lean) * (len / 2 - len * k)), wxh = Math.abs(T.at(Math.max(0, Math.min(1, hh)), H, 0)[0]) || 0.15, aa = Math.asin(Math.max(-1, Math.min(1, x / wxh))), p = T.at(Math.max(0, Math.min(1, hh)), aa, 0.009), q = new THREE.Vector3(p[0], p[1], p[2]); if (prev) out.push(stroke(prev, q, r, col)); prev = q; } } return out; };
  b.gl.push(...seamBar(0.06, 1.2, 0.42, 0.05, 0.006, lit(K.glow2, 1.9)));
  yield;
  // rose-silver caps on the shoulders
  for (const s of [1, -1]) { const g = sculpt(new THREE.SphereGeometry(1, 16, 8, 0, TAU, 0, H), (v, u) => { v.set(u.x * 0.09, u.y * 0.055, u.z * 0.088); return 0; }, (c, v, u) => { tint(c, K.trim, K.trim2, 0.5 - 0.45 * u.y); c.lerp(_e.set(0xffffff), 0.5 * ss(0.12, 0.03, u.y)); }); g.rotateZ(-s * 0.4); g.translate(s * 0.225, 1.435, 0); b.ar.push(g); }
  yield;
  // neck, her face, lilac eyes that glow softly, fine silver-lilac brows
  const fc = face({ hc: [0, 1.68, 0.012], hr: [0.108, 0.132, 0.124], skin: K.skin, skin2: K.skin2, blush: K.blush, crease: K.crease, eye: K.glow, eye2: 0x7a4ad0, lash: 0x3a2a4a, chin: 0.36 });
  yield;
  b.sk.push(sculpt(lathe([[0.04, 1.49], [0.038, 1.55], [0.044, 1.6]], 16), () => 0, (c) => c.set(K.skin)), fc.skin()); fc.eyes(b, { lids: false }); fc.brows(b, { c: 0xa898c8, c2: 0x786898, w: 0.05, arch: 0.05, lift: 0.012 });
  yield;
  add(b, 'torso');
  yield;
  // the hair: one mesh, silver-lilac; swept back under the veil, a lock by each cheek
  const tieD = new THREE.Vector3(0, 0.2, -1).normalize(), tp = new THREE.Vector3(); fc.at(tp, tieD, false); tp.addScaledVector(tieD, 0.03);
  yield;
  const curve = new THREE.CatmullRomCurve3([tp.clone(), tp.clone().add(new THREE.Vector3(0, -0.045, -0.05)), new THREE.Vector3(0, 1.45, -0.205), new THREE.Vector3(0.004, 1.24, -0.225), new THREE.Vector3(0, 1.03, -0.245), new THREE.Vector3(0.004, 0.86, -0.255)]); // (a full fall of hair down her back, lying over the veil: the user wanted it seen)
  yield;
  const hair = yield* oneHairSteps({ fc, tie: tieD, curve,
    hl: (ph) => knot([0, 0.6, 1.2, 1.6, 2.4, PI], [0.56, 0.42, -0.02, -0.32, -0.6, -0.7], Math.abs(ph)),
    hang: (ph, el0) => { const lw = Math.exp(-(((Math.abs(ph) - 1.02) / 0.24) ** 2)); return [el0 - 0.07 + (-1.85 - el0 + 0.07) * lw, 0]; }, /* a lock by each cheek (long locks to the breast read as thin white lines down her front, the user) */
    radius: (s) => 0.072 * (1 - 0.5 * Math.pow(s, 1.4)) * (1 + 0.15 * Math.exp(-(((s - 0.08) / 0.07) ** 2))),
    section: (f, s) => { const c = Math.cos(f), part = ss(0.6, 1, s); return [1.8, 0.5 * (1 + (Math.pow(Math.abs(c), 0.6) - 1) * ss(0.7, 0.98, s)), Math.tanh(c * 6) * 0.025 * part]; },
    paint: (c, s, q, f) => { tint(c, K.hair, K.hair2, 0.12 * Math.pow(Math.abs(Math.sin(f * 16)), 3) + 0.08 * Math.pow(Math.abs(Math.sin(f * 5 + 1)), 4) + (s >= 0 ? 0.2 : 0)); c.lerp(_e.set(K.tip), 0.5 * ss(0.85, 1, q)); c.lerp(_e.set(0xffffff), 0.3 * (1 - ss(0, 0.1, Math.abs(q - 0.3)))); } });
  yield;
  PIECES.push({ g: hair.geo, key: 'hair', rule: 'hair', off: null });
  yield;
  // the circlet's band of rose-silver over her brow (its seven stars stay whole, below, so they can twinkle)
  const HCv = new THREE.Vector3(0, 1.68, 0.012), cdir = (a) => new THREE.Vector3(Math.cos(a), 0.5 - 0.22 * ss(-0.2, -1, Math.sin(a)), Math.sin(a)).normalize();
  yield;
  { const kt = kit(), q = new THREE.Vector3(); kt.ar.push(sculpt(new THREE.TorusGeometry(1, 0.075, 6, 44), (v, u) => { const a = Math.atan2(u.y, u.x); fc.at(q, cdir(a), false); v.copy(q).addScaledVector(q.clone().sub(HCv).normalize(), 0.028 + u.z * 0.1).add(new THREE.Vector3(0, (Math.hypot(u.x, u.y) - 1) * 0.12, 0)); return 0; }, (c) => tint(c, K.trim, K.trim2, 0.25))); add(kt, 'hair'); }
  yield;
  // the veil of night: from the back of her head down her back to the knee, narrow at the head, wide below, its edges curving
  // round her; sewn with small stars; in three parts on bones, so it streams
  const vk = kit(), VL = 0.9, vz = (x, k) => -0.03 - k * 0.1 + x * x * 1.2; // (from her collar now, like a cape: the user)
  yield;
  vk.cl2.push(sculpt(new THREE.PlaneGeometry(1, 1, 10, 18), (v, u) => { const k = 0.5 - u.y, x = u.x * (0.3 + k * 0.32); v.set(x, -k * VL, vz(x, k) + 0.01 * Math.sin(u.x * 14) * k); return 0; }, (c, v, u) => { const k = 0.5 - u.y; tint(c, K.veil2, K.veil, ss(0, 0.8, k)); if (Math.abs(u.x) > 0.46 || k > 0.96) c.lerp(_e.set(K.trim), 0.5); }));
  yield;
  for (const [x0, y0] of [[-0.12, -0.2], [0.1, -0.32], [-0.02, -0.45], [0.16, -0.56], [-0.18, -0.62], [0.04, -0.72], [-0.1, -0.84], [0.2, -0.86], [-0.24, -0.92]]) { const k = -y0 / VL, x = x0 * (0.6 + k * 0.5), z = vz(x, k); vk.glb.push(P(oct(0.016), lit(0xffffff, 2), [x, y0, z - 0.01], [0, 0, 0], [1, 1, 0.4], lit(K.glow2, 1.8))); }
  yield;
  add(vk, 'veil', new THREE.Vector3(0, 1.45, -0.115)); // (hung from the collar behind her shoulders; her hair falls over it)
  yield;
  // the gown: one cloth to mid-shin, pale at the waist into violet, soft folds, a line of light at the hem; its lower part
  // follows the legs inside it, the light bending with it (glb)
  const gk = kit(), GL = 0.66, gr = (a, k) => 0.146 + 0.1 * k + 0.05 * k * k + 0.011 * Math.sin(a * 12) * ss(0.05, 0.7, k);
  yield;
  gk.cl2.push(sculpt(new THREE.CylinderGeometry(1, 1, 1, 60, 18, true), (v, u) => { const a = Math.atan2(u.x, u.z), k = 0.5 - u.y, r = gr(a, k); v.set(Math.sin(a) * r, -k * GL, Math.cos(a) * r * 0.94); return 0; },
    (c, v, u) => { const a = Math.atan2(u.x, u.z), k = 0.5 - u.y; tint(c, K.gown, K.violet, ss(0.15, 1, k)); c.lerp(_e.set(0xffffff), 0.14 * Math.pow(Math.max(0, Math.sin(a * 12)), 2)); c.lerp(_e.set(K.violet2), 0.18 * Math.pow(Math.max(0, -Math.sin(a * 12)), 2) * k); }));
  yield;
  gk.glb.push(sculpt(new THREE.TorusGeometry(1, 0.004, 4, 120), (v, u) => { const a = Math.atan2(u.x, u.y), r = gr(a, 1) + 0.004, d = Math.hypot(u.x, u.y) - 1; v.set(Math.sin(a) * (r + d), -GL + 0.008 + u.z, Math.cos(a) * (r + d) * 0.94); return 0; }, (c) => c.copy(lit(K.glow2, 1.8))));
  yield;
  add(gk, 'gown', new THREE.Vector3(0, 1.0, 0));
  yield;
  // legs: violet boots under the gown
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
  // arms: long pale sleeves flaring violet at the wrist, rose-silver cuffs, slender hands
  for (const [n, s] of [['L', -1], ['R', 1]]) {
    const p = kit();
    p.cl.push(sculpt(lathe([[0.001, 0.05], [0.052, 0], [0.05, -0.12], [0.043, -0.26], [0.042, -0.32], [0.052, -0.42], [0.068, -0.49], [0.07, -0.5]].sort((a, c) => a[1] - c[1]), 16), () => 0, (c, v) => tint(c, K.gown, K.violet, 0.1 + 0.8 * ss(-0.3, -0.5, v.y))));
    p.cl2.push(sculpt(new THREE.CylinderGeometry(0.068, 0.044, 0.14, 16, 2, true), (v) => { v.y -= 0.43; return 0; }, (c, v, u) => tint(c, K.violet, K.violet2, 0.5 - u.y)));
    p.ar.push(P(ring(0.046, 0.009, 5, 16), K.trim, [0, -0.5, 0], [H, 0, 0], [1, 1, 1], K.trim2));
    p.sk.push(sculpt(new THREE.SphereGeometry(1, 12, 10), (v, u) => { v.set(u.x * 0.03, -0.52 + u.y * 0.037, 0.007 + u.z * 0.02); return 0; }, (c) => c.set(K.skin)));
    for (const k of [-1, 0, 1]) p.sk.push(...taper([k * 0.014, -0.545, 0.011], [k * 0.015, -0.59, 0.027], 0.0078, 0.0064, K.skin, null, 6));
    p.sk.push(...taper([0.023, -0.52, 0.016], [0.018, -0.551, 0.04], 0.0074, 0.0062, K.skin, null, 6));
    add(p, 'arm' + n, new THREE.Vector3(s * 0.24, 1.4, 0));
  }
  yield;
  SK.bone('gown', B.hips, 0, 0.08, 0);
  yield;
  SK.bone('veil0', B.chest, 0, 1.45 - 1.27, -0.115); SK.bone('veil1', B.veil0, 0, -0.3, 0); SK.bone('veil2', B.veil1, 0, -0.3, 0);
  const TS = [0.25, 0.52, 0.78], tq = TS.map((s) => curve.getPointAt(s)), TSAMP = Array.from({ length: 61 }, (_, i) => [i / 60, curve.getPointAt(i / 60)]);
  SK.bone('tail0', B.head, tq[0].x, tq[0].y - 1.51, tq[0].z); SK.bone('tail1', B.tail0, tq[1].x - tq[0].x, tq[1].y - tq[0].y, tq[1].z - tq[0].z); SK.bone('tail2', B.tail1, tq[2].x - tq[1].x, tq[2].y - tq[1].y, tq[2].z - tq[1].z);
  yield;
  const rules = { ...SK.rules,
    gown: (x, y, z) => { const low = ss(-0.02, -0.34, y), side = ss(-0.12, 0.12, x), w = 0.9 * low; return [['gown', 1 - w], ['legL', w * (1 - side)], ['legR', w * side]]; },
    veil: (x, y) => { const t = Math.max(0, Math.min(2, -y / 0.3)), i = Math.min(1, Math.floor(t)), f = t - i; return [['veil' + i, 1 - f], ['veil' + (i + 1), f]]; },
    hair: (x, y, z) => { let best = 1e9, bs = 0; for (const [s, p] of TSAMP) { const d = (p.x - x) ** 2 + (p.y - y) ** 2 + (p.z - z) ** 2; if (d < best) { best = d; bs = s; } }
      const wt = Math.sqrt(best) < 0.12 ? ss(0.1, 0.25, bs) : 0; let tw = [0, 0, 1];
      if (bs <= TS[0]) tw = [1, 0, 0]; else if (bs <= TS[1]) { const f = (bs - TS[0]) / (TS[1] - TS[0]); tw = [1 - f, f, 0]; } else if (bs <= TS[2]) { const f = (bs - TS[1]) / (TS[2] - TS[1]); tw = [0, 1 - f, f]; }
      return [['head', 1 - wt], ['tail0', wt * tw[0]], ['tail1', wt * tw[1]], ['tail2', wt * tw[2]]]; } };
  yield;
  yield* skinBodySteps(group, body, B, PIECES, rules);
  yield;
  // what stays whole: the circlet's seven stars (her own the faintest), the hooded lantern, her star, the ring
  const M = mats();
  yield;
  const starMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffffff).multiplyScalar(1.6) }), faintMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(K.glow).multiplyScalar(1.0), transparent: true, opacity: 0.55 });
  yield;
  const starGeo = fuseAll([P(oct(0.026), 0xffffff, [0, 0, 0], [0, 0, 0], [1, 1.5, 1])]), stars = [], q2 = new THREE.Vector3();
  yield;
  for (let i = 0; i < 7; i++) { const a = H + ((i - 3) / 7) * TAU; fc.at(q2, cdir(a), false); q2.addScaledVector(q2.clone().sub(HCv).normalize(), 0.032); const s = new THREE.Mesh(starGeo, i === 3 ? faintMat : starMat); s.position.set(q2.x, q2.y - 1.51 + 0.01, q2.z); s.scale.setScalar(i === 3 ? 0.5 : 0.62); s.userData.s0 = s.scale.x; /* (small, on the band) */ B.head.add(s); stars.push(s); }
  yield;
  const lantern = new THREE.Group(); lantern.position.set(0, -0.07, 0.04); B.handR.add(lantern);
  yield;
  { const fr = [P(cyl(0.006, 0.006, 0.12, 4), K.trim, [0, -0.06, 0]), P(cone(0.08, 0.075, 8), K.trim, [0, -0.155, 0], [0, 0, 0], [1, 1, 1], K.trim2), P(cyl(0.066, 0.066, 0.016, 8), K.trim, [0, -0.35, 0], [0, 0, 0], [1, 1, 1], K.trim2)];
    for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU + PI / 4; fr.push(P(box(0.01, 0.16, 0.01), K.trim, [Math.cos(a) * 0.055, -0.27, Math.sin(a) * 0.055])); }
    lantern.add(new THREE.Mesh(fuseAll(fr), M.ar), new THREE.Mesh(fuseAll([P(oct(0.045), lit(0xffffff, 2.2), [0, -0.27, 0], [0, 0, 0], [1, 1.5, 1], lit(K.glow, 2.2))]), M.gl)); }
  yield;
  const lampGlowMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(K.glow).multiplyScalar(1.5), transparent: true, opacity: 0.3, blending: THREE.AdditiveBlending, depthWrite: false });
  yield;
  const lampGlow = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 8), lampGlowMat); lampGlow.position.y = -0.27; lantern.add(lampGlow);
  yield;
  const halo = new THREE.Group(); halo.position.set(0, 1.7 - 1.51, 0); B.head.add(halo); // (an empty mount: the game turns and swells a hero's halo; hers is her circlet)
  yield;
  const crystal = new THREE.Mesh(fuseAll([P(oct(0.11), lit(K.glow, 2.4), [0, 0, 0], [0, 0, 0], [1, 1.6, 1])]), M.gl); crystal.position.set(0.45, 1.75, 0); group.add(crystal);
  yield;
  const fr = new THREE.Mesh(new THREE.RingGeometry(0.48, 0.6, 40).rotateX(-H), new THREE.MeshBasicMaterial({ color: new THREE.Color(K.glow).multiplyScalar(1.4), transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false })); fr.position.y = 0.04; group.add(fr);
  yield;
  const wake = (k) => { faintMat.opacity = 0.45 + 0.55 * k; stars[3].scale.setScalar(0.5 + 0.35 * k); };
  yield;
  const HR = { group, phase: 0, fall: 0, parts: { body, legL: B.legL, legR: B.legR, armL: B.armL, armR: B.armR, crystal, halo, ring: fr, staff: lantern, cape: B.veil0, wake, fore: new Map([[B.armL, B.foreL], [B.armR, B.foreR]]), bones: B } };
  yield;
  // a quiet step: the gown sways, its hem with her legs, the veil streams, the lantern hangs and rocks, the Sisters twinkle
  HR.parts.anim = (t, run, dt, dead) => {
    const ph = HR.phase, c = Math.cos(ph), up = dead ? 0 : 1;
    if (!dead) { B.legL.rotation.x *= 0.6; B.legR.rotation.x *= 0.6; } /* (the robe follows the legs more, 0.9 from near the waist, and the stride is shorter: at 0.5 and 0.75 a leg came through the robe at a full run; Domeworlds' fix, 2026-12-06) */
    // a knee bends while its leg swings forward through the air (its rotation.x falling: cos(phase) < 0 for the left leg), near straight while the foot is down
    const kL = up * (run * (0.1 + 0.85 * Math.max(0, -c)) + 0.05), kR = up * (run * (0.1 + 0.85 * Math.max(0, c)) + 0.05);
    B.shinL.rotation.x = kL; B.shinR.rotation.x = kR; B.footL.rotation.x = -kL * 0.5 - B.legL.rotation.x * 0.35; B.footR.rotation.x = -kR * 0.5 - B.legR.rotation.x * 0.35;
    B.hips.rotation.set(0, Math.sin(ph) * 0.07 * run, Math.sin(ph) * 0.04 * run);
    B.chest.rotation.set(Math.sin(t * 1.5) * 0.016 * up, -Math.sin(ph) * 0.08 * run, 0);
    B.head.rotation.set(0, Math.sin(t * 0.6) * 0.06 * (1 - run) * up, 0);
    B.foreL.rotation.x = -(0.2 + 0.4 * run) * up; B.foreR.rotation.x = -(0.2 + 0.4 * run) * up;
    B.gown.rotation.x = up * (run * 0.16 + Math.sin(t * 2.4) * 0.02);
    B.tail0.rotation.set(0.02 + 0.07 * run + Math.sin(t * 3.2) * 0.04, 0, Math.sin(t * 2) * 0.05); B.tail1.rotation.set(0.02 + 0.05 * run + Math.sin(t * 3.2 - 0.9) * 0.05, 0, Math.sin(t * 2 - 0.8) * 0.06); B.tail2.rotation.set(0.02 + 0.04 * run + Math.sin(t * 3.2 - 1.8) * 0.06, 0, Math.sin(t * 2 - 1.6) * 0.07);
    B.veil0.rotation.x = up * (0.04 + 0.09 * run + Math.sin(t * 2) * 0.02); B.veil1.rotation.x = up * (0.03 + 0.07 * run + Math.sin(t * 2.8 + 1) * 0.03 * (0.3 + run)); B.veil2.rotation.x = up * (0.02 + 0.06 * run + Math.sin(t * 2.8 + 2) * 0.04 * (0.3 + run));
    if (lantern.parent) { lantern.rotation.x = -(B.armR.rotation.x + B.foreR.rotation.x) + Math.sin(t * 2.6) * 0.12 * (0.4 + run); lantern.rotation.z = -B.armR.rotation.z + Math.sin(t * 1.9) * 0.06; }
    lampGlowMat.opacity = 0.26 + Math.sin(t * 5.3) * 0.06 + Math.sin(t * 8.1) * 0.03;
    for (let i = 0; i < 7; i++) if (i !== 3) stars[i].scale.setScalar(stars[i].userData.s0 * (0.85 + Math.max(0, Math.sin(t * 2.2 + i * 1.7)) * 0.45));
  };
  yield;
  return HR;
}
export { K as COLOURS }; // (its colour table: a costume recolours it while a look is built, render.js dressSteps; 2026-12-06)
