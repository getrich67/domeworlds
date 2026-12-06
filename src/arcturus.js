// Arcturus (World XIII): the healers' star, an orange giant over temples of white stone and glass. The Fevered
// Light: a shard of the False Light (the Ancient A.I. the Pleiades broke) slipped away and hid in Arcturus's
// healing temples. It turns healing into harm: what falls rises again, fevered and stronger. Built from primitives
// like everything else (no model or texture files). As in lyra.js: foes are merged vertex-coloured meshes drawn as
// instanced hordes (they face +Z); the fever crucibles are fixed foes; the Fever Engine is a ground boss. The
// healing light is teal, the fever a magenta-red, both solid where they lie on the pale stone (added light
// vanishes on a bright floor).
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
  ico: (r) => new THREE.IcosahedronGeometry(r, 0),
};
const V = (a) => new THREE.Vector3(...a);
const UP = new THREE.Vector3(0, 1, 0);
function limb(a, b, r, color) {
  const A = V(a), B = V(b), d = B.clone().sub(A), L = d.length();
  const e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, d.normalize()));
  return part(G.cap(r, Math.max(0.01, L - 2 * r), 2, 6), color, A.add(B).multiplyScalar(0.5).toArray(), [e.x, e.y, e.z]);
}
const mirror = (fn) => [...fn(1), ...fn(-1)];

// the healing light: a clear teal; the fever: a hot magenta-red; Arcturus: an orange giant
export const MEND = 0x8affd8, FEVER = 0xff2ec4, SUN = 0xffa860; // (the fever a clear magenta: a coral one read as the red meteor warnings)
const AR = { stone: 0xe8dcc8, stone2: 0xb8a488, glass: 0xbfeee6, gold: 0xe8b860, robe: 0xf0e8dc, stain: 0x8a2a4a, dark: 0x3a1a2a, shell: 0xd8c8b8 };

// ---------------------------------------------------------------------------
// The Feverling: one of the temples' little healing drones, a glass bell with gold fins that once carried
// the light to the sick. The fever has got into it: its core burns magenta and it dives at the living.
export function feverlingGeo() {
  const body = mergeParts([
    part(G.sphere(0.3, 12, 8), AR.glass, [0, 1.1, 0], [0, 0, 0], [1, 0.8, 1]), // the glass bell
    part(G.torus(0.3, 0.05, 4, 16), AR.gold, [0, 1.02, 0], [Math.PI / 2, 0, 0]), // its gold band
    ...mirror((s) => [part(G.box(0.36, 0.04, 0.16), AR.gold, [s * 0.4, 1.06, -0.04], [0, 0, s * 0.35])]), // the fins
    part(G.cone(0.12, 0.3, 6), AR.gold, [0, 0.78, 0], [Math.PI, 0, 0]), // the point it once healed with
  ]);
  const glowGeo = mergeParts([
    part(G.sphere(0.15, 8, 6), glow(FEVER, 2.4), [0, 1.1, 0.04]), // the fevered core
    part(G.sphere(0.05, 6, 4), glow(FEVER, 2.6), [0, 0.64, 0]),
  ]);
  return { body, glow: glowGeo };
}

// The Mender: a healer of the temples, still in white, still carrying the glass staff, but the fever has
// turned the healing round: its staff mends the foes around it. Slow, hard to put down, and first to break.
export function menderGeo() {
  const { robe, stain, gold, glass } = AR;
  const body = mergeParts([
    part(G.cone(0.46, 1.3, 10), robe, [0, 0.66, 0]), // the long robe
    part(G.cone(0.47, 0.34, 10), stain, [0, 0.17, 0]), // its hem, stained by the fever
    part(G.cap(0.26, 0.5, 3, 10), robe, [0, 1.36, 0]), // the body
    part(G.sphere(0.2, 10, 8), AR.shell, [0, 1.86, 0]), // the head
    part(G.cone(0.26, 0.42, 10), robe, [0, 2.0, -0.04], [-0.25, 0, 0]), // the hood
    part(G.torus(0.24, 0.04, 4, 18), gold, [0, 1.6, 0], [Math.PI / 2, 0, 0]), // a gold collar
    ...mirror((s) => [limb([s * 0.28, 1.56, 0], [s * 0.42, 1.1, 0.22], 0.08, robe)]), // the arms
    part(G.cyl(0.035, 0.035, 2.2, 6), gold, [0.46, 1.1, 0.3]), // the staff
    part(G.sphere(0.13, 10, 8), glass, [0.46, 2.24, 0.3]), // its glass head
  ]);
  const glowGeo = mergeParts([
    part(G.sphere(0.08, 8, 6), glow(FEVER, 2.4), [0.46, 2.24, 0.3]), // the fever in the staff
    part(G.box(0.14, 0.03, 0.03), glow(FEVER, 2.2), [0, 1.88, 0.19]), // its eyes
    part(G.torus(0.2, 0.02, 4, 16), glow(MEND, 1.6), [0.46, 2.24, 0.3], [Math.PI / 2, 0, 0]), // the healing it twists
  ]);
  return { body, glow: glowGeo };
}

