// Lyra (World XII): the cradle of the first travellers, a white shore under bright blue Vega and two moons.
// The Silent Harp: the Harp of Vega once sang the routes between the stars, and every traveller found the
// way home by its song. The last of the Dark Coalition has come here and cut its strings: the routes are
// silent, and no one can find the way. Built from primitives like everything else (no model or texture
// files). As in draco.js: foes are merged vertex-coloured meshes drawn as instanced hordes (they face +Z);
// the silence stakes are fixed foes; the String-Cutter is a ground boss. The strings are solid,
// normal-blended light (added light vanished on bright floors, and Lyra's shore is bright).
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

// the harp's song: a warm lilac-gold; Vega's light: a blue-white; the Coalition's silence: a cold violet-black
export const SONG = 0xffd8a0, VEGA = 0xdce8ff, HUSH = 0x2a1e3a;
const LY = { stone: 0xd8d0e8, stone2: 0xa89ac8, silver: 0xe0e6f4, gold: 0xe8c078, robe: 0x3a2a5a, dark: 0x1a1428, blade: 0xb8b0d8 };

// ---------------------------------------------------------------------------
// The Hush: a wraith of the Coalition's silence, a hooded shape with no face, drifting low and quick.
export function hushGeo() {
  const body = mergeParts([
    part(G.cone(0.34, 1.1, 8), HUSH, [0, 0.95, 0], [Math.PI, 0, 0]), // the trailing shroud, point down
    part(G.sphere(0.24, 10, 8), LY.dark, [0, 1.52, 0.02]), // the hood
    part(G.cone(0.2, 0.3, 8), LY.dark, [0, 1.7, -0.08], [-0.5, 0, 0]), // its point
    ...mirror((s) => [limb([s * 0.22, 1.32, 0], [s * 0.42, 1.0, 0.24], 0.05, HUSH)]), // thin arms reaching
  ]);
  const glowGeo = mergeParts([
    part(G.torus(0.12, 0.02, 4, 16), glow(0xb08aff, 2.2), [0, 1.5, 0.2]), // the hollow where a face should be
    part(G.sphere(0.04, 6, 4), glow(0xb08aff, 2.6), [0, 1.5, 0.2]),
  ]);
  return { body, glow: glowGeo };
}

// The Cutter: a Coalition soldier sent to cut the strings, in a dark coat with a cowl, a blade of silence in
// each hand. Slow and hard to put down.
export function cutterGeo() {
  const { robe, dark, silver, blade } = LY;
  const body = mergeParts([
    ...mirror((s) => [
      limb([s * 0.15, 0.84, 0], [s * 0.18, 0.08, 0.06], 0.11, dark), // the legs
      part(G.box(0.18, 0.1, 0.3), dark, [s * 0.18, 0.05, 0.08]), // boots
      limb([s * 0.34, 1.42, 0], [s * 0.46, 0.98, 0.24], 0.09, robe), // the arms
      part(G.box(0.05, 0.9, 0.12), blade, [s * 0.5, 0.95, 0.5], [0.9, 0, s * 0.1]), // the blades
    ]),
    part(G.cap(0.3, 0.52, 3, 10), robe, [0, 1.14, 0]), // the coat
    part(G.cone(0.42, 0.7, 8), robe, [0, 0.6, 0]), // its skirts
    part(G.sphere(0.2, 10, 8), dark, [0, 1.72, 0]), // the cowled head
    part(G.cone(0.24, 0.32, 8), robe, [0, 1.88, -0.06], [-0.3, 0, 0]), // the cowl
    part(G.torus(0.26, 0.04, 4, 18), silver, [0, 1.45, 0], [Math.PI / 2, 0, 0]), // a silver collar
  ]);
  const glowGeo = mergeParts([
    part(G.box(0.16, 0.03, 0.03), glow(0xb08aff, 2.4), [0, 1.73, 0.19]), // the slit of its eyes
    ...mirror((s) => [part(G.box(0.02, 0.8, 0.02), glow(0xb08aff, 1.8), [s * 0.5, 0.96, 0.56], [0.9, 0, s * 0.1])]), // the blades' edges
  ]);
  return { body, glow: glowGeo };
}

