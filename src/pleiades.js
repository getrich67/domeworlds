// The Pleiades (World IX): the Seven Sisters, Lyra's home, crystal isles under three blue suns. After
// Sol, the false light (the Ancient A.I. that copies the light) has taken them: its counterfeits stand
// where the Pleiadians stood, light without a soul. Built from primitives like everything else (no
// model or texture files). As in nibiru.js: foes are merged vertex-coloured meshes drawn as instanced
// hordes (they face +Z); the mirror spires are fixed foes; the Counterfeit Lyra is Lyra herself, grown
// tall and turned to glass, a dark eye where her heart should be.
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

// the Sisters' own light: pale blue-white; the false light's: the same, but with a dark eye at its heart
export const SISTER = 0x9fc4ff, PALE = 0xdfe8ff, HOLLOW = 0x5a7ad8;
const GLASS = { pale: 0xcfdcf4, blue: 0x7f9ad0, deep: 0x3a4a80, dark: 0x141a30 };

// ---------------------------------------------------------------------------
// False Glint: a shard of the false light, a floating splinter of glass with a dark eye. Quick, in swarms.
export function glintGeo() {
  const body = mergeParts([
    part(G.oct(0.32), GLASS.pale, [0, 1.0, 0], [0, 0, 0], [0.7, 1.5, 0.7]), // the splinter
    part(G.oct(0.16), GLASS.blue, [0.22, 0.85, -0.05], [0.3, 0, 0.5], [0.6, 1.4, 0.6]), // two chips
    part(G.oct(0.14), GLASS.blue, [-0.2, 1.15, -0.05], [-0.3, 0, -0.4], [0.6, 1.4, 0.6]),
  ]);
  const glowGeo = mergeParts([
    part(G.sphere(0.08, 8, 6), glow(GLASS.dark, 1), [0, 1.05, 0.2]), // the dark eye
    part(G.torus(0.13, 0.025, 4, 16), glow(SISTER, 2.4), [0, 1.05, 0.2]), // its pale rim
  ]);
  return { body, glow: glowGeo };
}

// Counterfeit Guide: a Pleiadian copied by the false light, tall and robed in glass, a halo over a face
// with no features but one dark eye. Shattered, it breaks into two glints.
export function mimicGeo() {
  const { pale, blue, deep } = GLASS;
  const body = mergeParts([
    part(G.cone(0.5, 1.4, 8), blue, [0, 0.7, 0]), // the robe
    part(G.cap(0.24, 0.5, 3, 8), pale, [0, 1.55, 0]), // the body
    part(G.sphere(0.2, 10, 8), pale, [0, 2.05, 0.02]), // the head
    ...mirror((s) => [
      limb([s * 0.26, 1.7, 0], [s * 0.42, 1.15, 0.18], 0.07, blue), // arms
      part(G.oct(0.09), pale, [s * 0.44, 1.08, 0.22]), // the hands, glass points
    ]),
    part(G.cone(0.32, 0.4, 6), deep, [0, 1.92, -0.12], [-0.4, 0, 0]), // the hood behind
  ]);
  const glowGeo = mergeParts([
    part(G.torus(0.22, 0.03, 4, 24), glow(SISTER, 2.4), [0, 2.38, 0], [Math.PI / 2, 0, 0]), // the halo
    part(G.sphere(0.07, 8, 6), glow(GLASS.dark, 1), [0, 2.07, 0.19]), // the one dark eye
    part(G.torus(0.09, 0.02, 4, 16), glow(PALE, 2.6), [0, 2.07, 0.19]), // its rim
  ]);
  return { body, glow: glowGeo };
}

