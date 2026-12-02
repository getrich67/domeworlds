// Orion (World VI): the home of the Orion Syndicate, traders of worlds and partners of the Draco. Its
// docks ship what it takes from other worlds through three star-gates under the Belt's three blue
// suns (Alnitak, Alnilam, Mintaka). Built from primitives like everything else (no model or texture
// files). Like venus.js and maldek.js: foes are merged vertex-coloured meshes drawn as instanced
// hordes (they face +Z); the gate anchors are fixed foes like the Moon's relays; the Magister is a
// boss machine with an inner group and an update.
import * as THREE from 'three';
import { part, mergeParts, glow, rand, TAU, clamp, softDot } from './util.js';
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

// Orion's own light: the royal blue of the Belt's suns (not the Moon's silver, not gold); the
// Syndicate's indigo with silver trim; a snare's red (a hazard reads red, like every warning)
export const BLUE = 0x5c8cff, STAR = 0xdfe8ff, SNARE = 0xff4a3a, RIFT = 0x8fd0ff;
const SY = { armour: 0x3a4280, dark: 0x1e2348, silver: 0xc8d0e8, visor: 0xa8d8ff };
const PLATE = 0x3c4266, PLATE2 = 0x2a2f4c, PLATE3 = 0x5a6290;

// ---------------------------------------------------------------------------
// Syndicate Hunter: a lean tracker in a hooded long-coat with a silver mask, a coil of snares at its
// belt. It keeps its distance and lays a snare where the hero is heading.
export function hunterGeo() {
  const { armour, dark, silver } = SY;
  const body = mergeParts([
    part(lathe([[0.32, 0.2], [0.34, 0.6], [0.26, 1.05], [0.2, 1.3], [0, 1.36]], 10), armour, [0, 0, 0]), // the long-coat
    ...mirror((s) => [limb([s * 0.11, 0.62, 0.02], [s * 0.12, 0.05, 0.02], 0.065, dark)]), // legs
    part(G.box(0.44, 0.08, 0.24), silver, [0, 1.22, 0]), // the shoulder plate
    part(G.sphere(0.16, 10, 8), silver, [0, 1.46, 0.03], [0, 0, 0], [0.9, 1.1, 0.95]), // the mask
    part(G.cone(0.22, 0.42, 6), dark, [0, 1.6, -0.06], [-0.3, 0, 0]), // the hood
    ...mirror((s) => [limb([s * 0.22, 1.2, 0.02], [s * 0.28, 0.9, 0.18], 0.05, armour)]),
    part(G.torus(0.12, 0.03, 4, 12), 0x6a3a3a, [0.24, 0.72, 0.08], [0.3, 0.6, 0]), // a coil of snares
    part(G.torus(0.3, 0.03, 4, 18), silver, [0, 0.66, 0], [Math.PI / 2, 0, 0]), // the belt
  ]);
  const glowGeo = mergeParts([
    part(G.box(0.18, 0.03, 0.04), glow(SY.visor, 2.6), [0, 1.48, 0.16]), // the eye-slit
    part(G.sphere(0.05, 6, 5), glow(SNARE, 2.2), [0.24, 0.72, 0.18]), // a snare's red light
  ]);
  return { body, glow: glowGeo };
}

// Rift Hound: a lean beast of blue crystal that runs in packs out of the gates' rifts
export function houndGeo() {
  const C = 0x3a5a9a, D = 0x22325a;
  const body = mergeParts([
    part(G.cap(0.2, 0.55, 3, 8), C, [0, 0.5, 0], [Math.PI / 2, 0, 0]), // the body
    part(G.cone(0.16, 0.42, 5), C, [0, 0.62, 0.48], [Math.PI / 2 + 0.3, 0, 0]), // the long head
    ...mirror((s) => [
      limb([s * 0.12, 0.42, 0.22], [s * 0.14, 0.02, 0.32], 0.045, D),
      limb([s * 0.12, 0.42, -0.24], [s * 0.15, 0.02, -0.34], 0.045, D),
      part(G.cone(0.05, 0.22, 4), C, [s * 0.08, 0.86, 0.32], [-0.3, 0, s * 0.3]), // the ears
    ]),
    part(G.cone(0.06, 0.4, 4), D, [0, 0.62, -0.5], [-Math.PI / 2 - 0.4, 0, 0]), // the tail
  ]);
  const glowGeo = mergeParts([
    ...mirror((s) => [part(G.sphere(0.03, 6, 5), glow(RIFT, 2.8), [s * 0.07, 0.68, 0.62])]),
    // crystal ridges along its back
    ...[0, 1, 2, 3].map((i) => part(G.oct(0.07), glow(RIFT, 1.8), [0, 0.74, 0.2 - i * 0.16], [0, 0, 0], [0.6, 1.6, 0.6])),
  ]);
  return { body, glow: glowGeo };
}

