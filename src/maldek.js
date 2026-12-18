// The Maldek Belt (World V): the shards of a world that died in a war with Mars, adrift in the dark.
// Its dead fight on: the Shattered Remnant, ghost fleets still bound to their own war machine, the
// Mourning Engine, which never stopped. Built from primitives like everything else (no model or
// texture files). Like venus.js: enemies are merged, vertex-coloured meshes drawn as instanced hordes
// (they face +Z); the Engine is a boss machine with an inner group, an update and outer plates that
// break away at half health; the echoes of the second stage are pooled lights the hero stands beside
// to set free.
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
  ico: (r, d = 0) => new THREE.IcosahedronGeometry(r, d),
};
const V = (a) => new THREE.Vector3(...a);
const UP = new THREE.Vector3(0, 1, 0);
function limb(a, b, r, color) {
  const A = V(a), B = V(b), d = B.clone().sub(A), L = d.length();
  const e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, d.normalize()));
  return part(G.cap(r, Math.max(0.01, L - 2 * r), 2, 6), color, A.add(B).multiplyScalar(0.5).toArray(), [e.x, e.y, e.z]);
}
const mirror = (fn) => [...fn(1), ...fn(-1)];

// the Remnant: slate and tattered violet, the pale light of the dead, and the lavender of the Belt
// (never gold: gold is a won stage, an elite, the star)
export const GHOST = 0xcfe2ff, VIOLET = 0xb59bff;
// (lighter than the dead look in life: a dark cloak on the dark rock would be lost in the fight)
const RM = { cloak: 0x4c4270, dark: 0x302842, iron: 0x6e6888, pewter: 0x9a94ac };
const ROCK = 0x4a4256, ROCK2 = 0x2e2838, ROCK3 = 0x6a6078, CORE = 0xd88aff;

// ---------------------------------------------------------------------------
// Remnant Shade: a soldier of Maldek's last army, dead these long ages. A hooded cloak that thins
// into tatters where its legs were (it floats), a cracked helm with one slit of ghost-light, a
// broken blade. Now and then it fades and surges forward through the fade.
export function shadeGeo() {
  const { cloak, dark, iron, pewter } = RM;
  const tatters = [];
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU + 0.3;
    tatters.push(part(G.cone(0.1, 0.44, 4), cloak, [Math.sin(a) * 0.25, 0.36, Math.cos(a) * 0.25], [Math.PI, a, 0]));
  }
  const body = mergeParts([
    part(lathe([[0.31, 0.5], [0.35, 0.76], [0.3, 1.06], [0.22, 1.3], [0, 1.36]], 10), cloak, [0, 0, 0]), // the cloak
    ...tatters,
    part(G.box(0.48, 0.08, 0.22), iron, [0, 1.22, 0]), // the shoulder bar
    part(G.sphere(0.17, 10, 8), iron, [0, 1.46, 0.02], [0, 0, 0], [1, 1.12, 1.05]), // the cracked helm
    part(G.cone(0.23, 0.44, 6), dark, [0, 1.62, -0.07], [-0.25, 0, 0]), // the hood
    ...mirror((s) => [limb([s * 0.22, 1.2, 0.02], [s * 0.25, 0.92, 0.22], 0.05, cloak)]),
    part(G.box(0.05, 0.62, 0.1), pewter, [0.25, 0.95, 0.5], [Math.PI / 2 - 0.3, 0, 0]), // the broken blade
  ]);
  const glowGeo = mergeParts([
    part(G.box(0.2, 0.035, 0.05), glow(GHOST, 2.6), [0, 1.47, 0.18]), // the slit in the helm
    part(G.sphere(0.09, 8, 6), glow(VIOLET, 1.6), [0, 1.0, 0.25]), // ghost-light where its heart was
    part(G.torus(0.27, 0.03, 4, 18), glow(GHOST, 1.4), [0, 0.42, 0], [Math.PI / 2, 0, 0]),
  ]);
  return { body, glow: glowGeo };
}

