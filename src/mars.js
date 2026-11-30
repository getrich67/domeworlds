// Mars: the Mantid hive and its red world, built from primitives like everything else in the game
// (no model or texture files). Enemies are merged, vertex-coloured meshes drawn as instanced hordes
// (they face +Z); the three Mantid bosses share one body with their own armour and colours.
import * as THREE from 'three';
import { part, mergeParts, glow, rand, TAU, clamp } from './util.js';
import { outline, lathe, flyAway, piece, pbr } from './ships.js';

const G = {
  sphere: (r = 1, w = 12, h = 8) => new THREE.SphereGeometry(r, w, h),
  cap: (r, l, cs = 3, rs = 6) => new THREE.CapsuleGeometry(r, l, cs, rs),
  cone: (r, h, s = 6) => new THREE.ConeGeometry(r, h, s),
  box: (x, y, z) => new THREE.BoxGeometry(x, y, z),
  cyl: (rt, rb, h, s = 8) => new THREE.CylinderGeometry(rt, rb, h, s),
  torus: (r, t, rs = 6, ts = 24) => new THREE.TorusGeometry(r, t, rs, ts),
  oct: (r) => new THREE.OctahedronGeometry(r, 0),
  dode: (r, d = 0) => new THREE.DodecahedronGeometry(r, d),
};
const V = (a) => new THREE.Vector3(...a);
const UP = new THREE.Vector3(0, 1, 0);

// a limb from a to b: a capsule (or a tapered rod) turned to point along the bone
function limb(a, b, r, color, rod = false) {
  const A = V(a), B = V(b), d = B.clone().sub(A), L = d.length();
  const e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, d.normalize()));
  const geo = rod ? G.cyl(r * 0.7, r, L, 6) : G.cap(r, Math.max(0.01, L - 2 * r), 2, 6);
  return part(geo, color, A.add(B).multiplyScalar(0.5).toArray(), [e.x, e.y, e.z]);
}
// a two-bone leg: hip → knee → foot
const leg = (hip, knee, foot, r, c1, c2) => [limb(hip, knee, r, c1), limb(knee, foot, r * 0.75, c2, true)];
const mirror = (fn) => [...fn(1), ...fn(-1)];

// the abdomen: a ridged pod, turned so it runs back along -z
function abdomenGeo(len = 1, seg = 14) {
  const pts = [[0, 0], [0.12, 0.03], [0.2, 0.1], [0.245, 0.2], [0.232, 0.235], [0.255, 0.29], [0.262, 0.4], [0.248, 0.43], [0.258, 0.5], [0.245, 0.6], [0.232, 0.63], [0.205, 0.74], [0.14, 0.87], [0.05, 0.95], [0, 0.97]];
  return lathe(pts.map(([r, y]) => [r, y * len]), seg).rotateX(-Math.PI / 2);
}

// ---------------------------------------------------------------------------
// The Mantid body plan, about 1.5 tall at scale 1: a ridged abdomen, a long neck (the prothorax),
// a wide triangular head with two great eyes (the accent glow), and folded raptor arms.
function mantidBody(o) {
  const { chitin, dark, belly, wing } = o;
  const raised = o.raised ? 1 : 0;
  const parts = [
    part(abdomenGeo(1.05), chitin, [0, 0.62, -0.1], [0.22, 0, 0], [1, 0.82, 1]),
    part(G.sphere(0.13, 10, 8), dark, [0, 0.64, -0.02], [0, 0, 0], [1, 0.9, 1.3]),
    limb([0, 0.66, 0.04], [0, 1.1 + raised * 0.08, 0.24], 0.07, chitin),
    part(G.sphere(0.15, 12, 8), chitin, [0, 1.2 + raised * 0.08, 0.3], [0, 0, 0], [1.5, 0.9, 0.75]),
    part(G.cone(0.05, 0.15, 5), dark, [0, 1.08 + raised * 0.08, 0.35], [Math.PI, 0, 0]),
    ...mirror((s) => [limb([s * 0.05, 1.3 + raised * 0.08, 0.32], [s * 0.24, 1.62, 0.1], 0.012, dark), limb([s * 0.24, 1.62, 0.1], [s * 0.4, 1.74, -0.12], 0.01, dark)]),
    ...mirror((s) => leg([s * 0.1, 0.62, 0.02], [s * 0.4, 0.74, 0.14], [s * 0.58, 0.0, 0.28], 0.035, dark, chitin)),
    ...mirror((s) => leg([s * 0.1, 0.6, -0.1], [s * 0.45, 0.76, -0.32], [s * 0.64, 0.0, -0.58], 0.035, dark, chitin)),
    // raptor arms: femur forward and down, the bladed tibia folded back up
    ...mirror((s) => [
      limb([s * 0.08, 1.0 + raised * 0.06, 0.16], [s * 0.12, 0.9 + raised * 0.3, 0.44], 0.045, chitin),
      limb([s * 0.12, 0.9 + raised * 0.3, 0.44], [s * 0.1, 1.12 + raised * 0.36, 0.28 + raised * 0.1], 0.032, belly, true),
      part(G.cone(0.02, 0.07, 4), belly, [s * 0.12, 0.88 + raised * 0.3, 0.38], [-2.4, 0, 0]),
      part(G.cone(0.02, 0.07, 4), belly, [s * 0.11, 0.94 + raised * 0.3, 0.3], [-2.4, 0, 0]),
    ]),
  ];
  if (wing) parts.push(part(G.sphere(0.2, 10, 6), wing, [0, 0.76, -0.46], [0.22, 0, 0], [1, 0.18, 2.4]));
  if (belly) parts.push(part(G.sphere(0.2, 10, 6), belly, [0, 0.55, -0.4], [0.22, 0, 0], [0.9, 0.5, 2.0]));
  const y = raised * 0.08;
  const glowParts = [
    part(G.sphere(0.072, 8, 6), glow(o.eye, 2.6), [-0.18, 1.25 + y, 0.3], [0, 0, 0], [1, 1.25, 1]),
    part(G.sphere(0.072, 8, 6), glow(o.eye, 2.6), [0.18, 1.25 + y, 0.3], [0, 0, 0], [1, 1.25, 1]),
  ];
  return { parts, glowParts };
}

