// The world map: floating worlds under a great glass dome.
// A small light-ship flies the routes between worlds; the camera chases it.
import * as THREE from 'three';
import { WORLDS, MISSIONS, FACTIONS, LIBERATED_BY, SKIES, COSMOS, stageOpen } from './data.js';
import { GateRun, GATE } from './gate.js';

const LAND_REWARD = 120; // crystals for the first landing in each dome
import { makeLightShip, makeTrafficHull } from './ships.js';
import { shipLook } from './shiplook.js';
import { InnerMap, warmScene } from './innermap.js';
import { makeLightPath, makeLightPathBatch } from './lightpath.js';
import { WorldMap, earthMapCanvas, earthSky, lemXZ, earthSiteXZ, MAP_HALF } from './worldmap.js';
import { makeSourceOrb } from './sourceorb.js';
import { crystalPoint, crystalCluster, crystalMaterial } from './crystal.js';
import { SolHeart, heartbeat } from './solheart.js';
import { SourceRealm } from './source.js';
import { SunCore } from './suncore.js';

import { OUTER, outerInfo } from './outer.js';
import { TAU, clamp, damp, lerp, rand, glow, fbm, disposeTree, angleLerp, part, mergeParts, wheelFactor, fmtNum, softDot, bakeStatic } from './util.js';

// Fly out: the glide out of the universe (its time, s, and the zoom it reaches)
const FLY_T = 3.2, FLY_TO = 22;

// the journey's stages as they stood on 2026-12-02, before World VII (see journey())
const JOURNEY_1 = ['E1', 'E2', 'E3', 'M1', 'M2', 'M3', 'L1', 'L2', 'L3', 'V1', 'V2', 'V3', 'B1', 'B2', 'B3', 'O1', 'O2', 'O3'];

const ROUTES = [
  ['earth', 'mars'], ['earth', 'maldek'], ['earth', 'pleiades'], ['mars', 'saturn'],
  ['mars', 'draco'], ['earth', 'venus'], ['saturn', 'orion'], ['maldek', 'sirius'], ['pleiades', 'lyra'],
  ['pleiades', 'sirius'], ['saturn', 'draco'], ['sirius', 'nibiru'], ['orion', 'nibiru'], ['venus', 'pleiades'],
  ['draco', 'orion'], ['maldek', 'pleiades'], ['nibiru', 'arcturus'], ['orion', 'arcturus'], ['pleiades', 'antares'], ['venus', 'antares'],
];

// terrain colours per world: water, shore, land, high ground, peaks, sea level
// the islands' land, kept for the visit (terrainDisc): the map is built afresh after every battle
const LAND_KEEP = new Map();
// the Moon's face (Earth's lands, reversed): one picture for the visit. A new one was drawn and sent to the graphics
// card with every map, and never freed (a shader's uniform), one more each time a battle ended
let moonOrbFace = null;
const moonOrbTexture = () => moonOrbFace || (moonOrbFace = new THREE.CanvasTexture(earthMapCanvas(512, true)));
const PAL = {
  earth: [0x1f6fc4, 0xe6d49a, 0x4fae4f, 0x3d7d3a, 0xf2f4f6, 0.5],
  mars: [0x7a2a14, 0xb5532c, 0xd0703a, 0x9a4426, 0xe9b48a, 0.32],
  moon: [0x5d6270, 0x8a8f9c, 0xa7acb8, 0xc8ccd6, 0xe9ecf2, 0.36],
  saturn: [0xa78a5a, 0xc9a46a, 0xe0c48a, 0xf0dcab, 0xfff2d0, 0.34],
  maldek: [0x3b3550, 0x4b4560, 0x5b5570, 0x6b6580, 0x8a84a0, 0.3],
  venus: [0xc9973a, 0xe0b85a, 0xf0d58a, 0xfff0c0, 0xffffff, 0.42],
  pleiades: [0x3c62d8, 0xbfd2ff, 0x8fb0ff, 0xd6e2ff, 0xffffff, 0.46],
  sirius: [0x2a8fd0, 0xd6f4ff, 0x7fd6ff, 0xbfeaff, 0xffffff, 0.5],
  orion: [0x283c9a, 0x6a7dd8, 0x5b6fd0, 0x9aa9f0, 0xe0e6ff, 0.45],
  draco: [0x1e4a50, 0xc8ddd2, 0x7fa890, 0xa8c8b8, 0x7affd8, 0.42], // (frost on the scales, a cold sea: World XI)
  lyra: [0x5a3fb0, 0xd9cbff, 0xa58bff, 0xc9b6ff, 0xffffff, 0.46],
  arcturus: [0x1a6a66, 0xf0e0c8, 0xe8c49a, 0xd8a476, 0xfff0e0, 0.44], // (healing pools among warm temple stone: World XIII)
  antares: [0x8a2a10, 0xb8a89c, 0x8a7a70, 0x5a4a44, 0xffd0a0, 0.4], // (seas of slag fire among ash and basalt: World XIV)
  nibiru: [0x3a0d0d, 0x6a1e1e, 0xa8452f, 0x5a1a14, 0xff7a3a, 0.36],
  // the hollow realm under the sea
  crystal: [0x2a6a8a, 0x9ff0ff, 0x6fd0e8, 0xbff6ff, 0xffffff, 0.4],
  giants: [0x4a3a2a, 0x8a7458, 0xa08a6a, 0x7a6650, 0xd8c8a8, 0.32],
  telepaths: [0x3a2a6a, 0x8a6ac0, 0x9a7ad8, 0x6a4aa8, 0xe0d0ff, 0.42],
  keepers: [0x12301a, 0x2e5a2a, 0x3f7a3a, 0x2a4a28, 0x8fd07a, 0.38],
  raptors: [0x3a1a10, 0x6a3a20, 0x8a4a2a, 0x5a2a18, 0xd08a5a, 0.3],
};

// ---------------------------------------------------------------------------
// Star gates: every world builds its own, in its civilisation's style.
// All rings are centred 1.62 above the base, about 1.3 in radius.
// ---------------------------------------------------------------------------
const GATE_STYLES = {
  earth: { ring: 'stone', metal: 0x2b2f3d, trim: 0xd9ac55, node: 0x6fe7ff, sw: [0x3388ff, 0xdff2ff], base: 'steps', stone: 0x6d6478, open: true },
  mars: { ring: 'tri', metal: 0x6a2a18, trim: 0xe08a52, node: 0xff8a3a, sw: [0xff5a2a, 0xffe0b0], base: 'pyramid', stone: 0x8a3a22 },
  moon: { ring: 'stone', metal: 0x8d939e, trim: 0xe9ecf2, node: 0xffffff, sw: [0x9fb0d0, 0xffffff], base: 'craters', stone: 0x6d727c },
  saturn: { ring: 'gyro', metal: 0x8a6a3a, trim: 0xf0d9a8, node: 0xffd27a, sw: [0xffb84d, 0xfff2d0], base: 'hex', stone: 0x7a6448 },
  maldek: { ring: 'broken', metal: 0x3b3550, trim: 0x8a7bff, node: 0xb59bff, sw: [0x7a4dff, 0xe0d0ff], base: 'rocks', stone: 0x4b4560 },
  venus: { ring: 'petal', metal: 0xc9973a, trim: 0xfff0c0, node: 0xffe7a0, sw: [0xffc44d, 0xfff8e0], base: 'clouds', stone: 0xf2ead8 },
  pleiades: { ring: 'crystal', metal: 0x3c62d8, trim: 0xbfd2ff, node: 0x9fc4ff, sw: [0x4d7dff, 0xe6f0ff], base: 'stars', stone: 0x5a6aa8 },
  sirius: { ring: 'twin', metal: 0xc6d8e8, trim: 0x7fd6ff, node: 0x7fd6ff, sw: [0x6fd8ff, 0xffffff], base: 'steps', stone: 0x8aa0b8 },
  // (royal blue, not the Moon's silver-blue)
  orion: { ring: 'arch', metal: 0x2a3270, trim: 0x9aa9f0, node: 0x5c8cff, sw: [0x4d5dff, 0xd8dcff], base: 'steps', stone: 0x3e4680 },
  draco: { ring: 'spiked', metal: 0x1f2a1f, trim: 0x4f9a46, node: 0x6dff7a, sw: [0x2aff5a, 0xd0ffd8], base: 'spikes', stone: 0x2a3a2a, open: true },
  arcturus: { ring: 'petal', metal: 0xc89058, trim: 0xfff0d8, node: 0x8affd8, sw: [0xffa860, 0xfff0e0], base: 'steps', stone: 0xc8b090 },
  antares: { ring: 'arch', metal: 0x4a403c, trim: 0xc8804a, node: 0xff6a3a, sw: [0xff5a2a, 0xffe0c8], base: 'rocks', stone: 0x5a4c46 },
  lyra: { ring: 'lyre', metal: 0x5a3fb0, trim: 0xd9cbff, node: 0xd9cbff, sw: [0x9a6aff, 0xf0e8ff], base: 'steps', stone: 0x5a4a80 },
  nibiru: { ring: 'jagged', metal: 0x2a0a0a, trim: 0xa8452f, node: 0xff4a2a, sw: [0xff2a1a, 0xffc0a0], base: 'rocks', stone: 0x3a1a14, open: true },
};

function swirlMaterial(a, b) {
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    uniforms: { uTime: { value: 0 }, uA: { value: new THREE.Color(a) }, uB: { value: new THREE.Color(b) } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `uniform float uTime; uniform vec3 uA; uniform vec3 uB; varying vec2 vUv;
      void main(){
        vec2 p = vUv - 0.5; float r = length(p) * 2.0; float a = atan(p.y, p.x);
        float s = sin(a * 3.0 + r * 14.0 - uTime * 6.0) * 0.5 + 0.5;
        float ripple = sin(r * 30.0 - uTime * 8.0) * 0.5 + 0.5;
        vec3 c = mix(uA, uB, s * 0.6 + ripple * 0.3);
        gl_FragColor = vec4(c * 1.6, (1.0 - smoothstep(0.7, 1.05, r)) * (0.55 + s * 0.35));
      }`,
  });
}

function buildGate(st, runeTex) {
  const g = new THREE.Group();
  const top = new THREE.Group();
  top.position.y = 1.62;
  g.add(top);
  const metal = new THREE.MeshStandardMaterial({ color: st.metal, roughness: 0.35, metalness: 0.75 });
  // (the trim has the metal's finish, a touch brighter in place of its faint glow, so the two merge
  // into one draw call: see the bake at the end)
  const trim = new THREE.MeshStandardMaterial({ color: new THREE.Color(st.trim).multiplyScalar(1.08), roughness: 0.35, metalness: 0.75 });
  const stone = new THREE.MeshStandardMaterial({ color: st.stone, roughness: 0.9, flatShading: true });
  const nodeMat = new THREE.MeshBasicMaterial({ color: glow(st.node, 0.5) });
  const spin = [];
  const add = (geo, mat, x = 0, y = 0, z = 0, parent = top) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    parent.add(m);
    return m;
  };
  const nodes = (n, r, phase = Math.PI / 2, s = 1, parent = top) => {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU + phase;
      const m = add(new THREE.OctahedronGeometry(0.13 * s, 0), nodeMat, Math.cos(a) * r, Math.sin(a) * r, 0, parent);
      m.rotation.z = a;
      m.scale.set(1, 1.8, 1);
    }
  };
  const triFrame = (R, thick, mat) => {
    const pts = [0, 1, 2].map((i) => {
      const a = Math.PI / 2 + (i / 3) * TAU;
      return new THREE.Vector2(Math.cos(a) * R, Math.sin(a) * R);
    });
    for (let i = 0; i < 3; i++) {
      const p = pts[i], q = pts[(i + 1) % 3];
      const len = p.distanceTo(q);
      const m = add(new THREE.BoxGeometry(len + thick, thick, 0.34), mat, (p.x + q.x) / 2, (p.y + q.y) / 2, 0);
      m.rotation.z = Math.atan2(q.y - p.y, q.x - p.x);
    }
    return pts;
  };
  let horizonGeo = new THREE.CircleGeometry(1.08, 48);

  switch (st.ring) {
    case 'stone': {
      add(new THREE.TorusGeometry(1.32, 0.2, 12, 64), metal);
      for (const z of [-0.17, 0.17]) add(new THREE.TorusGeometry(1.32, 0.05, 6, 64), trim, 0, 0, z);
      add(new THREE.TorusGeometry(1.08, 0.05, 6, 64), trim);
      const runes = add(new THREE.RingGeometry(1.1, 1.5, 64), new THREE.MeshBasicMaterial({ map: runeTex, transparent: true, color: glow(st.trim, 1.2), side: THREE.DoubleSide, depthWrite: false }));
      spin.push({ o: runes, axis: 'z', rate: 0.08, boost: 3 });
      nodes(6, 1.55);
      break;
    }
    case 'tri': {
      triFrame(1.75, 0.3, metal);
      triFrame(1.45, 0.07, trim);
      nodes(3, 1.95, Math.PI / 2, 1.4);
      horizonGeo = new THREE.CircleGeometry(1.35, 3).rotateZ(Math.PI / 2);
      break;
    }
    case 'gyro': {
      add(new THREE.TorusGeometry(1.15, 0.14, 10, 56), metal);
      add(new THREE.TorusGeometry(1.15, 0.04, 6, 56), trim, 0, 0, 0.13);
      const outer = add(new THREE.TorusGeometry(1.6, 0.06, 6, 64), trim);
      const outer2 = add(new THREE.TorusGeometry(1.75, 0.04, 6, 64), trim);
      spin.push({ o: outer, axis: 'y', rate: 0.4, boost: 2.5 }, { o: outer2, axis: 'x', rate: 0.3, boost: 2 });
      nodes(4, 1.32);
      horizonGeo = new THREE.CircleGeometry(1.0, 48);
      break;
    }
    case 'broken': {
      for (let i = 0; i < 4; i++) {
        const arc = add(new THREE.TorusGeometry(1.32, 0.2, 10, 16, TAU / 4 - 0.35), metal);
        arc.rotation.z = (i / 4) * TAU + 0.17;
      }
      const chunks = new THREE.Group();
      top.add(chunks);
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * TAU + 0.5;
        add(new THREE.DodecahedronGeometry(rand(0.1, 0.2), 0), stone, Math.cos(a) * 1.7, Math.sin(a) * 1.7, rand(-0.3, 0.3), chunks);
      }
      spin.push({ o: chunks, axis: 'z', rate: 0.25, boost: 1.5 });
      nodes(3, 1.32, 0.9);
      break;
    }
    case 'petal': {
      add(new THREE.TorusGeometry(1.3, 0.17, 10, 64), metal);
      const petals = new THREE.Group();
      top.add(petals);
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * TAU;
        const c = add(new THREE.ConeGeometry(0.16, 0.6, 4), trim, Math.cos(a) * 1.62, Math.sin(a) * 1.62, 0, petals);
        c.rotation.z = a - Math.PI / 2;
      }
      spin.push({ o: petals, axis: 'z', rate: 0.05, boost: 1.2 });
      nodes(6, 1.12, Math.PI / 2, 0.8);
      break;
    }
    case 'crystal': {
      const ring = new THREE.Group();
      top.add(ring);
      // a crown of crystal points round a ring of light
      const cm = crystalMaterial(st.trim, 1.3);
      for (let i = 0; i < 20; i++) {
        const a = (i / 20) * TAU, big = i % 2 === 0;
        const c = add(crystalPoint(big ? 0.78 : 0.48, big ? 0.12 : 0.085, i + 2), cm, Math.cos(a) * 1.2, Math.sin(a) * 1.2, 0, ring);
        c.rotation.z = a - Math.PI / 2;
      }
      add(new THREE.TorusGeometry(1.14, 0.035, 8, 96), new THREE.MeshBasicMaterial({ color: glow(st.node, 2.4) }), 0, 0, 0, ring);
      add(new THREE.TorusGeometry(1.24, 0.06, 8, 96), new THREE.MeshStandardMaterial({ color: st.metal, roughness: 0.3, metalness: 0.8 }), 0, 0, 0, ring);
      spin.push({ o: ring, axis: 'z', rate: 0.15, boost: 2 });
      const stars = new THREE.Group();
      top.add(stars);
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * TAU;
        add(new THREE.SphereGeometry(0.07, 8, 6), nodeMat, Math.cos(a) * 1.9, Math.sin(a) * 1.9, 0.2, stars);
      }
      spin.push({ o: stars, axis: 'z', rate: -0.2, boost: 1 });
      break;
    }
    case 'twin': {
      const a1 = add(new THREE.TorusGeometry(1.38, 0.12, 10, 64), metal);
      const a2 = add(new THREE.TorusGeometry(1.12, 0.08, 10, 64), trim);
      for (let i = 0; i < 8; i++) add(new THREE.BoxGeometry(0.06, 0.24, 0.06), trim, Math.cos((i / 8) * TAU) * 1.38, Math.sin((i / 8) * TAU) * 1.38, 0.1, a1);
      spin.push({ o: a1, axis: 'z', rate: 0.2, boost: 2.5 }, { o: a2, axis: 'z', rate: -0.3, boost: -3 });
      nodes(4, 1.6, Math.PI / 4);
      horizonGeo = new THREE.CircleGeometry(1.02, 48);
      break;
    }
    case 'arch': {
      for (const sx of [-1.05, 1.05]) add(new THREE.BoxGeometry(0.32, 2.9, 0.4), metal, sx, -0.15, 0);
      add(new THREE.BoxGeometry(2.7, 0.34, 0.45), metal, 0, 1.4, 0);
      add(new THREE.BoxGeometry(2.3, 0.06, 0.48), trim, 0, 1.18, 0);
      // the three lights of the belt
      for (let i = -1; i <= 1; i++) add(new THREE.SphereGeometry(0.12, 10, 8), nodeMat, i * 0.55, 1.75 + i * 0.12, 0);
      horizonGeo = new THREE.PlaneGeometry(1.78, 2.5);
      break;
    }
    case 'spiked': {
      triFrame(1.7, 0.32, metal);
      for (let i = 0; i < 9; i++) {
        const a = Math.PI / 2 + (i / 9) * TAU;
        const s = add(new THREE.ConeGeometry(0.1, 0.6, 4), trim, Math.cos(a) * 1.55, Math.sin(a) * 1.55, 0);
        s.rotation.z = a - Math.PI / 2;
      }
      nodes(3, 1.15, -Math.PI / 2, 1.2);
      horizonGeo = new THREE.CircleGeometry(1.3, 3).rotateZ(Math.PI / 2);
      break;
    }
    case 'lyre': {
      for (const sx of [-1, 1]) {
        const arm = add(new THREE.TorusGeometry(1.1, 0.13, 8, 32, Math.PI * 0.85), metal, sx * 0.25, -0.2, 0);
        arm.rotation.z = sx > 0 ? -Math.PI * 0.35 : Math.PI * 0.5 + Math.PI * 0.35 - Math.PI * 0.85 + Math.PI;
      }
      add(new THREE.BoxGeometry(2.3, 0.18, 0.3), trim, 0, 1.25, 0);
      add(new THREE.BoxGeometry(1.2, 0.2, 0.3), metal, 0, -1.25, 0);
      for (let i = -2; i <= 2; i++) add(new THREE.BoxGeometry(0.025, 2.4, 0.025), nodeMat, i * 0.3, 0, 0.05);
      horizonGeo = new THREE.CircleGeometry(1.0, 40).scale(1, 1.2, 1);
      break;
    }
    case 'jagged': {
      add(new THREE.TorusGeometry(1.3, 0.18, 8, 40), metal);
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * TAU;
        const out = i % 2 === 0;
        const s = add(new THREE.ConeGeometry(0.1, out ? 0.55 : 0.32, 4), trim, Math.cos(a) * (out ? 1.62 : 1.05), Math.sin(a) * (out ? 1.62 : 1.05), 0);
        s.rotation.z = a + (out ? -Math.PI / 2 : Math.PI / 2);
      }
      const shards = new THREE.Group();
      top.add(shards);
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * TAU;
        add(new THREE.OctahedronGeometry(0.12, 0), nodeMat, Math.cos(a) * 2.0, Math.sin(a) * 2.0, 0.2, shards);
      }
      spin.push({ o: shards, axis: 'z', rate: 0.5, boost: 2 });
      break;
    }
  }

  // bases
  switch (st.base) {
    case 'pyramid':
      add(new THREE.CylinderGeometry(0.75, 1.5, 0.6, 4), stone, 0, 0.3, 0, g).rotation.y = Math.PI / 4;
      break;
    case 'craters':
      add(new THREE.CylinderGeometry(1.3, 1.5, 0.3, 12), stone, 0, 0.15, 0, g);
      for (let i = 0; i < 4; i++) add(new THREE.DodecahedronGeometry(0.3, 0), stone, Math.cos(i * 1.7) * 1.1, 0.35, Math.sin(i * 1.7) * 0.5, g);
      break;
    case 'hex':
      add(new THREE.CylinderGeometry(1.45, 1.55, 0.3, 6), stone, 0, 0.15, 0, g);
      add(new THREE.CylinderGeometry(1.05, 1.15, 0.22, 6), trim, 0, 0.41, 0, g);
      break;
    case 'rocks':
      for (let i = 0; i < 5; i++) add(new THREE.DodecahedronGeometry(rand(0.35, 0.55), 0), stone, rand(-1.1, 1.1), 0.25, rand(-0.4, 0.4), g);
      break;
    case 'clouds': {
      const cm = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, transparent: true, opacity: 0.92 });
      for (let i = 0; i < 6; i++) add(new THREE.IcosahedronGeometry(rand(0.35, 0.55), 1), cm, -1.2 + i * 0.48, 0.3, rand(-0.3, 0.3), g).scale.y = 0.6;
      break;
    }
    case 'stars': {
      add(new THREE.CylinderGeometry(1.2, 1.4, 0.25, 7), stone, 0, 0.13, 0, g);
      add(new THREE.CylinderGeometry(0.9, 1.0, 0.12, 7), trim, 0, 0.32, 0, g);
      // crystal clusters grow from the plinth
      const bm = crystalMaterial(st.trim, 1.1);
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * TAU + 0.4;
        const c = add(crystalCluster(i + 5, 5, 0.55), bm, Math.cos(a) * 1.05, 0.22, Math.sin(a) * 1.05, g);
        c.rotation.y = a;
      }
      break;
    }
    case 'spikes':
      add(new THREE.CylinderGeometry(1.2, 1.5, 0.35, 8), stone, 0, 0.17, 0, g);
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * TAU;
        add(new THREE.ConeGeometry(0.12, 0.7, 4), trim, Math.cos(a) * 1.25, 0.6, Math.sin(a) * 0.6, g);
      }
      break;
    default:
      add(new THREE.BoxGeometry(2.4, 0.22, 1.0), stone, 0, 0.11, 0, g);
      add(new THREE.BoxGeometry(1.7, 0.2, 0.75), stone, 0, 0.32, 0, g);
      for (const sx of [-1.05, 1.05]) add(new THREE.BoxGeometry(0.32, 0.55, 0.32), stone, sx, 0.49, 0, g);
  }

  const swirl = swirlMaterial(st.sw[0], st.sw[1]);
  const horizon = add(horizonGeo, swirl);
  horizon.visible = false;
  const flare = add(horizonGeo.clone(), new THREE.MeshBasicMaterial({ color: glow(st.sw[1], 2.5), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
  flare.visible = false; // (shown only while it flares: see the gates' update)
  // Its still pieces are drawn as one per material: a gate was 6 to 40 draw calls, the map has twelve,
  // and phones choke on draw calls (the gates were a fifth of the map's). The parts that turn keep
  // turning, their own pieces merged inside them; the lights keep their one material (nodeMat), which
  // brightens as the gate dials.
  for (const s of spin) bakeStatic(s.o, [], [nodeMat]);
  bakeStatic(top, [horizon, flare, ...spin.map((s) => s.o)], [nodeMat]);
  bakeStatic(g, [], [nodeMat]);
  return { g, top, spin, horizon, swirl, flare, nodeMat, nodeColor: st.node };
}

// seal glyph shown over sealed worlds
// a soft round glow (for the Moon's light)
let glowTex = null;
function softGlowTexture() {
  if (glowTex) return glowTex;
  const S = 128, cv = document.createElement('canvas');
  cv.width = cv.height = S;
  const x = cv.getContext('2d'), gr = x.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
  gr.addColorStop(0, 'rgba(255,255,255,0.9)');
  gr.addColorStop(0.25, 'rgba(255,255,255,0.35)');
  gr.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = gr;
  x.fillRect(0, 0, S, S);
  glowTex = new THREE.CanvasTexture(cv);
  return glowTex;
}

// Each world's land is lit by its own sun and moon: full day under the sun, a silver glow under
// the moon, dusk everywhere else. U holds the two lights' places (world space) for this world.
function lumPatch(mat, U) {
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = 'varying vec3 vLumW;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n  vLumW = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = 'uniform vec3 uSuns[3]; uniform float uSunK[3]; uniform vec3 uSunC[3]; uniform vec3 uMoons[3]; uniform float uMoonK[3]; uniform vec3 uMoonC[3]; uniform float uSunR; uniform float uMoonR; uniform float uNight; varying vec3 vLumW;\n' + sh.fragmentShader.replace('#include <opaque_fragment>', `
      float lSun = 0.0, lMoon = 0.0;
      vec3 lumAdd = vec3(0.0);
      for (int i = 0; i < 3; i++) {
        float dS = distance(vLumW.xz, uSuns[i].xz);
        float ls = (1.0 - smoothstep(uSunR * 0.25, uSunR, dS)) * uSunK[i];
        float core = (1.0 - smoothstep(0.0, uSunR * 0.4, dS)) * uSunK[i];
        lSun = max(lSun, ls);
        lumAdd += uSunC[i] * (ls * 0.42 + core * 0.3);
        float lm = (1.0 - smoothstep(uMoonR * 0.2, uMoonR, distance(vLumW.xz, uMoons[i].xz))) * uMoonK[i];
        lMoon = max(lMoon, lm);
        lumAdd += uMoonC[i] * lm * 0.32;
      }
      outgoingLight *= mix(uNight, 1.0, clamp(max(lSun, lMoon * 0.75), 0.0, 1.0));
      outgoingLight += diffuseColor.rgb * lumAdd;
      #include <opaque_fragment>`);
  };
  mat.customProgramCacheKey = () => 'lum';
  mat.needsUpdate = true;
}

// a soft veil of cloud for a world seen from above (white, with alpha), painted once
let cloudTex = null;
function cloudTexture() {
  if (cloudTex) return cloudTex;
  const S = 256, cv = document.createElement('canvas');
  cv.width = cv.height = S;
  const x = cv.getContext('2d'), img = x.createImageData(S, S);
  for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) {
    const u = i / S - 0.5, v = j / S - 0.5, r = Math.hypot(u, v) * 2;
    const n = fbm(u * 5 + 3, v * 5 - 1, 5) * 0.75 + fbm(u * 13 - 2, v * 13 + 4, 3) * 0.25;
    const a = clamp((n - 0.5) / 0.2, 0, 1) * (1 - clamp((r - 0.82) / 0.16, 0, 1));
    const k = (j * S + i) * 4;
    img.data[k] = img.data[k + 1] = img.data[k + 2] = 255;
    img.data[k + 3] = Math.round(a * 235);
  }
  x.putImageData(img, 0, 0);
  cloudTex = new THREE.CanvasTexture(cv);
  return cloudTex;
}

// a sun's corona: long and short rays round a soft core (white; tinted by the sprite)
let raysTex = null;
function sunRaysTexture() {
  if (raysTex) return raysTex;
  const S = 256, c = S / 2, cv = document.createElement('canvas');
  cv.width = cv.height = S;
  const x = cv.getContext('2d');
  x.translate(c, c);
  for (let i = 0; i < 16; i++) {
    const long = i % 2 === 0, L = c * (long ? 0.98 : 0.6), w = c * (long ? 0.075 : 0.05);
    const g = x.createLinearGradient(0, 0, L, 0);
    g.addColorStop(0, 'rgba(255,255,255,0.95)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g;
    x.beginPath();
    x.moveTo(0, -w);
    x.lineTo(L, 0);
    x.lineTo(0, w);
    x.fill();
    x.rotate(TAU / 16);
  }
  const core = x.createRadialGradient(0, 0, 0, 0, 0, c * 0.34);
  core.addColorStop(0, 'rgba(255,255,255,1)');
  core.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = core;
  x.fillRect(-c, -c, S, S);
  raysTex = new THREE.CanvasTexture(cv);
  return raysTex;
}

// a moon's face: a silver crescent with craters, the rest of the disc dim in earthshine
let moonFaceTex = null;
function moonFaceTexture() {
  if (moonFaceTex) return moonFaceTex;
  const S = 128, c = S / 2, R = S * 0.44;
  const cv = document.createElement('canvas');
  cv.width = cv.height = S;
  const x = cv.getContext('2d');
  x.fillStyle = 'rgba(46, 58, 92, 0.9)';
  x.beginPath();
  x.arc(c, c, R, 0, TAU);
  x.fill();
  const lit = document.createElement('canvas');
  lit.width = lit.height = S;
  const l = lit.getContext('2d');
  const g = l.createRadialGradient(c - R * 0.35, c - R * 0.3, R * 0.1, c, c, R);
  g.addColorStop(0, '#ffffff');
  g.addColorStop(1, '#aebfe4');
  l.fillStyle = g;
  l.beginPath();
  l.arc(c, c, R, 0, TAU);
  l.fill();
  for (let i = 0; i < 10; i++) {
    const a = i * 2.4, rr = R * (0.15 + (i % 4) * 0.2), cr = R * (0.06 + (i % 3) * 0.04);
    l.fillStyle = 'rgba(112, 128, 168, 0.5)';
    l.beginPath();
    l.arc(c + Math.cos(a) * rr, c + Math.sin(a) * rr, cr, 0, TAU);
    l.fill();
  }
  l.globalCompositeOperation = 'destination-out';
  l.beginPath();
  l.arc(c + R * 0.6, c - R * 0.1, R * 1.0, 0, TAU);
  l.fill();
  x.drawImage(lit, 0, 0);
  x.strokeStyle = 'rgba(200, 220, 255, 0.55)';
  x.lineWidth = 1.5;
  x.beginPath();
  x.arc(c, c, R, 0, TAU);
  x.stroke();
  moonFaceTex = new THREE.CanvasTexture(cv);
  moonFaceTex.colorSpace = THREE.SRGBColorSpace;
  return moonFaceTex;
}

function sealTexture() {
  const S = 256, c = S / 2;
  const cv = document.createElement('canvas');
  cv.width = cv.height = S;
  const ctx = cv.getContext('2d');
  ctx.translate(c, c);
  ctx.strokeStyle = '#fff';
  ctx.shadowColor = '#fff';
  ctx.shadowBlur = 10;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(0, 0, 100, 0, Math.PI * 2);
  ctx.stroke();
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, 86, 0, Math.PI * 2);
  ctx.stroke();
  ctx.lineWidth = 5;
  ctx.beginPath();
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 - Math.PI / 2;
    const b = ((i + 1) / 3) * Math.PI * 2 - Math.PI / 2;
    ctx.moveTo(Math.cos(a) * 70, Math.sin(a) * 70);
    ctx.lineTo(Math.cos(b) * 70, Math.sin(b) * 70);
  }
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 8, 18, 0, Math.PI * 2);
  ctx.moveTo(0, -60);
  ctx.lineTo(0, -10);
  ctx.stroke();
  for (let i = 0; i < 12; i++) {
    ctx.save();
    ctx.rotate((i / 12) * Math.PI * 2);
    ctx.fillStyle = '#fff';
    ctx.fillRect(-3, -112, 6, 12);
    ctx.restore();
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// ring of original runes for the star gates, painted once
function runeTexture() {
  const S = 256, c = S / 2;
  const cv = document.createElement('canvas');
  cv.width = cv.height = S;
  const ctx = cv.getContext('2d');
  ctx.translate(c, c);
  ctx.fillStyle = 'rgba(40,30,18,0.85)';
  ctx.beginPath();
  ctx.arc(0, 0, 127, 0, Math.PI * 2);
  ctx.arc(0, 0, 95, 0, Math.PI * 2, true);
  ctx.fill();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 28; i++) {
    ctx.save();
    ctx.rotate((i / 28) * Math.PI * 2);
    ctx.translate(0, -111);
    ctx.beginPath();
    for (let k = 0; k < 3; k++) {
      const x1 = (rnd() - 0.5) * 10, y1 = (rnd() - 0.5) * 12, x2 = (rnd() - 0.5) * 10, y2 = (rnd() - 0.5) * 12;
      ctx.moveTo(x1, y1);
      if (rnd() < 0.3) ctx.arc(x1, y1, 3, 0, Math.PI * (0.5 + rnd()));
      else ctx.lineTo(x2, y2);
    }
    ctx.stroke();
    ctx.restore();
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

const NOISE_GLSL = `
  float h3(vec3 p){ p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
  float n3(vec3 x){ vec3 i = floor(x); vec3 f = fract(x); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(mix(h3(i), h3(i + vec3(1,0,0)), f.x), mix(h3(i + vec3(0,1,0)), h3(i + vec3(1,1,0)), f.x), f.y),
               mix(mix(h3(i + vec3(0,0,1)), h3(i + vec3(1,0,1)), f.x), mix(h3(i + vec3(0,1,1)), h3(i + vec3(1,1,1)), f.x), f.y), f.z); }
  float fb(vec3 p){ float s = 0.0, a = 0.5; for (int i = 0; i < 4; i++){ s += a * n3(p); p *= 2.03; a *= 0.5; } return s; }
`;

// ---------------------------------------------------------------------------
// Sol, the black sun at the core of every globe: an eclipsed disc with a
// living corona. It is also a stargate: ships dive into it to cross the void.
// ---------------------------------------------------------------------------
let _coronaTex = null;
function coronaTexture() {
  if (_coronaTex) return _coronaTex;
  const S = 256, c = document.createElement('canvas');
  c.width = c.height = S;
  const x = c.getContext('2d');
  const h = S / 2;
  const g = x.createRadialGradient(h, h, 0, h, h, h);
  g.addColorStop(0, 'rgba(255,255,255,0)');
  g.addColorStop(0.375, 'rgba(255,255,255,0)');
  g.addColorStop(0.395, 'rgba(255,255,255,1)');
  g.addColorStop(0.43, 'rgba(255,255,255,0.45)');
  g.addColorStop(0.62, 'rgba(255,255,255,0.1)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g;
  x.fillRect(0, 0, S, S);
  x.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 56; i++) {
    const a = Math.random() * TAU, r0 = S * 0.2, len = S * (0.28 + Math.random() * 0.2);
    const ax = h + Math.cos(a) * r0, ay = h + Math.sin(a) * r0, bx = h + Math.cos(a) * len, by = h + Math.sin(a) * len;
    const lg = x.createLinearGradient(ax, ay, bx, by);
    lg.addColorStop(0, 'rgba(255,255,255,0.32)');
    lg.addColorStop(1, 'rgba(255,255,255,0)');
    x.strokeStyle = lg;
    x.lineWidth = 1 + Math.random() * 2.5;
    x.beginPath();
    x.moveTo(ax, ay);
    x.lineTo(bx, by);
    x.stroke();
  }
  _coronaTex = new THREE.CanvasTexture(c);
  return _coronaTex;
}

function makeSol(rs, colA, colB) {
  const g = new THREE.Group();
  // the glass in front of it leaves a clear window (see underGlass), so the disc stays truly black
  const core = new THREE.Mesh(new THREE.SphereGeometry(rs, 32, 20), new THREE.MeshBasicMaterial({ color: 0x000000, fog: false }));
  g.add(core);
  const spr = (col, k, size) => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: coronaTexture(), color: glow(col, k), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
    s.scale.setScalar(size);
    g.add(s);
    return s;
  };
  // the wide violet corona and the bright amber rim of the eclipse
  const wide = spr(colA, 0.9, rs * 7.5);
  const rim = spr(colB, 1.5, rs * 5.1);
  return {
    g, core, wide, rim, rs,
    update(t, pulse = 0) {
      wide.material.rotation = t * 0.05;
      rim.material.rotation = -t * 0.08;
      const b = 1 + Math.sin(t * 1.3) * 0.04 + pulse * 0.5;
      wide.scale.setScalar(rs * 7.5 * b);
      rim.scale.setScalar(rs * 5.1 * (1 + pulse * 0.25));
    },
  };
}

// light flowing along a tube (bridges, the rift, the inner road)
function flowMaterial(col, a) {
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
    uniforms: { uTime: { value: 0 }, uC: { value: new THREE.Color(col) }, uA: { value: a } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `uniform float uTime; uniform vec3 uC; uniform float uA; varying vec2 vUv;
      void main(){
        float flow = smoothstep(0.6, 1.0, sin(vUv.x * 60.0 + uTime * 6.0));
        float crackle = smoothstep(0.85, 1.0, sin(vUv.x * 230.0 - uTime * 20.0 + sin(vUv.x * 40.0) * 3.0));
        float ends = smoothstep(0.0, 0.03, vUv.x) * (1.0 - smoothstep(0.97, 1.0, vUv.x));
        gl_FragColor = vec4(uC * (1.4 + flow * 2.0), (0.25 + flow * 0.6 + crackle * 0.5) * ends * uA);
      }`,
  });
}

// the rift's wormhole: a tube of glass, bands of fire streaming along it toward Nibiru, its rim bright
// where it is seen edge-on (len: the tube's length, so the bands keep their spacing)
function wormholeMaterial(len) {
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, side: THREE.DoubleSide,
    uniforms: { uTime: { value: 0 }, uLen: { value: len }, uCore: { value: 0 } },
    vertexShader: 'varying vec2 vUv; varying float vF; varying float vD; void main(){ vUv = uv; vec4 wp = modelMatrix * vec4(position,1.0); vec3 n = normalize(mat3(modelMatrix) * normal); vec3 v = normalize(cameraPosition - wp.xyz); vF = 1.0 - abs(dot(n, v)); vD = distance(cameraPosition, wp.xyz); gl_Position = projectionMatrix * viewMatrix * wp; }',
    fragmentShader: `uniform float uTime; uniform float uLen; uniform float uCore; varying vec2 vUv; varying float vF; varying float vD;
      void main(){
        float s = vUv.x * uLen, sw = vUv.y * 6.2831853;
        float st = fract(s * 0.12 - uTime * 0.7 + sin(sw * 3.0 + s * 0.05) * 0.06);
        float band = smoothstep(0.0, 0.08, st) * (1.0 - smoothstep(0.08, 0.55, st));
        float rim = pow(max(vF, 0.0), 2.2); // (never below zero: an anti-aliased edge sample can be, and that drew black)
        vec3 c = mix(vec3(1.0, 0.18, 0.08), vec3(1.0, 0.62, 0.25), band);
        // (about half as bright as it was: seen along its length its layers added up to a white glare
        // that hid Saturn and Orion)
        // from far out (past the view of every dome) its glow fades to a thread: a tube a few pixels
        // wide kept its full glow there, and the bloom made it a bright smear across our universe
        float far = mix(1.0, 0.22, smoothstep(300.0, 1200.0, vD));
        // the white-hot thread down its middle, flickering (uCore, set each frame): drawn here where
        // the tube faces the eye, not as a tube of its own (one draw fewer)
        float core = uCore * pow(clamp(1.0 - vF, 0.0, 1.0), 40.0);
        gl_FragColor = vec4((c * (0.5 + band * 1.2 + rim * 0.6) + vec3(1.0, 0.88, 0.75) * core * 1.4) * far, (0.04 + band * 0.3 + rim * 0.3 + core * 0.6) * far);
      }`,
  });
}

