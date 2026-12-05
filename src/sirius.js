// Sirius (World X): Sera's home, a sea under twin suns, the bright giant Sirius A and the little white
// dwarf Sirius B. The Silent Tide: the Orion Syndicate's last fleet fled here and is draining Sirius B
// to rebuild its gates; as the little star dims the tides stop, the sea lies still, and the Tide
// Singers lose their song. Built from primitives like everything else (no model or texture files). As
// in pleiades.js: foes are merged vertex-coloured meshes drawn as instanced hordes (they face +Z); the
// drain pylons are fixed foes; the Star-Drain is the Syndicate's engine on Sirius B itself.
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

// Sirius B's stolen light: a hard white with a cold blue edge. The sea: deep teal. The Syndicate's
// machines: its own indigo and silver, its visor blue (orion.js), with the drain's white in their pipes
export const STARLIGHT = 0xf4f8ff, TIDE = 0x4fd8d0, DRAIN = 0xbfe4ff;
const SY = { armour: 0x3a4280, dark: 0x1e2348, silver: 0xc8d0e8, visor: 0xa8d8ff, brass: 0xb89a5a };
const REEF = { pink: 0xff5a96, coral: 0xff8240, violet: 0xa868ff, sand: 0xa8966e, kelp: 0x2f8a5a };

// ---------------------------------------------------------------------------
// Tide Leech: a Syndicate drain-drone, a hovering disc with a siphon hanging under it that drinks the
// light out of the water. Quick, in swarms.
export function leechGeo() {
  const body = mergeParts([
    part(G.cyl(0.34, 0.26, 0.14, 10), SY.armour, [0, 1.0, 0]), // the disc
    part(G.sphere(0.2, 10, 6), SY.silver, [0, 1.1, 0], [0, 0, 0], [1, 0.6, 1]), // its dome
    part(G.cyl(0.05, 0.03, 0.55, 6), SY.dark, [0, 0.66, 0]), // the siphon
    ...mirror((s) => [part(G.box(0.26, 0.04, 0.12), SY.dark, [s * 0.4, 0.98, -0.04], [0, 0, s * -0.3])]), // fins
  ]);
  const glowGeo = mergeParts([
    part(G.torus(0.3, 0.025, 4, 20), glow(DRAIN, 2.2), [0, 0.93, 0], [Math.PI / 2, 0, 0]), // the drinking ring
    part(G.sphere(0.06, 8, 6), glow(SY.visor, 2.4), [0, 1.08, 0.2]), // its eye
    part(G.sphere(0.05, 6, 5), glow(STARLIGHT, 2.6), [0, 0.38, 0]), // a drop of drunk light
  ]);
  return { body, glow: glowGeo };
}

// Syndicate Diver: a dredge-worker in a heavy suit, a round helmet, an air tank on his back and a
// harpoon. Slow and hard to put down.
export function diverGeo() {
  const { armour, dark, silver, brass } = SY;
  const body = mergeParts([
    ...mirror((s) => [
      part(G.cap(0.13, 0.42, 2, 6), dark, [s * 0.16, 0.42, 0]), // the legs
      part(G.box(0.2, 0.12, 0.3), dark, [s * 0.16, 0.06, 0.05]), // the weighted boots
      limb([s * 0.36, 1.38, 0], [s * 0.44, 0.92, 0.14], 0.11, armour), // the arms
      part(G.sphere(0.11, 8, 6), silver, [s * 0.36, 1.42, 0]), // shoulder joints
    ]),
    part(G.cap(0.33, 0.42, 3, 10), armour, [0, 1.12, 0]), // the barrel of the suit
    part(G.cyl(0.3, 0.3, 0.12, 12), brass, [0, 1.5, 0]), // the collar ring
    part(G.sphere(0.27, 12, 10), silver, [0, 1.76, 0]), // the round helmet
    part(G.cyl(0.13, 0.13, 0.62, 8), dark, [0, 1.2, -0.34]), // the air tank
    part(G.cyl(0.03, 0.03, 1.6, 6), silver, [0.46, 0.95, 0.5], [Math.PI / 2 - 0.25, 0, 0]), // the harpoon
    part(G.cone(0.06, 0.2, 6), brass, [0.46, 1.15, 1.28], [Math.PI / 2 - 0.25, 0, 0]),
  ]);
  const glowGeo = mergeParts([
    part(G.cyl(0.15, 0.15, 0.04, 14), glow(SY.visor, 2.2), [0, 1.78, 0.24], [Math.PI / 2, 0, 0]), // the visor
    part(G.box(0.05, 0.4, 0.05), glow(DRAIN, 2), [0, 1.2, -0.48]), // the tank's gauge
  ]);
  return { body, glow: glowGeo };
}