// Hive Worker: the common Mantid, olive chitin, eyes of pale green fire
export function mantlingGeo() {
  const b = mantidBody({ chitin: 0x6f9a3a, dark: 0x34481c, belly: 0xc8d878, wing: 0x9cb860, eye: 0xd0ff5a });
  return { body: mergeParts(b.parts), glow: mergeParts(b.glowParts) };
}

// Mantid Stalker: a hunter in red-dust camouflage, arms raised to strike
export function stalkerGeo() {
  const b = mantidBody({ chitin: 0xb0643a, dark: 0x4a2414, belly: 0xe8b67a, wing: 0xc98a52, eye: 0x9dff6a, raised: true });
  b.parts.push(...mirror((s) => [part(G.cone(0.05, 0.22, 4), 0x4a2414, [s * 0.12, 0.98, -0.26], [-1.0, 0, s * 0.5])]));
  b.glowParts.push(part(G.sphere(0.05, 6, 5), glow(0x9dff6a, 2.2), [0, 0.86, -0.62]));
  return { body: mergeParts(b.parts), glow: mergeParts(b.glowParts) };
}

// Magma Burrower: a low armoured digger of basalt plates, lava showing between them
export function burrowerGeo() {
  const plate = 0x3a2622, dark = 0x1e1210, claw = 0x6a4a3a;
  const half = (r) => new THREE.SphereGeometry(r, 14, 8, 0, TAU, 0, Math.PI / 2);
  const body = mergeParts([
    part(half(0.42), plate, [0, 0.12, -0.46], [0, 0, 0], [1, 0.95, 1.1]),
    part(half(0.47), plate, [0, 0.14, -0.04], [0, 0, 0], [1.05, 1.05, 1]),
    part(half(0.38), plate, [0, 0.12, 0.34], [0, 0, 0], [1, 0.95, 0.95]),
    part(G.sphere(0.2, 10, 8), dark, [0, 0.24, 0.6], [0, 0, 0], [1.2, 0.8, 1]),
    ...mirror((s) => [
      part(G.cone(0.09, 0.42, 4), claw, [s * 0.22, 0.2, 0.78], [Math.PI / 2 + 0.3, 0, s * 0.3], [1, 1, 0.45]),
      ...[-0.3, 0.05, 0.38].map((z) => limb([s * 0.3, 0.2, z], [s * 0.6, 0.02, z + 0.1], 0.04, dark, true)),
    ]),
    ...[-0.46, -0.04, 0.34].map((z, i) => part(G.cone(0.07, 0.24, 4), dark, [0, 0.5 + (i === 1 ? 0.06 : 0), z], [-0.3, 0, 0])),
  ]);
  const glowGeo = mergeParts([
    part(G.torus(0.42, 0.028, 4, 22), glow(0xff6a1a, 2.4), [0, 0.18, -0.24], [Math.PI / 2 + 0.15, 0, 0], [1, 1.1, 1]),
    part(G.torus(0.4, 0.028, 4, 22), glow(0xff6a1a, 2.4), [0, 0.18, 0.16], [Math.PI / 2 - 0.15, 0, 0]),
    part(G.sphere(0.05, 6, 5), glow(0xffc04a, 3), [-0.1, 0.3, 0.76]),
    part(G.sphere(0.05, 6, 5), glow(0xffc04a, 3), [0.1, 0.3, 0.76]),
  ]);
  return { body, glow: glowGeo };
}

// Hive Wing: a flying Mantid on four amber wings, slim abdomen trailing
export function hivewingGeo() {
  const chitin = 0x5f8a3a, dark = 0x2a3c18, wing = 0xe0e6a8;
  const y = 1.25;
  const body = mergeParts([
    part(abdomenGeo(0.9, 10), chitin, [0, y, -0.06], [0.08, 0, 0], [0.7, 0.62, 1]),
    part(G.sphere(0.12, 10, 8), dark, [0, y, 0.02], [0, 0, 0], [1, 0.9, 1.2]),
    part(G.sphere(0.14, 10, 8), chitin, [0, y + 0.06, 0.22], [0, 0, 0], [1.4, 0.85, 0.8]),
    ...mirror((s) => [
      part(G.box(0.62, 0.012, 0.2), wing, [s * 0.36, y + 0.08, 0.02], [0, s * 0.25, s * 0.18]),
      part(G.box(0.55, 0.012, 0.17), wing, [s * 0.32, y + 0.06, -0.16], [0, -s * 0.2, s * 0.12]),
      limb([s * 0.06, y - 0.06, 0.06], [s * 0.16, y - 0.42, 0.14], 0.02, dark, true),
      limb([s * 0.06, y - 0.06, -0.06], [s * 0.18, y - 0.44, -0.2], 0.02, dark, true),
      limb([s * 0.06, y - 0.02, 0.16], [s * 0.1, y - 0.14, 0.4], 0.03, chitin),
    ]),
  ]);
  const glowGeo = mergeParts([
    part(G.sphere(0.06, 8, 6), glow(0xd0ff5a, 2.6), [-0.15, y + 0.1, 0.24], [0, 0, 0], [1, 1.2, 1]),
    part(G.sphere(0.06, 8, 6), glow(0xd0ff5a, 2.6), [0.15, y + 0.1, 0.24], [0, 0, 0], [1, 1.2, 1]),
    part(G.sphere(0.06, 6, 5), glow(0xb8ff6a, 1.8), [0, y - 0.02, -0.86]),
  ]);
  return { body, glow: glowGeo };
}