// Remnant Binder: a gaunt keeper of the dead in a tall hood, a lantern on a pole in one hand and a
// chain wound round the other. Two binders hold a chain of ghost-light between them: crossing it
// burns and slows.
export function binderGeo() {
  const { cloak, dark, iron, pewter } = RM;
  const links = [];
  for (let i = 0; i < 4; i++) links.push(part(G.torus(0.06, 0.018, 4, 8), pewter, [-0.36 + i * 0.015, 1.0 - i * 0.09, 0.22 + i * 0.02], [i % 2 ? Math.PI / 2 : 0, 0, 0]));
  const body = mergeParts([
    part(lathe([[0.44, 0], [0.36, 0.6], [0.26, 1.2], [0.2, 1.5], [0, 1.56]], 12), dark, [0, 0, 0]), // the robe
    part(G.torus(0.42, 0.035, 4, 20), pewter, [0, 0.1, 0], [Math.PI / 2, 0, 0]), // its hem
    part(lathe([[0.32, 0], [0.28, 0.18], [0.14, 0.26]], 12), cloak, [0, 1.36, 0]), // the mantle
    part(G.cyl(0.05, 0.21, 0.66, 6), cloak, [0, 1.9, -0.03]), // the tall hood
    part(G.sphere(0.14, 10, 8), iron, [0, 1.66, 0.04], [0, 0, 0], [0.9, 1.1, 0.9]), // the face-plate
    ...mirror((s) => [limb([s * 0.2, 1.36, 0.02], [s * 0.36, 1.06, 0.22], 0.055, cloak)]),
    part(G.cyl(0.025, 0.025, 2.1, 6), pewter, [0.38, 1.05, 0.24]), // the pole
    part(G.box(0.17, 0.21, 0.17), iron, [0.38, 2.13, 0.24]), // the lantern's cage
    ...links,
  ]);
  const glowGeo = mergeParts([
    part(G.sphere(0.085, 8, 6), glow(GHOST, 2.8), [0.38, 2.13, 0.24]), // the lantern's flame
    ...mirror((s) => [part(G.sphere(0.022, 6, 5), glow(VIOLET, 2.6), [s * 0.05, 1.68, 0.16])]),
    part(G.torus(0.44, 0.025, 4, 24), glow(VIOLET, 1.6), [0, 0.04, 0], [Math.PI / 2, 0, 0]),
  ]);
  return { body, glow: glowGeo };
}

// the binders' chain: links of ghost-light strung between two binders, sagging and swaying, over a
// faint band on the ground that shows where it burns
export const CHAIN_W = 0.55; // half its width on the ground: closer than this to the line, it burns
export function makeChain(scene) {
  const mat = new THREE.MeshBasicMaterial({ color: glow(GHOST, 1.5), transparent: true, opacity: 0.7, blending: THREE.AdditiveBlending, depthWrite: false });
  const band = new THREE.MeshBasicMaterial({ color: glow(VIOLET, 1.0), transparent: true, opacity: 0.2, blending: THREE.AdditiveBlending, depthWrite: false });
  const N = 26;
  const links = new THREE.InstancedMesh(new THREE.TorusGeometry(0.17, 0.035, 4, 10), mat, N);
  links.frustumCulled = false;
  const strip = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), band);
  strip.position.y = 0.05;
  const g = new THREE.Group();
  g.add(links, strip);
  g.visible = false;
  scene.add(g);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), s = new THREE.Vector3(1, 1, 1);
  return {
    // a, b: the two binders that hold it (or null); t: the clock
    update(a, b, t) {
      g.visible = !!(a && b);
      if (!g.visible) return;
      const dx = b.x - a.x, dz = b.z - a.z, L = Math.hypot(dx, dz) || 1, ang = Math.atan2(dx, dz);
      for (let i = 0; i < N; i++) {
        const k = (i + 0.5) / N;
        const sag = Math.sin(k * Math.PI) * (0.55 + Math.sin(t * 2) * 0.1);
        p.set(a.x + dx * k, 1.45 - sag + Math.sin(t * 3 + i) * 0.04, a.z + dz * k);
        e.set(0, ang, i % 2 ? Math.PI / 2 : 0);
        q.setFromEuler(e);
        links.setMatrixAt(i, m4.compose(p, q, s));
      }
      links.instanceMatrix.needsUpdate = true;
      strip.position.set((a.x + b.x) / 2, 0.05, (a.z + b.z) / 2);
      strip.rotation.y = ang;
      strip.scale.set(CHAIN_W * 2, 1, L);
      mat.opacity = 0.6 + Math.sin(t * 6) * 0.15;
      band.opacity = 0.16 + Math.sin(t * 6) * 0.05;
    },
  };
}

