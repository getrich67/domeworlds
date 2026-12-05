// Draco (World XI): the Dark Coalition's home, a land of scales under a swollen, dying red sun. The Cold
// Throne: the cold signal that first found its hosts here still goes out from the Sovereign's throne, and
// the dying sun gives so little warmth that frost lies on every scale. Built from primitives like
// everything else (no model or texture files). As in sirius.js: foes are merged vertex-coloured meshes
// drawn as instanced hordes (they face +Z); the signal spires are fixed foes; the Sovereign is a ground boss.
import * as THREE from 'three';
import { part, mergeParts, glow, rand, TAU, softDot } from './util.js';

const G = {
  sphere: (r = 1, w = 12, h = 8) => new THREE.SphereGeometry(r, w, h),
  cap: (r, l, cs = 3, rs = 6) => new THREE.CapsuleGeometry(r, l, cs, rs),
  cone: (r, h, s = 6) => new THREE.ConeGeometry(r, h, s),
  box: (x, y, z) => new THREE.BoxGeometry(x, y, z),
  cyl: (rt, rb, h, s = 8) => new THREE.CylinderGeometry(rt, rb, h, s),
  torus: (r, t, rs = 6, ts = 24) => new THREE.TorusGeometry(r, t, rs, ts),
  oct: (r) => new THREE.OctahedronGeometry(r, 0),
};
const V = (a) => new THREE.Vector3(...a);
const UP = new THREE.Vector3(0, 1, 0);
function limb(a, b, r, color) {
  const A = V(a), B = V(b), d = B.clone().sub(A), L = d.length();
  const e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, d.normalize()));
  return part(G.cap(r, Math.max(0.01, L - 2 * r), 2, 6), color, A.add(B).multiplyScalar(0.5).toArray(), [e.x, e.y, e.z]);
}
const mirror = (fn) => [...fn(1), ...fn(-1)];

// the cold signal: a pale ice-green; frost: a blue-white; the dying sun: a dull red
export const SIGNAL = 0x7affd8, FROST = 0xd8f0ff, EMBER = 0xff5a3a;
const DR = { scale: 0x3f7a3a, dark: 0x1e3a22, belly: 0x9ab870, horn: 0xd8ccaa, gold: 0xd8b04a, eye: 0xffd040, iron: 0x3a4048, robe: 0x2a1e3a };

// ---------------------------------------------------------------------------
// Drakeling: a young Draco hunter on all fours, low and quick, a ridge of frosted spines down its back.
export function drakelingGeo() {
  const { scale, dark, belly, horn } = DR;
  const body = mergeParts([
    part(G.cap(0.24, 0.7, 3, 8), scale, [0, 0.42, 0], [Math.PI / 2, 0, 0]), // the body, long and low
    part(G.cap(0.15, 0.26, 2, 8), belly, [0, 0.34, 0.05], [Math.PI / 2, 0, 0], [1, 0.8, 1]), // its belly
    part(G.cap(0.15, 0.22, 2, 8), scale, [0, 0.55, 0.62], [Math.PI / 2 - 0.3, 0, 0]), // the head, thrust forward
    part(G.cone(0.08, 0.26, 6), dark, [0, 0.5, 0.86], [Math.PI / 2, 0, 0]), // the snout
    part(G.cone(0.08, 0.7, 6), scale, [0, 0.42, -0.72], [-Math.PI / 2 - 0.2, 0, 0]), // the tail
    ...mirror((s) => [
      limb([s * 0.2, 0.36, 0.3], [s * 0.3, 0.05, 0.42], 0.06, dark), // forelegs
      limb([s * 0.2, 0.36, -0.28], [s * 0.3, 0.05, -0.4], 0.07, dark), // hind legs
      part(G.cone(0.04, 0.18, 4), horn, [s * 0.08, 0.72, 0.56], [-0.6, 0, s * 0.3]), // little horns
    ]),
    ...[0, 1, 2, 3].map((i) => part(G.cone(0.05, 0.2, 4), FROST, [0, 0.68, 0.3 - i * 0.2], [-0.3, 0, 0])), // frosted spines
  ]);
  const glowGeo = mergeParts([
    ...mirror((s) => [part(G.sphere(0.035, 6, 4), glow(DR.eye, 2.4), [s * 0.08, 0.6, 0.76])]), // its eyes
    part(G.sphere(0.05, 6, 4), glow(SIGNAL, 2), [0, 0.7, 0.42]), // the signal's mark on its neck
  ]);
  return { body, glow: glowGeo };
}