// Magma Vent: a hive chimney grown over a crack in the volcano, its throat full of lava
export function ventGeo() {
  const rock = 0x2e1c18, rib = 0x5a3a26, crust = 0x1a0f0c;
  const cone = lathe([[1.55, 0], [1.45, 0.4], [1.15, 1.1], [0.85, 1.8], [0.72, 2.25], [0.78, 2.4], [0.6, 2.42], [0.5, 2.1]], 16);
  const body = mergeParts([
    part(cone, rock, [0, 0, 0]),
    ...Array.from({ length: 7 }, (_, i) => {
      const a = (i / 7) * TAU;
      return part(G.cone(0.2, 2.3, 4), rib, [Math.cos(a) * 1.0, 1.0, Math.sin(a) * 1.0], [Math.sin(a) * 0.38, 0, -Math.cos(a) * 0.38]);
    }),
    ...Array.from({ length: 6 }, (_, i) => part(G.dode(0.35), crust, [Math.cos(i * 1.1) * 1.6, 0.15, Math.sin(i * 1.1) * 1.6])),
  ]);
  const glowGeo = mergeParts([
    part(new THREE.CircleGeometry(0.58, 18).rotateX(-Math.PI / 2), glow(0xff7a1a, 2.6), [0, 2.3, 0]),
    part(G.sphere(0.3, 10, 6), glow(0xffc04a, 3), [0, 2.32, 0], [0, 0, 0], [1, 0.4, 1]),
    ...Array.from({ length: 5 }, (_, i) => {
      const a = (i / 5) * TAU + 0.3;
      return part(G.box(0.06, 1.3, 0.05), glow(0xff5a1a, 2.2), [Math.cos(a) * 1.08, 1.05, Math.sin(a) * 1.08], [Math.sin(a) * 0.36, 0, -Math.cos(a) * 0.36]);
    }),
  ]);
  return { body, glow: glowGeo };
}

// ---------------------------------------------------------------------------
// The three Mantid bosses share one body: the Praetor (jade, bronze armour, great scythes),
// the Seer (pearl and violet, floating on spread wings under a crystal crown) and the Hive Queen
// (huge, dark, an abdomen heavy with glowing eggs, a crest like a fan of plates).
const BOSS_PAL = {
  praetor: { chitin: 0x5f9a3c, dark: 0x2d4a1c, belly: 0xc9df86, wing: 0x9fc070, eye: 0xd8ff5a, plate: 0xb88a3c, trim: 0xe8c36a, S: 3.3 },
  seer: { chitin: 0x8a76b8, dark: 0x3e2f66, belly: 0xe3d6f5, wing: 0xc9b8ff, eye: 0x8ff6ff, plate: 0xb9a6ff, trim: 0xeae0ff, S: 2.8 },
  queen: { chitin: 0x3a5a2c, dark: 0x18240f, belly: 0xa6c45e, wing: 0x7f9a50, eye: 0xffb84a, plate: 0x4a3018, trim: 0xffb84a, S: 3.6 },
};
export const isMantidBoss = (kind) => !!BOSS_PAL[kind];