// a gate's anchor (the second stage): a silver pylon on a heavy base, a clamp of blue crystal at its
// top holding the gate open; break all three and the gates shut
export function anchorGeo() {
  const body = mergeParts([
    part(lathe([[1.3, 0], [1.2, 0.3], [0.8, 0.45], [0.6, 0.45]], 12), PLATE2, [0, 0, 0]),
    part(G.cyl(0.32, 0.5, 3.4, 8), SY.silver, [0, 2.1, 0]),
    ...Array.from({ length: 4 }, (_, i) => {
      const a = (i / 4) * TAU + Math.PI / 4;
      return part(G.box(0.18, 2.4, 0.18), PLATE3, [Math.cos(a) * 0.55, 1.4, Math.sin(a) * 0.55], [Math.sin(a) * 0.15, 0, -Math.cos(a) * 0.15]);
    }),
    part(G.torus(0.5, 0.09, 6, 20), SY.silver, [0, 3.85, 0], [Math.PI / 2, 0, 0]),
  ]);
  const glowGeo = mergeParts([
    part(G.oct(0.42), glow(BLUE, 2.6), [0, 4.4, 0], [0, 0, 0], [1, 1.6, 1]), // the clamp's crystal
    part(G.torus(0.62, 0.04, 4, 24), glow(BLUE, 2), [0, 1.0, 0], [Math.PI / 2, 0, 0]),
    part(G.torus(0.46, 0.04, 4, 24), glow(BLUE, 2), [0, 2.4, 0], [Math.PI / 2, 0, 0]),
  ]);
  return { body, glow: glowGeo };
}

