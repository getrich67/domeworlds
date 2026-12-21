// Light bridges: the connectors between places on the maps, drawn as living light.
// A bright core with pulses running along it, a soft halo round it (brightest where it faces
// you, so it reads as a beam rather than a pipe), sparks that travel it both ways with trails,
// and a ring of light where it touches down at each end.
import * as THREE from 'three';
import { softDot, glow } from './util.js';

const VERT_UV = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';
const VERT_HALO = `varying vec2 vUv; varying vec3 vN; varying vec3 vV;
  void main(){ vUv = uv; vec4 wp = modelMatrix * vec4(position, 1.0); vN = normalize(mat3(modelMatrix) * normal); vV = normalize(cameraPosition - wp.xyz); gl_Position = projectionMatrix * viewMatrix * wp; }`;

// Many light paths drawn together, looking exactly as makeLightPath draws each one: every core in
// one mesh, every halo in one, the sparks in one set of points per spark size, every touch-down
// ring in one mesh and every touch-down glow in one set of points (a route's colour, alpha, length
// and pulse travel as vertex attributes). The main map has fourteen routes: 98 draw calls become 5,
// and a phone's processor spends most of its frame on draw calls there.
// items: [{ curve, o }] with the same o as makeLightPath (core and halo on, anchors on).
// a path as the batch keeps it, its two tubes, and the values every vertex of its tubes carries
function pathRec(curve, o) {
  return { curve, o, col: new THREE.Color(o.color ?? 0x6fe7ff), a: o.alpha ?? 1, w: o.width ?? 0.5, seg: o.segments ?? 96, L: curve.getLength(), gap: o.pulse ?? 18 };
}
const coreTube = (R) => (R.o.core === false ? null : new THREE.TubeGeometry(R.curve, R.seg, R.w, 8, false));
const haloTube = (R) => ((R.o.halo ?? 3.2) > 0 ? new THREE.TubeGeometry(R.curve, Math.max(24, R.seg >> 1), R.w * (R.o.halo ?? 3.2), 12, false) : null);
const perPath = (R) => ({ aC: [R.col.r, R.col.g, R.col.b], aA: R.a, aLen: R.L, aGap: R.gap });
// one path's piece of a joined geometry: every vertex told the values in add, unindexed
function tagged(geo, add) {
  if (!geo) return null;
  const n = geo.attributes.position.count;
  for (const [name, val] of Object.entries(add)) {
    const v = Array.isArray(val) ? val : [val], arr = new Float32Array(n * v.length);
    for (let k = 0; k < n; k++) arr.set(v, k * v.length);
    geo.setAttribute(name, new THREE.BufferAttribute(arr, v.length));
  }
  return geo.index ? geo.toNonIndexed() : geo;
}

// One path's two pieces made ahead and kept on its o, for makeLightPathBatch only to join (the
// dome's inside makes them a few paths at a time while the map is idle, innermap.js buildRoutes)
export function prepLightPath(curve, o) {
  const R = pathRec(curve, o);
  o._core = tagged(coreTube(R), perPath(R));
  o._halo = tagged(haloTube(R), perPath(R));
}