// Scaleguard: a Draco warrior of the throne, armoured in iron over its scales, a tall shield and a spear
// of frozen light. Slow and hard to put down.
export function scaleguardGeo() {
  const { scale, dark, belly, horn, iron, gold } = DR;
  const body = mergeParts([
    ...mirror((s) => [
      limb([s * 0.16, 0.86, 0], [s * 0.2, 0.08, 0.08], 0.12, dark), // the legs
      part(G.box(0.18, 0.1, 0.32), iron, [s * 0.2, 0.05, 0.1]), // iron boots
      limb([s * 0.36, 1.44, 0], [s * 0.44, 0.98, 0.18], 0.1, scale), // the arms
      part(G.sphere(0.13, 8, 6), iron, [s * 0.36, 1.48, 0]), // pauldrons
    ]),
    part(G.cap(0.3, 0.5, 3, 10), scale, [0, 1.14, 0]), // the body
    part(G.box(0.5, 0.56, 0.12), iron, [0, 1.18, 0.26]), // the breastplate
    part(G.box(0.48, 0.06, 0.13), gold, [0, 1.44, 0.27]), // its gold rim
    part(G.cap(0.18, 0.2, 2, 8), scale, [0, 1.74, 0.06], [-0.2, 0, 0]), // the head
    part(G.cone(0.1, 0.26, 6), belly, [0, 1.7, 0.3], [Math.PI / 2, 0, 0]), // the snout
    ...mirror((s) => [part(G.cone(0.05, 0.3, 5), horn, [s * 0.12, 1.94, -0.04], [-0.5, 0, s * 0.4])]), // horns
    part(G.cone(0.1, 0.8, 6), scale, [0, 0.5, -0.5], [-Math.PI / 2 - 0.5, 0, 0]), // the tail
    part(G.box(0.62, 1.1, 0.08), iron, [-0.52, 1.0, 0.36], [0, 0.3, 0]), // the tower shield
    part(G.box(0.08, 0.9, 0.09), gold, [-0.52, 1.0, 0.41], [0, 0.3, 0]), // its gold spine
    part(G.cyl(0.03, 0.03, 2.0, 6), dark, [0.48, 1.1, 0.3]), // the spear's haft
  ]);
  const glowGeo = mergeParts([
    part(G.cone(0.07, 0.42, 6), glow(FROST, 2.4), [0.48, 2.3, 0.3]), // the spear's frozen head
    ...mirror((s) => [part(G.sphere(0.035, 6, 4), glow(DR.eye, 2.4), [s * 0.08, 1.8, 0.24])]), // its eyes
    part(G.sphere(0.07, 8, 6), glow(SIGNAL, 2), [-0.5, 1.2, 0.46]), // the signal's mark on the shield
  ]);
  return { body, glow: glowGeo };
}