// ---------------------------------------------------------------------------
// A star-gate: a great ring of silver plates standing on its edge, a swirl of blue light inside it.
// open: 1 while its anchor holds it open, falling to 0 as it shuts
export function makeStarGate(R = 5) {
  const group = new THREE.Group();
  const frame = pbr({ color: 0x8a92b8, roughness: 0.45, metalness: 0.3 });
  const ring = new THREE.Mesh(G.torus(R, 0.42, 8, 48), frame);
  ring.position.y = R + 0.4;
  group.add(ring);
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * TAU, p = new THREE.Mesh(G.box(0.9, 0.5, 1.1), frame);
    p.position.set(Math.cos(a) * R, R + 0.4 + Math.sin(a) * R, 0);
    p.rotation.z = a;
    group.add(p);
    outline(p, 0.03);
  }
  const base = new THREE.Mesh(G.box(R * 1.2, 0.6, 2.2), pbr({ color: PLATE2, roughness: 0.6 }));
  base.position.y = 0.3;
  group.add(base);
  const swirlMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    uniforms: { uTime: { value: 0 }, uOpen: { value: 1 }, uC: { value: new THREE.Color(BLUE) } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform float uTime; uniform float uOpen; uniform vec3 uC; varying vec2 vUv;
      void main(){
        vec2 p = (vUv - 0.5) * 2.0; float r = length(p), a = atan(p.y, p.x);
        if (r > 1.0) discard;
        float sw = 0.5 + 0.5 * sin(a * 3.0 + r * 9.0 - uTime * 3.0);
        float core = 1.0 - smoothstep(0.0, 0.6, r);
        float k = (sw * 0.55 + core * 0.6) * (1.0 - smoothstep(0.85, 1.0, r)) * uOpen;
        gl_FragColor = vec4(mix(uC, vec3(0.9, 0.95, 1.0), core) * 1.3, k * 0.75);
      }`,
  });
  const swirl = new THREE.Mesh(new THREE.CircleGeometry(R - 0.3, 48), swirlMat);
  swirl.position.y = R + 0.4;
  group.add(swirl);
  return {
    group,
    update(open, t) {
      swirlMat.uniforms.uTime.value = t;
      swirlMat.uniforms.uOpen.value = open;
      swirl.scale.setScalar(Math.max(0.01, 0.2 + 0.8 * open));
      ring.rotation.z = t * 0.1 * open;
    },
  };
}

// ---------------------------------------------------------------------------
// The Hunters' snares: iron jaws with red light at their teeth, lying open on the ground; a hero who
// steps in one is held a moment (a Light Step breaks free). Pooled.
export const SNARE_R = 0.9;
export function makeSnares(scene, n = 6) {
  const iron = new THREE.MeshStandardMaterial({ color: 0x4a3a3a, roughness: 0.6, metalness: 0.3, flatShading: true });
  const redMat = new THREE.MeshBasicMaterial({ color: glow(SNARE, 1.8), transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false });
  const jawGeo = mergeParts([
    part(G.torus(SNARE_R, 0.08, 4, 20), 0x4a3a3a, [0, 0.08, 0], [Math.PI / 2, 0, 0]),
    ...Array.from({ length: 10 }, (_, i) => {
      const a = (i / 10) * TAU;
      return part(G.cone(0.08, 0.32, 4), 0x6a5050, [Math.cos(a) * SNARE_R * 0.86, 0.2, Math.sin(a) * SNARE_R * 0.86], [0, 0, 0], [1, 1, 1]);
    }),
  ]);
  const glowGeo = new THREE.RingGeometry(SNARE_R * 0.2, SNARE_R * 1.05, 32).rotateX(-Math.PI / 2);
  const slots = [];
  for (let i = 0; i < n; i++) {
    const g = new THREE.Group();
    g.add(new THREE.Mesh(jawGeo, iron));
    const r = new THREE.Mesh(glowGeo, redMat);
    r.position.y = 0.04;
    g.add(r);
    g.visible = false;
    scene.add(g);
    slots.push(g);
  }
  return {
    // list: the snares out now ({x, z, t: how long it has lain, sprung: how long since it closed})
    update(list, t) {
      redMat.opacity = 0.55 + Math.sin(t * 6) * 0.25;
      for (let i = 0; i < n; i++) {
        const S = list[i], g = slots[i];
        g.visible = !!S;
        if (!S) continue;
        const grow = clamp(S.t / 0.35, 0, 1), shut = S.sprung ? clamp(1 - S.sprung / 0.4, 0, 1) : 1;
        g.position.set(S.x, 0, S.z);
        g.scale.set(grow * shut, grow * (S.sprung ? 1.6 : 1), grow * shut);
        g.rotation.y = S.x * 3;
      }
    },
  };
}

// ---------------------------------------------------------------------------
// The Magister of Orion, the Broker's master: a towering figure in a long indigo cloak, a mask of
// silver, a crown of three blue stars on tall spires (the Belt), a hunter's glaive with a hooked
// blade. Small gates turn round it; it opens them round the hero to fire through, and steps through
// one to strike. Its silver mantle is the armour (it falls away at half health).
export function makeMagister() {
  const group = new THREE.Group();
  const inner = new THREE.Group();
  group.add(inner);
  const cloakMat = pbr({ color: 0x2c3270, roughness: 0.6, metalness: 0.1 });
  const silverMat = pbr({ color: 0xc8d0e8, roughness: 0.38, metalness: 0.3 });
  const darkMat = pbr({ color: 0x1a1e40, roughness: 0.7 });
  const starMat = new THREE.MeshBasicMaterial({ color: glow(STAR, 2.6) });
  const blueMat = new THREE.MeshStandardMaterial({ color: BLUE, emissive: BLUE, emissiveIntensity: 1.3, roughness: 0.4 });
  const add = (geo, mat, x = 0, y = 0, z = 0, ink = 0, parent = inner) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    parent.add(m);
    if (ink) outline(m, ink);
    return m;
  };
  // the long cloak, the body, the high collar, the mask
  add(lathe([[1.25, 0], [1.05, 0.8], [0.7, 2.0], [0.55, 2.8], [0, 2.95]], 22), cloakMat, 0, 0, 0, 0.04);
  add(G.torus(1.2, 0.06, 6, 36).rotateX(Math.PI / 2), silverMat, 0, 0.08, 0);
  add(lathe([[0.7, 0], [0.62, 0.3], [0.35, 0.5]], 20), silverMat, 0, 2.75, -0.05, 0.03);
  const mask = add(G.sphere(0.45, 22, 16), silverMat, 0, 3.55, 0.05, 0.035);
  mask.scale.set(0.85, 1.12, 0.85);
  for (const s of [-1, 1]) {
    const e = add(G.box(0.16, 0.03, 0.03), starMat, s * 0.14, 3.55, 0.42);
    e.rotation.z = s * -0.15;
  }
  // the crown: three tall spires, a blue star on each (the Belt in a row)
  for (let i = -1; i <= 1; i++) {
    add(G.cone(0.08, 1.0 - Math.abs(i) * 0.2, 5), silverMat, i * 0.28, 4.25 - Math.abs(i) * 0.1, -0.05, 0.02);
    add(new THREE.IcosahedronGeometry(0.14, 1), starMat, i * 0.28, 4.8 - Math.abs(i) * 0.2, -0.05);
  }
  // arms, and the glaive: a long silver haft, a hooked blade of blue light
  for (const s of [-1, 1]) {
    const arm = add(G.cap(0.17, 1.0, 3, 8), cloakMat, s * 0.75, 2.3, 0.25, 0.03);
    arm.rotation.set(0.7, 0, s * 0.45);
  }
  const glaive = new THREE.Group();
  glaive.position.set(1.05, 1.9, 0.75);
  inner.add(glaive);
  add(G.cyl(0.05, 0.05, 4.2, 8), silverMat, 0, 0.6, 0, 0.02, glaive);
  const blade = add(new THREE.TorusGeometry(0.55, 0.07, 6, 20, Math.PI * 1.1), blueMat, 0.25, 2.75, 0, 0, glaive);
  blade.rotation.z = -0.6;
  // the silver mantle: plates round the shoulders (the armour)
  const mantle = [];
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 1.6 - Math.PI * 0.8;
    const p = add(G.box(0.7, 0.1, 0.7), silverMat, Math.sin(a) * 0.85, 2.7 - Math.abs(Math.sin(a)) * 0.14, Math.cos(a) * 0.55);
    p.rotation.set(0.35 * Math.cos(a), a, -0.45 * Math.sin(a));
    outline(p, 0.02);
    mantle.push(piece(p, [Math.sin(a) * 6, 3, Math.cos(a) * 6], [rand(-3, 3), rand(-3, 3), rand(-3, 3)]));
  }
  // its small gates, turning round it
  const minis = [];
  for (let i = 0; i < 4; i++) {
    const g = new THREE.Group();
    g.add(new THREE.Mesh(G.torus(0.45, 0.06, 6, 24), silverMat));
    g.add(new THREE.Mesh(new THREE.CircleGeometry(0.4, 20), new THREE.MeshBasicMaterial({ color: glow(BLUE, 1.4), transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })));
    group.add(g);
    minis.push(g);
  }
  let brokeAt = -1;
  const tmp = new THREE.Vector3();
  const update = (B, t) => {
    const f = B.flash > 0 ? 0.25 : 0;
    cloakMat.emissive.setRGB(f, f, f);
    blueMat.emissiveIntensity = 1.1 + Math.sin(t * (B.broken ? 7 : 3)) * 0.4;
    glaive.rotation.z = Math.sin(t * 1.3) * 0.08;
    for (let i = 0; i < minis.length; i++) {
      const a = t * (B.broken ? 1.6 : 1.0) + (i / minis.length) * TAU;
      tmp.set(Math.cos(a) * 2.6, 2.4 + Math.sin(t * 2 + i) * 0.4, Math.sin(a) * 2.6);
      minis[i].position.lerp(tmp, 0.2);
      minis[i].lookAt(0, 2.4, 0);
    }
    // stepping through a gate: it fades out, and in again where it comes through
    const S = B.act && B.act.type === 'step' ? B.act : null;
    const vis = S ? (S.t < S.warm ? 1 - clamp((S.t - S.warm + 0.35) / 0.35, 0, 1) : clamp((S.t - S.warm) / 0.25, 0, 1)) : 1;
    inner.scale.setScalar(0.2 + 0.8 * vis);
    inner.visible = vis > 0.05;
    if (B.broken) {
      if (brokeAt < 0) brokeAt = B.t;
      flyAway(mantle, B.t - brokeAt);
    }
  };
  return { group, inner, update, armoured: true };
}

// the Magister's gates round the hero (they open, then fire through) and its stepping-gate: pooled
// rings of blue light standing on the ground
export function makeGateMarks(scene, n = 5) {
  const mat = new THREE.MeshBasicMaterial({ color: glow(BLUE, 1.6), transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  const disc = new THREE.MeshBasicMaterial({ color: glow(STAR, 1.0), transparent: true, opacity: 0.4, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  const ringGeo = G.torus(1, 0.07, 6, 32), discGeo = new THREE.CircleGeometry(0.94, 24);
  const slots = [];
  for (let i = 0; i < n; i++) {
    const g = new THREE.Group();
    g.add(new THREE.Mesh(ringGeo, mat), new THREE.Mesh(discGeo, disc));
    g.visible = false;
    scene.add(g);
    slots.push(g);
  }
  return {
    // list: [{x, z, face (the way it faces), k: 0..1 how open}]
    update(list, t) {
      for (let i = 0; i < n; i++) {
        const M = list[i], g = slots[i];
        g.visible = !!M;
        if (!M) continue;
        g.position.set(M.x, 1.3, M.z);
        g.rotation.set(0, M.face, 0);
        g.scale.setScalar(Math.max(0.01, M.k) * 1.1);
      }
      mat.opacity = 0.65 + Math.sin(t * 8) * 0.2;
    },
  };
}

// ---------------------------------------------------------------------------
// Rigel's Hunter's Volley: arrows of light falling from the sky onto foes. Pooled streaks.
export function makeArrows(scene, n = 32) {
  const mat = new THREE.MeshBasicMaterial({ color: glow(STAR, 2.2), transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false });
  const geo = G.cyl(0.035, 0.035, 2.4, 5).translate(0, 1.2, 0);
  const mesh = new THREE.InstancedMesh(geo, mat, n);
  mesh.frustumCulled = false;
  scene.add(mesh);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), s = new THREE.Vector3();
  return {
    // list: [{x, z, t, delay}]: each falls during the 0.3 s before its delay is up
    update(list) {
      let k = 0;
      for (const A of list) {
        if (k >= n) break;
        const f = clamp(1 - (A.delay - A.t) / 0.3, 0, 1);
        if (A.t > A.delay || f <= 0) continue;
        p.set(A.x - 3 * (1 - f), 14 * (1 - f), A.z - 1.5 * (1 - f));
        e.set(0.2, 0, -0.2);
        q.setFromEuler(e);
        s.set(1, 1, 1);
        mesh.setMatrixAt(k++, m4.compose(p, q, s));
      }
      mesh.count = k;
      mesh.instanceMatrix.needsUpdate = true;
    },
  };
}

// Rigel's Hunter's Mark: a reticle of red light turning over the marked foe
export function makeMark(scene) {
  const mat = new THREE.MeshBasicMaterial({ color: glow(SNARE, 1.8), transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  const g = new THREE.Group();
  g.add(new THREE.Mesh(new THREE.RingGeometry(0.7, 0.8, 32).rotateX(-Math.PI / 2), mat));
  for (let i = 0; i < 4; i++) {
    const t = new THREE.Mesh(G.box(0.08, 0.04, 0.4).translate(0, 0, 0.95), mat);
    t.rotation.y = (i / 4) * TAU;
    g.add(t);
  }
  g.visible = false;
  scene.add(g);
  return {
    // x, z, y: the marked foe (or null); size: how big it is
    update(on, x, z, size, t) {
      g.visible = !!on;
      if (!on) return;
      g.position.set(x, 0.1, z);
      g.scale.setScalar(Math.max(0.8, size));
      g.rotation.y = t * 1.5;
    },
  };
}

// ---------------------------------------------------------------------------
// The arena: the Syndicate's docks. Plates of dark indigo metal with lines of blue light, landing
// rings, stacks of cargo from stolen worlds, cranes, light-masts; beyond the wall the towers of the
// gate-city; overhead the Belt's three blue suns in a row and a great star-gate turning in the sky.
function cargoStack() {
  const parts = [], glows = [];
  const cols = [0x5a4a8a, 0x3a5a7a, 0x6a5a4a, 0x4a4a6a];
  // (two high at most: a taller stack between the camera and the hero would hide the hero)
  const n = 1 + Math.floor(rand(0, 2));
  for (let i = 0; i < n; i++) {
    const w = rand(1.4, 2), h = 0.95, d = rand(2.4, 3.2), x = rand(-0.3, 0.3), z = rand(-0.3, 0.3);
    parts.push(part(G.box(w, h, d), cols[Math.floor(rand(0, cols.length))], [x, h / 2 + i * h, z], [0, rand(-0.1, 0.1), 0]));
    glows.push(part(G.box(w * 0.7, 0.05, 0.05), glow(BLUE, 1.6), [x, 0.72 + i * h, z + d / 2 + 0.03]));
  }
  return { geo: mergeParts(parts), glow: mergeParts(glows), r: 1.9 };
}
function crane() {
  const parts = [
    part(G.box(1.4, 0.4, 1.4), PLATE2, [0, 0.2, 0]),
    part(G.box(0.4, 6, 0.4), PLATE3, [0, 3.2, 0]),
    part(G.box(0.3, 0.3, 5), PLATE3, [0, 6.1, 1.8]),
    part(G.cyl(0.03, 0.03, 3, 4), 0x8a92b8, [0, 4.5, 4]),
    part(G.box(0.8, 0.5, 0.8), 0x6a5a4a, [0, 2.9, 4]),
  ];
  return { geo: mergeParts(parts), glow: mergeParts([part(G.sphere(0.14, 6, 5), glow(SNARE, 2.4), [0, 6.35, 4.2])]), r: 1.2 };
}
function lightMast() {
  const h = rand(3.5, 5.5);
  return {
    geo: mergeParts([part(G.cyl(0.12, 0.22, h, 6), PLATE3, [0, h / 2, 0]), part(G.box(0.8, 0.2, 0.8), PLATE2, [0, 0.1, 0])]),
    glow: mergeParts([part(G.box(0.5, 0.12, 0.5), glow(STAR, 2.2), [0, h + 0.1, 0]), part(G.torus(0.25, 0.03, 4, 16), glow(BLUE, 2), [0, h * 0.6, 0], [Math.PI / 2, 0, 0])]),
    r: 0.6,
  };
}
// a tower of the gate-city, as parts set at x, z (merged with the others into one mesh)
function towerSil(h, x, z) {
  return [
    part(G.box(rand(4, 7), h, rand(4, 7)), 0x1e2240, [x, h / 2 - 2, z]),
    part(G.box(rand(2, 3), h * 0.4, rand(2, 3)), 0x262a50, [x, h + h * 0.2 - 2, z]),
    part(G.cone(0.6, rand(4, 8), 4), 0x2a2f5a, [x, h * 1.4, z]),
  ];
}

export function decorDocks(scene, R, obs, avoid, { freeSpot, placeProp }) {
  const anim = [];
  const solid = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, metalness: 0.2, flatShading: true });
  const gmat = new THREE.MeshBasicMaterial({ vertexColors: true });
  for (const make of [cargoStack, cargoStack, cargoStack, cargoStack, cargoStack, crane, crane, lightMast, lightMast, lightMast, lightMast, lightMast]) {
    const p = make();
    const spot = freeSpot(R, obs, avoid, 9, p.r);
    if (spot) placeProp(scene, obs, p.geo, p.glow, solid, gmat, spot[0], spot[1], rand(0, TAU), p.r);
  }
  // lines of blue light in the deck, and landing rings
  const lines = [];
  for (let i = -3; i <= 3; i++) {
    lines.push(part(G.box(0.08, 0.02, R * 1.7), glow(BLUE, 1), [i * 8, 0.03, 0]));
    lines.push(part(G.box(R * 1.7, 0.02, 0.08), glow(BLUE, 1), [0, 0.03, i * 8]));
  }
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * TAU + 0.6, d = R * 0.55, x = Math.cos(a) * d, z = Math.sin(a) * d;
    if (obs.some((o) => Math.hypot(o.x - x, o.z - z) < o.r + 4)) continue;
    lines.push(part(G.torus(3.2, 0.06, 3, 48), glow(STAR, 1), [x, 0.03, z], [Math.PI / 2, 0, 0], [1, 1, 0.3]));
    lines.push(part(G.torus(2.6, 0.04, 3, 48), glow(BLUE, 1), [x, 0.03, z], [Math.PI / 2, 0, 0], [1, 1, 0.3]));
  }
  // (the lines stop at the wall)
  const lineGeo = mergeParts(lines);
  const pos = lineGeo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i), r = Math.hypot(x, z);
    if (r > R - 0.5) pos.setXYZ(i, (x / r) * (R - 0.5), pos.getY(i), (z / r) * (R - 0.5));
  }
  // (faint: lines of light across the floor must not read as attack lanes)
  const lineMat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false });
  scene.add(new THREE.Mesh(lineGeo, lineMat));
  anim.push((dt, t) => (lineMat.opacity = 0.18 + Math.sin(t * 1.4) * 0.05));

  // the towers of the gate-city beyond the wall
  const towers = [];
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * TAU + rand(-0.1, 0.1), d = rand(R + 22, R + 60);
    towers.push(...towerSil(rand(14, 34), Math.cos(a) * d, Math.sin(a) * d));
  }
  scene.add(new THREE.Mesh(mergeParts(towers), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, flatShading: true })));

  // the Belt's three blue suns in a row, low in the sky, and a great star-gate turning between them
  const suns = new THREE.Group();
  for (let i = -1; i <= 1; i++) {
    const disc = new THREE.Sprite(new THREE.SpriteMaterial({ map: softDot(), color: new THREE.Color(STAR).multiplyScalar(2), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
    disc.scale.setScalar(16 - Math.abs(i) * 3);
    disc.position.set(i * 34, i * 6, 0);
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: softDot(), color: new THREE.Color(BLUE), transparent: true, opacity: 0.45, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
    halo.scale.setScalar(70);
    halo.position.copy(disc.position);
    suns.add(halo, disc);
  }
  suns.position.set(10, 46, -170);
  suns.rotation.z = -0.15;
  scene.add(suns);
  const sky = makeStarGate(26);
  sky.group.position.set(-70, 20, -190);
  sky.group.rotation.y = 0.5;
  scene.add(sky.group);
  anim.push((dt, t) => sky.update(1, t));

  // sparks of blue light drifting over the deck round the hero
  const N = 120, P = new Float32Array(N * 3), seed = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    P.set([rand(-24, 24), rand(0, 7), rand(-24, 24)], i * 3);
    seed[i] = rand(0.2, 0.5);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(P, 3));
  const motes = new THREE.Points(geo, new THREE.PointsMaterial({ color: glow(RIFT, 1.1), size: 0.09, transparent: true, opacity: 0.6, depthWrite: false, blending: THREE.AdditiveBlending }));
  motes.frustumCulled = false;
  scene.add(motes);
  anim.push((dt, t, px = 0, pz = 0) => {
    const A = geo.attributes.position;
    for (let i = 0; i < N; i++) {
      let y = A.getY(i) + seed[i] * dt;
      if (y > 7) y -= 7;
      A.setY(i, y);
    }
    A.needsUpdate = true;
    motes.position.set(px, 0, pz);
  });
  return (dt, t, px, pz) => anim.forEach((f) => f(dt, t, px, pz));
}

// the deck's fine detail: metal plates with seams and rivets
export function docksGround(n, m, x, y, S) {
  const seam = x % 128 < 2 || y % 128 < 2 ? -0.25 : 0;
  const rivet = (x % 128 > 6 && x % 128 < 10 && y % 32 < 4) ? 0.12 : 0;
  const scuff = Math.abs(n - 0.5) < 0.01 ? -0.08 : 0;
  return 0.9 + (m - 0.5) * 0.12 + (n - 0.5) * 0.1 + seam + rivet + scuff;
}