export function makeMantidBoss(kind) {
  const P = BOSS_PAL[kind], S = P.S;
  const seer = kind === 'seer', queen = kind === 'queen', praetor = kind === 'praetor';
  const group = new THREE.Group();
  const inner = new THREE.Group();
  group.add(inner);
  const bodyMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, metalness: 0.05 });
  const armourMat = pbr({ vertexColors: true, roughness: 0.42, metalness: 0.25 });
  const glowMat = new THREE.MeshBasicMaterial({ vertexColors: true });
  const scaled = (geo, mat, ink = 0.02) => {
    const m = new THREE.Mesh(geo, mat);
    m.scale.setScalar(S);
    inner.add(m);
    if (ink) outline(m, ink);
    return m;
  };

  // the body (no arms: those move on their own)
  const body = [
    part(abdomenGeo(queen ? 1.9 : 1.1), P.chitin, [0, queen ? 0.5 : 0.62, -0.1], [queen ? -0.02 : 0.22, 0, 0], queen ? [1.7, 1.25, 1] : [1, 0.82, 1]),
    part(G.sphere(0.14, 12, 8), P.dark, [0, 0.64, -0.02], [0, 0, 0], [1.1, 0.95, 1.35]),
    limb([0, 0.66, 0.04], [0, 1.12, 0.26], 0.075, P.chitin),
    part(G.sphere(0.15, 14, 10), P.chitin, [0, 1.22, 0.32], [0, 0, 0], [1.55, 0.9, 0.75]),
    part(G.cone(0.05, 0.16, 6), P.dark, [0, 1.09, 0.37], [Math.PI, 0, 0]),
    ...mirror((s) => [limb([s * 0.05, 1.31, 0.34], [s * 0.26, 1.66, 0.12], 0.012, P.dark), limb([s * 0.26, 1.66, 0.12], [s * 0.46, 1.8, -0.14], 0.01, P.dark)]),
  ];
  if (seer) {
    // floating: the legs hang tucked under the body
    body.push(...mirror((s) => [...leg([s * 0.1, 0.6, 0.02], [s * 0.3, 0.5, 0.12], [s * 0.24, 0.26, -0.06], 0.032, P.dark, P.chitin), ...leg([s * 0.1, 0.58, -0.1], [s * 0.32, 0.5, -0.24], [s * 0.26, 0.28, -0.46], 0.032, P.dark, P.chitin)]));
  } else {
    const spread = queen ? 1.2 : 1;
    body.push(...mirror((s) => leg([s * 0.1, 0.62, 0.02], [s * 0.42 * spread, 0.76, 0.16], [s * 0.6 * spread, 0.0, 0.3], 0.036, P.dark, P.chitin)));
    body.push(...mirror((s) => leg([s * 0.1, 0.6, -0.1], [s * 0.48 * spread, 0.78, -0.34], [s * 0.68 * spread, 0.0, -0.62], 0.036, P.dark, P.chitin)));
    if (queen) body.push(...mirror((s) => leg([s * 0.16, 0.5, -0.5], [s * 0.6, 0.62, -0.8], [s * 0.82, 0.0, -1.1], 0.034, P.dark, P.chitin)));
  }
  if (praetor) body.push(part(G.sphere(0.2, 10, 6), P.wing, [0, 0.77, -0.46], [0.22, 0, 0], [1.05, 0.18, 2.4]));
  body.push(part(G.sphere(0.2, 10, 6), P.belly, [0, queen ? 0.36 : 0.55, queen ? -0.8 : -0.4], [0.22, 0, 0], queen ? [1.5, 0.6, 3.2] : [0.9, 0.5, 2.0]));
  const bodyMesh = scaled(mergeParts(body), bodyMat, 0.022);

  // glow: the two great eyes, small eyes between them, and the accent of each kind
  const gl = [
    part(G.sphere(0.075, 10, 8), glow(P.eye, 2.8), [-0.19, 1.27, 0.32], [0, 0, 0], [1, 1.25, 1]),
    part(G.sphere(0.075, 10, 8), glow(P.eye, 2.8), [0.19, 1.27, 0.32], [0, 0, 0], [1, 1.25, 1]),
    ...[-0.04, 0, 0.04].map((x) => part(G.sphere(0.014, 5, 4), glow(P.eye, 3), [x, 1.34 - Math.abs(x), 0.4])),
  ];
  if (queen) {
    // egg sacs glowing along the great abdomen
    for (let i = 0; i < 7; i++) {
      const z = -0.5 - i * 0.22, w = 0.38 * Math.sin(((i + 1) / 8) * Math.PI) + 0.06;
      for (const s of [-1, 1]) gl.push(part(G.sphere(0.06, 8, 6), glow(0xffb84a, 2.2), [s * w, 0.42 + (i % 2) * 0.05, z], [0, 0, 0], [1, 1.2, 1.3]));
    }
  }
  if (seer) gl.push(part(G.oct(0.05), glow(0xffffff, 3), [0, 1.36, 0.42], [0, 0, 0], [1, 1.6, 1]));
  if (praetor) gl.push(part(G.torus(0.07, 0.012, 4, 18), glow(P.eye, 2.4), [0, 0.68, 0.12], [0.3, 0, 0]));
  const glowMesh = scaled(mergeParts(gl), glowMat, 0);

  // the raptor arms, each on its own shoulder joint (the Seer has four)
  const arms = [];
  const armGeo = (s, big) => {
    const k = big ? 1.25 : 1;
    const parts = [
      limb([0, 0, 0], [s * 0.04, -0.1 * k, 0.32 * k], 0.05, P.chitin),
      limb([s * 0.04, -0.1 * k, 0.32 * k], [s * 0.02, 0.13 * k, 0.2 * k], 0.036, P.belly, true),
      ...[0.12, 0.2, 0.27].map((z) => part(G.cone(0.02, 0.08, 4), P.belly, [s * 0.04, -0.06 - z * 0.12, z * k], [-2.5, 0, 0])),
    ];
    if (praetor) parts.push(part(G.cone(0.08, 0.62, 4), P.trim, [s * 0.02, 0.36, 0.17], [0.35, 0, 0], [0.28, 1, 1]));
    return mergeParts(parts);
  };
  const shoulders = seer ? [[0.09, 1.02, 0.17], [0.1, 0.86, 0.12]] : [[0.09, 1.02, 0.17]];
  shoulders.forEach(([x, y, z], row) => {
    for (const s of [-1, 1]) {
      const g = new THREE.Group();
      g.position.set(s * x * S, y * S, z * S);
      g.scale.setScalar(S * (row ? 0.8 : 1));
      inner.add(g);
      const m = new THREE.Mesh(armGeo(s, praetor || queen), bodyMat);
      g.add(m);
      outline(m, 0.02 / S);
      arms.push({ g, s, row });
    }
  });

  // the Seer floats on wide wings of light
  const wings = [];
  if (seer) {
    const wmat = new THREE.MeshBasicMaterial({ color: glow(P.wing, 0.9), transparent: true, opacity: 0.45, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
    for (const s of [-1, 1]) {
      for (const k of [0, 1]) {
        const g = new THREE.Group();
        g.position.set(s * 0.1 * S, 0.8 * S, (-0.1 - k * 0.12) * S);
        inner.add(g);
        const w = new THREE.Mesh(new THREE.CircleGeometry(1, 24), wmat);
        w.scale.set(0.62 * S, 0.2 * S, 1);
        w.position.set(s * 0.6 * S, 0, -k * 0.1 * S);
        w.rotation.set(-Math.PI / 2, 0, s * (k ? -0.35 : 0.2));
        g.add(w);
        wings.push({ g, s, k });
      }
    }
  }

  // armour, each piece its own mesh so it can fly off at half health
  const armour = [];
  const plate = (geo, pos, v, r) => {
    const m = new THREE.Mesh(geo, armourMat);
    m.position.set(pos[0] * S, pos[1] * S, pos[2] * S);
    m.scale.setScalar(S);
    inner.add(m);
    outline(m, 0.02);
    armour.push(piece(m, v, r));
    return m;
  };
  if (praetor) {
    plate(mergeParts([-0.5, 0, 0.5].map((a) => part(G.cone(0.05, 0.36 - Math.abs(a) * 0.12, 4), P.plate, [a * 0.18, 0.14, -0.02], [-0.35, 0, -a * 0.8], [0.5, 1, 1])).concat([part(G.torus(0.13, 0.018, 4, 20, Math.PI), P.trim, [0, 0.02, 0], [0, 0, 0], [1.4, 1, 1])])), [0, 1.3, 0.28], [0, 8, -2], [-2, 1, 0.5]);
    plate(mergeParts([part(new THREE.SphereGeometry(0.17, 14, 8, 0, TAU, 0, Math.PI / 2), P.plate, [0, 0, 0], [0, 0, 0], [1.2, 0.6, 1.3]), part(G.torus(0.17, 0.014, 4, 24), P.trim, [0, 0.01, 0], [Math.PI / 2, 0, 0], [1.2, 1.3, 1])]), [0, 0.74, 0.02], [0, 5, 4], [1.5, 0, 0.6]);
    plate(mergeParts([part(G.sphere(0.2, 12, 6), P.plate, [0, 0, 0], [0, 0, 0], [1.05, 0.22, 2.2]), part(G.box(0.03, 0.02, 0.8), P.trim, [0, 0.045, 0])]), [0, 0.86, -0.5], [0, 4, -6], [-1.2, 0.4, 0.2]);
  } else if (seer) {
    // a crown of crystal shards floating over the head
    plate(mergeParts(Array.from({ length: 7 }, (_, i) => {
      const a = (i / 7) * TAU;
      return part(G.oct(0.045), P.plate, [Math.cos(a) * 0.18, 0.04 + (i % 2) * 0.03, Math.sin(a) * 0.18], [0, a, 0], [0.8, 2.6, 0.8]);
    }).concat([part(G.torus(0.18, 0.01, 4, 32), P.trim, [0, 0, 0], [Math.PI / 2, 0, 0])])), [0, 1.48, 0.28], [0, 9, 0], [0, 6, 0]);
    plate(mergeParts([part(new THREE.SphereGeometry(0.16, 14, 8, 0, TAU, 0, Math.PI / 2), P.plate, [0, 0, 0], [0, 0, 0], [1.1, 0.55, 1.3])]), [0, 0.74, 0.02], [0, 4, 5], [1.5, 0, 0.4]);
  } else {
    // the queen's crest: a fan of plates behind the head, and plates down her back
    plate(mergeParts(Array.from({ length: 5 }, (_, i) => {
      const a = (i - 2) * 0.42;
      return part(G.cone(0.07, 0.5 - Math.abs(i - 2) * 0.08, 4), P.plate, [Math.sin(a) * 0.12, 0.2, -Math.abs(Math.sin(a)) * 0.04], [-0.4, 0, -a], [0.6, 1, 1]);
    }).concat([part(G.torus(0.14, 0.016, 4, 20, Math.PI), P.trim, [0, 0.04, 0], [0, 0, 0], [1.5, 1, 1])])), [0, 1.28, 0.2], [0, 8, -3], [-2, 0.5, 1]);
    for (let i = 0; i < 3; i++) plate(mergeParts([part(new THREE.SphereGeometry(0.24, 12, 6, 0, TAU, 0, Math.PI / 2), P.plate, [0, 0, 0], [0, 0, 0], [1.5, 0.45, 1]), part(G.torus(0.24, 0.012, 4, 24), P.trim, [0, 0.01, 0], [Math.PI / 2, 0, 0], [1.5, 1, 1])]), [0, 0.86 - i * 0.04, -0.6 - i * 0.42], [(i - 1) * 3, 4 + i, -3 - i * 2], [-1 + i, 0.5, 0.3 * i]);
  }

  const aura = new THREE.Mesh(
    new THREE.RingGeometry(1.0, 1.15, 56).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: glow(P.eye, 1.6), transparent: true, opacity: 0.6, blending: THREE.AdditiveBlending, depthWrite: false })
  );
  aura.scale.setScalar(S * (queen ? 0.9 : 0.75));
  aura.position.y = 0.06;
  group.add(aura);

  let brokeAt = -1;
  const update = (B, t) => {
    const f = B.flash > 0 ? 0.3 : 0;
    bodyMat.emissive.setRGB(f, f, f * 0.6);
    armourMat.emissive.setRGB(f * 0.7, f * 0.6, f * 0.4);
    const A = B.act, at = A ? A.t : 0;
    // arms: folded in prayer; raised before a strike; spread wide in the scythe whirl
    for (const a of arms) {
      let rx = -0.35 + Math.sin(t * 2 + a.s) * 0.05, rz = 0;
      if (A && A.type === 'whirl') {
        rx = 0.1;
        rz = a.s * Math.min(1.3, at * 3);
      } else if (A && (A.type === 'leap' || A.type === 'eruption' || A.type === 'brood')) rx = -1.2;
      else if (A && (A.type === 'lance' || A.type === 'acid' || A.type === 'charge')) rx = at < 0.5 ? -1.1 : 0.45;
      if (a.row) rx += 0.3;
      a.g.rotation.x = THREE.MathUtils.lerp(a.g.rotation.x, rx, 0.25);
      a.g.rotation.z = THREE.MathUtils.lerp(a.g.rotation.z, rz, 0.25);
    }
    // the whirl spins the whole body; otherwise it sways as it walks or floats
    if (A && A.type === 'whirl' && at > 0.75) inner.rotation.y = (at - 0.75) * 16;
    else inner.rotation.y = THREE.MathUtils.lerp(inner.rotation.y % TAU, 0, 0.2);
    inner.position.y = seer ? Math.sin(t * 2) * 0.25 : 0;
    inner.rotation.z = seer ? Math.sin(t * 1.3) * 0.05 : Math.sin(B.t * 4) * (A ? 0 : 0.04);
    inner.rotation.x = A && A.type === 'charge' ? (at < 0.8 ? -0.12 : 0.3) : queen ? 0.02 : 0;
    for (const w of wings) {
      w.g.rotation.z = w.s * (0.15 + Math.sin(t * 22 + w.k * 1.4) * 0.3);
      w.g.rotation.y = w.s * Math.sin(t * 22 + w.k) * 0.12;
    }
    glowMesh.scale.setScalar(S * (1 + Math.sin(t * 5) * 0.02));
    aura.scale.setScalar(S * (queen ? 0.9 : 0.75) * (1 + Math.sin(t * 3) * 0.05));
    aura.material.opacity = 0.45 + (A ? 0.35 : 0) + (B.broken ? 0.2 : 0);
    if (B.broken) {
      if (brokeAt < 0) brokeAt = B.t;
      flyAway(armour, B.t - brokeAt);
    }
  };
  return { group, inner, update, armoured: true, body: bodyMesh };
}

