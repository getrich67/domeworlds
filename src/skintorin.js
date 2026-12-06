// COPIED from Sealwatch src/torin.js by tools/port-sw.mjs: do not edit here (edit Sealwatch's, or the patch in port-sw.mjs).
// Torin, the Flame-Tender of Antares, made the new way (2026-12-06; the user: "they have created new hero Torin but we need
// to update and do the clothing cos he is a man"). From Domeworlds (makeTorin there is his light body): the last keeper of
// the ark furnaces. A deep teal furnace coat (teal, not ember: on Antares's red ash an ember-coloured hero would vanish) with
// copper trim and a leather apron over its front, dark hair cut short and a short dark beard under a copper band with an
// ember at the brow, heavy leather gloves, an iron tender's staff with a brazier at its head, the ember in it never out,
// and three sparks circling him. A man, so no skirt (Domeworlds' coat is closed all round to the knee): coat tails as
// Rigel's, plates round the back and sides parted at the front, over charcoal trousers and boots, the apron's end hanging
// between them to mid-thigh. Sculpted: a face with amber eyes that glow softly under dark brows; his hair in ONE mesh;
// bones: the tails stream back as he runs, the apron's end swings. In a match the staff is put away (parts.staff).
import * as THREE from 'three';
import { skinPalette } from './skinpal.js';
import { P, taper, box, cyl, cone, ball, ring, lathe, lit, oct } from './skinart.js';
import { ss, knot, tint, sculpt, noise } from './skinsculpt.js';
import { mats, kit, fuseAll, stroke, tube, trunk, face, oneHairSteps, skinBodySteps, skeleton, runSteps } from './skinherokit.js';

const PI = Math.PI, H = PI / 2, TAU = 2 * PI;
const _e = new THREE.Color();
const K0 = { coat: 0x1e5a72, coat2: 0x123a4c, coat3: 0x0c2834, trousers: 0x4a4c58, trousers2: 0x2e3038, copper: 0xd08a4a, copper2: 0x8a5428, apron: 0x6a4228, apron2: 0x452a1a, hair: 0x2a1c16, hair2: 0x140c09, sheen: 0x4e3a2c, skin: 0xd8b49a, skin2: 0xb8947c, blush: 0xd09c88, crease: 0x5a3a2c, glove: 0x5a3822, glove2: 0x3a2416, boot: 0x2a2420, boot2: 0x16120f, iron: 0x4a4a52, iron2: 0x26262c, glow: 0xffa040, glow2: 0xffd0a0, ember: 0xff4a2a };
let K = K0;
// a Domeworlds costume's colours: which of hers (or his) each palette key stands for (port-sw.mjs, from makeTorin)
const ROLE = {'suit': 'coat', 'suit2': 'coat2', 'gold': 'copper', 'armor': 'apron', 'hair': 'hair', 'boot': 'boot', 'glow': 'glow'};

