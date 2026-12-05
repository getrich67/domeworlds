// COPIED from Sealwatch src/lyraSkin.js by tools/port-sw.mjs: do not edit here (edit Sealwatch's, or the patch in port-sw.mjs).
// Lyra WITH A SKELETON (2026-12-05, a trial: made from lyra.js by a script; lyra.js is the same Lyra without bones).
// Lyra, drawn closer to life (Sealwatch's own; the Domeworlds copy in dw/heroes.js stays as it is, and render.js uses
// this one in its place). The same star knight: pale blue armour edged in gold over a navy suit, lines of cyan light,
// a cyan cape, pale gold hair with a long tail, glowing eyes, a gold halo and a crystal circling her; now sculpted:
// a face, a breastplate with a star, plates at the hips, slim pauldrons, vambraces and greaves, gloved hands and boots.
// The rig is the Domeworlds one (body, legs, arms, cape, halo, crystal, ring), so animateHero moves her unchanged.
import * as THREE from 'three';
import { P, taper, both, cyl, ball, ring, lathe, lit, oct } from './skinart.js';
import { part, ss, knot, tint, sculpt, inside, noise } from './skinsculpt.js';

const PI = Math.PI, H = PI / 2, HS = [0, 0.08, 0.2, 0.33, 0.5, 0.66, 0.8, 0.9, 0.96, 1];
const _e = new THREE.Color();
const K0 = { armor: 0x9cc2f4, armor2: 0x5c84c4, gold: 0xe6bf62, gold2: 0x9a7330, suit: 0x1d2654, suit2: 0x0f1530, skin: 0xd6e4f6, skin2: 0x9fb4d4, blush: 0xe8c8d8, hair: 0xffe6a8, hair2: 0xc89a4a, cape: 0x16b8dc, cape2: 0x0a5a7a, glow: 0x6fe7ff, halo: 0xffd27a, crease: 0x0a0e1e, wing: 0x2aa8e8 };
let K = K0;
// a Domeworlds costume's palette over her own colours (the darker tones derived from each)
const _pa = new THREE.Color();
const dk = (hex, k) => _pa.set(hex).multiplyScalar(k).getHex();
function palette(cos) {
  const p = cos && cos.pal;
  if (!p) return K0;
  const o = { ...K0 };
  if (p.armor != null) { o.armor = p.armor; o.armor2 = dk(p.armor, 0.62); }
  if (p.gold != null) { o.gold = p.gold; o.gold2 = dk(p.gold, 0.62); }
  if (p.suit != null) { o.suit = p.suit; o.suit2 = dk(p.suit, 0.55); }
  if (p.hair != null) { o.hair = p.hair; o.hair2 = dk(p.hair, 0.72); }
  if (p.cape != null) { o.cape = p.cape; o.cape2 = dk(p.cape, 0.5); }
  if (p.glow != null) { o.glow = p.glow; o.wing = dk(p.glow, 0.6); }
  if (p.gglow != null) o.halo = p.gglow;
  return o;
}
let _M = null;
const mats = () => _M || (_M = {
  sk: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.05 }),
  ar: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.3, metalness: 0.55 }),
  cl: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, metalness: 0.05 }),
  cape: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.05, side: THREE.DoubleSide }),
  gl: new THREE.MeshBasicMaterial({ vertexColors: true }),
});
const kit = () => ({ sk: [], ar: [], cl: [], gl: [] });
// the hair's own surface: seen from both sides (its fringe and locks hang as one sheet)
let _H = null;
const hairMat = () => _H || (_H = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0.06, side: THREE.DoubleSide }));
let PIECES = null; // while a Lyra is built: the pieces to tie to bones, each with its place and its rule
function fill(group, p, capeSide = false) { const M = mats(); if (PIECES && group.userData.skin) { for (const k of ['sk', 'ar', 'cl', 'gl']) for (const g of p[k]) PIECES.push({ g, key: k === 'cl' && capeSide ? 'cape' : k, rule: group.userData.skin, off: group.userData.off || null }); return; } for (const k of ['sk', 'ar', 'cl', 'gl']) if (p[k].length) group.add(new THREE.Mesh(fuseAll(p[k]), k === 'cl' && capeSide ? M.cape : M[k])); }
function fuseAll(list) {
  let n = 0; for (const g of list) n += g.attributes.position.count;
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3); let at = 0;
  for (const g of list) { if (!g.attributes.normal) g.computeVertexNormals(); pos.set(g.attributes.position.array, at); nor.set(g.attributes.normal.array, at); col.set(g.attributes.color.array, at); at += g.attributes.position.count * 3; g.dispose(); }
  const out = new THREE.BufferGeometry(); out.setAttribute('position', new THREE.BufferAttribute(pos, 3)); out.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); out.setAttribute('color', new THREE.BufferAttribute(col, 3)); out.computeBoundingSphere(); return out;
}
// a thin four-sided rod from a to b (lines of light, the circlet)
const _up = new THREE.Vector3(0, 1, 0), _dv = new THREE.Vector3(), _qq = new THREE.Quaternion(), _ee = new THREE.Euler();
function stroke(a, b, r, color) { _dv.subVectors(b, a); const L = _dv.length(); _ee.setFromQuaternion(_qq.setFromUnitVectors(_up, _dv.normalize()), 'ZYX'); return P(cyl(r, r, L + r, 4), color, [(a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2], [_ee.x, _ee.y, _ee.z]); }
function limb(parent, x, y, z) { const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); return g; }