// a fever crucible of the Fevered Wards (the second stage): a temple's healing vat on a stone base, the fever
// boiling inside its glass; break all three and the Ward-Keeper comes
export function crucibleGeo() {
  const { stone, stone2, gold, glass } = AR;
  const body = mergeParts([
    part(G.cyl(1.6, 1.9, 0.6, 10), stone2, [0, 0.3, 0]), // the base
    part(G.cyl(1.3, 1.5, 0.5, 10), stone, [0, 0.85, 0]),
    part(G.cyl(1.1, 0.9, 3.0, 12), glass, [0, 2.6, 0]), // the glass vat
    part(G.torus(1.1, 0.09, 4, 20), gold, [0, 4.1, 0], [Math.PI / 2, 0, 0]), // its rim
    part(G.torus(0.95, 0.07, 4, 20), gold, [0, 1.3, 0], [Math.PI / 2, 0, 0]),
    ...[0, 1, 2, 3].map((i) => part(G.box(0.12, 3.2, 0.12), gold, [Math.cos((i / 4) * TAU + 0.4) * 1.12, 2.6, Math.sin((i / 4) * TAU + 0.4) * 1.12])), // gold ribs
  ]);
  const glowGeo = mergeParts([
    part(G.cyl(0.85, 0.7, 2.4, 12), glow(FEVER, 1.6), [0, 2.4, 0]), // the boiling fever
    part(G.sphere(0.4, 10, 8), glow(FEVER, 2.6), [0, 4.4, 0]), // a bubble breaking at the top
  ]);
  return { body, glow: glowGeo };
}

// ---------------------------------------------------------------------------
// The Fever Engine: the False Light's last shard, grown into the heart of Arcturus's greatest temple. A great
// glass heart on a ring of stone, gold ribs round it, the fever beating inside where the healing light once
// did, and rings of glass turning round it. It fights as the great ground bosses do (mission.js).
export function makeFeverEngine() {
  const group = new THREE.Group(), inner = new THREE.Group();
  group.add(inner);
  const stone = new THREE.MeshStandardMaterial({ color: AR.stone2, roughness: 0.8, emissive: new THREE.Color(0x1a1008), emissiveIntensity: 0.4 });
  const gold = new THREE.MeshStandardMaterial({ color: AR.gold, metalness: 0.7, roughness: 0.3, emissive: new THREE.Color(0x2a1a08), emissiveIntensity: 0.4 });
  const glass = new THREE.MeshStandardMaterial({ color: AR.glass, metalness: 0.2, roughness: 0.15, transparent: true, opacity: 0.55, emissive: new THREE.Color(0x1a3a34), emissiveIntensity: 0.5, depthWrite: false });
  const fever = new THREE.MeshBasicMaterial({ color: glow(FEVER, 2.4) });
  const mend = new THREE.MeshBasicMaterial({ color: glow(MEND, 1.6) });
  const add = (geo, mat, x, y, z, parent = inner) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    parent.add(m);
    return m;
  };
  // the stone ring it stands on, its legs of gold
  add(G.cyl(2.2, 2.6, 0.7, 16), stone, 0, 0.35, 0);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU;
    add(G.cap(0.18, 1.6, 3, 8), gold, Math.cos(a) * 1.6, 1.4, Math.sin(a) * 1.6).rotation.set(Math.sin(a) * 0.35, 0, -Math.cos(a) * 0.35);
  }
  // the heart: the fever inside, the glass round it, gold ribs over it
  const heart = new THREE.Group();
  heart.position.y = 3.6;
  inner.add(heart);
  const core = add(G.ico(0.95), fever, 0, 0, 0, heart);
  add(G.sphere(1.6, 18, 14), glass, 0, 0, 0, heart);
  for (let i = 0; i < 4; i++) add(G.torus(1.62, 0.08, 4, 28), gold, 0, 0, 0, heart).rotation.set(Math.PI / 2, (i / 4) * Math.PI, 0);
  // the old healing light, a thin ring still turning round the heart, and two rings of glass
  const halo = add(G.torus(2.3, 0.05, 4, 40), mend, 0, 3.6, 0);
  halo.rotation.x = Math.PI / 2;
  const ringA = add(G.torus(2.9, 0.12, 4, 40), glass, 0, 3.6, 0);
  const ringB = add(G.torus(3.3, 0.1, 4, 40), gold, 0, 3.6, 0);
  // the fever pooling round its feet (solid: Arcturus's stone is pale)
  const pool = add(new THREE.CircleGeometry(3.2, 36).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x8a1a3a, transparent: true, opacity: 0.35, depthWrite: false }), 0, 0.04, 0);
  const mats = [stone, gold, glass];
  const update = (B, t) => {
    const f = B.flash > 0 ? 0.6 : 0, rage = B.hp < B.max * 0.5;
    for (const m of mats) m.emissiveIntensity = 0.4 + f + (rage ? 0.15 + Math.sin(t * 8) * 0.08 : 0);
    // the heart beats: faster when it rages
    const beat = Math.pow(Math.max(0, Math.sin(t * (rage ? 5.5 : 3.2))), 6);
    core.scale.setScalar(1 + beat * 0.35);
    heart.position.y = 3.6 + Math.sin(t * 1.2) * 0.12;
    heart.rotation.y = t * 0.4;
    ringA.rotation.set(Math.PI / 2 + Math.sin(t * 0.7) * 0.5, t * 0.5, 0);
    ringB.rotation.set(Math.PI / 2 + Math.cos(t * 0.6) * 0.4, -t * 0.35, 0);
    halo.scale.setScalar(rage ? 0.85 + Math.sin(t * 7) * 0.05 : 1);
    pool.material.opacity = 0.3 + beat * 0.15 + (rage ? 0.1 : 0);
  };
  return { group, inner, update, armoured: true };
}