// a silence stake of the Broken Strings (the second stage): a black spike driven into the root of a string,
// iron bands round it and the silence pooling at its tip; break all three and the Stake-Warden comes
export function stakeGeo() {
  const { dark, silver } = LY;
  const body = mergeParts([
    part(G.cyl(1.4, 1.7, 0.45, 8), LY.stone2, [0, 0.22, 0]), // the string's root, broken
    part(G.cone(0.75, 5.4, 6), HUSH, [0, 3.1, 0]), // the stake
    part(G.torus(0.62, 0.08, 4, 18), dark, [0, 1.4, 0], [Math.PI / 2, 0, 0]),
    part(G.torus(0.45, 0.07, 4, 16), dark, [0, 2.8, 0], [Math.PI / 2, 0, 0]),
    part(G.torus(0.3, 0.05, 4, 14), silver, [0, 4.1, 0], [Math.PI / 2, 0, 0]),
    ...[0, 1, 2].map((i) => part(G.box(0.08, 1.6, 0.08), LY.gold, [Math.cos((i / 3) * TAU) * 1.2, 0.8, Math.sin((i / 3) * TAU) * 1.2], [0, 0, 0.6])), // the cut string's ends, curling
  ]);
  const glowGeo = mergeParts([
    part(G.sphere(0.36, 12, 8), glow(0xb08aff, 2.6), [0, 5.9, 0]), // the silence it drinks
    part(G.box(0.05, 4.2, 0.05), glow(0xb08aff, 1.6), [0.5, 2.9, 0.3]),
    part(G.box(0.05, 4.2, 0.05), glow(0xb08aff, 1.6), [-0.5, 2.9, 0.3]),
  ]);
  return { body, glow: glowGeo };
}

