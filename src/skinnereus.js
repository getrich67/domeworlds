// COPIED from Sealwatch src/nereus.js by tools/port-sw.mjs: do not edit here (edit Sealwatch's, or the patch in port-sw.mjs).
// Nereus, the Tide Elder, made the new way (2026-12-05; the user: "next hero"). As in Domeworlds (whose copy in dw/heroes.js
// stays): the eldest of the Sirian Tide Singers, who taught Sera her first song. Robes of pearl deepening to the sea's teal
// at the hem, a coral sash and belt, shell fans at his shoulders ribbed with light, long white hair, white brows and a long
// white beard, a staff of coral branching round a pearl of sea-light, three drops of the sea circling him. Now sculpted: an
// old man's face with sea-teal eyes that glow softly under heavy white brows (no lid lines), his hair in ONE mesh falling
// down his back, a beard and moustache of white, the robe one cloth to mid-shin, its hem moving with his legs; and bones:
// the hair and the sash's end sway. In a match the staff is put away (parts.staff).
import * as THREE from 'three';
import { skinPalette } from './skinpal.js';
import { P, taper, box, cyl, cone, ball, ring, lathe, lit, oct } from './skinart.js';
import { ss, knot, tint, sculpt, noise } from './skinsculpt.js';
import { mats, kit, fuseAll, stroke, tube, trunk, face, oneHairSteps, skinBodySteps, skeleton, runSteps } from './skinherokit.js';

const PI = Math.PI, H = PI / 2, TAU = 2 * PI;
const _e = new THREE.Color();
const K0 = { robe: 0xf4efe6, robe2: 0xd8d0c2, teal: 0x1e6a6e, teal2: 0x124448, coral: 0xff7a5a, coral2: 0xc04a34, shell: 0xffd8c0, shell2: 0xd8a888, hair: 0xf4f4f0, hair2: 0xc8ccd0, skin: 0xd8b8a0, skin2: 0xb89880, blush: 0xd0a090, boot: 0x2a4a50, boot2: 0x18303a, glow: 0x8ff6e8, glow2: 0xd8fff8, pearl: 0xfff4ea, crease: 0x5a4034 };
let K = K0;
// a Domeworlds costume's colours: which of hers (or his) each palette key stands for (port-sw.mjs, from makeNereus)
const ROLE = {'suit': 'robe', 'suit2': 'robe2', 'armor': 'coral', 'gold': 'shell', 'hair': 'hair', 'boot': 'boot', 'glow': 'glow'};