// a signal spire of the Spire of Scales (the second stage): an obelisk built of great scales, coils of
// iron round it and the cold signal burning at its tip; break all three and the Spire-Keeper comes
export function spireGeo() {
  const { scale, dark, iron, gold } = DR;
  const body = mergeParts([
    part(G.cyl(1.5, 1.8, 0.5, 6), dark, [0, 0.25, 0]),
    part(G.cyl(0.4, 0.95, 5.2, 6), scale, [0, 3.0, 0]), // the obelisk
    ...[0, 1, 2, 3, 4].map((i) => part(G.cone(0.5, 0.7, 4), dark, [Math.cos(i * 1.3) * 0.6, 1.2 + i * 0.9, Math.sin(i * 1.3) * 0.6], [0.4, i, 0.3])), // its great scales
    part(G.torus(0.85, 0.08, 4, 18), iron, [0, 1.6, 0], [Math.PI / 2, 0, 0]), // iron coils
    part(G.torus(0.65, 0.08, 4, 18), iron, [0, 3.2, 0], [Math.PI / 2, 0, 0]),
    part(G.torus(0.48, 0.06, 4, 16), gold, [0, 4.6, 0], [Math.PI / 2, 0, 0]),
  ]);
  const glowGeo = mergeParts([
    part(G.oct(0.42), glow(SIGNAL, 2.8), [0, 6.1, 0], [0, 0, 0], [1, 1.5, 1]), // the cold signal at its tip
    part(G.box(0.06, 4.4, 0.06), glow(SIGNAL, 1.8), [0.5, 2.9, 0.3]), // the signal running up its side
    part(G.box(0.06, 4.4, 0.06), glow(SIGNAL, 1.8), [-0.5, 2.9, 0.3]),
  ]);
  return { body, glow: glowGeo };
}

