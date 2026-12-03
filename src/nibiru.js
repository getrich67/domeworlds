// Nibiru (World VIII): the wandering world, the end of the road. It has no sun: only its Ember moon
// lights it, a dull red over deserts of iron dust. The Wanderer Lords rule it from their Throne, and
// at its Rift Gate the way to the Crimson Reach is held open by keystones. When the Council voted
// against the Coalition, Nibiru answered. Built from primitives like everything else (no model or
// texture files). Like orion.js and saturn.js: foes are merged vertex-coloured meshes drawn as
// instanced hordes (they face +Z); the keystones are fixed foes; the Wanderer King is a ground boss
// that fights as the Draco warlord does (mission.js: updateWarlord) with a body of his own; the Ember
// moon's trial is a twist asked every frame.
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

// Nibiru's light: the Ember moon's dull red-orange; its iron, rust and black; the rift's red
export const EMBER = 0xff7a3a, MOON = 0xff8c6a, RIFT = 0xff3a2a;
const IRON = { rust: 0x5a2418, plate: 0x7a3420, dark: 0x24120e, black: 0x16100e };

// ---------------------------------------------------------------------------
// Wanderer Thrall: a hulking bondsman of the Lords in slabs of rusted iron, an ember burning in its
// chest. Slow and heavy: it takes a lot to bring down.
export function thrallGeo() {
  const { rust, plate, dark } = IRON;
  const body = mergeParts([
    part(G.box(0.9, 0.85, 0.6), rust, [0, 1.05, 0]), // the iron chest
    part(G.box(1.1, 0.22, 0.7), plate, [0, 1.52, -0.02]), // the yoke
    part(G.box(0.42, 0.36, 0.42), plate, [0, 1.8, 0.05]), // the helm
    part(G.cone(0.1, 0.32, 4), dark, [0, 2.05, 0.05]), // its spike
    ...mirror((s) => [
      limb([s * 0.6, 1.45, 0], [s * 0.72, 0.8, 0.15], 0.15, rust), // great arms
      part(G.box(0.34, 0.3, 0.34), plate, [s * 0.74, 0.62, 0.2]), // iron fists
      limb([s * 0.22, 0.65, 0], [s * 0.26, 0.05, 0.05], 0.14, dark), // stubby legs
      part(G.cone(0.12, 0.4, 4), dark, [s * 0.58, 1.72, -0.05], [0, 0, -s * 0.6]), // shoulder spikes
    ]),
  ]);
  const glowGeo = mergeParts([
    part(G.oct(0.16), glow(EMBER, 2.6), [0, 1.08, 0.32], [0, 0, 0], [1, 1.3, 0.6]), // the ember in its chest
    part(G.box(0.26, 0.04, 0.04), glow(EMBER, 2.4), [0, 1.82, 0.27]), // its eye-slit
  ]);
  return { body, glow: glowGeo };
}

// a keystone of the Rift Gate (the second stage): a black obelisk on a ring of iron, red rift-light
// bleeding from its cracks; break all three and the rift to the Crimson Reach closes
export function keystoneGeo() {
  const body = mergeParts([
    part(lathe([[1.5, 0], [1.4, 0.3], [1.0, 0.45], [0.8, 0.45]], 10), IRON.dark, [0, 0, 0]),
    part(G.cyl(0.35, 0.65, 4.2, 5), IRON.black, [0, 2.5, 0]),
    part(G.cone(0.38, 0.9, 5), IRON.black, [0, 5.05, 0]),
    ...Array.from({ length: 5 }, (_, i) => {
      const a = (i / 5) * TAU;
      return part(G.cone(0.22, 1.1, 4), IRON.rust, [Math.cos(a) * 1.1, 0.75, Math.sin(a) * 1.1], [Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.5]);
    }),
  ]);
  const glowGeo = mergeParts([
    part(G.box(0.05, 3.2, 0.05), glow(RIFT, 2.6), [0.32, 2.6, 0.32], [0, 0, 0.05]), // a crack of rift-light
    part(G.box(0.05, 2.4, 0.05), glow(RIFT, 2.6), [-0.36, 2.3, 0.2], [0, 0, -0.06]),
    part(G.torus(0.95, 0.05, 4, 24), glow(RIFT, 2), [0, 0.5, 0], [Math.PI / 2, 0, 0]),
    part(G.oct(0.3), glow(RIFT, 2.8), [0, 5.7, 0], [0, 0, 0], [1, 1.6, 1]),
  ]);
  return { body, glow: glowGeo };
}