// a drain pylon of the Drowned Docks (the second stage): a Syndicate mast on the drained seabed, rings
// round it and a funnel at its top, pumping the stolen light up to the fleet; break all three and the
// Tidebreaker comes down
export function pylonGeo() {
  const { armour, dark, silver, brass } = SY;
  const body = mergeParts([
    part(G.cyl(1.5, 1.7, 0.5, 6), dark, [0, 0.25, 0]),
    part(G.cyl(0.55, 0.75, 4.6, 8), armour, [0, 2.8, 0]), // the mast
    part(G.cyl(0.9, 0.9, 0.22, 10), silver, [0, 1.6, 0]), // its rings
    part(G.cyl(0.9, 0.9, 0.22, 10), silver, [0, 3.2, 0]),
    part(G.cone(1.0, 0.9, 10), brass, [0, 5.45, 0], [Math.PI, 0, 0]), // the funnel, mouth up
    ...[0, 1, 2].map((i) => part(G.box(0.18, 1.2, 0.18), dark, [Math.cos((i / 3) * TAU) * 1.2, 0.8, Math.sin((i / 3) * TAU) * 1.2], [0, 0, 0])), // its stays
  ]);
  const glowGeo = mergeParts([
    part(G.box(0.08, 4.0, 0.08), glow(DRAIN, 2.2), [0.58, 2.9, 0.2]), // the light pumped up its side
    part(G.box(0.08, 4.0, 0.08), glow(DRAIN, 2.2), [-0.58, 2.9, 0.2]),
    part(G.torus(0.95, 0.05, 4, 24), glow(STARLIGHT, 2.6), [0, 5.9, 0], [Math.PI / 2, 0, 0]), // the funnel's rim
    part(G.sphere(0.3, 12, 8), glow(STARLIGHT, 2.8), [0, 6.0, 0]), // the stolen light, rising
  ]);
  return { body, glow: glowGeo };
}

