// Antares (World XIV): the red supergiant, the heart of the Scorpion, about to burst. Its people load their arks
// for the long road out while the star throws its flares across the land, and the brood born in its fire (the
// Flare Wyrm's) comes up out of the ground. Built from primitives like everything else (no model or texture files).
// As in arcturus.js: foes are merged vertex-coloured meshes drawn as instanced hordes (they face +Z); the Wyrm's
// eggs are fixed foes; the Flare Wyrm is a flying boss. The ground is a mid-tone ash, so the heroes stand out from
// it under the red light (maps-contrast-with-fighters); the shade behind a pillar is a cool blue so it reads.
import * as THREE from 'three';
import { part, mergeParts, glow, rand, TAU, softDot } from './util.js';

const G = {
  sphere: (r = 1, w = 12, h = 8) => new THREE.SphereGeometry(r, w, h),
  cap: (r, l, cs = 3, rs = 6) => new THREE.CapsuleGeometry(r, l, cs, rs),
  cone: (r, h, s = 6) => new THREE.ConeGeometry(r, h, s),
  box: (x, y, z) => new THREE.BoxGeometry(x, y, z),
  cyl: (rt, rb, h, s = 8) => new THREE.CylinderGeometry(rt, rb, h, s),
  torus: (r, t, rs = 6, ts = 24) => new THREE.TorusGeometry(r, t, rs, ts),
  ico: (r) => new THREE.IcosahedronGeometry(r, 0),
  dodec: (r) => new THREE.DodecahedronGeometry(r, 0),
};
const V = (a) => new THREE.Vector3(...a);
const UP = new THREE.Vector3(0, 1, 0);
function limb(a, b, r, color) {
  const A = V(a), B = V(b), d = B.clone().sub(A), L = d.length();
  const e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, d.normalize()));
  return part(G.cap(r, Math.max(0.01, L - 2 * r), 2, 6), color, A.add(B).multiplyScalar(0.5).toArray(), [e.x, e.y, e.z]);
}
const mirror = (fn) => [...fn(1), ...fn(-1)];

// Antares: a deep red giant; a flare: orange-white fire; the brood's own fire; the shade: a cool blue on the ash
export const SUN = 0xff4a2a, FLARE = 0xffb04a, EMBER = 0xff6a1a, SHADE = 0x6a8ad0;
const AN = { basalt: 0x4a403c, basalt2: 0x2e2624, ash: 0x9a8a80, iron: 0x6a5c54, copper: 0xc8804a, white: 0xe8e2d6, slag: 0x241a16, crust: 0x5a3426 };

// ---------------------------------------------------------------------------
// The Ember Wisp: a spark of the star come down in the flares, a lump of molten crust with the fire showing
// through it and a tail of flame behind. Quick and light; it flies at the living in swarms.
export function emberGeo() {
  const body = mergeParts([
    part(G.ico(0.3), AN.crust, [0, 1.1, 0]), // the crust
    part(G.ico(0.17), AN.slag, [0.1, 1.26, -0.08]),
    ...mirror((s) => [part(G.cone(0.07, 0.3, 4), AN.basalt2, [s * 0.24, 1.24, -0.02], [0, 0, -s * 1.1])]), // two spurs
  ]);
  const glowGeo = mergeParts([
    part(G.sphere(0.2, 8, 6), glow(EMBER, 2.4), [0, 1.1, 0.06]), // the fire showing through
    part(G.cone(0.2, 0.8, 6), glow(FLARE, 1.8), [0, 1.1, -0.5], [-Math.PI / 2, 0, 0]), // its tail of flame
    part(G.box(0.14, 0.03, 0.03), glow(FLARE, 2.6), [0, 1.16, 0.28]), // its eyes
  ]);
  return { body, glow: glowGeo };
}

// The Slag Crawler: a beast of the brood that grew in the cooling slag, a low shell of basalt plates on six legs,
// the fire glowing in its seams and its maw. Slow and heavy: it hits hard and takes a lot to break.
export function slagGeo() {
  const { basalt, basalt2, crust } = AN;
  const body = mergeParts([
    part(G.sphere(0.62, 10, 8), basalt, [0, 0.6, 0], [0, 0, 0], [1, 0.62, 1.25]), // the shell
    part(G.sphere(0.5, 10, 8), basalt2, [0, 0.8, -0.12], [0, 0, 0], [0.86, 0.5, 1.0]), // its back plate
    part(G.sphere(0.3, 10, 8), crust, [0, 0.55, 0.74], [0, 0, 0], [1, 0.8, 1]), // the head
    ...[-0.36, 0, 0.36].map((z) => part(G.cone(0.1, 0.36, 5), basalt2, [0, 1.08, z - 0.1])), // the spines
    ...mirror((s) => [-0.42, 0, 0.42].map((z) => limb([s * 0.45, 0.5, z], [s * 0.88, 0.06, z * 1.15], 0.07, basalt2))),
    ...mirror((s) => [part(G.cone(0.06, 0.3, 4), basalt2, [s * 0.14, 0.42, 1.0], [Math.PI / 2, 0, 0])]), // its mandibles
  ]);
  const glowGeo = mergeParts([
    part(G.box(0.05, 0.04, 1.2), glow(EMBER, 2.0), [0.22, 0.96, -0.1]), // the fire in its seams
    part(G.box(0.05, 0.04, 1.2), glow(EMBER, 2.0), [-0.22, 0.96, -0.1]),
    part(G.box(0.7, 0.04, 0.05), glow(EMBER, 2.0), [0, 0.98, 0.2]),
    part(G.sphere(0.12, 8, 6), glow(FLARE, 2.4), [0, 0.5, 0.98]), // its maw
    part(G.box(0.18, 0.03, 0.03), glow(FLARE, 2.6), [0, 0.66, 0.98]), // its eyes
  ]);
  return { body, glow: glowGeo };
}

