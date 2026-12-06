// COPIED from Sealwatch src/vael.js by tools/port-sw.mjs: do not edit here (edit Sealwatch's, or the patch in port-sw.mjs).
// Vael, the Twin Watcher of Mars' sky, made the new way (2026-12-05; the user: "next hero"). The same watcher as Domeworlds'
// (whose copy in dw/heroes.js stays; its colours were lightened to pale moon-blue so Vael reads on Mars' red ground): a
// tall figure in a long robe of pale moon-blue over deep navy, a deep hood, a dust-grey stole, a belt of pale cord, the two
// moons as a clasp at the breast, seams of moonlight with small stars down the front, crescents of light floating at the
// shoulders, a staff crowned with a crescent, a crescent crown over the hood, and Phobos (rust) and Deimos (pale) circling.
// Now sculpted: the hood a deep cowl that frames a face in its shade with two pale eyes that glow softly (fine brows, no lid
// lines), wide bell sleeves, the stole's ends hanging down the front, the robe closed to the boots (to mid-shin since 2026-12-05: the user could not see the legs walk); and bones: the robe's
// hem moves with the legs inside it, the stole's ends sway. In a match the staff is put away (parts.staff).
import * as THREE from 'three';
import { skinPalette } from './skinpal.js';
import { P, taper, box, cyl, cone, ball, ring, lathe, lit, oct } from './skinart.js';
import { ss, knot, tint, sculpt, noise } from './skinsculpt.js';
import { mats, kit, fuseAll, stroke, trunk, face, skinBodySteps, skeleton, runSteps } from './skinherokit.js';

const PI = Math.PI, H = PI / 2, TAU = 2 * PI;
const _e = new THREE.Color();
const K0 = { robe: 0xc8d2ea, robe2: 0x9eaccc, navy: 0x34406e, navy2: 0x222a4e, hood: 0x2e3866, hood2: 0x1a2042, grey: 0xe8ecf6, grey2: 0xb4bccf, trim: 0xffffff, silver: 0xe6ecfa, silver2: 0x9aa6c8, skin: 0xd8c0b0, skin2: 0xa8907e, blush: 0xc89c90, boot: 0x1e2440, boot2: 0x141830, glow: 0x9fd8ff, glow2: 0xe8f4ff, warm: 0xffe2c8, rust: 0xd07a58, crease: 0x3a3040 };
let K = K0;
// a Domeworlds costume's colours: which of hers (or his) each palette key stands for (port-sw.mjs, from makeVael)
const ROLE = {'suit': 'robe', 'suit2': 'robe2', 'armor': 'grey', 'gold': 'trim', 'boot': 'boot', 'hood': 'hood', 'glow': 'glow'};