// ---------------------------------------------------------------------------
// The Star-Drain: the Syndicate's engine on Sirius B. A great disc hovering low over the crust on three
// jets, three claws rising from its rim to hold the light it has torn out of the star, a funnel over
// them, and rings of that light sliding down its pipes into the disc. It fights as the great flying
// bosses do (mission.js, the default: rings, volleys, the beam, its leeches). Low enough for the camera
// over the hero to keep the light it holds in view.
export function makeStarDrain() {
  const group = new THREE.Group(), inner = new THREE.Group();
  group.add(inner);
  const metal = new THREE.MeshStandardMaterial({ color: SY.armour, metalness: 0.55, roughness: 0.35, emissive: new THREE.Color(SY.dark), emissiveIntensity: 0.4 });
  const steel = new THREE.MeshStandardMaterial({ color: SY.silver, metalness: 0.7, roughness: 0.25, emissive: new THREE.Color(0x202838), emissiveIntensity: 0.4 });
  const brass = new THREE.MeshStandardMaterial({ color: SY.brass, metalness: 0.65, roughness: 0.3, emissive: new THREE.Color(0x2a2010), emissiveIntensity: 0.4 });
  const lightMat = new THREE.MeshBasicMaterial({ color: glow(STARLIGHT, 2.6) });
  const blueMat = new THREE.MeshBasicMaterial({ color: glow(SY.visor, 2.2) });
  const add = (geo, mat, x, y, z, parent = inner) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    parent.add(m);
    return m;
  };
  // the disc and its rim
  add(G.cyl(2.3, 2.0, 0.5, 24), metal, 0, 0, 0);
  add(G.torus(2.3, 0.12, 6, 40), steel, 0, 0.25, 0).rotation.x = Math.PI / 2;
  add(G.cyl(1.2, 1.4, 0.4, 16), steel, 0, 0.42, 0);
  // the three jets under it, burning blue
  const jets = [];
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * TAU + Math.PI / 6;
    add(G.cyl(0.35, 0.45, 0.5, 10), steel, Math.cos(a) * 1.4, -0.45, Math.sin(a) * 1.4);
    jets.push(add(G.cone(0.32, 0.7, 10), blueMat, Math.cos(a) * 1.4, -0.95, Math.sin(a) * 1.4));
    jets[i].rotation.x = Math.PI;
  }
  // three claws from the rim, curving in over the middle to hold the light
  const claws = new THREE.Group();
  inner.add(claws);
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * TAU, arm = new THREE.Group();
    arm.rotation.y = -a;
    claws.add(arm);
    const lower = add(G.box(0.34, 1.6, 0.34), metal, 1.95, 1.0, 0, arm);
    lower.rotation.z = 0.25;
    const upper = add(G.box(0.28, 1.3, 0.28), steel, 1.35, 2.3, 0, arm);
    upper.rotation.z = 0.9;
    add(G.cone(0.16, 0.5, 6), brass, 0.72, 2.75, 0, arm).rotation.z = 1.6;
  }
  // the light it has torn out of Sirius B, held between the claws
  const heart = add(G.sphere(0.62, 20, 14), lightMat, 0, 2.55, 0);
  const haloMat = new THREE.SpriteMaterial({ map: softDot(), color: new THREE.Color(DRAIN), transparent: true, opacity: 0.6, blending: THREE.AdditiveBlending, depthWrite: false });
  const halo = new THREE.Sprite(haloMat);
  halo.scale.setScalar(3.2);
  halo.position.set(0, 2.55, 0);
  inner.add(halo);
  // the funnel over it, open (the camera above the hero must still see the light it holds)
  const funnel = new THREE.MeshStandardMaterial({ color: SY.brass, metalness: 0.65, roughness: 0.3, emissive: new THREE.Color(0x2a2010), emissiveIntensity: 0.4, side: THREE.DoubleSide });
  add(new THREE.CylinderGeometry(0.95, 0.5, 0.7, 16, 1, true), funnel, 0, 3.65, 0);
  add(G.torus(0.9, 0.06, 4, 28), steel, 0, 3.3, 0).rotation.x = Math.PI / 2;
  // the pipes from the light down into the disc, and the rings of light sliding down them
  const rings = [];
  const ringMat = new THREE.MeshBasicMaterial({ color: glow(STARLIGHT, 2.4), transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false });
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * TAU + Math.PI / 3, x = Math.cos(a) * 0.75, z = Math.sin(a) * 0.75;
    add(G.cyl(0.1, 0.1, 2.0, 8), steel, x, 1.45, z);
    const r = add(G.torus(0.16, 0.04, 4, 14), ringMat, x, 2.2, z);
    r.rotation.x = Math.PI / 2;
    rings.push(r);
  }
  // a ring of drained light round it on the crust
  const aura = new THREE.Mesh(new THREE.RingGeometry(2.4, 2.9, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: glow(DRAIN, 1.2), transparent: true, opacity: 0.3, blending: THREE.AdditiveBlending, depthWrite: false }));
  aura.position.y = -1.1;
  inner.add(aura);
  const mats = [metal, steel, brass, funnel];
  const update = (B, t) => {
    const f = B.flash > 0 ? 0.6 : 0, rage = B.hp < B.max * 0.5;
    for (const m of mats) m.emissiveIntensity = 0.4 + f + (rage ? 0.2 + Math.sin(t * 8) * 0.1 : 0);
    inner.position.y = Math.sin(t * 1.4) * 0.12;
    inner.rotation.y = t * (rage ? 0.5 : 0.25);
    // the light it holds throbs; enraged it flickers, the star fighting back
    const s = 1 + Math.sin(t * 3) * 0.06 + (rage ? Math.sin(t * 17) * 0.05 : 0);
    heart.scale.setScalar(s);
    haloMat.opacity = 0.5 + Math.sin(t * 3) * 0.1 + (rage ? 0.15 : 0);
    claws.rotation.y = Math.sin(t * 0.7) * 0.15;
    rings.forEach((r, i) => {
      const k = (t * (rage ? 1.1 : 0.7) + i / 3) % 1;
      r.position.y = 2.2 - k * 1.7;
      r.material.opacity = 0.85 * (1 - k * 0.6);
    });
    jets.forEach((j, i) => j.scale.set(1, 0.8 + Math.sin(t * 12 + i) * 0.2, 1));
    aura.scale.setScalar(1 + Math.sin(t * 2.5) * 0.05);
  };
  return { group, inner, update };
}