// ---------------------------------------------------------------------------
// The Wanderer King: the lord of Nibiru, a giant in black-and-rust plate under a crown of iron
// spikes, an ember heart burning in his chest, a long cape of iron scales, and a great spear with a
// blade of ember. He fights as the Draco warlord does (charges and slams). At half health his crown,
// his pauldrons and his breastplate break away and the ember heart burns in the open.
export function makeWanderKing() {
  const group = new THREE.Group();
  const inner = new THREE.Group();
  group.add(inner);
  const iron = pbr({ color: 0x2a1a16, roughness: 0.5, metalness: 0.45 });
  const plateM = pbr({ color: 0x6a2c1c, roughness: 0.55, metalness: 0.3 });
  const hotMat = new THREE.MeshStandardMaterial({ color: EMBER, emissive: EMBER, emissiveIntensity: 2.2, roughness: 0.4 });
  const add = (parent, geo, mat, pos = [0, 0, 0], ink = 0, rot = null) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(...pos);
    if (rot) m.rotation.set(...rot);
    parent.add(m);
    if (ink) outline(m, ink);
    return m;
  };
  // legs and the body (iron), the ember heart, the breastplate (armour)
  for (const s of [-1, 1]) {
    add(inner, G.cap(0.32, 1.2, 4, 10), iron, [s * 0.45, 1.0, 0], 0.05);
    add(inner, G.box(0.6, 0.4, 0.8), plateM, [s * 0.45, 0.2, 0.1], 0.04);
  }
  add(inner, G.cap(0.75, 1.1, 6, 14), iron, [0, 2.6, 0], 0.06);
  const heart = add(inner, G.sphere(0.36, 20, 14), hotMat, [0, 2.75, 0.5]);
  const chest = add(inner, lathe([[0.95, 0], [1.0, 0.6], [0.85, 1.2], [0.4, 1.4], [0, 1.42]], 20), plateM, [0, 2.0, 0.12], 0.05);
  chest.scale.set(1, 1, 0.75);
  // the head under a helm, its eyes of ember, and the crown of iron spikes (armour)
  add(inner, G.sphere(0.42, 18, 12), iron, [0, 3.95, 0], 0.05);
  add(inner, G.box(0.5, 0.06, 0.06), new THREE.MeshBasicMaterial({ color: glow(EMBER, 3) }), [0, 3.98, 0.38]);
  const crown = new THREE.Group();
  inner.add(crown);
  const spikes = mergeParts(Array.from({ length: 9 }, (_, i) => {
    const a = (i / 9) * TAU, long = i % 2 === 0;
    return part(G.cone(0.1, long ? 0.9 : 0.55, 5), 0x3a1c14, [Math.cos(a) * 0.42, 4.3 + (long ? 0.35 : 0.2), Math.sin(a) * 0.42], [Math.sin(a) * -0.25, 0, Math.cos(a) * 0.25]);
  }));
  add(crown, spikes, pbr({ vertexColors: true, roughness: 0.5 }), [0, 0, 0], 0.03);
  add(crown, G.torus(0.44, 0.07, 6, 24), plateM, [0, 4.25, 0], 0.03, [Math.PI / 2, 0, 0]);
  // pauldrons (armour) and great arms
  const pauldrons = [-1, 1].map((s) => {
    const p = add(inner, new THREE.SphereGeometry(0.6, 16, 10, 0, TAU, 0, Math.PI / 2), plateM, [s * 1.05, 3.4, 0], 0.05, [0, 0, -s * 0.4]);
    add(inner, G.cap(0.24, 1.2, 4, 10), iron, [s * 1.15, 2.6, 0.1], 0.04, [0, 0, s * 0.15]);
    return p;
  });
  // the spear in his right hand: a long black shaft, a blade of ember
  const spear = new THREE.Group();
  spear.position.set(1.3, 2.2, 0.4);
  inner.add(spear);
  add(spear, G.cyl(0.07, 0.07, 4.6, 8), iron, [0, 0.8, 0], 0.03);
  add(spear, G.cone(0.22, 1.1, 4), hotMat, [0, 3.6, 0]);
  // the cape of iron scales behind him
  const cape = add(inner, new THREE.CylinderGeometry(0.9, 1.5, 3.2, 12, 1, true, Math.PI * 0.6, Math.PI * 0.8), plateM, [0, 2.1, -0.1], 0);
  cape.material = cape.material.clone();
  cape.material.side = THREE.DoubleSide;
  // an ember aura at his feet
  const aura = new THREE.Mesh(new THREE.RingGeometry(1.4, 2.6, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: glow(EMBER, 1.2), transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false }));
  aura.position.y = 0.05;
  inner.add(aura);
  const armour = [
    piece(crown, [0.6, 7, -1], [-1.5, 2, 0.5]),
    piece(chest, [0, 2, 4], [0.9, 0, 0.3]),
    ...pauldrons.map((p, i) => piece(p, [(i ? 1 : -1) * 5, 4, 0.5], [0.4, -0.8, (i ? 1 : -1) * 2])),
  ];
  let brokeAt = -1;
  const update = (B, t) => {
    const f = B.flash > 0 ? 0.22 : 0;
    iron.emissive.setRGB(f, f * 0.6, f * 0.4);
    const k = B.broken ? 1 : 0;
    heart.scale.setScalar(1 + k * (0.4 + Math.sin(t * 9) * 0.1));
    hotMat.emissiveIntensity = 2.2 + Math.sin(t * 5) * 0.4 + k * 0.8;
    const walk = B.act ? 0 : Math.sin(B.t * 3.5);
    inner.rotation.z = walk * 0.04;
    inner.rotation.x = B.act && B.act.type === 'charge' ? (B.act.t < 0.8 ? -0.12 : 0.3) : 0.04;
    spear.rotation.x = B.act && B.act.type === 'slam' ? -1.4 * Math.max(0, Math.sin(Math.min(1, B.act.t / 0.6) * Math.PI)) : -0.15;
    cape.rotation.x = 0.08 + walk * 0.04;
    aura.scale.setScalar(1 + Math.sin(t * 3) * 0.06);
    aura.material.opacity = 0.45 + (B.act && B.act.type === 'slam' ? 0.4 : 0) + k * 0.2;
    if (B.broken) {
      if (brokeAt < 0) brokeAt = B.t;
      flyAway(armour, B.t - brokeAt);
    }
  };
  return { group, inner, update, armoured: true };
}

