// Crystals drawn in code: six-sided quartz points with sharp, slightly leaning tips, grown in
// clusters. The material is dark at the root and glows toward the tip, and its edges light up
// (a fresnel rim), so a crystal reads as cut stone holding light rather than a flat diamond.
import * as THREE from 'three';

function rng(seed) {
  let s = (Math.abs(Math.floor(seed * 9973)) % 2147483646) + 1;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

// one point: a hexagonal body that rises to a faceted tip; brightness (vertex colour) from root to tip
export function crystalPoint(len = 1, w = 0.2, seed = 1) {
  const r = rng(seed);
  const body = len * (0.58 + r() * 0.15);
  const pts = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(w * 0.8, 0),
    new THREE.Vector2(w, len * 0.07),
    new THREE.Vector2(w * (0.9 + r() * 0.12), body),
    new THREE.Vector2(0, len),
  ];
  const g = new THREE.LatheGeometry(pts, 6, r() * 1.05).toNonIndexed();
  const p = g.attributes.position, col = new Float32Array(p.count * 3);
  const lx = (r() - 0.5) * 0.28 * len, lz = (r() - 0.5) * 0.28 * len;
  for (let i = 0; i < p.count; i++) {
    const k = Math.max(0, p.getY(i)) / len;
    p.setX(i, p.getX(i) + lx * k * k);
    p.setZ(i, p.getZ(i) + lz * k * k);
    const v = 0.3 + 0.7 * Math.pow(k, 1.4);
    col[i * 3] = col[i * 3 + 1] = col[i * 3 + 2] = v;
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.deleteAttribute('uv');
  g.computeVertexNormals();
  return g;
}

function merge(geos) {
  const pos = [], nor = [], col = [];
  for (const g of geos) {
    pos.push(...g.attributes.position.array);
    nor.push(...g.attributes.normal.array);
    col.push(...g.attributes.color.array);
    g.dispose();
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  out.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  out.computeBoundingSphere();
  return out;
}

// a cluster: one tall point in the middle and smaller ones leaning out round it; base at y = 0
export function crystalCluster(seed = 1, n = 6, size = 1) {
  const r = rng(seed + 0.37), geos = [];
  for (let i = 0; i < n; i++) {
    const main = i === 0;
    const len = size * (main ? 1 : 0.3 + r() * 0.5), w = len * (0.15 + r() * 0.06);
    const g = crystalPoint(len, w, seed * 7 + i * 3.1);
    const az = r() * Math.PI * 2;
    g.rotateZ(main ? (r() - 0.5) * 0.2 : 0.3 + r() * 0.6);
    g.rotateY(az);
    if (!main) g.translate(Math.cos(az) * size * 0.06, 0, -Math.sin(az) * size * 0.06);
    geos.push(g);
  }
  return merge(geos);
}

// the material: works on plain meshes and instanced ones
export function crystalMaterial(color = 0xb08aff, glowK = 1) {
  const c = new THREE.Color(color);
  const mat = new THREE.MeshStandardMaterial({
    color: c, vertexColors: true, roughness: 0.16, metalness: 0.1, flatShading: true, side: THREE.DoubleSide,
    emissive: c.clone().multiplyScalar(0.32 * glowK),
  });
  const rim = c.clone().lerp(new THREE.Color(0xffffff), 0.55).multiplyScalar(1.5 * glowK);
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uRim = { value: rim };
    sh.fragmentShader = 'uniform vec3 uRim;\n' + sh.fragmentShader.replace(
      '#include <emissivemap_fragment>',
      `#include <emissivemap_fragment>
      // brighter toward the tip, and the edges catch the light
      totalEmissiveRadiance *= 0.4 + vColor.r * 1.6;
      float fr = pow(clamp(1.0 - abs(dot(normal, normalize(vViewPosition))), 0.0, 1.0), 2.4);
      totalEmissiveRadiance += uRim * fr * (0.5 + vColor.r);`,
    );
  };
  return mat;
}