// a mirror spire of Maia (the second stage): a tall slab of mirror in a frame of crystal on a hexagonal
// base, the false light's dark sun over it; break all three and its host walks out
export function facetGeo() {
  const body = mergeParts([
    part(G.cyl(1.5, 1.7, 0.5, 6), GLASS.deep, [0, 0.25, 0]),
    part(G.cyl(1.0, 1.2, 0.4, 6), GLASS.blue, [0, 0.7, 0]),
    part(G.box(1.7, 4.6, 0.22), GLASS.pale, [0, 3.2, 0]), // the mirror
    part(G.box(0.18, 4.9, 0.32), GLASS.blue, [-0.94, 3.2, 0]), // its frame
    part(G.box(0.18, 4.9, 0.32), GLASS.blue, [0.94, 3.2, 0]),
    part(G.box(2.06, 0.2, 0.32), GLASS.blue, [0, 5.66, 0]),
    ...mirror((s) => [part(G.oct(0.3), GLASS.pale, [s * 1.3, 1.1, 0.6], [0, 0, 0], [0.7, 1.6, 0.7])]),
  ]);
  const glowGeo = mergeParts([
    part(G.box(1.5, 0.05, 0.25), glow(SISTER, 2.2), [0, 1.0, 0]), // the light running up the frame
    part(G.box(0.05, 4.4, 0.36), glow(PALE, 2), [-0.94, 3.2, 0]),
    part(G.box(0.05, 4.4, 0.36), glow(PALE, 2), [0.94, 3.2, 0]),
    part(G.sphere(0.32, 12, 8), glow(GLASS.dark, 1), [0, 6.25, 0]), // the dark sun
    part(G.torus(0.45, 0.06, 4, 24), glow(PALE, 2.8), [0, 6.25, 0], [Math.PI / 2, 0, 0]),
  ]);
  return { body, glow: glowGeo };
}

// ---------------------------------------------------------------------------
// The Counterfeit Lyra: Lyra herself, copied by the false light: grown tall, every part of her turned
// to mirror glass, a dark eye where her heart should be, prisms circling her. She fights as the great
// flying bosses do (mission.js, the default: rings, volleys, the laser, her glints). makeLyra is
// models.js's, handed in (pleiades.js is loaded by models.js, so it cannot import it back).
export function makeFalseLyra(makeLyra) {
  const H = makeLyra({ pal: { armor: 0xe4ecff, gold: 0x9fb8ff, cape: 0x5a7ad8, suit: 0x1a2a5a, hair: 0xf4f8ff, glow: 0xbfd8ff, gglow: 0xffffff }, extra: 'crown' });
  const glassy = new Map();
  H.group.traverse((o) => {
    if (!o.isMesh || !o.material || !o.material.isMeshStandardMaterial) return;
    let m = glassy.get(o.material);
    if (!m) {
      m = o.material.clone();
      m.metalness = 0.85;
      m.roughness = 0.14;
      m.emissive = new THREE.Color(HOLLOW);
      m.emissiveIntensity = 0.3;
      glassy.set(o.material, m);
    }
    o.material = m;
  });
  const mats = [...glassy.values()];
  const group = new THREE.Group(), inner = new THREE.Group();
  group.add(inner);
  inner.add(H.group);
  const S = 2.1; // (tall enough to tower, low enough that the camera above the hero keeps her face)
  H.group.scale.setScalar(S);
  // the dark eye in her chest, a ring of pale light round it
  const eye = new THREE.Mesh(new THREE.SphereGeometry(0.16, 16, 12), new THREE.MeshBasicMaterial({ color: 0x05060c }));
  eye.position.set(0, 1.3, 0.2);
  H.parts.body.add(eye);
  const rimMat = new THREE.MeshBasicMaterial({ color: glow(PALE, 2.6) });
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.03, 6, 28), rimMat);
  rim.position.copy(eye.position);
  H.parts.body.add(rim);
  // prisms circling her
  const prisms = new THREE.Group();
  prisms.position.y = 1.3 * S;
  inner.add(prisms);
  const pm = new THREE.MeshStandardMaterial({ color: PALE, metalness: 0.6, roughness: 0.1, emissive: new THREE.Color(SISTER), emissiveIntensity: 0.5 });
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * TAU, p = new THREE.Mesh(G.oct(0.45), pm);
    p.scale.set(0.6, 1.5, 0.6);
    p.position.set(Math.cos(a) * 3.0, 0, Math.sin(a) * 3.0);
    prisms.add(p);
  }
  // a pale ring of the false light at her feet
  const aura = new THREE.Mesh(new THREE.RingGeometry(2.2, 2.7, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: glow(SISTER, 1.2), transparent: true, opacity: 0.28, blending: THREE.AdditiveBlending, depthWrite: false }));
  aura.position.y = 0.05;
  inner.add(aura);
  const P = H.parts;
  const update = (B, t) => {
    const f = B.flash > 0 ? 0.6 : 0, rage = B.hp < B.max * 0.5;
    for (const m of mats) m.emissiveIntensity = 0.3 + f + (rage ? 0.25 + Math.sin(t * 8) * 0.1 : 0);
    // she floats, arms out, her cape drifting; her hand comes up as she casts
    inner.position.y = Math.sin(t * 1.6) * 0.15;
    P.body.position.y = Math.sin(t * 2) * 0.03;
    P.legL.rotation.x = Math.sin(t * 1.3) * 0.12;
    P.legR.rotation.x = -Math.sin(t * 1.3) * 0.12;
    P.armL.rotation.z = -0.5 - Math.sin(t * 1.1) * 0.12;
    P.armR.rotation.z = 0.5 + Math.sin(t * 1.1) * 0.12;
    P.armR.rotation.x = B.laserCd !== undefined && B.laserCd < 0.8 ? -1.3 : -0.2;
    if (P.cape) P.cape.rotation.x = 0.25 + Math.sin(t * 1.7) * 0.08;
    if (P.crown) P.crown.rotation.y = t * 0.8;
    P.halo.rotation.z = t * 1.5;
    prisms.rotation.y = t * (rage ? 1.4 : 0.7);
    prisms.children.forEach((p, i) => {
      p.position.y = Math.sin(t * 2 + i) * 0.6;
      p.rotation.y = t * 2 + i;
    });
    rim.scale.setScalar(1 + Math.sin(t * 4) * 0.08 + (rage ? 0.3 : 0));
    aura.scale.setScalar(1 + Math.sin(t * 3) * 0.05);
  };
  return { group, inner, update };
}

