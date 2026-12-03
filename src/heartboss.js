// The Shroud of Sol: the last boss, the shadow wrapped round the dome's own heart inside the black sun. Every war in the dome
// left its shadow, and Sol drank them all: the heart is black glass veined with crimson (the
// shadow's colour, never gold), caged in plates of obsidian, ringed by a corona, and seven motes of
// light (one for each star) still circle it. It beats. At half health the cage breaks away and the
// heart beats in the open, its veins and the first white cracks of the light inside burning hotter.
// Built from primitives like everything else; the boss interface is { group, inner, update, armoured }.
import * as THREE from 'three';
import { glow, TAU, rand } from './util.js';
import { outline, flyAway, piece, pbr } from './ships.js';

const SHADOW = 0xff2a48, LIGHT = 0xfff2d0;

// the heart's two-stroke beat (lub-dub), 0..1, about once a second; faster once it is hurt
export function heartBeat(t, rate = 1) {
  const p = (t * rate) % 1.1;
  const k = (x, w) => Math.max(0, 1 - Math.abs(x) / w);
  return Math.max(k(p - 0.08, 0.09), 0.7 * k(p - 0.3, 0.09));
}

export function makeSolHeart() {
  const group = new THREE.Group();
  const inner = new THREE.Group();
  group.add(inner);
  const glass = pbr({ color: 0x07030a, roughness: 0.12, metalness: 0.6 });
  const obsidian = pbr({ color: 0x140a18, roughness: 0.35, metalness: 0.5 });
  const veinMat = new THREE.MeshStandardMaterial({ color: SHADOW, emissive: SHADOW, emissiveIntensity: 1.8, roughness: 0.4 });
  const crackMat = new THREE.MeshBasicMaterial({ color: glow(LIGHT, 1.6), transparent: true, opacity: 0 });
  const add = (parent, geo, mat, pos = [0, 0, 0], ink = 0) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(...pos);
    parent.add(m);
    if (ink) outline(m, ink);
    return m;
  };
  // the heart: a sphere of black glass that beats
  const heart = new THREE.Group();
  inner.add(heart);
  add(heart, new THREE.SphereGeometry(1.7, 32, 20), glass, [0, 0, 0], 0.05);
  // its veins: thin crimson rings at every angle, like the seams of a cracked stone
  const veins = new THREE.Group();
  heart.add(veins);
  const veinGeo = new THREE.TorusGeometry(1.72, 0.035, 5, 48, TAU * 0.42);
  for (let i = 0; i < 9; i++) {
    const v = add(veins, veinGeo, veinMat);
    v.rotation.set(rand(0, TAU), rand(0, TAU), rand(0, TAU));
  }
  // the light inside: white cracks, hidden until the cage falls
  const cracks = new THREE.Group();
  heart.add(cracks);
  const crackGeo = new THREE.TorusGeometry(1.73, 0.05, 4, 40, TAU * 0.22);
  for (let i = 0; i < 6; i++) {
    const c = add(cracks, crackGeo, crackMat);
    c.rotation.set(rand(0, TAU), rand(0, TAU), rand(0, TAU));
  }
  // a crimson glow round it, breathing with the beat
  const halo = new THREE.Mesh(
    new THREE.SphereGeometry(2.25, 24, 16),
    new THREE.MeshBasicMaterial({ color: glow(SHADOW, 1.1), transparent: true, opacity: 0.14, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.BackSide }),
  );
  heart.add(halo);
  // the corona: a flat ring of fire round the heart, tilted, turning
  const corona = new THREE.Mesh(
    new THREE.RingGeometry(2.6, 3.4, 64),
    new THREE.MeshBasicMaterial({ color: glow(SHADOW, 1.3), transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }),
  );
  corona.rotation.x = Math.PI / 2 - 0.35;
  inner.add(corona);
  const rim = add(inner, new THREE.TorusGeometry(3.45, 0.06, 6, 72), veinMat);
  rim.rotation.x = Math.PI / 2 - 0.35;
  // the cage: eight obsidian plates round the heart (the armour)
  const cage = [];
  const plateGeo = new THREE.SphereGeometry(2.05, 10, 6, 0, TAU / 8 * 0.82, 0.35, 2.4);
  for (let i = 0; i < 8; i++) {
    // (each plate's turn is baked into its shape: flyAway sets the rotation when the cage breaks)
    cage.push(add(inner, plateGeo.clone().rotateY((i / 8) * TAU), obsidian, [0, 0, 0], 0.04));
  }
  // seven motes of light, one for each star, still circling it
  const motes = new THREE.Group();
  inner.add(motes);
  const moteMat = new THREE.MeshBasicMaterial({ color: glow(LIGHT, 2.2) });
  const moteGeo = new THREE.OctahedronGeometry(0.2, 0);
  const moteList = Array.from({ length: 7 }, (_, i) => {
    const m = add(motes, moteGeo, moteMat);
    m.userData.a = (i / 7) * TAU;
    return m;
  });
  const armour = cage.map((p, i) => {
    const a = (i / 8) * TAU + 0.2;
    return piece(p, [Math.sin(a) * 5, 3 + (i % 3), Math.cos(a) * 5], [rand(-1, 1), rand(-1, 1), rand(-1, 1)]);
  });
  let brokeAt = -1;
  const update = (B, t) => {
    const hurt = B.hp < B.max * 0.5;
    const beat = heartBeat(B.t, hurt ? 1.35 : 1);
    heart.scale.setScalar(1 + beat * 0.09);
    halo.material.opacity = 0.1 + beat * 0.22;
    veinMat.emissiveIntensity = 1.4 + beat * 2.2 + (B.broken ? 0.8 : 0);
    const f = B.flash > 0 ? 0.18 : 0;
    glass.emissive.setRGB(f, f * 0.5, f * 0.6);
    veins.rotation.y = t * 0.12;
    corona.rotation.z = t * 0.4;
    corona.material.opacity = 0.38 + beat * 0.3;
    inner.rotation.z = Math.sin(B.t * 0.7) * 0.05;
    for (const m of moteList) {
      const a = m.userData.a + t * 0.6;
      m.position.set(Math.cos(a) * 4.1, Math.sin(a * 2) * 0.5, Math.sin(a) * 4.1);
      m.rotation.y = t * 2;
    }
    // past half health the light inside shows through
    crackMat.opacity = hurt ? Math.min(1, 0.35 + (1 - B.hp / (B.max * 0.5)) * 0.65) * (0.7 + beat * 0.3) : 0;
    if (B.broken) {
      if (brokeAt < 0) brokeAt = B.t;
      flyAway(armour, B.t - brokeAt);
    }
  };
  return { group, inner, update, armoured: true };
}