export function makeLightPathBatch(items) {
  const g = new THREE.Group();
  const routes = items.map(({ curve, o = {} }) => pathRec(curve, o));
  // one geometry from many, each vertex told its route's colour, alpha, length and pulse gap
  // (a piece made ahead, prepLightPath, is taken as it is)
  const merge = (make, extra, key) => {
    const parts = routes.map((R, i) => R.o[key] || tagged(make(R), extra(R, i))).filter(Boolean);
    for (const R of routes) if (R.o[key]) R.o[key] = null;
    const out = new THREE.BufferGeometry();
    for (const name of Object.keys(parts[0].attributes)) {
      const size = parts[0].attributes[name].itemSize, total = parts.reduce((s, p) => s + p.attributes[name].count, 0);
      const arr = new Float32Array(total * size);
      let off = 0;
      for (const p of parts) {
        arr.set(p.attributes[name].array, off);
        off += p.attributes[name].array.length;
      }
      out.setAttribute(name, new THREE.BufferAttribute(arr, size));
    }
    for (const p of parts) p.dispose();
    out.computeBoundingSphere();
    return out;
  };
  const per = perPath;
  const uTime = { value: 0 };
  const coreMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, uniforms: { uTime },
    vertexShader: `attribute vec3 aC; attribute float aA; attribute float aLen; attribute float aGap;
      varying vec2 vUv; varying vec3 vC; varying float vA; varying float vLen; varying float vGap;
      void main(){ vUv = uv; vC = aC; vA = aA; vLen = aLen; vGap = aGap; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `uniform float uTime; varying vec2 vUv; varying vec3 vC; varying float vA; varying float vLen; varying float vGap;
      void main(){
        float s = vUv.x * vLen;
        float pulse = pow(max(0.0, sin(s * 6.2832 / vGap - uTime * 2.6)), 6.0);
        float fine = 0.5 + 0.5 * sin(s * 2.4 - uTime * 8.0);
        float ends = smoothstep(0.0, 0.01, vUv.x) * (1.0 - smoothstep(0.99, 1.0, vUv.x));
        vec3 c = vC * (1.5 + pulse * 2.8) + vec3(pulse * 0.5);
        gl_FragColor = vec4(c, (0.5 + fine * 0.12 + pulse * 0.45) * ends * vA);
      }`,
  });
  const core = new THREE.Mesh(merge(coreTube, per, '_core'), coreMat);
  const haloMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, uniforms: { uTime },
    vertexShader: `attribute vec3 aC; attribute float aA; attribute float aLen;
      varying vec2 vUv; varying vec3 vN; varying vec3 vV; varying vec3 vC; varying float vA; varying float vLen;
      void main(){ vUv = uv; vC = aC; vA = aA; vLen = aLen; vec4 wp = modelMatrix * vec4(position, 1.0); vN = normalize(mat3(modelMatrix) * normal); vV = normalize(cameraPosition - wp.xyz); gl_Position = projectionMatrix * viewMatrix * wp; }`,
    fragmentShader: `uniform float uTime; varying vec2 vUv; varying vec3 vN; varying vec3 vV; varying vec3 vC; varying float vA; varying float vLen;
      void main(){
        float f = pow(abs(dot(normalize(vN), normalize(vV))), 2.6);
        float s = vUv.x * vLen;
        float shimmer = 0.8 + 0.2 * sin(s * 0.15 - uTime * 1.4);
        float ends = smoothstep(0.0, 0.02, vUv.x) * (1.0 - smoothstep(0.98, 1.0, vUv.x));
        gl_FragColor = vec4(vC * 1.3, f * 0.3 * shimmer * ends * vA);
      }`,
  });
  const halo = new THREE.Mesh(merge(haloTube, per, '_halo'), haloMat);
  g.add(halo, core);

  // the sparks: one set of points for each spark size, positions and colours written every frame
  const TR = 9, sets = new Map();
  for (const R of routes) {
    R.nC = R.o.comets ?? 3;
    if (!R.nC) continue;
    const size = R.o.spark ?? R.w * 5;
    if (!sets.has(size)) sets.set(size, { size, list: [], n: 0 });
    const S = sets.get(size);
    R.sparkAt = S.n;
    S.n += R.nC * TR;
    S.list.push(R);
    R.speed = R.o.speed ?? 14;
    R.trailLen = Math.min(R.L * 0.08, R.o.trail ?? size * 4);
  }
  for (const S of sets.values()) {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(S.n * 3), 3));
    geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(S.n * 3), 3));
    S.pts = new THREE.Points(geo, new THREE.PointsMaterial({ size: S.size, map: softDot(), vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true, fog: false }));
    S.pts.frustumCulled = false;
    g.add(S.pts);
  }

  // where each route touches down: its rings in one mesh (each pulsing round its own centre), its
  // glows in one set of points sized like the sprites they replace
  const ringParts = [], glowPts = [];
  for (const R of routes) {
    if (R.o.anchors === false) continue;
    const r = R.o.anchorR ?? R.w * 5;
    for (const u of [0, 1]) {
      const p = R.curve.getPointAt(u), ph = u * 1.7;
      ringParts.push({ R, r, p, ph });
      glowPts.push({ R, r, p, ph });
    }
  }
  const glowCol = (R, k) => new THREE.Color(glow(R.col, k));
  const ringGeo = (() => {
    const parts = ringParts.map(({ R, r, p, ph }) => {
      const geo = new THREE.RingGeometry(r * 0.72, r, 48).rotateX(-Math.PI / 2).translate(p.x, p.y, p.z).toNonIndexed();
      const n = geo.attributes.position.count, c = glowCol(R, 2);
      const fill = (v) => { const a = new Float32Array(n * v.length); for (let k = 0; k < n; k++) a.set(v, k * v.length); return new THREE.BufferAttribute(a, v.length); };
      geo.setAttribute('aCenter', fill([p.x, p.y, p.z]));
      geo.setAttribute('aCol', fill([c.r, c.g, c.b]));
      geo.setAttribute('aA', fill([R.a]));
      geo.setAttribute('aPh', fill([ph]));
      return geo;
    });
    const out = new THREE.BufferGeometry();
    for (const name of ['position', 'aCenter', 'aCol', 'aA', 'aPh']) {
      const size = parts[0].attributes[name].itemSize;
      const arr = new Float32Array(parts.reduce((s, q) => s + q.attributes[name].array.length, 0));
      let off = 0;
      for (const q of parts) { arr.set(q.attributes[name].array, off); off += q.attributes[name].array.length; }
      out.setAttribute(name, new THREE.BufferAttribute(arr, size));
    }
    for (const q of parts) q.dispose();
    out.computeBoundingSphere();
    return out;
  })();
  if (ringParts.length) {
    const rings = new THREE.Mesh(ringGeo, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false, uniforms: { uTime },
      vertexShader: `uniform float uTime; attribute vec3 aCenter; attribute vec3 aCol; attribute float aA; attribute float aPh; varying vec3 vC; varying float vO;
        void main(){
          float k = 0.5 + 0.5 * sin(uTime * 2.2 + aPh);
          vC = aCol; vO = (0.55 + 0.35 * (1.0 - k)) * aA;
          vec3 p = aCenter + (position - aCenter) * (1.0 + k * 0.18);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
        }`,
      fragmentShader: 'varying vec3 vC; varying float vO; void main(){ gl_FragColor = vec4(vC, vO); }',
    }));
    g.add(rings);
    const n = glowPts.length, pos = new Float32Array(n * 3), cols = new Float32Array(n * 3), aA = new Float32Array(n), aPh = new Float32Array(n), aSize = new Float32Array(n);
    glowPts.forEach(({ R, r, p, ph }, i) => {
      const c = glowCol(R, 1.4);
      pos.set([p.x, p.y, p.z], i * 3);
      cols.set([c.r, c.g, c.b], i * 3);
      aA[i] = R.a;
      aPh[i] = ph;
      aSize[i] = r * 3;
    });
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('aCol', new THREE.BufferAttribute(cols, 3));
    geo.setAttribute('aA', new THREE.BufferAttribute(aA, 1));
    geo.setAttribute('aPh', new THREE.BufferAttribute(aPh, 1));
    geo.setAttribute('aSize', new THREE.BufferAttribute(aSize, 1));
    geo.computeBoundingSphere();
    // (a sprite of world size s spans s * P[1][1] * H / 2 / depth pixels: the same here)
    const glows = new THREE.Points(geo, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
      uniforms: { uTime, uMap: { value: softDot() }, uH: { value: 800 } },
      vertexShader: `uniform float uTime; uniform float uH; attribute vec3 aCol; attribute float aA; attribute float aPh; attribute float aSize; varying vec3 vC; varying float vO;
        void main(){
          float k = 0.5 + 0.5 * sin(uTime * 2.2 + aPh);
          vC = aCol; vO = (0.45 + 0.3 * k) * aA;
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          gl_PointSize = aSize * projectionMatrix[1][1] * uH * 0.5 / max(0.001, -mv.z);
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: 'uniform sampler2D uMap; varying vec3 vC; varying float vO; void main(){ vec4 t = texture2D(uMap, gl_PointCoord); gl_FragColor = vec4(vC * t.rgb, t.a * vO); }',
    }));
    glows.frustumCulled = false;
    g.add(glows);
    g.userData.glows = glows;
  }

  const _p = new THREE.Vector3();
  return {
    group: g,
    // t: the time; h: the drawing buffer's height in pixels (for the glows' size)
    update(t, h) {
      uTime.value = t;
      if (g.userData.glows && h) g.userData.glows.material.uniforms.uH.value = h;
      for (const S of sets.values()) {
        const P = S.pts.geometry.attributes.position, C = S.pts.geometry.attributes.color;
        for (const R of S.list) {
          const { nC, L, speed, trailLen, col, a, curve } = R;
          for (let i = 0; i < nC; i++) {
            const back = i % 2 === 1;
            let u0 = ((t * speed) / L + i / nC + i * 0.13) % 1;
            if (back) u0 = 1 - u0;
            for (let k = 0; k < TR; k++) {
              const j = R.sparkAt + i * TR + k;
              const u = u0 - (back ? -1 : 1) * (k * trailLen) / (TR * L);
              if (u < 0 || u > 1) {
                C.setXYZ(j, 0, 0, 0);
                continue;
              }
              curve.getPointAt(u, _p);
              P.setXYZ(j, _p.x, _p.y, _p.z);
              const edge = Math.min(1, u * 12, (1 - u) * 12);
              const b = Math.pow(1 - k / TR, 1.6) * edge * a * (k === 0 ? 2.2 : 1.2);
              const hd = k === 0 ? 0.4 * edge * a : 0;
              C.setXYZ(j, col.r * b + hd, col.g * b + hd, col.b * b + hd);
            }
          }
        }
        P.needsUpdate = true;
        C.needsUpdate = true;
      }
    },
    dispose() {
      g.traverse((x) => {
        if (x.geometry) x.geometry.dispose();
        if (x.material) x.material.dispose();
      });
    },
  };
}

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
