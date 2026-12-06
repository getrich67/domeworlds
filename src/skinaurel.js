// COPIED from Sealwatch src/aurel.js by tools/port-sw.mjs: do not edit here (edit Sealwatch's, or the patch in port-sw.mjs).
// Aurel, the Source-Born (mythic), made the new way (2026-12-05; the user: "next hero"). As in Domeworlds (whose copy in
// dw/heroes.js stays): a figure of white light in pale gold armour, the Source's light at his heart, great tiered pauldrons
// of gold, a head of light with eyes of pure white, a gold circlet with a crest of light rising from the brow, a long cape
// of light edged in gold, gold greaves and vambraces, a star of light in each hand, a halo set with a gem of every world's
// colour. Now sculpted: a face of light with white eyes that glow softly and the faintest gold brows (no lid lines), a soft
// light about his head, a breastplate engraved with rays from the Source, faulds over the hips; and bones: the cape streams
// behind him in three parts. In a match the two stars are put away (parts.away).
import * as THREE from 'three';
import { skinPalette } from './skinpal.js';
import { P, taper, box, cyl, cone, ball, ring, lathe, lit, oct } from './skinart.js';
import { ss, knot, tint, sculpt, noise } from './skinsculpt.js';
import { mats, kit, fuseAll, stroke, tube, trunk, face, skinBodySteps, skeleton, runSteps } from './skinherokit.js';

const PI = Math.PI, H = PI / 2, TAU = 2 * PI;
const _e = new THREE.Color();
const K0 = { light: 0xfffaf0, light2: 0xf0e4cc, gold: 0xead29a, gold2: 0xb89458, pale: 0xfff4d8, boot: 0xb89a60, boot2: 0x8a7040, glow: 0xfff2c8, glow2: 0xffffff, crease: 0xc8b490 };
let K = K0;
// a Domeworlds costume's colours: which of hers (or his) each palette key stands for (port-sw.mjs, from makeAurel)
const ROLE = {'gold': 'gold', 'glow': 'glow', 'suit': 'light', 'suit2': 'light2', 'boot': 'boot'};
const WORLD_C = [0x4ff0c8, 0xff5a2e, 0xb8d4ff, 0xff8fa0, 0xb59bff, 0x5c8cff, 0xffb84d];