// ---------------------------------------------------------------------------
// the twin suns over Sirius: the bright giant, and the little white dwarf the Syndicate is draining,
// a thin pale beam rising off it to the fleet
function twinSuns(scene, posA, posB, drained) {
  const g = new THREE.Group(), map = softDot();
  const sunA = new THREE.Sprite(new THREE.SpriteMaterial({ map, color: new THREE.Color(0xdcefff), transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  sunA.scale.setScalar(60);
  sunA.position.copy(posA);
  const discA = new THREE.Mesh(new THREE.CircleGeometry(9, 32), new THREE.MeshBasicMaterial({ color: glow(0xeaf6ff, 1.6), fog: false }));
  discA.position.copy(posA);
  const sunB = new THREE.Sprite(new THREE.SpriteMaterial({ map, color: new THREE.Color(STARLIGHT), transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  sunB.scale.setScalar(drained ? 26 : 18);
  sunB.position.copy(posB);
  const discB = new THREE.Mesh(new THREE.CircleGeometry(drained ? 4.2 : 2.6, 24), new THREE.MeshBasicMaterial({ color: glow(STARLIGHT, 2), fog: false }));
  discB.position.copy(posB);
  // the drain's beam, a pale shaft rising off the little star
  const beam = new THREE.Mesh(new THREE.PlaneGeometry(drained ? 3 : 1.4, 140), new THREE.MeshBasicMaterial({ color: glow(DRAIN, 1), transparent: true, opacity: 0.28, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, side: THREE.DoubleSide }));
  beam.position.set(posB.x, posB.y + 70, posB.z);
  g.add(sunA, discA, sunB, discB, beam);
  for (const o of [discA, discB, beam]) o.lookAt(0, o.position.y * 0.4, 0);
  scene.add(g);
  return (dt, t) => {
    sunB.material.opacity = 0.7 + Math.sin(t * 2.3) * 0.12; // (the little star flickers: it is being drunk)
    beam.material.opacity = 0.22 + Math.sin(t * 1.6) * 0.08;
  };
}
// rising motes (bubbles off the still pools; sparks off the crust)
function motes(scene, col, n, size, rise = 0.3) {
  const P = new Float32Array(n * 3), seed = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    P.set([rand(-24, 24), rand(0, 7), rand(-24, 24)], i * 3);
    seed[i] = rand(0.5, 1.5) * rise;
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
// a coral head: branching stems in the reef's colours (low: a tall prop in front of the hero hides them)
function coral() {
  const parts = [], glows = [];
  const col = [REEF.pink, REEF.coral, REEF.violet][Math.floor(rand(0, 3))];
  parts.push(part(G.sphere(0.5, 8, 6), REEF.sand, [0, 0.1, 0], [0, 0, 0], [1.2, 0.4, 1.2]));
  const n = 4 + Math.floor(rand(0, 4));
  for (let i = 0; i < n; i++) {
    const a = rand(0, TAU), tilt = rand(0.15, 0.6), h = rand(0.6, 1.5);
    const x = Math.cos(a) * 0.2, z = Math.sin(a) * 0.2;
    const tx = x + Math.cos(a) * Math.sin(tilt) * h, tz = z + Math.sin(a) * Math.sin(tilt) * h, ty = 0.2 + Math.cos(tilt) * h;
    parts.push(limb([x, 0.2, z], [tx, ty, tz], 0.1, col));
    parts.push(part(G.sphere(0.14, 6, 5), col, [tx, ty, tz]));
    // (the tips still glow with the last of the sea's light)
    if (i % 2 === 0) glows.push(part(G.sphere(0.07, 6, 5), glow(i % 4 ? TIDE : col, 2.2), [tx, ty + 0.14, tz]));
  }
  return { geo: mergeParts(parts), glow: mergeParts(glows.length ? glows : [part(G.sphere(0.04, 4, 3), glow(TIDE, 1), [0, 0.3, 0])]), r: 1.0 };
}
// a fallen frond of kelp lying on the bare reef, left when the water drained away
function kelp() {
  const parts = [], len = rand(1.6, 2.6);
  for (let i = 0; i < 5; i++) parts.push(part(G.box(0.22, 0.05, len / 5), REEF.kelp, [Math.sin(i * 0.9) * 0.15, 0.04, (i - 2) * (len / 5)], [0, Math.sin(i) * 0.2, 0]));
  return { geo: mergeParts(parts), glow: mergeParts([part(G.sphere(0.05, 4, 3), glow(TIDE, 1.6), [0, 0.1, len / 2])]), r: 0.6 };
}
// a pool of still sea left in a hollow of the reef (flat: walked over), its surface not moving at all
function stillPool(scene, x, z, r) {
  const m = new THREE.Mesh(new THREE.CircleGeometry(r, 32).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x1e5a68, metalness: 0.9, roughness: 0.08, transparent: true, opacity: 0.8 }));
  m.position.set(x, 0.03, z);
  scene.add(m);
  const rim = new THREE.Mesh(new THREE.RingGeometry(r, r + 0.12, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: glow(TIDE, 1.3), transparent: true, opacity: 0.45, blending: THREE.AdditiveBlending, depthWrite: false }));
  rim.position.set(x, 0.035, z);
  scene.add(rim);
  return rim;
}

// I · The Still Reef: Sera's reef, laid bare where the tide drained and never came back. Coral standing
// dry, kelp lying on the sand, pools of sea gone still as glass, the twin suns over the far side
export function decorStillreef(scene, R, obs, avoid, { freeSpot, placeProp }) {
  const anim = [];
  // (lit a little from within: under the dark sky the coral read as dull brown)
  const solid = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0.05, flatShading: true, emissive: 0x2a1418 });
  const gmat = new THREE.MeshBasicMaterial({ vertexColors: true });
  for (let i = 0; i < 18; i++) {
    const p = i % 4 === 3 ? kelp() : coral();
    const spot = freeSpot(R, obs, avoid, 8, p.r);
    if (spot) placeProp(scene, obs, p.geo, p.glow, solid, gmat, spot[0], spot[1], rand(0, TAU), p.r);
  }
  const rims = [];
  for (let i = 0; i < 6; i++) {
    const a = rand(0, TAU), d = rand(10, R - 6);
    rims.push(stillPool(scene, Math.cos(a) * d, Math.sin(a) * d, rand(1.4, 2.8)));
  }
  anim.push((dt, t) => rims.forEach((r, i) => (r.material.opacity = 0.35 + Math.sin(t * 0.9 + i) * 0.1)));
  anim.push(twinSuns(scene, new THREE.Vector3(-70, 60, -200), new THREE.Vector3(55, 85, -210), false));
  anim.push(motes(scene, TIDE, 90, 0.1, 0.35));
  return (dt, t, px, pz) => anim.forEach((f) => f(dt, t, px, pz));
}
// II · The Drowned Docks: the Syndicate's docks on the drained seabed. Cargo stacked about, pipes lying
// across the floor, its blue lamps, wrecks of the old sea far beyond
export function decorDrowneddocks(scene, R, obs, avoid, { freeSpot, placeProp }) {
  const anim = [];
  const solid = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45, metalness: 0.4, flatShading: true });
  const gmat = new THREE.MeshBasicMaterial({ vertexColors: true });
  for (let i = 0; i < 12; i++) {
    let p;
    if (i % 3 === 0) {
      // a stack of Syndicate cargo
      const h = rand(0.8, 1.6);
      p = { geo: mergeParts([part(G.box(1.6, h, 1.2), SY.armour, [0, h / 2, 0]), part(G.box(1.0, 0.7, 0.9), SY.dark, [0.2, h + 0.35, 0.05])]), glow: mergeParts([part(G.box(1.62, 0.06, 0.06), glow(SY.visor, 1.8), [0, h * 0.6, 0.6])]), r: 1.1 };
    } else if (i % 3 === 1) {
      // a pipe lying across the floor
      const L = rand(2.4, 3.6);
      p = { geo: mergeParts([part(G.cyl(0.3, 0.3, L, 10), SY.silver, [0, 0.3, 0], [0, 0, Math.PI / 2]), part(G.box(0.5, 0.5, 0.5), SY.dark, [L / 2, 0.25, 0]), part(G.box(0.5, 0.5, 0.5), SY.dark, [-L / 2, 0.25, 0])]), glow: mergeParts([part(G.torus(0.32, 0.03, 4, 16), glow(DRAIN, 2), [0, 0.3, 0], [0, Math.PI / 2, 0])]), r: 1.2 };
    } else {
      // a dock lamp, low, on a weighted foot
      p = { geo: mergeParts([part(G.cyl(0.4, 0.5, 0.3, 8), SY.dark, [0, 0.15, 0]), part(G.cyl(0.08, 0.08, 1.4, 6), SY.silver, [0, 0.95, 0])]), glow: mergeParts([part(G.sphere(0.18, 10, 8), glow(SY.visor, 2.4), [0, 1.75, 0])]), r: 0.6 };
    }
    const spot = freeSpot(R, obs, avoid, 9, p.r);
    if (spot) placeProp(scene, obs, p.geo, p.glow, solid, gmat, spot[0], spot[1], rand(0, TAU), p.r);
  }
  // wrecks of the old sea beyond the wall, lying on their sides
  const wrecks = mergeParts(Array.from({ length: 4 }, (_, i) => {
    const a = -0.8 + (i / 3) * 1.6;
    return part(G.cap(2.5, 9, 3, 8), 0x3a4a52, [Math.sin(a) * 34, 1.5, -Math.cos(a) * 34], [Math.PI / 2, a, 0.4]);
  }));
  const wm = new THREE.Mesh(wrecks, solid);
  wm.position.set(0, 0, -(R + 12));
  scene.add(wm);
  anim.push(twinSuns(scene, new THREE.Vector3(60, 55, -200), new THREE.Vector3(-40, 80, -210), true));
  anim.push(motes(scene, DRAIN, 80, 0.1, 0.2));
  return (dt, t, px, pz) => anim.forEach((f) => f(dt, t, px, pz));
}
// III · The Star-Drain, on Sirius B itself: the little star's crust, cracked and leaking white light,
// conduits of the drain running in over it, and the star's own glare filling the sky
export function decorSiriusb(scene, R, obs, avoid, { freeSpot, placeProp }) {
  const anim = [];
  const solid = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.4, metalness: 0.35, flatShading: true });
  const gmat = new THREE.MeshBasicMaterial({ vertexColors: true });
  // conduits of the drain laid over the crust toward the middle, in a ring near the wall
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * TAU, d = R - 6, x = Math.cos(a) * d, z = Math.sin(a) * d;
    if (avoid.some(([ax, az]) => Math.hypot(ax - x, az - z) < 4)) continue;
    const geo = mergeParts([part(G.box(1.2, 0.6, 2.4), SY.dark, [0, 0.3, 0]), part(G.cyl(0.25, 0.25, 2.6, 8), SY.silver, [0, 0.75, 0], [Math.PI / 2, 0, 0])]);
    placeProp(scene, obs, geo, mergeParts([part(G.torus(0.27, 0.04, 4, 14), glow(STARLIGHT, 2.4), [0, 0.75, 0.6])]), solid, gmat, x, z, -a + Math.PI / 2, 1.1);
  }
  // shards of white crust thrown up by the drain
  for (let i = 0; i < 8; i++) {
    const h = rand(0.6, 1.4);
    const p = { geo: mergeParts([part(G.oct(0.5), 0x3a3854, [0, h * 0.45, 0], [rand(-0.4, 0.4), 0, rand(-0.4, 0.4)], [0.8, h, 0.8])]), glow: mergeParts([part(G.oct(0.14), glow(STARLIGHT, 2.2), [0, h + 0.1, 0])]), r: 0.7 };
    const spot = freeSpot(R, obs, avoid, 9, p.r);
    if (spot) placeProp(scene, obs, p.geo, p.glow, solid, gmat, spot[0], spot[1], rand(0, TAU), p.r);
  }
  // the little star's glare low over the far side, Sirius A small and far beyond it
  anim.push(twinSuns(scene, new THREE.Vector3(80, 95, -230), new THREE.Vector3(-10, 40, -190), true));
  anim.push(motes(scene, STARLIGHT, 110, 0.1, 0.5));
  return (dt, t, px, pz) => anim.forEach((f) => f(dt, t, px, pz));
}