// ---------------------------------------------------------------------------
// The echoes (the second stage): the dead of Maldek, wandering where they fell. A pale figure of
// light in a ring on the ground; standing in the ring sets it free (the ring fills), and it rises
// into the dark and is gone.
export const ECHO_R = 3.4;
export function makeEchoes(scene, n = 3) {
  const figGeo = mergeParts([
    part(lathe([[0.27, 0], [0.23, 0.5], [0.16, 0.95], [0, 1.02]], 10), glow(GHOST, 1), [0, 0.1, 0]),
    part(G.sphere(0.14, 10, 8), glow(GHOST, 1), [0, 1.24, 0]),
    ...mirror((s) => [limb([s * 0.16, 0.95, 0], [s * 0.27, 0.62, 0.08], 0.045, glow(GHOST, 1))]),
  ]);
  const ringGeo = new THREE.RingGeometry(ECHO_R - 0.18, ECHO_R, 64).rotateX(-Math.PI / 2);
  const fillGeo = new THREE.CircleGeometry(1, 48).rotateX(-Math.PI / 2);
  const slots = [];
  for (let i = 0; i < n; i++) {
    const g = new THREE.Group();
    const figMat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.7, blending: THREE.AdditiveBlending, depthWrite: false });
    const fig = new THREE.Mesh(figGeo, figMat);
    const ringMat = new THREE.MeshBasicMaterial({ color: glow(GHOST, 1.4), transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false });
    const fillMat = new THREE.MeshBasicMaterial({ color: glow(VIOLET, 1.1), transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.position.y = 0.06;
    const fill = new THREE.Mesh(fillGeo, fillMat);
    fill.position.y = 0.05;
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: softDot(), color: new THREE.Color(GHOST), transparent: true, opacity: 0.4, blending: THREE.AdditiveBlending, depthWrite: false }));
    halo.scale.setScalar(2.6);
    halo.position.y = 0.9;
    g.add(fig, ring, fill, halo);
    g.visible = false;
    scene.add(g);
    slots.push({ g, fig, figMat, ringMat, fillMat, fill, halo });
  }
  return {
    // list: the echoes now ({x, z, k: how far freed, rise: 0, or how far up it has gone once freed})
    update(list, t) {
      for (let i = 0; i < n; i++) {
        const E = list[i], S = slots[i];
        S.g.visible = !!E;
        if (!E) continue;
        const up = E.rise || 0, fade = 1 - up;
        S.g.position.set(E.x, 0, E.z);
        S.fig.position.y = 0.15 + Math.sin(t * 1.6 + i) * 0.12 + up * 9;
        S.fig.rotation.y = t * 0.4 + i;
        S.figMat.opacity = (0.55 + Math.sin(t * 3 + i) * 0.12 + E.k * 0.35) * fade;
        S.halo.position.y = S.fig.position.y + 0.9;
        S.halo.material.opacity = (0.3 + E.k * 0.5) * fade;
        const grow = clamp((E.age || 0) / 0.5, 0, 1);
        S.ringMat.opacity = (0.4 + 0.2 * Math.sin(t * 4 + i)) * fade * grow;
        S.fill.scale.setScalar(Math.max(0.01, (ECHO_R - 0.2) * E.k));
        S.fillMat.opacity = (0.16 + E.k * 0.2) * fade;
      }
    },
  };
}