// ---------------------------------------------------------------------------
// Nibiru's sky: no sun, the Ember moon low and huge, and the dark
function emberMoon(scene, pos, R) {
  const g = new THREE.Group();
  g.add(new THREE.Mesh(new THREE.SphereGeometry(R, 40, 28), new THREE.MeshBasicMaterial({ color: new THREE.Color(MOON).multiplyScalar(0.9), fog: false })));
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: softDot(), color: new THREE.Color(EMBER), transparent: true, opacity: 0.45, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  halo.scale.setScalar(R * 5);
  g.add(halo);
  g.position.copy(pos);
  scene.add(g);
  return g;
}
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
function ironSpire() {
  const h = rand(3, 5.5);
  return {
    geo: mergeParts([part(G.cyl(0.6, 0.9, 0.4, 6), IRON.dark, [0, 0.2, 0]), part(G.cone(0.5, h, 5), IRON.rust, [0, 0.4 + h / 2, 0]), part(G.cone(0.25, h * 0.5, 5), IRON.black, [0.5, 0.3 + h * 0.25, 0.2], [0, 0, -0.4])]),
    glow: mergeParts([part(G.oct(0.14), glow(EMBER, 2.2), [0, 0.5 + h, 0])]),
    r: 1.2,
  };
}
function bones() {
  const s = rand(1, 1.6);
  return { geo: mergeParts([part(G.cap(0.18 * s, 1.6 * s, 3, 6), 0xd8c8b0, [0, 0.25, 0], [0, 0, Math.PI / 2]), part(G.cap(0.15 * s, 1.2 * s, 3, 6), 0xc8b8a0, [0.3, 0.6, 0.2], [0.4, 0, 1.2])]), glow: null, r: 1.1 * s };
}