// ---------------------------------------------------------------------------
// The Draco Sovereign: the oldest of the Draco, the cold signal's first host, risen from the Cold
// Throne. A towering reptilian king in a robe of night, a crown of frozen horns, a long tail, and a staff
// whose orb is the signal itself. It fights as the great ground bosses do (mission.js).
export function makeSovereign() {
  const group = new THREE.Group(), inner = new THREE.Group();
  group.add(inner);
  const skin = new THREE.MeshStandardMaterial({ color: 0x5a9a52, roughness: 0.55, metalness: 0.1, emissive: new THREE.Color(0x0a1a0c), emissiveIntensity: 0.4 });
  const belly = new THREE.MeshStandardMaterial({ color: DR.belly, roughness: 0.6, emissive: new THREE.Color(0x1a2010), emissiveIntensity: 0.4 });
  const robe = new THREE.MeshStandardMaterial({ color: DR.robe, roughness: 0.7, side: THREE.DoubleSide, emissive: new THREE.Color(0x0e0a16), emissiveIntensity: 0.4 });
  const gold = new THREE.MeshStandardMaterial({ color: DR.gold, metalness: 0.75, roughness: 0.3, emissive: new THREE.Color(0x2a1e08), emissiveIntensity: 0.4 });
  const ice = new THREE.MeshStandardMaterial({ color: FROST, metalness: 0.2, roughness: 0.15, emissive: new THREE.Color(0x3a6a80), emissiveIntensity: 0.6 });
  const signalMat = new THREE.MeshBasicMaterial({ color: glow(SIGNAL, 2.6) });
  const eyeMat = new THREE.MeshBasicMaterial({ color: glow(DR.eye, 2.6) });
  const add = (geo, mat, x, y, z, parent = inner) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    parent.add(m);
    return m;
  };
  // legs, body and robe
  for (const s of [-1, 1]) {
    add(G.cap(0.3, 1.1, 3, 8), skin, s * 0.45, 0.9, 0);
    add(G.box(0.5, 0.25, 0.8), skin, s * 0.45, 0.12, 0.2);
  }
  add(G.cap(0.85, 1.4, 4, 12), skin, 0, 2.6, 0);
  add(G.cap(0.55, 1.0, 3, 10), belly, 0, 2.55, 0.42).scale.set(1, 1, 0.5);
  const cape = add(new THREE.CylinderGeometry(0.9, 1.6, 2.8, 14, 1, true, Math.PI * 0.35, Math.PI * 1.3), robe, 0, 2.0, -0.05);
  add(G.torus(0.95, 0.1, 6, 24), gold, 0, 3.4, 0).rotation.x = Math.PI / 2; // the gold collar
  // the long neck and the head, with its crown of frozen horns
  const head = new THREE.Group();
  head.position.set(0, 4.2, 0.35);
  inner.add(head);
  add(G.cap(0.36, 0.7, 3, 8), skin, 0, -0.3, -0.1, head).rotation.x = 0.4;
  add(G.cap(0.42, 0.5, 3, 10), skin, 0, 0.25, 0.2, head).rotation.x = Math.PI / 2 - 0.2;
  add(G.cone(0.26, 0.7, 8), belly, 0, 0.12, 0.85, head).rotation.x = Math.PI / 2;
  for (const s of [-1, 1]) add(G.sphere(0.08, 8, 6), eyeMat, s * 0.22, 0.38, 0.55, head);
  const crown = new THREE.Group();
  crown.position.set(0, 0.6, 0.05);
  head.add(crown);
  for (let i = 0; i < 7; i++) {
    const a = -Math.PI / 2 + (i / 6) * Math.PI, h = i === 3 ? 0.95 : 0.55 + (i % 2) * 0.15;
    const horn = add(G.cone(0.09, h, 6), ice, Math.cos(a) * 0.38, h / 2, Math.sin(a) * 0.3 - 0.1, crown);
    horn.rotation.set(Math.sin(a) * -0.3, 0, Math.cos(a) * -0.35);
  }
  add(G.torus(0.4, 0.05, 4, 20), gold, 0, 0.02, -0.08, crown).rotation.x = Math.PI / 2;
  // arms; the right holds the staff, the signal burning in its orb
  for (const s of [-1, 1]) add(G.cap(0.22, 1.2, 3, 8), skin, s * 1.05, 2.9, 0.2).rotation.z = s * 0.35;
  const staff = new THREE.Group();
  staff.position.set(1.45, 2.3, 0.6);
  inner.add(staff);
  add(G.cyl(0.07, 0.07, 4.4, 8), gold, 0, 0.4, 0, staff);
  add(G.torus(0.32, 0.05, 4, 18), gold, 0, 2.75, 0, staff);
  const orb = add(G.sphere(0.3, 16, 12), signalMat, 0, 2.75, 0, staff);
  const haloMat = new THREE.SpriteMaterial({ map: softDot(), color: new THREE.Color(SIGNAL), transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false });
  const halo = new THREE.Sprite(haloMat);
  halo.scale.setScalar(2.2);
  halo.position.set(0, 2.75, 0);
  staff.add(halo);
  // the tail, in segments curling behind it
  const tail = [];
  for (let i = 0; i < 6; i++) tail.push(add(G.sphere(0.5 - i * 0.07, 10, 8), skin, 0, 0.9 - i * 0.08, -1.0 - i * 0.6));
  // frost round its feet: a pale disc on the floor (solid, not added light, so it shows on bright floors)
  const frost = add(new THREE.CircleGeometry(2.6, 36).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xcfeaf6, transparent: true, opacity: 0.35, depthWrite: false }), 0, 0.03, 0);
  const mats = [skin, belly, robe, gold];
  const update = (B, t) => {
    const f = B.flash > 0 ? 0.6 : 0, rage = B.hp < B.max * 0.5;
    for (const m of mats) m.emissiveIntensity = 0.4 + f + (rage ? 0.15 + Math.sin(t * 8) * 0.08 : 0);
    inner.position.y = Math.sin(t * 1.6) * 0.06;
    head.rotation.y = Math.sin(t * 0.7) * 0.25;
    head.rotation.x = Math.sin(t * 1.1) * 0.06;
    cape.rotation.y = Math.sin(t * 0.9) * 0.08;
    const s = 1 + Math.sin(t * 3.2) * 0.08 + (rage ? Math.sin(t * 15) * 0.06 : 0);
    orb.scale.setScalar(s);
    haloMat.opacity = 0.45 + Math.sin(t * 3.2) * 0.1 + (rage ? 0.2 : 0);
    staff.rotation.z = Math.sin(t * 1.3) * 0.08;
    tail.forEach((p, i) => (p.position.x = Math.sin(t * 1.8 - i * 0.6) * 0.18 * i));
    frost.material.opacity = 0.3 + Math.sin(t * 2) * 0.06 + (rage ? 0.1 : 0);
  };
  return { group, inner, update, armoured: true };
}