// the grounds' fine detail (512 tiles, every pattern repeating within 512)
// the Still Reef: wet sand in soft ripples, specks of broken coral
export function reefGround(n, m, x, y, S) {
  const rip = Math.sin(((y + n * 60) / S) * Math.PI * 2 * 7) * 0.5 + 0.5;
  const speck = m > 0.82 ? 0.08 : 0;
  return 0.88 + rip * 0.06 + (m - 0.5) * 0.12 + speck;
}
// the Drowned Docks: slabs of poured stone with seams, grates here and there
export function tidedockGround(n, m, x, y) {
  const seam = x % 96 < 2 || y % 96 < 2 ? -0.12 : 0;
  const grate = (Math.floor(x / 96) + Math.floor(y / 96)) % 5 === 0 && (x % 8 < 2 || y % 8 < 2) ? -0.1 : 0;
  return 0.9 + (m - 0.5) * 0.1 + (n - 0.5) * 0.06 + seam + grate;
}
// Sirius B's crust: dark plates, bright cracks between them where the star leaks through
export function siriusbGround(n, m, x, y) {
  const crack = Math.abs(Math.sin(x * 0.018 + n * 7) * Math.cos(y * 0.014 - m * 3)) < 0.04 ? 0.22 : 0;
  return 0.84 + (m - 0.5) * 0.12 + crack;
}