// a Wyrm egg of the Brood Furnace (the second stage): an egg of black crust in a nest of basalt spikes, the fire
// of the young Wyrm showing through its veins; break all three and the Broodmother comes
export function wyrmEggGeo() {
  const { basalt, basalt2, crust } = AN;
  const body = mergeParts([
    part(G.cyl(1.8, 2.1, 0.5, 10), basalt2, [0, 0.25, 0]), // the nest's floor
    ...Array.from({ length: 8 }, (_, i) => {
      const a = (i / 8) * TAU + 0.2, x = Math.cos(a) * 1.65, z = Math.sin(a) * 1.65;
      return part(G.cone(0.32, 2.2, 5), i % 2 ? basalt : basalt2, [x, 1.2, z], [Math.sin(a) * 0.35, 0, -Math.cos(a) * 0.35]);
    }), // the spikes round it, leaning out
    part(G.sphere(1.25, 16, 12), crust, [0, 2.3, 0], [0, 0, 0], [1, 1.45, 1]), // the egg
  ]);
  const glowGeo = mergeParts([
    ...[0, 1, 2].map((i) => part(G.torus(1.27, 0.05, 4, 32), glow(EMBER, 2.0), [0, 2.3, 0], [0, (i / 3) * Math.PI, 0], [1, 1.45, 1])), // its veins
    part(G.torus(1.27, 0.06, 4, 32), glow(EMBER, 2.0), [0, 2.3, 0], [Math.PI / 2, 0, 0]),
    part(G.sphere(0.3, 10, 8), glow(FLARE, 2.6), [0, 4.1, 0]), // the crack at its top
  ]);
  return { body, glow: glowGeo };
}