// ---------------------------------------------------------------------------
// The isles' sky: the Seven Sisters as seven pale stars in their own shape, high over the far side
function sisters(scene, pos, size) {
  const map = softDot();
  // (the Pleiades as seen: a little dipper of six bright stars and a seventh, fainter)
  const shape = [[0, 0, 1], [1.1, 0.35, 0.8], [1.9, 0.1, 0.7], [1.5, -0.7, 0.75], [0.6, -0.9, 0.7], [-0.6, -0.5, 0.6], [2.6, 0.9, 0.45]];
  const g = new THREE.Group();
  for (const [x, y, b] of shape) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, color: new THREE.Color(PALE), transparent: true, opacity: 0.55 + b * 0.4, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
    s.position.set(x * size, y * size, 0);
    s.scale.setScalar(size * (0.5 + b * 0.6));
    g.add(s);
  }
  g.position.copy(pos);
  scene.add(g);
  return g;
}
// the false light itself, over the court: a ring of white light round a disc of perfect black
function falseSun(scene, pos, R) {
  const g = new THREE.Group();
  g.add(new THREE.Mesh(new THREE.CircleGeometry(R, 48), new THREE.MeshBasicMaterial({ color: 0x020206, fog: false })));
  const ring = new THREE.Mesh(new THREE.RingGeometry(R, R * 1.12, 64), new THREE.MeshBasicMaterial({ color: glow(PALE, 2), fog: false, side: THREE.DoubleSide }));
  g.add(ring);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: softDot(), color: new THREE.Color(SISTER), transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  halo.scale.setScalar(R * 4.2);
  halo.position.z = -1;
  g.add(halo);
  g.position.copy(pos);
  g.lookAt(0, pos.y * 0.4, 0);
  scene.add(g);
  return (dt, t) => {
    ring.scale.setScalar(1 + Math.sin(t * 0.8) * 0.02);
    halo.material.opacity = 0.42 + Math.sin(t * 1.3) * 0.08;
  };
}
function motes(scene, col, n, size) {
  const P = new Float32Array(n * 3), seed = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    P.set([rand(-24, 24), rand(0, 7), rand(-24, 24)], i * 3);
    seed[i] = rand(0.15, 0.5);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(P, 3));
  const pts = new THREE.Points(geo, new THREE.PointsMaterial({ color: glow(col, 1.1), size, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending }));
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
// a low cluster of crystal (props stay low: a tall one in front of the hero would hide them)
function crystals() {
  const parts = [], glows = [];
  const n = 3 + Math.floor(rand(0, 3));
  for (let i = 0; i < n; i++) {
    const h = rand(0.8, 2.2), a = rand(0, TAU), d = rand(0, 0.6);
    const x = Math.cos(a) * d, z = Math.sin(a) * d, tilt = rand(-0.35, 0.35);
    parts.push(part(G.cyl(0.18, 0.28, h, 6), i % 2 ? GLASS.pale : GLASS.blue, [x, h / 2, z], [tilt, 0, -tilt]));
    parts.push(part(G.cone(0.18, 0.4, 6), GLASS.pale, [x - tilt * h * 0.5, h + 0.18, z + tilt * h * 0.5], [tilt, 0, -tilt]));
    if (i === 0) glows.push(part(G.oct(0.12), glow(SISTER, 2.4), [x - tilt * h * 0.5, h + 0.45, z + tilt * h * 0.5]));
  }
  return { geo: mergeParts(parts), glow: mergeParts(glows), r: 1.0 };
}
// a shard of broken mirror, leaning
function mirrorShard() {
  const h = rand(1.2, 2.0), lean = rand(-0.3, 0.3);
  return {
    geo: mergeParts([part(G.box(1.1, h, 0.12), GLASS.pale, [0, h / 2, 0], [0, 0, lean]), part(G.box(1.3, 0.2, 0.5), GLASS.deep, [0, 0.1, 0])]),
    glow: mergeParts([part(G.box(0.04, h * 0.9, 0.16), glow(PALE, 1.8), [0.55 * Math.cos(lean), h / 2, 0], [0, 0, lean])]),
    r: 0.9,
  };
}
// a pool of still light on the glass (flat: walked over, not round)
function lightPool(scene, x, z, r) {
  const m = new THREE.Mesh(new THREE.CircleGeometry(r, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: glow(SISTER, 0.9), transparent: true, opacity: 0.32, blending: THREE.AdditiveBlending, depthWrite: false }));
  m.position.set(x, 0.04, z);
  scene.add(m);
  return m;
}

