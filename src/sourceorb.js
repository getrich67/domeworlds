// The Source, as seen from beyond the universe: the light every universe comes from, drawn in
// code. A living core of white-gold fire with every universe's colours shimmering at its rim;
// rings of light turning on every axis round it; rays streaming out in all directions; and motes
// of light (souls) spiralling home into it. Built in 3D, so it is beautiful from every side.
import * as THREE from 'three';
import { glow, TAU, rand } from './util.js';

export function makeSourceOrb(NOISE_GLSL, glowTex) {
  const g = new THREE.Group();
  const mats = [];
  const shader = (o) => {
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending, ...o });
    m.uniforms.uTime = { value: 0 };
    m.uniforms.uA = { value: 0 };
    mats.push(m);
    return m;
  };

  // ---- the core: churning white-gold fire, an iridescent rim
  const core = new THREE.Mesh(new THREE.SphereGeometry(16, 64, 48), shader({
    uniforms: { uBeat: { value: 0 } },
    vertexShader: 'varying vec3 vP; varying vec3 vN; varying vec3 vV; void main(){ vP = position; vec4 wp = modelMatrix * vec4(position, 1.0); vN = normalize(mat3(modelMatrix) * normal); vV = normalize(cameraPosition - wp.xyz); gl_Position = projectionMatrix * viewMatrix * wp; }',
    fragmentShader: `uniform float uTime; uniform float uA; uniform float uBeat; varying vec3 vP; varying vec3 vN; varying vec3 vV; ${NOISE_GLSL}
      void main(){
        vec3 p = normalize(vP);
        float n = fb(p * 2.4 + vec3(0.0, uTime * 0.22, uTime * 0.13));
        float n2 = fb(p * 6.5 - vec3(uTime * 0.35, 0.0, uTime * 0.18));
        float f = pow(clamp(1.0 - dot(normalize(vN), normalize(vV)), 0.0, 1.0), 1.8);
        vec3 gold = vec3(1.0, 0.82, 0.52), pearl = vec3(1.0, 0.97, 0.93);
        vec3 c = mix(gold, pearl, smoothstep(0.32, 0.72, n)) * (1.2 + n2 * 0.9 + uBeat * 0.6);
        vec3 iri = 0.55 + 0.45 * cos(6.2831 * (f * 1.1 + n * 0.6 + vec3(0.0, 0.33, 0.67)) + uTime * 0.4);
        c = mix(c, iri * 1.8, f * 0.75);
        gl_FragColor = vec4(c * 0.85 * uA, 1.0);
      }`,
  }));
  core.material.blending = THREE.NormalBlending;
  core.material.transparent = false;
  core.material.depthWrite = true;
  g.add(core);

  // ---- an iridescent veil round it: only its rim shows
  const veil = new THREE.Mesh(new THREE.SphereGeometry(30, 48, 32), shader({
    side: THREE.DoubleSide,
    vertexShader: 'varying vec3 vN; varying vec3 vV; varying vec3 vP; void main(){ vP = position; vec4 wp = modelMatrix * vec4(position, 1.0); vN = normalize(mat3(modelMatrix) * normal); vV = normalize(cameraPosition - wp.xyz); gl_Position = projectionMatrix * viewMatrix * wp; }',
    fragmentShader: `uniform float uTime; uniform float uA; varying vec3 vN; varying vec3 vV; varying vec3 vP; ${NOISE_GLSL}
      void main(){
        float f = pow(clamp(1.0 - abs(dot(normalize(vN), normalize(vV))), 0.0, 1.0), 3.0);
        float n = fb(normalize(vP) * 3.0 + uTime * 0.1);
        vec3 iri = 0.55 + 0.45 * cos(6.2831 * (f + n * 0.8 + vec3(0.0, 0.33, 0.67)) - uTime * 0.25);
        gl_FragColor = vec4(iri * f * 0.9 * uA, 1.0);
      }`,
  }));
  g.add(veil);

  // ---- rings of light turning on every axis: an armillary of the Source
  const ringMat = (col, speed, phase) => shader({
    uniforms: { uC: { value: new THREE.Color(col) }, uS: { value: speed }, uP: { value: phase } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform float uTime; uniform float uA; uniform vec3 uC; uniform float uS; uniform float uP; varying vec2 vUv;
      void main(){
        // sparks of light run round each ring
        float run = pow(0.5 + 0.5 * sin(vUv.x * 6.2831 * 3.0 - uTime * uS + uP), 14.0);
        gl_FragColor = vec4(uC * (0.4 + run * 2.2) * uA, 1.0);
      }`,
  });
  const rings = [];
  const ringSpec = [
    [24, 0.55, 0xfff0d0, 1.6], [24, 0.55, 0xffd8a0, -1.3], [24, 0.55, 0xf0e4ff, 1.1],
    [38, 0.75, 0xc9b8ff, 0.9], [38, 0.75, 0x9fe9ff, -0.8], [38, 0.75, 0xffc8e8, 0.7],
    [54, 0.95, 0xfff0d0, 0.5], [54, 0.95, 0xb8a6ff, -0.45],
  ];
  ringSpec.forEach(([R, t, col, sp], i) => {
    const holder = new THREE.Group();
    holder.rotation.set(rand(0, TAU), rand(0, TAU), rand(0, TAU));
    const ring = new THREE.Mesh(new THREE.TorusGeometry(R, t, 8, 220), ringMat(col, 2 + Math.abs(sp) * 2, i * 1.7));
    holder.add(ring);
    g.add(holder);
    rings.push({ holder, ring, sp, ax: new THREE.Vector3(rand(-1, 1), rand(-1, 1), rand(-1, 1)).normalize() });
  });

  // ---- rays: long tapering beams in every direction (two crossed blades, so they show from any side)
  const rayGeo = (() => {
    const L = 1, w = 1;
    const pos = [], uv = [];
    for (const rot of [0, Math.PI / 2]) {
      const cs = Math.cos(rot), sn = Math.sin(rot);
      const v = (x, y) => [x * cs, y, x * sn];
      const a = v(-w, 0), b = v(w, 0), c = v(-w * 0.08, L), d = v(w * 0.08, L);
      pos.push(...a, ...b, ...d, ...a, ...d, ...c);
      uv.push(0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    return geo;
  })();
  const rayMat = shader({
    side: THREE.DoubleSide,
    uniforms: {},
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform float uTime; uniform float uA; varying vec2 vUv;
      void main(){
        // (kept at zero or above: with anti-aliasing a sample just past the blade's edge has a uv a
        // hair outside 0..1, and a power of a negative number is no number: it drew black rays)
        float across = max(0.0, 1.0 - abs(vUv.x - 0.5) * 2.0);
        float a = pow(across, 2.2) * pow(clamp(1.0 - vUv.y, 0.0, 1.0), 1.6) * (0.75 + 0.25 * sin(vUv.y * 22.0 - uTime * 3.0));
        gl_FragColor = vec4(vec3(1.0, 0.93, 0.8) * a * 0.38 * uA, 1.0);
      }`,
  });
  const rays = new THREE.Group();
  for (let i = 0; i < 30; i++) {
    const m = new THREE.Mesh(rayGeo, rayMat);
    const dir = new THREE.Vector3().randomDirection();
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
    const L = rand(110, 280), w = rand(4, 9);
    m.scale.set(w, L, w);
    m.position.copy(dir).multiplyScalar(10);
    rays.add(m);
  }
  g.add(rays);

  // ---- souls coming home: motes of light spiralling in toward the core
  const N = 1400;
  const seeds = new Float32Array(N * 4);
  for (let i = 0; i < N; i++) seeds.set([rand(0, TAU), Math.acos(rand(-1, 1)), rand(0, 1), rand(0.03, 0.09)], i * 4);
  const pg = new THREE.BufferGeometry();
  pg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3));
  pg.setAttribute('seed', new THREE.BufferAttribute(seeds, 4));
  const pm = shader({
    uniforms: {},
    vertexShader: `attribute vec4 seed; uniform float uTime; varying float vA; varying vec3 vC;
      void main(){
        float k = fract(seed.z + uTime * seed.w);          // 0 far out .. 1 home
        float r = mix(170.0, 17.0, k * k);
        float th = seed.x + k * 7.0, ph = seed.y + sin(k * 3.0 + seed.x) * 0.3;
        vec3 p = vec3(sin(ph) * cos(th), cos(ph), sin(ph) * sin(th)) * r;
        vA = smoothstep(0.0, 0.15, k) * (1.0 - smoothstep(0.9, 1.0, k));
        vC = mix(vec3(0.75, 0.85, 1.0), vec3(1.0, 0.92, 0.75), k);
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_PointSize = clamp(5.0 * (300.0 / -mv.z), 1.5, 9.0);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: 'uniform float uA; varying float vA; varying vec3 vC; void main(){ float d = length(gl_PointCoord - 0.5); gl_FragColor = vec4(vC * smoothstep(0.5, 0.0, d) * vA * uA * 1.4, 1.0); }',
  });
  const motes = new THREE.Points(pg, pm);
  motes.frustumCulled = false;
  g.add(motes);

  // ---- a soft inner bloom right round the core
  const bloom = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: glow(0xfff2d8, 1.6), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  bloom.scale.setScalar(80);
  g.add(bloom);

  const update = (dt, t, u, beat) => {
    for (const m of mats) {
      m.uniforms.uTime.value = t;
      m.uniforms.uA.value = u;
    }
    core.material.uniforms.uBeat.value = beat;
    core.scale.setScalar(1 + beat * 0.06);
    bloom.material.opacity = u * (0.16 + beat * 0.14);
    for (const R of rings) R.holder.rotateOnAxis(R.ax, dt * R.sp * 0.25);
    rays.rotation.y += dt * 0.02;
    rays.rotation.x += dt * 0.007;
    veil.rotation.y -= dt * 0.03;
  };
  return { g, update };
}
