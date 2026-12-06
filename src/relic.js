// The relics: what stands at every stage on a world's map. Each world has its own, in its own aura:
// a raised stone dais carved with a sacred figure that slowly turns and pulses, a standing stone
// at each quarter, and over the altar the world's relic floating in rings of light, motes of light
// spiralling up round it and a thread of light rising high, so it can be found from far off.
//   Earth: the Benben, the golden capstone (the stone the first light fell on), over the Flower
//          of Life, in the green-blue of the living world
//   Mars:  a star tetrahedron of black glass (two pyramids through each other, turning against
//          each other), over a six-pointed star, in ember red
//   The Moon: a pearl of light in a silver crescent, over the Moon's phases, in silver-blue
//   Venus: a dodecahedron of copper (Venus's own metal), over the Rose of Venus (the five-pointed
//          star its meetings with the Sun draw in eight years), in rose
//   Maldek: the broken world, an orb in six pieces drifting apart and back together, over a circle
//          broken into eight pieces each held to a whole heart, in lavender
//   Orion: a star-gate with the Belt's three stars in a row inside it, over the Belt and the
//          hunter's bow, in royal blue
//   Saturn: a ringed world crowned with its Hexagon, over the Hexagon held in its rings, in amber
//   any other world: a long crystal over the Seed of Life, in that world's own colour
// Sealed, a relic sleeps (dim and slow); open, it wakes in its world's aura; won, its light turns
// gold; chosen, it turns faster.
import * as THREE from 'three';
import { TAU, damp, softDot, part, mergeParts } from './util.js';

const THEMES = {
  earth: { core: 'benben', sigil: 0, aura: 0x4ff0c8, edge: 0xfff0c0, base: 0xc08a2a, metal: 0.95, stone: 0xd9ceb2, stone2: 0xb3a586 },
  mars: { core: 'merkaba', sigil: 1, aura: 0xff5a2e, edge: 0xffc27a, base: 0x26090a, metal: 0.7, stone: 0x7c3622, stone2: 0x5a2416 },
  moon: { core: 'pearl', sigil: 2, aura: 0xb8d4ff, edge: 0xffffff, base: 0xe4ebf7, metal: 0.5, stone: 0x6e7484, stone2: 0x50566a },
  // (rose, not gold: gold is what a won stage turns)
  venus: { core: 'dodeca', sigil: 4, aura: 0xff8fa0, edge: 0xffeadf, base: 0x9a4626, metal: 0.8, stone: 0xcbb498, stone2: 0x94785e },
  // the Maldek Belt: the broken world, an orb in pieces that drift apart and come back together
  // (its shards still remember), over a circle broken into eight, in lavender
  maldek: { core: 'shards', sigil: 5, aura: 0xb59bff, edge: 0xeee6ff, base: 0x3a3050, metal: 0.55, stone: 0x6a6078, stone2: 0x4a4256 },
  // Orion: a star-gate, the Belt's three stars in a row inside it, over the Belt and the hunter's
  // bow, in royal blue
  orion: { core: 'gate', sigil: 6, aura: 0x5c8cff, edge: 0xe6ecff, base: 0x2a3270, metal: 0.6, stone: 0x6a72a0, stone2: 0x4a5280 },
  // Saturn: a ringed world crowned with its Hexagon, over the Hexagon held in the rings, in the
  // Council's warm gold (amber, so a won stage's gold still stands out)
  // Nibiru: the Wanderer's iron crown, over its long wandering orbit round a far sun, in ember
  nibiru: { core: 'crown', sigil: 8, aura: 0xff7a3a, edge: 0xffd0b0, base: 0x3a1610, metal: 0.6, stone: 0x5a2a20, stone2: 0x3a1a14 },
  // the Pleiades: a prism of seven points, the Sisters' own light, over the Seven Sisters as they hang
  // in the sky, in pale periwinkle
  pleiades: { core: 'prism', sigil: 9, aura: 0x9fc4ff, edge: 0xf0f6ff, base: 0x26306a, metal: 0.55, stone: 0x7a86b8, stone2: 0x5a6498 },
  // Sirius: the twin stars turning round each other over a ring of the tide, the sigil the two stars
  // over the tide's three lines, in sea-blue
  // Draco: a serpent of scales coiled round the pole star, a crown of frozen horns over it; the sigil the
  // serpent spiralling in to its eye, in the cold signal's ice-green
  // Lyra: the harp itself, two arms and a crossbar with its strings, Vega over it; the sigil the lyre's
  // outline and its strings, in the harp's gold
  // Arcturus: a healer's chalice of glass on a gold stem, the healing light over it; the sigil the chalice with the
  // light rising from it, in the temples' teal
  arcturus: { core: 'chalice', sigil: 13, aura: 0x8affd8, edge: 0xeafff8, base: 0x4a2a1a, metal: 0.6, stone: 0xc8b090, stone2: 0x9a8468 },
  // Antares: an ark standing nose up on its cradle, the dying star a small red sun under it; the sigil the star's disc,
  // a flare's loop off its rim, an ark rising over it
  antares: { core: 'ark', sigil: 14, aura: 0xff6a3a, edge: 0xffe0c8, base: 0x2a1410, metal: 0.55, stone: 0x6a5c56, stone2: 0x4a403c },
  lyra: { core: 'lyre', sigil: 12, aura: 0xffd8a0, edge: 0xfff4e0, base: 0x3a2a5a, metal: 0.6, stone: 0xb8b0d8, stone2: 0x8a80b0 },
  draco: { core: 'coil', sigil: 11, aura: 0x7affd8, edge: 0xe8fff6, base: 0x1e3a22, metal: 0.6, stone: 0x6a8a70, stone2: 0x4a6a50 },
  sirius: { core: 'twin', sigil: 10, aura: 0x7fd6ff, edge: 0xeaf8ff, base: 0x183a52, metal: 0.55, stone: 0x6a90a8, stone2: 0x4a6a80 },
  saturn: { core: 'ringed', sigil: 7, aura: 0xffb84d, edge: 0xfff2d0, base: 0x6a4a22, metal: 0.7, stone: 0xb89a6a, stone2: 0x8a7048 },
};
export function relicTheme(id, col) {
  if (THEMES[id]) return THEMES[id];
  const c = new THREE.Color(col ?? 0x9fd8ff);
  return { core: 'crystal', sigil: 3, aura: c.getHex(), edge: 0xffffff, base: c.clone().multiplyScalar(0.22).getHex(), metal: 0.6, stone: 0x7a7f8c, stone2: 0x5a5f6c };
}