// ---------------------------------------------------------------------------
// The canyon's light gates: run through them one by one
export function makeRunGate(color = 0xffc27a) {
  const group = new THREE.Group();
  const stone = new THREE.MeshStandardMaterial({ color: 0x7a3a22, roughness: 0.9, flatShading: true });
  const ringMat = new THREE.MeshBasicMaterial({ color: glow(color, 2.4) });
  const ring = new THREE.Mesh(G.torus(2.1, 0.12, 8, 56), ringMat);
  ring.position.y = 2.3;
  group.add(ring);
  for (const s of [-1, 1]) {
    const post = new THREE.Mesh(G.cyl(0.32, 0.45, 4.2, 6), stone);
    post.position.set(s * 2.5, 2.1, 0);
    group.add(post);
    const cap = new THREE.Mesh(G.oct(0.32), ringMat);
    cap.position.set(s * 2.5, 4.5, 0);
    cap.scale.y = 1.6;
    group.add(cap);
  }
  const veilMat = new THREE.MeshBasicMaterial({ color: glow(color, 1), transparent: true, opacity: 0.16, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  const veil = new THREE.Mesh(new THREE.CircleGeometry(2.0, 40), veilMat);
  veil.position.y = 2.3;
  group.add(veil);
  const beamMat = new THREE.MeshBasicMaterial({ color: glow(color, 1.2), transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  const beam = new THREE.Mesh(G.cyl(0.5, 1.6, 26, 16), beamMat);
  beam.position.y = 13;
  group.add(beam);
  const pad = new THREE.Mesh(new THREE.RingGeometry(2.2, 2.6, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: glow(color, 2), transparent: true, opacity: 0.7, blending: THREE.AdditiveBlending, depthWrite: false }));
  pad.position.y = 0.06;
  group.add(pad);
  return { group, ring, ringMat, veilMat, beamMat, pad };
}

// a ground arrow that points the way to the next objective
export function guideArrow(color) {
  const sh = new THREE.Shape();
  [[0, 0.9], [0.62, 0], [0.24, 0.08], [0.24, -0.7], [-0.24, -0.7], [-0.24, 0.08], [-0.62, 0]].forEach(([x, y], i) => (i ? sh.lineTo(x, y) : sh.moveTo(x, y)));
  sh.closePath();
  const geo = new THREE.ShapeGeometry(sh).rotateX(-Math.PI / 2);
  // the shape's +y becomes -z after the turn: flip so the tip points +z
  geo.rotateY(Math.PI);
  return new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: glow(color, 2.2), transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false }));
}

