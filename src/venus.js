// Venus: the Sentinels' cloud cities, held by the Orion Syndicate. Built from primitives like
// everything else in the game (no model or texture files). Like moon.js: enemies are merged,
// vertex-coloured meshes drawn as instanced hordes (they face +Z); the Broker is a boss machine with
// an inner group, an update and a gilded mantle that breaks away at half health; the Sentinel
// towers of the second stage burn again when the hero stands in their light.
import * as THREE from 'three';
import { part, mergeParts, glow, rand, TAU, clamp, softDot, markTop } from './util.js';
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

// the Syndicate's colours: deep indigo armour, gold trim, pale-blue visors, violet light
const OR = { armour: 0x353b74, dark: 0x1c1f42, gold: 0xc9a24a, visor: 0xa8d8ff, light: 0x9a8cff };
// the cloud cities: pale marble, copper (Venus's own metal), rose light
const STONE = 0xe2d4c0, STONE2 = 0xb8a48c, COPPER = 0xb5653f, ROSE = 0xff8fa0, WARM = 0xffc890;

// ---------------------------------------------------------------------------
// Syndicate Corsair: an armoured trooper standing on a hover-disc, a lance held out before it;
// now and then it darts forward on its disc
export function corsairGeo() {
  const { armour, dark, gold } = OR;
  const body = mergeParts([
    part(G.cyl(0.36, 0.3, 0.09, 14), armour, [0, 0.24, 0]), // the hover-disc
    part(G.torus(0.35, 0.03, 4, 18), gold, [0, 0.285, 0], [Math.PI / 2, 0, 0]),
    part(G.cyl(0.12, 0.2, 0.08, 10), dark, [0, 0.17, 0]),
    ...mirror((s) => [limb([s * 0.13, 0.3, 0.02], [s * 0.12, 0.78, 0], 0.075, armour)]), // legs, braced
    part(G.cap(0.2, 0.26, 3, 8), armour, [0, 1.0, 0]), // the torso
    part(G.box(0.5, 0.09, 0.28), gold, [0, 1.2, 0]), // the shoulder bar
    part(G.sphere(0.17, 12, 8), armour, [0, 1.42, 0], [0, 0, 0], [1, 1.1, 1.05]), // the helmet
    part(G.cone(0.05, 0.3, 4), gold, [0, 1.62, -0.05], [-0.4, 0, 0]), // its crest
    ...mirror((s) => [limb([s * 0.23, 1.16, 0], [s * 0.2, 0.94, 0.22], 0.05, armour)]),
    part(G.cyl(0.035, 0.035, 0.95, 6), gold, [0.16, 0.95, 0.4], [Math.PI / 2, 0, 0]), // the lance
  ]);
  const glowGeo = mergeParts([
    part(G.box(0.24, 0.05, 0.06), glow(OR.visor, 2.4), [0, 1.44, 0.16]), // the visor slit
    part(G.torus(0.26, 0.045, 4, 20), glow(OR.light, 2.4), [0, 0.18, 0], [Math.PI / 2, 0, 0]), // the disc's light
    part(G.sphere(0.065, 6, 5), glow(0xffe0a0, 2.6), [0.16, 0.95, 0.88]), // the lance's point
  ]);
  return { body, glow: glowGeo };
}

// Syndicate Warden: a tall robed figure in a gold mask, a staff topped with a prism; the prism
// throws a dome of violet light over the foes round it
export function wardenGeo() {
  const { armour, dark, gold } = OR;
  const body = mergeParts([
    part(lathe([[0.5, 0], [0.42, 0.5], [0.3, 1.0], [0.22, 1.3], [0, 1.34]], 12), armour, [0, 0, 0]), // the robe
    part(G.torus(0.46, 0.04, 4, 20), gold, [0, 0.12, 0], [Math.PI / 2, 0, 0]), // its hem
    part(lathe([[0.38, 0], [0.32, 0.22], [0.16, 0.3]], 12), gold, [0, 1.18, 0]), // the mantle
    part(G.sphere(0.16, 12, 8), gold, [0, 1.56, 0.02], [0, 0, 0], [0.9, 1.15, 0.9]), // the mask
    part(G.cone(0.21, 0.4, 6), dark, [0, 1.8, -0.03]), // the hood's peak
    ...mirror((s) => [limb([s * 0.22, 1.2, 0.02], [s * 0.34, 0.92, 0.2], 0.06, armour)]),
    part(G.cyl(0.03, 0.03, 2.0, 6), gold, [0.34, 1.0, 0.22]), // the staff
    part(G.torus(0.12, 0.02, 4, 12), gold, [0.34, 2.02, 0.22]),
  ]);
  const glowGeo = mergeParts([
    part(G.oct(0.13), glow(OR.light, 2.8), [0.34, 2.16, 0.22], [0, 0, 0], [1, 1.5, 1]), // the prism
    ...mirror((s) => [part(G.sphere(0.025, 6, 5), glow(OR.visor, 2.6), [s * 0.055, 1.58, 0.16])]), // eyes in the mask
    part(G.torus(0.5, 0.025, 4, 24), glow(OR.light, 1.8), [0, 0.04, 0], [Math.PI / 2, 0, 0]),
  ]);
  return { body, glow: glowGeo };
}