// every triangle told which corner each of its points is, so a shader can draw its edges as
// lines of light that stay sharp at any size
function withEdges(g0, edges = true) {
  const g = g0.index ? g0.toNonIndexed() : g0;
  if (g !== g0) g0.dispose();
  const n = g.attributes.position.count, b = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    if (edges) b[i * 3 + (i % 3)] = 1;
    else b[i * 3] = b[i * 3 + 1] = b[i * 3 + 2] = 1;
  }
  g.setAttribute('aB', new THREE.BufferAttribute(b, 3));
  // (cut gems are faceted: every face its own normal; round things keep theirs)
  if (edges || !g.attributes.normal) g.computeVertexNormals();
  return g;
}

// the Benben: a four-sided capstone, point up
function benbenGeo(s, h) {
  const A = [0, h, 0], c = [[s, 0, 0], [0, 0, s], [-s, 0, 0], [0, 0, -s]];
  const P = [];
  for (let i = 0; i < 4; i++) P.push(...A, ...c[(i + 1) % 4], ...c[i]);
  P.push(...c[0], ...c[1], ...c[2], ...c[0], ...c[2], ...c[3]);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  return withEdges(g);
}
// a tetrahedron with one point straight up; flipped, it is its mirror through the centre (point
// down), and the two together make the star tetrahedron
function tetraGeo(r, flip) {
  const g = new THREE.TetrahedronGeometry(r, 0);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(1, 1, 1).normalize(), new THREE.Vector3(0, 1, 0)));
  if (flip) {
    g.scale(-1, -1, -1);
    // (a mirror turns every face inside out: give each triangle its points the other way round)
    const P = g.attributes.position;
    for (let i = 0; i < P.count; i += 3) {
      const x = P.getX(i + 1), y = P.getY(i + 1), z = P.getZ(i + 1);
      P.setXYZ(i + 1, P.getX(i + 2), P.getY(i + 2), P.getZ(i + 2));
      P.setXYZ(i + 2, x, y, z);
    }
  }
  g.deleteAttribute('normal');
  return withEdges(g);
}
// the dodecahedron, a pentagon on top: each of its twelve faces drawn as a fan from its middle,
// and only the five outer edges of each face told they are edges (so no lines cross a face)
function dodecaGeo(rad) {
  const f = (1 + Math.sqrt(5)) / 2, i = 1 / f, V = [];
  for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) V.push(new THREE.Vector3(x, y, z));
  for (const a of [-1, 1]) for (const b of [-1, 1]) V.push(new THREE.Vector3(0, a * i, b * f), new THREE.Vector3(a * i, b * f, 0), new THREE.Vector3(a * f, 0, b * i));
  const up = new THREE.Vector3(0, f, 1).normalize(), q = new THREE.Quaternion().setFromUnitVectors(up, new THREE.Vector3(0, 1, 0));
  const P = [], B = [], s = rad / Math.sqrt(3);
  for (const a of [-1, 1]) for (const b of [-1, 1]) {
    for (const n of [new THREE.Vector3(a, 0, b * f), new THREE.Vector3(a * f, b, 0), new THREE.Vector3(0, a * f, b)]) {
      n.normalize();
      // the face that looks this way: the five corners furthest along it, in order round it
      const top = Math.max(...V.map((v) => v.dot(n)));
      const F = V.filter((v) => v.dot(n) > top - 1e-4);
      const c = F.reduce((acc, v) => acc.add(v), new THREE.Vector3()).multiplyScalar(1 / F.length);
      const u = F[0].clone().sub(c).normalize(), w = new THREE.Vector3().crossVectors(n, u);
      F.sort((A, Bv) => Math.atan2(A.clone().sub(c).dot(w), A.clone().sub(c).dot(u)) - Math.atan2(Bv.clone().sub(c).dot(w), Bv.clone().sub(c).dot(u)));
      for (let k = 0; k < F.length; k++) {
        for (const v of [c, F[k], F[(k + 1) % F.length]]) P.push(...v.clone().applyQuaternion(q).multiplyScalar(s).toArray());
        B.push(1, 1, 1, 0, 1, 1, 0, 1, 1); // (the middle is far from every edge but the outer one)
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('aB', new THREE.Float32BufferAttribute(B, 3));
  g.computeVertexNormals();
  return g;
}

const RELIC_VERT = `attribute vec3 aB; varying vec3 vN; varying vec3 vW; varying vec3 vB; varying vec3 vL;
  void main(){ vB = aB; vL = position; vec4 wp = modelMatrix * vec4(position, 1.0); vW = wp.xyz;
    vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * wp; }`;
// lit faces (metal catches the light), the aura at the rim, light flowing up through it, and
// every edge a fine line of light
const RELIC_FRAG = `uniform float uTime; uniform float uOn; uniform float uMetal; uniform vec3 uBase; uniform vec3 uAura; uniform vec3 uEdge;
  varying vec3 vN; varying vec3 vW; varying vec3 vB; varying vec3 vL;
  void main(){
    vec3 N = normalize(vN), V = normalize(cameraPosition - vW), L = normalize(vec3(-0.45, 0.8, 0.4));
    float dif = max(dot(N, L), 0.0), spec = pow(max(dot(N, normalize(L + V)), 0.0), 36.0);
    float fr = pow(1.0 - max(dot(N, V), 0.0), 2.4);
    float e = min(min(vB.x, vB.y), vB.z), aa = fwidth(e);
    float edge = 1.0 - smoothstep(0.018, 0.018 + aa * 1.6, e);
    float halo = exp(-e * 18.0);
    float flow = pow(0.5 + 0.5 * sin(vL.y * 4.0 - uTime * 2.2), 8.0);
    // (a metal's shine is its own colour; a flat face catches it all over, so it is kept soft)
    vec3 c = uBase * (0.22 + 0.78 * dif) + mix(vec3(1.0, 0.95, 0.85), uBase * 1.7, uMetal) * spec * 0.55;
    // (metal shows its own face: less of the aura over it)
    c += uAura * (fr * (1.15 - 0.7 * uMetal) + halo * (0.5 - 0.25 * uMetal) + flow * 0.18) * uOn;
    c = mix(c, uEdge * (0.9 + 0.7 * uOn), edge * (0.3 + 0.7 * uOn));
    gl_FragColor = vec4(c, 1.0);
  }`;

// the sacred figure on the dais, drawn by the shader so its lines stay fine at any size
const SIGIL_FRAG = `uniform float uTime; uniform float uOn; uniform float uKind; uniform vec3 uAura; uniform vec3 uGold; varying vec2 vUv;
  float ring(float d, float r, float w){ float aa = fwidth(d); return 1.0 - smoothstep(w, w + aa * 1.5, abs(d - r)); }
  float seg(vec2 p, vec2 a, vec2 b, float w){ vec2 pa = p - a, ba = b - a; float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0); float d = length(pa - ba * h); float aa = fwidth(d); return 1.0 - smoothstep(w, w + aa * 1.5, d); }
  void main(){
    vec2 p = (vUv - 0.5) * 2.0;
    float r = length(p);
    if (r > 1.0) discard;
    float a = uTime * 0.05;
    p = mat2(cos(a), sin(a), -sin(a), cos(a)) * p;
    float w = 0.007, L = 0.0;
    // the frame: two circles and a band of runes between them
    L += ring(r, 0.975, w) + ring(r, 0.83, w * 0.8);
    float ang = atan(p.y, p.x), u = (ang / 6.2831853 + 0.5) * 56.0, ci = floor(u), cf = fract(u) - 0.5;
    float hgt = 0.25 + 0.6 * fract(sin(ci * 12.9898) * 43758.5453), rr = (r - 0.845) / 0.115;
    float bar = 1.0 - smoothstep(0.09, 0.09 + fwidth(u) * 1.5, abs(cf));
    L += bar * step(0.5 - hgt * 0.5, rr) * step(rr, 0.5 + hgt * 0.5) * step(0.0, rr) * step(rr, 1.0) * 0.8;
    // the figure in the middle
    if (uKind < 0.5) {
      // the Flower of Life: nineteen circles on a six-fold lattice, held in a circle
      float rc = 0.235;
      for (int i = -2; i <= 2; i++) for (int j = -2; j <= 2; j++) {
        if (abs(i + j) > 2) continue;
        vec2 c = rc * (float(i) * vec2(1.0, 0.0) + float(j) * vec2(0.5, 0.8660254));
        L += ring(length(p - c), rc, w * 0.85) * step(r, 0.706);
      }
      L += ring(r, 0.705, w);
    } else if (uKind < 1.5) {
      // a six-pointed star (two triangles through each other) in a circle, a hexagon within
      for (int i = 0; i < 3; i++) {
        float t0 = float(i) * 2.0943951, t1 = t0 + 2.0943951;
        L += seg(p, 0.7 * vec2(sin(t0), cos(t0)), 0.7 * vec2(sin(t1), cos(t1)), w);
        L += seg(p, -0.7 * vec2(sin(t0), cos(t0)), -0.7 * vec2(sin(t1), cos(t1)), w);
      }
      L += ring(r, 0.7, w) + ring(r, 0.404, w * 0.8) + ring(r, 0.12, w);
      for (int i = 0; i < 6; i++) { float t = float(i) * 1.0471976; L += ring(length(p - 0.7 * vec2(sin(t), cos(t))), 0.07, w * 0.8); }
    } else if (uKind < 2.5) {
      // the Moon's phases round a circle: new, crescent, half, full and back
      L += ring(r, 0.72, w) + ring(r, 0.3, w) + ring(r, 0.26, w * 0.6);
      for (int i = 0; i < 8; i++) {
        float t = float(i) * 0.7853982;
        vec2 c = 0.52 * vec2(cos(t), sin(t));
        // each moon's shadow slides across it: new in the middle of the round, full at its ends
        float s = (float(i) - 3.5) / 3.5, d = length(p - c), ds = length(p - c - vec2(s * 0.17, 0.0));
        float lit = (1.0 - smoothstep(0.085, 0.085 + fwidth(d) * 1.5, d)) * smoothstep(0.085, 0.085 + fwidth(ds) * 1.5, ds);
        L += ring(d, 0.085, w * 0.7) + lit * 0.55;
      }
    } else if (uKind > 13.5) {
      // Antares: the dying giant's disc, a flare's loop off its rim, an ark rising over it, its flame under it
      float rc = length(p - vec2(0.0, -0.2));
      L += ring(rc, 0.34, w) + ring(rc, 0.26, w * 0.6) * 0.7;
      L += ring(length(p - vec2(0.27, -0.02)), 0.15, w * 0.8) * step(0.36, rc) * 0.9;
      L += ring(length((p - vec2(0.0, 0.4)) * vec2(1.0, 0.42)), 0.08, w);
      L += (1.0 - smoothstep(w, w + fwidth(p.x) * 1.5, abs(p.x))) * step(0.13, p.y) * step(p.y, 0.2);
      L += ring(r, 0.72, w) + ring(r, 0.66, w * 0.5) * 0.6;
    } else if (uKind > 12.5) {
      // Arcturus: a chalice, its bowl, stem and foot, the healing light rising from it in three waves
      L += ring(length((p - vec2(0.0, 0.12)) * vec2(1.0, 1.6)), 0.34, w) * step(p.y, 0.12);
      L += (1.0 - smoothstep(w, w + fwidth(p.y) * 1.5, abs(p.y - 0.12))) * step(abs(p.x), 0.34);
      L += (1.0 - smoothstep(w, w + fwidth(p.x) * 1.5, abs(p.x))) * step(-0.46, p.y) * step(p.y, -0.09);
      L += (1.0 - smoothstep(w, w + fwidth(p.y) * 1.5, abs(p.y + 0.46))) * step(abs(p.x), 0.2);
      for (int i = 0; i < 3; i++) {
        float y0 = 0.22 + float(i) * 0.13;
        L += (1.0 - smoothstep(w * 0.8, w * 0.8 + fwidth(p.y) * 1.5, abs(p.y - y0 - 0.03 * sin(p.x * 18.0)))) * step(abs(p.x), 0.22 - float(i) * 0.04) * 0.85;
      }
      L += ring(r, 0.72, w) + ring(r, 0.66, w * 0.5) * 0.6;
    } else if (uKind > 11.5) {
      // Lyra: the lyre's two arms curving up from its base, the crossbar, five strings, Vega over it
      float ax = abs(p.x);
      L += (1.0 - smoothstep(w, w + fwidth(p.x) * 1.5, abs(ax - (0.28 + 0.12 * sin((p.y + 0.4) * 3.0))))) * step(-0.42, p.y) * step(p.y, 0.32);
      L += (1.0 - smoothstep(w, w + fwidth(p.y) * 1.5, abs(p.y - 0.32))) * step(ax, 0.42);
      L += (1.0 - smoothstep(w, w + fwidth(p.y) * 1.5, abs(p.y + 0.42))) * step(ax, 0.3);
      for (int i = 0; i < 5; i++) {
        float sx = -0.2 + float(i) * 0.1;
        L += (1.0 - smoothstep(w * 0.6, w * 0.6 + fwidth(p.x) * 1.5, abs(p.x - sx))) * step(-0.42, p.y) * step(p.y, 0.32) * 0.8;
      }
      L += ring(length(p - vec2(0.0, 0.52)), 0.06, w);
      L += ring(r, 0.72, w) + ring(r, 0.66, w * 0.5) * 0.6;
    } else if (uKind > 10.5) {
      // Draco: the serpent spiralling in round the pole star to its eye, a crown of five horns over it
      float ang = atan(p.y, p.x), tt = (ang + 3.14159) / 6.28318;
      for (int k = 0; k < 3; k++) {
        float rr = 0.16 + (tt + float(k)) * 0.15;
        L += ring(r, rr, w) * step(rr, 0.6);
      }
      L += ring(r, 0.07, w) + ring(r, 0.025, w * 1.5);
      for (int i = 0; i < 5; i++) {
        vec2 c = vec2(-0.2 + float(i) * 0.1, 0.62 + (i == 2 ? 0.04 : 0.0));
        L += ring(length(p - c), 0.025, w);
      }
      L += ring(r, 0.72, w) + ring(r, 0.66, w * 0.5) * 0.6;
    } else if (uKind > 9.5) {
      // Sirius: the bright star and the little one turning round each other, over the tide's three lines
      float ta = uTime * 0.2;
      vec2 sa = vec2(cos(ta), sin(ta));
      vec2 A = sa * 0.1 + vec2(0.0, 0.2), B = -sa * 0.3 + vec2(0.0, 0.2);
      L += ring(length(p - A), 0.11, w) + ring(length(p - A), 0.17, w * 0.6) * 0.6;
      L += ring(length(p - B), 0.05, w);
      for (int i = 0; i < 3; i++) {
        float yw = -0.18 - float(i) * 0.14 + 0.04 * sin(p.x * 14.0 + float(i) * 1.7);
        float lw = 1.0 - smoothstep(w * 0.6, w * 0.6 + fwidth(p.y) * 1.5, abs(p.y - yw));
        L += lw * step(abs(p.x), 0.55 - float(i) * 0.08);
      }
      L += ring(r, 0.72, w) + ring(r, 0.66, w * 0.5) * 0.6;
    } else if (uKind > 8.5) {
      // the Seven Sisters as they hang in the sky: six bright stars in a little dipper and a seventh,
      // each a small star of four rays in a ring, held in a circle
      vec2 S[7];
      S[0] = vec2(-0.05, 0.05); S[1] = vec2(0.2, 0.15); S[2] = vec2(0.38, 0.08); S[3] = vec2(0.3, -0.18);
      S[4] = vec2(0.08, -0.26); S[5] = vec2(-0.2, -0.14); S[6] = vec2(-0.42, 0.3);
      for (int i = 0; i < 7; i++) {
        vec2 q = p - S[i];
        float sz = i == 0 ? 0.075 : (i == 6 ? 0.04 : 0.055);
        L += ring(length(q), sz, w * 0.9);
        L += seg(q, vec2(-sz * 1.9, 0.0), vec2(sz * 1.9, 0.0), w * 0.6) + seg(q, vec2(0.0, -sz * 1.9), vec2(0.0, sz * 1.9), w * 0.6);
      }
      L += ring(r, 0.72, w) + ring(r, 0.66, w * 0.5) * 0.6;
    } else if (uKind > 7.5) {
      // the wandering orbit: a long ellipse round a small far sun at one end, the wanderer on it
      vec2 q = vec2((p.x - 0.28) / 0.66, p.y / 0.3);
      L += ring(length(q), 1.0, w * 2.2);
      L += ring(length(p - vec2(-0.32, 0.0)), 0.07, w) + ring(length(p - vec2(-0.32, 0.0)), 0.13, w * 0.6) * 0.6;
      float wa = uTime * 0.15;
      vec2 wp = vec2(0.28 + cos(wa) * 0.66, sin(wa) * 0.3);
      L += ring(length(p - wp), 0.05, w) * 1.2;
      L += ring(r, 0.8, w * 0.7) * 0.6;
    } else if (uKind > 6.5) {
      // the Hexagon: Saturn's six-sided storm, two hexagons turning against each other, held in its
      // rings (flattened circles round it)
      for (int i = 0; i < 6; i++) {
        float t0 = float(i) * 1.0471976 + uTime * 0.04, t1 = t0 + 1.0471976;
        L += seg(p, 0.5 * vec2(cos(t0), sin(t0)), 0.5 * vec2(cos(t1), sin(t1)), w);
        float s0 = float(i) * 1.0471976 + 0.5235988 - uTime * 0.05, s1 = s0 + 1.0471976;
        L += seg(p, 0.32 * vec2(cos(s0), sin(s0)), 0.32 * vec2(cos(s1), sin(s1)), w * 0.8) * 0.8;
      }
      vec2 q = vec2(p.x, p.y * 3.2);
      L += ring(length(q), 0.74, w * 2.4) * 0.8 + ring(length(q), 0.66, w * 2.0) * 0.6;
      L += ring(r, 0.12, w);
    } else if (uKind > 5.5) {
      // the Belt: three stars in a row on a line, the hunter's bow drawn over them, a ring round all
      for (int i = -1; i <= 1; i++) {
        vec2 c = vec2(float(i) * 0.3, -0.02 + float(i) * 0.05);
        L += ring(length(p - c), 0.07, w) + ring(length(p - c), 0.13, w * 0.6) * 0.6;
      }
      L += seg(p, vec2(-0.62, -0.1), vec2(0.62, 0.08), w * 0.7);
      // the bow: an arc above, its string and an arrow on it
      float bd = length(p - vec2(0.0, -0.55));
      L += ring(bd, 0.95, w) * step(0.25, p.y) * step(abs(p.x), 0.62);
      L += seg(p, vec2(-0.6, 0.18), vec2(0.6, 0.18), w * 0.5) * 0.7;
      L += seg(p, vec2(0.0, 0.18), vec2(0.0, 0.62), w * 0.6) * 0.8;
      L += ring(r, 0.72, w) + ring(r, 0.18, w * 0.6) * 0.5;
    } else if (uKind > 4.5) {
      // the broken world: a circle in eight pieces drifting out from a whole heart and back, each
      // held to the heart by a line of light (its shards still remember)
      float drift = 0.04 + 0.03 * sin(uTime * 0.6);
      float ang2 = atan(p.y, p.x);
      if (ang2 < 0.0) ang2 += 6.2831853;
      float an8 = ang2 / 6.2831853 * 8.0, fi = floor(an8), ff = fract(an8);
      float gap = step(0.12, ff) * step(ff, 0.88);
      float rr8 = 0.66 + drift * (0.5 + 0.5 * sin(fi * 2.3));
      L += ring(r, rr8, w) * gap + ring(r, rr8 - 0.05, w * 0.6) * gap * 0.7;
      for (int i = 0; i < 8; i++) {
        float t = (float(i) + 0.5) * 0.7853982, ri = 0.66 + drift * (0.5 + 0.5 * sin(float(i) * 2.3));
        vec2 d = vec2(cos(t), sin(t));
        L += seg(p, d * 0.24, d * (ri - 0.07), w * 0.6) * 0.7;
        L += ring(length(p - d * ri), 0.05, w * 0.8);
      }
      L += ring(r, 0.22, w) + ring(r, 0.12, w * 0.8);
    } else if (uKind > 3.5) {
      // the Rose of Venus: the five-pointed star its meetings with the Sun draw over eight years,
      // and five circles through the middle, the petals of its rose
      for (int i = 0; i < 5; i++) {
        float t0 = float(i) * 1.2566371, t2 = t0 + 2.5132741, tp = t0 + 0.6283185;
        L += seg(p, 0.7 * vec2(sin(t0), cos(t0)), 0.7 * vec2(sin(t2), cos(t2)), w);
        L += ring(length(p - 0.35 * vec2(sin(tp), cos(tp))), 0.35, w * 0.85) * 0.8;
        L += ring(length(p - 0.7 * vec2(sin(t0), cos(t0))), 0.06, w * 0.8);
      }
      L += ring(r, 0.7, w) + ring(r, 0.2, w * 0.8);
    } else {
      // the Seed of Life: seven circles held in a circle
      float rc = 0.3;
      L += ring(r, rc, w);
      for (int i = 0; i < 6; i++) { float t = float(i) * 1.0471976; L += ring(length(p - rc * vec2(cos(t), sin(t))), rc, w); }
      L += ring(r, 0.6, w) + ring(r, 0.64, w * 0.6);
    }
    L = min(L, 1.4);
    // a wave of light runs out from the centre now and then
    float wave = exp(-pow((r - fract(uTime * 0.22) * 1.25) * 9.0, 2.0));
    vec3 col = mix(uAura, uGold, 0.2) * (0.55 + 0.6 * uOn) * (1.0 + wave * 1.2 * uOn);
    float glowIn = (1.0 - smoothstep(0.0, 0.55, r)) * 0.08 * uOn;
    gl_FragColor = vec4(col, clamp(L * (0.35 + 0.65 * uOn) + glowIn, 0.0, 1.0));
  }`;

const BEAM_FRAG = `uniform float uTime; uniform float uOn; uniform vec3 uAura; varying vec2 vUv;
  void main(){
    float a = pow(clamp(1.0 - vUv.y, 0.0, 1.0), 1.7) * (0.08 + 0.26 * uOn);
    float pulse = smoothstep(0.88, 1.0, sin(vUv.y * 9.0 - uTime * 2.4)) * (1.0 - vUv.y) * uOn;
    gl_FragColor = vec4(uAura * (0.9 + pulse), a + pulse * 0.22);
  }`;

// motes of light spiralling up round the relic (worked out on the graphics card: no work per frame)
const MOTE_VERT = `uniform float uTime; uniform float uOn; uniform float uH; uniform float uSpd; attribute vec3 aS; varying float vA;
  void main(){
    float k = fract(aS.x + uTime * 0.09 * uSpd);
    float rad = mix(8.5, 1.8, k), an = aS.y + k * 7.0 + uTime * 0.35 * uSpd;
    vec3 p = vec3(cos(an) * rad, k * 26.0 + aS.z * 2.0, sin(an) * rad);
    vA = sin(k * 3.14159) * (0.25 + 0.75 * uOn);
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_PointSize = 1.1 * projectionMatrix[1][1] * uH * 0.5 / max(0.001, -mv.z);
    gl_Position = projectionMatrix * mv;
  }`;

const _gold = new THREE.Color(0xffd27a);

// y: the ground at the site; floorAt(x, z): the land's height (to stand the dais on)
export function makeRelic(theme, x, z, floorAt) {
  const T = theme, g = new THREE.Group();
  // the dais stands on the highest ground under it, its skirt reaching down to the lowest
  let hi = -2, lo = 99;
  for (let i = 0; i < 12; i++) {
    for (const rr of [0, 6, 11]) {
      const hgt = floorAt(x + Math.cos(i * 0.5236) * rr, z + Math.sin(i * 0.5236) * rr);
      hi = Math.max(hi, hgt);
      lo = Math.min(lo, hgt);
    }
  }
  const top = Math.max(0, hi) + 1.4, bottom = Math.min(lo, 0) - 1.5, H = top - bottom;
  g.position.set(x, top, z);

  // the stones: dais, its lip, the altar, and a standing stone at each quarter (one mesh)
  const stoneParts = [
    part(new THREE.CylinderGeometry(10.4, 11.2, H, 16), T.stone2, [0, -H / 2, 0]),
    part(new THREE.CylinderGeometry(10.6, 10.6, 0.5, 16), T.stone, [0, 0.05, 0]),
    part(new THREE.CylinderGeometry(2.2, 2.9, 1.3, 8), T.stone, [0, 0.9, 0]),
    part(new THREE.CylinderGeometry(1.6, 2.0, 0.6, 8), T.stone2, [0, 1.8, 0]),
  ];
  const tips = [];
  for (let i = 0; i < 4; i++) {
    const an = i * (TAU / 4) + TAU / 8, px = Math.cos(an) * 9.6, pz = Math.sin(an) * 9.6;
    stoneParts.push(part(new THREE.BoxGeometry(0.9, 4.6, 0.9), T.stone, [px, 2.6, pz], [0, -an, 0]));
    const tip = benbenGeo(0.66, 1.1);
    tip.rotateY(-an + Math.PI / 4).translate(px, 4.9, pz);
    tips.push(tip);
  }
  const stones = new THREE.Mesh(mergeParts(stoneParts), new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.85 }));
  g.add(stones);

  // the relic's own look (shared by the relic and the tips of the standing stones)
  const U = {
    uTime: { value: 0 }, uOn: { value: 0 }, uMetal: { value: T.metal },
    uBase: { value: new THREE.Color(T.base) }, uAura: { value: new THREE.Color(T.aura).multiplyScalar(1.4) }, uEdge: { value: new THREE.Color(T.edge) },
  };
  const relicMat = new THREE.ShaderMaterial({ uniforms: U, vertexShader: RELIC_VERT, fragmentShader: RELIC_FRAG });
  const tipGeo = (() => {
    const P = [], B = [];
    for (const t of tips) {
      P.push(...t.attributes.position.array);
      B.push(...t.attributes.aB.array);
      t.dispose();
    }
    const out = new THREE.BufferGeometry();
    out.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    out.setAttribute('aB', new THREE.Float32BufferAttribute(B, 3));
    out.computeVertexNormals();
    return out;
  })();
  g.add(new THREE.Mesh(tipGeo, relicMat));

  // the figure carved in the dais
  const SU = { uTime: U.uTime, uOn: U.uOn, uKind: { value: T.sigil }, uAura: { value: new THREE.Color(T.aura) }, uGold: { value: new THREE.Color(T.edge) } };
  const sigil = new THREE.Mesh(new THREE.CircleGeometry(9.3, 64).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: SU,
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: SIGIL_FRAG,
  }));
  sigil.position.y = 0.34;
  sigil.renderOrder = 2;
  g.add(sigil);

  // the relic itself, floating over the altar
  const core = new THREE.Group();
  core.position.y = 12;
  core.scale.setScalar(1.25);
  const spin = [];
  let shardsOf = null; // (the broken world's pieces, which drift)
  if (T.core === 'benben') {
    const cap = new THREE.Mesh(benbenGeo(3.7, 4.3), relicMat);
    cap.position.y = -1.8;
    core.add(cap);
    spin.push([cap, 0.35]);
  } else if (T.core === 'merkaba') {
    const up = new THREE.Mesh(tetraGeo(3.6, false), relicMat), down = new THREE.Mesh(tetraGeo(3.6, true), relicMat);
    core.add(up, down);
    spin.push([up, 0.45], [down, -0.45]);
  } else if (T.core === 'pearl') {
    const pearl = new THREE.Mesh(withEdges(new THREE.SphereGeometry(2.1, 32, 20), false), relicMat);
    const moon = new THREE.Mesh(withEdges(new THREE.TorusGeometry(3.3, 0.32, 10, 56, Math.PI * 1.35), false), relicMat);
    moon.rotation.z = Math.PI * 0.82;
    const cradle = new THREE.Group();
    cradle.add(moon);
    core.add(pearl, cradle);
    spin.push([cradle, 0.3]);
  } else if (T.core === 'dodeca') {
    const d = new THREE.Mesh(dodecaGeo(3.3), relicMat);
    core.add(d);
    spin.push([d, 0.32]);
  } else if (T.core === 'shards') {
    // the broken world: an orb cut into six pieces (each face goes with the nearest of six
    // directions); the pieces drift apart and come back together (see update)
    const src = new THREE.IcosahedronGeometry(2.7, 1).toNonIndexed(), sp = src.attributes.position;
    const dirs = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]].map((a) => new THREE.Vector3(...a));
    const bins = dirs.map(() => []), c = new THREE.Vector3();
    for (let f = 0; f < sp.count; f += 3) {
      c.set(0, 0, 0);
      for (let k = 0; k < 3; k++) c.x += sp.getX(f + k) / 3, c.y += sp.getY(f + k) / 3, c.z += sp.getZ(f + k) / 3;
      let bi = 0, bd = -2;
      dirs.forEach((d, i) => {
        const v = c.clone().normalize().dot(d);
        if (v > bd) {
          bd = v;
          bi = i;
        }
      });
      for (let k = 0; k < 3; k++) bins[bi].push(sp.getX(f + k), sp.getY(f + k), sp.getZ(f + k));
    }
    src.dispose();
    const orb = new THREE.Group();
    bins.forEach((P, i) => {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
      const m = new THREE.Mesh(withEdges(geo), relicMat);
      m.userData.dir = dirs[i];
      orb.add(m);
    });
    core.add(orb);
    spin.push([orb, 0.22]);
    shardsOf = orb.children;
  } else if (T.core === 'gate') {
    // a star-gate standing on its edge, the Belt's three stars in a row inside it
    const gate = new THREE.Group();
    gate.add(new THREE.Mesh(withEdges(new THREE.TorusGeometry(3.0, 0.42, 10, 40), false), relicMat));
    for (let i = -1; i <= 1; i++) {
      const s = new THREE.Mesh(withEdges(new THREE.OctahedronGeometry(0.5 - Math.abs(i) * 0.08, 0)), relicMat);
      s.position.set(i * 1.25, i * 0.25, 0);
      gate.add(s);
    }
    core.add(gate);
    spin.push([gate, 0.3]);
  } else if (T.core === 'crown') {
    // the Wanderer's iron crown: a band of iron, a ring of spikes, an ember at its heart
    const cr = new THREE.Group();
    cr.add(new THREE.Mesh(withEdges(new THREE.CylinderGeometry(1.6, 1.8, 0.7, 9, 1, true), false), relicMat));
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * TAU, long = i % 2 === 0;
      const s = new THREE.Mesh(withEdges(new THREE.ConeGeometry(0.28, long ? 1.6 : 1.0, 4)), relicMat);
      s.position.set(Math.cos(a) * 1.65, 0.35 + (long ? 0.8 : 0.5), Math.sin(a) * 1.65);
      cr.add(s);
    }
    cr.add(new THREE.Mesh(withEdges(new THREE.OctahedronGeometry(0.55, 0)), relicMat));
    core.add(cr);
    spin.push([cr, 0.3]);
  } else if (T.core === 'ark') {
    // Antares: an ark standing nose up, a copper band round it, three fins at its foot, the dying star under it
    const ak = new THREE.Group();
    const hull = new THREE.Mesh(withEdges(new THREE.SphereGeometry(0.42, 14, 10)), relicMat);
    hull.scale.set(1, 2.4, 1);
    hull.position.y = 0.9;
    ak.add(hull);
    const band = new THREE.Mesh(withEdges(new THREE.TorusGeometry(0.44, 0.06, 4, 20)), relicMat);
    band.rotation.x = Math.PI / 2;
    band.position.y = 1.1;
    ak.add(band);
    for (const a of [0, 2.09, 4.19]) {
      const fin = new THREE.Mesh(withEdges(new THREE.BoxGeometry(0.06, 0.6, 0.36)), relicMat);
      fin.position.set(Math.cos(a) * 0.4, 0.2, Math.sin(a) * 0.4);
      fin.rotation.y = -a;
      ak.add(fin);
    }
    const star = new THREE.Mesh(withEdges(new THREE.IcosahedronGeometry(0.3, 0)), relicMat);
    star.position.y = -0.4;
    ak.add(star);
    core.add(ak);
    spin.push([ak, 0.3]);
  } else if (T.core === 'chalice') {
    // Arcturus: a healer's chalice, its bowl of glass on a gold stem, the healing light a small sun over it
    const ch = new THREE.Group();
    const bowl = new THREE.Mesh(withEdges(new THREE.SphereGeometry(0.95, 16, 10, 0, TAU, Math.PI / 2, Math.PI / 2)), relicMat);
    bowl.position.y = 0.9;
    ch.add(bowl);
    const stem = new THREE.Mesh(withEdges(new THREE.CylinderGeometry(0.12, 0.16, 1.1, 10)), relicMat);
    stem.position.y = 0.2;
    ch.add(stem);
    const foot = new THREE.Mesh(withEdges(new THREE.CylinderGeometry(0.55, 0.65, 0.16, 16)), relicMat);
    foot.position.y = -0.38;
    ch.add(foot);
    const light = new THREE.Mesh(withEdges(new THREE.OctahedronGeometry(0.32, 0)), relicMat);
    light.position.y = 1.55;
    ch.add(light);
    core.add(ch);
    spin.push([ch, 0.3]);
  } else if (T.core === 'lyre') {
    // Lyra: the Harp of Vega, two curving arms, a crossbar and its strings, Vega over it
    const ly = new THREE.Group();
    for (const s of [-1, 1]) {
      const arm = new THREE.Mesh(withEdges(new THREE.TorusGeometry(1.2, 0.14, 6, 24, Math.PI * 0.7)), relicMat);
      arm.rotation.z = s > 0 ? -0.2 : Math.PI + 0.2;
      arm.position.x = s * 0.4;
      ly.add(arm);
    }
    const bar = new THREE.Mesh(withEdges(new THREE.BoxGeometry(2.6, 0.18, 0.18)), relicMat);
    bar.position.y = 1.05;
    ly.add(bar);
    for (let i = 0; i < 5; i++) {
      const st = new THREE.Mesh(withEdges(new THREE.BoxGeometry(0.05, 1.7, 0.05), false), relicMat);
      st.position.set(-0.6 + i * 0.3, 0.2, 0);
      ly.add(st);
    }
    const star = new THREE.Mesh(withEdges(new THREE.OctahedronGeometry(0.35, 0)), relicMat);
    star.position.y = 1.7;
    ly.add(star);
    core.add(ly);
    spin.push([ly, 0.3]);
  } else if (T.core === 'coil') {
    // Draco: a serpent of scales knotted round the pole star, a crown of frozen horns over it
    const co = new THREE.Group();
    co.add(new THREE.Mesh(withEdges(new THREE.TorusKnotGeometry(1.15, 0.2, 72, 6, 2, 3)), relicMat));
    co.add(new THREE.Mesh(withEdges(new THREE.OctahedronGeometry(0.45, 0)), relicMat));
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * TAU, h = new THREE.Mesh(withEdges(new THREE.ConeGeometry(0.15, 0.7, 5)), relicMat);
      h.position.set(Math.cos(a) * 0.8, 1.75, Math.sin(a) * 0.8);
      co.add(h);
    }
    core.add(co);
    spin.push([co, 0.35]);
  } else if (T.core === 'twin') {
    // the twin stars: the bright giant and the little white dwarf turning round each other, a ring of
    // the tide under them
    const tw = new THREE.Group();
    const big = new THREE.Mesh(withEdges(new THREE.IcosahedronGeometry(1.1, 1)), relicMat);
    big.position.x = -0.5;
    const small = new THREE.Mesh(withEdges(new THREE.IcosahedronGeometry(0.45, 0)), relicMat);
    small.position.x = 1.7;
    tw.add(big, small);
    const tide = new THREE.Mesh(withEdges(new THREE.TorusGeometry(2.2, 0.12, 4, 40), false), relicMat);
    tide.rotation.x = Math.PI / 2;
    tide.position.y = -1.1;
    core.add(tw, tide);
    spin.push([tw, 0.5]);
  } else if (T.core === 'prism') {
    // a prism of seven points: a tall crystal, six shorter round it, like the Sisters round Alcyone
    const pr = new THREE.Group();
    pr.add(new THREE.Mesh(withEdges(new THREE.OctahedronGeometry(1.2, 0).scale(1, 2.2, 1)), relicMat));
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU, s = new THREE.Mesh(withEdges(new THREE.OctahedronGeometry(0.5, 0).scale(1, 2, 1)), relicMat);
      s.position.set(Math.cos(a) * 1.9, (i % 2 ? 0.4 : -0.3), Math.sin(a) * 1.9);
      pr.add(s);
    }
    core.add(pr);
    spin.push([pr, 0.3]);
  } else if (T.core === 'ringed') {
    // a ringed world, its rings tilted, the Hexagon crowning its pole
    const sat = new THREE.Group();
    sat.add(new THREE.Mesh(withEdges(new THREE.IcosahedronGeometry(1.3, 1)), relicMat));
    const rg = new THREE.Mesh(withEdges(new THREE.TorusGeometry(2.4, 0.2, 4, 40), false), relicMat);
    rg.rotation.x = Math.PI / 2 - 0.45;
    sat.add(rg);
    const hex = new THREE.Mesh(withEdges(new THREE.CylinderGeometry(0.55, 0.55, 0.14, 6)), relicMat);
    hex.position.y = 1.32;
    sat.add(hex);
    core.add(sat);
    spin.push([sat, 0.25]);
  } else {
    const cr = new THREE.Mesh(withEdges(new THREE.OctahedronGeometry(2.4, 0).scale(1, 1.9, 1)), relicMat);
    core.add(cr);
    spin.push([cr, 0.4]);
  }
  g.add(core);

  // rings of light round it, each turning on its own tilt: one whole, one of runes
  const ringMat = (dash) => new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    uniforms: { uOn: U.uOn, uC: { value: new THREE.Color(T.aura) }, uDash: { value: dash } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform float uOn; uniform vec3 uC; uniform float uDash; varying vec2 vUv;
      void main(){ float d = uDash > 0.5 ? step(0.42, fract(vUv.x * 40.0)) * (0.6 + 0.4 * step(0.8, fract(vUv.x * 5.0 + 0.1))) : 1.0;
        gl_FragColor = vec4(uC * (0.8 + 0.6 * uOn), d * (0.25 + 0.5 * uOn)); }`,
  });
  const rings = [];
  for (const [rad, tube, dash, tilt] of [[5.6, 0.1, 0, 0.5], [6.6, 0.16, 1, -0.75]]) {
    const holder = new THREE.Group();
    holder.rotation.set(tilt, 0, tilt * 0.5);
    const m = new THREE.Mesh(new THREE.TorusGeometry(rad, tube, 6, 120), ringMat(dash));
    holder.add(m);
    const turn = new THREE.Group(); // the tilted ring also wheels slowly round the relic
    turn.add(holder);
    core.add(turn);
    rings.push({ m, turn });
  }

  // its aura: a soft glow round it, breathing
  const aura = new THREE.Sprite(new THREE.SpriteMaterial({ map: softDot(), color: new THREE.Color(T.aura), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.5 }));
  aura.scale.setScalar(17);
  core.add(aura);

  // the motes
  const N = 30, aS = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) aS.set([i / N + Math.random() * 0.03, Math.random() * TAU, Math.random()], i * 3);
  const mg = new THREE.BufferGeometry();
  mg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3));
  mg.setAttribute('aS', new THREE.BufferAttribute(aS, 3));
  mg.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 13, 0), 18);
  const MU = { uTime: U.uTime, uOn: U.uOn, uH: { value: 800 }, uSpd: { value: 1 }, uC: { value: new THREE.Color(T.aura).multiplyScalar(1.6) }, uMap: { value: softDot() } };
  const motes = new THREE.Points(mg, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: MU, vertexShader: MOTE_VERT,
    fragmentShader: 'uniform sampler2D uMap; uniform vec3 uC; varying float vA; void main(){ vec4 t = texture2D(uMap, gl_PointCoord); gl_FragColor = vec4(uC * t.rgb, t.a * vA); }',
  }));
  g.add(motes);

  // the thread of light rising high over it, so it is seen from far off
  const BU = { uTime: U.uTime, uOn: U.uOn, uAura: { value: new THREE.Color(T.aura) } };
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.8, 64, 10, 1, true).translate(0, 32, 0), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: BU,
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: BEAM_FRAG,
  }));
  g.add(beam);

  // a ring of light running out over the ground from the dais
  const pulseMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(T.aura), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  const pulse = new THREE.Mesh(new THREE.RingGeometry(10.6, 11.2, 64).rotateX(-Math.PI / 2), pulseMat);
  pulse.position.y = 0.4;
  g.add(pulse);

  const auraCol = new THREE.Color(T.aura), edgeCol = new THREE.Color(T.edge), tmp = new THREE.Color();
  const ph = Math.random();
  let spinT = 0, on = 0;
  return {
    group: g,
    top, // the height of the dais (where the relic stands)
    beam, // its own thread of light (hidden when the world's relics are joined in a star)
    aura: U.uAura.value, // its colour now (kept up to date by update)
    get level() { return on; }, // how awake it is, 0 to 1
    // state: 'sealed' (its world not yet open) | 'dormant' (a sacred place with no stage) |
    // 'locked' | 'open' | 'won'; chosen: this stage is the one picked; h: the drawing buffer's
    // height in pixels (for the motes' size)
    update(t, dt, state, chosen, h, accent) {
      const goal = state === 'sealed' ? 0.16 : state === 'locked' ? 0.3 : state === 'dormant' ? 0.55 : 1;
      on = damp(on, goal, 2.5, dt);
      U.uOn.value = on;
      U.uTime.value = t + ph * 40;
      MU.uH.value = h || 800;
      // the world's aura always (a hidden stage keeps its own colour); won, its edges, its whole
      // ring and the lines of its figure turn gold
      const won = state === 'won';
      const col = accent ? tmp.set(accent) : auraCol;
      U.uAura.value.copy(col);
      U.uEdge.value.copy(won ? _gold : edgeCol);
      SU.uAura.value.copy(col);
      SU.uGold.value.copy(won ? _gold : edgeCol);
      BU.uAura.value.copy(col);
      MU.uC.value.copy(won ? _gold : col).multiplyScalar(1.3);
      rings[0].m.material.uniforms.uC.value.copy(won ? _gold : col);
      rings[1].m.material.uniforms.uC.value.copy(col);
      aura.material.color.copy(col);
      pulseMat.color.copy(col);
      const spd = (state === 'sealed' ? 0.25 : state === 'dormant' ? 0.6 : 1) * (chosen ? 3 : 1);
      MU.uSpd.value = state === 'sealed' ? 0.3 : state === 'dormant' ? 0.7 : 1;
      spinT += dt * spd;
      for (const [o, k] of spin) o.rotation.y = spinT * k;
      // the broken world's pieces drift apart, and come back together (wider the more awake it is)
      if (shardsOf) {
        const gap = (0.25 + 0.75 * on) * (0.5 + 0.5 * Math.sin(t * 0.7 + ph * 6)) * 0.9;
        for (const m of shardsOf) m.position.copy(m.userData.dir).multiplyScalar(gap);
      }
      rings[0].m.rotation.z = spinT * 0.5;
      rings[1].m.rotation.z = -spinT * 0.32;
      rings[0].turn.rotation.y = spinT * 0.22;
      rings[1].turn.rotation.y = -spinT * 0.15;
      core.position.y = 12 + Math.sin(t * 1.3 + ph * 6) * 0.7;
      aura.material.opacity = (0.1 + 0.2 * on) * (0.85 + 0.15 * Math.sin(t * 2 + ph * 5));
      const k = (t * (chosen ? 0.9 : 0.4) + ph) % 1;
      pulse.scale.setScalar(1 + k * (chosen ? 1.6 : 1.0));
      pulseMat.opacity = (1 - k) * 0.4 * on;
    },
  };
}
