// COPIED from Sealwatch src/tarn.js by tools/port-sw.mjs: do not edit here (edit Sealwatch's, or the patch in port-sw.mjs).
// Tarn, the Last Navigator, made the new way (2026-12-05; the user: "do next hero"). The same dead navigator as
// Domeworlds' (whose copy in dw/heroes.js stays): a lavender coat with a pewter breastplate, a star compass over his
// heart, a high collar, one great pauldron on the left with a chain, seams of lavender light,
// coat tails parted at the front, breeches and tall boots, a lantern of the dead, the navigator's staff crowned with
// an armillary, a broken halo. Now sculpted, with a face and softly glowing lavender eyes, short silver hair in ONE mesh
// swept back from the brow, and bones: the coat tails stream, the lantern swings at his hip (from his belt now, so his
// hands are free for a weapon).
import * as THREE from 'three';
import { skinPalette } from './skinpal.js';
import { P, taper, both, box, cyl, cone, ball, ring, lathe, lit, oct } from './skinart.js';
import { ss, knot, tint, sculpt, noise } from './skinsculpt.js';
import { mats, kit, fuseAll, stroke, trunk, face, oneHairSteps, skinBodySteps, skeleton, runSteps } from './skinherokit.js';

const PI = Math.PI, H = PI / 2, TAU = 2 * PI;
const _e = new THREE.Color();
const K0 = { coat: 0x6a5a9e, coat2: 0x4a3e78, coat3: 0x332a58, pewter: 0xe2dcf2, pewter2: 0xa49cc4, silver: 0xfaf8ff, plate: 0xb8b2d0, hair: 0xe6e2f6, hair2: 0x7c76a8, skin: 0xf0dcd6, skin2: 0xc6aaa6, blush: 0xdca8b0, boot: 0x3e3656, boot2: 0x2a2440, glow: 0xb59bff, glow2: 0xe0d4ff, crease: 0x40364e, scar: 0xcc98a0, scar2: 0xbf8a94 };
let K = K0;
// a Domeworlds costume's colours: which of hers (or his) each palette key stands for (port-sw.mjs, from makeTarn)
const ROLE = {'suit': 'coat', 'suit2': 'coat2', 'gold': 'pewter', 'armor': 'plate', 'hair': 'hair', 'boot': 'boot', 'glow': 'glow'};