// ---------------------------------------------------------------------------
// Arcturus over the temples: a great orange disc low over the far side, its glow wide and warm
function arcturusSun(scene, pos, size = 1) {
  const g = new THREE.Group(), map = softDot();
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, color: new THREE.Color(SUN), transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  s.scale.setScalar(70 * size);
  s.position.copy(pos);
  const disc = new THREE.Mesh(new THREE.CircleGeometry(13 * size, 40), new THREE.MeshBasicMaterial({ color: glow(0xffc890, 1.5), fog: false }));
  disc.position.copy(pos);
  disc.lookAt(0, pos.y * 0.4, 0);
  g.add(s, disc);
  scene.add(g);
  return (dt, t) => (s.material.opacity = 0.46 + Math.sin(t * 0.6) * 0.05);
}
// the temples' white towers beyond the wall, each crowned with a dome of glass that still holds the healing
// light (or, where the fever has taken it, its magenta)
function templeLine(scene, z, n, solid) {
  const parts = [], lights = [];
  for (let i = 0; i < n; i++) {
    const x = -42 + (i / (n - 1)) * 84, h = 14 + (i % 3) * 6;
    parts.push(part(G.cyl(2.2, 2.8, h, 10), AR.stone, [x, h / 2, 0]), part(G.cyl(3.2, 3.2, 1, 10), AR.stone2, [x, h, 0]));
    lights.push([x, h + 2.4, i % 3 === 1]);
  }
  const m = new THREE.Mesh(mergeParts(parts), solid);
  m.position.z = z;
  scene.add(m);
  const mats = [];
  for (const [x, y, fev] of lights) {
    const mat = new THREE.MeshBasicMaterial({ color: fev ? FEVER : MEND, transparent: true, opacity: 0.85, fog: false });
    mats.push([mat, fev]);
    const d = new THREE.Mesh(new THREE.SphereGeometry(2.6, 14, 10, 0, TAU, 0, Math.PI / 2), mat);
    d.position.set(x, y - 1.4, z);
    scene.add(d);
  }
  return (dt, t) => mats.forEach(([mat, fev], i) => (mat.opacity = fev ? 0.7 + Math.pow(Math.max(0, Math.sin(t * 3 + i)), 6) * 0.3 : 0.75 + Math.sin(t * 1.2 + i) * 0.1));
}
// motes drifting up: the healing light, with sparks of fever among them
function motes(scene, n, size) {
  const P = new Float32Array(n * 3), C = new Float32Array(n * 3), seed = new Float32Array(n);
  const a = new THREE.Color(glow(MEND, 1.1)), b = new THREE.Color(glow(FEVER, 1.2));
  for (let i = 0; i < n; i++) {
    P.set([rand(-24, 24), rand(0, 7), rand(-24, 24)], i * 3);
    const c = i % 4 === 0 ? b : a;
    C.set([c.r, c.g, c.b], i * 3);
    seed[i] = rand(0.2, 0.5);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(P, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(C, 3));
  const pts = new THREE.Points(geo, new THREE.PointsMaterial({ vertexColors: true, size, transparent: true, opacity: 0.6, depthWrite: false }));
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
// props: a temple pillar with its glass cap, a healing basin, a glass bed of the wards
function templePillar() {
  const h = rand(1.0, 1.8), fev = Math.random() < 0.3;
  return { geo: mergeParts([part(G.cyl(0.4, 0.48, h, 10), AR.stone, [0, h / 2, 0]), part(G.cyl(0.56, 0.56, 0.16, 10), AR.stone2, [0, 0.08, 0]), part(G.torus(0.42, 0.05, 4, 16), AR.gold, [0, h, 0], [Math.PI / 2, 0, 0])]), glow: mergeParts([part(G.sphere(0.24, 10, 8), glow(fev ? FEVER : MEND, 1.8), [0, h + 0.2, 0])]), r: 0.7 };
}
function basin() {
  return { geo: mergeParts([part(G.cyl(0.9, 0.7, 0.5, 12), AR.stone2, [0, 0.25, 0]), part(G.torus(0.86, 0.08, 4, 20), AR.gold, [0, 0.5, 0], [Math.PI / 2, 0, 0])]), glow: mergeParts([part(G.cyl(0.78, 0.78, 0.04, 16), glow(Math.random() < 0.4 ? FEVER : MEND, 1.4), [0, 0.46, 0])]), r: 1.0 };
}
function glassBed() {
  return { geo: mergeParts([part(G.box(1.0, 0.4, 2.0), AR.stone, [0, 0.2, 0]), part(G.box(0.9, 0.12, 1.9), AR.glass, [0, 0.46, 0]), part(G.box(1.0, 0.5, 0.12), AR.stone2, [0, 0.45, -0.95])]), glow: mergeParts([part(G.box(0.7, 0.04, 1.5), glow(FEVER, 1.3), [0, 0.54, 0.05])]), r: 1.1 };
}
function scatter(scene, R, obs, avoid, h, n, make, solid, gmat) {
  for (let i = 0; i < n; i++) {
    const p = make(i);
    const spot = h.freeSpot(R, obs, avoid, 8, p.r);
    if (spot) h.placeProp(scene, obs, p.geo, p.glow, solid, gmat, spot[0], spot[1], rand(0, TAU), p.r);
  }
}
const mats = () => [new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.1, flatShading: true, emissive: 0x18100a }), new THREE.MeshBasicMaterial({ vertexColors: true })];