// I · The Red Wastes: deserts of iron dust under the Ember moon, rusted spires, the bones of things
export function decorRedwastes(scene, R, obs, avoid, { freeSpot, placeProp }) {
  const anim = [];
  const solid = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, flatShading: true });
  const gmat = new THREE.MeshBasicMaterial({ vertexColors: true });
  for (let i = 0; i < 11; i++) {
    const p = i % 3 === 2 ? bones() : ironSpire();
    const spot = freeSpot(R, obs, avoid, 9, p.r);
    if (spot) placeProp(scene, obs, p.geo, p.glow, solid, gmat, spot[0], spot[1], rand(0, TAU), p.r);
  }
  emberMoon(scene, new THREE.Vector3(-70, 40, -200), 40);
  anim.push(motes(scene, EMBER, 140, 0.1, 4));
  return (dt, t, px, pz) => anim.forEach((f) => f(dt, t, px, pz));
}
// II · The Rift Gate: black iron ground cracked with red, the torn rift hanging over the far side
export function decorRiftgate(scene, R, obs, avoid, { freeSpot, placeProp }) {
  const anim = [];
  const solid = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, flatShading: true });
  const gmat = new THREE.MeshBasicMaterial({ vertexColors: true });
  for (let i = 0; i < 8; i++) {
    const p = ironSpire();
    const spot = freeSpot(R, obs, avoid, 9, p.r);
    if (spot) placeProp(scene, obs, p.geo, p.glow, solid, gmat, spot[0], spot[1], rand(0, TAU), p.r);
  }
  // the rift: a torn swirl of red over the far side, iron spikes round it
  const riftMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false,
    uniforms: { uTime: { value: 0 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform float uTime; varying vec2 vUv;
      void main(){
        vec2 p = vUv - 0.5; float r = length(p) * 2.0, a = atan(p.y, p.x);
        float s = 0.5 + 0.5 * sin(a * 3.0 + r * 10.0 - uTime * 2.0);
        float m = (1.0 - smoothstep(0.7, 1.0, r)) * (0.35 + 0.65 * s);
        gl_FragColor = vec4(vec3(1.0, 0.25 + 0.3 * s, 0.12) * m * 1.4, m);
      }`,
  });
  const rift = new THREE.Mesh(new THREE.CircleGeometry(40, 64), riftMat);
  rift.position.set(30, 38, -190);
  rift.lookAt(0, 20, 0);
  scene.add(rift);
  anim.push((dt, t) => (riftMat.uniforms.uTime.value = t));
  emberMoon(scene, new THREE.Vector3(-90, 30, -180), 26);
  anim.push(motes(scene, RIFT, 120, 0.1));
  return (dt, t, px, pz) => anim.forEach((f) => f(dt, t, px, pz));
}
// III · The Wanderer's Throne: a court of black iron, braziers of ember round it, the throne itself
// beyond the wall under the Ember moon
export function decorThrone(scene, R, obs, avoid, { freeSpot, placeProp }) {
  const anim = [];
  const solid = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, flatShading: true });
  const gmat = new THREE.MeshBasicMaterial({ vertexColors: true });
  // braziers round the court
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU, d = R - 6, x = Math.cos(a) * d, z = Math.sin(a) * d;
    if (avoid.some(([ax, az]) => Math.hypot(ax - x, az - z) < 4)) continue;
    const geo = mergeParts([part(G.cyl(0.35, 0.5, 2.2, 6), IRON.dark, [0, 1.1, 0]), part(G.cyl(0.8, 0.5, 0.5, 8), IRON.rust, [0, 2.4, 0])]);
    placeProp(scene, obs, geo, mergeParts([part(G.cone(0.55, 1.2, 6), glow(EMBER, 2.6), [0, 3.1, 0])]), solid, gmat, x, z, 0, 0.9);
  }
  // the throne beyond the wall: a tall seat of black iron, a crown of spikes on its back
  const throne = mergeParts([
    part(G.box(8, 2, 6), IRON.dark, [0, 1, 0]),
    part(G.box(6, 12, 1.4), IRON.black, [0, 8, -2.4]),
    part(G.box(1.4, 4, 5), IRON.rust, [-3.4, 4, 0]), part(G.box(1.4, 4, 5), IRON.rust, [3.4, 4, 0]),
    ...Array.from({ length: 7 }, (_, i) => part(G.cone(0.5, 4 + (i % 2) * 2, 5), IRON.rust, [(i - 3) * 0.9, 15 + (i % 2), -2.4])),
  ]);
  const tm = new THREE.Mesh(throne, solid);
  tm.position.set(0, 0, -(R + 22));
  scene.add(tm);
  emberMoon(scene, new THREE.Vector3(20, 55, -210), 44);
  anim.push(motes(scene, EMBER, 120, 0.1));
  return (dt, t, px, pz) => anim.forEach((f) => f(dt, t, px, pz));
}

// the grounds' fine detail (512 tiles, every pattern repeating within 512)
// the Red Wastes: iron dust in drifts, dark grit
export function wastesGround(n, m, x, y, S) {
  const drift = Math.sin(((x + n * 80) / S) * Math.PI * 2 * 7) * 0.05;
  return 0.86 + drift + (m - 0.5) * 0.2 + (m > 0.82 ? -0.12 : 0);
}
// the Rift Gate: black iron plates cracked with red (the cracks lit by the shader's colour: here only
// darker seams)
export function riftGround(n, m, x, y) {
  const seam = x % 128 < 2 || y % 128 < 2 ? -0.22 : 0;
  const crack = Math.abs(n - 0.5) < 0.008 ? -0.2 : 0;
  return 0.84 + (m - 0.5) * 0.12 + seam + crack;
}
// the Throne: worn flagstones of iron
export function throneGround(n, m, x, y) {
  const seam = x % 64 < 2 || y % 64 < 2 ? -0.18 : 0;
  return 0.88 + (m - 0.5) * 0.14 + (n - 0.5) * 0.1 + seam;
}

// ---------------------------------------------------------------------------
// The Ember moon's trial (data.js: NEM): its light walks the arena, a pool of ember light drifting
// slowly; foes in it burn, and the hero in it strikes harder. Fight in the light and move with it.
export function makeNibiruTwist(m) {
  return m.def.twist === 'ember' ? new EmberLight(m) : null;
}
const POOL_R = 6.5, POOL_SPEED = 2.2, BURN = 4, BURN_T = 0.5, POWER = 0.25;
class EmberLight {
  constructor(m) {
    this.m = m;
    this.a = rand(0, TAU);
    this.x = 0;
    this.z = 0;
    this.burnT = BURN_T;
    this.mat = new THREE.MeshBasicMaterial({ color: glow(MOON, 1.1), transparent: true, opacity: 0.1, blending: THREE.AdditiveBlending, depthWrite: false });
    this.rimMat = new THREE.MeshBasicMaterial({ color: glow(EMBER, 1.6), transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false });
    this.g = new THREE.Group();
    const disc = new THREE.Mesh(new THREE.CircleGeometry(POOL_R, 48).rotateX(-Math.PI / 2), this.mat);
    disc.position.y = 0.06;
    const rim = new THREE.Mesh(new THREE.RingGeometry(POOL_R - 0.25, POOL_R, 48).rotateX(-Math.PI / 2), this.rimMat);
    rim.position.y = 0.07;
    this.g.add(disc, rim);
    m.scene.add(this.g);
    m.app.ui.banner('THE EMBER MOON', 'Its light walks the waste · fight in it: foes burn, your blows strike harder', 3, true);
  }

  in(x, z) {
    return (x - this.x) ** 2 + (z - this.z) ** 2 < POOL_R * POOL_R;
  }

  // the hero in the light strikes harder (mission.js asks: a twist's dmgMul)
  dmgMul() {
    return this.heroIn ? 1 + POWER : 1;
  }

  update(dt) {
    const m = this.m, P = m.player, play = m.phase === 'play' && !P.dead;
    // the light wanders round the arena on a slow, looping path
    this.a += (POOL_SPEED / 14) * dt;
    this.x = Math.cos(this.a) * 14;
    this.z = Math.sin(this.a * 1.6) * 10;
    this.g.position.set(this.x, 0, this.z);
    this.heroIn = play && this.in(P.x, P.z);
    this.mat.opacity = 0.09 + Math.sin(m.clock * 2) * 0.02 + (this.heroIn ? 0.04 : 0);
    if (this.heroIn && Math.random() < 0.3) m.particles.burst(P.x, 0.9, P.z, EMBER, 1, 1.5, 0.1, 0.4, 1);
    if (!this.toldIn && this.heroIn && m.t > 4) {
      this.toldIn = true;
      m.app.ui.multikill('IN THE EMBER LIGHT', null, 1.0);
    }
    if (play && (this.burnT -= dt) <= 0) {
      this.burnT = BURN_T;
      for (const e of m.enemies) if (!e.dead && this.in(e.x, e.z)) m.hit(e, BURN, 0, 0);
    }
  }

  // the balance bot: into the light when it is near
  botSteer(mv) {
    const P = this.m.player, d = Math.hypot(this.x - P.x, this.z - P.z);
    if (d < POOL_R * 0.6 || d > 14) return false;
    mv.x = (this.x - P.x) / d;
    mv.z = (this.z - P.z) / d;
    return true;
  }

  dispose() {
    this.m.scene.remove(this.g);
    this.g.traverse((o) => {
      if (o.geometry) o.geometry.dispose();
      if (o.material) o.material.dispose();
    });
  }
}