export function tarn(...a) { return runSteps(tarnSteps(...a)); } // (built at once; tarnSteps builds the same in small steps)
export function* tarnSteps(cos = null) {
  K = skinPalette(K0, cos, ROLE);
  const group = new THREE.Group(), body = new THREE.Group(); group.add(body);
  yield;
  const PIECES = [], add = (kt, rule, off = null) => { for (const k in kt) for (const g of kt[k]) PIECES.push({ g, key: k, rule, off }); };
  yield;
  const T = trunk({ wx: [0.13, 0.155, 0.15, 0.14, 0.15, 0.17, 0.185, 0.175, 0.105, 0.05], fz: [0.095, 0.105, 0.105, 0.1, 0.1, 0.112, 0.118, 0.098, 0.065, 0.045], bz: [0.095, 0.105, 0.098, 0.092, 0.1, 0.11, 0.118, 0.1, 0.065, 0.045], y0: 0.88, y1: 1.53 });
  yield;
  const chestR = (a, h) => 0.008 * (1 - ss(0, 0.22, Math.hypot(Math.abs(Math.sin(a)) - 0.34, h - 0.74))) * ss(-0.3, 0.3, Math.cos(a));
  yield;
  const b = kit();
  yield;
  // the coat over the body (deep at the waist to lavender above), a pewter breastplate over its front, the belt
  b.cl.push(T.shell(0.0, 1.0, 0.004, (c, v, t) => tint(c, K.coat2, K.coat, ss(0.1, 0.9, t) + 0.1 * (noise(v.x * 10, v.y * 10, v.z * 10) - 0.5))), P(ball(0.12, 16, 10), K.coat2, [0, 0.9, 0], [0, 0, 0], [1.05, 0.6, 0.85]));
  yield;
  b.ar.push(T.shell(0.46, 0.9, 0.022, (c, v, t, a) => { tint(c, K.plate, K.pewter, ss(0.1, 1, t)); if (t > 0.92 || t < 0.08 || Math.abs(Math.abs(a) - 1.08) < 0.06) c.lerp(_e.set(K.silver), 0.8); }, chestR, -1.14, 2.28));
  yield;
  b.ar.push(P(ring(0.148, 0.018, 6, 30), K.pewter, [0, 1.04, 0.004], [H, 0, 0], [1, 1, 0.78], K.pewter2));
  yield;
  // the star compass over his heart: a ring of eight points round a lavender star, a soft glow
  const cz = T.at(0.65, 0, 0.022 + chestR(0, 0.65))[2] + 0.006;
  yield;
  b.ar.push(P(ring(0.062, 0.011, 5, 26), K.pewter, [0, 1.3, cz]));
  yield;
  for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU, L = i % 2 ? 0.045 : 0.09; b.ar.push(P(cone(0.015, L, 3), K.pewter, [Math.sin(a) * (0.062 + L / 2), 1.3 + Math.cos(a) * (0.062 + L / 2), cz], [0, 0, -a], [1, 1, 0.45], K.silver)); }
  yield;
  b.gl.push(P(oct(0.03), lit(K.glow2, 1.8), [0, 1.3, cz + 0.008], [0, 0, 0], [1, 1, 0.5], lit(K.glow, 1.6)));
  yield;
  b.soft.push(sculpt(new THREE.SphereGeometry(1, 14, 8), (v, u) => { v.set(u.x * 0.075, 1.3 + u.y * 0.075, cz + 0.016 + u.z * 0.004); return 0; }, (c, v, u) => c.copy(lit(K.glow, 0.2)).multiplyScalar(Math.pow(Math.max(0, 1 - Math.hypot(u.x, u.y)), 1.7))));
  yield;
  // seams of lavender light down the coat's front, below the breastplate
  for (const s of [1, -1]) { let prev = null; for (let i = 0; i <= 4; i++) { const hh = 0.45 - 0.33 * (i / 4), a = s * 0.42, p = T.at(hh, a, 0.012), q = new THREE.Vector3(p[0], p[1], p[2]); if (prev) b.gl.push(stroke(prev, q, 0.0045, lit(K.glow2, 1.9))); prev = q; } }
  yield;
  // the high collar of the coat, open at the front
  b.cl2.push(sculpt(new THREE.CylinderGeometry(0.17, 0.13, 0.17, 18, 2, true, PI * 0.3, PI * 1.4), (v) => { v.y += 1.535; v.z *= 0.9; return 0; }, (c, v, u) => tint(c, K.coat, K.coat2, 0.5 - u.y)));
  yield;
  // the great pauldron on his left: three lames edged in pewter, a chain hanging from it; the right shoulder only coat
  for (let i = 0; i < 3; i++) { const r = 0.14 - i * 0.025, g = sculpt(new THREE.SphereGeometry(1, 18, 8, 0, TAU, 0, H), (v, u) => { v.set(u.x * r * 1.1, u.y * r * 0.7, u.z * r); return 0; }, (c, v, u) => { tint(c, i ? K.coat2 : K.plate, K.pewter, 0.6 - 0.5 * u.y); c.lerp(_e.set(K.silver), 0.85 * ss(0.12, 0.04, u.y)); }); g.rotateZ(0.5 + i * 0.2); g.translate(-(0.27 + i * 0.03), 1.43 - i * 0.055, 0); b.ar.push(g); }
  yield;
  for (let k = 0; k < 5; k++) b.ar.push(P(ring(0.02, 0.006, 4, 8), K.pewter, [-0.31, 1.36 - k * 0.036, 0.1], [k % 2 ? H : 0, 0, 0]));
  yield;
  { const g = sculpt(new THREE.SphereGeometry(1, 14, 8, 0, TAU, 0, H), (v, u) => { v.set(u.x * 0.11, u.y * 0.065, u.z * 0.1); return 0; }, (c, v, u) => tint(c, K.coat, K.coat2, 0.6 - 0.5 * u.y)); g.rotateZ(-0.5); g.translate(0.255, 1.43, 0); b.cl.push(g); }
  yield;
  // neck, a man's face, lavender eyes that glow softly
  const fc = face({ hc: [0, 1.685, 0.012], hr: [0.116, 0.14, 0.13], skin: K.skin, skin2: K.skin2, blush: K.blush, crease: K.crease, eye: K.glow, eye2: 0x6a4ac0, lash: 0x2a2440, chin: 0.24 });
  yield;
  b.sk.push(sculpt(lathe([[0.046, 1.5], [0.044, 1.56], [0.05, 1.61]], 16), () => 0, (c) => c.set(K.skin)), fc.skin()); fc.eyes(b, { lids: false }); fc.brows(b, { c: 0x8a84ae, c2: 0x58527a, w: 0.075, arch: 0.025, tilt: 0.012 }); // (straighter, fuller brows of silver-grey, a shade darker than his hair; no lid lines)
  yield;
  // a real scar, healed and raised (the user: "make it like a real scar"): through the left brow, broken by the eye, on
  // down the cheek; rose-mauve scar tissue a shade off his skin, a little ragged, thinning at both ends
  { const HC = new THREE.Vector3(0, 1.685, 0.012), seg = (x0, y0, x1, y1, n, r0) => { let prev = null, pr = 0; for (let i = 0; i <= n; i++) { const t = i / n, x = x0 + (x1 - x0) * t + 0.0035 * Math.sin(t * 17 + x0 * 40), y = y0 + (y1 - y0) * t, u = new THREE.Vector3(x, y, Math.sqrt(Math.max(0, 1 - x * x - y * y))).normalize(), p = new THREE.Vector3(); fc.at(p, u, true); p.addScaledVector(p.clone().sub(HC).normalize(), 0.0006); const r = r0 * (0.45 + 0.55 * Math.sqrt(Math.sin(PI * t))); if (prev) b.sk.push(stroke(prev, p, (r + pr) / 2, i % 3 ? K.scar : K.scar2)); prev = p; pr = r; } };
    seg(0.27, 0.36, 0.32, 0.1, 6, 0.0019); seg(0.38, -0.12, 0.5, -0.46, 10, 0.0022); }
  yield;
  add(b, 'torso');
  yield;
  // the hair: one mesh, short and silver, swept back from the brow, short over the ears, a tuft at the nape
  const tieD = new THREE.Vector3(0, -0.3, -1).normalize(), tp = new THREE.Vector3(); fc.at(tp, tieD, false); tp.addScaledVector(tieD, 0.026);
  yield;
  const curve = new THREE.CatmullRomCurve3([tp.clone(), tp.clone().add(new THREE.Vector3(0, -0.018, -0.02)), tp.clone().add(new THREE.Vector3(0, -0.045, -0.026))]);
  yield;
  const hair = yield* oneHairSteps({ fc, tie: tieD, curve, alpha: 0.5,
    hl: (ph) => knot([0, 0.42, 0.8, 1.2, 1.6, 2.4, PI], [0.42, 0.5, 0.34, 0.12, 0.0, -0.28, -0.42], Math.abs(ph)),
    hang: (ph, el0) => [el0 - 0.07, 0],
    radius: (s) => 0.05 * (1 - 0.92 * s),
    capOff: (k, d) => { const fr = Math.exp(-((Math.atan2(d.x, d.z) / 0.75) ** 2)); return 0.004 + 0.018 * (1 - ss(0.4, 1, k)) + 0.008 * ss(0.3, 0, k) + 0.024 * fr * ss(0.45, 0.9, k) * (1 - ss(0.955, 1, k)); }, /* swept back: a lift of hair over the brow */
    paint: (c, s, q, f) => { tint(c, K.hair, K.hair2, 0.12 + 0.22 * Math.pow(Math.abs(Math.sin(f * 26)), 3) + 0.12 * Math.pow(Math.abs(Math.sin(f * 9 + 1)), 6) + (s >= 0 ? 0.3 : 0.3 * ss(0.55, 0.05, q))); c.lerp(_e.set(0xf4f2ff), 0.3 * (1 - ss(0, 0.1, Math.abs(q - 0.4)))); } });
  yield;
  PIECES.push({ g: hair.geo, key: 'hair', rule: 'hair', off: null });
  yield;
  // the coat's tails: plates round the back and sides, parted at the front, a line of lavender light at each hem
  const ct = kit();
  yield;
  const plate = (w0, len, r0, flare, a, c1, c2) => { const g = sculpt(new THREE.PlaneGeometry(1, 1, 3, 10), (v, u) => { const k = 0.5 - u.y, w = w0 * (1 + 0.5 * k); v.set(u.x * w, -k * len, r0 + flare * k * k + 0.02 * k - 0.3 * (u.x * w) ** 2); return 0; }, (c, v, u) => tint(c, c1, c2, 0.5 - u.y)); g.rotateY(a); return g; };
  yield;
  for (let i = 0; i < 9; i++) { const a = PI * 0.32 + (i / 8) * PI * 1.36, len = 0.78 - Math.abs(i - 4) * 0.03; ct.cl2.push(plate(0.17, len, 0.15, 0.2, a, K.coat, K.coat2)); const r = 0.15 + 0.2 + 0.02 + 0.006, g = cyl(0.004, 0.004, 0.2, 4); g.rotateZ(H); g.rotateY(a); ct.gl.push(P(g, lit(K.glow2, 1.8), [Math.sin(a) * r, -len + 0.012, Math.cos(a) * r])); }
  yield;
  add(ct, 'coat', new THREE.Vector3(0, 1.02, 0));
  yield;
  // legs: breeches, tall boots with pewter cuffs, a ring of light at the ankle
  const SK = skeleton(body, { hip: 0.92, spine: 1.06, chest: 1.27, neck: 1.51, sx: 0.26, sy: 1.4, lx: 0.1 }), B = SK.B;
  yield;
  for (const [n, x] of [['L', -0.1], ['R', 0.1]]) {
    const p = kit();
    p.cl.push(sculpt(lathe([[0.001, 0.05], [0.078, 0], [0.08, -0.12], [0.062, -0.4], [0.054, -0.46], [0.001, -0.5]].sort((a, c) => a[1] - c[1]), 14), () => 0, (c, v) => tint(c, K.coat2, K.coat3, 0.3 + 0.2 * Math.sin(v.y * 110))));
    p.cl.push(sculpt(lathe([[0.001, -0.44], [0.068, -0.45], [0.07, -0.52], [0.062, -0.62], [0.054, -0.82], [0.001, -0.83]].sort((a, c) => a[1] - c[1]), 14), (v, u) => { if (u.z < 0 && u.y < -0.5 && u.y > -0.72) v.z *= 1.15; return 0; }, (c, v, u) => tint(c, K.boot, K.boot2, 0.3 + 0.3 * ss(-0.5, -0.8, v.y))));
    p.cl.push(sculpt(new THREE.SphereGeometry(1, 18, 12), (v, u) => { v.set(u.x * 0.052, -0.85 + Math.max(u.y, -0.55) * 0.055, 0.035 + u.z * (u.z > 0 ? 0.12 : 0.06)); return 0; }, (c, v, u) => tint(c, K.boot, K.boot2, 0.4 * ss(0.4, -0.5, u.y))));
    p.ar.push(P(ring(0.072, 0.015, 5, 18), K.pewter, [0, -0.47, 0], [H, 0, 0], [1, 1, 1], K.pewter2));
    p.gl.push(P(ring(0.058, 0.008, 4, 18), lit(0xffffff, 2), [0, -0.83, 0.015], [H, 0, 0]));
    add(p, 'leg' + n, new THREE.Vector3(x, 0.92, 0));
  }
  yield;
  // arms: coat sleeves, cuffs of pewter, a ring of light at the wrist, bare hands
  for (const [n, s] of [['L', -1], ['R', 1]]) {
    const p = kit();
    p.cl.push(sculpt(lathe([[0.001, 0.05], [0.058, 0], [0.056, -0.12], [0.048, -0.26], [0.046, -0.3], [0.044, -0.46], [0.038, -0.5], [0.001, -0.52]].sort((a, c) => a[1] - c[1]), 14), () => 0, (c, v) => tint(c, K.coat, K.coat2, 0.3 + 0.25 * ss(-0.1, -0.45, v.y))));
    p.ar.push(sculpt(new THREE.CylinderGeometry(0.064, 0.058, 0.12, 16, 2, true), (v) => { v.y -= 0.44; return 0; }, (c, v, u) => tint(c, K.plate, K.pewter, 0.5 - u.y)));
    p.gl.push(P(ring(0.058, 0.008, 4, 16), lit(0xffffff, 2), [0, -0.5, 0], [H, 0, 0]));
    p.sk.push(sculpt(new THREE.SphereGeometry(1, 12, 10), (v, u) => { v.set(u.x * 0.034, -0.53 + u.y * 0.04, 0.008 + u.z * 0.023); return 0; }, (c) => c.set(K.skin)));
    for (const k of [-1, 0, 1]) p.sk.push(...taper([k * 0.016, -0.555, 0.012], [k * 0.017, -0.6, 0.03], 0.009, 0.0075, K.skin, null, 6));
    p.sk.push(...taper([0.026, -0.53, 0.018], [0.021, -0.563, 0.045], 0.0086, 0.0074, K.skin, null, 6));
    add(p, 'arm' + n, new THREE.Vector3(s * 0.26, 1.4, 0));
  }
  yield;
  SK.bone('coat', B.hips, 0, 0.1, 0);
  yield;
  const rules = { ...SK.rules, coat: (x, y) => { const w = ss(-0.04, -0.2, y); return [['hips', 1 - w], ['coat', w]]; }, hair: () => [['head', 1]] };
  yield;
  yield* skinBodySteps(group, body, B, PIECES, rules);
  yield;
  // what stays whole: the lantern at his left hip, the staff and its armillary, the broken halo, his star, the ring
  const M = mats();
  yield;
  const lantern = new THREE.Group(); lantern.position.set(-0.16, 1.02 - 0.92, 0.1); B.hips.add(lantern);
  yield;
  { const fr = [P(cone(0.066, 0.05, 4), K.pewter, [0, -0.03, 0], [0, PI / 4, 0]), P(ring(0.016, 0.005, 4, 8), K.pewter, [0, 0.008, 0]), P(box(0.1, 0.014, 0.1), K.pewter2, [0, -0.172, 0]), P(box(0.096, 0.01, 0.096), K.pewter, [0, -0.052, 0])]; for (const [x, z] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) fr.push(P(box(0.012, 0.12, 0.012), K.pewter, [x * 0.043, -0.112, z * 0.043])); lantern.add(new THREE.Mesh(fuseAll(fr), M.ar), new THREE.Mesh(fuseAll([P(box(0.076, 0.11, 0.076), lit(K.glow, 1.3), [0, -0.112, 0]), P(oct(0.026), lit(0xffffff, 2), [0, -0.112, 0], [0, 0, 0], [1, 1.4, 1])]), M.gl), new THREE.Mesh(fuseAll([P(ball(0.075, 12, 8), lit(K.glow, 0.16), [0, -0.112, 0])]), M.soft)); }
  yield;
  const staff = new THREE.Group(); staff.position.set(0, -0.07, 0.04); staff.rotation.x = -0.2; B.handR.add(staff);
  yield;
  staff.add(new THREE.Mesh(fuseAll([P(cyl(0.02, 0.02, 1.8, 8), K.pewter, [0, 0.3, 0]), P(cone(0.03, 0.12, 4), K.pewter, [0, -0.66, 0], [PI, 0, 0]), P(ring(0.04, 0.012, 4, 14), K.silver, [0, 1.12, 0], [H, 0, 0])]), M.ar), new THREE.Mesh(fuseAll([P(oct(0.05), lit(0xffffff, 2.2), [0, 1.33, 0], [0, 0, 0], [1, 1.3, 1])]), M.gl));
  yield;
  const armillary = []; for (let i = 0; i < 3; i++) { const r = new THREE.Mesh(fuseAll([P(ring(0.12 + i * 0.03, 0.008, 4, 36), lit(K.glow2, 2))]), M.gl); r.position.set(0, 1.33, 0); r.rotation.set(i * 1.0, i * 0.7, 0); staff.add(r); armillary.push(r); }
  yield;
  const hs = []; for (let i = 0; i < 10; i++) { if (i === 3 || i === 4) continue; const a = (i / 10) * TAU; hs.push(P(oct(0.034), lit(0xffffff, 2), [Math.sin(a) * 0.25, Math.cos(a) * 0.25, 0], [0, 0, -a], [0.6, 1.6, 0.6])); }
  yield;
  hs.push(P(new THREE.TorusGeometry(0.25, 0.005, 4, 48, TAU * 0.78), lit(K.glow2, 2), [0, 0, 0], [0, 0, 0.9]));
  yield;
  const halo = new THREE.Mesh(fuseAll(hs), M.gl); halo.position.set(0, 1.9 - 1.51, -0.2); B.head.add(halo);
  yield;
  const crystal = new THREE.Mesh(fuseAll([P(oct(0.11), lit(K.glow, 2.4), [0, 0, 0], [0, 0, 0], [1, 1.6, 1])]), M.gl); crystal.position.set(0.45, 1.75, 0); group.add(crystal);
  yield;
  const fr = new THREE.Mesh(new THREE.RingGeometry(0.48, 0.6, 40).rotateX(-H), new THREE.MeshBasicMaterial({ color: new THREE.Color(K.glow).multiplyScalar(1.4), transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false })); fr.position.y = 0.04; group.add(fr);
  yield;
  const HR = { group, phase: 0, fall: 0, parts: { body, legL: B.legL, legR: B.legR, armL: B.armL, armR: B.armR, crystal, halo, ring: fr, staff, lantern, fore: new Map([[B.armL, B.foreL], [B.armR, B.foreR]]), bones: B } };
  yield;
  // a navigator's stride: the coat tails stream back, the lantern swings at his hip, the armillary turns, the halo turns back
  HR.parts.anim = (t, run, dt, dead) => {
    const ph = HR.phase, c = Math.cos(ph), up = dead ? 0 : 1;
    if (!dead) { B.legL.rotation.x *= 0.8; B.legR.rotation.x *= 0.8; }
    // a knee bends while its leg swings forward through the air (its rotation.x falling: cos(phase) < 0 for the left leg), and is near straight while the foot is down and pushes back; the other way round they walked as if backwards (the user, 2026-12-05)
    const kL = up * (run * (0.1 + 0.95 * Math.max(0, -c)) + 0.05), kR = up * (run * (0.1 + 0.95 * Math.max(0, c)) + 0.05);
    B.shinL.rotation.x = kL; B.shinR.rotation.x = kR; B.footL.rotation.x = -kL * 0.5 - B.legL.rotation.x * 0.35; B.footR.rotation.x = -kR * 0.5 - B.legR.rotation.x * 0.35;
    B.hips.rotation.set(0, Math.sin(ph) * 0.07 * run, Math.sin(ph) * 0.04 * run);
    B.chest.rotation.set(Math.sin(t * 1.6) * 0.018 * up, -Math.sin(ph) * 0.09 * run, 0);
    B.head.rotation.set(0, Math.sin(t * 0.6) * 0.06 * (1 - run) * up, 0);
    B.foreL.rotation.x = -(0.15 + 0.5 * run) * up; B.foreR.rotation.x = -(0.15 + 0.5 * run) * up;
    B.coat.rotation.x = up * (run * 0.3 + Math.sin(t * 3) * 0.025);
    lantern.rotation.x = up * (Math.sin(t * 2.2) * 0.15 - run * 0.3); lantern.rotation.z = Math.sin(ph) * 0.12 * run;
    halo.rotation.z = -t * 0.4; for (let i = 0; i < armillary.length; i++) armillary[i].rotation.y = t * (0.8 + i * 0.35);
    if (staff.parent) staff.rotation.z = Math.sin(t * 1.4) * 0.04;
  };
  yield;
  return HR;
}
export { K as COLOURS }; // (its colour table: a costume recolours it while a look is built, render.js dressSteps; 2026-12-06)
