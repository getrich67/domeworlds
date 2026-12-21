// Inside the dome: the world opens up into a vast map, far larger than the globe looks from
// outside. Every world becomes a whole land on one great sea, sealed worlds sit under their own
// shield domes, uncharted isles fill the spaces between, and the dome's glass arches overhead.
// Drag to pan, wheel or pinch to zoom; zoom far out and you fly back out to the globe.
import * as THREE from 'three';
import { WORLDS, MISSIONS } from './data.js';
import { TAU, clamp, damp, lerp, glow, fbm, wheelFactor, disposeTree } from './util.js';
import { part, mergeParts } from './util.js';
import { makeLightShip } from './ships.js';
import { shipLook } from './shiplook.js';
import { makeLightPathBatch, prepLightPath } from './lightpath.js';

const S = 12; // world positions spread 12× wider than on the globe
const LAND = 9; // and every world is 9× bigger
export const INNER_R = 420;
const DOME_H = INNER_R * 0.62;
const PITCH = 0.95;
const H_MIN = 34, H_MAX = 290;

function mulberry32(a) {
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
// merge geometries that carry their own vertex colours into one
function mergeColored(geos) {
  // (joined end to end as typed arrays: spread into plain lists first, it took tens of ms)
  const flat = geos.map((g) => (g.index ? g.toNonIndexed() : g));
  const total = flat.reduce((s, g) => s + g.attributes.position.array.length, 0);
  const out = new THREE.BufferGeometry();
  for (const name of ['position', 'normal', 'color']) {
    const arr = new Float32Array(total);
    let off = 0;
    for (const g of flat) {
      arr.set(g.attributes[name].array, off);
      off += g.attributes[name].array.length;
    }
    out.setAttribute(name, new THREE.BufferAttribute(arr, 3));
  }
  for (const g of flat) g.dispose();
  for (const g of geos) g.dispose();
  out.computeBoundingSphere();
  return out;
}
const smooth = (a, b, x) => {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};

// A small tiling noise picture (two layers, in red and green), made once. The sea and the sky read
// their ripples and wisps from it: one texture read costs a phone a fraction of the noise sums
// the sea used to work out for every pixel, every frame.
let _noiseTex = null;
// (the three shaders that bake the shallows, made once and kept: disposed, every new map built them again)
const _bake = {};
export function noiseTexture(N = 128) {
  if (_noiseTex) return _noiseTex;
  const hash = (x, y, s) => {
    let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(s, 2246822519)) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  };
  // value noise whose lattice wraps every p cells, so the picture tiles
  const vn = (u, v, p, s) => {
    const x = u * p, y = v * p, xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
    const a = (i, j) => hash(((xi + i) % p + p) % p, ((yi + j) % p + p) % p, s);
    const sx = xf * xf * (3 - 2 * xf), sy = yf * yf * (3 - 2 * yf);
    return lerp(lerp(a(0, 0), a(1, 0), sx), lerp(a(0, 1), a(1, 1), sx), sy);
  };
  const data = new Uint8Array(N * N * 4);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const u = i / N, v = j / N, o = (j * N + i) * 4;
    for (let ch = 0; ch < 2; ch++) {
      let s = 0, a = 0.5;
      for (let k = 0; k < 4; k++) {
        s += a * vn(u, v, 4 << k, ch * 7 + k);
        a *= 0.5;
      }
      data[o + ch] = Math.round(clamp(s / 0.9375, 0, 1) * 255);
    }
    data[o + 2] = 0;
    data[o + 3] = 255;
  }
  const t = new THREE.DataTexture(data, N, N);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.needsUpdate = true;
  _noiseTex = t;
  return t;
}

// one low-poly tree (a trunk and two tiers of leaves) and one rock, in vertex colours; every tree
// and rock on the map is a copy of these, all drawn at once
function treeGeometry() {
  return mergeParts([
    part(new THREE.CylinderGeometry(0.12, 0.18, 0.8, 5), 0x6b4a2e, [0, 0.4, 0]),
    part(new THREE.ConeGeometry(0.72, 1.25, 6), 0x3f8f3f, [0, 1.15, 0]),
    part(new THREE.ConeGeometry(0.5, 1.0, 6), 0x52a84a, [0, 1.75, 0], [0, 0.5, 0]),
  ]);
}
function rockGeometry() {
  const g = new THREE.DodecahedronGeometry(0.6, 0);
  const n = g.attributes.position.count, cols = new Float32Array(n * 3).fill(1);
  g.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  return g;
}

// A scene made ready before it is first shown, one part a step (a shape with all it holds; a group is taken apart).
// Its shaders are built for the composer's picture (the one the game really draws into: built for the screen they would
// not match, as mission.js warmUp found), then every part is drawn once, so its shapes are on the graphics chip and each
// shader has started (the first frame of the dome's inside still cost 58 ms on a computer without that). Part by part,
// so no one frame does it all (the globe's shaders started in one go took 87 ms on a computer).
// A generator: each yield is a place to wait for the next frame ('wait': nothing to do until the shaders are built).
// stop() true: no more waiting or drawing ahead (the scene is about to be shown anyway). Used for the dome's inside
// and for the globe behind the prologue (overworld.js stepGlobeWarm).
export function* warmScene(app, scene, camera, stop) {
  const r = app.renderer, parts = partsOf(scene.children, []);
  const par = !!r.getContext().getExtension('KHR_parallel_shader_compile'), waits = [];
  for (const o of parts) {
    if (stop()) return;
    const prev = r.getRenderTarget();
    // (a part that carries a light is taken out of the scene for the moment: left in, its light would count twice)
    let lit = false;
    o.traverse((q) => (lit = lit || !!q.isLight));
    const host = o.parent.children, at = lit ? host.indexOf(o) : -1;
    if (at >= 0) host.splice(at, 1);
    try {
      r.setRenderTarget(app.composer.readBuffer);
      if (par) waits.push(r.compileAsync(o, camera, scene));
      else r.compile(o, camera, scene);
    } catch (e) { /* (the first look builds what is missing) */ }
    if (at >= 0) host.splice(at, 0, o);
    r.setRenderTarget(prev);
    yield;
  }
  if (waits.length) {
    let done = false;
    Promise.all(waits).then(() => (done = true), () => (done = true));
    while (!done && !stop()) yield 'wait';
  }
  for (const o of parts) {
    if (stop()) return;
    drawAhead(app, scene, camera, [o]);
    yield;
  }
}

// the parts of a scene, for warmScene: a group (no shape of its own) holding more than one thing is taken apart, so
// no one part is a whole island at once (an island's first drawing took up to 67 ms on a computer)
function partsOf(list, out) {
  for (const o of list) {
    if (o.isLight) continue;
    if (!o.geometry && o.children.length > 1) partsOf(o.children, out);
    else out.push(o);
  }
  return out;
}

// Some parts of a scene drawn, into the composer's picture (drawn over before it is shown). The camera sees only a
// layer of its own for it, which those parts and every light are put on for the moment: every light still counts,
// so each shader is built for the lights the scene really has (hiding the rest would hide a light inside a group too).
const AHEAD = 31;
function drawAhead(app, scene, camera, list) {
  const r = app.renderer, prev = r.getRenderTarget(), was = [], cam = camera.layers.mask;
  const on = (o) => {
    was.push([o, o.layers.mask, o.frustumCulled]);
    o.layers.enable(AHEAD);
    o.frustumCulled = false;
  };
  scene.traverse((o) => o.isLight && on(o));
  for (const o of list) o.traverse((q) => !q.isLight && on(q));
  camera.layers.set(AHEAD);
  try {
    r.setRenderTarget(app.composer.readBuffer);
    r.render(scene, camera);
  } catch (e) { /* (drawn on the first look instead) */ }
  r.setRenderTarget(prev);
  camera.layers.mask = cam;
  for (const [o, m, c] of was) {
    o.layers.mask = m;
    o.frustumCulled = c;
  }
}