// A sealed world's shell: still the violet of a sealed world, turned toward the world's own hue
// (Sirius bluer, Pleiades periwinkle, Lyra lavender, Saturn rose), so the sealed worlds no longer melt
// into one purple cluster. The turn stays between blue-violet and magenta: never the cyan of an open
// world or the amber of the next chapter. Brightness stays the sealed violet's.
function sealedTint(own) {
  const S = THREE.SRGBColorSpace, v = new THREE.Color(0x9a7bff), a = {}, b = {};
  v.getHSL(a, S);
  new THREE.Color(own).getHSL(b, S);
  let d = b.h - a.h;
  if (d > 0.5) d -= 1;
  if (d < -0.5) d += 1;
  return v.setHSL((a.h + clamp(d * 0.55, -0.08, 0.12) + 1) % 1, a.s, a.l, S);
}

// Doors in a world's shell, where the roads of light pass through it: up to eight round holes (uHoles:
// a world direction from the shell's middle and the cosine of the hole's half-angle; w 0 for none). Any
// shell material can take them: its shaders are patched before they first compile.
function holeShell(mat) {
  mat.uniforms.uHoles = { value: Array.from({ length: 8 }, () => new THREE.Vector4(0, 0, 0, 0)) };
  const vs = mat.vertexShader.replace('void main(){', 'varying vec3 vHN; void main(){ vHN = normalize(mat3(modelMatrix) * normal);');
  // (the holes fill the list from its start, so the test stops at the first empty one: a shell with
  // three doors pays for three)
  const fs = mat.fragmentShader.replace('void main(){', 'uniform vec4 uHoles[8]; varying vec3 vHN; void main(){ vec3 hn = normalize(vHN); for (int i = 0; i < 8; i++) { if (uHoles[i].w <= 0.0) break; if (dot(hn, uHoles[i].xyz) > uHoles[i].w) discard; }');
  if (vs === mat.vertexShader || fs === mat.fragmentShader) console.warn('holeShell: no main() to patch');
  mat.vertexShader = vs;
  mat.fragmentShader = fs;
  return mat;
}

// A far dome's door, where a road of light comes in through its glass: each dome its own kind (iron
// with spikes for the war-forges, a crystal collar, a golden hexagon, a wreath of vines, a shell ring
// with bubbles). Facing +z, about 5 across; pulse: the parts that breathe.
function farDoor(kind, col) {
  const g = new THREE.Group(), pulse = [];
  const lit = (k) => new THREE.MeshBasicMaterial({ color: glow(col, k) });
  if (kind === 'iron') {
    const iron = new THREE.MeshStandardMaterial({ color: 0x2a1e22, roughness: 0.4, metalness: 0.75, emissive: 0x100608 });
    g.add(new THREE.Mesh(new THREE.TorusGeometry(2.6, 0.4, 6, 32), iron));
    g.add(new THREE.Mesh(new THREE.TorusGeometry(2.2, 0.1, 4, 32), new THREE.MeshBasicMaterial({ color: glow(0xff4a2a, 2.8) })));
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU, long = i % 2 === 0, d = 3.0 + (long ? 1.1 : 0.65);
      const sp = new THREE.Mesh(new THREE.ConeGeometry(0.28, long ? 2.2 : 1.3, 5), new THREE.MeshStandardMaterial({ color: 0x3a1614, roughness: 0.5, metalness: 0.5, emissive: new THREE.Color(0xff3a1a).multiplyScalar(long ? 0.4 : 0.2) }));
      sp.position.set(Math.cos(a) * d, Math.sin(a) * d, 0);
      sp.rotation.z = a - Math.PI / 2;
      g.add(sp);
    }
  } else if (kind === 'crystal') {
    g.add(new THREE.Mesh(new THREE.TorusGeometry(2.35, 0.1, 4, 32), lit(2.8)));
    const cm = new THREE.MeshStandardMaterial({ color: 0xc9b2ff, roughness: 0.15, metalness: 0.1, emissive: new THREE.Color(col).multiplyScalar(0.7), transparent: true, opacity: 0.9 });
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * TAU, L = 1.2 + (i % 3) * 0.6;
      const s = new THREE.Mesh(new THREE.OctahedronGeometry(0.4, 0), cm);
      s.scale.set(0.6, L * 1.6, 0.6);
      s.position.set(Math.cos(a) * (2.7 + L * 0.5), Math.sin(a) * (2.7 + L * 0.5), 0.1);
      s.rotation.z = a - Math.PI / 2;
      g.add(s);
    }
  } else if (kind === 'hex') {
    const hex = new THREE.Mesh(new THREE.TorusGeometry(2.7, 0.28, 4, 6), new THREE.MeshStandardMaterial({ color: 0x6a4a10, roughness: 0.3, metalness: 0.9, emissive: 0x3a2400 }));
    hex.rotation.z = Math.PI / 6;
    g.add(hex);
    const inner = new THREE.Mesh(new THREE.TorusGeometry(2.3, 0.08, 4, 6), lit(2.8));
    inner.rotation.z = Math.PI / 6;
    g.add(inner);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU;
      const c = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.1, 4, 6), lit(2.2));
      c.position.set(Math.cos(a) * 3.9, Math.sin(a) * 3.9, 0);
      c.rotation.z = Math.PI / 6;
      g.add(c);
      pulse.push(c);
    }
  } else if (kind === 'vine') {
    g.add(new THREE.Mesh(new THREE.TorusGeometry(2.6, 0.26, 6, 32), new THREE.MeshStandardMaterial({ color: 0x3a2a14, roughness: 0.9, emissive: 0x0a1a06 })));
    g.add(new THREE.Mesh(new THREE.TorusKnotGeometry(2.6, 0.08, 96, 4, 1, 9), new THREE.MeshStandardMaterial({ color: 0x2e7a3a, roughness: 0.7, emissive: 0x0c3a14 })));
    const leaf = new THREE.MeshStandardMaterial({ color: 0x4ad06a, roughness: 0.6, emissive: 0x1a5a24, side: THREE.DoubleSide });
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * TAU;
      const lf = new THREE.Mesh(new THREE.SphereGeometry(0.45, 6, 4), leaf);
      lf.scale.set(1, 0.4, 0.12);
      lf.position.set(Math.cos(a) * 3.2, Math.sin(a) * 3.2, 0.1);
      lf.rotation.z = a + 0.6;
      g.add(lf);
      if (i % 3 === 0) {
        const s = new THREE.Mesh(new THREE.SphereGeometry(0.16, 6, 4), lit(2.6));
        s.position.set(Math.cos(a + 0.17) * 3.7, Math.sin(a + 0.17) * 3.7, 0.15);
        g.add(s);
        pulse.push(s);
      }
    }
  } else {
    g.add(new THREE.Mesh(new THREE.TorusGeometry(2.6, 0.32, 6, 32), new THREE.MeshStandardMaterial({ color: 0xd8eef8, roughness: 0.35, metalness: 0.2, emissive: 0x18384a })));
    g.add(new THREE.Mesh(new THREE.TorusGeometry(2.2, 0.08, 4, 32), lit(2.6)));
    const bm = new THREE.MeshStandardMaterial({ color: 0xbfeaff, roughness: 0.1, metalness: 0.3, emissive: 0x2a6a8a, transparent: true, opacity: 0.85 });
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * TAU, s = 0.18 + (i % 4) * 0.08, d = 3.2 + (i % 2) * 0.4;
      const b = new THREE.Mesh(new THREE.SphereGeometry(s, 7, 5), bm);
      b.position.set(Math.cos(a) * d, Math.sin(a) * d, 0.15);
      g.add(b);
    }
    const rip = new THREE.Mesh(new THREE.TorusGeometry(3.9, 0.05, 4, 48), lit(1.8));
    g.add(rip);
    pulse.push(rip);
  }
  return { g, pulse };
}

// the lower half of a globe: darker glass, warmed from inside by Sol
function underGlass(col, solPos, solR) {
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false,
    uniforms: { uC: { value: new THREE.Color(col) }, uTime: { value: 0 }, uSol: { value: solPos.clone() }, uSolR: { value: solR } },
    vertexShader: `varying vec3 vN; varying vec3 vV; varying vec3 vP; varying vec3 vW;
      void main(){ vec4 wp = modelMatrix * vec4(position,1.0); vW = wp.xyz; vP = position; vN = normalize(mat3(modelMatrix) * normal); vV = normalize(cameraPosition - wp.xyz); gl_Position = projectionMatrix * viewMatrix * wp; }`,
    fragmentShader: `uniform vec3 uC; uniform float uTime; uniform vec3 uSol; uniform float uSolR; varying vec3 vN; varying vec3 vV; varying vec3 vP; varying vec3 vW;
      void main(){
        // leave a clear window where the glass lies in front of Sol, so the black sun stays black
        vec3 dir = normalize(vW - cameraPosition);
        vec3 oc = uSol - cameraPosition;
        float along = dot(oc, dir);
        float perp = length(oc - dir * along);
        float window = (along > 0.0 && length(vW - cameraPosition) < along) ? smoothstep(uSolR * 0.95, uSolR * 1.25, perp) : 1.0;
        float f = pow(max(0.0, 1.0 - abs(dot(vN, vV))), 2.4);
        vec3 p = normalize(vP);
        float lon = atan(p.z, p.x), lat = asin(clamp(p.y, -1.0, 1.0));
        float g = smoothstep(0.996, 1.0, abs(cos(lon * 12.0))) + smoothstep(0.995, 1.0, abs(cos(lat * 7.0)));
        float deep = (1.0 - smoothstep(-0.95, -0.1, p.y));
        vec3 c = mix(uC, vec3(1.0, 0.55, 0.25), deep * 0.55);
        float a = (f * 0.2 + g * 0.035 + deep * 0.025) * window;
        gl_FragColor = vec4(c * (0.7 + f * 1.3), a);
      }`,
  });
}

// Nibiru's shell: black glass tinted over the world, broken all over by cracks of molten light, dark
// storm bands rolling through, pulses racing out from its rift (a jagged crack of light), and a slow
// heartbeat (Sol's beat quickens it). The same uniforms as every shell (time, flash, beat). (The user
// chose the cracks and the wormhole rift over a lattice of hexagons and a red ribbon.) Its door: a
// round opening facing the gate (uHole, a world direction; uHoleC the cosine of its half-angle, 2 for
// none), a red glow round its edge, where the iron door sits (the user chose it over a burned breach
// and an iris)
function nibiruShell(uniforms) {
  if (!uniforms.uHole) uniforms.uHole = { value: new THREE.Vector3(0, -1, 0) };
  if (!uniforms.uHoleC) uniforms.uHoleC = { value: 2 };
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.FrontSide, uniforms,
    vertexShader: 'varying vec3 vN; varying vec3 vV; varying vec3 vP; void main(){ vec4 wp = modelMatrix * vec4(position,1.0); vP = position; vN = normalize(mat3(modelMatrix) * normal); vV = normalize(cameraPosition - wp.xyz); gl_Position = projectionMatrix * viewMatrix * wp; }',
    fragmentShader: `uniform float uTime; uniform float uFlash; uniform float uBeat; uniform vec3 uHole; uniform float uHoleC; varying vec3 vN; varying vec3 vV; varying vec3 vP;
      // (hashes with no sine in them, one for all three of a cell's numbers, and storms of three
      // octaves: the shell cost an iPhone about seven times the plain grid's, every pixel it covered,
      // and warmed the phone on the map)
      float h(vec3 p){ p = fract(p * 0.1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
      vec3 h3(vec3 p){ p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.xxy + p.yxx) * p.zyx); }
      float n3(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(mix(h(i), h(i + vec3(1,0,0)), f.x), mix(h(i + vec3(0,1,0)), h(i + vec3(1,1,0)), f.x), f.y),
                   mix(mix(h(i + vec3(0,0,1)), h(i + vec3(1,0,1)), f.x), mix(h(i + vec3(0,1,1)), h(i + vec3(1,1,1)), f.x), f.y), f.z); }
      float fbm(vec3 p){ float v = 0.0, a = 0.5; for (int i = 0; i < 3; i++){ v += a * n3(p); p *= 2.03; a *= 0.5; } return v * 1.14; }
      // the distance to the nearest crack: the edges between the cells of a broken surface (3D, so
      // the cracks run on round the shell without a seam)
      float crackEdge(vec3 x){
        vec3 i = floor(x), f = fract(x);
        float d1 = 8.0, d2 = 8.0;
        for (int z = -1; z <= 1; z++) for (int y = -1; y <= 1; y++) for (int xx = -1; xx <= 1; xx++) {
          vec3 g = vec3(float(xx), float(y), float(z));
          vec3 o = h3(i + g);
          vec3 r = g + o - f;
          float d = dot(r, r);
          if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d;
        }
        return sqrt(d2) - sqrt(d1);
      }
      void main(){
        // the door: no glass inside it, a red-hot ring of light round its edge
        float hd = dot(normalize(vN), uHole);
        if (hd > uHoleC) discard;
        float hr = exp(-pow((uHoleC - hd) * 26.0, 2.0)), hs = exp(-pow((uHoleC - hd) * 7.0, 2.0));
        vec3 p = normalize(vP);
        float f = pow(max(0.0, 1.0 - abs(dot(vN, vV))), 1.6);
        float la = asin(clamp(p.y, -1.0, 1.0)), lo = atan(p.z, p.x);
        // the cracks of molten light, a glow spilling round each
        float e = crackEdge(p * 3.4) * 0.9;
        float w = max(fwidth(e) * 1.4, 0.01);
        float vein = 1.0 - smoothstep(0.0, w, e);
        float spill = (1.0 - smoothstep(0.0, 0.14, e)) * 0.35;
        float pole = 1.0 - smoothstep(0.82, 0.98, abs(p.y));
        // the storms: dark bands rolling through the glass, the red of the deep showing between them
        float storm = fbm(p * 2.6 + vec3(uTime * 0.05, -uTime * 0.03, uTime * 0.04));
        float deep = smoothstep(0.45, 0.8, fbm(p * 5.0 - vec3(0.0, uTime * 0.06, 0.0)));
        // the rift: a jagged crack of light round the shell, red pulses racing out from it along the veins
        float rift = abs(p.y - 0.18 * sin(lo * 3.0 + 1.3) - 0.06 * sin(lo * 11.0) - 0.1);
        float crack = exp(-pow(rift * 34.0, 2.0));
        float wave = smoothstep(0.86, 1.0, sin(rift * 26.0 - uTime * 3.2));
        float beat = 0.75 + 0.25 * pow(0.5 + 0.5 * sin(uTime * 2.4), 6.0) + uBeat * 0.6;
        float sweep = (1.0 - smoothstep(0.0, 0.25, abs(p.y - (1.0 - uFlash * 2.2)))) * uFlash;
        vec3 black = vec3(0.025, 0.004, 0.01);
        vec3 red = vec3(1.0, 0.34, 0.06), hot = vec3(1.0, 0.55, 0.35);
        float lines = (vein + spill) * pole * (0.45 + wave * 1.4) * beat;
        vec3 c = mix(black, red * 0.35, deep * (1.0 - storm) * 0.8) + red * lines * 1.4 + hot * crack * (1.2 + wave) * beat + hot * sweep * 1.5;
        float a = clamp(0.22 + f * 0.55 + storm * 0.12 + lines * 0.5 + crack * 0.7 + sweep * 0.5, 0.0, 0.92);
        c += vec3(1.0, 0.32, 0.1) * (hr * 2.2 + hs * 0.6);
        a = clamp(a + hr * 0.8 + hs * 0.25, 0.0, 0.95);
        gl_FragColor = vec4(c, a);
      }`,
  });
}

// Draco's shell: an energy circuit of venom light. A lattice of triangles (the Draco sign) over dark
// green glass, pulses of light racing along its lines three ways, the crossings flaring gold, and a
// belt of runes turning round its middle. (The user chose it over its scale shell, an armour of
// diamond scales and a serpent of light.)
function dracoShell(uniforms) {
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms,
    vertexShader: 'varying vec3 vN; varying vec3 vV; varying vec3 vP; void main(){ vec4 wp = modelMatrix * vec4(position,1.0); vP = position; vN = normalize(mat3(modelMatrix) * normal); vV = normalize(cameraPosition - wp.xyz); gl_Position = projectionMatrix * viewMatrix * wp; }',
    fragmentShader: `uniform float uTime; uniform float uFlash; uniform float uBeat; varying vec3 vN; varying vec3 vV; varying vec3 vP;
      // a line of the lattice: thin and sharp at any distance
      float ln(float d){ float w = fwidth(d) * 1.2 + 0.008; return 1.0 - smoothstep(0.0, w, abs(fract(d + 0.5) - 0.5)); }
      void main(){
        vec3 p = normalize(vP);
        float f = pow(max(0.0, 1.0 - abs(dot(vN, vV))), 1.5);
        float la = asin(clamp(p.y, -1.0, 1.0)), lo = atan(p.z, p.x);
        // the triangles: three families of lines, at 0, 60 and 120 degrees
        vec2 q = vec2(lo * 7.0 / 3.14159, la * 8.0 / 3.14159);
        float d1 = q.y, d2 = dot(q, vec2(0.866, 0.5)), d3 = dot(q, vec2(-0.866, 0.5));
        float l1 = ln(d1), l2 = ln(d2), l3 = ln(d3);
        float pole = 1.0 - smoothstep(0.84, 0.97, abs(p.y));
        // pulses racing along each family of lines, each line at its own pace
        float k1 = smoothstep(0.9, 1.0, sin(q.x * 1.3 - uTime * 3.0 + floor(d1 + 0.5) * 2.1));
        float k2 = smoothstep(0.9, 1.0, sin(dot(q, vec2(-0.5, 0.866)) * 1.3 + uTime * 2.6 + floor(d2 + 0.5) * 1.7));
        float k3 = smoothstep(0.9, 1.0, sin(dot(q, vec2(0.5, 0.866)) * 1.3 - uTime * 2.8 + floor(d3 + 0.5) * 2.9));
        float lines = max(l1, max(l2, l3)) * pole;
        float pk = (l1 * k1 + l2 * k2 + l3 * k3) * pole;
        // the crossings flare gold, one after another
        float node = l1 * l2 * pole;
        float nid = floor(d1 + 0.5) * 13.0 + floor(d2 + 0.5);
        float fs = 0.5 + 0.5 * sin(uTime * 2.0 + nid * 1.7);
        fs *= fs;
        float flare = node * (0.4 + 0.6 * fs * fs);
        // the belt of runes turning round its middle
        float band = exp(-pow(p.y * 7.0, 2.0));
        float runes = band * step(0.55, fract(lo * 5.0 + uTime * 0.35)) * step(0.35, fract(lo * 23.0)) * (1.0 - smoothstep(0.06, 0.09, abs(p.y)));
        float beat = 0.85 + 0.15 * sin(uTime * 1.6) + uBeat * 0.6;
        vec3 glass = vec3(0.0, 0.025, 0.012) + vec3(0.05, 0.4, 0.2) * f;
        vec3 venom = vec3(0.25, 1.0, 0.45), hot = vec3(0.85, 1.0, 0.75), gold = vec3(1.0, 0.8, 0.3);
        vec3 col = glass + venom * lines * 0.55 * beat + hot * pk * 2.2 + gold * flare * 1.8 + venom * runes * 1.4;
        float sweep = (1.0 - smoothstep(0.0, 0.25, abs(p.y - (1.0 - uFlash * 2.2)))) * uFlash;
        col += venom * sweep * 1.4;
        float a = clamp(0.2 + f * 0.55 + lines * 0.35 + pk * 0.6 + flare * 0.6 + runes * 0.5 + sweep * 0.5, 0.0, 0.94);
        gl_FragColor = vec4(col, a);
      }`,
  });
}

// What the dome's inside is made from that can change: which worlds are open or next, and the ship's look
// (its stars are written again when it is taken: InnerMap.adopt)
function innerSig(app) {
  return WORLDS.map((w) => (w.open ? 1 : 0) + (w.next ? 2 : 0)).join('') + '|' + JSON.stringify(shipLook(app.save));
}

// (frames spent making something ahead are not the map's own: the automatic quality leaves them out, or a phone's
// sharpness, or its High setting, could step down for good on a slow moment of the work)
function holdPerf(a) {
  a.perfT = a.perfSum = a.perfN = 0;
  a.perfHold = performance.now() + 600;
}

export class Overworld {
  constructor(app) {
    this.app = app;
    // (the light-ship's bridge, readied once the map has settled: see prewarmBridge)
    this._bridgeWarm = setTimeout(() => this.prewarmBridge(), 6000);
    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.FogExp2(0x060a1c, 0.0028);
    this.camera = new THREE.PerspectiveCamera(45, 1, 0.3, 7000);
    this.t = 0;
    this.yaw = 0.35;
    this.yawVel = 0;
    this.pitch = 0.6;
    this.pitchTarget = 0.6;
    this.dist = 64;
    this.pan = new THREE.Vector3(); // far out, dragging moves the whole view
    this.zoomGoal = null; // far out, a tap glides the zoom here (and the view to zoomPan)
    this.zoomPan = null;
    this.zoom = 1;
    this.focus = new THREE.Vector3(0, 3, 0);
    this.focusTarget = new THREE.Vector3(0, 3, 0);
    this.sel = null;
    this.islands = [];
    this.pickables = [];
    this.raycaster = new THREE.Raycaster();
    // the ship waits where you left it (an open world), else at home
    this.shipAt = WORLDS.some((w) => w.id === app.shipAt && w.open && !w.onEarth) ? app.shipAt : 'earth';
    this.flight = null;
    this.trip = null; // a journey to another dome
    // atDome (the outer dome the ship is visiting) lives on the app: see the getter below
    this.domeView = null; // index of the outer dome the camera is looking at
    this.dragging = false;
    this.build();
    this.labels = document.getElementById('labels');
    this.labels.innerHTML = '';
    this.labels.style.display = ''; // (a map put away for a battle hides the layer: shown again for a new one)
    for (const isl of this.islands) {
      const d = document.createElement('div');
      d.className = 'wlabel' + (isl.w.open ? ' open' : '') + (isl.w.next ? ' next' : '');
      // a coloured pip shows who holds the world
      const F = FACTIONS[isl.w.ruler];
      d.innerHTML = `<b>${F ? `<i class="rpip" style="--c:${F.color}"></i>` : ''}${isl.w.name}</b><small>${this.subLabel(isl.w)}</small>`;
      this.labels.appendChild(d);
      isl.label = d;
    }
    for (const O of this.outerWorlds) {
      const d = document.createElement('div');
      d.className = 'wlabel outer';
      d.style.setProperty('--c', '#' + new THREE.Color(O.col).getHexString());
      d.innerHTML = '<b></b><small>future chapter</small>';
      d.querySelector('b').textContent = O.name;
      d.style.display = 'none';
      this.labels.appendChild(d);
      O.label = d;
    }
    // zoomed out to the whole universe, each dome is named
    const named = (text, col) => {
      const d = document.createElement('div');
      d.className = 'wlabel outer domename';
      d.style.setProperty('--c', col);
      d.innerHTML = '<b></b><small></small>';
      d.querySelector('b').textContent = text;
      d.style.display = 'none';
      this.labels.appendChild(d);
      return d;
    };
    for (const o of this.outer) o.nameLabel = named(o.D.name, '#' + new THREE.Color(o.D.col).getHexString());
    this.homeLabel = named('Your dome', '#6fe7ff');
    this.placeShip(true);
    this.bindPointer();
  }

  subLabel(w) {
    if (w.open) {
      const got = w.missions.reduce((s, m) => s + (this.app.save.stars[m] || 0), 0);
      return `★ ${got}/${w.missions.length * 3}`;
    }
    return w.next ? 'next chapter' : 'sealed';
  }

  island(id) {
    return this.islands.find((i) => i.w.id === id);
  }