// ---------------------------------------------------------------------------
// The Flare Wyrm: born in the heart of the dying star, a serpent of molten crust as long as a ship, wings of
// flame, the fire beating along it from head to tail. It drinks the star's light and makes it burst the sooner.
// It flies as the great flying bosses do (mission.js); its body coils behind it.
export function makeFlareWyrm() {
  const group = new THREE.Group(), inner = new THREE.Group();
  group.add(inner);
  const crust = new THREE.MeshStandardMaterial({ color: AN.crust, roughness: 0.7, flatShading: true, emissive: new THREE.Color(0x3a1206), emissiveIntensity: 0.6 });
  const plate = new THREE.MeshStandardMaterial({ color: AN.basalt, roughness: 0.8, flatShading: true, emissive: new THREE.Color(0x1a0a06), emissiveIntensity: 0.5 });
  const fire = new THREE.MeshBasicMaterial({ color: glow(EMBER, 2.2) });
  const flare = new THREE.MeshBasicMaterial({ color: glow(FLARE, 1.9), transparent: true, opacity: 0.8, depthWrite: false, side: THREE.DoubleSide });
  const add = (geo, mat, x, y, z, parent = inner) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    parent.add(m);
    return m;
  };
  // the body: nine coils behind the head, each smaller, a band of fire round each and a spine of basalt on it
  const N = 9, segs = [];
  for (let i = 0; i < N; i++) {
    const s = new THREE.Group(), r = 0.95 * (1 - i / (N + 3));
    add(G.dodec(r), crust, 0, 0, 0, s);
    add(G.torus(r * 0.92, 0.07 + r * 0.04, 4, 18), fire, 0, 0, 0, s); // (a band round the body, across its length)
    add(G.cone(r * 0.32, r * 1.1, 5), plate, 0, r * 0.95, 0, s).rotation.x = -0.35;
    inner.add(s);
    segs.push(s);
  }
  // the tail: a blade of flame
  const tail = add(G.cone(0.32, 1.8, 6), flare, 0, 0, 0);
  // the head: a long crust skull, its jaw open on the fire, horns swept back, eyes of white fire
  const head = new THREE.Group();
  inner.add(head);
  add(G.dodec(1.05), crust, 0, 0, 0, head).scale.set(1, 0.8, 1.3);
  add(G.cone(0.55, 1.4, 6), crust, 0, 0.05, 1.3, head).rotation.x = Math.PI / 2; // the snout
  const jaw = add(G.cone(0.45, 1.2, 6), plate, 0, -0.45, 1.1, head);
  jaw.rotation.x = Math.PI / 2 + 0.3;
  add(G.sphere(0.32, 10, 8), fire, 0, -0.25, 1.15, head); // the fire in its maw
  for (const s of [1, -1]) {
    add(G.cone(0.16, 1.5, 5), plate, s * 0.5, 0.6, -0.5, head).rotation.set(-1.1, 0, -s * 0.4); // horns
    add(G.cone(0.1, 0.9, 5), plate, s * 0.75, 0.2, -0.3, head).rotation.set(-1.3, 0, -s * 0.9);
    add(G.sphere(0.12, 8, 6), new THREE.MeshBasicMaterial({ color: glow(0xfff0c0, 2.6) }), s * 0.42, 0.28, 0.75, head); // eyes
  }
  // the wings: two sails of flame on the second coil, ribs of basalt through them
  const wingShape = new THREE.Shape();
  wingShape.moveTo(0, 0);
  wingShape.quadraticCurveTo(2.2, 2.2, 4.6, 1.4);
  wingShape.lineTo(3.4, 0.4);
  wingShape.lineTo(4.0, -0.8);
  wingShape.lineTo(2.4, -0.4);
  wingShape.quadraticCurveTo(1.2, -0.9, 0, -0.5);
  const wingGeo = new THREE.ShapeGeometry(wingShape, 6);
  const wings = [1, -1].map((s) => {
    const w = new THREE.Group();
    const sail = add(wingGeo, flare, 0, 0, 0, w);
    sail.rotation.x = -Math.PI / 2;
    sail.scale.set(s, 1, 1);
    add(G.cyl(0.06, 0.04, 4.6, 5), plate, s * 2.3, 0, 0.3, w).rotation.z = Math.PI / 2;
    inner.add(w);
    return { w, s };
  });
  const mats = [crust, plate];
  const update = (B, t) => {
    const f = B.flash > 0 ? 0.7 : 0, rage = B.hp < B.max * 0.5, sp = rage ? 2.8 : 1.8;
    for (const m of mats) m.emissiveIntensity = (m === crust ? 0.6 : 0.5) + f + (rage ? 0.25 + Math.sin(t * 9) * 0.1 : 0);
    // the coils follow the head, the wave running back along them
    const hx = Math.sin(t * sp) * 0.25, hy = 2.8 + Math.sin(t * sp * 0.8) * 0.25;
    head.position.set(hx, hy, 1.4);
    head.rotation.set(Math.sin(t * sp * 0.8 + 0.6) * 0.12, Math.sin(t * sp) * 0.18, 0);
    jaw.rotation.x = Math.PI / 2 + 0.25 + Math.max(0, Math.sin(t * (rage ? 4 : 2.2))) * 0.35;
    let last = null;
    segs.forEach((s, i) => {
      const k = i + 1;
      s.position.set(Math.sin(t * sp - k * 0.55) * (0.3 + k * 0.13), 2.6 + Math.sin(t * sp * 0.8 - k * 0.5) * (0.2 + k * 0.05), 0.2 - k * 1.1);
      s.rotation.z = Math.sin(t * sp - k * 0.55) * 0.3;
      last = s;
    });
    tail.position.set(last.position.x, last.position.y, last.position.z - 1.1);
    tail.rotation.set(-Math.PI / 2, 0, Math.sin(t * sp - 10 * 0.55) * 0.4);
    // the wings beat on the second coil
    const root = segs[1].position;
    for (const { w, s } of wings) {
      w.position.copy(root);
      w.rotation.set(0, 0, s * (0.25 + Math.sin(t * (rage ? 4.2 : 3)) * 0.45));
    }
    flare.opacity = 0.72 + Math.sin(t * 6) * 0.1 + (rage ? 0.1 : 0);
  };
  return { group, inner, update };
}