// I · The Glass Shore of Alcyone: a shore of blue glass sand, crystal growing from it, still pools of
// light, the Seven Sisters high over the far side
export function decorGlassshore(scene, R, obs, avoid, { freeSpot, placeProp }) {
  const anim = [];
  const solid = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.25, metalness: 0.35, flatShading: true });
  const gmat = new THREE.MeshBasicMaterial({ vertexColors: true });
  for (let i = 0; i < 12; i++) {
    const p = crystals();
    const spot = freeSpot(R, obs, avoid, 8, p.r);
    if (spot) placeProp(scene, obs, p.geo, p.glow, solid, gmat, spot[0], spot[1], rand(0, TAU), p.r);
  }
  const pools = [];
  for (let i = 0; i < 6; i++) {
    const a = rand(0, TAU), d = rand(10, R - 6);
    pools.push(lightPool(scene, Math.cos(a) * d, Math.sin(a) * d, rand(1.6, 3)));
  }
  anim.push((dt, t) => pools.forEach((p, i) => (p.material.opacity = 0.26 + Math.sin(t * 1.2 + i) * 0.08)));
  sisters(scene, new THREE.Vector3(-40, 70, -200), 16);
  anim.push(motes(scene, SISTER, 120, 0.1));
  return (dt, t, px, pz) => anim.forEach((f) => f(dt, t, px, pz));
}
// II · The Mirror Spires of Maia: a floor of mirror tiles, broken mirrors leaning about, the light
// thrown about the sky in shafts
export function decorMirrorspires(scene, R, obs, avoid, { freeSpot, placeProp }) {
  const anim = [];
  const solid = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.15, metalness: 0.6, flatShading: true });
  const gmat = new THREE.MeshBasicMaterial({ vertexColors: true });
  for (let i = 0; i < 10; i++) {
    const p = i % 3 === 2 ? crystals() : mirrorShard();
    const spot = freeSpot(R, obs, avoid, 9, p.r);
    if (spot) placeProp(scene, obs, p.geo, p.glow, solid, gmat, spot[0], spot[1], rand(0, TAU), p.r);
  }
  // shafts of thrown light over the far side
  const beams = [];
  const bm = new THREE.MeshBasicMaterial({ color: glow(SISTER, 1), transparent: true, opacity: 0.18, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, side: THREE.DoubleSide });
  for (let i = 0; i < 5; i++) {
    const b = new THREE.Mesh(new THREE.PlaneGeometry(4, 160), bm);
    b.position.set(-80 + i * 40, 40, -170);
    b.rotation.z = -0.5 + i * 0.25;
    scene.add(b);
    beams.push(b);
  }
  anim.push((dt, t) => beams.forEach((b, i) => (b.rotation.z = -0.5 + i * 0.25 + Math.sin(t * 0.3 + i) * 0.08)));
  sisters(scene, new THREE.Vector3(50, 75, -210), 14);
  anim.push(motes(scene, PALE, 110, 0.1));
  return (dt, t, px, pz) => anim.forEach((f) => f(dt, t, px, pz));
}
// III · The False Court of Electra: white crystal columns round a court of pale stone, the Council's
// seats beyond, and over it all the false light, a ring of white round a disc of black
export function decorFalsecourt(scene, R, obs, avoid, { freeSpot, placeProp }) {
  const anim = [];
  const solid = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.3, metalness: 0.25, flatShading: true });
  const gmat = new THREE.MeshBasicMaterial({ vertexColors: true });
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * TAU, d = R - 5, x = Math.cos(a) * d, z = Math.sin(a) * d;
    if (avoid.some(([ax, az]) => Math.hypot(ax - x, az - z) < 4)) continue;
    const geo = mergeParts([part(G.cyl(0.55, 0.7, 0.35, 6), GLASS.deep, [0, 0.17, 0]), part(G.cyl(0.4, 0.45, 2.0, 6), GLASS.pale, [0, 1.35, 0]), part(G.cyl(0.6, 0.45, 0.3, 6), GLASS.blue, [0, 2.5, 0])]);
    placeProp(scene, obs, geo, mergeParts([part(G.oct(0.22), glow(SISTER, 2.4), [0, 2.95, 0])]), solid, gmat, x, z, 0, 0.8);
  }
  // the Council's seats beyond the wall: tiers of pale crystal in an arc
  const seats = mergeParts(Array.from({ length: 7 }, (_, i) => {
    const a = -0.9 + (i / 6) * 1.8;
    return part(G.box(5, 2 + (i % 2) * 1.5, 3), GLASS.pale, [Math.sin(a) * 30, 1 + (i % 2) * 0.75, -Math.cos(a) * 30]);
  }));
  const sm = new THREE.Mesh(seats, solid);
  sm.position.set(0, 0, -(R + 14));
  scene.add(sm);
  anim.push(falseSun(scene, new THREE.Vector3(0, 55, -210), 24));
  anim.push(motes(scene, PALE, 110, 0.1));
  return (dt, t, px, pz) => anim.forEach((f) => f(dt, t, px, pz));
}