// ---------------------------------------------------------------------------
// The Mourning Engine: the war machine that broke Maldek, still running ages after the war on the
// grief of the dead it keeps bound. A cracked iron sphere slung between three great legs of plate,
// open at the front on a heart of violet-white fire; a broken halo of shards turns round it; chains
// hang from it with the lanterns of the dead. Its outer plates are the armour (they fly off at half
// health). It draws everything toward itself: while it does, a ring of light turns inward round it.
export const PULL_R = 13; // how far its pull reaches (in its own scale)
export function makeEngine() {
  const group = new THREE.Group();
  const inner = new THREE.Group();
  group.add(inner);
  const ironMat = pbr({ color: 0x5a5470, roughness: 0.55, metalness: 0.25 });
  const plateMat = pbr({ color: 0x7a7290, roughness: 0.5, metalness: 0.25 });
  const trimMat = pbr({ color: 0x9a92aa, roughness: 0.42, metalness: 0.35 });
  const heartMat = new THREE.MeshStandardMaterial({ color: CORE, emissive: CORE, emissiveIntensity: 1.4, roughness: 0.3 });
  const ghostMat = new THREE.MeshBasicMaterial({ color: glow(GHOST, 2.2) });
  const add = (geo, mat, x = 0, y = 0, z = 0, ink = 0, parent = inner) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    parent.add(m);
    if (ink) outline(m, ink);
    return m;
  };
  // three great legs of plate, bent at the knee, spiked feet
  for (let i = 0; i < 3; i++) {
    const leg = new THREE.Group();
    leg.rotation.y = (i / 3) * TAU + Math.PI / 3;
    inner.add(leg);
    const up = add(G.box(0.55, 2.5, 0.75), ironMat, 0, 2.4, 1.15, 0.04, leg);
    up.rotation.x = -0.75;
    const low = add(G.box(0.48, 2.4, 0.62), plateMat, 0, 1.0, 2.25, 0.04, leg);
    low.rotation.x = 0.22;
    add(G.sphere(0.4, 12, 8), trimMat, 0, 1.95, 2.05, 0.03, leg); // the knee
    add(G.cone(0.32, 0.7, 4), trimMat, 0, 0.0, 2.45, 0.03, leg).rotation.x = Math.PI;
  }
  // the body: an iron sphere, open at the front on the heart
  const bodyY = 3.3;
  add(new THREE.SphereGeometry(1.55, 28, 18, Math.PI * 0.68, TAU - Math.PI * 0.36), ironMat, 0, bodyY, 0, 0.05);
  const heart = add(G.ico(0.95, 1), heartMat, 0, bodyY, 0.15);
  const heartGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: softDot(), color: new THREE.Color(CORE), transparent: true, opacity: 0.6, blending: THREE.AdditiveBlending, depthWrite: false }));
  heartGlow.scale.setScalar(4.2);
  heartGlow.position.set(0, bodyY, 0.9);
  inner.add(heartGlow);
  add(G.torus(1.6, 0.08, 6, 40), trimMat, 0, bodyY, 0).rotation.x = Math.PI / 2;
  add(G.torus(1.36, 0.06, 6, 40), trimMat, 0, bodyY, 0).rotation.x = Math.PI / 2 + 0.5;
  // three spires on top, and a ring of ghost-light round its crown
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * TAU;
    add(G.cone(0.2, 1.3, 5), plateMat, Math.sin(a) * 0.7, bodyY + 1.6, Math.cos(a) * 0.7 - 0.2, 0.02).rotation.set(Math.cos(a) * -0.3, 0, Math.sin(a) * 0.3);
  }
  add(G.torus(0.85, 0.04, 4, 36), ghostMat, 0, bodyY + 1.45, -0.2).rotation.x = Math.PI / 2;
  // the broken halo: shards turning round it (a quarter of the ring is gone)
  const halo = new THREE.Group();
  halo.position.y = bodyY;
  inner.add(halo);
  const shardGeo = G.oct(0.34).scale(0.55, 1.7, 0.55);
  for (let i = 0; i < 12; i++) {
    if (i >= 3 && i <= 5) continue;
    const a = (i / 12) * TAU, s = add(shardGeo, plateMat, Math.cos(a) * 2.7, Math.sin(i * 1.7) * 0.25, Math.sin(a) * 2.7, 0.02, halo);
    s.rotation.set(rand(-0.3, 0.3), -a, 0.5);
    add(G.sphere(0.07, 6, 5), ghostMat, Math.cos(a) * 2.7, 0.62 + Math.sin(i * 1.7) * 0.25, Math.sin(a) * 2.7, 0, halo);
  }
  // chains hanging from it, each with a lantern of the dead
  const lanterns = [];
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * TAU + Math.PI / 4, ch = new THREE.Group();
    ch.position.set(Math.sin(a) * 1.3, bodyY - 0.8, Math.cos(a) * 1.3);
    inner.add(ch);
    for (let k = 0; k < 5; k++) add(G.torus(0.09, 0.025, 4, 8), trimMat, 0, -k * 0.17, 0, 0, ch).rotation.y = k % 2 ? Math.PI / 2 : 0;
    add(G.box(0.2, 0.26, 0.2), ironMat, 0, -1.0, 0, 0.02, ch);
    add(G.sphere(0.1, 8, 6), ghostMat, 0, -1.0, 0, 0, ch);
    lanterns.push(ch);
  }
  // the armour: plates over the sphere (they fly off at half health)
  const armour = [];
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU, lift = i % 2 ? 0.55 : -0.45;
    const p = add(G.box(0.95, 0.85, 0.16), plateMat, Math.sin(a) * 1.62, bodyY + lift, Math.cos(a) * 1.62, 0.03);
    p.rotation.set(-lift * 0.5, a, 0);
    if (Math.cos(a) > 0.8) p.visible = false; // (the front stays open on the heart)
    armour.push(piece(p, [Math.sin(a) * 7, 4, Math.cos(a) * 7], [rand(-3, 3), rand(-3, 3), rand(-3, 3)]));
  }
  // the pull: a ring of light round it on the ground, its stripes running inward
  const pullMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uTime: { value: 0 }, uK: { value: 0 }, uC: { value: new THREE.Color(VIOLET) } },
    vertexShader: 'varying vec2 vP; void main(){ vP = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform float uTime; uniform float uK; uniform vec3 uC; varying vec2 vP;
      void main(){
        float r = length(vP), a = atan(vP.y, vP.x);
        float st = smoothstep(0.8, 0.97, fract(r * 0.55 + uTime * 1.6 + a * 0.16)) * 0.65;
        float edge = (1.0 - smoothstep(${(PULL_R - 2).toFixed(1)}, ${PULL_R.toFixed(1)}, r)) * smoothstep(1.2, 3.0, r);
        // a bright rim where its reach ends
        float rim = exp(-pow((r - ${(PULL_R - 0.5).toFixed(1)}) / 0.3, 2.0));
        gl_FragColor = vec4(uC * 1.4, (st * edge * 0.55 + rim * 0.85) * uK);
      }`,
  });
  const pull = add(new THREE.RingGeometry(1.2, PULL_R, 72, 4).rotateX(-Math.PI / 2), pullMat, 0, 0.07, 0, 0, group);
  pull.visible = false;

  let brokeAt = -1;
  const update = (B, t) => {
    halo.rotation.y = t * (B.broken ? 1.1 : 0.55);
    heart.rotation.set(t * 0.4, t * 0.6, 0);
    const pulse = 0.5 + 0.5 * Math.sin(t * (B.broken ? 6 : 2.6));
    heartMat.emissiveIntensity = 1.1 + pulse * (B.broken ? 1.2 : 0.6);
    heartGlow.material.opacity = 0.45 + pulse * 0.35;
    const f = B.flash > 0 ? 0.25 : 0;
    ironMat.emissive.setRGB(f, f, f);
    plateMat.emissive.setRGB(f, f, f);
    for (let i = 0; i < lanterns.length; i++) lanterns[i].rotation.set(Math.sin(t * 1.3 + i) * 0.18, 0, Math.cos(t * 1.1 + i) * 0.18);
    const A = B.act && B.act.type === 'pull' ? B.act : null;
    const k = A ? clamp(A.t / A.warm, 0, 1) * (A.t > A.warm + A.dur ? clamp(1 - (A.t - A.warm - A.dur) / 0.3, 0, 1) : 1) : 0;
    pull.visible = k > 0.01;
    pullMat.uniforms.uK.value = k * (A && A.t > A.warm ? 1 : 0.5);
    pullMat.uniforms.uTime.value = t;
    // (it leans in while it draws)
    inner.rotation.x = -0.12 * k;
    if (B.broken) {
      if (brokeAt < 0) brokeAt = B.t;
      flyAway(armour, B.t - brokeAt);
    }
  };
  return { group, inner, update, armoured: true };
}

// ---------------------------------------------------------------------------
// A ship of the Remnant fleet: a long ribbed hull with a high prow, a broken mast and ragged sails of
// light. Drawn all in ghost-light (it is a ghost); the fleet crosses the sky over the arena, and
// answers the Navigator's call.
export function ghostShipGeo() {
  const parts = [
    part(G.cyl(0.55, 0.2, 5.2, 8), glow(GHOST, 0.55), [0, 0, 0], [Math.PI / 2, 0, 0], [1, 0.62, 1]), // the hull
    part(G.cone(0.3, 1.4, 6), glow(GHOST, 0.6), [0, 0.15, 3.2], [Math.PI / 2, 0, 0], [1, 0.7, 1]), // the prow
    part(G.box(0.1, 0.9, 0.1), glow(GHOST, 0.6), [0, 0.75, 3.6]), // the prow's horn
    part(G.cyl(0.05, 0.06, 2.6, 5), glow(GHOST, 0.7), [0, 1.4, 0.6]), // the mast
    part(G.cyl(0.05, 0.06, 1.6, 5), glow(GHOST, 0.7), [0, 1.0, -1.4], [0.3, 0, 0]), // the broken mast
  ];
  for (let i = 0; i < 6; i++) parts.push(part(G.torus(0.5, 0.04, 3, 10, Math.PI), glow(VIOLET, 0.8), [0, 0, -2 + i * 0.8], [0, 0, Math.PI])); // the ribs
  // ragged sails: thin plates of light
  parts.push(part(G.box(1.8, 1.4, 0.03), glow(VIOLET, 0.9), [0, 1.7, 0.6]));
  parts.push(part(G.box(1.2, 0.8, 0.03), glow(VIOLET, 0.8), [0.1, 1.1, -1.35], [0.3, 0, 0.1]));
  parts.push(part(G.sphere(0.12, 6, 5), glow(GHOST, 2.4), [0, 0.6, 3.9])); // the prow lantern
  return mergeParts(parts);
}

// the Navigator's call (his ultimate): the ships of the Remnant fleet sweep in low over the arena,
// one after another, raking a line of foes with ghost-fire, each leaving a wake of light
export function makeFleetFx(scene, n = 5) {
  // (the fleet's ships are brighter than the faint ones crossing the sky: they must read in a fight)
  const geo = ghostShipGeo();
  const cAttr = geo.attributes.color;
  for (let i = 0; i < cAttr.count; i++) cAttr.setXYZ(i, Math.min(2.4, cAttr.getX(i) * 2.2), Math.min(2.4, cAttr.getY(i) * 2.2), Math.min(2.4, cAttr.getZ(i) * 2.2));
  const wakeGeo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2).translate(0, 0, -0.5);
  const ships = [];
  for (let i = 0; i < n; i++) {
    const mat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false });
    const wakeMat = new THREE.MeshBasicMaterial({ color: glow(VIOLET, 1.2), transparent: true, opacity: 0.4, blending: THREE.AdditiveBlending, depthWrite: false });
    const g = new THREE.Group();
    const ship = new THREE.Mesh(geo, mat);
    ship.scale.setScalar(1.6);
    const wake = new THREE.Mesh(wakeGeo, wakeMat);
    g.add(ship);
    g.visible = false;
    scene.add(g, wake);
    wake.visible = false;
    ships.push({ g, ship, mat, wake, wakeMat });
  }
  return {
    // runs: [{x0, z0, ang, len, t, dur}]: where each ship sets out, its heading, how far it flies,
    // how long it has flown and takes
    update(runs, t) {
      for (let i = 0; i < n; i++) {
        const R = runs[i], S = ships[i];
        const on = !!R && R.t >= 0 && R.t <= R.dur + 0.6;
        S.g.visible = S.wake.visible = on;
        if (!on) continue;
        const k = clamp(R.t / R.dur, 0, 1), fx = Math.sin(R.ang), fz = Math.cos(R.ang);
        const d = k * R.len, x = R.x0 + fx * d, z = R.z0 + fz * d;
        // it dives in, skims the ground, and climbs away
        const y = 2.2 + Math.pow(Math.abs(k - 0.5) * 2, 2) * 7;
        S.g.position.set(x, y, z);
        S.g.rotation.set((k - 0.5) * 0.5, R.ang, Math.sin(t * 3 + i) * 0.08);
        S.mat.opacity = 0.85 * (k < 1 ? clamp(k * 6, 0, 1) : clamp(1 - (R.t - R.dur) / 0.6, 0, 1));
        S.wake.position.set(x, 0.08, z);
        S.wake.rotation.y = R.ang;
        S.wake.scale.set(3.4, 1, Math.max(0.01, d));
        S.wakeMat.opacity = 0.32 * (k < 1 ? 1 : clamp(1 - (R.t - R.dur) / 0.6, 0, 1));
      }
    },
  };
}

// the Navigator's Wayfinder: shards of Maldek turning round him (each breaks to stop one hit)
export function makeWayShards(scene, max = 3) {
  const mat = new THREE.MeshStandardMaterial({ color: 0x8a80a6, emissive: VIOLET, emissiveIntensity: 0.9, roughness: 0.35, metalness: 0.2, flatShading: true });
  const geo = G.oct(0.2).scale(0.6, 1.5, 0.6);
  const list = [];
  for (let i = 0; i < max; i++) {
    const m = new THREE.Mesh(geo, mat);
    m.visible = false;
    scene.add(m);
    list.push(m);
  }
  return {
    update(n, x, z, t) {
      for (let i = 0; i < max; i++) {
        const m = list[i];
        m.visible = i < n;
        if (!m.visible) continue;
        const a = t * 1.8 + (i / max) * TAU;
        m.position.set(x + Math.cos(a) * 1.25, 1.2 + Math.sin(t * 2.2 + i) * 0.15, z + Math.sin(a) * 1.25);
        m.rotation.set(0, -a, 0.35);
      }
    },
  };
}

// ---------------------------------------------------------------------------
// The arena: a broken shard of Maldek. Fractured slate with cracks of violet light, the stumps of
// its columns, the wrecks of the Remnant's ships, clusters of shard-crystal and the memory stones of
// the dead. Past the wall the rock falls away into the dark; shards of the world drift round it, the
// core fragment of the dead world glows far off below, the ghost fleet crosses the sky, and ash of
// ghost-light falls round the hero.
function brokenColumn() {
  const r = rand(0.9, 1.2), h = rand(1.6, 3.6);
  const parts = [
    part(G.box(r * 2.2, 0.35, r * 2.2), ROCK2, [0, 0.17, 0]),
    part(G.cyl(r * 0.8, r * 0.9, h, 10), ROCK3, [0, 0.35 + h / 2, 0]),
    part(G.cyl(r * 0.84, r * 0.8, 0.5, 10, 1), ROCK3, [rand(-0.2, 0.2), 0.35 + h + 0.1, rand(-0.2, 0.2)], [rand(-0.25, 0.25), 0, rand(-0.25, 0.25)]),
  ];
  // the fallen drum beside it
  const a = rand(0, TAU);
  parts.push(part(G.cyl(r * 0.78, r * 0.78, 1.4, 10), ROCK3, [Math.cos(a) * r * 2.2, r * 0.7, Math.sin(a) * r * 2.2], [Math.PI / 2, a, 0]));
  return { geo: mergeParts(parts), glow: mergeParts([part(G.torus(r * 0.86, 0.05, 3, 20), glow(VIOLET, 1.6), [0, 0.35 + h * 0.6, 0], [Math.PI / 2, 0, 0])]), r: r * 2 };
}
function wreckHull() {
  const L = rand(5, 7);
  const parts = [part(G.cyl(1.1, 0.5, L, 9, 1), RM.iron, [0, 0.4, 0], [Math.PI / 2 + 0.15, 0, 0.35], [1, 0.7, 1])];
  for (let i = 0; i < 5; i++) parts.push(part(G.torus(1.05, 0.08, 4, 12, Math.PI), RM.pewter, [0, 0.6, -L / 2 + 0.8 + i * (L - 1.6) / 4], [0, 0, Math.PI + 0.35]));
  parts.push(part(G.cyl(0.08, 0.1, 3.2, 5), RM.pewter, [0.5, 1.8, 0.5], [0.4, 0, 0.6])); // the snapped mast
  const glows = [];
  for (let i = 0; i < 4; i++) glows.push(part(G.sphere(0.12, 6, 5), glow(GHOST, 2), [0.85, 0.7, -L / 2 + 1 + i * 1.3]));
  return { geo: mergeParts(parts), glow: mergeParts(glows), r: L * 0.45 };
}
function crystalCluster() {
  const parts = [], glows = [];
  const n = 4 + Math.floor(rand(0, 3));
  for (let i = 0; i < n; i++) {
    const a = rand(0, TAU), d = rand(0, 0.7), h = rand(1, 2.6);
    parts.push(part(G.oct(0.4).scale(0.6, h, 0.6), 0x6b5a8e, [Math.cos(a) * d, h * 0.3, Math.sin(a) * d], [rand(-0.4, 0.4), rand(0, TAU), rand(-0.4, 0.4)]));
    if (i < 2) glows.push(part(G.oct(0.16).scale(0.6, 2, 0.6), glow(VIOLET, 2.2), [Math.cos(a) * d, h * 0.62, Math.sin(a) * d]));
  }
  parts.push(part(G.ico(1.0, 0), ROCK2, [0, -0.3, 0], [0, 0, 0], [1.2, 0.5, 1.2]));
  return { geo: mergeParts(parts), glow: mergeParts(glows), r: 1.3 };
}
function memoryStone() {
  const h = rand(1.4, 2.2);
  const parts = [
    part(G.box(0.9, h, 0.32), ROCK3, [0, h / 2, 0], [0, 0, rand(-0.12, 0.12)]),
    part(G.box(1.2, 0.2, 0.6), ROCK2, [0, 0.1, 0]),
  ];
  // the names of the dead: rows of small lit marks
  const glows = [];
  for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) glows.push(part(G.box(0.16, 0.05, 0.02), glow(GHOST, 1.6), [-0.24 + c * 0.24, h * 0.75 - r * 0.2, 0.17]));
  return { geo: mergeParts(parts), glow: mergeParts(glows), r: 0.8 };
}

// a drifting rock of the shattered world
function rockGeo(s) {
  const g = G.ico(s, 1);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const k = 0.75 + Math.abs(Math.sin(p.getX(i) * 3.1 + p.getY(i) * 2.3) * Math.cos(p.getZ(i) * 2.7)) * 0.5;
    p.setXYZ(i, p.getX(i) * k, p.getY(i) * k * 0.8, p.getZ(i) * k);
  }
  g.computeVertexNormals();
  return g;
}

export function decorShardbelt(scene, R, obs, avoid, { freeSpot, placeProp }) {
  const anim = [];
  const solid = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, flatShading: true });
  const gmat = new THREE.MeshBasicMaterial({ vertexColors: true });
  const kinds = [wreckHull, wreckHull, brokenColumn, brokenColumn, brokenColumn, brokenColumn, crystalCluster, crystalCluster, crystalCluster, crystalCluster, memoryStone, memoryStone, memoryStone, memoryStone, memoryStone];
  for (const make of kinds) {
    const p = make();
    const spot = freeSpot(R, obs, avoid, 9, p.r);
    if (spot) placeProp(scene, obs, p.geo, p.glow, solid, gmat, spot[0], spot[1], rand(0, TAU), p.r);
  }

  // cracks of violet light in the rock: short, jagged, branching, thinning toward their ends, and
  // pulsing slowly (dim: they must not read as roads or attack lines)
  const cracks = [];
  const crack = (x, z, h, n, w) => {
    for (let k = 0; k < n; k++) {
      const L = rand(0.5, 1.2), nx = x + Math.sin(h) * L, nz = z + Math.cos(h) * L;
      if (Math.hypot(nx, nz) > R - 1.5 || obs.some((o) => Math.hypot(o.x - nx, o.z - nz) < o.r)) return;
      const ww = w * (1 - (k / n) * 0.7);
      cracks.push(part(G.box(ww, 0.02, L + ww), glow(VIOLET, 1), [(x + nx) / 2, 0.03, (z + nz) / 2], [0, h, 0]));
      if (k > 1 && Math.random() < 0.2) crack(nx, nz, h + (Math.random() < 0.5 ? 1 : -1) * rand(0.6, 1.1), Math.ceil((n - k) / 2), ww * 0.7);
      x = nx;
      z = nz;
      h += rand(-1.0, 1.0);
    }
  };
  for (let i = 0; i < 22; i++) {
    const a = rand(0, TAU), r = rand(4, R - 5);
    crack(Math.cos(a) * r, Math.sin(a) * r, rand(0, TAU), 5 + Math.floor(rand(0, 5)), 0.09);
  }
  const crackMat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.4, blending: THREE.AdditiveBlending, depthWrite: false });
  if (cracks.length) scene.add(new THREE.Mesh(mergeParts(cracks), crackMat));
  anim.push((dt, t) => (crackMat.opacity = 0.32 + Math.sin(t * 0.9) * 0.12));

  // the core fragment of the dead world: a great broken sphere far off below, its heart still burning
  const coreG = new THREE.Group();
  const coreRock = new THREE.Mesh(rockGeo(34), new THREE.MeshStandardMaterial({ color: 0x2a2236, roughness: 0.9, flatShading: true, fog: false, emissive: 0x1a0c2a }));
  coreG.add(coreRock);
  const coreFire = new THREE.Sprite(new THREE.SpriteMaterial({ map: softDot(), color: new THREE.Color(CORE).multiplyScalar(1.6), transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  coreFire.scale.setScalar(70);
  coreFire.position.set(-10, 14, 30);
  coreG.add(coreFire);
  const coreHaze = new THREE.Sprite(new THREE.SpriteMaterial({ map: softDot(), color: new THREE.Color(0x6a3aa8), transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  coreHaze.scale.setScalar(230);
  coreG.add(coreHaze);
  // the seams of fire over its broken face
  const seamMat = new THREE.MeshBasicMaterial({ color: glow(CORE, 1.6), fog: false });
  for (let i = 0; i < 5; i++) {
    const s = new THREE.Mesh(G.torus(rand(22, 33), 0.5, 3, 40, rand(0.8, 1.6)), seamMat);
    s.rotation.set(rand(0, TAU), rand(0, TAU), rand(0, TAU));
    coreG.add(s);
  }
  coreG.position.set(48, -30, -175);
  scene.add(coreG);
  anim.push((dt, t) => {
    coreRock.rotation.y = t * 0.01;
    coreFire.material.opacity = 0.75 + Math.sin(t * 0.7) * 0.1;
  });

  // shards of the world drifting round the edge, tumbling slowly
  // (in a group of their own: the arena makes every mesh set straight in the scene cast shadows, and
  // these are far off)
  const rockMat = new THREE.MeshStandardMaterial({ color: ROCK, roughness: 0.9, flatShading: true });
  const rockG = new THREE.Group();
  scene.add(rockG);
  const rocks = [];
  for (let i = 0; i < 26; i++) {
    const s = rand(1.2, i < 6 ? 7 : 3.6), m = new THREE.Mesh(rockGeo(s), rockMat);
    const a = (i / 26) * TAU + rand(-0.1, 0.1), d = rand(R + 14, R + 70);
    m.position.set(Math.cos(a) * d, rand(-14, 12), Math.sin(a) * d);
    rockG.add(m);
    rocks.push({ m, a, d, y: m.position.y, spin: [rand(-0.2, 0.2), rand(-0.2, 0.2)], ph: rand(0, TAU), orbit: rand(0.004, 0.012) });
  }
  anim.push((dt, t) => {
    for (const r of rocks) {
      const a = r.a + t * r.orbit;
      r.m.position.set(Math.cos(a) * r.d, r.y + Math.sin(t * 0.3 + r.ph) * 0.9, Math.sin(a) * r.d);
      r.m.rotation.x += r.spin[0] * dt;
      r.m.rotation.z += r.spin[1] * dt;
    }
  });

  // the ghost fleet: faint ships crossing the sky far above, slowly, in line
  const shipGeo = ghostShipGeo();
  const shipMat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.28, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
  const fleet = [];
  for (let i = 0; i < 4; i++) {
    const m = new THREE.Mesh(shipGeo, shipMat);
    m.scale.setScalar(2.6 - i * 0.3);
    scene.add(m);
    fleet.push({ m, off: i * 26, y: 34 + i * 4, z: -60 - i * 14 });
    // (each ship's prow lantern: the ghost fleet's strike, strike.js; it follows the ship)
    const k = 2.6 - i * 0.3;
    markTop(0, 34 + i * 4, -60 - i * 14, 6, m, [3.9 * k, 0.6 * k, 0]);
  }
  anim.push((dt, t) => {
    for (const f of fleet) {
      const x = (((t * 3.2 + f.off) % 260) + 260) % 260 - 130;
      f.m.position.set(x, f.y + Math.sin(t * 0.4 + f.off) * 0.8, f.z);
      f.m.rotation.set(0, Math.PI / 2, Math.sin(t * 0.5 + f.off) * 0.05);
    }
    shipMat.opacity = 0.22 + Math.sin(t * 0.8) * 0.06;
  });

  // ash of ghost-light, falling slowly round the hero
  const N = 150, pos = new Float32Array(N * 3), seed = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    pos.set([rand(-24, 24), rand(0, 9), rand(-24, 24)], i * 3);
    seed[i] = rand(0.15, 0.45);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const ash = new THREE.Points(geo, new THREE.PointsMaterial({ color: glow(GHOST, 1.1), size: 0.1, transparent: true, opacity: 0.6, depthWrite: false, blending: THREE.AdditiveBlending }));
  ash.frustumCulled = false;
  scene.add(ash);
  anim.push((dt, t, px = 0, pz = 0) => {
    const P = geo.attributes.position;
    for (let i = 0; i < N; i++) {
      let y = P.getY(i) - seed[i] * dt;
      if (y < 0) y += 9;
      P.setY(i, y);
      P.setX(i, P.getX(i) + Math.sin(t * 0.6 + i) * 0.004);
    }
    P.needsUpdate = true;
    ash.position.set(px, 0, pz);
  });
  return (dt, t, px, pz) => anim.forEach((f) => f(dt, t, px, pz));
}

// the rock's fine detail: fractured slate, layered, with fine dark cracks
export function shardGround(n, m, x, y, S) {
  const crack = Math.abs(n - 0.5) < 0.008 ? -0.24 : 0;
  const crack2 = Math.abs(m - 0.5) < 0.004 ? -0.12 : 0;
  const strata = Math.sin(((y + n * 60) / S) * Math.PI * 2 * 10) * 0.035;
  return 0.86 + (m - 0.5) * 0.2 + (n - 0.5) * 0.14 + crack + crack2 + strata;
}
