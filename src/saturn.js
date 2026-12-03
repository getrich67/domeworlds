// Saturn (World VII): the Ring-Court of the Galactic Council. Every power of the dome keeps a seat in
// its rings, friend or foe, and nobody may fight inside them. The Dark Coalition (the Draco and the
// Wanderers of Nibiru) means to win the Council's vote by force: its raiders ride the Hexagon storm
// at the pole, its fleet hides in Titan's methane seas, and when the vote goes against it, it breaks
// the peace of the rings. Built from primitives like everything else (no model or texture files).
// Like orion.js: foes are merged vertex-coloured meshes drawn as instanced hordes (they face +Z);
// the fuel cradles are fixed foes like the gate anchors; the Herald is a flying boss machine with an
// inner group and an update; the Speaker's Stone stands where a beacon would.
import * as THREE from 'three';
import { part, mergeParts, glow, rand, TAU, softDot } from './util.js';
import { outline, lathe, flyAway, piece, pbr } from './ships.js';

const G = {
  sphere: (r = 1, w = 12, h = 8) => new THREE.SphereGeometry(r, w, h),
  cap: (r, l, cs = 3, rs = 6) => new THREE.CapsuleGeometry(r, l, cs, rs),
  cone: (r, h, s = 6) => new THREE.ConeGeometry(r, h, s),
  box: (x, y, z) => new THREE.BoxGeometry(x, y, z),
  cyl: (rt, rb, h, s = 8) => new THREE.CylinderGeometry(rt, rb, h, s),
  torus: (r, t, rs = 6, ts = 24, arc = TAU) => new THREE.TorusGeometry(r, t, rs, ts, arc),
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

// Saturn's light: the Council's warm gold and the storm's amber; the Wanderers' ember (Nibiru's own,
// never the star-shadow's crimson); Titan's methane orange; the rings' ice
export const GOLD = 0xffd27a, AMBER = 0xffb84d, EMBER = 0xff6a2a, METHANE = 0xff9a3a, ICE = 0xe8f0ff;
const WD = { rust: 0x5a2418, plate: 0x8a3a24, dark: 0x24120e, blade: 0xcabfae };

// ---------------------------------------------------------------------------
// Wanderer Reaver: a raider of Nibiru in rust-red plate, hunched, a long hooked blade for an arm.
// It closes in, crouches (the wind-up) and charges straight through where you stand.
export function reaverGeo() {
  const { rust, plate, dark, blade } = WD;
  const body = mergeParts([
    part(G.cap(0.26, 0.42, 3, 8), rust, [0, 0.82, -0.04], [0.35, 0, 0]), // the hunched torso
    part(G.box(0.62, 0.12, 0.36), plate, [0, 1.12, -0.08], [0.3, 0, 0]), // the shoulder yoke
    ...mirror((s) => [
      part(G.cone(0.09, 0.34, 4), plate, [s * 0.3, 1.24, -0.14], [-0.4, 0, s * -0.5]), // shoulder spikes
      limb([s * 0.13, 0.58, 0], [s * 0.16, 0.05, 0.1], 0.07, dark), // the legs
    ]),
    part(G.sphere(0.17, 10, 8), plate, [0, 1.28, 0.16], [0, 0, 0], [1, 0.9, 1.15]), // the helm
    part(G.cone(0.07, 0.26, 4), dark, [0, 1.42, 0.08], [-0.6, 0, 0]), // its crest
    limb([-0.28, 1.0, 0.04], [-0.34, 0.7, 0.3], 0.055, rust), // the off arm
    limb([0.28, 1.0, 0.04], [0.36, 0.86, 0.36], 0.06, rust), // the blade arm
    part(G.box(0.05, 0.08, 0.95), blade, [0.38, 0.84, 0.82], [0.05, 0, 0]), // the long blade
    part(G.cone(0.06, 0.24, 4), blade, [0.38, 0.9, 1.3], [Math.PI / 2, 0, 0], [1, 1, 0.5]), // its hook
  ]);
  const glowGeo = mergeParts([
    part(G.box(0.2, 0.035, 0.04), glow(EMBER, 2.8), [0, 1.3, 0.33]), // the eye-slit
    // embers along its spine
    ...[0, 1, 2].map((i) => part(G.oct(0.05), glow(EMBER, 2.2), [0, 1.08 - i * 0.16, -0.24 - i * 0.03])),
    part(G.box(0.02, 0.03, 0.8), glow(EMBER, 1.6), [0.38, 0.79, 0.82]), // the blade's hot edge
  ]);
  return { body, glow: glowGeo };
}

// a fuel cradle of the Coalition's hidden fleet (the second stage): a squat tank of Titan's methane on
// four legs, pipes glowing orange, a flare-stack burning on top; break all three and the fleet is stranded
export function cradleGeo() {
  const body = mergeParts([
    part(lathe([[1.4, 0], [1.3, 0.25], [0.9, 0.4], [0.7, 0.4]], 12), 0x3a2a22, [0, 0, 0]),
    part(G.sphere(1.05, 14, 10), 0x6a5a4a, [0, 1.75, 0], [0, 0, 0], [1, 0.82, 1]), // the tank
    ...Array.from({ length: 4 }, (_, i) => {
      const a = (i / 4) * TAU + Math.PI / 4;
      return part(G.box(0.16, 1.5, 0.16), 0x2a2420, [Math.cos(a) * 0.9, 0.8, Math.sin(a) * 0.9], [Math.sin(a) * 0.2, 0, -Math.cos(a) * 0.2]);
    }),
    part(G.torus(1.08, 0.08, 6, 24), 0x8a7a66, [0, 1.75, 0], [Math.PI / 2, 0, 0]), // a band round it
    part(G.cyl(0.14, 0.18, 1.6, 8), 0x3a3230, [0, 3.2, 0]), // the flare-stack
  ]);
  const glowGeo = mergeParts([
    part(G.cone(0.26, 0.7, 6), glow(METHANE, 2.8), [0, 4.3, 0]), // its flame
    part(G.torus(1.12, 0.04, 4, 28), glow(METHANE, 1.9), [0, 1.42, 0], [Math.PI / 2, 0, 0]),
    part(G.torus(1.0, 0.04, 4, 28), glow(METHANE, 1.9), [0, 2.08, 0], [Math.PI / 2, 0, 0]),
  ]);
  return { body, glow: glowGeo };
}

// ---------------------------------------------------------------------------
// The Wanderer Herald: Nibiru's envoy to the Council, a crown of dark iron riding over an ember core.
// When the vote goes against the Coalition, it breaks the peace of the rings. Flying; at half health
// its crown of spikes and its upper shell blow off and the core burns in the open.
export function makeHerald() {
  const group = new THREE.Group();
  const inner = new THREE.Group();
  group.add(inner);
  const iron = pbr({ color: 0x3a1c16, roughness: 0.5, metalness: 0.45 });
  const plateM = pbr({ color: 0x7a3420, roughness: 0.55, metalness: 0.3 });
  const hotMat = new THREE.MeshStandardMaterial({ color: EMBER, emissive: EMBER, emissiveIntensity: 2.2, roughness: 0.4 });
  const eyeMat = new THREE.MeshBasicMaterial({ color: glow(0xffb070, 3) });
  const add = (parent, geo, mat, pos = [0, 0, 0], ink = 0) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(...pos);
    parent.add(m);
    if (ink) outline(m, ink);
    return m;
  };
  // the hull: a lathe-turned disc, thick at the rim, a keel underneath
  add(inner, lathe([[0, -0.9], [1.2, -0.75], [3.0, -0.25], [3.4, 0.1], [3.0, 0.35], [1.4, 0.5], [0, 0.55]], 32), iron, [0, 0, 0], 0.06);
  // the core under the shell
  const core = new THREE.Group();
  core.position.y = 0.55;
  inner.add(core);
  add(core, G.sphere(0.85, 24, 16), hotMat);
  const rings = [0, 1].map((i) => {
    const r = add(core, G.torus(1.25 + i * 0.3, 0.08, 8, 48), iron, [0, 0, 0], 0.03);
    r.rotation.x = Math.PI / 2;
    return r;
  });
  // the upper shell (armour): a dome of plates with a slit for the eye
  const shell = add(inner, lathe([[1.9, 0], [1.75, 0.5], [1.2, 1.05], [0.5, 1.3], [0, 1.34]], 24), plateM, [0, 0.45, 0], 0.05);
  // the crown: a ring of iron spikes round the rim (armour too)
  const crown = new THREE.Group();
  inner.add(crown);
  const spikeGeo = mergeParts(Array.from({ length: 14 }, (_, i) => {
    const a = (i / 14) * TAU, long = i % 2 === 0;
    return part(G.cone(0.2, long ? 1.6 : 1.0, 5), 0x4a2018, [Math.cos(a) * 3.1, 0.6 + (long ? 0.6 : 0.3), Math.sin(a) * 3.1], [Math.sin(a) * -0.5, 0, Math.cos(a) * 0.5]);
  }));
  add(crown, spikeGeo, pbr({ vertexColors: true, roughness: 0.5 }), [0, 0, 0], 0.04);
  // the eye: an ember slit in front, and two banner fins at the back
  add(inner, G.box(1.1, 0.14, 0.1), eyeMat, [0, 0.35, 3.15]);
  const fins = mirror((s) => [add(inner, G.box(0.08, 1.4, 1.2), plateM, [s * 1.4, 0.9, -2.6], 0.04)]);
  for (const [i, f] of fins.entries()) f.rotation.z = (i ? 1 : -1) * 0.25;
  // a downward glow, Nibiru's ember
  const beam = new THREE.Mesh(
    new THREE.ConeGeometry(2.6, 4, 24, 1, true),
    new THREE.MeshBasicMaterial({ color: glow(EMBER, 1.2), transparent: true, opacity: 0.16, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }),
  );
  beam.position.y = -2.4;
  inner.add(beam);
  const armour = [
    piece(shell, [1.2, 7, 1.5], [1.6, 0.5, -1.0]),
    piece(crown, [-0.8, 5, -1.2], [-0.9, 0.6, 0.8]),
    ...fins.map((f, i) => piece(f, [(i ? 1 : -1) * 3, 2, -3], [0.6, 0, (i ? 1 : -1) * 1.2])),
  ];
  let brokeAt = -1;
  const update = (B, t) => {
    inner.rotation.z = Math.sin(B.t * 0.8) * 0.06;
    crown.rotation.y = t * 0.35;
    const f = B.flash > 0 ? 0.16 : 0;
    iron.emissive.setRGB(f, f * 0.8, f * 0.7);
    eyeMat.color.set(0xffb070).multiplyScalar(2 + Math.sin(B.t * 4) * 1);
    beam.material.opacity = 0.12 + Math.sin(B.t * 2.6) * 0.05;
    core.rotation.y = t * 0.7;
    rings[0].rotation.y = t * 1.3;
    rings[1].rotation.x = Math.PI / 2 + Math.sin(t * 1.2) * 0.5;
    if (B.broken) {
      if (brokeAt < 0) brokeAt = B.t;
      flyAway(armour, B.t - brokeAt);
      hotMat.emissiveIntensity = 2.7 + Math.sin(t * 7) * 0.4;
    }
  };
  return { group, inner, update, armoured: true };
}