// I · The Mending Steps: the temples' wide white steps, pillars with their glass caps and healing basins, the
// temple towers beyond the wall, a few of their domes already fevered, Arcturus low and huge
export function decorMendsteps(scene, R, obs, avoid, h) {
  const anim = [], [solid, gmat] = mats();
  scatter(scene, R, obs, avoid, h, 15, (i) => (i % 3 === 2 ? basin() : templePillar()), solid, gmat);
  anim.push(arcturusSun(scene, new THREE.Vector3(-40, 44, -210), 1.1));
  anim.push(templeLine(scene, -(R + 22), 7, solid));
  anim.push(motes(scene, 80, 0.1));
  return (dt, t, px, pz) => anim.forEach((f) => f(dt, t, px, pz));
}
// II · The Fevered Wards: the healing halls where the sick were laid on beds of glass, the beds fevered now, the
// halls' long colonnade beyond the wall
export function decorFeverwards(scene, R, obs, avoid, h) {
  const anim = [], [solid, gmat] = mats();
  scatter(scene, R, obs, avoid, h, 12, (i) => (i % 2 ? glassBed() : templePillar()), solid, gmat);
  const colonnade = mergeParts(Array.from({ length: 9 }, (_, i) => {
    const x = -40 + i * 10;
    return [part(G.cyl(1.2, 1.4, 18, 10), AR.stone, [x, 9, 0]), part(G.box(10.4, 1.6, 3), AR.stone2, [x, 18.8, 0])];
  }).flat());
  const cm = new THREE.Mesh(colonnade, solid);
  cm.position.set(0, 0, -(R + 12));
  scene.add(cm);
  anim.push(arcturusSun(scene, new THREE.Vector3(36, 40, -210), 1.0));
  anim.push(templeLine(scene, -(R + 34), 5, solid));
  anim.push(motes(scene, 70, 0.1));
  return (dt, t, px, pz) => anim.forEach((f) => f(dt, t, px, pz));
}
// III · The Heart of Healing: the great temple's floor, a ring of glass-capped pillars round it, the great dome
// beyond the far wall with the fever beating in it, Arcturus right overhead
export function decorHealheart(scene, R, obs, avoid, h) {
  const anim = [], [solid, gmat] = mats();
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * TAU, d = R - 6, x = Math.cos(a) * d, z = Math.sin(a) * d;
    if (avoid.some(([ax, az]) => Math.hypot(ax - x, az - z) < 4)) continue;
    const p = templePillar();
    h.placeProp(scene, obs, p.geo, p.glow, solid, gmat, x, z, 0, p.r);
  }
  scatter(scene, R, obs, avoid, h, 5, () => basin(), solid, gmat);
  // the great dome: a drum of white stone, the dome of glass over it, the fever's light in it
  const drum = new THREE.Mesh(mergeParts([part(G.cyl(22, 24, 16, 24), AR.stone, [0, 8, 0]), part(G.cyl(25, 25, 1.6, 24), AR.stone2, [0, 16.5, 0])]), solid);
  drum.position.set(0, 0, -(R + 40));
  scene.add(drum);
  const domeMat = new THREE.MeshBasicMaterial({ color: FEVER, transparent: true, opacity: 0.75, fog: false });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(21, 24, 14, 0, TAU, 0, Math.PI / 2), domeMat);
  dome.position.set(0, 17, -(R + 40));
  scene.add(dome);
  anim.push((dt, t) => (domeMat.opacity = 0.6 + Math.pow(Math.max(0, Math.sin(t * 3.2)), 6) * 0.35));
  anim.push(arcturusSun(scene, new THREE.Vector3(0, 90, -230), 1.2));
  anim.push(motes(scene, 100, 0.11));
  return (dt, t, px, pz) => anim.forEach((f) => f(dt, t, px, pz));
}