  // ------------------------------------------------------------ scene
  build() {
    const sc = this.scene;
    sc.add(new THREE.HemisphereLight(0xb8ccff, 0x1a1530, 1.0));
    const sun = new THREE.DirectionalLight(0xfff1d6, 2.0);
    sun.position.set(20, 40, 15);
    sc.add(sun);
    const rimL = new THREE.DirectionalLight(0x7f9bff, 0.8);
    rimL.position.set(-30, 10, -25);
    sc.add(rimL);

    // nebula sky
    this.skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false,
      uniforms: { uTime: { value: 0 } },
      vertexShader: 'varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `uniform float uTime; varying vec3 vD; ${NOISE_GLSL}
        void main(){
          vec3 d = normalize(vD);
          float n = fb(d * 2.2 + vec3(0.0, uTime * 0.01, 0.0));
          float m = fb(d * 4.5 + 7.0);
          vec3 c = vec3(0.01, 0.015, 0.05);
          c += vec3(0.20, 0.06, 0.32) * smoothstep(0.42, 0.85, n);
          c += vec3(0.02, 0.18, 0.28) * smoothstep(0.5, 0.9, m) * 0.9;
          c += vec3(0.35, 0.12, 0.25) * pow(smoothstep(0.55, 0.95, n * m * 1.6), 2.0);
          float s = step(0.9975, h3(floor(d * 380.0)));
          c += vec3(s) * 0.9;
          gl_FragColor = vec4(c, 1.0);
        }`,
    });
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(1000, 48, 24), this.skyMat);
    sc.add(this.sky);

    // dark glassy sea under the worlds
    const R = 34;
    this.seaMat = new THREE.ShaderMaterial({
      uniforms: { uTime: { value: 0 } },
      vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: `uniform float uTime; varying vec3 vP; ${NOISE_GLSL}
        void main(){
          float r = length(vP.xz);
          float c1 = fb(vec3(vP.xz * 0.12, uTime * 0.08));
          float caust = pow(max(0.0, 1.0 - abs(c1 - 0.5) * 2.0), 6.0);
          vec3 c = mix(vec3(0.01, 0.03, 0.08), vec3(0.02, 0.08, 0.17), 1.0 - r / 34.0);
          c += vec3(0.15, 0.45, 0.7) * caust * 0.12;
          c += vec3(1.0, 0.85, 0.55) * pow(max(0.0, 1.0 - r / 16.0), 3.0) * 0.12;
          c += vec3(0.25, 0.75, 1.0) * smoothstep(31.5, 34.0, r) * 0.45;
          gl_FragColor = vec4(c, 1.0);
        }`,
    });
    sc.add(new THREE.Mesh(new THREE.CircleGeometry(R, 120).rotateX(-Math.PI / 2), this.seaMat));
    const rim = new THREE.Mesh(new THREE.TorusGeometry(R, 0.16, 6, 200), new THREE.MeshBasicMaterial({ color: glow(0x6fe7ff, 2.2) }));
    rim.rotation.x = Math.PI / 2;
    sc.add(rim);

    // the great dome: soft fresnel glass with fine meridians
    this.domeMat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
      uniforms: { uTime: { value: 0 }, uFlash: { value: 0 }, uLight: { value: 0 } },
      vertexShader: `varying vec3 vN; varying vec3 vV; varying vec3 vP;
        void main(){ vec4 wp = modelMatrix * vec4(position,1.0); vP = position; vN = normalize(mat3(modelMatrix) * normal); vV = normalize(cameraPosition - wp.xyz); gl_Position = projectionMatrix * viewMatrix * wp; }`,
      fragmentShader: `uniform float uTime; uniform float uFlash; uniform float uLight; varying vec3 vN; varying vec3 vV; varying vec3 vP;
        void main(){
          float f = pow(max(0.0, 1.0 - abs(dot(vN, vV))), 2.6);
          vec3 p = normalize(vP);
          float lon = atan(p.z, p.x), lat = asin(clamp(p.y, -1.0, 1.0));
          float g = smoothstep(0.996, 1.0, abs(cos(lon * 12.0))) + smoothstep(0.996, 1.0, abs(cos(lat * 7.0)));
          float sweep = smoothstep(0.92, 1.0, sin(lon * 1.0 - uTime * 0.35)) * 0.5;
          // the solar flash lights the whole grid, sweeping from the top down
          float wave = uFlash * (1.0 - smoothstep(0.0, 0.35, abs(lat - (1.0 - (1.0 - uFlash) * 1.7))));
          // (kept to a shimmer: seen from above, a strong band read as a white slab over the map)
          // (uLight: the light the worlds have won back, 0 to 1: the glass glows brighter and warmer)
          float a = f * (0.17 + uLight * 0.15) + g * (0.025 + uLight * 0.045 + sweep * 0.08 + uFlash * 0.4) + wave * 0.06;
          // the layers of the great map, drawn on the glass where they meet (the dome is squashed to
          // 0.62 of a sphere, so vP.y * 0.62 is the height in the scene): ember below 3.5, where the
          // lower dome ends and the astral sea begins; at 6.4, where the stars beyond the barrier begin
          float hy = vP.y * 0.62;
          float e1 = exp(-pow((hy - 3.5) * 5.0, 2.0)), e2 = exp(-pow((hy - 6.4) * 5.0, 2.0));
          float run = 0.75 + 0.25 * sin(lon * 3.0 + uTime * 0.25);
          // (each line in the colour of the layer it opens: violet into the astral sea, gold beyond)
          vec3 band = (e1 * vec3(0.55, 0.3, 1.0) + e2 * vec3(1.0, 0.68, 0.22)) * (0.22 + f * 0.6) * run;
          gl_FragColor = vec4(mix(vec3(0.45, 0.85, 1.0), vec3(1.0, 0.92, 0.7), max(uFlash, uLight * 0.3)) * (0.7 + f * 1.4 + wave * 0.8) * a + band, 1.0);
        }`,
    });
    const dome = new THREE.Mesh(new THREE.SphereGeometry(R, 72, 36, 0, TAU, 0, Math.PI / 2), this.domeMat);
    dome.scale.y = 0.62;
    sc.add(dome);

    // the dome's sun: a white-hot heart in a golden corona. The corona is drawn (not left to the
    // bloom), so the sun glows gold on every graphics level.
    this.core = new THREE.Mesh(new THREE.SphereGeometry(1.1, 24, 16), new THREE.MeshBasicMaterial({ color: glow(0xfff0c0, 3) }));
    this.core.position.set(0, 19, 0);
    const corona = (map, col, k, size) => {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, color: glow(col, k), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
      s.scale.setScalar(size);
      this.core.add(s);
      return s;
    };
    corona(softGlowTexture(), 0xffa820, 0.75, 10);
    this.coreRays = corona(sunRaysTexture(), 0xffc84a, 0.85, 8);
    corona(softGlowTexture(), 0xffe08a, 1.1, 4.2);
    sc.add(this.core);
    // tap it: the central sun has a stage of its own
    this.corePick = new THREE.Mesh(new THREE.SphereGeometry(3.2, 10, 8), new THREE.MeshBasicMaterial({ visible: false }));
    this.core.add(this.corePick);

    // drifting light motes inside the dome
    const N = 260, mp = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) {
      const a = Math.random() * TAU, r = Math.sqrt(Math.random()) * 30;
      mp[i * 3] = Math.cos(a) * r;
      mp[i * 3 + 1] = rand(1, 16);
      mp[i * 3 + 2] = Math.sin(a) * r;
    }
    const mg = new THREE.BufferGeometry();
    mg.setAttribute('position', new THREE.BufferAttribute(mp, 3));
    this.motes = new THREE.Points(mg, new THREE.PointsMaterial({ color: glow(0xbfe9ff, 1.6), size: 0.26, map: softDot(), transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false }));
    sc.add(this.motes);

    for (const w of WORLDS) this.islands.push(this.makeIsland(w));
    this.buildRoutes();
    this.buildGates();
    this.buildShip();
    this.buildUniverse();
    this.buildUnderworld();
    this.buildTunnel();
    // the still parts of every world and every far dome, drawn as a few meshes each
    for (const I of this.islands) bakeStatic(I.g, Object.values(I).filter((v) => v && v.isObject3D));
    for (const o of this.outer) bakeStatic(o.g);
    for (const I of this.islands) {
      const G = I.gate;
      if (!G) continue;
      const keep = [...G.spin.map((s) => s.o), G.horizon, G.flare];
      bakeStatic(G.top, keep, [G.nodeMat]);
      bakeStatic(G.g, keep, [G.nodeMat]);
      // each spinning ring turns as one piece: its parts (petals, crystal points, studs, shards)
      // are one mesh per look too (the map draws everything on a phone's processor: fewer pieces,
      // fewer draw calls)
      for (const s of G.spin) bakeStatic(s.o, [], [G.nodeMat]);
    }
    this.buildSunLinks();
    this.initLight();
    // (every time the map opens: a save that has finished the journey keeps the way home open for good)
    this.journey();
  }

  // ------------------------------------------------------------ the light of the dome
  // "Every swarm turned back, every light gathered, makes the dome a little brighter": every stage
  // won for the first time and every far dome landed in. Back on the map after one, it brightens
  // before your eyes, on a solar flash. (The light last shown is kept by the app for the session.)
  domeLight() {
    const S = this.app.save, ids = Object.keys(MISSIONS).filter((id) => !MISSIONS[id].mode);
    const won = ids.filter((id) => (S.stars[id] || 0) > 0).length;
    return clamp((won + S.landed.length) / (ids.length + OUTER.length), 0, 1);
  }
  initLight() {
    this.lightGoal = this.domeLight();
    this.light = this.app.domeLight ?? this.lightGoal;
    this.lightFrom = this.light;
    this.lightWait = 1.6;
    this.lightScale = 1;
    if (this.lightGoal > this.light + 0.001) {
      this.solarT = this.lightWait; // the flash carries the new light out over the worlds
      setTimeout(() => this.app.mode === 'overworld' && !this.inSource && this.app.ui.toast('Every swarm turned back makes the dome a little <b>brighter</b>', 3.5), 1700);
    }
  }
  updateLight(dt) {
    if (this.lightWait > 0) this.lightWait -= dt;
    else if (this.light < this.lightGoal) this.light = Math.min(this.lightGoal, this.light + dt * Math.max(0.01, (this.lightGoal - this.lightFrom) / 2.6));
    const L = this.light;
    this.app.domeLight = L;
    this.domeMat.uniforms.uLight.value = L;
    if (this.sunLinks) this.sunLinks.mat.uniforms.uLight.value = L;
    this.motes.material.opacity = 0.45 + L * 0.5;
    this.lightScale = 1 + L * 0.3;
  }

  // ------------------------------------------------------------ the threads of the suns
  // The dome's sun is the heart of every world's light: a fine thread of light runs from it to
  // each sun of each world, and light flows along it outward in soft beads. All the threads are
  // one mesh: each is a ribbon bent into its arc and turned to face the camera in the shader, so
  // only the far end (the world's sun, dancing over its land) changes from frame to frame.
  buildSunLinks() {
    const links = [];
    for (const isl of this.islands) {
      if (!isl.lum) continue;
      isl.lum.suns.forEach((s, si) => links.push({ isl, s, si, k0: isl.lum.U.uSunK.value[si], ph: rand(0, 10), col: new THREE.Color(s.S.col ?? 0xffc35c) }));
    }
    const SEG = 48, per = (SEG + 1) * 2, n = links.length * per;
    const aT = new Float32Array(n), aSide = new Float32Array(n), aPh = new Float32Array(n), aC = new Float32Array(n * 3);
    const idx = [];
    links.forEach((L, li) => {
      const ph = L.ph;
      for (let i = 0; i <= SEG; i++) for (let sd = 0; sd < 2; sd++) {
        const v = li * per + i * 2 + sd;
        aT[v] = i / SEG;
        aSide[v] = sd ? 1 : -1;
        aPh[v] = ph;
        aC[v * 3] = L.col.r;
        aC[v * 3 + 1] = L.col.g;
        aC[v * 3 + 2] = L.col.b;
      }
      for (let i = 0; i < SEG; i++) {
        const a = li * per + i * 2;
        idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
      }
    });
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); // (placed in the shader)
    geo.setAttribute('aT', new THREE.BufferAttribute(aT, 1));
    geo.setAttribute('aSide', new THREE.BufferAttribute(aSide, 1));
    geo.setAttribute('aPh', new THREE.BufferAttribute(aPh, 1));
    geo.setAttribute('aC', new THREE.BufferAttribute(aC, 3));
    geo.setAttribute('aB', new THREE.BufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage));
    geo.setAttribute('aOn', new THREE.BufferAttribute(new Float32Array(n), 1).setUsage(THREE.DynamicDrawUsage));
    geo.setIndex(idx);
    const mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false,
      uniforms: { uA: { value: this.core.position }, uTime: { value: 0 }, uW: { value: 0.19 }, uGold: { value: new THREE.Color(0xffd27a) }, uLight: { value: 0 } },
      vertexShader: `attribute float aT; attribute float aSide; attribute float aPh; attribute vec3 aC; attribute vec3 aB; attribute float aOn;
        uniform vec3 uA; uniform float uW;
        varying float vT; varying float vSide; varying float vPh; varying vec3 vC; varying float vLen; varying float vOn;
        void main(){
          vec3 d = aB - uA; float len = length(d);
          if (aOn < 0.01 || len < 0.05) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
          // a soft arc: out and over from the heart, then down onto the world's sun
          vec3 hz = vec3(d.x, 0.0, d.z);
          vec3 side = length(hz) > 0.01 ? normalize(hz) : vec3(1.0, 0.0, 0.0);
          vec3 C = uA + d * 0.5 + side * len * 0.12 + vec3(0.0, len * 0.12, 0.0);
          float t = aT, u = 1.0 - t;
          vec3 P = u * u * uA + 2.0 * u * t * C + t * t * aB;
          vec3 T = normalize(2.0 * u * (C - uA) + 2.0 * t * (aB - C));
          vec3 S = normalize(cross(T, normalize(cameraPosition - P)));
          P += S * aSide * uW * mix(1.3, 0.6, t);
          vT = t; vSide = aSide; vPh = aPh; vC = aC; vLen = len; vOn = aOn;
          gl_Position = projectionMatrix * viewMatrix * vec4(P, 1.0);
        }`,
      fragmentShader: `uniform float uTime; uniform vec3 uGold; uniform float uLight;
        varying float vT; varying float vSide; varying float vPh; varying vec3 vC; varying float vLen; varying float vOn;
        void main(){
          float x = abs(vSide);
          float core = exp(-x * x * 24.0), halo = exp(-x * x * 3.0) * 0.32;
          float s = vT * vLen;
          float bead = pow(max(0.0, sin(s * 0.5 - uTime * 2.2 + vPh)), 12.0);
          float shimmer = 0.75 + 0.25 * sin(s * 2.0 - uTime * 4.5 + vPh * 3.0);
          float ends = smoothstep(0.0, 0.07, vT) * (1.0 - smoothstep(0.965, 1.0, vT));
          vec3 c = mix(uGold, vC, smoothstep(0.25, 1.0, vT)) * (1.1 + bead * 2.0);
          gl_FragColor = vec4(c, (core * (0.44 * shimmer + bead * 0.7) + halo * (0.26 + bead * 0.5)) * ends * min(vOn, 1.6) * (0.7 + uLight * 0.6));
        }`,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.frustumCulled = false;
    this.scene.add(mesh);
    this.sunLinks = { mesh, mat, links, per, on: links.map(() => 1), p: new THREE.Vector3() };
  }
  updateSunLinks(t) {
    const K = this.sunLinks;
    if (!K) return;
    K.mat.uniforms.uTime.value = t;
    const B = K.mesh.geometry.attributes.aB, O = K.mesh.geometry.attributes.aOn, A = this.core.position;
    // a world in focus draws its threads brighter; the others fade back while it is
    K.links.forEach((L, li) => {
      const shown = L.isl.g.visible && L.s.g.visible;
      const want = !shown ? 0 : this.sel ? (this.sel === L.isl.w.id ? 1.6 : 0.35) : 1;
      K.on[li] += (want - K.on[li]) * 0.08;
      const p = shown ? L.s.g.getWorldPosition(K.p) : K.p.copy(A);
      // the world's sun breathes with the light it receives: as a bead of light reaches it down
      // its thread it breathes in (swells, and its land brightens), then slowly breathes out.
      // (the beads move as in the shader: a peak at the far end when len/2 - 2.2t + ph = pi/2)
      const len = shown ? p.distanceTo(A) : 0;
      const since = ((((Math.PI / 2 - (len * 0.5 - 2.2 * t + L.ph)) % TAU) + TAU) % TAU) / 2.2;
      const b = !shown ? 0 : since < 0.18 ? since / 0.18 : Math.exp(-(since - 0.18) * 2.2);
      L.s.g.scale.setScalar(1 + 0.38 * b);
      L.isl.lum.U.uSunK.value[L.si] = L.k0 * (1 + 0.3 * b);
      for (let v = li * K.per, end = v + K.per; v < end; v++) {
        B.array[v * 3] = p.x;
        B.array[v * 3 + 1] = p.y;
        B.array[v * 3 + 2] = p.z;
        O.array[v] = K.on[li];
      }
    });
    B.needsUpdate = true;
    O.needsUpdate = true;
  }

  // ------------------------------------------------------------ the worlds of the other domes
  // (g: where the worlds are built; dome: the dome's own group, which their labels follow)
  buildDomeWorlds(D, g, di, dome = g) {
    const T = OUTER[di];
    const pal = T.pal.map((c, i) => (i < 5 ? new THREE.Color(c) : c));
    const rockMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, flatShading: true });
    const R = D.r * 0.12;
    const spots = [[0, 0], ...[0, 1, 2, 3].map((i) => [Math.cos((i / 4) * TAU + 0.6) * D.r * 0.5, Math.sin((i / 4) * TAU + 0.6) * D.r * 0.5])];
    spots.forEach(([x, z], wi) => {
      const y = D.r * (0.1 + (wi % 3) * 0.07);
      const r = R * (wi === 0 ? 1.25 : 0.9 + (wi % 2) * 0.2);
      this.terrainDisc(g, { x, z, r, y }, pal, di * 10 + wi * 3.1, rockMat, { open: false });
      this.domeLandmarks(g, T, x, y, z, r, wi);
      // a halo in the dome's colour, and something to tap
      const halo = new THREE.Mesh(new THREE.TorusGeometry(r * 1.08, Math.max(0.06, r * 0.02), 4, 56), new THREE.MeshBasicMaterial({ color: glow(D.col, 1.6), fog: false }));
      halo.rotation.x = Math.PI / 2;
      halo.position.set(x, y + 0.35, z);
      g.add(halo);
      const pick = new THREE.Mesh(new THREE.SphereGeometry(r * 1.4, 8, 6), new THREE.MeshBasicMaterial({ visible: false }));
      pick.position.set(x, y, z);
      pick.userData.outer = [di, wi];
      g.add(pick);
      const [name, teaser] = T.worlds[wi];
      this.outerWorlds.push({ di, wi, name, teaser, col: D.col, pick, anchor: new THREE.Vector3(x, y + r * 0.6 + 1, z), g: dome });
    });
  }

  // what each dome builds on its worlds
  domeLandmarks(g, T, x, y, z, r, wi) {
    const solid = [], lit = [];
    const at = (a, d, h) => [x + Math.cos(a) * r * d, y + h, z + Math.sin(a) * r * d];
    if (T.landmark === 'forge') {
      for (let i = 0; i < 4; i++) {
        const a = i * 1.7 + wi, h = r * (0.5 + (i % 2) * 0.35);
        solid.push(part(new THREE.CylinderGeometry(r * 0.06, r * 0.1, h, 6), 0x2a1a18, at(a, 0.45, h / 2 + 0.3)));
        lit.push(part(new THREE.OctahedronGeometry(r * 0.07, 0), glow(0xff7a2a, 2.4), at(a, 0.45, h + 0.4)));
      }
    } else if (T.landmark === 'temple') {
      for (let i = 0; i < 8; i++) solid.push(part(new THREE.CylinderGeometry(r * 0.03, r * 0.035, r * 0.4, 6), 0xd9c8ff, at((i / 8) * TAU, 0.3, r * 0.2 + 0.3)));
      const cr = new THREE.Mesh(crystalCluster(wi + 11, 6, r * 0.45), crystalMaterial(0xb08aff, 1.3));
      cr.position.set(x, y + r * 0.32, z);
      g.add(cr);
    } else if (T.landmark === 'towers') {
      for (let i = 0; i < 7; i++) {
        const a = i * 2.4 + wi, h = r * (0.4 + (i % 4) * 0.25);
        solid.push(part(new THREE.CylinderGeometry(r * 0.03, r * 0.06, h, 6), 0xe8c870, at(a, 0.15 + (i % 3) * 0.18, h / 2 + 0.3)));
        lit.push(part(new THREE.SphereGeometry(r * 0.035, 6, 4), glow(0xfff2c0, 3), at(a, 0.15 + (i % 3) * 0.18, h + 0.35)));
      }
    } else if (T.landmark === 'trees') {
      for (let i = 0; i < 4; i++) {
        const a = i * 1.6 + wi, h = r * (0.45 + (i % 2) * 0.2);
        solid.push(part(new THREE.CylinderGeometry(r * 0.04, r * 0.07, h, 6), 0x5a3a24, at(a, 0.4, h / 2 + 0.3)));
        solid.push(part(new THREE.IcosahedronGeometry(r * 0.2, 0), 0x3f9a3a, at(a, 0.4, h + 0.3), [0, 0, 0], [1, 0.8, 1]));
      }
      lit.push(part(new THREE.SphereGeometry(r * 0.05, 6, 4), glow(0xc8ff8a, 2.2), [x, y + r * 0.3, z]));
    } else if (T.landmark === 'arks') {
      for (let i = 0; i < 2; i++) solid.push(part(new THREE.BoxGeometry(r * 0.5, r * 0.1, r * 0.16), 0xe0e8f0, at(i * 3 + wi, 0.55, 0.15), [0, i * 1.4 + wi, 0]));
      solid.push(part(new THREE.CylinderGeometry(r * 0.04, r * 0.07, r * 0.55, 8), 0xffffff, [x, y + r * 0.28 + 0.3, z]));
      lit.push(part(new THREE.SphereGeometry(r * 0.07, 8, 6), glow(0x8ff0ff, 3), [x, y + r * 0.6 + 0.3, z]));
    }
    if (solid.length) g.add(new THREE.Mesh(mergeParts(solid), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, flatShading: true })));
    if (lit.length) g.add(new THREE.Mesh(mergeParts(lit), new THREE.MeshBasicMaterial({ vertexColors: true })));
  }

  // tapping one of them: what it is, and the way inside
  openOuterWorld(di, wi) {
    const O = this.outerWorlds.find((q) => q.di === di && q.wi === wi);
    if (!O) return;
    const away = this.atDome === di;
    this.app.ui.worldTitle({ name: O.name, tag: OUTER[di].dome + (away ? ' · you are here' : ' · seen from afar'), lore: O.teaser, next: true, layer: 5 });
    this.app.ui.openOuterWorld(O, OUTER[di], {
      away, known: this.app.save.landed.includes(di), locked: !this.riftOpen(), charted: this.charted(di), label: this.travelLabel(di),
      onInside: () => this.enterWorld(`outer:${di}:${wi}`), onTravel: () => this.travelTo({ dome: di, world: wi }),
    });
    this.app.sfx.play('seal');
  }

  // ------------------------------------------------------------ the lower half of the globe
  // A glass bowl under the sea closes the dome into a globe. Sol, the black sun, burns at
  // its core; the plate above shows its rocky underside, and a road of light runs down
  // from the Inner Earth vortex into Sol.
  buildUnderworld() {
    const sc = this.scene, R = 34;
    const bowl = new THREE.Mesh(new THREE.SphereGeometry(R, 72, 36, 0, TAU, Math.PI / 2, Math.PI / 2), underGlass(0x7a5cff, new THREE.Vector3(0, -12, 0), 2.4));
    bowl.scale.y = 0.62;
    sc.add(bowl);
    this.plateMat = new THREE.ShaderMaterial({
      uniforms: { uTime: { value: 0 } },
      vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: `uniform float uTime; varying vec3 vP; ${NOISE_GLSL}
        void main(){
          float r = length(vP.xz) / 34.0;
          float n = fb(vec3(vP.xz * 0.2, 1.7));
          float v = fb(vec3(vP.xz * 0.06, 4.0 + uTime * 0.02));
          float vein = pow(max(0.0, 1.0 - abs(v - 0.5) * 2.0), 14.0);
          float sunG = pow(max(0.0, 1.0 - r), 1.6);
          vec3 c = mix(vec3(0.025, 0.02, 0.045), vec3(0.09, 0.065, 0.11), n) * (0.7 + sunG * 1.6);
          c += vec3(1.0, 0.5, 0.22) * vein * (0.18 + sunG * 0.7);
          c += vec3(0.45, 0.3, 1.0) * sunG * 0.12;
          c += vec3(0.25, 0.75, 1.0) * smoothstep(0.94, 1.0, r) * 0.45;
          gl_FragColor = vec4(c, 1.0);
        }`,
    });
    const under = new THREE.Mesh(new THREE.CircleGeometry(R, 120).rotateX(Math.PI / 2), this.plateMat);
    under.position.y = -0.05;
    sc.add(under);
    // rock roots hanging from the plate, with glowing crystal tips
    const inner = this.island('inner');
    const N = 54;
    const roots = new THREE.InstancedMesh(
      new THREE.ConeGeometry(1, 1, 6, 1).rotateX(Math.PI).translate(0, -0.5, 0),
      new THREE.MeshStandardMaterial({ color: 0x2a2036, roughness: 0.95, flatShading: true, emissive: 0x140a1e }),
      N
    );
    const tips = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.35, 0), new THREE.MeshBasicMaterial({ color: glow(0xffa060, 2.2) }), N);
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3();
    let n = 0;
    for (let tries = 0; n < N && tries < 400; tries++) {
      const a = rand(0, TAU), r = Math.sqrt(Math.random()) * 30 + 2;
      const x = Math.cos(a) * r, z = Math.sin(a) * r;
      if (Math.hypot(x - inner.base.x, z - inner.base.z) < 4) continue; // keep the inner road clear
      // and keep the roots off the worlds of the hollow realm
      if (this.islands.some((o) => o.w.under && Math.hypot(x - o.base.x, z - o.base.z) < o.w.r * 1.32 + 1.6)) continue;
      const h = rand(1.5, 6.5) * (1.1 - r / 40), w = rand(0.6, 1.7);
      q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), rand(0, TAU));
      m4.compose(p.set(x, -0.05, z), q, s.set(w, h, w));
      roots.setMatrixAt(n, m4);
      m4.compose(p.set(x, -0.05 - h, z), q, s.setScalar(rand(0.6, 1.2)));
      tips.setMatrixAt(n, m4);
      n++;
    }
    roots.count = tips.count = n;
    sc.add(roots, tips);
    // Sol
    this.sol = makeSol(2.4, 0x8a5cff, 0xffb070);
    this.sol.g.position.set(0, -12, 0);
    sc.add(this.sol.g);
    this.solPick = new THREE.Mesh(new THREE.SphereGeometry(4, 10, 8), new THREE.MeshBasicMaterial({ visible: false }));
    this.sol.g.add(this.solPick);
    this.solPulse = 0;
    // the inner road: a spiral of light from the vortex down into Sol
    const top = new THREE.Vector3(inner.base.x, -0.2, inner.base.z), end = this.sol.g.position;
    const pts = [];
    for (let i = 0; i <= 24; i++) {
      const k = i / 24;
      const c = top.clone().lerp(end, k);
      const a = k * TAU * 1.25, rr = 1.6 * Math.sin(k * Math.PI);
      c.x += Math.cos(a) * rr;
      c.z += Math.sin(a) * rr;
      pts.push(c);
    }
    this.innerRoad = new THREE.CatmullRomCurve3(pts);
    this.roadMat = flowMaterial(0x7fe0a0, 0.9);
    sc.add(new THREE.Mesh(new THREE.TubeGeometry(this.innerRoad, 120, 0.28, 8, false), this.roadMat));
  }

  // the wormhole: a twisting tunnel far off in the void, only shown while crossing
  buildTunnel() {
    const L = 170, R = 6;
    this.tunL = L;
    this.tunMat = new THREE.ShaderMaterial({
      side: THREE.BackSide, fog: false,
      uniforms: { uTime: { value: 0 }, uA: { value: new THREE.Color(0x5a2aff) }, uB: { value: new THREE.Color(0xffa060) }, uDim: { value: 1 } },
      vertexShader: `uniform float uTime; varying vec2 vUv; varying float vZ;
        void main(){
          vUv = uv; vec3 p = position;
          p.x += sin(p.z * 0.045 + uTime * 0.7) * 2.2;
          p.y += cos(p.z * 0.038 + uTime * 0.5) * 2.0;
          vZ = p.z;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
        }`,
      fragmentShader: `uniform float uTime; uniform vec3 uA; uniform vec3 uB; uniform float uDim; varying vec2 vUv; varying float vZ; ${NOISE_GLSL}
        void main(){
          float a = vUv.x * 6.2831853;
          float tw = vZ * 0.08 - uTime * 1.4;
          float n = fb(vec3(cos(a + tw) * 1.6, sin(a + tw) * 1.6, vZ * 0.05 - uTime * 2.0));
          float streak = pow(max(0.0, sin((vUv.x + vZ * 0.004) * 6.2831853 * 14.0 + n * 4.0)), 18.0);
          float rings = smoothstep(0.9, 1.0, sin(vZ * 0.6 - uTime * 26.0));
          vec3 c = mix(uB, uA, smoothstep(0.4, 0.8, n)) * (0.12 + n * 0.75);
          c += mix(uA, vec3(1.0), 0.5) * streak * 0.55 + uA * rings * 0.18;
          gl_FragColor = vec4(c * uDim, 1.0);
        }`,
    });
    const g = new THREE.Group();
    g.add(new THREE.Mesh(new THREE.CylinderGeometry(R, R, L, 40, 80, true).rotateX(Math.PI / 2), this.tunMat));
    // the light at the far end
    this.tunExit = new THREE.Mesh(new THREE.CircleGeometry(R * 1.3, 32), new THREE.MeshBasicMaterial({ color: glow(0xffffff, 3), fog: false }));
    this.tunExit.position.z = L / 2 - 1;
    this.tunExit.rotation.y = Math.PI;
    g.add(this.tunExit);
    g.position.set(0, 900, 0);
    g.visible = false;
    this.tunnel = g;
    this.scene.add(g);
  }

  // ------------------------------------------------------------ the wider universe
  // Other domes float far out in space, joined by energy bridges. Nibiru's gate is a rift
  // to a red dome beyond ours, and the invasion fleets come through it.
  buildUniverse() {
    const sc = this.scene;
    // (uHoles: up to three doors cut in the glass where a road of light passes through, each a world
    // point and a radius; w 0 for none. The glass glows round each.)
    const domeShader = (col) => new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false,
      uniforms: { uC: { value: new THREE.Color(col) }, uTime: { value: 0 }, uHoles: { value: [new THREE.Vector4(0, 0, 0, 0), new THREE.Vector4(0, 0, 0, 0), new THREE.Vector4(0, 0, 0, 0)] } },
      vertexShader: `varying vec3 vN; varying vec3 vV; varying vec3 vW; void main(){ vec4 wp = modelMatrix * vec4(position,1.0); vW = wp.xyz; vN = normalize(mat3(modelMatrix) * normal); vV = normalize(cameraPosition - wp.xyz); gl_Position = projectionMatrix * viewMatrix * wp; }`,
      fragmentShader: `uniform vec3 uC; uniform float uTime; uniform vec4 uHoles[3]; varying vec3 vN; varying vec3 vV; varying vec3 vW;
        void main(){
          float rim = 0.0;
          for (int i = 0; i < 3; i++) {
            if (uHoles[i].w <= 0.0) continue;
            float d = distance(vW, uHoles[i].xyz);
            if (d < uHoles[i].w) discard;
            rim += exp(-pow((d - uHoles[i].w) * 2.5, 2.0));
          }
          float f = pow(max(0.0, 1.0 - abs(dot(vN, vV))), 2.2);
          gl_FragColor = vec4(uC * (0.8 + f * 1.6 + rim * 2.0), f * 0.55 + 0.03 + rim * 0.5);
        }`,
    });
    // outward direction of Nibiru: the rift dome sits beyond it
    const nib = this.island('nibiru');
    const nd = new THREE.Vector3(nib.base.x, 0, nib.base.z).normalize();
    const domes = [
      // (door: the door each dome has where a road of light comes in through its glass, its own kind;
      // the user chose a door of each dome's own over one iron port for all and rings of light)
      { pos: nd.clone().multiplyScalar(190).setY(18), r: 34, col: 0xff3a2a, rift: true, door: 'iron',
        name: 'The Crimson Reach', sub: 'Beyond the rift, where the invasion fleets gather.', teaser: 'War-forges · a burning sky · the fleet that hunts Earth' },
      { pos: new THREE.Vector3(-210, 28, 60), r: 40, col: 0x9a6aff, door: 'crystal',
        name: 'The Violet Deep', sub: 'A drowned dome of dreaming giants.', teaser: 'Sunken temples · living crystal · the Dreamers' },
      { pos: new THREE.Vector3(170, 40, 150), r: 28, col: 0xffc44d, door: 'hex',
        name: 'The Golden Hive', sub: 'A dome of a thousand towers.', teaser: 'Sky-cities · light engines · the great archive' },
      { pos: new THREE.Vector3(-90, 55, 230), r: 30, col: 0x5affb0, door: 'vine',
        name: 'The Verdant Halo', sub: 'Gardens grown by an elder race.', teaser: 'Giant forests · seed-ships · the Gardeners' },
      { pos: new THREE.Vector3(240, 22, -60), r: 46, col: 0x7fd6ff, door: 'shell',
        name: 'The Azure Expanse', sub: 'The largest dome. Almost all ocean.', teaser: 'Endless seas · floating arks · the Wardens of water' },
    ];
    this.outer = [];
    this.outerWorlds = []; // the five worlds inside each other dome
    this.universeObjs = []; // hidden while looking at the hollow realm from below
    this.domePicks = [];
    const silhouette = new THREE.MeshBasicMaterial({ color: 0x0a0c1a, fog: false });
    for (const D of domes) {
      const g = new THREE.Group();
      g.position.copy(D.pos);
      const mat = domeShader(D.col);
      const dome = new THREE.Mesh(new THREE.SphereGeometry(D.r, 40, 20, 0, TAU, 0, Math.PI / 2), mat);
      dome.scale.y = 0.62;
      g.add(dome);
      // every dome is a full globe: a lower half with its own Sol at the core
      const solY = -D.r * 0.62 * 0.5;
      const low = new THREE.Mesh(new THREE.SphereGeometry(D.r, 40, 20, 0, TAU, Math.PI / 2, Math.PI / 2), underGlass(D.col, D.pos.clone().setY(D.pos.y + solY), D.r * 0.075));
      low.scale.y = 0.62;
      g.add(low);
      const sol = makeSol(D.r * 0.075, D.col, 0xffc890);
      sol.g.position.y = solY;
      g.add(sol.g);
      const pick = new THREE.Mesh(new THREE.SphereGeometry(D.r, 12, 8), new THREE.MeshBasicMaterial({ visible: false }));
      pick.scale.y = 0.62;
      pick.userData.dome = this.outer.length;
      g.add(pick);
      this.domePicks.push(pick);
      const base = new THREE.Mesh(new THREE.CircleGeometry(D.r, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: new THREE.Color(D.col).multiplyScalar(0.12), fog: false, transparent: true, opacity: 0.9, side: THREE.DoubleSide }));
      g.add(base);
      const rim = new THREE.Mesh(new THREE.TorusGeometry(D.r, 0.5, 6, 64), new THREE.MeshBasicMaterial({ color: glow(D.col, 2), fog: false }));
      rim.rotation.x = Math.PI / 2;
      g.add(rim);
      // five real worlds inside, themed to this dome (in a group of their own, which rests when the
      // view is so far out they are only specks: see farDetail)
      const wg = new THREE.Group();
      g.add(wg);
      this.buildDomeWorlds(D, wg, this.outer.length, g);
      // (nothing in them moves: their rock, landmarks and halos merged per look, so a far dome seen
      // close, as the Crimson Reach is from Nibiru on a tall phone screen, is a few draws, not 34.
      // Their land and its decor came as levels of detail, a near look and a far one; the worlds
      // of a dome too far to see rest already (farDetail), so the near look is kept, flattened into
      // the group, and merged with the rest)
      for (const o of [...wg.children]) {
        if (!o.isLOD) continue;
        const near = o.levels[0].object;
        o.updateMatrix();
        near.updateMatrix();
        const m = o.matrix.clone().multiply(near.matrix);
        const parts = near.isMesh ? [near] : [...near.children];
        if (!near.isMesh) for (const c of parts) c.updateMatrix();
        for (const c of parts) {
          (near.isMesh ? m.clone() : m.clone().multiply(c.matrix)).decompose(c.position, c.quaternion, c.scale);
          wg.add(c);
        }
        wg.remove(o);
      }
      // (their rock, landmarks and decor differ only in roughness, which cannot be told apart from
      // outside the dome: one flat rock look, so they merge into one draw)
      const flat = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.85 });
      for (const c of wg.children) {
        const m = c.material;
        if (c.isMesh && m && m.isMeshStandardMaterial && m.vertexColors && m.flatShading && !m.transparent && !m.metalness && !m.onBeforeCompile.toString().includes('sh.')) c.material = flat;
      }
      bakeStatic(wg);
      g.lookAt(0, D.pos.y, 0);
      sc.add(g);
      // the side facing home, for hovering and for the rift mouth
      const toHome = new THREE.Vector3(-D.pos.x, 0, -D.pos.z).normalize();
      this.outer.push({ g, wg, mat, D, sol, toHome });
      this.universeObjs.push(g);
    }
    // the middle of everything: where the universe view looks
    this.uniCentre = this.outer.reduce((v, o) => v.add(o.D.pos), new THREE.Vector3()).divideScalar(this.outer.length + 1);
    this.buildSourceView();
    // the rift's far mouth, on the near side of the Crimson Reach
    const C = this.outer[0];
    const mouthPos = C.D.pos.clone().addScaledVector(C.toHome, C.D.r * 1.2).setY(C.D.pos.y + C.D.r * 0.3);
    const mouth = new THREE.Group();
    mouth.position.copy(mouthPos);
    this.riftSwirl = swirlMaterial(0xff2a1a, 0xffc0a0);
    mouth.add(new THREE.Mesh(new THREE.CircleGeometry(4.2, 64), this.riftSwirl));
    // a jagged frame of dark iron, red-hot along its inner edge, with spikes round the torn opening
    // (the frame in the same red-hot iron as its spikes: frame and spikes one draw)
    const spikeMat = new THREE.MeshStandardMaterial({ color: 0x3a1614, roughness: 0.5, metalness: 0.5, emissive: new THREE.Color(0xff3a1a).multiplyScalar(0.28) });
    mouth.add(new THREE.Mesh(new THREE.TorusGeometry(4.4, 0.42, 10, 72), spikeMat));
    mouth.add(new THREE.Mesh(new THREE.TorusGeometry(4.15, 0.1, 6, 72), new THREE.MeshBasicMaterial({ color: glow(0xff4a2a, 2.6), fog: false })));
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * TAU, long = i % 2 === 0, d = 4.4 + (long ? 1.3 : 0.8);
      // (long and short spikes one red-hot iron: one draw)
      const sp = new THREE.Mesh(new THREE.ConeGeometry(0.28, long ? 2.2 : 1.2, 5), spikeMat);
      sp.position.set(Math.cos(a) * d, Math.sin(a) * d, 0);
      sp.rotation.z = a - Math.PI / 2;
      mouth.add(sp);
    }
    // (the frame and its spikes never move within the mouth: merged per look, 16 draws to a few)
    bakeStatic(mouth, [], [this.riftSwirl]);
    const mGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: softGlowTexture(), color: glow(0xff5a2a, 1.1), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
    mGlow.scale.setScalar(18);
    mouth.add(mGlow);
    sc.add(mouth);
    this.universeObjs.push(mouth);
    this.riftMouth = { pos: mouthPos, front: mouthPos.clone().addScaledVector(C.toHome, 5) };
    // energy bridges between the domes (the network beyond ours)
    const bridgeMat = flowMaterial;
    this.bridgeMats = [];
    this.bridgePaths = [];
    const link = (from, to, col, rad, a, jag) => {
      const mid = from.clone().add(to).multiplyScalar(0.5);
      mid.y += from.distanceTo(to) * 0.18;
      const pts = [];
      for (let i = 0; i <= 24; i++) {
        const k = i / 24;
        const p = new THREE.QuadraticBezierCurve3(from, mid, to).getPoint(k);
        if (jag && i > 0 && i < 24) p.add(new THREE.Vector3(rand(-1, 1), rand(-1, 1), rand(-1, 1)).multiplyScalar(jag));
        pts.push(p);
      }
      const curve = new THREE.CatmullRomCurve3(pts);
      const m = bridgeMat(col, a);
      this.bridgeMats.push(m);
      const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 160, rad, 6, false), m);
      sc.add(tube);
      this.universeObjs.push(tube);
      if (!jag) {
        const lp = makeLightPath(curve, { core: false, color: col, alpha: Math.min(1, a * 1.6), width: rad, halo: 2.2, comets: 2, spark: rad * 8, speed: 34, anchors: false, segments: 80 });
        sc.add(lp.group);
        this.universeObjs.push(lp.group);
        this.bridgePaths.push(lp);
      }
      return curve;
    };
    // each dome's roads end on a ring of light at its heart, one each side of it, so its two doors
    // stand apart in the glass (both roads to the Verdant Halo came in from one side, side by side)
    const nb = domes.length - 1, next = (i) => (i % nb) + 1, prev = (i) => ((i + nb - 2) % nb) + 1;
    const flat = (a, b) => b.pos.clone().sub(a.pos).setY(0).normalize();
    const heart = (d, toward, away) => {
      const D = domes[d], off = flat(D, domes[toward]).sub(flat(D, domes[away]));
      if (off.lengthSq() < 1e-6) off.copy(flat(D, domes[toward]));
      return D.pos.clone().setY(D.pos.y + D.r * 0.31).addScaledVector(off.normalize(), 6);
    };
    const roads = [];
    for (let i = 1; i < domes.length; i++) {
      const j = next(i);
      roads.push({ curve: link(heart(i, j, prev(i)), heart(j, i, next(j)), domes[i].col, 0.5, 0.5, 0), ends: [i, j] });
    }
    // the rift: Nibiru's gate to the red dome, a wormhole. It leaves through the gate's portal, rises
    // beside Nibiru and arcs over it (the red dome lies right behind Nibiru, seen from its gate: a
    // straight rift ran through the world), then on to the torn mouth
    const gc = this.gateCenter(nib, new THREE.Vector3(), nib.riftGate);
    {
      const out = nib.riftGate.out.clone().normalize(), up = new THREE.Vector3(0, 1, 0);
      const np = nib.g.getWorldPosition(new THREE.Vector3()), r = nib.w.r;
      const toM = mouthPos.clone().sub(np).setY(0).normalize();
      const P4 = np.clone().addScaledVector(up, r * 2.4).addScaledVector(toM, r * 1.2);
      const mid = P4.clone().add(mouthPos).multiplyScalar(0.5);
      mid.y += P4.distanceTo(mouthPos) * 0.12;
      const arc = new THREE.QuadraticBezierCurve3(P4, mid, mouthPos);
      this.rift = new THREE.CatmullRomCurve3([
        gc.clone(), gc.clone().addScaledVector(out, 1.8), gc.clone().addScaledVector(out, 3.2).addScaledVector(up, 3.5),
        np.clone().addScaledVector(out, r * 1.25).addScaledVector(up, r * 1.7), np.clone().addScaledVector(up, r * 2.2).addScaledVector(out, r * 0.2),
        P4, arc.getPoint(0.35), arc.getPoint(0.7), mouthPos.clone(),
      ], false, 'centripetal');
      const len = this.rift.getLength();
      this.wormMat = wormholeMaterial(len);
      const wg = new THREE.Group();
      this.wormGroup = wg;
      // (240 x 12 segments, not 600 x 22: the same tube at any distance the map shows it, a fifth of
      // the triangles; phones warmed on the map)
      wg.add(new THREE.Mesh(new THREE.TubeGeometry(this.rift, 240, 0.8, 12, false), this.wormMat));
      // a white-hot thread down its middle, flickering
      // (drawn by the tube's own shader: uCore)
      // the funnel: the tube flares wide over Nibiru's portal
      const fun = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 1.9, 2.4, 16, 1, true), this.wormMat);
      fun.geometry.rotateX(Math.PI / 2);
      fun.position.copy(gc).addScaledVector(out, 0.9);
      fun.lookAt(gc.clone().addScaledVector(out, -5));
      // (drawn with the tube: the same material, one draw)
      fun.updateMatrix();
      const tubeMesh = wg.children[0];
      {
        const A = tubeMesh.geometry, B = fun.geometry.applyMatrix4(fun.matrix), both = new THREE.BufferGeometry();
        for (const k of ['position', 'normal', 'uv']) {
          const x = A.attributes[k].array, y = B.attributes[k].array, arr = new Float32Array(x.length + y.length);
          arr.set(x);
          arr.set(y, x.length);
          both.setAttribute(k, new THREE.BufferAttribute(arr, A.attributes[k].itemSize));
        }
        const ia = A.index.array, ib = B.index.array, n = A.attributes.position.count, idx = new Uint32Array(ia.length + ib.length);
        idx.set(ia);
        for (let i = 0; i < ib.length; i++) idx[ia.length + i] = ib[i] + n;
        both.setIndex(new THREE.BufferAttribute(idx, 1));
        tubeMesh.geometry = both;
      }
      // rings of light gliding along it toward the mouth (growing in at each end)
      const ringMat = new THREE.MeshBasicMaterial({ color: glow(0xff6a3a, 2.2), fog: false });
      this.wormRings = [];
      // (sixteen rings, one draw call: an instanced mesh, its matrices set each frame)
      this.wormRingMesh = new THREE.InstancedMesh(new THREE.TorusGeometry(0.9, 0.06, 4, 20), ringMat, 16);
      this.wormRingMesh.frustumCulled = false;
      wg.add(this.wormRingMesh);
      for (let i = 0; i < 16; i++) this.wormRings.push({ k: i / 16 });
      // the port: where the wormhole passes through our dome's glass, an iron ring set in it, red-hot
      // inside, clamps bolted round it and small lights (it used to pass through the glass as if
      // there were none; the user chose the port over a torn breach and a rippling seal)
      const domeOut = (p) => Math.hypot(p.x, p.z) - 34 * Math.sqrt(Math.max(0, 1 - (p.y / (34 * 0.62)) ** 2)) + (p.y > 34 * 0.62 ? 1e3 : 0);
      let hit = null;
      for (let i = 1, prev = domeOut(this.rift.getPointAt(0)); i <= 2000 && !hit; i++) {
        const p = this.rift.getPointAt(i / 2000), s = domeOut(p);
        if (prev < 0 && s >= 0) hit = p;
        prev = s;
      }
      if (hit) {
        const N = new THREE.Vector3(hit.x / 34 ** 2, hit.y / (34 * 0.62) ** 2, hit.z / 34 ** 2).normalize();
        const port = new THREE.Group();
        port.position.copy(hit).addScaledVector(N, 0.05);
        port.lookAt(hit.clone().addScaledVector(N, 1));
        const iron = new THREE.MeshStandardMaterial({ color: 0x2a1a1c, roughness: 0.4, metalness: 0.75, emissive: 0x120404 });
        port.add(new THREE.Mesh(new THREE.TorusGeometry(1.35, 0.28, 8, 32), iron));
        port.add(new THREE.Mesh(new THREE.TorusGeometry(1.08, 0.07, 4, 32), new THREE.MeshBasicMaterial({ color: glow(0xff4a2a, 2.6), fog: false })));
        port.add(new THREE.Mesh(new THREE.TorusGeometry(1.95, 0.08, 4, 40), iron));
        const lamp = new THREE.MeshBasicMaterial({ color: glow(0xff8a4a, 2.6), fog: false });
        const boltGeo = new THREE.BoxGeometry(0.5, 0.95, 0.3), lampGeo = new THREE.SphereGeometry(0.1, 6, 4);
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * TAU;
          const bolt = new THREE.Mesh(boltGeo, iron);
          bolt.position.set(Math.cos(a) * 1.75, Math.sin(a) * 1.75, 0);
          bolt.rotation.z = a + Math.PI / 2;
          port.add(bolt);
          const l = new THREE.Mesh(lampGeo, lamp);
          l.position.set(Math.cos(a) * 2.2, Math.sin(a) * 2.2, 0.05);
          port.add(l);
        }
        // a red glow round the ring, breathing
        this.portGlow = new THREE.ShaderMaterial({
          transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false, uniforms: { uTime: { value: 0 } },
          vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
          fragmentShader: 'uniform float uTime; varying vec2 vUv; void main(){ float r = length(vUv - 0.5) * 2.0; float q = (r - 0.27) * 9.0; float g = exp(-q * q) * (0.8 + 0.2 * sin(uTime * 3.0)); gl_FragColor = vec4(vec3(1.0, 0.4, 0.15) * g * 1.6, g * 0.7); }',
        });
        const halo = new THREE.Mesh(new THREE.PlaneGeometry(9, 9), this.portGlow);
        halo.position.z = -0.02;
        port.add(halo);
        bakeStatic(port); // (19 pieces drawn as 3, and the glow)
        wg.add(port);
      }
      sc.add(wg);
      // the door in Nibiru's shell, facing its gate: what the wormhole brings runs on from the gate
      // through it, down into a red well on Nibiru's land (the user chose the iron door over a burned
      // breach and an iris). It rides up and down with Nibiru, but does not turn with it (the gate
      // does not turn); the gate bobs with Nibiru, so the door stays facing it
      {
        const dir = gc.clone().sub(np).normalize(), R = nib.shield.geometry.parameters.radius, ang = 0.31;
        nib.shield.material.uniforms.uHole.value.copy(dir);
        nib.shield.material.uniforms.uHoleC.value = Math.cos(ang);
        const door = new THREE.Group();
        door.position.copy(np);
        const ring = new THREE.Group();
        ring.position.copy(dir).multiplyScalar(R * Math.cos(ang));
        ring.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), dir);
        const rr = R * Math.sin(ang) + 0.05;
        const iron = new THREE.MeshStandardMaterial({ color: 0x2a1a1c, roughness: 0.4, metalness: 0.75, emissive: 0x120404 });
        ring.add(new THREE.Mesh(new THREE.TorusGeometry(rr, 0.15, 8, 40), iron));
        ring.add(new THREE.Mesh(new THREE.TorusGeometry(rr - 0.18, 0.05, 4, 40), new THREE.MeshBasicMaterial({ color: glow(0xff4a2a, 2.6) })));
        ring.add(new THREE.Mesh(new THREE.TorusGeometry(rr + 0.28, 0.05, 4, 40), iron));
        const lamp = new THREE.MeshBasicMaterial({ color: glow(0xff8a4a, 2.6) });
        const rivet = new THREE.SphereGeometry(0.07, 6, 4), bulb = new THREE.SphereGeometry(0.08, 6, 4);
        for (let i = 0; i < 12; i++) {
          const a = (i / 12) * TAU;
          const rv = new THREE.Mesh(rivet, iron);
          rv.position.set(Math.cos(a) * (rr + 0.14), Math.sin(a) * (rr + 0.14), 0.06);
          ring.add(rv);
          if (i % 3 === 0) {
            const l = new THREE.Mesh(bulb, lamp);
            l.position.set(Math.cos(a + 0.26) * (rr + 0.42), Math.sin(a + 0.26) * (rr + 0.42), 0.04);
            ring.add(l);
          }
        }
        bakeStatic(ring); // (its pieces drawn as one per material: 19 draw calls became 3)
        door.add(ring);
        // the stream: from the gate's heart, through the door, down to the land
        const g0 = gc.clone().sub(np).addScaledVector(dir, -0.3);
        const land = new THREE.Vector3(0, 0.35, 0).addScaledVector(dir, 0.6);
        const curve = new THREE.CatmullRomCurve3([g0, dir.clone().multiplyScalar(R), dir.clone().multiplyScalar(R - 1.2), land.clone().setY(land.y + 0.9), land], false, 'centripetal');
        const mat = wormholeMaterial(curve.getLength() * 4);
        door.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 40, 0.5, 12, false), mat));
        // (its two travelling lights: one set of points, one draw)
        const lights = [{ k: 0 }, { k: 0.5 }];
        const lightGeo = new THREE.BufferGeometry();
        lightGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(6), 3));
        const lightPts = new THREE.Points(lightGeo, new THREE.PointsMaterial({ map: softGlowTexture(), color: glow(0xff8a40, 1.3), size: 0.55, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
        lightPts.frustumCulled = false;
        door.add(lightPts);
        // the well where it lands: two red rings, breathing, and a glow (the two rings one mesh)
        const well = new THREE.Group();
        well.position.copy(land);
        const wm = new THREE.MeshBasicMaterial({ color: glow(0xff5a2a, 2.2), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
        well.add(new THREE.Mesh(new THREE.RingGeometry(0.5, 0.64, 32).rotateX(-Math.PI / 2), wm), new THREE.Mesh(new THREE.RingGeometry(0.92, 0.98, 32).rotateX(-Math.PI / 2), wm));
        bakeStatic(well);
        // (its soft glow went: the bloom already lights the two rings, and it was a draw of its own)
        const rings = [well.children[0]];
        door.add(well);
        sc.add(door);
        this.nibDoor = { g: door, isl: nib, mat, curve, lights, lightPts, rings };
      }
      this.universeObjs.push(wg);
    }
    // the rift plunges straight into the face of the torn mouth; a short bridge of light joins it to its
    // dome, in through its own door in the glass to the ring at its heart (it used to stop at the rim)
    const tEnd = this.rift.getPoint(1).sub(this.rift.getPoint(0.94)).normalize();
    mouth.lookAt(mouthPos.clone().sub(tEnd));
    const toMouth = mouthPos.clone().sub(C.D.pos).setY(0).normalize();
    roads.push({ curve: link(mouthPos.clone(), C.D.pos.clone().setY(C.D.pos.y + C.D.r * 0.31).addScaledVector(toMouth, 6), 0xff5a2a, 0.3, 0.8, 0), ends: [0] });
    this.buildFarDoors(roads);
    // lights travelling along the rift: the incoming fleet
    // (seven lights, one draw: an instanced mesh, its matrices set each frame; one by one they were
    // a draw each, as many as were in view)
    this.riftLights = [];
    this.riftLightMesh = new THREE.InstancedMesh(new THREE.SphereGeometry(0.35, 8, 6), new THREE.MeshBasicMaterial({ color: glow(0xffb070, 3), fog: false }), 7);
    this.riftLightMesh.frustumCulled = false;
    sc.add(this.riftLightMesh);
    this.universeObjs.push(this.riftLightMesh);
    for (let i = 0; i < 7; i++) this.riftLights.push({ k: i / 7 });
    // from far out (the view of every dome and beyond) the wormhole shows exactly as the roads
    // between the domes do: the same light path, sparks and glow (its own rings and lights are
    // specks from there); close in, its rings and lights take over again
    this.riftPath = makeLightPath(this.rift, { core: false, color: 0xff6a3a, alpha: 0.8, width: 0.5, halo: 2.2, comets: 2, spark: 4, speed: 34, anchors: false, segments: 80 });
    // (and the same flowing tube under it as those roads have, in place of the wormhole's own,
    // which even dimmed outshone a whole road some 25 times over)
    const farMat = bridgeMat(0xff6a3a, 0.5);
    this.bridgeMats.push(farMat);
    this.riftPath.group.add(new THREE.Mesh(new THREE.TubeGeometry(this.rift, 160, 0.5, 6, false), farMat));
    sc.add(this.riftPath.group);
    // solar flash wave
    this.flashRing = new THREE.Mesh(
      new THREE.RingGeometry(0.92, 1, 96).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: glow(0xfff0c0, 2.5), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })
    );
    this.flashRing.position.y = 0.3;
    sc.add(this.flashRing);
    this.solarT = 8;
    // comets
    this.comets = [];
    this.cometT = 3;
  }

  // Where each road of light goes in through a far dome's glass: a door of that dome's own kind, the
  // glass cut open inside it; and at each dome's heart the ring of light its roads end on
  buildFarDoors(roads) {
    this.farDoors = { spin: [], pulse: [] };
    const outside = (D, p) => {
      const l = p.clone().sub(D.pos);
      return l.y < 0 ? 1 : (l.x * l.x + l.z * l.z) / D.r ** 2 + (l.y * l.y) / (0.62 * D.r) ** 2 - 1;
    };
    const used = this.outer.map(() => 0), z = new THREE.Vector3(0, 0, 1);
    // (each dome's doors and ring in a group of their own, drawn only while that dome is near: from
    // our own dome they are a few pixels, and cost the map fourteen draw calls. See updateUniverse.)
    for (const O of this.outer) {
      O.fine = new THREE.Group();
      O.fine.visible = false;
      this.scene.add(O.fine);
    }
    for (const R of roads) {
      for (const di of R.ends) {
        const O = this.outer[di], D = O.D;
        let prev = outside(D, R.curve.getPoint(0)), hit = null;
        for (let k = 1; k <= 2000 && !hit; k++) {
          const p = R.curve.getPoint(k / 2000), s = outside(D, p);
          if (prev < 0 !== s < 0) hit = p;
          prev = s;
        }
        if (!hit || used[di] >= 3) continue;
        const l = hit.clone().sub(D.pos), N = new THREE.Vector3(l.x / D.r ** 2, l.y / (0.62 * D.r) ** 2, l.z / D.r ** 2).normalize();
        const door = farDoor(D.door, D.col);
        bakeStatic(door.g, door.pulse); // (its still pieces drawn as one per material; the breathing ones apart)
        door.g.scale.setScalar(1.35);
        door.g.position.copy(hit).addScaledVector(N, 0.1);
        door.g.quaternion.setFromUnitVectors(z, N);
        O.fine.add(door.g);
        this.farDoors.pulse.push(...door.pulse);
        O.mat.uniforms.uHoles.value[used[di]++].set(hit.x, hit.y, hit.z, 2.9);
      }
    }
    for (const O of this.outer) {
      const hub = new THREE.Group();
      hub.position.copy(O.D.pos).setY(O.D.pos.y + O.D.r * 0.31); // (half way up the dome, over its middle world)
      const ring = new THREE.Mesh(new THREE.TorusGeometry(6, 0.12, 4, 64), new THREE.MeshBasicMaterial({ color: glow(O.D.col, 2.4) }));
      ring.rotation.x = Math.PI / 2;
      hub.add(ring);
      hub.add(new THREE.Mesh(new THREE.OctahedronGeometry(0.9, 0), new THREE.MeshBasicMaterial({ color: glow(O.D.col, 2.2) })));
      const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: softGlowTexture(), color: glow(O.D.col, 1.2), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
      halo.scale.setScalar(7);
      bakeStatic(hub); // (ring and gem one mesh)
      hub.add(halo);
      O.fine.add(hub);
      this.farDoors.spin.push(hub);
    }
  }

  updateUniverse(dt, t) {
    // from under the sea at home, the far domes would seem to float inside our globe: hide them
    const cp = this.camera.position;
    const showFar = !(cp.y < -0.5 && cp.length() < 90 && this.domeView === null && !this.trip);
    for (const o of this.universeObjs) o.visible = showFar;
    for (const [oi, o] of this.outer.entries()) {
      o.sol.pulse = Math.max(0, (o.sol.pulse || 0) - dt * 0.8);
      o.sol.update(t + o.D.r, o.sol.pulse);
      // its doors and heart ring: only while the dome is near (within 3.2 of its own radii; a
      // little further before they rest again, so they do not flicker at the edge)
      if (o.fine) {
        // (and always for the dome being looked at or visited, however far the view is pulled back)
        o.fineOn = this.domeView === oi || this.atDome === oi || cp.distanceTo(o.D.pos) < o.D.r * (o.fineOn ? 3.6 : 3.2);
        o.fine.visible = showFar && o.fineOn;
        // (the holes in its glass come and go with its doors: from far off an empty hole with no door
        // in it read as a fault, and drawing the doors there would cost the phones their draws)
        const H = o.mat.uniforms.uHoles.value;
        if (!o.holeW) o.holeW = H.map((h) => h.w);
        for (const [i, h] of H.entries()) h.w = o.fine.visible ? o.holeW[i] : 0;
      }
    }
    this.tunMat.uniforms.uTime.value = t;
    this.riftSwirl.uniforms.uTime.value = t;
    if (this.sol) {
      this.solPulse = Math.max(0, this.solPulse - dt * 0.8);
      this.sol.update(t, Math.max(this.solPulse, heartbeat(t) * 0.35));
      this.plateMat.uniforms.uTime.value = t;
      this.roadMat.uniforms.uTime.value = t;
    }
    for (const m of this.bridgeMats) m.uniforms.uTime.value = t;
    for (const p of this.bridgePaths) p.update(t);
    const v = new THREE.Vector3();
    // the wormhole: its fire streams, its rings glide toward the mouth, its thread flickers
    if (this.wormMat) {
      this.wormMat.uniforms.uTime.value = t;
      if (this.portGlow) this.portGlow.uniforms.uTime.value = t;
      this.wormMat.uniforms.uCore.value = 0.7 + Math.random() * 0.3;
      const d = this._ringD || (this._ringD = new THREE.Object3D());
      // (paced by the clock, like the sparks on every other road: they used to creep on counters of
      // their own, about a pixel a second from far out, and looked stuck once the view moved)
      const rl = this.rift.getLength();
      this.wormRings.forEach((R, i) => {
        R.k = (i / 16 + (t * 9) / rl) % 1;
        this.rift.getPointAt(R.k, d.position);
        d.lookAt(this.rift.getPointAt(Math.min(1, R.k + 0.002), v));
        d.scale.setScalar(Math.max(0.01, Math.min(1, R.k * 25, (1 - R.k) * 25)));
        d.updateMatrix();
        this.wormRingMesh.setMatrixAt(i, d.matrix);
      });
      this.wormRingMesh.instanceMatrix.needsUpdate = true;
    }
    // the far domes' doors breathe, the rings at their hearts turn
    if (this.farDoors) {
      for (const h of this.farDoors.spin) h.rotation.y = t * 0.3;
      const s = 1 + 0.12 * Math.sin(t * 3);
      for (const p of this.farDoors.pulse) p.scale.setScalar(s);
    }
    // Nibiru's door: riding with Nibiru, its stream flowing in, its lights running down to the well
    if (this.nibDoor) {
      const D = this.nibDoor;
      D.g.visible = D.isl.g.visible && D.isl.shield.visible;
      D.isl.g.getWorldPosition(D.g.position);
      D.mat.uniforms.uTime.value = t;
      const LP = D.lightPts.geometry.attributes.position;
      for (const [i, L] of D.lights.entries()) {
        L.k = (L.k + dt * 0.25) % 1;
        D.curve.getPoint(L.k, v);
        LP.setXYZ(i, v.x, v.y, v.z);
      }
      LP.needsUpdate = true;
      const s = 1 + 0.12 * Math.sin(t * 3);
      for (const r of D.rings) r.scale.setScalar(s);
    }
    const riftFar = cp.distanceTo(this.rift.getPoint(0.5, v)) > 450;
    this.riftPath.group.visible = showFar && riftFar;
    this.wormGroup.visible = showFar && !riftFar;
    if (riftFar) this.riftPath.update(t);
    this.riftLightMesh.visible = showFar && !riftFar;
    const rd = this._riftD || (this._riftD = new THREE.Object3D());
    for (const [i, L] of this.riftLights.entries()) {
      // flowing in toward Nibiru at the road sparks' pace (34 a second), evenly spaced, at an even
      // speed along the curve
      L.k = 1 - ((i / this.riftLights.length + (t * 34) / this.rift.getLength()) % 1);
      this.rift.getPointAt(L.k, rd.position);
      rd.scale.setScalar(0.6 + Math.sin(t * 8 + L.k * 20) * 0.2);
      rd.updateMatrix();
      this.riftLightMesh.setMatrixAt(i, rd.matrix);
    }
    this.riftLightMesh.instanceMatrix.needsUpdate = true;
    // the Solar Flash: the dome's sun flares and a wave of light sweeps out over the worlds
    this.solarT -= dt;
    if (this.solarT <= 0) {
      this.solarT = rand(18, 26);
      this.solarWave = 0;
      // the Great Solar Flash is born in Sol, the black sun, and bursts up through the sea
      this.solPulse = 1.6;
    }
    if (this.solarWave !== undefined) {
      this.solarWave += dt;
      const k = this.solarWave / 2.2;
      this.flashRing.scale.setScalar(1 + k * 34);
      this.flashRing.material.opacity = Math.max(0, 1 - k) * 0.55;
      this.core.scale.setScalar(1 + Math.max(0, 1 - this.solarWave * 1.5) * 3);
      this.domeMat.uniforms.uFlash.value = Math.max(0, 1 - k);
      if (k >= 1) this.solarWave = undefined;
    } else this.domeMat.uniforms.uFlash.value = 0;
    // comets streak across the sky outside the dome
    this.cometT -= dt;
    if (this.cometT <= 0) {
      this.cometT = rand(3, 7);
      const a = rand(0, TAU), h = rand(40, 120);
      const from = new THREE.Vector3(Math.cos(a) * 260, h, Math.sin(a) * 260);
      const to = new THREE.Vector3(Math.cos(a + rand(0.8, 1.6)) * 260, h - rand(20, 60), Math.sin(a + rand(0.8, 1.6)) * 260);
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.9, 8, 6), new THREE.MeshBasicMaterial({ color: glow(0xdff6ff, 3), fog: false }));
      const tail = new THREE.Mesh(
        new THREE.ConeGeometry(0.9, 26, 8, 1, true).rotateX(Math.PI / 2).translate(0, 0, -13),
        new THREE.MeshBasicMaterial({ color: glow(0x9fd8ff, 1.4), transparent: true, opacity: 0.6, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })
      );
      head.add(tail);
      this.scene.add(head);
      head.position.copy(from);
      head.lookAt(to);
      this.comets.push({ head, from, to, t: 0, dur: rand(2.5, 4) });
    }
    for (const c of this.comets) {
      c.t += dt;
      c.head.position.lerpVectors(c.from, c.to, c.t / c.dur);
      if (c.t >= c.dur) {
        this.scene.remove(c.head);
        disposeTree(c.head); // (a comet every few seconds was never freed)
        c.done = true;
      }
    }
    this.comets = this.comets.filter((c) => !c.done);
  }

  // ------------------------------------------------------------ stargates
  buildGates() {
    this.runeTex = runeTexture();
    // the dome's inner radius at a given height (it is a squashed hemisphere)
    const domeR = (y) => 34 * Math.sqrt(Math.max(0, 1 - (y / (34 * 0.62)) ** 2));
    // a gate must also stand clear of every other world's shell and of the gates already placed
    // (Sirius' and Lyra's gates stood 3 apart, each poking into the other's shell; so did Saturn's and
    // Orion's)
    const shells = this.islands.filter((q) => q.shield && !q.w.vortex && !q.w.under && !q.w.onEarth);
    const placed = [];
    const clear = (isl, c) => shells.every((q) => q === isl || c.distanceTo(q.base) > q.w.r * 1.32 + 1.6) && placed.every((p) => c.distanceTo(p) > 5);
    // the way a world's gate faces out (avoid: a way already taken, kept 60 degrees clear of)
    const choose = (isl, avoid) => {
      const radial = new THREE.Vector3(isl.base.x, 0, isl.base.z);
      if (radial.lengthSq() < 0.01) radial.set(1, 0, 0);
      radial.normalize();
      // try outward, then inward, then sideways, then the slants between: the gate must stand inside
      // the dome, and clear; if no way is clear, the first inside the dome
      const tries = [radial, radial.clone().negate(), new THREE.Vector3(-radial.z, 0, radial.x), new THREE.Vector3(radial.z, 0, -radial.x)];
      for (const k of [1, -1, 3, -3]) tries.push(radial.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), (k * Math.PI) / 4));
      const free = tries.filter((d) => !avoid || d.dot(avoid) < 0.5);
      let out = null, inDome = null;
      for (const dir of free) {
        const p = isl.base.clone().addScaledVector(dir, isl.w.r + 2.8);
        if (Math.hypot(p.x, p.z) + 2 >= domeR(p.y + 2.6)) continue;
        inDome = inDome || dir;
        if (clear(isl, p.setY(p.y - 0.9 + 1.62 * 0.85))) {
          out = dir;
          break;
        }
      }
      out = out || inDome || free[0];
      placed.push(isl.base.clone().addScaledVector(out, isl.w.r + 2.8).setY(isl.base.y - 0.9 + 1.62 * 0.85));
      return out;
    };
    const make = (isl, out) => {
      const style = GATE_STYLES[isl.w.id] || GATE_STYLES.earth;
      const G = buildGate(style, this.runeTex);
      const base = isl.base.clone().addScaledVector(out, isl.w.r + 2.8);
      base.y -= 0.9;
      G.g.position.copy(base);
      G.g.lookAt(isl.base.x, base.y, isl.base.z);
      G.g.scale.setScalar(0.85);
      this.scene.add(G.g);
      return { ...G, out, base, open: 0, lv: style.open ? 1 : 0, always: !!style.open };
    };
    for (const isl of this.islands) {
      if (isl.w.vortex || isl.w.under || isl.w.onEarth) continue;
      const out = choose(isl, null);
      isl.gate = make(isl, out);
      // Nibiru's first gate is the rift's: the wormhole leaves through it, its funnel wraps it, and
      // ships came out into the funnel. So Nibiru has a stargate of its own as well, on another side,
      // for the ships that come and go (the user asked how ships went in and out with no gate)
      if (isl.w.id === 'nibiru') {
        isl.riftGate = isl.gate;
        isl.gate = make(isl, choose(isl, out));
      }
    }
    // gate traffic: ships of other races travel the network
    this.traffic = [];
    this.trafficT = 1.5;
    this._dummy = new THREE.Object3D();
  }

  // small craft: Draco wedge warships, Grey saucers, gold Anunnaki ships (from Nibiru)
  makeTrafficShip(kind) {
    const g = new THREE.Group();
    const body = new THREE.Group();
    g.add(body);
    const add = (geo, mat, x = 0, y = 0, z = 0) => {
      const m = new THREE.Mesh(geo, mat);
      m.position.set(x, y, z);
      body.add(m);
      return m;
    };
    // machined hulls (ships.js)
    const H = makeTrafficHull(kind);
    body.add(H.body);
    const engineColor = H.engineColor;
    if (H.ring) g.userData.ring = H.ring;
    // engine glow that stretches with speed
    const flame = new THREE.Mesh(
      new THREE.ConeGeometry(0.14, 1, 10, 1, true).rotateX(-Math.PI / 2).translate(0, 0, -0.5),
      new THREE.MeshBasicMaterial({ color: glow(engineColor, 2.4), transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    flame.position.z = kind === 'grey' ? -0.2 : -0.75;
    body.add(flame);
    g.userData.flame = flame;
    g.userData.body = body;
    g.scale.setScalar(1.15);
    return g;
  }

  // (G: which of a world's gates; only Nibiru has two, its stargate and the rift's gate)
  gateCenter(isl, out, G = isl.gate) {
    return out.copy(G.base).setY(G.base.y + 1.62 * 0.85 + Math.sin(this.t * 0.8 + isl.phase) * 0.25);
  }

  // ambient traffic: a small ship leaves one gate and enters another
  updateTraffic(dt) {
    this.trafficT -= dt;
    if (this.trafficT <= 0 && this.traffic.length < 3) {
      this.trafficT = rand(2.8, 5);
      // the Draco invasion streams from their gate to Earth's; gold ships come through Nibiru
      const r = Math.random();
      const invasion = r < 0.4, anunnaki = !invasion && r < 0.6;
      const pair = invasion ? ['draco', 'earth'] : anunnaki ? ['nibiru', Math.random() < 0.5 ? 'earth' : 'draco'] : ROUTES[Math.floor(Math.random() * ROUTES.length)];
      const A = invasion || anunnaki ? this.island(pair[0]) : this.island(Math.random() < 0.5 ? pair[0] : pair[1]);
      const B = invasion || anunnaki ? this.island(pair[1]) : this.island(A.w.id === pair[0] ? pair[1] : pair[0]);
      const busy = (isl) => (this.flight && (this.flight.from === isl || this.flight.to === isl)) || this.traffic.some((t) => t.A === isl || t.B === isl);
      if (A && B && A.gate && B.gate && !busy(A) && !busy(B)) {
        const kind = invasion ? 'draco' : anunnaki ? 'gold' : Math.random() < 0.5 ? 'draco' : 'grey';
        const m = this.makeTrafficShip(kind);
        m.visible = false;
        this.scene.add(m);
        this.traffic.push({ m, A, B, kind, t: 0, stage: 'dial', q: new THREE.Quaternion() });
        A.gate.open = 1;
      }
    }
    const v = new THREE.Vector3(), w = new THREE.Vector3();
    const look = (tr, target, rate) => {
      // smooth turning toward a point
      this._dummy.position.copy(tr.m.position);
      this._dummy.lookAt(target);
      tr.m.quaternion.slerp(this._dummy.quaternion, 1 - Math.exp(-rate * dt));
    };
    for (const tr of this.traffic) {
      tr.t += dt;
      const m = tr.m, fl = m.userData.flame;
      if (m.userData.ring) m.userData.ring.rotation.y += dt * 4;
      if (tr.stage === 'dial') {
        if (tr.t > 1.0) {
          // emerge slowly through the energy surface, then pick up speed
          tr.stage = 'emerge';
          tr.t = 0;
          tr.a = this.gateCenter(tr.A, new THREE.Vector3());
          tr.b = tr.a.clone().addScaledVector(tr.A.gate.out, 2.6);
          m.position.copy(tr.a);
          this._dummy.position.copy(tr.a);
          this._dummy.lookAt(tr.b);
          m.quaternion.copy(this._dummy.quaternion);
          m.visible = true;
          tr.A.gate.flare.material.opacity = 0.9;
        }
      } else if (tr.stage === 'emerge') {
        const k = Math.min(1, tr.t / 1.3);
        m.position.lerpVectors(tr.a, tr.b, 1 - (1 - k) * (1 - k));
        m.scale.setScalar(1.15 * Math.min(1, 0.3 + k * 1.4));
        fl.scale.set(1, 1, 0.4 + k * 0.6);
        if (k >= 1) {
          tr.stage = 'cruise';
          tr.t = 0;
          const p0 = m.position.clone();
          const front = this.gateCenter(tr.B, new THREE.Vector3()).addScaledVector(tr.B.gate.out, 3.4);
          const p1 = p0.clone().addScaledVector(tr.A.gate.out, 6).setY(p0.y + 3);
          const p2 = front.clone().addScaledVector(tr.B.gate.out, 6).setY(front.y + 3);
          tr.curve = new THREE.CubicBezierCurve3(p0, p1, p2, front);
          tr.dur = clamp(tr.curve.getLength() / 9, 2.5, 7);
          if (!tr.A.gate.always) tr.A.gate.open = 0;
        }
      } else if (tr.stage === 'cruise') {
        // ease in and out along the path; bank into the turns
        const k = Math.min(1, tr.t / tr.dur);
        const e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
        tr.curve.getPoint(e, v);
        tr.curve.getPoint(Math.min(1, e + 0.02), w);
        const prevYaw = Math.atan2(m.position.x - v.x, m.position.z - v.z);
        m.position.copy(v);
        look(tr, w, 6);
        const speed = Math.sin(k * Math.PI);
        fl.scale.set(1, 1, 0.5 + speed * 1.8);
        if (tr.kind !== 'grey') {
          const yaw = Math.atan2(w.x - v.x, w.z - v.z);
          const turn = angleLerp(0, yaw - prevYaw - Math.PI, 1);
          m.userData.body.rotation.z = damp(m.userData.body.rotation.z, clamp(turn * 8, -0.6, 0.6), 4, dt);
        } else m.userData.body.rotation.x = damp(m.userData.body.rotation.x, speed * 0.25, 3, dt);
        if (k > 0.6) tr.B.gate.open = 1; // the far gate starts dialling as they approach
        if (k >= 1) {
          tr.stage = 'hold';
          tr.t = 0;
          tr.hold = m.position.clone();
        }
      } else if (tr.stage === 'hold') {
        // stop in front of the gate, line up, wait for it to open
        const c = this.gateCenter(tr.B, v);
        look(tr, c, 3);
        m.position.copy(tr.hold);
        m.position.y += Math.sin(tr.t * 3) * 0.08;
        m.userData.body.rotation.z = damp(m.userData.body.rotation.z, 0, 4, dt);
        m.userData.body.rotation.x = damp(m.userData.body.rotation.x, 0, 4, dt);
        fl.scale.set(1, 1, 0.35);
        if (tr.t > 1.1 && tr.B.gate.lv > 0.8) {
          tr.stage = 'enter';
          tr.t = 0;
          tr.a = m.position.clone();
        }
      } else if (tr.stage === 'enter') {
        // accelerate into the energy surface; it flares as the ship passes through
        const k = Math.min(1, tr.t / 0.6);
        const c = this.gateCenter(tr.B, v);
        m.position.lerpVectors(tr.a, c, k * k * k);
        fl.scale.set(1, 1, 0.6 + k * 3);
        m.scale.set(1.15 * (1 - k * 0.5), 1.15 * (1 - k * 0.5), 1.15 * (1 + k * 1.5));
        if (k >= 1) {
          tr.done = true;
          tr.B.gate.flare.material.opacity = 1;
          this.scene.remove(m);
          disposeTree(m); // (a passing ship's hull was never freed)
          const B = tr.B;
          setTimeout(() => {
            if (!B.gate.always && !(this.flight && (this.flight.to === B || this.flight.from === B)) && !this.traffic.some((t) => t.A === B || t.B === B)) B.gate.open = 0;
          }, 900);
        }
      }
    }
    this.traffic = this.traffic.filter((t) => !t.done);
  }
  gateFront(isl, out, G = isl.gate) {
    return this.gateCenter(isl, out, G).addScaledVector(G.out, -2.2);
  }

  makeIsland(w) {
    const g = new THREE.Group();
    g.position.set(...w.pos);
    this.scene.add(g);
    if (w.vortex) return this.makeVortex(w, g);
    const sealed = !w.open;
    const r = w.r;
    const pal = (PAL[w.id] || PAL.moon).map((c, i) => (i < 5 ? new THREE.Color(c) : c));
    // (a world that moved keeps the land it had: its seed is the one its old place gave it)
    const seed = w.seed ?? w.pos[0] * 3.1 + w.pos[2] * 1.7;

    const rockMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, flatShading: true });
    let moon = null, crown = null;
    if (w.id === 'moon') moon = this.moonOrb(g, r);
    else if (w.id === 'maldek') {
      for (let i = 0; i < 11; i++) {
        const geo = new THREE.DodecahedronGeometry(rand(0.35, 1.0), 1);
        this.roughen(geo, 0.25, seed + i, 0x4b4560, 0x6b6580);
        const rock = new THREE.Mesh(geo, rockMat);
        const a = (i / 11) * TAU;
        rock.position.set(Math.cos(a) * r * 0.85, rand(-0.7, 0.7), Math.sin(a) * r * 0.85);
        g.add(rock);
      }
      // a broad flat shard under each stage's pin (the pins stand on the ring, not in the gap)
      for (const mid of w.missions || []) {
        const [sx, sz] = w.sites[mid];
        const geo = new THREE.DodecahedronGeometry(0.62, 1);
        this.roughen(geo, 0.18, seed + sx * 7 + sz * 3, 0x55506a, 0x7a7490);
        geo.scale(1.2, 0.55, 1.2);
        const rock = new THREE.Mesh(geo, rockMat);
        rock.position.set(sx, 0.2, sz);
        g.add(rock);
      }
    } else {
      const parts = w.id === 'pleiades'
        ? Array.from({ length: 7 }, (_, i) => ({ x: i ? Math.cos((i / 7) * TAU) * r * 0.75 : 0, z: i ? Math.sin((i / 7) * TAU) * r * 0.75 : 0, r: 0.8, y: rand(-0.4, 0.4) }))
        : [{ x: 0, z: 0, r, y: 0 }];
      for (const p of parts) this.terrainDisc(g, p, pal, seed + p.x * 5, rockMat, w);
    }
    // every world has its own sun and moon, dancing a figure of eight over the land and lighting it
    const lum = !w.under && !w.onEarth ? this.makeLuminaries(w, g, r, rockMat) : null;

    const gold = new THREE.MeshStandardMaterial({ color: 0xe0b85c, roughness: 0.35, metalness: 0.5 });
    if (w.id === 'earth' || w.id === 'mars') {
      for (let i = 0; i < 3; i++) {
        const p = new THREE.Mesh(new THREE.ConeGeometry(0.34 - i * 0.06, 0.45 - i * 0.07, 4), gold);
        p.rotation.y = Math.PI / 4;
        if (w.id === 'earth') {
          // at Giza, beside the first stage
          const [gx, gz] = earthSiteXZ('E1', r);
          p.scale.setScalar(0.6);
          p.position.set(gx + 0.35 + i * 0.26, 0.3, gz + 0.3 - i * 0.12);
        } else p.position.set(-0.9 + i * 0.5, 0.42, 0.9 - i * 0.28);
        g.add(p);
      }
    }
    let clouds = null;
    if (w.id === 'earth') {
      // a thin veil of cloud drifting over the land, in the same day and night
      const cloudMat = new THREE.MeshStandardMaterial({ map: cloudTexture(), color: 0xffffff, roughness: 1, transparent: true, opacity: 0.6, depthWrite: false });
      if (lum) lumPatch(cloudMat, lum.U);
      clouds = new THREE.Mesh(new THREE.CircleGeometry(r * 0.96, 72).rotateX(-Math.PI / 2), cloudMat);
      clouds.position.y = 1.0;
      g.add(clouds);
    }
    if (w.id === 'saturn') {
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(r * 1.3, r * 1.6, 96).rotateX(-Math.PI / 2 + 0.3),
        new THREE.MeshBasicMaterial({ color: glow(0xf0d9a8, 0.9), transparent: true, opacity: 0.28, side: THREE.DoubleSide, depthWrite: false })
      );
      g.add(ring);
    }
    if (w.id === 'draco') {
      const spikeGeo = new THREE.ConeGeometry(0.2, 1.3, 5);
      for (let i = 0; i < 8; i++) {
        const s = new THREE.Mesh(spikeGeo, new THREE.MeshStandardMaterial({ color: 0x24502a, flatShading: true }));
        const a = rand(0, TAU), rr = rand(0.6, r * 0.8);
        s.position.set(Math.cos(a) * rr, 0.6, Math.sin(a) * rr);
        s.scale.y = rand(0.6, 1.3);
        g.add(s);
      }
    }
    if (w.under) this.underDecor(w, g, r);
    if (w.id === 'nibiru') {
      // a crown of crystal shards orbiting the wandering world: all pointing outward, on a thread of light
      const shardMat = crystalMaterial(0xb070ff, 1.4);
      const orbit = new THREE.Group();
      orbit.position.y = 0.35;
      g.add(orbit);
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * TAU, big = i % 2 === 0;
        const s = new THREE.Mesh(crystalPoint(big ? 0.95 : 0.55, big ? 0.13 : 0.09, i + 3), shardMat);
        s.position.set(Math.cos(a) * r * 1.38, 0, Math.sin(a) * r * 1.38);
        s.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(Math.cos(a), 0.45, Math.sin(a)).normalize());
        orbit.add(s);
      }
      orbit.add(new THREE.Mesh(new THREE.TorusGeometry(r * 1.38, 0.018, 6, 160).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: glow(0xc9a0ff, 1.6), transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false })));
      // (the shards never move within the crown, which turns as one: one mesh, 16 draws to 1)
      bakeStatic(orbit, [], [shardMat]);
      crown = orbit;
    }

    // atmosphere ring
    const halo = new THREE.Mesh(
      new THREE.TorusGeometry(r * 1.08, 0.026, 4, 96),
      new THREE.MeshBasicMaterial({ color: glow(w.open ? 0x6fe7ff : w.next ? 0xffb86b : 0x8a7bff, w.open ? 1.7 : 1.2), transparent: true, opacity: 0.75 })
    );
    halo.rotation.x = Math.PI / 2;
    halo.position.y = 0.35;
    g.add(halo);

    // every world sits inside a shimmering shield with a live energy grid: violet when sealed,
    // amber for the next chapter, and cyan for an open world like Earth
    let shield = null;
    {
      shield = new THREE.Mesh(
        new THREE.SphereGeometry(r * 1.32, 32, 20),
        new THREE.ShaderMaterial({
          transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
          uniforms: { uTime: { value: 0 }, uFlash: { value: 0 }, uBeat: { value: 0 }, uC: { value: w.open ? new THREE.Color(0x6fe7ff) : w.next ? new THREE.Color(0xffb86b) : sealedTint(w.color) } },
          vertexShader: 'varying vec3 vN; varying vec3 vV; varying vec3 vP; void main(){ vec4 wp = modelMatrix * vec4(position,1.0); vP = position; vN = normalize(mat3(modelMatrix) * normal); vV = normalize(cameraPosition - wp.xyz); gl_Position = projectionMatrix * viewMatrix * wp; }',
          fragmentShader: `uniform float uTime; uniform float uFlash; uniform float uBeat; uniform vec3 uC; varying vec3 vN; varying vec3 vV; varying vec3 vP;
            void main(){
              float f = pow(max(0.0, 1.0 - abs(dot(vN, vV))), 2.0);
              vec3 p = normalize(vP);
              // a live energy grid: lines of latitude and longitude, with pulses of power running along them
              float la = asin(clamp(p.y, -1.0, 1.0)), lo = atan(p.z, p.x);
              float gu = la / 3.14159265 * 10.0, gv = lo / 6.2831853 * 18.0;
              float pole = 1.0 - smoothstep(0.8, 0.97, abs(p.y));
              float wu = max(fwidth(gu) * 1.2, 0.004), wv = max(min(fwidth(gv), 0.2) * 1.2, 0.004);
              float gLat = 1.0 - smoothstep(0.0, wu, abs(fract(gu + 0.5) - 0.5));
              float gLon = (1.0 - smoothstep(0.0, wv, abs(fract(gv + 0.5) - 0.5))) * pole;
              float runLon = gLon * smoothstep(0.82, 1.0, sin(la * 5.0 - uTime * 2.6 + floor(gv + 0.5) * 1.9));
              float runLat = gLat * smoothstep(0.86, 1.0, sin(lo * 6.0 + uTime * 2.1 + floor(gu + 0.5) * 2.7));
              float node = gLat * gLon * (0.6 + 0.4 * sin(uTime * 3.0 + floor(gu + 0.5) * 3.1 + floor(gv + 0.5)));
              float lines = max(gLat, gLon) * 0.55 + (runLon + runLat) * 2.2 + node * 1.6;
              // the grid breathes in time with the heart of Sol
              float pulse = 0.72 + 0.15 * sin(uTime * 1.5 + p.y * 4.0) + uBeat * 0.5;
              lines *= 1.0 + uBeat * 0.9;
              // flare: a bright band sweeps over the shield when it is inspected
              float sweep = (1.0 - smoothstep(0.0, 0.25, abs(p.y - (1.0 - uFlash * 2.2)))) * uFlash;
              gl_FragColor = vec4(uC * (1.4 + sweep * 2.0 + lines * 0.6), (f * 0.34 + lines * (0.17 + uFlash * 0.3)) * pulse + sweep * 0.5);
            }`,
        })
      );
      // Nibiru, the wanderer: its own shell, black glass over a hexagonal grid of crimson veins; dark
      // storms roll through it, pulses of red race out from its rift, and it beats like a heart
      if (w.id === 'nibiru') shield.material = nibiruShell(shield.material.uniforms);
      // Draco, the coiled one: a shell of black-green scales, venom light along their edges, a coil
      // sliding round it, and a slit eye that opens now and then
      if (w.id === 'draco') shield.material = dracoShell(shield.material.uniforms);
      holeShell(shield.material); // (the roads of light come in through doors: see buildRouteDoors)
      g.add(shield);
    }

    // sealed worlds show a glowing seal rune when inspected
    let seal = null;
    if (sealed) {
      seal = new THREE.Sprite(new THREE.SpriteMaterial({ map: sealTexture(), color: glow(w.next ? 0xffb86b : 0xb59bff, 1.6), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
      seal.scale.setScalar(r * 1.6);
      seal.position.y = r * 1.32 + 0.6; // above the world's sky, so its suns and moons stay in view
      g.add(seal);
    }

    // mission sites on open worlds: light pillars you can tap
    const pins = [];
    if (w.sites && w.open) {
      for (const mid of w.missions) {
        const [px, pz] = w.id === 'earth' ? earthSiteXZ(mid, r) : w.sites[mid];
        const pg = new THREE.Group();
        pg.position.set(px, 0.55, pz);
        const gemMat = new THREE.MeshBasicMaterial({ color: glow(0x6fe7ff, 2.5) });
        const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.15, 0), gemMat);
        gem.scale.set(1, 1.7, 1);
        gem.position.y = 1.2;
        pg.add(gem);
        const beamMat = new THREE.MeshBasicMaterial({ color: glow(0x6fe7ff, 1.4), transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false });
        const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.06, 2.4, 8, 1, true), beamMat);
        beam.position.y = 1.2;
        pg.add(beam);
        const ringMat = new THREE.MeshBasicMaterial({ color: glow(0x6fe7ff, 2), transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false });
        const ring = new THREE.Mesh(new THREE.RingGeometry(0.3, 0.335, 40).rotateX(-Math.PI / 2), ringMat);
        ring.position.y = 0.05;
        pg.add(ring);
        const hit = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 2.8, 8), new THREE.MeshBasicMaterial({ visible: false }));
        hit.position.y = 1.2;
        hit.userData = { id: w.id, mission: mid };
        pg.add(hit);
        g.add(pg);
        this.pinPicks = this.pinPicks || [];
        this.pinPicks.push(hit);
        pins.push({ mid, g: pg, gem, gemMat, beamMat, ringMat, ring });
      }
    }

    const pick = new THREE.Mesh(new THREE.SphereGeometry(r * 1.35, 8, 6), new THREE.MeshBasicMaterial({ visible: false }));
    pick.userData.id = w.id;
    g.add(pick);
    this.pickables.push(pick);
    if (w.onEarth) {
      // the Moon flies inside Earth's own grid: no shield or ring of its own
      shield.visible = false;
      halo.visible = false;
      this.moonPick = pick;
      // on the orb itself (moonOrb lifts it 1.0 over the group): the pick used to sit under it, so a
      // pointer on the Moon's face found a stage pin there instead
      pick.position.y = 1.0;
      // its light on Earth's land comes from Earth's own day and night now, not from a lamp
      g.traverse((o) => o.isPointLight && (o.visible = false));
    }
    return { w, g, halo, shield, seal, pins, moon, crown, lum, clouds, base: g.position.clone(), phase: Math.random() * 10 };
  }

  // Each world's own sky (SKIES in data.js): its suns and moons, how they move, how dark its night is.
  // Every light lights the land under it, in its own colour. Earth's moon is the Moon itself.
  makeLuminaries(w, g, r, rockMat) {
    const earth = w.id === 'earth';
    const SK = SKIES[w.id] || SKIES.default;
    const far = () => new THREE.Vector3(1e5, 0, 1e5);
    const U = {
      // the first sun and moon (for the Sun's tag, the trial's dive, the Moon over Earth)
      uSunW: { value: new THREE.Vector3() }, uMoonW: { value: new THREE.Vector3() },
      uSuns: { value: [far(), far(), far()] }, uSunK: { value: [0, 0, 0] }, uSunC: { value: [new THREE.Color(), new THREE.Color(), new THREE.Color()] },
      uMoons: { value: [far(), far(), far()] }, uMoonK: { value: [0, 0, 0] }, uMoonC: { value: [new THREE.Color(), new THREE.Color(), new THREE.Color()] },
      uSunR: { value: r * (earth ? 0.62 : 0.5) }, uMoonR: { value: r * (earth ? 0.5 : 0.38) }, uNight: { value: SK.night ?? 0.28 },
    };
    g.traverse((o) => {
      if (o.isMesh && o.material && o.material.isMeshStandardMaterial && o.material !== rockMat) lumPatch(o.material, U);
    });
    const tex = softGlowTexture();
    const disc = earth ? WORLDS.find((x) => x.id === 'moon').r * 0.65 : r * 0.08;
    const add = (grp, map, col, k, size, blend = true) => {
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map, color: glow(col, k), transparent: true, blending: blend ? THREE.AdditiveBlending : THREE.NormalBlending, depthWrite: false }));
      sp.scale.setScalar(size);
      grp.add(sp);
      return sp;
    };
    // the suns: a golden (or blue, or red) disc, a corona of turning rays, a soft glow
    const suns = SK.suns.slice(0, 3).map((S, i) => {
      const col = S.col ?? 0xffc35c, size = S.size ?? 1, d = disc * size, k = clamp(size, 0.6, 1.4);
      const grp = new THREE.Group();
      // (its disc, its rays and its two glows painted into one picture, one sprite: a sun was four draw calls,
      // the map has fifteen suns, and phones choke on draw calls. The glows are round, so the whole
      // still turns with the rays.)
      const layers = [[S.haze ? 0.22 : earth ? 0.5 : 0.8, d * (earth ? 6 : 7.5)], [0.16, r * 0.65 * k * (S.haze ? 1.5 : 1)], [S.haze ? 1.0 : 0.85, r * 0.36 * k * (S.haze ? 1.7 : 1)]];
      const full = Math.max(...layers.map((q) => q[1])), K = 1.3, cv = document.createElement('canvas');
      cv.width = cv.height = 256;
      const cx = cv.getContext('2d');
      cx.globalCompositeOperation = 'lighter';
      cx.globalAlpha = Math.min(1, layers[0][0] / K);
      const rs = (layers[0][1] / full) * 256;
      cx.drawImage(sunRaysTexture().image, 128 - rs / 2, 128 - rs / 2, rs, rs);
      cx.globalAlpha = 1;
      for (const [gk, gs] of layers.slice(1)) {
        const gr = cx.createRadialGradient(128, 128, 0, 128, 128, (gs / full) * 128);
        gr.addColorStop(0, `rgba(255,255,255,${Math.min(1, (0.9 * gk) / K)})`);
        gr.addColorStop(0.25, `rgba(255,255,255,${(0.35 * gk) / K})`);
        gr.addColorStop(1, 'rgba(255,255,255,0)');
        cx.fillStyle = gr;
        cx.fillRect(0, 0, 256, 256);
      }
      // the disc itself, soft at its edge
      const dr = (d / full) * 256, dg = cx.createRadialGradient(128, 128, dr * 0.86, 128, 128, dr * 1.04);
      dg.addColorStop(0, 'rgba(255,255,255,1)');
      dg.addColorStop(1, 'rgba(255,255,255,0)');
      cx.fillStyle = dg;
      cx.fillRect(0, 0, 256, 256);
      const rays = add(grp, new THREE.CanvasTexture(cv), col, K, full);
      g.add(grp);
      U.uSunK.value[i] = clamp(0.55 + size * 0.45, 0.6, 1.25);
      if (earth) U.uSunC.value[i].setRGB(1.0, 0.8, 0.48);
      else U.uSunC.value[i].set(col).lerp(new THREE.Color(0xffcc7a), 0.3);
      return { g: grp, rays, S, rad: d, col };
    });
    if (earth && suns[0]) {
      const pick = new THREE.Mesh(new THREE.SphereGeometry(disc * 2.4, 8, 6), new THREE.MeshBasicMaterial({ visible: false }));
      suns[0].g.add(pick);
      this.sunPick = pick;
    }
    // the moons: a silver (or golden, or blood-red) crescent with a cool halo
    const moons = earth ? [] : SK.moons.slice(0, 3).map((M, i) => {
      const col = M.col ?? 0xeef4ff, size = M.size ?? 1;
      const grp = new THREE.Group();
      add(grp, tex, new THREE.Color(col).lerp(new THREE.Color(0x8fb4ff), 0.5).getHex(), 0.45, r * 0.28 * Math.max(0.6, size));
      add(grp, moonFaceTexture(), col, 1.1, disc * 3.0 * Math.max(0.45, size), false);
      g.add(grp);
      U.uMoonK.value[i] = clamp(0.5 + size * 0.5, 0.5, 1.1);
      U.uMoonC.value[i].set(col).lerp(new THREE.Color(0x8cb8ff), 0.45);
      return { g: grp, M, phase: rand(0, TAU), rad: disc * 1.1 * Math.max(0.45, size), col: 0xbfd8ff };
    });
    // every sun and moon over another world can be tapped: its card, and its trial once there is one
    // (Earth's Sun has its own pick above; Earth's Moon is a world of its own)
    if (!earth) {
      for (const [kind, list] of [['sun', suns], ['moon', moons]]) {
        list.forEach((L, i) => {
          const B = L.S || L.M, size = B.size ?? 1;
          const pick = new THREE.Mesh(new THREE.SphereGeometry(Math.max(disc * 2.6 * size, r * 0.14), 8, 6), new THREE.MeshBasicMaterial({ visible: false }));
          pick.userData = { lum: true, world: w.id, kind, i, name: B.name || (kind === 'sun' ? 'Sun' : 'Moon') };
          L.g.add(pick);
          (this.lumPicks = this.lumPicks || []).push(pick);
        });
      }
    }
    if (earth) {
      // the Moon (a world of its own) lights Earth's land too
      U.uMoonK.value[0] = 1;
      U.uMoonC.value[0].setRGB(0.55, 0.72, 1.0);
    }
    const a = r * (earth ? 300 / MAP_HALF : 0.62), h = r * 0.78, pts = [];
    for (let i = 0; i <= 160; i++) {
      const s = (i / 160) * TAU, dd = 1 + Math.sin(s) ** 2;
      pts.push(new THREE.Vector3((a * Math.cos(s)) / dd, 0, (a * Math.sin(s) * Math.cos(s)) / dd));
    }
    const path = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: glow(0xffe6b0, 1.2), transparent: true, opacity: 0.3, depthWrite: false }));
    path.position.y = h;
    path.visible = SK.dance !== 'belt';
    g.add(path);
    return { U, SK, suns, moons, sun: suns[0] ? suns[0].g : null, path, moonLocal: new THREE.Vector3(), a, h, r, ph: rand(0, TAU), sp: 0.12 };
  }

  // how each world's lights move: along the figure of eight (a lemniscate), in pairs and trios,
  // as the Belt's sweeping row, or each moon on a circle of its own
  danceLuminaries(isl, t) {
    const L = isl.lum, k = t * L.sp + L.ph, U = L.U, SK = L.SK;
    for (const s of L.suns) s.rays.material.rotation = t * 0.12;
    const fig = (u, out) => {
      const s = Math.sin(u), c = Math.cos(u), dd = 1 + s * s;
      return out.set((L.a * c) / dd, L.h + Math.cos(u * 2) * L.h * 0.08, (L.a * s * c) / dd);
    };
    const earth = isl.w.id === 'earth';
    if (earth) {
      // Earth's sky keeps the same clock as its map inside: the sun and the Moon stand where they stand there
      const K = earthSky(performance.now() / 1000, this._sky || (this._sky = {})), sc = L.r / MAP_HALF;
      const [sx, sz] = lemXZ(K.s, K.phi, L.a / sc), [mx, mz] = lemXZ(K.s + Math.PI / 2, K.phi, L.a / sc);
      L.suns[0].g.position.set(sx * sc, L.h, sz * sc);
      L.moonLocal.set(mx * sc, L.h * 0.92, mz * sc);
      L.path.rotation.y = K.phi;
    } else {
      const n = L.suns.length, c = this._lc || (this._lc = new THREE.Vector3());
      if (SK.dance === 'belt') {
        // the Belt: three suns in a row, turning slowly round the middle like the hand of a clock
        const ang = t * 0.16 + L.ph, gap = L.r * 0.32;
        L.suns.forEach((s, i) => s.g.position.set(Math.cos(ang) * (i - 1) * gap, L.h, Math.sin(ang) * (i - 1) * gap));
      } else if (n) {
        fig(k, c);
        if (n === 2) {
          // a pair: the big sun near the middle, the small one swinging wide round it
          const ang = t * 1.1, d = L.r * 0.3;
          L.suns[0].g.position.set(c.x + Math.cos(ang) * d * 0.28, c.y, c.z + Math.sin(ang) * d * 0.28);
          L.suns[1].g.position.set(c.x - Math.cos(ang) * d, c.y + Math.sin(ang * 0.5) * d * 0.15, c.z - Math.sin(ang) * d);
        } else if (n === 3) {
          // a trio: a turning triangle of suns
          const ang = t * 0.7, d = L.r * 0.22;
          L.suns.forEach((s, i) => {
            const aa = ang + (i * TAU) / 3;
            s.g.position.set(c.x + Math.cos(aa) * d, c.y + Math.sin(aa * 2) * d * 0.12, c.z + Math.sin(aa) * d);
          });
        } else L.suns[0].g.position.copy(c);
      }
      // the moons: each on its own circle, or opposite the suns on the eight
      L.moons.forEach((m, i) => {
        const M = m.M;
        if (M.ring) {
          const aa = t * 0.3 * (M.speed || 1) + m.phase;
          m.g.position.set(Math.cos(aa) * L.r * M.ring, L.h * (0.7 + i * 0.07), Math.sin(aa) * L.r * M.ring);
        } else fig(k + Math.PI + i * 0.6, m.g.position);
      });
    }
    // where the lights stand, for the land under them
    L.suns.forEach((s, i) => s.g.getWorldPosition(U.uSuns.value[i]));
    if (L.suns.length) U.uSunW.value.copy(U.uSuns.value[0]);
    if (earth) {
      isl.g.localToWorld(U.uMoons.value[0].copy(L.moonLocal));
      U.uMoonW.value.copy(U.uMoons.value[0]);
      (this.earthMoonW || (this.earthMoonW = new THREE.Vector3())).copy(U.uMoonW.value);
    } else {
      L.moons.forEach((m, i) => m.g.getWorldPosition(U.uMoons.value[i]));
      if (L.moons.length) U.uMoonW.value.copy(U.uMoons.value[0]);
    }
  }

  // the Moon is no rock: it is the luminary of the night, a lamp of cold plasma that
  // mirrors the Earth (its face shows Earth's lands, reversed) and lights the worlds near it
  moonOrb(g, r) {
    const R = r * 0.65;
    const mat = new THREE.ShaderMaterial({
      uniforms: { uTime: { value: 0 }, uMap: { value: moonOrbTexture() } },
      vertexShader: `varying vec3 vL; varying vec3 vN; varying vec3 vV;
        void main(){
          vL = normalize(position);
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vN = normalize(mat3(modelMatrix) * normal);
          vV = normalize(cameraPosition - wp.xyz);
          gl_Position = projectionMatrix * viewMatrix * wp;
        }`,
      fragmentShader: `uniform float uTime; uniform sampler2D uMap; varying vec3 vL; varying vec3 vN; varying vec3 vV; ${NOISE_GLSL}
        void main(){
          float n = fb(vL * 2.2 + vec3(0.0, uTime * 0.12, uTime * 0.08));
          float n2 = fb(vL * 5.0 - vec3(uTime * 0.25, 0.0, 0.0));
          vec3 c = mix(vec3(0.6, 0.64, 0.72), vec3(0.88, 0.9, 0.96), n) * (0.86 + 0.18 * n2);
          // darker seas of old lava, and pocked craters
          c *= 0.78 + 0.22 * smoothstep(0.32, 0.62, fb(vL * 3.1 + 7.0));
          c *= 0.9 + 0.1 * smoothstep(0.45, 0.55, fb(vL * 11.0 + 3.0));
          // Earth's map wrapped round the whole orb: the north at the top, the ice wall at the bottom
          float th = acos(clamp(vL.y, -1.0, 1.0)) / 3.14159265, az = atan(vL.z, vL.x);
          float land = texture2D(uMap, 0.5 + vec2(cos(az), sin(az)) * th * 0.49).r;
          // the Earth's map, mirrored in it: only a faint glow of light
          c += vec3(0.1, 0.12, 0.16) * smoothstep(0.3, 0.8, land);
          float f = pow(clamp(1.0 - dot(vN, vV), 0.0, 1.0), 2.2);
          c += vec3(0.55, 0.7, 1.0) * f * 0.6;
          gl_FragColor = vec4(c, 1.0);
        }`,
    });
    const orb = new THREE.Mesh(new THREE.SphereGeometry(R, 48, 32), mat);
    orb.position.y = 1.0;
    g.add(orb);
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: softGlowTexture(), color: glow(0xbcd4ff, 0.45), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
    halo.scale.setScalar(R * 3.4);
    halo.position.copy(orb.position);
    g.add(halo);
    const light = new THREE.PointLight(0xbcd4ff, 7, 18, 2);
    light.position.copy(orb.position);
    g.add(light);
    return mat;
  }

  // what each people of the hollow realm builds
  underDecor(w, g, r) {
    const at = (a, rr, y) => new THREE.Vector3(Math.cos(a) * rr, y, Math.sin(a) * rr);
    if (w.id === 'crystal') {
      const m = crystalMaterial(0x7fd8f0, 1.2);
      for (let i = 0; i < 8; i++) {
        const h = rand(0.9, 2.4);
        const s = new THREE.Mesh(i ? crystalPoint(h, 0.17, i + 1) : crystalCluster(4, 7, 2.6), m);
        s.position.copy(at(rand(0, TAU), i ? rand(0.5, r * 0.75) : 0, 0.3));
        s.rotation.set(rand(-0.15, 0.15), rand(0, TAU), rand(-0.15, 0.15));
        g.add(s);
      }
    } else if (w.id === 'giants') {
      const stone = new THREE.MeshStandardMaterial({ color: 0x9a8a72, roughness: 0.9, flatShading: true });
      for (let i = 0; i < 4; i++) {
        const c = new THREE.Mesh(new THREE.BoxGeometry(0.32, 2.2, 0.32), stone);
        c.position.set(i < 2 ? -0.7 : 0.7, 1.4, i % 2 ? -0.5 : 0.5);
        g.add(c);
      }
      const lintel = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.3, 1.5), stone);
      lintel.position.y = 2.6;
      g.add(lintel);
    } else if (w.id === 'telepaths') {
      const stem = new THREE.MeshStandardMaterial({ color: 0xd8c8ff, roughness: 0.7 });
      const cap = new THREE.MeshBasicMaterial({ color: glow(0xc9a8ff, 1.5) });
      for (let i = 0; i < 7; i++) {
        const h = rand(0.5, 1.2), p = at(rand(0, TAU), rand(0.3, r * 0.75), 0.45);
        const s = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.08, h, 5), stem);
        s.position.copy(p).setY(p.y + h / 2);
        const c = new THREE.Mesh(new THREE.SphereGeometry(rand(0.22, 0.4), 10, 6, 0, TAU, 0, Math.PI / 2), cap);
        c.position.copy(p).setY(p.y + h);
        g.add(s, c);
      }
    } else if (w.id === 'keepers') {
      const leaf = new THREE.MeshStandardMaterial({ color: 0x2f6a34, roughness: 0.9, flatShading: true });
      for (let i = 0; i < 10; i++) {
        const h = rand(1.2, 2.4);
        const t = new THREE.Mesh(new THREE.ConeGeometry(rand(0.3, 0.5), h, 6), leaf);
        t.position.copy(at(rand(0, TAU), rand(0.3, r * 0.8), 0.45 + h / 2));
        g.add(t);
      }
    } else if (w.id === 'raptors') {
      const bone = new THREE.MeshStandardMaterial({ color: 0xe8dcc0, roughness: 0.6 });
      for (let i = 0; i < 7; i++) {
        const a = rand(0, TAU), h = rand(0.8, 1.6);
        const s = new THREE.Mesh(new THREE.ConeGeometry(0.1, h, 5), bone);
        s.position.copy(at(a, rand(0.6, r * 0.8), 0.45 + h / 2));
        s.rotation.z = Math.cos(a) * 0.4;
        s.rotation.x = -Math.sin(a) * 0.4;
        g.add(s);
      }
    }
  }

  // Inner Earth has no land of its own: its way in is a glowing well at Earth's North Pole (the
  // centre of the disc). A column of light rises from it, and a shaft drops from Earth's underside
  // through the sea to the road that winds down to Sol.
  makeVortex(w, g) {
    const swirl = swirlMaterial(0x2aff9a, 0xfff2c0);
    this.vortexSwirls = this.vortexSwirls || [];
    this.vortexSwirls.push(swirl);
    const R = w.r;
    // a low collar of polar ice round the well, so it shows above the land
    const ice = new THREE.MeshStandardMaterial({ color: 0xa9d8e6, roughness: 0.35, metalness: 0.1, flatShading: true });
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(R * 1.05, R * 1.3, 0.5, 28, 1, true), ice);
    collar.position.y = 0.22;
    g.add(collar);
    const lip = new THREE.Mesh(new THREE.TorusGeometry(R * 1.08, 0.08, 6, 48), ice);
    lip.rotation.x = Math.PI / 2;
    lip.position.y = 0.47;
    g.add(lip);
    const disc = new THREE.Mesh(new THREE.CircleGeometry(R * 1.04, 48).rotateX(-Math.PI / 2), swirl);
    disc.position.y = 0.44;
    g.add(disc);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(R * 1.0, 0.035, 6, 48), new THREE.MeshBasicMaterial({ color: glow(0x7fe0a0, 2.6) }));
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.5;
    g.add(rim);
    const beamMat = new THREE.MeshBasicMaterial({ color: glow(0x7fe0a0, 1.2), transparent: true, opacity: 0.11, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
    const up = new THREE.Mesh(new THREE.CylinderGeometry(R * 0.3, R * 0.75, 3.4, 20, 1, true), beamMat);
    up.position.y = 0.44 + 1.7;
    g.add(up);
    // under the land: a shaft of light drops through the sea to the inner road
    const L = w.pos[1] + 0.4;
    const downMat = beamMat.clone();
    downMat.opacity = 0.42;
    const down = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, L, 10, 1, true), downMat);
    down.position.y = -0.3 - L / 2;
    g.add(down);
    const seal = new THREE.Sprite(new THREE.SpriteMaterial({ map: sealTexture(), color: glow(0x7fe0a0, 1.6), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
    seal.scale.setScalar(R * 1.6);
    seal.position.y = 2.4;
    g.add(seal);
    const pick = new THREE.Mesh(new THREE.SphereGeometry(R * 1.6, 8, 6), new THREE.MeshBasicMaterial({ visible: false }));
    pick.position.y = 0.6;
    pick.userData.id = w.id;
    g.add(pick);
    this.pickables.push(pick);
    this.innerPick = pick;
    return { w, g, halo: rim, shield: null, seal, pins: [], base: g.position.clone(), phase: 0 };
  }

  // a floating disc of land: noise terrain on top, rocky roots below
  terrainDisc(g, p, pal, seed, rockMat, w) {
    const r = p.r;
    // Earth is drawn from the real continents, exactly as on its map inside
    let earthM = null;
    if (w.id === 'earth') {
      const N = 256, md = earthMapCanvas(N).getContext('2d').getImageData(0, 0, N, N).data;
      earthM = (x, z) => {
        const px = clamp(Math.round((x / r) * 0.5 * N + N / 2), 0, N - 1), pz = clamp(Math.round((z / r) * 0.5 * N + N / 2), 0, N - 1);
        return md[(pz * N + px) * 4] / 255;
      };
    }
    const fq = 0.55 * clamp(2.4 / r, 1, 2.6), hMax = 0.75 * clamp(r / 3.2, 0.4, 1), rock = new THREE.Color(0x6e6a72);
    const c = new THREE.Color();
    const sea = pal[5];
    // the land, cut fine for a close look, and again coarse for far off: the same heights and colours
    // from the same noise, so from afar one cannot tell them apart (see the LOD below)
    // (the same island comes out the same every time the map is built: its land is kept for the visit, and the next
    // map takes a copy, not some 190 ms of noise on a PC, more on a phone, every time a battle ends)
    const landKey = [r, seed, sea, earthM ? 1 : 0, ...pal.slice(0, 5).map((q) => q.getHex())].join(',');
    const landGeo = (seg, rings) => {
    const K = landKey + '|' + seg + 'x' + rings, kept = LAND_KEEP.get(K);
    if (kept) return kept.clone();
    const top = new THREE.RingGeometry(0.001, r, seg, rings);
    top.rotateX(-Math.PI / 2);
    const pos = top.attributes.position;
    const cols = new Float32Array(pos.count * 3);
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), z = pos.getZ(i);
      const d = Math.hypot(x, z) / r;
      let h = fbm(x * fq + seed, z * fq - seed, 4);
      const em = earthM ? earthM(x, z) : 0;
      if (earthM) h = em > 0.5 ? sea + 0.015 + (em - 0.5) * 2 * (0.72 - sea) * (0.3 + 0.7 * h) : sea * em * 0.95;
      else h -= Math.max(0, d - 0.75) * 0.9; // edges sink to the shore
      let y;
      if (h < sea) {
        y = 0.02;
        c.copy(pal[0]).multiplyScalar(0.75 + (h / sea) * 0.35);
      } else {
        const k = clamp((h - sea) / (0.72 - sea), 0, 1); // 0 at the shore, 1 at the highest peaks
        y = 0.02 + k * k * hMax;
        if (k < 0.07) c.copy(pal[1]);
        else if (k < 0.55) c.copy(pal[2]).lerp(pal[3], (k - 0.07) / 0.48);
        else if (k < 0.88) c.copy(pal[3]).lerp(rock, (0.35 * (k - 0.55)) / 0.33);
        else c.copy(pal[4]).lerp(pal[3], 0.25);
      }
      // the ice wall all round the rim of Earth
      if (earthM && em > 0.5 && d > 0.84) c.set(0xeef4f8);
      // fine grain, so the land is never one flat colour
      c.multiplyScalar(0.86 + 0.26 * fbm(x * 3.1 - seed, z * 3.1 + seed, 2));
      if (d > 0.985) y = -0.05;
      pos.setY(i, y);
      cols[i * 3] = c.r;
      cols[i * 3 + 1] = c.g;
      cols[i * 3 + 2] = c.b;
    }
    top.setAttribute('color', new THREE.BufferAttribute(cols, 3));
    top.computeVertexNormals();
    if (LAND_KEEP.size < 400) LAND_KEEP.set(K, top.clone());
    return top;
    };
    // (a world is about 30 pixels across at r x 65 from the camera: past that, the coarse land; the
    // domes view and every view further out drew some 100,000 triangles of land nobody saw. The 0.15:
    // it goes back to fine land only some way nearer, so a camera drifting at the edge never flickers)
    const landMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, flatShading: true });
    const land = new THREE.LOD();
    land.addLevel(new THREE.Mesh(earthM ? landGeo(144, 44) : landGeo(72, 18), landMat), 0);
    land.addLevel(new THREE.Mesh(earthM ? landGeo(48, 12) : landGeo(24, 6), landMat), r * 65, 0.15);
    land.position.set(p.x, p.y, p.z);
    g.add(land);
    // glossy water sheet
    if (sea > 0.33) {
      const water = new THREE.Mesh(
        new THREE.CircleGeometry(r * 0.985, 56).rotateX(-Math.PI / 2),
        new THREE.MeshStandardMaterial({ color: pal[0], roughness: 0.15, metalness: 0.2, transparent: true, opacity: 0.55 })
      );
      water.position.set(p.x, p.y + 0.05, p.z);
      g.add(water);
    }
    // earthy side wall
    const side = new THREE.CylinderGeometry(r, r * 0.95, 0.5, 56, 2, true);
    const sp = side.attributes.position, sc = new Float32Array(sp.count * 3);
    const band = pal[2].clone().multiplyScalar(0.8), dirt = new THREE.Color(0x4a3a30);
    for (let i = 0; i < sp.count; i++) {
      const t = (sp.getY(i) + 0.25) / 0.5;
      c.copy(dirt).lerp(band, t > 0.8 ? 1 : 0);
      sc[i * 3] = c.r;
      sc[i * 3 + 1] = c.g;
      sc[i * 3 + 2] = c.b;
    }
    side.setAttribute('color', new THREE.BufferAttribute(sc, 3));
    const sideMesh = new THREE.Mesh(side, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, flatShading: true }));
    sideMesh.position.set(p.x, p.y - 0.28, p.z);
    g.add(sideMesh);
    // rocky roots
    const under = new THREE.ConeGeometry(r * 0.95, r * 1.35, 18, 5);
    under.rotateX(Math.PI);
    this.roughen(under, r * 0.12, seed, 0x3a2f45, 0x5a4a60);
    const um = new THREE.Mesh(under, rockMat);
    um.position.set(p.x, p.y - 0.53 - r * 0.675, p.z);
    g.add(um);
    // crystal veins glowing under the rock (small: far off they rest, three draws fewer a world)
    const cm = crystalMaterial(w.open ? 0x6fe7ff : 0x9a7bff, 1.2);
    const veins = new THREE.Group();
    for (let i = 0; i < 3; i++) {
      const a = rand(0, TAU);
      const s = new THREE.Mesh(crystalCluster(seed + i, 4, r * 0.3), cm);
      s.position.set(Math.cos(a) * r * 0.5, -0.55 - rand(0, r * 0.45), Math.sin(a) * r * 0.5);
      s.rotation.set(Math.PI + rand(-0.4, 0.4), rand(0, TAU), 0); // hanging from the rock
      veins.add(s);
    }
    bakeStatic(veins); // (the three clusters one mesh: two draw calls fewer a world)
    const vl = new THREE.LOD();
    vl.position.set(p.x, p.y, p.z);
    vl.addLevel(veins, 0);
    vl.addLevel(new THREE.Object3D(), r * 50, 0.15);
    g.add(vl);
  }

  roughen(geo, amt, seed, c1, c2) {
    const pos = geo.attributes.position;
    const cols = new Float32Array(pos.count * 3);
    const a = new THREE.Color(c1), b = new THREE.Color(c2), c = new THREE.Color();
    const v = new THREE.Vector3();
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i);
      const n = fbm(v.x * 1.3 + seed, v.z * 1.3 + v.y * 0.7, 3);
      const len = Math.hypot(v.x, v.z);
      if (len > 0.001) {
        v.x += (v.x / len) * (n - 0.5) * amt * 2;
        v.z += (v.z / len) * (n - 0.5) * amt * 2;
      }
      pos.setXYZ(i, v.x, v.y, v.z);
      c.copy(a).lerp(b, n);
      cols[i * 3] = c.r;
      cols[i * 3 + 1] = c.g;
      cols[i * 3 + 2] = c.b;
    }
    geo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
    geo.computeVertexNormals();
  }

  routeCurve(a, b) {
    const A = this.island(a), B = this.island(b);
    const p0 = A.base.clone().add(new THREE.Vector3(0, 0.4, 0));
    const p2 = B.base.clone().add(new THREE.Vector3(0, 0.4, 0));
    const mid = p0.clone().add(p2).multiplyScalar(0.5);
    mid.y += p0.distanceTo(p2) * 0.22 + 1.5;
    return new THREE.QuadraticBezierCurve3(p0, mid, p2);
  }

  buildRoutes() {
    // every route drawn together, in five draw calls (see makeLightPathBatch)
    const items = ROUTES.map(([a, b]) => {
      const open = this.island(a).w.open && (this.island(b).w.open || this.island(b).w.next);
      return {
        curve: this.routeCurve(a, b),
        // (a locked route still carries one faint spark: energy waiting, never a dead line)
        o: { color: open ? 0x6fe7ff : 0x8a7ad8, alpha: open ? 1 : 0.4, width: 0.055, halo: 3.6, comets: open ? 2 : 1, spark: 0.55, speed: 3.2, anchorR: 0.5, segments: 72, pulse: 2.6 },
      };
    });
    const batch = makeLightPathBatch(items);
    this.scene.add(batch.group);
    this.routePaths = [batch];
    this.buildRouteDoors(items);
  }

  // Where a road of light passes through a world's shell: a small iron port lit in the road's own
  // colour (like the port in our dome's glass), the shell cut open inside it; the roads used to run
  // through the shells as if there were none. The ports ride up and down with their world. Three
  // instanced meshes for all of them: collars, rings and lamps.
  buildRouteDoors(items) {
    const shells = this.islands.filter((q) => q.shield && q.shield.visible && !q.w.under && !q.w.vortex);
    const ports = [], z = new THREE.Vector3(0, 0, 1);
    for (const it of items) {
      for (const q of shells) {
        const R = q.shield.geometry.parameters.radius;
        let prev = it.curve.getPoint(0).distanceTo(q.base) - R;
        for (let k = 1; k <= 600; k++) {
          const p = it.curve.getPoint(k / 600), s = p.distanceTo(q.base) - R;
          const slot = prev < 0 !== s < 0 ? q.shield.material.uniforms.uHoles.value.find((h) => h.w <= 0) : null;
          if (slot) {
            const dir = p.clone().sub(q.base).normalize();
            slot.set(dir.x, dir.y, dir.z, Math.cos(0.3 / R));
            ports.push({ isl: q, off: dir.clone().multiplyScalar(R), quat: new THREE.Quaternion().setFromUnitVectors(z, dir), col: it.o.color });
          }
          prev = s;
        }
      }
    }
    const n = ports.length;
    if (!n) return;
    // (few segments: each is a few pixels across on the map; 35k triangles became under 10k)
    const collar = new THREE.InstancedMesh(new THREE.TorusGeometry(0.37, 0.065, 5, 18), new THREE.MeshStandardMaterial({ color: 0x6a5a66, roughness: 0.35, metalness: 0.7, emissive: 0x221820 }), n);
    const ring = new THREE.InstancedMesh(new THREE.TorusGeometry(0.3, 0.035, 4, 18), new THREE.MeshBasicMaterial({ color: 0xffffff }), n);
    const lamps = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.035, 0), new THREE.MeshBasicMaterial({ color: 0xffffff }), n * 4);
    for (let i = 0; i < n; i++) {
      const c = glow(ports[i].col, 2.6);
      ring.setColorAt(i, c);
      for (let j = 0; j < 4; j++) lamps.setColorAt(i * 4 + j, c);
    }
    for (const m of [collar, ring, lamps]) {
      m.frustumCulled = false;
      this.scene.add(m);
    }
    this.routeDoors = { ports, collar, ring, lamps };
    this.updateRouteDoors();
  }

  updateRouteDoors() {
    const D = this.routeDoors;
    if (!D) return;
    const M = this._rdM || (this._rdM = new THREE.Matrix4()), K = this._rdK || (this._rdK = new THREE.Matrix4());
    const L = this._rdL || (this._rdL = Array.from({ length: 4 }, (_, j) => new THREE.Matrix4().makeTranslation(Math.cos((j / 4) * TAU + Math.PI / 4) * 0.5, Math.sin((j / 4) * TAU + Math.PI / 4) * 0.5, 0.02)));
    const p = this._rdP || (this._rdP = new THREE.Vector3()), s = this._rdS || (this._rdS = new THREE.Vector3());
    D.ports.forEach((P, i) => {
      P.isl.g.getWorldPosition(p).add(P.off);
      s.setScalar(P.isl.g.visible && P.isl.shield.visible ? 1 : 0);
      M.compose(p, P.quat, s);
      D.collar.setMatrixAt(i, M);
      D.ring.setMatrixAt(i, M);
      for (let j = 0; j < 4; j++) D.lamps.setMatrixAt(i * 4 + j, K.multiplyMatrices(M, L[j]));
    });
    for (const m of [D.collar, D.ring, D.lamps]) m.instanceMatrix.needsUpdate = true;
  }

  // ------------------------------------------------------------ ship
  buildShip() {
    // machined ivory-and-gold light-ship (ships.js)
    const { ship, body, engine } = makeLightShip(shipLook(this.app.save));
    ship.scale.setScalar(0.9); // smaller than the Moon
    this.ship = ship;
    this.shipBody = body;
    this.engine = engine;
    this.scene.add(ship);
    // (what the pointer finds it by: a little bigger than the ship, so it is easy to point at)
    this.shipPick = new THREE.Mesh(new THREE.SphereGeometry(1.1, 10, 8), new THREE.MeshBasicMaterial({ visible: false }));
    ship.add(this.shipPick);

    // ribbon trail
    this.trailN = 48;
    this.trailPts = [];
    const geo = new THREE.BufferGeometry();
    this.trailPos = new Float32Array(this.trailN * 2 * 3);
    this.trailCol = new Float32Array(this.trailN * 2 * 3);
    geo.setAttribute('position', new THREE.BufferAttribute(this.trailPos, 3).setUsage(THREE.DynamicDrawUsage));
    geo.setAttribute('color', new THREE.BufferAttribute(this.trailCol, 3).setUsage(THREE.DynamicDrawUsage));
    const idx = [];
    for (let i = 0; i < this.trailN - 1; i++) {
      const a = i * 2;
      idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
    geo.setIndex(idx);
    this.trail = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    this.trail.frustumCulled = false;
    this.scene.add(this.trail);
  }

  // where the ship waits at a world: docked beside its stargate, just outside the world's grid,
  // as a craft waits at a port, rising and settling a little (it never flies circles in a world's sky)
  hoverPoint(id, t, out) {
    const isl = this.island(id);
    if (isl.gate) {
      const o = isl.gate.out;
      out.copy(isl.gate.base);
      out.x += -o.z * 2.0 + o.x * 0.5;
      out.z += o.x * 2.0 + o.z * 0.5;
      out.y = isl.gate.base.y + 1.45 + Math.sin(t * 1.1 + isl.phase) * 0.12;
      return out;
    }
    const r = isl.w.r;
    const a = t * 0.5;
    return out.set(isl.g.position.x + Math.cos(a) * r * 0.75, isl.g.position.y + r * 0.35 + 1.6, isl.g.position.z + Math.sin(a) * r * 0.75);
  }

  placeShip(instant) {
    const p = this.hoverPoint(this.shipAt, this.t, new THREE.Vector3());
    this.ship.position.copy(p);
    if (instant) this.trailPts = [];
  }

  // travel by stargate: fly into this world's gate, warp, fly out of the destination gate
  goTo(id) {
    if (this.inWorld) {
      if (id !== this.worldMap.id) {
        this.exitWorld(true);
        this.goTo(id);
      }
      return;
    }
    if (this.inside) {
      this.inner.select(id);
      return;
    }
    if (this.launching || this.trip) return;
    // away in another dome: cross back home first, then go on to the world
    if (this.atDome !== null) {
      this.travelTo({ home: true, next: id });
      return;
    }
    this.domeView = null;
    const isl = this.island(id);
    // sealed worlds are inspected from afar; the ship only travels between open worlds, and never
    // to the Moon (it rides with Earth and has no gate of its own: it is looked at, its card opened)
    if (!isl.w.open || id === this.shipAt || isl.w.onEarth) {
      if (!this.flight) this.inspect(id);
      return;
    }
    this.sel = id;
    this.app.ui.closeSheet();
    this.app.ui.hideWorldTitle();
    if (this.flight) return; // already travelling
    const from = this.island(this.shipAt), to = this.island(id);
    const p0 = this.ship.position.clone();
    const front = this.gateFront(from, new THREE.Vector3());
    const mid = p0.clone().add(front).multiplyScalar(0.5);
    mid.y += 1.5;
    this.flight = { stage: 'out', t: 0, dur: 0.85, id, from, to, curve: new THREE.QuadraticBezierCurve3(p0, mid, front) };
    from.gate.open = 1;
    this.app.sfx.play('whoosh');
  }

  updateFlight(dt) {
    const F = this.flight, ship = this.ship;
    F.t += dt / F.dur;
    const k = Math.min(1, F.t);
    if (F.stage === 'out') {
      ship.position.copy(F.curve.getPoint(easeInOut(k)));
      if (k >= 1) {
        F.stage = 'in';
        F.t = 0;
        F.dur = 0.4;
        F.a = ship.position.clone();
      }
    } else if (F.stage === 'in') {
      const c = this.gateCenter(F.from, new THREE.Vector3());
      ship.position.lerpVectors(F.a, c, k * k);
      if (k >= 1) {
        F.stage = 'warp';
        F.t = 0;
        F.dur = 0.55;
        ship.visible = false;
        this.trailPts = [];
        this.app.ui.warp();
        this.app.sfx.play('warp');
        F.to.gate.open = 1;
        this.focusTarget.copy(F.to.gate.base);
        this.focus.copy(F.to.gate.base);
      }
    } else if (F.stage === 'warp') {
      if (k >= 1) {
        F.stage = 'exit';
        F.t = 0;
        F.dur = 1.1;
        F.from.gate.open = 0;
        const c = this.gateCenter(F.to, new THREE.Vector3());
        const fr = this.gateFront(F.to, new THREE.Vector3());
        const hv = this.hoverPoint(F.to.w.id, this.t + 1.1, new THREE.Vector3());
        F.curve = new THREE.QuadraticBezierCurve3(c, fr, hv);
        ship.position.copy(c);
        ship.visible = true;
      }
    } else if (F.stage === 'exit') {
      ship.position.copy(F.curve.getPoint(easeInOut(k)));
      if (k >= 1) {
        F.to.gate.open = 0;
        this.arrive(F.id);
      }
    }
  }

  arrive(id) {
    this.shipAt = id;
    this.app.shipAt = id;
    this.flight = null;
    this.inspect(id);
  }

  // ------------------------------------------------------------ journeys to other domes
  // Home ↔ the Crimson Reach goes through Nibiru's rift gate. Every other crossing dives
  // into Sol, the black sun at the core of each globe, and rides the wormhole to the next one.
  domeHover(i, t, out) {
    const o = this.outer[i], D = o.D, a = t * 0.4;
    out.copy(D.pos).addScaledVector(o.toHome, D.r * 1.3);
    out.x += Math.cos(a) * 1.5;
    out.y += D.r * 0.28 + Math.sin(a * 1.3) * 0.6;
    out.z += Math.sin(a) * 1.5;
    return out;
  }

  domeSol(i) {
    return this.outer[i].sol.g.getWorldPosition(new THREE.Vector3());
  }

  arc(p0, p1, lift) {
    const a = p0.clone(), b = p1.clone();
    const m = a.clone().add(b).multiplyScalar(0.5);
    m.y += lift;
    return new THREE.QuadraticBezierCurve3(a, m, b);
  }

  snapCam(focus, dist, pitch, yaw) {
    this.focus.copy(focus);
    this.focusTarget.copy(focus);
    this.dist = dist * this.zoom * (this.portrait ? 1.25 : 1);
    this.pitch = this.pitchTarget = pitch;
    if (yaw !== undefined) this.yaw = yaw;
  }

  snapUnder() {
    const v = this.island('inner').base;
    this.snapCam(this.sol.g.position.clone().lerp(this.ship.position, 0.4), 26, 0.1, Math.atan2(v.x, v.z) + Math.PI / 2);
  }

  legsOut(a, rift) {
    const ship = this.ship;
    if (a === null && rift) {
      const nib = this.island('nibiru');
      return [
        { cam: 'chase', speed: 16, min: 1.0, max: 2.6, start: () => (nib.riftGate.open = 1), make: () => this.arc(ship.position, this.gateFront(nib, new THREE.Vector3(), nib.riftGate), 3) },
        { cam: 'chase', dur: 0.45, ease: 'in', make: () => new THREE.LineCurve3(ship.position.clone(), this.gateCenter(nib, new THREE.Vector3(), nib.riftGate)) },
      ];
    }
    if (a === null) {
      const inner = this.island('inner');
      const vp = inner.g.position;
      return [
        { cam: 'chase', speed: 16, min: 1.0, max: 2.4, make: () => this.arc(ship.position, vp.clone().setY(vp.y + 3.5), 2.5) },
        { cam: 'chase', dur: 0.5, ease: 'in', make: () => new THREE.LineCurve3(ship.position.clone(), vp.clone().setY(vp.y - 0.6)),
          end: () => { this.app.ui.warp(); this.app.sfx.play('portal'); } },
        { cam: 'under', dur: 2.3, start: () => { this.trailPts = []; this.snapUnder(); }, make: () => this.innerRoad, end: () => (this.solPulse = 1) },
      ];
    }
    if (a === 0 && rift) {
      const M = this.riftMouth;
      return [
        { cam: 'chase', speed: 16, min: 1.0, max: 2.2, make: () => this.arc(ship.position, M.front, 2) },
        { cam: 'chase', dur: 0.45, ease: 'in', make: () => new THREE.LineCurve3(ship.position.clone(), M.pos.clone()) },
      ];
    }
    return [{ cam: 'chase', speed: 18, min: 1.2, max: 2.4, make: () => this.arc(ship.position, this.domeSol(a), -2), end: () => (this.outer[a].sol.pulse = 1) }];
  }

  legTunnel(b) {
    const L = this.tunL, base = this.tunnel.position;
    // the destination's colour swirls over a deep violet void
    const col = b === null ? [0x7fe0ff, 0x1e0c4a] : [this.outer[b].D.col, 0x1e0c4a];
    return {
      cam: 'tunnel', dur: 2.9,
      make: () => new THREE.LineCurve3(base.clone().add(new THREE.Vector3(0, 0, -L / 2 + 14)), base.clone().add(new THREE.Vector3(0, 0, L / 2 - 9))),
      start: () => {
        this.tunnel.visible = true;
        this.tunMat.uniforms.uA.value.set(col[0]);
        this.tunMat.uniforms.uB.value.set(col[1]);
        this.app.ui.warp();
        this.app.sfx.play('warp');
        this.trailPts = [];
        this.ship.rotation.set(0, 0, 0);
        this.shipBody.rotation.set(0, 0, 0);
      },
      end: () => {
        this.tunnel.visible = false;
        this.camera.up.set(0, 1, 0);
        this.camera.fov = this.portrait ? 58 : 45;
        this.camera.updateProjectionMatrix();
        this.app.ui.warp();
        this.app.sfx.play('warp');
        this.trailPts = [];
      },
    };
  }

  legsIn(b, rift) {
    const ship = this.ship;
    const chaseFrom = (p) => {
      ship.position.copy(p);
      this.trailPts = [];
      this.snapCam(p, 15, 0.42);
    };
    if (b === null && rift) {
      const nib = this.island('nibiru');
      const gc = this.gateCenter(nib, new THREE.Vector3(), nib.riftGate);
      return [{ cam: 'chase', dur: 1.7, start: () => { chaseFrom(gc); nib.riftGate.open = 1; },
        make: () => new THREE.QuadraticBezierCurve3(gc.clone(), this.gateFront(nib, new THREE.Vector3(), nib.riftGate), this.hoverPoint(this.shipAt, this.t + 1.7, new THREE.Vector3())),
        end: () => (nib.riftGate.open = 0) }];
    }
    if (b === null) {
      const vp = this.island('inner').g.position;
      const road = this.innerRoad;
      return [
        { cam: 'under', dur: 2.0, start: () => { ship.position.copy(this.sol.g.position); this.trailPts = []; this.solPulse = 1; this.snapUnder(); },
          make: () => ({ getPoint: (k, o) => road.getPoint(1 - k, o) }) },
        { cam: 'chase', dur: 1.9, start: () => { this.app.ui.warp(); this.app.sfx.play('portal'); chaseFrom(vp.clone().setY(vp.y + 0.6)); },
          make: () => new THREE.QuadraticBezierCurve3(vp.clone().setY(vp.y + 0.6), vp.clone().setY(vp.y + 5), this.hoverPoint(this.shipAt, this.t + 1.9, new THREE.Vector3())) },
      ];
    }
    if (b === 0 && rift) {
      const M = this.riftMouth;
      return [{ cam: 'chase', dur: 1.7, start: () => chaseFrom(M.pos),
        make: () => new THREE.QuadraticBezierCurve3(M.pos.clone(), M.front.clone(), this.domeHover(0, this.t + 1.7, new THREE.Vector3())) }];
    }
    const o = this.outer[b];
    return [{ cam: 'chase', dur: 2.0, start: () => { chaseFrom(this.domeSol(b)); o.sol.pulse = 1; },
      make: () => {
        const s = this.domeSol(b);
        return new THREE.QuadraticBezierCurve3(s, s.clone().addScaledVector(o.toHome, o.D.r * 0.9), this.domeHover(b, this.t + 2.0, new THREE.Vector3()));
      } }];
  }

  // the way between domes opens once Earth's chapter is won
  riftOpen() {
    return (this.app.save.stars[LIBERATED_BY.earth] || 0) > 0;
  }

  // the first crossing to each dome is guarded by the Gate Warden; after that the route is charted
  charted(b) {
    return b === null || this.app.save.charted.includes(b);
  }

  // the button that takes you to a dome: through Nibiru's rift from home to the nearest, else through Sol
  travelLabel(di, land) {
    const rift = this.atDome === null && di === 0;
    return (rift ? '⟿ Through the rift' : '◐ Through Sol') + (land ? ' · land here' : '');
  }

  legsGate(b) {
    const base = this.legTunnel(b), L = this.tunL, P = this.tunnel.position;
    const at = (z) => P.clone().add(new THREE.Vector3(0, 0, z));
    return [
      { cam: 'tunnel', dur: 1.3, start: base.start, make: () => new THREE.LineCurve3(at(-L / 2 + 14), at(GATE.shipZ)) },
      { cam: 'tunnel', gate: true, dur: 1, start: () => this.startGate(b), make: () => ({ getPoint: (k, o) => o.copy(this.ship.position) }) },
      { cam: 'tunnel', dur: 1.2, make: () => new THREE.LineCurve3(this.ship.position.clone(), at(L / 2 - 9)), end: base.end },
    ];
  }

  startGate(b) {
    this.app.ui.hide('ow');
    this.gate = new GateRun(this, (ok, orbs) => this.endGate(ok, orbs, b));
  }

  endGate(ok, orbs, b) {
    const T = this.trip, S = this.app.save;
    this.gate.dispose();
    this.gate = null;
    this.app.ui.show('ow');
    // the crystals you caught are yours only if you get through
    if (ok) S.crystals += orbs * 2;
    if (ok && !S.charted.includes(b)) S.charted.push(b);
    this.app.saveNow();
    document.getElementById('owCry').textContent = fmtNum(S.crystals);
    const ru = document.getElementById('owRuby');
    if (ru) ru.textContent = fmtNum(S.rubies || 0);
    if (!ok) {
      // thrown back down the wormhole, to where you set out from
      const L = this.tunL, P = this.tunnel.position, end = T.legs[T.i + 1].end;
      T.legs = [
        ...T.legs.slice(0, T.i + 1),
        { cam: 'tunnel', dur: 1.4, make: () => new THREE.LineCurve3(this.ship.position.clone(), P.clone().add(new THREE.Vector3(0, 0, -L / 2 + 12))), end },
        ...this.legsIn(T.from, T.rift),
      ];
      T.dest = T.from;
      T.failed = true;
    }
    this.nextLeg();
  }

  travelTo(dest) {
    if (this.trip || this.flight || this.launching) return;
    // a journey always sets out from the globe itself
    if (this.inWorld) this.exitWorld(true);
    if (this.inside) this.exitDome(true);
    const a = this.atDome, b = dest.home ? null : dest.dome;
    if (a === b) return;
    // the way home is never shut
    if (b !== null && !this.riftOpen()) {
      this.app.ui.toast(`The way is shut. Win <b>${MISSIONS[LIBERATED_BY.earth].name}</b> on Earth to open it.`, 3.5);
      return;
    }
    const rift = (a === null && b === 0) || (a === 0 && b === null);
    const mid = this.charted(b) ? [this.legTunnel(b)] : this.legsGate(b);
    this.trip = { legs: [...this.legsOut(a, rift), ...mid, ...this.legsIn(b, rift)], i: -1, t: 0, k: 0, dest: b, next: dest.next, world: dest.world || 0, from: a, rift };
    this.domeView = null;
    this.sel = null;
    this.app.ui.closeSheet();
    this.app.ui.hideWorldTitle();
    this.app.sfx.play('whoosh');
    this.nextLeg();
  }

  nextLeg() {
    const T = this.trip;
    if (T.i >= 0 && T.legs[T.i].end) T.legs[T.i].end();
    T.i++;
    if (T.i >= T.legs.length) {
      this.finishTrip();
      return;
    }
    const L = T.legs[T.i];
    if (L.start) L.start();
    L.curve = L.make();
    if (L.speed) L.dur = clamp(L.curve.getLength() / L.speed, L.min || 0.6, L.max || 2.6);
    T.t = 0;
  }

  updateTrip(dt) {
    const T = this.trip, L = T.legs[T.i];
    if (L.gate) {
      // the Gate Warden: the run moves the ship and ends the leg itself
      if (this.gate) this.gate.update(dt);
      return;
    }
    T.t += dt / L.dur;
    const k = Math.min(1, T.t);
    T.k = k;
    L.curve.getPoint(L.ease === 'in' ? k * k : easeInOut(k), this.ship.position);
    if (L.cam === 'tunnel') {
      // a little drift so the ship feels alive inside the wormhole
      this.ship.position.x += Math.sin(this.t * 2.3) * 0.5;
      this.ship.position.y += Math.cos(this.t * 1.9) * 0.35;
    }
    if (k >= 1) this.nextLeg();
  }

  tripCam() {
    return this.trip ? this.trip.legs[this.trip.i].cam : null;
  }

  finishTrip() {
    const T = this.trip;
    this.trip = null;
    if (T.dest === null) {
      this.atDome = null;
      this.domeView = null;
      this.app.ui.domeButton(false);
      if (T.next && T.next !== this.shipAt) this.goTo(T.next);
      else this.arrive(T.next || this.shipAt);
    } else if (T.failed) {
      // thrown back to the dome you set out from
      this.atDome = T.dest;
      this.viewDome(T.dest);
    } else {
      // you crossed the void: land inside the world you chose (zoom out to see the whole dome)
      this.atDome = T.dest;
      this.domeView = T.dest;
      const S = this.app.save, first = !S.landed.includes(T.dest);
      if (first) {
        S.landed.push(T.dest);
        S.crystals += LAND_REWARD;
        this.app.saveNow();
      }
      this.landing = { first, reward: first ? LAND_REWARD : 0 };
      this.enterWorld(`outer:${T.dest}:${T.world}`);
      // past the dome's glass for the first time: you rise into the last layer
      setTimeout(() => this.app.mode === 'overworld' && this.app.ui.rise(5), 2600);
    }
  }

  // the lights on a thread to the Source: each leaves the Source in its gold, runs out along the
  // thread, touches the far end and comes home in the colour of the world it went to (vUv.x runs
  // from the far end, 0, to the Source, 1). n lights a thread, spread evenly: half going out, half
  // coming back. sharp: how short each light is.
  tripMat(col, o, sp, n, sharp) {
    return new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
      uniforms: { uTime: { value: 0 }, uC: { value: new THREE.Color(col).lerp(new THREE.Color(0xfff0d0), 0.35) }, uS: { value: new THREE.Color(0xffe6b0) }, uO: { value: o }, uSp: { value: sp }, uA: { value: 0 } },
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `uniform float uTime; uniform vec3 uC; uniform vec3 uS; uniform float uO; uniform float uSp; uniform float uA; varying vec2 vUv;
        void main(){
          float x = vUv.x;
          vec3 c = vec3(0.0);
          for (int i = 0; i < ${n}; i++) {
            float ph = fract(uTime * uSp + uO + float(i) / ${n}.0);
            float p = abs(2.0 * ph - 1.0); // the Source (1), out to the far end (0), and home again
            float d = (x - p) * ${sharp}.0;
            c += mix(uS, uC, step(0.5, ph)) * exp(-d * d);
          }
          float fade = smoothstep(0.0, 0.03, x) * (1.0 - smoothstep(0.95, 1.0, x));
          gl_FragColor = vec4((uC * 0.3 + c * 1.9) * fade * uA, 1.0);
        }`,
    });
  }

  // Beyond the universe: seen only when you zoom all the way out. The Source shines above
  // everything, and a thread of light rises to it from every dome and from home.
  buildSourceView() {
    const g = new THREE.Group(), C = this.uniCentre;
    const top = new THREE.Vector3(C.x, 430, C.z);
    this.srcView = { g, top, mats: [], sprites: [], u: 0 };
    const add = (o) => {
      g.add(o);
      return o;
    };
    const sprite = (col, k, size) => {
      const sp = add(new THREE.Sprite(new THREE.SpriteMaterial({ map: softGlowTexture(), color: glow(col, k), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })));
      sp.scale.setScalar(size);
      sp.position.copy(top);
      this.srcView.sprites.push(sp);
      return sp;
    };
    // the Source itself: a living light, beautiful from every side (sourceorb.js)
    this.srcView.orb = makeSourceOrb(NOISE_GLSL, softGlowTexture());
    this.srcView.orb.g.position.copy(top);
    add(this.srcView.orb.g);
    this.srcView.corona = sprite(0xffe6b0, 0.5, 230);
    sprite(0xc9a8ff, 0.6, 520);
    // the threads: from every dome, and from home, up to the Source
    const thread = (from, col, o) => {
      const mid = from.clone().lerp(top, 0.5).add(new THREE.Vector3(from.x - C.x, 0, from.z - C.z).multiplyScalar(0.35));
      // (its lights go out from the Source to the dome and back home; each thread on its own beat)
      const mat = this.tripMat(col, (o * 0.137) % 1, 0.035, 4, 40);
      this.srcView.mats.push(mat);
      add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(from, mid, top), 80, 0.9, 6, false), mat));
    };
    this.outer.forEach((o, i) => thread(o.D.pos.clone().setY(o.D.pos.y + o.D.r * 0.62), o.D.col, i));
    thread(new THREE.Vector3(0, 30, 0), 0x6fe7ff, 7);
    this.srcView.pick = add(new THREE.Mesh(new THREE.SphereGeometry(70, 8, 6), new THREE.MeshBasicMaterial({ visible: false })));
    this.srcView.pick.position.copy(top);
    g.visible = false;
    this.scene.add(g);
    this.buildCosmos();
  }

  // Further out still: our whole universe is one bubble of light, and other universes hang round
  // the Source like the petals of a flower, each on its own thread.
  buildCosmos() {
    const top = this.srcView.top, C = this.uniCentre, g = new THREE.Group();
    const K = { g, mats: [], points: [], u: 0, others: [], auras: [], spin: [] };
    this.cosmos = K;
    // each universe: a bubble of light with a grid of light on it (meridians and parallels, like
    // the domes' glass, drawn thin and even at any distance), turning slowly, a brighter band
    // sweeping round it; and a soft aura of its own colour round it
    const bubble = (pos, R, col, grid = 1) => {
      const m = new THREE.ShaderMaterial({
        transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, side: THREE.DoubleSide,
        uniforms: { uC: { value: new THREE.Color(col) }, uA: { value: 0 }, uTime: { value: 0 }, uG: { value: grid }, uPh: { value: Math.random() * 6.28 } },
        vertexShader: 'varying vec3 vN; varying vec3 vV; varying vec3 vP; void main(){ vP = normalize(position); vec4 wp = modelMatrix * vec4(position, 1.0); vN = normalize(mat3(modelMatrix) * normal); vV = normalize(cameraPosition - wp.xyz); gl_Position = projectionMatrix * viewMatrix * wp; }',
        fragmentShader: `uniform vec3 uC; uniform float uA; uniform float uTime; uniform float uG; uniform float uPh; varying vec3 vN; varying vec3 vV; varying vec3 vP;
          void main(){
            // (every base of pow kept >= 0, and atan never given 0,0: a rounding error there gave
            // a NaN pixel, and the glow pass spread it into a black flash over the whole screen)
            float f = pow(clamp(1.0 - abs(dot(normalize(vN), normalize(vV))), 0.0, 1.0), 3.0);
            float lon = atan(vP.z, vP.x + 1e-5), lat = asin(clamp(vP.y, -1.0, 1.0));
            vec2 q = vec2(lon / 6.2832 * 18.0, lat / 3.1416 * 10.0);
            vec2 d = abs(fract(q - 0.5) - 0.5) / max(fwidth(q), vec2(1e-4));
            float line = (1.0 - min(min(d.x, d.y), 1.0)) * smoothstep(1.0, 0.86, abs(vP.y)); // (thin at the poles)
            float sweep = pow(max(0.0, sin(lon - uTime * 0.35 + uPh)), 10.0);
            float grid = line * (0.12 + f * 0.5 + sweep * 0.55) * uG;
            gl_FragColor = vec4(uC * (0.025 + f * 0.85 + grid * 1.6) * uA, 1.0);
          }`,
      });
      K.mats.push(m);
      const b = new THREE.Mesh(new THREE.SphereGeometry(R, 48, 32), m);
      b.position.copy(pos);
      b.rotation.set(rand(-0.3, 0.3), rand(0, 6.28), rand(-0.3, 0.3));
      g.add(b);
      K.spin.push({ b, sp: rand(0.03, 0.06) * (Math.random() < 0.5 ? -1 : 1) });
      const aura = new THREE.Sprite(new THREE.SpriteMaterial({ map: softGlowTexture(), color: glow(col, 1.1), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
      aura.scale.setScalar(R * 3.4);
      aura.position.copy(pos);
      g.add(aura);
      K.auras.push({ s: aura, R, ph: Math.random() * 6.28 });
      return b;
    };
    const glints = (pos, R, cols, n) => {
      const pts = new Float32Array(n * 3), cs = new Float32Array(n * 3), c = new THREE.Color();
      for (let i = 0; i < n; i++) {
        const v = new THREE.Vector3().randomDirection().multiplyScalar(R * Math.cbrt(Math.random()) * 0.8);
        v.y *= 0.45;
        pts.set([pos.x + v.x, pos.y + v.y, pos.z + v.z], i * 3);
        c.set(cols[i % cols.length]);
        cs.set([c.r, c.g, c.b], i * 3);
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(pts, 3));
      geo.setAttribute('color', new THREE.BufferAttribute(cs, 3));
      const pm = new THREE.PointsMaterial({ size: 5.5, sizeAttenuation: false, map: softDot(), vertexColors: true, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
      K.points.push(pm);
      g.add(new THREE.Points(geo, pm));
    };
    const thread = (from, col, R, i) => {
      // (its lights go out from the Source to the universe and back home)
      const mat = this.tripMat(col, (i * 0.19) % 1, 0.03, 4, 34);
      K.mats.push(mat);
      const start = from.clone().add(top.clone().sub(from).normalize().multiplyScalar(R));
      const mid = start.clone().lerp(top, 0.5).add(new THREE.Vector3(0, 60, 0));
      g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(start, mid, top.clone()), 60, 3, 6, false), mat));
    };
    // our own universe: every dome in one bubble
    const ourR = 330;
    K.ours = bubble(C.clone(), ourR, 0x8fd8ff, 0.55); // (a fainter grid: the domes inside show through)
    K.oursAura = K.auras[K.auras.length - 1];
    // the others, round the Source like petals
    const others = [
      [0xff7ab0, 190], [0xffd27a, 220], [0x7affc8, 170], [0xb08aff, 230], [0xff9a5a, 160], [0x7fb8ff, 210], [0xe0a0ff, 180],
    ];
    others.forEach(([col, R], i) => {
      // evenly round the Source, some a little higher, some lower: a flower of universes
      const a = (i / others.length) * Math.PI * 2 + 0.4;
      const pos = top.clone().add(new THREE.Vector3(Math.cos(a) * 1150, ((i % 3) - 1) * 110 - 20, Math.sin(a) * 1150));
      K.others.push({ b: bubble(pos, R, col), pos, R });
      glints(pos, R, [col, 0xffffff, new THREE.Color(col).lerp(new THREE.Color(0xffffff), 0.5).getHex()], 70);
      thread(pos, col, R, i);
    });
    // the Source grows into the centre of everything
    K.halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: softGlowTexture(), color: glow(0xfff0d0, 1.2), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
    K.halo.scale.setScalar(1000);
    K.halo.position.copy(top);
    g.add(K.halo);
    g.visible = false;
    this.scene.add(g);
  }

  // Far out (the Source, every universe) the worlds are specks a few pixels wide, yet each was still
  // drawn in full, rock by rock: some 270,000 triangles nobody could see. On a phone that slowed
  // the view until it lowered its own sharpness. So each dome is judged by its size on the screen:
  // once it is under about 28 pixels across its middle (a world inside is a tenth of its dome, so
  // three pixels or less), its worlds rest; the dome, its glass, Sol and the threads stay. A dome
  // close to the camera keeps its worlds while the far ones rest. (A little gap between resting
  // and coming back, so a pinch held near the edge does not flicker.)
  farDetail() {
    const free = this.domeView === null && !this.sel && !this.trip && !this.flight && !this.inWorld && !this.inside;
    const cam = this.camera, k = (this.app.h || window.innerHeight) / 2 / Math.tan((cam.fov * Math.PI) / 360);
    const R = this.farRest || (this.farRest = {});
    const judge = (key, pos, r) => {
      const px = (r * k) / Math.max(1, cam.position.distanceTo(pos)), was = !!R[key];
      R[key] = free && px < (was ? 32 : 28);
      return R[key] !== was;
    };
    judge('home', this._home0 || (this._home0 = new THREE.Vector3()), 34);
    // (and a world on the far side of the solid sea, well inside its rim, is not drawn at all: from
    // above, the hollow realm's worlds cost sixty draw calls nobody could see; from below, the same
    // for the worlds above. One near the rim still shows through the glass, and stays.)
    const c = cam.position;
    for (const isl of this.islands) {
      const q = isl.g.position;
      let hid = false;
      if (c.y > 0 !== q.y > 0) {
        const t = c.y / (c.y - q.y);
        hid = Math.hypot(c.x + (q.x - c.x) * t, c.z + (q.z - c.z) * t) < 34 - (isl.w.r * 2 + 4);
      }
      isl.g.visible = !R.home && !hid;
    }
    this.outer.forEach((o, i) => {
      if (judge(i, o.D.pos, o.D.r)) o.wg.visible = !R[i];
    });
  }

  updateCosmos(dt, t) {
    const K = this.cosmos;
    if (!K.label) {
      // our universe's name (made here: the label layer is cleared after the scene is built)
      K.label = document.createElement('div');
      K.label.className = 'wlabel outer domename';
      K.label.style.setProperty('--c', '#8fd8ff');
      K.label.innerHTML = '<b>Our universe</b><small>every dome you know</small>';
      K.label.style.display = 'none';
      this.labels.appendChild(K.label);
      K.srcLabel = document.createElement('div');
      K.srcLabel.className = 'wlabel outer domename';
      K.srcLabel.style.setProperty('--c', '#fff0d0');
      K.srcLabel.innerHTML = '<b>✧ The Source</b><small>where every universe begins</small>';
      K.srcLabel.style.display = 'none';
      this.labels.appendChild(K.srcLabel);
      this._dp2 = new THREE.Vector3();
    }
    // two measures: K.u, how far out the view is (the "All That Is" title, its tags, the Source's
    // great glow, tapping our domes from out here), and K.vis, how much the other universes show.
    // They show as soon as the Source is in view and stay while you zoom in towards it: they used
    // to fade with K.u, so a universe close in front of you melted away as you came nearer.
    const free = !this.trip && this.domeView === null && !this.sel;
    K.u = damp(K.u, free ? clamp((this.zoom - 12) / 8, 0, 1) : 0, 1.6, dt);
    K.vis = damp(K.vis || 0, free ? Math.max(clamp((this.zoom - 5) / 3, 0, 1), this.srcView.u) : 0, 1.6, dt);
    K.g.visible = K.vis > 0.01;
    if (!K.g.visible) {
      this.nameCosmos();
      return;
    }
    const u = K.vis;
    for (const m of K.mats) {
      m.uniforms.uA.value = u;
      if (m.uniforms.uTime) m.uniforms.uTime.value = t;
    }
    for (const p of K.points) p.opacity = u;
    // the auras breathe slowly, each in its own time; the grids turn
    for (const A of K.auras) {
      A.s.material.opacity = u * (0.3 + Math.sin(t * 0.5 + A.ph) * 0.06);
      A.s.scale.setScalar(A.R * (3.4 + Math.sin(t * 0.5 + A.ph) * 0.12));
    }
    for (const S of K.spin) S.b.rotation.y += dt * S.sp;
    // our own universe's bubble only when the view is far out (closer in, it would lie over the
    // domes it holds)
    K.ours.material.uniforms.uA.value = K.u;
    K.oursAura.s.material.opacity = K.u * (0.3 + Math.sin(t * 0.5 + K.oursAura.ph) * 0.06);
    K.halo.material.opacity = K.u * 0.32;
    K.g.rotation.set(0, 0, 0);
    this.nameCosmos();
  }

  // Beyond the universe the names say exactly what is what. Each tag's stem points at the thing
  // itself: the Source's tag at its light, our universe's tag at the rim of the bubble that holds
  // every dome (the bottom of the rim as seen on screen, or the top when the bottom is out of view).
  nameCosmos() {
    const K = this.cosmos, V = this.srcView;
    const show = Math.max(K.u, V.u) > 0.5;
    const onScreen = (p) => {
      const v = this._dp.copy(p).project(this.camera);
      return v.z < 1 && Math.abs(v.x) < 0.95 && v.y > -0.95 && v.y < 0.85 ? v : null;
    };
    const put = (el, v) => {
      el.style.display = show && v ? 'block' : 'none';
      if (show && v) el.style.transform = `translate(${(v.x * 0.5 + 0.5) * this.vw}px, ${(-v.y * 0.5 + 0.5) * this.vh}px) translate(-50%, -100%)`;
    };
    put(K.srcLabel, onScreen(this._dp3 = (this._dp3 || new THREE.Vector3()).set(0, 1, 0).applyQuaternion(this.camera.quaternion).multiplyScalar(60).add(V.top)));
    // the rim of our universe's bubble, straight below (or above) its centre as the camera sees it
    const up = this._dp2.set(0, 1, 0).applyQuaternion(this.camera.quaternion);
    const R = 330, C = this.uniCentre;
    const lo = C.clone().addScaledVector(up, -R), hi = C.clone().addScaledVector(up, R);
    let v = onScreen(lo);
    if (!v) v = onScreen(hi);
    if (v) {
      const sp = this._dp2.copy(V.top).project(this.camera);
      if (Math.hypot((v.x - sp.x) * this.vw, (v.y - sp.y) * this.vh) < 260) v = null;
    }
    put(K.label, v ? v.clone() : null);
  }

  // fade the view beyond the universe in and out with the zoom; it breathes with Sol's heart
  updateSourceView(dt, t, beat) {
    const V = this.srcView;
    const sv = this._dp4 = (this._dp4 || new THREE.Vector3()).copy(V.top).project(this.camera);
    const near = this.zoom > 4.5 && sv.z < 1 && Math.abs(sv.x) < 1.3 && Math.abs(sv.y) < 1.3 ? 1 : 0;
    const want = !this.trip && this.domeView === null && !this.sel ? Math.max(clamp((this.zoom - 6) / 4, 0, 1), near) : 0;
    V.u = damp(V.u, want, 2, dt);
    V.g.visible = V.u > 0.01;
    if (!V.g.visible) {
      if (V.titled) {
        V.titled = false;
        this.app.ui.hideWorldTitle();
        this.app.sfx.startPad(65);
      }
      return;
    }
    const u = V.u;
    // Sol's heartbeat reaches out here as a slow swell, not its sharp double beat: the Source's
    // glow fills most of the screen, and a quick pulse on it read as the whole screen flickering
    V.beat = damp(V.beat || 0, beat, 3, dt);
    const b = V.beat;
    V.orb.update(dt, t, u, b * 0.6);
    V.corona.scale.setScalar(230 + b * 12);
    for (const sp of V.sprites) sp.material.opacity = u * 0.8;
    for (const m of V.mats) {
      m.uniforms.uTime.value = t;
      m.uniforms.uA.value = u * (0.85 + b * 0.25);
    }
    // the first time it appears: its name, and its music
    if (u > 0.6 && !V.titled) {
      V.titled = true;
      const J = this.journey();
      this.app.ui.worldTitle({ name: 'The Source', tag: 'Beyond the universe', lore: J.done ? 'Every world is joined to it by a thread of light. The way home is open.' : 'Every world is joined to it by a thread of light. One day, you will follow yours home.', open: true, small: true });
      this.app.sfx.startPad(52, 'source');
    } else if (V.titled && this.cosmos && this.cosmos.u > 0.6 && !V.cosmic) {
      V.cosmic = true;
      this.app.ui.worldTitle({ name: 'All That Is', tag: 'Every universe', lore: 'Ours is only one of them. Every universe hangs from the Source by a thread of light.', open: true, small: true });
    } else if (V.cosmic && this.cosmos && this.cosmos.u < 0.3) {
      V.cosmic = false;
      V.titled = false;
    } else if (u < 0.3 && V.titled) {
      V.titled = false;
      this.app.ui.hideWorldTitle();
      this.app.sfx.startPad(65);
    }
  }

  // Earth's sun: its own card, with the way into its trial
  inspectSun() {
    if (this.atDome !== null || this.trip) return;
    if (this.sel !== 'earth') this.inspect('earth');
    this.app.ui.worldTitle({ name: 'Sun', tag: "Earth's luminary", lore: 'The lamp of the day. It dances with the Moon over the land; rings of fire burn at its heart.', open: true });
    this.app.ui.openLuminary('ES');
    this.markLum('earth', 'sun', 0);
    this.app.sfx.play('rare');
  }

  // the tapped sun or moon wears the same seal a picked world wears, turning over it, and pulses
  markLum(world, kind, i) {
    const L = this.island(world).lum, B = L && L[kind === 'sun' ? 'suns' : 'moons'][i];
    this.clearLum();
    if (!B) return;
    this.ensureLumMark();
    // (Earth's Sun is as big as the Moon; the lights over the other worlds are small, so their seal is wider than they are)
    const size = world === 'earth' ? B.rad * 2.8 : Math.max(B.rad * 5, L.r * 0.34);
    this.lumSel = { world, g: B.g, size, lift: B.rad + size * 0.42, dist: size * 2.4 + (world === 'earth' ? 5.5 : 3.8) };
    this.lumMark.material.color.copy(glow(B.col ?? 0xffc35c, 1.6));
    // and the camera flies in to it, as it does to the Moon: a close shot from a clear side
    // (Earth's Sun is seen from as high as the Moon is; the lights over other worlds a little lower)
    const pos = B.g.getWorldPosition(new THREE.Vector3());
    this.inspectYaw = this.findClearYaw(this.island(world), { pos, dist: this.lumSel.dist, pitches: world === 'earth' ? [0.95, 1.1, 1.25] : [0.45, 0.65, 0.85] });
  }

  clearLum() {
    if (this.lumSel) this.lumSel.g.scale.setScalar(1);
    this.lumSel = null;
  }

  ensureLumMark() {
    if (this.lumMark) return;
    this.lumMark = new THREE.Sprite(new THREE.SpriteMaterial({ map: sealTexture(), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
    this.lumMark.renderOrder = 6;
    this.lumMark.visible = false;
    this.scene.add(this.lumMark);
  }

  // the Moon is Earth's other luminary: picked, it wears the seal too, even once it is free
  // (a sealed Moon has the rune of its own seal there already)
  moonMark() {
    const isl = this.sel && !this.lumSel ? this.island(this.sel) : null;
    if (!isl || !isl.w.onEarth || isl.seal) return null;
    this.ensureLumMark();
    if (!this._moonMark || this._moonMark.world !== isl.w.id) {
      this._moonMark = { world: isl.w.id, g: isl.g, size: isl.w.r * 1.15, lift: isl.w.r * 1.75 + 0.6, still: true };
    }
    this.lumMark.material.color.copy(glow(0x7fc4ff, 2.2));
    return this._moonMark;
  }

  // What a mouse over the dome (or far out: the domes, the Source, every universe) points at, tested
  // in the order tap() tests them, so the tip names what a click will do. null: nothing to click.
  hoverAt(x, y) {
    if (this.launching || this.trip || this.flight || this.inSource) return null;
    const rect = this.app.canvas.getBoundingClientRect(), rc = this.raycaster;
    rc.setFromCamera((this._hv || (this._hv = new THREE.Vector2())).set(((x - rect.left) / rect.width) * 2 - 1, -((y - rect.top) / rect.height) * 2 + 1), this.camera);
    const outerName = (h) => {
      const [di, wi] = h.object.userData.outer, O = this.outerWorlds.find((q) => q.di === di && q.wi === wi);
      return O ? `${O.name} · look closer` : null;
    };
    // away in another dome: its own worlds, or the dome itself (its card, and the way home)
    if (this.atDome !== null) {
      const own = rc.intersectObjects(this.outerWorlds.filter((q) => q.di === this.atDome).map((q) => q.pick), false)[0];
      if (own) return outerName(own);
      return rc.intersectObject(this.domePicks[this.atDome], false)[0] ? `${this.outer[this.atDome].D.name} · the way home` : null;
    }
    // All That Is: our universe, and the others round the Source
    if (this.cosmos && this.cosmos.u > 0.3 && this.domeView === null && !this.sel) {
      if (rc.intersectObjects(this.domePicks, false)[0] || rc.ray.intersectsSphere(this._uniSphere || (this._uniSphere = new THREE.Sphere(this.uniCentre.clone(), 330)))) return 'Our universe · see its domes';
      if (this.cosmos.others.some((q) => rc.ray.intersectsSphere(new THREE.Sphere(q.pos, q.R)))) return 'Another universe · its gate is closed';
    }
    // far out, our own dome comes close first
    if (this.zoom > 4.5 && this.domeView === null && rc.ray.intersectsSphere(this._homeSphere || (this._homeSphere = new THREE.Sphere(new THREE.Vector3(), 36)))) return 'Your dome · come close';
    // your own light-ship, in front of everything near it
    if (this.shipPick && this.ship.visible && rc.intersectObject(this.shipPick, false)[0]) return 'Your light-ship · go aboard';
    const near = this.nearPick();
    if (near) {
      const o = near.o, d = o.userData;
      if (near.kind === 'pin') return `${MISSIONS[d.mission].name} · see the stage`;
      if (near.kind === 'core') return 'The Central Sun · see it';
      if (near.kind === 'sun') return 'The Sun · Earth’s luminary';
      if (near.kind === 'lum') {
        const W = this.island(d.world);
        return `${d.name} · ${d.kind === 'sun' ? 'a sun' : 'a moon'} of ${W ? W.w.name : 'its world'}`;
      }
      return `${(this.island(d.id) || { w: { name: 'It' } }).w.name} · look closer`;
    }
    const picks = this.pickables.filter((p) => !this.seaBlocks(this.island(p.userData.id).g.position));
    const hit = rc.intersectObjects(picks, false)[0];
    if (hit) {
      const isl = this.island(hit.object.userData.id);
      return isl ? `${isl.w.name} · look closer` : null;
    }
    if (this.srcView && this.srcView.g.visible && this.srcView.u > 0.5 && rc.intersectObject(this.srcView.pick, false)[0]) return 'The Source · the way home';
    if (rc.intersectObject(this.solPick, false)[0]) return 'Sol · the heart of the dome';
    if (this.domeView !== null) {
      const ph = rc.intersectObjects(this.outerWorlds.filter((q) => q.di === this.domeView).map((q) => q.pick), false)[0];
      if (ph) return outerName(ph);
    }
    const dh = this.outer[0].g.visible ? rc.intersectObjects(this.domePicks, false)[0] : null;
    return dh ? `${this.outer[dh.object.userData.dome].D.name} · look inside` : null;
  }

  // The small things in front of the worlds (stage pins, the central sun, Earth's Sun, Moon and inner
  // well, the other worlds' suns and moons), for the ray already cast: the one the pointer is really
  // on. They used to be tested one kind after another, so a pin's post behind the Sun, or the Sun
  // behind the Moon, took the click and the tip. null: none of them (then the worlds themselves).
  nearPick() {
    const rc = this.raycaster, cand = [];
    const earthUp = !this.seaBlocks(this.island('earth').g.position);
    if (earthUp) {
      for (const o of this.pinPicks || []) cand.push([o, 'pin']);
      for (const [o, k] of [[this.sunPick, 'sun'], [this.moonPick, 'world'], [this.innerPick, 'world']]) if (o) cand.push([o, k]);
    }
    if (this.atDome === null && this.domeView === null && this.zoom <= 4.5 && this.camera.position.y > 0) cand.push([this.corePick, 'core']);
    for (const o of this.lumPicks || []) if (!this.seaBlocks(this.island(o.userData.world).g.position)) cand.push([o, 'lum']);
    // the picks are wider than what they stand for, and a pin's tall hit post reaches up past the Sun
    // and Moon when seen from the side. So: a pointer on a sun's or moon's own face (the inner 60% of
    // its pick) names that body, the one whose middle it is nearest (Orion's belt suns overlap); else
    // one on a pin's own beam names the pin whose beam it is nearest (a thin beam crossing a moon's
    // face, or a gem behind another pin's post, must not steal it), but a pin standing in FRONT of the
    // body, with the pointer right on its beam, is that pin; elsewhere the nearest pick
    const c = this._npC || (this._npC = new THREE.Vector3()), s = this._npS || (this._npS = new THREE.Vector3());
    const p = this._npP || (this._npP = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()]);
    let best = null, body = null, pin = null;
    for (const [o, kind] of cand) {
      const h = rc.intersectObject(o, false)[0];
      if (!h) continue;
      if (!best || h.distance < best.d) best = { o, kind, d: h.distance };
      o.getWorldScale(s);
      if (kind === 'pin') {
        o.localToWorld(p[0].set(0, -1.2, 0));
        o.localToWorld(p[1].set(0, 1.4, 0));
        // (max: right on the beam the squared distance can come out a hair below zero)
        const q = Math.sqrt(Math.max(0, rc.ray.distanceSqToSegment(p[0], p[1], p[2]))) / s.x;
        if (q < 0.28 && (!pin || q < pin.q)) pin = { o, kind, q, z: p[2].distanceTo(rc.ray.origin) };
      } else if (kind === 'sun' || kind === 'lum' || kind === 'core' || o === this.moonPick) {
        if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
        o.getWorldPosition(c);
        const R = o.geometry.boundingSphere.radius * Math.max(s.x, s.y, s.z);
        const q = rc.ray.distanceToPoint(c) / R;
        if (q < 0.6 && (!body || q < body.q)) body = { o, kind, q, z: c.distanceTo(rc.ray.origin) - R * 0.4 };
      }
    }
    if (body && pin && pin.q < 0.08 && pin.z < body.z) return pin; // the pin's own gem, in front of the body
    return body || pin || best;
  }

  // a sun or moon over another world: its card, with its trial (once the world has one)
  inspectLum(d) {
    if (this.atDome !== null || this.trip) return;
    if (this.sel !== d.world) this.inspect(d.world);
    // (one trial may stand for every sun in a sky: the Belt's three, lumAll)
    const mid = Object.keys(MISSIONS).find((k) => MISSIONS[k].world === d.world && MISSIONS[k].lum && MISSIONS[k].lum[0] === d.kind && (MISSIONS[k].lum[1] === d.i || MISSIONS[k].lumAll));
    this.app.ui.openLuminaryOf({ world: d.world, kind: d.kind, name: d.name, mid });
    this.markLum(d.world, d.kind, d.i);
    this.app.sfx.play('rare');
  }

  // the dome's own sun: its card, with its special stage and the way inside it
  inspectCore() {
    if (this.atDome !== null || this.trip || this.flight) return;
    this.sel = null;
    this.app.ui.worldTitle({ name: 'The Central Sun', tag: 'The heart of every light in the dome', lore: 'Every world\'s sun draws its light from it. Inside, light is born.', open: true, layer: 5 });
    this.app.ui.openSpecial('CS');
    this.app.sfx.play('rare');
  }

  // the on-screen camera pad far out: hold to keep turning or tilting the view
  camHold(y, p) {
    this.camSpin = { y, p };
    this.userView = true;
    this.lastDrag = performance.now();
    this.yawDrag = (this.yawDrag || 0) + y * 0.12;
    this.pitchTarget = clamp(this.pitchTarget + p * 0.08, -1.3, 1.45);
  }

  camRelease() {
    this.camSpin = null;
  }

  // back to the centre, the usual angle
  // the gyroscope (a button on phones): turning the phone turns the view, tilting it tilts it
  gyro(dYaw, dPitch) {
    if (this.inWorld) {
      this.worldMap.gyro(dYaw, dPitch);
      return;
    }
    if (this.inside && this.inner && !this.inHeart) {
      this.inner.gyro(dYaw, dPitch);
      return;
    }
    if (this.inside || this.inHeart || this.inSource || this.trip || this.launching) return;
    this.yawDrag = (this.yawDrag || 0) + dYaw;
    const far = this.zoom > 4.5 && !this.sel && this.domeView === null;
    const under = !!this.sel && !!this.island(this.sel).w.under;
    this.pitchTarget = clamp(this.pitchTarget + dPitch, far ? -1.3 : this.sel ? (under ? -0.3 : 0.25) : -0.55, far ? 1.45 : under ? 0.45 : 1.42);
    if (this.sel) this.inspectPitch = this.pitchTarget;
    if (far) this.userView = true;
    this.lastDrag = performance.now();
  }

  // Home: back to the start, our dome seen from the usual height with nothing picked
  // (from another dome, the journey home)
  goHome() {
    if (this.trip || this.flight || this.launching || this.inSource || this.inHeart) return;
    if (this.inWorld) this.exitWorld();
    if (this.inside) this.exitDome(true);
    if (this.atDome !== null) {
      this.travelTo({ home: true });
      return;
    }
    this.app.ui.closeSheet();
    this.app.ui.hideWorldTitle();
    this.select(null);
    this.domeView = null;
    this.camReset();
    this.zoomGoal = 1;
    this.zoomPan = new THREE.Vector3();
    this.app.sfx.play('whoosh');
  }

  camReset() {
    this.pan.set(0, 0, 0);
    this.userView = false;
    this.camSpin = null;
  }

  // looking at a far dome you are not in: only from long range
  farView() {
    return this.domeView !== null && this.atDome !== this.domeView;
  }

  zoomMin() {
    return this.farView() ? 1.25 : 0.55;
  }

  zoomMax() {
    if (this.sel) return 1.6;
    if (this.atDome !== null) return 1.7; // away: you stay in the dome you travelled to
    return this.domeView !== null ? 4 : 56;
  }

  // the dome the ship is visiting (null = home); kept on the app so a rebuilt map stays there
  get atDome() {
    return this.app.awayDome ?? null;
  }
  set atDome(v) {
    this.app.awayDome = v;
  }

  // look at another dome, with its teaser panel
  viewDome(i) {
    if (this.trip) return;
    this.domeView = i;
    this.sel = null;
    const D = this.outer[i].D;
    const away = this.atDome === i;
    const viaRift = this.atDome === null && i === 0;
    this.app.ui.worldTitle({ name: D.name, tag: away ? 'You are here · another dome' : 'Another dome · a future chapter', lore: D.sub, next: true, layer: 5 });
    this.app.ui.openDome(D, {
      away, viaRift, T: OUTER[i], known: this.app.save.landed.includes(i), locked: !this.riftOpen(), charted: this.charted(i),
      signals: this.app.save.signals.filter((s) => s.startsWith(i + ':')).length,
      onTravel: () => this.travelTo({ dome: i }), onHome: () => this.travelTo({ home: true }),
    });
    this.app.sfx.play('seal');
  }

  // a world just freed: its shield flashes and a second solar flash carries its light over the dome
  celebrate(id) {
    const isl = this.island(id);
    if (isl && isl.shield) isl.flashT = 0;
    this.solarT = 0;
  }

  // cinematic close-up of a world, with its title card and panel
  inspect(id) {
    const isl = this.island(id);
    const changed = this.sel !== id;
    this.clearLum();
    this.sel = id;
    this.domeView = null;
    this.focusTarget.copy(isl.base);
    if (isl.shield) isl.flashT = 0;
    if (changed) this.inspectYaw = this.findClearYaw(isl);
    if (changed || !this.app.ui.titleShown) this.app.ui.worldTitle(isl.w);
    this.app.ui.openWorld(id);
    // the first open world of a higher layer of the great map: once the camera has flown in, you rise
    const d = isl.w.open && (COSMOS[id] || {}).d;
    if (d > (this.app.save.rose || 3)) setTimeout(() => this.app.mode === 'overworld' && this.sel === id && !this.inWorld && this.app.ui.rise(d), 1500);
    this.app.sfx.play(isl.w.open ? 'rare' : 'seal');
  }

  // pick a camera angle where no other world blocks the view of this one
  // (at: one of its suns or moons, framed close up instead: { pos, dist, pitches })
  findClearYaw(isl, at = null) {
    const target = at ? at.pos : isl.base;
    const dist = (at ? at.dist : isl.w.r * 2.6 + 6.5) * (this.portrait ? 1.25 : 1);
    const cam = new THREE.Vector3(), seg = new THREE.Vector3(), rel = new THREE.Vector3();
    // worlds of the hollow realm are seen from low angles, so the camera stays under the sea
    const pitches = at ? at.pitches : isl.w.under ? [0.1, 0.22, 0.34] : isl.w.onEarth ? [0.95, 1.1, 1.25] : [0.5, 0.7, 0.9];
    let best = this.yaw, bestPitch = pitches[0], bestScore = Infinity;
    for (let j = 0; j < 24 * 3; j++) {
      const i = j % 24, pitch = pitches[Math.floor(j / 24)];
      const off = (i % 2 ? 1 : -1) * Math.ceil(i / 2) * (TAU / 24);
      const yaw = this.yaw + off;
      cam.set(target.x + Math.sin(yaw) * Math.cos(pitch) * dist, target.y + Math.sin(pitch) * dist, target.z + Math.cos(yaw) * Math.cos(pitch) * dist);
      seg.subVectors(target, cam);
      const len = seg.length();
      seg.divideScalar(len);
      let blocked = 0;
      for (const o of this.islands) {
        if (o === isl || (isl.w.onEarth && (o.w.id === 'earth' || o.w.onEarth))) continue;
        rel.subVectors(o.base, cam);
        const along = rel.dot(seg);
        if (along < 0 || along > len) continue;
        const perp = rel.addScaledVector(seg, -along).length();
        // the inspected world is wide too: keep neighbours off its whole disc
        const clear = o.w.r * 1.4 + isl.w.r * (along / len) + 0.6;
        if (perp < clear) blocked += clear - perp;
      }
      // outside the dome rim looks odd: keep the camera inside a sensible radius
      const rr = Math.hypot(cam.x, cam.z);
      if (rr > 46) blocked += (rr - 46) * 0.2;
      const score = blocked * 10 + Math.abs(off) * 0.6 + (pitch - 0.5) * 1.2;
      if (score < bestScore) {
        bestScore = score;
        best = yaw;
        bestPitch = pitch;
      }
    }
    this.inspectPitch = bestPitch;
    return best;
  }

  // PLAY: the camera dives into the mission site, a warp flash, then the mission starts
  launch(mid, cb) {
    // from inside a sun (or Sol's heart) the light takes you straight in
    if (this.inHeart) {
      this.launching = true;
      this.app.ui.closeSheet();
      this.app.ui.hideWorldTitle();
      this.app.ui.warp();
      this.app.sfx.play('warp');
      setTimeout(cb, 450);
      return;
    }
    if (this.inWorld) {
      this.launching = true;
      this.worldMap.launch(mid, cb);
      return;
    }
    if (this.inside) {
      this.launching = true;
      this.inner.launch(mid, cb);
      return;
    }
    const isl = this.island(this.sel || 'earth');
    const pin = isl.pins.find((p) => p.mid === mid);
    const T = MISSIONS[mid] && MISSIONS[mid].trial;
    // (a sun's or moon's trial over another world: the view flies into that light)
    const LM = MISSIONS[mid] && MISSIONS[mid].lum, li = LM && this.island(MISSIONS[mid].world).lum;
    const lumG = li && (li[LM[0] === 'sun' ? 'suns' : 'moons'][LM[1]] || {}).g;
    const pos = lumG ? lumG.getWorldPosition(new THREE.Vector3())
      : MISSIONS[mid] && MISSIONS[mid].special === 'sun' ? this.core.getWorldPosition(new THREE.Vector3())
      : T === 'sun' && isl.lum ? isl.lum.sun.getWorldPosition(new THREE.Vector3())
      : T === 'moon' ? this.island('moon').g.position.clone().setY(this.island('moon').g.position.y + 1)
      : pin ? pin.gem.getWorldPosition(new THREE.Vector3()) : isl.g.position.clone();
    this.launching = { t: 0, pos, cb, warped: false };
    this.app.ui.closeSheet();
    this.app.ui.hideWorldTitle();
    this.app.sfx.play('whoosh');
  }

  // overview (no world open)
  select(id) {
    if (this.inWorld) {
      if (!id) this.app.ui.hideWorldTitle();
      return;
    }
    if (this.inside) {
      if (id) this.inner.select(id);
      else this.inner.deselect();
      return;
    }
    if (id) {
      this.goTo(id);
      return;
    }
    // leaving a world of the hollow realm keeps the view below the sea
    if (this.sel && this.island(this.sel).w.under) this.pitchTarget = -0.28;
    this.clearLum();
    this.sel = null;
    this.domeView = this.atDome; // while away, keep looking at the dome you are in
    this.focusTarget.set(0, 3, 0);
    this.app.ui.hideWorldTitle();
  }

  // the "Look below" button: tilt under the sea to the hollow realm and Sol
  lookBelow() {
    if (this.inWorld) this.exitWorld(true);
    if (this.inside) this.exitDome(true);
    this.sel = null;
    this.domeView = null;
    this.pitchTarget = -0.28;
    this.app.ui.closeSheet();
    this.app.ui.hideWorldTitle();
  }

  // ------------------------------------------------------------ input
  bindPointer() {
    const c = this.app.canvas;
    let down = null;
    const touches = new Map(); // fingers on the globe, for pinch to zoom
    if (!c.dataset.noMenu) {
      c.dataset.noMenu = '1';
      c.addEventListener('contextmenu', (e) => e.preventDefault());
    }
    this.onDown = (e) => {
      this.app.ui.hoverTip(null);
      if (this.app.mode !== 'overworld' || this.inSource) return;
    // a new gesture starts clean: fingers lifted in another view never reached this one
      if (e.isPrimary) {
        touches.clear();
        down = null;
        this.dragging = false;
      }
      if (this.gate) {
        this.gate.pointer(e, 'down');
        return;
      }
      if (this.inHeart) {
        try {
          c.setPointerCapture(e.pointerId);
        } catch (err) { /* ignore */ }
        this.heart.down(e);
        return;
      }
      if (this.inWorld) {
        try {
          c.setPointerCapture(e.pointerId);
        } catch (err) { /* ignore */ }
        this.worldMap.down(e);
        return;
      }
      if (this.inside) {
        try {
          c.setPointerCapture(e.pointerId);
        } catch (err) { /* ignore */ }
        this.inner.down(e);
        return;
      }
      touches.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (touches.size >= 2) {
        // a second finger: pinch to zoom, not turn
        if (this.panVel) this.panVel.set(0, 0, 0);
        down = null;
        this.dragging = false;
        return;
      }
      down = { x: e.clientX, y: e.clientY, lx: e.clientX, ly: e.clientY, lt: performance.now(), moved: 0, id: e.pointerId, turn: e.button === 2 || e.ctrlKey || e.shiftKey || e.altKey };
      if (this.panVel) this.panVel.set(0, 0, 0); // a touch catches the glide
      this.dragging = true;
      try {
        c.setPointerCapture(e.pointerId);
      } catch (err) { /* ignore */ }
      this.yawVel = 0;
    };
    this.onMove = (e) => {
      if (this.inSource) return;
      if (this.gate) {
        this.gate.pointer(e, 'move');
        return;
      }
      if (this.inHeart) {
        this.heart.move(e);
        return;
      }
      if (this.inWorld) {
        this.worldMap.move(e);
        return;
      }
      if (this.inside) {
        this.inner.move(e);
        return;
      }
      // a mouse with no button down over the dome: a pointer and a name over what can be clicked
      if (e.pointerType === 'mouse' && !down) {
        this.app.ui.hoverTip(this.hoverAt(e.clientX, e.clientY), e.clientX, e.clientY);
        return;
      }
      if (touches.has(e.pointerId) && touches.size >= 2) {
        const [a, b] = [...touches.values()];
        const before = Math.hypot(a.x - b.x, a.y - b.y);
        touches.set(e.pointerId, { x: e.clientX, y: e.clientY });
        const [a2, b2] = [...touches.values()];
        const after = Math.hypot(a2.x - b2.x, a2.y - b2.y);
        this.zoomGoal = this.zoomPan = null;
        this.fly = null;
        if (before > 10 && after > 10) this.zoom = clamp(this.zoom * (before / after), this.zoomMin(), this.zoomMax());
        return;
      }
      if (touches.has(e.pointerId)) touches.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (!down || e.pointerId !== down.id) return;
      const dx = e.clientX - down.lx, dy = e.clientY - down.ly;
      const now = performance.now();
      const dtm = Math.max(8, now - down.lt) / 1000;
      down.lx = e.clientX;
      down.ly = e.clientY;
      down.lt = now;
      down.moved += Math.abs(dx) + Math.abs(dy);
      // far out (the universe, the Source, every universe) dragging moves the whole picture with
      // your hand, like a map; the right button (or Ctrl / Shift) turns and tilts it instead
      const far = this.zoom > 4.5 && !this.sel && this.domeView === null && !this.trip;
      if (far && !down.turn) {
        const wpp = (2 * this.dist * Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2))) / (this.vh || innerHeight);
        const up = this._panUp || (this._panUp = new THREE.Vector3());
        up.set(0, 1, 0).applyQuaternion(this.camera.quaternion);
        const d = new THREE.Vector3(Math.cos(this.yaw), 0, -Math.sin(this.yaw)).multiplyScalar(-dx * wpp).addScaledVector(up, dy * wpp);
        this.fly = null; // (a drag takes over from the glide)
        this.pan.add(d);
        if (this.pan.length() > 3000) this.pan.setLength(3000);
        else this.focus.add(d);
        // how fast the hand moves (smoothed), for the glide after release
        const pv = this.panVel || (this.panVel = new THREE.Vector3());
        pv.lerp(d.clone().divideScalar(dtm), 0.5);
        this.lastDrag = performance.now();
        return;
      }
      this.yawDrag = (this.yawDrag || 0) - dx * 0.005;
      // in the overview you can tilt below the sea to see the lower half and Sol
      const under = !!this.sel && !!this.island(this.sel).w.under;
      // a world you inspect can be seen from straight above, and the angle you choose stays
      this.pitchTarget = clamp(this.pitchTarget + dy * 0.003, far ? -1.3 : this.sel ? (under ? -0.3 : 0.25) : -0.55, far ? 1.45 : under ? 0.45 : 1.42);
      if (this.sel) this.inspectPitch = this.pitchTarget;
      if (far) this.userView = true;
      this.lastDrag = performance.now();
      this.yawVel = (-dx * 0.005) / dtm;
    };
    this.onUp = (e) => {
      touches.delete(e.pointerId);
      if (this.inSource) {
        down = null;
        return;
      }
      if (this.gate) {
        this.gate.pointer(e, 'up');
        down = null;
        return;
      }
      if (this.inHeart) {
        this.heart.up(e);
        down = null;
        this.dragging = false;
        return;
      }
      if (this.inWorld) {
        this.worldMap.up(e);
        down = null;
        this.dragging = false;
        return;
      }
      if (this.inside) {
        this.inner.up(e);
        down = null;
        this.dragging = false;
        return;
      }
      if (!down || e.pointerId !== down.id) return;
      this.dragging = false;
      // no glide after a tap, or if the finger rested before it lifted
      if (this.panVel && (down.moved < 8 || performance.now() - down.lt > 90)) this.panVel.set(0, 0, 0);
      if (down.moved < 8) {
        this.yawVel = 0;
        this.tap(e.clientX, e.clientY);
      }
      down = null;
    };
    this.onWheel = (e) => {
      if (this.app.mode !== 'overworld' || this.gate || this.inSource) return;
      if (this.inHeart) {
        this.heart.wheel(e);
        return;
      }
      if (this.inWorld) {
        this.worldMap.wheel(e);
        return;
      }
      if (this.inside) {
        this.inner.wheel(e);
        return;
      }
      // looking at another dome: zooming in all the way goes inside the world under the cursor
      if (this.domeView !== null && !this.trip && e.deltaY < 0 && this.zoom <= this.zoomMin() + 0.01) {
        const rect = this.app.canvas.getBoundingClientRect();
        this.raycaster.setFromCamera(new THREE.Vector2(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1), this.camera);
        const ph = this.raycaster.intersectObjects(this.outerWorlds.filter((q) => q.di === this.domeView).map((q) => q.pick), false)[0];
        if (ph) {
          const [di, wi] = ph.object.userData.outer;
          this.enterWorld(`outer:${di}:${wi}`);
          return;
        }
        if (this.farView() && !this.warnedFar) {
          this.warnedFar = true;
          this.app.ui.toast('Too far to see closer. Zoom in on one of its worlds to scan it, or travel there to land.', 3.5);
        }
      }
      // zooming in all the way goes inside whatever is under the cursor: a world, Sol, or the dome
      const home = this.domeView === null && !this.trip && !this.flight && this.atDome === null;
      if (home && e.deltaY < 0 && this.zoom <= 0.56) {
        const under = this.pickAt(e.clientX, e.clientY);
        if (under) this.enterWorld(under);
        else if (this.sel) this.enterWorld(this.sel);
        else this.enterDome();
        return;
      }
      // zoom far out to see the other domes
      if (e.deltaY > 0 && this.atDome !== null && this.zoom >= this.zoomMax() - 0.01 && !this.warnedAway) {
        this.warnedAway = true;
        this.app.ui.toast('You are in another dome now. The only way back is the trip home: tap the dome and choose <b>Return home</b>.', 4);
      }
      this.zoomGoal = this.zoomPan = null;
      this.fly = null;
      this.zoom = clamp(this.zoom * wheelFactor(e), this.zoomMin(), this.zoomMax());
    };
    c.addEventListener('pointerdown', this.onDown);
    c.addEventListener('pointermove', this.onMove);
    c.addEventListener('pointerup', this.onUp);
    c.addEventListener('pointercancel', this.onUp);
    c.addEventListener('wheel', this.onWheel, { passive: true });
  }

  tap(x, y) {
    if (this.launching || this.trip) return;
    const rect = this.app.canvas.getBoundingClientRect();
    const ndc = new THREE.Vector2(((x - rect.left) / rect.width) * 2 - 1, -((y - rect.top) / rect.height) * 2 + 1);
    this.raycaster.setFromCamera(ndc, this.camera);
    // away in another dome: only its own worlds, or the dome itself (with the way home)
    if (this.atDome !== null) {
      const own = this.raycaster.intersectObjects(this.outerWorlds.filter((q) => q.di === this.atDome).map((q) => q.pick), false)[0];
      if (own) this.openOuterWorld(...own.object.userData.outer);
      else this.viewDome(this.atDome);
      return;
    }
    if (this.cosmos && this.cosmos.u > 0.3 && this.domeView === null && !this.sel) {
      const ray = this.raycaster.ray;
      // our universe (or any dome in it): in, one step, to the universe itself, where every dome can
      // be told apart; a tap there then picks the dome, and a tap in the dome the world
      const dh = this.raycaster.intersectObjects(this.domePicks, false)[0];
      if (dh || ray.intersectsSphere(this._uniSphere || (this._uniSphere = new THREE.Sphere(this.uniCentre.clone(), 330)))) {
        this.zoomGoal = 9.5;
        this.zoomPan = new THREE.Vector3();
        this.app.sfx.play('whoosh');
        return;
      }
      const o = this.cosmos.others.find((q) => ray.intersectsSphere(new THREE.Sphere(q.pos, q.R)));
      if (o) {
        // another universe: closer to it; its gate stays shut
        this.zoomGoal = Math.max(21, this.zoom * 0.6);
        this.zoomPan = o.pos.clone().sub(this.srcView.top).multiplyScalar(0.85);
        this.app.ui.toast('Another universe, on its own thread from the Source. Its gate is closed to us, for now.', 3.5);
        this.app.sfx.play('whoosh');
        return;
      }
    }
    // far out (the Source, All That Is), a tap on our own dome brings it close first: its worlds,
    // pins and suns answer only once the view is near enough to tell them apart (a tap on the small
    // dome used to fly to whichever world happened to be under the finger)
    if (this.zoom > 4.5 && this.domeView === null && this.raycaster.ray.intersectsSphere(this._homeSphere || (this._homeSphere = new THREE.Sphere(new THREE.Vector3(), 36)))) {
      this.sel = null;
      this.app.ui.closeSheet();
      this.zoomGoal = 1.4;
      this.zoomPan = new THREE.Vector3();
      this.app.sfx.play('whoosh');
      return;
    }
    // your light-ship: aboard, to its bridge (bridge.js)
    if (this.shipPick && this.ship.visible && !this.flight && this.raycaster.intersectObject(this.shipPick, false)[0]) {
      this.enterBridge();
      return;
    }
    // pins, the central sun, Earth's Sun, Moon and inner well, other worlds' suns and moons: the
    // nearest under the finger (they hang in front of the worlds, and Inner Earth's well sits inside
    // Earth's own pick sphere, so all of them are tested before the worlds)
    const near = this.nearPick();
    if (near) {
      const d = near.o.userData;
      if (near.kind === 'pin') {
        this.app.selMission = d.mission;
        if (this.sel === d.id) {
          this.clearLum();
          this.app.ui.openWorld(d.id);
        } else this.goTo(d.id);
        this.app.sfx.play('click');
      } else if (near.kind === 'core') this.inspectCore();
      else if (near.kind === 'sun') this.inspectSun();
      else if (near.kind === 'lum') this.inspectLum(d);
      else this.goTo(d.id);
      return;
    }
    // the sea is solid: from above you can only tap upper worlds, from below only the hollow realm
    const picks = this.pickables.filter((p) => !this.seaBlocks(this.island(p.userData.id).g.position));
    const hit = this.raycaster.intersectObjects(picks, false)[0];
    if (hit) {
      if (this.zoom > 4.5) this.zoomGoal = 1.4;
      this.goTo(hit.object.userData.id);
      return;
    }
    if (this.srcView && this.srcView.g.visible && this.srcView.u > 0.5 && this.raycaster.intersectObject(this.srcView.pick, false)[0]) {
      const J = this.journey();
      if (J.done) this.enterSource(false);
      else this.app.ui.toast(`The Source. The way home opens at the end of your journey: every stage won (${J.won}/${J.stages}), every far dome landed (${J.landed}/${J.domes}).`, 4.5);
      return;
    }
    if (this.raycaster.intersectObject(this.solPick, false)[0]) {
      this.enterWorld('sol');
      return;
    }
    if (this.domeView !== null) {
      const ph = this.raycaster.intersectObjects(this.outerWorlds.filter((q) => q.di === this.domeView).map((q) => q.pick), false)[0];
      if (ph) {
        this.openOuterWorld(...ph.object.userData.outer);
        return;
      }
    }
    const dh = this.outer[0].g.visible ? this.raycaster.intersectObjects(this.domePicks, false)[0] : null;
    if (dh) this.viewDome(dh.object.userData.dome);
    else this.app.deadTap(); // a tap on nothing (counted: a sign a player may be lost)
  }

  resize(w, h) {
    this.camera.aspect = w / h;
    this.portrait = w < h;
    this.camera.fov = this.portrait ? 58 : 45;
    this.camera.updateProjectionMatrix();
    this.vw = w;
    this.vh = h;
    if (this.inner) this.inner.resize(w, h);
    if (this.worldMap) this.worldMap.resize(w, h);
    if (this.heart) this.heart.resize(w, h);
    if (this.source) this.source.resize(w, h);
  }

  // what world (or Sol) is under the screen point, if any
  pickAt(x, y) {
    const rect = this.app.canvas.getBoundingClientRect();
    this.raycaster.setFromCamera(new THREE.Vector2(((x - rect.left) / rect.width) * 2 - 1, -((y - rect.top) / rect.height) * 2 + 1), this.camera);
    if (this.raycaster.intersectObject(this.solPick, false)[0]) return 'sol';
    const picks = this.pickables.filter((p) => !this.seaBlocks(this.island(p.userData.id).g.position));
    const hit = this.raycaster.intersectObjects(picks, false)[0];
    return hit ? hit.object.userData.id : null;
  }

  // ------------------------------------------------------------ inside one world
  // a big map of that world alone (worldmap.js), in 3D or as a flat 2D map
  enterWorld(id, instant = false) {
    const outer = String(id).startsWith('outer:');
    if (this.trip || this.flight || (this.atDome !== null && !outer)) return;
    this.worldDome = outer ? Number(String(id).split(':')[1]) : null;
    if (this.inWorld && this.worldMap.id === id) return;
    if (this.inWorld) this.exitWorld(true);
    this.worldFrom = this.inside ? 'dome' : 'globe';
    if (this.inside) this.inner.leave();
    this.worldMap = new WorldMap(this, id, { PAL, NOISE_GLSL, swirlMaterial });
    this.worldMap.resize(this.vw || innerWidth, this.vh || innerHeight);
    this.inWorld = true;
    this.app.insideWorld = id;
    this.app.ui.closeSheet();
    for (const isl of this.islands) isl.label.style.display = 'none'; if (this.sunTag) this.sunTag.style.display = 'none'; if (this.coreTag) this.coreTag.style.display = 'none';
    for (const O of this.outerWorlds) O.label.style.display = 'none';
    this.worldMap.enter();
    if (!instant) {
      this.app.ui.warp();
      this.app.sfx.play('warp');
    }
    // Sol has a special stage: its card opens as you arrive
    if (id === 'sol') setTimeout(() => this.inWorld && this.worldMap && this.worldMap.id === 'sol' && !this.launching && this.app.ui.openSpecial((this.app.save.stars.N3 || 0) > 0 ? 'SOL' : 'SH'), instant ? 0 : 900); // (once Nibiru is free: the Heart of Sol)
    this.app.ui.domeButton(this.inside, this.worldMap.w.name);
    if (outer) this.outerPanel();
  }

  // inside a world of another dome: a long-range scan from afar, or the world you landed on
  outerPanel() {
    const M = this.worldMap, di = M.O.di, wi = M.O.wi, landed = this.landing;
    this.landing = null;
    this.app.ui.openOuterInside(M.O, {
      scan: M.scan, known: M.known, locked: !this.riftOpen(), charted: this.charted(di), landed, label: this.travelLabel(di, true), signal: M.sig ? { found: M.sig.found, name: M.sig.name } : null,
      onTravel: () => {
        this.exitWorld(true);
        this.travelTo({ dome: di, world: wi });
      },
    });
  }

  // how far along the journey is: every stage won, every far dome landed in
  journey() {
    const S = this.app.save, ids = Object.keys(MISSIONS).filter((id) => !MISSIONS[id].trial && !MISSIONS[id].hidden && !MISSIONS[id].mode && !MISSIONS[id].special && !MISSIONS[id].inStar); // (a star's trials are a road of their own: they never shut what was open)
    const won = ids.filter((id) => (S.stars[id] || 0) > 0).length;
    // (once open, the way home stays open: new chapters add stages, and must not shut it again for a
    // player who had already finished, or who has already gone home. JOURNEY_1 is the road as it
    // stood before Saturn: a save that has won all of it, with every far dome landed, had the way
    // open, and keeps it whatever is added after)
    const landedAll = S.landed.length >= OUTER.length;
    let done = (won === ids.length || JOURNEY_1.every((id) => (S.stars[id] || 0) > 0)) && landedAll;
    if (done && !S.wayOpen) {
      S.wayOpen = true;
      this.app.saveNow();
    }
    done = done || !!S.wayOpen || !!S.homecoming;
    return { won, stages: ids.length, landed: S.landed.length, domes: OUTER.length, done };
  }

  // the last stage: the Source, outside this universe. Preview shows it before the journey is done.
  enterSource(preview = false) {
    if (this.inSource) return;
    this.source = new SourceRealm(this, NOISE_GLSL, { preview: preview || !this.journey().done });
    this.source.resize(this.vw || innerWidth, this.vh || innerHeight);
    this.warmSource();
    this.inSource = true;
    if (this.heart && this.heart.gateLabel) this.heart.gateLabel.style.display = 'none';
    this.app.ui.closeSheet();
    this.app.ui.hideWorldTitle();
    this.app.ui.hide('ow');
    this.app.ui.cine(true);
    this.app.ui.sourceUI(true);
    this.app.ui.warp();
    this.app.flash(1);
    this.app.sfx.play('portal');
    this.app.sfx.startPad(52, 'source');
  }

  // the story's beginning, in the same place as its end: the Source breathes out the worlds, some
  // forget the light, and your light leaves home for Earth. Then the worlds, as they are now.
  enterPrologue(done = null) {
    if (this.inSource) return;
    this.source = new SourceRealm(this, NOISE_GLSL, { prologue: true });
    this.source.resize(this.vw || innerWidth, this.vh || innerHeight);
    this.warmSource();
    this.inSource = true;
    this.prologueDone = done;
    this.app.ui.closeSheet();
    this.app.ui.hideWorldTitle();
    this.app.ui.hide('ow');
    this.app.ui.cine(true);
    this.app.ui.sourceUI(true);
    document.getElementById('sourceUI').classList.add('pro');
    this.app.sfx.startPad(52, 'source');
  }

  exitPrologue() {
    document.getElementById('sourceUI').classList.remove('pro');
    this.exitSource();
    this.app.flash(1);
    const done = this.prologueDone;
    this.prologueDone = null;
    if (done) done();
  }

  exitSource() {
    if (!this.inSource) return;
    this.inSource = false;
    this.source.dispose();
    this.source = null;
    this.app.ui.sourceUI(false, true);
    this.app.ui.cine(false);
    this.app.ui.show('ow');
    this.app.ui.warp();
    this.app.sfx.startPad(65);
    if (this.inHeart) {
      this.heart.enter();
      this.app.ui.domeButton(false, 'the Heart', true);
    }
  }

  // inside Sol: the Heart, where the life force of every dome is born
  enterHeart() {
    if (this.inHeart || !this.inWorld) return;
    this.worldMap.leave();
    this.heart = new SolHeart(this, NOISE_GLSL);
    this.heart.resize(this.vw || innerWidth, this.vh || innerHeight);
    this.inHeart = true;
    this.heart.enter();
    this.app.ui.domeButton(false, 'the Heart', true);
    this.app.sfx.play('portal');
  }

  // inside the central sun (suncore.js): it uses the Heart's place, so its input, size and the
  // way out all work the same; it opens from the globe view, not from a world
  enterCore() {
    if (this.inHeart || this.inWorld || this.inside || this.trip || this.flight || this.launching || this.atDome !== null) return;
    this.app.ui.closeSheet();
    this.heart = new SunCore(this);
    this.heart.resize(this.vw || innerWidth, this.vh || innerHeight);
    this.inHeart = true;
    this.coreView = true;
    for (const isl of this.islands) isl.label.style.display = 'none';
    this.heart.enter();
    this.app.ui.domeButton(false, 'the Sun', true);
    this.app.ui.warp();
    this.app.sfx.play('portal');
  }

  // a new look for the light-ship (the Hangar on its bridge): its body rebuilt in place, so the map,
  // its pick target and its flights keep the same ship
  applyShipLook() {
    const L = makeLightShip(shipLook(this.app.save));
    this.ship.remove(this.shipBody);
    this.shipBody.traverse((o) => {
      if (o.geometry) o.geometry.dispose();
      if (o.material) o.material.dispose();
    });
    this.ship.add(L.body);
    this.shipBody = L.body;
    this.engine = L.engine;
    if (this.inner) this.inner.applyShipLook();
    this.trailRGB = undefined;
    this.trailPrism = undefined;
  }

  // aboard the light-ship: its bridge (bridge.js), in the Heart's place like the central sun. Its
  // code loads the first time (or ahead, prewarmBridge); the bridge is then kept for the next time
  async loadBridge() {
    if (!this._bridgeP) this._bridgeP = import('./bridge.js').then(({ Bridge }) => (this._bridge = new Bridge(this)));
    return this._bridgeP;
  }

  async enterBridge() {
    if (this.inHeart || this.inWorld || this.inside || this.trip || this.flight || this.launching || this.atDome !== null || this.inSource) return;
    this.app.ui.closeSheet();
    this.app.ui.hideWorldTitle();
    this.sel = null;
    const B = await this.loadBridge();
    if (this.disposed || this.inHeart || this.inWorld || this.inside || this.launching) return;
    this.heart = B;
    B.resize(this.vw || innerWidth, this.vh || innerHeight);
    this.inHeart = true;
    this.bridgeView = true;
    for (const isl of this.islands) isl.label.style.display = 'none';
    this.app.ui.domeButton(false, 'the ship', true);
    B.enter(); // (after the Leave button: the bridge's own hint replaces the one it sets)
    this.app.ui.warp();
    this.app.sfx.play('portal');
  }

  // the bridge built and drawn once while the map is quiet, so its shaders are ready before the
  // first boarding (it is drawn into a small target nobody sees)
  prewarmBridge() {
    if (this._bridge || this.disposed) return;
    // (after the dome's inside, while that is still being made: one at a time)
    if (this.inner && !this.inner.ready) {
      this._bridgeWarm = setTimeout(() => this.prewarmBridge(), 1500);
      return;
    }
    this.loadBridge().then((B) => {
      if (this.disposed || this.inHeart) return;
      // (compileAsync builds the shaders without holding up the map where the browser can do it
      // in the background; else they are built in one go, a moment the map barely notices)
      const r = this.app.renderer;
      B.resize(1, 1);
      B.update(0);
      try {
        if (r.compileAsync) r.compileAsync(B.scene, B.camera).catch(() => {});
        else r.compile(B.scene, B.camera);
      } catch (e) { /* (the first boarding builds what is missing) */ }
    });
  }

  // the Asteroid Run (flight.js), from the Star chart on the bridge: it takes the bridge's place, and
  // its way out goes back aboard
  async enterFlight() {
    if (!this.bridgeView || this.flightView) return;
    const { FlightRun } = await import('./flight.js');
    if (!this.bridgeView || this.disposed) return;
    this.heart.leave();
    this.bridgeView = false;
    this.flightView = true;
    this.heart = new FlightRun(this);
    this.heart.resize(this.vw || innerWidth, this.vh || innerHeight);
    this.app.ui.domeButton(false, 'the run', true);
    this.heart.enter();
    this.app.ui.warp();
  }

  leaveFlight() {
    if (!this.flightView) return;
    this.flightView = false;
    this.heart.dispose();
    this.heart = this._bridge;
    this.bridgeView = true;
    this.heart.resize(this.vw || innerWidth, this.vh || innerHeight);
    this.app.ui.domeButton(false, 'the ship', true);
    this.heart.enter();
    this.app.ui.warp();
    this.app.sfx.play('whoosh');
  }

  exitHeart() {
    if (!this.inHeart) return;
    if (this.flightView) return this.leaveFlight(); // (out of the run: back on the bridge)
    this.inHeart = false;
    if (this.bridgeView) {
      // off the ship: the bridge is kept, the map comes back as it was
      this.bridgeView = false;
      this.heart.leave();
      this.heart = null;
      this.app.ui.closeSheet();
      this.app.ui.hideWorldTitle();
      this.app.ui.domeButton(false);
      this.app.ui.warp();
      this.app.sfx.play('whoosh');
      return;
    }
    this.heart.dispose();
    this.heart = null;
    this.app.ui.closeSheet();
    this.app.ui.warp();
    this.app.sfx.play('whoosh');
    if (this.coreView) {
      // out of the central sun: back to the globe, its card waiting
      this.coreView = false;
      this.app.ui.domeButton(false);
      this.inspectCore();
      return;
    }
    const M = this.worldMap;
    M.heartDive = null;
    M.enter();
    this.app.ui.domeButton(this.inside, M.w.name);
  }

  exitWorld(instant = false) {
    if (!this.inWorld) return;
    const id = this.worldMap.id;
    this.inWorld = false;
    this.app.insideWorld = null;
    this.worldMap.leave();
    this.worldMap.dispose();
    this.worldMap = null;
    this.launching = false;
    this.app.ui.closeSheet();
    this.app.ui.hideWorldTitle();
    if (!instant) {
      this.app.ui.warp();
      this.app.sfx.play('whoosh');
    }
    if (this.inside) {
      // back on the dome map, over the land you came from
      this.inner.active = true;
      const L = this.inner.lands.find((q) => q.w.id === id);
      if (L) this.inner.focusTarget.copy(L.c);
      this.inner.hTarget = 120;
    } else if (String(id).startsWith('outer:')) {
      // back to the dome that world belongs to
      this.zoom = 1;
      const di = Number(String(id).split(':')[1]);
      this.domeView = di;
      // visiting that dome: its own panel (with the way home); otherwise the world you left
      if (this.atDome === di) this.viewDome(di);
      else this.openOuterWorld(di, Number(String(id).split(':')[2]));
    } else if (id !== 'sol') {
      this.zoom = 1;
      this.inspect(id);
    }
    this.app.ui.domeButton(this.inside);
  }

  // from anywhere inside, all the way out in one glide: past our dome and the far domes,
  // out of the universe to the Source and every universe beyond it
  // (one quiet glide, Dec 2026: it used to leave each place with its own warp, a white flash and a ripple of rings
  // over the map, rebuild the world's map for one frame on the way out of a Heart, then jump most of the way out
  // in a third of a second; now each place closes without its effects and the zoom eases out over FLY_T)
  flyOut() {
    if (this.trip || this.flight || this.launching || this.atDome !== null) return;
    if (this.inHeart) {
      if (this.flightView || this.bridgeView || this.coreView) this.exitHeart(); // (their own ways out)
      else {
        // (out of a world's Heart: no need to bring the world's map back first)
        this.inHeart = false;
        this.heart.dispose();
        this.heart = null;
        if (this.worldMap) this.worldMap.heartDive = null;
      }
    }
    if (this.inWorld) this.exitWorld(true);
    if (this.inside) {
      this.exitDome(true);
      this.dist = 26; // (from close above the dome, as a plain way out starts)
    }
    this.sel = null;
    this.domeView = null;
    this.app.ui.closeSheet();
    this.app.ui.hideWorldTitle();
    this.zoomGoal = this.zoomPan = null;
    this.fly = { k: 0, z0: Math.max(0.5, this.zoom), pan0: this.pan.clone() };
    this.app.flash(0.3);
    this.app.sfx.play('whoosh');
    this.app.ui.domeButton(false);
  }

  // ------------------------------------------------------------ inside the dome
  // Inside, the world is a vast map (innermap.js); outside, it is a small globe in space.
  enterDome(instant = false) {
    if (this.inside || this.trip || this.flight || this.atDome !== null) return;
    if (!this.inner) this.makeInner(false);
    else this.inner.finish(); // (whatever the idle map had not made yet)
    this.inside = true;
    this.app.insideDome = true;
    this.sel = null;
    this.domeView = null;
    this.app.ui.closeSheet();
    this.app.ui.hideWorldTitle();
    for (const isl of this.islands) isl.label.style.display = 'none'; if (this.sunTag) this.sunTag.style.display = 'none'; if (this.coreTag) this.coreTag.style.display = 'none';
    this.inner.enter(instant);
    if (!instant) {
      this.app.ui.warp();
      this.app.sfx.play('warp');
    }
    this.app.ui.domeButton(true);
  }

  // (the last map's, if it was finished and shows the same worlds: see dispose)
  makeInner(later) {
    const sp = this.app.spareInner;
    this.app.spareInner = null;
    if (sp && sp.sig === innerSig(this.app)) {
      this.inner = sp.inner;
      this.inner.adopt(this);
    } else {
      if (sp) sp.inner.dispose();
      this.inner = new InnerMap(this, { PAL, ROUTES, NOISE_GLSL, swirlMaterial, flowMaterial }, later);
    }
    this.inner.resize(this.vw || innerWidth, this.vh || innerHeight);
  }

  // The dome's inside, made ahead a little each frame while the globe sits still, from a moment
  // after the map appears: the first "Enter the dome" was a stop while all of it was made, then
  // its shaders (Dec 2026, an iPhone player). A finger on the globe, the spin after a flick, a glide
  // to a world, a flight or a trip pauses it.
  stepInner() {
    if (this.inner && this.inner.ready) return;
    if (this.t < 2.5 || this.dragging || Math.abs(this.yawVel) > 0.05 || this.zoomGoal !== null || this.trip || this.flight || this.launching || this.fly || this.atDome !== null) return;
    if (!this.inner) this.makeInner(true);
    else this.inner.buildMore(4);
    holdPerf(this.app);
  }

  // The Source's shaders started in the background as it opens, the hidden ones too: the prologue's worlds come out
  // of it 5 s in, and their first showing built their shaders then (a 0.2-0.5 s stop on a computer, Dec 2026). Only
  // where shaders can be built in the background (else the first showing builds them, as before).
  warmSource() {
    const r = this.app.renderer, prev = r.getRenderTarget();
    try {
      if (!r.getContext().getExtension('KHR_parallel_shader_compile')) return;
      r.setRenderTarget(this.app.composer.readBuffer);
      r.compileAsync(this.source.scene, this.source.camera).catch(() => {});
    } catch (e) { /* (built on first showing instead) */ } finally {
      r.setRenderTarget(prev);
    }
  }

  // While the Source is shown before the globe was ever drawn (the prologue, right after a new player's first
  // battle), the globe behind it is made ready a little each frame (innermap.js warmScene): leaving the prologue drew
  // it for the first time, 47 shaders in one frame (0.47 s on a computer, Dec 2026).
  stepGlobeWarm(dt) {
    if (this._globeSeen || this._globeReady) return;
    this._srcT = (this._srcT || 0) + dt;
    if (this._srcT < 1.5) return;
    if (!this._globeSteps) this._globeSteps = warmScene(this.app, this.scene, this.camera, () => this._globeSeen || this.disposed);
    const t0 = performance.now();
    for (;;) {
      const s = this._globeSteps.next();
      if (s.done) {
        this._globeReady = true;
        this._globeSteps = null;
        break;
      }
      if (s.value === 'wait' || performance.now() - t0 >= 4) break;
    }
    holdPerf(this.app);
  }

  exitDome(instant = false) {
    if (!this.inside) return;
    this.inside = false;
    this.app.insideDome = false;
    this.inner.leave();
    this.app.ui.closeSheet();
    this.app.ui.hideWorldTitle();
    // fly back out: start close above the dome and pull away
    this.sel = null;
    this.zoom = 1;
    this.pitchTarget = 0.6;
    this.focus.set(0, 3, 0);
    this.focusTarget.set(0, 3, 0);
    if (!instant) {
      this.dist = 26;
      this.app.ui.warp();
      this.app.sfx.play('whoosh');
    }
    this.app.ui.domeButton(false);
  }

  // ------------------------------------------------------------ frame
  update(dt) {
    this.t += dt;
    const away = !this.trip && !this.flight && !this.launching && !this.inSource && !this.inHeart && !this.inWorld && !this.inside
      && (this.zoom > 2.2 || this.pan.lengthSq() > 900 || this.domeView !== null || this.atDome !== null);
    if (away !== this.homeShown) {
      this.homeShown = away;
      this.app.ui.homeBtn(away);
    }
    // going into a view of its own (the dome, a world, the Heart, the Source): every tag of the
    // globe view is put away once (they only hide themselves while the globe view runs, so the far
    // names, "Our universe", "The Source", would otherwise stay stuck on screen). The new view
    // shows its own tags from its first frame.
    const sub = !!(this.inSource || this.inHeart || this.inWorld || this.inside);
    if (sub && !this._subWas) for (const el of this.labels.children) el.style.display = 'none';
    this._subWas = sub;
    if (this.inSource) {
      this.source.update(dt);
      this.stepGlobeWarm(dt);
      return;
    }
    if (this.inHeart) {
      this.heart.update(dt);
      return;
    }
    if (this.inWorld) {
      this.worldMap.update(dt);
      return;
    }
    if (this.inside) {
      this.inner.update(dt);
      return;
    }
    this._globeSeen = true;
    this.stepInner();
    const t = this.t, beat = heartbeat(t);
    // a far dome seen from home stays at long range, seen through the scanner
    const far = this.farView() && !this.trip;
    if (far && this.zoom < 1.25) this.zoom = damp(this.zoom, 1.25, 5, dt);
    if (far !== document.body.classList.contains('scan')) this.app.ui.scanFx(far, far ? this.outer[this.domeView].D.name : '');
    // away in another dome, the view never leaves it
    if (this.atDome !== null && !this.trip && this.domeView !== this.atDome) this.domeView = this.atDome;
    if (this.fly) {
      // (eased in and out, and even in scale: the zoom is a ratio, so it glides on its logarithm)
      const F = this.fly;
      F.k += dt;
      const u = Math.min(1, F.k / FLY_T), e = u * u * (3 - 2 * u);
      this.zoom = Math.exp(Math.log(F.z0) + (Math.log(FLY_TO) - Math.log(F.z0)) * e);
      this.pan.copy(F.pan0).multiplyScalar(1 - e);
      if (u >= 1) this.fly = null;
    } else if (this.zoomGoal !== null) {
      this.zoom = damp(this.zoom, this.zoomGoal, 2.2, dt);
      if (this.zoomPan) this.pan.lerp(this.zoomPan, 1 - Math.exp(-dt * 2.5));
      if (Math.abs(this.zoom - this.zoomGoal) < 0.02 * this.zoomGoal) this.zoomGoal = this.zoomPan = null;
    }
    if (this.zoom > this.zoomMax()) this.zoom = damp(this.zoom, this.zoomMax(), 4, dt);
    // thinner haze the further out you look, so far domes stay clear
    this.scene.fog.density = 0.0028 / Math.max(1, this.zoom / 2.5);
    this.updateSourceView(dt, t, beat);
    this._dp = this._dp || new THREE.Vector3();
    this.updateCosmos(dt, t);
    this.farDetail();
    this.seaMat.uniforms.uTime.value = t;
    this.domeMat.uniforms.uTime.value = t;
    this.skyMat.uniforms.uTime.value = t;
    const dbh = this.app.renderer.getDrawingBufferSize(this._dbs || (this._dbs = new THREE.Vector2())).y;
    for (const p of this.routePaths) p.update(t, dbh);
    this.updateRouteDoors();

    for (const isl of this.islands) {
      if (isl.w.vortex) {
        // Inner Earth's well rides on Earth itself (Earth comes first in the list)
        const E = this.island('earth');
        isl.g.position.copy(E.g.position);
        isl.g.rotation.y = E.g.rotation.y;
      } else if (isl.w.onEarth) {
        // the Moon is Earth's own luminary, dancing over Earth opposite Earth's sun
        if (this.earthMoonW) isl.g.position.copy(this.earthMoonW).y -= 1.0;
        isl.g.rotation.y += dt * 0.1;
      } else {
        isl.g.position.y = isl.base.y + Math.sin(t * 0.8 + isl.phase) * 0.25;
        isl.g.rotation.y += dt * 0.04;
      }
      if (isl.lum) this.danceLuminaries(isl, t);
      if (isl.clouds) isl.clouds.rotation.y += dt * 0.03;
      if (isl.moon) isl.moon.uniforms.uTime.value = t;
      if (isl.crown) isl.crown.rotation.y += dt * 0.12;
      const s = isl.w.id === this.sel ? 1.0 + Math.sin(t * 4) * 0.06 : 1;
      isl.halo.scale.set(s, s, s);
      if (isl.shield) {
        const u = isl.shield.material.uniforms;
        u.uTime.value = t;
        u.uBeat.value = beat;
        if (isl.flashT !== undefined && isl.flashT < 1.4) {
          isl.flashT += dt;
          u.uFlash.value = clamp(isl.flashT / 1.2, 0, 1) * (isl.flashT < 1.2 ? 1 : 1 - (isl.flashT - 1.2) / 0.2);
        } else u.uFlash.value = 0;
      }
      if (isl.seal) {
        // (while one of its suns or moons is picked, the seal stands over that light instead)
        const on = this.sel === isl.w.id && !(this.lumSel && this.lumSel.world === isl.w.id) ? 0.8 : 0;
        isl.seal.material.opacity = damp(isl.seal.material.opacity, on, 4, dt);
        isl.seal.material.rotation += dt * 0.3;
        isl.seal.scale.setScalar(isl.w.r * (1.0 + Math.sin(t * 2) * 0.04));
      }
      const selW = this.sel === isl.w.id;
      for (const p of isl.pins) {
        const M = MISSIONS[p.mid];
        const open = stageOpen(M, this.app.save.stars);
        const cleared = (this.app.save.stars[p.mid] || 0) > 0;
        const col = cleared ? 0xffd27a : open ? 0x6fe7ff : 0x6a7088;
        const chosen = selW && this.app.selMission === p.mid;
        p.gemMat.color.set(col).multiplyScalar(open ? 1.9 : 0.8);
        p.beamMat.color.set(col).multiplyScalar(1.4);
        p.beamMat.opacity = (selW ? 0.45 : 0.15) * (open ? 1 : 0.4) + (chosen ? 0.3 : 0);
        p.ringMat.color.set(col).multiplyScalar(1.3);
        p.gem.rotation.y += dt * (chosen ? 4 : 1);
        p.gem.position.y = 1.2 + Math.sin(t * 2 + p.g.position.x) * 0.12;
        const sc = (selW ? 1.25 : 0.8) * (chosen ? 1.35 : 1);
        p.g.scale.setScalar(damp(p.g.scale.x, sc, 6, dt));
        p.ring.scale.setScalar(1 + ((t * 0.8 + p.g.position.z) % 1) * (chosen ? 1.6 : 0.6));
        p.ringMat.opacity = 0.9 * (1 - ((t * 0.8 + p.g.position.z) % 1));
      }
    }
    const moonS = this.moonMark();
    if (this.lumMark) {
      const S = this.lumSel || moonS, m = this.lumMark;
      const on = !!S && this.sel === S.world && !this.inWorld && !this.inside && !this.launching && !this.trip && this.atDome === null;
      m.material.opacity = damp(m.material.opacity, on ? 0.85 : 0, 5, dt);
      m.visible = m.material.opacity > 0.01;
      if (S) {
        S.g.getWorldPosition(m.position);
        m.position.y += S.lift;
        m.material.rotation += dt * 0.3;
        m.scale.setScalar(S.size * (1 + Math.sin(t * 2) * 0.04));
        if (!S.still) S.g.scale.setScalar(on ? 1 + Math.sin(t * 4) * 0.06 : 1);
      }
    }
    this.updateLight(dt);
    this.core.scale.setScalar((1 + Math.sin(t * 2) * 0.06) * this.lightScale);
    this.coreRays.material.rotation = t * 0.06;
    this.updateSunLinks(t);
    this.motes.rotation.y += dt * 0.02;

    // ship
    const ship = this.ship;
    const prev = ship.position.clone();
    let chase = false;
    if (this.vortexSwirls) for (const s of this.vortexSwirls) s.uniforms.uTime.value = t * 0.6;
    this.updateUniverse(dt, t);
    for (const isl of this.islands) for (const G of [isl.gate, isl.riftGate]) {
      if (!G) continue;
      G.g.position.y = G.base.y + Math.sin(t * 0.8 + isl.phase) * 0.25;
      G.swirl.uniforms.uTime.value = t + isl.phase;
      const was = G.lv;
      // some gates are always active (the invasion routes); the rest open when used
      G.lv = damp(G.lv, G.always ? 1 : G.open, 4, dt);
      // dialing: rings spin up, the locks light, then the surface forms with a flare
      for (const s of G.spin) s.o.rotation[s.axis] += dt * (s.rate + G.lv * s.boost);
      G.nodeMat.color.set(G.nodeColor).multiplyScalar(0.5 + G.lv * 2.8);
      const surf = clamp((G.lv - 0.35) / 0.65, 0, 1);
      G.horizon.visible = surf > 0.01;
      G.horizon.scale.setScalar(Math.max(0.01, surf));
      G.flare.material.opacity = G.open && surf > 0 && surf < 0.9 ? (1 - surf) * 0.9 : Math.max(0, G.flare.material.opacity - dt * 3);
      G.flare.visible = G.flare.material.opacity > 0.01; // (not drawn while it is dark: twelve draw calls)
      G.flare.scale.setScalar(1 + (1 - surf) * 0.6);
      if (was < 0.4 && G.lv >= 0.4 && G.open && this.flight && (this.flight.from === isl || this.flight.to === isl)) this.app.sfx.play('portal');
    }
    this.updateTraffic(dt);
    if (this.trip) {
      this.updateTrip(dt);
      chase = this.tripCam() === 'chase';
    } else if (this.flight) {
      this.updateFlight(dt);
      chase = !!this.flight && this.flight.stage !== 'warp';
    } else {
      const target = this.atDome !== null ? this.domeHover(this.atDome, t, new THREE.Vector3()) : this.hoverPoint(this.shipAt, t, new THREE.Vector3());
      ship.position.lerp(target, 1 - Math.exp(-dt * 4));
      if (this.atDome === null && ship.position.distanceToSquared(target) < 0.25) {
        const home = this.island(this.shipAt).g.position;
        ship.rotation.y = angleLerp(ship.rotation.y, Math.atan2(home.x - ship.position.x, home.z - ship.position.z), 1 - Math.exp(-dt * 2.5));
        this.shipBody.rotation.x = damp(this.shipBody.rotation.x, 0, 4, dt);
        this.shipBody.rotation.z = damp(this.shipBody.rotation.z, Math.sin(t * 0.9) * 0.04, 4, dt);
        this.docked = true;
      } else this.docked = false;
    }
    const tcam = this.tripCam();
    const vel = ship.position.clone().sub(prev);
    if (vel.lengthSq() > 4) vel.set(0, 0, 0); // ignore the warp jump
    if (vel.lengthSq() > 1e-7 && !this.gate && !(this.docked && !this.trip && !this.flight)) {
      const yaw = Math.atan2(vel.x, vel.z);
      ship.rotation.y = angleLerp(ship.rotation.y, yaw, 1 - Math.exp(-dt * 8));
      const pitchS = -Math.atan2(vel.y, Math.hypot(vel.x, vel.z));
      this.shipBody.rotation.x = damp(this.shipBody.rotation.x, pitchS, 6, dt);
      const turn = angleLerp(0, yaw - ship.rotation.y, 1);
      this.shipBody.rotation.z = damp(this.shipBody.rotation.z, clamp(-turn * 6, -0.7, 0.7), 5, dt);
    }
    this.engine.scale.set(1, 1, 1.5 + (chase ? 1.2 : 0) + Math.sin(t * 30) * 0.15);
    this.updateTrail(chase);

    // camera: spring toward its goal; chase the ship while flying
    let distGoal;
    const L = this.launching;
    if (L) {
      // dive down into the mission site
      L.t += dt;
      this.focusTarget.copy(L.pos);
      distGoal = lerp(14, 2.2, clamp(L.t / 0.9, 0, 1));
      this.pitchTarget = 1.15;
      if (L.t > 0.55 && !L.warped) {
        L.warped = true;
        this.app.ui.warp();
        this.app.sfx.play('warp');
      }
      if (L.t > 1.0 && !L.done) {
        L.done = true;
        setTimeout(L.cb, 0);
      }
    } else if (this.flight && this.flight.stage === 'warp') {
      distGoal = 15;
    } else if (tcam === 'under') {
      // below the sea: watch the ship spiral down the inner road into Sol
      this.focusTarget.copy(this.sol.g.position).lerp(ship.position, 0.4);
      distGoal = 26;
      this.pitchTarget = 0.1;
      this.yaw += dt * 0.12;
    } else if (tcam === 'tunnel') {
      distGoal = this.dist / (this.zoom * (this.portrait ? 1.25 : 1));
    } else if (chase) {
      this.focusTarget.copy(ship.position);
      distGoal = 15;
      const back = Math.atan2(-vel.x, -vel.z);
      if (vel.lengthSq() > 1e-6) this.yaw = angleLerp(this.yaw, back, 1 - Math.exp(-dt * 1.6));
      this.pitchTarget = 0.42;
    } else if (this.sel) {
      const isl = this.island(this.sel), LS = this.lumSel && this.lumSel.world === this.sel ? this.lumSel : null;
      if (LS) {
        // one of its suns or moons picked: a close shot of that light, its seal in the frame
        LS.g.getWorldPosition(this.focusTarget);
        this.focusTarget.y += LS.lift * 0.35;
        distGoal = LS.dist;
      } else {
        this.focusTarget.copy(isl.g.position);
        // a closer, lower hero shot that slowly orbits the world
        distGoal = isl.w.r * 2.6 + 6.5;
      }
      if (!this.dragging) this.pitchTarget = damp(this.pitchTarget, this.inspectPitch || 0.5, 2, dt);
      if (this.dragging || Math.abs(this.yawVel) > 0.05) this.inspectYaw = this.yaw;
      else if (this.inspectYaw !== undefined) this.yaw = angleLerp(this.yaw, this.inspectYaw + Math.sin(t * 0.15) * 0.22, 1 - Math.exp(-dt * 1.8));
    } else if (this.domeView !== null) {
      // another dome: a wide view of the whole globe, Sol glowing in its lower half
      const D = this.outer[this.domeView].D;
      this.focusTarget.copy(D.pos);
      distGoal = D.r * 2.8;
      if (!this.dragging) this.pitchTarget = damp(this.pitchTarget, 0.2, 2, dt);
    } else {
      // overview; tilted under the sea it centres on the hollow realm around Sol
      // (far out, tilting below only turns the camera: no change of framing, no zoom)
      const below = this.pitchTarget < 0 && this.zoom <= 4.5;
      this.focusTarget.set(0, below ? -9 : 3, 0);
      distGoal = below ? 52 : 64;
      // zoomed far out: the whole universe, centred among all the domes
      const u = clamp((this.zoom - 4) / 5, 0, 1);
      if (u > 0) {
        this.focusTarget.lerp(this.uniCentre, u);
        // further out still, lift the view so the Source above everything comes into frame
        const su = clamp((this.zoom - 6) / 4, 0, 1);
        this.focusTarget.y += 170 * su;
        if (!this.dragging && !this.userView) this.pitchTarget = damp(this.pitchTarget, 0.42 - 0.27 * su, 1.5, dt);
        // past it, the Source becomes the centre of everything
        const cu = clamp((this.zoom - 11) / 10, 0, 1);
        if (cu > 0) {
          this.focusTarget.lerp(this.srcView.top, cu);
          if (!this.dragging && !this.userView) this.pitchTarget = damp(this.pitchTarget, 0.15 + 0.5 * cu, 1.5, dt);
        }
      }
      this.focusTarget.add(this.pan);
      if (this.zoom > 4.5 && !this.panHint) {
        this.panHint = true;
        this.app.ui.toast(this.app.isMobile ? 'Drag to move the view · pinch to zoom' : 'Drag to move the view · right-drag to turn it · scroll to zoom', 3.5);
      }
    }
    if (this.zoom <= 4.5 || this.sel || this.domeView !== null || this.trip) this.pan.multiplyScalar(Math.exp(-dt * 3));
    // the camera pad far out (and whether it shows)
    const farPad = this.zoom > 4.5 && !this.sel && this.domeView === null && !this.trip && !this.inWorld && !this.inside && !this.inHeart && !this.inSource;
    if (farPad !== this.farPadShown) {
      this.farPadShown = farPad;
      this.app.ui.farCam(farPad);
    }
    if (this.camSpin && farPad) {
      this.yaw += this.camSpin.y * dt * 1.3;
      this.pitchTarget = clamp(this.pitchTarget + this.camSpin.p * dt * 0.9, -1.3, 1.45);
      this.lastDrag = performance.now();
    }
    if (farPad) this.app.ui.camNeedle(this.yaw);
    // the drag eases in over a few frames: smooth, but still right under your hand
    if (this.yawDrag) {
      // (under a finger it keeps right up: the screen is already a few frames behind the touch)
      const take = this.yawDrag * (1 - Math.exp(-dt * (this.app.isMobile && this.dragging ? 45 : 16)));
      this.yaw += take;
      this.yawDrag -= take;
      if (Math.abs(this.yawDrag) < 1e-4) this.yawDrag = 0;
    }
    if (!this.dragging && this.panVel && this.panVel.lengthSq() > 1) {
      // the glide: the picture keeps moving the way it was thrown, slowing to a stop
      const step = this._glide || (this._glide = new THREE.Vector3());
      step.copy(this.panVel).multiplyScalar(dt);
      this.pan.add(step);
      if (this.pan.length() > 3000) {
        this.pan.setLength(3000);
        this.panVel.set(0, 0, 0);
      } else this.focus.add(step);
      this.panVel.multiplyScalar(Math.exp(-dt * 5));
    }
    if (!this.dragging && !chase) {
      this.yaw += this.yawVel * dt;
      this.yawVel *= Math.exp(-dt * 3);
      if (!this.sel && Math.abs(this.yawVel) < 0.02 && performance.now() - (this.lastDrag || 0) > 6000) this.yaw += dt * 0.035;
      if (this.zoom < 4.5 && this.userView) {
        this.userView = false;
        this.pitchTarget = clamp(this.pitchTarget, -0.55, 1.42);
      }
    }
    const k = chase || L ? 5 : 2.6;
    this.focus.x = damp(this.focus.x, this.focusTarget.x, k, dt);
    this.focus.y = damp(this.focus.y, this.focusTarget.y, k, dt);
    this.focus.z = damp(this.focus.z, this.focusTarget.z, k, dt);
    // your own pinch or wheel follows the hand closely; a tap's zoom glide stays slow and cinematic
    const held = this.app.isMobile && this.dragging; // (a finger on the glass: answered at once)
    this.dist = damp(this.dist, distGoal * this.zoom * (this.portrait ? 1.25 : 1), chase ? 3 : this.zoomGoal != null ? 2.2 : held ? 24 : 9, dt);
    this.pitch = damp(this.pitch, this.pitchTarget, held ? 22 : 6, dt);

    const cam = this.camera;
    const sheetOpen = !!this.sel && !chase && !L;
    // the world card covers one side of the screen (the bottom on a phone): the picture is shifted
    // on screen, not the aim, so the world sits beside the card from any angle, even straight above
    // (on a phone the card opens over the world and the world stays exactly where it is)
    const lookDrop = 0;
    // (on a wide screen the world sits in the free middle: halfway between its big title, low on the left, and its
    // card on the right; at a fixed 0.19 it sat behind the title. The two are measured a few times a second)
    let side = 0;
    if (sheetOpen && !this.portrait) {
      const now = performance.now();
      if (now - (this._midT || 0) > 300) {
        this._midT = now;
        const W0 = this.vw || innerWidth, sh = document.getElementById('owSheet'), tt = document.getElementById('owTitle');
        const sr = sh && sh.offsetParent ? sh.getBoundingClientRect() : null, tr = tt && tt.classList.contains('on') ? tt.getBoundingClientRect() : null;
        const cardL = sr && sr.width ? sr.left : W0 * 0.7, titleR = tr && tr.width ? Math.min(tr.right, cardL - 200) : 0;
        this._midX = (titleR + cardL) / 2;
      }
      const W0 = this.vw || innerWidth;
      side = clamp((W0 / 2 - (this._midX || W0 * 0.31)) / W0, -0.2, 0.3);
    }
    const cx = Math.sin(this.yaw) * Math.cos(this.pitch) * this.dist;
    const cz = Math.cos(this.yaw) * Math.cos(this.pitch) * this.dist;
    cam.position.set(this.focus.x + cx, this.focus.y + Math.sin(this.pitch) * this.dist, this.focus.z + cz);
    this._side = damp(this._side || 0, side, 3, dt);
    this._drop = damp(this._drop || 0, lookDrop, 3, dt);
    cam.lookAt(this.focus.x, this.focus.y, this.focus.z);
    const VW = this.vw || innerWidth, VH = this.vh || innerHeight;
    if (Math.abs(this._side) > 0.001 || this._drop > 0.001) cam.setViewOffset(VW, VH, this._side * VW, this._drop * VH, VW, VH);
    else if (cam.view && cam.view.enabled) cam.clearViewOffset();
    this.sky.position.copy(cam.position);
    if (tcam === 'tunnel' && this.gate) this.gate.camera(cam, dt);
    else if (tcam === 'tunnel') {
      // inside the wormhole: ride just behind the ship, the view rolls and widens with speed
      const sp = ship.position, k = this.trip.k;
      cam.position.set(sp.x * 0.6 + Math.sin(t * 1.7) * 0.4, sp.y + 1.1 + Math.cos(t * 1.3) * 0.3, sp.z - 6.5);
      cam.up.set(Math.sin(t * 0.9) * 0.45, 1, 0).normalize();
      cam.lookAt(sp.x * 0.3, sp.y + 0.2, sp.z + 16);
      cam.fov = (this.portrait ? 58 : 45) + 24 * Math.sin(Math.PI * k);
      cam.updateProjectionMatrix();
    }
    // the tags follow this frame's camera, not the last one, so they stay pinned to their worlds
    cam.updateMatrixWorld();
    this.updateLabels();
  }

  updateTrail(fast) {
    const pts = this.trailPts;
    const back = new THREE.Vector3(0, 0, -0.65).applyQuaternion(this.ship.quaternion).add(this.ship.position);
    if (!pts.length || pts[0].distanceTo(back) > 0.08) pts.unshift(back.clone());
    if (pts.length > this.trailN) pts.length = this.trailN;
    const up = new THREE.Vector3(0, 1, 0), dir = new THREE.Vector3(), side = new THREE.Vector3();
    const pa = this.trailPos, ca = this.trailCol;
    for (let i = 0; i < this.trailN; i++) {
      const p = pts[Math.min(i, pts.length - 1)] || back;
      const q = pts[Math.min(i + 1, pts.length - 1)] || p;
      dir.subVectors(p, q);
      if (dir.lengthSq() < 1e-6) dir.set(0, 0, 1);
      side.crossVectors(dir, up).normalize();
      const k = i < pts.length ? 1 - i / this.trailN : 0;
      const w = 0.12 * k * (fast ? 1.2 : 0.7);
      pa.set([p.x + side.x * w, p.y + side.y * w, p.z + side.z * w, p.x - side.x * w, p.y - side.y * w, p.z - side.z * w], i * 6);
      const b = k * k * (fast ? 0.9 : 0.45);
      // (the trail's colour is the ship's look; the Prism trail runs through the colours along its length)
      let [r, g, bl] = this.trailRGB || (this.trailRGB = shipLook(this.app.save).trail.c);
      if (this.trailPrism === undefined) this.trailPrism = !!shipLook(this.app.save).trail.prism;
      if (this.trailPrism) {
        const h = (this.t * 0.15 + i / this.trailN) % 1;
        r = 0.75 + 0.5 * Math.cos(TAU * h);
        g = 0.75 + 0.5 * Math.cos(TAU * (h - 1 / 3));
        bl = 0.75 + 0.5 * Math.cos(TAU * (h - 2 / 3));
      }
      ca.set([r * b, g * b, bl * b, r * b, g * b, bl * b], i * 6);
    }
    this.trail.geometry.attributes.position.needsUpdate = true;
    this.trail.geometry.attributes.color.needsUpdate = true;
  }

  updateLabels() {
    const v = this._lv || (this._lv = new THREE.Vector3());
    this._dp = this._dp || new THREE.Vector3();
    // no home labels while away or in the wormhole; above the sea show the upper worlds,
    // below it the hollow realm
    for (const O of this.outerWorlds) {
      const on = !this.trip && this.domeView === O.di;
      if (on) {
        v.copy(O.anchor);
        O.g.localToWorld(v);
        v.project(this.camera);
      }
      const vis = on && v.z < 1 && Math.abs(v.x) < 1.1 && Math.abs(v.y) < 1.1;
      O.label.style.display = vis ? 'block' : 'none';
      if (vis) O.label.style.transform = `translate(${(v.x * 0.5 + 0.5) * this.vw}px, ${(-v.y * 0.5 + 0.5) * this.vh}px) translate(-50%, -100%)`;
    }
    const uni = !this.trip && !this.fly && this.domeView === null && !this.sel && this.zoom > 4.5 && this.zoom < 15;
    const place = (el, p, on) => {
      if (on) {
        v.copy(p).project(this.camera);
        on = v.z < 1 && Math.abs(v.x) < 1.1 && Math.abs(v.y) < 1.1;
      }
      el.style.display = on ? 'block' : 'none';
      if (on) el.style.transform = `translate(${(v.x * 0.5 + 0.5) * this.vw}px, ${(-v.y * 0.5 + 0.5) * this.vh}px) translate(-50%, -100%)`;
    };
    for (const o of this.outer) {
      o.nameLabel.querySelector('small').textContent = this.atDome === this.outer.indexOf(o) ? 'you are here' : this.app.save.landed.includes(this.outer.indexOf(o)) ? 'visited' : 'far dome';
      place(o.nameLabel, this._dp.copy(o.D.pos).setY(o.D.pos.y + o.D.r * 0.75), uni);
    }
    this.homeLabel.querySelector('small').textContent = this.atDome === null ? 'home · you are here' : 'home';
    place(this.homeLabel, this._dp.set(0, 26, 0), uni);
    if (!this.sunTag) {
      this.sunTag = document.createElement('div');
      this.sunTag.className = 'wlabel side suntag tappable';
      this.sunTag.innerHTML = '<b>☀ Sun</b><small>Earth\'s luminary</small>';
      this.sunTag.onpointerdown = (ev) => ev.stopPropagation();
      this.sunTag.onclick = (ev) => {
        ev.stopPropagation();
        this.inspectSun();
      };
      this.labels.appendChild(this.sunTag);
    }
    if (!this.coreTag) {
      this.coreTag = document.createElement('div');
      this.coreTag.className = 'wlabel coretag tappable';
      this.coreTag.innerHTML = '<b>☀ The Central Sun</b><small>special stage</small>';
      this.coreTag.onpointerdown = (ev) => ev.stopPropagation();
      this.coreTag.onclick = (ev) => {
        ev.stopPropagation();
        this.inspectCore();
      };
      this.labels.appendChild(this.coreTag);
    }
    if (uni || this.zoom > 4.5 || this.trip || this.domeView !== null) {
      for (const isl of this.islands) isl.label.style.display = 'none'; if (this.sunTag) this.sunTag.style.display = 'none'; if (this.coreTag) this.coreTag.style.display = 'none';
      this.sunTag.style.display = 'none';
      this.coreTag.style.display = 'none';
      return;
    }
    {
      // the central sun's tag, just over it (hidden under the sea and while a world is open)
      const cv = (this._cv || (this._cv = new THREE.Vector3())).set(0, 21.6, 0).project(this.camera);
      const vis = !this.sel && this.camera.position.y > 0 && cv.z < 1 && Math.abs(cv.x) < 1.05 && Math.abs(cv.y) < 1.05;
      this.coreTag.style.display = vis ? 'block' : 'none';
      if (vis) this.coreTag.style.transform = `translate(${(cv.x * 0.5 + 0.5) * this.vw}px, ${(-cv.y * 0.5 + 0.5) * this.vh}px) translate(-50%, -100%)`;
    }
    {
      // the tag sits beside Earth's sun; it only whispers while you inspect Earth or the Moon
      const E = this.island('earth');
      const sv = this._sv || (this._sv = new THREE.Vector3());
      sv.copy(E.lum ? E.lum.U.uSunW.value : E.g.position);
      const hidden = !E.lum || this.seaBlocks(E.g.position);
      sv.project(this.camera);
      const vis = !hidden && sv.z < 1 && Math.abs(sv.x) < 1.1 && Math.abs(sv.y) < 1.1;
      this.sunTag.style.display = vis ? 'block' : 'none';
      this._sunAt = vis ? [(sv.x * 0.5 + 0.5) * this.vw, (-sv.y * 0.5 + 0.5) * this.vh] : null;
      if (vis) this.sunTag.style.transform = `translate(${this._sunAt[0]}px, ${this._sunAt[1]}px) translate(18px, -50%)`;
      this.sunTag.classList.toggle('ghost', !!this.sel && (this.sel === 'earth' || !!this.island(this.sel).w.onEarth));
    }
    // compact labels (name only) when the whole globe is small on screen
    this.labels.classList.toggle('far', this.dist > 110);
    // where each label lies on screen, so the small tags beside Earth (the Moon's, the Sun's) step
    // aside when they would sit on another label: seen from afar, Earth, Moon and Sun piled into one
    // unreadable heap. (A label's size is measured once, and again when its text or size changes.)
    // (measured again when its text or its look changes, and once a second: a label measured in its
    // compact form, or before the font arrived, kept a size far too small)
    const now = performance.now();
    const size = (el) => {
      const key = this.labels.className + '|' + el.className + '|' + el.textContent;
      if (!el._sz || el._sz.key !== key || now - el._sz.at > 1000) {
        const w = el.offsetWidth, h = el.offsetHeight;
        if (!w) return { w: 0, h: 0 };
        el._sz = { key, at: now, w, h };
      }
      return el._sz;
    };
    const rectOf = (el, x, y, mode) => {
      const s = size(el);
      return mode === 'side' ? [x + 18, y - s.h / 2, x + 18 + s.w, y + s.h / 2] : mode === 'below' ? [x - s.w / 2, y + 14, x + s.w / 2, y + 14 + s.h] : [x - s.w / 2, y - s.h, x + s.w / 2, y];
    };
    const hits = (r, q) => r[0] < q[2] - 4 && q[0] < r[2] - 4 && r[1] < q[3] - 2 && q[1] < r[3] - 2;
    const taken = [], sides = [];
    for (const isl of this.islands) {
      if (this.seaBlocks(isl.g.position) || (this.sel && isl.w.id === this.sel)) {
        isl.label.style.display = 'none';
        continue;
      }
      const family = (w) => w.id === 'earth' || !!w.onEarth;
      const ghost = !!this.sel && family(isl.w) && family(this.island(this.sel).w);
      const below = !!isl.w.vortex, side = !!isl.w.onEarth && !below;
      v.copy(isl.g.position);
      v.y += below ? 0.75 : side ? 1.0 : isl.w.r * 0.45 + 0.5; // just above the land; the label stem points down to it
      v.project(this.camera);
      const vis = v.z < 1 && Math.abs(v.x) < 1.1 && Math.abs(v.y) < 1.1;
      isl.label.style.display = vis ? 'block' : 'none';
      if (vis) {
        const x = (v.x * 0.5 + 0.5) * this.vw, y = (-v.y * 0.5 + 0.5) * this.vh;
        isl.label.style.transform = side ? `translate(${x}px, ${y}px) translate(18px, -50%)` : `translate(${x}px, ${y}px) translate(-50%, ${below ? '14px' : '-100%'})`;
        isl.label.classList.toggle('side', side);
        isl.label.classList.toggle('ghost', ghost);
        isl.label.classList.toggle('sel', isl.w.id === this.sel);
        isl.label.classList.toggle('below', below);
        if (side) sides.push([isl.label, x, y]);
        else taken.push(rectOf(isl.label, x, y, below ? 'below' : 'top'));
      }
    }
    // the Moon's tag, then the Sun's: shown only where nothing else is
    if (this._sunAt && this.sunTag.style.display !== 'none') sides.push([this.sunTag, this._sunAt[0], this._sunAt[1]]);
    for (const [el, x, y] of sides) {
      const r = rectOf(el, x, y, 'side');
      // (a tag that stepped aside comes back only with room to spare, so it does not flicker as the
      // Moon circles Earth)
      const m = el._aside ? 8 : 0, rm = [r[0] - m, r[1] - m, r[2] + m, r[3] + m];
      el._aside = taken.some((q) => hits(rm, q));
      if (el._aside) el.style.display = 'none';
      else taken.push(r);
    }
  }

  // is the solid sea disc between the camera and this point? (it hides what lies on its far side)
  seaBlocks(p) {
    const c = this.camera.position;
    if ((c.y > 0) === (p.y > 0)) return false;
    const t = c.y / (c.y - p.y);
    return Math.hypot(c.x + (p.x - c.x) * t, c.z + (p.z - c.z) * t) < 34;
  }

  // The map is kept while a battle runs (main.js startMission and goOverworld): built afresh after every battle it
  // froze the game for about 0.4 s on a PC and over 2.5 s on a phone with some progress. Kept only from its plain
  // views: a journey to another dome, a flight, the Source or the black sun's heart are left as they always were.
  keepable() {
    return !this.trip && !this.flight && !this.flightView && !this.inSource && !this.inHeart && this.atDome === null && this.app.awayDome == null
      && !(this.worldMap && String(this.worldMap.id).startsWith('outer:'));
  }
  // put away for the battle: its pointer handlers, its labels, and the views inside it (a world's map and the inner
  // dome are entered again on the way back, as for a new map; app.insideWorld and app.insideDome stay set for that)
  suspend() {
    const c = this.app.canvas;
    c.removeEventListener('pointerdown', this.onDown);
    c.removeEventListener('pointermove', this.onMove);
    c.removeEventListener('pointerup', this.onUp);
    c.removeEventListener('pointercancel', this.onUp);
    c.removeEventListener('wheel', this.onWheel);
    clearTimeout(this._bridgeWarm);
    if (this.worldMap) {
      this.worldMap.leave();
      this.worldMap.dispose();
      this.worldMap = null;
    }
    this.inWorld = false;
    if (this.inside && this.inner) this.inner.leave();
    this.inside = false;
    if (this.gate) this.gate.dispose();
    this.gate = null;
    this.launching = false;
    this.sel = null;
    this.lumSel = null;
    this.dragging = false;
    this.labels.style.display = 'none';
    this.app.ui.sourceUI(false, true);
    this.app.ui.scanFx(false);
  }
  // back from the battle: shown again from above the dome as a new map would be, its stars and light brought up to
  // date (the stage pins follow the save by themselves every frame)
  resume() {
    this.labels.style.display = '';
    this.t = 0;
    this.yaw = 0.35;
    this.yawVel = 0;
    this.pitch = this.pitchTarget = 0.6;
    this.dist = 64;
    this.zoom = 1;
    this.zoomGoal = null;
    this.zoomPan = null;
    this.pan.set(0, 0, 0);
    this.focus.set(0, 3, 0);
    this.focusTarget.set(0, 3, 0);
    this.domeView = null;
    this._side = 0;
    this.shipAt = WORLDS.some((w) => w.id === this.app.shipAt && w.open && !w.onEarth) ? this.app.shipAt : 'earth';
    this.placeShip(true);
    this.refreshLabels();
    this.lightGoal = this.domeLight();
    this.bindPointer();
    this._bridgeWarm = setTimeout(() => this.prewarmBridge(), 6000);
  }

  refreshLabels() {
    for (const isl of this.islands) isl.label.querySelector('small').textContent = this.subLabel(isl.w);
    // (the dome's inside too: made ahead, or before a battle, its names still show the stars won since)
    if (this.inner) for (const L of this.inner.lands) L.label.querySelector('small').textContent = this.subLabel(L.w);
  }

  dispose() {
    const c = this.app.canvas;
    c.removeEventListener('pointerdown', this.onDown);
    c.removeEventListener('pointermove', this.onMove);
    c.removeEventListener('pointerup', this.onUp);
    c.removeEventListener('pointercancel', this.onUp);
    c.removeEventListener('wheel', this.onWheel);
    // a finished inside goes to the next map, which takes it if it shows the same worlds (makeInner): coming back
    // from a battle into the dome on a new map then makes none (Dec 2026)
    if (this.inner && this.inner.ready) {
      this.inner.detach();
      if (this.app.spareInner) this.app.spareInner.inner.dispose();
      this.app.spareInner = { inner: this.inner, sig: innerSig(this.app) };
    } else if (this.inner) this.inner.dispose();
    this.inner = null;
    if (this.gate) this.gate.dispose();
    this.gate = null;
    this.disposed = true;
    clearTimeout(this._bridgeWarm);
    if (this.flightView && this.heart) this.heart.dispose(); // (a run in flight: its HUD goes too)
    else if (this.heart && this.heart !== this._bridge) this.heart.dispose();
    this.heart = null;
    if (this._bridge) this._bridge.dispose();
    this._bridge = null;
    if (this.source) this.source.dispose();
    this.source = null;
    this.app.ui.sourceUI(false, true);
    this.app.ui.scanFx(false);
    this.labels.innerHTML = '';
    disposeTree(this.scene);
  }
}