// ---------------------------------------------------------------------------
// The String-Cutter: the last of the Dark Coalition, come to Lyra to silence the harp. A tall hooded shape
// in a coat of the dark between stars, a pair of great shears of silence in its hands, and the cut ends of
// the strings trailing from it like trophies. It fights as the great ground bosses do (mission.js).
export function makeStringCutter() {
  const group = new THREE.Group(), inner = new THREE.Group();
  group.add(inner);
  const coat = new THREE.MeshStandardMaterial({ color: LY.robe, roughness: 0.7, side: THREE.DoubleSide, emissive: new THREE.Color(0x0e0a18), emissiveIntensity: 0.4 });
  const dark = new THREE.MeshStandardMaterial({ color: LY.dark, roughness: 0.6, emissive: new THREE.Color(0x0a0814), emissiveIntensity: 0.4 });
  const steel = new THREE.MeshStandardMaterial({ color: LY.blade, metalness: 0.75, roughness: 0.25, emissive: new THREE.Color(0x1a1430), emissiveIntensity: 0.4 });
  const gold = new THREE.MeshStandardMaterial({ color: LY.gold, metalness: 0.7, roughness: 0.3, emissive: new THREE.Color(0x2a2010), emissiveIntensity: 0.4 });
  const hushMat = new THREE.MeshBasicMaterial({ color: glow(0xb08aff, 2.6) });
  const add = (geo, mat, x, y, z, parent = inner) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    parent.add(m);
    return m;
  };
  // the coat to the ground, the body, the hood and the empty face
  add(new THREE.CylinderGeometry(0.7, 1.7, 3.6, 16, 1, true), coat, 0, 1.8, 0);
  add(G.cap(0.75, 1.3, 4, 12), dark, 0, 3.2, 0);
  const head = new THREE.Group();
  head.position.set(0, 4.5, 0.1);
  inner.add(head);
  add(G.sphere(0.55, 14, 10), dark, 0, 0, 0, head);
  add(G.cone(0.6, 0.9, 10), coat, 0, 0.45, -0.18, head).rotation.x = -0.35;
  const face = add(G.torus(0.24, 0.05, 6, 20), hushMat, 0, -0.02, 0.45, head);
  // the arms and the great shears, their blades opening and closing
  for (const s of [-1, 1]) add(G.cap(0.2, 1.3, 3, 8), coat, s * 1.0, 3.2, 0.25).rotation.z = s * 0.4;
  const shears = new THREE.Group();
  shears.position.set(0, 2.6, 1.0);
  inner.add(shears);
  add(G.torus(0.22, 0.06, 6, 16), gold, -0.25, 0, 0, shears);
  add(G.torus(0.22, 0.06, 6, 16), gold, 0.25, 0, 0, shears);
  const bladeA = new THREE.Group(), bladeB = new THREE.Group();
  shears.add(bladeA, bladeB);
  add(G.box(0.12, 2.6, 0.06), steel, 0, 1.4, 0, bladeA);
  add(G.box(0.12, 2.6, 0.06), steel, 0, 1.4, 0, bladeB);
  // the cut ends of the strings, trailing from its back like trophies
  const strands = [];
  const songMat = new THREE.MeshBasicMaterial({ color: glow(SONG, 1.6) });
  for (let i = 0; i < 5; i++) strands.push(add(G.box(0.04, 2.4, 0.04), songMat, (i - 2) * 0.25, 2.4, -0.7));
  // silence pooling round its feet (solid, not added light: Lyra's shore is bright)
  const pool = add(new THREE.CircleGeometry(2.6, 36).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x2a1e3a, transparent: true, opacity: 0.4, depthWrite: false }), 0, 0.03, 0);
  const mats = [coat, dark, steel, gold];
  const update = (B, t) => {
    const f = B.flash > 0 ? 0.6 : 0, rage = B.hp < B.max * 0.5;
    for (const m of mats) m.emissiveIntensity = 0.4 + f + (rage ? 0.15 + Math.sin(t * 8) * 0.08 : 0);
    inner.position.y = Math.sin(t * 1.5) * 0.08;
    head.rotation.y = Math.sin(t * 0.8) * 0.3;
    const cut = Math.abs(Math.sin(t * (rage ? 4 : 2))) * 0.5;
    bladeA.rotation.z = cut;
    bladeB.rotation.z = -cut;
    face.scale.setScalar(1 + Math.sin(t * 3) * 0.1);
    strands.forEach((sx, i) => (sx.rotation.z = Math.sin(t * 1.4 + i) * 0.25));
    pool.material.opacity = 0.34 + Math.sin(t * 2) * 0.06 + (rage ? 0.1 : 0);
  };
  return { group, inner, update, armoured: true };
}