// the grounds' fine detail (512 tiles, every pattern repeating within 512)
// the Mending Steps: broad steps laid in blocks of stone, each row's joints set half a block over (masonry, not
// planks: plain stripes read as a wooden floor), each step's edge a shade darker
export function arcStepsGround(n, m, x, y) {
  const row = Math.floor(y / 64), edge = y % 64 < 3 ? -0.13 : y % 64 < 6 ? 0.05 : 0;
  const joint = (x + (row % 2) * 48) % 96 < 2.5 ? -0.12 : 0;
  return 0.9 + (m - 0.5) * 0.1 + edge + joint;
}
// the Fevered Wards: a ward's tiles, a channel of healing water every few
export function arcWardGround(n, m, x, y) {
  const seam = x % 32 < 1.5 || y % 32 < 1.5 ? -0.08 : 0;
  const chan = x % 128 > 60 && x % 128 < 68 ? -0.14 : 0;
  return 0.9 + (m - 0.5) * 0.08 + seam + chan;
}
// the Heart of Healing: a great rose of stone, petals round the middle
export function arcHeartGround(n, m, x, y) {
  const dx = x - 256, dy = y - 256, d = Math.hypot(dx, dy), a = Math.atan2(dy, dx);
  const petal = Math.abs(Math.sin(a * 6 + d * 0.02)) < 0.05 ? -0.1 : 0;
  const ring = Math.abs(d % 64 - 32) < 1.5 ? -0.08 : 0;
  return 0.9 + (m - 0.5) * 0.08 + petal + ring;
}