// ---------------------------------------------------------------------------
// The Speaker's Stone (the third stage): where the Council's vote is counted. Three steps of pale
// ring-stone, a gold gyre turning over a heart of light, a crystal on top. It stands where a beacon
// would (same parts: ring1, ring2, coreMat, capMat), in gold.
export function makeSpeaker() {
  const group = new THREE.Group();
  const stone = new THREE.MeshLambertMaterial({ color: 0xd8ccb0 });
  const gold = pbr({ color: 0xc89a4a, roughness: 0.4, metalness: 0.6 });
  const steps = new THREE.Mesh(lathe([[2.6, 0], [2.6, 0.22], [2.0, 0.22], [2.0, 0.44], [1.4, 0.44], [1.4, 0.66], [0, 0.66]], 6), stone);
  group.add(steps);
  const coreMat = new THREE.MeshBasicMaterial({ color: GOLD });
  const coreM = new THREE.Mesh(G.sphere(0.5, 20, 14), coreMat);
  coreM.position.y = 2.1;
  group.add(coreM);
  const ring1 = new THREE.Mesh(G.torus(1.15, 0.07, 8, 48), gold);
  ring1.position.y = 2.1;
  const ring2 = new THREE.Mesh(G.torus(0.9, 0.06, 8, 48), gold);
  ring2.position.y = 2.1;
  group.add(ring1, ring2);
  const capMat = new THREE.MeshBasicMaterial({ color: GOLD });
  const cap = new THREE.Mesh(G.oct(0.32), capMat);
  cap.position.y = 3.55;
  cap.scale.set(1, 1.7, 1);
  group.add(cap);
  const pillar = new THREE.Mesh(G.cyl(0.12, 0.2, 1.4, 6), gold);
  pillar.position.y = 1.35;
  group.add(pillar);
  return { group, capMat, coreMat, ring1, ring2, col: GOLD };
}