// paint: armour (pale blue, a sheen, gold at the edges), the suit (navy with a fine weave)
function armor(c, v, edge, shade = 0) { tint(c, K.armor, K.armor2, 0.25 + shade * 0.5 + 0.2 * (noise(v.x * 8, v.y * 8, v.z * 8) - 0.5)); if (edge > 0) c.lerp(_e.set(K.gold), Math.min(1, edge)); }
function suit(c, v, k = 0) { const w = 0.5 + 0.5 * Math.sin(v.y * 160) * Math.sin(v.x * 160 + v.z * 160); tint(c, K.suit, K.suit2, 0.3 + 0.25 * w); c.lerp(_e.set(K.crease), Math.min(1, k)); }

// ---- the trunk: a slim waist, a chest, square shoulders
const Y0 = 0.86, Y1 = 1.53;
const WX = [0.115, 0.15, 0.14, 0.112, 0.118, 0.148, 0.168, 0.162, 0.1, 0.05];
const FZ = [0.085, 0.095, 0.095, 0.085, 0.09, 0.112, 0.118, 0.092, 0.06, 0.045];
const BZ = [0.09, 0.1, 0.09, 0.08, 0.085, 0.095, 0.1, 0.09, 0.06, 0.045];
const at = (h, a, off = 0) => { h = Math.max(0, Math.min(1, h)); const ca = Math.cos(a), fr = ss(-0.3, 0.3, ca); const rx = knot(HS, WX, h), rz = knot(HS, BZ, h) + (knot(HS, FZ, h) - knot(HS, BZ, h)) * fr; return [Math.sin(a) * (rx + off), Y0 + h * (Y1 - Y0), ca * (rz + off)]; };
const chest = (a, h) => 0.012 * (1 - ss(0, 0.2, Math.hypot(Math.abs(Math.sin(a)) - 0.36, h - 0.74))) * ss(-0.3, 0.3, Math.cos(a));
function shell(hA, hB, off, bulge, edges, t0 = 0, tl = 2 * PI, flare = 0, seg = 28) {
  return sculpt(new THREE.CylinderGeometry(1, 1, 1, seg, 7, true, t0, tl), (v, u) => { const t = u.y + 0.5, h = hA + t * (hB - hA), a = Math.atan2(u.x, u.z), p = at(h, a, off + (bulge ? bulge(a, h) : 0) + flare * (1 - t) * (1 - t)); v.set(p[0], p[1], p[2]); return 0; },
    (c, v, u) => { const t = u.y + 0.5; armor(c, v, (edges[0] ? 1 - ss(0, edges[0], t) : 0) + (edges[1] ? ss(1 - edges[1], 1, t) : 0), 0.35 * (0.5 - u.y)); });
}

// ---- the face: origin is the body; the head's centre sits at HC
const HC = [0, 1.668, 0.012], HR = [0.118, 0.142, 0.13];
function face(v, u, full) {
  let x = u.x * HR[0], y = u.y * HR[1], z = u.z * HR[2], k = 0, dent = 0;
  const low = ss(-0.15, -1, u.y), front = ss(0.2, 0.8, u.z);
  x *= 1 - 0.36 * low; z *= u.z > 0 ? 1 - 0.12 * low : 1 - 0.3 * low; y -= 0.012 * low * front; z += 0.008 * low * front; // a small chin
  if (full) {
    for (const s of [1, -1]) { const q = Math.hypot(u.x - s * 0.34, u.y + 0.02); dent += 0.006 * (1 - ss(0.05, 0.18, q)) * front; k = Math.max(k, 0.25 * (1 - ss(0.06, 0.16, q)) * front); dent -= 0.004 * (1 - ss(0, 0.2, Math.hypot(u.x - s * 0.42, u.y + 0.25))) * front; }
    dent -= 0.007 * (1 - ss(0, 0.07, Math.abs(u.x))) * ss(-0.32, -0.12, u.y) * (1 - ss(-0.12, 0.0, u.y)) * front; // the nose
    const m = (1 - ss(0.005, 0.025, Math.abs(u.y + 0.46))) * (1 - ss(0.12, 0.2, Math.abs(u.x))) * front; k = Math.max(k, 0.45 * m); dent += 0.0015 * m; // the mouth
    dent -= 0.003 * (1 - ss(0, 0.06, Math.abs(u.y - 0.16))) * front * (1 - ss(0.3, 0.6, Math.abs(u.x))); // a soft brow
  }
  v.set(HC[0] + x - u.x * dent, HC[1] + y - u.y * dent, HC[2] + z - u.z * dent); return k;
}
// a tube along a curve that narrows toward its end (the tail of hair)
function tail(curve, r, segs, end, radial, c1, c2) {
  const g = new THREE.TubeGeometry(curve, segs, r, radial, false), p = g.attributes.position, uv = g.attributes.uv, cc = new THREE.Vector3(), vv = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { const t = uv.getX(i); curve.getPointAt(t, cc); vv.fromBufferAttribute(p, i).sub(cc).multiplyScalar(1 - (1 - end) * t).add(cc); p.setXYZ(i, vv.x, vv.y, vv.z); }
  g.computeVertexNormals(); const out = g.toNonIndexed(); /* (normals made on the shared points first: smooth strands, not faceted) */ const q = out.attributes.position, col = new Float32Array(q.count * 3), uv2 = out.attributes.uv;
  for (let i = 0; i < q.count; i++) { tint(_e, c1, c2, uv2.getX(i) * 0.7 + 0.15 * Math.sin(uv2.getY(i) * 40)); col.set([_e.r, _e.g, _e.b], i * 3); }
  out.setAttribute('color', new THREE.BufferAttribute(col, 3)); out.deleteAttribute('uv'); return out;
}