// ---------------------------------------------------------------------------
// Antares over the land: a vast red disc low on the far side, its glow wide, a loop of flame standing off it,
// the whole star breathing in and out (it is dying)
function antaresSun(scene, pos, size = 1) {
  const g = new THREE.Group(), map = softDot();
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, color: new THREE.Color(SUN), transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  s.scale.setScalar(110 * size);
  s.position.copy(pos);
  const discMat = new THREE.MeshBasicMaterial({ color: glow(0xff6a3a, 1.35), fog: false });
  const disc = new THREE.Mesh(new THREE.CircleGeometry(24 * size, 48), discMat);
  disc.position.copy(pos);
  disc.lookAt(0, pos.y * 0.4, 0);
  // a loop of flame standing off its rim
  const loop = new THREE.Mesh(new THREE.TorusGeometry(9 * size, 1.1 * size, 6, 30, Math.PI), new THREE.MeshBasicMaterial({ color: glow(FLARE, 1.6), transparent: true, opacity: 0.8, fog: false, depthWrite: false }));
  loop.position.copy(pos).add(new THREE.Vector3(16 * size, 14 * size, 2));
  loop.lookAt(0, pos.y * 0.4, 0);
  loop.rotateZ(-0.7);
  g.add(s, disc, loop);
  scene.add(g);
  return (dt, t) => {
    const b = Math.sin(t * 0.5);
    s.material.opacity = 0.5 + b * 0.07;
    disc.scale.setScalar(1 + b * 0.02);
    loop.material.opacity = 0.65 + Math.sin(t * 1.3) * 0.15;
  };
}
// the arks beyond the wall: long white hulls on their cradles, copper rings round them, engines lit; now and then
// one lifts away up the sky (the people of Antares leaving)
function arkLine(scene, z, n, solid) {
  const parts = [], arks = [];
  for (let i = 0; i < n; i++) {
    const x = -46 + (i / (n - 1)) * 92, h = 6 + (i % 2) * 3;
    parts.push(part(G.cyl(1.2, 1.6, h, 8), AN.iron, [x, h / 2, 0]), part(G.box(6, 0.8, 2.4), AN.basalt, [x, h, 0])); // the cradle
    arks.push([x, h + 3.2, i]);
  }
  const m = new THREE.Mesh(mergeParts(parts), solid);
  m.position.z = z;
  scene.add(m);
  const hullGeo = mergeParts([
    part(G.sphere(1, 16, 10), AN.white, [0, 0, 0], [0, 0, 0], [5.2, 2.2, 2.2]),
    part(G.torus(2.25, 0.18, 4, 24), AN.copper, [1.6, 0, 0], [0, Math.PI / 2, 0]),
    part(G.torus(2.1, 0.16, 4, 24), AN.copper, [-1.8, 0, 0], [0, Math.PI / 2, 0]),
    part(G.box(2.4, 0.2, 5.6), AN.iron, [-2.6, 0, 0]), // its fins
  ]);
  const engGeo = mergeParts([part(G.sphere(0.9, 10, 8), 0xffffff, [-5.1, 0, 0])]);
  const engMat = new THREE.MeshBasicMaterial({ color: glow(0xbfe8ff, 1.8), fog: false });
  const ships = arks.map(([x, y, i]) => {
    const g = new THREE.Group();
    g.add(new THREE.Mesh(hullGeo, solid), new THREE.Mesh(engGeo, engMat));
    g.position.set(x, y, z);
    g.rotation.z = Math.PI / 2; // (standing on its tail, nose up, ready to go)
    scene.add(g);
    return { g, y0: y, wait: 6 + i * 7, up: 0 };
  });
  return (dt) => {
    for (const S of ships) {
      S.wait -= dt;
      if (S.wait > 0) continue;
      S.up += dt;
      S.g.position.y = S.y0 + S.up * S.up * 1.4;
      if (S.g.position.y > 140) {
        S.g.position.y = S.y0;
        S.up = 0;
        S.wait = rand(18, 30);
      }
    }
  };
}
// sparks drifting up off the ash: the star's fire, some brighter flecks among them
function sparks(scene, n, size) {
  const P = new Float32Array(n * 3), C = new Float32Array(n * 3), seed = new Float32Array(n);
  const a = new THREE.Color(glow(EMBER, 1.1)), b = new THREE.Color(glow(FLARE, 1.3));
  for (let i = 0; i < n; i++) {
    P.set([rand(-24, 24), rand(0, 7), rand(-24, 24)], i * 3);
    const c = i % 4 === 0 ? b : a;
    C.set([c.r, c.g, c.b], i * 3);
    seed[i] = rand(0.3, 0.8);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(P, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(C, 3));
  const pts = new THREE.Points(geo, new THREE.PointsMaterial({ vertexColors: true, size, transparent: true, opacity: 0.7, depthWrite: false }));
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
// props: a basalt obelisk (tall, wide: its shade is where you stand when a flare comes), a slag mound, a broken
// ark crate left on the road
function obelisk() {
  const h = rand(3.2, 4.8), w = rand(0.95, 1.25);
  return {
    geo: mergeParts([
      part(G.box(w * 1.7, h, w * 1.7), AN.basalt, [0, h / 2, 0]),
      part(G.cone(w * 1.2, 1.1, 4), AN.basalt2, [0, h + 0.55, 0], [0, Math.PI / 4, 0]),
      part(G.box(w * 1.85, 0.3, w * 1.85), AN.copper, [0, h * 0.62, 0]),
      part(G.box(w * 2.1, 0.4, w * 2.1), AN.basalt2, [0, 0.2, 0]),
    ]),
    glow: mergeParts([part(G.box(0.08, h * 0.5, 0.08), glow(EMBER, 1.6), [w * 0.86, h * 0.36, w * 0.4]), part(G.box(0.08, h * 0.3, 0.08), glow(EMBER, 1.6), [-w * 0.86, h * 0.72, -w * 0.2])]),
    r: w * 1.15,
  };
}
function slagMound() {
  return { geo: mergeParts([part(G.dodec(1.0), AN.basalt2, [0, 0.4, 0], [0.3, 0.5, 0], [1.3, 0.6, 1.1]), part(G.dodec(0.6), AN.basalt, [0.5, 0.7, 0.2], [0.2, 0.9, 0])]), glow: mergeParts([part(G.sphere(0.22, 8, 6), glow(EMBER, 1.8), [-0.3, 0.75, 0.3])]), r: 1.2 };
}
function arkCrate() {
  return { geo: mergeParts([part(G.box(1.6, 1.0, 1.1), AN.white, [0, 0.5, 0]), part(G.box(1.7, 0.14, 1.2), AN.copper, [0, 0.9, 0]), part(G.box(1.7, 0.14, 1.2), AN.copper, [0, 0.12, 0])]), glow: null, r: 1.0 };
}
function scatter(scene, R, obs, avoid, h, n, make, solid, gmat) {
  for (let i = 0; i < n; i++) {
    const p = make(i);
    const spot = h.freeSpot(R, obs, avoid, 7, p.r);
    if (spot) h.placeProp(scene, obs, p.geo, p.glow, solid, gmat, spot[0], spot[1], rand(0, TAU), p.r);
  }
}
const mats = () => [new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, metalness: 0.1, flatShading: true, emissive: 0x140806 }), new THREE.MeshBasicMaterial({ vertexColors: true })];