export function aurel(...a) { return runSteps(aurelSteps(...a)); } // (built at once; aurelSteps builds the same in small steps)
export function* aurelSteps(cos = null) {
  K = skinPalette(K0, cos, ROLE);
  const group = new THREE.Group(), body = new THREE.Group(); group.add(body);
  yield;
  const PIECES = [], add = (kt, rule, off = null) => { for (const k in kt) for (const g of kt[k]) PIECES.push({ g, key: k, rule, off }); };
  yield;
  const T = trunk({ wx: [0.135, 0.158, 0.152, 0.142, 0.152, 0.172, 0.188, 0.178, 0.106, 0.05], fz: [0.096, 0.106, 0.104, 0.098, 0.1, 0.112, 0.118, 0.098, 0.065, 0.045], bz: [0.096, 0.106, 0.098, 0.092, 0.1, 0.11, 0.118, 0.1, 0.065, 0.045], y0: 0.88, y1: 1.53 });
  yield;
  const chestR = (a, h) => 0.009 * (1 - ss(0, 0.22, Math.hypot(Math.abs(Math.sin(a)) - 0.34, h - 0.72))) * ss(-0.3, 0.3, Math.cos(a));
  yield;
  const b = kit();
  yield;
  // a body of light; the breastplate of pale gold engraved with rays from the heart; a gold belt with a gem of light
  b.sk.push(T.shell(0.0, 1.0, 0.003, (c, v, t) => tint(c, K.light2, K.light, ss(0.0, 0.8, t))), P(ball(0.12, 16, 10), K.light2, [0, 0.9, 0], [0, 0, 0], [1.05, 0.6, 0.85]));
  yield;
  const HZ = T.at(0.68, 0, 0.022 + chestR(0, 0.68))[2];
  yield;
  b.ar.push(T.shell(0.36, 0.95, 0.022, (c, v, t, a) => { tint(c, K.gold2, K.gold, ss(0.0, 0.9, t)); const dx = v.x, dy = v.y - 1.32, ang = Math.atan2(dy, dx), ray = Math.pow(Math.abs(Math.cos(ang * 6)), 40) * ss(0.2, 0.05, Math.hypot(dx, dy)) * ss(0.02, 0.04, Math.hypot(dx, dy)); c.lerp(_e.set(K.pale), 0.8 * ray); if (t > 0.92 || t < 0.06) c.lerp(_e.set(K.pale), 0.75); }, chestR, -1.2, 2.4));
  yield;
  b.ar.push(P(ring(0.152, 0.02, 6, 30), K.gold, [0, 1.04, 0.004], [H, 0, 0], [1, 1, 0.78], K.gold2));
  yield;
  { const bz = T.at(0.25, 0, 0.03)[2]; b.ar.push(P(box(0.06, 0.044, 0.014), K.gold, [0, 1.04, bz], [0, 0, 0], [1, 1, 1], K.gold2)); b.gl.push(P(oct(0.014), lit(0xffffff, 2.2), [0, 1.04, bz + 0.01], [0, 0, 0], [1, 1.2, 0.6])); }
  yield;
  // the Source's light at his heart, in a setting of gold rays, a soft glow round it
  b.ar.push(P(ring(0.05, 0.01, 5, 24), K.gold, [0, 1.32, HZ + 0.004], [0, 0, 0], [1, 1, 0.6], K.pale));
  yield;
  for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU, L = i % 2 ? 0.04 : 0.075; b.ar.push(P(cone(0.012, L, 3), K.pale, [Math.sin(a) * (0.05 + L / 2), 1.32 + Math.cos(a) * (0.05 + L / 2), HZ + 0.004], [0, 0, -a], [1, 1, 0.45], K.gold)); }
  yield;
  b.gl.push(P(oct(0.034), lit(0xffffff, 2.4), [0, 1.32, HZ + 0.014], [0, 0, 0], [1, 1.35, 0.6], lit(K.glow, 2)));
  yield;
  b.soft.push(sculpt(new THREE.SphereGeometry(1, 14, 8), (v, u) => { v.set(u.x * 0.11, 1.32 + u.y * 0.11, HZ + 0.02 + u.z * 0.004); return 0; }, (c, v, u) => c.copy(lit(K.glow, 0.26)).multiplyScalar(Math.pow(Math.max(0, 1 - Math.hypot(u.x, u.y)), 1.7))));
  yield;
  // the faulds: six plates of gold over the hips, the front ones parted for the stride
  for (let i = 0; i < 6; i++) { const a = PI * 0.25 + (i / 5) * PI * 1.5, g = sculpt(new THREE.PlaneGeometry(1, 1, 2, 6), (v, u) => { const k = 0.5 - u.y; v.set(u.x * 0.13, -k * 0.2, 0.162 + 0.05 * k - 0.4 * (u.x * 0.13) ** 2); return 0; }, (c, v, u) => { tint(c, K.gold, K.gold2, 0.3 + 0.5 * (0.5 - u.y)); if (u.y < -0.42 || Math.abs(u.x) > 0.44) c.lerp(_e.set(K.pale), 0.7); }); g.rotateY(a); g.translate(0, 1.03, 0); b.ar.push(g); }
  yield;
  // great pauldrons of gold, two tiers on each shoulder, bright edged
  for (const s of [1, -1]) for (let i = 0; i < 2; i++) { const r = 0.135 - i * 0.028, g = sculpt(new THREE.SphereGeometry(1, 18, 8, 0, TAU, 0, H), (v, u) => { v.set(u.x * r * 1.12, u.y * r * 0.72, u.z * r); return 0; }, (c, v, u) => { tint(c, i ? K.gold2 : K.gold, K.pale, 0.55 - 0.5 * u.y); c.lerp(_e.set(K.pale), 0.85 * ss(0.12, 0.04, u.y)); }); g.rotateZ(-s * (0.5 + i * 0.2)); g.translate(s * (0.27 + i * 0.03), 1.435 - i * 0.058, 0); b.ar.push(g); }
  yield;
  // neck, a face of light, eyes of pure white that glow softly, the faintest gold brows
  const fc = face({ hc: [0, 1.69, 0.012], hr: [0.116, 0.14, 0.13], skin: 0xf2e4cc, skin2: 0xd6c2a2, blush: 0xf0d8c0, crease: K.crease, eye: 0xffffff, eye2: 0xe8b440, lash: 0xd8c090, chin: 0.26 }); // (a face of warm light, so the white eyes with their gold rim read on it)
  yield;
  b.sk.push(sculpt(lathe([[0.046, 1.5], [0.044, 1.56], [0.05, 1.61]], 16), () => 0, (c) => c.set(0xf2e4cc)), fc.skin()); fc.eyes(b, { lids: false }); fc.brows(b, { c: 0xc8a060, c2: 0xa88040, w: 0.055, arch: 0.03, lift: 0.01 });
  yield;
  // the circlet of gold round the brow, and the crest of light rising from it, sweeping up and back
  { const HCv = new THREE.Vector3(0, 1.69, 0.012), cir = new THREE.Vector3(), dd = new THREE.Vector3();
    b.ar.push(sculpt(new THREE.TorusGeometry(1, 0.075, 6, 44), (v, u) => { const a = Math.atan2(u.y, u.x); dd.set(Math.cos(a), 0.42 - 0.22 * ss(-0.2, -1, Math.sin(a)), Math.sin(a)).normalize(); fc.at(cir, dd, false); v.copy(cir).addScaledVector(cir.clone().sub(HCv).normalize(), 0.012 + u.z * 0.1).add(new THREE.Vector3(0, (Math.hypot(u.x, u.y) - 1) * 0.16, 0)); return 0; }, (c, v) => tint(c, K.gold, K.gold2, 0.3)));
    const fv = new THREE.Vector3(0, 0.42, 1).normalize(), fp = new THREE.Vector3(); fc.at(fp, fv, false); fp.addScaledVector(fv, 0.02);
    for (const [ang, len] of [[0, 0.13], [-0.42, 0.085], [0.42, 0.085]]) { const d = new THREE.Vector3(Math.sin(ang) * 0.9, Math.cos(ang), -0.25).normalize(), q = fp.clone().addScaledVector(d, len); b.gl.push(tube(new THREE.CatmullRomCurve3([fp.clone().addScaledVector(d, 0.008), fp.clone().addScaledVector(d, len * 0.5).add(new THREE.Vector3(0, 0, -0.01)), q]), 0.014, 10, 0.1, 5, lit(0xffffff, 2.2), lit(K.glow, 2))); } // (a crown of three rays of light rising from the brow)
    b.ar.push(P(oct(0.022), K.pale, [fp.x, fp.y, fp.z + 0.004], [0, 0, 0], [1, 1.4, 0.6], K.gold)); }
  yield;
  add(b, 'torso');
  yield;
  // the cape of light: from the shoulders almost to the ground, curving round his back, edged in gold, a line of light at its
  // hem; in three parts on bones, so it streams
  const cp = kit();
  yield;
  cp.cl2.push(sculpt(new THREE.PlaneGeometry(1, 1, 14, 20), (v, u) => { const t = 0.5 - u.y, w = 0.5 + 0.34 * t, x = u.x * w; v.set(x, -t * 1.16, -0.02 - 0.42 * x * x * (0.5 + t) - 0.04 * t + 0.014 * Math.sin(u.x * 16) * t); return 0; }, (c, v, u) => { const t = 0.5 - u.y; tint(c, K.light, K.light2, 0.15 + 0.4 * t + 0.15 * Math.pow(Math.abs(Math.sin(u.x * 16)), 3) * t); if (Math.abs(u.x) > 0.45 || t > 0.95) c.lerp(_e.set(K.gold), 0.85); }));
  // the gold embroidery on the cape (the user: "a nice gold pattern on his white robe"): laid on the cloth and bending with it
  // (arb): a border line, a row of small diamonds, the Source's sun between the shoulders, small stars over the lower half
  { const EG = 0xb87a14, EG2 = 0x7a4e0c, /* (a deep burnished gold: the pale gold did not stand out on the white, the user) */ cw = (t) => 0.5 + 0.34 * t, capePt = (ux, t, out = 0.004) => { const x = ux * cw(t); return new THREE.Vector3(x, -t * 1.16, -0.02 - 0.42 * x * x * (0.5 + t) - 0.04 * t + 0.014 * Math.sin(ux * 16) * t - out); };
    // (every piece turned to face out from the cape, away from his back: single-sided gold seen from behind)
    const outward = (g) => { const p = g.attributes.position, n = g.attributes.normal, c = g.attributes.color; let nz = 0; for (let i = 0; i < n.count; i++) nz += n.getZ(i); if (nz <= 0) return g; for (let i = 0; i < p.count; i += 3) for (const a of [p, n, c]) { const t = [a.getX(i + 1), a.getY(i + 1), a.getZ(i + 1)]; a.setXYZ(i + 1, a.getX(i + 2), a.getY(i + 2), a.getZ(i + 2)); a.setXYZ(i + 2, t[0], t[1], t[2]); } for (let i = 0; i < n.count; i++) n.setXYZ(i, -n.getX(i), -n.getY(i), -n.getZ(i)); return g; };
    const decal = (g, cu, ct) => outward(sculpt(g, (v) => { const t = ct - v.y / 1.16, p = capePt(cu + v.x / cw(t), t); v.copy(p); return 0; }, (c) => tint(c, EG, EG2, 0.3)));
    const ribbon = (u0, t0, u1, t1, wd) => { const L = Math.hypot((u1 - u0) * cw((t0 + t1) / 2), (t1 - t0) * 1.16), n = Math.max(2, Math.ceil(L / 0.03)); return outward(sculpt(new THREE.PlaneGeometry(1, 1, 1, n), (v, u) => { const k = u.y + 0.5, ut = u0 + (u1 - u0) * k, tt = t0 + (t1 - t0) * k, dx = (u1 - u0) * cw(tt), dy = (t1 - t0) * 1.16, l = Math.hypot(dx, dy) || 1, px = -dy / l, py = dx / l; v.copy(capePt(ut + (u.x * wd * px) / cw(tt), tt - (u.x * wd * py) / 1.16)); return 0; }, (c) => tint(c, EG, EG2, 0.3))); };
    for (const sgn of [-1, 1]) cp.arb.push(ribbon(sgn * 0.405, 0.03, sgn * 0.405, 0.905, 0.012));
    cp.arb.push(ribbon(-0.405, 0.905, 0.405, 0.905, 0.012));
    const dia = new THREE.Shape(); dia.moveTo(0, 0.016); dia.lineTo(0.011, 0); dia.lineTo(0, -0.016); dia.lineTo(-0.011, 0); dia.closePath();
    for (const sgn of [-1, 1]) for (let i = 0; i < 11; i++) cp.arb.push(decal(new THREE.ShapeGeometry(dia), sgn * 0.432, 0.07 + i * 0.079));
    const sun = new THREE.Shape(); for (let i = 0; i < 48; i++) { const a = (i / 48) * TAU, r = i % 2 ? 0.092 : (i % 4 === 0 ? 0.15 : 0.122); const p = [Math.cos(a) * r, Math.sin(a) * r]; if (i) sun.lineTo(p[0], p[1]); else sun.moveTo(p[0], p[1]); } sun.closePath(); const hole = new THREE.Path(); hole.absarc(0, 0, 0.078, 0, TAU, true); sun.holes.push(hole);
    cp.arb.push(decal(new THREE.ShapeGeometry(sun, 6), 0, 0.33), decal(new THREE.RingGeometry(0.044, 0.056, 40), 0, 0.33), decal(new THREE.CircleGeometry(0.022, 20), 0, 0.33));
    const star4 = new THREE.Shape(); for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU + H, r = i % 2 ? 0.007 : 0.022; if (i) star4.lineTo(Math.cos(a) * r, Math.sin(a) * r); else star4.moveTo(Math.cos(a) * r, Math.sin(a) * r); } star4.closePath();
    for (const [cu, ct] of [[-0.22, 0.56], [0.2, 0.6], [0, 0.66], [-0.3, 0.74], [0.3, 0.76], [-0.12, 0.8], [0.12, 0.82], [0, 0.88], [-0.25, 0.88], [0.25, 0.9]]) cp.arb.push(decal(new THREE.ShapeGeometry(star4), cu, ct)); }
  yield;
  { const hp = []; for (let i = 0; i <= 28; i++) { const ux = -0.5 + i / 28, x = ux * 0.84; hp.push(new THREE.Vector3(x, -1.16 + 0.01, -0.02 - 0.42 * x * x * 1.5 - 0.04 + 0.014 * Math.sin(ux * 16) + 0.003)); } cp.glb.push(tube(new THREE.CatmullRomCurve3(hp), 0.004, 56, 1, 4, lit(K.glow2, 1.8), lit(K.glow2, 1.8))); } // (the hem's line of light, bending with the cape)
  yield;
  cp.ar.push(P(box(0.56, 0.05, 0.05), K.gold, [0, 0, 0.02], [0, 0, 0], [1, 1, 1], K.gold2), ...[-1, 1].map((s) => P(cyl(0.04, 0.04, 0.02, 14), K.gold, [s * 0.24, 0, 0.04], [H, 0, 0], [1, 1, 1], K.pale)));
  yield;
  add(cp, 'cape', new THREE.Vector3(0, 1.47, -0.16));
  yield;
  // legs of light in gold greaves, gold sabatons, a ring of light at the knee
  const SK = skeleton(body, { hip: 0.92, spine: 1.06, chest: 1.27, neck: 1.51, sx: 0.27, sy: 1.4, lx: 0.1 }), B = SK.B;
  yield;
  for (const [n, x] of [['L', -0.1], ['R', 0.1]]) {
    const p = kit();
    p.sk.push(sculpt(lathe([[0.001, 0.05], [0.078, 0], [0.08, -0.12], [0.062, -0.4], [0.055, -0.46], [0.001, -0.5]].sort((a, c) => a[1] - c[1]), 14), () => 0, (c) => c.set(K.light2)));
    p.ar.push(sculpt(lathe([[0.001, -0.44], [0.072, -0.45], [0.076, -0.52], [0.068, -0.62], [0.06, -0.82], [0.001, -0.83]].sort((a, c) => a[1] - c[1]), 14), (v, u) => { if (u.z < 0 && u.y < -0.5 && u.y > -0.72) v.z *= 1.12; return 0; }, (c, v) => { tint(c, K.gold2, K.gold, 0.4 + 0.5 * ss(-0.8, -0.5, v.y)); if (Math.abs(v.y + 0.55) < 0.01) c.lerp(_e.set(K.pale), 0.7); }));
    p.ar.push(sculpt(new THREE.SphereGeometry(1, 18, 12), (v, u) => { v.set(u.x * 0.055, -0.85 + Math.max(u.y, -0.55) * 0.055, 0.035 + u.z * (u.z > 0 ? 0.12 : 0.06)); return 0; }, (c, v, u) => tint(c, K.boot, K.boot2, 0.4 * ss(0.4, -0.5, u.y))));
    p.gl.push(P(ring(0.064, 0.008, 4, 18), lit(0xffffff, 2), [0, -0.46, 0.01], [H, 0, 0]));
    add(p, 'leg' + n, new THREE.Vector3(x, 0.92, 0));
  }
  yield;
  // arms of light, gold vambraces, hands of light
  for (const [n, s] of [['L', -1], ['R', 1]]) {
    const p = kit();
    p.sk.push(sculpt(lathe([[0.001, 0.05], [0.056, 0], [0.054, -0.12], [0.046, -0.26], [0.045, -0.3], [0.043, -0.46], [0.037, -0.5], [0.001, -0.52]].sort((a, c) => a[1] - c[1]), 14), () => 0, (c) => c.set(K.light)));
    p.ar.push(sculpt(new THREE.CylinderGeometry(0.064, 0.056, 0.18, 16, 2, true), (v) => { v.y -= 0.42; return 0; }, (c, v, u) => { tint(c, K.gold2, K.gold, 0.5 + u.y); if (u.y > 0.42 || u.y < -0.42) c.lerp(_e.set(K.pale), 0.7); }));
    p.sk.push(sculpt(new THREE.SphereGeometry(1, 12, 10), (v, u) => { v.set(u.x * 0.034, -0.53 + u.y * 0.04, 0.008 + u.z * 0.023); return 0; }, (c) => c.set(K.light)));
    for (const k of [-1, 0, 1]) p.sk.push(...taper([k * 0.016, -0.555, 0.012], [k * 0.017, -0.6, 0.03], 0.009, 0.0075, K.light, null, 6));
    p.sk.push(...taper([0.026, -0.53, 0.018], [0.021, -0.563, 0.045], 0.0086, 0.0074, K.light, null, 6));
    add(p, 'arm' + n, new THREE.Vector3(s * 0.27, 1.4, 0));
  }
  yield;
  SK.bone('cape0', B.chest, 0, 1.47 - 1.27, -0.16); SK.bone('cape1', B.cape0, 0, -0.4, 0); SK.bone('cape2', B.cape1, 0, -0.4, 0);
  yield;
  const rules = { ...SK.rules, cape: (x, y) => { const t = Math.max(0, Math.min(2, -y / 0.4)), i = Math.min(1, Math.floor(t)), f = t - i; return [['cape' + i, 1 - f], ['cape' + (i + 1), f]]; } };
  yield;
  yield* skinBodySteps(group, body, B, PIECES, rules);
  yield;
  // what stays whole: a star of light in each hand, the halo of the worlds, his star, the ring
  const M = mats();
  yield;
  const stars = []; for (const hb of [B.handL, B.handR]) { const g = new THREE.Group(); g.position.set(0, -0.11, 0.06); hb.add(g); g.add(new THREE.Mesh(fuseAll([P(oct(0.055), lit(0xffffff, 2.4), [0, 0, 0], [0, 0, 0], [1, 1.5, 1], lit(K.glow, 2.2))]), M.gl), new THREE.Mesh(fuseAll([P(ball(0.08, 12, 8), lit(K.glow, 0.13), [0, 0, 0])]), M.soft)); stars.push(g); }
  yield;
  const hs = [P(new THREE.TorusGeometry(0.27, 0.008, 4, 56), lit(0xffffff, 2.1), [0, 0, 0], [0, 0, 0], [1, 1, 1], lit(K.glow, 2)), ...WORLD_C.map((c, i) => P(oct(0.036), lit(c, 2), [Math.cos((i / 7) * TAU) * 0.27, Math.sin((i / 7) * TAU) * 0.27, 0], [0, 0, (i / 7) * TAU], [1, 1.3, 1]))];
  yield;
  const halo = new THREE.Mesh(fuseAll(hs), M.gl); halo.position.set(0, 1.92 - 1.51, -0.2); B.head.add(halo);
  yield;
  const crystal = new THREE.Mesh(fuseAll([P(oct(0.12), lit(K.glow, 2.6), [0, 0, 0], [0, 0, 0], [1, 1.6, 1])]), M.gl); crystal.position.set(0.45, 1.75, 0); group.add(crystal);
  yield;
  const fr = new THREE.Mesh(new THREE.RingGeometry(0.48, 0.6, 40).rotateX(-H), new THREE.MeshBasicMaterial({ color: new THREE.Color(K.glow).multiplyScalar(1.4), transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false })); fr.position.y = 0.04; group.add(fr);
  yield;
  const HR = { group, phase: 0, fall: 0, parts: { body, legL: B.legL, legR: B.legR, armL: B.armL, armR: B.armR, crystal, halo, ring: fr, cape: B.cape0, away: stars, fore: new Map([[B.armL, B.foreL], [B.armR, B.foreR]]), bones: B } };
  yield;
  // a calm, sure stride: the cape streams in its three parts, the halo turns, the stars spin
  HR.parts.anim = (t, run, dt, dead) => {
    const ph = HR.phase, c = Math.cos(ph), up = dead ? 0 : 1;
    if (!dead) { B.legL.rotation.x *= 0.8; B.legR.rotation.x *= 0.8; }
    // a knee bends while its leg swings forward through the air (its rotation.x falling: cos(phase) < 0 for the left leg), near straight while the foot is down
    const kL = up * (run * (0.12 + 0.95 * Math.max(0, -c)) + 0.05), kR = up * (run * (0.12 + 0.95 * Math.max(0, c)) + 0.05);
    B.shinL.rotation.x = kL; B.shinR.rotation.x = kR; B.footL.rotation.x = -kL * 0.5 - B.legL.rotation.x * 0.35; B.footR.rotation.x = -kR * 0.5 - B.legR.rotation.x * 0.35;
    B.hips.rotation.set(0, Math.sin(ph) * 0.07 * run, Math.sin(ph) * 0.04 * run);
    B.chest.rotation.set(Math.sin(t * 1.5) * 0.016 * up, -Math.sin(ph) * 0.09 * run, 0);
    B.head.rotation.set(0, Math.sin(t * 0.6) * 0.06 * (1 - run) * up, 0);
    B.foreL.rotation.x = -(0.15 + 0.5 * run) * up; B.foreR.rotation.x = -(0.15 + 0.5 * run) * up;
    B.cape0.rotation.x = up * (0.06 + 0.3 * run + Math.sin(t * 2.2) * 0.03); B.cape1.rotation.x = up * (0.04 + 0.16 * run + Math.sin(t * 3 + 1) * 0.03 * (0.3 + run)); B.cape2.rotation.x = up * (0.03 + 0.14 * run + Math.sin(t * 3 + 2) * 0.04 * (0.3 + run));
    halo.rotation.z = t * 0.25;
    for (let i = 0; i < 2; i++) if (stars[i].parent) stars[i].rotation.y = t * (i ? -2 : 2);
  };
  yield;
  return HR;
}
export { K as COLOURS }; // (its colour table: a costume recolours it while a look is built, render.js dressSteps; 2026-12-06)
