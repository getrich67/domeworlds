// COPIED from Sealwatch src/oru.js by tools/port-sw.mjs: do not edit here (edit Sealwatch's, or the patch in port-sw.mjs).
// Oru, the Ancient Builder, made the new way (2026-12-05; the user: "Yes, do Oru"). As in Domeworlds (whose copy in
// dw/heroes.js stays): a giant of obsidian who built the old domes, a gem of a body, a square head turned to a corner with
// a slit of violet light for eyes and a crown of three gold spikes, boulders of stone at the shoulders, violet crystals
// grown from his back and one at his heart, a gold belt, gold fists and gold boots, a halo of six sides. Now sculpted: every
// piece cut in facets of black glass, each face catching the light its own way; veins of violet light run from the heart
// crystal over his chest; two eyes glow softly in the slit; and bones: he is stone, so each piece
// rides one bone whole (a golem, not cloth), joined at the shoulders, elbows and knees by balls of violet light.
import * as THREE from 'three';
import { skinPalette } from './skinpal.js';
import { P, taper, box, cyl, cone, ball, ring, lathe, lit, oct } from './skinart.js';
import { ss, knot, tint, sculpt, noise } from './skinsculpt.js';
import { mats, kit, fuseAll, stroke, tube, trunk, skinBodySteps, skeleton, runSteps } from './skinherokit.js';

const PI = Math.PI, H = PI / 2, TAU = 2 * PI;
const _e = new THREE.Color();
const K0 = { obs: 0x2e2840, obs2: 0x15121e, sheen: 0x6a5c90, stone: 0x6b6178, stone2: 0x463e52, stone3: 0x9088a4, gold: 0xe0b85c, gold2: 0x8a6428, glow: 0xb48cff, glow2: 0xeee4ff, gglow: 0xffd27a };
let K = K0;
// a Domeworlds costume's colours: which of hers (or his) each palette key stands for (port-sw.mjs, from makeOru)
const ROLE = {'obs': 'obs', 'stone': 'stone', 'gold': 'gold', 'glow': 'glow', 'gglow': 'gglow'};

// a piece cut in facets: flat faces (each its own normal), not smoothed
const flat = (g) => { const f = g.index ? g.toNonIndexed() : g; if (f.attributes.normal) f.deleteAttribute('normal'); f.computeVertexNormals(); return f; };
// a colour for each face: from c1 toward c2 by a hash of the face, darker underneath, a sheen on the faces turned up
const facets = (g, c1, c2, sheen, amt = 1) => {
  const p = g.attributes.position, n = g.attributes.normal, col = g.attributes.color, a = new THREE.Color(), b = new THREE.Color(c2), s = new THREE.Color(sheen);
  for (let i = 0; i + 2 < p.count; i += 3) {
    const ny = (n.getY(i) + n.getY(i + 1) + n.getY(i + 2)) / 3, cx = p.getX(i) + p.getX(i + 1) + p.getX(i + 2), cy = p.getY(i) + p.getY(i + 1) + p.getY(i + 2), cz = p.getZ(i) + p.getZ(i + 1) + p.getZ(i + 2);
    const h = Math.abs(Math.sin(cx * 127.1 + cy * 311.7 + cz * 74.7) * 43758.5453) % 1;
    a.set(c1).lerp(b, amt * (0.15 + 0.55 * h + 0.3 * Math.max(0, -ny))); a.lerp(s, 0.4 * Math.max(0, ny) * (0.5 + 0.5 * h));
    for (let k = 0; k < 3; k++) col.setXYZ(i + k, a.r, a.g, a.b);
  }
  col.needsUpdate = true; return g;
};
const obsidian = (g) => facets(flat(g), K.obs, K.obs2, K.sheen);
// a limb piece: a lathe of few sides, chiselled
const chisel = (pts, seg, rot = 0) => { const g = sculpt(lathe([...pts].sort((a, c) => a[1] - c[1]), seg), (v, u) => { const r = Math.hypot(v.x, v.z); if (r > 0.01) { const k = 1 + 0.06 * (noise(v.x * 9, v.y * 9, v.z * 9) - 0.5); v.x *= k; v.z *= k; } return 0; }, (c) => c.set(K.obs)); g.rotateY(rot); return obsidian(g); };
// a crystal: a six-sided prism with a pointed tip, white-violet at the tip
const shard = (len, r) => flat(sculpt(new THREE.CylinderGeometry(1, 1, 1, 6, 4), (v, u) => { const t = u.y + 0.5, w = t < 0.7 ? 1 - 0.12 * t : (1 - 0.12 * 0.7) * (1 - (t - 0.7) / 0.3); v.set(u.x * r * w, t * len, u.z * r * w); return 0; }, (c, v, u) => { const t = u.y + 0.5; c.copy(lit(K.glow, 1.25)).lerp(_e.copy(lit(K.glow2, 2.1)), ss(0.25, 0.98, t)); }));

