// COPIED from Sealwatch src/herokit.js by tools/port-sw.mjs: do not edit here (edit Sealwatch's, or the patch in port-sw.mjs).
// The hero kit (2026-12-05): what a hero made the new way needs, shared, so each hero is only its own design. A hero is
// sculpted in pieces (surfaces: skin, metal, cloth, light, soft light, two-sided cloth, hair), the pieces are tied to a
// skeleton by rules (the suit, skin and hair bend across joints; each plate, ring and light follows one bone) and become a
// few skinned meshes. Arms and legs stay children of the body at their joints, so the game's holding (rigHold, reach) and
// Domeworlds' animateHero work on them. Lyra (lyraSkin.js) was the first, made before this kit; Sera is the first from it.
import * as THREE from 'three';
import { P, cyl, ball, lit } from './skinart.js';
import { ss, knot, tint, sculpt, sculptSteps, runSteps } from './skinsculpt.js';
export { runSteps };

const PI = Math.PI;
const _e = new THREE.Color();
export const HS = [0, 0.08, 0.2, 0.33, 0.5, 0.66, 0.8, 0.9, 0.96, 1];
let _M = null;
export const mats = () => _M || (_M = withBent({
  sk: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.05 }),
  ar: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.3, metalness: 0.55 }),
  cl: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, metalness: 0.05 }),
  cl2: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.58, metalness: 0.05, side: THREE.DoubleSide }),
  hair: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0.06, side: THREE.DoubleSide }),
  gl: new THREE.MeshBasicMaterial({ vertexColors: true }),
  soft: new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }),
}));
// glb: lights that bend with the cloth they sit on (the gl material, but not tied to one bone: a robe's hem line moving with
// the legs inside it, 2026-12-05)
function withBent(m) { m.glb = m.gl; m.arb = m.ar; return m; } // (arb: gold or metal that bends with the cloth it is sewn on, as embroidery: Aurel's cape)
export const kit = () => ({ sk: [], ar: [], cl: [], cl2: [], hair: [], gl: [], glb: [], arb: [], soft: [] });
export function fuseAll(list) {
  let n = 0; for (const g of list) n += g.attributes.position.count;
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3); let at = 0;
  for (const g0 of list) { const g = g0.index ? g0.toNonIndexed() : g0; if (!g.attributes.normal) g.computeVertexNormals(); pos.set(g.attributes.position.array, at); nor.set(g.attributes.normal.array, at); col.set(g.attributes.color.array, at); at += g.attributes.position.count * 3; }
  const out = new THREE.BufferGeometry(); out.setAttribute('position', new THREE.BufferAttribute(pos, 3)); out.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); out.setAttribute('color', new THREE.BufferAttribute(col, 3)); out.computeBoundingSphere(); return out;
}
// a thin four-sided rod from a to b
const _up = new THREE.Vector3(0, 1, 0), _dv = new THREE.Vector3(), _qq = new THREE.Quaternion(), _ee = new THREE.Euler();
export function stroke(a, b, r, color) { _dv.subVectors(b, a); const L = _dv.length(); _ee.setFromQuaternion(_qq.setFromUnitVectors(_up, _dv.normalize()), 'ZYX'); return P(cyl(r, r, L + r, 4), color, [(a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2], [_ee.x, _ee.y, _ee.z]); }
// a tube along a curve narrowing toward its end, smooth, painted along its length (locks, ribbons)
export function tube(curve, r, segs, end, radial, c1, c2) {
  const g = new THREE.TubeGeometry(curve, segs, r, radial, false), p = g.attributes.position, uv = g.attributes.uv, cc = new THREE.Vector3(), vv = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { const t = uv.getX(i); curve.getPointAt(t, cc); vv.fromBufferAttribute(p, i).sub(cc).multiplyScalar(1 - (1 - end) * t).add(cc); p.setXYZ(i, vv.x, vv.y, vv.z); }
  g.computeVertexNormals(); const out = g.toNonIndexed(), q = out.attributes.position, col = new Float32Array(q.count * 3), u2 = out.attributes.uv;
  for (let i = 0; i < q.count; i++) { tint(_e, c1, c2, u2.getX(i)); col.set([_e.r, _e.g, _e.b], i * 3); }
  out.setAttribute('color', new THREE.BufferAttribute(col, 3)); out.deleteAttribute('uv'); return out;
}

// ---- a trunk from its widths (wx) and depths in front (fz) and behind (bz) between heights y0 (crotch) and y1 (neck)
export function trunk(o) {
  const at = (h, a, off = 0) => { h = Math.max(0, Math.min(1, h)); const ca = Math.cos(a), fr = ss(-0.3, 0.3, ca); const rx = knot(HS, o.wx, h), rz = knot(HS, o.bz, h) + (knot(HS, o.fz, h) - knot(HS, o.bz, h)) * fr; return [Math.sin(a) * (rx + off), o.y0 + h * (o.y1 - o.y0), ca * (rz + off)]; };
  const body = (paint) => sculpt(new THREE.CylinderGeometry(1, 1, 1, 28, 18, true), (v, u) => { const p = at(u.y + 0.5, Math.atan2(u.x, u.z)); v.set(p[0], p[1], p[2]); return 0; }, paint);
  // a shell round the trunk between two heights, out by off; bulge(a, h) swells it; t0 / tl: an arc (0 is the front)
  const shell = (hA, hB, off, paint, bulge = null, t0 = 0, tl = 2 * PI, flare = 0, seg = 28) => sculpt(new THREE.CylinderGeometry(1, 1, 1, seg, 7, true, t0, tl), (v, u) => {
    const t = u.y + 0.5, h = hA + t * (hB - hA), a = Math.atan2(u.x, u.z), p = at(h, a, off + (bulge ? bulge(a, h) : 0) + flare * (1 - t) * (1 - t)); v.set(p[0], p[1], p[2]); return 0;
  }, (c, v, u) => paint(c, v, u.y + 0.5, Math.atan2(u.x, u.z)));
  return { at, body, shell };
}

// ---- a face: centre hc, radii hr. Sockets, a small nose, a mouth, a chin, cheekbones. at(v, u, full) puts a point of the
// unit ball u on it (full: with the features cut in); eyes(): almond eyes of light that glow softly, a halo round each,
// a fine lid line above them (the user: "make her eyes glow, but nicely")
export function face(o) {
  const hc = o.hc, hr = o.hr;
  const at = (v, u, full) => {
    let x = u.x * hr[0], y = u.y * hr[1], z = u.z * hr[2], k = 0, dent = 0;
    const low = ss(-0.15, -1, u.y), front = ss(0.2, 0.8, u.z);
    x *= 1 - (o.chin ?? 0.36) * low; z *= u.z > 0 ? 1 - 0.12 * low : 1 - 0.3 * low; y -= 0.012 * low * front; z += 0.008 * low * front;
    if (full) {
      for (const s of [1, -1]) { const q = Math.hypot(u.x - s * 0.34, u.y + 0.02); dent += 0.006 * (1 - ss(0.05, 0.18, q)) * front; k = Math.max(k, 0.22 * (1 - ss(0.06, 0.16, q)) * front); dent -= 0.004 * (1 - ss(0, 0.2, Math.hypot(u.x - s * 0.42, u.y + 0.25))) * front; }
      dent -= 0.007 * (1 - ss(0, 0.07, Math.abs(u.x))) * ss(-0.32, -0.12, u.y) * (1 - ss(-0.12, 0.0, u.y)) * front;
      const m = (1 - ss(0.005, 0.025, Math.abs(u.y + 0.46))) * (1 - ss(0.12, 0.2, Math.abs(u.x))) * front; k = Math.max(k, 0.45 * m); dent += 0.0015 * m;
      dent -= 0.003 * (1 - ss(0, 0.06, Math.abs(u.y - 0.16))) * front * (1 - ss(0.3, 0.6, Math.abs(u.x)));
    }
    v.set(hc[0] + x - u.x * dent, hc[1] + y - u.y * dent, hc[2] + z - u.z * dent); return k;
  };
  const skin = () => sculpt(new THREE.SphereGeometry(1, 30, 22), (v, u) => at(v, u, true), (c, v, u, k) => { tint(c, o.skin, o.skin2, 0.25 * ss(0.3, -1, u.y) + 0.1 * ss(0, -1, u.z)); c.lerp(_e.set(o.blush), 0.32 * (1 - ss(0.05, 0.2, Math.hypot(Math.abs(u.x) - 0.42, u.y + 0.22))) * ss(0.3, 0.7, u.z)); c.lerp(_e.set(o.crease), k); });
  const eyes = (into, eo = {}) => { // (eo.lids false: no lid lines; the user had them taken off Rigel)
    for (const s of [1, -1]) {
      const E = new THREE.Vector3(s * 0.34, -0.02, 0.94).normalize(), p = new THREE.Vector3(); at(p, E, true);
      const place = (g, out) => { g.rotateZ(s * 0.1); g.rotateY(s * 0.33); g.translate(p.x + E.x * out, p.y + E.y * out, p.z + E.z * out); return g; };
      // the eye: a bright core fading to the colour of her light at the rim, almond shaped
      into.gl.push(place(sculpt(new THREE.SphereGeometry(1, 16, 10), (v, u) => { const lid = u.y > 0 ? 1 : 0.8; v.set(u.x * 0.024, u.y * 0.012 * lid * (1 - 0.35 * u.x * u.x), u.z * 0.006); return 0; }, (c, v, u) => { const r = Math.hypot(u.x * 1.1, u.y * 2); c.copy(lit(0xffffff, 1.9)).lerp(_e.copy(lit(o.eye, 1.7)), ss(0.15, 0.6, r)).lerp(_e.copy(lit(o.eye2, 1.15)), ss(0.6, 1, r)); }), -0.001));
      // a soft halo of light round it (additive: its rim fades to nothing)
      into.soft.push(place(sculpt(new THREE.SphereGeometry(1, 14, 8), (v, u) => { v.set(u.x * 0.036, u.y * 0.021, u.z * 0.004); return 0; }, (c, v, u) => c.copy(lit(o.eye, 0.42)).multiplyScalar(Math.pow(Math.max(0, 1 - Math.hypot(u.x, u.y)), 1.6))), 0.004));
      // the line of the lid above it, and a glint
      if (eo.lids !== false) into.sk.push(place(sculpt(new THREE.TorusGeometry(0.025, 0.002, 4, 12, PI * 0.56), () => 0, (c) => c.set(o.lash)).rotateZ(PI * 0.22).translate(0, 0.002, 0), 0.002));
      into.gl.push(P(ball(0.0035, 6, 4), lit(0xffffff, 2.4), [p.x + E.x * 0.004 - s * 0.007, p.y + 0.004, p.z + E.z * 0.004]));
    }
  };
  // eyebrows (the user, on Rigel: "his eyebrows?"): a tapered arch of hair over each eye, thick at the inner end, lying a
  // hair's breadth off the skin, its colour stroked like hair; o: { c, c2 (darker), lift (higher), arch, w (thickness), tilt }
  const brows = (into, o2 = {}) => {
    const lift = o2.lift ?? 0, arch = o2.arch ?? 0.045, W = o2.w ?? 0.07, tilt = o2.tilt ?? 0, HCv = new THREE.Vector3(hc[0], hc[1], hc[2]), q = new THREE.Vector3(), d = new THREE.Vector3();
    for (const s of [1, -1]) into.cl2.push(sculpt(new THREE.PlaneGeometry(1, 1, 12, 2), (v, u) => {
      const t = u.x + 0.5, w = u.y * s, thick = W * (1 - t) + W * 0.38 * t;
      const x = s * (0.15 + 0.36 * t), y = 0.165 + lift + arch * Math.sin(PI * (0.12 + 0.78 * t)) - tilt * t + w * thick * (1 - 0.3 * t);
      d.set(x, y, Math.sqrt(Math.max(0.05, 1 - x * x - y * y))).normalize(); at(q, d, true); v.copy(q).addScaledVector(q.clone().sub(HCv).normalize(), 0.0016 + 0.0012 * (1 - Math.abs(u.y) * 2)); return 0;
    }, (c, v, u) => { tint(c, o2.c ?? 0x2a2438, o2.c2 ?? 0x15111f, 0.3 + 0.4 * Math.pow(Math.abs(Math.sin(u.x * 60 + u.y * 9)), 3) + 0.2 * (u.x + 0.5)); }));
  };
  return { at, skin, eyes, brows, hc, hr };
}

// ---- hair as ONE mesh: a ball turned so its pole sits at the tie (direction tie), drawn out round the pole into the tail
// along a curve, lying on the skull as the cap up to the hairline (hl(ph): its height round the head, 0 the front), and
// (capOff(k, dir): how far the cap stands off the skull, k 0 at the tie to 1 at the hairline, dir the way out from the head)
// hanging past the hairline (hang(ph, el0) gives the elevation each part of the edge hangs down to). section(f, s) shapes
// the tail's cross-section (radius multipliers in its own x and y); paint(c, s, q, f) colours it
export function oneHair(o) { return runSteps(oneHairSteps(o)); }
export function* oneHairSteps(o) { // (the same, in small steps)
  const { fc, tie, curve, hl, hang } = o, TT = tie.clone().normalize(), N1 = new THREE.Vector3(1, 0, 0), N2 = new THREE.Vector3().crossVectors(N1, TT).normalize();
  const dirAt = (th, f) => new THREE.Vector3().copy(TT).multiplyScalar(Math.cos(th)).addScaledVector(N1, Math.sin(th) * Math.cos(f)).addScaledVector(N2, Math.sin(th) * Math.sin(f));
  const surf = (d, off) => { const p = new THREE.Vector3(); fc.at(p, d, false); return p.addScaledVector(d, off); };
  const ALPHA = o.alpha ?? 0.42, NT = 160, THH = new Float32Array(NT + 1);
  for (let i = 0; i <= NT; i++) { const f = (i / NT) * 2 * PI; let th = ALPHA; for (; th < PI - 0.02; th += 0.004) { const d = dirAt(th, f); if (d.y < hl(Math.atan2(d.x, d.z))) break; } THH[i] = th; if (i % 20 === 19) yield; }
  const thH = (f) => { const x = ((((f / (2 * PI)) % 1) + 1) % 1) * NT, i = Math.floor(x), t = x - i; return THH[i] + (THH[Math.min(NT, i + 1)] - THH[i]) * t; };
  const capOff = o.capOff || ((k) => 0.006 + 0.016 * (1 - ss(0.88, 1, k)) + 0.012 * ss(0.35, 0, k));
  const XA = new THREE.Vector3(1, 0, 0), _tg = new THREE.Vector3(), _ta = new THREE.Vector3(), _tb = new THREE.Vector3();
  const TA = o.tailShare ?? 0.3 * PI, QC = 0.8, polar = (u) => Math.acos(Math.max(-1, Math.min(1, u.y))), azim = (u) => Math.atan2(u.z, u.x);
  const R = o.radius || ((s) => 0.053 * (1 - 0.86 * Math.pow(s, 1.15)) * (1 + 0.26 * Math.exp(-(((s - 0.1) / 0.07) ** 2))));
  const geo = yield* sculptSteps(new THREE.SphereGeometry(1, o.w || 64, o.h || 54, 0, 2 * PI, 0, PI - 0.002), (v, u) => {
    const th = polar(u), f = azim(u);
    if (th < TA) {
      const s = 1 - th / TA, d0 = dirAt(ALPHA, f), ring = surf(d0, capOff(0, d0));
      curve.getTangentAt(Math.min(0.999, s), _tg); _ta.copy(XA).addScaledVector(_tg, -XA.dot(_tg)).normalize(); _tb.crossVectors(_ta, _tg);
      const [mx, my, dx] = o.section ? o.section(f, s) : [1, 1, 0], r = R(s);
      const tp = curve.getPointAt(s).addScaledVector(_ta, r * Math.cos(f) * mx + dx).addScaledVector(_tb, r * Math.sin(f) * my);
      v.copy(ring).lerp(tp, ss(0, 0.14, s)); return 0;
    }
    const q = (th - TA) / (PI - TA), H0 = thH(f);
    if (q <= QC) { const k = q / QC, d = dirAt(ALPHA + k * (H0 - ALPHA), f); v.copy(surf(d, capOff(k, d))); return 0; }
    const w = (q - QC) / (1 - QC), dH = dirAt(H0, f), ph = Math.atan2(dH.x, dH.z), el0 = Math.asin(Math.max(-1, Math.min(1, dH.y)));
    const [eT, sweep, fx, fz] = hang(ph, el0); /* (fx, fz: how far a falling lock moves out and forward per metre it falls, so long locks can lie over the breast) */ let el = el0 - w * Math.max(0.07, el0 - eT), drop = 0; const az = ph + (sweep || 0) * w;
    if (el < -0.6) { drop = (-0.6 - el) * 0.135; el = -0.6; }
    const d = new THREE.Vector3(Math.cos(el) * Math.sin(az), Math.sin(el), Math.cos(el) * Math.cos(az));
    v.copy(surf(d, capOff(1, dH) - 0.006 * w)); v.y -= drop; if (fx || fz) { v.x += (fx || 0) * drop; v.z += (fz || 0) * drop; } return 0;
  }, (c, v, u) => { const th = polar(u), f = azim(u); o.paint(c, th < TA ? 1 - th / TA : -1, th < TA ? 0 : (th - TA) / (PI - TA), f); });
  return { geo, curve, tieP: surf(TT, capOff(0, TT)) };
}

// ---- tie gathered pieces to bones. pieces: { g, key (surface), rule (a name in rules), off (Vector3 or null) }; rules:
// name -> (x, y, z) -> [[bone, weight], ...] in the piece's own space. Plates, rings and lights (ar, gl, soft) follow one
// bone, chosen by the piece's middle; the rest bend by the rule at every point. One skinned mesh per surface
// tie each point of the pieces to its bones: per surface (key), positions, normals, colours, and the four strongest bones of
// each point with their weights (rules[piece.rule](x, y, z) gives [[bone, weight], ...]; hard surfaces follow one bone,
// picked at the piece's middle). Made lean 2026-12-05 (buffers made once at their size, no arrays per point): same result
export function packSkin(pieces, rules, NAMES, HARD) { return runSteps(packSkinSteps(pieces, rules, NAMES, HARD)); }
export function* packSkinSteps(pieces, rules, NAMES, HARD = { ar: true, gl: true, soft: true }) { // (the same, in small steps)
  const IDX = Object.fromEntries(NAMES.map((nm, i) => [nm, i])), pack = {};
  const geos = []; for (const pc of pieces) { const g = pc.g.index ? pc.g.toNonIndexed() : pc.g; if (!g.attributes.normal) g.computeVertexNormals(); geos.push(g); if (geos.length % 12 === 0) yield; }
  pieces.forEach((pc, k) => { const o = pack[pc.key] || (pack[pc.key] = { n: 0, at: 0 }); o.n += geos[k].attributes.position.count; });
  for (const key in pack) { const o = pack[key], n = o.n; o.pos = new Float32Array(n * 3); o.nor = new Float32Array(n * 3); o.col = new Float32Array(n * 3); o.si = new Uint16Array(n * 4); o.sw = new Float32Array(n * 4); }
  const tb = [0, 0, 0, 0], tw = [0, 0, 0, 0];
  for (let k = 0; k < pieces.length; k++) {
    const pc = pieces[k], g = geos[k], rule = rules[pc.rule], Pa = g.attributes.position, Na = g.attributes.normal, Ca = g.attributes.color, n = Pa.count, o = pack[pc.key], off = pc.off;
    const ox = off ? off.x : 0, oy = off ? off.y : 0, oz = off ? off.z : 0;
    let hard = -1;
    if (HARD[pc.key]) { let cx = 0, cy = 0, cz = 0; for (let i = 0; i < n; i++) { cx += Pa.getX(i); cy += Pa.getY(i); cz += Pa.getZ(i); } const w = rule(cx / n, cy / n, cz / n); let m = w[0]; for (const e of w) if (e[1] > m[1]) m = e; hard = IDX[m[0]]; }
    for (let i = 0; i < n; i++) {
      const j = o.at + i, x = Pa.getX(i), y = Pa.getY(i), z = Pa.getZ(i);
      o.pos[j * 3] = x + ox; o.pos[j * 3 + 1] = y + oy; o.pos[j * 3 + 2] = z + oz;
      o.nor[j * 3] = Na.getX(i); o.nor[j * 3 + 1] = Na.getY(i); o.nor[j * 3 + 2] = Na.getZ(i);
      o.col[j * 3] = Ca.getX(i); o.col[j * 3 + 1] = Ca.getY(i); o.col[j * 3 + 2] = Ca.getZ(i);
      if (hard >= 0) { o.si[j * 4] = hard; o.sw[j * 4] = 1; continue; }
      const w = rule(x, y, z); let c = 0, tot = 0;
      for (const e of w) { // the four strongest, strongest first, ties kept in order (as the sort did)
        const v = e[1]; if (!(v > 1e-4)) continue;
        let q; if (c < 4) q = c++; else { if (v <= tw[3]) continue; q = 3; }
        while (q > 0 && tw[q - 1] < v) { tw[q] = tw[q - 1]; tb[q] = tb[q - 1]; q--; }
        tw[q] = v; tb[q] = IDX[e[0]];
      }
      for (let q = 0; q < c; q++) tot += tw[q]; tot = tot || 1;
      for (let q = 0; q < 4; q++) { o.si[j * 4 + q] = q < c ? tb[q] : 0; o.sw[j * 4 + q] = q < c ? tw[q] / tot : 0; }
      if (i % 2500 === 2499) yield;
    }
    o.at += n; yield;
  }
  return pack;
}
// one skinned mesh per surface
export function skinBody(group, body, B, pieces, rules) { return runSteps(skinBodySteps(group, body, B, pieces, rules)); }
export function* skinBodySteps(group, body, B, pieces, rules) { // (the same, in small steps)
  const NAMES = Object.keys(B), pack = yield* packSkinSteps(pieces, rules, NAMES);
  group.updateMatrixWorld(true);
  const skel = new THREE.Skeleton(NAMES.map((nm) => B[nm])), M = mats();
  for (const key in pack) { skinMeshes(pack[key], M[key], skel, body); yield; }
  return skel;
}
export function skinGeo(o, a = 0, b = o.pos.length / 3) { // (points a to b of a packed surface)
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(o.pos.subarray(a * 3, b * 3), 3)); geo.setAttribute('normal', new THREE.BufferAttribute(o.nor.subarray(a * 3, b * 3), 3)); geo.setAttribute('color', new THREE.BufferAttribute(o.col.subarray(a * 3, b * 3), 3));
  geo.setAttribute('skinIndex', new THREE.BufferAttribute(o.si.subarray(a * 4, b * 4), 4)); geo.setAttribute('skinWeight', new THREE.BufferAttribute(o.sw.subarray(a * 4, b * 4), 4)); geo.computeBoundingSphere(); return geo;
}
// a packed surface as skinned meshes of at most about `max` points, whole triangles each: a big surface (Kael's armour, 38k
// points) is then sent to the graphics card a mesh a frame, not in one long frame (2026-12-05, measured on the iPhone)
export function skinMeshes(o, mat, skel, body, max = 12000) {
  const n = o.pos.length / 3, step = Math.ceil(n / Math.ceil(n / max) / 3) * 3, out = [];
  for (let a = 0; a < n; a += step) { const sm = new THREE.SkinnedMesh(skinGeo(o, a, Math.min(n, a + step)), mat); sm.frustumCulled = false; body.add(sm); sm.bind(skel); out.push(sm); }
  return out;
}
// the usual skeleton: hips, spine, chest, head; arms (upper, fore at 0.2784 like HERO_ARM's elbow, hand) and legs (thigh, shin,
// foot) as children of the body at the given joints. Returns the bones and the standard rules for torso, arms and legs
export function skeleton(body, o) {
  const B = {}, bone = (name, parent, x, y, z) => { const b = new THREE.Bone(); b.name = name; b.position.set(x, y, z); parent.add(b); B[name] = b; return b; };
  bone('hips', body, 0, o.hip, 0); bone('spine', B.hips, 0, o.spine - o.hip, 0); bone('chest', B.spine, 0, o.chest - o.spine, 0); bone('head', B.chest, 0, o.neck - o.chest, 0);
  const knee = -o.hip * 0.48, ank = -o.hip * 0.9;
  for (const [s, n] of [[-1, 'L'], [1, 'R']]) {
    bone('arm' + n, body, s * o.sx, o.sy, 0); bone('fore' + n, B['arm' + n], 0, -0.2784, 0); bone('hand' + n, B['fore' + n], 0, -0.2216, 0);
    bone('leg' + n, body, s * o.lx, o.hip, 0); bone('shin' + n, B['leg' + n], 0, knee, 0); bone('foot' + n, B['shin' + n], 0, ank - knee, 0);
  }
  const lo = o.spine - 0.06, lo2 = o.spine + 0.06, hi = o.chest - 0.08, hi2 = o.chest + 0.04;
  const rules = {
    torso: (x, y) => { const wH = ss(o.neck - 0.03, o.neck + 0.04, y) * (1 - ss(0.14, 0.2, Math.abs(x))), a = ss(lo, lo2, y), b = ss(hi, hi2, y), w = 1 - wH; return [['hips', w * (1 - a)], ['spine', w * a * (1 - b)], ['chest', w * a * b], ['head', wH]]; },
  };
  for (const n of ['L', 'R']) {
    rules['leg' + n] = (x, y) => { const k = ss(knee + 0.05, knee - 0.04, y), f = ss(ank + 0.03, ank - 0.03, y); return [['leg' + n, 1 - k], ['shin' + n, k * (1 - f)], ['foot' + n, k * f]]; };
    rules['arm' + n] = (x, y) => { const e = ss(-0.24, -0.31, y), h = ss(-0.48, -0.53, y); return [['arm' + n, 1 - e], ['fore' + n, e * (1 - h)], ['hand' + n, e * h]]; };
  }
  return { B, bone, rules, knee, ank };
}
