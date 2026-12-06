// COPIED from Sealwatch src/tethys.js by tools/port-sw.mjs: do not edit here (edit Sealwatch's, or the patch in port-sw.mjs).
// Tethys, the Envoy of the Council of Saturn, made the new way (2026-12-05; the user: "next hero"). As in Domeworlds (whose
// copy in dw/heroes.js stays): a gown of white and gold plates, a gold sash, a gold collar and girdle, the Council's seal (a
// hexagon of light) over her heart, gold shoulder pieces like the curve of a ring, long silver hair under a gold diadem
// with the Hexagon, eyes of gold light, a gold Council ring of light floating at each hand, a halo of Saturn and its rings.
// Now sculpted: a face with gold eyes that glow softly, fine silver brows, no lid lines; her hair in ONE mesh, swept back
// under the diadem with a lock by each cheek and two long streams down her back; the gown's plates edged in gold, its hem
// moving with her legs; and bones: the hair streams, the sash's end sways. In a match the rings are put away (parts.away).
import * as THREE from 'three';
import { skinPalette } from './skinpal.js';
import { P, taper, box, cyl, cone, ball, ring, lathe, lit, oct } from './skinart.js';
import { ss, knot, tint, sculpt, noise } from './skinsculpt.js';
import { mats, kit, fuseAll, stroke, trunk, face, oneHairSteps, skinBodySteps, skeleton, runSteps } from './skinherokit.js';

const PI = Math.PI, H = PI / 2, TAU = 2 * PI;
const _e = new THREE.Color();
const K0 = { gown: 0xf6f0e4, gown2: 0xdcd0b8, gold: 0xe8c070, gold2: 0xa87a30, sash: 0xd4a24e, sash2: 0x9a6e28, skin: 0xeedccc, skin2: 0xd0bcac, blush: 0xeeb2a8, hair: 0xeceef6, hair2: 0xb0b4c8, tip: 0xffffff, boot: 0xc8a050, boot2: 0x8a6a30, glow: 0xf5b84d, glow2: 0xffe6b0, crease: 0x5a4434 };
let K = K0;
// a Domeworlds costume's colours: which of hers (or his) each palette key stands for (port-sw.mjs, from makeTethys)
const ROLE = {'suit': 'gown', 'suit2': 'gown2', 'gold': 'gold', 'armor': 'sash', 'hair': 'hair', 'boot': 'boot', 'glow': 'glow'};

