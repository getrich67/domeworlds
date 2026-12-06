// COPIED from Sealwatch src/ilen.js by tools/port-sw.mjs: do not edit here (edit Sealwatch's, or the patch in port-sw.mjs).
// Ilen, the Harper of Vega, made the new way (2026-12-05; the user: "new heroes to make ... Ysra and Ilen"). From Domeworlds
// (makeIlen; its copy in dw/heroes.js is her light body): the last harper of the first travellers. A cream robe (cream on
// purpose: lilac vanished on Lyra's lilac shore) with a violet hem and a gold sash, long silver hair, a circlet with Vega's
// blue star, a small gold harp on her left arm, three notes of song circling her. Now sculpted: a face with blue eyes that
// glow softly under fine silver brows (no lid lines); her hair in ONE mesh, a lock by each cheek and a long fall down her
// back; the robe one cloth to mid-shin (as the other gowns: the user wanted their legs seen, and kept it so), its hem moving with her legs;
// the harp a lyre of gold with strings of light; and bones: her hair sways. In a match the harp is put away (parts.staff).
import * as THREE from 'three';
import { skinPalette } from './skinpal.js';
import { P, taper, box, cyl, cone, ball, ring, lathe, lit, oct } from './skinart.js';
import { ss, knot, tint, sculpt, noise } from './skinsculpt.js';
import { mats, kit, fuseAll, stroke, tube, trunk, face, oneHairSteps, skinBodySteps, skeleton, runSteps } from './skinherokit.js';

const PI = Math.PI, H = PI / 2, TAU = 2 * PI;
const _e = new THREE.Color();
const K0 = { robe: 0xfff2dc, robe2: 0xe6d6bc, violet: 0x5a3aa0, violet2: 0x3c2478, gold: 0xe8b860, gold2: 0xa07028, hair: 0xeef0f8, hair2: 0xb4b8cc, tip: 0xffffff, skin: 0xe8d0c0, skin2: 0xcab2a2, blush: 0xf0b4a8, boot: 0x3a2a5a, boot2: 0x231a3a, glow: 0xffd8a0, glow2: 0xfff2dc, vega: 0xe4eeff, vega2: 0x8fb4ff, eye: 0x9fc4ff, eye2: 0x4a6ad0, crease: 0x4a3a40 };
let K = K0;
// a Domeworlds costume's colours: which of hers (or his) each palette key stands for (port-sw.mjs, from makeIlen)
const ROLE = {'suit': 'robe', 'suit2': 'violet', 'gold': 'gold', 'hair': 'hair', 'boot': 'boot', 'glow': 'glow'};