// the wardens' domes: a few pooled shells of violet light, each set over a living warden
export const WARD_R = 5;
export function makeWardDomes(scene, n = 10) {
  const domeMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uTime: { value: 0 }, uC: { value: new THREE.Color(OR.light) } },
    vertexShader: `varying vec3 vN; varying vec3 vV; varying float vY;
      void main(){ vY = position.y; vec4 w = modelMatrix * vec4(position, 1.0); vN = normalize(mat3(modelMatrix) * normal);
        vV = normalize(cameraPosition - w.xyz); gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `uniform float uTime; uniform vec3 uC; varying vec3 vN; varying vec3 vV; varying float vY;
      void main(){
        float fr = pow(1.0 - abs(dot(normalize(vN), vV)), 2.2);
        float band = smoothstep(0.9, 1.0, sin(vY * 9.0 - uTime * 4.0));
        gl_FragColor = vec4(uC * 1.2, fr * 0.24 + band * 0.07 + 0.012);
      }`,
  });
  const ringMat = new THREE.MeshBasicMaterial({ color: glow(OR.light, 1.6), transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false });
  const domeGeo = new THREE.SphereGeometry(1, 28, 10, 0, TAU, 0, Math.PI / 2);
  const ringGeo = new THREE.RingGeometry(0.95, 1, 48).rotateX(-Math.PI / 2);
  const slots = [];
  for (let i = 0; i < n; i++) {
    const g = new THREE.Group();
    g.add(new THREE.Mesh(domeGeo, domeMat));
    const r = new THREE.Mesh(ringGeo, ringMat);
    r.position.y = 0.06;
    g.add(r);
    g.visible = false;
    scene.add(g);
    slots.push(g);
  }
  return {
    // list: the wardens alive now
    update(list, t) {
      domeMat.uniforms.uTime.value = t;
      for (let i = 0; i < n; i++) {
        const e = list[i], g = slots[i];
        g.visible = !!e;
        if (!e) continue;
        const grow = clamp((e.spawnT || 0) / 0.6, 0, 1);
        g.position.set(e.x, 0, e.z);
        g.scale.set(WARD_R * grow, WARD_R * 0.62 * grow, WARD_R * grow);
      }
    },
  };
}

// ---------------------------------------------------------------------------
// A Sentinel tower (the second stage): a tall pale spire with copper bands and a great crystal on
// top, dark until it is relit. Round its foot a circle of light shows where to stand; it fills as
// the tower wakes.
export const TOWER_R = 4.2;
export function makeTower(accent = ROSE) {
  const group = new THREE.Group();
  const stoneMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, flatShading: true });
  const H = 8;
  const body = new THREE.Mesh(mergeParts([
    part(G.cyl(1.5, 1.7, 0.6, 8), STONE2, [0, 0.3, 0]),
    part(G.cyl(1.15, 1.3, 0.5, 8), STONE, [0, 0.85, 0]),
    part(G.cyl(0.42, 0.85, H, 4), STONE, [0, 1.1 + H / 2, 0], [0, Math.PI / 4, 0]),
    ...[0.22, 0.5, 0.78].map((k) => part(G.cyl(0.9 - 0.43 * k, 0.9 - 0.43 * k, 0.22, 4), COPPER, [0, 1.1 + H * k, 0], [0, Math.PI / 4, 0])),
    // the cradle that holds the crystal
    ...Array.from({ length: 4 }, (_, i) => {
      const a = (i / 4) * TAU + Math.PI / 4;
      return limb([Math.cos(a) * 0.4, 1.1 + H, Math.sin(a) * 0.4], [Math.cos(a) * 0.75, 1.1 + H + 1.3, Math.sin(a) * 0.75], 0.07, COPPER);
    }),
  ]), stoneMat);
  body.castShadow = true;
  group.add(body);
  const crystalMat = new THREE.MeshStandardMaterial({ color: 0x3a2a30, emissive: new THREE.Color(accent), emissiveIntensity: 0.1, roughness: 0.25, metalness: 0.2, flatShading: true });
  const crystal = new THREE.Mesh(G.oct(0.85), crystalMat);
  crystal.scale.y = 1.8;
  crystal.position.y = 1.1 + H + 1.5;
  group.add(crystal);
  // the circle to stand in, and the light that fills it
  const zoneMat = new THREE.MeshBasicMaterial({ color: glow(accent, 1.1), transparent: true, opacity: 0.6, blending: THREE.AdditiveBlending, depthWrite: false });
  const zone = new THREE.Mesh(new THREE.RingGeometry(TOWER_R - 0.25, TOWER_R, 64).rotateX(-Math.PI / 2), zoneMat);
  zone.position.y = 0.07;
  group.add(zone);
  const fillMat = new THREE.MeshBasicMaterial({ color: glow(accent, 1.2), transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false });
  const fill = new THREE.Mesh(new THREE.CircleGeometry(TOWER_R - 0.25, 48).rotateX(-Math.PI / 2), fillMat);
  fill.position.y = 0.06;
  group.add(fill);
  // lit: a pillar of light rises from the crystal into the clouds
  const beamMat = new THREE.MeshBasicMaterial({ color: glow(accent, 1.3), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  const beam = new THREE.Mesh(G.cyl(0.35, 0.9, 60, 16, 1).translate(0, 30, 0), beamMat);
  beam.position.y = crystal.position.y;
  group.add(beam);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: softDot(), color: new THREE.Color(accent), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
  halo.scale.setScalar(7);
  halo.position.y = crystal.position.y;
  group.add(halo);
  let litT = -1;
  return {
    group,
    // k: how far it is relit (0 to 1); awake: the tower to relight now; lit: done; on: the hero
    // stands in its light
    update(k, awake, lit, on, t) {
      if (lit && litT < 0) litT = t;
      const glowK = lit ? 1 : k;
      crystalMat.emissiveIntensity = 0.1 + glowK * 2.2 + (on && !lit ? Math.sin(t * 9) * 0.25 : 0);
      crystal.rotation.y = t * (lit ? 0.9 : 0.25 + k);
      zone.visible = fill.visible = awake && !lit;
      zoneMat.opacity = on ? 0.85 : 0.45 + Math.sin(t * 4) * 0.2;
      fill.scale.setScalar(Math.max(0.02, k));
      fillMat.opacity = on ? 0.32 : 0.18;
      const lk = lit ? clamp((t - litT) / 0.8, 0, 1) : 0;
      beamMat.opacity = lk * (0.28 + Math.sin(t * 2) * 0.05);
      beam.scale.set(1, Math.max(0.01, lk), 1);
      halo.material.opacity = glowK * 0.55;
    },
  };
}

// ---------------------------------------------------------------------------
// The Broker: a tall robed figure in indigo and gold on a floating marble dais, its face a smooth
// gold mask with three stars on its brow (Orion's belt). Three stars of the Belt circle it: they
// line up beside it to fire three beams side by side. Its gilded mantle is the armour.
const BR = { robe: 0x2c3168, gold: 0xd4a850, dais: 0xd9c6ae, star: 0xcfe0ff };

export function makeBroker() {
  const group = new THREE.Group();
  const inner = new THREE.Group();
  group.add(inner);
  // it leans back on its dais, so its mask faces the battle camera (which looks down from behind
  // the hero)
  inner.rotation.x = -0.42;
  const robeMat = pbr({ color: BR.robe, roughness: 0.6, metalness: 0.15 });
  // (no reflections in the arenas: metal is kept mostly painted, or it reads black)
  const goldMat = pbr({ color: BR.gold, roughness: 0.38, metalness: 0.35 });
  const daisMat = pbr({ color: BR.dais, roughness: 0.55, metalness: 0.05 });
  const maskMat = new THREE.MeshStandardMaterial({ color: 0xf0d08a, roughness: 0.28, metalness: 0.4, emissive: 0x3a2400 });
  const roseMat = new THREE.MeshStandardMaterial({ color: ROSE, emissive: ROSE, emissiveIntensity: 1.1, roughness: 0.4 });
  const add = (geo, mat, x = 0, y = 0, z = 0, ink = 0, parent = inner) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    parent.add(m);
    if (ink) outline(m, ink);
    return m;
  };
  // the dais: a turned disc of marble rimmed with copper, on a ring of rose light
  add(lathe([[0, -0.4], [2.0, -0.4], [2.35, -0.2], [2.4, 0.05], [2.1, 0.2], [0, 0.2]], 40), daisMat, 0, 0, 0, 0.05);
  add(new THREE.TorusGeometry(2.36, 0.07, 6, 48).rotateX(Math.PI / 2), goldMat, 0, 0.06, 0);
  const ring = add(new THREE.TorusGeometry(2.2, 0.11, 8, 56).rotateX(Math.PI / 2), roseMat, 0, -0.34, 0);
  // the Broker: a tall robe, long sleeves with open hands, the high collar and the mask
  add(lathe([[1.0, 0], [0.82, 0.6], [0.56, 1.5], [0.42, 2.1], [0, 2.22]], 22), robeMat, 0, 0.2, 0, 0.04);
  add(new THREE.TorusGeometry(0.98, 0.06, 6, 32).rotateX(Math.PI / 2), goldMat, 0, 0.26, 0);
  for (const s of [-1, 1]) {
    const arm = add(new THREE.CapsuleGeometry(0.15, 0.9, 3, 8), robeMat, s * 0.62, 1.75, 0.3, 0.03);
    arm.rotation.set(0.9, 0, s * 0.5);
    add(new THREE.SphereGeometry(0.15, 10, 8), goldMat, s * 0.9, 1.35, 0.7);
  }
  add(lathe([[0.55, 0], [0.5, 0.25], [0.3, 0.42]], 20), goldMat, 0, 2.2, -0.05, 0.03);
  const mask = add(new THREE.SphereGeometry(0.42, 24, 18), maskMat, 0, 2.86, 0, 0.035);
  mask.scale.set(0.9, 1.18, 0.86);
  // the crest: a gold fan behind the head, and a halo ring
  add(new THREE.CylinderGeometry(0.9, 0.9, 0.05, 20, 1, false, -1.1, 2.2).rotateX(-Math.PI / 2), goldMat, 0, 3.0, -0.32, 0.025);
  const halo = add(new THREE.TorusGeometry(0.8, 0.035, 6, 48), roseMat, 0, 3.05, -0.4);
  // three stars on its brow (Orion's belt), and two thin eyes
  const browMat = new THREE.MeshBasicMaterial({ color: glow(BR.star, 2.8) });
  for (let i = -1; i <= 1; i++) add(new THREE.SphereGeometry(0.05, 8, 6), browMat, i * 0.13, 3.1, 0.34);
  for (const s of [-1, 1]) {
    const e = add(new THREE.BoxGeometry(0.15, 0.025, 0.03), browMat, s * 0.13, 2.9, 0.37);
    e.rotation.z = s * -0.15;
  }

  // the gilded mantle: plates round its shoulders (the armour; they fly off at half health)
  const mantle = [];
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 1.6 - Math.PI * 0.8; // round the front and sides
    const p = add(new THREE.BoxGeometry(0.62, 0.1, 0.62), goldMat, Math.sin(a) * 0.78, 2.18 - Math.abs(Math.sin(a)) * 0.12, Math.cos(a) * 0.5);
    p.rotation.set(0.35 * Math.cos(a), a, -0.45 * Math.sin(a));
    outline(p, 0.02);
    mantle.push(piece(p, [Math.sin(a) * 6, 3, Math.cos(a) * 6], [rand(-3, 3), rand(-3, 3), rand(-3, 3)]));
  }

  // the three stars of the Belt: they circle it, and line up beside it for the beams
  const starMat = new THREE.MeshBasicMaterial({ color: glow(BR.star, 1.7) });
  const glowMat = new THREE.SpriteMaterial({ map: softDot(), color: new THREE.Color(0x9ab8ff), transparent: true, opacity: 0.4, blending: THREE.AdditiveBlending, depthWrite: false });
  const stars = [];
  for (let i = 0; i < 3; i++) {
    const s = new THREE.Group();
    s.add(new THREE.Mesh(new THREE.IcosahedronGeometry(0.3, 1), starMat));
    const sp = new THREE.Sprite(glowMat);
    sp.scale.setScalar(1.5);
    s.add(sp);
    group.add(s);
    stars.push(s);
  }

  let brokeAt = -1;
  const tmp = new THREE.Vector3();
  const update = (B, t) => {
    ring.rotation.z = t * 2;
    halo.rotation.z = -t * 0.8;
    const f = B.flash > 0 ? 0.25 : 0;
    robeMat.emissive.setRGB(f, f, f);
    daisMat.emissive.setRGB(f, f, f);
    const pulse = 0.5 + 0.5 * Math.sin(t * (B.broken ? 7 : 3));
    roseMat.emissiveIntensity = 1.0 + pulse * 0.6;
    browMat.color.set(B.hp < B.max * 0.5 ? 0xff7a9a : BR.star).multiplyScalar(2.4 + pulse);
    // the stars: in a row beside it while the Belt fires, else circling it
    const A = B.act && B.act.type === 'belt' ? B.act : null;
    const spd = B.broken ? 1.9 : 1.2;
    for (let i = 0; i < 3; i++) {
      if (A) {
        // (the row stands across the aim, in the group's own turn)
        const off = ((i - 1) * A.gap) / (group.scale.x || 1), la = A.ang - B.yaw;
        tmp.set(Math.cos(la) * off, 1.0, -Math.sin(la) * off);
        stars[i].position.lerp(tmp, 0.25);
      } else {
        const a = t * spd + (i / 3) * TAU;
        tmp.set(Math.cos(a) * 3.3, 1.5 + Math.sin(t * 2 + i) * 0.3, Math.sin(a) * 3.3);
        stars[i].position.lerp(tmp, 0.2);
      }
      stars[i].scale.setScalar(A && A.t < A.warm ? 1 + (A.t / A.warm) * 0.6 : 1);
    }
    if (B.broken) {
      if (brokeAt < 0) brokeAt = B.t;
      flyAway(mantle, B.t - brokeAt);
    }
  };
  return { group, inner, update, armoured: true };
}

// the Belt's three beams, in the arena itself (not on the boss: they lie along the ground)
export function makeBeltBeams(scene) {
  // (kept soft: three long beams at full glow would wash the whole screen out in the bloom)
  const mat = new THREE.MeshBasicMaterial({ color: new THREE.Color(0x7f9cff), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
  const core = new THREE.MeshBasicMaterial({ color: new THREE.Color(0xdfe8ff), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
  const geo = new THREE.BoxGeometry(1, 0.12, 1).translate(0, 0, 0.5);
  const beams = [];
  for (let i = 0; i < 3; i++) {
    const g = new THREE.Group();
    g.add(new THREE.Mesh(geo, mat));
    const c = new THREE.Mesh(geo, core);
    c.scale.set(0.35, 1.2, 1);
    g.add(c);
    g.visible = false;
    scene.add(g);
    beams.push(g);
  }
  return {
    // A: the Belt as it fires (or null); x, z: where the boss is
    update(A, x, z) {
      const on = A && A.t >= A.warm && A.t < A.warm + A.fire;
      for (let i = 0; i < 3; i++) {
        const g = beams[i];
        g.visible = !!on;
        if (!on) continue;
        const off = (i - 1) * A.gap, px = Math.cos(A.ang) * off, pz = -Math.sin(A.ang) * off;
        g.position.set(x + px, 0.5, z + pz);
        g.rotation.y = A.ang;
        g.scale.set(A.w, 1, A.len);
      }
      const k = on ? 1 - (A.t - A.warm) / A.fire : 0;
      mat.opacity = 0.32 * k + 0.12;
      core.opacity = 0.55 * k + 0.1;
    },
  };
}

// ---------------------------------------------------------------------------
// Vesper's Rose of Venus: the five-pointed star of Venus and its five petals, drawn in rose light
// on the ground round her, turning, with a pillar of light rising from each point of the star.
// set(x, z, r, left, t): where, how wide, how long it still burns (0: gone), the clock
export function makeRoseFx(scene) {
  const U = { uTime: { value: 0 }, uA: { value: 0 } };
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: U,
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform float uTime; uniform float uA; varying vec2 vUv;
      float ring(float d, float r, float w){ float aa = fwidth(d); return 1.0 - smoothstep(w, w + aa * 1.5, abs(d - r)); }
      float seg(vec2 p, vec2 a, vec2 b, float w){ vec2 pa = p - a, ba = b - a; float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0); float d = length(pa - ba * h); float aa = fwidth(d); return 1.0 - smoothstep(w, w + aa * 1.5, d); }
      void main(){
        vec2 p = (vUv - 0.5) * 2.0;
        float r = length(p);
        if (r > 1.0) discard;
        float w = 0.012, L = 0.0;
        for (int i = 0; i < 5; i++) {
          float t0 = float(i) * 1.2566371, t2 = t0 + 2.5132741, tp = t0 + 0.6283185;
          L += seg(p, 0.92 * vec2(sin(t0), cos(t0)), 0.92 * vec2(sin(t2), cos(t2)), w);
          L += ring(length(p - 0.46 * vec2(sin(tp), cos(tp))), 0.46, w * 0.8) * 0.6;
        }
        L += ring(r, 0.95, w * 1.4) + ring(r, 0.3, w);
        // a soft rose wash inside, brighter at the rim, and a wave running out from her
        float wash = smoothstep(1.0, 0.2, r) * 0.12 + smoothstep(0.75, 0.98, r) * 0.18;
        float wave = exp(-pow((r - fract(uTime * 0.9)) * 7.0, 2.0)) * 0.35;
        vec3 c = mix(vec3(1.0, 0.55, 0.65), vec3(1.0, 0.92, 0.85), clamp(L, 0.0, 1.0) * 0.5);
        gl_FragColor = vec4(c * 1.4, (min(L, 1.4) * 0.9 + wash + wave) * uA);
      }`,
  });
  const group = new THREE.Group();
  // the star and its pillars turn together (one group), so each pillar stays on a point
  const spin = new THREE.Group();
  group.add(spin);
  const disc = new THREE.Mesh(new THREE.CircleGeometry(1, 72).rotateX(-Math.PI / 2), mat);
  disc.position.y = 0.09;
  spin.add(disc);
  const pillarMat = new THREE.MeshBasicMaterial({ color: glow(ROSE, 1.3), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  const pillars = [];
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * TAU;
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.06, 1, 10, 1, true).translate(0, 0.5, 0), pillarMat);
    // (the disc's v runs toward -z once it lies flat: a point at (sin, cos) in the picture is at
    // (sin, -cos) on the ground)
    m.position.set(Math.sin(a) * 0.92, 0, -Math.cos(a) * 0.92);
    spin.add(m);
    pillars.push(m);
  }
  group.visible = false;
  scene.add(group);
  let shown = 0;
  return {
    set(x, z, r, left, t) {
      // it opens fast, and fades out over its last half second
      const goal = left > 0 ? Math.min(1, left / 0.5) : 0;
      shown += (goal - shown) * (goal > shown ? 0.35 : 0.2);
      group.visible = shown > 0.01;
      if (!group.visible) return;
      group.position.set(x, 0, z);
      const grow = 0.75 + 0.25 * shown;
      group.scale.set(r * grow, 1, r * grow);
      U.uTime.value = t;
      U.uA.value = shown;
      spin.rotation.y = t * 0.35;
      // (the pillars rise to 4 units, whatever the ring's width)
      for (const p of pillars) p.scale.set((1 / (r * grow)) * 6, 4 * shown, (1 / (r * grow)) * 6);
      pillarMat.opacity = 0.55 * shown;
    },
  };
}