// I · The Ember Fields: the ash plain on the road to the arks, basalt obelisks standing across it (their shade the
// only safe place in a flare), crates left on the road, the arks on their cradles beyond, Antares low and vast
export function decorEmberfields(scene, R, obs, avoid, h) {
  const anim = [], [solid, gmat] = mats();
  scatter(scene, R, obs, avoid, h, 16, (i) => (i % 4 === 3 ? arkCrate() : obelisk()), solid, gmat);
  anim.push(antaresSun(scene, new THREE.Vector3(-30, 40, -230), 1.15));
  anim.push(arkLine(scene, -(R + 26), 6, solid));
  anim.push(sparks(scene, 90, 0.11));
  return (dt, t, px, pz) => anim.forEach((f) => f(dt, t, px, pz));
}
// II · The Brood Furnace: a hollow of cooling slag where the Wyrm laid its eggs, slag mounds and obelisks, the
// furnace's walls of basalt round it with fire falling down them
export function decorBroodfurnace(scene, R, obs, avoid, h) {
  const anim = [], [solid, gmat] = mats();
  scatter(scene, R, obs, avoid, h, 13, (i) => (i % 3 === 2 ? slagMound() : obelisk()), solid, gmat);
  // the furnace walls: a crown of basalt cliffs beyond the arena, falls of fire down them
  const wall = new THREE.Mesh(mergeParts(Array.from({ length: 14 }, (_, i) => {
    const a = (i / 14) * Math.PI + Math.PI, d = R + 18 + (i % 3) * 4, hgt = 16 + (i % 4) * 6;
    return part(G.cyl(5, 8, hgt, 6), i % 2 ? AN.basalt : AN.basalt2, [Math.cos(a) * d, hgt / 2, Math.sin(a) * d]);
  })), solid);
  scene.add(wall);
  const fallMat = new THREE.MeshBasicMaterial({ color: glow(EMBER, 1.5), transparent: true, opacity: 0.75, fog: false, depthWrite: false, side: THREE.DoubleSide });
  const falls = [];
  for (let i = 0; i < 5; i++) {
    const a = Math.PI + 0.35 + i * 0.6, d = R + 15;
    const f = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 18), fallMat);
    f.position.set(Math.cos(a) * d, 9, Math.sin(a) * d);
    f.lookAt(0, 9, 0);
    scene.add(f);
    falls.push(f);
  }
  anim.push((dt, t) => (fallMat.opacity = 0.65 + Math.sin(t * 3) * 0.1));
  anim.push(antaresSun(scene, new THREE.Vector3(40, 46, -230), 1.0));
  anim.push(sparks(scene, 110, 0.12));
  return (dt, t, px, pz) => anim.forEach((f) => f(dt, t, px, pz));
}
// III · The Heart of Antares: a ring of obelisks on a shelf of basalt at the star's very edge, the star filling
// the sky beyond, its flares rising off it
export function decorHeartofantares(scene, R, obs, avoid, h) {
  const anim = [], [solid, gmat] = mats();
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * TAU + 0.3, d = R - 9 - (i % 2) * 6, x = Math.cos(a) * d, z = Math.sin(a) * d;
    if (avoid.some(([ax, az]) => Math.hypot(ax - x, az - z) < 5)) continue;
    const p = obelisk();
    h.placeProp(scene, obs, p.geo, p.glow, solid, gmat, x, z, rand(0, TAU), p.r);
  }
  scatter(scene, R, obs, avoid, h, 3, () => slagMound(), solid, gmat);
  anim.push(antaresSun(scene, new THREE.Vector3(0, 30, -200), 2.6));
  anim.push(sparks(scene, 130, 0.13));
  return (dt, t, px, pz) => anim.forEach((f) => f(dt, t, px, pz));
}