// ---------------------------------------------------------------------------
// Arenas. Each returns an update function (or null). helpers: { freeSpot, placeProp }
const lambert = (o) => new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, ...o });

function hiveMound() {
  const resin = 0x6a3a24, rib = 0x3e2214;
  const dome = lathe([[1.35, 0], [1.3, 0.35], [1.1, 0.85], [0.75, 1.3], [0.35, 1.6], [0.1, 1.72], [0, 1.74]], 12);
  const parts = [part(dome, resin, [0, 0, 0])];
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU;
    parts.push(part(G.torus(0.9, 0.08, 4, 16, Math.PI), rib, [Math.cos(a) * 0.15, 0.05, Math.sin(a) * 0.15], [0, -a, 0], [1, 1.75, 1]));
  }
  const glowParts = [];
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * TAU + 0.5;
    glowParts.push(part(G.sphere(0.13, 8, 6), glow(0xa6ff7a, 2.2), [Math.cos(a) * 1.0, 0.75 + (i % 2) * 0.3, Math.sin(a) * 1.0], [0, 0, 0], [1, 1.4, 1]));
  }
  glowParts.push(part(G.sphere(0.2, 8, 6), glow(0xa6ff7a, 2.4), [0, 1.72, 0], [0, 0, 0], [1, 0.5, 1]));
  return { geo: mergeParts(parts), glow: mergeParts(glowParts), r: 1.3 };
}
function boulder(cols) {
  const parts = [];
  const n = 1 + Math.floor(Math.random() * 3);
  for (let i = 0; i < n; i++) parts.push(part(G.dode(rand(0.5, 0.9)), cols[i % cols.length], [i ? rand(-0.8, 0.8) : 0, 0.35, i ? rand(-0.8, 0.8) : 0], [rand(0, 3), rand(0, 3), rand(0, 3)], [1, rand(0.6, 1), 1]));
  return { geo: mergeParts(parts), glow: null, r: 1.1 };
}
function basaltColumns() {
  const parts = [];
  const n = 4 + Math.floor(Math.random() * 4);
  for (let i = 0; i < n; i++) {
    const a = rand(0, TAU), rr = i ? rand(0.3, 0.9) : 0, h = rand(1.2, 3.6);
    parts.push(part(G.cyl(0.34, 0.36, h, 6), [0x2a1c1a, 0x33221e, 0x231614][i % 3], [Math.cos(a) * rr, h / 2, Math.sin(a) * rr], [0, rand(0, 1), 0]));
    parts.push(part(G.cyl(0.3, 0.3, 0.05, 6), 0x4a3028, [Math.cos(a) * rr, h + 0.02, Math.sin(a) * rr]));
  }
  return { geo: mergeParts(parts), glow: null, r: 1.2 };
}
function hoodoo() {
  const bands = [0xa0482a, 0xc46a3c, 0x8a3a1e, 0xd88a52, 0x9a4426];
  const parts = [];
  const n = 4 + Math.floor(Math.random() * 3);
  let y = 0;
  for (let i = 0; i < n; i++) {
    const h = rand(0.6, 1.1), r = 0.95 - i * 0.09 + rand(-0.08, 0.08);
    parts.push(part(G.cyl(r * 0.92, r, h, 7), bands[i % bands.length], [rand(-0.05, 0.05), y + h / 2, rand(-0.05, 0.05)], [0, rand(0, 1), 0]));
    y += h;
  }
  parts.push(part(G.dode(0.75), 0x7a3218, [0, y + 0.25, 0], [rand(0, 2), 0, 0], [1.1, 0.5, 1.1]));
  return { geo: mergeParts(parts), glow: null, r: 1.0 };
}
// drifting dust or rising embers round the player
function particles(scene, n, color, size, opacity, spread, height, rise) {
  const arr = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    arr[i * 3] = rand(-spread, spread);
    arr[i * 3 + 1] = rand(0, height);
    arr[i * 3 + 2] = rand(-spread, spread);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(arr, 3));
  const pts = new THREE.Points(g, new THREE.PointsMaterial({ color, size, transparent: true, opacity, blending: rise ? THREE.AdditiveBlending : THREE.NormalBlending, depthWrite: false }));
  pts.frustumCulled = false;
  scene.add(pts);
  return (dt, t, px = 0, pz = 0) => {
    for (let i = 0; i < n; i++) {
      if (rise) arr[i * 3 + 1] += dt * (0.8 + (i % 4) * 0.4);
      else arr[i * 3] += dt * (2.2 + (i % 3));
      arr[i * 3 + 2] += Math.sin(t * 0.7 + i) * dt * 0.4;
      if (arr[i * 3 + 1] > height) arr[i * 3 + 1] = 0;
      if (arr[i * 3] > spread) arr[i * 3] = -spread;
    }
    pts.position.set(px, 0, pz);
    g.attributes.position.needsUpdate = true;
  };
}
// Phobos and Deimos: two small lumpy moons
function marsMoons(scene) {
  const m = new THREE.MeshLambertMaterial({ color: 0x8a7462, flatShading: true, fog: false });
  const a = new THREE.Mesh(G.dode(5, 1), m);
  a.scale.set(1.3, 1, 1);
  a.position.set(-60, 58, -150);
  const b = new THREE.Mesh(G.dode(2.6, 0), m);
  b.position.set(42, 72, -165);
  scene.add(a, b);
}