// the grounds' fine detail (512 tiles, every pattern repeating within 512)
// the Glass Shore: sand of glass in soft ripples, glinting
export function glassGround(n, m, x, y, S) {
  const rip = Math.sin(((x + n * 70) / S) * Math.PI * 2 * 9) * 0.5 + 0.5;
  return 0.9 + rip * 0.05 + (m - 0.5) * 0.16;
}
// Maia's mirrors: square tiles with bright seams
export function mirrorGround(n, m, x, y) {
  const seam = x % 64 < 2 || y % 64 < 2 ? 0.14 : 0;
  return 0.84 + (m - 0.5) * 0.1 + (n - 0.5) * 0.06 + seam;
}
// the False Court: pale stone with thin veins
export function courtGround(n, m, x, y) {
  const vein = Math.abs(Math.sin((x * 0.02 + n * 6) + y * 0.004)) < 0.03 ? -0.12 : 0;
  const seam = x % 128 < 2 || y % 128 < 2 ? -0.1 : 0;
  return 0.92 + (m - 0.5) * 0.1 + vein + seam;
}

// ---------------------------------------------------------------------------
// The Three Sisters' trial (data.js: PSN): the light of the three blue suns falls in three pools that
// dance round the floor in a turning triangle, now wide, now close. In Alcyone's your blows strike
// harder; Maia's mends you; Electra's burns the foes in it. When the three meet in the middle they flare,
// and every foe near the middle is struck.
export function makePleiadesTwist(m) {
  return m.def.twist === 'sisters' ? new SistersLight(m) : null;
}
// (each Sister its own colour, solid enough to read on a sun's bright floor: blue for power, mint for
// mending, rose for burning)
const SISTERS = [
  { name: 'ALCYONE', col: 0x4f7dff, what: 'your blows strike harder' },
  { name: 'MAIA', col: 0x3fe0b0, what: 'its light mends you' },
  { name: 'ELECTRA', col: 0xff5aa0, what: 'the foes in it burn' },
];
const SIS_R = 5, SIS_POWER = 0.25, SIS_HEAL = 3, SIS_BURN = 4, SIS_BURN_T = 0.5, SIS_CYCLE = 26, MEET_R = 11, MEET_DMG = 40;
class SistersLight {
  constructor(m) {
    this.m = m;
    this.a = rand(0, TAU);
    this.burnT = SIS_BURN_T;
    this.met = false;
    this.pools = SISTERS.map((S) => {
      const mat = new THREE.MeshBasicMaterial({ color: S.col, transparent: true, opacity: 0.2, depthWrite: false });
      const rim = new THREE.MeshBasicMaterial({ color: S.col, transparent: true, opacity: 0.85, depthWrite: false });
      const g = new THREE.Group();
      const disc = new THREE.Mesh(new THREE.CircleGeometry(SIS_R, 40).rotateX(-Math.PI / 2), mat);
      disc.position.y = 0.06;
      const ring = new THREE.Mesh(new THREE.RingGeometry(SIS_R - 0.4, SIS_R, 40).rotateX(-Math.PI / 2), rim);
      ring.position.y = 0.07;
      g.add(disc, ring);
      m.scene.add(g);
      return { ...S, g, mat, x: 0, z: 0 };
    });
    m.app.ui.banner('THE THREE SISTERS', 'Three pools of their light dance round the floor · Alcyone: strike harder · Maia: mend · Electra: foes burn', 3.4, true);
  }