// ---------------------------------------------------------------------------
// bright Vega over Lyra, its blue-white disc low over the far side, and the two moons
function vega(scene, pos) {
  const g = new THREE.Group(), map = softDot();
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, color: new THREE.Color(VEGA), transparent: true, opacity: 0.45, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  s.scale.setScalar(50);
  s.position.copy(pos);
  const disc = new THREE.Mesh(new THREE.CircleGeometry(8, 32), new THREE.MeshBasicMaterial({ color: glow(0xeaf2ff, 1.5), fog: false }));
  disc.position.copy(pos);
  disc.lookAt(0, pos.y * 0.4, 0);
  const moon = (x, y, r) => {
    const m = new THREE.Mesh(new THREE.CircleGeometry(r, 24), new THREE.MeshBasicMaterial({ color: 0xe8dcff, fog: false }));
    m.position.set(pos.x + x, pos.y + y, pos.z + 10);
    m.lookAt(0, m.position.y * 0.4, 0);
    return m;
  };
  g.add(s, disc, moon(-34, 14, 3), moon(26, 22, 2.2));
  scene.add(g);
  return (dt, t) => (s.material.opacity = 0.42 + Math.sin(t * 0.8) * 0.05);
}
// a harp string of light across the sky beyond the wall: long, thin and solid, humming (its light pulses)
function skyStrings(scene, z, n, cut) {
  const mats = [], g = new THREE.Group();
  for (let i = 0; i < n; i++) {
    const m = new THREE.MeshBasicMaterial({ color: SONG, transparent: true, opacity: 0.85, fog: false });
    mats.push(m);
    const len = cut && i % 2 ? 20 : 60;
    const s = new THREE.Mesh(new THREE.BoxGeometry(0.25, len, 0.25), m);
    s.position.set(-30 + (i / (n - 1)) * 60, len / 2 + (cut && i % 2 ? 22 : 0), z);
    g.add(s);
  }
  scene.add(g);
  return (dt, t) => mats.forEach((m, i) => (m.opacity = 0.6 + Math.sin(t * 2 + i) * 0.2));
}
// motes of the harp's song drifting up
function songMotes(scene, col, n, size) {
  const P = new Float32Array(n * 3), seed = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    P.set([rand(-24, 24), rand(0, 7), rand(-24, 24)], i * 3);
    seed[i] = rand(0.2, 0.5);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(P, 3));
  const pts = new THREE.Points(geo, new THREE.PointsMaterial({ color: glow(col, 1.1), size, transparent: true, opacity: 0.6, depthWrite: false }));
  pts.frustumCulled = false;
  scene.add(pts);
  return (dt, t, px = 0, pz = 0) => {
    const A = geo.attributes.position;
    for (let i = 0; i < n; i++) {
      let y = A.getY(i) + seed[i] * dt;
      if (y > 7) y -= 7;
      A.setY(i, y);
    }
    A.needsUpdate = true;
    pts.position.set(px, 0, pz);
  };
}
// props: a broken pillar of the first harbour, a fallen string lying on the sand, an arch's footing
function brokenPillar() {
  const h = rand(0.8, 1.6);
  return { geo: mergeParts([part(G.cyl(0.42, 0.5, h, 10), LY.stone, [0, h / 2, 0]), part(G.cyl(0.55, 0.55, 0.16, 10), LY.stone2, [0, 0.08, 0])]), glow: mergeParts([part(G.torus(0.44, 0.03, 4, 16), glow(SONG, 1.6), [0, h * 0.6, 0], [Math.PI / 2, 0, 0])]), r: 0.7 };
}
function fallenString() {
  const L = rand(2.2, 3.6);
  return { geo: mergeParts([part(G.box(0.3, 0.12, 0.3), LY.gold, [L / 2, 0.06, 0]), part(G.box(0.3, 0.12, 0.3), LY.gold, [-L / 2, 0.06, 0])]), glow: mergeParts([part(G.box(L, 0.05, 0.05), glow(SONG, 1.8), [0, 0.1, 0])]), r: 0.6 };
}
function archFoot() {
  return { geo: mergeParts([part(G.box(0.9, 1.4, 0.9), LY.stone, [0, 0.7, 0]), part(G.box(1.1, 0.2, 1.1), LY.stone2, [0, 1.5, 0])]), glow: mergeParts([part(G.oct(0.12), glow(VEGA, 2.2), [0, 1.75, 0])]), r: 0.8 };
}
function scatter(scene, R, obs, avoid, h, n, make, solid, gmat) {
  for (let i = 0; i < n; i++) {
    const p = make(i);
    const spot = h.freeSpot(R, obs, avoid, 8, p.r);
    if (spot) h.placeProp(scene, obs, p.geo, p.glow, solid, gmat, spot[0], spot[1], rand(0, TAU), p.r);
  }
}
const mats = () => [new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.1, flatShading: true, emissive: 0x141020 }), new THREE.MeshBasicMaterial({ vertexColors: true })];