// The Face of Cydonia, lying on the plain looking up at the sky, as in the old orbiter photo
function cydoniaFace() {
  const rock = 0xa0502a, light = 0xb86238, dark = 0x3a1408;
  const parts = [
    part(G.sphere(1, 28, 16), rock, [0, -0.6, 0], [0, 0, 0], [8.6, 4, 11.5]),
    part(G.sphere(1, 18, 10), light, [0, 2.9, -5.4], [0, 0, 0], [6.4, 0.9, 1.5]), // brow
    part(G.sphere(1, 16, 10), dark, [-3.1, 2.9, -2.9], [0, 0, 0], [2.1, 0.7, 1.3]), // eye sockets
    part(G.sphere(1, 16, 10), dark, [3.1, 2.9, -2.9], [0, 0, 0], [2.1, 0.7, 1.3]),
    part(G.box(1.3, 1.0, 5.2), light, [0, 3.0, 0.4], [0.06, 0, 0]), // nose ridge
    part(G.box(1.8, 0.6, 1.2), light, [0, 3.0, 3.1]),
    part(G.box(4.6, 0.6, 0.8), dark, [0, 2.65, 5.0], [0, 0, 0]), // mouth
    ...[-1, 1].map((s) => part(G.sphere(1, 14, 10), rock, [s * 8.3, -0.2, 0.6], [0, 0, 0], [2.6, 2.3, 9.6])), // headdress
    ...[-1, 1].map((s) => part(G.sphere(1, 12, 8), light, [s * 5.2, 2.1, 1.6], [0, 0, 0], [1.6, 0.7, 2.6])), // cheeks
  ];
  const glowParts = [-1, 1].map((s) => part(G.sphere(1, 12, 8), glow(0xa6ff7a, 1.4), [s * 3.1, 3.05, -2.9], [0, 0, 0], [1.2, 0.22, 0.35]));
  return { geo: mergeParts(parts), glow: mergeParts(glowParts) };
}