  in(p, x, z) {
    return (x - p.x) ** 2 + (z - p.z) ** 2 < SIS_R * SIS_R;
  }

  // the hero in Alcyone's light strikes harder (mission.js asks: a twist's dmgMul)
  dmgMul() {
    return this.heroIn === 0 ? 1 + SIS_POWER : 1;
  }

  update(dt) {
    const m = this.m, P = m.player, play = m.phase === 'play' && !P.dead;
    // the triangle turns, and breathes: wide, then close (where they meet), then wide again
    this.a += 0.22 * dt;
    const k = 0.5 + 0.5 * Math.cos((m.t / SIS_CYCLE) * TAU), R = 7 + 11 * k;
    this.pools.forEach((p, i) => {
      const a = this.a + (i / 3) * TAU;
      p.x = Math.cos(a) * R;
      p.z = Math.sin(a) * R;
      p.g.position.set(p.x, 0, p.z);
      p.mat.opacity = 0.18 + Math.sin(m.clock * 2 + i) * 0.04 + (this.heroIn === i ? 0.08 : 0);
    });
    this.heroIn = play ? this.pools.findIndex((p) => this.in(p, P.x, P.z)) : -1;
    if (this.heroIn !== this.was && this.heroIn >= 0 && m.t > 3) m.app.ui.multikill(`IN ${this.pools[this.heroIn].name}'S LIGHT`, null, 0.9);
    this.was = this.heroIn;
    // Maia mends
    if (this.heroIn === 1) m.hp = Math.min(m.stats.maxHp, m.hp + SIS_HEAL * dt);
    // Electra burns
    if (play && (this.burnT -= dt) <= 0) {
      this.burnT = SIS_BURN_T;
      const E = this.pools[2];
      for (const e of m.enemies) if (!e.dead && this.in(E, e.x, e.z)) m.hit(e, SIS_BURN, 0, 0);
    }
    // the Sisters meet in the middle, and flare
    if (play && k < 0.04 && !this.met) {
      this.met = true;
      m.app.ui.multikill('THE SISTERS MEET', null, 1.4);
      m.app.flash(0.35);
      m.rings.spawn(0, 0, MEET_R, 0xdfe8ff, 0.8);
      m.particles.burst(0, 1.5, 0, 0xdfe8ff, 40, 9, 0.16, 0.9, 4);
      m.app.sfx.play('crit');
      for (const e of m.enemies) if (!e.dead && e.x * e.x + e.z * e.z < MEET_R * MEET_R) m.hit(e, MEET_DMG, e.x * 0.3, e.z * 0.3);
    } else if (k > 0.3) this.met = false;
  }

  // the balance bot: into Alcyone's light when it is near
  botSteer(mv) {
    const P = this.m.player, A = this.pools[0], d = Math.hypot(A.x - P.x, A.z - P.z);
    if (d < SIS_R * 0.6 || d > 14) return false;
    mv.x = (A.x - P.x) / d;
    mv.z = (A.z - P.z) / d;
    return true;
  }

  dispose() {
    for (const p of this.pools) {
      this.m.scene.remove(p.g);
      p.g.traverse((o) => {
        if (o.geometry) o.geometry.dispose();
        if (o.material) o.material.dispose();
      });
    }
  }
}