export function tethys(...a) { return runSteps(tethysSteps(...a)); } // (built at once; tethysSteps builds the same in small steps)
export function* tethysSteps(cos = null) {
  K = skinPalette(K0, cos, ROLE);
  const group = new THREE.Group(), body = new THREE.Group(); group.add(body);
  yield;
  const PIECES = [], add = (kt, rule, off = null) => { for (const k in kt) for (const g of kt[k]) PIECES.push({ g, key: k, rule, off }); };
  yield;
  const T = trunk({ wx: [0.13, 0.142, 0.13, 0.116, 0.128, 0.148, 0.158, 0.15, 0.098, 0.046], fz: [0.096, 0.1, 0.094, 0.086, 0.094, 0.11, 0.116, 0.092, 0.062, 0.042], bz: [0.096, 0.104, 0.094, 0.088, 0.092, 0.098, 0.104, 0.094, 0.062, 0.042], y0: 0.88, y1: 1.52 });
  yield;
  const b = kit();
  yield;
  // the bodice of white with a faint sheen; a gold girdle; a gold collar round the base of the neck
  b.cl.push(T.shell(0.0, 1.0, 0.005, (c, v, t, a) => { tint(c, K.gown2, K.gown, ss(0.0, 0.5, t)); c.lerp(_e.set(0xffffff), 0.18 * Math.pow(Math.abs(Math.sin(a * 3 + t * 4)), 6)); }), P(ball(0.115, 16, 10), K.gown2, [0, 0.9, 0], [0, 0, 0], [1.05, 0.6, 0.85]));
  yield;
  b.ar.push(P(ring(0.14, 0.018, 6, 30), K.gold, [0, 1.04, 0.004], [H, 0, 0], [1, 1, 0.78], K.gold2));
  yield;
  b.ar.push(sculpt(lathe([[0.046, 1.475], [0.08, 1.48], [0.108, 1.465], [0.118, 1.452], [0.092, 1.49], [0.056, 1.505]], 28), (v) => { v.z *= 0.86; return 0; }, (c, v) => tint(c, K.gold, K.gold2, 0.3 + 0.4 * ss(1.48, 1.45, v.y))));
  yield;
  // the sash: a band of gold from the right shoulder across to the left hip, its end hanging (on its own bone)
  b.ar.push(sculpt(new THREE.PlaneGeometry(1, 1, 2, 22), (v, u) => {
    const t = u.y + 0.5, h = 0.12 + 0.86 * t, a = -0.85 + 1.75 * t, w = -u.x * 0.16, hh = h + w * 0.9, aa = a + w * 0.7;
    const p = T.at(Math.min(0.97, hh), aa, 0.016 + 0.006 * ss(0.4, 0.6, hh)); v.set(p[0], p[1], p[2]); return 0;
  }, (c, v, u) => { tint(c, K.sash, K.sash2, 0.25 + 0.3 * Math.pow(Math.abs(Math.sin(u.y * 14)), 4)); if (Math.abs(u.x) > 0.38) c.lerp(_e.set(K.glow2), 0.7); }));
  yield;
  const sk = kit(); { const p = T.at(0.12, -0.85, 0.02); sk.ar.push(sculpt(new THREE.PlaneGeometry(1, 1, 2, 10), (v, u) => { const t = 0.5 - u.y; v.set(p[0] + u.x * 0.07 - 0.01 * t, p[1] - t * 0.3, p[2] + 0.02 + 0.01 * t); return 0; }, (c, v, u) => { tint(c, K.sash, K.sash2, 0.3 + 0.3 * Math.pow(Math.abs(Math.sin(u.y * 14)), 4)); if (Math.abs(u.x) > 0.38 || u.y < -0.44) c.lerp(_e.set(K.glow2), 0.7); })); }
  yield;
  add(sk, 'sash');
  yield;
  // the Council's seal over her heart: a hexagon of light in a gold rim, a soft glow
  { const sp = T.at(0.7, -0.4, 0.02), x = sp[0], y = sp[1], z = sp[2] + 0.008;
    b.ar.push(P(new THREE.TorusGeometry(0.04, 0.007, 4, 6), K.gold, [x, y, z], [0, 0, H], [1, 1, 0.5], K.gold2));
    b.gl.push(P(cyl(0.034, 0.034, 0.008, 6), lit(0xffffff, 2), [x, y, z + 0.002], [H, 0, H], [1, 1, 1], lit(K.glow2, 1.8)));
    b.soft.push(sculpt(new THREE.SphereGeometry(1, 12, 6), (v, u) => { v.set(x + u.x * 0.085, y + u.y * 0.085, z + 0.01 + u.z * 0.003); return 0; }, (c, v, u) => c.copy(lit(K.glow, 0.22)).multiplyScalar(Math.pow(Math.max(0, 1 - Math.hypot(u.x, u.y)), 1.8)))); }
  yield;
  // the shoulder pieces: gold, curved like the arc of a ring, a bright edge
  for (const s of [1, -1]) { const g = sculpt(new THREE.SphereGeometry(1, 18, 8, 0, TAU, 0, H), (v, u) => { v.set(u.x * 0.105, u.y * 0.058, u.z * 0.1); return 0; }, (c, v, u) => { tint(c, K.gold, K.sash2, 0.5 - 0.45 * u.y); c.lerp(_e.set(K.glow2), 0.6 * ss(0.12, 0.03, u.y)); }); g.rotateZ(-s * 0.5); g.translate(s * 0.24, 1.425, 0); b.ar.push(g); { const rg = new THREE.TorusGeometry(0.118, 0.006, 4, 32); rg.scale(1, 0.92, 1); rg.rotateX(H); rg.rotateZ(-s * 0.5); rg.translate(s * 0.24, 1.43, 0); b.ar.push(P(rg, K.gold, [0, 0, 0], [0, 0, 0], [1, 1, 1], K.glow2)); } } // (a thin ring round each, like Saturn's)
  yield;
  // neck, her face, gold eyes that glow softly, fine silver brows
  const fc = face({ hc: [0, 1.68, 0.012], hr: [0.11, 0.134, 0.126], skin: K.skin, skin2: K.skin2, blush: K.blush, crease: K.crease, eye: K.glow, eye2: 0xa86a18, lash: 0x4a3a2a, chin: 0.36 });
  yield;
  b.sk.push(sculpt(lathe([[0.04, 1.49], [0.038, 1.55], [0.044, 1.6]], 16), () => 0, (c) => c.set(K.skin)), fc.skin()); fc.eyes(b, { lids: false }); fc.brows(b, { c: 0x9a9cb4, c2: 0x6a6c84, w: 0.05, arch: 0.05, lift: 0.012 });
  yield;
  add(b, 'torso');
  yield;
  // the hair: one mesh, silver, swept back under the diadem, a lock by each cheek, two long streams down her back
  const tieD = new THREE.Vector3(0, 0.2, -1).normalize(), tp = new THREE.Vector3(); fc.at(tp, tieD, false); tp.addScaledVector(tieD, 0.03);
  yield;
  const curve = new THREE.CatmullRomCurve3([tp.clone(), tp.clone().add(new THREE.Vector3(0, -0.045, -0.045)), new THREE.Vector3(0, 1.45, -0.175), new THREE.Vector3(0.004, 1.24, -0.185), new THREE.Vector3(0, 1.03, -0.172), new THREE.Vector3(0.004, 0.8400000000000001, -0.15)]); // (lying close down her back, not floating off it; the user liked it, 2026-12-05)
  yield;
  const hair = yield* oneHairSteps({ fc, tie: tieD, curve,
    hl: (ph) => knot([0, 0.6, 1.2, 1.6, 2.4, PI], [0.56, 0.42, -0.02, -0.32, -0.6, -0.7], Math.abs(ph)),
    hang: (ph, el0) => { const lw = Math.exp(-(((Math.abs(ph) - 1.02) / 0.24) ** 2)); return [el0 - 0.07 + (-1.85 - el0 + 0.07) * lw, 0]; },
    radius: (s) => 0.074 * (1 - 0.5 * Math.pow(s, 1.4)) * (1 + 0.15 * Math.exp(-(((s - 0.08) / 0.07) ** 2))), // (a full fall of hair, tapering only near the ends)
    section: (f, s) => { const c = Math.cos(f), part = ss(0.6, 1, s); return [1.8, 0.52 * (1 + (Math.pow(Math.abs(c), 0.6) - 1) * ss(0.7, 0.98, s)), Math.tanh(c * 6) * 0.025 * part]; }, // (wide and flat against her back, parting a little only at the very ends)
    paint: (c, s, q, f) => { if (s >= 0) tint(c, K.hair, K.hair2, 0.15 + 0.15 * Math.pow(Math.abs(Math.sin(f * 9)), 3) + 0.15 * ss(0.6, 1, s)); else { tint(c, K.hair, K.hair2, 0.16 * Math.pow(Math.abs(Math.sin(f * 16)), 3) + 0.08 * Math.pow(Math.abs(Math.sin(f * 5 + 1)), 4)); c.lerp(_e.set(0xffffff), 0.35 * (1 - ss(0, 0.1, Math.abs(q - 0.3)))); } } });
  yield;
  PIECES.push({ g: hair.geo, key: 'hair', rule: 'hair', off: null });
  yield;
  // the diadem: a gold band over the hair, the Hexagon of light at its brow
  { const kt = kit(), dv = new THREE.Vector3(0, 0.72, 0.69).normalize(), dp = new THREE.Vector3(); fc.at(dp, dv, false);
    kt.ar.push(sculpt(new THREE.TorusGeometry(1, 0.075, 6, 40), (v, u) => { const a = Math.atan2(u.y, u.x), d = new THREE.Vector3(Math.cos(a), 0, Math.sin(a)), p = new THREE.Vector3(); fc.at(p, new THREE.Vector3(d.x, 0.62 - 0.25 * ss(-0.2, -1, Math.sin(a)), d.z).normalize(), false); v.copy(p).addScaledVector(p.clone().sub(new THREE.Vector3(0, 1.68, 0.012)).normalize(), 0.026 + (u.z * 0.012)).add(new THREE.Vector3(0, (Math.hypot(u.x, u.y) - 1) * 0.12, 0)); return 0; }, (c) => c.set(K.gold)));
    const fv = new THREE.Vector3(0, 0.62, 1).normalize(), fp = new THREE.Vector3(); fc.at(fp, fv, false); fp.addScaledVector(fv, 0.036); // (the Hexagon at the band's front, leaning back with the brow)
    kt.ar.push(P(new THREE.TorusGeometry(0.028, 0.006, 4, 6), K.gold, [fp.x, fp.y, fp.z], [-0.5, 0, H], [1, 1, 0.6], K.glow2)); kt.gl.push(P(cyl(0.024, 0.024, 0.008, 6), lit(0xffffff, 2.1), [fp.x, fp.y, fp.z + 0.002], [H - 0.5, 0, H], [1, 1, 1], lit(K.glow2, 1.8)));
    add(kt, 'hair'); }
  yield;
  // the gown: closed to the ground (to mid-shin since 2026-12-05: the user could not see the legs walk), white plates edged in gold, a warm line of light at the hem; its lower part follows the
  // legs inside it, the light bending with it (glb)
  const gk = kit();
  yield;
  // (one continuous gown now, not separate plates: the plates read as a stiff lampshade with slits between them, the user,
  // 2026-12-05) soft folds that deepen toward the hem, ten gold seams painted down it, a gold band and a line of light at the hem
  const GL = 0.68, gr = (a, k) => 0.148 + 0.1 * k + 0.05 * k * k + 0.011 * Math.sin(a * 10) * ss(0.05, 0.7, k), seamOf = (a) => { const f = (((a / TAU) * 10) % 1 + 1) % 1; return Math.min(f, 1 - f); };
  gk.cl2.push(sculpt(new THREE.CylinderGeometry(1, 1, 1, 60, 18, true), (v, u) => { const a = Math.atan2(u.x, u.z), k = 0.5 - u.y, r = gr(a, k); v.set(Math.sin(a) * r, -k * GL, Math.cos(a) * r * 0.94); return 0; },
    (c, v, u) => { const a = Math.atan2(u.x, u.z), k = 0.5 - u.y; tint(c, K.gown, K.gown2, 0.1 + 0.35 * ss(0.3, 1, k) + 0.2 * Math.pow(Math.max(0, -Math.sin(a * 10)), 2) * k); c.lerp(_e.set(K.gold), 0.85 * (1 - ss(0.012, 0.03, seamOf(a + PI / 10))) + 0.9 * ss(0.93, 0.97, k)); }));
  yield;
  gk.glb.push(sculpt(new THREE.TorusGeometry(1, 0.004, 4, 120), (v, u) => { const a = Math.atan2(u.x, u.y), r = gr(a, 1) + 0.004; v.set(Math.sin(a) * r + u.z * 0, -GL + 0.008 + u.z, Math.cos(a) * r * 0.94); v.x += Math.sin(a) * (Math.hypot(u.x, u.y) - 1); v.z += Math.cos(a) * (Math.hypot(u.x, u.y) - 1); return 0; }, (c) => c.copy(lit(K.glow2, 1.8))));
  add(gk, 'gown', new THREE.Vector3(0, 1.02, 0));
  yield;
  // legs: gold slippers under the gown
  const SK = skeleton(body, { hip: 0.92, spine: 1.06, chest: 1.27, neck: 1.51, sx: 0.25, sy: 1.4, lx: 0.09 }), B = SK.B;
  yield;
  for (const [n, x] of [['L', -0.09], ['R', 0.09]]) {
    const p = kit();
    p.cl.push(sculpt(lathe([[0.001, 0.05], [0.066, 0], [0.068, -0.12], [0.054, -0.4], [0.048, -0.46], [0.001, -0.5]].sort((a, c) => a[1] - c[1]), 12), () => 0, (c) => c.set(K.gown2)));
    p.cl.push(sculpt(lathe([[0.001, -0.44], [0.056, -0.45], [0.056, -0.52], [0.05, -0.62], [0.045, -0.82], [0.001, -0.83]].sort((a, c) => a[1] - c[1]), 12), () => 0, (c) => c.set(K.gown2)));
    p.ar.push(sculpt(new THREE.SphereGeometry(1, 16, 10), (v, u) => { v.set(u.x * 0.044, -0.85 + Math.max(u.y, -0.55) * 0.05, 0.035 + u.z * (u.z > 0 ? 0.11 : 0.055)); return 0; }, (c, v, u) => tint(c, K.boot, K.boot2, 0.4 * ss(0.4, -0.5, u.y))));
    p.ar.push(P(ring(0.052, 0.01, 4, 18), K.gold, [0, -0.83, 0], [H, 0, 0], [1, 1, 1], K.gold2));
    add(p, 'leg' + n, new THREE.Vector3(x, 0.92, 0));
  }
  yield;
  // arms: long white sleeves, gold bracelets, slender hands
  for (const [n, s] of [['L', -1], ['R', 1]]) {
    const p = kit();
    p.cl.push(sculpt(lathe([[0.001, 0.05], [0.052, 0], [0.05, -0.12], [0.043, -0.26], [0.041, -0.34], [0.044, -0.44], [0.046, -0.5], [0.001, -0.51]].sort((a, c) => a[1] - c[1]), 16), () => 0, (c, v) => tint(c, K.gown, K.gown2, 0.2 + 0.3 * ss(-0.2, -0.48, v.y))));
    p.ar.push(P(ring(0.05, 0.012, 5, 16), K.gold, [0, -0.47, 0], [H, 0, 0], [1, 1, 1], K.gold2));
    p.sk.push(sculpt(new THREE.SphereGeometry(1, 12, 10), (v, u) => { v.set(u.x * 0.03, -0.52 + u.y * 0.037, 0.007 + u.z * 0.02); return 0; }, (c) => c.set(K.skin)));
    for (const k of [-1, 0, 1]) p.sk.push(...taper([k * 0.014, -0.545, 0.011], [k * 0.015, -0.59, 0.027], 0.0078, 0.0064, K.skin, null, 6));
    p.sk.push(...taper([0.023, -0.52, 0.016], [0.018, -0.551, 0.04], 0.0074, 0.0062, K.skin, null, 6));
    add(p, 'arm' + n, new THREE.Vector3(s * 0.25, 1.4, 0));
  }
  yield;
  SK.bone('gown', B.hips, 0, 0.1, 0); { const p = T.at(0.12, -0.85, 0.02); SK.bone('sash', B.hips, p[0], p[1] - 0.92, p[2] + 0.02); }
  yield;
  const TS = [0.25, 0.52, 0.78], tq = TS.map((s) => curve.getPointAt(s)), TSAMP = Array.from({ length: 61 }, (_, i) => [i / 60, curve.getPointAt(i / 60)]);
  yield;
  SK.bone('tail0', B.head, tq[0].x, tq[0].y - 1.51, tq[0].z); SK.bone('tail1', B.tail0, tq[1].x - tq[0].x, tq[1].y - tq[0].y, tq[1].z - tq[0].z); SK.bone('tail2', B.tail1, tq[2].x - tq[1].x, tq[2].y - tq[1].y, tq[2].z - tq[1].z);
  yield;
  const rules = { ...SK.rules,
    gown: (x, y, z) => { const low = ss(-0.02, -0.34, y), side = ss(-0.12, 0.12, x), w = 0.9 * low; return [['gown', 1 - w], ['legL', w * (1 - side)], ['legR', w * side]]; },
    sash: (x, y) => { const w = ss(0.98, 0.8, y); return [['hips', 1 - w], ['sash', w]]; },
    hair: (x, y, z) => { let best = 1e9, bs = 0; for (const [s, p] of TSAMP) { const d = (p.x - x) ** 2 + (p.y - y) ** 2 + (p.z - z) ** 2; if (d < best) { best = d; bs = s; } }
      const wt = Math.sqrt(best) < 0.12 ? ss(0.1, 0.25, bs) : 0; let tw = [0, 0, 1];
      if (bs <= TS[0]) tw = [1, 0, 0]; else if (bs <= TS[1]) { const f = (bs - TS[0]) / (TS[1] - TS[0]); tw = [1 - f, f, 0]; } else if (bs <= TS[2]) { const f = (bs - TS[1]) / (TS[2] - TS[1]); tw = [0, 1 - f, f]; }
      return [['head', 1 - wt], ['tail0', wt * tw[0]], ['tail1', wt * tw[1]], ['tail2', wt * tw[2]]]; } };
  yield* skinBodySteps(group, body, B, PIECES, rules);
  yield;
  // what stays whole: a Council ring of light at each hand, the halo of Saturn and its rings, her star, the ring
  const M = mats();
  yield;
  const rings = []; for (const hb of [B.handL, B.handR]) { const g = new THREE.Group(); g.position.set(0, -0.1, 0.06); hb.add(g); g.add(new THREE.Mesh(fuseAll([P(new THREE.TorusGeometry(0.13, 0.017, 6, 36), lit(0xffffff, 2.1), [0, 0, 0], [0, 0, 0], [1, 1, 1], lit(K.glow2, 2))]), M.gl), new THREE.Mesh(fuseAll([P(new THREE.TorusGeometry(0.105, 0.012, 5, 32), K.gold, [0, 0, 0], [0, 0, 0], [1, 1, 1], K.gold2), ...[0, 1, 2, 3, 4, 5].map((i) => P(oct(0.012), K.glow2, [Math.cos((i / 6) * TAU) * 0.105, Math.sin((i / 6) * TAU) * 0.105, 0], [0, 0, (i / 6) * TAU]))]), M.ar)); rings.push(g); }
  yield;
  const hs = [P(ball(0.06, 14, 10), lit(K.glow2, 2), [0, 0, 0], [0, 0, 0], [1, 1, 1], lit(K.glow, 2)), P(new THREE.TorusGeometry(0.2, 0.008, 4, 48), lit(0xffffff, 2), [0, 0, 0], [0.35, 0, 0], [1, 1, 0.35]), P(new THREE.TorusGeometry(0.27, 0.006, 4, 48), lit(K.glow2, 1.9), [0, 0, 0])];
  yield;
  const halo = new THREE.Mesh(fuseAll(hs), M.gl); halo.position.set(0, 1.92 - 1.51, -0.2); B.head.add(halo);
  yield;
  const crystal = new THREE.Mesh(fuseAll([P(oct(0.11), lit(K.glow, 2.4), [0, 0, 0], [0, 0, 0], [1, 1.6, 1])]), M.gl); crystal.position.set(0.45, 1.75, 0); group.add(crystal);
  yield;
  const fr = new THREE.Mesh(new THREE.RingGeometry(0.48, 0.6, 40).rotateX(-H), new THREE.MeshBasicMaterial({ color: new THREE.Color(K.glow).multiplyScalar(1.4), transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false })); fr.position.y = 0.04; group.add(fr);
  yield;
  const HR = { group, phase: 0, fall: 0, parts: { body, legL: B.legL, legR: B.legR, armL: B.armL, armR: B.armR, crystal, halo, ring: fr, away: rings, fore: new Map([[B.armL, B.foreL], [B.armR, B.foreR]]), bones: B } };
  yield;
  // an envoy's measured step: the gown sways, its hem with her legs, the hair and the sash's end stream, the rings turn
  HR.parts.anim = (t, run, dt, dead) => {
    const ph = HR.phase, c = Math.cos(ph), up = dead ? 0 : 1;
    if (!dead) { B.legL.rotation.x *= 0.6; B.legR.rotation.x *= 0.6; } /* (the robe follows the legs more, 0.9 from near the waist, and the stride is shorter: at 0.5 and 0.75 a leg came through the robe at a full run; Domeworlds' fix, 2026-12-06) */
    // a knee bends while its leg swings forward through the air (its rotation.x falling: cos(phase) < 0 for the left leg), near straight while the foot is down
    const kL = up * (run * (0.1 + 0.8 * Math.max(0, -c)) + 0.05), kR = up * (run * (0.1 + 0.8 * Math.max(0, c)) + 0.05);
    B.shinL.rotation.x = kL; B.shinR.rotation.x = kR; B.footL.rotation.x = -kL * 0.5 - B.legL.rotation.x * 0.35; B.footR.rotation.x = -kR * 0.5 - B.legR.rotation.x * 0.35;
    B.hips.rotation.set(0, Math.sin(ph) * 0.06 * run, Math.sin(ph) * 0.035 * run);
    B.chest.rotation.set(Math.sin(t * 1.5) * 0.016 * up, -Math.sin(ph) * 0.07 * run, 0);
    B.head.rotation.set(0, Math.sin(t * 0.6) * 0.07 * (1 - run) * up, 0);
    B.foreL.rotation.x = -(0.2 + 0.4 * run) * up; B.foreR.rotation.x = -(0.2 + 0.4 * run) * up;
    B.gown.rotation.x = up * (run * 0.16 + Math.sin(t * 2.6) * 0.02);
    B.sash.rotation.set(up * (run * 0.3 + Math.sin(t * 2.2) * 0.04), 0, 0);
    B.tail0.rotation.set(0.02 + 0.07 * run + Math.sin(t * 3.2) * 0.05, 0, Math.sin(t * 2) * 0.06);
    B.tail1.rotation.set(0.02 + 0.05 * run + Math.sin(t * 3.2 - 0.9) * 0.07, 0, Math.sin(t * 2 - 0.8) * 0.08);
    B.tail2.rotation.set(0.02 + 0.04 * run + Math.sin(t * 3.2 - 1.8) * 0.09, 0, Math.sin(t * 2 - 1.6) * 0.09);
    halo.rotation.z = t * 0.3;
    if (rings[0].parent) rings[0].rotation.set(t * 1.6, 0, t * 0.9); if (rings[1].parent) rings[1].rotation.set(-t * 1.4, 0, -t * 0.8);
  };
  yield;
  return HR;
}
export { K as COLOURS }; // (its colour table: a costume recolours it while a look is built, render.js dressSteps; 2026-12-06)