export function torin(...a) { return runSteps(torinSteps(...a)); } // (built at once; torinSteps builds the same in small steps)
export function* torinSteps(cos = null) {
  K = skinPalette(K0, cos, ROLE);
  const group = new THREE.Group(), body = new THREE.Group(); group.add(body);
  yield;
  const PIECES = [], add = (kt, rule, off = null) => { for (const k in kt) for (const g of kt[k]) PIECES.push({ g, key: k, rule, off }); };
  yield;
  // broad in the chest (a furnace-keeper's build)
  const T = trunk({ wx: [0.135, 0.156, 0.15, 0.142, 0.152, 0.172, 0.188, 0.176, 0.106, 0.051], fz: [0.098, 0.108, 0.106, 0.1, 0.102, 0.114, 0.12, 0.1, 0.066, 0.046], bz: [0.097, 0.106, 0.1, 0.094, 0.1, 0.11, 0.118, 0.102, 0.066, 0.046], y0: 0.88, y1: 1.53 });
  yield;
  const b = kit();
  yield;
  // the coat's body: deep teal at the waist rising to teal at the chest, a coarse weave
  b.cl.push(T.shell(0.0, 1.0, 0.004, (c, v, t) => tint(c, K.coat2, K.coat, ss(0.05, 0.85, t) + 0.1 * (noise(v.x * 13, v.y * 13, v.z * 13) - 0.5))), P(ball(0.122, 16, 10), K.coat2, [0, 0.9, 0], [0, 0, 0], [1.05, 0.6, 0.85]));
  yield;
  // the leather apron's bib over the coat's front, scorched darker at its edges; copper piping down its sides and along its top
  b.cl2.push(T.shell(0.0, 0.8, 0.014, (c, v, t, a) => { tint(c, K.apron, K.apron2, 0.2 + 0.5 * ss(0.3, 0.5, Math.abs(a)) + 0.15 * (noise(v.x * 30, v.y * 30, v.z * 30) - 0.5)); }, null, -0.5, 1.0));
  yield;
  for (const s of [-1, 1]) b.ar.push(T.shell(0.02, 0.8, 0.02, (c, v, t) => tint(c, K.copper, K.copper2, 0.3 + 0.2 * Math.sin(t * 40)), null, s > 0 ? 0.47 : -0.53, 0.06, 0, 2));
  yield;
  b.ar.push(T.shell(0.77, 0.81, 0.02, (c) => c.set(K.copper), null, -0.5, 1.0, 0, 12));
  yield;
  // a copper belt and its buckle
  b.ar.push(P(ring(0.16, 0.019, 6, 30), K.copper, [0, 1.04, 0.004], [H, 0, 0], [1, 1, 0.8], K.copper2));
  yield;
  { const bz = T.at(0.25, 0, 0.03)[2]; b.ar.push(P(box(0.062, 0.05, 0.014), K.copper, [0, 1.04, bz], [0, 0, 0], [1, 1, 1], K.copper2)); }
  yield;
  // a standing collar round the back and sides of the neck, teal, a copper edge
  const roll = (R, rz, y, rOf, col) => sculpt(new THREE.PlaneGeometry(1, 1, 36, 10), (v, u) => {
    const th = (u.x + 0.5) * TAU, ph = (u.y + 0.5) * TAU, r = rOf(th), cx = Math.sin(th), cz = Math.cos(th);
    v.set(cx * (R + r * Math.cos(ph)), y + r * Math.sin(ph) * 1.4, cz * (R + r * Math.cos(ph)) * rz - 0.01); return 0;
  }, col);
  yield;
  b.cl.push(roll(0.075, 0.95, 1.52, (th) => 0.012 + 0.016 * ss(0.15, 0.9, (1 - Math.cos(th)) / 2), (c, v, u) => { const ph = (u.y + 0.5) * TAU; tint(c, K.coat, K.coat2, 0.3 + 0.3 * ss(0.2, -0.3, Math.sin(ph))); if (Math.sin(ph) > 0.85) c.lerp(_e.set(K.copper), 0.8); }));
  yield;
  // shoulder caps of thick teal cloth, a copper rim at each
  for (const s of [-1, 1]) { const g = sculpt(new THREE.SphereGeometry(1, 16, 8, 0, TAU, 0, H), (v, u) => { v.set(u.x * 0.11, u.y * 0.066, u.z * 0.102); return 0; }, (c, v, u) => { tint(c, K.coat, K.coat2, 0.6 - 0.5 * u.y); c.lerp(_e.set(K.copper), 0.85 * ss(0.12, 0.04, u.y)); }); g.rotateZ(-s * 0.5); g.translate(s * 0.258, 1.43, 0); b.cl.push(g); }
  yield;
  // neck, a man's face, amber eyes that glow softly under dark brows
  const fc = face({ hc: [0, 1.685, 0.012], hr: [0.116, 0.138, 0.128], skin: K.skin, skin2: K.skin2, blush: K.blush, crease: K.crease, eye: K.glow, eye2: 0xc0601a, lash: 0x1a120c, chin: 0.28 });
  yield;
  b.sk.push(sculpt(lathe([[0.047, 1.5], [0.045, 1.56], [0.051, 1.61]], 16), () => 0, (c) => c.set(K.skin)), fc.skin()); fc.eyes(b, { lids: false }); fc.brows(b, { c: K.hair, c2: K.hair2, w: 0.085, arch: 0.02, lift: 0.002, tilt: 0.03 }); // (heavy, straight, dark)
  yield;
  add(b, 'torso');
  yield;
  // the beard: short and dark, close along the jaw and full at the chin; a moustache over the mouth
  const bd = kit();
  yield;
  { const cz = new THREE.Vector3(); fc.at(cz, new THREE.Vector3(0, -0.62, 0.78).normalize(), true); // (the chin: the beard grows from round it)
    bd.hair.push(sculpt(new THREE.SphereGeometry(1, 26, 20), (v, u) => {
      const down = ss(0.35, -1, u.y), w = 1 - 0.3 * down * down, top = ss(0.1, 0.9, u.y);
      const x = u.x * (0.1 * w + 0.012 * top), y = cz.y - 0.022 + u.y * 0.085 - 0.012 * down * down, z = cz.z - 0.038 + u.z * (0.05 * (1 - 0.35 * down)) + 0.02 * (1 - top) * (1 - down) - 0.042 * top * (1 - Math.abs(u.x));
      const curl = 0.003 * Math.sin(u.x * 40 + u.y * 9) * (0.4 + down); v.set(x, y, z + curl); return 0; }, (c, v, u) => { tint(c, K.hair, K.hair2, 0.15 + 0.35 * Math.pow(Math.abs(Math.sin(u.x * 40 + u.y * 9)), 3)); })); }
  { const m = new THREE.Vector3(), l = new THREE.Vector3(), r = new THREE.Vector3(); fc.at(m, new THREE.Vector3(0, -0.3, 1).normalize(), true); fc.at(l, new THREE.Vector3(-0.42, -0.5, 0.8).normalize(), true); fc.at(r, new THREE.Vector3(0.42, -0.5, 0.8).normalize(), true);
    for (const e of [l, r]) bd.hair.push(tube(new THREE.CatmullRomCurve3([m.clone().add(new THREE.Vector3(0, 0, 0.012)), m.clone().lerp(e, 0.5).add(new THREE.Vector3(0, -0.004, 0.013)), e.clone().add(new THREE.Vector3(0, -0.022, 0.008))]), 0.0105, 12, 0.35, 6, K.hair, K.hair2)); }
  yield;
  add(bd, 'beard');
  yield;
  // the hair: one mesh, dark, cut short and swept back from the brow, short over the ears and the neck
  const tieD = new THREE.Vector3(0, -0.15, -1).normalize(), tp = new THREE.Vector3(); fc.at(tp, tieD, false); tp.addScaledVector(tieD, 0.022);
  yield;
  const curve = new THREE.CatmullRomCurve3([tp.clone(), tp.clone().add(new THREE.Vector3(0, -0.02, -0.014)), tp.clone().add(new THREE.Vector3(0, -0.045, -0.018))]);
  yield;
  const hair = yield* oneHairSteps({ fc, tie: tieD, curve, alpha: 0.5,
    hl: (ph) => knot([0, 0.5, 0.95, 1.3, 1.65, 2.3, PI], [0.5, 0.48, 0.32, 0.2, 0.12, -0.2, -0.42], Math.abs(ph)),
    hang: (ph, el0) => [el0 - 0.04, 0],
    radius: (s) => 0.026 * (1 - 0.92 * s),
    capOff: (k, d) => { const top = ss(-0.1, 0.7, d.y); return 0.004 + 0.016 * (1 - ss(0.5, 1, k)) * (0.6 + 0.4 * top) + 0.005 * ss(0.3, 0, k); },
    paint: (c, s, q, f) => { tint(c, K.hair, K.hair2, 0.15 + 0.35 * Math.pow(Math.abs(Math.sin(f * 24)), 3) + 0.15 * Math.pow(Math.abs(Math.sin(f * 7 + 2)), 5) + (s >= 0 ? 0.25 : 0.3 * ss(0.5, 0.05, q))); c.lerp(_e.set(K.sheen), 0.3 * (1 - ss(0, 0.12, Math.abs(q - 0.36)))); } });
  yield;
  PIECES.push({ g: hair.geo, key: 'hair', rule: 'hair', off: null });
  yield;
  // the copper band round his head, over the hair, and the ember at his brow
  const bnd = kit();
  yield;
  bnd.ar.push(P(ring(0.128, 0.011, 6, 30), K.copper, [0, 1.748, 0.004], [H - 0.16, 0, 0], [1.02, 1.12, 1], K.copper2));
  yield;
  bnd.gl.push(P(oct(0.022), lit(K.ember, 2.2), [0, 1.762, 0.146], [0, 0, 0], [1, 1.4, 0.6], lit(K.glow, 2)));
  yield;
  add(bnd, 'beard');
  yield;
  // coat tails as Rigel's (a man: no skirt; the user, 2026-12-05: "make it as Rigel have"): plates round the back and sides
  // from the belt to the knee, parted at the front so his trousers and boots show, teal deepening at the hem, a copper hem
  const ct = kit();
  yield;
  const plate = (w0, len, r0, flare, a, c1, c2) => { const g = sculpt(new THREE.PlaneGeometry(1, 1, 3, 10), (v, u) => { const k = 0.5 - u.y, w = w0 * (1 + 0.45 * k); v.set(u.x * w, -k * len, r0 + flare * k * k + 0.02 * k - 0.3 * (u.x * w) ** 2); return 0; }, (c, v, u) => tint(c, c1, c2, 0.5 - u.y)); g.rotateY(a); return g; };
  yield;
  for (let i = 0; i < 8; i++) { const a = PI * 0.36 + (i / 7) * PI * 1.28, len = 0.62 - Math.abs(i - 3.5) * 0.025; ct.cl2.push(plate(0.17, len, 0.155, 0.16, a, K.coat, K.coat2)); const r = 0.155 + 0.16 + 0.02 + 0.007, g = cyl(0.007, 0.007, 0.2, 4); g.rotateZ(H); g.rotateY(a); ct.ar.push(P(g, K.copper, [Math.sin(a) * r, -len + 0.012, Math.cos(a) * r], [0, 0, 0], [1, 1, 1], K.copper2)); }
  yield;
  add(ct, 'coat', new THREE.Vector3(0, 1.02, 0));
  yield;
  // the apron's end, hanging between the tails to mid-thigh: leather, scorched at the hem, a copper edge
  const ap = kit();
  yield;
  ap.cl2.push(plate(0.2, 0.3, 0.158, 0.05, 0, K.apron, K.apron2));
  yield;
  { const g = cyl(0.006, 0.006, 0.27, 4); g.rotateZ(H); ap.ar.push(P(g, K.copper, [0, -0.29, 0.158 + 0.05 + 0.02 + 0.004], [0, 0, 0], [1, 1, 1], K.copper2)); }
  yield;
  add(ap, 'apron', new THREE.Vector3(0, 1.0, 0));
  yield;
  // legs: charcoal trousers (as in Domeworlds), heavy dark boots with copper cuffs
  const SK = skeleton(body, { hip: 0.92, spine: 1.06, chest: 1.27, neck: 1.51, sx: 0.26, sy: 1.4, lx: 0.1 }), B = SK.B;
  yield;
  for (const [n, x] of [['L', -0.1], ['R', 0.1]]) {
    const p = kit();
    p.cl.push(sculpt(lathe([[0.001, 0.05], [0.08, 0], [0.081, -0.12], [0.064, -0.4], [0.056, -0.46], [0.001, -0.5]].sort((a, c) => a[1] - c[1]), 14), () => 0, (c, v) => tint(c, K.trousers, K.trousers2, 0.25 + 0.2 * Math.sin(v.y * 90))));
    p.cl.push(sculpt(lathe([[0.001, -0.4], [0.074, -0.41], [0.075, -0.5], [0.066, -0.62], [0.058, -0.82], [0.001, -0.83]].sort((a, c) => a[1] - c[1]), 14), () => 0, (c, v) => tint(c, K.boot, K.boot2, 0.3 + 0.3 * ss(-0.5, -0.8, v.y))));
    p.cl.push(sculpt(new THREE.SphereGeometry(1, 18, 12), (v, u) => { v.set(u.x * 0.056, -0.85 + Math.max(u.y, -0.55) * 0.058, 0.036 + u.z * (u.z > 0 ? 0.125 : 0.064)); return 0; }, (c, v, u) => tint(c, K.boot, K.boot2, 0.4 * ss(0.4, -0.5, u.y))));
    p.ar.push(P(ring(0.077, 0.014, 5, 18), K.copper, [0, -0.42, 0], [H, 0, 0], [1, 1, 1], K.copper2));
    add(p, 'leg' + n, new THREE.Vector3(x, 0.92, 0));
  }
  yield;
  // arms: teal sleeves, copper at the cuff, heavy leather gloves with deep cuffs
  for (const [n, s] of [['L', -1], ['R', 1]]) {
    const p = kit();
    p.cl.push(sculpt(lathe([[0.001, 0.05], [0.06, 0], [0.058, -0.12], [0.051, -0.26], [0.049, -0.3], [0.046, -0.42], [0.001, -0.44]].sort((a, c) => a[1] - c[1]), 14), () => 0, (c, v) => tint(c, K.coat, K.coat2, 0.3 + 0.25 * ss(-0.1, -0.4, v.y))));
    p.ar.push(P(ring(0.053, 0.012, 5, 18), K.copper, [0, -0.405, 0], [H, 0, 0], [1, 1, 1], K.copper2));
    p.cl2.push(sculpt(new THREE.CylinderGeometry(0.072, 0.05, 0.12, 16, 2, true), (v) => { v.y -= 0.47; return 0; }, (c, v, u) => tint(c, K.glove, K.glove2, 0.3 + 0.3 * (0.5 - u.y))));
    p.cl.push(sculpt(new THREE.SphereGeometry(1, 12, 10), (v, u) => { v.set(u.x * 0.038, -0.535 + u.y * 0.044, 0.008 + u.z * 0.026); return 0; }, (c) => c.set(K.glove)));
    for (const k of [-1, 0, 1]) p.cl.push(...taper([k * 0.017, -0.56, 0.012], [k * 0.018, -0.605, 0.03], 0.0105, 0.009, K.glove, null, 6));
    p.cl.push(...taper([0.028, -0.535, 0.018], [0.023, -0.568, 0.046], 0.01, 0.0088, K.glove, null, 6));
    add(p, 'arm' + n, new THREE.Vector3(s * 0.26, 1.4, 0));
  }
  yield;
  SK.bone('coat', B.hips, 0, 0.1, 0); SK.bone('apron', B.hips, 0, 0.08, 0.16);
  yield;
  const rules = { ...SK.rules, coat: (x, y) => { const w = ss(-0.04, -0.2, y); return [['hips', 1 - w], ['coat', w]]; }, apron: (x, y) => { const w = ss(-0.02, -0.12, y); return [['hips', 1 - w], ['apron', w]]; }, beard: () => [['head', 1]], hair: () => [['head', 1]] };
  yield;
  yield* skinBodySteps(group, body, B, PIECES, rules);
  yield;
  // what stays whole: the iron staff with its brazier and ember, the three sparks, his star, the ring
  const M = mats();
  yield;
  const staff = new THREE.Group(); staff.position.set(0, -0.07, 0.05); staff.rotation.set(0.05, 0, -0.08); B.handR.add(staff);
  yield;
  let ember = null;
  { const ir = [P(cyl(0.02, 0.025, 1.7, 8), K.iron, [0, 0.2, 0], [0, 0, 0], [1, 1, 1], K.iron2)];
    for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU; ir.push(P(box(0.012, 0.2, 0.012), K.iron, [Math.cos(a) * 0.068, 1.16, Math.sin(a) * 0.068], [Math.sin(a) * 0.12, 0, -Math.cos(a) * 0.12], [1, 1, 1], K.iron2)); }
    const cu = [P(ring(0.076, 0.012, 5, 18), K.copper, [0, 1.07, 0], [H, 0, 0], [1, 1, 1], K.copper2), P(ring(0.06, 0.011, 5, 18), K.copper, [0, 1.25, 0], [H, 0, 0], [1, 1, 1], K.copper2), P(ring(0.03, 0.01, 5, 14), K.copper, [0, 0.98, 0], [H, 0, 0], [1, 1, 1], K.copper2)];
    staff.add(new THREE.Mesh(fuseAll(ir), M.ar), new THREE.Mesh(fuseAll(cu), M.ar));
    ember = new THREE.Group(); ember.position.set(0, 1.15, 0); staff.add(ember);
    ember.add(new THREE.Mesh(fuseAll([P(oct(0.052), lit(K.glow2, 2.2), [0, 0, 0], [0, 0, 0], [1, 1.3, 1], lit(K.ember, 2)), P(oct(0.03), lit(0xffffff, 2.2), [0, 0.03, 0])]), M.gl), new THREE.Mesh(fuseAll([P(ball(0.15, 12, 8), lit(K.glow, 0.26), [0, 0.02, 0])]), M.soft)); }
  yield;
  const sparks = []; for (let i = 0; i < 3; i++) { const d = new THREE.Mesh(fuseAll([P(oct(0.03), lit(K.glow2, 2.2), [0, 0, 0], [0, 0, 0], [1, 1.5, 1], lit(K.glow, 2))]), M.gl); d.add(new THREE.Mesh(fuseAll([P(ball(0.075, 10, 8), lit(K.glow, 0.22), [0, 0, 0])]), M.soft)); body.add(d); sparks.push(d); }
  yield;
  const halo = new THREE.Group(); halo.position.set(0, 1.7 - 1.51, 0); B.head.add(halo); // (an empty mount: the game turns and swells a hero's halo; his sparks circle instead)
  yield;
  const crystal = new THREE.Mesh(fuseAll([P(oct(0.11), lit(K.glow, 2.4), [0, 0, 0], [0, 0, 0], [1, 1.6, 1])]), M.gl); crystal.position.set(0.45, 1.75, 0); group.add(crystal);
  yield;
  const fr = new THREE.Mesh(new THREE.RingGeometry(0.48, 0.6, 40).rotateX(-H), new THREE.MeshBasicMaterial({ color: new THREE.Color(K.glow).multiplyScalar(1.4), transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false })); fr.position.y = 0.04; group.add(fr);
  yield;
  const HR = { group, phase: 0, fall: 0, parts: { body, legL: B.legL, legR: B.legR, armL: B.armL, armR: B.armR, crystal, halo, ring: fr, staff, fore: new Map([[B.armL, B.foreL], [B.armR, B.foreR]]), bones: B } };
  yield;
  // a heavy, steady stride: the coat tails stream back, the apron's end swings, the ember breathes, the sparks circle him
  HR.parts.anim = (t, run, dt, dead) => {
    const ph = HR.phase, c = Math.cos(ph), up = dead ? 0 : 1;
    if (!dead) { B.legL.rotation.x *= 0.78; B.legR.rotation.x *= 0.78; }
    // a knee bends while its leg swings forward through the air (its rotation.x falling: cos(phase) < 0 for the left leg), near straight while the foot is down
    const kL = up * (run * (0.12 + 0.9 * Math.max(0, -c)) + 0.05), kR = up * (run * (0.12 + 0.9 * Math.max(0, c)) + 0.05);
    B.shinL.rotation.x = kL; B.shinR.rotation.x = kR; B.footL.rotation.x = -kL * 0.5 - B.legL.rotation.x * 0.35; B.footR.rotation.x = -kR * 0.5 - B.legR.rotation.x * 0.35;
    B.hips.rotation.set(0, Math.sin(ph) * 0.07 * run, Math.sin(ph) * 0.04 * run);
    B.chest.rotation.set(0.02 * up + Math.sin(t * 1.5) * 0.016 * up, -Math.sin(ph) * 0.09 * run, 0);
    B.head.rotation.set(0, Math.sin(t * 0.6) * 0.07 * (1 - run) * up, 0);
    B.foreL.rotation.x = -(0.18 + 0.45 * run) * up; B.foreR.rotation.x = -(0.18 + 0.45 * run) * up;
    B.coat.rotation.x = up * (run * 0.28 + Math.sin(t * 2.6) * 0.025);
    B.apron.rotation.x = -up * run * (0.12 + 0.22 * Math.abs(Math.sin(ph))); // (forward, over the leg that swings through)
    for (let i = 0; i < 3; i++) { const a = t * 1.9 + (i / 3) * TAU; sparks[i].position.set(Math.cos(a) * 0.5, 1.2 + Math.sin(t * 2.6 + i) * 0.15, Math.sin(a) * 0.5); }
    if (ember) { const k = 1 + 0.12 * Math.sin(t * 9) + 0.06 * Math.sin(t * 23); ember.scale.set(k, k * (1 + 0.08 * Math.sin(t * 13)), k); }
    if (staff.parent) staff.rotation.x = -(B.armR.rotation.x + B.foreR.rotation.x) * 0.85 + 0.05;
  };
  yield;
  return HR;
}
export { K as COLOURS }; // (its colour table: a costume recolours it while a look is built, render.js dressSteps; 2026-12-06)