// ---------------------------------------------------------------------------
// the dying red giant over Draco: huge, dim and low, giving more light than warmth
function redGiant(scene, pos, size = 1) {
  const g = new THREE.Group(), map = softDot();
  const glowS = new THREE.Sprite(new THREE.SpriteMaterial({ map, color: new THREE.Color(EMBER), transparent: true, opacity: 0.3, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  glowS.scale.setScalar(60 * size);
  glowS.position.copy(pos);
  const disc = new THREE.Mesh(new THREE.CircleGeometry(13 * size, 40), new THREE.MeshBasicMaterial({ color: glow(0xff7a4a, 1.15), fog: false }));
  disc.position.copy(pos);
  disc.lookAt(0, pos.y * 0.4, 0);
  g.add(glowS, disc);
  scene.add(g);
  return (dt, t) => (glowS.material.opacity = 0.28 + Math.sin(t * 0.6) * 0.04);
}
// frost falling slowly through the cold light
function snow(scene, col, n, size, fall = 0.6) {
  const P = new Float32Array(n * 3), seed = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    P.set([rand(-24, 24), rand(0, 8), rand(-24, 24)], i * 3);
    seed[i] = rand(0.6, 1.4) * fall;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(P, 3));
  const pts = new THREE.Points(geo, new THREE.PointsMaterial({ color: glow(col, 1.1), size, transparent: true, opacity: 0.7, depthWrite: false }));
  pts.frustumCulled = false;
  scene.add(pts);
  return (dt, t, px = 0, pz = 0) => {
    const A = geo.attributes.position;
    for (let i = 0; i < n; i++) {
      let y = A.getY(i) - seed[i] * dt;
      if (y < 0) y += 8;
      A.setY(i, y);
      A.setX(i, A.getX(i) + Math.sin(t + i) * dt * 0.2);
    }
    A.needsUpdate = true;
    pts.position.set(px, 0, pz);
  };
}
// a pillar of great scales, frost on its top (low: a tall prop in front of the hero hides them)
function scalePillar() {
  const h = rand(0.9, 1.6), parts = [part(G.cyl(0.45, 0.6, h, 6), DR.dark, [0, h / 2, 0])];
  for (let i = 0; i < 3; i++) parts.push(part(G.cone(0.32, 0.5, 4), DR.scale, [Math.cos(i * 2.1) * 0.4, h * 0.4 + i * 0.25, Math.sin(i * 2.1) * 0.4], [0.5, i, 0.3]));
  parts.push(part(G.sphere(0.4, 8, 6), FROST, [0, h + 0.05, 0], [0, 0, 0], [1.2, 0.35, 1.2]));
  return { geo: mergeParts(parts), glow: mergeParts([part(G.oct(0.08), glow(SIGNAL, 1.8), [0, h + 0.25, 0])]), r: 0.8 };
}
// a shard of frost thrown up through the scales
function iceShard() {
  const h = rand(0.6, 1.3);
  return { geo: mergeParts([part(G.oct(0.4), 0xa8cfe0, [0, h * 0.45, 0], [rand(-0.4, 0.4), 0, rand(-0.4, 0.4)], [0.7, h, 0.7])]), glow: mergeParts([part(G.oct(0.1), glow(FROST, 2.2), [0, h + 0.05, 0])]), r: 0.6 };
}
// a brazier of the cold flame (the signal's own light, burning without warmth)
function coldBrazier() {
  return {
    geo: mergeParts([part(G.cyl(0.35, 0.25, 0.7, 8), DR.iron, [0, 0.35, 0]), part(G.torus(0.36, 0.05, 4, 16), DR.gold, [0, 0.72, 0], [Math.PI / 2, 0, 0])]),
    glow: mergeParts([part(G.cone(0.24, 0.6, 7), glow(SIGNAL, 2.4), [0, 1.05, 0]), part(G.sphere(0.12, 8, 6), glow(FROST, 2.6), [0, 0.9, 0])]),
    r: 0.6,
  };
}
function scatter(scene, R, obs, avoid, h, n, make, solid, gmat) {
  for (let i = 0; i < n; i++) {
    const p = make(i);
    const spot = h.freeSpot(R, obs, avoid, 8, p.r);
    if (spot) h.placeProp(scene, obs, p.geo, p.glow, solid, gmat, spot[0], spot[1], rand(0, TAU), p.r);
  }
}
const mats = () => [new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.1, flatShading: true, emissive: 0x0c1410 }), new THREE.MeshBasicMaterial({ vertexColors: true })];