// ---------------------------------------------------------------------------
// The Turning Tide's trial (data.js: TSN): under the twin suns the tide moves again. It rises over the
// floor from the edge to a little island in the middle, and falls back. In its water every foe wades,
// slowed, and the hero strikes harder (the sea lends its strength); when it is at its height it breaks:
// a wave runs out from the middle, striking every foe in the water and throwing it back.
export function makeSiriusTwist(m) {
  return m.def.twist === 'tide' ? new TurningTide(m) : null;
}
const TIDE_EDGE = 40, TIDE_LOW = 33, TIDE_HIGH = 9, TIDE_CYCLE = 24, TIDE_POWER = 0.25, TIDE_SLOW = 0.4, WAVE_DMG = 32;
class TurningTide {
  constructor(m) {
    this.m = m;
    this.broke = false;
    this.r = TIDE_LOW;
    // (solid, not added light: added light vanished on a sun's bright floor)
    this.mat = new THREE.MeshBasicMaterial({ color: 0x14a07e, transparent: true, opacity: 0.5, depthWrite: false });
    this.rimMat = new THREE.MeshBasicMaterial({ color: 0xc8fff6, transparent: true, opacity: 0.9, depthWrite: false });
    this.g = new THREE.Group();
    this.water = new THREE.Mesh(new THREE.RingGeometry(1, TIDE_EDGE, 64, 1).rotateX(-Math.PI / 2), this.mat);
    this.water.position.y = 0.05;
    this.rim = new THREE.Mesh(new THREE.RingGeometry(0.97, 1, 64).rotateX(-Math.PI / 2), this.rimMat);
    this.rim.position.y = 0.06;
    this.g.add(this.water, this.rim);
    m.scene.add(this.g);
    this.setR(TIDE_LOW);
    m.app.ui.banner('THE TURNING TIDE', 'The tide moves again · in its water foes wade and your blows strike harder · at its height it breaks', 3.4, true);
  }

