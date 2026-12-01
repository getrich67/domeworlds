// The far side of the Moon: the Greys' bases, built from primitives like everything else in the
// game (no model or texture files). Like mars.js: enemies are merged, vertex-coloured meshes drawn
// as instanced hordes (they face +Z); the Overseer is a boss machine with an inner group, an update
// and armour that breaks away at half health.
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
  dode: (r, d = 0) => new THREE.DodecahedronGeometry(r, d),
};
const V = (a) => new THREE.Vector3(...a);
const UP = new THREE.Vector3(0, 1, 0);
function limb(a, b, r, color) {
  const A = V(a), B = V(b), d = B.clone().sub(A), L = d.length();
  const e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, d.normalize()));
  return part(G.cap(r, Math.max(0.01, L - 2 * r), 2, 6), color, A.add(B).multiplyScalar(0.5).toArray(), [e.x, e.y, e.z]);
}
const mirror = (fn) => [...fn(1), ...fn(-1)];

// Grey colours: pale skin, the black of their eyes, the cyan of their machines
const GREY = { skin: 0xaeb6bd, dark: 0x6f777f, eye: 0x05070a, suit: 0x8a929a, light: 0x8ff6ff };

// ---------------------------------------------------------------------------
// Grey Walker: thin and tall, a great head with black almond eyes; it blinks across the ground
export function walkerGeo() {
  const { skin, dark, eye, suit } = GREY;
  const body = mergeParts([
    part(G.sphere(0.3, 14, 10), skin, [0, 1.42, 0.02], [0.15, 0, 0], [1, 1.18, 1.05]), // the cranium
    part(G.sphere(0.17, 10, 8), skin, [0, 1.2, 0.1], [0, 0, 0], [0.85, 1, 0.8]), // the narrow jaw
    ...mirror((s) => [part(G.sphere(0.085, 10, 6), eye, [s * 0.12, 1.32, 0.25], [0, 0, s * 0.5], [1.15, 0.6, 0.45])]),
    limb([0, 1.02, 0], [0, 0.62, -0.02], 0.12, suit), // the slim body
    part(G.sphere(0.14, 10, 8), suit, [0, 0.58, -0.02], [0, 0, 0], [1, 0.8, 0.8]),
    ...mirror((s) => [
      limb([s * 0.13, 0.98, 0], [s * 0.2, 0.62, 0.14], 0.035, skin), // long arms, reaching forward
      limb([s * 0.2, 0.62, 0.14], [s * 0.16, 0.38, 0.3], 0.03, skin),
      limb([s * 0.08, 0.52, 0], [s * 0.1, 0.02, 0.04], 0.045, dark), // legs
    ]),
  ]);
  const glowGeo = mergeParts([
    ...mirror((s) => [part(G.sphere(0.03, 6, 5), glow(GREY.light, 2.2), [s * 0.14, 1.34, 0.31])]),
    part(G.sphere(0.05, 6, 5), glow(GREY.light, 2.4), [0, 0.86, 0.13]),
  ]);
  return { body, glow: glowGeo };
}

// Grey Relay: a mast on three legs, a dish and turning rings; it calls the bases' reinforcements
export function relayGeo() {
  const steel = 0x5b636c, hull = 0xbcc5cf, dark = 0x2c3238;
  const body = mergeParts([
    ...Array.from({ length: 3 }, (_, i) => {
      const a = (i / 3) * TAU;
      return limb([Math.cos(a) * 1.3, 0, Math.sin(a) * 1.3], [0, 1.6, 0], 0.09, steel);
    }),
    part(lathe([[0.9, 0], [0.9, 0.18], [0.55, 0.3], [0.4, 0.3]], 16), dark, [0, 0, 0]),
    part(G.cyl(0.14, 0.2, 3.2, 8), hull, [0, 2.6, 0]),
    part(lathe([[0, 0], [0.5, 0.06], [0.9, 0.3], [1.0, 0.42], [0.95, 0.44], [0.5, 0.14], [0, 0.08]], 20), hull, [0, 3.6, 0], [0.5, 0, 0]),
    part(G.cyl(0.03, 0.03, 0.8, 6), steel, [0, 4.0, 0.25], [0.5, 0, 0]),
    part(G.box(0.5, 0.3, 0.5), dark, [0, 1.6, 0]),
  ]);
  const glowGeo = mergeParts([
    part(G.torus(0.42, 0.04, 4, 24), glow(GREY.light, 2.6), [0, 2.1, 0], [Math.PI / 2, 0, 0]),
    part(G.torus(0.34, 0.04, 4, 24), glow(GREY.light, 2.6), [0, 2.9, 0], [Math.PI / 2, 0, 0]),
    part(G.sphere(0.14, 8, 6), glow(0xffffff, 3), [0, 4.38, 0.48]),
    part(G.sphere(0.12, 8, 6), glow(GREY.light, 2.4), [0, 1.6, 0.27]),
  ]);
  return { body, glow: glowGeo };
}