// I · The Frost Gate: the outer wall of the Draco homeworld, pillars of great scales crusted with frost,
// shards of ice thrust up through the floor, the gate's twin towers beyond the wall
export function decorFrostgate(scene, R, obs, avoid, h) {
  const anim = [], [solid, gmat] = mats();
  scatter(scene, R, obs, avoid, h, 16, (i) => (i % 3 === 2 ? iceShard() : scalePillar()), solid, gmat);
  const towers = mergeParts(mirror((s) => [
    part(G.cyl(3, 4, 22, 6), DR.dark, [s * 12, 11, 0]),
    part(G.cone(4, 7, 6), DR.scale, [s * 12, 25.5, 0]),
    part(G.sphere(3.2, 8, 6), FROST, [s * 12, 22.5, 0], [0, 0, 0], [1.2, 0.3, 1.2]),
  ]));
  const tm = new THREE.Mesh(towers, solid);
  tm.position.set(0, 0, -(R + 14));
  scene.add(tm);
  anim.push(redGiant(scene, new THREE.Vector3(-40, 55, -220), 1));
  anim.push(snow(scene, FROST, 120, 0.12, 0.7));
  return (dt, t, px, pz) => anim.forEach((f) => f(dt, t, px, pz));
}
// II · The Spire of Scales: the city of frozen spires round the throne, where the signal goes out.
// Broken scales and coils of iron about the floor, the city's spires rising far beyond
export function decorScalespire(scene, R, obs, avoid, h) {
  const anim = [], [solid, gmat] = mats();
  scatter(scene, R, obs, avoid, h, 12, (i) => (i % 2 ? scalePillar() : coldBrazier()), solid, gmat);
  const city = mergeParts(Array.from({ length: 7 }, (_, i) => {
    const a = -1 + (i / 6) * 2, d = 30 + (i % 3) * 6, hh = 18 + (i % 4) * 7;
    return part(G.cone(2.2, hh, 6), i % 2 ? DR.dark : DR.scale, [Math.sin(a) * d, hh / 2, -Math.cos(a) * d]);
  }));
  const cm = new THREE.Mesh(city, solid);
  cm.position.set(0, 0, -(R + 10));
  scene.add(cm);
  anim.push(redGiant(scene, new THREE.Vector3(50, 50, -220), 0.9));
  anim.push(snow(scene, FROST, 90, 0.11, 0.5));
  return (dt, t, px, pz) => anim.forEach((f) => f(dt, t, px, pz));
}
// III · The Cold Throne: the throne hall open to the dying sun, braziers of the cold flame round it, the
// throne itself on its steps beyond the far wall, frost thick on everything
export function decorColdthrone(scene, R, obs, avoid, h) {
  const anim = [], [solid, gmat] = mats();
  // braziers of the cold flame in a ring near the wall
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * TAU, d = R - 6, x = Math.cos(a) * d, z = Math.sin(a) * d;
    if (avoid.some(([ax, az]) => Math.hypot(ax - x, az - z) < 4)) continue;
    const p = coldBrazier();
    h.placeProp(scene, obs, p.geo, p.glow, solid, gmat, x, z, 0, p.r);
  }
  scatter(scene, R, obs, avoid, h, 7, () => iceShard(), solid, gmat);
  // the throne on its steps beyond the far wall
  const throne = mergeParts([
    part(G.box(18, 1.5, 8), DR.dark, [0, 0.75, 0]),
    part(G.box(14, 1.5, 6), DR.iron, [0, 2.25, -0.5]),
    part(G.box(5, 9, 2), DR.dark, [0, 7.5, -2]),
    part(G.box(6, 1, 3), DR.gold, [0, 3.5, -0.8]),
    ...mirror((s) => [part(G.cone(0.6, 6, 6), FROST, [s * 2.6, 14, -2], [0, 0, s * -0.3])]),
    part(G.cone(0.8, 8, 6), FROST, [0, 15.5, -2]),
  ]);
  const thm = new THREE.Mesh(throne, solid);
  thm.position.set(0, 0, -(R + 10));
  scene.add(thm);
  anim.push(redGiant(scene, new THREE.Vector3(0, 70, -230), 1.25));
  anim.push(snow(scene, FROST, 140, 0.12, 0.8));
  return (dt, t, px, pz) => anim.forEach((f) => f(dt, t, px, pz));
}