// the grounds' fine detail (512 tiles, every pattern repeating within 512: F a whole turn over the tile)
const F = TAU / 512;
// the Ember Fields: ash in cracked plates, the cracks a shade darker
export function antAshGround(n, m, x, y) {
  const cx = Math.abs(Math.sin(x * F * 4 + Math.sin(y * F * 3) * 2)) < 0.05 ? -0.12 : 0;
  const cy = Math.abs(Math.sin(y * F * 5 + Math.sin(x * F * 2) * 2.4)) < 0.05 ? -0.12 : 0;
  return 0.9 + (m - 0.5) * 0.12 + cx + cy;
}
// the Brood Furnace: slag in long cooled flows, ridges where each flow stopped
export function antSlagGround(n, m, x, y) {
  const flow = Math.sin(y * F * 6 + Math.sin(x * F * 2) * 3);
  const ridge = Math.abs(flow) < 0.08 ? -0.14 : flow > 0.7 ? 0.05 : 0;
  return 0.9 + (m - 0.5) * 0.1 + ridge;
}
// the Heart of Antares: a shelf of basalt, rings round the middle and rays out from it like the star's own
export function antHeartGround(n, m, x, y) {
  const dx = x - 256, dy = y - 256, d = Math.hypot(dx, dy), a = Math.atan2(dy, dx);
  const ray = Math.abs(Math.sin(a * 8)) < 0.04 ? -0.1 : 0;
  const ring = Math.abs((d % 64) - 32) < 1.5 ? -0.09 : 0;
  return 0.9 + (m - 0.5) * 0.08 + ray + ring;
}

// ---------------------------------------------------------------------------
// the Dark Hold's hunter (the panic stage): the Brood-Stalker, a young wyrm low on four legs, its crust still soft and
// the fire showing along its back, horns swept back, its mouth full of fire
export function stalkerGeo() {
  const { crust, basalt, basalt2 } = AN;
  const body = mergeParts([
    part(G.sphere(0.7, 12, 10), crust, [0, 1.0, 0], [0, 0, 0], [0.8, 0.7, 1.6]), // the long body
    part(G.sphere(0.42, 10, 8), crust, [0, 1.25, 1.15], [0, 0, 0], [0.9, 0.75, 1.2]), // the head
    part(G.cone(0.3, 0.8, 6), basalt2, [0, 1.15, 1.75], [Math.PI / 2, 0, 0]), // its snout
    ...mirror((s) => [part(G.cone(0.08, 0.6, 5), basalt2, [s * 0.25, 1.6, 0.9], [-0.9, 0, -s * 0.3])]), // horns
    ...mirror((s) => [0.6, -0.6].map((z) => limb([s * 0.4, 0.9, z], [s * 0.72, 0.05, z + 0.1], 0.1, basalt))), // legs
    part(G.cone(0.25, 1.6, 6), crust, [0, 0.9, -1.6], [-Math.PI / 2 - 0.2, 0, 0]), // the tail
    ...[0.4, 0, -0.4, -0.8].map((z) => part(G.cone(0.1, 0.35, 4), basalt2, [0, 1.5, z])), // spines
  ]);
  const glowGeo = mergeParts([
    part(G.box(0.05, 0.05, 1.6), glow(EMBER, 2.0), [0, 1.45, -0.1]), // the fire along its back
    part(G.sphere(0.16, 8, 6), glow(FLARE, 2.6), [0, 1.0, 2.0]), // the fire in its mouth
    ...mirror((s) => [part(G.sphere(0.07, 6, 4), glow(0xfff0c0, 2.8), [s * 0.2, 1.4, 1.5])]), // its eyes
  ]);
  return { body, glow: glowGeo };
}