export function ilen(...a) { return runSteps(ilenSteps(...a)); } // (built at once; ilenSteps builds the same in small steps)
export function* ilenSteps(cos = null) {
  K = skinPalette(K0, cos, ROLE);
  const group = new THREE.Group(), body = new THREE.Group(); group.add(body);
  yield;
  const PIECES = [], add = (kt, rule, off = null) => { for (const k in kt) for (const g of kt[k]) PIECES.push({ g, key: k, rule, off }); };
  yield;
  const T = trunk({ wx: [0.13, 0.142, 0.13, 0.116, 0.128, 0.148, 0.156, 0.15, 0.098, 0.046], fz: [0.096, 0.1, 0.094, 0.086, 0.094, 0.11, 0.116, 0.092, 0.062, 0.042], bz: [0.096, 0.104, 0.094, 0.088, 0.092, 0.098, 0.104, 0.094, 0.062, 0.042], y0: 0.88, y1: 1.52 });
  yield;
  const b = kit();
  yield;
  // the bodice: violet at the waist rising into cream at the breast, soft folds; a gold belt
  b.cl.push(T.shell(0.0, 1.0, 0.005, (c, v, t, a) => { tint(c, K.violet, K.robe, ss(0.05, 0.55, t)); c.lerp(_e.set(K.robe2), 0.22 * Math.pow(Math.abs(Math.sin(a * 4 + t * 3)), 5) * t); }), P(ball(0.115, 16, 10), K.violet, [0, 0.9, 0], [0, 0, 0], [1.05, 0.6, 0.85]));
  yield;
  b.ar.push(P(ring(0.142, 0.017, 6, 30), K.gold, [0, 1.04, 0.004], [H, 0, 0], [1, 1, 0.78], K.gold2));
  yield;
  // the gold sash, as in her design: a flat band across her breast from her left shoulder to her right hip, lying on the robe
  { const ang = 0.55, cy = 1.22, len = 0.5, wd = 0.06, dx = -Math.sin(ang), dy = Math.cos(ang); b.arb.push(sculpt(new THREE.PlaneGeometry(1, 1, 2, 20), (v, u) => { const x = dx * len * u.y + dy * wd * u.x, y = cy + dy * len * u.y - dx * wd * u.x, hh = Math.max(0, Math.min(1, (y - 0.88) / 0.64)), wxh = Math.abs(T.at(hh, H, 0)[0]) || 0.15, a = Math.asin(Math.max(-1, Math.min(1, x / wxh))), p = T.at(hh, a, 0.012); v.set(p[0], y, p[2]); return 0; }, (c, v, u) => { tint(c, K.gold, K.gold2, 0.2 + 0.25 * Math.pow(Math.abs(Math.sin(u.y * 18)), 4)); if (Math.abs(u.x) > 0.4) c.lerp(_e.set(0xfff0c0), 0.4); })); }
  yield;
  // neck, her face, blue eyes that glow softly, fine silver brows
  const fc = face({ hc: [0, 1.68, 0.012], hr: [0.108, 0.132, 0.124], skin: K.skin, skin2: K.skin2, blush: K.blush, crease: K.crease, eye: K.eye, eye2: K.eye2, lash: 0x3a3040, chin: 0.36 });
  yield;
  b.sk.push(sculpt(lathe([[0.04, 1.49], [0.038, 1.55], [0.044, 1.6]], 16), () => 0, (c) => c.set(K.skin)), fc.skin()); fc.eyes(b, { lids: false }); fc.brows(b, { c: 0xc8ccdc, c2: 0x9096ae, w: 0.05, arch: 0.05, lift: 0.012 });
  yield;
  add(b, 'torso');
  yield;
  // the hair: one mesh, silver; swept back from the brow under the circlet, a lock by each cheek, a long fall down her back
  const tieD = new THREE.Vector3(0, 0.2, -1).normalize(), tp = new THREE.Vector3(); fc.at(tp, tieD, false); tp.addScaledVector(tieD, 0.03);
  yield;
  const curve = new THREE.CatmullRomCurve3([tp.clone(), tp.clone().add(new THREE.Vector3(0, -0.045, -0.05)), new THREE.Vector3(0, 1.45, -0.19), new THREE.Vector3(0.004, 1.24, -0.2), new THREE.Vector3(0, 1.03, -0.205), new THREE.Vector3(0.004, 0.88, -0.2)]);
  yield;
  const hair = yield* oneHairSteps({ fc, tie: tieD, curve,
    hl: (ph) => knot([0, 0.6, 1.2, 1.6, 2.4, PI], [0.56, 0.42, -0.02, -0.32, -0.6, -0.7], Math.abs(ph)),
    hang: (ph, el0) => { const lw = Math.exp(-(((Math.abs(ph) - 1.02) / 0.24) ** 2)); return [el0 - 0.07 + (-1.85 - el0 + 0.07) * lw, 0]; },
    radius: (s) => 0.07 * (1 - 0.5 * Math.pow(s, 1.4)) * (1 + 0.15 * Math.exp(-(((s - 0.08) / 0.07) ** 2))),
    section: (f, s) => { const c = Math.cos(f), part = ss(0.6, 1, s); return [1.8, 0.5 * (1 + (Math.pow(Math.abs(c), 0.6) - 1) * ss(0.7, 0.98, s)), Math.tanh(c * 6) * 0.025 * part]; },
    paint: (c, s, q, f) => { tint(c, K.hair, K.hair2, 0.14 * Math.pow(Math.abs(Math.sin(f * 16)), 3) + 0.08 * Math.pow(Math.abs(Math.sin(f * 5 + 1)), 4) + (s >= 0 ? 0.18 : 0)); c.lerp(_e.set(K.tip), 0.5 * ss(0.85, 1, q)); c.lerp(_e.set(0xffffff), 0.3 * (1 - ss(0, 0.1, Math.abs(q - 0.3)))); } });
  yield;
  PIECES.push({ g: hair.geo, key: 'hair', rule: 'hair', off: null });
  yield;
  // the circlet: a band of gold over her brow, lower at the back (Vega's star at its front stays whole, below, to shine)
  const HCv = new THREE.Vector3(0, 1.68, 0.012), cdir = (a) => new THREE.Vector3(Math.cos(a), 0.5 - 0.22 * ss(-0.2, -1, Math.sin(a)), Math.sin(a)).normalize();
  yield;
  { const kt = kit(), q = new THREE.Vector3(); kt.ar.push(sculpt(new THREE.TorusGeometry(1, 0.075, 6, 44), (v, u) => { const a = Math.atan2(u.y, u.x); fc.at(q, cdir(a), false); v.copy(q).addScaledVector(q.clone().sub(HCv).normalize(), 0.028 + u.z * 0.1).add(new THREE.Vector3(0, (Math.hypot(u.x, u.y) - 1) * 0.12, 0)); return 0; }, (c) => tint(c, K.gold, K.gold2, 0.25))); add(kt, 'hair'); }
  yield;
  // the robe: one cloth to mid-shin, cream at the waist deepening to violet at the hem, soft folds, a line of gold light at
  // the hem; its lower part follows the legs inside it, the light bending with it (glb)
  const gk = kit(), GL = 0.66, gr = (a, k) => 0.146 + 0.1 * k + 0.05 * k * k + 0.011 * Math.sin(a * 12) * ss(0.05, 0.7, k);
  yield;
  gk.cl2.push(sculpt(new THREE.CylinderGeometry(1, 1, 1, 60, 18, true), (v, u) => { const a = Math.atan2(u.x, u.z), k = 0.5 - u.y, r = gr(a, k); v.set(Math.sin(a) * r, -k * GL, Math.cos(a) * r * 0.94); return 0; },
    (c, v, u) => { const a = Math.atan2(u.x, u.z), k = 0.5 - u.y; tint(c, K.robe, K.violet, ss(0.35, 1, k)); c.lerp(_e.set(0xffffff), 0.12 * Math.pow(Math.max(0, Math.sin(a * 12)), 2) * (1 - k)); c.lerp(_e.set(K.robe2), 0.2 * Math.pow(Math.max(0, -Math.sin(a * 12)), 2) * (1 - k)); c.lerp(_e.set(K.violet2), 0.2 * Math.pow(Math.max(0, -Math.sin(a * 12)), 2) * k); }));
  yield;
  gk.glb.push(sculpt(new THREE.TorusGeometry(1, 0.0045, 4, 120), (v, u) => { const a = Math.atan2(u.x, u.y), r = gr(a, 1) + 0.004, d = Math.hypot(u.x, u.y) - 1; v.set(Math.sin(a) * (r + d), -GL + 0.008 + u.z, Math.cos(a) * (r + d) * 0.94); return 0; }, (c) => c.copy(lit(0xffe0a0, 1.8))));
  yield;
  add(gk, 'gown', new THREE.Vector3(0, 1.0, 0));
  yield;
  // legs: violet under the robe, dark violet boots
  const SK = skeleton(body, { hip: 0.92, spine: 1.06, chest: 1.27, neck: 1.51, sx: 0.24, sy: 1.4, lx: 0.08 }), B = SK.B;
  yield;
  for (const [n, x] of [['L', -0.08], ['R', 0.08]]) {
    const p = kit();
    p.cl.push(sculpt(lathe([[0.001, 0.05], [0.066, 0], [0.068, -0.12], [0.054, -0.4], [0.048, -0.46], [0.001, -0.5]].sort((a, c) => a[1] - c[1]), 12), () => 0, (c) => c.set(K.violet2)));
    p.cl.push(sculpt(lathe([[0.001, -0.44], [0.058, -0.45], [0.058, -0.52], [0.052, -0.62], [0.046, -0.82], [0.001, -0.83]].sort((a, c) => a[1] - c[1]), 12), () => 0, (c, v) => tint(c, K.boot, K.boot2, 0.25 + 0.3 * ss(-0.5, -0.8, v.y))));
    p.cl.push(sculpt(new THREE.SphereGeometry(1, 16, 10), (v, u) => { v.set(u.x * 0.044, -0.85 + Math.max(u.y, -0.55) * 0.05, 0.035 + u.z * (u.z > 0 ? 0.11 : 0.055)); return 0; }, (c, v, u) => tint(c, K.boot, K.boot2, 0.4 * ss(0.4, -0.5, u.y))));
    p.ar.push(P(ring(0.058, 0.008, 4, 16), K.gold, [0, -0.45, 0], [H, 0, 0], [1, 1, 1], K.gold2));
    add(p, 'leg' + n, new THREE.Vector3(x, 0.92, 0));
  }
  yield;
  // arms: wide cream sleeves, violet within, gold cuffs, slender hands
  for (const [n, s] of [['L', -1], ['R', 1]]) {
    const p = kit();
    p.cl.push(sculpt(lathe([[0.001, 0.05], [0.052, 0], [0.05, -0.12], [0.043, -0.26], [0.044, -0.32], [0.06, -0.42], [0.078, -0.49], [0.08, -0.5]].sort((a, c) => a[1] - c[1]), 16), () => 0, (c, v) => { tint(c, K.robe, K.robe2, 0.1 + 0.3 * ss(-0.3, -0.5, v.y)); c.lerp(_e.set(K.robe2), 0.25 * Math.pow(Math.abs(Math.sin(Math.atan2(v.x, v.z) * 5)), 4) * ss(-0.3, -0.5, v.y)); }));
    p.cl2.push(sculpt(new THREE.CylinderGeometry(0.078, 0.05, 0.12, 16, 2, true), (v) => { v.y -= 0.44; return 0; }, (c, v, u) => tint(c, K.violet, K.violet2, 0.5 - u.y)));
    p.ar.push(P(ring(0.08, 0.011, 5, 20), K.gold, [0, -0.5, 0], [H, 0, 0], [1, 1, 1], K.gold2), P(ring(0.034, 0.008, 5, 14), K.gold, [0, -0.505, 0], [H, 0, 0]));
    p.sk.push(sculpt(new THREE.SphereGeometry(1, 12, 10), (v, u) => { v.set(u.x * 0.03, -0.52 + u.y * 0.037, 0.007 + u.z * 0.02); return 0; }, (c) => c.set(K.skin)));
    for (const k of [-1, 0, 1]) p.sk.push(...taper([k * 0.014, -0.545, 0.011], [k * 0.015, -0.59, 0.027], 0.0078, 0.0064, K.skin, null, 6));
    p.sk.push(...taper([s * -0.023, -0.52, 0.016], [s * -0.018, -0.551, 0.04], 0.0074, 0.0062, K.skin, null, 6));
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
  // what stays whole: Vega's blue star on the circlet, the harp, the three notes, the empty halo mount, her star, the ring
  const M = mats();
  yield;
  { const q2 = new THREE.Vector3(); fc.at(q2, cdir(H), false); q2.addScaledVector(q2.clone().sub(HCv).normalize(), 0.036);
    const vega = new THREE.Mesh(fuseAll([P(oct(0.022), lit(0xffffff, 2.0), [0, 0, 0], [0, 0, 0], [1, 1.5, 0.6], lit(K.vega2, 1.8))]), M.gl); vega.position.set(q2.x, q2.y - 1.51 + 0.012, q2.z); B.head.add(vega);
    vega.add(new THREE.Mesh(fuseAll([P(ball(0.034, 12, 8), lit(K.vega2, 0.16), [0, 0, 0], [0, 0, 0], [1, 1, 0.3])]), M.soft)); }
  yield;
  // the harp: a small lyre of gold on her left arm, two horns curving up from a rounded sound-box to a bar, strings of light
  const staff = new THREE.Group(); staff.position.set(-0.01, 0.02, 0.1); staff.rotation.set(0, -0.5, 0); B.handL.add(staff);
  yield;
  { const fr = [];
    for (const s of [-1, 1]) fr.push(tube(new THREE.CatmullRomCurve3([new THREE.Vector3(s * 0.035, -0.07, 0), new THREE.Vector3(s * 0.085, 0.0, 0), new THREE.Vector3(s * 0.07, 0.09, 0), new THREE.Vector3(s * 0.1, 0.16, 0)]), 0.012, 14, 0.6, 6, K.gold2, K.gold), P(ball(0.012, 8, 6), K.gold, [s * 0.1, 0.162, 0]));
    fr.push(P(cyl(0.008, 0.008, 0.19, 6), K.gold, [0, 0.13, 0], [0, 0, H]));
    fr.push(sculpt(new THREE.SphereGeometry(1, 14, 10), (v, u) => { v.set(u.x * 0.06, -0.085 + u.y * 0.03, u.z * 0.022); return 0; }, (c, v, u) => tint(c, K.gold, K.gold2, 0.3 + 0.4 * ss(0.3, -0.8, u.y))));
    staff.add(new THREE.Mesh(fuseAll(fr), M.ar));
    const st = []; for (let i = 0; i < 5; i++) { const x = -0.04 + i * 0.02; st.push(P(cyl(0.0022, 0.0022, 0.19, 3), lit(0xfff0d0, 2.1), [x, 0.035, 0.002])); }
    staff.add(new THREE.Mesh(fuseAll(st), M.gl)); }
  yield;
  // three notes of song circling her: a round head, a stem, a little flag, in warm light
  const noteGeo = fuseAll([P(ball(0.022, 10, 8), lit(K.glow2, 2), [0, 0, 0], [0, 0, -0.4], [1.3, 0.95, 0.5], lit(K.glow, 2.2)), P(box(0.006, 0.075, 0.006), lit(K.glow2, 2), [0.022, 0.04, 0]), sculpt(new THREE.PlaneGeometry(0.03, 0.035, 2, 3), (v, u) => { v.x += 0.037 + 0.006 * Math.sin((u.y + 0.0175) * 60); v.y += 0.06 - u.x * 0.6; return 0; }, (c) => c.copy(lit(K.glow, 2.1)))]);
  yield;
  const notes = []; for (let i = 0; i < 3; i++) { const d = new THREE.Mesh(noteGeo, M.gl); d.add(new THREE.Mesh(fuseAll([P(ball(0.04, 10, 8), lit(K.glow, 0.1), [0, 0.02, 0])]), M.soft)); body.add(d); notes.push(d); }
  yield;
  const halo = new THREE.Group(); halo.position.set(0, 1.7 - 1.51, 0); B.head.add(halo); // (an empty mount: the game turns and swells a hero's halo; hers is her circlet and Vega's star)
  yield;
  const crystal = new THREE.Mesh(fuseAll([P(oct(0.11), lit(K.glow, 2.4), [0, 0, 0], [0, 0, 0], [1, 1.6, 1])]), M.gl); crystal.position.set(0.45, 1.75, 0); group.add(crystal);
  yield;
  const fr = new THREE.Mesh(new THREE.RingGeometry(0.48, 0.6, 40).rotateX(-H), new THREE.MeshBasicMaterial({ color: new THREE.Color(K.glow).multiplyScalar(1.4), transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false })); fr.position.y = 0.04; group.add(fr);
  yield;
  const HR = { group, phase: 0, fall: 0, parts: { body, legL: B.legL, legR: B.legR, armL: B.armL, armR: B.armR, crystal, halo, ring: fr, coat: B.gown, harp: staff, staff, fore: new Map([[B.armL, B.foreL], [B.armR, B.foreR]]), bones: B } };
  yield;
  // a harper's easy step: the robe sways, its hem with her legs, her hair sways, the harp rocks on her arm, the notes circle
  HR.parts.anim = (t, run, dt, dead) => {
    const ph = HR.phase, c = Math.cos(ph), up = dead ? 0 : 1;
    if (!dead) { B.legL.rotation.x *= 0.6; B.legR.rotation.x *= 0.6; } /* (the robe follows the legs more, 0.9 from near the waist, and the stride is shorter: at 0.5 and 0.75 a leg came through the robe at a full run; Domeworlds' fix, 2026-12-06) */
    // a knee bends while its leg swings forward through the air (its rotation.x falling: cos(phase) < 0 for the left leg), near straight while the foot is down
    const kL = up * (run * (0.1 + 0.85 * Math.max(0, -c)) + 0.05), kR = up * (run * (0.1 + 0.85 * Math.max(0, c)) + 0.05);
    B.shinL.rotation.x = kL; B.shinR.rotation.x = kR; B.footL.rotation.x = -kL * 0.5 - B.legL.rotation.x * 0.35; B.footR.rotation.x = -kR * 0.5 - B.legR.rotation.x * 0.35;
    B.hips.rotation.set(0, Math.sin(ph) * 0.07 * run, Math.sin(ph) * 0.04 * run);
    B.chest.rotation.set(Math.sin(t * 1.5) * 0.016 * up, -Math.sin(ph) * 0.08 * run, 0);
    B.head.rotation.set(0, Math.sin(t * 0.6) * 0.06 * (1 - run) * up, 0);
    B.foreL.rotation.x = -(0.45 + 0.3 * run) * up; B.foreR.rotation.x = -(0.2 + 0.4 * run) * up;
    B.gown.rotation.x = up * (run * 0.16 + Math.sin(t * 2.2) * 0.02);
    B.tail0.rotation.set(0.02 + 0.07 * run + Math.sin(t * 3.2) * 0.04, 0, Math.sin(t * 2) * 0.05); B.tail1.rotation.set(0.02 + 0.05 * run + Math.sin(t * 3.2 - 0.9) * 0.05, 0, Math.sin(t * 2 - 0.8) * 0.06); B.tail2.rotation.set(0.02 + 0.04 * run + Math.sin(t * 3.2 - 1.8) * 0.06, 0, Math.sin(t * 2 - 1.6) * 0.07);
    if (staff.parent) staff.rotation.z = Math.sin(t * 1.7) * 0.08;
    for (let i = 0; i < 3; i++) { const a = t * 1.4 + (i / 3) * TAU; notes[i].position.set(Math.cos(a) * 0.5, 1.3 + Math.sin(t * 2.6 + i) * 0.14, Math.sin(a) * 0.5); notes[i].rotation.y = -a + H; notes[i].visible = !dead; }
  };
  yield;
  return HR;
}
export { K as COLOURS }; // (its colour table: a costume recolours it while a look is built, render.js dressSteps; 2026-12-06)