export class InnerMap {
  constructor(ow, deps, later = false) {
    this.ow = ow;
    this.app = ow.app;
    this.deps = deps;
    this.t = 0;
    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.FogExp2(0x9fc4dc, 0.0011);
    this.camera = new THREE.PerspectiveCamera(45, 1, 1, 3000);
    this.focus = new THREE.Vector3(0, 0, 40);
    this.focusTarget = this.focus.clone();
    // the view can turn round the point it looks at and tilt (the camera pad, the gyroscope)
    this.yaw = 0;
    this.yawT = 0;
    this.tilt = 0;
    this.tiltT = 0;
    this.spin = { y: 0, p: 0 };
    this.h = H_MAX;
    this.hTarget = 170;
    this.lands = [];
    this.isles = [];
    this.labels = [];
    this.pointers = new Map();
    this.raycaster = new THREE.Raycaster();
    // The build is a list of small steps. The map runs them a few at a time while it sits idle
    // (overworld.js stepInner), so the first "Enter the dome" no longer stops the game while all of
    // it is made at once (Dec 2026: half a second on a computer, more on a phone, and its 20 shaders
    // after that). Built at once here unless asked for later.
    this.steps = this.build();
    if (!later) this.finish();
  }

  get ready() {
    return !this.steps;
  }

  // more of the build, for about ms milliseconds (one step at the least): true once all of it is built
  buildMore(ms) {
    const t0 = performance.now();
    while (this.steps) {
      const s = this.steps.next();
      if (s.done) this.steps = null;
      else if (s.value === 'wait' || performance.now() - t0 >= ms) break; // ('wait': for the next frame at least)
    }
    return !this.steps;
  }

  // whatever is left of the build, at once (the dome entered before the map had the time)
  finish() {
    this.hurry = true; // (no waiting on the shaders, and no drawing ahead: the first frame does both)
    while (this.steps) if (this.steps.next().done) this.steps = null;
  }