// ---------------------------------------------------------------------------
// the Quarantine Hall's hunter (the panic stage): the Fever itself, walking in a healer's shape, a tall robe soaked
// magenta to the waist, a long staff, its heart burning through its chest
export function feverHunterGeo() {
  const body = mergeParts([
    part(G.cone(0.7, 2.2, 12), AR.robe, [0, 1.1, 0]),
    part(G.cone(0.72, 1.0, 12), AR.stain, [0, 0.5, 0]),
    part(G.cap(0.38, 0.7, 3, 10), AR.robe, [0, 2.2, 0]),
    part(G.sphere(0.3, 12, 10), AR.dark, [0, 2.95, 0]),
    part(G.cone(0.38, 0.62, 12), AR.robe, [0, 3.15, -0.08], [-0.3, 0, 0]),
    ...mirror((s) => [limb([s * 0.4, 2.5, 0], [s * 0.66, 1.8, 0.42], 0.11, AR.robe)]),
    part(G.cyl(0.05, 0.05, 3.4, 6), AR.gold, [0.7, 1.7, 0.45]),
  ]);
  const glowGeo = mergeParts([
    part(G.sphere(0.22, 10, 8), glow(FEVER, 2.6), [0, 2.3, 0.3]),
    part(G.box(0.2, 0.04, 0.04), glow(FEVER, 2.4), [0, 2.97, 0.28]),
    part(G.sphere(0.16, 10, 8), glow(FEVER, 2.4), [0.7, 3.45, 0.45]),
  ]);
  return { body, glow: glowGeo };
}

// ---------------------------------------------------------------------------
// The Healing Pools (the sky trial under Arcturus): three pools of the first healing light drift slowly round the
// floor. Standing in one mends you; a foe in one burns in the clean light. Solid, normal-blended discs, made once.
export function makeArcturusTwist(m) {
  return m.def.twist === 'pools' ? new HealingPools(m) : null;
}
const POOL_R = 3.2, POOL_ORBIT = 11, POOL_SPEED = 0.22, POOL_TICK = 0.5, POOL_DMG = 14, POOL_MEND = 1.5;
class HealingPools {
  constructor(m) {
    this.m = m;
    this.g = new THREE.Group();
    this.mat = new THREE.MeshBasicMaterial({ color: MEND, transparent: true, opacity: 0.4, depthWrite: false });
    this.rim = new THREE.MeshBasicMaterial({ color: glow(MEND, 1.4), transparent: true, opacity: 0.85, depthWrite: false });
    const disc = new THREE.CircleGeometry(POOL_R, 40).rotateX(-Math.PI / 2), ring = new THREE.RingGeometry(POOL_R - 0.18, POOL_R, 48).rotateX(-Math.PI / 2);
    this.pools = [0, 1, 2].map((i) => {
      const p = new THREE.Group();
      const d = new THREE.Mesh(disc, this.mat), r = new THREE.Mesh(ring, this.rim);
      d.position.y = 0.06;
      r.position.y = 0.07;
      p.add(d, r);
      this.g.add(p);
      return { p, a: (i / 3) * TAU, x: 0, z: 0 };
    });
    this.tick = 0;
    this.spin = 0;
    m.scene.add(this.g);
    m.app.ui.banner('THE HEALING POOLS', 'Three pools of the first healing light drift round the floor · stand in one and it mends you · foes in it burn', 3.4, true);
  }
  inPool(x, z) {
    for (const P of this.pools) if ((P.x - x) ** 2 + (P.z - z) ** 2 < POOL_R * POOL_R) return true;
    return false;
  }
  update(dt) {
    const m = this.m;
    this.spin += dt * POOL_SPEED;
    this.pools.forEach((P, i) => {
      // (each wanders on its own: an orbit with a slow breath in and out)
      const a = P.a + this.spin * (i % 2 ? -1 : 1), rr = POOL_ORBIT + Math.sin(this.spin * 1.7 + i * 2) * 4;
      P.x = Math.cos(a) * rr;
      P.z = Math.sin(a) * rr;
      P.p.position.set(P.x, 0, P.z);
    });
    this.mat.opacity = 0.34 + Math.sin(m.clock * 2.4) * 0.06;
    if (m.phase !== 'play') return;
    this.tick -= dt;
    if (this.tick > 0) return;
    this.tick = POOL_TICK;
    const H = m.player;
    if (this.inPool(H.x, H.z)) m.hp = Math.min(m.stats.maxHp, m.hp + POOL_MEND);
    for (const e of m.enemies) {
      if (e.dead || e.fixed) continue;
      if (this.inPool(e.x, e.z)) m.hit(e, POOL_DMG * m.stats.dmg, 0, 0);
    }
  }
  dispose() {
    this.m.scene.remove(this.g);
    this.g.traverse((o) => o.geometry && o.geometry.dispose());
    this.mat.dispose();
    this.rim.dispose();
  }
}