export function nereus(...a) { return runSteps(nereusSteps(...a)); } // (built at once; nereusSteps builds the same in small steps)
export function* nereusSteps(cos = null) {
  K = skinPalette(K0, cos, ROLE);
  const group = new THREE.Group(), body = new THREE.Group(); group.add(body);
  yield;
  const PIECES = [], add = (kt, rule, off = null) => { for (const k in kt) for (const g of kt[k]) PIECES.push({ g, key: k, rule, off }); };
  yield;
  const T = trunk({ wx: [0.135, 0.152, 0.15, 0.142, 0.148, 0.164, 0.176, 0.168, 0.104, 0.05], fz: [0.1, 0.108, 0.108, 0.104, 0.102, 0.108, 0.112, 0.096, 0.065, 0.045], bz: [0.098, 0.104, 0.098, 0.094, 0.098, 0.106, 0.114, 0.104, 0.067, 0.045], y0: 0.88, y1: 1.53 });
  yield;
  const b = kit();
  yield;
  // the robe's body: pearl at the breast, the sea's teal at the waist; a coral belt; the coral sash across it (see below)
  b.cl.push(T.shell(0.0, 1.0, 0.006, (c, v, t, a) => { tint(c, K.teal, K.robe, 0.1 + 0.9 * ss(0.05, 0.75, t)); c.lerp(_e.set(K.robe2), 0.2 * Math.pow(Math.abs(Math.sin(a * 5 + t * 2)), 4) * t); }), P(ball(0.12, 16, 10), K.teal, [0, 0.9, 0], [0, 0, 0], [1.05, 0.6, 0.85]));
  yield;
  b.ar.push(P(ring(0.158, 0.02, 6, 30), K.coral, [0, 1.05, 0.004], [H, 0, 0], [1, 1, 0.8], K.coral2));
  yield;
  // the sash as in his design: one flat band of coral, 7 cm wide, straight across the breast from his right shoulder to his left
  // hip (a 0.07 x 0.52 band at the breast, turned 0.55 rad), lying on the robe
  { const ang = -0.55, cx = 0, cy = 1.22, len = 0.52, wd = 0.07, dx = -Math.sin(ang), dy = Math.cos(ang); b.ar.push(sculpt(new THREE.PlaneGeometry(1, 1, 2, 20), (v, u) => { const x = cx + dx * len * u.y + dy * wd * u.x, y = cy + dy * len * u.y - dx * wd * u.x, hh = Math.max(0, Math.min(1, (y - 0.88) / 0.65)), wxh = Math.abs(T.at(hh, H, 0)[0]) || 0.15, a = Math.asin(Math.max(-1, Math.min(1, x / wxh))), p = T.at(hh, a, 0.016); v.set(p[0], y, p[2]); return 0; }, (c, v, u) => { tint(c, K.coral, K.coral2, 0.08 + 0.1 * Math.abs(u.x)); })); }
  yield;
  const sk = kit(); /* (no hanging end: his sash has none) */
  yield;
  add(sk, 'sash');
  yield;
  // shell fans at the shoulders: scallop shells standing up behind each shoulder, ribbed, the ribs lit
  for (const s of [1, -1]) {
    const fan = sculpt(new THREE.CircleGeometry(1, 36, 0, PI), (v, u) => { const r = Math.hypot(u.x, u.y), a = Math.atan2(u.y, u.x), rib = Math.pow(Math.abs(Math.cos(a * 9)), 3), R = 0.165 * (1 + 0.05 * rib * r); v.set(u.x * R, u.y * R, -0.035 * r * r + 0.012 * rib * r); return 0; }, (c, v, u) => { const a = Math.atan2(u.y, u.x), r = Math.hypot(u.x, u.y), rib = Math.pow(Math.abs(Math.cos(a * 9)), 8); tint(c, K.shell, K.shell2, 0.3 + 0.3 * (1 - rib) + 0.15 * r); c.lerp(_e.set(0xffffff), 0.75 * rib * ss(0.15, 0.4, r)); }); // a scallop shell: a scalloped edge, its ribs raised and bright
    fan.rotateX(-H + 0.3); fan.rotateZ(s * 0.4); fan.translate(s * 0.24, 1.47, -0.01); b.ar.push(fan);
  }
  yield;
  // neck, an old man's face, sea-teal eyes that glow softly under heavy white brows
  const fc = face({ hc: [0, 1.685, 0.012], hr: [0.114, 0.138, 0.128], skin: K.skin, skin2: K.skin2, blush: K.blush, crease: K.crease, eye: K.glow, eye2: 0x2a9a90, lash: 0x3a2a24, chin: 0.24 });
  yield;
  b.sk.push(sculpt(lathe([[0.046, 1.5], [0.044, 1.56], [0.05, 1.61]], 16), () => 0, (c) => c.set(K.skin)), fc.skin()); fc.eyes(b, { lids: false }); fc.brows(b, { c: 0xf4f4f0, c2: 0xc8ccd0, w: 0.095, arch: 0.02, lift: 0.004, tilt: 0.02 });
  yield;
  add(b, 'torso');
  yield;
  // the beard: white, from the jaw and chin down to the breast in a soft point, waves combed down it; a moustache over the mouth
  const bd = kit(), HCv = new THREE.Vector3(0, 1.685, 0.012), jaw = new THREE.Vector3();
  yield;
  { const cz = new THREE.Vector3(); fc.at(cz, new THREE.Vector3(0, -0.62, 0.78).normalize(), true); // (the chin: the beard grows from round it)
    bd.hair.push(sculpt(new THREE.SphereGeometry(1, 26, 22), (v, u) => {
      const down = ss(0.35, -1, u.y), w = 1 - 0.78 * down * down, top = ss(0.1, 0.9, u.y); // (full at the jaw, narrowing to a soft point)
      const x = u.x * (0.098 * w + 0.012 * top), y = cz.y - 0.03 + u.y * 0.135 - 0.04 * down * down, z = cz.z - 0.035 + u.z * (0.055 * (1 - 0.5 * down)) + 0.025 * (1 - top) * (1 - down) - 0.04 * top * (1 - Math.abs(u.x));
      const wave = 0.004 * Math.sin(u.x * 30 + u.y * 6) * (0.3 + down); v.set(x, y, z + wave); return 0; }, (c, v, u) => { tint(c, K.hair, K.hair2, 0.12 + 0.3 * Math.pow(Math.abs(Math.sin(u.x * 30 + u.y * 6)), 3) + 0.12 * ss(0.2, -1, u.y)); })); } // the beard: a full rounded beard of white, combed into waves
  { const m = new THREE.Vector3(), l = new THREE.Vector3(), r = new THREE.Vector3(); fc.at(m, new THREE.Vector3(0, -0.3, 1).normalize(), true); fc.at(l, new THREE.Vector3(-0.42, -0.5, 0.8).normalize(), true); fc.at(r, new THREE.Vector3(0.42, -0.5, 0.8).normalize(), true);
    for (const e of [l, r]) bd.hair.push(tube(new THREE.CatmullRomCurve3([m.clone().add(new THREE.Vector3(0, 0, 0.012)), m.clone().lerp(e, 0.5).add(new THREE.Vector3(0, -0.004, 0.014)), e.clone().add(new THREE.Vector3(0, -0.03, 0.008))]), 0.011, 12, 0.35, 6, K.hair, K.hair2)); }
  yield;
  add(bd, 'beard');
  yield;
  // the hair: one mesh, white; swept back from a high brow, falling long down his back
  const tieD = new THREE.Vector3(0, 0.2, -1).normalize(), tp = new THREE.Vector3(); fc.at(tp, tieD, false); tp.addScaledVector(tieD, 0.03);
  yield;
  const curve = new THREE.CatmullRomCurve3([tp.clone(), tp.clone().add(new THREE.Vector3(0, -0.045, -0.045)), new THREE.Vector3(0, 1.45, -0.18), new THREE.Vector3(0.004, 1.25, -0.19), new THREE.Vector3(0, 1.06, -0.175), new THREE.Vector3(0.004, 0.92, -0.15)]);
  yield;
  const hair = yield* oneHairSteps({ fc, tie: tieD, curve,
    hl: (ph) => knot([0, 0.6, 1.2, 1.6, 2.4, PI], [0.64, 0.46, 0.02, -0.3, -0.6, -0.7], Math.abs(ph)),
    hang: (ph, el0) => [el0 - 0.07, 0],
    radius: (s) => 0.068 * (1 - 0.55 * Math.pow(s, 1.4)) * (1 + 0.15 * Math.exp(-(((s - 0.08) / 0.07) ** 2))),
    section: (f, s) => { const c = Math.cos(f), part = ss(0.6, 1, s); return [1.7, 0.52 * (1 + (Math.pow(Math.abs(c), 0.6) - 1) * ss(0.7, 0.98, s)), Math.tanh(c * 6) * 0.02 * part]; },
    paint: (c, s, q, f) => { tint(c, K.hair, K.hair2, 0.15 * Math.pow(Math.abs(Math.sin(f * 16)), 3) + 0.1 * Math.pow(Math.abs(Math.sin(f * 5 + 1)), 4) + (s >= 0 ? 0.12 : 0)); c.lerp(_e.set(0xffffff), 0.3 * (1 - ss(0, 0.1, Math.abs(q - 0.3)))); } });
  yield;
  PIECES.push({ g: hair.geo, key: 'hair', rule: 'hair', off: null });
  yield;
  // coat tails as Rigel's (the user, 2026-12-05: "this is man, lets remove the dress", then "make it as Rigel have"): plates
  // round the back and sides from the belt to the knee, parted at the front so his trousers and boots show, pearl into the
  // sea's teal, a line of coral light at each hem
  const rk = kit();
  yield;
  const plate = (w0, len, r0, flare, a, c1, c2) => { const g = sculpt(new THREE.PlaneGeometry(1, 1, 3, 10), (v, u) => { const k = 0.5 - u.y, w = w0 * (1 + 0.45 * k); v.set(u.x * w, -k * len, r0 + flare * k * k + 0.02 * k - 0.3 * (u.x * w) ** 2); return 0; }, (c, v, u) => tint(c, c1, c2, 0.5 - u.y)); g.rotateY(a); return g; };
  yield;
  for (let i = 0; i < 8; i++) { const a = Math.PI * 0.36 + (i / 7) * Math.PI * 1.28, len = 0.62 - Math.abs(i - 3.5) * 0.025; rk.cl2.push(plate(0.17, len, 0.15, 0.16, a, K.robe, K.teal)); const r = 0.15 + 0.16 + 0.02 + 0.006, g = cyl(0.004, 0.004, 0.19, 4); g.rotateZ(H); g.rotateY(a); rk.gl.push(P(g, lit(0xffb09a, 1.8), [Math.sin(a) * r, -len + 0.012, Math.cos(a) * r])); }
  yield;
  add(rk, 'robe', new THREE.Vector3(0, 1.0, 0));
  yield;
  // legs: sea-teal trousers, sea-dark boots with coral cuffs
  const SK = skeleton(body, { hip: 0.92, spine: 1.06, chest: 1.27, neck: 1.51, sx: 0.25, sy: 1.4, lx: 0.09 }), B = SK.B;
  yield;
  for (const [n, x] of [['L', -0.09], ['R', 0.09]]) {
    const p = kit();
    p.cl.push(sculpt(lathe([[0.001, 0.05], [0.08, 0], [0.082, -0.12], [0.067, -0.4], [0.062, -0.46], [0.001, -0.5]].sort((a, c) => a[1] - c[1]), 12), () => 0, (c, v) => tint(c, K.teal2, K.teal, 0.25 + 0.25 * ss(0, -0.3, v.y))));
    p.cl.push(sculpt(lathe([[0.001, -0.42], [0.071, -0.43], [0.07, -0.52], [0.06, -0.62], [0.053, -0.82], [0.001, -0.83]].sort((a, c) => a[1] - c[1]), 12), () => 0, (c, v) => tint(c, K.boot, K.boot2, 0.3 + 0.3 * ss(-0.5, -0.8, v.y))));
    p.cl.push(sculpt(new THREE.SphereGeometry(1, 16, 10), (v, u) => { v.set(u.x * 0.05, -0.85 + Math.max(u.y, -0.55) * 0.053, 0.035 + u.z * (u.z > 0 ? 0.115 : 0.06)); return 0; }, (c, v, u) => tint(c, K.boot, K.boot2, 0.4 * ss(0.4, -0.5, u.y))));
    p.ar.push(P(ring(0.073, 0.012, 5, 18), K.coral, [0, -0.44, 0], [H, 0, 0], [1, 1, 1], K.coral2));
    add(p, 'leg' + n, new THREE.Vector3(x, 0.92, 0));
  }
  yield;
  // arms: wide pearl sleeves, coral cuffs, an old man's hands
  for (const [n, s] of [['L', -1], ['R', 1]]) {
    const p = kit();
    p.cl.push(sculpt(lathe([[0.001, 0.05], [0.058, 0], [0.056, -0.1], [0.05, -0.22], [0.056, -0.3], [0.072, -0.4], [0.084, -0.48], [0.086, -0.5]].sort((a, c) => a[1] - c[1]), 16), () => 0, (c, v) => tint(c, K.robe, K.robe2, 0.2 + 0.4 * ss(-0.2, -0.48, v.y))));
    p.cl2.push(sculpt(new THREE.CylinderGeometry(0.084, 0.06, 0.2, 16, 2, true), (v) => { v.y -= 0.4; return 0; }, (c, v, u) => tint(c, K.teal, K.teal2, 0.5 - u.y)));
    p.ar.push(P(ring(0.085, 0.012, 5, 20), K.coral, [0, -0.497, 0], [H, 0, 0], [1, 1, 1], K.coral2));
    p.sk.push(sculpt(new THREE.SphereGeometry(1, 12, 10), (v, u) => { v.set(u.x * 0.034, -0.53 + u.y * 0.04, 0.008 + u.z * 0.023); return 0; }, (c) => c.set(K.skin)));
    for (const k of [-1, 0, 1]) p.sk.push(...taper([k * 0.016, -0.555, 0.012], [k * 0.017, -0.6, 0.03], 0.009, 0.0075, K.skin, null, 6));
    p.sk.push(...taper([0.026, -0.53, 0.018], [0.021, -0.563, 0.045], 0.0086, 0.0074, K.skin, null, 6));
    add(p, 'arm' + n, new THREE.Vector3(s * 0.25, 1.4, 0));
  }
  yield;
  SK.bone('robe', B.hips, 0, 0.08, 0); { const p = T.at(0.12, 0.85, 0.022); SK.bone('sash', B.hips, p[0], p[1] - 0.92, p[2] + 0.02); }
  yield;
  const TS = [0.25, 0.52, 0.78], tq = TS.map((s) => curve.getPointAt(s)), TSAMP = Array.from({ length: 61 }, (_, i) => [i / 60, curve.getPointAt(i / 60)]);
  yield;
  SK.bone('tail0', B.head, tq[0].x, tq[0].y - 1.51, tq[0].z); SK.bone('tail1', B.tail0, tq[1].x - tq[0].x, tq[1].y - tq[0].y, tq[1].z - tq[0].z); SK.bone('tail2', B.tail1, tq[2].x - tq[1].x, tq[2].y - tq[1].y, tq[2].z - tq[1].z);
  yield;
  const rules = { ...SK.rules,
    robe: (x, y) => { const w = ss(-0.04, -0.2, y); return [['hips', 1 - w], ['robe', w]]; },
    sash: (x, y) => { const w = ss(0.98, 0.8, y); return [['hips', 1 - w], ['sash', w]]; },
    beard: () => [['head', 1]],
    hair: (x, y, z) => { let best = 1e9, bs = 0; for (const [s, p] of TSAMP) { const d = (p.x - x) ** 2 + (p.y - y) ** 2 + (p.z - z) ** 2; if (d < best) { best = d; bs = s; } }
      const wt = Math.sqrt(best) < 0.12 ? ss(0.1, 0.25, bs) : 0; let tw = [0, 0, 1];
      if (bs <= TS[0]) tw = [1, 0, 0]; else if (bs <= TS[1]) { const f = (bs - TS[0]) / (TS[1] - TS[0]); tw = [1 - f, f, 0]; } else if (bs <= TS[2]) { const f = (bs - TS[1]) / (TS[2] - TS[1]); tw = [0, 1 - f, f]; }
      return [['head', 1 - wt], ['tail0', wt * tw[0]], ['tail1', wt * tw[1]], ['tail2', wt * tw[2]]]; } };
  yield* skinBodySteps(group, body, B, PIECES, rules);
  yield;
  // what stays whole: the coral staff with its pearl of sea-light, the three drops of the sea, his star, the ring
  const M = mats();
  yield;
  const staff = new THREE.Group(); staff.position.set(0, -0.07, 0.05); staff.rotation.set(0.05, 0, -0.08); B.handR.add(staff);
  yield;
  { const co = [P(cyl(0.025, 0.03, 1.7, 8), K.coral, [0, 0.2, 0], [0, 0, 0], [1, 1, 1], K.coral2)]; const lights = [];
    for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU + 0.4; co.push(P(cyl(0.012, 0.022, 0.32, 6), K.coral, [Math.cos(a) * 0.08, 1.12, Math.sin(a) * 0.08], [Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.5], [1, 1, 1], K.coral2)); lights.push(P(ball(0.02, 8, 6), lit(K.glow2, 2), [Math.cos(a) * 0.15, 1.26, Math.sin(a) * 0.15])); }
    staff.add(new THREE.Mesh(fuseAll(co), M.ar), new THREE.Mesh(fuseAll([...lights, P(ball(0.072, 16, 12), lit(K.pearl, 2.2), [0, 1.18, 0], [0, 0, 0], [1, 1, 1], lit(K.glow2, 1.8))]), M.gl), new THREE.Mesh(fuseAll([P(ball(0.15, 12, 8), lit(K.glow, 0.24), [0, 1.18, 0])]), M.soft)); }
  yield;
  const drops = []; for (let i = 0; i < 3; i++) { const d = new THREE.Mesh(fuseAll([P(ball(0.045, 12, 10), lit(K.glow2, 2), [0, 0, 0], [0, 0, 0], [1, 1.3, 1], lit(K.glow, 2))]), M.gl); d.add(new THREE.Mesh(fuseAll([P(ball(0.09, 10, 8), lit(K.glow, 0.2), [0, 0, 0])]), M.soft)); body.add(d); drops.push(d); }
  yield;
  const halo = new THREE.Group(); halo.position.set(0, 1.7 - 1.51, 0); B.head.add(halo); // (an empty mount: the game turns and swells a hero's halo; his drops circle instead)
  yield;
  const crystal = new THREE.Mesh(fuseAll([P(oct(0.11), lit(0xff9a7a, 2.4), [0, 0, 0], [0, 0, 0], [1, 1.6, 1])]), M.gl); crystal.position.set(0.45, 1.75, 0); group.add(crystal);
  yield;
  const fr = new THREE.Mesh(new THREE.RingGeometry(0.48, 0.6, 40).rotateX(-H), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xff9a7a).multiplyScalar(1.4), transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false })); fr.position.y = 0.04; group.add(fr);
  yield;
  const HR = { group, phase: 0, fall: 0, parts: { body, legL: B.legL, legR: B.legR, armL: B.armL, armR: B.armR, crystal, halo, ring: fr, staff, fore: new Map([[B.armL, B.foreL], [B.armR, B.foreR]]), bones: B } };
  yield;
  // an elder's measured step: the coat tails stream back as he runs, the hair and the sash's end sway, the drops circle him
  HR.parts.anim = (t, run, dt, dead) => {
    const ph = HR.phase, c = Math.cos(ph), up = dead ? 0 : 1;
    if (!dead) { B.legL.rotation.x *= 0.75; B.legR.rotation.x *= 0.75; }
    // a knee bends while its leg swings forward through the air (its rotation.x falling: cos(phase) < 0 for the left leg), near straight while the foot is down
    const kL = up * (run * (0.1 + 0.8 * Math.max(0, -c)) + 0.05), kR = up * (run * (0.1 + 0.8 * Math.max(0, c)) + 0.05);
    B.shinL.rotation.x = kL; B.shinR.rotation.x = kR; B.footL.rotation.x = -kL * 0.5 - B.legL.rotation.x * 0.35; B.footR.rotation.x = -kR * 0.5 - B.legR.rotation.x * 0.35;
    B.hips.rotation.set(0, Math.sin(ph) * 0.06 * run, Math.sin(ph) * 0.035 * run);
    B.chest.rotation.set(0.04 * up + Math.sin(t * 1.4) * 0.016 * up, -Math.sin(ph) * 0.07 * run, 0);
    B.head.rotation.set(0, Math.sin(t * 0.5) * 0.07 * (1 - run) * up, 0);
    B.foreL.rotation.x = -(0.2 + 0.4 * run) * up; B.foreR.rotation.x = -(0.2 + 0.4 * run) * up;
    B.robe.rotation.x = up * (run * 0.28 + Math.sin(t * 2.2) * 0.025);
    B.sash.rotation.set(up * (run * 0.3 + Math.sin(t * 2.2) * 0.04), 0, 0);
    B.tail0.rotation.set(0.02 + 0.07 * run + Math.sin(t * 3) * 0.04, 0, Math.sin(t * 2) * 0.05); B.tail1.rotation.set(0.02 + 0.05 * run + Math.sin(t * 3 - 0.9) * 0.05, 0, Math.sin(t * 2 - 0.8) * 0.06); B.tail2.rotation.set(0.02 + 0.04 * run + Math.sin(t * 3 - 1.8) * 0.06, 0, Math.sin(t * 2 - 1.6) * 0.07);
    for (let i = 0; i < 3; i++) { const a = t * 1.6 + (i / 3) * TAU; drops[i].position.set(Math.cos(a) * 0.55, 1.15 + Math.sin(t * 2.3 + i) * 0.12, Math.sin(a) * 0.55); }
    if (staff.parent) staff.rotation.x = -(B.armR.rotation.x + B.foreR.rotation.x) * 0.85 + 0.05;
  };
  yield;
  return HR;
}
export { K as COLOURS }; // (its colour table: a costume recolours it while a look is built, render.js dressSteps; 2026-12-06)