export function decorMars(kind, scene, R, obs, avoid, { freeSpot, placeProp }) {
  const solid = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, flatShading: true });
  const gmat = new THREE.MeshBasicMaterial({ vertexColors: true });
  const anim = [];
  if (kind === 'cydonia') {
    const F = cydoniaFace();
    const face = new THREE.Group();
    face.add(new THREE.Mesh(F.geo, lambert()), new THREE.Mesh(F.glow, gmat));
    face.position.set(4, 0, -54);
    face.rotation.y = 0.12;
    scene.add(face);
    // the five-sided pyramid nearby, and flat mesas round the plain
    const pyr = new THREE.Mesh(G.cone(10, 11, 5), new THREE.MeshLambertMaterial({ color: 0x9a4a26, flatShading: true }));
    pyr.position.set(-52, 5.2, -12);
    scene.add(pyr);
    const mesa = new THREE.MeshLambertMaterial({ color: 0x8a3c1e, flatShading: true });
    for (const [x, z, r, h] of [[48, -30, 9, 4], [56, 18, 7, 3], [-40, 44, 8, 3.5], [30, 52, 6, 2.6], [-58, -46, 10, 4.5]]) {
      const m = new THREE.Mesh(G.cyl(r * 0.85, r, h, 9), mesa);
      m.position.set(x, h / 2 - 0.3, z);
      m.rotation.y = rand(0, 2);
      scene.add(m);
    }
    marsMoons(scene);
    const kinds = [hiveMound, hiveMound, hiveMound, hiveMound, hiveMound, () => boulder([0x8a3a1e, 0xa0482a]), () => boulder([0x6a2a14, 0x8a3a1e]), () => boulder([0x9a4426, 0x7a3218])];
    for (const make of kinds) {
      const p = make();
      const spot = freeSpot(R, obs, avoid, 9, p.r);
      if (spot) placeProp(scene, obs, p.geo, p.glow, solid, gmat, spot[0], spot[1], rand(0, TAU), p.r);
    }
    anim.push(particles(scene, 320, 0xd08a5a, 0.16, 0.55, 30, 10, false));
  } else if (kind === 'olympus') {
    // the volcano fills the north: a shield of dark rock rising toward a burning caldera
    const vol = lathe([[78, -1], [64, 4], [48, 10], [34, 17], [24, 22], [19, 24.5], [17.5, 24], [15, 21.5], [0, 21]], 40);
    const vc = new Float32Array(vol.attributes.position.count * 3), c = new THREE.Color();
    for (let i = 0; i < vol.attributes.position.count; i++) {
      const y = vol.attributes.position.getY(i);
      c.set(0x3a1c14).lerp(new THREE.Color(0x6a3020), clamp(y / 24, 0, 1));
      vc.set([c.r, c.g, c.b], i * 3);
    }
    vol.setAttribute('color', new THREE.BufferAttribute(vc, 3));
    const volcano = new THREE.Mesh(vol, lambert());
    volcano.position.set(0, -1, -112);
    scene.add(volcano);
    const caldera = new THREE.Mesh(G.torus(16.5, 1.2, 8, 64), new THREE.MeshBasicMaterial({ color: glow(0xff6a1a, 2.4), fog: false }));
    caldera.rotation.x = Math.PI / 2;
    caldera.position.set(0, 23.6, -112);
    scene.add(caldera);
    const glowLake = new THREE.Mesh(new THREE.CircleGeometry(15.5, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: glow(0xff8a2a, 1.6), fog: false }));
    glowLake.position.set(0, 21.6, -112);
    scene.add(glowLake);
    // lava rivers down the flank, toward the arena
    const lavaMat = new THREE.MeshBasicMaterial({ color: glow(0xff5a1a, 2.2) });
    for (const ax of [-0.5, -0.15, 0.25, 0.6]) {
      const pts = [];
      for (let k = 0; k <= 12; k++) {
        const r = 17 + k * 4.6, y = 23 - k * 1.9 - (k > 6 ? (k - 6) * 0.4 : 0);
        const a = -Math.PI / 2 + ax + Math.sin(k * 0.9 + ax * 7) * 0.05;
        pts.push(new THREE.Vector3(Math.cos(a) * r, Math.max(-0.5, y) + 0.4, -112 - Math.sin(a) * r * -1));
      }
      const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(p.x, p.y, -112 + (p.z + 112) * -1)));
      scene.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 48, 0.55, 5, false), lavaMat));
    }
    // glowing fissures across the arena floor (only decoration: the danger is the vents)
    const fis = [];
    for (let i = 0; i < 16; i++) {
      const a = rand(0, TAU), r = rand(6, R - 4), x = Math.cos(a) * r, z = Math.sin(a) * r;
      if (avoid.some(([ax, az]) => Math.hypot(ax - x, az - z) < 4)) continue;
      fis.push(part(G.box(0.18, 0.04, rand(2.5, 6)), glow(0xff5a1a, 1.8), [x, 0.03, z], [0, rand(0, TAU), 0]));
      fis.push(part(G.box(0.5, 0.02, rand(1.5, 3)), glow(0xff3a0a, 0.9), [x, 0.02, z], [0, rand(0, TAU), 0]));
    }
    if (fis.length) scene.add(new THREE.Mesh(mergeParts(fis), gmat));
    const kinds = [basaltColumns, basaltColumns, basaltColumns, basaltColumns, basaltColumns, basaltColumns, () => boulder([0x2a1c1a, 0x3a2622])];
    for (const make of kinds) {
      const p = make();
      const spot = freeSpot(R, obs, avoid, 8, p.r);
      if (spot) placeProp(scene, obs, p.geo, p.glow, solid, gmat, spot[0], spot[1], rand(0, TAU), p.r);
    }
    marsMoons(scene);
    anim.push(particles(scene, 260, 0xff8a3a, 0.2, 0.85, 26, 14, true));
  } else if (kind === 'canyon') {
    // the canyon walls: cliffs of layered rock east and west, running the whole length
    const bands = [0x7a3218, 0xa0482a, 0x8a3a1e, 0xc46a3c, 0x9a4426, 0xd88a52, 0x6a2a14];
    for (const side of [-1, 1]) {
      const parts = [];
      for (let z = -110; z <= 110; z += 9) {
        const x0 = side * (R + rand(3, 7)), w = rand(10, 16);
        let y = -0.5;
        const layers = 5 + Math.floor(Math.random() * 3);
        for (let i = 0; i < layers; i++) {
          const h = rand(1.8, 3.2), inset = i * rand(0.5, 1.1);
          parts.push(part(G.box(w - inset, h, rand(9, 11.5)), bands[(i + (z & 3)) % bands.length], [x0 + side * (w / 2 + inset * 0.5), y + h / 2, z + rand(-1, 1)]));
          y += h;
        }
      }
      scene.add(new THREE.Mesh(mergeParts(parts), lambert()));
    }
    marsMoons(scene);
    const kinds = [hoodoo, hoodoo, hoodoo, hoodoo, hoodoo, hoodoo, hoodoo, () => boulder([0x8a3a1e, 0xa0482a]), () => boulder([0x9a4426, 0x7a3218]), () => boulder([0x6a2a14, 0x8a3a1e])];
    for (const make of kinds) {
      const p = make();
      const spot = freeSpot(R, obs, avoid, 5, p.r);
      if (spot) placeProp(scene, obs, p.geo, p.glow, solid, gmat, spot[0], spot[1], rand(0, TAU), p.r);
    }
    anim.push(particles(scene, 360, 0xe0a070, 0.17, 0.5, 30, 12, false));
  }
  return anim.length ? (dt, t, px, pz) => anim.forEach((f) => f(dt, t, px, pz)) : null;
}

// the ground's fine detail for each Mars arena (painted once into the shared tile)
export function marsGround(decor, n, m, x, y, S) {
  if (decor === 'olympus') {
    // basalt with dark cracks
    const crack = Math.abs(n - 0.5) < 0.005 ? -0.28 : Math.abs(m - 0.5) < 0.004 ? -0.14 : 0;
    return 0.9 + (m - 0.5) * 0.22 + crack;
  }
  if (decor === 'canyon') {
    // layered sediment worn by the wind
    const band = Math.sin(((y + n * 70) / S) * Math.PI * 2 * 9) * 0.05;
    return 0.9 + band + (m - 0.5) * 0.18;
  }
  // red dust: soft wind marks and dark pebbles
  const rip = Math.sin(((x * 0.7 + y * 0.3 + n * 80) / S) * Math.PI * 2 * 10) * 0.03;
  return 0.9 + rip + (n - 0.5) * 0.18 + (m - 0.5) * 0.12;
}