// ---------------------------------------------------------------------------
// Saturn seen from its own sky (or from Titan's): a banded globe and its rings, far away
function saturnInSky(scene, pos, R, tilt = 0.45) {
  const g = new THREE.Group();
  const globe = new THREE.SphereGeometry(R, 48, 32);
  const P = globe.attributes.position, C = new Float32Array(P.count * 3);
  const bands = [0xe6cf9a, 0xc9a46a, 0xf0dcab, 0xb8925a, 0xe0c48a];
  for (let i = 0; i < P.count; i++) {
    const y = P.getY(i) / R, b = bands[Math.floor((y * 0.5 + 0.5) * 11 + Math.sin(y * 9) * 0.4) % bands.length];
    const c = new THREE.Color(b);
    C.set([c.r, c.g, c.b], i * 3);
  }
  globe.setAttribute('color', new THREE.BufferAttribute(C, 3));
  g.add(new THREE.Mesh(globe, new THREE.MeshBasicMaterial({ vertexColors: true, fog: false })));
  // the rings: a flat band, bright and dark lanes, see-through
  const ring = new THREE.RingGeometry(R * 1.3, R * 2.3, 128, 6);
  const RP = ring.attributes.position, RC = new Float32Array(RP.count * 4);
  for (let i = 0; i < RP.count; i++) {
    const r = Math.hypot(RP.getX(i), RP.getY(i)) / R;
    const lane = 0.55 + 0.45 * Math.sin(r * 14) * Math.sin(r * 5.3);
    const gap = Math.abs(r - 1.95) < 0.05 ? 0.1 : 1; // the Cassini Division
    RC.set([0.95, 0.86, 0.68, 0.7 * lane * gap], i * 4);
  }
  ring.setAttribute('color', new THREE.BufferAttribute(RC, 4));
  const rm = new THREE.Mesh(ring, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false }));
  rm.rotation.x = Math.PI / 2 - tilt;
  g.add(rm);
  g.position.copy(pos);
  g.rotation.z = 0.25;
  scene.add(g);
  return g;
}