// ---------------------------------------------------------------------------
// The flares (Antares's story stages, def.flare): every so often the dying star throws a flare across the field.
// First the warning: the sky on its side burns and the shade behind every pillar shows on the ground in blue; then
// a wall of fire sweeps across. Caught in the open, the hero burns (a share of full health); foes in the open burn
// too (a share of theirs, so the swarm thins). Anything solid casts shade: the obelisks, the crates, the mounds.
// Made once per stage (one wall, one instanced set of shade strips) and moved each flare.
const FLARE_WARN = 2.4, FLARE_PASS = 2.4, SHADE_LEN = 7.5, SHADE_PAD = 0.45, FLARE_BAND = 4.5, MAX_SHADES = 48;
export class SolarFlares {
  constructor(m, R, opt) {
    this.m = m;
    this.R = R;
    this.every = opt.every || 18;
    this.share = opt.dmg || 0.2; // of the hero's full health
    this.foe = opt.foe ?? 0.4; // of a foe's
    this.t = opt.first ?? 12;
    this.state = 0; // 0 waiting, 1 warning, 2 passing, 3 fading
    this.d = new THREE.Vector2(1, 0);
    this.g = new THREE.Group();
    // the casters: the arena's solid props (their shade is where to stand)
    this.casters = m.obstacles.filter((o) => o.r >= 0.6 && Math.hypot(o.x, o.z) < R).slice(0, MAX_SHADES);
    this.shadeMat = new THREE.MeshBasicMaterial({ color: SHADE, transparent: true, opacity: 0, depthWrite: false });
    this.shades = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2).translate(0, 0, 0.5), this.shadeMat, Math.max(1, this.casters.length));
    this.shades.count = this.casters.length;
    this.shades.frustumCulled = false;
    this.shades.position.y = 0.05;
    this.shades.renderOrder = -1; // (before the arena's low haze, which draws at 1 and would hide them)
    // the wall of fire: a tall burning sheet, and the band it scorches on the ground under it
    this.wallMat = new THREE.MeshBasicMaterial({ color: glow(FLARE, 1.6), transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, fog: false });
    this.bandMat = new THREE.MeshBasicMaterial({ color: glow(FLARE, 1.9), transparent: true, opacity: 0, depthWrite: false });
    this.wall = new THREE.Group();
    const W = (R + 8) * 2;
    // (low, about a hero high: a tall sheet passing between the camera and the hero hid half the screen)
    const sheet = new THREE.Mesh(new THREE.PlaneGeometry(W, 2.4).translate(0, 1.2, 0), this.wallMat);
    const sheet2 = new THREE.Mesh(new THREE.PlaneGeometry(W, 1.3).translate(0, 0.65, -1.3), this.wallMat);
    const band = new THREE.Mesh(new THREE.PlaneGeometry(W, FLARE_BAND).rotateX(-Math.PI / 2), this.bandMat);
    band.position.y = 0.07;
    band.renderOrder = -1;
    this.wall.add(sheet, sheet2, band);
    this.wall.visible = false;
    // the warning: the sky on the flare's side burning
    this.skyMat = new THREE.SpriteMaterial({ map: softDot(), color: new THREE.Color(FLARE), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
    this.sky = new THREE.Sprite(this.skyMat);
    this.sky.scale.setScalar(30);
    this.g.add(this.shades, this.wall, this.sky);
    m.scene.add(this.g);
    this.mx = new THREE.Matrix4();
  }
  // in the shade of something solid, for the flare going along d
  inShade(x, z) {
    const dx = this.d.x, dz = this.d.y;
    for (const c of this.casters) {
      const vx = x - c.x, vz = z - c.z, along = vx * dx + vz * dz;
      if (along < -c.r * 0.4 || along > SHADE_LEN) continue;
      if (Math.abs(vx * dz - vz * dx) < c.r + SHADE_PAD) return true;
    }
    return false;
  }
  begin() {
    const m = this.m, a = rand(0, TAU);
    this.d.set(Math.cos(a), Math.sin(a));
    this.state = 1;
    this.k = 0;
    // the shade strips: from each caster, away from the flare
    const yaw = Math.atan2(this.d.x, this.d.y);
    const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), yaw), s = new THREE.Vector3(), p = new THREE.Vector3();
    this.casters.forEach((c, i) => {
      s.set((c.r + SHADE_PAD) * 2, 1, SHADE_LEN);
      p.set(c.x, 0, c.z);
      this.mx.compose(p, q, s);
      this.shades.setMatrixAt(i, this.mx);
    });
    this.shades.instanceMatrix.needsUpdate = true;
    this.wall.rotation.y = yaw;
    this.sky.position.set(-this.d.x * (this.R + 10), 6, -this.d.y * (this.R + 10));
    const T = m.app.save.tipsDone || (m.app.save.tipsDone = {});
    if (!T.flare) {
      T.flare = 1;
      m.app.ui.tip('A solar flare is coming · <b>stand in the blue shade behind a pillar</b> until the wall of fire has passed · foes in the open burn', 6);
    } else m.app.ui.banner('SOLAR FLARE', 'Into the shade!', 1.4);
    m.app.sfx.play('alarm');
  }
  update(dt) {
    const m = this.m;
    if (this.state === 0) {
      if (m.phase !== 'play') return;
      this.t -= dt;
      if (this.t <= 0) this.begin();
      return;
    }
    this.k += dt;
    if (this.state === 1) {
      const f = Math.min(1, this.k / 0.5);
      this.shadeMat.opacity = 0.5 * f;
      this.skyMat.opacity = 0.25 + 0.25 * f + Math.sin(this.k * 14) * 0.06;
      if (this.k >= FLARE_WARN) {
        this.state = 2;
        this.k = 0;
        this.s = -(this.R + 6);
        this.wall.visible = true;
        m.app.sfx.play('whoosh');
      }
      return;
    }
    if (this.state === 2) {
      const from = this.s, span = (this.R + 6) * 2;
      this.s = -(this.R + 6) + span * Math.min(1, this.k / FLARE_PASS);
      this.wall.position.set(this.d.x * this.s, 0, this.d.y * this.s);
      this.wallMat.opacity = 0.5 + Math.sin(this.k * 20) * 0.08;
      this.bandMat.opacity = 1;
      // sparks thrown up all along the wall
      for (let i = 0; i < 5; i++) {
        const t = rand(-this.R, this.R);
        m.particles.burst(this.d.x * this.s - this.d.y * t, rand(0.2, 1.8), this.d.y * this.s + this.d.x * t, i % 2 ? FLARE : EMBER, 1, 3, 0.14, 0.5, 2);
      }
      this.skyMat.opacity = 0.5;
      if (m.phase === 'play') this.burn(from, this.s);
      if (this.k >= FLARE_PASS) {
        this.state = 3;
        this.k = 0;
        this.wall.visible = false;
      }
      return;
    }
    // fading: the shade and the sky go back to the plain red light
    const f = Math.max(0, 1 - this.k / 0.8);
    this.shadeMat.opacity = 0.5 * f;
    this.skyMat.opacity = 0.5 * f;
    if (this.k >= 0.8) {
      this.state = 0;
      this.t = this.every;
    }
  }
  // the wall passes from `from` to `to` along d: whatever it crosses in the open burns
  burn(from, to) {
    const m = this.m, P = m.player, dx = this.d.x, dz = this.d.y;
    const pp = P.x * dx + P.z * dz;
    if (!P.dead && pp > from && pp <= to) {
      if (this.inShade(P.x, P.z)) {
        m.rings.spawn(P.x, P.z, 1.6, SHADE, 0.4);
      } else {
        m.damagePlayer(m.stats.maxHp * this.share, 'A solar flare');
        m.particles.burst(P.x, 1, P.z, FLARE, 18, 6, 0.14, 0.5, 2.5);
        m.shake = Math.max(m.shake || 0, 0.35);
      }
    }
    // (a plain share of each foe's health: no crits, no hero power, so a flare thins the swarm and never wipes it)
    for (const e of m.enemies) {
      if (e.dead || e.fixed) continue;
      const pe = e.x * dx + e.z * dz;
      if (pe <= from || pe > to || this.inShade(e.x, e.z)) continue;
      e.hp -= e.maxHp * this.foe;
      e.flash = 0.08;
      if (Math.random() < 0.3) m.particles.burst(e.x, 0.8, e.z, EMBER, 4, 3, 0.1, 0.4, 2);
      if (e.hp <= 0) m.kill(e, true);
    }
  }
  dispose() {
    this.m.scene.remove(this.g);
    this.g.traverse((o) => o.geometry && o.geometry.dispose());
    this.shadeMat.dispose();
    this.wallMat.dispose();
    this.bandMat.dispose();
    this.skyMat.dispose();
  }
}