export function oru(...a) { return runSteps(oruSteps(...a)); } // (built at once; oruSteps builds the same in small steps)
export function* oruSteps(cos = null) {
  K = skinPalette(K0, cos, ROLE);
  const group = new THREE.Group(), body = new THREE.Group(); group.add(body);
  yield;
  const PIECES = [], add = (kt, rule, off = null) => { for (const k in kt) for (const g of kt[k]) PIECES.push({ g, key: k, rule, off }); };
  yield;
  // the body: a gem of obsidian, broad at the breast and narrow at the waist, in facets
  const gemShape = (v, u) => { const wf = 1 + 0.08 * ss(-0.2, 0.6, u.y) - 0.16 * ss(-0.1, -1, u.y), j = 1 + 0.07 * (noise(u.x * 3.1 + 4, u.y * 3.1, u.z * 3.1) - 0.5); v.set(u.x * 0.4 * wf * j, 1.15 + u.y * 0.44 * j, u.z * 0.32 * wf * j); return 0; };
  yield;
  const gem = obsidian(sculpt(new THREE.IcosahedronGeometry(1, 2), gemShape, (c) => c.set(K.obs)));
  yield;
  const ch = kit(); ch.sk.push(gem); /* (the gem in the less glossy surface: as polished metal its flat top shone like a hole, 2026-12-05) */
  yield;
  // (a point on the gem's faces, by a ray from its centre: the veins and the heart sit on the facets, not above them)
  const hitMesh = new THREE.Mesh(gem.clone(), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })), rc = new THREE.Raycaster(), C0 = new THREE.Vector3(0, 1.15, 0);
  yield;
  const onGem = (d, out = 0.004) => { rc.set(C0, d.clone().normalize()); const h = rc.intersectObject(hitMesh)[0]; return h ? h.point.addScaledVector(d.clone().normalize(), out) : C0.clone().addScaledVector(d, 0.35); };
  yield;
  // the heart: a violet crystal set in the breast, and veins of violet light running out from it
  ch.gl.push(flat(P(oct(0.12), lit(K.glow, 0.95), [0, 1.2, 0.315], [0, 0, 0], [1, 1.3, 0.6], lit(K.glow2, 1.35))));
  yield;
  yield;
  { let seed = 3; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    for (const [ang, len] of [[0.5, 6], [2.6, 6], [-0.6, 5], [-2.5, 5], [-1.57, 4], [1.2, 4]]) {
      let a = ang, prev = onGem(new THREE.Vector3(Math.cos(a) * 0.32, 0.12 + Math.sin(a) * 0.32, 1));
      for (let i = 1; i <= len; i++) { a += (rnd() - 0.5) * 0.7; const rr = 0.32 + i * 0.16, d = new THREE.Vector3(Math.cos(a) * rr, 0.12 + Math.sin(a) * rr * 0.9, 1 - i * 0.07), q = onGem(d); ch.gl.push(stroke(prev, q, 0.0032 * (1 - i / (len + 2)) + 0.0016, lit(K.glow, 1.35 - i * 0.1))); prev = q; }
    } }
  yield;
  // crystals grown from his back: three tall violet shards leaning out, small ones round their feet, a soft light round each
  for (const [x, y, z, rz, s] of [[-0.2, 1.27, -0.24, 0.35, 1], [0.05, 1.33, -0.28, -0.1, 1.3], [0.24, 1.25, -0.2, -0.4, 0.9]]) {
    const g = shard(0.6 * s, 0.075 * s); g.rotateX(-0.32); g.rotateZ(rz); g.translate(x, y, z); ch.gl.push(g);
    for (const [dx, dl, dz] of [[0.07, 0.4, 0.5], [-0.06, 0.32, -0.4]]) { const m = shard(0.6 * s * dl, 0.04 * s); m.rotateX(-0.5); m.rotateZ(rz + dz); m.translate(x + dx * s, y - 0.02, z + 0.02); ch.gl.push(m); }
    ch.soft.push(P(ball(0.07 * s, 10, 8), lit(K.glow, 0.13), [x - Math.sin(rz) * 0.3 * s, y + 0.3 * s, z - 0.1 * s], [0, 0, 0], [1, 2.2, 1]));
  }
  yield;
  // the gold belt round the waist, riveted, a buckle of gold with a violet stone
  ch.ar.push(P(ring(0.335, 0.034, 6, 36), K.gold, [0, 0.95, 0.005], [H, 0, 0], [1, 1, 0.82], K.gold2));
  yield;
  for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; ch.ar.push(P(ball(0.012, 6, 4), K.gold, [Math.sin(a) * 0.37, 0.95, Math.cos(a) * 0.37 * 0.82])); }
  yield;
  ch.ar.push(flat(P(new THREE.CylinderGeometry(0.06, 0.06, 0.03, 6), K.gold, [0, 0.95, 0.3], [H, 0, 0], [1, 1, 1], K.gold2)));
  yield;
  ch.gl.push(P(oct(0.026), lit(K.glow2, 1.9), [0, 0.95, 0.318], [0, 0, 0], [1, 1.2, 0.6], lit(K.glow, 2)));
  yield;
  // boulders of stone on the shoulders, rough cut
  const pd = kit();
  yield;
  for (const s of [1, -1]) pd.cl.push(facets(flat(sculpt(new THREE.DodecahedronGeometry(1, 1), (v, u) => { const j = 1 + 0.16 * (noise(u.x * 2.1 + s * 5, u.y * 2.1, u.z * 2.1) - 0.5); v.set(s * 0.43 + u.x * 0.165 * j, 1.46 + u.y * 0.15 * j, u.z * 0.16 * j); return 0; }, (c) => c.set(K.stone))), K.stone, K.stone2, K.stone3));
  yield;
  add(ch, 'chest'); add(pd, 'chest');
  yield;
  // the head: a square block of obsidian turned to a corner, a little narrower at the crown; the slit of violet light
  // across its front at the eyes with two eyes glowing softly in it (no ledge above: it read as a black brow, the user, 2026-12-05); three gold spikes on top
  const hd = kit(), HC = 1.78, toHead = (g) => g.rotateY(PI / 4).translate(0, HC, 0);
  yield;
  hd.ar.push(obsidian(toHead(sculpt(new THREE.BoxGeometry(0.28, 0.3, 0.28, 2, 3, 2), (v, u) => { const k = 1 - 0.07 * ss(-0.15, 0.15, u.y) + 0.02 * (noise(u.x * 8, u.y * 8, u.z * 8) - 0.5); v.set(u.x * k, u.y, u.z * k); return 0; }, (c) => c.set(K.obs)))));
  yield;
  hd.ar.push(obsidian(toHead(sculpt(new THREE.CylinderGeometry(0.11, 0.13, 0.08, 6), () => 0, (c) => c.set(K.obs)).translate(0, -0.17, 0))));
  yield;
  // (the slit and eyes are built on the box's two front faces (+z and -x before the turn), then turned with it)
  const onFace = (g, f, along, y, out) => { if (f) { g.translate(-0.14 + along, y, 0.14 + out); } else { g.rotateY(-H); g.translate(-0.14 - out, y, 0.14 - along); } return toHead(g); };
  yield;
  for (const f of [1, 0]) {
    hd.gl.push(onFace(sculpt(new THREE.PlaneGeometry(0.135, 0.045, 8, 2), () => 0, (c, v) => { const d = Math.abs(v.x + 0.0675 - 0.075); c.copy(lit(K.glow, 0.85)).lerp(_e.copy(lit(K.glow, 1.5)), 1 - ss(0.0, 0.05, d)); }), f, 0.0675, 0.02, 0.003));
    hd.gl.push(onFace(sculpt(new THREE.SphereGeometry(1, 14, 8), (v, u) => { v.set(u.x * 0.024, u.y * 0.011, u.z * 0.004); return 0; }, (c, v, u) => { const r = Math.hypot(u.x, u.y * 1.6); c.copy(lit(0xffffff, 2.0)).lerp(_e.copy(lit(K.glow2, 1.8)), ss(0.2, 0.6, r)).lerp(_e.copy(lit(K.glow, 1.5)), ss(0.6, 1, r)); }), f, 0.075, 0.02, 0.006));
    hd.soft.push(onFace(sculpt(new THREE.SphereGeometry(1, 14, 8), (v, u) => { v.set(u.x * 0.045, u.y * 0.026, u.z * 0.004); return 0; }, (c, v, u) => c.copy(lit(K.glow, 0.45)).multiplyScalar(Math.pow(Math.max(0, 1 - Math.hypot(u.x, u.y)), 1.6))), f, 0.075, 0.02, 0.009));
  }
  yield;
  for (const [x, h] of [[-0.1, 0.17], [0, 0.22], [0.1, 0.17]]) hd.ar.push(flat(P(cone(0.042, h, 4), K.gold2, [x, HC + 0.15 + h / 2 - 0.01, 0], [0, PI / 4, 0], [1, 1, 1], K.gold)));
  yield;
  add(hd, 'head');
  yield;
  // the skeleton: a giant's, hips at 0.8 and the neck at 1.6, shoulders wide
  const SK = skeleton(body, { hip: 0.8, spine: 0.98, chest: 1.2, neck: 1.6, sx: 0.45, sy: 1.38, lx: 0.17 }), B = SK.B;
  yield;
  // arms: obsidian, upper arm and forearm, a ball of violet light at the shoulder and the elbow, gold fists with a cuff
  for (const [n, s] of [['L', -1], ['R', 1]]) {
    const p = kit();
    p.ar.push(chisel([[0.001, 0.03], [0.08, 0.01], [0.106, -0.05], [0.1, -0.2], [0.084, -0.245], [0.001, -0.255]], 7, s * 0.2));
    p.ar.push(chisel([[0.001, -0.3], [0.084, -0.31], [0.1, -0.36], [0.094, -0.455], [0.08, -0.485], [0.001, -0.495]], 7, s * 0.5));
    p.gl.push(P(ball(0.056, 12, 8), lit(K.glow, 1.25), [0, -0.278, 0], [0, 0, 0], [1, 1, 1], lit(K.glow, 1.45)));
    p.soft.push(P(ball(0.08, 10, 8), lit(K.glow, 0.14), [0, -0.278, 0]));
    p.gl.push(P(ball(0.07, 12, 8), lit(K.glow, 1.2), [0, 0.0, 0]));
    p.ar.push(P(ring(0.098, 0.016, 5, 7), K.gold, [0, -0.47, 0], [H, 0, 0], [1, 1, 1], K.gold2));
    p.ar.push(sculpt(new THREE.SphereGeometry(1, 12, 9), (v, u) => { const kn = u.z > 0.25 && u.y > -0.2 ? 0.014 * Math.abs(Math.sin(u.x * 7)) : 0; v.set(u.x * 0.1, -0.565 + u.y * 0.11, 0.012 + u.z * (0.1 + kn) - (u.z > 0.6 ? 0.02 : 0)); return 0; }, (c, v, u) => tint(c, K.gold, K.gold2, 0.2 + 0.45 * ss(0.4, -0.8, u.y))));
    add(p, 'arm' + n, new THREE.Vector3(s * 0.45, 1.38, 0));
  }
  yield;
  // legs: obsidian thigh and shin, a ball of violet light at the knee, gold boots
  for (const [n, x] of [['L', -0.17], ['R', 0.17]]) {
    const p = kit();
    p.ar.push(chisel([[0.001, 0.05], [0.1, 0.03], [0.135, -0.03], [0.126, -0.29], [0.1, -0.345], [0.001, -0.355]], 8, x * 3));
    p.ar.push(chisel([[0.001, -0.415], [0.1, -0.425], [0.124, -0.47], [0.11, -0.6], [0.092, -0.64], [0.001, -0.65]], 8, x * 5));
    p.gl.push(P(ball(0.07, 12, 8), lit(K.glow, 1.25), [0, -0.384, 0.005], [0, 0, 0], [1, 1, 1], lit(K.glow, 1.45)));
    p.soft.push(P(ball(0.095, 10, 8), lit(K.glow, 0.14), [0, -0.384, 0.01]));
    p.ar.push(P(ring(0.1, 0.017, 5, 8), K.gold, [0, -0.645, 0], [H, 0, 0], [1, 1, 1], K.gold2));
    p.ar.push(facets(flat(sculpt(new THREE.BoxGeometry(1, 1, 1, 2, 2, 3), (v, u) => { const front = ss(0.1, 0.5, u.z), top = u.y + 0.5; v.set(u.x * (0.22 - 0.03 * front), -0.8 + top * (0.14 - 0.06 * front * top), 0.05 + u.z * 0.32); return 0; }, (c) => c.set(K.gold))), K.gold, K.gold2, 0xfff0c0, 0.7));
    add(p, 'leg' + n, new THREE.Vector3(x, 0.8, 0));
  }
  yield;
  const rules = { ...SK.rules, chest: () => [['chest', 1]], head: () => [['head', 1]] };
  yield;
  yield* skinBodySteps(group, body, B, PIECES, rules);
  yield;
  // what stays whole: the heart's soft light (it beats), the halo of six sides, his star, the ring
  const M = mats();
  yield;
  const heartGlow = new THREE.Mesh(fuseAll([P(ball(0.105, 12, 10), lit(K.glow, 0.2), [0, 0, 0], [0, 0, 0], [1, 1.3, 0.5])]), M.soft); heartGlow.position.set(0, 1.2 - 1.2, 0.33); B.chest.add(heartGlow);
  yield;
  const halo = new THREE.Mesh(fuseAll([P(new THREE.TorusGeometry(0.24, 0.014, 6, 6), lit(K.gglow, 2.2), [0, 0, 0])]), M.gl); halo.position.set(0, 2.15 - 1.6, 0); halo.rotation.x = H; B.head.add(halo);
  yield;
  const crystal = new THREE.Mesh(fuseAll([P(oct(0.13), lit(K.glow, 2.4), [0, 0, 0], [0, 0, 0], [1, 1.8, 1])]), M.gl); crystal.position.set(0.5, 1.8, 0); group.add(crystal);
  yield;
  const fr = new THREE.Mesh(new THREE.RingGeometry(0.48, 0.6, 40).rotateX(-H), new THREE.MeshBasicMaterial({ color: new THREE.Color(K.glow).multiplyScalar(1.4), transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false })); fr.position.y = 0.04; group.add(fr);
  yield;
  const HR = { group, phase: 0, fall: 0, parts: { body, legL: B.legL, legR: B.legR, armL: B.armL, armR: B.armR, crystal, halo, ring: fr, fore: new Map([[B.armL, B.foreL], [B.armR, B.foreR]]), bones: B } };
  yield;
  // a giant's heavy tread: a short swing, knees that bend under the weight, the hips rolling; the heart beats, the halo turns
  HR.parts.anim = (t, run, dt, dead) => {
    const ph = HR.phase, c = Math.cos(ph), up = dead ? 0 : 1;
    if (!dead) { B.legL.rotation.x *= 0.72; B.legR.rotation.x *= 0.72; }
    // a knee bends while its leg swings forward through the air (its rotation.x falling: cos(phase) < 0 for the left leg), near straight while the foot is down
    const kL = up * (run * (0.12 + 0.85 * Math.max(0, -c)) + 0.06), kR = up * (run * (0.12 + 0.85 * Math.max(0, c)) + 0.06);
    B.shinL.rotation.x = kL; B.shinR.rotation.x = kR; B.footL.rotation.x = -kL * 0.5 - B.legL.rotation.x * 0.35; B.footR.rotation.x = -kR * 0.5 - B.legR.rotation.x * 0.35;
    B.hips.rotation.set(0, Math.sin(ph) * 0.05 * run, Math.sin(ph) * 0.06 * run);
    B.chest.rotation.set(0.03 * up + Math.sin(t * 1.2) * 0.012 * up, -Math.sin(ph) * 0.08 * run, 0);
    B.head.rotation.set(0, Math.sin(t * 0.5) * 0.08 * (1 - run) * up, 0);
    B.foreL.rotation.x = -(0.25 + 0.45 * run) * up; B.foreR.rotation.x = -(0.25 + 0.45 * run) * up;
    halo.rotation.z = t * 0.4;
    heartGlow.scale.setScalar(1 + 0.14 * Math.sin(t * 2.4) * up);
  };
  yield;
  return HR;
}
export { K as COLOURS }; // (its colour table: a costume recolours it while a look is built, render.js dressSteps; 2026-12-06)
