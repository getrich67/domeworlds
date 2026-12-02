// Inside a world's star (worldmap.js: enterStar): a space of the star's own light, clouds of it all
// round, and its three trials hanging in it as crystals joined by threads of light. A won trial shines
// and turns; the next one open pulses; one still closed is a dim grey stone. Built from primitives.
import * as THREE from 'three';
import { glow, softDot, TAU } from './util.js';

// where the camera sits inside (from the star's centre) and where each trial hangs
export const INSIDE_CAM = new THREE.Vector3(0, 3, 36);
const SPOTS = [new THREE.Vector3(-13, -3, 0), new THREE.Vector3(0, 5, -6), new THREE.Vector3(13, -3, 0)];

export function buildStarInside(pos, colHex) {
  const col = new THREE.Color(colHex);
  const g = new THREE.Group();
  g.position.copy(pos);
  // the clouds of the star's light, all round (drawn from inside)
  const uni = { uTime: { value: 0 }, uC: { value: col } };
  const neb = new THREE.Mesh(new THREE.SphereGeometry(90, 40, 24), new THREE.ShaderMaterial({
    side: THREE.BackSide, fog: false, uniforms: uni, // (it writes depth: the world outside stays hidden)
    vertexShader: 'varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform float uTime; uniform vec3 uC; varying vec3 vD;
      float h(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
      float n3(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(mix(h(i), h(i + vec3(1,0,0)), f.x), mix(h(i + vec3(0,1,0)), h(i + vec3(1,1,0)), f.x), f.y),
                   mix(mix(h(i + vec3(0,0,1)), h(i + vec3(1,0,1)), f.x), mix(h(i + vec3(0,1,1)), h(i + vec3(1,1,1)), f.x), f.y), f.z); }
      float fbm(vec3 p){ float v = 0.0, a = 0.5; for (int i = 0; i < 5; i++){ v += a * n3(p); p *= 2.02; a *= 0.5; } return v; }
      void main(){
        vec3 d = vD * 3.0;
        float c = fbm(d + vec3(uTime * 0.02, -uTime * 0.015, 0.0));
        float w = fbm(d * 2.3 - vec3(0.0, uTime * 0.03, 0.0));
        vec3 deep = vec3(0.01, 0.015, 0.05);
        vec3 k = deep + uC * pow(c, 3.0) * 0.5 + uC * pow(w, 5.0) * 0.35;
        float s = step(0.997, h(floor(vD * 400.0))) * 0.7;
        gl_FragColor = vec4(k + s, 1.0);
      }`,
  }));
  g.add(neb);
  // the star's heart far behind the trials
  const heart = new THREE.Sprite(new THREE.SpriteMaterial({ map: softDot(), color: col.clone().multiplyScalar(0.6), transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  heart.scale.setScalar(70);
  heart.position.set(0, 4, -40);
  g.add(heart);
  // the trials
  const nodes = SPOTS.map((p) => {
    const n = new THREE.Group();
    n.position.copy(p);
    const mat = new THREE.MeshBasicMaterial({ color: col.clone(), fog: false });
    const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(2.2, 0).scale(1, 1.6, 1), mat);
    const ringMat = new THREE.MeshBasicMaterial({ color: col.clone(), transparent: true, opacity: 0.6, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
    const ring = new THREE.Mesh(new THREE.TorusGeometry(4.2, 0.1, 6, 64), ringMat);
    ring.rotation.x = Math.PI / 2 + 0.3;
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: softDot(), color: col.clone(), transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
    halo.scale.setScalar(16);
    n.add(halo, ring, crystal);
    g.add(n);
    return { n, crystal, ring, halo, mat, ringMat, p };
  });
  // threads of light from one trial to the next
  const threadMat = new THREE.LineBasicMaterial({ color: col.clone(), transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
  const pts = [];
  for (let i = 0; i < SPOTS.length - 1; i++) {
    const a = SPOTS[i], b = SPOTS[i + 1];
    for (let k = 0; k <= 24; k++) {
      const t = k / 24, sag = Math.sin(t * Math.PI) * 2.5;
      pts.push(new THREE.Vector3().lerpVectors(a, b, t).add(new THREE.Vector3(0, -sag, 0)));
      if (k > 0 && k < 24) pts.push(pts[pts.length - 1].clone());
    }
  }
  g.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts), threadMat));
  const dim = new THREE.Color(0x7484a8), white = new THREE.Color(0xffffff);
  return {
    g, nodes,
    // states: 'won' | 'open' | 'locked' for each trial; sel: the trial chosen on the card
    update(t, states, sel) {
      uni.uTime.value = t;
      heart.material.opacity = 0.3 + Math.sin(t * 0.8) * 0.06;
      nodes.forEach((N, i) => {
        const st = states[i], on = st !== 'locked', pulse = 0.5 + 0.5 * Math.sin(t * 3 + i);
        N.crystal.rotation.y = t * (st === 'won' ? 0.9 : 0.3);
        N.n.position.y = N.p.y + Math.sin(t * 0.9 + i * 2) * 0.6;
        N.mat.color.copy(on ? col : dim).multiplyScalar(st === 'won' ? 2.4 : st === 'open' ? 1.2 + pulse * 1.2 : 0.6);
        if (i === sel) N.mat.color.lerp(white, 0.25);
        N.ringMat.opacity = st === 'locked' ? 0.12 : st === 'won' ? 0.7 : 0.35 + pulse * 0.4;
        N.ring.rotation.z = t * (0.3 + i * 0.1);
        N.halo.material.opacity = st === 'locked' ? 0.08 : st === 'won' ? 0.55 : 0.3 + pulse * 0.3;
        N.halo.scale.setScalar((i === sel ? 20 : 16) * (st === 'open' ? 1 + pulse * 0.15 : 1));
      });
    },
    // the world positions of the trials (for the labels and the finger)
    spot(i) {
      return nodes[i].n.getWorldPosition(new THREE.Vector3());
    },
  };
}