// drifting motes round the hero (wind: a sideways drift)
function motes(scene, col, n, size, wind = 0) {
  const P = new Float32Array(n * 3), seed = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    P.set([rand(-24, 24), rand(0, 7), rand(-24, 24)], i * 3);
    seed[i] = rand(0.2, 0.6);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(P, 3));
  const pts = new THREE.Points(geo, new THREE.PointsMaterial({ color: glow(col, 1.1), size, transparent: true, opacity: 0.6, depthWrite: false, blending: THREE.AdditiveBlending }));
  pts.frustumCulled = false;
  scene.add(pts);
  return (dt, t, px = 0, pz = 0) => {
    const A = geo.attributes.position;
    for (let i = 0; i < n; i++) {
      let y = A.getY(i) + seed[i] * dt * (wind ? 0.3 : 1), x = A.getX(i) + wind * seed[i] * dt;
      if (y > 7) y -= 7;
      if (x > 24) x -= 48;
      A.setY(i, y);
      A.setX(i, x);
    }
    A.needsUpdate = true;
    pts.position.set(px, 0, pz);
  };
}

// a standing prop: [geo, glow, radius]
function spire(col) {
  const h = rand(2.2, 3.8);
  const geo = mergeParts([
    part(G.cyl(0.5, 0.75, 0.4, 6), 0x5a4a38, [0, 0.2, 0]),
    part(G.cone(0.42, h, 6), col, [0, 0.4 + h / 2, 0]),
    part(G.cone(0.22, h * 0.6, 6), col, [0.45, 0.3 + h * 0.3, 0.1], [0, 0, -0.35]),
  ]);
  const glowGeo = mergeParts([part(G.oct(0.16), glow(AMBER, 2.2), [0, 0.5 + h, 0])]);
  return { geo, glow: glowGeo, r: 1.1 };
}
function pillar(col, top) {
  const h = rand(3.2, 4.6);
  const geo = mergeParts([
    part(G.box(1.2, 0.3, 1.2), col, [0, 0.15, 0]),
    part(G.cyl(0.34, 0.4, h, 8), col, [0, 0.3 + h / 2, 0]),
    part(G.box(1.0, 0.24, 1.0), col, [0, 0.42 + h, 0]),
  ]);
  const glowGeo = mergeParts([part(G.torus(0.45, 0.05, 4, 20), glow(top, 1.8), [0, 0.6 + h, 0], [Math.PI / 2, 0, 0])]);
  return { geo, glow: glowGeo, r: 1.0 };
}
function boulder(col) {
  const s = rand(0.9, 1.6);
  const g = new THREE.IcosahedronGeometry(s, 0);
  g.scale(1, rand(0.6, 0.9), 1);
  return { geo: mergeParts([part(g, col, [0, s * 0.45, 0])]), glow: null, r: s * 0.95 };
}