// ---------------------------------------------------------------------------
// The Star's Breath (the sky trial under Antares): the dying star breathes. Every few seconds it breathes in and
// pulls everything towards the middle of the floor (the hero a little less than the foes, so the swarm bunches up
// for a blast), then breathes out and throws it all back. Rings show which way the breath goes.
export function makeAntaresTwist(m) {
  return m.def.twist === 'breath' ? new StarsBreath(m) : null;
}
const BREATH_EVERY = 9, BREATH_IN = 2.4, BREATH_OUT = 1.4, BREATH_PULL = 3.4, BREATH_PUSH = 4.4, BREATH_HERO = 0.55;
class StarsBreath {
  constructor(m) {
    this.m = m;
    this.t = 7;
    this.mode = 0; // 0 still, 1 breathing in, 2 breathing out
    this.k = 0;
    this.ringT = 0;
    m.app.ui.banner('THE STAR’S BREATH', 'The dying star breathes in and pulls everything to the middle, then breathes out and throws it all back', 3.4, true);
  }
  update(dt) {
    const m = this.m;
    if (m.phase !== 'play') return;
    if (this.mode === 0) {
      this.t -= dt;
      if (this.t <= 0) {
        this.mode = 1;
        this.k = 0;
        m.app.ui.banner('IT BREATHES IN', 'Everything is pulled to the middle', 1.0);
        m.app.sfx.play('vortex');
      }
      return;
    }
    this.k += dt;
    const inn = this.mode === 1, sp = (inn ? -BREATH_PULL : BREATH_PUSH) * dt;
    for (const e of m.enemies) {
      if (e.dead || e.fixed) continue;
      const d = Math.hypot(e.x, e.z) || 1;
      if (inn && d < 2) continue;
      e.x += (e.x / d) * sp;
      e.z += (e.z / d) * sp;
    }
    this.ringT -= dt;
    if (this.ringT <= 0) {
      this.ringT = 0.45;
      m.rings.spawn(0, 0, inn ? 26 : 8, inn ? SUN : FLARE, 0.6);
    }
    if (inn && this.k >= BREATH_IN) {
      this.mode = 2;
      this.k = 0;
      m.app.sfx.play('whoosh');
      m.shake = Math.max(m.shake || 0, 0.25);
    } else if (!inn && this.k >= BREATH_OUT) {
      this.mode = 0;
      this.t = BREATH_EVERY;
    }
  }
  pullPlayer(P, dt) {
    if (this.mode === 0) return;
    const d = Math.hypot(P.x, P.z) || 1;
    if (this.mode === 1 && d < 2) return;
    const sp = (this.mode === 1 ? -BREATH_PULL : BREATH_PUSH) * BREATH_HERO * dt;
    P.x += (P.x / d) * sp;
    P.z += (P.z / d) * sp;
  }
}
