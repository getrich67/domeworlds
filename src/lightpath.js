// Light bridges: the connectors between places on the maps, drawn as living light.
// A bright core with pulses running along it, a soft halo round it (brightest where it faces
// you, so it reads as a beam rather than a pipe), sparks that travel it both ways with trails,
// and a ring of light where it touches down at each end.
import * as THREE from 'three';
import { softDot, glow } from './util.js';

const VERT_UV = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';
const VERT_HALO = `varying vec2 vUv; varying vec3 vN; varying vec3 vV;
  void main(){ vUv = uv; vec4 wp = modelMatrix * vec4(position, 1.0); vN = normalize(mat3(modelMatrix) * normal); vV = normalize(cameraPosition - wp.xyz); gl_Position = projectionMatrix * viewMatrix * wp; }`;

// o: color, alpha, width, halo (× width; 0 = none), core (false = none), comets (sparks), spark (size),
//    speed (world units a second), anchors (false = none), anchorR, segments, pulse (world units between pulses)
export function makeLightPath(curve, o = {}) {
  const col = new THREE.Color(o.color ?? 0x6fe7ff), a = o.alpha ?? 1, w = o.width ?? 0.5, seg = o.segments ?? 96;
  const L = curve.getLength();
  const g = new THREE.Group();
  const mats = [];
  const uniforms = () => ({ uTime: { value: 0 }, uC: { value: col }, uA: { value: a }, uLen: { value: L }, uGap: { value: o.pulse ?? 18 } });
  if (o.core !== false) {
    const m = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, uniforms: uniforms(),
      vertexShader: VERT_UV,
      fragmentShader: `uniform float uTime; uniform vec3 uC; uniform float uA; uniform float uLen; uniform float uGap; varying vec2 vUv;
        void main(){
          float s = vUv.x * uLen;
          float pulse = pow(max(0.0, sin(s * 6.2832 / uGap - uTime * 2.6)), 6.0);
          float fine = 0.5 + 0.5 * sin(s * 2.4 - uTime * 8.0);
          float ends = smoothstep(0.0, 0.01, vUv.x) * (1.0 - smoothstep(0.99, 1.0, vUv.x));
          vec3 c = uC * (1.5 + pulse * 2.8) + vec3(pulse * 0.5);
          gl_FragColor = vec4(c, (0.5 + fine * 0.12 + pulse * 0.45) * ends * uA);
        }`,
    });
    mats.push(m);
    g.add(new THREE.Mesh(new THREE.TubeGeometry(curve, seg, w, 8, false), m));
  }
  if ((o.halo ?? 3.2) > 0) {
    const m = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, uniforms: uniforms(),
      vertexShader: VERT_HALO,
      fragmentShader: `uniform float uTime; uniform vec3 uC; uniform float uA; uniform float uLen; varying vec2 vUv; varying vec3 vN; varying vec3 vV;
        void main(){
          float f = pow(abs(dot(normalize(vN), normalize(vV))), 2.6);
          float s = vUv.x * uLen;
          float shimmer = 0.8 + 0.2 * sin(s * 0.15 - uTime * 1.4);
          float ends = smoothstep(0.0, 0.02, vUv.x) * (1.0 - smoothstep(0.98, 1.0, vUv.x));
          gl_FragColor = vec4(uC * 1.3, f * 0.3 * shimmer * ends * uA);
        }`,
    });
    mats.push(m);
    g.add(new THREE.Mesh(new THREE.TubeGeometry(curve, Math.max(24, seg >> 1), w * (o.halo ?? 3.2), 12, false), m));
  }
  // sparks: a bright head and a fading trail each, some going one way, some the other
  const nC = o.comets ?? 3, TR = 9;
  let sparks = null;
  if (nC > 0) {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(nC * TR * 3), 3));
    geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(nC * TR * 3), 3));
    sparks = new THREE.Points(geo, new THREE.PointsMaterial({ size: o.spark ?? w * 5, map: softDot(), vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true, fog: false }));
    sparks.frustumCulled = false;
    g.add(sparks);
  }
  // where it touches down: a ring of light and a soft glow
  const anchors = [];
  if (o.anchors !== false) {
    const r = o.anchorR ?? w * 5;
    for (const u of [0, 1]) {
      const p = curve.getPointAt(u);
      const ring = new THREE.Mesh(new THREE.RingGeometry(r * 0.72, r, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: glow(col, 2), transparent: true, opacity: 0.8 * a, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
      ring.position.copy(p);
      const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: softDot(), color: glow(col, 1.4), transparent: true, opacity: 0.7 * a, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
      halo.position.copy(p);
      halo.scale.setScalar(r * 3);
      g.add(ring, halo);
      anchors.push({ ring, halo, ph: u * 1.7 });
    }
  }
  const speed = o.speed ?? 14, trailLen = Math.min(L * 0.08, o.trail ?? (o.spark ?? w * 5) * 4);
  const _p = new THREE.Vector3();
  return {
    group: g,
    length: L,
    color: col,
    update(t) {
      for (const m of mats) m.uniforms.uTime.value = t;
      if (sparks) {
        const P = sparks.geometry.attributes.position, C = sparks.geometry.attributes.color;
        for (let i = 0; i < nC; i++) {
          const back = i % 2 === 1;
          let u0 = ((t * speed) / L + i / nC + i * 0.13) % 1;
          if (back) u0 = 1 - u0;
          for (let k = 0; k < TR; k++) {
            const j = i * TR + k;
            const u = u0 - (back ? -1 : 1) * (k * trailLen) / (TR * L);
            if (u < 0 || u > 1) {
              C.setXYZ(j, 0, 0, 0);
              continue;
            }
            curve.getPointAt(u, _p);
            P.setXYZ(j, _p.x, _p.y, _p.z);
            // fade in and out near the ends, brightest at the head
            const edge = Math.min(1, u * 12, (1 - u) * 12);
            const b = Math.pow(1 - k / TR, 1.6) * edge * a * (k === 0 ? 2.2 : 1.2);
            C.setXYZ(j, col.r * b + (k === 0 ? 0.4 * edge * a : 0), col.g * b + (k === 0 ? 0.4 * edge * a : 0), col.b * b + (k === 0 ? 0.4 * edge * a : 0));
          }
        }
        P.needsUpdate = true;
        C.needsUpdate = true;
      }
      for (const A of anchors) {
        const k = 0.5 + 0.5 * Math.sin(t * 2.2 + A.ph);
        A.ring.scale.setScalar(1 + k * 0.18);
        A.ring.material.opacity = (0.55 + 0.35 * (1 - k)) * a;
        A.halo.material.opacity = (0.45 + 0.3 * k) * a;
      }
    },
    dispose() {
      g.traverse((x) => {
        if (x.geometry && !x.isSprite) x.geometry.dispose();
        if (x.material) x.material.dispose();
      });
    },
  };
}