const KNEE = 1, TAILK = 1; // which way a knee bends and the tail trails (found by looking)
export function lyraSkin(cos = null) {
  K = palette(cos);
  const group = new THREE.Group(), body = new THREE.Group(); group.add(body);
  PIECES = []; body.userData.skin = 'torso';
  const b = kit(); let hairMesh = null;
  // the trunk in the suit, the breastplate with its star, the waist, plates at the hips, the collar, slim pauldrons
  b.cl.push(sculpt(new THREE.CylinderGeometry(1, 1, 1, 28, 18, true), (v, u) => { const p = at(u.y + 0.5, Math.atan2(u.x, u.z)); v.set(p[0], p[1], p[2]); return 0; }, (c, v) => suit(c, v)),
    P(ball(0.11, 16, 10), K.suit, [0, 0.89, 0], [0, 0, 0], [1.05, 0.6, 0.85]));
  b.ar.push(shell(0.5, 0.93, 0.016, chest, [0.12, 0.1]), shell(0.36, 0.5, 0.02, null, [0.25, 0.2]));
  b.ar.push(...[0, 1, 2, 3, 4, 5].map((i) => shell(-0.12, 0.2, 0.024, null, [0.22, 0.12], i * PI / 3 + 0.08, PI / 3 - 0.16, 0.13, 8)));
  b.ar.push(sculpt(lathe([[0.075, 1.47], [0.082, 1.5], [0.07, 1.535]], 20), () => 0, (c, v) => tint(c, K.gold, K.gold2, 0.3)));
  b.ar.push(...both((s) => [...[0, 1].map((i) => { const g = sculpt(new THREE.SphereGeometry(1, 16, 8, 0, 2 * PI, 0, 1.7 - i * 0.1), (v, u) => { v.set(u.x * (0.105 - i * 0.012), u.y * (0.07 - i * 0.012), u.z * (0.11 - i * 0.01)); return 0; }, (c, v, u) => tint(c, i ? K.armor : K.gold, i ? K.armor2 : K.gold2, 0.5 - 0.5 * u.y + (i ? 0 : 0.2 * ss(0.1, -0.1, u.y)))); g.rotateZ(-s * (0.35 + i * 0.35)); g.translate(s * (0.265 + i * 0.03), 1.45 - i * 0.07, 0); return g; })]));
  // the star on the breast: four gold points round a cyan heart
  b.ar.push(...[0, 1, 2, 3].map((i) => P(cyl(0.004, 0.022, 0.07, 4), K.gold, [0, 1.29, 0.132], [0, 0, (i * PI) / 2], [1, 1, 0.5])));
  b.gl.push(P(oct(0.02), lit(K.glow, 2.6), [0, 1.29, 0.138], [0, 0, 0], [1, 1, 0.5]), P(ring(0.152, 0.01, 5, 30), lit(K.glow, 2.4), [0, Y0 + 0.22 * (Y1 - Y0), 0.006], [H, 0, 0], [1.0, 0.72, 1]), P(cyl(0.004, 0.004, 0.13, 6), lit(K.glow, 2.2), [0, 1.17, 0.118], [0.12, 0, 0]));
  // the neck and the face; eyes of light
  b.sk.push(sculpt(lathe([[0.042, 1.5], [0.04, 1.55], [0.045, 1.6]], 16), () => 0, (c) => c.set(K.skin)));
  b.sk.push(sculpt(new THREE.SphereGeometry(1, 30, 22), (v, u) => face(v, u, true), (c, v, u, k) => { tint(c, K.skin, K.skin2, 0.25 * ss(0.3, -1, u.y) + 0.1 * ss(0, -1, u.z)); c.lerp(_e.set(K.blush), 0.35 * (1 - ss(0.05, 0.2, Math.hypot(Math.abs(u.x) - 0.42, u.y + 0.22))) * ss(0.3, 0.7, u.z)); c.lerp(_e.set(0x5a6a88), k); }));
  for (const s of [1, -1]) { const E = new THREE.Vector3(s * 0.34, -0.02, 0.94).normalize(), p = new THREE.Vector3(); face(p, E, true); const g = sculpt(new THREE.SphereGeometry(1, 12, 8), (v, u) => { v.set(u.x * 0.025, u.y * 0.014 * (1 - 0.3 * u.x * s), u.z * 0.007); return 0; }, (c) => c.copy(lit(K.glow, 2.4))); g.rotateZ(s * 0.12); g.rotateY(s * 0.32); g.translate(p.x - E.x * 0.002, p.y, p.z - E.z * 0.002); b.gl.push(g); }
  // the hair (made again: the user found the first one not good): a smooth cap sitting close on the skull with a band of
  // shine, its hairline high on the brow and hidden under side-swept bangs, a lock framing each side of the face, and a
  // full tail of five strands tied high in gold that falls in a soft wave
  // the hair: ONE mesh (the user: "one single hair from the beginning, without attachments"). A ball turned so that its
  // pole sits at the tie, then shaped: round the pole it is drawn out into the tail; past that it lies on the skull as the
  // cap, its rings reaching the hairline; past the hairline it hangs as the fringe over the brow, a lock beside each
  // cheek and a short lip at the nape. Its lines run out from the tie, as hair combed back into a tail
  const HLY = (ph) => knot([0, 0.6, 1.2, 1.6, 2.4, PI], [0.46, 0.3, -0.14, -0.4, -0.64, -0.74], Math.abs(ph)); // the hairline's height round the head (0 is the front)
  const TT = new THREE.Vector3(0, 0.72, -0.69).normalize(), N1 = new THREE.Vector3(1, 0, 0), N2 = new THREE.Vector3().crossVectors(N1, TT).normalize();
  const dirAt = (th, f) => new THREE.Vector3().copy(TT).multiplyScalar(Math.cos(th)).addScaledVector(N1, Math.sin(th) * Math.cos(f)).addScaledVector(N2, Math.sin(th) * Math.sin(f));
  const surf = (d, off) => { const p = new THREE.Vector3(); face(p, d, false); return p.addScaledVector(d, off); };
  const ALPHA = 0.42, NT = 160, THH = new Float32Array(NT + 1);
  for (let i = 0; i <= NT; i++) { const f = (i / NT) * 2 * PI; let th = ALPHA; for (; th < PI - 0.02; th += 0.004) { const d = dirAt(th, f); if (d.y < HLY(Math.atan2(d.x, d.z))) break; } THH[i] = th; }
  const thH = (f) => { const x = ((((f / (2 * PI)) % 1) + 1) % 1) * NT, i = Math.floor(x), t = x - i; return THH[i] + (THH[Math.min(NT, i + 1)] - THH[i]) * t; };
  const capOff = (k) => 0.006 + 0.016 * (1 - ss(0.88, 1, k)) + 0.012 * ss(0.35, 0, k); // fuller toward the tie
  const tie = surf(TT, capOff(0) - 0.006);
  const tailC = new THREE.CatmullRomCurve3([tie.clone(), tie.clone().add(new THREE.Vector3(0, 0.01, -0.075)), new THREE.Vector3(0.01, 1.67, -0.275), new THREE.Vector3(0.03, 1.47, -0.282), new THREE.Vector3(0.02, 1.28, -0.232), new THREE.Vector3(0.04, 1.12, -0.2)]);
  const XA = new THREE.Vector3(1, 0, 0), _tg = new THREE.Vector3(), _ta = new THREE.Vector3(), _tb = new THREE.Vector3();
  const TA = 0.3 * PI, QC = 0.8, polar = (u) => Math.acos(Math.max(-1, Math.min(1, u.y))), azim = (u) => Math.atan2(u.z, u.x);
  const hairGeo = sculpt(new THREE.SphereGeometry(1, 64, 54, 0, 2 * PI, 0, PI - 0.002), (v, u) => {
    const th = polar(u), f = azim(u);
    if (th < TA) { // the tail, drawn out of the ball round the tie
      const s = 1 - th / TA, ring = surf(dirAt(ALPHA, f), capOff(0));
      tailC.getTangentAt(Math.min(0.999, s), _tg); _ta.copy(XA).addScaledVector(_tg, -XA.dot(_tg)).normalize(); _tb.crossVectors(_ta, _tg);
      const R = 0.053 * (1 - 0.86 * Math.pow(s, 1.15)) * (1 + 0.26 * Math.exp(-(((s - 0.1) / 0.07) ** 2))) * (1 + 0.06 * Math.sin(f * 7) * ss(0.2, 0.6, s));
      const tp = tailC.getPointAt(s).addScaledVector(_ta, R * Math.cos(f)).addScaledVector(_tb, R * Math.sin(f));
      v.copy(ring).lerp(tp, ss(0, 0.14, s)); return 0;
    }
    const q = (th - TA) / (PI - TA), H0 = thH(f);
    if (q <= QC) { const k = q / QC; v.copy(surf(dirAt(ALPHA + k * (H0 - ALPHA), f), capOff(k))); return 0; } // the cap
    // past the hairline it hangs: the fringe swept a little to one side, a lock by each cheek, a lip at the nape
    const w = (q - QC) / (1 - QC), dH = dirAt(H0, f), ph = Math.atan2(dH.x, dH.z), aph = Math.abs(ph), fr = 1 - ss(0.38, 0.95, aph);
    // where each part of the edge ends: the fringe along a smooth curve at the brows, rising to the temples; the locks far down; a short lip behind
    const el0 = Math.asin(Math.max(-1, Math.min(1, dH.y))), lw = Math.exp(-(((aph - 1.08) / 0.27) ** 2)), eF = 0.2 + 0.28 * ss(0.15, 0.95, aph), eL = -1.5;
    const eT = aph < 1.6 ? eF + (eL - eF) * lw : el0 - 0.09 * (1 - lw) + (eL - el0) * lw * 0, hang = Math.max(0.07, el0 - eT);
    let el = el0 - w * hang, drop = 0; const az = ph + 0.14 * w * fr;
    if (el < -0.6) { drop = (-0.6 - el) * 0.135; el = -0.6; }
    const d = new THREE.Vector3(Math.cos(el) * Math.sin(az), Math.sin(el), Math.cos(el) * Math.cos(az));
    v.copy(surf(d, capOff(1) - 0.006 * w)); v.y -= drop; return 0;
  }, (c, v, u) => {
    const th = polar(u), f = azim(u), q = th < TA ? 0 : (th - TA) / (PI - TA);
    tint(c, K.hair, K.hair2, 0.18 + 0.26 * Math.pow(Math.abs(Math.sin(f * 16)), 3) + 0.3 * ss(0.62, 1, q) + (th < TA ? 0.3 * (1 - th / TA) : 0));
    c.lerp(_e.set(0xfff6d8), 0.35 * (1 - ss(0, 0.1, Math.abs(q - 0.3))));
  });
  hairMesh = new THREE.Mesh(fuseAll([hairGeo]), hairMat());
  { const p = tailC.getPointAt(0.22); tailC.getTangentAt(0.22, _tg); const g = ring(0.049, 0.01, 6, 22); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), _tg)); PIECES.push({ g: P(g, K.gold, [p.x, p.y, p.z]), key: 'ar', rule: 'hair', off: null }); } // a gold band where it is tied
  fill(body, b); PIECES.push({ g: hairMesh.geometry, key: 'hair', rule: 'hair', off: null });
  // the halo and the crystal, the ring at her feet (the Domeworlds rig's own parts)
  const M = mats();
  const halo = new THREE.Mesh(fuseAll([P(ring(0.21, 0.012, 6, 44), lit(K.halo, 2.2))]), M.gl); halo.position.set(0, 1.97, -0.04); halo.rotation.x = H - 0.25; body.add(halo);
  const crystal = new THREE.Mesh(fuseAll([P(oct(0.1), lit(K.glow, 2.4), [0, 0, 0], [0, 0, 0], [1, 1.7, 1])]), M.gl); crystal.position.set(0.45, 1.75, 0); group.add(crystal);
  const fr = new THREE.Mesh(new THREE.RingGeometry(0.48, 0.6, 40).rotateX(-H), new THREE.MeshBasicMaterial({ color: new THREE.Color(K.glow).multiplyScalar(1.4), transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false })); fr.position.y = 0.04; group.add(fr);
  // the cape, from the shoulders, in soft folds
  const cape = limb(body, 0, 1.42, -0.14), cp = kit(); cape.userData.skin = 'cape'; cape.userData.off = cape.position.clone();
  cp.cl.push(sculpt(new THREE.PlaneGeometry(1, 1, 10, 14), (v, u) => { const t = 0.5 - u.y, w = 0.4 + 0.22 * t, x = u.x * w; v.set(x, -t * 0.9, -0.012 - 0.4 * x * x * (0.6 + t) + 0.012 * Math.sin(u.x * 16) * t); return 0; },
    (c, v, u) => { const t = 0.5 - u.y; tint(c, K.cape, K.cape2, 0.15 + 0.35 * t + 0.35 * Math.pow(Math.abs(Math.sin(u.x * 16)), 3) * t); if (t > 0.94) c.lerp(_e.set(K.gold), 0.8); }));
  cp.ar.push(P(cyl(0.022, 0.022, 0.56, 10), K.gold, [0, 0, 0.012], [0, 0, H]), ...both((s) => [P(oct(0.03), K.gold, [s * 0.27, 0, 0.02])]));
  fill(cape, cp, true);
  // the legs: the suit, a gold knee, a greave with a ring of light, a gold boot
  const legL = limb(body, -0.11, 0.9, 0), legR = limb(body, 0.11, 0.9, 0);
  for (const L of [legL, legR]) {
    L.userData.skin = L === legL ? 'legL' : 'legR'; L.userData.off = L.position.clone();
    const p = kit();
    p.cl.push(sculpt(lathe([[0.001, 0.05], [0.082, 0], [0.084, -0.12], [0.064, -0.4], [0.054, -0.46], [0.056, -0.6], [0.046, -0.82], [0.001, -0.84]].sort((a, c) => a[1] - c[1]), 14), (v, u) => { if (u.z < 0 && u.y < -0.46 && u.y > -0.72) v.z *= 1.18; return 0; }, (c, v) => suit(c, v)));
    p.ar.push(sculpt(new THREE.CylinderGeometry(0.066, 0.058, 0.3, 18, 4, true), (v, u) => { const a = Math.atan2(u.x, u.z), kk = 1 + 0.1 * (1 - ss(0, 0.5, Math.abs(a))); v.x *= kk; v.z *= kk; v.y -= 0.63; return 0; }, (c, v, u) => armor(c, v, ss(0.35, 0.5, u.y) + ss(-0.35, -0.5, u.y), 0.3)));
    { const g = sculpt(new THREE.SphereGeometry(1, 14, 8, 0, 2 * PI, 0, 1.8), (v, u) => { v.set(u.x * 0.06, u.y * 0.06, u.z * 0.045); return 0; }, (c, v, u) => tint(c, K.gold, K.gold2, 0.5 - 0.5 * u.y)); g.rotateX(H - 0.15); g.translate(0, -0.44, 0.045); p.ar.push(g); }
    p.ar.push(sculpt(new THREE.SphereGeometry(1, 18, 12), (v, u) => { v.set(u.x * 0.056, -0.855 + Math.max(u.y, -0.55) * 0.055, 0.035 + u.z * (u.z > 0 ? 0.115 : 0.06)); return 0; }, (c, v, u) => tint(c, K.gold, K.gold2, 0.4 * ss(0.4, -0.5, u.y) + 0.3 * ss(0.4, 0.9, u.z))),
      sculpt(lathe([[0.05, -0.84], [0.058, -0.78], [0.06, -0.74]], 16), () => 0, (c) => tint(c, K.gold, K.gold2, 0.3)));
    p.gl.push(P(ring(0.069, 0.011, 4, 18), lit(K.glow, 2.3), [0, -0.62, 0], [H, 0, 0]), P(cyl(0.0035, 0.0035, 0.2, 4), lit(K.glow, 2.2), [0, -0.64, 0.074]));
    fill(L, p);
  }
  // the arms: the suit, a pauldron's edge, a vambrace with a ring of light, gloved hands
  const armL = limb(body, -0.29, 1.4, 0), armR = limb(body, 0.29, 1.4, 0);
  for (const A of [armL, armR]) {
    A.userData.skin = A === armL ? 'armL' : 'armR'; A.userData.off = A.position.clone();
    const p = kit();
    p.cl.push(sculpt(lathe([[0.001, 0.05], [0.058, 0], [0.055, -0.12], [0.046, -0.26], [0.043, -0.3], [0.042, -0.46], [0.036, -0.5], [0.001, -0.52]].sort((a, c) => a[1] - c[1]), 14), () => 0, (c, v) => suit(c, v)));
    p.ar.push(sculpt(new THREE.CylinderGeometry(0.052, 0.047, 0.15, 16, 3, true), (v, u) => { const a = Math.atan2(u.x, u.z), kk = 1 + 0.12 * (1 - ss(0, 0.6, Math.abs(a))); v.x *= kk; v.z *= kk; v.y -= 0.39; return 0; }, (c, v, u) => armor(c, v, ss(0.3, 0.5, u.y) + ss(-0.3, -0.5, u.y), 0.3)));
    p.gl.push(P(ring(0.05, 0.01, 4, 16), lit(K.glow, 2.3), [0, -0.42, 0], [H, 0, 0]));
    p.cl.push(sculpt(new THREE.SphereGeometry(1, 12, 10), (v, u) => { v.set(u.x * 0.036, -0.53 + u.y * 0.04, 0.008 + u.z * 0.026); return 0; }, (c, v) => suit(c, v)));
    for (const k of [-1, 0, 1]) p.cl.push(...taper([k * 0.017, -0.56, 0.014], [k * 0.018, -0.6, 0.034], 0.0095, 0.008, K.suit, null, 6));
    p.cl.push(...taper([0.028, -0.53, 0.02], [0.022, -0.565, 0.048], 0.009, 0.008, K.suit, null, 6));
    p.ar.push(P(ring(0.038, 0.008, 4, 14), K.gold, [0, -0.505, 0], [H, 0, 0]));
    fill(A, p);
  }
  // ---- the hero's marks (the user: "make her a bit more cool, she is a hero"): wings of light that breathe, a winged
  // circlet with a gem, gold fins on the pauldrons, lines of light on the armour, a crown of rays round the halo, a
  // glowing hem and a star on the cape
  const hx = kit();
  // the circlet round the brow, its gem, small gold wings at the temples
  { const pts = []; for (let i = 0; i <= 26; i++) { const a = -2.3 + (4.6 * i) / 26, u = new THREE.Vector3(Math.sin(a) * 0.93, 0.36, Math.cos(a) * 0.93).normalize(), p = new THREE.Vector3(); face(p, u, false); p.x += u.x * 0.03; p.y += u.y * 0.03; p.z += u.z * 0.03; pts.push(p); }
    for (let i = 0; i < pts.length - 1; i++) hx.ar.push(stroke(pts[i], pts[i + 1], 0.0065, K.gold)); const f = pts[13];
    hx.gl.push(P(oct(0.016), lit(K.glow, 2.8), [f.x, f.y + 0.004, f.z + 0.006], [0, 0, 0], [1, 1.5, 0.6]));
    for (const s of [1, -1]) { const t = pts[s > 0 ? 24 : 2]; for (let k = 0; k < 3; k++) hx.ar.push(P(cyl(0.001, 0.009 - k * 0.002, 0.07 - k * 0.015, 4), K.gold, [t.x, t.y + 0.02 + k * 0.012, t.z - 0.02 - k * 0.008], [-0.9 - k * 0.15, 0, -s * (0.5 + k * 0.25)], [1, 1, 0.35])); } }
  // gold fins sweeping up and back from the pauldrons
  for (const s of [1, -1]) for (let k = 0; k < 3; k++) hx.ar.push(P(cyl(0.002, 0.042 - k * 0.009, 0.16 - k * 0.03, 4), K.gold, [s * (0.31 + k * 0.02), 1.5 - k * 0.025, -0.05 - k * 0.025], [-1.05 - k * 0.15, 0, -s * (0.35 + k * 0.3)], [1, 1, 0.22], K.gold2));
  // lines of light: a V on the breastplate to the star, a line down each greave front (below, in the legs), the cape's hem
  for (const s of [1, -1]) { let prev = null; for (let i = 0; i <= 6; i++) { const t = i / 6, h = 0.86 - 0.22 * t, a = s * 0.62 * (1 - t), p = at(h, a, 0.021 + chest(a, h)); const q = new THREE.Vector3(p[0], p[1], p[2]); if (prev) hx.gl.push(stroke(prev, q, 0.0045, lit(K.glow, 2.3))); prev = q; } }
  // the star on the breast, bigger, with rays between its points
  hx.ar.push(...[0, 1, 2, 3].map((i) => P(cyl(0.003, 0.014, 0.05, 4), K.gold, [0, 1.29, 0.13], [0, 0, (i * PI) / 2 + PI / 4], [1, 1, 0.5])));
  fill(body, hx);
  // the crown of rays round the halo
  { const rays = []; for (let i = 0; i < 12; i++) { const a = (i / 12) * 2 * PI, long = i % 2 === 0; rays.push(P(cyl(0.0015, 0.007, long ? 0.07 : 0.04, 4), lit(K.halo, 2.2), [Math.cos(a) * (0.21 + (long ? 0.045 : 0.03)), Math.sin(a) * (0.21 + (long ? 0.045 : 0.03)), 0], [0, 0, a - H])); }
    rays.push(P(ring(0.17, 0.005, 5, 40), lit(K.halo, 1.8))); halo.add(new THREE.Mesh(fuseAll(rays), mats().gl)); }
  // the cape: a glowing hem and a gold star on its back
  { const ch = kit(); let prev = null; for (let i = 0; i <= 12; i++) { const u = i / 12 - 0.5, w = 0.62, x = u * w, q = new THREE.Vector3(x, -0.9, -0.012 - 0.4 * x * x * 1.6 + 0.012 * Math.sin(u * 16) - 0.004); if (prev) ch.gl.push(stroke(prev, q, 0.006, lit(K.glow, 2.2))); prev = q; }
    ch.ar.push(...[0, 1, 2, 3].map((i) => P(cyl(0.004, 0.03, 0.11, 4), K.gold, [0, -0.5, -0.06], [0, 0, (i * PI) / 2], [1, 1, 0.4])), ...[0, 1, 2, 3].map((i) => P(cyl(0.003, 0.016, 0.06, 4), K.gold, [0, -0.5, -0.06], [0, 0, (i * PI) / 2 + PI / 4], [1, 1, 0.4])));
    ch.gl.push(P(oct(0.02), lit(K.glow, 2.6), [0, -0.5, -0.066], [0, 0, 0], [1, 1, 0.5])); fill(cape, ch); }
  // wings of light: four feathers a side, fanned up and out behind the shoulders, from a gold root; they breathe (animateHero turns parts.wings)
  const wings = [1, -1].map((s) => {
    const w = new THREE.Group(); w.position.set(s * 0.085, 1.37, -0.17); body.add(w);
    const fe = [], root = kit();
    [[0.64, 0.5], [0.58, 0.8], [0.5, 1.1], [0.42, 1.4], [0.32, 1.7]].forEach(([L, ang], k) => {
      const g = sculpt(new THREE.SphereGeometry(1, 10, 5), (v, u) => { const t = (u.y + 1) / 2, wd = 0.055 * Math.pow(Math.sin(Math.min(1, t * 1.15) * PI * 0.94 + 0.1), 0.8); v.set(u.x * wd, t * L, u.z * 0.006); return 0; }, (c, v, u) => { const t = (u.y + 1) / 2; c.copy(lit(K.wing, 0.75)).lerp(_e.copy(lit(K.glow, 1.25)), t); if (t > 0.84) c.lerp(_e.copy(lit(0xffffff, 1.3)), (t - 0.84) / 0.16); });
      g.rotateZ(-s * ang); g.rotateY(s * 0.62); g.translate(0, 0, -0.012 * k); fe.push(g);
    });
    root.ar.push(P(ball(0.026, 10, 8), K.gold, [0, 0, 0], [0, 0, 0], [1, 1.3, 0.7], K.gold2));
    w.add(new THREE.Mesh(fuseAll(fe), mats().gl)); fill(w, root);
    return w;
  });
  // ---- the skeleton (the user asked for the way real game heroes are made: bones inside one skin). Bones for the hips,
  // spine, chest and head, each arm (upper, fore, hand), each leg (thigh, shin, foot), the cape and the tail of hair. Every
  // piece is tied to its bones: the suit, skin and hair bend smoothly across a joint; each plate, ring and light follows one
  // bone (plate that blended would shear). Arms and legs stay children of the body at the old joints, so the game's
  // holding (rigHold, reach) and animateHero work on them as before; the elbows are real bones (parts.fore)
  const bone = (parent, x, y, z) => { const bn = new THREE.Bone(); bn.position.set(x, y, z); parent.add(bn); return bn; };
  const B = {};
  B.hips = bone(body, 0, 0.9, 0); B.spine = bone(B.hips, 0, 0.14, 0); B.chest = bone(B.spine, 0, 0.2, 0); B.head = bone(B.chest, 0, 0.29, 0);
  for (const [s, n] of [[-1, 'L'], [1, 'R']]) {
    B['arm' + n] = bone(body, s * 0.29, 1.4, 0); B['fore' + n] = bone(B['arm' + n], 0, -0.2784, 0); B['hand' + n] = bone(B['fore' + n], 0, -0.2216, 0);
    B['leg' + n] = bone(body, s * 0.11, 0.9, 0); B['shin' + n] = bone(B['leg' + n], 0, -0.43, 0); B['foot' + n] = bone(B['shin' + n], 0, -0.41, 0);
  }
  B.cape0 = bone(body, 0, 1.42, -0.14); B.cape1 = bone(B.cape0, 0, -0.3, 0); B.cape2 = bone(B.cape1, 0, -0.3, 0);
  const TS = [0.2, 0.46, 0.74], tq = TS.map((s) => tailC.getPointAt(s)), TSAMP = Array.from({ length: 61 }, (_, i) => [i / 60, tailC.getPointAt(i / 60)]);
  B.tail0 = bone(B.head, tq[0].x, tq[0].y - 1.53, tq[0].z); B.tail1 = bone(B.tail0, tq[1].x - tq[0].x, tq[1].y - tq[0].y, tq[1].z - tq[0].z); B.tail2 = bone(B.tail1, tq[2].x - tq[1].x, tq[2].y - tq[1].y, tq[2].z - tq[1].z);
  const NAMES = Object.keys(B), IDX = Object.fromEntries(NAMES.map((nm, i) => [nm, i]));
  const RULE = {
    torso: (x, y) => { const wH = ss(1.5, 1.57, y) * (1 - ss(0.14, 0.2, Math.abs(x))), lo = ss(0.95, 1.08, y), hi = ss(1.12, 1.26, y), w = 1 - wH; return [['hips', w * (1 - lo)], ['spine', w * lo * (1 - hi)], ['chest', w * lo * hi], ['head', wH]]; },
    legL: (x, y) => { const k = ss(-0.38, -0.47, y), f = ss(-0.8, -0.86, y); return [['legL', 1 - k], ['shinL', k * (1 - f)], ['footL', k * f]]; },
    legR: (x, y) => { const k = ss(-0.38, -0.47, y), f = ss(-0.8, -0.86, y); return [['legR', 1 - k], ['shinR', k * (1 - f)], ['footR', k * f]]; },
    armL: (x, y) => { const e = ss(-0.24, -0.31, y), h = ss(-0.48, -0.53, y); return [['armL', 1 - e], ['foreL', e * (1 - h)], ['handL', e * h]]; },
    armR: (x, y) => { const e = ss(-0.24, -0.31, y), h = ss(-0.48, -0.53, y); return [['armR', 1 - e], ['foreR', e * (1 - h)], ['handR', e * h]]; },
    cape: (x, y) => { const t = Math.max(0, Math.min(2, -y / 0.3)), i = Math.min(1, Math.floor(t)), f = t - i; return [['cape' + i, 1 - f], ['cape' + (i + 1), f]]; },
    hair: (x, y, z) => { // the tail's part by the nearest point of its curve; the rest is the head's
      let best = 1e9, bs = 0; for (const [s, p] of TSAMP) { const d = (p.x - x) ** 2 + (p.y - y) ** 2 + (p.z - z) ** 2; if (d < best) { best = d; bs = s; } }
      const wt = Math.sqrt(best) < 0.085 ? ss(0.1, 0.22, bs) : 0; let tw = [0, 0, 1];
      if (bs <= TS[0]) tw = [1, 0, 0]; else if (bs <= TS[1]) { const f = (bs - TS[0]) / (TS[1] - TS[0]); tw = [1 - f, f, 0]; } else if (bs <= TS[2]) { const f = (bs - TS[1]) / (TS[2] - TS[1]); tw = [0, 1 - f, f]; }
      return [['head', 1 - wt], ['tail0', wt * tw[0]], ['tail1', wt * tw[1]], ['tail2', wt * tw[2]]];
    },
  };
  const HARD = { ar: true, gl: true }, pack = {};
  for (const pc of PIECES) {
    const g = pc.g.index ? pc.g.toNonIndexed() : pc.g; if (!g.attributes.normal) g.computeVertexNormals();
    const rule = RULE[pc.rule], Pa = g.attributes.position, Na = g.attributes.normal, Ca = g.attributes.color, n = Pa.count;
    let hard = null;
    if (HARD[pc.key]) { let cx = 0, cy = 0, cz = 0; for (let i = 0; i < n; i++) { cx += Pa.getX(i); cy += Pa.getY(i); cz += Pa.getZ(i); } const w = rule(cx / n, cy / n, cz / n); let m = w[0]; for (const e of w) if (e[1] > m[1]) m = e; hard = [[m[0], 1]]; }
    const o = pack[pc.key] || (pack[pc.key] = { pos: [], nor: [], col: [], si: [], sw: [] }), off = pc.off;
    for (let i = 0; i < n; i++) {
      const x = Pa.getX(i), y = Pa.getY(i), z = Pa.getZ(i), top = (hard || rule(x, y, z)).filter((e) => e[1] > 1e-4).sort((a, c) => c[1] - a[1]).slice(0, 4), tot = top.reduce((s2, e) => s2 + e[1], 0) || 1;
      o.pos.push(x + (off ? off.x : 0), y + (off ? off.y : 0), z + (off ? off.z : 0)); o.nor.push(Na.getX(i), Na.getY(i), Na.getZ(i)); o.col.push(Ca.getX(i), Ca.getY(i), Ca.getZ(i));
      for (let j = 0; j < 4; j++) { o.si.push(top[j] ? IDX[top[j][0]] : 0); o.sw.push(top[j] ? top[j][1] / tot : 0); }
    }
    g.dispose();
  }
  for (const gr of [legL, legR, armL, armR, cape]) body.remove(gr);
  group.updateMatrixWorld(true);
  const skel = new THREE.Skeleton(NAMES.map((nm) => B[nm])), MS = mats(), MAT = { sk: MS.sk, ar: MS.ar, cl: MS.cl, gl: MS.gl, cape: MS.cape, hair: hairMat() };
  for (const key in pack) {
    const o = pack[key], geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(o.pos, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(o.nor, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(o.col, 3));
    geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(o.si, 4)); geo.setAttribute('skinWeight', new THREE.Float32BufferAttribute(o.sw, 4)); geo.computeBoundingSphere();
    const sm = new THREE.SkinnedMesh(geo, MAT[key]); body.add(sm); sm.bind(skel);
  }
  for (const w of wings) B.chest.attach(w); B.head.attach(halo);
  PIECES = null;
  const HR2 = { group, phase: 0, fall: 0, parts: { body, legL: B.legL, legR: B.legR, armL: B.armL, armR: B.armR, crystal, halo, ring: fr, cape: B.cape0, wings, fore: new Map([[B.armL, B.foreL], [B.armR, B.foreR]]), bones: B } };
  // her own movement, on top of animateHero's: knees that bend as each leg swings through, feet that keep near flat, hips
  // and shoulders that turn against each other, breathing, a head that looks about, the cape and the tail trailing
  HR2.parts.anim = lyraAnim(HR2, B);
  return HR2;
}
export function lyraAnim(HR2, B) {
  return (t, run, dt, dead) => {
    const ph = HR2.phase, c = Math.cos(ph), up = dead ? 0 : 1;
    const kL = up * (run * (0.1 + 1.05 * Math.max(0, c)) + 0.05), kR = up * (run * (0.1 + 1.05 * Math.max(0, -c)) + 0.05);
    B.shinL.rotation.x = KNEE * kL; B.shinR.rotation.x = KNEE * kR;
    B.footL.rotation.x = -KNEE * kL * 0.5 - B.legL.rotation.x * 0.35; B.footR.rotation.x = -KNEE * kR * 0.5 - B.legR.rotation.x * 0.35;
    B.hips.rotation.set(0, Math.sin(ph) * 0.08 * run, Math.sin(ph) * 0.04 * run);
    B.chest.rotation.set(Math.sin(t * 1.8) * 0.02 * (1 - run), -Math.sin(ph) * 0.12 * run, 0);
    B.head.rotation.set(0, Math.sin(t * 0.7) * 0.06 * (1 - run) + Math.sin(ph) * 0.05 * run, 0);
    B.cape1.rotation.x = 0.05 + 0.16 * run + Math.sin(t * 6 + 1) * 0.04 * (0.3 + run); B.cape2.rotation.x = 0.04 + 0.13 * run + Math.sin(t * 6 + 2) * 0.05 * (0.3 + run);
    B.foreL.rotation.x = -(0.12 + 0.55 * run) * up; B.foreR.rotation.x = -(0.12 + 0.55 * run) * up; // elbows bent a little, more at a run (holding a weapon sets them anew)
    B.tail0.rotation.set(TAILK * (0.04 + 0.22 * run), 0, Math.sin(ph) * 0.06 * run);
    B.tail1.rotation.set(TAILK * (0.04 + 0.18 * run) + Math.sin(t * 5) * 0.04 * (0.3 + run), 0, Math.sin(ph - 0.6) * 0.08 * run);
    B.tail2.rotation.set(TAILK * (0.03 + 0.15 * run) + Math.sin(t * 5 - 0.8) * 0.05 * (0.3 + run), 0, Math.sin(ph - 1.2) * 0.1 * run);
  };
}