// I · Vega Shore: the first harbour's white shore, broken pillars and cut strings lying on the sand, Vega low
// over the sea and the harp's strings far off, some of them cut
export function decorVegashore(scene, R, obs, avoid, h) {
  const anim = [], [solid, gmat] = mats();
  scatter(scene, R, obs, avoid, h, 16, (i) => (i % 3 === 2 ? fallenString() : brokenPillar()), solid, gmat);
  anim.push(vega(scene, new THREE.Vector3(-30, 50, -210)));
  anim.push(skyStrings(scene, -(R + 40), 9, true));
  anim.push(songMotes(scene, SONG, 80, 0.1));
  return (dt, t, px, pz) => anim.forEach((f) => f(dt, t, px, pz));
}
// II · The Broken Strings: the Elder Arches where the strings were anchored, their footings about the floor,
// the arches rising beyond the wall with the cut strings hanging from them
export function decorElderarches(scene, R, obs, avoid, h) {
  const anim = [], [solid, gmat] = mats();
  scatter(scene, R, obs, avoid, h, 12, (i) => (i % 2 ? archFoot() : brokenPillar()), solid, gmat);
  const arches = mergeParts(Array.from({ length: 5 }, (_, i) => {
    const x = -24 + i * 12;
    return [part(G.box(2, 22, 2), LY.stone, [x - 4, 11, 0]), part(G.box(2, 22, 2), LY.stone, [x + 4, 11, 0]), part(G.box(10, 2, 2), LY.stone2, [x, 22, 0])];
  }).flat());
  const am = new THREE.Mesh(arches, solid);
  am.position.set(0, 0, -(R + 12));
  scene.add(am);
  anim.push(vega(scene, new THREE.Vector3(40, 46, -210)));
  anim.push(skyStrings(scene, -(R + 13), 7, true));
  anim.push(songMotes(scene, SONG, 70, 0.1));
  return (dt, t, px, pz) => anim.forEach((f) => f(dt, t, px, pz));
}
// III · The Harp of Vega: the great harp's frame rising beyond the far wall, its strings hanging cut, pillars
// of the first travellers round the floor, Vega right overhead
export function decorHarpofvega(scene, R, obs, avoid, h) {
  const anim = [], [solid, gmat] = mats();
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * TAU, d = R - 6, x = Math.cos(a) * d, z = Math.sin(a) * d;
    if (avoid.some(([ax, az]) => Math.hypot(ax - x, az - z) < 4)) continue;
    const p = brokenPillar();
    h.placeProp(scene, obs, p.geo, p.glow, solid, gmat, x, z, 0, p.r);
  }
  scatter(scene, R, obs, avoid, h, 6, () => fallenString(), solid, gmat);
  // the harp's frame: two great arms and the crossbar, gold over pale stone
  const frame = mergeParts([
    part(G.box(3, 40, 3), LY.stone, [-18, 20, 0], [0, 0, 0.18]),
    part(G.box(3, 34, 3), LY.stone, [18, 17, 0], [0, 0, -0.1]),
    part(G.box(40, 3, 3), LY.gold, [0, 39, 0], [0, 0, -0.06]),
    part(G.sphere(3, 10, 8), LY.gold, [-21.5, 40, 0]),
  ]);
  const fm = new THREE.Mesh(frame, solid);
  fm.position.set(0, 0, -(R + 14));
  scene.add(fm);
  anim.push(skyStrings(scene, -(R + 14), 11, true));
  anim.push(vega(scene, new THREE.Vector3(0, 80, -220)));
  anim.push(songMotes(scene, SONG, 100, 0.11));
  return (dt, t, px, pz) => anim.forEach((f) => f(dt, t, px, pz));
}

// the grounds' fine detail (512 tiles, every pattern repeating within 512)
// Vega Shore: white sand in long soft ripples
export function lyraShoreGround(n, m, x, y) {
  const rip = Math.sin(((x * 0.6 + y + n * 50) / 512) * Math.PI * 2 * 9) * 0.5 + 0.5;
  return 0.9 + rip * 0.06 + (m - 0.5) * 0.08;
}
// the Elder Arches: pale flagstones, a string of gold inlaid every few
export function lyraArchGround(n, m, x, y) {
  const seam = x % 64 < 2 || y % 64 < 2 ? -0.1 : 0;
  const inlay = x % 128 > 62 && x % 128 < 66 ? 0.08 : 0;
  return 0.9 + (m - 0.5) * 0.08 + seam + inlay;
}
// the Harp of Vega: rings spreading out like a struck string's sound
export function lyraHarpGround(n, m, x, y) {
  const d = Math.hypot(x - 256, y - 256), ring = Math.abs(Math.sin(d * 0.09 + n * 2)) < 0.06 ? 0.1 : 0;
  return 0.88 + (m - 0.5) * 0.08 + ring;
}