  // ------------------------------------------------------------ building the inside
  // (a generator: each yield is a place where the build can wait for the next frame)
  *build() {
    const sc = this.scene, { NOISE_GLSL } = this.deps;
    sc.add(new THREE.HemisphereLight(0xdcecff, 0x2c3e4c, 1.05));
    const sun = new THREE.DirectionalLight(0xfff1d6, 2.1);
    sun.position.set(-120, 300, 160);
    sc.add(sun);

    // the dome from inside: haze at the horizon, the glass grid overhead, stars beyond it
    // (the sky also carries high wisps of cloud, drifting, and the glow of the day-light overhead:
    // two reads of a small noise picture, no noise sums)
    this.skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false,
      uniforms: { uTime: { value: 0 }, uNoise: { value: noiseTexture() } },
      vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: `uniform float uTime; uniform sampler2D uNoise; varying vec3 vP; ${NOISE_GLSL}
        void main(){
          vec3 p = normalize(vP * vec3(1.0, 1.0 / 0.62, 1.0));
          float el = clamp(p.y, 0.0, 1.0);
          // haze at the horizon, warm low down, deepening to night blue overhead
          vec3 c = mix(vec3(0.74, 0.82, 0.86), vec3(0.42, 0.62, 0.8), smoothstep(0.0, 0.18, el));
          c = mix(c, vec3(0.05, 0.1, 0.24), smoothstep(0.12, 0.85, pow(el, 0.8)));
          c += vec3(1.0, 0.78, 0.52) * (1.0 - smoothstep(0.0, 0.1, el)) * 0.12;
          float lon = atan(p.z, p.x), lat = asin(el);
          // wisps of high cloud, banked toward the horizon and drifting round the dome
          // (3 / TAU: once round the dome is three whole tiles of the picture, so it meets itself
          // with no seam)
          vec2 q = vec2(lon * 0.4774648 + uTime * 0.004, el * 1.6);
          // (read at full detail: where the angle wraps, a blurrier level would draw a seam line)
          float w = textureLod(uNoise, q * vec2(1.0, 2.2), 0.0).r * 0.65 + textureLod(uNoise, q * vec2(3.0, 5.0) + 0.37, 0.0).g * 0.35;
          float wisp = smoothstep(0.5, 0.78, w) * smoothstep(0.02, 0.12, el) * (1.0 - smoothstep(0.3, 0.62, el));
          c = mix(c, vec3(0.93, 0.95, 1.0), wisp * 0.5);
          float g = smoothstep(0.996, 1.0, abs(cos(lon * 16.0))) + smoothstep(0.995, 1.0, abs(cos(lat * 9.0)));
          c += vec3(0.6, 0.85, 1.0) * g * 0.12 * smoothstep(0.05, 0.4, el);
          // the day-light's glow round the top of the dome
          c += vec3(1.0, 0.9, 0.65) * pow(el, 14.0) * 0.55;
          float s = step(0.9982, h3(floor(p * 420.0))) * smoothstep(0.35, 0.8, el) * (1.0 - wisp);
          c += vec3(s) * 0.8;
          gl_FragColor = vec4(c, 1.0);
        }`,
    });
    const sky = new THREE.Mesh(new THREE.SphereGeometry(INNER_R, 64, 32, 0, TAU, 0, Math.PI / 2), this.skyMat);
    sky.scale.y = 0.62;
    sc.add(sky);
    // the day-light at the top of the dome
    const day = new THREE.Mesh(new THREE.SphereGeometry(9, 20, 14), new THREE.MeshBasicMaterial({ color: glow(0xfff0c0, 3), fog: false }));
    day.position.set(0, DOME_H * 0.93, 0);
    sc.add(day);
    yield;

    // the great sea. Every coast is drawn once, at the start, into a picture of the shallows (see
    // bakeShore): the sea reads it to paint its lagoons and the surf along every shore, and reads a
    // small noise picture for its ripples, caustics and the glitter of the day-light on the water.
    // (It used to work out sixteen noise sums for every pixel, every frame: the heaviest thing on
    // a phone's screen.)
    this.seaMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 }, uShore: { value: null }, uNoise: { value: noiseTexture() },
        uDay: { value: new THREE.Vector3(0, DOME_H * 0.93, 0) },
      },
      fog: false,
      vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: `uniform float uTime; uniform sampler2D uShore; uniform sampler2D uNoise; uniform vec3 uDay; varying vec3 vP;
        void main(){
          float r = length(vP.xz) / ${INNER_R.toFixed(1)};
          vec4 sh = texture2D(uShore, vec2(0.5, 0.5) + vec2(vP.x, -vP.z) / ${(2 * INNER_R).toFixed(1)});
          float near = sh.g, wide = sh.b;
          // ripples: two layers of the noise picture drifting across each other
          vec2 q = vP.xz * 0.011;
          float n1 = texture2D(uNoise, q + vec2(uTime * 0.011, uTime * 0.006)).r;
          float n2 = texture2D(uNoise, q * 2.3 + vec2(-uTime * 0.014, uTime * 0.009)).g;
          float w = n1 * 0.6 + n2 * 0.4;
          float caust = pow(max(0.0, 1.0 - abs(w - 0.5) * 2.0), 6.0);
          // deep water, then the lagoons round every shore, palest right at the beach
          vec3 c = mix(vec3(0.035, 0.19, 0.34), vec3(0.02, 0.085, 0.2), r);
          c = mix(c, vec3(0.08, 0.46, 0.58), smoothstep(0.02, 0.42, wide) * 0.8);
          c = mix(c, vec3(0.3, 0.76, 0.74), smoothstep(0.12, 0.48, near) * 0.62);
          c += vec3(0.2, 0.55, 0.8) * caust * (0.1 + wide * 0.22);
          // the surf: lines of foam that roll out from each shore and break up as they go
          float band = smoothstep(0.03, 0.24, near) * (1.0 - smoothstep(0.44, 0.52, near));
          float roll = smoothstep(0.6, 0.95, 0.5 + 0.5 * sin(near * 38.0 - uTime * 1.5 + w * 5.0));
          float foam = band * (0.3 + 0.7 * roll) * smoothstep(0.3, 0.62, w + near * 0.7);
          c = mix(c, vec3(0.9, 0.97, 1.0), foam * 0.62);
          // glitter: the day-light caught on the ripples (small, quick wavelets for the sparkle)
          vec3 V = normalize(cameraPosition - vP), Ld = normalize(uDay - vP);
          vec2 fine = texture2D(uNoise, q * 9.0 + vec2(uTime * 0.05, -uTime * 0.035)).rg - 0.5;
          vec3 N = normalize(vec3((n1 - 0.5) * 0.3 + fine.x * 0.5, 1.0, (n2 - 0.5) * 0.3 + fine.y * 0.5));
          float rl = max(dot(reflect(-V, N), Ld), 0.0);
          c += vec3(1.0, 0.94, 0.78) * (pow(rl, 400.0) * 1.15 + pow(rl, 30.0) * 0.03) * (1.0 - foam);
          // the sky in the water at a glancing angle, the haze far off, the glow of the rim
          c = mix(c, vec3(0.62, 0.78, 0.88), pow(1.0 - max(V.y, 0.0), 5.0) * 0.3);
          c = mix(c, vec3(0.62, 0.78, 0.88), smoothstep(0.55, 1.0, r) * 0.45);
          c += vec3(0.3, 0.8, 1.0) * smoothstep(0.985, 1.0, r) * 0.6;
          gl_FragColor = vec4(c, 1.0);
        }`,
    });
    sc.add(new THREE.Mesh(new THREE.CircleGeometry(INNER_R, 160).rotateX(-Math.PI / 2), this.seaMat));
    this.terrains = []; // every land's ground, for the picture of the shallows
    const rim = new THREE.Mesh(new THREE.TorusGeometry(INNER_R, 1.4, 8, 240), new THREE.MeshBasicMaterial({ color: glow(0x6fe7ff, 2.2), fog: false }));
    rim.rotation.x = Math.PI / 2;
    sc.add(rim);

    yield;
    for (const w of WORLDS) {
      if (w.under || w.onEarth) continue;
      this.lands.push(this.makeLand(w));
      yield;
    }
    yield* this.buildIsles();
    yield;
    this.buildProps();
    yield;
    this.buildPins();
    yield* this.bakeShore();
    yield* this.buildRoutes();
    yield;

    // the player's light-ship, big enough to see at this scale
    const L = makeLightShip(shipLook(this.ow.app.save));
    L.ship.scale.setScalar(9);
    sc.add(L.ship);
    this.ship = L.ship;
    this.shipBody = L.body;
    yield;
    yield* warmScene(this.app, this.scene, this.camera, () => this.hurry);
  }

  // a new look for the light-ship (the Hangar): its body made again in place, as on the map above
  applyShipLook() {
    if (!this.ship) return;
    const L = makeLightShip(shipLook(this.app.save));
    this.ship.remove(this.shipBody);
    this.shipBody.traverse((o) => {
      if (o.geometry) o.geometry.dispose();
      if (o.material) o.material.dispose();
    });
    this.ship.add(L.body);
    this.shipBody = L.body;
  }

  landColors(id) {
    const pal = (this.deps.PAL[id] || this.deps.PAL.moon).map((c, i) => (i < 5 ? new THREE.Color(c) : c));
    return pal;
  }

  // one height-mapped land with a coloured lagoon round it, lying on the sea
  terrain(R, cx, cz, pal, seed, segs = 120, rings = 30) {
    const geo = new THREE.RingGeometry(0.01, R, segs, rings).rotateX(-Math.PI / 2);
    const pos = geo.attributes.position, cols = new Float32Array(pos.count * 3), c = new THREE.Color();
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), z = pos.getZ(i);
      const d = Math.hypot(x, z) / R;
      const n = fbm((x + cx) * (2.6 / R) + seed, (z + cz) * (2.6 / R) - seed, 4);
      const coast = d + (fbm(x * (4 / R) + seed * 2, z * (4 / R), 2) - 0.45) * 0.35;
      const hgt = (1 - smooth(0.62, 0.95, coast)) * (0.35 + n);
      let y;
      if (hgt < 0.32) {
        // below the waterline: hidden under the sea, which paints its own shallows
        y = -0.8;
        c.copy(pal[0]);
      } else if (hgt < 0.4) {
        // the beach, darker where the waves wet it
        y = 0.3 + (hgt - 0.32) * 8;
        c.copy(pal[1]).multiplyScalar(0.8 + smooth(0.32, 0.37, hgt) * 0.2);
      } else {
        const k = clamp((hgt - 0.4) / 0.9, 0, 1);
        y = 1 + k * R * 0.14;
        // lowland into upland into the peaks, blended rather than banded, and mottled light and
        // dark (meadow and wood, sun and shade)
        c.copy(pal[2]).lerp(pal[3], smooth(0.34, 0.6, k)).lerp(pal[4], smooth(0.73, 0.84, k));
        c.multiplyScalar(0.86 + fbm((x + cx) * (9 / R) + seed * 3, (z + cz) * (9 / R) - seed, 2) * 0.32);
      }
      pos.setY(i, y);
      cols[i * 3] = c.r;
      cols[i * 3 + 1] = c.g;
      cols[i * 3 + 2] = c.b;
    }
    geo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
    geo.computeVertexNormals();
    geo.translate(cx, 0, cz);
    return geo;
  }

  makeLand(w) {
    const sc = this.scene;
    const c = new THREE.Vector3(w.pos[0] * S, 0, w.pos[2] * S);
    const R = w.r * LAND;
    const land = { w, c, R, sealed: !w.open };
    if (w.vortex) {
      // Inner Earth: a whirlpool in the open sea, the way down to the hollow realm
      const sw = this.deps.swirlMaterial(0x2aff9a, 0xfff2c0);
      const disc = new THREE.Mesh(new THREE.CircleGeometry(R, 64).rotateX(-Math.PI / 2), sw);
      disc.position.set(c.x, 0.3, c.z);
      sc.add(disc);
      this.swirl = sw;
      land.R = R;
    } else {
      const mat = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.9 });
      const pal = this.landColors(w.id);
      const seed = w.pos[0] * 1.7 + w.pos[2] * 0.9;
      land.seed = seed;
      land.shape = w.id === 'maldek' || w.id === 'pleiades' ? 'isles' : 'land';
      if (w.id === 'maldek' || w.id === 'pleiades') {
        // a shattered belt / seven sister isles
        const n = 7, parts = [];
        for (let i = 0; i < n; i++) {
          const a = (i / n) * TAU, rr = i ? R * 0.62 : 0;
          parts.push(this.terrain(R * (i ? 0.3 : 0.38), c.x + Math.cos(a) * rr, c.z + Math.sin(a) * rr, pal, seed + i, 48, 12));
        }
        for (const g of parts) this.addGround(g, mat);
      } else this.addGround(this.terrain(R, c.x, c.z, pal, seed), mat);
      this.landmarks(w, c, R);
      if (w.id === 'earth') this.polarOpening(c, R);
    }
    // sealed worlds sit under their own shield dome
    if (land.sealed) {
      const col = new THREE.Color(w.next ? 0xffb86b : 0x9a7bff);
      const m = new THREE.ShaderMaterial({
        transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
        uniforms: { uTime: { value: 0 }, uC: { value: col } },
        vertexShader: 'varying vec3 vN; varying vec3 vV; varying vec3 vP; void main(){ vec4 wp = modelMatrix * vec4(position,1.0); vP = position; vN = normalize(mat3(modelMatrix) * normal); vV = normalize(cameraPosition - wp.xyz); gl_Position = projectionMatrix * viewMatrix * wp; }',
        fragmentShader: `uniform float uTime; uniform vec3 uC; varying vec3 vN; varying vec3 vV; varying vec3 vP;
          void main(){
            float f = pow(max(0.0, 1.0 - abs(dot(vN, vV))), 2.2);
            vec3 p = normalize(vP);
            float hex = abs(sin(p.x * 22.0 + uTime) * sin(p.y * 22.0) * sin(p.z * 22.0 - uTime * 0.5));
            float lines = smoothstep(0.96, 1.0, 1.0 - hex);
            gl_FragColor = vec4(uC * 1.4, f * 0.34 + lines * 0.05);
          }`,
      });
      const dome = new THREE.Mesh(new THREE.SphereGeometry(R * 1.08, 40, 20, 0, TAU, 0, Math.PI / 2), m);
      dome.position.copy(c);
      dome.scale.y = 0.55;
      sc.add(dome);
      land.shield = m;
    }
    // mission sites on open worlds: tall pillars of light (drawn together, see buildPins)
    land.pins = [];
    if (w.sites && w.open) {
      for (const mid of w.missions) {
        const [px, pz] = w.sites[mid];
        land.pins.push({ mid, p: new THREE.Vector3(c.x + px * LAND, 0, c.z + pz * LAND) });
      }
    }
    // a big name label
    const el = document.createElement('div');
    el.className = 'wlabel inner' + (w.open ? ' open' : '') + (w.next ? ' next' : '');
    el.style.display = 'none'; // (shown by updateLabels once inside: built ahead, it would sit on the globe)
    el.innerHTML = `<b>${w.name}</b><small>${this.ow.subLabel(w)}</small>`;
    this.ow.labels.appendChild(el);
    land.label = el;
    this.labels.push(el);
    return land;
  }

  // Inner Earth's way in: a glowing well at Earth's North Pole (the centre of the disc)
  polarOpening(c, R) {
    const sc = this.scene, r = R * 0.07, top = R * 0.14 + 1.4;
    const sw = this.deps.swirlMaterial(0x2aff9a, 0xfff2c0);
    this.swirl = sw;
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.1, r * 1.5, top, 28, 1, true), new THREE.MeshStandardMaterial({ color: 0xe4f4ff, roughness: 0.45, flatShading: true }));
    collar.position.set(c.x, top / 2, c.z);
    const disc = new THREE.Mesh(new THREE.CircleGeometry(r * 1.08, 48).rotateX(-Math.PI / 2), sw);
    disc.position.set(c.x, top - 0.05, c.z);
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.4, r * 0.9, 30, 16, 1, true), new THREE.MeshBasicMaterial({ color: glow(0x7fe0a0, 1.2), transparent: true, opacity: 0.2, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    beam.position.set(c.x, top + 15, c.z);
    sc.add(collar, disc, beam);
  }

  // a few big landmarks so each world reads at a glance
  landmarks(w, c, R) {
    const sc = this.scene, parts = [];
    const at = (a, rr, y) => [c.x + Math.cos(a) * rr, y, c.z + Math.sin(a) * rr];
    const tall = R * 0.12;
    if (w.id === 'earth' || w.id === 'mars') {
      for (let i = 0; i < 3; i++) parts.push(part(new THREE.ConeGeometry(R * 0.05 * (1 - i * 0.18), R * 0.07 * (1 - i * 0.18), 4), 0xe0b85c, at(2.4, R * 0.35 + i * R * 0.07, R * 0.06 + 1), [0, Math.PI / 4, 0]));
    }
    // (Earth's and Venus's clouds are soft heaps now, drawn with the trees: see buildProps)
    if (w.id === 'draco') for (let i = 0; i < 16; i++) parts.push(part(new THREE.ConeGeometry(R * 0.025, tall * (0.8 + (i % 3) * 0.4), 5), 0x24502a, at(i * 2.39, R * (0.1 + (i % 5) * 0.14), tall * 0.6 + 2)));
    if (w.id === 'arcturus') for (const a of [0.5, 2.6, 4.4]) parts.push(part(new THREE.SphereGeometry(R * 0.1, 12, 8, 0, TAU, 0, Math.PI / 2), 0xbfeee6, at(a, R * 0.24, 2)));
    if (w.id === 'antares') for (const a of [0.8, 2.9, 4.7]) parts.push(part(new THREE.CylinderGeometry(R * 0.04, R * 0.065, R * 0.3, 8), 0xe8e2d6, at(a, R * 0.26, R * 0.15 + 2))); // (the arks on their cradles)
    if (w.id === 'sirius') for (const a of [0.6, 2.2]) parts.push(part(new THREE.ConeGeometry(R * 0.16, R * 0.34, 7), 0xeef8ff, at(a, R * 0.2, R * 0.17 + 2)));
    if (w.id === 'orion') for (let i = -1; i <= 1; i++) {
      parts.push(part(new THREE.CylinderGeometry(R * 0.03, R * 0.045, tall * 1.6, 8), 0x9aa9f0, [c.x + i * R * 0.25, tall * 0.8 + 2, c.z - i * R * 0.08]));
      parts.push(part(new THREE.OctahedronGeometry(R * 0.04, 0), glow(0xaab8ff, 2.5), [c.x + i * R * 0.25, tall * 1.6 + 4, c.z - i * R * 0.08]));
    }
    if (w.id === 'lyra') for (let i = 0; i < 3; i++) parts.push(part(new THREE.TorusGeometry(R * 0.14, R * 0.015, 6, 24, Math.PI), 0xd9cbff, at(i * 2.1, R * 0.3, 2), [0, i * 2.1, 0]));
    if (w.id === 'nibiru') for (let i = 0; i < 18; i++) parts.push(part(new THREE.OctahedronGeometry(R * 0.04, 0), glow(0xb070ff, 1.8), at((i / 18) * TAU, R * 1.12, 4 + (i % 3) * 3)));
    if (w.id === 'moon') for (let i = 0; i < 7; i++) parts.push(part(new THREE.TorusGeometry(R * 0.07, R * 0.012, 4, 20), 0x6a6f7c, at(i * 1.7, R * (0.15 + (i % 3) * 0.18), R * 0.1), [Math.PI / 2, 0, 0]));
    if (parts.length) sc.add(new THREE.Mesh(mergeParts(parts), new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.7 })));
    if (w.id === 'saturn') {
      const ring = new THREE.Mesh(new THREE.RingGeometry(R * 1.18, R * 1.34, 120).rotateX(-Math.PI / 2 + 0.08), new THREE.MeshBasicMaterial({ color: glow(0xf0d9a8, 1.1), transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false }));
      ring.position.set(c.x, R * 0.32, c.z);
      sc.add(ring);
    }
  }

  // uncharted isles between the named worlds: the many lands still to come
  *buildIsles() {
    const r = mulberry32(178);
    const geos = [];
    const pal = [0x2a5a7a, 0xb8b09a, 0x5d7a5c, 0x4c6150, 0x9aa69e].map((h) => new THREE.Color(h));
    for (let tries = 0; this.isles.length < 64 && tries < 3000; tries++) {
      const a = r() * TAU, d = Math.sqrt(r()) * INNER_R * 0.9;
      const x = Math.cos(a) * d, z = Math.sin(a) * d, rad = 6 + r() * 13;
      if (this.lands.some((L) => Math.hypot(x - L.c.x, z - L.c.z) < L.R * 1.2 + rad + 14)) continue;
      if (this.isles.some((I) => Math.hypot(x - I.x, z - I.z) < I.r + rad + 10)) continue;
      this.isles.push({ x, z, r: rad });
      geos.push(this.terrain(rad, x, z, pal, r() * 50, 28, 7));
      if (geos.length % 8 === 0) yield;
    }
    // one mesh for all of them (they keep their own vertex colours)
    const merged = mergeColored(geos);
    this.addGround(merged, new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.95 }));
    // a veil of mist over them: not yet charted
    const veil = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 16, 8, 0, TAU, 0, Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xbcd6ea, transparent: true, opacity: 0.12, depthWrite: false }), this.isles.length);
    const m4 = new THREE.Matrix4();
    this.isles.forEach((I, i) => veil.setMatrixAt(i, m4.compose(new THREE.Vector3(I.x, 0, I.z), new THREE.Quaternion(), new THREE.Vector3(I.r * 1.15, I.r * 0.35, I.r * 1.15))));
    this.scene.add(veil);
  }

  addGround(geo, mat) {
    const m = new THREE.Mesh(geo, mat);
    this.scene.add(m);
    this.terrains.push(m);
    return m;
  }

  // Life on the lands: woods on the green worlds, boulders on the others, and soft heaps of cloud
  // over Earth and Venus. Every tree is one copy of a single tree, every rock of a single rock:
  // three draw calls for all of it.
  buildProps() {
    const rnd = mulberry32(911), trees = [], rocks = [], clouds = [];
    const green = (L) => {
      const c = this.landColors(L.w.id)[2];
      return c.g > c.r * 1.2 && c.g > c.b;
    };
    for (const L of this.lands) {
      if (L.w.vortex || L.shape !== 'land') continue;
      const R = L.R, wood = green(L), pal = this.landColors(L.w.id);
      const tries = Math.round(R * (wood ? 9 : 2.2));
      for (let i = 0; i < tries; i++) {
        const a = rnd() * TAU, d = Math.sqrt(rnd()) * R * 0.95;
        const x = L.c.x + Math.cos(a) * d, z = L.c.z + Math.sin(a) * d;
        const y = this.landHeight(L, x, z);
        if (y < 1 || y > 1 + R * 0.14 * 0.66) continue; // on land, below the snow
        if (L.w.id === 'earth' && d < R * 0.14) continue; // clear of the polar well
        if (L.pins.some((p) => Math.hypot(x - p.p.x, z - p.p.z) < 6)) continue; // and of the sites
        if (wood) {
          // in woods and copses, not evenly sprinkled
          if (fbm(x * 0.07 + L.seed, z * 0.07, 2) < 0.36) continue;
          trees.push({ x, y: y - 0.25, z, s: 1.5 + rnd() * 1.1, k: 0.78 + rnd() * 0.36, ry: rnd() * TAU, dark: L.w.id !== 'earth' });
        } else rocks.push({ x, y: y - 0.2, z, s: 0.9 + rnd() * 1.6, ry: rnd() * TAU, rx: rnd(), col: pal[3].clone().multiplyScalar(0.62 + rnd() * 0.3) });
      }
      if (L.w.id === 'earth' || L.w.id === 'venus') {
        for (let i = 0; i < 7; i++) {
          const a = i * 0.9 + rnd() * 0.5, d = R * (0.25 + rnd() * 0.55);
          clouds.push({ x: L.c.x + Math.cos(a) * d, y: R * 0.24 + rnd() * 4, z: L.c.z + Math.sin(a) * d, s: R * (0.045 + rnd() * 0.025), ry: rnd() * TAU });
        }
      }
    }
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), col = new THREE.Color();
    const inst = (geo, list, mat, place) => {
      if (!list.length) return null;
      const im = new THREE.InstancedMesh(geo, mat, list.length);
      list.forEach((o, i) => {
        place(o, col);
        im.setMatrixAt(i, m4.compose(new THREE.Vector3(o.x, o.y, o.z), q.setFromEuler(e.set(o.rx || 0, o.ry, 0)), new THREE.Vector3(o.s, o.s * (o.sy || 1), o.s)));
        im.setColorAt(i, col);
      });
      im.computeBoundingSphere();
      this.scene.add(im);
      return im;
    };
    inst(treeGeometry(), trees, new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.85 }), (o, c) => c.setScalar(o.k * (o.dark ? 0.72 : 1)));
    inst(rockGeometry(), rocks, new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.9 }), (o, c) => c.copy(o.col));
    // a cloud: five round puffs heaped together, flat underneath
    const puffs = [[0, 0, 0, 1], [0.95, -0.12, 0.1, 0.74], [-0.9, -0.15, -0.05, 0.7], [0.35, 0.42, -0.25, 0.66], [-0.4, 0.3, 0.3, 0.58]];
    const cloudGeo = mergeParts(puffs.map(([x, y, z, r]) => part(new THREE.IcosahedronGeometry(r, 1), 0xffffff, [x, y, z], [0, 0, 0], [1, 0.8, 1])));
    clouds.forEach((o) => (o.sy = 0.8));
    inst(cloudGeo, clouds, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, emissive: 0x5a6a80 }), (o, c) => c.setRGB(1, 1, 1));
  }

  // The mission sites: a beam of light rising from a glowing ring, a crystal turning at the top.
  // All the beams are one mesh, all the rings one, all the crystals one (each site its own copy,
  // coloured by how far it is won).
  buildPins() {
    const all = (this.pins = this.lands.flatMap((L) => L.pins.map((p) => Object.assign(p, { L }))));
    if (!all.length) return;
    const n = all.length, m4 = new THREE.Matrix4(), white = new THREE.Color(1, 1, 1);
    for (const p of all) p.ground = p.L.shape === 'land' ? Math.max(0.3, this.landHeight(p.L, p.p.x, p.p.z)) : 1.2;
    const beamMat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false,
      uniforms: { uTime: { value: 0 } },
      vertexShader: `varying float vY; varying vec3 vC; varying float vPh;
        void main(){ vY = uv.y; vC = instanceColor; vPh = instanceMatrix[3].x * 0.07 + instanceMatrix[3].z * 0.05;
          gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0); }`,
      // bright at the foot, fading as it rises, a pulse of light climbing it
      fragmentShader: `uniform float uTime; varying float vY; varying vec3 vC; varying float vPh;
        void main(){
          float a = pow(1.0 - vY, 1.8) * 0.5 + 0.04;
          float pulse = smoothstep(0.86, 1.0, sin(vY * 8.0 - uTime * 2.6 + vPh)) * (1.0 - vY * 0.7);
          gl_FragColor = vec4(vC * (1.0 + pulse * 1.4), a + pulse * 0.3);
        }`,
    });
    const beams = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.7, 1.5, 40, 14, 1, true).translate(0, 20, 0), beamMat, n);
    const rings = new THREE.InstancedMesh(new THREE.RingGeometry(3, 4.3, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }), n);
    const gems = new THREE.InstancedMesh(new THREE.OctahedronGeometry(2.2, 0).scale(1, 1.7, 1), new THREE.MeshBasicMaterial({ color: 0xffffff }), n);
    all.forEach((p, i) => {
      beams.setMatrixAt(i, m4.makeTranslation(p.p.x, 0, p.p.z));
      for (const im of [beams, rings, gems]) im.setColorAt(i, white);
    });
    for (const im of [beams, rings, gems]) {
      im.frustumCulled = false;
      this.scene.add(im);
    }
    this.pinMesh = { beams, rings, gems, beamMat };
  }

  // The picture of the shallows, made once: every land's ground is drawn from straight above as
  // white on black (white where it stands above the sea), then blurred twice: a little (green: the
  // surf hugs the very shore) and a lot (blue: the lagoons spread out round it).
  *bakeShore() {
    const r = this.app.renderer, N = 512;
    const mk = () => new THREE.WebGLRenderTarget(N, N, { depthBuffer: false });
    const A = mk(), B = mk(), C = mk();
    this.shoreRT = B;
    this._bakeTmp = [A, C];
    // (the renderer's own settings are put back at every step: the map is drawn in between)
    let prev;
    const hold = () => {
      prev = { rt: r.getRenderTarget(), auto: r.autoClear, col: r.getClearColor(new THREE.Color()), a: r.getClearAlpha() };
      r.autoClear = true;
      r.setClearColor(0x000000, 1);
    };
    const free = () => {
      r.setRenderTarget(prev.rt);
      r.autoClear = prev.auto;
      r.setClearColor(prev.col, prev.a);
    };
    hold();
    // the lands from above (the camera's up is north, -z, so the picture's v runs against z)
    const top = new THREE.OrthographicCamera(-INNER_R, INNER_R, INNER_R, -INNER_R, 1, 1000);
    top.position.set(0, 500, 0);
    top.up.set(0, 0, -1);
    top.lookAt(0, 0, 0);
    const mask = _bake.mask || (_bake.mask = new THREE.ShaderMaterial({
      blending: THREE.CustomBlending, blendEquation: THREE.MaxEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
      depthTest: false, depthWrite: false, side: THREE.DoubleSide,
      vertexShader: 'varying float vY; void main(){ vec4 wp = modelMatrix * vec4(position, 1.0); vY = wp.y; gl_Position = projectionMatrix * viewMatrix * wp; }',
      fragmentShader: 'varying float vY; void main(){ float m = smoothstep(-0.08, 0.08, vY); gl_FragColor = vec4(m, m, m, 1.0); }',
    }));
    const lands = new THREE.Scene();
    for (const t of this.terrains) lands.add(new THREE.Mesh(t.geometry, mask));
    r.setRenderTarget(A);
    r.render(lands, top);
    free();
    yield;
    hold();
    // the blurs and the final picture, each drawn across the whole target
    const quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), quadScene = new THREE.Scene();
    const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
    quadScene.add(quad);
    const VQ = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
    const blur = _bake.blur || (_bake.blur = new THREE.ShaderMaterial({
      depthTest: false, depthWrite: false, uniforms: { uTex: { value: null }, uDir: { value: new THREE.Vector2() } }, vertexShader: VQ,
      fragmentShader: `uniform sampler2D uTex; uniform vec2 uDir; varying vec2 vUv;
        void main(){ float s = 0.0, tw = 0.0;
          for (int i = -8; i <= 8; i++) { float w = exp(-float(i * i) / 24.0); s += texture2D(uTex, vUv + uDir * float(i)).r * w; tw += w; }
          s /= tw; gl_FragColor = vec4(s, s, s, 1.0); }`,
    }));
    quad.material = blur;
    const pass = (src, dst, dx, dy) => {
      blur.uniforms.uTex.value = src.texture;
      blur.uniforms.uDir.value.set(dx / N, dy / N);
      r.setRenderTarget(dst);
      r.render(quadScene, quadCam);
    };
    pass(A, B, 0.8, 0); // a little: the surf
    pass(B, C, 0, 0.8);
    pass(A, B, 2.6, 0); // a lot: the lagoons
    pass(B, A, 0, 2.6);
    free();
    yield;
    hold();
    const join = _bake.join || (_bake.join = new THREE.ShaderMaterial({
      depthTest: false, depthWrite: false, uniforms: { uN: { value: null }, uW: { value: null } }, vertexShader: VQ,
      fragmentShader: 'uniform sampler2D uN; uniform sampler2D uW; varying vec2 vUv; void main(){ gl_FragColor = vec4(0.0, texture2D(uN, vUv).r, texture2D(uW, vUv).r, 1.0); }',
    }));
    join.uniforms.uN.value = C.texture;
    join.uniforms.uW.value = A.texture;
    quad.material = join;
    r.setRenderTarget(B);
    r.render(quadScene, quadCam);
    free();
    for (const x of [A, C]) x.dispose();
    this._bakeTmp = null;
    quad.geometry.dispose();
    join.uniforms.uN.value = join.uniforms.uW.value = blur.uniforms.uTex.value = null;
    this.seaMat.uniforms.uShore.value = B.texture;
  }

  // the height of a land at a point (the same sums its terrain was built with): below 0 is sea
  landHeight(L, x, z) {
    const R = L.R, seed = L.seed, lx = x - L.c.x, lz = z - L.c.z;
    const d = Math.hypot(lx, lz) / R;
    const n = fbm(x * (2.6 / R) + seed, z * (2.6 / R) - seed, 4);
    const coast = d + (fbm(lx * (4 / R) + seed * 2, lz * (4 / R), 2) - 0.45) * 0.35;
    const hgt = (1 - smooth(0.62, 0.95, coast)) * (0.35 + n);
    return hgt < 0.32 ? -1 : hgt < 0.4 ? 0.3 + (hgt - 0.32) * 8 : 1 + clamp((hgt - 0.4) / 0.9, 0, 1) * R * 0.14;
  }

  // where a route leaving land L in direction dir meets its shore (searched from the sea inward)
  shore(L, dir) {
    if (L.w.vortex) return { p: L.c.clone().addScaledVector(dir, L.R * 0.92).setY(0.6), r: L.R * 0.92 };
    if (L.shape !== 'land') return { p: L.c.clone().addScaledVector(dir, L.R * 0.82).setY(1.2), r: L.R * 0.82 };
    for (let r = L.R * 1.1; r > L.R * 0.2; r -= L.R / 80) {
      const x = L.c.x + dir.x * r, z = L.c.z + dir.z * r;
      const h = this.landHeight(L, x, z);
      if (h >= 0.3) {
        const rr = r - L.R * 0.02; // a step inside the beach
        const p = L.c.clone().addScaledVector(dir, rr);
        p.y = Math.max(0.3, this.landHeight(L, p.x, p.z)) + 0.9;
        return { p, r: rr };
      }
    }
    return { p: L.c.clone().addScaledVector(dir, L.R * 0.8).setY(1.5), r: L.R * 0.8 };
  }

  // bridges of light between the worlds: from shore to shore they arch over the sea, pulses and
  // sparks running along them, a ring of light where they touch the land
  // (all of them drawn together: five draw calls, not six for every bridge; see makeLightPathBatch)
  *buildRoutes() {
    const items = [];
    const byId = (id) => this.lands.find((L) => L.w.id === id);
    for (const [a, b] of this.deps.ROUTES) {
      const A = byId(a), B = byId(b);
      if (!A || !B) continue;
      const dir = B.c.clone().sub(A.c).normalize();
      const SA = this.shore(A, dir), SB = this.shore(B, dir.clone().negate());
      const p0 = SA.p, p2 = SB.p;
      const span = p0.distanceTo(p2);
      // it leaves each shore low over the water, rises over the open sea, and bends a little sideways
      const side = new THREE.Vector3(-dir.z, 0, dir.x).multiplyScalar(span * 0.08);
      const lift = Math.min(16, 3 + span * 0.07);
      const q0 = p0.clone().lerp(p2, 0.12).add(side.clone().multiplyScalar(0.4)).setY(2.2);
      const q1 = p0.clone().lerp(p2, 0.5).add(side).setY(lift);
      const q2 = p0.clone().lerp(p2, 0.88).add(side.clone().multiplyScalar(0.4)).setY(2.2);
      const curve = new THREE.CatmullRomCurve3([p0, q0, q1, q2, p2], false, 'centripetal');
      const open = A.w.open && B.w.open;
      items.push({
        curve,
        o: {
          color: open ? 0x6fe7ff : 0x9a7bff, alpha: open ? 1 : 0.55, width: 0.55, halo: 3.4,
          comets: open ? 3 : 1, spark: 4.2, speed: 22, anchorR: 3.4, segments: 120, pulse: 26,
        },
      });
      // (each bridge's tubes made now, a few bridges a step: the batch then only joins them)
      prepLightPath(curve, items[items.length - 1].o);
      if (items.length % 4 === 0) yield;
    }
    yield;
    this.routeBatch = makeLightPathBatch(items);
    this.scene.add(this.routeBatch.group);
  }

  // ------------------------------------------------------------ entering and leaving
  enter(instant) {
    this.active = true;
    this.yaw = this.yawT = this.tilt = this.tiltT = 0; // facing north again
    this.camRelease();
    const earth = this.lands.find((L) => L.w.id === 'earth');
    this.focusTarget.copy(earth.c);
    this.focus.copy(instant ? earth.c : new THREE.Vector3(0, 0, 0));
    this.h = instant ? 150 : H_MAX;
    this.hTarget = 150;
    for (const el of this.labels) el.style.display = 'none';
  }

  leave() {
    this.active = false;
    for (const el of this.labels) el.style.display = 'none';
  }

  select(id) {
    const L = this.lands.find((x) => x.w.id === id);
    if (!L) return;
    this.sel = id;
    this.focusTarget.copy(L.c);
    this.hTarget = clamp(L.R * 3.4 + 30, 60, 200);
    this.app.ui.worldTitle(L.w);
    this.app.ui.openWorld(id);
    this.app.sfx.play(L.w.open ? 'rare' : 'seal');
  }

  deselect() {
    this.sel = null;
    this.hTarget = Math.max(this.hTarget, 150);
    this.app.ui.hideWorldTitle();
  }

  // PLAY: dive down into the mission site
  launch(mid, cb) {
    const L = this.lands.find((x) => x.w.missions && x.w.missions.includes(mid)) || this.lands[0];
    const pin = L.pins.find((p) => p.mid === mid);
    this.launching = { t: 0, cb, warped: false, pos: pin ? pin.p.clone() : L.c.clone() };
    this.app.ui.closeSheet();
    this.app.ui.hideWorldTitle();
    this.app.sfx.play('whoosh');
  }

  // ------------------------------------------------------------ input
  down(e) {
    // a new gesture starts clean: fingers lifted in another view never reached this one
    if (e.isPrimary) this.pointers.clear();
    this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, moved: 0 });
  }

  move(e) {
    const p = this.pointers.get(e.pointerId);
    if (!p) return;
    const dx = e.clientX - p.x, dy = e.clientY - p.y;
    if (this.pointers.size >= 2) {
      // pinch: compare the spread of the first two fingers before and after
      const [a, b] = [...this.pointers.values()];
      const before = Math.hypot(a.x - b.x, a.y - b.y);
      p.x = e.clientX;
      p.y = e.clientY;
      const after = Math.hypot(a.x - b.x, a.y - b.y);
      if (before > 10 && after > 10) this.zoomBy(before / after);
      p.moved += 99;
      return;
    }
    p.x = e.clientX;
    p.y = e.clientY;
    p.moved += Math.abs(dx) + Math.abs(dy);
    const k = this.h * 0.0019, cy = Math.cos(this.yaw), sy = Math.sin(this.yaw);
    this.focusTarget.x -= (cy * dx + sy * dy * 1.3) * k;
    this.focusTarget.z -= (-sy * dx + cy * dy * 1.3) * k;
    this.clampFocus();
  }

  up(e) {
    const p = this.pointers.get(e.pointerId);
    this.pointers.delete(e.pointerId);
    if (p && p.moved < 8 && this.pointers.size === 0) this.tap(e.clientX, e.clientY);
  }

  wheel(e) {
    this.zoomBy(wheelFactor(e, 0.0013));
  }

  zoomBy(f) {
    // zoom in close over a land and you go inside that world
    if (f < 1 && this.hTarget <= H_MIN + 1) {
      const L = this.lands.find((q) => Math.hypot(this.focus.x - q.c.x, this.focus.z - q.c.z) < q.R * 1.2);
      if (L) {
        this.ow.enterWorld(L.w.id);
        return;
      }
    }
    this.hTarget = this.hTarget * f;
    // zoomed out to the edge, the dome stays (it used to throw the player out at a wheel spun too far):
    // the way out is the Leave button, and a note shows it
    if (this.hTarget > H_MAX * 1.02 && f > 1) this.app.ui.nudgeLeave();
    this.hTarget = clamp(this.hTarget, H_MIN, H_MAX);
  }

  clampFocus() {
    const d = Math.hypot(this.focusTarget.x, this.focusTarget.z), lim = INNER_R * 0.85;
    if (d > lim) this.focusTarget.multiplyScalar(lim / d);
  }

  tap(x, y) {
    if (this.launching) return;
    const rect = this.app.canvas.getBoundingClientRect();
    const ndc = new THREE.Vector2(((x - rect.left) / rect.width) * 2 - 1, -((y - rect.top) / rect.height) * 2 + 1);
    this.raycaster.setFromCamera(ndc, this.camera);
    const hit = new THREE.Vector3();
    if (!this.raycaster.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), hit)) return;
    // mission pins first, then whole lands, then the uncharted isles
    for (const L of this.lands) for (const p of L.pins) {
      if (Math.hypot(hit.x - p.p.x, hit.z - p.p.z) < 9) {
        this.app.selMission = p.mid;
        this.select(L.w.id);
        return;
      }
    }
    const L = this.lands.find((q) => Math.hypot(hit.x - q.c.x, hit.z - q.c.z) < q.R * 1.1);
    if (L) {
      this.select(L.w.id);
      return;
    }
    if (this.isles.some((I) => Math.hypot(hit.x - I.x, hit.z - I.z) < I.r * 1.2)) {
      this.app.ui.toast('Uncharted land · a future chapter', 2.2);
      this.app.sfx.play('seal');
      return;
    }
    this.app.deadTap(); // a tap on the open sea (counted: a sign a player may be lost)
  }

  resize(w, h) {
    this.camera.aspect = w / h;
    this.camera.fov = w < h ? 58 : 45;
    this.camera.updateProjectionMatrix();
    this.vw = w;
    this.vh = h;
  }

  // ------------------------------------------------------------ frame
  update(dt) {
    this.t += dt;
    const t = this.t;
    this.skyMat.uniforms.uTime.value = t;
    this.seaMat.uniforms.uTime.value = t;
    this.routeBatch.update(t, this.app.renderer.getDrawingBufferSize(this._dbs || (this._dbs = new THREE.Vector2())).y);
    if (this.swirl) this.swirl.uniforms.uTime.value = t * 0.6;
    for (const L of this.lands) if (L.shield) L.shield.uniforms.uTime.value = t;
    this.updatePins(dt, t);
    // the light-ship circles over the world it is at
    const home = this.lands.find((L) => L.w.id === (this.ow.shipAt || 'earth')) || this.lands[0];
    const a = t * 0.25;
    this.ship.position.set(home.c.x + Math.cos(a) * home.R * 0.7, home.R * 0.45 + 10, home.c.z + Math.sin(a) * home.R * 0.7);
    this.ship.rotation.y = -a;
    this.shipBody.rotation.z = 0.25;

    // camera: a map view that pans, zooms, turns and tilts; PLAY dives into the site
    if (this.spin.y || this.spin.p) {
      this.yawT += this.spin.y * dt * 1.2;
      this.tiltT = clamp(this.tiltT + this.spin.p * dt * 0.6, -0.5, 0.45);
    }
    this.yaw = damp(this.yaw, this.yawT, 6, dt);
    this.tilt = damp(this.tilt, this.tiltT, 6, dt);
    let pitch = PITCH + this.tilt;
    const Lc = this.launching;
    if (Lc) {
      Lc.t += dt;
      this.focusTarget.copy(Lc.pos);
      this.hTarget = lerp(120, 10, clamp(Lc.t / 0.9, 0, 1));
      pitch = PITCH + this.tilt + 0.35 * clamp(Lc.t / 0.9, 0, 1);
      if (Lc.t > 0.55 && !Lc.warped) {
        Lc.warped = true;
        this.app.ui.warp();
        this.app.sfx.play('warp');
      }
      if (Lc.t > 1.0 && !Lc.done) {
        Lc.done = true;
        setTimeout(Lc.cb, 0);
      }
    }
    // under the finger the map keeps up with it (a slow follow there felt like lag on a phone: a
    // quick swipe had barely moved the view when the finger lifted); a glide to a world stays soft
    const k = Lc ? 5 : this.pointers.size ? 24 : 3.2;
    this.focus.x = damp(this.focus.x, this.focusTarget.x, k, dt);
    this.focus.z = damp(this.focus.z, this.focusTarget.z, k, dt);
    this.h = damp(this.h, this.hTarget, k, dt);
    const cam = this.camera;
    const ground = Math.cos(pitch) * this.h;
    cam.position.set(this.focus.x + Math.sin(this.yaw) * ground, Math.sin(pitch) * this.h, this.focus.z + Math.cos(this.yaw) * ground);
    cam.lookAt(this.focus.x, 0, this.focus.z);
    this.updateLabels();
  }

  // the camera pad: hold to keep turning or tilting (a tap still moves the view a little)
  camHold(y, p) {
    this.spin.y = y;
    this.spin.p = p;
    this.yawT += y * 0.12;
    this.tiltT = clamp(this.tiltT + p * 0.08, -0.5, 0.45);
  }
  camRelease() {
    this.spin.y = this.spin.p = 0;
  }
  // face north again, at the usual tilt
  camReset() {
    this.yawT = Math.round(this.yaw / TAU) * TAU;
    this.tiltT = 0;
  }
  gyro(dYaw, dPitch) {
    this.yawT += dYaw;
    this.tiltT = clamp(this.tiltT + dPitch, -0.5, 0.45);
  }

  // the crystals turn and bob, the rings breathe, and each site takes the colour of how far it
  // is won (written only when that changes)
  updatePins(dt, t) {
    const P = this.pinMesh;
    if (!P) return;
    P.beamMat.uniforms.uTime.value = t;
    const T = this._pinTmp || (this._pinTmp = { m: new THREE.Matrix4(), q: new THREE.Quaternion(), v: new THREE.Vector3(), s: new THREE.Vector3(), c: new THREE.Color(), up: new THREE.Vector3(0, 1, 0), one: new THREE.Vector3(1, 1, 1), id: new THREE.Quaternion() });
    let recolor = false;
    this.pins.forEach((p, i) => {
      const M = MISSIONS[p.mid];
      const open = !M.requires || (this.app.save.stars[M.requires] || 0) > 0;
      const cleared = (this.app.save.stars[p.mid] || 0) > 0;
      const key = cleared ? 2 : open ? 1 : 0;
      if (p.key !== key) {
        p.key = key;
        recolor = true;
        const col = key === 2 ? 0xffd27a : key === 1 ? 0x6fe7ff : 0x6a7088;
        P.gems.setColorAt(i, T.c.set(col).multiplyScalar(open ? 2.6 : 0.9));
        P.beams.setColorAt(i, T.c.set(col).multiplyScalar(1.4));
        P.rings.setColorAt(i, T.c.set(col).multiplyScalar(open ? 1.5 : 0.5));
      }
      p.spin = (p.spin || 0) + dt * (this.app.selMission === p.mid ? 3 : 1);
      P.gems.setMatrixAt(i, T.m.compose(T.v.set(p.p.x, 30 + Math.sin(t * 2 + p.p.x) * 1.5, p.p.z), T.q.setFromAxisAngle(T.up, p.spin), T.one));
      const k = 1 + 0.14 * Math.sin(t * 2.2 + p.p.x * 0.1);
      P.rings.setMatrixAt(i, T.m.compose(T.v.set(p.p.x, p.ground + 0.6, p.p.z), T.id, T.s.set(k, 1, k)));
    });
    P.gems.instanceMatrix.needsUpdate = true;
    P.rings.instanceMatrix.needsUpdate = true;
    if (recolor) for (const im of [P.beams, P.rings, P.gems]) im.instanceColor.needsUpdate = true;
  }

  // (a label's style is written only when it changes: a phone lays the page out again for every
  // write, sixty times a second)
  updateLabels() {
    const v = new THREE.Vector3();
    const far = this.h > 200;
    for (const L of this.lands) {
      v.set(L.c.x, (L.w.vortex ? 4 : L.R * 0.3) + 6, L.c.z).project(this.camera);
      const vis = this.active && v.z < 1 && Math.abs(v.x) < 1.1 && Math.abs(v.y) < 1.1;
      // (read back from the element: other views hide every label too)
      const el = L.label;
      if ((el.style.display !== 'none') !== vis) el.style.display = vis ? 'block' : 'none';
      if (vis) {
        const tr = `translate(${((v.x * 0.5 + 0.5) * this.vw).toFixed(1)}px, ${((-v.y * 0.5 + 0.5) * this.vh).toFixed(1)}px) translate(-50%, -100%)`;
        if (tr !== el._tr) {
          el.style.transform = tr;
          el._tr = tr;
        }
        const sel = this.sel === L.w.id;
        if (sel !== el._sel) el.classList.toggle('sel', (el._sel = sel));
        if (far !== el._far) el.classList.toggle('small', (el._far = far));
      }
    }
  }

  // Passed on to the next map (overworld.js makeInner), when the worlds it shows are the same: its names come off
  // this map's labels, then go on the new one's, everything else as it was (Dec 2026: coming back from a battle into
  // the dome on a new map built all of it at once)
  detach() {
    this.leave();
    for (const el of this.labels) el.remove();
  }

  adopt(ow) {
    this.ow = ow;
    this.active = false;
    this.launching = null;
    this.sel = null;
    this.pointers.clear();
    this.spin.y = this.spin.p = 0;
    for (const L of this.lands) {
      L.label.style.display = 'none';
      L.label.querySelector('small').textContent = ow.subLabel(L.w);
      ow.labels.appendChild(L.label);
    }
  }

  // (every map now makes one ahead, so all of it is freed with the map, half built or not; its own
  // shaders are kept, as disposeTree keeps them, for the next map's)
  dispose() {
    this.steps = null;
    for (const el of this.labels) el.remove();
    if (this.shoreRT) this.shoreRT.dispose();
    if (this._bakeTmp) for (const x of this._bakeTmp) x.dispose();
    disposeTree(this.scene);
  }
}