  // the water's inner edge at r (the ring is rebuilt by scaling: its inner edge at 1, its outer at the arena's edge)
  setR(r) {
    this.r = r;
    // (a ring from r to the edge: the geometry runs from 1 to TIDE_EDGE, so move its inner edge by
    // rebuilding the positions of the inner loop)
    const pos = this.water.geometry.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), z = pos.getZ(i), d = Math.hypot(x, z);
      if (d < TIDE_EDGE - 0.5) {
        const k = r / (d || 1);
        pos.setX(i, x * k);
        pos.setZ(i, z * k);
      }
    }
    pos.needsUpdate = true;
    this.rim.scale.set(r, 1, r);
  }

  wet(x, z) {
    return x * x + z * z > this.r * this.r;
  }

  // the hero in the water strikes harder (mission.js asks: a twist's dmgMul)
  dmgMul() {
    return this.heroWet ? 1 + TIDE_POWER : 1;
  }

  update(dt) {
    const m = this.m, P = m.player, play = m.phase === 'play' && !P.dead;
    // the tide: low, rising, high (it breaks), falling
    const k = 0.5 - 0.5 * Math.cos((m.t / TIDE_CYCLE) * TAU);
    this.setR(TIDE_LOW + (TIDE_HIGH - TIDE_LOW) * k);
    this.mat.opacity = 0.46 + Math.sin(m.clock * 1.6) * 0.05;
    this.heroWet = play && this.wet(P.x, P.z);
    if (this.heroWet !== this.wasWet && m.t > 3) m.app.ui.multikill(this.heroWet ? 'IN THE TIDE' : 'OUT OF THE TIDE', null, 0.8);
    this.wasWet = this.heroWet;
    // foes in the water wade
    if (play) for (const e of m.enemies) if (!e.dead && !e.fixed && this.wet(e.x, e.z)) {
      e.frozen = Math.max(e.frozen || 0, 0.2);
      e.slow = Math.max(e.slow || 0, TIDE_SLOW);
    }
    // at its height the tide breaks: a wave from the middle out
    if (play && k > 0.97 && !this.broke) {
      this.broke = true;
      m.app.ui.multikill('THE TIDE BREAKS', null, 1.4);
      m.app.flash(0.3);
      m.rings.spawn(0, 0, TIDE_EDGE - 4, 0xc8fff6, 1.0);
      m.rings.spawn(0, 0, TIDE_HIGH + 2, 0x4fd8d0, 0.6);
      m.app.sfx.play('crit');
      for (const e of m.enemies) {
        if (e.dead || !this.wet(e.x, e.z)) continue;
        const d = Math.hypot(e.x, e.z) || 1;
        m.hit(e, WAVE_DMG, (e.x / d) * 7, (e.z / d) * 7);
      }
    } else if (k < 0.7) this.broke = false;
  }

  // the balance bot: into the water while it covers most of the floor
  botSteer(mv) {
    const P = this.m.player, d = Math.hypot(P.x, P.z);
    if (this.heroWet || this.r > 22 || d < 1) return false;
    mv.x = P.x / d;
    mv.z = P.z / d;
    return true;
  }

  dispose() {
    this.m.scene.remove(this.g);
    this.water.geometry.dispose();
    this.rim.geometry.dispose();
    this.mat.dispose();
    this.rimMat.dispose();
  }
}