// ---------------------------------------------------------------------------
// the Silent Choir's hunter (the panic stage): the Hush itself, a great hooded wraith with no face
export function choirGeo() {
  const body = mergeParts([
    part(G.cone(0.5, 1.6, 10), HUSH, [0, 1.1, 0], [Math.PI, 0, 0]),
    part(G.sphere(0.34, 12, 10), LY.dark, [0, 1.95, 0]),
    part(G.cone(0.3, 0.45, 10), LY.dark, [0, 2.2, -0.12], [-0.5, 0, 0]),
    ...mirror((s) => [limb([s * 0.3, 1.7, 0], [s * 0.62, 1.3, 0.4], 0.07, HUSH)]),
  ]);
  const glowGeo = mergeParts([part(G.torus(0.17, 0.03, 4, 18), glow(0xb08aff, 2.4), [0, 1.93, 0.28])]);
  return { body, glow: glowGeo };
}

// ---------------------------------------------------------------------------
// The Singing Strings (the sky trial under Vega): three strings of light turn slowly round the floor like the
// hands of a clock. A foe a string passes over is struck; standing by a string, your blows strike harder.
// Solid, normal-blended bars, made once.
export function makeLyraTwist(m) {
  return m.def.twist === 'strings' ? new SingingStrings(m) : null;
}
const STR_LEN = 30, STR_W = 1.2, STR_SPEED = 0.35, STR_DMG = 12, STR_TICK = 0.4, STR_POWER = 0.25;
class SingingStrings {
  constructor(m) {
    this.m = m;
    this.g = new THREE.Group();
    this.mat = new THREE.MeshBasicMaterial({ color: SONG, transparent: true, opacity: 0.75, depthWrite: false });
    this.bars = [0, 1, 2].map((i) => {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(STR_LEN * 2, 0.08, 0.3), this.mat);
      bar.position.y = 0.12;
      this.g.add(bar);
      return { bar, a: (i / 3) * Math.PI };
    });
    this.tick = 0;
    this.spin = 0;
    m.scene.add(this.g);
    m.app.ui.banner('THE SINGING STRINGS', 'Three strings of the harp turn round the floor · a foe they pass is struck · by a string your blows strike harder', 3.4, true);
  }

  // how far a point is from a string (the string a line through the middle at angle a)
  near(x, z) {
    for (const B of this.bars) {
      const a = B.a + this.spin, d = Math.abs(-Math.sin(a) * x + Math.cos(a) * z);
      if (d < STR_W && Math.hypot(x, z) < STR_LEN) return true;
    }
    return false;
  }

  update(dt) {
    const m = this.m;
    this.spin += dt * STR_SPEED;
    for (const B of this.bars) B.bar.rotation.y = -(B.a + this.spin);
    this.mat.opacity = 0.65 + Math.sin(m.clock * 4) * 0.1;
    if (m.phase !== 'play') return;
    this.tick -= dt;
    if (this.tick > 0) return;
    this.tick = STR_TICK;
    for (const e of m.enemies) {
      if (e.dead || e.fixed) continue;
      if (this.near(e.x, e.z)) m.hit(e, STR_DMG * m.stats.dmg, 0, 0);
    }
  }

  dmgMul() {
    const H = this.m.player;
    return this.near(H.x, H.z) ? 1 + STR_POWER : 1;
  }

  dispose() {
    this.m.scene.remove(this.g);
    this.g.traverse((o) => o.geometry && o.geometry.dispose());
    this.mat.dispose();
  }
}