// ---------------------------------------------------------------------------
// The cloud city: marble paving high over a sea of golden cloud under an amber dusk, the great
// hazy sun low in the sky, Sentinel spires, domed halls and colonnades, copper braziers burning
// rose, sky-islands with their own towers drifting beyond the edge, and warm motes rising.
function sentinelSpire() {
  const h = rand(5.5, 8.5), q = Math.PI / 4;
  const geo = mergeParts([
    part(G.cyl(0.95, 1.1, 0.5, 4), STONE2, [0, 0.25, 0], [0, q, 0]),
    part(G.cyl(0.32, 0.6, h, 4), STONE, [0, 0.5 + h / 2, 0], [0, q, 0]),
    ...[0.3, 0.64].map((k) => part(G.cyl(0.66 - 0.28 * k, 0.66 - 0.28 * k, 0.2, 4), COPPER, [0, 0.5 + h * k, 0], [0, q, 0])),
    part(G.cone(0.36, 0.9, 4), COPPER, [0, 0.5 + h + 0.45, 0], [0, q, 0]),
  ]);
  const glowGeo = mergeParts([part(G.oct(0.3), glow(ROSE, 2.6), [0, 0.5 + h + 1.3, 0], [0, 0, 0], [1, 1.7, 1])]);
  return { geo, glow: glowGeo, r: 1.1, top: h + 1.8 };
}
function domeHall() {
  const r = rand(2.2, 3.0), top = 0.35 + r * 0.7;
  const parts = [
    part(G.cyl(r * 1.1, r * 1.16, 0.35, 24), STONE2, [0, 0.17, 0]),
    part(G.cyl(r, r, r * 0.7, 24), STONE, [0, 0.35 + r * 0.35, 0]), // the drum
    part(new THREE.SphereGeometry(r * 1.02, 24, 12, 0, TAU, 0, Math.PI / 2), STONE, [0, top, 0]), // the dome
    part(G.torus(r * 1.02, 0.08, 4, 32), COPPER, [0, top, 0], [Math.PI / 2, 0, 0]),
    part(G.cone(0.14, 0.9, 6), COPPER, [0, top + r * 1.02 + 0.4, 0]),
  ];
  for (let i = 0; i < 4; i++) parts.push(part(G.torus(r * 1.04, 0.05, 4, 24, Math.PI), COPPER, [0, top, 0], [0, (i / 4) * Math.PI, 0])); // the ribs
  const win = [];
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * TAU;
    win.push(part(G.box(0.34, r * 0.4, 0.08), glow(WARM, 1.9), [Math.cos(a) * r * 1.0, 0.35 + r * 0.33, Math.sin(a) * r * 1.0], [0, -a + Math.PI / 2, 0]));
  }
  win.push(part(G.sphere(0.16, 8, 6), glow(ROSE, 2.6), [0, top + r * 1.02 + 0.95, 0]));
  return { geo: mergeParts(parts), glow: mergeParts(win), r: r * 1.16 + 0.3 };
}
function colonnade() {
  const n = 3, gap = 1.5, broken = Math.random() < 0.4;
  const parts = [part(G.box(n * gap + 0.9, 0.3, 1.3), STONE2, [0, 0.15, 0])];
  for (let i = 0; i < n; i++) {
    const x = (i - (n - 1) / 2) * gap, h = broken && i === n - 1 ? 1.4 : 3.2;
    parts.push(part(G.cyl(0.24, 0.29, h, 12), STONE, [x, 0.3 + h / 2, 0]));
    parts.push(part(G.box(0.64, 0.18, 0.64), STONE2, [x, 0.3 + h + 0.09, 0]));
  }
  if (!broken) {
    parts.push(part(G.box(n * gap + 0.6, 0.4, 0.85), STONE, [0, 3.89, 0]));
    parts.push(part(G.box(n * gap + 0.64, 0.1, 0.89), COPPER, [0, 3.72, 0]));
  }
  return { geo: mergeParts(parts), glow: null, r: (n * gap) / 2 + 0.5 };
}
function brazier() {
  const parts = [
    part(G.cyl(0.55, 0.65, 0.3, 8), STONE2, [0, 0.15, 0]),
    ...Array.from({ length: 3 }, (_, i) => {
      const a = (i / 3) * TAU;
      return limb([Math.cos(a) * 0.45, 0.3, Math.sin(a) * 0.45], [Math.cos(a) * 0.3, 1.25, Math.sin(a) * 0.3], 0.05, COPPER);
    }),
    part(lathe([[0.1, 0], [0.5, 0.12], [0.62, 0.36], [0.58, 0.4], [0.1, 0.16]], 14), COPPER, [0, 1.2, 0]),
  ];
  const glowGeo = mergeParts([
    part(G.cone(0.34, 0.8, 7), glow(ROSE, 2.2), [0, 1.9, 0]),
    part(G.sphere(0.3, 8, 6), glow(WARM, 2.6), [0, 1.62, 0], [0, 0, 0], [1, 0.6, 1]),
  ]);
  return { geo: mergeParts(parts), glow: glowGeo, r: 0.8 };
}

