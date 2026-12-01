// Inside the dome: the world opens up into a vast map, far larger than the globe looks from
// outside. Every world becomes a whole land on one great sea, sealed worlds sit under their own
// shield domes, uncharted isles fill the spaces between, and the dome's glass arches overhead.
// Drag to pan, wheel or pinch to zoom; zoom far out and you fly back out to the globe.
import * as THREE from 'three';
import { WORLDS, MISSIONS } from './data.js';
import { TAU, clamp, damp, lerp, glow, fbm, wheelFactor } from './util.js';
import { part, mergeParts } from './util.js';
import { makeLightShip } from './ships.js';
import { makeLightPath } from './lightpath.js';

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
  const P = [], N = [], C = [];
  for (const g0 of geos) {
    const g = g0.index ? g0.toNonIndexed() : g0;
    P.push(...g.attributes.position.array);
    N.push(...g.attributes.normal.array);
    C.push(...g.attributes.color.array);
    g.dispose();
    g0.dispose();
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  out.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  out.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  out.computeBoundingSphere();
  return out;
}
const smooth = (a, b, x) => {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};

export class InnerMap {
  constructor(ow, deps) {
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
    this.build();
  }

  // ------------------------------------------------------------ building the inside
  build() {
    const sc = this.scene, { NOISE_GLSL } = this.deps;
    sc.add(new THREE.HemisphereLight(0xdcecff, 0x2c3e4c, 1.05));
    const sun = new THREE.DirectionalLight(0xfff1d6, 2.1);
    sun.position.set(-120, 300, 160);
    sc.add(sun);

    // the dome from inside: haze at the horizon, the glass grid overhead, stars beyond it
    this.skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false,
      uniforms: { uTime: { value: 0 } },
      vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: `uniform float uTime; varying vec3 vP; ${NOISE_GLSL}
        void main(){
          vec3 p = normalize(vP * vec3(1.0, 1.0 / 0.62, 1.0));
          float el = clamp(p.y, 0.0, 1.0);
          vec3 c = mix(vec3(0.62, 0.78, 0.88), vec3(0.05, 0.1, 0.24), pow(el, 0.55));
          float lon = atan(p.z, p.x), lat = asin(el);
          float g = smoothstep(0.996, 1.0, abs(cos(lon * 16.0))) + smoothstep(0.995, 1.0, abs(cos(lat * 9.0)));
          c += vec3(0.6, 0.85, 1.0) * g * 0.12 * smoothstep(0.05, 0.4, el);
          float s = step(0.9982, h3(floor(p * 420.0))) * smoothstep(0.35, 0.8, el);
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

    // the great sea
    this.seaMat = new THREE.ShaderMaterial({
      uniforms: { uTime: { value: 0 }, uLands: { value: Array.from({ length: 16 }, () => new THREE.Vector4(0, 0, 1, 0)) } },
      fog: false,
      vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: `uniform float uTime; uniform vec4 uLands[16]; varying vec3 vP; ${NOISE_GLSL}
        void main(){
          float r = length(vP.xz) / ${INNER_R.toFixed(1)};
          float sh = 0.0;
          for (int i = 0; i < 16; i++) {
            if (uLands[i].w < 0.5) continue;
            float d = length(vP.xz - uLands[i].xy) / uLands[i].z;
            sh = max(sh, 1.0 - smoothstep(0.78, 1.28 + fb(vec3(vP.xz * 0.05, 3.0)) * 0.25, d));
          }
          float c1 = fb(vec3(vP.xz * 0.02, uTime * 0.06));
          float caust = pow(max(0.0, 1.0 - abs(c1 - 0.5) * 2.0), 6.0);
          vec3 c = mix(vec3(0.04, 0.2, 0.36), vec3(0.02, 0.09, 0.2), r);
          c += vec3(0.2, 0.55, 0.8) * caust * 0.14;
          c = mix(c, vec3(0.12, 0.55, 0.62), sh * 0.75);
          c = mix(c, vec3(0.62, 0.78, 0.88), smoothstep(0.55, 1.0, r) * 0.45);
          c += vec3(0.3, 0.8, 1.0) * smoothstep(0.985, 1.0, r) * 0.6;
          gl_FragColor = vec4(c, 1.0);
        }`,
    });
    sc.add(new THREE.Mesh(new THREE.CircleGeometry(INNER_R, 160).rotateX(-Math.PI / 2), this.seaMat));
    const rim = new THREE.Mesh(new THREE.TorusGeometry(INNER_R, 1.4, 8, 240), new THREE.MeshBasicMaterial({ color: glow(0x6fe7ff, 2.2), fog: false }));
    rim.rotation.x = Math.PI / 2;
    sc.add(rim);

    for (const w of WORLDS) if (!w.under && !w.onEarth) this.lands.push(this.makeLand(w));
    this.lands.filter((L) => !L.w.vortex).slice(0, 16).forEach((L, i) => this.seaMat.uniforms.uLands.value[i].set(L.c.x, L.c.z, L.R, 1));
    this.buildIsles();
    this.buildRoutes();

    // the player's light-ship, big enough to see at this scale
    const L = makeLightShip();
    L.ship.scale.setScalar(9);
    sc.add(L.ship);
    this.ship = L.ship;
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
        y = 0.3 + (hgt - 0.32) * 8;
        c.copy(pal[1]);
      } else {
        const k = clamp((hgt - 0.4) / 0.9, 0, 1);
        y = 1 + k * R * 0.14;
        c.copy(k < 0.5 ? pal[2] : k < 0.78 ? pal[3] : pal[4]);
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
        for (const g of parts) sc.add(new THREE.Mesh(g, mat));
      } else sc.add(new THREE.Mesh(this.terrain(R, c.x, c.z, pal, seed), mat));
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
    // mission sites on open worlds: tall pillars of light
    land.pins = [];
    if (w.sites && w.open) {
      for (const mid of w.missions) {
        const [px, pz] = w.sites[mid];
        const p = new THREE.Vector3(c.x + px * LAND, 0, c.z + pz * LAND);
        const beamMat = new THREE.MeshBasicMaterial({ color: glow(0x6fe7ff, 1.4), transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false });
        const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 1.4, 40, 12, 1, true), beamMat);
        beam.position.set(p.x, 20, p.z);
        sc.add(beam);
        const gemMat = new THREE.MeshBasicMaterial({ color: glow(0x6fe7ff, 2.6) });
        const gem = new THREE.Mesh(new THREE.OctahedronGeometry(2.2, 0), gemMat);
        gem.scale.y = 1.7;
        gem.position.set(p.x, 30, p.z);
        sc.add(gem);
        land.pins.push({ mid, p, gem, gemMat, beamMat });
      }
    }
    // a big name label
    const el = document.createElement('div');
    el.className = 'wlabel inner' + (w.open ? ' open' : '') + (w.next ? ' next' : '');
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
    if (w.id === 'earth' || w.id === 'venus') {
      for (let i = 0; i < 9; i++) parts.push(part(new THREE.IcosahedronGeometry(R * 0.05, 1), 0xffffff, at(i * 0.7, R * (0.2 + (i % 3) * 0.2), R * 0.22 + (i % 2) * 3), [0, 0, 0], [1.6, 0.6, 1]));
    }
    if (w.id === 'draco') for (let i = 0; i < 16; i++) parts.push(part(new THREE.ConeGeometry(R * 0.025, tall * (0.8 + (i % 3) * 0.4), 5), 0x24502a, at(i * 2.39, R * (0.1 + (i % 5) * 0.14), tall * 0.6 + 2)));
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
  buildIsles() {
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
    }
    // one mesh for all of them (they keep their own vertex colours)
    const merged = mergeColored(geos);
    this.scene.add(new THREE.Mesh(merged, new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.95 })));
    // a veil of mist over them: not yet charted
    const veil = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 16, 8, 0, TAU, 0, Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xbcd6ea, transparent: true, opacity: 0.12, depthWrite: false }), this.isles.length);
    const m4 = new THREE.Matrix4();
    this.isles.forEach((I, i) => veil.setMatrixAt(i, m4.compose(new THREE.Vector3(I.x, 0, I.z), new THREE.Quaternion(), new THREE.Vector3(I.r * 1.15, I.r * 0.35, I.r * 1.15))));
    this.scene.add(veil);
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
  buildRoutes() {
    this.routes = [];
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
      const path = makeLightPath(curve, {
        color: open ? 0x6fe7ff : 0x9a7bff, alpha: open ? 1 : 0.55, width: 0.55, halo: 3.4,
        comets: open ? 3 : 1, spark: 4.2, speed: 22, anchorR: 3.4, segments: 120, pulse: 26,
      });
      this.scene.add(path.group);
      this.routes.push(path);
    }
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
    // zoom far enough out and you leave the dome
    if (this.hTarget > H_MAX * 1.08) {
      this.hTarget = H_MAX;
      this.ow.exitDome();
      return;
    }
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
    }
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
    for (const r of this.routes) r.update(t);
    if (this.swirl) this.swirl.uniforms.uTime.value = t * 0.6;
    for (const L of this.lands) {
      if (L.shield) L.shield.uniforms.uTime.value = t;
      for (const p of L.pins) {
        const M = MISSIONS[p.mid];
        const open = !M.requires || (this.app.save.stars[M.requires] || 0) > 0;
        const cleared = (this.app.save.stars[p.mid] || 0) > 0;
        const col = cleared ? 0xffd27a : open ? 0x6fe7ff : 0x6a7088;
        p.gemMat.color.set(col).multiplyScalar(open ? 2.6 : 0.9);
        p.beamMat.color.set(col).multiplyScalar(1.4);
        p.gem.rotation.y += dt * (this.app.selMission === p.mid ? 3 : 1);
        p.gem.position.y = 30 + Math.sin(t * 2 + p.p.x) * 1.5;
      }
    }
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
    const k = Lc ? 5 : 3.2;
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

  updateLabels() {
    const v = new THREE.Vector3();
    const far = this.h > 200;
    for (const L of this.lands) {
      v.set(L.c.x, (L.w.vortex ? 4 : L.R * 0.3) + 6, L.c.z).project(this.camera);
      const vis = this.active && v.z < 1 && Math.abs(v.x) < 1.1 && Math.abs(v.y) < 1.1;
      L.label.style.display = vis ? 'block' : 'none';
      if (vis) {
        L.label.style.transform = `translate(${(v.x * 0.5 + 0.5) * this.vw}px, ${(-v.y * 0.5 + 0.5) * this.vh}px) translate(-50%, -100%)`;
        L.label.classList.toggle('sel', this.sel === L.w.id);
        L.label.classList.toggle('small', far);
      }
    }
  }

  dispose() {
    for (const el of this.labels) el.remove();
  }
}