export function vael(...a) { return runSteps(vaelSteps(...a)); } // (built at once; vaelSteps builds the same in small steps)
export function* vaelSteps(cos = null) {
  K = skinPalette(K0, cos, ROLE);
  const group = new THREE.Group(), body = new THREE.Group(); group.add(body);
  yield;
  const PIECES = [], add = (kt, rule, off = null) => { for (const k in kt) for (const g of kt[k]) PIECES.push({ g, key: k, rule, off }); };
  yield;
  const T = trunk({ wx: [0.135, 0.15, 0.145, 0.138, 0.146, 0.16, 0.176, 0.168, 0.104, 0.05], fz: [0.098, 0.104, 0.1, 0.097, 0.098, 0.106, 0.11, 0.095, 0.065, 0.045], bz: [0.098, 0.104, 0.097, 0.092, 0.098, 0.106, 0.112, 0.1, 0.065, 0.045], y0: 0.88, y1: 1.53 });
  yield;
  const b = kit();
  yield;
  // the robe over the body: navy at the waist rising into pale moon-blue, faint folds; a belt of pale cord with a knot
  b.cl.push(T.shell(0.0, 1.0, 0.006, (c, v, t, a) => { tint(c, K.navy, K.robe, 0.15 + 0.55 * ss(0.0, 1.0, t)); /* (a moon-blue bodice, navy blending into pale, as in his design: the white seams and stars read on it) */ c.lerp(_e.set(K.robe2), 0.25 * Math.pow(Math.abs(Math.sin(a * 5 + t * 2)), 4)); if (Math.abs(a) < 0.16 && t < 0.5) c.lerp(_e.set(K.navy2), 0.5 * ss(0.16, 0.06, Math.abs(a))); }), P(ball(0.12, 16, 10), K.navy, [0, 0.9, 0], [0, 0, 0], [1.05, 0.6, 0.85]));
  yield;
  b.ar.push(P(ring(0.152, 0.014, 6, 30), K.grey, [0, 1.04, 0.004], [H, 0, 0], [1, 1, 0.8], K.grey2));
  yield;
  { const kz = T.at(0.25, 0.3, 0.02)[2], kx = T.at(0.25, 0.3, 0.02)[0]; b.ar.push(P(ball(0.022, 10, 8), K.grey, [kx, 1.04, kz], [0, 0, 0], [1, 0.8, 0.7], K.grey2)); for (const d of [-0.012, 0.012]) b.ar.push(...taper([kx + d, 1.03, kz + 0.006], [kx + d * 1.6, 0.86, kz + 0.02], 0.006, 0.004, K.grey, K.grey2, 5)); }
  yield;
  // seams of moonlight down the robe's front, three small stars along each
  const seamBar = (cx, cy, len, lean, r, col) => { const out = []; for (const sd of [1, -1]) { let prev = null; for (let i = 0; i <= 8; i++) { const k = i / 8, y = cy + len / 2 - len * k, hh = (y - 0.88) / 0.65, x = sd * (cx - Math.sin(lean) * (len / 2 - len * k)), wxh = Math.abs(T.at(Math.max(0, Math.min(1, hh)), H, 0)[0]) || 0.15, aa = Math.asin(Math.max(-1, Math.min(1, x / wxh))), p = T.at(Math.max(0, Math.min(1, hh)), aa, 0.01), q = new THREE.Vector3(p[0], p[1], p[2]); if (prev) out.push(stroke(prev, q, r, col)); prev = q; } } return out; };
  b.gl.push(...seamBar(0.07, 1.2, 0.46, 0.08, 0.0068, lit(0xffffff, 2))); // as built in Domeworlds: a 0.012 x 0.46 bar at x 0.07, y 1.2, leaning 0.08, rising into the stole
  for (const sd of [1, -1]) for (let i = 0; i < 3; i++) { const y = 1.36 - i * 0.14, hh = (y - 0.88) / 0.65, x = sd * (0.075 + i * 0.006), wxh = Math.abs(T.at(hh, H, 0)[0]) || 0.15, p = T.at(hh, Math.asin(Math.max(-1, Math.min(1, x / wxh))), 0.018); b.gl.push(P(oct(0.021), lit(0xffffff, 2.2), [p[0], p[1], p[2]], [0, 0, 0], [1, 1.3, 0.5], lit(K.glow, 2))); } // (three small stars along each)
  // the dust-grey stole round the base of the neck, over the hood's hem, as in his design: the seams rise into it
  b.cl.push(sculpt(new THREE.TorusGeometry(0.17, 0.066, 12, 36), (v) => { v.z *= 0.8; return 0; }, (c, v, u) => { const a = Math.atan2(v.x, v.z); tint(c, K.grey, K.grey2, 0.2 + 0.35 * Math.pow(Math.abs(Math.sin(a * 7 + v.y * 30)), 3)); }).rotateX(H).translate(0, 1.44, 0));
  yield;
  // the two moons as a clasp at the breast: Phobos rust, Deimos pale, on a silver crescent, each in a soft glow of its own
  { const cz = T.at(0.68, 0, 0.024)[2]; b.ar.push(P(new THREE.TorusGeometry(0.04, 0.007, 5, 18, PI * 1.2), K.silver, [0, 1.322, cz], [0, 0, PI * 0.9], [1, 1, 0.5], K.silver2));
    for (const [x, y, r, c1, c2] of [[-0.03, 1.33, 0.024, K.rust, 0xffb08a], [0.032, 1.315, 0.018, K.glow2, 0xffffff]]) { b.gl.push(P(ball(r, 12, 10), lit(c2, 1.5), [x, y, cz + 0.012], [0, 0, 0], [1, 1, 0.7], lit(c1, 1.3))); b.soft.push(sculpt(new THREE.SphereGeometry(1, 10, 6), (v, u) => { v.set(x + u.x * r * 2.2, y + u.y * r * 2.2, cz + 0.02 + u.z * 0.003); return 0; }, (c, v, u) => c.copy(lit(c1, 0.24)).multiplyScalar(Math.pow(Math.max(0, 1 - Math.hypot(u.x, u.y)), 1.8)))); } }
  yield;
  // shoulders: soft robe domes (no armour: Vael is a watcher, not a fighter)
  for (const s of [1, -1]) { const g = sculpt(new THREE.SphereGeometry(1, 14, 8, 0, TAU, 0, H), (v, u) => { v.set(u.x * 0.105, u.y * 0.06, u.z * 0.098); return 0; }, (c, v, u) => tint(c, K.robe, K.robe2, 0.5 - 0.4 * u.y)); g.rotateZ(s * 0.5); g.translate(s * 0.25, 1.43, 0); b.cl.push(g); }
  yield;
  // neck, a face in the hood's shade, two pale eyes that glow softly, fine brows
  const fc = face({ hc: [0, 1.685, 0.012], hr: [0.112, 0.138, 0.128], skin: K.skin, skin2: K.skin2, blush: K.blush, crease: K.crease, eye: K.glow, eye2: 0x5a90d0, lash: 0x2a2436, chin: 0.3 });
  yield;
  b.sk.push(sculpt(lathe([[0.044, 1.5], [0.042, 1.56], [0.048, 1.61]], 16), () => 0, (c) => c.set(K.skin2)), fc.skin()); fc.eyes(b, { lids: false }); fc.brows(b, { c: 0x5a5066, c2: 0x3a3246, w: 0.055, arch: 0.04, lift: 0.01 });
  yield;
  add(b, 'torso');
  yield;
  // the hood: a deep cowl round the head, open in front from the brow to the chin, its peak drooping behind, its hem
  // spreading over the shoulders; pale-rimmed at the opening
  const HC = new THREE.Vector3(0, 1.685, 0.012), hk = kit();
  // (the hood is a shell round the head about an axis through the face: the ball's pole row becomes the rim of an oval
  // opening, the rest wraps the head and falls behind into a soft point; below the jaw it widens onto the shoulders)
  const AX = new THREE.Vector3(0, -0.26, 0.97).normalize(), XL = new THREE.Vector3(1, 0, 0), ZL = new THREE.Vector3().crossVectors(XL, AX);
  const open = (ps) => { const top = -Math.sin(ps), low = Math.max(0, -top); return 0.68 - 0.1 * Math.max(0, top) + 0.62 * low ** 2.2 - 0.03 * Math.cos(ps) ** 2; }; // the opening's angular size round the axis: tighter over the brow, open down past the chin to the chest, so the sides fall down the neck
  const hoodAt = (th, ps, out) => { // th 0 at the rim to PI at the back; ps round the axis
    const t0 = open(ps), tt = t0 + (th / PI) * (PI - t0), s = th / PI, dl = new THREE.Vector3(Math.sin(tt) * Math.cos(ps), Math.cos(tt), Math.sin(tt) * Math.sin(ps));
    const d = new THREE.Vector3().addScaledVector(XL, dl.x).addScaledVector(AX, dl.y).addScaledVector(ZL, dl.z).normalize();
    const flare = ss(-0.3, -0.95, d.y), tip = ss(0.68, 1, s), fold = ss(0.15, 0.5, s) * (1 - ss(0.7, 0.92, s));
    const R = (0.166 + 0.03 * ss(0, 0.6, s) + 0.006 * Math.sin(ps * 9) * fold + 0.045 * flare * flare + (out || 0)) * (1 - 0.1 * tip * tip);
    return new THREE.Vector3(HC.x + d.x * R * (1 + 0.12 * flare) * (1 - 0.45 * tip * tip), HC.y + d.y * R - 0.13 * Math.pow(tip, 1.6) - 0.02 * flare, HC.z + d.z * R - 0.02 * tip); // (the back drawn into a soft point that hangs down between the shoulders)
  };
  hk.cl2.push(sculpt(new THREE.SphereGeometry(1, 56, 30), (v, u) => { const th = Math.acos(Math.max(-1, Math.min(1, u.y))), ps = Math.atan2(u.z, u.x); v.copy(hoodAt(th, ps)); return 0; },
    (c, v, u) => { const th = Math.acos(Math.max(-1, Math.min(1, u.y))), ps = Math.atan2(u.z, u.x), s = th / PI; tint(c, K.hood, K.hood2, 0.2 + 0.35 * Math.pow(Math.abs(Math.sin(ps * 9)), 3) * ss(0.15, 0.5, s) * (1 - ss(0.7, 0.92, s)) + 0.12 * s); }));
  // the rim: a rolled hem of pale moon-grey all round the opening
  { const pts = []; for (let i = 0; i < 72; i++) pts.push(hoodAt(0.02, (i / 72) * TAU, 0.006)); hk.cl.push(sculpt(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 144, 0.011, 6, true), () => 0, (c, v, u) => tint(c, K.grey, K.grey2, 0.25))); }
  add(hk, 'hood');
  yield;
  /* (no stole ends hanging down the front: they covered his seams of moonlight; his design has only the stole round the neck) */
  const st = kit();
  add(st, 'stole');
  yield;
  // coat tails as Rigel's (the user, 2026-12-05: "Vael is man and need no dress", then "make it as Rigel have"): plates round
  // the back and sides from the belt to the knee, parted at the front so his breeches and boots show, pale moon-blue into
  // navy, a warm line of light at each hem
  const rk = kit();
  yield;
  const plate = (w0, len, r0, flare, a, c1, c2) => { const g = sculpt(new THREE.PlaneGeometry(1, 1, 3, 10), (v, u) => { const k = 0.5 - u.y, w = w0 * (1 + 0.45 * k); v.set(u.x * w, -k * len, r0 + flare * k * k + 0.02 * k - 0.3 * (u.x * w) ** 2); return 0; }, (c, v, u) => tint(c, c1, c2, 0.5 - u.y)); g.rotateY(a); return g; };
  yield;
  for (let i = 0; i < 8; i++) { const a = Math.PI * 0.36 + (i / 7) * Math.PI * 1.28, len = 0.62 - Math.abs(i - 3.5) * 0.025; rk.cl2.push(plate(0.17, len, 0.15, 0.16, a, K.robe, K.navy)); const r = 0.15 + 0.16 + 0.02 + 0.006, g = cyl(0.004, 0.004, 0.19, 4); g.rotateZ(H); g.rotateY(a); rk.gl.push(P(g, lit(K.warm, 1.7), [Math.sin(a) * r, -len + 0.012, Math.cos(a) * r])); }
  yield;
  add(rk, 'robe', new THREE.Vector3(0, 1.0, 0));
  yield;
  // legs: navy breeches, boots with grey cuffs
  const SK = skeleton(body, { hip: 0.92, spine: 1.06, chest: 1.27, neck: 1.51, sx: 0.25, sy: 1.4, lx: 0.09 }), B = SK.B;
  yield;
  for (const [n, x] of [['L', -0.09], ['R', 0.09]]) {
    const p = kit();
    p.cl.push(sculpt(lathe([[0.001, 0.05], [0.08, 0], [0.082, -0.12], [0.067, -0.4], [0.062, -0.46], [0.001, -0.5]].sort((a, c) => a[1] - c[1]), 12), () => 0, (c, v) => tint(c, K.navy2, K.navy, 0.2 + 0.25 * ss(0, -0.3, v.y))));
    p.cl.push(sculpt(lathe([[0.001, -0.42], [0.072, -0.43], [0.071, -0.52], [0.062, -0.62], [0.055, -0.82], [0.001, -0.83]].sort((a, c) => a[1] - c[1]), 12), () => 0, (c, v) => tint(c, K.boot, K.boot2, 0.3 + 0.3 * ss(-0.5, -0.8, v.y))));
    p.cl.push(sculpt(new THREE.SphereGeometry(1, 16, 10), (v, u) => { v.set(u.x * 0.05, -0.85 + Math.max(u.y, -0.55) * 0.053, 0.035 + u.z * (u.z > 0 ? 0.115 : 0.06)); return 0; }, (c, v, u) => tint(c, K.boot, K.boot2, 0.4 * ss(0.4, -0.5, u.y))));
    p.gl.push(P(ring(0.056, 0.007, 4, 16), lit(K.warm, 1.8), [0, -0.83, 0.015], [H, 0, 0]));
    p.ar.push(P(ring(0.074, 0.012, 5, 18), K.grey, [0, -0.44, 0], [H, 0, 0], [1, 1, 1], K.grey2));
    add(p, 'leg' + n, new THREE.Vector3(x, 0.92, 0));
  }
  yield;
  // arms: wide bell sleeves, pale outside and navy within, a warm ring of light at the cuff, slender hands
  for (const [n, s] of [['L', -1], ['R', 1]]) {
    const p = kit();
    p.cl.push(sculpt(lathe([[0.001, 0.05], [0.058, 0], [0.056, -0.1], [0.05, -0.22], [0.056, -0.3], [0.072, -0.4], [0.086, -0.48], [0.088, -0.5]].sort((a, c) => a[1] - c[1]), 16), () => 0, (c, v) => tint(c, K.robe, K.robe2, 0.2 + 0.4 * ss(-0.2, -0.48, v.y))));
    p.cl2.push(sculpt(new THREE.CylinderGeometry(0.086, 0.06, 0.2, 16, 2, true), (v) => { v.y -= 0.4; return 0; }, (c, v, u) => tint(c, K.navy, K.navy2, 0.5 - u.y)));
    p.gl.push(P(ring(0.087, 0.006, 4, 20), lit(K.warm, 1.8), [0, -0.497, 0], [H, 0, 0]));
    p.sk.push(sculpt(new THREE.SphereGeometry(1, 12, 10), (v, u) => { v.set(u.x * 0.031, -0.52 + u.y * 0.038, 0.007 + u.z * 0.021); return 0; }, (c) => c.set(K.skin)));
    for (const k of [-1, 0, 1]) p.sk.push(...taper([k * 0.015, -0.545, 0.011], [k * 0.016, -0.59, 0.028], 0.0082, 0.0068, K.skin, null, 6));
    p.sk.push(...taper([0.024, -0.52, 0.017], [0.019, -0.552, 0.042], 0.0078, 0.0066, K.skin, null, 6));
    add(p, 'arm' + n, new THREE.Vector3(s * 0.25, 1.4, 0));
  }
  yield;
  SK.bone('robe', B.hips, 0, 0.08, 0); SK.bone('stole', B.chest, 0, 1.47 - 1.27, 0.1);
  yield;
  const rules = { ...SK.rules,
    hood: (x, y) => { const w = ss(1.5, 1.62, y); return [['head', w], ['chest', 1 - w]]; },
    stole: (x, y) => { const w = ss(1.42, 1.15, y); return [['chest', 1 - w], ['stole', w]]; },
    robe: (x, y) => { const w = ss(-0.04, -0.2, y); return [['hips', 1 - w], ['robe', w]]; } };
  yield;
  yield* skinBodySteps(group, body, B, PIECES, rules);
  yield;
  // what stays whole: the staff with its crescent, the floating crescents at the shoulders, the crown over the hood, the moons
  const M = mats();
  yield;
  const staff = new THREE.Group(); staff.position.set(0, -0.06, 0.04); staff.rotation.set(0.1, 0, -0.1); B.handR.add(staff);
  yield;
  staff.add(new THREE.Mesh(fuseAll([P(cyl(0.02, 0.024, 1.5, 8), K.silver, [0, 0.15, 0], [0, 0, 0], [1, 1, 1], K.silver2), P(cone(0.026, 0.1, 6), K.silver, [0, -0.64, 0], [PI, 0, 0]), P(ring(0.032, 0.008, 4, 12), K.silver, [0, 0.86, 0], [H, 0, 0])]), M.ar), new THREE.Mesh(fuseAll([P(new THREE.TorusGeometry(0.14, 0.017, 6, 28, PI * 1.3), lit(0xffffff, 2.2), [0, 1.0, 0], [0, 0, PI * 0.85], [1, 1, 1], lit(K.glow, 2)), P(oct(0.034), lit(0xffffff, 2.3), [0, 1.0, 0], [0, 0, 0], [1, 1.4, 1])]), M.gl));
  yield;
  const crescents = []; for (const s of [1, -1]) { const m = new THREE.Mesh(fuseAll([P(new THREE.TorusGeometry(0.1, 0.014, 5, 22, PI * 1.2), lit(0xffffff, 2), [0, 0, 0], [H, 0, 0], [1, 1, 1], lit(K.glow, 1.9))]), M.gl); m.position.set(s * 0.29, 1.52 - 1.27, 0); m.rotation.set(0, 0, s > 0 ? -0.6 : PI + 0.6); B.chest.add(m); crescents.push(m); }
  yield;
  const crown = new THREE.Mesh(fuseAll([P(new THREE.TorusGeometry(0.13, 0.013, 6, 30, PI * 1.25), lit(0xffffff, 2.1), [0, 0, 0], [0, 0, PI * 0.875], [1, 1, 1], lit(K.glow2, 2))]), M.gl); crown.position.set(0, 2.02 - 1.51, -0.05); B.head.add(crown);
  yield;
  const orbit = new THREE.Group(); orbit.position.set(0, 1.35, 0); orbit.rotation.set(0.35, 0, 0.2); body.add(orbit);
  yield;
  const moon = (r, c1, c2, lump) => sculpt(new THREE.SphereGeometry(r, 16, 12), (v, u) => { v.multiplyScalar(1 + lump * (noise(u.x * 3, u.y * 3, u.z * 3) - 0.5)); return 0; }, (c, v, u) => { tint(c, c1, c2, 0.5 + 0.6 * (noise(u.x * 6 + 3, u.y * 6, u.z * 6) - 0.5)); });
  yield;
  const phobos = new THREE.Mesh(moon(0.075, 0x9a6a58, 0x5a3426, 0.35), new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x3a1408 }));
  yield;
  const deimos = new THREE.Mesh(moon(0.055, 0xd8d2dc, 0x8a8494, 0.25), new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x24202c }));
  yield;
  const glowBall = (col, r) => new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(1.4), transparent: true, opacity: 0.3, blending: THREE.AdditiveBlending, depthWrite: false }));
  yield;
  phobos.add(glowBall(0xff8a5a, 0.13)); deimos.add(glowBall(0xcfe4ff, 0.1));
  yield;
  const trail = new THREE.Mesh(fuseAll([P(new THREE.TorusGeometry(0.42, 0.004, 4, 48), lit(K.glow2, 1.6), [0, 0, 0], [H, 0, 0])]), M.gl), trail2 = new THREE.Mesh(fuseAll([P(new THREE.TorusGeometry(0.6, 0.003, 4, 56), lit(K.glow2, 1.4), [0, 0, 0], [H, 0.25, 0])]), M.gl);
  yield;
  orbit.add(phobos, deimos, trail, trail2);
  yield;
  const crystal = new THREE.Mesh(fuseAll([P(oct(0.11), lit(K.glow, 2.4), [0, 0, 0], [0, 0, 0], [1, 1.6, 1])]), M.gl); crystal.position.set(0.45, 1.75, 0); group.add(crystal);
  yield;
  const fr = new THREE.Mesh(new THREE.RingGeometry(0.48, 0.6, 40).rotateX(-H), new THREE.MeshBasicMaterial({ color: new THREE.Color(K.glow).multiplyScalar(1.4), transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false })); fr.position.y = 0.04; group.add(fr);
  yield;
  const HR = { group, phase: 0, fall: 0, parts: { body, legL: B.legL, legR: B.legR, armL: B.armL, armR: B.armR, crystal, halo: orbit, ring: fr, staff, crown, fore: new Map([[B.armL, B.foreL], [B.armR, B.foreR]]), bones: B } };
  yield;
  // a watcher's slow glide: the robe sways, its hem moving with the legs, the stole's ends swing, the moons circle
  HR.parts.anim = (t, run, dt, dead) => {
    const ph = HR.phase, c = Math.cos(ph), up = dead ? 0 : 1;
    if (!dead) { B.legL.rotation.x *= 0.75; B.legR.rotation.x *= 0.75; }
    // a knee bends while its leg swings forward through the air (its rotation.x falling: cos(phase) < 0 for the left leg), near straight while the foot is down
    const kL = up * (run * (0.1 + 0.85 * Math.max(0, -c)) + 0.05), kR = up * (run * (0.1 + 0.85 * Math.max(0, c)) + 0.05);
    B.shinL.rotation.x = kL; B.shinR.rotation.x = kR; B.footL.rotation.x = -kL * 0.5 - B.legL.rotation.x * 0.35; B.footR.rotation.x = -kR * 0.5 - B.legR.rotation.x * 0.35;
    B.hips.rotation.set(0, Math.sin(ph) * 0.06 * run, Math.sin(ph) * 0.03 * run);
    B.chest.rotation.set(Math.sin(t * 1.4) * 0.016 * up, -Math.sin(ph) * 0.07 * run, 0);
    B.head.rotation.set(0, Math.sin(t * 0.5) * 0.08 * (1 - run) * up, 0);
    B.foreL.rotation.x = -(0.2 + 0.4 * run) * up; B.foreR.rotation.x = -(0.2 + 0.4 * run) * up;
    B.robe.rotation.x = up * (run * 0.28 + Math.sin(t * 2.6) * 0.025);
    B.stole.rotation.set(up * (run * 0.3 + Math.sin(t * 2.1) * 0.04), 0, up * Math.sin(ph) * 0.08 * run);
    phobos.position.set(Math.cos(t * 3.2) * 0.42, 0, Math.sin(t * 3.2) * 0.42); phobos.rotation.y = t * 1.5;
    deimos.position.set(Math.cos(-t * 1.3 + 2) * 0.6, Math.sin(t * 1.3) * 0.06, Math.sin(-t * 1.3 + 2) * 0.6); deimos.rotation.y = -t;
    for (let i = 0; i < 2; i++) crescents[i].position.y = 1.52 - 1.27 + Math.sin(t * 1.5 + i * PI) * 0.015;
    crown.position.y = 2.02 - 1.51 + Math.sin(t * 1.6) * 0.03; crown.rotation.y = Math.sin(t * 0.7) * 0.3;
    if (staff.parent) staff.rotation.z = -0.1 + Math.sin(t * 1.2) * 0.04;
  };
  yield;
  return HR;
}
export { K as COLOURS }; // (its colour table: a costume recolours it while a look is built, render.js dressSteps; 2026-12-06)