// a soft billowing cloud, painted once (white; each sprite tints it)
let _cloud = null;
function cloudTex() {
  if (_cloud) return _cloud;
  const W = 256, H = 128, cv = document.createElement('canvas');
  cv.width = W;
  cv.height = H;
  const x = cv.getContext('2d');
  for (let i = 0; i < 26; i++) {
    const cx = W * (0.15 + Math.random() * 0.7), cy = H * (0.45 + Math.random() * 0.25), r = H * (0.14 + Math.random() * 0.2);
    const g = x.createRadialGradient(cx, cy, 0, cx, cy, r);
    g.addColorStop(0, 'rgba(255,255,255,0.55)');
    g.addColorStop(0.6, 'rgba(255,255,255,0.22)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g;
    x.fillRect(0, 0, W, H);
  }
  _cloud = new THREE.CanvasTexture(cv);
  _cloud.colorSpace = THREE.SRGBColorSpace;
  return _cloud;
}

// a sky-island beyond the edge: a hanging root of rock with a small city on top
function skyIsland() {
  const r = rand(5, 9);
  const parts = [
    part(lathe([[0, -r * 1.3], [r * 0.35, -r * 0.9], [r * 0.8, -r * 0.35], [r, -0.2], [r * 0.95, 0.2], [0, 0.25]], 9), 0x8a6a52, [0, 0, 0]),
    part(G.cyl(r * 0.9, r * 0.92, 0.3, 18), STONE2, [0, 0.3, 0]),
  ];
  const glows = [];
  for (let i = 0; i < 3; i++) {
    const a = rand(0, TAU), d = rand(0, r * 0.55), h = rand(3, 7);
    parts.push(part(G.cyl(0.25, 0.5, h, 4), STONE, [Math.cos(a) * d, 0.4 + h / 2, Math.sin(a) * d], [0, Math.PI / 4, 0]));
    glows.push(part(G.oct(0.28), glow(ROSE, 2.2), [Math.cos(a) * d, 0.6 + h + 0.3, Math.sin(a) * d], [0, 0, 0], [1, 1.6, 1]));
  }
  const dr = rand(1.4, 2.2);
  parts.push(part(new THREE.SphereGeometry(dr, 16, 8, 0, TAU, 0, Math.PI / 2), STONE, [r * 0.3, 0.4, -r * 0.2]));
  return { geo: mergeParts(parts), glow: mergeParts(glows) };
}

export function decorCloudcity(scene, R, obs, avoid, { freeSpot, placeProp }) {
  const anim = [];
  const solid = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, flatShading: true });
  const gmat = new THREE.MeshBasicMaterial({ vertexColors: true });
  // the halls first (they need the most room), then spires, colonnades, braziers
  const kinds = [domeHall, domeHall, domeHall, sentinelSpire, sentinelSpire, sentinelSpire, sentinelSpire, colonnade, colonnade, brazier, brazier, brazier, brazier];
  for (const make of kinds) {
    const p = make();
    const spot = freeSpot(R, obs, avoid, 9, p.r);
    if (spot) placeProp(scene, obs, p.geo, p.glow, solid, gmat, spot[0], spot[1], rand(0, TAU), p.r);
    if (spot && make === sentinelSpire) markTop(spot[0], p.top, spot[1], 5); // (their rose crystals: the strike, strike.js)
  }
  // inlays in the paving: copper circles with a rose star of five points in each
  const inl = [];
  for (let i = 0; i < 9; i++) {
    const a = rand(0, TAU), r = rand(6, R - 4), x = Math.cos(a) * r, z = Math.sin(a) * r, s = rand(1.6, 2.8);
    if (avoid.some(([ax, az]) => Math.hypot(ax - x, az - z) < s + 3)) continue;
    if (obs.some((o) => Math.hypot(o.x - x, o.z - z) < o.r + s + 1)) continue;
    inl.push(part(G.torus(s, 0.07, 3, 40), COPPER, [x, 0.03, z], [Math.PI / 2, 0, 0], [1, 1, 0.3]));
    inl.push(part(G.torus(s * 0.82, 0.04, 3, 40), COPPER, [x, 0.03, z], [Math.PI / 2, 0, 0], [1, 1, 0.3]));
    for (let k = 0; k < 5; k++) {
      const t0 = (k / 5) * TAU, t2 = t0 + (2 / 5) * TAU;
      const ax = x + Math.sin(t0) * s * 0.8, az = z + Math.cos(t0) * s * 0.8, bx = x + Math.sin(t2) * s * 0.8, bz = z + Math.cos(t2) * s * 0.8;
      const L = Math.hypot(bx - ax, bz - az);
      inl.push(part(G.box(0.07, 0.02, L), COPPER, [(ax + bx) / 2, 0.035, (az + bz) / 2], [0, Math.atan2(bx - ax, bz - az), 0]));
    }
  }
  if (inl.length) scene.add(new THREE.Mesh(mergeParts(inl), new THREE.MeshLambertMaterial({ vertexColors: true })));

  // the great hazy sun, low over the clouds
  const sunCol = new THREE.Color(0xffe2b0);
  const disc = new THREE.Sprite(new THREE.SpriteMaterial({ map: softDot(), color: sunCol.clone().multiplyScalar(2.2), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  disc.scale.setScalar(46);
  const haze = new THREE.Sprite(new THREE.SpriteMaterial({ map: softDot(), color: new THREE.Color(0xff9a5a), transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  haze.scale.setScalar(190);
  const sunG = new THREE.Group();
  sunG.add(haze, disc);
  sunG.position.set(-55, 38, -165);
  scene.add(sunG);

  // banks of cloud round the edge, drifting slowly round the city
  const banks = new THREE.Group();
  const tex = cloudTex();
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * TAU + rand(-0.12, 0.12), d = rand(68, 120);
    const m = new THREE.SpriteMaterial({ map: tex, color: new THREE.Color(0xffd2a8).multiplyScalar(rand(0.75, 1.05)), transparent: true, opacity: rand(0.55, 0.85), depthWrite: false, fog: false });
    const s = new THREE.Sprite(m);
    s.position.set(Math.cos(a) * d, rand(-6, 6), Math.sin(a) * d);
    s.scale.set(rand(60, 95), rand(22, 34), 1);
    banks.add(s);
  }
  scene.add(banks);
  anim.push((dt, t) => (banks.rotation.y = t * 0.004));

  // sky-islands beyond the edge, each with its towers, bobbing on the air
  const isles = [];
  for (let i = 0; i < 5; i++) {
    const p = skyIsland(), g = new THREE.Group();
    const a = (i / 5) * TAU + rand(-0.3, 0.3), d = rand(62, 96);
    g.add(new THREE.Mesh(p.geo, solid), new THREE.Mesh(p.glow, gmat));
    g.position.set(Math.cos(a) * d, rand(4, 16), Math.sin(a) * d);
    g.rotation.y = rand(0, TAU);
    scene.add(g);
    isles.push({ g, y: g.position.y, ph: rand(0, TAU) });
  }
  anim.push((dt, t) => {
    for (const I of isles) I.g.position.y = I.y + Math.sin(t * 0.4 + I.ph) * 0.8;
  });

  // warm motes rising round the hero
  const N = 160, pos = new Float32Array(N * 3), seed = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    pos.set([rand(-24, 24), rand(0, 8), rand(-24, 24)], i * 3);
    seed[i] = rand(0.2, 0.6);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const motes = new THREE.Points(geo, new THREE.PointsMaterial({ color: glow(WARM, 1.2), size: 0.1, transparent: true, opacity: 0.65, depthWrite: false, blending: THREE.AdditiveBlending }));
  motes.frustumCulled = false;
  scene.add(motes);
  anim.push((dt, t, px = 0, pz = 0) => {
    const P = geo.attributes.position;
    for (let i = 0; i < N; i++) {
      let y = P.getY(i) + seed[i] * dt;
      if (y > 8) y -= 8;
      P.setY(i, y);
    }
    P.needsUpdate = true;
    motes.position.set(px, 0, pz);
  });
  return (dt, t, px, pz) => anim.forEach((f) => f(dt, t, px, pz));
}

// the paving's fine detail: marble slabs with fine veins, and the grout between them
export function cloudcityGround(n, m, x, y, S) {
  const grout = x % 256 < 3 || y % 256 < 3 ? -0.2 : 0;
  const vv = Math.abs(Math.sin(((x * 0.7 + y) / S) * 3 * Math.PI + n * 9));
  const vein = vv < 0.05 ? -0.1 * (1 - vv / 0.05) : 0;
  return 0.9 + (m - 0.5) * 0.1 + (n - 0.5) * 0.12 + grout + vein;
}