// the grounds' fine detail (512 tiles, every pattern repeating within 512)
// the Frost Gate: great scales overlapping in rows, frost gathered along their edges
export function dracoFrostGround(n, m, x, y) {
  const row = Math.floor(y / 32), u = (x + (row % 2) * 16) % 32, v = y % 32;
  const edge = Math.hypot(u - 16, v - 4) > 15 && Math.hypot(u - 16, v - 4) < 17.5 ? 0.12 : 0;
  return 0.86 + edge + (m - 0.5) * 0.1 + (n - 0.5) * 0.05;
}
// the Spire of Scales: flagstones of the city, the signal's lines running through them
export function dracoSpireGround(n, m, x, y) {
  const seam = x % 64 < 2 || y % 64 < 2 ? -0.1 : 0;
  const line = Math.abs(((x + y) % 128) - 64) < 1.5 ? 0.1 : 0;
  return 0.9 + (m - 0.5) * 0.1 + seam + line;
}
// the Cold Throne: a dark mosaic of scales, frost cracks running between them
export function dracoThroneGround(n, m, x, y) {
  const crack = Math.abs(Math.sin(x * 0.02 + n * 6) * Math.cos(y * 0.016 - m * 4)) < 0.035 ? 0.18 : 0;
  const tile = (Math.floor(x / 24) + Math.floor(y / 24)) % 2 ? 0.04 : 0;
  return 0.84 + tile + (m - 0.5) * 0.1 + crack;
}

// the Hollow Wyrm, the Signal Well's hunter (the panic stage): a blind serpent of pale scales, its head
// raised, its body coiled behind it; it hunts by the cold signal, not by sight
export function wyrmGeo() {
  const body = mergeParts([
    ...[0, 1, 2, 3, 4, 5].map((i) => part(G.sphere(0.34 - i * 0.03, 10, 8), i % 2 ? 0x6a8a78 : 0x8aa898, [Math.sin(i * 1.1) * 0.35, 0.3, -0.3 - i * 0.38])), // the coils
    part(G.cap(0.28, 0.7, 3, 8), 0x8aa898, [0, 0.75, 0.15], [-0.5, 0, 0]), // the raised neck
    part(G.cap(0.26, 0.34, 3, 8), 0x9ab8a8, [0, 1.18, 0.42], [Math.PI / 2 - 0.3, 0, 0]), // the head
    part(G.cone(0.14, 0.4, 6), 0x5a7468, [0, 1.12, 0.78], [Math.PI / 2, 0, 0]), // the jaw
    ...mirror((s) => [part(G.cone(0.05, 0.36, 5), FROST, [s * 0.14, 1.42, 0.3], [-0.6, 0, s * 0.3])]), // frozen horns
  ]);
  const glowGeo = mergeParts([
    part(G.sphere(0.06, 8, 6), glow(SIGNAL, 2.6), [0, 1.36, 0.52]), // the signal burning where its eyes were
    part(G.torus(0.2, 0.025, 4, 16), glow(SIGNAL, 1.8), [0, 0.75, 0.15], [Math.PI / 2 - 0.5, 0, 0]),
  ]);
  return { body, glow: glowGeo };
}