// ---------------------------------------------------------------------------
// I · The Hexagon: the six-sided storm at Saturn's pole, amber walls of wind turning round the
// arena, lightning in them, the rings a pale arch across the sky
export function decorHexstorm(scene, R, obs, avoid, { freeSpot, placeProp }) {
  const anim = [];
  const solid = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, flatShading: true });
  const gmat = new THREE.MeshBasicMaterial({ vertexColors: true });
  for (let i = 0; i < 10; i++) {
    const p = spire(i % 3 ? 0xb8925a : 0xd8b878);
    const spot = freeSpot(R, obs, avoid, 9, p.r);
    if (spot) placeProp(scene, obs, p.geo, p.glow, solid, gmat, spot[0], spot[1], rand(0, TAU), p.r);
  }
  // the storm's six walls, beyond the arena's wall: tall bands of amber wind, turning slowly
  const wallMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false,
    uniforms: { uTime: { value: 0 }, uC: { value: new THREE.Color(AMBER) }, uFlash: { value: 0 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform float uTime; uniform vec3 uC; uniform float uFlash; varying vec2 vUv;
      float h(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
      float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
      void main(){
        vec2 q = vec2(vUv.x * 6.0 - uTime * 0.25, vUv.y * 3.0);
        float s = n(q) * 0.6 + n(q * 2.3 + vec2(uTime * 0.4, 0.0)) * 0.4;
        float band = smoothstep(0.0, 0.25, vUv.y) * (1.0 - smoothstep(0.65, 1.0, vUv.y));
        float a = band * (0.1 + 0.22 * s) + uFlash * band * 0.5;
        gl_FragColor = vec4(uC * (0.8 + s * 0.6) + vec3(uFlash), a);
      }`,
  });
  const hex = new THREE.Group();
  const D = R + 34, side = 2 * D * Math.tan(Math.PI / 6);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU;
    const w = new THREE.Mesh(new THREE.PlaneGeometry(side, 70, 1, 1), wallMat);
    w.position.set(Math.cos(a) * D, 22, Math.sin(a) * D);
    w.rotation.y = -a + Math.PI / 2;
    hex.add(w);
  }
  scene.add(hex);
  // lightning in the walls: now and then a flash, and a bright fork at the horizon
  const bolt = new THREE.Sprite(new THREE.SpriteMaterial({ map: softDot(), color: new THREE.Color(0xfff2d0).multiplyScalar(2), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  bolt.scale.set(60, 90, 1);
  scene.add(bolt);
  let next = 3, flash = 0;
  anim.push((dt, t) => {
    wallMat.uniforms.uTime.value = t;
    hex.rotation.y = t * 0.02;
    next -= dt;
    if (next <= 0) {
      next = rand(3, 7);
      flash = 1;
      const a = rand(0, TAU);
      bolt.position.set(Math.cos(a) * (R + 40), rand(20, 40), Math.sin(a) * (R + 40));
    }
    flash = Math.max(0, flash - dt * 3.5);
    wallMat.uniforms.uFlash.value = flash * flash;
    bolt.material.opacity = flash * (0.6 + Math.random() * 0.4);
  });
  // the rings: a pale arch across the sky
  saturnInSky(scene, new THREE.Vector3(-60, -140, -260), 70, 1.25);
  anim.push(motes(scene, AMBER, 130, 0.1, 6));
  return (dt, t, px, pz) => anim.forEach((f) => f(dt, t, px, pz));
}

// II · Titan: Saturn's great moon, under a thick orange haze, its lakes of liquid methane black and
// still; Saturn hangs huge in the sky
export function decorTitan(scene, R, obs, avoid, { freeSpot, placeProp }) {
  const anim = [];
  const solid = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, flatShading: true });
  const gmat = new THREE.MeshBasicMaterial({ vertexColors: true });
  for (let i = 0; i < 9; i++) {
    const p = boulder(i % 2 ? 0x6a5040 : 0x8a6a4a);
    const spot = freeSpot(R, obs, avoid, 9, p.r);
    if (spot) placeProp(scene, obs, p.geo, p.glow, solid, gmat, spot[0], spot[1], rand(0, TAU), p.r);
  }
  // the methane lakes: still, dark and glossy (flat on the ground: you run across their shallows)
  const lakeMat = new THREE.MeshStandardMaterial({ color: 0x1a120c, roughness: 0.08, metalness: 0.4, transparent: true, opacity: 0.85 });
  const shine = new THREE.MeshBasicMaterial({ color: glow(METHANE, 0.8), transparent: true, opacity: 0.25, blending: THREE.AdditiveBlending, depthWrite: false });
  const lakes = [], edges = [];
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU + rand(-0.3, 0.3), d = rand(R * 0.35, R * 0.8), r = rand(2.5, 4.5);
    const x = Math.cos(a) * d, z = Math.sin(a) * d;
    if (obs.some((o) => Math.hypot(o.x - x, o.z - z) < o.r + r) || avoid.some(([ax, az]) => Math.hypot(ax - x, az - z) < r + 2)) continue;
    lakes.push(part(new THREE.CircleGeometry(r, 28).rotateX(-Math.PI / 2), 0xffffff, [x, 0.03, z], [0, 0, 0], [1, 1, rand(0.6, 1)]));
    edges.push(part(new THREE.RingGeometry(r - 0.12, r, 28).rotateX(-Math.PI / 2), 0xffffff, [x, 0.04, z]));
  }
  if (lakes.length) {
    scene.add(new THREE.Mesh(mergeParts(lakes), lakeMat));
    scene.add(new THREE.Mesh(mergeParts(edges), shine));
  }
  // Saturn in the sky, huge, its rings edge-on
  const sat = saturnInSky(scene, new THREE.Vector3(80, 70, -230), 55, 0.2);
  anim.push((dt, t) => (sat.rotation.y = t * 0.01));
  anim.push(motes(scene, METHANE, 140, 0.11, 1.5));
  return (dt, t, px, pz) => anim.forEach((f) => f(dt, t, px, pz));
}

// III · The Ring-Court: a floor of ring-ice in the rings themselves; round it the Council's benches,
// the Free Alliance on the left (green lamps), the Dark Coalition on the right (red), the undecided
// between (pale); Saturn below, filling half the sky
export function decorRingcourt(scene, R, obs, avoid, { freeSpot, placeProp }) {
  const anim = [];
  const solid = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, flatShading: true });
  const gmat = new THREE.MeshBasicMaterial({ vertexColors: true });
  for (let i = 0; i < 8; i++) {
    const p = pillar(0xe8dcc0, GOLD);
    const spot = freeSpot(R, obs, avoid, 10, p.r);
    if (spot) placeProp(scene, obs, p.geo, p.glow, solid, gmat, spot[0], spot[1], 0, p.r);
  }
  // the benches: tiers of seats in three arcs beyond the wall, lamps along them
  const seats = [], lamps = [];
  const sides = [[Math.PI * 0.62, Math.PI * 1.08, 0x6aff9a], [Math.PI * 1.12, Math.PI * 1.38, 0xdfe6f0], [Math.PI * 1.42, Math.PI * 1.88, 0xff5a4a]];
  for (const [a0, a1, lampC] of sides) {
    for (let tier = 0; tier < 4; tier++) {
      const d = R + 8 + tier * 4.5, y = 1 + tier * 2.2, n = Math.round(((a1 - a0) * d) / 2.6);
      for (let i = 0; i < n; i++) {
        const a = a0 + ((i + 0.5) / n) * (a1 - a0);
        seats.push(part(G.box(2.2, 1.2, 1.6), 0xcfc3a6, [Math.cos(a) * d, y, Math.sin(a) * d], [0, -a + Math.PI / 2, 0]));
        if (i % 2 === 0) lamps.push(part(G.oct(0.22), glow(lampC, 2.4), [Math.cos(a) * (d - 0.9), y + 1.0, Math.sin(a) * (d - 0.9)]));
      }
    }
  }
  scene.add(new THREE.Mesh(mergeParts(seats), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, flatShading: true })));
  scene.add(new THREE.Mesh(mergeParts(lamps), new THREE.MeshBasicMaterial({ vertexColors: true })));
  // rings of gold in the floor round the Speaker's Stone
  const rings = mergeParts([4.5, 7.5, 11].map((r) => part(G.torus(r, 0.05, 3, 72), glow(GOLD, 1), [0, 0.03, 0], [Math.PI / 2, 0, 0], [1, 1, 0.3])));
  const ringMat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.3, blending: THREE.AdditiveBlending, depthWrite: false });
  scene.add(new THREE.Mesh(rings, ringMat));
  anim.push((dt, t) => (ringMat.opacity = 0.24 + Math.sin(t * 1.3) * 0.06));
  // Saturn below and beyond, its rings running out under the court
  saturnInSky(scene, new THREE.Vector3(30, -120, -240), 90, 0.08);
  anim.push(motes(scene, ICE, 120, 0.08));
  return (dt, t, px, pz) => anim.forEach((f) => f(dt, t, px, pz));
}

// ---------------------------------------------------------------------------
// the grounds' fine detail (512 tiles; every pattern repeats within 512, so the tile has no seams)
// the Hexagon: wind-ripped sand in long ripples, a lattice of faint storm lines
export function hexGround(n, m, x, y, S) {
  const rip = Math.sin(((x + n * 70) / S) * Math.PI * 2 * 10) * 0.5 + 0.5;
  const line = Math.abs(((x + y) % 64) - 32) < 0.8 || Math.abs(((x - y + 512) % 64) - 32) < 0.8 ? -0.08 : 0;
  return 0.9 + rip * 0.06 * (0.5 + n) + (m - 0.5) * 0.16 + line;
}
// Titan: frozen sediment in soft layers, dark pebbles
export function titanGround(n, m, x, y, S) {
  const layer = Math.sin(((y + n * 120) / S) * Math.PI * 2 * 6) * 0.05;
  const pebble = m > 0.78 ? -0.14 : 0;
  return 0.86 + (n - 0.5) * 0.22 + layer + pebble;
}
// the Ring-Court: slabs of ring-ice, cracks of frost, a glint here and there
export function ringGround(n, m, x, y) {
  const seam = x % 128 < 2 || y % 128 < 2 ? -0.12 : 0;
  const crack = Math.abs(n - 0.5) < 0.006 ? -0.14 : 0;
  return 0.94 + (m - 0.5) * 0.1 + seam + crack;
}