// ---------------------------------------------------------------------------
// The Overseer: a Grey grown huge, seated in a hovering throne of white hull; a crown of
// crystal shards shields it (they fly off at half health) and a ring of mind-lights circles it.
// Its eyes and the throne's ring are the accent.
const OV = { hull: 0xd4dbe2, steel: 0x58616b, skin: 0xb2bac2, robe: 0x69727c, eye: 0x020305, accent: 0x8ff6ff };

export function makeOverseer() {
  const group = new THREE.Group();
  const inner = new THREE.Group();
  group.add(inner);
  // it leans back in its throne, so its face looks up at the battle camera (which looks down
  // from behind the hero) instead of showing only the top of its head
  inner.rotation.x = -0.55;
  const hullMat = pbr({ color: OV.hull, roughness: 0.45, metalness: 0.25 });
  const steelMat = pbr({ color: OV.steel, roughness: 0.5, metalness: 0.3 });
  const skinMat = pbr({ color: OV.skin, roughness: 0.6, metalness: 0.05 });
  const robeMat = pbr({ color: OV.robe, roughness: 0.7, metalness: 0.1 });
  const eyeMat = new THREE.MeshStandardMaterial({ color: OV.eye, roughness: 0.15, metalness: 0.6 });
  const accentMat = new THREE.MeshStandardMaterial({ color: OV.accent, emissive: OV.accent, emissiveIntensity: 1.1, roughness: 0.4 });
  const add = (geo, mat, x = 0, y = 0, z = 0, ink = 0, parent = inner) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    parent.add(m);
    if (ink) outline(m, ink);
    return m;
  };

  // the throne: a turned disc with a high back, hovering on a ring of light
  add(lathe([[0, -0.5], [1.9, -0.5], [2.3, -0.3], [2.4, 0], [2.2, 0.18], [1.2, 0.26], [0, 0.26]], 40), hullMat, 0, 0, 0, 0.05);
  const ring = add(new THREE.TorusGeometry(2.25, 0.12, 8, 56).rotateX(Math.PI / 2), accentMat, 0, -0.32, 0);
  add(new THREE.BoxGeometry(2.2, 2.6, 0.3), hullMat, 0, 1.5, -1.1, 0.04);
  add(lathe([[0, 0], [1.25, 0], [1.1, 0.4], [0, 0.5]], 24), hullMat, 0, 2.8, -1.1, 0.03).rotation.x = Math.PI / 2;
  // the Overseer itself, seated: robe, long arms on the armrests, the great head
  add(new THREE.CylinderGeometry(0.55, 0.85, 1.5, 14), robeMat, 0, 1.0, -0.2, 0.04);
  for (const s of [-1, 1]) {
    add(new THREE.BoxGeometry(0.4, 0.35, 1.5), hullMat, s * 1.25, 0.55, 0.1, 0.03);
    const arm = add(new THREE.CapsuleGeometry(0.09, 1.0, 2, 8), skinMat, s * 0.95, 1.05, 0.25, 0.025);
    arm.rotation.set(1.1, 0, s * 0.35);
  }
  add(new THREE.CapsuleGeometry(0.12, 0.35, 2, 8), skinMat, 0, 1.95, -0.15, 0.025);
  const head = add(new THREE.SphereGeometry(0.62, 28, 20), skinMat, 0, 2.62, -0.05, 0.04);
  head.scale.set(1, 1.22, 1.05);
  add(new THREE.SphereGeometry(0.36, 18, 12), skinMat, 0, 2.2, 0.16).scale.set(0.8, 1, 0.75);
  for (const s of [-1, 1]) {
    const e = add(new THREE.SphereGeometry(0.17, 16, 10), eyeMat, s * 0.26, 2.42, 0.48);
    e.scale.set(1.25, 0.62, 0.45);
    e.rotation.z = s * 0.5;
  }
  const eyeGlow = new THREE.MeshBasicMaterial({ color: glow(OV.accent, 2.6) });
  for (const s of [-1, 1]) add(new THREE.SphereGeometry(0.045, 8, 6), eyeGlow, s * 0.3, 2.45, 0.56);
  // a mind-light on its brow
  const brow = add(new THREE.SphereGeometry(0.12, 12, 8), eyeGlow, 0, 2.98, 0.42);

  // the crown of crystal shards: the armour (it shatters at half health)
  const shardMat = new THREE.MeshStandardMaterial({ color: 0xd8f8ff, emissive: 0x3ac8e0, emissiveIntensity: 0.55, roughness: 0.2, metalness: 0.1, transparent: true, opacity: 0.85 });
  const shards = [];
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * TAU;
    const s = add(new THREE.OctahedronGeometry(0.42, 0), shardMat, Math.cos(a) * 2.9, 1.2 + (i % 2) * 0.5, Math.sin(a) * 2.9);
    s.scale.set(0.55, 1.6, 0.55);
    s.rotation.z = Math.cos(a) * 0.3;
    shards.push(piece(s, [Math.cos(a) * 7, 3, Math.sin(a) * 7], [2, 3, 1]));
  }
  // the ring of mind-lights round it (one mesh: they turn together; their colour is the eyes')
  const lights = new THREE.Group();
  group.add(lights);
  const lightsMat = new THREE.MeshBasicMaterial({ vertexColors: true });
  lightsMat.color = eyeGlow.color;
  lights.add(new THREE.Mesh(mergeParts(Array.from({ length: 8 }, (_, i) => {
    const a = (i / 8) * TAU;
    return part(new THREE.SphereGeometry(0.16, 10, 8), 0xffffff, [Math.cos(a) * 3.6, 1.6, Math.sin(a) * 3.6]);
  })), lightsMat));
  // its mind-lock: a cone of light from the brow to the ground
  const beamMat = new THREE.MeshBasicMaterial({ color: glow(OV.accent, 1.3), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  const beam = new THREE.Mesh(new THREE.ConeGeometry(2.2, 5, 32, 1, true), beamMat);
  group.add(beam);

  let brokeAt = -1;
  const update = (B, t) => {
    lights.rotation.y = t * (B.broken ? 1.4 : 0.8);
    lights.position.y = Math.sin(t * 1.3) * 0.2;
    ring.rotation.z = t * 2;
    const f = B.flash > 0 ? 0.2 : 0;
    hullMat.emissive.setRGB(f, f, f);
    skinMat.emissive.setRGB(f, f, f);
    const pulse = 0.5 + 0.5 * Math.sin(t * (B.broken ? 7 : 3));
    eyeGlow.color.set(B.hp < B.max * 0.5 ? 0xff5a8a : OV.accent).multiplyScalar(2 + pulse * 1.2);
    brow.scale.setScalar(1 + pulse * 0.4);
    const on = B.lock ? 0.32 + Math.sin(t * 18) * 0.08 : 0;
    beamMat.opacity += (on - beamMat.opacity) * 0.2;
    beam.position.y = -(B.y * 0.5);
    beam.scale.set(1, Math.max(0.2, B.y / 5), 1);
    accentMat.emissiveIntensity = 1.1 + pulse * 0.5;
    if (B.broken) {
      if (brokeAt < 0) brokeAt = B.t;
      flyAway(shards, B.t - brokeAt);
    } else for (const s of shards) s.o.rotation.y = t * 0.6;
  };
  return { group, inner, update, armoured: true };
}

// ---------------------------------------------------------------------------
// The far side: grey dust under a black sky with Earth hanging in it, the Greys' white domes,
// their masts, craters, and dust that falls slowly (there is little to pull it down)
function earthInSky(scene) {
  const g = new THREE.Group();
  const mat = new THREE.ShaderMaterial({
    fog: false,
    uniforms: { uTime: { value: 0 } },
    vertexShader: 'varying vec3 vN; varying vec3 vL; void main(){ vL = normalize(position); vN = normalize(normalMatrix * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform float uTime; varying vec3 vN; varying vec3 vL;
      float h(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
      float n3(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(mix(h(i), h(i + vec3(1,0,0)), f.x), mix(h(i + vec3(0,1,0)), h(i + vec3(1,1,0)), f.x), f.y),
                   mix(mix(h(i + vec3(0,0,1)), h(i + vec3(1,0,1)), f.x), mix(h(i + vec3(0,1,1)), h(i + vec3(1,1,1)), f.x), f.y), f.z); }
      void main(){
        float a = uTime * 0.01;
        vec3 q = vec3(cos(a) * vL.x - sin(a) * vL.z, vL.y, sin(a) * vL.x + cos(a) * vL.z);
        float n = n3(q * 2.2) * 0.65 + n3(q * 6.0) * 0.35;
        vec3 c = mix(vec3(0.05, 0.2, 0.55), vec3(0.18, 0.42, 0.2), smoothstep(0.52, 0.56, n));
        c = mix(c, vec3(0.95), smoothstep(0.58, 0.8, n3(q * 3.5 + 7.0)) * 0.6);
        // lit from the side: a crescent Earth, as it hangs over the far side's horizon
        float day = smoothstep(-0.1, 0.5, dot(vL, normalize(vec3(-0.8, 0.2, 0.6))));
        float rim = pow(clamp(1.0 - abs(dot(vN, vec3(0.0, 0.0, 1.0))), 0.0, 1.0), 3.0);
        gl_FragColor = vec4(c * (0.12 + day * 1.4) + vec3(0.3, 0.6, 1.0) * rim * 0.9 * (0.3 + day), 1.0);
      }`,
  });
  const earth = new THREE.Mesh(new THREE.SphereGeometry(24, 48, 32), mat);
  g.add(earth);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex(), color: glow(0x6fb8ff, 0.9), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  halo.scale.setScalar(70);
  g.add(halo);
  g.position.set(-70, 62, -150);
  scene.add(g);
  return (dt, t) => (mat.uniforms.uTime.value = t);
}
let _halo = null;
function haloTex() {
  if (_halo) return _halo;
  const S = 128, cv = document.createElement('canvas');
  cv.width = cv.height = S;
  const x = cv.getContext('2d'), gr = x.createRadialGradient(S / 2, S / 2, S * 0.18, S / 2, S / 2, S / 2);
  gr.addColorStop(0, 'rgba(255,255,255,0.9)');
  gr.addColorStop(0.35, 'rgba(255,255,255,0.25)');
  gr.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = gr;
  x.fillRect(0, 0, S, S);
  _halo = new THREE.CanvasTexture(cv);
  return _halo;
}

// a Grey dome: a white shell with a ring of cyan windows and an airlock
function baseDome() {
  const r = rand(2.4, 3.6);
  const geo = mergeParts([
    part(new THREE.SphereGeometry(r, 24, 12, 0, TAU, 0, Math.PI / 2), 0xc9d0d8, [0, -0.1, 0]),
    part(G.cyl(r * 1.04, r * 1.08, 0.4, 24), 0x7a838c, [0, 0.1, 0]),
    part(G.box(1.2, 1.3, 1.6), 0xb8c0c8, [0, 0.6, r * 0.95]),
    part(G.cyl(0.08, 0.1, r * 0.9, 6), 0x5b636c, [r * 0.3, r * 1.2, 0]),
  ]);
  const windows = [];
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * TAU;
    windows.push(part(G.box(0.5, 0.18, 0.08), glow(GREY.light, 2), [Math.cos(a) * r * 0.86, r * 0.42, Math.sin(a) * r * 0.86], [0, -a + Math.PI / 2, 0]));
  }
  windows.push(part(G.sphere(0.12, 8, 6), glow(0xff4a4a, 2.6), [r * 0.3, r * 1.66, 0]));
  return { geo, glow: mergeParts(windows), r: r + 0.4 };
}
// a lattice mast with a dish
function mast() {
  const geo = mergeParts([
    part(G.cyl(0.12, 0.2, 5.5, 6), 0x7a838c, [0, 2.75, 0]),
    ...[1.4, 2.8, 4.2].map((y) => part(G.box(1.1, 0.06, 0.06), 0x5b636c, [0, y, 0])),
    part(lathe([[0, 0], [0.6, 0.08], [1.0, 0.36], [0.95, 0.38], [0.55, 0.14], [0, 0.1]], 16), 0xc9d0d8, [0, 5.4, 0], [0.7, 0, 0]),
  ]);
  return { geo, glow: mergeParts([part(G.sphere(0.1, 6, 5), glow(0xff4a4a, 3), [0, 5.6, 0])]), r: 0.9 };
}
function moonRock() {
  const geo = G.dode(rand(0.6, 1.4), 0);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) * rand(0.8, 1.25), p.getY(i) * rand(0.55, 0.9), p.getZ(i) * rand(0.8, 1.25));
  geo.computeVertexNormals();
  return { geo: mergeParts([part(geo, [0x6a6e76, 0x7f838b, 0x5a5e66][Math.floor(Math.random() * 3)], [0, 0.2, 0])]), glow: null, r: 1.3 };
}

export function decorFarside(scene, R, obs, avoid, { freeSpot, placeProp }) {
  const anim = [];
  anim.push(earthInSky(scene));
  const solid = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, flatShading: true });
  const gmat = new THREE.MeshBasicMaterial({ vertexColors: true });
  // the bases ring the plain: domes first (they need the most room), then masts and rocks
  const kinds = [baseDome, baseDome, baseDome, baseDome, mast, mast, mast, moonRock, moonRock, moonRock, moonRock, moonRock];
  for (const make of kinds) {
    const p = make();
    const spot = freeSpot(R, obs, avoid, 9, p.r);
    if (spot) placeProp(scene, obs, p.geo, p.glow, solid, gmat, spot[0], spot[1], rand(0, TAU), p.r);
  }
  // craters across the floor: a low raised rim and a darker bowl (only decoration)
  const cr = [];
  for (let i = 0; i < 14; i++) {
    const a = rand(0, TAU), r = rand(5, R - 3), x = Math.cos(a) * r, z = Math.sin(a) * r, s = rand(1.2, 3.4);
    if (avoid.some(([ax, az]) => Math.hypot(ax - x, az - z) < s + 3)) continue;
    if (obs.some((o) => Math.hypot(o.x - x, o.z - z) < o.r + s + 1)) continue;
    cr.push(part(G.torus(s, s * 0.16, 5, 28), 0x8f939b, [x, 0.02, z], [Math.PI / 2, 0, 0], [1, 1, 0.5]));
    cr.push(part(new THREE.CircleGeometry(s * 0.92, 24).rotateX(-Math.PI / 2), 0x4a4e56, [x, 0.03, z]));
  }
  if (cr.length) scene.add(new THREE.Mesh(mergeParts(cr), new THREE.MeshLambertMaterial({ vertexColors: true })));
  // far mountains on the horizon, pale against the black
  const hills = [];
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * TAU + rand(-0.1, 0.1), d = rand(95, 130), h = rand(8, 22);
    hills.push(part(G.cone(rand(14, 26), h, 7), [0x6a6e76, 0x7a7e86, 0x5e626a][i % 3], [Math.cos(a) * d, h / 2 - 1.5, Math.sin(a) * d]));
  }
  scene.add(new THREE.Mesh(mergeParts(hills), new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true })));
  // dust that drifts down slowly round the hero
  const N = 220, pos = new Float32Array(N * 3), seed = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    pos.set([rand(-26, 26), rand(0, 9), rand(-26, 26)], i * 3);
    seed[i] = rand(0.15, 0.45);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const dust = new THREE.Points(geo, new THREE.PointsMaterial({ color: glow(0xc8d4e8, 1.1), size: 0.09, transparent: true, opacity: 0.6, depthWrite: false, blending: THREE.AdditiveBlending }));
  dust.frustumCulled = false;
  scene.add(dust);
  anim.push((dt, t, px = 0, pz = 0) => {
    const P = geo.attributes.position;
    for (let i = 0; i < N; i++) {
      let y = P.getY(i) - seed[i] * dt;
      if (y < 0) y += 9;
      P.setY(i, y);
    }
    P.needsUpdate = true;
    dust.position.set(px, 0, pz);
  });
  return (dt, t, px, pz) => anim.forEach((f) => f(dt, t, px, pz));
}

// the ground's fine detail: soft grey dust with small crater pits and pebbles
export function farsideGround(n, m, x, y, S) {
  const pit = m > 0.78 ? -(m - 0.78) * 1.1 : 0; // small dark pits where the fine noise peaks
  return 0.86 + (n - 0.5) * 0.22 + (m - 0.5) * 0.12 + pit;
}