// ---------------------------------------------------------------------------
// The Last Warmth (the sky trial under the dying red sun): three pools of the sun's last warmth drift slowly
// over the frozen floor. In a pool your blows strike harder and you mend a little; a foe in one burns. Solid,
// normal-blended discs (added light vanished on bright floors), made once.
export function makeDracoTwist(m) {
  return m.def.twist === 'ember' ? new EmberPools(m) : null;
}
const POOL_R = 4.2, POOL_ORBIT = 11, POOL_SPEED = 0.16, POOL_POWER = 0.25, POOL_HEAL = 0.012, POOL_BURN = 10, POOL_TICK = 0.5;
class EmberPools {
  constructor(m) {
    this.m = m;
    this.g = new THREE.Group();
    this.mat = new THREE.MeshBasicMaterial({ color: 0xff8a4a, transparent: true, opacity: 0.4, depthWrite: false });
    this.rimMat = new THREE.MeshBasicMaterial({ color: 0xffd8a0, transparent: true, opacity: 0.85, depthWrite: false });
    this.pools = [0, 1, 2].map((i) => {
      const disc = new THREE.Mesh(new THREE.CircleGeometry(POOL_R, 40).rotateX(-Math.PI / 2), this.mat);
      const rim = new THREE.Mesh(new THREE.RingGeometry(POOL_R - 0.12, POOL_R, 40).rotateX(-Math.PI / 2), this.rimMat);
      disc.position.y = 0.05;
      rim.position.y = 0.06;
      const p = new THREE.Group();
      p.add(disc, rim);
      this.g.add(p);
      return { g: p, a: (i / 3) * TAU, x: 0, z: 0 };
    });
    this.tick = 0;
    m.scene.add(this.g);
    this.place(0);
    m.app.ui.banner('THE LAST WARMTH', 'The dying sun’s last warmth drifts over the frost · in it your blows strike harder and you mend · foes in it burn', 3.4, true);
  }

  place(dt) {
    for (const [i, P] of this.pools.entries()) {
      P.a += dt * POOL_SPEED * (i % 2 ? -1 : 1);
      const r = POOL_ORBIT * (0.55 + 0.45 * Math.sin(this.m.clock * 0.2 + i * 2.1));
      P.x = Math.cos(P.a) * r;
      P.z = Math.sin(P.a) * r;
      P.g.position.set(P.x, 0, P.z);
    }
  }

  warm(x, z) {
    return this.pools.some((P) => (x - P.x) ** 2 + (z - P.z) ** 2 < POOL_R * POOL_R);
  }

  update(dt) {
    const m = this.m, H = m.player;
    this.place(dt);
    this.mat.opacity = 0.36 + Math.sin(m.clock * 2.2) * 0.06;
    if (m.phase !== 'play') return;
    if (!H.dead && this.warm(H.x, H.z)) m.hp = Math.min(m.stats.maxHp, m.hp + m.stats.maxHp * POOL_HEAL * dt);
    this.tick -= dt;
    if (this.tick > 0) return;
    this.tick = POOL_TICK;
    for (const P of this.pools) {
      for (const e of m.query(P.x, P.z, POOL_R)) {
        if (e.dead || e.fixed) continue;
        m.hit(e, POOL_BURN * m.stats.dmg, 0, 0);
      }
    }
  }

  // the hero in the warmth strikes harder (mission.js asks: a twist's dmgMul)
  dmgMul() {
    const H = this.m.player;
    return this.warm(H.x, H.z) ? 1 + POOL_POWER : 1;
  }

  dispose() {
    this.m.scene.remove(this.g);
    this.g.traverse((o) => {
      if (o.geometry) o.geometry.dispose();
    });
    this.mat.dispose();
    this.rimMat.dispose();
  }
}
