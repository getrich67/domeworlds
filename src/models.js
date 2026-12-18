// Every model in the game is built here from primitives: no model or texture files.
import * as THREE from 'three';
import { part, mergeParts, glow, fbm, clamp, rand, TAU, softDot, KEEP, LANDMARK_TOPS, markTop } from './util.js';
import { stillCanvas } from './texfix.js';
// the machines (bosses and ships) are built in ships.js, the teardown way
export { makeMothership, makeAbductor } from './ships.js';
import { outline, lathe, flyAway, piece, pbr } from './ships.js';
import { decorMars, marsGround } from './mars.js';
import { decorFarside, farsideGround } from './moon.js';
import { decorCloudcity, cloudcityGround } from './venus.js';
import { decorShardbelt, shardGround } from './maldek.js';
import { decorDocks, docksGround } from './orion.js';
import { decorHexstorm, decorTitan, decorRingcourt, hexGround, titanGround, ringGround } from './saturn.js';
import { decorRedwastes, decorRiftgate, decorThrone, wastesGround, riftGround, throneGround } from './nibiru.js';
import { decorGlassshore, decorMirrorspires, decorFalsecourt, glassGround, mirrorGround, courtGround } from './pleiades.js';
import { decorStillreef, decorDrowneddocks, decorSiriusb, reefGround, tidedockGround, siriusbGround } from './sirius.js';
import { decorFrostgate, decorScalespire, decorColdthrone, dracoFrostGround, dracoSpireGround, dracoThroneGround } from './draco.js';
import { lyraSkin as sw_lyra, lyraSkinSteps as sw_lyraSteps } from './skinlyra.js';
import { sera as sw_sera, seraSteps as sw_seraSteps } from './skinsera.js';
import { kael as sw_kael, kaelSteps as sw_kaelSteps } from './skinkael.js';
import { vesper as sw_vesper, vesperSteps as sw_vesperSteps } from './skinvesper.js';
import { tarn as sw_tarn, tarnSteps as sw_tarnSteps } from './skintarn.js';
import { rigel as sw_rigel, rigelSteps as sw_rigelSteps } from './skinrigel.js';
import { vael as sw_vael, vaelSteps as sw_vaelSteps } from './skinvael.js';
import { selen as sw_selen, selenSteps as sw_selenSteps } from './skinselen.js';
import { tethys as sw_tethys, tethysSteps as sw_tethysSteps } from './skintethys.js';
import { aurel as sw_aurel, aurelSteps as sw_aurelSteps } from './skinaurel.js';
import { merope as sw_merope, meropeSteps as sw_meropeSteps } from './skinmerope.js';
import { nereus as sw_nereus, nereusSteps as sw_nereusSteps } from './skinnereus.js';
import { oru as sw_oru, oruSteps as sw_oruSteps } from './skinoru.js';
import { ysra as sw_ysra, ysraSteps as sw_ysraSteps } from './skinysra.js';
import { ilen as sw_ilen, ilenSteps as sw_ilenSteps } from './skinilen.js';
import { neyla as sw_neyla, neylaSteps as sw_neylaSteps } from './skinneyla.js';
import { torin as sw_torin, torinSteps as sw_torinSteps } from './skintorin.js';
import { decorVegashore, decorElderarches, decorHarpofvega, lyraShoreGround, lyraArchGround, lyraHarpGround } from './lyra.js';
import { decorMendsteps, decorFeverwards, decorHealheart, arcStepsGround, arcWardGround, arcHeartGround } from './arcturus.js';
import { decorEmberfields, decorBroodfurnace, decorHeartofantares, antAshGround, antSlagGround, antHeartGround } from './antares.js';
import { decorLuminary, lumGround } from './luminaries.js';

const G = {
  sphere: (r = 1, w = 12, h = 8) => new THREE.SphereGeometry(r, w, h),
  cap: (r, l, cs = 4, rs = 8) => new THREE.CapsuleGeometry(r, l, cs, rs),
  cone: (r, h, s = 8) => new THREE.ConeGeometry(r, h, s),
  box: (x, y, z) => new THREE.BoxGeometry(x, y, z),
  cyl: (rt, rb, h, s = 10) => new THREE.CylinderGeometry(rt, rb, h, s),
  torus: (r, t, rs = 6, ts = 24) => new THREE.TorusGeometry(r, t, rs, ts),
  oct: (r) => new THREE.OctahedronGeometry(r, 0),
  ico: (r, d = 0) => new THREE.IcosahedronGeometry(r, d),
  dode: (r) => new THREE.DodecahedronGeometry(r, 0),
};

// ---------------------------------------------------------------------------
// Textures painted in code once at load (canvas), then reused every frame.
// ---------------------------------------------------------------------------
function pHash(x, y, p) {
  x = ((x % p) + p) % p;
  y = ((y % p) + p) % p;
  let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
// Seamless fractal noise on a size×size tile, a whole row at a time: out[x] for x = 0..size-1 is the noise at
// (x + dx, y). Hashing every corner of every pixel (pHash, 6 million times a ground) took 1.2 s per world on an
// iPhone, the pause before a world's first battle; each period's corners are hashed once now (lattice), and a
// column's corners and blend once per size and shift (latCols). The same numbers as before, worked out in the
// same order: the grounds are the same to the last pixel.
const lattices = [];
function lattice(p) {
  let T = lattices[p];
  if (!T) {
    T = lattices[p] = new Float64Array(p * p);
    for (let y = 0; y < p; y++) for (let x = 0; x < p; x++) T[y * p + x] = pHash(x, y, p);
  }
  return T;
}
const latColsKept = new Map();
function latCols(p, size, dx) {
  const k = p + ':' + size + ':' + dx;
  let C = latColsKept.get(k);
  if (!C) {
    C = { x0: new Int32Array(size), x1: new Int32Array(size), u: new Float64Array(size) };
    for (let x = 0; x < size; x++) {
      const fx = ((x + dx) / size) * p, xi = Math.floor(fx), xf = fx - xi;
      const x0 = ((xi % p) + p) % p;
      C.x0[x] = x0;
      C.x1[x] = x0 + 1 === p ? 0 : x0 + 1;
      C.u[x] = xf * xf * (3 - 2 * xf);
    }
    latColsKept.set(k, C);
  }
  return C;
}
function noiseRow(out, dx, y, size, base, oct) {
  out.fill(0);
  let a = 0.5, p = base;
  for (let i = 0; i < oct; i++) {
    const T = lattice(p), C = latCols(p, size, dx), X0 = C.x0, X1 = C.x1, U = C.u;
    const fy = (y / size) * p, yi = Math.floor(fy), yf = fy - yi, v = yf * yf * (3 - 2 * yf);
    const y0 = ((yi % p) + p) % p, r0 = y0 * p, r1 = (y0 + 1 === p ? 0 : y0 + 1) * p;
    for (let x = 0; x < size; x++) {
      const u = U[x], A = T[r0 + X0[x]], B = T[r0 + X1[x]], Cc = T[r1 + X0[x]], D = T[r1 + X1[x]];
      out[x] += a * (A + (B - A) * u + (Cc - A) * v + (A - B - Cc + D) * u * v);
    }
    p *= 2;
    a *= 0.5;
  }
}

let groundAniso = 4;
export function setGroundAniso(n) {
  groundAniso = Math.max(1, Math.min(16, n || 4));
}

// Each kind of ground's detail is the same picture every time, yet it was painted afresh at the
// start of every battle: 160 to 200 ms on a desktop, about three times that on a phone, the
// longest part of the pause before a battle. Now each is painted once (kept for the visit), and
// painted ahead in small slices while a stage is chosen on the map, so the battle finds it ready.
const GROUND_S = 512;
const groundJobs = new Map();
function groundJob(decor) {
  let J = groundJobs.get(decor);
  if (!J) {
    const cv = document.createElement('canvas');
    cv.width = cv.height = GROUND_S;
    const ctx = cv.getContext('2d');
    stillCanvas(cv); // (painted once: texfix.js keeps that it needs no cleaning)
    J = { cv, ctx, img: ctx.createImageData(GROUND_S, GROUND_S), y: 0, done: false, busy: false };
    groundJobs.set(decor, J);
  }
  return J;
}
// paint rows until the picture is done or the time is up
function paintGround(decor, J, until) {
  while (J.y < GROUND_S) {
    groundRow(decor, J.y, J.img.data);
    J.y++;
    if (performance.now() > until) break;
  }
  if (J.y >= GROUND_S && !J.done) {
    J.ctx.putImageData(J.img, 0, 0);
    J.img = null;
    J.done = true;
  }
}
// on the map: paint a ground ahead, a few milliseconds at a time (never a hitch)
export function preGround(decor) {
  if (!decor) return;
  const J = groundJob(decor);
  if (J.done || J.busy) return;
  J.busy = true;
  const step = () => {
    if (!J.done) paintGround(decor, J, performance.now() + 4);
    if (J.done) J.busy = false;
    else setTimeout(step, 30);
  };
  setTimeout(step, 0);
}
export function groundDetail(decor) {
  const J = groundJob(decor);
  if (!J.done) paintGround(decor, J, Infinity);
  const tex = new THREE.CanvasTexture(J.cv);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = groundAniso;
  return tex;
}
// the two noises every ground is painted from (n, m) are the same for every world: worked out once a visit, row by
// row as the first ground is painted, then only read (4 MB, kept)
let nField = null, mField = null, fieldRows = 0;
function noiseFields(y) {
  const S = GROUND_S;
  if (!nField) {
    nField = new Float64Array(S * S);
    mField = new Float64Array(S * S);
  }
  for (; fieldRows <= y; fieldRows++) {
    const o = fieldRows * S;
    noiseRow(nField.subarray(o, o + S), 0, fieldRows, S, 4, 4);
    noiseRow(mField.subarray(o, o + S), 37, fieldRows + 91, S, 16, 2);
  }
}
function groundRow(decor, y, data) {
  const S = GROUND_S, o = y * S;
  noiseFields(y);
  {
    for (let x = 0; x < S; x++) {
      const n = nField[o + x], m = mField[o + x];
      let v;
      if (decor === 'giza') {
        // wind ripples in the sand + grains (sharp moonlit crests since Dec 2026: the old soft ripple read as
        // a flat brown smudge from the battle camera)
        const rip = Math.pow(Math.sin(((x + n * 90) / S) * Math.PI * 2 * 12) * 0.5 + 0.5, 3);
        v = 0.86 + rip * 0.2 * (0.45 + n) + (m - 0.5) * 0.18;
      } else if (decor === 'ice') {
        // frost with thin cracks
        const crack = Math.abs(n - 0.5) < 0.006 ? -0.1 : 0;
        const streak = Math.sin(((x + y * 0.3 + n * 40) / S) * Math.PI * 2 * 6) * 0.04;
        v = 0.92 + (m - 0.5) * 0.22 + crack + streak;
      } else if (decor === 'cydonia' || decor === 'olympus' || decor === 'canyon') {
        v = marsGround(decor, n, m, x, y, S);
      } else if (decor === 'farside') {
        v = farsideGround(n, m, x, y, S);
      } else if (decor === 'cloudcity') {
        v = cloudcityGround(n, m, x, y, S);
      } else if (decor === 'shardbelt') {
        v = shardGround(n, m, x, y, S);
      } else if (decor === 'docks') {
        v = docksGround(n, m, x, y, S);
      } else if (decor === 'hexstorm') {
        v = hexGround(n, m, x, y, S);
      } else if (decor === 'titan') {
        v = titanGround(n, m, x, y, S);
      } else if (decor === 'ringcourt') {
        v = ringGround(n, m, x, y, S);
      } else if (decor === 'redwastes') {
        v = wastesGround(n, m, x, y, S);
      } else if (decor === 'riftgate') {
        v = riftGround(n, m, x, y, S);
      } else if (decor === 'throne') {
        v = throneGround(n, m, x, y, S);
      } else if (decor === 'glassshore') {
        v = glassGround(n, m, x, y, S);
      } else if (decor === 'mirrorspires') {
        v = mirrorGround(n, m, x, y, S);
      } else if (decor === 'falsecourt') {
        v = courtGround(n, m, x, y, S);
      } else if (decor === 'stillreef') {
        v = reefGround(n, m, x, y, S);
      } else if (decor === 'drowneddocks') {
        v = tidedockGround(n, m, x, y, S);
      } else if (decor === 'siriusb') {
        v = siriusbGround(n, m, x, y, S);
      } else if (decor === 'vegashore') {
        v = lyraShoreGround(n, m, x, y, S);
      } else if (decor === 'elderarches') {
        v = lyraArchGround(n, m, x, y, S);
      } else if (decor === 'harpofvega') {
        v = lyraHarpGround(n, m, x, y, S);
      } else if (decor === 'mendsteps') {
        v = arcStepsGround(n, m, x, y, S);
      } else if (decor === 'feverwards') {
        v = arcWardGround(n, m, x, y, S);
      } else if (decor === 'healheart') {
        v = arcHeartGround(n, m, x, y, S);
      } else if (decor === 'emberfields') {
        v = antAshGround(n, m, x, y, S);
      } else if (decor === 'broodfurnace') {
        v = antSlagGround(n, m, x, y, S);
      } else if (decor === 'heartofantares') {
        v = antHeartGround(n, m, x, y, S);
      } else if (decor === 'frostgate') {
        v = dracoFrostGround(n, m, x, y, S);
      } else if (decor === 'scalespire') {
        v = dracoSpireGround(n, m, x, y, S);
      } else if (decor === 'coldthrone') {
        v = dracoThroneGround(n, m, x, y, S);
      } else if (decor === 'sun' || decor === 'moon') {
        v = lumGround(decor, n, m, x, y, S);
      } else if (decor === 'plasma' || decor === 'blacksun') {
        // the plasma floor: the granules of a sun's surface; Sol's floor: fine dark dust
        v = lumGround(decor === 'plasma' ? 'sun' : 'moon', n, m, x, y, S);
      } else {
        // old stone tiles with moss
        const tx = (x % 128) < 3 || (y % 128) < 3 ? -0.28 : 0;
        v = 0.88 + (n - 0.5) * 0.3 + (m - 0.5) * 0.15 + tx;
      }
      // (no single-pixel "sparkle grains" any more: through the bump map each one became a sharp lit dot,
      // and on the iPhone the lit ground round the hero, the Frost Field and light pools was speckled)
      const c = Math.max(0, Math.min(255, v * 255));
      const i = (y * S + x) * 4;
      data[i] = data[i + 1] = data[i + 2] = c;
      data[i + 3] = 255;
    }
  }
}

// (painted once a visit: a new one each battle was also cleaned afresh on Apple devices, about 30 ms of the battle's
// first frame on an iPhone, texfix.js; each battle's texture is made from this one picture)
let sigilCanvas = null;
export function sigilTexture() {
  if (!sigilCanvas) sigilCanvas = stillCanvas(paintSigil());
  const tex = new THREE.CanvasTexture(sigilCanvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
function paintSigil() {
  const S = 512;
  const cv = document.createElement('canvas');
  cv.width = cv.height = S;
  const ctx = cv.getContext('2d');
  ctx.translate(S / 2, S / 2);
  const R = S * 0.105; // one "flower of life" circle
  ctx.strokeStyle = '#ffffff';
  ctx.shadowColor = '#ffffff';
  const ring = (x, y, r, w, blur, alpha) => {
    ctx.globalAlpha = alpha;
    ctx.lineWidth = w;
    ctx.shadowBlur = blur;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.stroke();
  };
  for (const pass of [[6, 18, 0.35], [2, 0, 0.9]]) {
    ring(0, 0, R, pass[0], pass[1], pass[2]);
    for (let i = 0; i < 6; i++) ring(Math.cos((i / 6) * Math.PI * 2) * R, Math.sin((i / 6) * Math.PI * 2) * R, R, pass[0], pass[1], pass[2]);
    ring(0, 0, R * 2, pass[0], pass[1], pass[2]);
    ring(0, 0, R * 2.15, pass[0] * 0.6, pass[1], pass[2] * 0.6);
  }
  // runes around the edge
  ctx.shadowBlur = 8;
  ctx.globalAlpha = 0.7;
  ctx.fillStyle = '#ffffff';
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    ctx.save();
    ctx.rotate(a);
    ctx.fillRect(R * 2.32, -3, i % 3 === 0 ? 14 : 6, 6);
    ctx.restore();
  }
  return cv;
}

let _poolTex = null;
export function lightPool(color, radius = 3.2) {
  if (!_poolTex) {
    const S = 128;
    const cv = document.createElement('canvas');
    cv.width = cv.height = S;
    const ctx = cv.getContext('2d');
    const g = ctx.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
    g.addColorStop(0, 'rgba(255,255,255,0.9)');
    g.addColorStop(0.35, 'rgba(255,255,255,0.35)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, S, S);
    _poolTex = new THREE.CanvasTexture(stillCanvas(cv)); // (sent anew each battle, its cleaned picture kept: texfix.js)
  }
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(radius * 2, radius * 2).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ map: _poolTex, color: glow(color, 0.55), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })
  );
  m.position.y = 0.06;
  return m;
}

// ---------------------------------------------------------------------------
// Enemies (merged, vertex-coloured, drawn as instanced hordes). Face +Z.
// ---------------------------------------------------------------------------
export function scalelingGeo() {
  const skin = 0x3f9442, dark = 0x24562a, belly = 0xb5d27a, claw = 0xe8e0c0;
  const body = mergeParts([
    part(G.cap(0.11, 0.3), dark, [-0.16, 0.28, 0]),
    part(G.cap(0.11, 0.3), dark, [0.16, 0.28, 0]),
    part(G.cap(0.3, 0.42, 4, 10), skin, [0, 0.82, 0], [0.25, 0, 0], [1, 1, 0.9]),
    part(G.sphere(0.24, 10, 8), belly, [0, 0.76, 0.15], [0.25, 0, 0], [1, 1.25, 0.55]),
    part(G.sphere(0.22, 10, 8), skin, [0, 1.3, 0.12], [0, 0, 0], [1, 0.85, 1.1]),
    part(G.box(0.24, 0.14, 0.3), skin, [0, 1.24, 0.36]),
    part(G.cone(0.13, 0.7, 6), skin, [0, 0.55, -0.42], [-2.1, 0, 0]),
    part(G.cone(0.06, 0.18, 4), dark, [0, 1.15, -0.22], [-0.6, 0, 0]),
    part(G.cone(0.06, 0.16, 4), dark, [0, 0.95, -0.3], [-0.6, 0, 0]),
    part(G.cone(0.07, 0.2, 4), dark, [0, 1.45, -0.05], [-0.4, 0, 0]),
    part(G.cap(0.07, 0.34), skin, [-0.36, 0.86, 0.14], [0.9, 0, 0.3]),
    part(G.cap(0.07, 0.34), skin, [0.36, 0.86, 0.14], [0.9, 0, -0.3]),
    part(G.cone(0.05, 0.12, 4), claw, [-0.42, 0.7, 0.34], [1.6, 0, 0]),
    part(G.cone(0.05, 0.12, 4), claw, [0.42, 0.7, 0.34], [1.6, 0, 0]),
  ]);
  const glowGeo = mergeParts([
    part(G.sphere(0.045, 6, 5), glow(0xffc23a, 2.4), [-0.1, 1.34, 0.31]),
    part(G.sphere(0.045, 6, 5), glow(0xffc23a, 2.4), [0.1, 1.34, 0.31]),
  ]);
  return { body, glow: glowGeo };
}

// Grey Drone: a small turned saucer (the Abductor's little cousin). A dark rim band stands in for
// an ink outline (it is drawn by the hundred, so it gets no outline shell), a sensor eye
// underneath, twin antennae, and one accent: the teal dome and light ring.
// Draco Flamer: a scaleling bred for fire: rust-red scales, a horned brow, a glowing throat sac
// (the accent) that flares before it breathes.
export function flamerGeo() {
  const skin = 0x9a3a1e, dark = 0x4a1a10, belly = 0xe0a060, horn = 0xe8dcc0;
  const body = mergeParts([
    part(G.cap(0.12, 0.3), dark, [-0.17, 0.28, 0]),
    part(G.cap(0.12, 0.3), dark, [0.17, 0.28, 0]),
    part(G.cap(0.32, 0.44, 4, 10), skin, [0, 0.84, 0], [0.3, 0, 0], [1, 1, 0.9]),
    part(G.sphere(0.25, 10, 8), belly, [0, 0.78, 0.16], [0.3, 0, 0], [1, 1.25, 0.55]),
    part(G.sphere(0.23, 10, 8), skin, [0, 1.34, 0.14], [0, 0, 0], [1, 0.85, 1.15]),
    part(G.box(0.26, 0.15, 0.34), skin, [0, 1.27, 0.4]),
    part(G.cone(0.05, 0.26, 4), horn, [-0.12, 1.55, 0.06], [-0.6, 0, 0.3]),
    part(G.cone(0.05, 0.26, 4), horn, [0.12, 1.55, 0.06], [-0.6, 0, -0.3]),
    part(G.cone(0.14, 0.7, 6), skin, [0, 0.56, -0.44], [-2.1, 0, 0]),
    ...[1.2, 1.0, 0.8].map((y, i) => part(G.cone(0.07, 0.2, 4), dark, [0, y, -0.2 - i * 0.08], [-0.6, 0, 0])),
    part(G.cap(0.07, 0.34), skin, [-0.37, 0.88, 0.14], [0.9, 0, 0.3]),
    part(G.cap(0.07, 0.34), skin, [0.37, 0.88, 0.14], [0.9, 0, -0.3]),
  ]);
  const glowGeo = mergeParts([
    part(G.sphere(0.045, 6, 5), glow(0xffd23a, 2.6), [-0.1, 1.38, 0.34]),
    part(G.sphere(0.045, 6, 5), glow(0xffd23a, 2.6), [0.1, 1.38, 0.34]),
    part(G.sphere(0.12, 8, 6), glow(0xff6a1a, 2.2), [0, 1.15, 0.36], [0, 0, 0], [1, 0.8, 0.7]),
  ]);
  return { body, glow: glowGeo };
}

export function droneGeo() {
  const hull = 0xb0b9c4, panel = 0x7d8691, steel = 0x3f464f, ink = 0x14181d;
  const body = mergeParts([
    part(lathe([[0, -0.14], [0.26, -0.14], [0.34, -0.1], [0.6, -0.03], [0.64, 0], [0.6, 0.04], [0.4, 0.1], [0.28, 0.13], [0, 0.13]], 20), hull, [0, 1.15, 0]),
    part(lathe([[0.62, -0.05], [0.67, -0.03], [0.67, 0.03], [0.62, 0.05]], 20), ink, [0, 1.15, 0]),
    part(lathe([[0.32, 0], [0.32, -0.06], [0.22, -0.13], [0, -0.15]], 14), steel, [0, 1.01, 0]),
    ...[0, 1, 2, 3].map((i) => part(G.box(0.22, 0.03, 0.08), panel, [Math.cos((i / 4) * TAU + 0.4) * 0.46, 1.215, Math.sin((i / 4) * TAU + 0.4) * 0.46], [0, -(i / 4) * TAU - 0.4, 0])),
    part(G.cyl(0.02, 0.02, 0.34, 4), steel, [0.16, 1.42, -0.12], [-0.3, 0, -0.25]),
    part(G.cyl(0.02, 0.02, 0.34, 4), steel, [-0.16, 1.42, -0.12], [-0.3, 0, 0.25]),
  ]);
  const glowGeo = mergeParts([
    part(new THREE.SphereGeometry(0.24, 14, 8, 0, TAU, 0, Math.PI / 2), glow(0x3dffc2, 1.0), [0, 1.27, 0], [0, 0, 0], [1, 0.8, 1]),
    part(G.torus(0.5, 0.025, 4, 28), glow(0x7dffd8, 2.6), [0, 1.2, 0], [Math.PI / 2, 0, 0]),
    part(G.sphere(0.08, 8, 6), glow(0xffffff, 3), [0, 0.86, 0]),
    part(G.sphere(0.03, 5, 4), glow(0x7dffd8, 3), [0.21, 1.58, -0.17]),
    part(G.sphere(0.03, 5, 4), glow(0x7dffd8, 3), [-0.21, 1.58, -0.17]),
  ]);
  return { body, glow: glowGeo };
}

// bare = without the built-in armour boxes (the Warlord wears real armour pieces instead)
export function bruteGeo(bare = false) {
  const skin = 0x50663a, dark = 0x2b3520, armor = 0x5b4a6e, bone = 0xe6dcc0;
  const body = mergeParts([
    part(G.cap(0.2, 0.45), dark, [-0.3, 0.45, 0]),
    part(G.cap(0.2, 0.45), dark, [0.3, 0.45, 0]),
    part(G.cap(0.55, 0.6, 4, 12), skin, [0, 1.35, 0], [0.2, 0, 0], [1.1, 1, 0.9]),
    ...(bare ? [] : [part(G.box(0.9, 0.6, 0.3), armor, [0, 1.45, 0.42], [0.2, 0, 0]), part(G.box(1.3, 0.25, 0.5), armor, [0, 1.85, 0.05])]),
    part(G.sphere(0.32, 12, 10), skin, [0, 2.1, 0.25], [0, 0, 0], [1, 0.85, 1.15]),
    part(G.box(0.36, 0.16, 0.36), skin, [0, 1.98, 0.5]),
    part(G.cone(0.08, 0.45, 5), bone, [-0.22, 2.36, 0.1], [-0.5, 0, 0.5]),
    part(G.cone(0.08, 0.45, 5), bone, [0.22, 2.36, 0.1], [-0.5, 0, -0.5]),
    part(G.cap(0.16, 0.55), skin, [-0.72, 1.4, 0.15], [0.6, 0, 0.25]),
    part(G.cap(0.16, 0.55), skin, [0.72, 1.4, 0.15], [0.6, 0, -0.25]),
    part(G.sphere(0.21, 10, 8), dark, [-0.82, 1.0, 0.48]),
    part(G.sphere(0.21, 10, 8), dark, [0.82, 1.0, 0.48]),
    part(G.cone(0.22, 1.0, 6), skin, [0, 0.8, -0.65], [-2.1, 0, 0]),
    part(G.cone(0.1, 0.3, 4), dark, [0, 1.95, -0.35], [-0.5, 0, 0]),
    part(G.cone(0.1, 0.3, 4), dark, [0, 1.6, -0.5], [-0.5, 0, 0]),
    part(G.cone(0.1, 0.28, 4), dark, [0, 1.25, -0.55], [-0.5, 0, 0]),
  ]);
  const glowGeo = mergeParts([
    part(G.sphere(0.06, 6, 5), glow(0xff3a3a, 4), [-0.13, 2.16, 0.55]),
    part(G.sphere(0.06, 6, 5), glow(0xff3a3a, 4), [0.13, 2.16, 0.55]),
    part(G.torus(0.13, 0.025, 4, 16), glow(0xff5a2a, 3), [0, 1.5, 0.6], [0.2, 0, 0]),
  ]);
  return { body, glow: glowGeo };
}

// ---- new enemy kinds --------------------------------------------------------
export function spitterGeo() {
  const skin = 0x6a5aa0, dark = 0x3a2f60, sac = 0x9adf4a;
  const body = mergeParts([
    part(G.cap(0.1, 0.3), dark, [-0.18, 0.27, 0]),
    part(G.cap(0.1, 0.3), dark, [0.18, 0.27, 0]),
    part(G.cap(0.32, 0.4, 4, 10), skin, [0, 0.78, -0.05], [0.55, 0, 0], [1, 1, 0.9]),
    part(G.sphere(0.24, 10, 8), skin, [0, 1.08, 0.32], [0, 0, 0], [1, 0.8, 1.2]),
    part(G.cone(0.16, 0.5, 6), skin, [0, 1.12, 0.62], [Math.PI / 2, 0, 0]),
    part(G.cone(0.12, 0.6, 6), skin, [0, 0.55, -0.45], [-2.0, 0, 0]),
    part(G.cone(0.06, 0.28, 4), dark, [0, 1.25, -0.05], [-0.4, 0, 0]),
    part(G.cone(0.06, 0.24, 4), dark, [0, 1.05, -0.3], [-0.6, 0, 0]),
  ]);
  const glowGeo = mergeParts([
    part(G.sphere(0.2, 10, 8), glow(sac, 1.6), [0, 0.86, 0.36], [0, 0, 0], [1, 0.9, 0.8]),
    part(G.sphere(0.04, 6, 5), glow(0xffe04a, 3), [-0.1, 1.16, 0.52]),
    part(G.sphere(0.04, 6, 5), glow(0xffe04a, 3), [0.1, 1.16, 0.52]),
  ]);
  return { body, glow: glowGeo };
}

export function exploderGeo() {
  const skin = 0x8a3a20, dark = 0x4a1a10;
  const body = mergeParts([
    part(G.sphere(0.5, 14, 10), skin, [0, 0.72, 0], [0, 0, 0], [1, 0.9, 1]),
    part(G.cap(0.08, 0.2), dark, [-0.25, 0.2, 0.1]),
    part(G.cap(0.08, 0.2), dark, [0.25, 0.2, 0.1]),
    part(G.cap(0.08, 0.2), dark, [0, 0.2, -0.25]),
    part(G.sphere(0.18, 10, 8), skin, [0, 1.12, 0.28]),
  ]);
  const glowGeo = mergeParts([
    part(G.torus(0.48, 0.035, 4, 24), glow(0xffa030, 3), [0, 0.72, 0], [Math.PI / 2, 0, 0]),
    part(G.torus(0.42, 0.03, 4, 24), glow(0xffa030, 3), [0, 0.72, 0], [0, 0, 0]),
    part(G.sphere(0.05, 6, 5), glow(0xffe04a, 3), [-0.07, 1.16, 0.44]),
    part(G.sphere(0.05, 6, 5), glow(0xffe04a, 3), [0.07, 1.16, 0.44]),
  ]);
  return { body, glow: glowGeo };
}

export function guardGeo() {
  const skin = 0x3f7a52, armor = 0x5b5f6e, dark = 0x24402e;
  const body = mergeParts([
    part(G.cap(0.12, 0.32), dark, [-0.18, 0.3, 0]),
    part(G.cap(0.12, 0.32), dark, [0.18, 0.3, 0]),
    part(G.cap(0.34, 0.45, 4, 10), skin, [0, 0.86, 0], [0.15, 0, 0]),
    part(G.box(0.7, 0.45, 0.35), armor, [0, 1.05, 0.05]),
    part(G.sphere(0.22, 10, 8), armor, [0, 1.42, 0.1], [0, 0, 0], [1, 0.9, 1.1]),
    part(G.cone(0.07, 0.3, 4), 0xc9a060, [0, 1.68, 0.05], [-0.3, 0, 0]),
    part(G.cone(0.13, 0.6, 6), skin, [0, 0.55, -0.42], [-2.1, 0, 0]),
    part(G.cap(0.07, 0.3), skin, [-0.38, 0.95, 0.25], [1.2, 0, 0.3]),
  ]);
  // the energy shield held in front
  const glowGeo = mergeParts([
    part(G.box(0.95, 1.05, 0.05), glow(0x6fe7ff, 1.1), [0.08, 0.95, 0.62], [0, 0, 0]),
    part(G.torus(0.5, 0.03, 4, 6), glow(0x9ff4ff, 2.6), [0.08, 0.95, 0.66], [0, 0, Math.PI / 6], [1, 1.1, 1]),
    part(G.box(0.24, 0.04, 0.02), glow(0xff4a3a, 3), [0, 1.44, 0.32]),
  ]);
  return { body, glow: glowGeo };
}

export function splitterGeo(small = false) {
  const c1 = 0x9a92b8, c2 = 0x6f6890;
  const k = small ? 0.55 : 1;
  const blobs = small ? [[0, 0.5, 0, 0.36]] : [[0, 0.62, 0, 0.42], [-0.32, 0.42, -0.1, 0.3], [0.32, 0.42, -0.1, 0.3]];
  const body = mergeParts([
    ...blobs.map(([x, y, z, r], i) => part(G.ico(r, 1), i ? c2 : c1, [x, y, z])),
    part(G.cap(0.07 * k, 0.25 * k), c2, [-0.15 * k, 0.15, 0.15 * k]),
    part(G.cap(0.07 * k, 0.25 * k), c2, [0.15 * k, 0.15, 0.15 * k]),
  ]);
  const glowGeo = mergeParts([
    ...blobs.map(([x, y, z, r]) => part(G.torus(r * 0.95, 0.025, 4, 18), glow(0xc9a6ff, 2.6), [x, y, z], [Math.PI / 2, 0, 0])),
    part(G.sphere(0.06, 6, 5), glow(0x3dffc2, 3), [-0.1 * k, blobs[0][1] + 0.1, blobs[0][3] * 0.9]),
    part(G.sphere(0.06, 6, 5), glow(0x3dffc2, 3), [0.1 * k, blobs[0][1] + 0.1, blobs[0][3] * 0.9]),
  ]);
  return { body, glow: glowGeo };
}

export function swarmerGeo() {
  const g = scalelingGeo();
  g.body.scale(0.55, 0.55, 0.55);
  g.glow.scale(0.55, 0.55, 0.55);
  return g;
}

// ---------------------------------------------------------------------------
// Heroes (groups with jointed limbs, animated each frame).
// ---------------------------------------------------------------------------
function limb(parent, x, y, z) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  parent.add(g);
  return g;
}
function mesh(geo, mat, x = 0, y = 0, z = 0, parent = null) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  if (parent) parent.add(m);
  return m;
}
function footRing(color) {
  const m = new THREE.Mesh(
    new THREE.RingGeometry(0.48, 0.6, 40).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: glow(color, 1.4), transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false })
  );
  m.position.y = 0.04;
  return m;
}

// a costume's cinematic piece, built on the hero's body
function costumeExtra(cos, body, glowCol) {
  if (!cos || !cos.extra) return {};
  const add = (geo, mat, x, y, z, parent) => mesh(geo, mat, x, y, z, parent);
  const light = (o = 0.8) => new THREE.MeshBasicMaterial({ color: glow(glowCol, 2.4), transparent: true, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  if (cos.extra === 'wings') {
    // two fans of light feathers, folded back over the shoulders
    const wings = [];
    for (const sx of [-1, 1]) {
      const w = limb(body, sx * 0.14, 1.42, -0.16);
      for (let j = 0; j < 6; j++) {
        const len = 0.86 - j * 0.08;
        const g = new THREE.PlaneGeometry(0.15, len);
        g.translate(0, len / 2, 0);
        const f = add(g, light(0.8 - j * 0.09), 0, 0, 0, w);
        f.rotation.z = -sx * (0.45 + j * 0.24);
      }
      w.rotation.x = -1.05;
      wings.push(w);
    }
    return { wings };
  }
  if (cos.extra === 'crown') {
    // a crown of light points over the head
    const crown = limb(body, 0, 1.9, -0.02);
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * TAU;
      const c = add(G.cone(0.03, 0.16 + (i % 2) * 0.08, 4), light(0.95), Math.cos(a) * 0.15, 0, Math.sin(a) * 0.15, crown);
      c.rotation.z = -Math.cos(a) * 0.3;
      c.rotation.x = Math.sin(a) * 0.3;
    }
    return { crown };
  }
  if (cos.extra === 'aurora' || cos.extra === 'embers') {
    // ribbons of aurora (or a ring of embers) circling the hero
    const orbit = limb(body, 0, 1.05, 0);
    if (cos.extra === 'aurora') {
      for (const [r, tilt] of [[0.55, 0.5], [0.62, -0.4]]) add(G.torus(r, 0.02, 5, 48), light(0.55), 0, 0, 0, orbit).rotation.set(Math.PI / 2 + tilt, tilt, 0);
    } else {
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * TAU;
        add(G.oct(0.06 + (i % 3) * 0.02), light(0.95), Math.cos(a) * 0.62, Math.sin(i * 2.1) * 0.35, Math.sin(a) * 0.62, orbit);
      }
    }
    return { orbit };
  }
  return {};
}

// The Arena's rank looks (data.js RANK_LOOKS), worn by any hero over their own look (and any costume).
// Gold: a laurel of gold leaves over the head with a gem at the front, a gold halo at the feet and motes
// of gold rising round the hero. Crystal: a crown of crystal spikes, three shards circling the chest, a
// cyan halo at the feet and sparks rising. The crown sits on the body (it bobs and leans with it),
// fitted to the top of each hero's head. Watch (the games' link, all three of the Watch's marks): three
// stars in a slanted row over the head, as Orion's belt, and a pale blue halo.
export function addRankLook(H, kind) {
  const p = H.parts, body = p && p.body;
  if (!body || (kind !== 'gold' && kind !== 'crystal' && kind !== 'watch')) return;
  // the top of the head: the highest solid part on the body's axis (not its glows, halo, floating
  // crystal, or a spear or staff held beside it: those are long and off the axis)
  H.group.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(body.matrixWorld).invert(), b = new THREE.Box3(), c = new THREE.Vector3(), sz = new THREE.Vector3();
  let top = 0;
  body.traverse((o) => {
    if (!o.isMesh || !o.geometry || o.material.transparent || o.material.isMeshBasicMaterial) return;
    if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
    b.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld).applyMatrix4(inv);
    b.getCenter(c);
    b.getSize(sz);
    if (Math.hypot(c.x, c.z) < 0.2 && sz.y < 1.4) top = Math.max(top, b.max.y);
  });
  top = clamp(top || 1.8, 1.4, 2.6);
  p.rankTop = top;
  const gold = kind === 'gold', watch = kind === 'watch', col = gold ? 0xffd36b : watch ? 0xa8d8ff : 0x7fe8ff;
  const light = (cl, o) => new THREE.MeshBasicMaterial({ color: glow(cl, 2.2), transparent: true, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  // (worn on the head: the laurel round its crown, the crystal spikes rising out of it)
  const lift = gold ? -0.07 : watch ? 0.42 : -0.03;
  const crown = limb(body, 0, top + lift, 0);
  crown.rotation.x = -0.1; // (worn tilted back a little)
  let shards = null, belt = null;
  if (watch) {
    // three stars in a slanted row, the middle one brightest: solid, so they show on a bright floor too
    belt = [];
    const starM = new THREE.MeshStandardMaterial({ color: 0xeaf6ff, metalness: 0.1, roughness: 0.3, emissive: 0x6fb8ff, emissiveIntensity: 1.1 });
    const rayM = new THREE.MeshStandardMaterial({ color: 0xa8d8ff, metalness: 0.1, roughness: 0.4, emissive: 0x3f8fe0, emissiveIntensity: 0.9 });
    for (let i = 0; i < 3; i++) {
      const st = limb(crown, (i - 1) * 0.24, (1 - i) * 0.08, 0);
      const k = i === 1 ? 1.5 : 1.25;
      mesh(G.oct(0.055 * k), starM, 0, 0, 0, st);
      // four rays: a small cross-shaped star
      for (let r = 0; r < 4; r++) {
        const ray = mesh(G.oct(1), rayM, 0, 0, 0, st);
        ray.scale.set(0.012 * k, 0.1 * k, 0.012 * k);
        ray.rotation.z = (r * Math.PI) / 4;
      }
      belt.push(st);
    }
  } else if (gold) {
    // two sprays of leaves from the back of the head round to the front, meeting at a gem
    const leafM = new THREE.MeshStandardMaterial({ color: 0xffc94d, metalness: 0.85, roughness: 0.28, emissive: 0x8a5a00, emissiveIntensity: 0.55 });
    const leafG = G.sphere(1, 8, 6), R = 0.185;
    for (const side of [-1, 1]) {
      for (let i = 0; i < 7; i++) {
        const a = side * (Math.PI - 0.32 - i * 0.34), out = i % 2 ? 0.025 : -0.012;
        const l = mesh(leafG, leafM, Math.sin(a) * (R + out), i * 0.012, Math.cos(a) * (R + out), crown);
        l.scale.set(0.038, 0.015, 0.09);
        l.rotation.set(-0.35, a + side * 1.25, side * 0.6);
      }
    }
    mesh(G.oct(0.05), light(0xfff3b0, 0.95), 0, 0.05, R + 0.03, crown);
    mesh(G.torus(R, 0.01, 4, 28), leafM, 0, 0, 0, crown).rotation.x = Math.PI / 2;
  } else {
    // a crown of crystal spikes, the front one tallest, each with a glowing core
    const glass = new THREE.MeshStandardMaterial({ color: 0xc8f8ff, metalness: 0.2, roughness: 0.12, emissive: 0x2fbfe8, emissiveIntensity: 0.85, transparent: true, opacity: 0.9 });
    const core = light(col, 0.6), oct = G.oct(1);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * TAU, h = i === 0 ? 0.22 : i % 2 ? 0.15 : 0.12;
      // (each spike rises from the band: its lower point just under it)
      const s = mesh(oct, glass, Math.sin(a) * 0.15, h * 0.85, Math.cos(a) * 0.15, crown);
      s.scale.set(0.045, h, 0.045);
      s.rotation.set(Math.cos(a) * 0.28, 0, -Math.sin(a) * 0.28);
      const k = mesh(oct, core, 0, 0, 0, s);
      k.scale.setScalar(0.55);
    }
    mesh(G.torus(0.15, 0.014, 4, 24), glass, 0, 0, 0, crown).rotation.x = Math.PI / 2;
    // three shards circling the chest
    shards = limb(body, 0, 1.05, 0);
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * TAU, s = mesh(oct, glass, Math.cos(a) * 0.72, 0, Math.sin(a) * 0.72, shards);
      s.scale.set(0.07, 0.17, 0.07);
      mesh(oct, core, 0, 0, 0, s).scale.setScalar(0.6);
    }
  }
  // a halo at the feet, and motes rising round the hero
  const halo = mesh(new THREE.RingGeometry(0.64, 0.72, 48).rotateX(-Math.PI / 2), light(col, 0.42), 0, 0.05, 0, H.group);
  const motes = [];
  for (let i = 0; i < 7; i++) motes.push(mesh(G.oct(gold ? 0.03 : 0.035), light(col, 0.9), 0, 0, 0, H.group));
  p.rank = (t, run, dead) => {
    if (!gold && !watch) crown.rotation.y = t * 0.5; // (the crystal crown turns slowly; the laurel stays put, its gem in front)
    if (belt) belt.forEach((st, i) => {
      st.position.y = (1 - i) * 0.08 + Math.sin(t * 2.2 + i * 1.7) * 0.025;
      st.rotation.y = t * 1.6 + i;
    });
    crown.position.y = top + lift;
    if (shards) {
      shards.rotation.y = t * 1.3;
      shards.children.forEach((s, i) => {
        s.position.y = Math.sin(t * 2 + i * 2.1) * 0.12;
        s.rotation.y = t * 3 + i;
      });
    }
    const f = dead ? Math.max(0, 1 - (H.fall || 0)) : 1;
    halo.material.opacity = (0.32 + Math.sin(t * 3) * 0.1) * f;
    halo.scale.setScalar(1 + Math.sin(t * 3) * 0.04);
    motes.forEach((m, i) => {
      const u = (t * 0.45 + i / motes.length) % 1, a = i * 2.4 + t * 0.8;
      m.position.set(Math.cos(a) * (0.35 + 0.15 * (i % 2)), 0.2 + u * 2.1, Math.sin(a) * (0.35 + 0.15 * (i % 2)));
      m.material.opacity = Math.sin(Math.PI * u) * 0.85 * f;
      m.rotation.y = t * 2 + i;
    });
  };
}

export function makeLyra(cos = null) {
  const group = new THREE.Group();
  const body = new THREE.Group();
  group.add(body);
  const P = (cos && cos.pal) || {};
  const M = {
    armor: new THREE.MeshStandardMaterial({ color: P.armor ?? 0x8fb8f0, roughness: 0.4, metalness: 0.2 }),
    gold: new THREE.MeshStandardMaterial({ color: P.gold ?? 0xe0b85c, roughness: 0.3, metalness: 0.55 }),
    skin: new THREE.MeshStandardMaterial({ color: 0xc9dcf0, roughness: 0.6 }),
    hair: new THREE.MeshStandardMaterial({ color: P.hair ?? 0xffe2a0, roughness: 0.7 }),
    suit: new THREE.MeshStandardMaterial({ color: P.suit ?? 0x1b2450, roughness: 0.6 }),
    cape: new THREE.MeshStandardMaterial({ color: P.cape ?? 0x12b3d6, roughness: 0.55, side: THREE.DoubleSide, emissive: P.cape ?? 0x000000, emissiveIntensity: cos ? 0.25 : 0 }),
    glow: new THREE.MeshBasicMaterial({ color: glow(P.glow ?? 0x6fe7ff, 2.6) }),
    gglow: new THREE.MeshBasicMaterial({ color: glow(P.gglow ?? 0xffd27a, 2.4) }),
  };
  const legL = limb(body, -0.11, 0.9, 0), legR = limb(body, 0.11, 0.9, 0);
  for (const L of [legL, legR]) {
    mesh(G.cap(0.085, 0.6), M.suit, 0, -0.4, 0, L);
    mesh(G.box(0.15, 0.13, 0.26), M.gold, 0, -0.8, 0.04, L);
    mesh(G.torus(0.09, 0.014, 4, 16), M.glow, 0, -0.62, 0, L).rotation.x = Math.PI / 2;
  }
  const torso = mesh(G.cap(0.2, 0.32, 4, 12), M.armor, 0, 1.2, 0, body);
  torso.scale.set(1, 1, 0.75);
  mesh(G.sphere(0.16, 12, 8), M.gold, 0, 1.28, 0.11, body).scale.set(1.1, 0.8, 0.4);
  mesh(G.cone(0.27, 0.34, 10), M.armor, 0, 0.93, 0, body);
  mesh(G.torus(0.2, 0.022, 5, 28), M.glow, 0, 1.0, 0, body).rotation.x = Math.PI / 2;
  mesh(G.box(0.03, 0.3, 0.02), M.glow, 0, 1.22, 0.16, body);
  for (const sx of [-1, 1]) mesh(G.sphere(0.115, 10, 8), M.gold, sx * 0.27, 1.42, 0, body);
  // cape: gives Lyra a strong colour read from the top-down camera
  const cape = limb(body, 0, 1.42, -0.14);
  const capeGeo = new THREE.PlaneGeometry(0.46, 0.9, 1, 4);
  capeGeo.translate(0, -0.45, 0);
  const cp = capeGeo.attributes.position;
  for (let i = 0; i < cp.count; i++) {
    const k = -cp.getY(i);
    cp.setX(i, cp.getX(i) * (1 + k * 0.5));
    cp.setZ(i, -Math.abs(cp.getX(i)) * 0.35 * k);
  }
  capeGeo.computeVertexNormals();
  mesh(capeGeo, M.cape, 0, 0, 0, cape);
  mesh(G.box(0.6, 0.06, 0.08), M.gold, 0, 0, 0.02, cape);
  const armL = limb(body, -0.29, 1.4, 0), armR = limb(body, 0.29, 1.4, 0);
  for (const A of [armL, armR]) {
    mesh(G.cap(0.06, 0.42), M.armor, 0, -0.27, 0, A);
    mesh(G.torus(0.068, 0.016, 4, 16), M.glow, 0, -0.42, 0, A).rotation.x = Math.PI / 2;
    mesh(G.sphere(0.06, 8, 6), M.skin, 0, -0.54, 0, A);
  }
  mesh(G.cap(0.06, 0.06), M.skin, 0, 1.5, 0, body);
  mesh(G.sphere(0.16, 16, 12), M.skin, 0, 1.66, 0, body);
  const hair = mesh(new THREE.SphereGeometry(0.175, 16, 10, 0, TAU, 0, Math.PI * 0.55), M.hair, 0, 1.68, -0.02, body);
  hair.rotation.x = -0.35;
  mesh(G.cap(0.055, 0.34), M.hair, 0, 1.48, -0.2, body).rotation.x = 0.35;
  for (const sx of [-1, 1]) mesh(G.sphere(0.024, 6, 5), M.glow, sx * 0.058, 1.67, 0.145, body);
  const halo = mesh(G.torus(0.21, 0.014, 6, 40), M.gglow, 0, 1.97, -0.04, body);
  halo.rotation.x = Math.PI / 2 - 0.25;
  const crystal = mesh(G.oct(0.11), M.glow, 0.45, 1.75, 0, group);
  crystal.scale.set(1, 1.7, 1);
  const ring = footRing(P.glow ?? 0x6fe7ff);
  group.add(ring);
  return { group, phase: 0, fall: 0, parts: { body, legL, legR, armL, armR, crystal, halo, ring, cape, ...costumeExtra(cos, body, P.glow ?? 0x6fe7ff) } };
}

export function makeOru(cos = null) {
  const group = new THREE.Group();
  const body = new THREE.Group();
  group.add(body);
  const P = (cos && cos.pal) || {};
  const M = {
    obs: new THREE.MeshStandardMaterial({ color: P.obs ?? 0x2e2840, roughness: 0.35, metalness: 0.3 }),
    stone: new THREE.MeshStandardMaterial({ color: P.stone ?? 0x6b6178, roughness: 0.8 }),
    gold: new THREE.MeshStandardMaterial({ color: P.gold ?? 0xe0b85c, roughness: 0.3, metalness: 0.55 }),
    glow: new THREE.MeshBasicMaterial({ color: glow(P.glow ?? 0xb48cff, 3) }),
    gglow: new THREE.MeshBasicMaterial({ color: glow(P.gglow ?? 0xffd27a, 2.4) }),
  };
  const legL = limb(body, -0.17, 0.8, 0), legR = limb(body, 0.17, 0.8, 0);
  for (const L of [legL, legR]) {
    mesh(G.cap(0.13, 0.42), M.obs, 0, -0.38, 0, L);
    mesh(G.box(0.22, 0.14, 0.32), M.gold, 0, -0.73, 0.05, L);
  }
  const torso = mesh(G.ico(0.4, 0), M.obs, 0, 1.15, 0, body);
  torso.scale.set(1, 1.1, 0.8);
  mesh(G.torus(0.34, 0.035, 5, 28), M.gold, 0, 0.95, 0, body).rotation.x = Math.PI / 2;
  mesh(G.oct(0.12), M.glow, 0, 1.2, 0.3, body).scale.set(1, 1.3, 0.6);
  for (const [x, y, z, rz, s] of [[-0.2, 1.55, -0.25, 0.35, 1], [0.05, 1.7, -0.3, -0.1, 1.3], [0.24, 1.5, -0.22, -0.4, 0.9]]) {
    const c = mesh(G.oct(0.12 * s), M.glow, x, y, z, body);
    c.scale.set(1, 2.4, 1);
    c.rotation.z = rz;
  }
  for (const sx of [-1, 1]) mesh(G.dode(0.16), M.stone, sx * 0.42, 1.45, 0, body);
  const armL = limb(body, -0.45, 1.38, 0), armR = limb(body, 0.45, 1.38, 0);
  for (const A of [armL, armR]) {
    mesh(G.cap(0.1, 0.4), M.obs, 0, -0.3, 0, A);
    mesh(G.sphere(0.12, 10, 8), M.gold, 0, -0.6, 0, A);
  }
  const head = mesh(G.box(0.28, 0.3, 0.28), M.obs, 0, 1.78, 0, body);
  head.rotation.y = Math.PI / 4;
  mesh(G.box(0.24, 0.045, 0.05), M.glow, 0, 1.8, 0.17, body);
  for (const sx of [-1, 0, 1]) mesh(G.cone(0.04, 0.18, 4), M.gold, sx * 0.1, 2.01, 0, body);
  const halo = mesh(G.torus(0.24, 0.014, 6, 6), M.gglow, 0, 2.15, 0, body);
  halo.rotation.x = Math.PI / 2;
  const crystal = mesh(G.oct(0.13), M.glow, 0.5, 1.8, 0, group);
  crystal.scale.set(1, 1.8, 1);
  const ring = footRing(P.glow ?? 0xb48cff);
  group.add(ring);
  return { group, phase: 0, fall: 0, parts: { body, legL, legR, armL, armR, crystal, halo, ring, ...costumeExtra(cos, body, P.glow ?? 0xb48cff) } };
}

// ---------------------------------------------------------------------------
// The legendary heroes (earned through goals or bought with rubies) are built by hand in far
// more detail than the first two: hundreds of shaped pieces, painted in gradients, fused per
// limb into a few meshes (metal, cloth, light), so they cost no more to draw than Lyra.
// ---------------------------------------------------------------------------
// place: scale, turn (x, then y, then z) and move a geometry; paint: one colour or a gradient
// along y; fuse: many painted pieces into one geometry
function place(geo, pos = [0, 0, 0], rot = [0, 0, 0], scale = [1, 1, 1]) {
  geo.scale(scale[0], scale[1], scale[2]);
  if (rot[0]) geo.rotateX(rot[0]);
  if (rot[1]) geo.rotateY(rot[1]);
  if (rot[2]) geo.rotateZ(rot[2]);
  return geo.translate(pos[0], pos[1], pos[2]);
}
const _pa = new THREE.Color(), _pb = new THREE.Color();
function paint(geo, c1, c2 = null, y0 = 0, y1 = 1) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  const p = g.attributes.position, a = new Float32Array(p.count * 3);
  _pa.set(c1);
  _pb.set(c2 ?? c1);
  for (let i = 0; i < p.count; i++) {
    const k = c2 === null ? 0 : clamp((p.getY(i) - y0) / (y1 - y0), 0, 1);
    a[i * 3] = _pa.r + (_pb.r - _pa.r) * k;
    a[i * 3 + 1] = _pa.g + (_pb.g - _pa.g) * k;
    a[i * 3 + 2] = _pa.b + (_pb.b - _pa.b) * k;
  }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  return g;
}
function fuse(list) {
  const n = list.reduce((s, g) => s + g.attributes.position.count, 0);
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3);
  let at = 0;
  for (const g of list) {
    pos.set(g.attributes.position.array, at);
    nor.set(g.attributes.normal.array, at);
    col.set(g.attributes.color.array, at);
    at += g.attributes.position.count * 3;
    g.dispose();
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  out.setAttribute('color', new THREE.BufferAttribute(col, 3));
  out.computeBoundingSphere();
  return out;
}
// a limb's pieces, one mesh per kind of surface
function kit(parent, M, sets) {
  const out = {};
  for (const k in sets) {
    if (!sets[k].length) continue;
    out[k] = new THREE.Mesh(fuse(sets[k]), M[k]);
    parent.add(out[k]);
  }
  return out;
}
// the surfaces of a legendary hero: polished metal, cloth and skin, the hero's light (one shared
// material in the hero's colour, so the power stages recolour it), and soft additive light
function legendMats(glowCol, gglowCol) {
  return {
    metal: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.3, metalness: 0.5 }),
    matte: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, metalness: 0.05, side: THREE.DoubleSide }),
    light: new THREE.MeshBasicMaterial({ vertexColors: true, color: glow(glowCol, 2.3) }),
    soft: new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }),
    halo: new THREE.MeshBasicMaterial({ color: glow(gglowCol, 2.2), transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }),
  };
}
// a tube along a curve that narrows toward its end (hair, ribbons)
function taperTube(curve, r, segs = 16, end = 0.25, radial = 6) {
  const g = new THREE.TubeGeometry(curve, segs, r, radial, false);
  const p = g.attributes.position, uv = g.attributes.uv, c = new THREE.Vector3(), v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    const u = uv.getX(i);
    curve.getPointAt(u, c);
    v.fromBufferAttribute(p, i).sub(c).multiplyScalar(1 - (1 - end) * u).add(c);
    p.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals();
  return g;
}

// Sera, the Tide Singer: a slender singer of the Sirian tides in pearl and sea-glass armour, a
// skirt of scale petals, hair that flows like water, fins of light on her back, and the Tide
// Staff, a crescent holding a pearl of the sea. She glides more than she runs; three drops of
// living water circle her.
export function makeSera(cos = null) {
  const P = (cos && cos.pal) || {};
  const glowCol = P.glow ?? 0x5ff0d0;
  const C = { pearl: P.armor ?? 0xd4f2ec, teal: P.teal ?? 0x23a594, deep: P.deep ?? 0x0f5f63, navy: P.suit ?? 0x0c2232, silver: P.gold ?? 0xe8f2ff, hair: P.hair ?? 0x27398e, tip: P.tip ?? 0x37d2c4, skin: 0xe6ddd6 };
  const M = legendMats(glowCol, P.gglow ?? 0x9ff6ff);
  const group = new THREE.Group(), body = new THREE.Group();
  group.add(body);
  const S = { metal: [], matte: [], light: [], soft: [] };

  // body: a corset of sea-glass, pearl shells over the heart, a belt with a shell clasp
  S.matte.push(paint(place(G.cap(0.14, 0.12, 4, 12), [0, 0.98, 0], [0, 0, 0], [1, 1, 0.8]), C.navy));
  S.metal.push(paint(place(G.cap(0.165, 0.26, 6, 16), [0, 1.24, 0], [0, 0, 0], [1, 1, 0.72]), C.deep, C.pearl, 1.02, 1.42));
  // a gorget of silver lames, and a great scallop of pearl fanning up from the heart
  for (let i = 0; i < 2; i++) S.metal.push(paint(place(new THREE.TorusGeometry(0.162 - i * 0.008, 0.016, 5, 24, Math.PI), [0, 1.42 - i * 0.045, 0], [Math.PI / 2, 0, 0], [1, 1, 0.76]), C.silver));
  for (let i = 0; i < 7; i++) S.metal.push(paint(place(G.cone(0.022, 0.17, 4), [Math.sin((i - 3) * 0.32) * 0.07, 1.3 + Math.cos((i - 3) * 0.32) * 0.07, 0.122], [0, 0, -(i - 3) * 0.32], [1, 1, 0.45]), C.pearl, C.silver, 1.28, 1.42));
  S.metal.push(paint(place(G.torus(0.13, 0.024, 6, 30), [0, 1.46, 0], [Math.PI / 2, 0, 0], [1, 1, 0.8]), C.silver));
  S.metal.push(paint(place(G.torus(0.158, 0.022, 6, 30), [0, 1.04, 0], [Math.PI / 2, 0, 0], [1, 1, 0.78]), C.silver));
  for (let i = 0; i < 5; i++) S.metal.push(paint(place(G.cone(0.02, 0.13, 4), [0, 1.06, 0.13], [0, 0, (i - 2) * 0.42]), C.silver));
  S.light.push(paint(place(G.sphere(0.042, 12, 10), [0, 1.27, 0.125]), 0xffffff));
  S.light.push(paint(place(G.torus(0.134, 0.008, 4, 30), [0, 1.47, 0], [Math.PI / 2, 0, 0], [1, 1, 0.8]), 0xbfffff));
  S.light.push(paint(place(G.torus(0.162, 0.007, 4, 30), [0, 1.04, 0], [Math.PI / 2, 0, 0], [1, 1, 0.78]), 0xbfffff));
  for (const sx of [-1, 1]) S.light.push(paint(place(G.box(0.01, 0.26, 0.01), [sx * 0.1, 1.2, 0.105], [0, 0, sx * 0.25]), 0x9fe8e0));
  // shoulders: layered scallop shells, and fins of sea-glass sweeping up and back
  for (const sx of [-1, 1]) {
    for (let i = 0; i < 2; i++) {
      S.metal.push(paint(place(new THREE.SphereGeometry(0.12 - i * 0.028, 16, 8, 0, TAU, 0, Math.PI / 2), [sx * (0.25 + i * 0.03), 1.42 - i * 0.05, 0], [0, 0, -sx * (0.45 + i * 0.2)], [1.1, 0.7, 1]), i ? C.teal : C.pearl, i ? C.deep : C.silver, 1.3, 1.5));
    }
    S.metal.push(paint(place(G.cone(0.03, 0.3, 4), [sx * 0.31, 1.58, -0.05], [-0.35, 0, -sx * 0.6]), C.silver, C.pearl, 1.45, 1.7));
    S.light.push(paint(place(G.oct(0.022), [sx * 0.39, 1.71, -0.1]), 0xffffff));
  }
  // neck, head and face; the glow of her eyes and a pearl on the brow
  S.matte.push(paint(place(G.cap(0.05, 0.06), [0, 1.52, 0]), C.skin));
  S.matte.push(paint(place(G.sphere(0.15, 20, 14), [0, 1.68, 0], [0, 0, 0], [0.95, 1.04, 1]), C.skin));
  for (const sx of [-1, 1]) S.light.push(paint(place(G.sphere(0.022, 8, 6), [sx * 0.055, 1.685, 0.142], [0, 0, 0], [1.4, 0.75, 0.6]), 0xffffff));
  S.light.push(paint(place(G.oct(0.024), [0, 1.775, 0.13], [0, 0, 0], [1, 1.4, 0.7]), 0xffffff));
  // hair: a crown of deep blue turning to sea-green at the ends (swept back, the face clear),
  // locks beside the face
  S.matte.push(paint(place(new THREE.SphereGeometry(0.163, 20, 12, 0, TAU, 0, Math.PI * 0.44), [0, 1.69, -0.02], [-0.5, 0, 0]), C.hair, C.hair));
  S.matte.push(paint(place(G.sphere(0.13, 14, 10), [0, 1.62, -0.09], [0, 0, 0], [1.05, 1.1, 0.9]), C.hair));
  for (const sx of [-1, 1]) S.matte.push(paint(place(G.cap(0.035, 0.22, 4, 8), [sx * 0.125, 1.57, 0.03], [0, 0, sx * 0.08]), C.tip, C.hair, 1.45, 1.7));
  // the crest: three fins of silver over the brow
  S.metal.push(paint(place(G.cone(0.034, 0.34, 4), [0, 1.9, -0.04], [-0.55, 0, 0]), C.silver, C.pearl, 1.78, 2.05));
  for (const sx of [-1, 1]) S.metal.push(paint(place(G.cone(0.026, 0.25, 4), [sx * 0.09, 1.86, -0.03], [-0.4, 0, -sx * 0.55]), C.silver, C.pearl, 1.76, 1.98));
  kit(body, M, S);

  // hair that flows like water: two streams behind her, swaying with every step
  const hair = [];
  for (const sx of [-1, 1]) {
    const h = limb(body, sx * 0.05, 1.64, -0.13);
    const L = { matte: [], light: [] };
    for (let j = 0; j < 2; j++) {
      const o = j * 0.05;
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(sx * o, 0, 0), new THREE.Vector3(sx * (0.05 + o), -0.25, -0.08), new THREE.Vector3(sx * (0.02 + o), -0.52, -0.13), new THREE.Vector3(sx * (0.08 + o * 1.5), -0.78 + j * 0.12, -0.08),
      ]);
      L.matte.push(paint(taperTube(curve, 0.042 - j * 0.008, 18, 0.2), C.tip, C.hair, -0.75, -0.05));
      const e = curve.getPointAt(1);
      L.light.push(paint(place(G.sphere(0.018, 8, 6), [e.x, e.y, e.z]), 0xffffff));
    }
    kit(h, M, L);
    hair.push(h);
  }
  // the skirt: two layers of scale petals, sea-green over midnight, flaring out at the hem
  const skirt = limb(body, 0, 1.0, 0);
  {
    const K = { matte: [], metal: [] };
    const petal = (w, len, r0, flare, a, c1, c2) => {
      const g = new THREE.PlaneGeometry(w, len, 1, 5);
      g.translate(0, -len / 2, 0);
      const p = g.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const k = -p.getY(i) / len;
        p.setX(i, p.getX(i) * (1 + k * 0.9) * (1 - Math.max(0, k - 0.85) * 2.4));
        p.setZ(i, r0 + flare * k * k + 0.02 * k);
      }
      g.computeVertexNormals();
      g.rotateY(a);
      return paint(g, c1, c2, -len, 0);
    };
    for (let i = 0; i < 10; i++) K.matte.push(petal(0.13, 0.48, 0.13, 0.16, (i / 10) * TAU + 0.31, C.navy, C.deep));
    for (let i = 0; i < 10; i++) K.matte.push(petal(0.15, 0.56, 0.15, 0.2, (i / 10) * TAU, C.tip, C.teal));
    // a silver hem bead on every outer petal
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * TAU;
      K.metal.push(paint(place(G.sphere(0.018, 6, 5), [Math.sin(a) * 0.36, -0.53, Math.cos(a) * 0.36]), C.silver));
    }
    kit(skirt, M, K);
  }
  // legs: slender, silver at the knee, sea-glass greaves, boots with a fin at the heel
  const legL = limb(body, -0.1, 0.92, 0), legR = limb(body, 0.1, 0.92, 0);
  for (const L of [legL, legR]) {
    kit(L, M, {
      matte: [paint(place(G.cap(0.072, 0.36), [0, -0.24, 0]), C.navy)],
      metal: [
        paint(place(G.sphere(0.068, 12, 8), [0, -0.47, 0.035], [0, 0, 0], [1, 0.85, 0.75]), C.silver),
        paint(place(G.cyl(0.07, 0.048, 0.36, 12), [0, -0.66, 0]), C.deep, C.teal, -0.84, -0.5),
        paint(place(G.box(0.1, 0.07, 0.22), [0, -0.875, 0.04]), C.silver),
        paint(place(G.cone(0.032, 0.2, 4), [0, -0.8, -0.1], [-2.2, 0, 0]), C.silver, C.pearl, -0.9, -0.7),
      ],
      light: [paint(place(G.torus(0.066, 0.01, 4, 18), [0, -0.56, 0], [Math.PI / 2, 0, 0]), 0xffffff)],
    });
  }
  // arms: sea-glass bracers with a fin of silver, a ring of light at the wrist
  const armL = limb(body, -0.25, 1.4, 0), armR = limb(body, 0.25, 1.4, 0);
  for (const [A, sx] of [[armL, -1], [armR, 1]]) {
    kit(A, M, {
      matte: [paint(place(G.cap(0.05, 0.22), [0, -0.16, 0]), C.navy), paint(place(G.sphere(0.05, 10, 8), [0, -0.57, 0]), C.skin)],
      metal: [
        paint(place(G.sphere(0.055, 10, 8), [0, -0.3, 0]), C.silver),
        paint(place(G.cyl(0.058, 0.046, 0.2, 10), [0, -0.42, 0]), C.deep, C.teal, -0.52, -0.32),
        paint(place(G.cone(0.022, 0.24, 3), [sx * 0.05, -0.38, -0.03], [0, 0, sx * 0.35]), C.silver, C.pearl, -0.5, -0.26),
      ],
      light: [paint(place(G.torus(0.052, 0.009, 4, 16), [0, -0.51, 0], [Math.PI / 2, 0, 0]), 0xffffff)],
    });
  }
  // the Tide Staff: a silver shaft wound with a ribbon of sea-glass, a crescent holding a pearl
  const staff = limb(armR, 0, -0.57, 0.04);
  {
    const helix = [];
    for (let i = 0; i <= 40; i++) {
      const k = i / 40, a = k * TAU * 4;
      helix.push(new THREE.Vector3(Math.cos(a) * 0.032, -0.5 + k * 1.25, Math.sin(a) * 0.032));
    }
    kit(staff, M, {
      metal: [
        paint(place(G.cyl(0.017, 0.017, 1.55, 8), [0, 0.18, 0]), C.silver),
        paint(place(new THREE.TorusGeometry(0.13, 0.02, 6, 28, Math.PI * 1.35), [0, 1.0, 0], [0, 0, -Math.PI * 0.175 + Math.PI]), C.silver, C.pearl, 0.9, 1.1),
        paint(place(G.cone(0.03, 0.12, 4), [0, -0.63, 0], [Math.PI, 0, 0]), C.silver),
      ],
      matte: [paint(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(helix), 80, 0.009, 4, false), C.teal, C.tip, -0.5, 0.75)],
      light: [paint(place(G.sphere(0.062, 14, 10), [0, 1.0, 0]), 0xffffff), paint(place(G.oct(0.02), [0.06, 0.86, 0], [0, 0, 0], [1, 1.6, 1]), 0xbfffff), paint(place(G.oct(0.02), [-0.06, 0.86, 0], [0, 0, 0], [1, 1.6, 1]), 0xbfffff)],
    });
    staff.rotation.x = -0.25;
  }
  // fins of light on her back: five spines and a membrane fading from sea-glow to nothing
  const wings = [];
  for (const sx of [-1, 1]) {
    const w = limb(body, sx * 0.08, 1.38, -0.12);
    const spines = [], tips = [];
    for (let j = 0; j < 5; j++) {
      const len = 0.95 - j * 0.12, a = -sx * (0.25 + j * 0.3);
      const g = G.cone(0.012, len, 4);
      g.translate(0, len / 2, 0);
      spines.push(paint(place(g, [0, 0, 0], [0, 0, a]), 0xffffff));
      tips.push(new THREE.Vector3(-Math.sin(a) * len, Math.cos(a) * len, 0));
    }
    // the membrane: a fan from the root through the spine tips, bowing in between
    const pos = [], col = [], root = new THREE.Vector3(), c0 = new THREE.Color(0x3ff0d8).multiplyScalar(0.55), c1 = new THREE.Color(0x0a4a50).multiplyScalar(0.3);
    for (let j = 0; j < tips.length - 1; j++) {
      const a = tips[j], b = tips[j + 1], m = a.clone().add(b).multiplyScalar(0.42);
      for (const [p, q] of [[a, m], [m, b]]) {
        pos.push(root.x, root.y, root.z, p.x, p.y, p.z, q.x, q.y, q.z);
        col.push(c0.r, c0.g, c0.b, c1.r, c1.g, c1.b, c1.r, c1.g, c1.b);
      }
    }
    const mg = new THREE.BufferGeometry();
    mg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    mg.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    mg.computeVertexNormals();
    w.add(new THREE.Mesh(mg, M.soft));
    kit(w, M, { light: spines });
    w.rotation.x = -1.05;
    wings.push(w);
  }
  // three drops of living water circling her
  const orbs = limb(body, 0, 1.1, 0);
  const drops = [];
  for (let i = 0; i < 3; i++) {
    const d = new THREE.Group();
    kit(d, M, { light: [paint(place(G.sphere(0.04, 10, 8), [0, 0, 0], [0, 0, 0], [1, 1.25, 1]), 0xffffff)], soft: [paint(G.sphere(0.085, 10, 8), 0x1a6a64)] });
    orbs.add(d);
    drops.push(d);
  }
  // the halo: a ring of water with drops strung on it
  const hs = [place(G.torus(0.2, 0.011, 6, 44), [0, 0, 0])];
  for (let i = 0; i < 8; i++) hs.push(place(G.oct(0.022), [Math.cos((i / 8) * TAU) * 0.2, Math.sin((i / 8) * TAU) * 0.2, 0], [0, 0, (i / 8) * TAU], [1, 1.5, 1]));
  const halo = new THREE.Mesh(fuse(hs.map((g) => paint(g, 0xffffff))), M.halo);
  halo.position.set(0, 1.98, -0.06);
  halo.rotation.x = Math.PI / 2 - 0.25;
  body.add(halo);
  // her pearl: a tear of sea-light that follows her
  const crystal = new THREE.Mesh(place(G.sphere(0.07, 14, 10), [0, 0, 0], [0, 0, 0], [0.8, 1.3, 0.8]), new THREE.MeshBasicMaterial({ color: glow(glowCol, 2.6) }));
  group.add(crystal);
  const ring = footRing(glowCol);
  group.add(ring);
  const anim = (t, run, dt, dead) => {
    if (dead) return;
    // she glides: a short stride, a float above the ground
    legL.rotation.x *= 0.5;
    legR.rotation.x *= 0.5;
    body.position.y += 0.06 + Math.sin(t * 2.2) * 0.035;
    skirt.rotation.x = run * 0.28 + Math.sin(t * 3) * 0.03;
    skirt.rotation.y = Math.sin(t * 1.7) * 0.08;
    hair[0].rotation.x = 0.15 + run * 0.6 + Math.sin(t * 3.4) * 0.09;
    hair[1].rotation.x = 0.15 + run * 0.6 + Math.sin(t * 3.4 + 0.8) * 0.09;
    hair[0].rotation.z = Math.sin(t * 2.1) * 0.08;
    hair[1].rotation.z = Math.sin(t * 2.1 + 1) * 0.08;
    orbs.rotation.y = t * 1.4;
    drops.forEach((d, i) => {
      const a = (i / 3) * TAU;
      d.position.set(Math.cos(a) * 0.62, Math.sin(t * 2.6 + i * 2) * 0.22 + (i - 1) * 0.18, Math.sin(a) * 0.62);
    });
  };
  return { group, phase: 0, fall: 0, parts: { body, legL, legR, armL, armR, crystal, halo, ring, wings, skirt, hair, staff, anim, ...costumeExtra(cos, body, glowCol) } };
}

// Kael, the Sun Warden: a towering warden of the old sun temples in layered bronze plate, a
// sun of gold on his breast, a crest of sun-blades on his helm, a crimson cape and tabard, the
// Sun Shield on his arm and the Dawnspear in his hand. A corona turns behind his head, and
// embers rise round him all the time.
export function makeKael(cos = null) {
  const P = (cos && cos.pal) || {};
  const glowCol = P.glow ?? 0xffb347;
  const C = { bronze: P.obs ?? 0x8f5a2a, bronzeHi: P.obsHi ?? 0xc08a4a, gold: P.gold ?? 0xf5c75a, iron: P.iron ?? 0x2a201b, cloth: P.cloth ?? 0x9c2a22, clothDk: P.clothDk ?? 0x4a0f0d, ivory: P.ivory ?? 0xeadcbc };
  const M = legendMats(glowCol, P.gglow ?? 0xffe08a);
  const group = new THREE.Group(), body = new THREE.Group();
  group.add(body);
  const S = { metal: [], matte: [], light: [] };

  // the cuirass: a turned shell of bronze, brighter toward the shoulders
  const prof = [[0.2, 0.94], [0.31, 1.0], [0.37, 1.14], [0.385, 1.3], [0.36, 1.44], [0.27, 1.56], [0.15, 1.61]].map(([r, y]) => new THREE.Vector2(r, y));
  S.metal.push(paint(place(new THREE.LatheGeometry(prof, 20), [0, 0, 0], [0, 0, 0], [1, 1, 0.8]), C.bronze, C.bronzeHi, 0.95, 1.55));
  S.matte.push(paint(place(G.cap(0.25, 0.08, 4, 14), [0, 0.9, 0], [0, 0, 0], [1, 0.8, 0.8]), C.iron));
  S.matte.push(paint(place(G.cyl(0.1, 0.13, 0.14, 12), [0, 1.63, 0]), C.iron));
  // gold at the neck and the belt, a buckle, plates hanging over the hips
  S.metal.push(paint(place(G.torus(0.155, 0.026, 6, 28), [0, 1.6, 0], [Math.PI / 2, 0, 0], [1, 1, 0.8]), C.gold));
  S.metal.push(paint(place(G.torus(0.305, 0.036, 6, 36), [0, 0.98, 0], [Math.PI / 2, 0, 0], [1, 1, 0.8]), C.gold));
  S.metal.push(paint(place(G.box(0.13, 0.11, 0.05), [0, 0.98, 0.25]), C.gold));
  for (const a of [0.42, -0.42, Math.PI - 0.5, Math.PI + 0.5, 1.35, -1.35]) {
    S.metal.push(paint(place(G.box(0.19, 0.26, 0.035), [Math.sin(a) * 0.27, 0.8, Math.cos(a) * 0.23], [-0.18, a, 0]), C.bronze, C.bronzeHi, 0.68, 0.92));
    S.metal.push(paint(place(G.box(0.19, 0.025, 0.04), [Math.sin(a) * 0.275, 0.675, Math.cos(a) * 0.235], [-0.18, a, 0]), C.gold));
  }
  // the sun on his breast: a dark disc, twelve golden rays, a molten heart
  S.metal.push(paint(place(G.cyl(0.115, 0.115, 0.03, 24), [0, 1.3, 0.29], [Math.PI / 2, 0, 0]), C.iron));
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU, L = i % 2 ? 0.1 : 0.15;
    S.metal.push(paint(place(G.cone(0.024, L, 4), [Math.cos(a) * (0.12 + L / 2), 1.3 + Math.sin(a) * (0.12 + L / 2), 0.29], [0, 0, a - Math.PI / 2], [1, 1, 0.5]), C.gold));
  }
  S.light.push(paint(place(G.sphere(0.075, 16, 12), [0, 1.3, 0.305], [0, 0, 0], [1, 1, 0.45]), 0xffffff));
  S.light.push(paint(place(G.torus(0.095, 0.008, 4, 28), [0, 1.3, 0.31]), 0xffd9a0));
  // molten seams down the cuirass
  for (const sx of [-1, 1]) S.light.push(paint(place(G.box(0.012, 0.32, 0.012), [sx * 0.2, 1.2, 0.26], [0, sx * 0.55, 0]), 0xffc890));
  S.light.push(paint(place(G.torus(0.37, 0.008, 4, 40), [0, 1.14, 0], [Math.PI / 2, 0, 0], [1, 1, 0.8]), 0xffc890));
  // pauldrons: three lames of bronze edged in gold, crowned with sun-spikes
  for (const sx of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      const r = 0.21 - i * 0.035;
      S.metal.push(paint(place(new THREE.SphereGeometry(r, 18, 8, 0, TAU, 0, Math.PI / 2), [sx * (0.45 + i * 0.035), 1.5 - i * 0.075, 0], [0, 0, -sx * (0.4 + i * 0.22)], [1.15, 0.75, 1]), i % 2 ? C.bronze : C.bronzeHi, i % 2 ? C.bronzeHi : C.gold, 1.35, 1.62));
      S.metal.push(paint(place(G.torus(r * 1.12, 0.014, 4, 28), [sx * (0.45 + i * 0.035), 1.5 - i * 0.075, 0], [Math.PI / 2, 0, -sx * (0.4 + i * 0.22)], [1.03, 1, 0.9]), C.gold));
    }
    for (let i = 0; i < 3; i++) S.metal.push(paint(place(G.cone(0.032, 0.22 - i * 0.04, 4), [sx * (0.4 + i * 0.075), 1.66 - i * 0.03, -0.03], [0, 0, -sx * (0.25 + i * 0.25)]), C.gold));
  }
  // the helm: bronze with cheek guards, a burning visor, a gold circlet and a crest of sun-blades
  S.metal.push(paint(place(G.sphere(0.175, 18, 14), [0, 1.82, 0], [0, 0, 0], [1, 1.08, 1.05]), C.bronze, C.bronzeHi, 1.7, 1.98));
  for (const sx of [-1, 1]) S.metal.push(paint(place(G.box(0.05, 0.18, 0.15), [sx * 0.14, 1.75, 0.06], [0, sx * 0.25, 0]), C.bronze));
  S.metal.push(paint(place(G.box(0.03, 0.13, 0.04), [0, 1.765, 0.185]), C.gold));
  S.metal.push(paint(place(G.torus(0.178, 0.016, 4, 30), [0, 1.9, 0], [Math.PI / 2, 0, 0], [1, 1, 1.05]), C.gold));
  for (let i = 0; i < 7; i++) {
    const a = Math.PI * (0.15 + (i / 6) * 0.7), L = i === 3 ? 0.34 : i % 2 ? 0.24 : 0.28;
    S.metal.push(paint(place(G.box(0.035, L, 0.018), [Math.cos(a) * (0.14 + L / 2), 1.86 + Math.sin(a) * (0.14 + L / 2), -0.06], [0, 0, a - Math.PI / 2]), C.gold, 0xffe7a8, 1.95, 2.25));
  }
  S.light.push(paint(place(G.box(0.17, 0.026, 0.02), [0, 1.81, 0.18]), 0xffffff));
  kit(body, M, S);

  // the cape: heavy crimson with a gold bar at the shoulders and a sun on the back
  const cape = limb(body, 0, 1.52, -0.25);
  {
    const g = new THREE.PlaneGeometry(0.66, 1.08, 2, 6);
    g.translate(0, -0.54, 0);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const k = -p.getY(i);
      p.setX(i, p.getX(i) * (1 + k * 0.35));
      p.setZ(i, -Math.abs(p.getX(i)) * 0.32 * (0.4 + k) - k * 0.05);
    }
    g.computeVertexNormals();
    const K = { matte: [paint(g, C.clothDk, C.cloth, -1.08, -0.1)], metal: [paint(place(G.box(0.7, 0.06, 0.08), [0, 0, 0.02]), C.gold)] };
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU;
      K.metal.push(paint(place(G.cone(0.018, 0.09, 3), [Math.cos(a) * 0.11, -0.42 + Math.sin(a) * 0.11, -0.13], [0, 0, a - Math.PI / 2]), C.gold));
    }
    K.metal.push(paint(place(G.cyl(0.07, 0.07, 0.02, 16), [0, -0.42, -0.125], [Math.PI / 2, 0, 0]), C.gold));
    kit(cape, M, K);
  }
  // the tabard: a crimson panel in front, bordered in gold, a sun stitched on it
  const tabard = limb(body, 0, 0.97, 0.26);
  kit(tabard, M, {
    matte: [paint(place(G.box(0.22, 0.52, 0.015), [0, -0.27, 0]), C.cloth, C.clothDk, -0.5, 0)],
    metal: [
      paint(place(G.box(0.025, 0.52, 0.02), [-0.11, -0.27, 0.004]), C.gold), paint(place(G.box(0.025, 0.52, 0.02), [0.11, -0.27, 0.004]), C.gold),
      paint(place(G.box(0.24, 0.03, 0.02), [0, -0.52, 0.004]), C.gold), paint(place(G.cyl(0.055, 0.055, 0.02, 16), [0, -0.24, 0.01], [Math.PI / 2, 0, 0]), C.gold),
    ],
  });
  // legs: iron under bronze greaves, gold at the knee, molten seams
  const legL = limb(body, -0.17, 0.82, 0), legR = limb(body, 0.17, 0.82, 0);
  for (const L of [legL, legR]) {
    kit(L, M, {
      matte: [paint(place(G.cap(0.12, 0.28), [0, -0.2, 0]), C.iron)],
      metal: [
        paint(place(G.sphere(0.095, 12, 10), [0, -0.42, 0.05], [0, 0, 0], [1, 0.9, 0.8]), C.gold),
        paint(place(G.cone(0.032, 0.12, 4), [0, -0.42, 0.14], [Math.PI / 2, 0, 0]), C.gold),
        paint(place(G.cyl(0.118, 0.1, 0.32, 14), [0, -0.62, 0]), C.bronze, C.bronzeHi, -0.78, -0.46),
        paint(place(G.torus(0.113, 0.016, 4, 22), [0, -0.47, 0], [Math.PI / 2, 0, 0]), C.gold),
        paint(place(G.box(0.2, 0.12, 0.3), [0, -0.76, 0.05]), C.bronze),
        paint(place(G.box(0.16, 0.07, 0.08), [0, -0.77, 0.2]), C.gold),
      ],
      light: [paint(place(G.torus(0.104, 0.009, 4, 22), [0, -0.68, 0], [Math.PI / 2, 0, 0]), 0xffd0a0)],
    });
  }
  // arms: iron, bronze vambraces, gold gauntlets, a molten ring at the wrist
  const armL = limb(body, -0.48, 1.42, 0), armR = limb(body, 0.48, 1.42, 0);
  for (const A of [armL, armR]) {
    kit(A, M, {
      matte: [paint(place(G.cap(0.09, 0.22), [0, -0.16, 0]), C.iron)],
      metal: [
        paint(place(G.cyl(0.1, 0.085, 0.24, 14), [0, -0.42, 0]), C.bronze, C.bronzeHi, -0.54, -0.3),
        paint(place(G.torus(0.098, 0.016, 4, 22), [0, -0.31, 0], [Math.PI / 2, 0, 0]), C.gold),
        paint(place(G.box(0.15, 0.14, 0.15), [0, -0.61, 0]), C.gold),
      ],
      light: [paint(place(G.torus(0.088, 0.009, 4, 22), [0, -0.53, 0], [Math.PI / 2, 0, 0]), 0xffd0a0)],
    });
  }
  // the Sun Shield on his left arm: a bronze disc, a rim of gold, sixteen rays, a burning boss
  const shield = limb(armL, -0.14, -0.42, 0.02);
  {
    const K = {
      metal: [paint(place(G.cyl(0.34, 0.34, 0.05, 28), [0, 0, 0], [Math.PI / 2, 0, 0]), C.bronze, C.bronzeHi, -0.34, 0.34), paint(place(G.torus(0.34, 0.03, 6, 36), [0, 0, 0]), C.gold)],
      light: [paint(place(G.sphere(0.08, 14, 10), [0, 0, 0.03], [0, 0, 0], [1, 1, 0.5]), 0xffffff), paint(place(G.torus(0.19, 0.01, 4, 32), [0, 0, 0.03]), 0xffc890)],
    };
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * TAU, L = i % 2 ? 0.08 : 0.13;
      K.metal.push(paint(place(G.cone(0.02, L, 3), [Math.cos(a) * (0.1 + L / 2), Math.sin(a) * (0.1 + L / 2), 0.035], [0, 0, a - Math.PI / 2], [1, 1, 0.5]), C.gold));
    }
    kit(shield, M, K);
    shield.rotation.y = -Math.PI / 2;
  }
  // the Dawnspear in his right hand: an iron haft bound in gold, a sun-disc blade, a long point
  const spear = limb(armR, 0, -0.6, 0.06);
  {
    const K = {
      matte: [paint(place(G.cyl(0.024, 0.024, 2.0, 8), [0, 0.3, 0]), C.iron)],
      metal: [
        paint(place(G.torus(0.13, 0.022, 6, 30), [0, 1.36, 0]), C.gold),
        paint(place(G.cone(0.05, 0.34, 4), [0, 1.66, 0]), C.gold, C.ivory, 1.5, 1.82),
        paint(place(G.cone(0.035, 0.1, 4), [0, -0.74, 0], [Math.PI, 0, 0]), C.gold),
      ],
      light: [paint(place(G.sphere(0.055, 12, 10), [0, 1.36, 0]), 0xffffff)],
    };
    for (const y of [-0.05, 0.1, 1.15]) K.metal.push(paint(place(G.torus(0.032, 0.01, 4, 14), [0, y, 0], [Math.PI / 2, 0, 0]), C.gold));
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU;
      K.metal.push(paint(place(G.cone(0.016, 0.09, 3), [Math.cos(a) * 0.2, 1.36 + Math.sin(a) * 0.2, 0], [0, 0, a - Math.PI / 2], [1, 1, 0.6]), C.gold));
    }
    kit(spear, M, K);
    spear.rotation.x = -0.2;
  }
  // the corona behind his head: sixteen blades of light and a ring, turning slowly
  const cs = [place(G.torus(0.27, 0.012, 6, 48), [0, 0, 0])];
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * TAU, L = i % 2 ? 0.12 : 0.2;
    cs.push(place(G.cone(0.016, L, 3), [Math.cos(a) * (0.29 + L / 2), Math.sin(a) * (0.29 + L / 2), 0], [0, 0, a - Math.PI / 2], [1, 1, 0.4]));
  }
  const halo = new THREE.Mesh(fuse(cs.map((g) => paint(g, 0xffffff))), M.halo);
  halo.position.set(0, 1.86, -0.24);
  body.add(halo);
  // his sun-shard, and the embers that rise round him
  const crystal = new THREE.Mesh(place(G.oct(0.13), [0, 0, 0], [0, 0, 0], [1, 1.8, 1]), new THREE.MeshBasicMaterial({ color: glow(glowCol, 2.6) }));
  group.add(crystal);
  const NE = 22, ep = new Float32Array(NE * 3), embers = [];
  for (let i = 0; i < NE; i++) embers.push({ a: rand(0, TAU), r: rand(0.35, 0.75), y: rand(0, 2.4), s: rand(0.35, 0.8) });
  const eg = new THREE.BufferGeometry();
  eg.setAttribute('position', new THREE.BufferAttribute(ep, 3));
  const emberPts = new THREE.Points(eg, new THREE.PointsMaterial({ size: 0.07, map: softDot(), color: glow(glowCol, 2), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  emberPts.frustumCulled = false;
  group.add(emberPts);
  const ring = footRing(glowCol);
  group.add(ring);
  const anim = (t, run, dt, dead) => {
    // embers rise and drift round him (and fade with him when he falls)
    for (let i = 0; i < NE; i++) {
      const e = embers[i];
      e.y += dt * e.s;
      e.a += dt * 0.6;
      if (e.y > 2.5) {
        e.y = 0.1;
        e.r = rand(0.35, 0.75);
      }
      ep[i * 3] = Math.cos(e.a) * e.r;
      ep[i * 3 + 1] = dead ? -10 : e.y;
      ep[i * 3 + 2] = Math.sin(e.a) * e.r;
    }
    eg.attributes.position.needsUpdate = true;
    if (dead) return;
    // a heavy tread; the tabard swings with it
    legL.rotation.x *= 0.85;
    legR.rotation.x *= 0.85;
    tabard.rotation.x = -run * 0.4 - Math.abs(Math.sin(t * 5)) * 0.05 * run;
    spear.rotation.z = Math.sin(t * 1.3) * 0.04;
  };
  return { group, phase: 0, fall: 0, parts: { body, legL, legR, armL, armR, crystal, halo, ring, cape, tabard, shield, spear, embers: emberPts, anim, ...costumeExtra(cos, body, glowCol) } };
}

// Vesper, the Evening Star: a Sentinel of Venus in pearl plate edged with copper (Venus's own
// metal), a rose gem of twelve faces over her heart like the relics of her world, long hair of pale
// rose-gold, wings of light, a five-pointed star turning behind her head (the Rose of Venus) and
// the Spear of Dawn with a star for its head.
export function makeVesper(cos = null) {
  const P = (cos && cos.pal) || {};
  const glowCol = P.glow ?? 0xff9ab0;
  const C = { pearl: P.armor ?? 0xfff4ea, copper: P.gold ?? 0xd99a72, rose: P.rose ?? 0xff8fa0, plum: P.suit ?? 0x4a2a52, wine: P.suit2 ?? 0x8a3e5e, silver: 0xfffaf4, hair: P.hair ?? 0xffe6d6, tip: P.tip ?? 0xff9ab0, skin: 0xf0e0d6 };
  const M = legendMats(glowCol, P.gglow ?? 0xffd8b8);
  // (pearl and copper kept mostly painted: polished metal shows nothing to reflect in the arenas,
  // and reads dark)
  M.metal = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.38, metalness: 0.14, emissive: P.emis ?? 0x3a1c22 });
  // a Sentinel glows a little from within: a rose light under the pearl and the cloth
  M.matte.emissive = new THREE.Color(P.memis ?? 0x4a2230);
  const group = new THREE.Group(), body = new THREE.Group();
  group.add(body);
  const S = { metal: [], matte: [], light: [], soft: [] };

  // the breastplate: pearl over plum, copper at the collar and the belt
  S.matte.push(paint(place(G.cap(0.14, 0.12, 4, 12), [0, 0.98, 0], [0, 0, 0], [1, 1, 0.8]), C.plum));
  S.metal.push(paint(place(G.cap(0.17, 0.26, 6, 16), [0, 1.24, 0], [0, 0, 0], [1, 1, 0.72]), C.wine, C.pearl, 1.0, 1.4));
  S.metal.push(paint(place(G.torus(0.135, 0.024, 6, 30), [0, 1.46, 0], [Math.PI / 2, 0, 0], [1, 1, 0.8]), C.copper));
  S.metal.push(paint(place(G.torus(0.16, 0.024, 6, 30), [0, 1.04, 0], [Math.PI / 2, 0, 0], [1, 1, 0.78]), C.copper));
  // the rose gem over her heart, in a five-pointed setting of copper
  S.light.push(paint(place(new THREE.DodecahedronGeometry(0.06, 0), [0, 1.27, 0.125]), 0xffffff));
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * TAU;
    S.metal.push(paint(place(G.cone(0.02, 0.11, 3), [Math.sin(a) * 0.09, 1.27 + Math.cos(a) * 0.09, 0.118], [0, 0, -a], [1, 1, 0.45]), C.copper));
  }
  S.light.push(paint(place(G.torus(0.138, 0.008, 4, 30), [0, 1.47, 0], [Math.PI / 2, 0, 0], [1, 1, 0.8]), 0xffd8e0));
  S.light.push(paint(place(G.torus(0.163, 0.007, 4, 30), [0, 1.04, 0], [Math.PI / 2, 0, 0], [1, 1, 0.78]), 0xffd8e0));
  // seams of rose light down the breastplate, meeting at the gem
  for (const sx of [-1, 1]) S.light.push(paint(place(G.box(0.01, 0.24, 0.01), [sx * 0.085, 1.19, 0.115], [0, 0, sx * 0.4]), 0xffc8d6));
  S.light.push(paint(place(G.box(0.01, 0.16, 0.01), [0, 1.12, 0.12]), 0xffc8d6));
  // pauldrons: two lames of pearl edged in copper, a point of copper rising from each
  for (const sx of [-1, 1]) {
    for (let i = 0; i < 2; i++) {
      S.metal.push(paint(place(new THREE.SphereGeometry(0.125 - i * 0.03, 16, 8, 0, TAU, 0, Math.PI / 2), [sx * (0.25 + i * 0.03), 1.42 - i * 0.05, 0], [0, 0, -sx * (0.45 + i * 0.2)], [1.1, 0.7, 1]), i ? C.wine : C.pearl, i ? C.copper : C.silver, 1.3, 1.5));
      S.metal.push(paint(place(G.torus(0.125 - i * 0.03, 0.01, 4, 22), [sx * (0.25 + i * 0.03), 1.42 - i * 0.05, 0], [Math.PI / 2, 0, -sx * (0.45 + i * 0.2)], [1.1, 1, 0.7]), C.copper));
    }
    S.metal.push(paint(place(G.cone(0.028, 0.26, 4), [sx * 0.31, 1.57, -0.04], [-0.25, 0, -sx * 0.5]), C.copper, C.silver, 1.45, 1.7));
  }
  // neck, head, the glow of her eyes, a small star on the brow
  S.matte.push(paint(place(G.cap(0.05, 0.06), [0, 1.52, 0]), C.skin));
  S.matte.push(paint(place(G.sphere(0.15, 20, 14), [0, 1.68, 0], [0, 0, 0], [0.95, 1.04, 1]), C.skin));
  for (const sx of [-1, 1]) S.light.push(paint(place(G.sphere(0.022, 8, 6), [sx * 0.055, 1.685, 0.142], [0, 0, 0], [1.4, 0.75, 0.6]), 0xffffff));
  S.light.push(paint(place(G.oct(0.026), [0, 1.78, 0.128], [0, 0, 0], [1, 1.3, 0.6]), 0xffffff));
  // hair: pale rose-gold, swept back from the face, with locks beside it
  S.matte.push(paint(place(new THREE.SphereGeometry(0.163, 20, 12, 0, TAU, 0, Math.PI * 0.44), [0, 1.69, -0.02], [-0.5, 0, 0]), C.hair));
  S.matte.push(paint(place(G.sphere(0.13, 14, 10), [0, 1.62, -0.09], [0, 0, 0], [1.05, 1.1, 0.9]), C.hair));
  for (const sx of [-1, 1]) S.matte.push(paint(place(G.cap(0.033, 0.24, 4, 8), [sx * 0.125, 1.56, 0.03], [0, 0, sx * 0.08]), C.tip, C.hair, 1.42, 1.7));
  // a circlet of copper with five little points
  S.metal.push(paint(place(G.torus(0.158, 0.013, 4, 30), [0, 1.79, -0.01], [Math.PI / 2 - 0.25, 0, 0]), C.copper));
  for (let i = 0; i < 5; i++) {
    const a = Math.PI * (0.2 + (i / 4) * 0.6);
    S.metal.push(paint(place(G.cone(0.016, 0.09 + (i === 2 ? 0.05 : 0), 3), [Math.cos(a) * 0.16, 1.82 + Math.sin(a) * 0.05, 0.02 + Math.sin(a) * 0.1], [-0.3, 0, a - Math.PI / 2]), C.copper, C.silver, 1.8, 1.95));
  }
  kit(body, M, S);

  // her hair flows behind her in two long streams, rose at the ends
  const hair = [];
  for (const sx of [-1, 1]) {
    const h = limb(body, sx * 0.05, 1.64, -0.13);
    const L = { matte: [], light: [] };
    for (let j = 0; j < 2; j++) {
      const o = j * 0.05;
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(sx * o, 0, 0), new THREE.Vector3(sx * (0.06 + o), -0.28, -0.08), new THREE.Vector3(sx * (0.03 + o), -0.58, -0.14), new THREE.Vector3(sx * (0.09 + o * 1.5), -0.86 + j * 0.12, -0.1),
      ]);
      L.matte.push(paint(taperTube(curve, 0.044 - j * 0.008, 18, 0.2), C.tip, C.hair, -0.8, -0.05));
      const e = curve.getPointAt(1);
      L.light.push(paint(place(G.oct(0.02), [e.x, e.y, e.z]), 0xffffff));
    }
    kit(h, M, L);
    hair.push(h);
  }
  // a long skirt of plates: wine under pearl, copper at every hem
  const skirt = limb(body, 0, 1.0, 0);
  {
    const K = { matte: [], metal: [] };
    const plate = (w, len, r0, flare, a, c1, c2) => {
      const g = new THREE.PlaneGeometry(w, len, 1, 5);
      g.translate(0, -len / 2, 0);
      const p = g.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const k = -p.getY(i) / len;
        p.setX(i, p.getX(i) * (1 + k * 0.7));
        p.setZ(i, r0 + flare * k * k + 0.02 * k);
      }
      g.computeVertexNormals();
      g.rotateY(a);
      return paint(g, c1, c2, -len, 0);
    };
    // (the plates are thin sheets: both sides are drawn, so they sit in the matte, two-sided set)
    for (let i = 0; i < 9; i++) K.matte.push(plate(0.14, 0.5, 0.13, 0.12, (i / 9) * TAU + 0.35, C.plum, C.wine));
    for (let i = 0; i < 9; i++) K.matte.push(plate(0.15, 0.6, 0.15, 0.16, (i / 9) * TAU, C.pearl, C.silver));
    // a hem of rose light on every pearl plate
    K.light = [];
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * TAU;
      K.light.push(paint(place(G.box(0.2, 0.022, 0.02), [Math.sin(a) * 0.335, -0.6, Math.cos(a) * 0.335], [0, a, 0]), 0xffc8d6));
    }
    kit(skirt, M, K);
  }
  // legs: plum, copper at the knee, pearl greaves, boots with a copper point
  const legL = limb(body, -0.1, 0.92, 0), legR = limb(body, 0.1, 0.92, 0);
  for (const L of [legL, legR]) {
    kit(L, M, {
      matte: [paint(place(G.cap(0.072, 0.36), [0, -0.24, 0]), C.plum)],
      metal: [
        paint(place(G.sphere(0.068, 12, 8), [0, -0.47, 0.035], [0, 0, 0], [1, 0.85, 0.75]), C.copper),
        paint(place(G.cyl(0.07, 0.05, 0.36, 12), [0, -0.66, 0]), C.wine, C.pearl, -0.84, -0.5),
        paint(place(G.box(0.1, 0.07, 0.22), [0, -0.875, 0.04]), C.pearl),
        paint(place(G.cone(0.03, 0.12, 4), [0, -0.875, 0.17], [Math.PI / 2, 0, 0]), C.copper),
      ],
      light: [paint(place(G.torus(0.066, 0.01, 4, 18), [0, -0.56, 0], [Math.PI / 2, 0, 0]), 0xffffff)],
    });
  }
  // arms: pearl vambraces edged in copper, a ring of rose light at the wrist
  const armL = limb(body, -0.25, 1.4, 0), armR = limb(body, 0.25, 1.4, 0);
  for (const A of [armL, armR]) {
    kit(A, M, {
      matte: [paint(place(G.cap(0.05, 0.22), [0, -0.16, 0]), C.plum), paint(place(G.sphere(0.05, 10, 8), [0, -0.57, 0]), C.skin)],
      metal: [
        paint(place(G.sphere(0.055, 10, 8), [0, -0.3, 0]), C.copper),
        paint(place(G.cyl(0.058, 0.046, 0.2, 10), [0, -0.42, 0]), C.wine, C.pearl, -0.52, -0.32),
      ],
      light: [paint(place(G.torus(0.052, 0.009, 4, 16), [0, -0.51, 0], [Math.PI / 2, 0, 0]), 0xffffff)],
    });
  }
  // the Spear of Dawn: a pearl shaft bound in copper, a five-pointed star for its head
  const spear = limb(armR, 0, -0.57, 0.04);
  {
    const K = {
      metal: [paint(place(G.cyl(0.018, 0.018, 1.75, 8), [0, 0.28, 0]), C.pearl), paint(place(G.cone(0.03, 0.12, 4), [0, -0.63, 0], [Math.PI, 0, 0]), C.copper)],
      light: [paint(place(G.sphere(0.045, 12, 10), [0, 1.22, 0]), 0xffffff)],
    };
    for (const y of [-0.3, 0.05, 1.08]) K.metal.push(paint(place(G.torus(0.026, 0.009, 4, 14), [0, y, 0], [Math.PI / 2, 0, 0]), C.copper));
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * TAU, L = i === 0 ? 0.3 : 0.16;
      K.metal.push(paint(place(G.cone(0.034, L, 4), [Math.sin(a) * (0.05 + L / 2), 1.22 + Math.cos(a) * (0.05 + L / 2), 0], [0, 0, -a], [1, 1, 0.45]), C.copper, C.silver, 1.2, 1.55));
    }
    kit(spear, M, K);
    spear.rotation.x = -0.22;
  }
  // wings of light: six spines and a soft rose membrane fading out
  const wings = [];
  for (const sx of [-1, 1]) {
    const w = limb(body, sx * 0.08, 1.4, -0.12);
    const spines = [], tips = [];
    for (let j = 0; j < 6; j++) {
      const len = 1.05 - j * 0.11, a = -sx * (0.2 + j * 0.26);
      const g = G.cone(0.011, len, 4);
      g.translate(0, len / 2, 0);
      spines.push(paint(place(g, [0, 0, 0], [0, 0, a]), 0xffffff));
      tips.push(new THREE.Vector3(-Math.sin(a) * len, Math.cos(a) * len, 0));
    }
    const pos = [], col = [], root = new THREE.Vector3(), c0 = new THREE.Color(0xff8fa0).multiplyScalar(0.5), c1 = new THREE.Color(0x4a1a30).multiplyScalar(0.25);
    for (let j = 0; j < tips.length - 1; j++) {
      const a = tips[j], b = tips[j + 1], m = a.clone().add(b).multiplyScalar(0.44);
      for (const [p, q] of [[a, m], [m, b]]) {
        pos.push(root.x, root.y, root.z, p.x, p.y, p.z, q.x, q.y, q.z);
        col.push(c0.r, c0.g, c0.b, c1.r, c1.g, c1.b, c1.r, c1.g, c1.b);
      }
    }
    const mg = new THREE.BufferGeometry();
    mg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    mg.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    mg.computeVertexNormals();
    w.add(new THREE.Mesh(mg, M.soft));
    kit(w, M, { light: spines });
    w.rotation.x = -1.0;
    wings.push(w);
  }
  // the halo: a five-pointed star in a ring (the Rose of Venus), turning slowly behind her head
  const hs = [place(G.torus(0.24, 0.01, 6, 48), [0, 0, 0])];
  for (let i = 0; i < 5; i++) {
    const a0 = (i / 5) * TAU, a1 = ((i + 2) / 5) * TAU;
    const x0 = Math.sin(a0) * 0.24, y0 = Math.cos(a0) * 0.24, x1 = Math.sin(a1) * 0.24, y1 = Math.cos(a1) * 0.24;
    const L = Math.hypot(x1 - x0, y1 - y0);
    hs.push(place(G.box(L, 0.012, 0.012), [(x0 + x1) / 2, (y0 + y1) / 2, 0], [0, 0, Math.atan2(y1 - y0, x1 - x0)]));
    hs.push(place(G.oct(0.02), [x0, y0, 0]));
  }
  const halo = new THREE.Mesh(fuse(hs.map((g) => paint(g, 0xffffff))), M.halo);
  halo.position.set(0, 1.9, -0.2);
  body.add(halo);
  // her star: a small rose star that follows her
  const crystal = new THREE.Mesh(place(G.oct(0.11), [0, 0, 0], [0, 0, 0], [1, 1.6, 1]), new THREE.MeshBasicMaterial({ color: glow(glowCol, 2.6) }));
  group.add(crystal);
  const ring = footRing(glowCol);
  group.add(ring);
  const anim = (t, run, dt, dead) => {
    if (dead) return;
    legL.rotation.x *= 0.8;
    legR.rotation.x *= 0.8;
    skirt.rotation.x = run * 0.22 + Math.sin(t * 3) * 0.025;
    hair[0].rotation.x = 0.12 + run * 0.55 + Math.sin(t * 3.2) * 0.08;
    hair[1].rotation.x = 0.12 + run * 0.55 + Math.sin(t * 3.2 + 0.8) * 0.08;
    const f = Math.sin(t * 2.4) * 0.08 - run * 0.15;
    wings[0].rotation.z = f;
    wings[1].rotation.z = -f;
    halo.rotation.z = t * 0.5;
    spear.rotation.z = Math.sin(t * 1.4) * 0.04;
  };
  return { group, phase: 0, fall: 0, parts: { body, legL, legR, armL, armR, crystal, halo, ring, wings, skirt, hair, spear, anim, ...costumeExtra(cos, body, glowCol) } };
}

// Tarn, the Last Navigator: the navigator of Maldek's lost fleet, who stayed when his world was laid
// to rest. A long greatcoat of dusk violet edged in pewter, its tails parting as he runs, a star
// compass of eight points over his heart, a high collar, silver hair swept back, the lantern of the
// dead at his belt, a broken halo of shards turning behind his head (his world, still remembering)
// and a navigator's staff crowned with an armillary of three turning rings round a lavender star.
export function makeTarn(cos = null) {
  const P = (cos && cos.pal) || {};
  const glowCol = P.glow ?? 0xb59bff;
  // (lighter than a navigator's coat would be: on the dark rock of the Belt a dark coat is lost)
  const C = { coat: P.suit ?? 0x6a5a9e, coat2: P.suit2 ?? 0x4a3e78, pewter: P.gold ?? 0xe2dcf2, silver: 0xfaf8ff, plate: P.armor ?? 0xb8b2d0, hair: P.hair ?? 0xf4f0ff, skin: 0xf2eaf4, boot: P.boot ?? 0x3e3656, tip: P.tip ?? 0xb59bff };
  const M = legendMats(glowCol, P.gglow ?? 0xd8ccff);
  // (pewter kept mostly painted, like Vesper's pearl: polished metal reads dark in the arenas)
  M.metal = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.4, metalness: 0.12, emissive: P.emis ?? 0x2a2446 });
  // the dead glow a little from within: a lavender light under the coat
  M.matte.emissive = new THREE.Color(P.memis ?? 0x3a2e64);
  const group = new THREE.Group(), body = new THREE.Group();
  group.add(body);
  const S = { metal: [], matte: [], light: [], soft: [] };

  // the torso: a pewter breastplate over the coat, the coat's high collar round the neck
  S.matte.push(paint(place(G.cap(0.15, 0.12, 4, 12), [0, 0.98, 0], [0, 0, 0], [1, 1, 0.82]), C.coat2));
  S.matte.push(paint(place(G.cap(0.18, 0.26, 6, 16), [0, 1.24, 0], [0, 0, 0], [1.02, 1, 0.76]), C.coat2, C.coat, 1.0, 1.4));
  S.metal.push(paint(place(G.cap(0.15, 0.16, 6, 14), [0, 1.27, 0.02], [0, 0, 0], [1, 1, 0.7]), C.plate, C.pewter, 1.1, 1.4));
  S.matte.push(paint(place(new THREE.CylinderGeometry(0.13, 0.17, 0.2, 16, 1, true, Math.PI * 0.3, Math.PI * 1.4), [0, 1.53, -0.01]), C.coat, C.coat2, 1.45, 1.62));
  S.metal.push(paint(place(G.torus(0.165, 0.02, 6, 30), [0, 1.04, 0], [Math.PI / 2, 0, 0], [1, 1, 0.78]), C.pewter));
  // the star compass over his heart: a ring of eight points round a lavender star
  S.metal.push(paint(place(G.torus(0.065, 0.012, 4, 24), [0, 1.3, 0.12]), C.pewter));
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU, L = i % 2 ? 0.05 : 0.1;
    S.metal.push(paint(place(G.cone(0.016, L, 3), [Math.sin(a) * (0.065 + L / 2), 1.3 + Math.cos(a) * (0.065 + L / 2), 0.122], [0, 0, -a], [1, 1, 0.45]), C.pewter, C.silver, 1.2, 1.45));
  }
  S.light.push(paint(place(G.oct(0.035), [0, 1.3, 0.13], [0, 0, 0], [1, 1, 0.5]), 0xffffff));
  // seams of lavender light down the coat's front
  for (const sx of [-1, 1]) S.light.push(paint(place(G.box(0.01, 0.32, 0.01), [sx * 0.07, 1.12, 0.13], [0, 0, sx * 0.06]), 0xe0d4ff));
  // one great pauldron on the left, three lames edged in pewter, a chain hanging from it
  for (let i = 0; i < 3; i++) {
    S.metal.push(paint(place(new THREE.SphereGeometry(0.14 - i * 0.025, 16, 8, 0, TAU, 0, Math.PI / 2), [-(0.26 + i * 0.03), 1.43 - i * 0.055, 0], [0, 0, 0.5 + i * 0.2], [1.1, 0.7, 1]), i ? C.coat2 : C.plate, C.pewter, 1.3, 1.5));
  }
  for (let k = 0; k < 4; k++) S.metal.push(paint(place(G.torus(0.022, 0.007, 4, 8), [-0.3, 1.36 - k * 0.04, 0.09], [k % 2 ? Math.PI / 2 : 0, 0, 0]), C.pewter));
  S.matte.push(paint(place(new THREE.SphereGeometry(0.1, 14, 8, 0, TAU, 0, Math.PI / 2), [0.25, 1.43, 0], [0, 0, -0.5], [1.1, 0.6, 1]), C.coat));
  // neck, head, the lavender glow of his eyes; silver hair swept back, short at the sides
  S.matte.push(paint(place(G.cap(0.05, 0.06), [0, 1.53, 0]), C.skin));
  S.matte.push(paint(place(G.sphere(0.15, 20, 14), [0, 1.69, 0], [0, 0, 0], [0.94, 1.05, 1]), C.skin));
  for (const sx of [-1, 1]) S.light.push(paint(place(G.sphere(0.021, 8, 6), [sx * 0.055, 1.695, 0.142], [0, 0, 0], [1.4, 0.7, 0.6]), 0xffffff));
  S.matte.push(paint(place(new THREE.SphereGeometry(0.162, 20, 12, 0, TAU, 0, Math.PI * 0.46), [0, 1.7, -0.025], [-0.55, 0, 0]), C.hair));
  S.matte.push(paint(place(G.sphere(0.125, 14, 10), [0, 1.66, -0.08], [0, 0, 0], [1.05, 1.05, 0.95]), C.hair));
  // a scar of light down one cheek (the dead carry their last wound)
  S.light.push(paint(place(G.box(0.006, 0.07, 0.006), [0.075, 1.66, 0.132], [0, 0, 0.25]), 0xe0d4ff));
  kit(body, M, S);

  // the coat's tails: plates behind and at the sides, parted at the front, pewter at the hem
  const coat = limb(body, 0, 1.02, 0);
  {
    const K = { matte: [], metal: [], light: [] };
    const plate = (w, len, r0, flare, a, c1, c2) => {
      const g = new THREE.PlaneGeometry(w, len, 1, 6);
      g.translate(0, -len / 2, 0);
      const p = g.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const k = -p.getY(i) / len;
        p.setX(i, p.getX(i) * (1 + k * 0.5));
        p.setZ(i, r0 + flare * k * k + 0.02 * k);
      }
      g.computeVertexNormals();
      g.rotateY(a);
      return paint(g, c1, c2, -len, 0);
    };
    for (let i = 0; i < 9; i++) {
      const a = Math.PI * 0.32 + (i / 8) * Math.PI * 1.36; // (round the back and sides: open at the front)
      K.matte.push(plate(0.17, 0.78 - Math.abs(i - 4) * 0.03, 0.15, 0.2, a, C.coat, C.coat2));
      K.light.push(paint(place(G.box(0.2, 0.02, 0.02), [Math.sin(a) * 0.44, -0.74 + Math.abs(i - 4) * 0.03, Math.cos(a) * 0.44], [0, a, 0]), 0xe0d4ff));
    }
    kit(coat, M, K);
  }
  // legs: dark breeches, tall boots with pewter cuffs
  const legL = limb(body, -0.1, 0.92, 0), legR = limb(body, 0.1, 0.92, 0);
  for (const L of [legL, legR]) {
    kit(L, M, {
      matte: [paint(place(G.cap(0.07, 0.36), [0, -0.24, 0]), C.coat2), paint(place(G.cyl(0.072, 0.058, 0.4, 12), [0, -0.66, 0]), C.boot), paint(place(G.box(0.1, 0.07, 0.22), [0, -0.875, 0.04]), C.boot)],
      metal: [paint(place(G.torus(0.074, 0.016, 4, 18), [0, -0.47, 0], [Math.PI / 2, 0, 0]), C.pewter)],
      light: [paint(place(G.torus(0.06, 0.008, 4, 18), [0, -0.84, 0.02], [Math.PI / 2, 0, 0]), 0xffffff)],
    });
  }
  // arms: coat sleeves with pewter cuffs; the lantern of the dead hangs from the left hand
  const armL = limb(body, -0.26, 1.4, 0), armR = limb(body, 0.26, 1.4, 0);
  for (const A of [armL, armR]) {
    kit(A, M, {
      matte: [paint(place(G.cap(0.056, 0.26), [0, -0.2, 0]), C.coat), paint(place(G.sphere(0.05, 10, 8), [0, -0.57, 0]), C.skin)],
      metal: [paint(place(G.cyl(0.066, 0.06, 0.12, 12), [0, -0.44, 0]), C.plate, C.pewter, -0.5, -0.38)],
      light: [paint(place(G.torus(0.06, 0.008, 4, 16), [0, -0.5, 0], [Math.PI / 2, 0, 0]), 0xffffff)],
    });
  }
  const lantern = limb(armL, 0, -0.6, 0.02);
  kit(lantern, M, {
    metal: [paint(place(G.box(0.1, 0.13, 0.1), [0, -0.12, 0]), C.pewter), paint(place(G.cone(0.07, 0.06, 4), [0, -0.03, 0], [0, Math.PI / 4, 0]), C.pewter), paint(place(G.torus(0.02, 0.006, 4, 8), [0, 0.01, 0]), C.pewter)],
    light: [paint(place(G.sphere(0.04, 10, 8), [0, -0.12, 0]), 0xffffff)],
  });
  // the navigator's staff: a pewter rod crowned with an armillary of three rings round a star
  const staff = limb(armR, 0, -0.57, 0.04);
  kit(staff, M, {
    metal: [paint(place(G.cyl(0.02, 0.02, 1.8, 8), [0, 0.3, 0]), C.pewter), paint(place(G.cone(0.03, 0.12, 4), [0, -0.66, 0], [Math.PI, 0, 0]), C.pewter), paint(place(G.torus(0.04, 0.012, 4, 14), [0, 1.12, 0], [Math.PI / 2, 0, 0]), C.silver)],
    light: [paint(place(G.oct(0.05), [0, 1.33, 0], [0, 0, 0], [1, 1.3, 1]), 0xffffff)],
  });
  const armillary = [];
  for (let i = 0; i < 3; i++) {
    const r = new THREE.Mesh(paint(place(G.torus(0.12 + i * 0.03, 0.008, 4, 36), [0, 0, 0]), 0xffffff), M.halo);
    r.position.set(0, 1.33, 0);
    r.rotation.set(i * 1.0, i * 0.7, 0);
    staff.add(r);
    armillary.push(r);
  }
  staff.rotation.x = -0.2;
  // the broken halo: shards of his world turning behind his head, a gap where some are gone
  const hs = [];
  for (let i = 0; i < 10; i++) {
    if (i === 3 || i === 4) continue;
    const a = (i / 10) * TAU;
    hs.push(place(G.oct(0.034), [Math.sin(a) * 0.25, Math.cos(a) * 0.25, 0], [0, 0, -a], [0.6, 1.6, 0.6]));
  }
  hs.push(place(new THREE.TorusGeometry(0.25, 0.005, 4, 48, TAU * 0.78), [0, 0, 0], [0, 0, 0.9]));
  const halo = new THREE.Mesh(fuse(hs.map((g) => paint(g, 0xffffff))), M.halo);
  halo.position.set(0, 1.9, -0.2);
  body.add(halo);
  // his star: a small lavender shard that follows him
  const crystal = new THREE.Mesh(place(G.oct(0.11), [0, 0, 0], [0, 0, 0], [1, 1.6, 1]), new THREE.MeshBasicMaterial({ color: glow(glowCol, 2.6) }));
  group.add(crystal);
  const ring = footRing(glowCol);
  group.add(ring);
  const anim = (t, run, dt, dead) => {
    if (dead) return;
    legL.rotation.x *= 0.8;
    legR.rotation.x *= 0.8;
    // the coat's tails stream back as he runs
    coat.rotation.x = run * 0.3 + Math.sin(t * 3) * 0.025;
    halo.rotation.z = -t * 0.4;
    for (let i = 0; i < armillary.length; i++) armillary[i].rotation.y = t * (0.8 + i * 0.35);
    lantern.rotation.x = Math.sin(t * 2.2) * 0.15 - run * 0.3;
    staff.rotation.z = Math.sin(t * 1.4) * 0.04;
  };
  return { group, phase: 0, fall: 0, parts: { body, legL, legR, armL, armR, crystal, halo, ring, coat, staff, lantern, anim, ...costumeExtra(cos, body, glowCol) } };
}

// Rigel, the Deserter: a hunter of the Orion Syndicate who would not hunt worlds. A long-coat of
// midnight blue edged in silver, the hood down over his shoulders, a scarf, the Belt's three stars
// as a brooch, a quiver of light arrows on his back and a longbow of blue crystal in his hand.
export function makeRigel(cos = null) {
  const P = (cos && cos.pal) || {};
  const glowCol = P.glow ?? 0x7fa8ff;
  // (lighter than a hunter's coat would be, so he reads on the dark decks)
  const C = { coat: P.suit ?? 0x4a5aa8, coat2: P.suit2 ?? 0x34407e, silver: P.gold ?? 0xe0e6f6, plate: P.armor ?? 0xa8b4d8, hair: P.hair ?? 0x2a2438, skin: 0xe8d2c2, boot: P.boot ?? 0x2c3150, scarf: P.scarf ?? 0x8a3a4a };
  const M = legendMats(glowCol, P.gglow ?? 0xcfe0ff);
  M.metal = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.4, metalness: 0.12, emissive: P.emis ?? 0x1a2040 });
  M.matte.emissive = new THREE.Color(P.memis ?? 0x1e2a50);
  const group = new THREE.Group(), body = new THREE.Group();
  group.add(body);
  const S = { metal: [], matte: [], light: [], soft: [] };
  // the torso: a fitted coat over a silver chest-plate, the hood lying on the shoulders, a scarf
  S.matte.push(paint(place(G.cap(0.14, 0.12, 4, 12), [0, 0.98, 0], [0, 0, 0], [1, 1, 0.8]), C.coat2));
  S.matte.push(paint(place(G.cap(0.17, 0.26, 6, 16), [0, 1.24, 0], [0, 0, 0], [1, 1, 0.74]), C.coat2, C.coat, 1.0, 1.4));
  S.metal.push(paint(place(G.cap(0.13, 0.14, 6, 14), [0, 1.28, 0.03], [0, 0, 0], [1, 1, 0.66]), C.plate, C.silver, 1.15, 1.4));
  S.matte.push(paint(place(G.torus(0.15, 0.06, 6, 20), [0, 1.48, -0.02], [Math.PI / 2, 0, 0], [1, 1, 0.9]), C.coat)); // the hood, down
  S.matte.push(paint(place(G.torus(0.11, 0.045, 6, 18), [0, 1.5, 0.01], [Math.PI / 2, 0, 0]), C.scarf)); // the scarf
  S.matte.push(paint(place(G.box(0.08, 0.26, 0.03), [0.06, 1.33, 0.13], [0, 0, 0.15]), C.scarf));
  S.metal.push(paint(place(G.torus(0.16, 0.02, 6, 30), [0, 1.04, 0], [Math.PI / 2, 0, 0], [1, 1, 0.78]), C.silver));
  // the Belt's three stars as a brooch over his heart
  for (let i = -1; i <= 1; i++) S.light.push(paint(place(G.oct(0.022), [-0.07 + i * 0.035, 1.33 + i * 0.008, 0.115]), 0xffffff));
  // a pauldron of silver lames on the left, a strap across the chest to the quiver
  for (let i = 0; i < 2; i++) S.metal.push(paint(place(new THREE.SphereGeometry(0.12 - i * 0.025, 16, 8, 0, TAU, 0, Math.PI / 2), [-(0.25 + i * 0.03), 1.42 - i * 0.05, 0], [0, 0, 0.5 + i * 0.2], [1.1, 0.7, 1]), i ? C.coat2 : C.plate, C.silver, 1.3, 1.5));
  S.matte.push(paint(place(G.box(0.04, 0.5, 0.02), [0.02, 1.25, 0.115], [0, 0, -0.75]), 0x3a2a2a));
  // neck, head, short dark hair, eyes of blue light, a thin scar of light on the brow
  S.matte.push(paint(place(G.cap(0.05, 0.06), [0, 1.53, 0]), C.skin));
  S.matte.push(paint(place(G.sphere(0.15, 20, 14), [0, 1.69, 0], [0, 0, 0], [0.92, 1.05, 1]), C.skin));
  for (const sx of [-1, 1]) S.light.push(paint(place(G.sphere(0.02, 8, 6), [sx * 0.055, 1.695, 0.142], [0, 0, 0], [1.4, 0.7, 0.6]), 0xffffff));
  S.matte.push(paint(place(new THREE.SphereGeometry(0.158, 20, 12, 0, TAU, 0, Math.PI * 0.45), [0, 1.71, -0.02], [-0.3, 0, 0]), C.hair));
  S.matte.push(paint(place(G.sphere(0.12, 14, 10), [0, 1.66, -0.07], [0, 0, 0], [1.05, 1.0, 0.9]), C.hair));
  kit(body, M, S);

  // the coat's tails: plates behind and at the sides, parted at the front
  const coat = limb(body, 0, 1.02, 0);
  {
    const K = { matte: [], light: [] };
    const plate = (w, len, r0, flare, a, c1, c2) => {
      const g = new THREE.PlaneGeometry(w, len, 1, 6);
      g.translate(0, -len / 2, 0);
      const p = g.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const k = -p.getY(i) / len;
        p.setX(i, p.getX(i) * (1 + k * 0.4));
        p.setZ(i, r0 + flare * k * k + 0.02 * k);
      }
      g.computeVertexNormals();
      g.rotateY(a);
      return paint(g, c1, c2, -len, 0);
    };
    for (let i = 0; i < 8; i++) {
      const a = Math.PI * 0.36 + (i / 7) * Math.PI * 1.28;
      K.matte.push(plate(0.16, 0.64, 0.15, 0.16, a, C.coat, C.coat2));
      K.light.push(paint(place(G.box(0.18, 0.018, 0.018), [Math.sin(a) * 0.38, -0.6, Math.cos(a) * 0.38], [0, a, 0]), 0xcfe0ff));
    }
    kit(coat, M, K);
  }
  // legs: dark breeches, tall boots with silver cuffs
  const legL = limb(body, -0.1, 0.92, 0), legR = limb(body, 0.1, 0.92, 0);
  for (const L of [legL, legR]) {
    kit(L, M, {
      matte: [paint(place(G.cap(0.068, 0.36), [0, -0.24, 0]), C.coat2), paint(place(G.cyl(0.07, 0.056, 0.4, 12), [0, -0.66, 0]), C.boot), paint(place(G.box(0.1, 0.07, 0.22), [0, -0.875, 0.04]), C.boot)],
      metal: [paint(place(G.torus(0.072, 0.015, 4, 18), [0, -0.47, 0], [Math.PI / 2, 0, 0]), C.silver)],
      light: [paint(place(G.torus(0.058, 0.008, 4, 18), [0, -0.84, 0.02], [Math.PI / 2, 0, 0]), 0xffffff)],
    });
  }
  // arms in the coat's sleeves, silver bracers
  const armL = limb(body, -0.26, 1.4, 0), armR = limb(body, 0.26, 1.4, 0);
  for (const A of [armL, armR]) {
    kit(A, M, {
      matte: [paint(place(G.cap(0.052, 0.24), [0, -0.18, 0]), C.coat), paint(place(G.sphere(0.048, 10, 8), [0, -0.57, 0]), C.skin)],
      metal: [paint(place(G.cyl(0.06, 0.052, 0.16, 12), [0, -0.44, 0]), C.plate, C.silver, -0.52, -0.36)],
      light: [paint(place(G.torus(0.056, 0.008, 4, 16), [0, -0.5, 0], [Math.PI / 2, 0, 0]), 0xffffff)],
    });
  }
  // the longbow of blue crystal in his left hand, its string of light
  const bow = limb(armL, 0, -0.57, 0.04);
  {
    const K = { light: [], metal: [] };
    const arc = new THREE.TorusGeometry(0.62, 0.025, 6, 30, Math.PI * 0.9);
    K.light.push(paint(place(arc, [-0.45, 0, 0], [0, 0, -Math.PI * 0.45]), 0xffffff));
    K.light.push(paint(place(G.box(0.006, 1.2, 0.006), [0.13, 0, 0]), 0xffffff));
    K.metal.push(paint(place(G.cyl(0.03, 0.03, 0.2, 8), [0.16, 0, 0]), C.silver));
    kit(bow, M, K);
    bow.rotation.set(0, Math.PI / 2, 0.15);
  }
  // the quiver on his back, the light of the arrows in it
  const quiver = limb(body, 0.1, 1.3, -0.17);
  kit(quiver, M, {
    matte: [paint(place(G.cyl(0.06, 0.05, 0.5, 10), [0, -0.05, 0], [0.15, 0, -0.3]), 0x3a2a2a)],
    light: [0, 1, 2].map((i) => paint(place(G.cyl(0.008, 0.008, 0.25, 4), [-0.04 + i * 0.03, 0.28, 0.01 * i], [0.15, 0, -0.3]), 0xffffff)),
  });
  // a halo: the Belt's three stars in a row, turning slowly behind his head
  const hs = [];
  for (let i = -1; i <= 1; i++) hs.push(place(G.oct(0.04), [i * 0.16, i * 0.03, 0], [0, 0, 0], [1, 1.4, 1]));
  hs.push(place(G.torus(0.24, 0.006, 4, 48), [0, 0, 0]));
  const halo = new THREE.Mesh(fuse(hs.map((g) => paint(g, 0xffffff))), M.halo);
  halo.position.set(0, 1.9, -0.2);
  body.add(halo);
  const crystal = new THREE.Mesh(place(G.oct(0.11), [0, 0, 0], [0, 0, 0], [1, 1.6, 1]), new THREE.MeshBasicMaterial({ color: glow(glowCol, 2.6) }));
  group.add(crystal);
  const ring = footRing(glowCol);
  group.add(ring);
  const anim = (t, run, dt, dead) => {
    if (dead) return;
    legL.rotation.x *= 0.8;
    legR.rotation.x *= 0.8;
    coat.rotation.x = run * 0.28 + Math.sin(t * 3) * 0.025;
    halo.rotation.z = t * 0.35;
    bow.rotation.z = 0.15 + Math.sin(t * 1.4) * 0.04;
  };
  return { group, phase: 0, fall: 0, parts: { body, legL, legR, armL, armR, crystal, halo, ring, coat, bow, quiver, anim, ...costumeExtra(cos, body, glowCol) } };
}

// Vael, the Twin Watcher of Mars' sky: a tall figure in a long robe of rust and dust-grey, a deep hood
// with two pale eyes of light, a staff topped with a crescent; Phobos and Deimos, two small moons,
// circle Vael on a tilted orbit (the rust one quick and close, the pale one slow and wide)
export function makeVael(cos = null) {
  const P = (cos && cos.pal) || {};
  const glowCol = P.glow ?? 0x9fd8ff;
  const C = { robe: P.suit ?? 0xc8d2ea, robe2: P.suit2 ?? 0x34406e, grey: P.armor ?? 0xe8ecf6, trim: P.gold ?? 0xffffff, skin: 0xd8c0b0, boot: P.boot ?? 0x1e2440, hood: P.hood ?? 0x2a3462 };
  const M = legendMats(glowCol, P.gglow ?? 0xe8f4ff);
  M.metal = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.4, metalness: 0.2, emissive: P.emis ?? 0x16203e });
  M.matte.emissive = new THREE.Color(P.memis ?? 0x18224a);
  const group = new THREE.Group(), body = new THREE.Group();
  group.add(body);
  const S = { metal: [], matte: [], light: [], soft: [] };
  // the torso in the robe, a dust-grey stole over the shoulders, a belt of pale cord
  S.matte.push(paint(place(G.cap(0.15, 0.14, 4, 12), [0, 0.98, 0], [0, 0, 0], [1, 1, 0.82]), C.robe2));
  S.matte.push(paint(place(G.cap(0.17, 0.26, 6, 16), [0, 1.24, 0], [0, 0, 0], [1, 1, 0.76]), C.robe2, C.robe, 1.0, 1.4));
  S.matte.push(paint(place(G.torus(0.17, 0.07, 6, 20), [0, 1.44, 0], [Math.PI / 2, 0, 0], [1, 1, 0.8]), C.grey));
  S.metal.push(paint(place(G.torus(0.165, 0.018, 6, 28), [0, 1.05, 0], [Math.PI / 2, 0, 0], [1, 1, 0.8]), C.trim));
  // the two moons, small, as a clasp at the breast
  S.light.push(paint(place(G.sphere(0.03, 8, 6), [-0.04, 1.32, 0.12]), 0xffffff));
  S.light.push(paint(place(G.sphere(0.022, 8, 6), [0.035, 1.3, 0.12]), 0xffffff));
  // neck, head in a deep hood, two pale eyes in its shadow
  S.matte.push(paint(place(G.cap(0.05, 0.06), [0, 1.53, 0]), C.skin));
  S.matte.push(paint(place(G.sphere(0.14, 18, 12), [0, 1.68, 0.01], [0, 0, 0], [0.92, 1.05, 1]), C.skin));
  S.matte.push(paint(place(new THREE.SphereGeometry(0.2, 18, 12, 0, TAU, 0, Math.PI * 0.62), [0, 1.7, -0.03], [-0.25, 0, 0], [1, 1.12, 1.05]), C.hood));
  S.matte.push(paint(place(G.cone(0.1, 0.22, 8), [0, 1.86, -0.12], [-0.7, 0, 0]), C.hood));
  for (const sx of [-1, 1]) S.light.push(paint(place(G.sphere(0.018, 8, 6), [sx * 0.05, 1.69, 0.13], [0, 0, 0], [1.4, 0.7, 0.6]), 0xffffff));
  // seams of moonlight down the front of the robe, small stars along them
  for (const sx of [-1, 1]) {
    S.light.push(paint(place(G.box(0.012, 0.46, 0.012), [sx * 0.07, 1.2, 0.125], [0, 0, sx * 0.08]), 0xffffff));
    for (let i = 0; i < 3; i++) S.light.push(paint(place(G.oct(0.016), [sx * (0.075 + i * 0.006), 1.36 - i * 0.14, 0.13]), 0xffffff));
  }
  // crescent plates floating at the shoulders
  for (const sx of [-1, 1]) S.light.push(paint(place(new THREE.TorusGeometry(0.11, 0.016, 5, 20, Math.PI * 1.2), [sx * 0.27, 1.5, 0], [Math.PI / 2, 0, sx > 0 ? -0.6 : Math.PI + 0.6]), 0xffffff));
  kit(body, M, S);
  // the robe falls to the boots, wide at the hem
  const robe = limb(body, 0, 1.0, 0);
  {
    const K = { matte: [], light: [] };
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * TAU, g = new THREE.PlaneGeometry(0.2, 0.74, 1, 5);
      g.translate(0, -0.37, 0);
      const p = g.attributes.position;
      for (let j = 0; j < p.count; j++) {
        const k = -p.getY(j) / 0.74;
        p.setX(j, p.getX(j) * (1 + k * 0.5));
        p.setZ(j, 0.16 + 0.16 * k * k);
      }
      g.computeVertexNormals();
      g.rotateY(a);
      K.matte.push(paint(g, C.robe, C.robe2, -0.74, 0));
      K.light.push(paint(place(G.box(0.2, 0.016, 0.016), [Math.sin(a) * 0.33, -0.7, Math.cos(a) * 0.33], [0, a, 0]), 0xffe2c8));
    }
    kit(robe, M, K);
  }
  // legs (boots under the robe)
  const legL = limb(body, -0.09, 0.92, 0), legR = limb(body, 0.09, 0.92, 0);
  for (const L of [legL, legR]) kit(L, M, { matte: [paint(place(G.cap(0.064, 0.36), [0, -0.24, 0]), C.robe2), paint(place(G.cyl(0.066, 0.056, 0.38, 12), [0, -0.66, 0]), C.boot), paint(place(G.box(0.1, 0.07, 0.21), [0, -0.875, 0.04]), C.boot)] });
  // arms in wide sleeves, pale cuffs
  const armL = limb(body, -0.25, 1.4, 0), armR = limb(body, 0.25, 1.4, 0);
  for (const A of [armL, armR]) {
    kit(A, M, {
      matte: [paint(place(G.cap(0.06, 0.24), [0, -0.18, 0]), C.robe), paint(place(G.cyl(0.085, 0.06, 0.18, 12), [0, -0.42, 0]), C.robe2), paint(place(G.sphere(0.046, 10, 8), [0, -0.57, 0]), C.skin)],
      light: [paint(place(G.torus(0.07, 0.008, 4, 16), [0, -0.5, 0], [Math.PI / 2, 0, 0]), 0xffe2c8)],
    });
  }
  // the staff in the right hand, a crescent of light at its head
  const staff = limb(armR, 0, -0.57, 0.04);
  kit(staff, M, {
    metal: [paint(place(G.cyl(0.022, 0.026, 1.5, 8), [0, 0.15, 0]), C.grey, C.trim, -0.6, 0.9)],
    light: [paint(place(new THREE.TorusGeometry(0.14, 0.018, 6, 24, Math.PI * 1.3), [0, 0.98, 0], [0, 0, Math.PI * 0.85]), 0xffffff)],
  });
  staff.rotation.set(0.1, 0, -0.1);
  // the twin moons on their orbit round Vael
  const orbit = new THREE.Group();
  orbit.position.set(0, 1.35, 0);
  orbit.rotation.set(0.35, 0, 0.2);
  const phobos = new THREE.Mesh(new THREE.SphereGeometry(0.075, 12, 10), new THREE.MeshLambertMaterial({ color: 0x9a6a58, emissive: 0x3a1408 }));
  const deimos = new THREE.Mesh(new THREE.SphereGeometry(0.055, 12, 10), new THREE.MeshLambertMaterial({ color: 0xd8d2dc, emissive: 0x24202c }));
  const trail = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.004, 4, 48), M.halo);
  trail.rotation.x = Math.PI / 2;
  const trail2 = new THREE.Mesh(new THREE.TorusGeometry(0.6, 0.003, 4, 56), M.halo);
  trail2.rotation.set(Math.PI / 2, 0.25, 0);
  // each moon glows in its own light (Phobos rust, Deimos pale)
  const moonGlow = (col, r) => new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8), new THREE.MeshBasicMaterial({ color: glow(col, 1.4), transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false }));
  phobos.add(moonGlow(0xff8a5a, 0.13));
  deimos.add(moonGlow(0xcfe4ff, 0.1));
  orbit.add(phobos, deimos, trail, trail2);
  body.add(orbit);
  // a crescent crown of light floating over the hood
  const crown = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.014, 6, 28, Math.PI * 1.25), M.halo);
  crown.position.set(0, 2.0, -0.04);
  crown.rotation.set(0, 0, Math.PI * 0.875);
  body.add(crown);
  const crystal = new THREE.Mesh(place(G.oct(0.11), [0, 0, 0], [0, 0, 0], [1, 1.6, 1]), new THREE.MeshBasicMaterial({ color: glow(glowCol, 2.6) }));
  group.add(crystal);
  const ring = footRing(glowCol);
  group.add(ring);
  const anim = (t, run, dt, dead) => {
    if (dead) return;
    legL.rotation.x *= 0.8;
    legR.rotation.x *= 0.8;
    robe.rotation.x = run * 0.22 + Math.sin(t * 2.6) * 0.02;
    phobos.position.set(Math.cos(t * 3.2) * 0.42, 0, Math.sin(t * 3.2) * 0.42);
    deimos.position.set(Math.cos(-t * 1.3 + 2) * 0.6, Math.sin(t * 1.3) * 0.06, Math.sin(-t * 1.3 + 2) * 0.6);
    staff.rotation.z = -0.1 + Math.sin(t * 1.2) * 0.04;
    crown.position.y = 2.0 + Math.sin(t * 1.6) * 0.03;
    crown.rotation.y = Math.sin(t * 0.7) * 0.3;
  };
  return { group, phase: 0, fall: 0, parts: { body, legL, legR, armL, armR, crystal, halo: orbit, ring, coat: robe, bow: staff, anim, ...costumeExtra(cos, body, glowCol) } };
}

// Selen, the Far-Side Keeper: the Moon's own keeper. A long gown of night-navy with silver seams (dark
// on the Moon's pale ground, so she stands out on it), long silver hair, an eclipse behind her head (a
// black disc with a burning silver rim: Earth's shadow on the Moon), a round hand-mirror of moonlight,
// and the plates of her Mirror Ward circling her waist
export function makeSelen(cos = null) {
  const P = (cos && cos.pal) || {};
  // white and gold, lit a little from within: the Moon's arenas are dark grey under a black sky, and
  // in navy she vanished into them (the user could not see her)
  const glowCol = P.glow ?? 0xffe2a0;
  // (white alone matched the Moon's pale ground and its grey walkers: the gold is what sets her
  // apart, a hue none of them has)
  const C = { gown: P.suit ?? 0xfff6e2, gown2: P.suit2 ?? 0xe2a434, silver: P.armor ?? 0xffc23a, trim: P.gold ?? 0xffd36a, skin: 0xeadfd8, hair: P.hair ?? 0xffe08a, boot: P.boot ?? 0xb8801e };
  const M = legendMats(glowCol, P.gglow ?? 0xfff2cc);
  M.metal = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.3, metalness: 0.6, emissive: P.emis ?? 0x4a3008 });
  M.matte.emissive = new THREE.Color(P.memis ?? 0x3e3018);
  const group = new THREE.Group(), body = new THREE.Group();
  group.add(body);
  const S = { metal: [], matte: [], light: [], soft: [] };
  // the torso in the gown, a gold gorget at the collar, a belt of gold
  S.matte.push(paint(place(G.cap(0.14, 0.14, 4, 12), [0, 0.98, 0], [0, 0, 0], [1, 1, 0.8]), C.gown2));
  S.matte.push(paint(place(G.cap(0.155, 0.26, 6, 16), [0, 1.24, 0], [0, 0, 0], [1, 1, 0.74]), C.gown2, C.gown, 1.0, 1.4));
  S.metal.push(paint(place(G.torus(0.15, 0.032, 6, 22), [0, 1.44, 0], [Math.PI / 2, 0, 0], [1, 1, 0.8]), C.silver));
  S.metal.push(paint(place(G.torus(0.15, 0.02, 6, 28), [0, 1.05, 0], [Math.PI / 2, 0, 0], [1, 1, 0.8]), C.silver));
  // a full moon at the breast
  S.light.push(paint(place(G.sphere(0.036, 10, 8), [0, 1.3, 0.12]), 0xffffff));
  // neck, head, long pale-gold hair falling down her back, two pale eyes
  S.matte.push(paint(place(G.cap(0.045, 0.06), [0, 1.53, 0]), C.skin));
  S.matte.push(paint(place(G.sphere(0.135, 18, 12), [0, 1.68, 0.01], [0, 0, 0], [0.9, 1.05, 1]), C.skin));
  S.matte.push(paint(place(new THREE.SphereGeometry(0.152, 18, 12, 0, TAU, 0, Math.PI * 0.6), [0, 1.71, -0.01], [-0.22, 0, 0], [1.02, 1.05, 1.05]), C.hair));
  S.matte.push(paint(place(G.box(0.24, 0.56, 0.06), [0, 1.4, -0.13], [0.14, 0, 0]), C.hair));
  for (const sx of [-1, 1]) {
    S.matte.push(paint(place(G.box(0.05, 0.34, 0.05), [sx * 0.13, 1.5, 0.02], [0, 0, sx * 0.08]), C.hair));
    S.light.push(paint(place(G.sphere(0.016, 8, 6), [sx * 0.05, 1.69, 0.125], [0, 0, 0], [1.4, 0.7, 0.6]), 0xffffff));
  }
  // seams of gold light down the front of the gown, small crescents of light along them
  for (const sx of [-1, 1]) {
    S.light.push(paint(place(G.box(0.012, 0.5, 0.012), [sx * 0.065, 1.2, 0.12], [0, 0, sx * 0.06]), 0xffffff));
    for (let i = 0; i < 2; i++) S.light.push(paint(place(new THREE.TorusGeometry(0.022, 0.006, 4, 12, Math.PI * 1.2), [sx * 0.07, 1.3 - i * 0.18, 0.13], [0, 0, sx > 0 ? 0.6 : Math.PI - 0.6]), 0xffffff));
  }
  // a gold crescent at each shoulder
  for (const sx of [-1, 1]) S.metal.push(paint(place(new THREE.TorusGeometry(0.1, 0.022, 5, 18, Math.PI * 1.1), [sx * 0.24, 1.47, 0], [Math.PI / 2, 0, sx > 0 ? -0.5 : Math.PI + 0.5]), C.silver));
  kit(body, M, S);
  // the gown falls to the ground, wide at the hem, a seam of light round it
  const gown = limb(body, 0, 1.0, 0);
  {
    const K = { matte: [], light: [] };
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU, g = new THREE.PlaneGeometry(0.17, 0.78, 1, 5);
      g.translate(0, -0.39, 0);
      const p = g.attributes.position;
      for (let j = 0; j < p.count; j++) {
        const k = -p.getY(j) / 0.78;
        p.setX(j, p.getX(j) * (1 + k * 0.6));
        p.setZ(j, 0.15 + 0.2 * k * k);
      }
      g.computeVertexNormals();
      g.rotateY(a);
      K.matte.push(paint(g, C.gown2, C.gown, -0.78, 0)); // (white at the waist, deepening to gold at the hem)
      K.light.push(paint(place(G.box(0.18, 0.014, 0.014), [Math.sin(a) * 0.36, -0.75, Math.cos(a) * 0.36], [0, a, 0]), 0xfff0c8));
    }
    kit(gown, M, K);
  }
  // legs under the gown
  const legL = limb(body, -0.08, 0.92, 0), legR = limb(body, 0.08, 0.92, 0);
  for (const L of [legL, legR]) kit(L, M, { matte: [paint(place(G.cap(0.06, 0.36), [0, -0.24, 0]), C.gown2), paint(place(G.cyl(0.062, 0.052, 0.38, 12), [0, -0.66, 0]), C.boot), paint(place(G.box(0.095, 0.07, 0.2), [0, -0.875, 0.04]), C.boot)] });
  // arms in long sleeves, gold cuffs
  const armL = limb(body, -0.24, 1.4, 0), armR = limb(body, 0.24, 1.4, 0);
  for (const A of [armL, armR]) {
    kit(A, M, {
      matte: [paint(place(G.cap(0.055, 0.24), [0, -0.18, 0]), C.gown), paint(place(G.cyl(0.075, 0.055, 0.18, 12), [0, -0.42, 0]), C.gown2), paint(place(G.sphere(0.044, 10, 8), [0, -0.57, 0]), C.skin)],
      metal: [paint(place(G.torus(0.062, 0.014, 4, 16), [0, -0.5, 0], [Math.PI / 2, 0, 0]), C.silver)],
    });
  }
  // a round hand-mirror of moonlight in her left hand
  const mirror = limb(armL, 0, -0.6, 0.06);
  kit(mirror, M, {
    metal: [paint(place(G.cyl(0.016, 0.018, 0.18, 8), [0, 0.02, 0]), C.silver), paint(place(G.torus(0.1, 0.018, 6, 28), [0, 0.2, 0]), C.silver)],
    light: [paint(place(new THREE.CircleGeometry(0.09, 24), [0, 0.2, 0.004]), 0xffffff), paint(place(new THREE.CircleGeometry(0.09, 24), [0, 0.2, -0.004], [0, Math.PI, 0]), 0xffffff)],
  });
  mirror.rotation.set(0.2, 0.5, 0.15);
  // the eclipse behind her head: a black disc, a burning gold rim, a soft corona round it
  const eclipse = new THREE.Group();
  eclipse.position.set(0, 1.74, -0.17);
  const disc = new THREE.Mesh(new THREE.CircleGeometry(0.2, 32), new THREE.MeshBasicMaterial({ color: 0x05060c }));
  disc.position.z = -0.005;
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.205, 0.016, 6, 40), M.halo);
  const coronaMat = new THREE.MeshBasicMaterial({ color: glow(glowCol, 1.4), transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  const corona = new THREE.Mesh(new THREE.RingGeometry(0.21, 0.34, 40), coronaMat);
  eclipse.add(disc, rim, corona);
  body.add(eclipse);
  // the plates of her Mirror Ward, circling her waist
  const ward = new THREE.Group();
  ward.position.set(0, 1.05, 0);
  const plateMat = new THREE.MeshBasicMaterial({ color: glow(P.plate ?? 0xffe8b0, 1.6), transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  const plates = [];
  for (let i = 0; i < 5; i++) {
    const pl = new THREE.Mesh(new THREE.CircleGeometry(0.085, 6), plateMat);
    ward.add(pl);
    plates.push(pl);
  }
  body.add(ward);
  const crystal = new THREE.Mesh(place(G.oct(0.11), [0, 0, 0], [0, 0, 0], [1, 1.6, 1]), new THREE.MeshBasicMaterial({ color: glow(glowCol, 2.6) }));
  group.add(crystal);
  const ring = footRing(glowCol);
  group.add(ring);
  const anim = (t, run, dt, dead) => {
    if (dead) return;
    legL.rotation.x *= 0.8;
    legR.rotation.x *= 0.8;
    gown.rotation.x = run * 0.22 + Math.sin(t * 2.4) * 0.02;
    eclipse.rotation.z = t * 0.2;
    coronaMat.opacity = 0.28 + Math.sin(t * 2.2) * 0.08;
    plates.forEach((pl, i) => {
      const a = t * 1.3 + (i / plates.length) * TAU;
      pl.position.set(Math.cos(a) * 0.5, Math.sin(t * 2 + i) * 0.06, Math.sin(a) * 0.5);
      pl.rotation.set(0, -a + Math.PI / 2, 0);
    });
    mirror.rotation.y = 0.5 + Math.sin(t * 1.1) * 0.15;
  };
  return { group, phase: 0, fall: 0, parts: { body, legL, legR, armL, armR, crystal, halo: ward, ring, coat: gown, bow: mirror, anim, ...costumeExtra(cos, body, glowCol) } };
}

// every hero's model by id
// Tethys, the Envoy of the Council of Saturn: a gown of white and gold plates, a gold sash, long
// silver hair under a diadem with the Hexagon on it, a gold ring of the Council in each hand, and a
// halo of Saturn and its rings
export function makeTethys(cos = null) {
  const P = (cos && cos.pal) || {};
  const glowCol = P.glow ?? 0xf5b84d;
  const C = { gown: P.suit ?? 0xf2ece0, gown2: P.suit2 ?? 0xd8ccb4, gold: P.gold ?? 0xe8c070, sash: P.armor ?? 0xc89a4a, hair: P.hair ?? 0xe8e8f0, skin: 0xead6c6, boot: P.boot ?? 0x8a7458 };
  const M = legendMats(glowCol, P.gglow ?? 0xffe6b0);
  M.metal = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.35, metalness: 0.35, emissive: P.emis ?? 0x2a1e08 });
  M.matte.emissive = new THREE.Color(P.memis ?? 0x2a2418);
  const group = new THREE.Group(), body = new THREE.Group();
  group.add(body);
  const S = { metal: [], matte: [], light: [], soft: [] };
  // the bodice of white, a gold collar and a sash of gold across it
  S.matte.push(paint(place(G.cap(0.13, 0.12, 4, 12), [0, 0.98, 0], [0, 0, 0], [1, 1, 0.8]), C.gown2));
  S.matte.push(paint(place(G.cap(0.16, 0.25, 6, 16), [0, 1.24, 0], [0, 0, 0], [1, 1, 0.72]), C.gown2, C.gown, 1.0, 1.4));
  S.metal.push(paint(place(G.torus(0.13, 0.03, 6, 24), [0, 1.47, 0], [Math.PI / 2, 0, 0], [1, 1, 0.85]), C.gold)); // the collar
  S.metal.push(paint(place(G.box(0.06, 0.5, 0.02), [0, 1.24, 0.12], [0, 0, 0.55]), C.sash)); // the sash
  S.metal.push(paint(place(G.torus(0.16, 0.022, 6, 30), [0, 1.04, 0], [Math.PI / 2, 0, 0], [1, 1, 0.78]), C.gold)); // the girdle
  // the Council's seal over her heart: a small hexagon of light
  S.light.push(paint(place(G.cyl(0.04, 0.04, 0.01, 6), [-0.06, 1.33, 0.115], [Math.PI / 2, 0, 0]), 0xffffff));
  // shoulder pieces of gold, like the curve of a ring
  for (const sx of [-1, 1]) S.metal.push(paint(place(new THREE.SphereGeometry(0.1, 16, 8, 0, TAU, 0, Math.PI / 2), [sx * 0.24, 1.42, 0], [0, 0, -sx * 0.5], [1.1, 0.6, 1]), C.gold, C.sash, 1.3, 1.5));
  // neck, head, eyes of gold light, long silver hair falling behind, a diadem with the Hexagon
  S.matte.push(paint(place(G.cap(0.048, 0.06), [0, 1.53, 0]), C.skin));
  S.matte.push(paint(place(G.sphere(0.145, 20, 14), [0, 1.69, 0], [0, 0, 0], [0.9, 1.05, 1]), C.skin));
  for (const sx of [-1, 1]) S.light.push(paint(place(G.sphere(0.02, 8, 6), [sx * 0.053, 1.695, 0.138], [0, 0, 0], [1.4, 0.7, 0.6]), 0xffe6b0));
  S.matte.push(paint(place(new THREE.SphereGeometry(0.155, 20, 12, 0, TAU, 0, Math.PI * 0.5), [0, 1.71, -0.02], [-0.25, 0, 0]), C.hair));
  S.matte.push(paint(place(G.cap(0.11, 0.42, 4, 12), [0, 1.44, -0.11], [0.12, 0, 0], [1.1, 1, 0.6]), C.hair)); // the long hair
  S.metal.push(paint(place(G.torus(0.15, 0.012, 4, 30), [0, 1.78, 0], [Math.PI / 2 - 0.2, 0, 0]), C.gold)); // the diadem
  S.light.push(paint(place(G.cyl(0.03, 0.03, 0.008, 6), [0, 1.8, 0.14], [Math.PI / 2 - 0.2, 0, 0]), 0xffffff));
  kit(body, M, S);

  // the gown: long plates of white edged in gold, falling to the ground
  const gown = limb(body, 0, 1.02, 0);
  {
    const K = { matte: [], light: [] };
    const plate = (w, len, r0, flare, a, c1, c2) => {
      const g = new THREE.PlaneGeometry(w, len, 1, 6);
      g.translate(0, -len / 2, 0);
      const p = g.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const k = -p.getY(i) / len;
        p.setX(i, p.getX(i) * (1 + k * 0.5));
        p.setZ(i, r0 + flare * k * k + 0.02 * k);
      }
      g.computeVertexNormals();
      g.rotateY(a);
      return paint(g, c1, c2, -len, 0);
    };
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * TAU;
      K.matte.push(plate(0.15, 0.86, 0.15, 0.2, a, C.gown, C.gown2));
      K.light.push(paint(place(G.box(0.17, 0.016, 0.016), [Math.sin(a) * 0.42, -0.82, Math.cos(a) * 0.42], [0, a, 0]), 0xffe6b0));
    }
    kit(gown, M, K);
  }
  // legs under the gown, gold slippers
  const legL = limb(body, -0.09, 0.92, 0), legR = limb(body, 0.09, 0.92, 0);
  for (const L of [legL, legR]) {
    kit(L, M, {
      matte: [paint(place(G.cap(0.06, 0.36), [0, -0.24, 0]), C.gown2), paint(place(G.box(0.09, 0.06, 0.2), [0, -0.875, 0.04]), C.boot)],
      metal: [paint(place(G.torus(0.06, 0.012, 4, 18), [0, -0.84, 0], [Math.PI / 2, 0, 0]), C.gold)],
    });
  }
  // arms in long sleeves, gold bracelets, and a Council ring of light floating at each hand
  const armL = limb(body, -0.25, 1.4, 0), armR = limb(body, 0.25, 1.4, 0);
  const rings = [];
  for (const A of [armL, armR]) {
    kit(A, M, {
      matte: [paint(place(G.cap(0.05, 0.26), [0, -0.19, 0]), C.gown), paint(place(G.sphere(0.045, 10, 8), [0, -0.57, 0]), C.skin)],
      metal: [paint(place(G.torus(0.052, 0.014, 4, 16), [0, -0.48, 0], [Math.PI / 2, 0, 0]), C.gold)],
    });
    const hand = limb(A, 0, -0.66, 0.06);
    kit(hand, M, { light: [paint(place(G.torus(0.13, 0.018, 6, 32), [0, 0, 0]), 0xffffff)], metal: [paint(place(G.torus(0.105, 0.012, 4, 28), [0, 0, 0]), C.gold)] });
    rings.push(hand);
  }
  // the halo: Saturn and its rings, turning slowly behind her head
  const hs = [place(G.sphere(0.06, 12, 8), [0, 0, 0]), place(G.torus(0.2, 0.008, 4, 48), [0, 0, 0], [0.35, 0, 0], [1, 1, 0.35]), place(G.torus(0.27, 0.006, 4, 48), [0, 0, 0])];
  const halo = new THREE.Mesh(fuse(hs.map((g) => paint(g, 0xffffff))), M.halo);
  halo.position.set(0, 1.92, -0.2);
  body.add(halo);
  const crystal = new THREE.Mesh(place(G.oct(0.11), [0, 0, 0], [0, 0, 0], [1, 1.6, 1]), new THREE.MeshBasicMaterial({ color: glow(glowCol, 2.6) }));
  group.add(crystal);
  const ring = footRing(glowCol);
  group.add(ring);
  const anim = (t, run, dt, dead) => {
    if (dead) return;
    legL.rotation.x *= 0.7;
    legR.rotation.x *= 0.7;
    gown.rotation.x = run * 0.22 + Math.sin(t * 2.6) * 0.02;
    halo.rotation.z = t * 0.3;
    rings[0].rotation.set(t * 1.6, 0, t * 0.9);
    rings[1].rotation.set(-t * 1.4, 0, -t * 0.8);
  };
  return { group, phase: 0, fall: 0, parts: { body, legL, legR, armL, armR, crystal, halo, ring, coat: gown, anim, ...costumeExtra(cos, body, glowCol) } };
}

// Aurel, the Source-Born (mythic): a figure of white light in pale gold armour, a cape of light, eyes
// of pure white, and a halo set with a gem of every world's colour
export function makeAurel(cos = null) {
  const P = (cos && cos.pal) || {};
  const glowCol = P.glow ?? 0xfff2c8;
  const C = { light: 0xfffaf0, light2: 0xf0e6d0, gold: P.gold ?? 0xead29a, gold2: 0xc8a860, boot: 0xb89a60 };
  const M = legendMats(glowCol, P.gglow ?? 0xffffff);
  M.metal = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.3, metalness: 0.45, emissive: 0x3a3020 });
  M.matte.emissive = new THREE.Color(0x605848); // (he is light: his body glows of itself)
  const group = new THREE.Group(), body = new THREE.Group();
  group.add(body);
  const S = { metal: [], matte: [], light: [], soft: [] };
  // a body of light under a breastplate of pale gold, a belt of gold
  S.matte.push(paint(place(G.cap(0.14, 0.12, 4, 12), [0, 0.98, 0], [0, 0, 0], [1, 1, 0.8]), C.light2));
  S.matte.push(paint(place(G.cap(0.17, 0.26, 6, 16), [0, 1.24, 0], [0, 0, 0], [1, 1, 0.74]), C.light2, C.light, 1.0, 1.4));
  S.metal.push(paint(place(G.cap(0.15, 0.16, 6, 14), [0, 1.28, 0.03], [0, 0, 0], [1, 1, 0.7]), C.gold2, C.gold, 1.15, 1.45));
  S.metal.push(paint(place(G.torus(0.17, 0.025, 6, 30), [0, 1.04, 0], [Math.PI / 2, 0, 0], [1, 1, 0.8]), C.gold));
  // the Source's light at his heart
  S.light.push(paint(place(G.oct(0.05), [0, 1.32, 0.13], [0, 0, 0], [1, 1.4, 1]), 0xffffff));
  // great pauldrons of gold, tiered
  for (const sx of [-1, 1]) for (let i = 0; i < 2; i++) S.metal.push(paint(place(new THREE.SphereGeometry(0.13 - i * 0.03, 16, 8, 0, TAU, 0, Math.PI / 2), [sx * (0.26 + i * 0.03), 1.43 - i * 0.06, 0], [0, 0, -sx * (0.5 + i * 0.2)], [1.15, 0.7, 1]), i ? C.gold2 : C.gold, C.light, 1.3, 1.5));
  // neck, a head of light, eyes of pure white, a crest of light rising from the brow
  S.matte.push(paint(place(G.cap(0.05, 0.06), [0, 1.53, 0]), C.light));
  S.matte.push(paint(place(G.sphere(0.15, 20, 14), [0, 1.69, 0], [0, 0, 0], [0.92, 1.05, 1]), C.light));
  for (const sx of [-1, 1]) S.light.push(paint(place(G.sphere(0.022, 8, 6), [sx * 0.055, 1.695, 0.142], [0, 0, 0], [1.5, 0.7, 0.6]), 0xffffff));
  S.metal.push(paint(place(G.torus(0.155, 0.016, 4, 30), [0, 1.76, 0], [Math.PI / 2 - 0.15, 0, 0]), C.gold));
  S.light.push(paint(place(G.cone(0.03, 0.22, 4), [0, 1.86, 0.1], [-0.3, 0, 0]), 0xffffff));
  kit(body, M, S);

  // the cape: long plates of light falling behind, edged in gold
  const cape = limb(body, 0, 1.46, -0.06);
  {
    const K = { matte: [], light: [] };
    for (let i = 0; i < 7; i++) {
      const a = Math.PI + (i - 3) * 0.28;
      const g = new THREE.PlaneGeometry(0.18, 1.3, 1, 6);
      g.translate(0, -0.65, 0);
      const p = g.attributes.position;
      for (let j = 0; j < p.count; j++) {
        const k = -p.getY(j) / 1.3;
        p.setX(j, p.getX(j) * (1 + k * 0.5));
        p.setZ(j, 0.16 + 0.18 * k * k);
      }
      g.computeVertexNormals();
      g.rotateY(a);
      K.matte.push(paint(g, C.light, C.light2, -1.3, 0));
      K.light.push(paint(place(G.box(0.2, 0.016, 0.016), [Math.sin(a) * 0.36, -1.28, Math.cos(a) * 0.36], [0, a, 0]), 0xffffff));
    }
    kit(cape, M, K);
  }
  // legs in gold greaves
  const legL = limb(body, -0.1, 0.92, 0), legR = limb(body, 0.1, 0.92, 0);
  for (const L of [legL, legR]) {
    kit(L, M, {
      matte: [paint(place(G.cap(0.068, 0.36), [0, -0.24, 0]), C.light2)],
      metal: [paint(place(G.cyl(0.074, 0.06, 0.42, 12), [0, -0.65, 0]), C.gold2, C.gold, -0.86, -0.44), paint(place(G.box(0.1, 0.07, 0.22), [0, -0.875, 0.04]), C.boot)],
      light: [paint(place(G.torus(0.064, 0.008, 4, 18), [0, -0.46, 0.01], [Math.PI / 2, 0, 0]), 0xffffff)],
    });
  }
  // arms of light, gold vambraces, a star of light in each hand
  const armL = limb(body, -0.27, 1.4, 0), armR = limb(body, 0.27, 1.4, 0);
  const stars = [];
  for (const A of [armL, armR]) {
    kit(A, M, {
      matte: [paint(place(G.cap(0.054, 0.24), [0, -0.18, 0]), C.light), paint(place(G.sphere(0.048, 10, 8), [0, -0.57, 0]), C.light)],
      metal: [paint(place(G.cyl(0.064, 0.054, 0.18, 12), [0, -0.44, 0]), C.gold2, C.gold, -0.53, -0.35)],
    });
    const st = limb(A, 0, -0.66, 0.06);
    kit(st, M, { light: [paint(place(G.oct(0.07), [0, 0, 0], [0, 0, 0], [1, 1.5, 1]), 0xffffff)] });
    stars.push(st);
  }
  // the halo: a ring of white gold set with a gem of every world's colour
  const WORLD_C = [0x4ff0c8, 0xff5a2e, 0xb8d4ff, 0xff8fa0, 0xb59bff, 0x5c8cff, 0xffb84d];
  const hs = [place(G.torus(0.27, 0.008, 4, 56), [0, 0, 0])];
  const halo = new THREE.Mesh(fuse([...hs.map((g) => paint(g, 0xffffff)), ...WORLD_C.map((c, i) => paint(place(G.oct(0.035), [Math.cos((i / 7) * TAU) * 0.27, Math.sin((i / 7) * TAU) * 0.27, 0]), c))]), M.halo);
  halo.position.set(0, 1.92, -0.2);
  body.add(halo);
  const crystal = new THREE.Mesh(place(G.oct(0.12), [0, 0, 0], [0, 0, 0], [1, 1.6, 1]), new THREE.MeshBasicMaterial({ color: glow(glowCol, 2.8) }));
  group.add(crystal);
  const ring = footRing(glowCol);
  group.add(ring);
  const anim = (t, run, dt, dead) => {
    if (dead) return;
    legL.rotation.x *= 0.8;
    legR.rotation.x *= 0.8;
    cape.rotation.x = run * 0.35 + Math.sin(t * 2.2) * 0.04;
    halo.rotation.z = t * 0.25;
    for (const [i, s] of stars.entries()) s.rotation.y = t * (i ? -2 : 2);
  };
  return { group, phase: 0, fall: 0, parts: { body, legL, legR, armL, armR, crystal, halo, ring, coat: cape, anim } };
}

// Merope, the Hidden Sister: the faintest of the Seven Sisters, who veiled her own light so the false
// light never found her to copy. A gown of pale starlight deepening to violet at the hem (a hue none
// of the Pleiades' glass has: on their dark blue floors she stands out), a veil of night sewn with
// small stars falling from her head down her back, long silver-lilac hair, a circlet of the Seven
// Sisters over her brow (six bright, her own the faintest), and a hooded lantern of hidden light
export function makeMerope(cos = null) {
  const P = (cos && cos.pal) || {};
  const glowCol = P.glow ?? 0xc9a6ff;
  const C = { gown: P.suit ?? 0xf6f0ff, gown2: P.suit2 ?? 0x8a4fd6, trim: P.armor ?? 0xf2bde4, veil: P.veil ?? 0x352c78, veil2: P.veil2 ?? 0x5e4cb0, skin: 0xeadcd8, hair: P.hair ?? 0xe2d6ff, boot: P.boot ?? 0x5e3a9e };
  const M = legendMats(glowCol, P.gglow ?? 0xffd8f2);
  M.metal = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.28, metalness: 0.6, emissive: P.emis ?? 0x3a1a40 });
  M.matte.emissive = new THREE.Color(P.memis ?? 0x261c3e);
  const group = new THREE.Group(), body = new THREE.Group();
  group.add(body);
  const S = { metal: [], matte: [], light: [] };
  // the bodice, pale at the breast and violet at the waist, a rose-silver collar and belt
  S.matte.push(paint(place(G.cap(0.14, 0.14, 4, 12), [0, 0.98, 0], [0, 0, 0], [1, 1, 0.8]), C.gown2));
  S.matte.push(paint(place(G.cap(0.15, 0.26, 6, 16), [0, 1.24, 0], [0, 0, 0], [1, 1, 0.74]), C.gown2, C.gown, 1.0, 1.4));
  S.metal.push(paint(place(G.torus(0.145, 0.028, 6, 22), [0, 1.44, 0], [Math.PI / 2, 0, 0], [1, 1, 0.8]), C.trim));
  S.metal.push(paint(place(G.torus(0.15, 0.022, 6, 28), [0, 1.05, 0], [Math.PI / 2, 0, 0], [1, 1, 0.8]), C.trim));
  // a small star of light at the breast, a violet stone at the belt
  S.light.push(paint(place(G.oct(0.045), [0, 1.31, 0.12], [0, 0, 0], [1, 1.4, 0.5]), 0xffffff));
  S.metal.push(paint(place(G.oct(0.04), [0, 1.05, 0.13], [0, 0, 0], [1, 1.3, 0.6]), C.gown2));
  // neck, head, silver-lilac hair, two pale eyes
  S.matte.push(paint(place(G.cap(0.045, 0.06), [0, 1.53, 0]), C.skin));
  S.matte.push(paint(place(G.sphere(0.13, 18, 12), [0, 1.68, 0.01], [0, 0, 0], [0.9, 1.05, 1]), C.skin));
  S.matte.push(paint(place(new THREE.SphereGeometry(0.148, 18, 12, 0, TAU, 0, Math.PI * 0.62), [0, 1.71, -0.01], [-0.2, 0, 0], [1.02, 1.05, 1.05]), C.hair));
  S.matte.push(paint(place(G.box(0.22, 0.5, 0.06), [0, 1.42, -0.13], [0.12, 0, 0]), C.hair));
  for (const sx of [-1, 1]) {
    // (two pale eyes, set out to the face: inside it they did not show, and the face read blank)
    S.light.push(paint(place(G.sphere(0.018, 8, 6), [sx * 0.048, 1.69, 0.134], [0, 0, 0], [1.4, 0.75, 0.6]), 0xffffff));
    // a long lock falling over each shoulder to the breast
    const c = new THREE.CatmullRomCurve3([new THREE.Vector3(sx * 0.11, 1.74, 0.02), new THREE.Vector3(sx * 0.15, 1.57, 0.06), new THREE.Vector3(sx * 0.14, 1.36, 0.1), new THREE.Vector3(sx * 0.1, 1.16, 0.12)]);
    S.matte.push(paint(taperTube(c, 0.038, 12, 0.3), C.hair));
    // a rose-silver cap on each shoulder
    S.metal.push(paint(place(new THREE.SphereGeometry(0.085, 12, 8, 0, TAU, 0, Math.PI * 0.5), [sx * 0.22, 1.44, 0], [0, 0, sx * -0.35], [1, 0.7, 1]), C.trim));
  }
  // seams of lilac light down the gown's front
  for (const sx of [-1, 1]) S.light.push(paint(place(G.box(0.012, 0.42, 0.012), [sx * 0.06, 1.2, 0.12], [0, 0, sx * 0.05]), 0xffffff));
  kit(body, M, S);

  // the gown falls to the ground, wide at the hem: pale at the waist, violet at the hem, a seam of light round it
  const gown = limb(body, 0, 1.0, 0);
  {
    const K = { matte: [], light: [] };
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU, g = new THREE.PlaneGeometry(0.17, 0.78, 1, 5);
      g.translate(0, -0.39, 0);
      const p = g.attributes.position;
      for (let j = 0; j < p.count; j++) {
        const k = -p.getY(j) / 0.78;
        p.setX(j, p.getX(j) * (1 + k * 0.62));
        p.setZ(j, 0.15 + 0.21 * k * k);
      }
      g.computeVertexNormals();
      g.rotateY(a);
      K.matte.push(paint(g, C.gown2, C.gown, -0.7, -0.1));
      K.light.push(paint(place(G.box(0.18, 0.014, 0.014), [Math.sin(a) * 0.365, -0.75, Math.cos(a) * 0.365], [0, a, 0]), 0xffffff));
    }
    kit(gown, M, K);
  }

  // the veil of night: from the back of her head down her back, sewn with small stars (it sways as she
  // runs: animateHero swings a hero's cape). A costume may cast it off (noVeil).
  const unveiled = !!(cos && cos.noVeil);
  const cape = unveiled ? null : limb(body, 0, 1.76, -0.12);
  if (cape) {
    const g = new THREE.PlaneGeometry(0.4, 1.46, 6, 10);
    g.translate(0, -0.73, 0);
    const p = g.attributes.position;
    for (let j = 0; j < p.count; j++) {
      const k = -p.getY(j) / 1.46, x = p.getX(j);
      // (narrow at the head, wide at the hem; its edges curve forward round her back)
      const xw = x * (0.55 + k * 0.9);
      p.setX(j, xw);
      p.setZ(j, -0.05 - k * 0.12 + xw * xw * 1.6);
    }
    g.computeVertexNormals();
    const V = { matte: [paint(g, C.veil2, C.veil, -1.46, 0)], light: [] };
    const stars = [[-0.12, -0.3], [0.1, -0.45], [-0.02, -0.62], [0.18, -0.8], [-0.2, -0.88], [0.04, -1.02], [-0.1, -1.2], [0.22, -1.25], [-0.26, -1.36]];
    for (const [x, y] of stars) {
      const k = -y / 1.46, xs = x * 0.9, z = -0.05 - k * 0.12 + xs * xs * 1.6;
      V.light.push(paint(place(G.oct(0.022), [xs, y, z - 0.012], [0, 0, 0], [1, 1, 0.4]), 0xffffff));
    }
    kit(cape, M, V);
  }

  // legs under the gown
  const legL = limb(body, -0.08, 0.92, 0), legR = limb(body, 0.08, 0.92, 0);
  for (const L of [legL, legR]) kit(L, M, { matte: [paint(place(G.cap(0.06, 0.36), [0, -0.24, 0]), C.gown2), paint(place(G.cyl(0.062, 0.052, 0.38, 12), [0, -0.66, 0]), C.boot), paint(place(G.box(0.095, 0.07, 0.2), [0, -0.86, 0.04]), C.boot)] });
  // arms in long pale sleeves, violet at the wrist, rose-silver cuffs
  const armL = limb(body, -0.24, 1.4, 0), armR = limb(body, 0.24, 1.4, 0);
  for (const A of [armL, armR]) {
    kit(A, M, {
      matte: [paint(place(G.cap(0.055, 0.24), [0, -0.18, 0]), C.gown), paint(place(G.cyl(0.078, 0.056, 0.18, 12), [0, -0.42, 0]), C.gown2), paint(place(G.sphere(0.044, 10, 8), [0, -0.57, 0]), C.skin)],
      metal: [paint(place(G.torus(0.062, 0.014, 4, 16), [0, -0.5, 0], [Math.PI / 2, 0, 0]), C.trim)],
    });
  }

  // the hooded lantern of hidden light, hanging from her right hand
  const lantern = limb(armR, 0, -0.6, 0.04);
  const lampMat = new THREE.MeshBasicMaterial({ color: glow(glowCol, 2.6) });
  {
    const Lm = { metal: [], light: [] };
    Lm.metal.push(paint(place(G.cyl(0.006, 0.006, 0.14, 4), [0, -0.07, 0]), C.trim));
    Lm.metal.push(paint(place(G.cone(0.085, 0.08, 8), [0, -0.17, 0]), C.trim)); // (the hood)
    Lm.metal.push(paint(place(G.cyl(0.07, 0.07, 0.016, 8), [0, -0.37, 0]), C.trim)); // (the base)
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * TAU + Math.PI / 4;
      Lm.metal.push(paint(place(G.box(0.01, 0.17, 0.01), [Math.cos(a) * 0.058, -0.29, Math.sin(a) * 0.058]), C.trim));
    }
    kit(lantern, M, Lm);
  }
  const flame = new THREE.Mesh(place(G.oct(0.05), [0, 0, 0], [0, 0, 0], [1, 1.5, 1]), lampMat);
  flame.position.y = -0.28;
  lantern.add(flame);
  const lampGlowMat = new THREE.MeshBasicMaterial({ color: glow(glowCol, 1.5), transparent: true, opacity: 0.3, blending: THREE.AdditiveBlending, depthWrite: false });
  const lampGlow = new THREE.Mesh(G.sphere(0.13, 12, 8), lampGlowMat);
  lampGlow.position.y = -0.28;
  lantern.add(lampGlow);

  // the circlet of the Seven Sisters over her brow: six bright stars and her own, the faintest
  const circlet = limb(body, 0, 1.83, 0.01);
  circlet.rotation.x = -0.2;
  const starGeo = place(G.oct(0.032), [0, 0, 0], [0, 0, 0], [1, 1.5, 1]);
  const starMat = new THREE.MeshBasicMaterial({ color: glow(0xffffff, 1.6) });
  const faintMat = new THREE.MeshBasicMaterial({ color: glow(glowCol, 1.0), transparent: true, opacity: 0.55 });
  const band = new THREE.Mesh(G.torus(0.15, 0.009, 4, 32), new THREE.MeshBasicMaterial({ color: glow(C.trim, 1.3) }));
  band.rotation.x = Math.PI / 2;
  circlet.add(band);
  const stars = [];
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * TAU + Math.PI / 2;
    // (unveiled, her own star shines as bright as her sisters')
    const s = new THREE.Mesh(starGeo, i === 3 && !unveiled ? faintMat : starMat);
    s.position.set(Math.cos(a) * 0.15, 0.03, Math.sin(a) * 0.15);
    if (i === 3 && !unveiled) s.scale.setScalar(0.7);
    circlet.add(s);
    stars.push(s);
  }

  const crystal = new THREE.Mesh(place(G.oct(0.11), [0, 0, 0], [0, 0, 0], [1, 1.6, 1]), new THREE.MeshBasicMaterial({ color: glow(glowCol, 2.6) }));
  group.add(crystal);
  const ring = footRing(glowCol);
  group.add(ring);
  // (animateHero turns a hero's halo round z: hers is an empty mount)
  const halo = limb(body, 0, 1.7, 0);
  const wake = (k) => {
    if (unveiled) return;
    faintMat.opacity = 0.45 + 0.55 * k;
    stars[3].scale.setScalar(0.7 + 0.5 * k);
  };
  const anim = (t, run, dt, dead) => {
    if (dead) return;
    legL.rotation.x *= 0.8;
    legR.rotation.x *= 0.8;
    gown.rotation.x = run * 0.22 + Math.sin(t * 2.4) * 0.02;
    // the lantern hangs straight down from her swinging hand, rocking a little
    lantern.rotation.x = -armR.rotation.x + Math.sin(t * 2.6) * 0.12 * (0.4 + run);
    lantern.rotation.z = -armR.rotation.z + Math.sin(t * 1.9) * 0.06;
    lampGlowMat.opacity = 0.26 + Math.sin(t * 5.3) * 0.06 + Math.sin(t * 8.1) * 0.03;
    // the Sisters twinkle in turn (her own, the faintest, wakes as her ultimate fills: see wake)
    stars.forEach((s, i) => {
      if (i !== 3) s.scale.setScalar(0.85 + Math.max(0, Math.sin(t * 2.2 + i * 1.7)) * 0.45);
    });
    circlet.rotation.y = Math.sin(t * 0.7) * 0.15;
  };
  return { group, phase: 0, fall: 0, parts: { body, legL, legR, armL, armR, crystal, halo, ring, cape, coat: gown, lantern, anim, wake, ...costumeExtra(cos, body, glowCol) } };
}

// Nereus, the Tide Elder: the eldest of the Sirian Tide Singers, who taught Sera her first song. Robes
// of pearl deepening to the sea's teal at the hem, a coral sash, shell fans at his shoulders, long white
// hair and a long white beard, and a staff of coral holding a pearl of sea-light; three drops of the sea
// circle him. (Coral and pearl: on Sirius's dark sand and the docks' slate he stands out, and none of
// the Syndicate's indigo is his.)
export function makeNereus(cos = null) {
  const P = (cos && cos.pal) || {};
  const glowCol = P.glow ?? 0xff9a7a;
  const C = { robe: P.suit ?? 0xf4efe6, robe2: P.suit2 ?? 0x1e6a6e, coral: P.armor ?? 0xff7a5a, shell: P.gold ?? 0xffd8c0, hair: P.hair ?? 0xf4f4f0, skin: 0xd8b8a0, boot: P.boot ?? 0x2a4a50 };
  const M = legendMats(glowCol, P.gglow ?? 0x8ff6e8);
  M.metal = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.35, metalness: 0.35, emissive: P.emis ?? 0x3a1a10 });
  M.matte.emissive = new THREE.Color(P.memis ?? 0x22201c);
  const group = new THREE.Group(), body = new THREE.Group();
  group.add(body);
  const S = { metal: [], matte: [], light: [] };
  // the robe's body: pearl at the breast, the sea's teal at the waist; a coral sash across it
  S.matte.push(paint(place(G.cap(0.15, 0.14, 4, 12), [0, 0.98, 0], [0, 0, 0], [1, 1, 0.82]), C.robe2));
  S.matte.push(paint(place(G.cap(0.17, 0.26, 6, 16), [0, 1.24, 0], [0, 0, 0], [1, 1, 0.76]), C.robe2, C.robe, 1.0, 1.4));
  S.metal.push(paint(place(G.box(0.07, 0.52, 0.02), [0, 1.22, 0.13], [0, 0, -0.55]), C.coral)); // the sash
  S.metal.push(paint(place(G.torus(0.165, 0.025, 6, 28), [0, 1.05, 0], [Math.PI / 2, 0, 0], [1, 1, 0.82]), C.coral)); // the belt
  // shell fans at the shoulders: half discs, ribbed
  for (const sx of [-1, 1]) {
    S.metal.push(paint(place(new THREE.CircleGeometry(0.17, 10, 0, Math.PI), [sx * 0.24, 1.47, 0], [-Math.PI / 2 + 0.3, 0, sx * 0.4]), C.shell));
    for (let r = 0; r < 4; r++) S.light.push(paint(place(G.box(0.012, 0.012, 0.14), [sx * (0.2 + r * 0.03), 1.49, 0.02 - r * 0.02], [0, sx * (0.3 + r * 0.25), 0]), 0xffffff));
  }
  // neck, head, eyes
  S.matte.push(paint(place(G.cap(0.05, 0.06), [0, 1.53, 0]), C.skin));
  S.matte.push(paint(place(G.sphere(0.13, 18, 12), [0, 1.68, 0.01], [0, 0, 0], [0.92, 1.05, 1]), C.skin));
  for (const sx of [-1, 1]) S.light.push(paint(place(G.sphere(0.018, 8, 6), [sx * 0.048, 1.7, 0.134], [0, 0, 0], [1.4, 0.75, 0.6]), 0xffffff));
  // long white hair down his back, white brows, and a long white beard
  S.matte.push(paint(place(new THREE.SphereGeometry(0.15, 18, 12, 0, TAU, 0, Math.PI * 0.55), [0, 1.71, -0.02], [-0.25, 0, 0], [1.02, 1.05, 1.05]), C.hair));
  S.matte.push(paint(place(G.box(0.24, 0.6, 0.06), [0, 1.38, -0.13], [0.12, 0, 0]), C.hair));
  S.matte.push(paint(place(G.cone(0.1, 0.42, 8), [0, 1.42, 0.1], [Math.PI, 0, 0], [1.15, 1, 0.6]), C.hair)); // the beard
  S.matte.push(paint(place(G.box(0.12, 0.022, 0.03), [0, 1.745, 0.12]), C.hair)); // the brows
  kit(body, M, S);

  // the robe falls to the ground, wide at the hem: pearl at the waist, the sea's teal at the hem, a seam of
  // coral light round it
  const robe = limb(body, 0, 1.0, 0);
  {
    const K = { matte: [], light: [] };
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU, g = new THREE.PlaneGeometry(0.18, 0.78, 1, 5);
      g.translate(0, -0.39, 0);
      const p = g.attributes.position;
      for (let j = 0; j < p.count; j++) {
        const k = -p.getY(j) / 0.78;
        p.setX(j, p.getX(j) * (1 + k * 0.6));
        p.setZ(j, 0.16 + 0.2 * k * k);
      }
      g.computeVertexNormals();
      g.rotateY(a);
      K.matte.push(paint(g, C.robe2, C.robe, -0.72, -0.12));
      K.light.push(paint(place(G.box(0.19, 0.014, 0.014), [Math.sin(a) * 0.37, -0.75, Math.cos(a) * 0.37], [0, a, 0]), 0xffffff));
    }
    kit(robe, M, K);
  }
  // legs under the robe
  const legL = limb(body, -0.08, 0.92, 0), legR = limb(body, 0.08, 0.92, 0);
  for (const L of [legL, legR]) kit(L, M, { matte: [paint(place(G.cap(0.06, 0.36), [0, -0.24, 0]), C.robe2), paint(place(G.cyl(0.062, 0.052, 0.38, 12), [0, -0.66, 0]), C.boot), paint(place(G.box(0.095, 0.07, 0.2), [0, -0.86, 0.04]), C.boot)] });
  // arms in wide pearl sleeves, coral cuffs
  const armL = limb(body, -0.25, 1.4, 0), armR = limb(body, 0.25, 1.4, 0);
  for (const A of [armL, armR]) {
    kit(A, M, {
      matte: [paint(place(G.cap(0.06, 0.24), [0, -0.18, 0]), C.robe), paint(place(G.cyl(0.085, 0.06, 0.2, 12), [0, -0.42, 0]), C.robe), paint(place(G.sphere(0.045, 10, 8), [0, -0.58, 0]), C.skin)],
      metal: [paint(place(G.torus(0.065, 0.016, 4, 16), [0, -0.51, 0], [Math.PI / 2, 0, 0]), C.coral)],
    });
  }
  // the staff of coral in his right hand, branching at the top round a pearl of sea-light
  const staff = limb(armR, 0, -0.58, 0.05);
  {
    const K = { metal: [paint(place(G.cyl(0.025, 0.03, 1.7, 8), [0, 0.2, 0]), C.coral)], light: [] };
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * TAU + 0.4;
      K.metal.push(paint(place(G.cyl(0.014, 0.022, 0.32, 6), [Math.cos(a) * 0.08, 1.12, Math.sin(a) * 0.08], [Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.5]), C.coral));
      K.light.push(paint(place(G.sphere(0.022, 6, 5), [Math.cos(a) * 0.15, 1.26, Math.sin(a) * 0.15]), 0xffffff));
    }
    kit(staff, M, K);
  }
  const pearlMat = new THREE.MeshBasicMaterial({ color: glow(0xfff4ea, 2.4) });
  const pearl = new THREE.Mesh(G.sphere(0.075, 14, 10), pearlMat);
  pearl.position.y = 1.18;
  staff.add(pearl);
  const pearlGlowMat = new THREE.MeshBasicMaterial({ color: glow(P.gglow ?? 0x8ff6e8, 1.4), transparent: true, opacity: 0.3, blending: THREE.AdditiveBlending, depthWrite: false });
  const pearlGlow = new THREE.Mesh(G.sphere(0.16, 12, 8), pearlGlowMat);
  pearlGlow.position.y = 1.18;
  staff.add(pearlGlow);
  staff.rotation.set(0.05, 0, -0.08);
  // three drops of the sea circling him
  const drops = [];
  const dropMat = new THREE.MeshBasicMaterial({ color: glow(P.gglow ?? 0x8ff6e8, 2.2) });
  for (let i = 0; i < 3; i++) {
    const d = new THREE.Mesh(place(G.sphere(0.05, 10, 8), [0, 0, 0], [0, 0, 0], [1, 1.3, 1]), dropMat);
    body.add(d);
    drops.push(d);
  }
  const crystal = new THREE.Mesh(place(G.oct(0.11), [0, 0, 0], [0, 0, 0], [1, 1.6, 1]), new THREE.MeshBasicMaterial({ color: glow(glowCol, 2.6) }));
  group.add(crystal);
  const ring = footRing(glowCol);
  group.add(ring);
  // (animateHero turns a hero's halo round z: his is an empty mount)
  const halo = limb(body, 0, 1.7, 0);
  const anim = (t, run, dt, dead) => {
    if (dead) return;
    legL.rotation.x *= 0.8;
    legR.rotation.x *= 0.8;
    robe.rotation.x = run * 0.2 + Math.sin(t * 2.2) * 0.02;
    // the staff stays upright in his hand as he walks
    staff.rotation.x = -armR.rotation.x * 0.85 + 0.05;
    pearlGlowMat.opacity = 0.26 + Math.sin(t * 3.1) * 0.08;
    drops.forEach((d, i) => {
      const a = t * 1.6 + (i / 3) * TAU;
      d.position.set(Math.cos(a) * 0.55, 1.15 + Math.sin(t * 2.3 + i) * 0.12, Math.sin(a) * 0.55);
    });
  };
  return { group, phase: 0, fall: 0, parts: { body, legL, legR, armL, armR, crystal, halo, ring, coat: robe, staff, anim, ...costumeExtra(cos, body, glowCol) } };
}

// Ysra, the Warm-Blooded: a young Draco who refused the cold signal. Amber scales (warm, so she stands out on
// Draco's frost and on most worlds), a cream belly, a crest of soft horns, a red wrap at her shoulders, a
// tail, and in her left hand an ember of the old warmth; embers drift round her
export function makeYsra(cos = null) {
  const P = (cos && cos.pal) || {};
  const glowCol = P.glow ?? 0xffa860;
  const C = { scale: P.suit ?? 0xf29c4a, scale2: P.suit2 ?? 0xcc7a3a, belly: P.gold ?? 0xffe0b0, wrap: P.armor ?? 0x9a2a20, horn: P.hair ?? 0xf4e2c0, claw: P.boot ?? 0x4a2a1a };
  const M = legendMats(glowCol, P.gglow ?? 0xffd8a0);
  M.metal = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.4, metalness: 0.2, emissive: P.emis ?? 0x3a1a08 });
  M.matte.emissive = new THREE.Color(P.memis ?? 0x2a160c);
  const group = new THREE.Group(), body = new THREE.Group();
  group.add(body);
  const S = { metal: [], matte: [], light: [] };
  // the body: amber scales, a cream belly, the red wrap round her shoulders
  S.matte.push(paint(place(G.cap(0.15, 0.14, 4, 12), [0, 0.98, 0], [0, 0, 0], [1, 1, 0.84]), C.scale2));
  S.matte.push(paint(place(G.cap(0.165, 0.26, 6, 16), [0, 1.24, 0], [0, 0, 0], [1, 1, 0.8]), C.scale2, C.scale, 1.0, 1.4));
  S.matte.push(paint(place(G.cap(0.09, 0.22, 4, 10), [0, 1.18, 0.07], [0, 0, 0], [1, 1, 0.6]), C.belly));
  S.metal.push(paint(place(G.torus(0.2, 0.05, 6, 24), [0, 1.42, 0], [Math.PI / 2, 0, 0], [1, 1, 0.82]), C.wrap));
  S.metal.push(paint(place(G.box(0.16, 0.34, 0.04), [-0.1, 1.26, -0.15], [0.2, 0, 0.2]), C.wrap)); // the wrap's end down her back
  // scales down her back: a row of small plates
  for (let i = 0; i < 4; i++) S.metal.push(paint(place(G.cone(0.035, 0.09, 4), [0, 1.42 - i * 0.12, -0.14], [-0.6, 0, 0]), C.scale2));
  // neck and head: a short snout, golden eyes, a crest of soft horns
  S.matte.push(paint(place(G.cap(0.05, 0.06), [0, 1.53, 0]), C.scale));
  S.matte.push(paint(place(G.sphere(0.13, 18, 12), [0, 1.68, 0.01], [0, 0, 0], [0.92, 1.0, 1.02]), C.scale));
  S.matte.push(paint(place(G.cone(0.07, 0.14, 8), [0, 1.64, 0.15], [Math.PI / 2, 0, 0], [1, 1, 0.7]), C.belly)); // the snout
  for (const sx of [-1, 1]) {
    S.light.push(paint(place(G.sphere(0.02, 8, 6), [sx * 0.05, 1.71, 0.12], [0, 0, 0], [1.3, 0.8, 0.6]), 0xffd040));
    S.metal.push(paint(place(G.cone(0.025, 0.16, 5), [sx * 0.07, 1.82, -0.04], [-0.7, 0, sx * 0.35]), C.horn));
    S.metal.push(paint(place(G.cone(0.02, 0.12, 5), [sx * 0.11, 1.76, -0.08], [-0.9, 0, sx * 0.6]), C.horn));
  }
  S.metal.push(paint(place(G.cone(0.03, 0.2, 5), [0, 1.84, -0.06], [-0.6, 0, 0]), C.horn)); // the crest's middle horn
  kit(body, M, S);
  // the tail, in segments behind her (it sways as she runs)
  const tail = limb(body, 0, 0.95, -0.12);
  const tailSegs = [];
  for (let i = 0; i < 5; i++) {
    const seg = limb(tail, 0, -0.04 * i, -0.1 - i * 0.11);
    kit(seg, M, { matte: [paint(place(G.sphere(0.075 - i * 0.011, 10, 8), [0, 0, 0]), i % 2 ? C.scale2 : C.scale)] });
    tailSegs.push(seg);
  }
  // legs and clawed feet
  const legL = limb(body, -0.08, 0.92, 0), legR = limb(body, 0.08, 0.92, 0);
  for (const L of [legL, legR]) kit(L, M, { matte: [paint(place(G.cap(0.065, 0.36), [0, -0.24, 0]), C.scale), paint(place(G.cyl(0.062, 0.05, 0.38, 12), [0, -0.66, 0]), C.scale2)], metal: [paint(place(G.box(0.1, 0.06, 0.2), [0, -0.86, 0.05]), C.claw)] });
  // arms; in her left hand the ember of the old warmth
  const armL = limb(body, -0.24, 1.4, 0), armR = limb(body, 0.24, 1.4, 0);
  for (const A of [armL, armR]) kit(A, M, { matte: [paint(place(G.cap(0.055, 0.24), [0, -0.18, 0]), C.scale), paint(place(G.cap(0.05, 0.16), [0, -0.42, 0]), C.scale2)], metal: [paint(place(G.torus(0.06, 0.016, 4, 14), [0, -0.3, 0], [Math.PI / 2, 0, 0]), C.wrap)] });
  const emberMat = new THREE.MeshBasicMaterial({ color: glow(0xffc070, 2.4) });
  const ember = new THREE.Mesh(G.oct(0.07), emberMat);
  ember.position.set(0, -0.6, 0.04);
  armL.add(ember);
  const emberGlowMat = new THREE.MeshBasicMaterial({ color: glow(P.gglow ?? 0xffd8a0, 1.4), transparent: true, opacity: 0.3, blending: THREE.AdditiveBlending, depthWrite: false });
  const emberGlow = new THREE.Mesh(G.sphere(0.14, 12, 8), emberGlowMat);
  emberGlow.position.copy(ember.position);
  armL.add(emberGlow);
  // embers drifting round her
  const motes = [];
  const moteMat = new THREE.MeshBasicMaterial({ color: glow(glowCol, 2.2) });
  for (let i = 0; i < 3; i++) {
    const d = new THREE.Mesh(G.oct(0.035), moteMat);
    body.add(d);
    motes.push(d);
  }
  const crystal = new THREE.Mesh(place(G.oct(0.11), [0, 0, 0], [0, 0, 0], [1, 1.6, 1]), new THREE.MeshBasicMaterial({ color: glow(glowCol, 2.6) }));
  group.add(crystal);
  const ring = footRing(glowCol);
  group.add(ring);
  // (animateHero turns a hero's halo round z: hers is an empty mount)
  const halo = limb(body, 0, 1.7, 0);
  const anim = (t, run, dt, dead) => {
    if (dead) return;
    tail.rotation.y = Math.sin(t * (run > 0.1 ? 7 : 2)) * (0.15 + run * 0.25);
    tailSegs.forEach((s, i) => (s.rotation.y = Math.sin(t * 3 - i * 0.6) * 0.12));
    ember.rotation.y = t * 2;
    emberGlowMat.opacity = 0.26 + Math.sin(t * 3.4) * 0.08;
    motes.forEach((d, i) => {
      const u = (t * 0.5 + i / 3) % 1, a = t * 1.3 + i * 2.1;
      d.position.set(Math.cos(a) * 0.45, 0.9 + u * 1.1, Math.sin(a) * 0.45);
      d.scale.setScalar(1 - u * 0.6);
    });
  };
  return { group, phase: 0, fall: 0, parts: { body, legL, legR, armL, armR, crystal, halo, ring, tail, anim, ...costumeExtra(cos, body, glowCol) } };
}

// Neyla, the Last Healer of Arcturus: the one healer of the temples the fever never touched. A white robe deepening to
// teal at the hem with a gold seam, a gold-ringed teal brooch, copper hair to the shoulders, a circlet with Arcturus's
// orange star, a small glass lantern of the healing light in her left hand; three motes of the light circle her
export function makeNeyla(cos = null) {
  const P = (cos && cos.pal) || {};
  const glowCol = P.glow ?? 0x8affd8;
  const C = { robe: P.suit ?? 0xfff8f0, teal: P.suit2 ?? 0x1e9a8c, gold: P.gold ?? 0xe8b860, hair: P.hair ?? 0xb8542a, skin: 0xead2c0, boot: P.boot ?? 0x5a3a2a };
  const M = legendMats(glowCol, P.gglow ?? 0xffc890);
  M.metal = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.3, metalness: 0.5, emissive: P.emis ?? 0x2a2010 });
  M.matte.emissive = new THREE.Color(P.memis ?? 0x14201e);
  const group = new THREE.Group(), body = new THREE.Group();
  group.add(body);
  const S = { metal: [], matte: [], light: [] };
  // the robe's body: teal at the waist rising into white at the breast, a gold belt, the brooch
  S.matte.push(paint(place(G.cap(0.14, 0.14, 4, 12), [0, 0.98, 0], [0, 0, 0], [1, 1, 0.82]), C.teal));
  S.matte.push(paint(place(G.cap(0.16, 0.26, 6, 16), [0, 1.24, 0], [0, 0, 0], [1, 1, 0.76]), C.teal, C.robe, 1.0, 1.4));
  S.metal.push(paint(place(G.torus(0.16, 0.02, 6, 28), [0, 1.05, 0], [Math.PI / 2, 0, 0], [1, 1, 0.82]), C.gold));
  S.metal.push(paint(place(G.torus(0.034, 0.009, 6, 16), [0, 1.3, 0.125]), C.gold));
  S.light.push(paint(place(G.sphere(0.024, 8, 6), [0, 1.3, 0.128]), glowCol));
  // neck, head, eyes; copper hair to the shoulders; the circlet with Arcturus's star
  S.matte.push(paint(place(G.cap(0.05, 0.06), [0, 1.53, 0]), C.skin));
  S.matte.push(paint(place(G.sphere(0.13, 18, 12), [0, 1.68, 0.01], [0, 0, 0], [0.9, 1.05, 1]), C.skin));
  for (const sx of [-1, 1]) S.light.push(paint(place(G.sphere(0.018, 8, 6), [sx * 0.047, 1.7, 0.135], [0, 0, 0], [1.4, 0.75, 0.6]), glowCol));
  S.matte.push(paint(place(new THREE.SphereGeometry(0.148, 18, 12, 0, TAU, 0, Math.PI * 0.6), [0, 1.7, -0.02], [-0.2, 0, 0], [1.05, 1.08, 1.08]), C.hair));
  S.matte.push(paint(place(G.box(0.27, 0.3, 0.07), [0, 1.52, -0.12], [0.12, 0, 0]), C.hair));
  S.metal.push(paint(place(G.torus(0.135, 0.012, 6, 24), [0, 1.76, 0], [Math.PI / 2 - 0.15, 0, 0]), C.gold));
  S.light.push(paint(place(G.oct(0.035), [0, 1.8, 0.13]), 0xffa860));
  kit(body, M, S);
  // the robe falls nearly to the ground: white at the waist, teal at the hem, a seam of the healing light round it
  const robe = limb(body, 0, 1.0, 0);
  {
    const K = { matte: [], light: [] };
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU, g = new THREE.PlaneGeometry(0.17, 0.74, 1, 5);
      g.translate(0, -0.37, 0);
      const p = g.attributes.position;
      for (let j = 0; j < p.count; j++) {
        const k = -p.getY(j) / 0.74;
        p.setX(j, p.getX(j) * (1 + k * 0.5));
        p.setZ(j, 0.15 + 0.17 * k * k);
      }
      g.computeVertexNormals();
      g.rotateY(a);
      K.matte.push(paint(g, C.teal, C.robe, -0.7, -0.1));
      K.light.push(paint(place(G.box(0.18, 0.014, 0.014), [Math.sin(a) * 0.33, -0.71, Math.cos(a) * 0.33], [0, a, 0]), glowCol));
    }
    kit(robe, M, K);
  }
  const legL = limb(body, -0.08, 0.92, 0), legR = limb(body, 0.08, 0.92, 0);
  for (const L of [legL, legR]) kit(L, M, { matte: [paint(place(G.cap(0.055, 0.36), [0, -0.24, 0]), C.teal), paint(place(G.cyl(0.058, 0.05, 0.38, 12), [0, -0.66, 0]), C.boot), paint(place(G.box(0.09, 0.07, 0.19), [0, -0.86, 0.04]), C.boot)] });
  // arms in wide white sleeves with gold cuffs; the lantern in her left hand
  const armL = limb(body, -0.24, 1.4, 0), armR = limb(body, 0.24, 1.4, 0);
  for (const A of [armL, armR]) {
    kit(A, M, {
      matte: [paint(place(G.cap(0.055, 0.24), [0, -0.18, 0]), C.robe), paint(place(G.cyl(0.08, 0.055, 0.2, 12), [0, -0.42, 0]), C.robe), paint(place(G.sphere(0.042, 10, 8), [0, -0.58, 0]), C.skin)],
      metal: [paint(place(G.torus(0.062, 0.015, 4, 16), [0, -0.51, 0], [Math.PI / 2, 0, 0]), C.gold)],
    });
  }
  const lantern = limb(armL, 0, -0.62, 0.08);
  {
    const K = { metal: [], light: [] };
    K.metal.push(paint(place(G.torus(0.06, 0.008, 4, 16), [0, 0.06, 0], [Math.PI / 2, 0, 0]), C.gold), paint(place(G.torus(0.06, 0.008, 4, 16), [0, -0.06, 0], [Math.PI / 2, 0, 0]), C.gold));
    for (let i = 0; i < 4; i++) K.metal.push(paint(place(G.box(0.008, 0.12, 0.008), [Math.cos((i / 4) * TAU) * 0.058, 0, Math.sin((i / 4) * TAU) * 0.058]), C.gold));
    K.light.push(paint(place(G.sphere(0.045, 10, 8), [0, 0, 0]), glowCol));
    kit(lantern, M, K);
  }
  // three motes of the healing light circling her
  const motes = [];
  const moteMat = new THREE.MeshBasicMaterial({ color: glow(glowCol, 2.2) });
  for (let i = 0; i < 3; i++) {
    const d = new THREE.Mesh(place(G.sphere(0.035, 10, 8)), moteMat);
    body.add(d);
    motes.push(d);
  }
  const crystal = new THREE.Mesh(place(G.oct(0.11), [0, 0, 0], [0, 0, 0], [1, 1.6, 1]), new THREE.MeshBasicMaterial({ color: glow(glowCol, 2.6) }));
  group.add(crystal);
  const ring = footRing(glowCol);
  group.add(ring);
  const halo = limb(body, 0, 1.7, 0);
  const anim = (t, run, dt, dead) => {
    if (dead) return;
    legL.rotation.x *= 0.8;
    legR.rotation.x *= 0.8;
    robe.rotation.x = run * 0.2 + Math.sin(t * 2.2) * 0.02;
    lantern.rotation.z = Math.sin(t * 1.9) * 0.12;
    motes.forEach((d, i) => {
      const a = t * 1.2 + (i / 3) * TAU;
      d.position.set(Math.cos(a) * 0.48, 1.25 + Math.sin(t * 2.2 + i) * 0.16, Math.sin(a) * 0.48);
    });
  };
  return { group, phase: 0, fall: 0, parts: { body, legL, legR, armL, armR, crystal, halo, ring, coat: robe, lantern, anim, ...costumeExtra(cos, body, glowCol) } };
}

// Torin, the Flame-Tender of Antares: the last keeper of the ark furnaces. A deep teal furnace coat to the knee with
// copper trim and a leather apron over it (teal, not ember: on Antares's red ash an ember-coloured hero would vanish),
// dark hair and a short beard under a copper band, heavy gloves, and an iron tender's staff with a brazier at its head,
// the ember in it never out; three sparks circle him
export function makeTorin(cos = null) {
  const P = (cos && cos.pal) || {};
  const glowCol = P.glow ?? 0xffa040;
  const C = { coat: P.suit ?? 0x1e5a72, coat2: P.suit2 ?? 0x123a4c, copper: P.gold ?? 0xd08a4a, apron: P.armor ?? 0x6a4228, hair: P.hair ?? 0x2a1c16, skin: 0xd8b49a, boot: P.boot ?? 0x2a2420, iron: 0x4a4a52, trousers: 0x34343c };
  const M = legendMats(glowCol, P.gglow ?? 0xffd0a0);
  M.metal = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.35, metalness: 0.55, emissive: P.emis ?? 0x2a1a0a });
  M.matte.emissive = new THREE.Color(P.memis ?? 0x0e1a20);
  const group = new THREE.Group(), body = new THREE.Group();
  group.add(body);
  const S = { metal: [], matte: [], light: [] };
  // the coat's body, broad in the chest; the leather apron down its front; a copper belt and buckle
  S.matte.push(paint(place(G.cap(0.15, 0.14, 4, 12), [0, 0.98, 0], [0, 0, 0], [1, 1, 0.82]), C.coat2));
  S.matte.push(paint(place(G.cap(0.18, 0.26, 6, 16), [0, 1.24, 0], [0, 0, 0], [1.05, 1, 0.78]), C.coat2, C.coat, 1.0, 1.4));
  S.matte.push(paint(place(G.box(0.2, 0.42, 0.03), [0, 1.08, 0.135]), C.apron));
  S.metal.push(paint(place(G.torus(0.17, 0.022, 6, 28), [0, 1.04, 0], [Math.PI / 2, 0, 0], [1, 1, 0.82]), C.copper));
  S.metal.push(paint(place(G.box(0.06, 0.05, 0.02), [0, 1.04, 0.15]), C.copper));
  for (const sx of [-1, 1]) S.metal.push(paint(place(G.box(0.02, 0.36, 0.02), [sx * 0.11, 1.28, 0.13], [0, 0, sx * 0.12]), C.copper)); // the coat's copper edges
  // neck, head, eyes; short dark hair and a short beard; the copper band
  S.matte.push(paint(place(G.cap(0.055, 0.06), [0, 1.53, 0]), C.skin));
  S.matte.push(paint(place(G.sphere(0.13, 18, 12), [0, 1.68, 0.01], [0, 0, 0], [0.92, 1.04, 1]), C.skin));
  for (const sx of [-1, 1]) S.light.push(paint(place(G.sphere(0.018, 8, 6), [sx * 0.047, 1.7, 0.135], [0, 0, 0], [1.4, 0.75, 0.6]), glowCol));
  S.matte.push(paint(place(new THREE.SphereGeometry(0.142, 18, 12, 0, TAU, 0, Math.PI * 0.48), [0, 1.71, -0.01], [-0.25, 0, 0], [1.02, 1.04, 1.06]), C.hair));
  S.matte.push(paint(place(G.box(0.15, 0.07, 0.07), [0, 1.59, 0.1]), C.hair));
  S.metal.push(paint(place(G.torus(0.134, 0.013, 6, 24), [0, 1.75, 0], [Math.PI / 2 - 0.12, 0, 0]), C.copper));
  S.light.push(paint(place(G.oct(0.03), [0, 1.78, 0.13]), 0xff4a2a));
  kit(body, M, S);
  // the coat's tails: open at the front over his trousers, falling behind and at the sides to the knee, a copper hem
  const coat = limb(body, 0, 1.0, 0);
  {
    const K = { matte: [], metal: [] };
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * TAU;
      if (Math.cos(a) > 0.2) continue; // (no front panels: tails, not a skirt)
      const g = new THREE.PlaneGeometry(0.19, 0.44, 1, 4);
      g.translate(0, -0.22, 0);
      const p = g.attributes.position;
      for (let j = 0; j < p.count; j++) {
        const k = -p.getY(j) / 0.44;
        p.setX(j, p.getX(j) * (1 + k * 0.35));
        p.setZ(j, 0.16 + 0.1 * k * k);
      }
      g.computeVertexNormals();
      g.rotateY(a);
      K.matte.push(paint(g, C.coat2, C.coat, -0.45, -0.1));
      K.metal.push(paint(place(G.box(0.2, 0.016, 0.016), [Math.sin(a) * 0.255, -0.43, Math.cos(a) * 0.255], [0, a, 0]), C.copper));
    }
    kit(coat, M, K);
  }
  const legL = limb(body, -0.085, 0.92, 0), legR = limb(body, 0.085, 0.92, 0);
  for (const Lg of [legL, legR]) kit(Lg, M, { matte: [paint(place(G.cap(0.064, 0.36), [0, -0.24, 0]), C.trousers), paint(place(G.cyl(0.064, 0.056, 0.38, 12), [0, -0.66, 0]), C.boot), paint(place(G.box(0.1, 0.08, 0.2), [0, -0.86, 0.04]), C.boot)] });
  // arms in teal sleeves, copper at the cuff, heavy leather gloves; the staff in his right hand
  const armL = limb(body, -0.26, 1.4, 0), armR = limb(body, 0.26, 1.4, 0);
  for (const A of [armL, armR]) {
    kit(A, M, {
      matte: [paint(place(G.cap(0.06, 0.24), [0, -0.18, 0]), C.coat), paint(place(G.cyl(0.066, 0.058, 0.2, 12), [0, -0.42, 0]), C.coat), paint(place(G.sphere(0.05, 10, 8), [0, -0.58, 0]), C.apron)],
      metal: [paint(place(G.torus(0.064, 0.015, 4, 16), [0, -0.52, 0], [Math.PI / 2, 0, 0]), C.copper)],
    });
  }
  const staff = limb(armR, 0, -0.6, 0.06);
  {
    const K = { metal: [], light: [] };
    K.metal.push(paint(place(G.cyl(0.018, 0.022, 1.7, 8), [0, 0.35, 0]), C.iron));
    // the brazier at its head: two copper rings and four bars round the ember
    K.metal.push(paint(place(G.torus(0.07, 0.01, 4, 16), [0, 1.14, 0], [Math.PI / 2, 0, 0]), C.copper), paint(place(G.torus(0.05, 0.01, 4, 16), [0, 1.3, 0], [Math.PI / 2, 0, 0]), C.copper));
    for (let i = 0; i < 4; i++) K.metal.push(paint(place(G.box(0.01, 0.18, 0.01), [Math.cos((i / 4) * TAU) * 0.062, 1.22, Math.sin((i / 4) * TAU) * 0.062]), C.iron));
    K.light.push(paint(place(G.oct(0.05), [0, 1.22, 0]), glowCol));
    kit(staff, M, K);
  }
  // three sparks of his fire circling him
  const motes = [];
  const moteMat = new THREE.MeshBasicMaterial({ color: glow(glowCol, 2.2) });
  for (let i = 0; i < 3; i++) {
    const d = new THREE.Mesh(place(G.oct(0.03)), moteMat);
    body.add(d);
    motes.push(d);
  }
  const crystal = new THREE.Mesh(place(G.oct(0.11), [0, 0, 0], [0, 0, 0], [1, 1.6, 1]), new THREE.MeshBasicMaterial({ color: glow(glowCol, 2.6) }));
  group.add(crystal);
  const ring = footRing(glowCol);
  group.add(ring);
  const halo = limb(body, 0, 1.7, 0);
  const anim = (t, run, dt, dead) => {
    if (dead) return;
    coat.rotation.x = run * 0.16 + Math.sin(t * 2.2) * 0.015;
    staff.rotation.z = Math.sin(t * 1.7) * 0.06;
    motes.forEach((d, i) => {
      const a = t * 1.6 + (i / 3) * TAU;
      d.position.set(Math.cos(a) * 0.46, 1.1 + Math.sin(t * 3 + i) * 0.22, Math.sin(a) * 0.46);
      d.rotation.y = t * 3;
    });
  };
  return { group, phase: 0, fall: 0, parts: { body, legL, legR, armL, armR, crystal, halo, ring, coat, lantern: staff, anim, ...costumeExtra(cos, body, glowCol) } };
}

// Ilen, the Harper of Vega: the last harper who still remembers every string. Robes of pale lilac to the
// ground with a gold hem, long silver hair, a circlet with Vega's blue star, and a small golden harp on her
// left arm; three notes of song circle her
export function makeIlen(cos = null) {
  const P = (cos && cos.pal) || {};
  const glowCol = P.glow ?? 0xffd8a0;
  const C = { robe: P.suit ?? 0xfff2dc, robe2: P.suit2 ?? 0x5a3aa0, gold: P.gold ?? 0xe8b860, sash: P.armor ?? 0xe8b860, hair: P.hair ?? 0xeef0f8, skin: 0xe8d0c0, boot: P.boot ?? 0x3a2a5a };
  const M = legendMats(glowCol, P.gglow ?? 0xdce8ff);
  M.metal = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.3, metalness: 0.5, emissive: P.emis ?? 0x2a2010 });
  M.matte.emissive = new THREE.Color(P.memis ?? 0x1e1a2a);
  const group = new THREE.Group(), body = new THREE.Group();
  group.add(body);
  const S = { metal: [], matte: [], light: [] };
  // the robe's body: lilac at the breast, deeper violet at the waist, a sash of violet across it
  S.matte.push(paint(place(G.cap(0.14, 0.14, 4, 12), [0, 0.98, 0], [0, 0, 0], [1, 1, 0.82]), C.robe2));
  S.matte.push(paint(place(G.cap(0.16, 0.26, 6, 16), [0, 1.24, 0], [0, 0, 0], [1, 1, 0.76]), C.robe2, C.robe, 1.0, 1.4));
  S.metal.push(paint(place(G.box(0.06, 0.5, 0.02), [0, 1.22, 0.12], [0, 0, 0.55]), C.sash));
  S.metal.push(paint(place(G.torus(0.16, 0.02, 6, 28), [0, 1.05, 0], [Math.PI / 2, 0, 0], [1, 1, 0.82]), C.gold));
  // neck, head, eyes; long silver hair; the circlet with Vega's star
  S.matte.push(paint(place(G.cap(0.05, 0.06), [0, 1.53, 0]), C.skin));
  S.matte.push(paint(place(G.sphere(0.13, 18, 12), [0, 1.68, 0.01], [0, 0, 0], [0.9, 1.05, 1]), C.skin));
  for (const sx of [-1, 1]) S.light.push(paint(place(G.sphere(0.018, 8, 6), [sx * 0.047, 1.7, 0.135], [0, 0, 0], [1.4, 0.75, 0.6]), 0x9fc4ff));
  S.matte.push(paint(place(new THREE.SphereGeometry(0.145, 18, 12, 0, TAU, 0, Math.PI * 0.55), [0, 1.71, -0.02], [-0.25, 0, 0], [1.02, 1.05, 1.05]), C.hair));
  S.matte.push(paint(place(G.box(0.26, 0.7, 0.06), [0, 1.32, -0.13], [0.1, 0, 0]), C.hair));
  S.metal.push(paint(place(G.torus(0.135, 0.012, 6, 24), [0, 1.76, 0], [Math.PI / 2 - 0.15, 0, 0]), C.gold));
  S.light.push(paint(place(G.oct(0.035), [0, 1.8, 0.13]), 0xdce8ff));
  kit(body, M, S);
  // the robe falls to the ground, wide at the hem: lilac at the waist, violet at the hem, a gold seam round it
  const robe = limb(body, 0, 1.0, 0);
  {
    const K = { matte: [], light: [] };
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU, g = new THREE.PlaneGeometry(0.17, 0.78, 1, 5);
      g.translate(0, -0.39, 0);
      const p = g.attributes.position;
      for (let j = 0; j < p.count; j++) {
        const k = -p.getY(j) / 0.78;
        p.setX(j, p.getX(j) * (1 + k * 0.55));
        p.setZ(j, 0.15 + 0.19 * k * k);
      }
      g.computeVertexNormals();
      g.rotateY(a);
      K.matte.push(paint(g, C.robe2, C.robe, -0.72, -0.12));
      K.light.push(paint(place(G.box(0.18, 0.014, 0.014), [Math.sin(a) * 0.35, -0.75, Math.cos(a) * 0.35], [0, a, 0]), 0xffe0a0));
    }
    kit(robe, M, K);
  }
  const legL = limb(body, -0.08, 0.92, 0), legR = limb(body, 0.08, 0.92, 0);
  for (const L of [legL, legR]) kit(L, M, { matte: [paint(place(G.cap(0.055, 0.36), [0, -0.24, 0]), C.robe2), paint(place(G.cyl(0.058, 0.05, 0.38, 12), [0, -0.66, 0]), C.boot), paint(place(G.box(0.09, 0.07, 0.19), [0, -0.86, 0.04]), C.boot)] });
  // arms in wide lilac sleeves with gold cuffs; the small harp on her left arm
  const armL = limb(body, -0.24, 1.4, 0), armR = limb(body, 0.24, 1.4, 0);
  for (const A of [armL, armR]) {
    kit(A, M, {
      matte: [paint(place(G.cap(0.055, 0.24), [0, -0.18, 0]), C.robe), paint(place(G.cyl(0.08, 0.055, 0.2, 12), [0, -0.42, 0]), C.robe), paint(place(G.sphere(0.042, 10, 8), [0, -0.58, 0]), C.skin)],
      metal: [paint(place(G.torus(0.062, 0.015, 4, 16), [0, -0.51, 0], [Math.PI / 2, 0, 0]), C.gold)],
    });
  }
  const harp = limb(armL, 0, -0.5, 0.12);
  {
    const K = { metal: [], light: [] };
    for (const s of [-1, 1]) K.metal.push(paint(place(new THREE.TorusGeometry(0.13, 0.016, 6, 16, Math.PI * 0.7), [s * 0.04, 0.1, 0], [0, 0, s > 0 ? -0.2 : Math.PI + 0.2]), C.gold));
    K.metal.push(paint(place(G.box(0.26, 0.022, 0.022), [0, 0.22, 0]), C.gold));
    for (let i = 0; i < 4; i++) K.light.push(paint(place(G.box(0.006, 0.18, 0.006), [-0.06 + i * 0.04, 0.12, 0]), 0xfff0d0));
    kit(harp, M, K);
  }
  // three notes of song circling her
  const notes = [];
  const noteMat = new THREE.MeshBasicMaterial({ color: glow(glowCol, 2.2) });
  for (let i = 0; i < 3; i++) {
    const d = new THREE.Mesh(place(G.sphere(0.04, 10, 8), [0, 0, 0], [0, 0, 0], [1, 1.4, 1]), noteMat);
    body.add(d);
    notes.push(d);
  }
  const crystal = new THREE.Mesh(place(G.oct(0.11), [0, 0, 0], [0, 0, 0], [1, 1.6, 1]), new THREE.MeshBasicMaterial({ color: glow(glowCol, 2.6) }));
  group.add(crystal);
  const ring = footRing(glowCol);
  group.add(ring);
  // (animateHero turns a hero's halo round z: hers is an empty mount)
  const halo = limb(body, 0, 1.7, 0);
  const anim = (t, run, dt, dead) => {
    if (dead) return;
    legL.rotation.x *= 0.8;
    legR.rotation.x *= 0.8;
    robe.rotation.x = run * 0.2 + Math.sin(t * 2.2) * 0.02;
    harp.rotation.z = Math.sin(t * 1.7) * 0.08;
    notes.forEach((d, i) => {
      const a = t * 1.4 + (i / 3) * TAU;
      d.position.set(Math.cos(a) * 0.5, 1.3 + Math.sin(t * 2.6 + i) * 0.14, Math.sin(a) * 0.5);
    });
  };
  return { group, phase: 0, fall: 0, parts: { body, legL, legR, armL, armR, crystal, halo, ring, coat: robe, harp, anim, ...costumeExtra(cos, body, glowCol) } };
}

// ---------------------------------------------------------------------------
// The heroes remade in Sealwatch (2026-12-05), brought over by tools/port-sw.mjs: sculpted, with faces, one-mesh hair,
// and bones (knees, elbows, capes, coats and hair bend). Their rigs keep the classic parts (body, legs, arms, crystal,
// halo, ring, cape, wings...), so animateHero moves them as before. A costume recolours one as it is built (skinpal.js)
// and adds its cinematic piece (a hero's own wings of light step aside for a costume's wings).
// The classic models stay: another player's hero on a phone (makeRoomHero), the Pleiades' False Light (makeLyra).
// A remade hero is slow to build (about half a second on an iPhone; a classic one, a few ms), so each look (each hero,
// no costume or each costume) is built once and the game is handed copies (a copy: about a millisecond). What copies
// share with the kept one, their shapes and surfaces, is never thrown away with a battle (util.js KEEP).
// The saved hero's look is built at boot, behind the loading screen (prepareHero), and on the map any other hero or
// costume the player picks is built in small steps, a few ms a frame (heroPrepSteps), so no battle waits for it.
const SW_HEROES = { lyra: sw_lyra, sera: sw_sera, kael: sw_kael, vesper: sw_vesper, tarn: sw_tarn, rigel: sw_rigel, vael: sw_vael, selen: sw_selen, tethys: sw_tethys, aurel: sw_aurel, merope: sw_merope, nereus: sw_nereus, oru: sw_oru, ysra: sw_ysra, ilen: sw_ilen, neyla: sw_neyla, torin: sw_torin };
const SW_STEPS = { lyra: sw_lyraSteps, sera: sw_seraSteps, kael: sw_kaelSteps, vesper: sw_vesperSteps, tarn: sw_tarnSteps, rigel: sw_rigelSteps, vael: sw_vaelSteps, selen: sw_selenSteps, tethys: sw_tethysSteps, aurel: sw_aurelSteps, merope: sw_meropeSteps, nereus: sw_nereusSteps, oru: sw_oruSteps, ysra: sw_ysraSteps, ilen: sw_ilenSteps, neyla: sw_neylaSteps, torin: sw_torinSteps };
const CLASSIC = { lyra: makeLyra, oru: makeOru, sera: makeSera, kael: makeKael, vesper: makeVesper, tarn: makeTarn, rigel: makeRigel, vael: makeVael, selen: makeSelen, tethys: makeTethys, merope: makeMerope, nereus: makeNereus, ysra: makeYsra, ilen: makeIlen, aurel: makeAurel, neyla: makeNeyla, torin: makeTorin };
const _looks = new Map();
const lookKey = (id, cos) => id + '|' + (cos ? JSON.stringify([cos.pal || null, cos.extra || null]) : '');
// a built look finished: the costume's piece, and its shapes and surfaces kept from battle to battle
function keepLook(id, cos, H) {
  const p = H.parts;
  if (cos && cos.extra === 'wings' && p.wings) for (const w of p.wings) w.visible = false;
  const col = cos && cos.pal ? cos.pal.glow ?? cos.pal.gglow : null;
  Object.assign(p, costumeExtra(cos, p.body, col ?? (cos && cos.color ? new THREE.Color(cos.color).getHex() : 0x6fe7ff)));
  H.group.traverse((o) => {
    if (o.geometry) KEEP.add(o.geometry);
    for (const m of [].concat(o.material || [])) { KEEP.add(m); selfLit(m); }
  });
  // where its ankles sit when it stands (its own way of standing: Sera glides a little above the floor)
  if (p.bones && p.bones.footL && p.bones.footR) {
    animateHero(H, 0, 0, 0, false, false);
    H.ankle0 = ankleY(H);
    H.phase = 0;
  }
  // its pose as built: every copy starts from it. (The kept look takes each copy's pose while it moves, so without
  // this a copy began in the last pose of another: a hero grown in an ultimate, fallen, or turned)
  H.rest = [];
  H.group.traverse((o) => H.rest.push([o, o.position.clone(), o.rotation.clone(), o.scale.clone(), o.visible]));
  _looks.set(lookKey(id, cos), H);
  return H;
}
// A soft light of its own on a remade hero's surfaces, in their own colours. Made for Sealwatch's brighter maps and its
// rim light, they read dark and matte in Domeworlds' battles, where the classic heroes glow (Aurel came out grey in his
// clip); a hero must stand out from its world. The shaded side keeps SELF_LIT of its colour
const SELF_LIT = 0.42;
function selfLit(m) {
  if (!m.isMeshStandardMaterial || !m.vertexColors || m.userData.selfLit) return;
  m.userData.selfLit = true;
  m.onBeforeCompile = (sh) => {
    sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
	totalEmissiveRadiance += vColor.rgb * ${SELF_LIT.toFixed(2)};`);
  };
  m.customProgramCacheKey = () => 'selfLit' + SELF_LIT;
  m.needsUpdate = true;
}

// the lower ankle's height over the hero's feet (its group's own floor). A soft lower: where the two ankles are at the
// same height it eases from one to the other, so the body does not snap when the foot it stands on changes
const _ank = new THREE.Vector3(), SOFT = 0.04;
function ankleY(H) {
  const B = H.parts.bones;
  H.group.updateMatrixWorld(true);
  const y0 = H.group.position.y, a = B.footL.getWorldPosition(_ank).y, b = B.footR.getWorldPosition(_ank).y;
  const lo = Math.min(a, b) - SOFT * Math.log(1 + Math.exp(-Math.abs(a - b) / SOFT));
  return (lo - y0) / (H.group.scale.y || 1); // (in its own size: the Shadow is 1.55 times bigger)
}
// how quickly the body follows the foot down (seconds): it eases, so a run does not jump
const GROUND_T = 0.09;
// One build of a hero at a time. A hero's builder keeps its colour table and its list of pieces in its own module while
// it builds, so two builds of one hero that ran in turns (the map building the hero picked, while the hero card built
// one of its costumes) mixed their colours and parts, and the wrong look was kept for the session. A build at once
// (lookOnce) never waits: a step build it interrupts starts again. A step build waits while another of the same hero
// is moving (one left unfinished, its caller gone, is taken over after a moment)
const _owner = new Map(), _epoch = new Map();
function claimBuild(id, tok) {
  _owner.set(id, { tok, at: performance.now() });
  const e = (_epoch.get(id) || 0) + 1;
  _epoch.set(id, e);
  return e;
}
function lookOnce(id, cos) {
  const H = _looks.get(lookKey(id, cos));
  if (H) return H;
  const tok = {};
  claimBuild(id, tok);
  try {
    return keepLook(id, cos, SW_HEROES[id](cos));
  } finally {
    if (_owner.get(id)?.tok === tok) _owner.delete(id);
  }
}
// is this look ready to hand out (a hero with no remade body always is)
export function lookBuilt(id, cos = null) {
  return !SW_HEROES[id] || _looks.has(lookKey(id, cos));
}
// a copy of a kept look. Its own movement (the hero's anim: knees, coat tails, hair) was written for the kept one's
// bones, so a copy lends the kept one its pose, lets it move, and takes the result back, every frame (any number of
// copies of one look can move this way, one after another)
function copyLook(S) {
  if (S.rest) for (const [o, p, r, sc, v] of S.rest) { o.position.copy(p); o.rotation.copy(r); o.scale.copy(sc); o.visible = v; }
  S.phase = 0; S.fall = 0; S.cheer = 0;
  const { out, map } = cloneMapped(S.group);
  const to = (v) => (v && v.isObject3D ? map.get(v) || v : Array.isArray(v) ? v.map(to) : v instanceof Map ? new Map([...v].map(([a, b]) => [to(a), to(b)])) : v && v.constructor === Object ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, to(x)])) : v);
  const parts = {};
  for (const k in S.parts) if (k !== 'anim') parts[k] = to(S.parts[k]);
  const H = { group: out, phase: 0, fall: 0, parts };
  // its own glowing surfaces (the ring, the lines of light, a costume's wings or crown): a battle fades the ring at a
  // fall and tints it, and brightens the glow in the hero's colour as the sigil grows (mission.js setSigilStage), which
  // must not carry over to the next copy, nor to other heroes' copies sharing a surface
  const own = new Map();
  out.traverse((o) => {
    if (!o.isMesh || !o.material || !o.material.isMeshBasicMaterial) return;
    if (!own.has(o.material)) own.set(o.material, o.material.clone());
    o.material = own.get(o.material);
  });
  const f = S.parts.anim;
  if (f) {
    const pairs = [...map];
    parts.anim = (t, run, dt, dead) => {
      // (angles, not quaternions: a quaternion turned back into angles can come back as another set, the same turn,
      // and the battle sets only the facing (rotation.y) each frame: a hero facing left or up was flipped on the other
      // two axes and shook between two turns every frame, seen on an iPhone)
      for (const [a, b] of pairs) { a.position.copy(b.position); a.rotation.copy(b.rotation); a.scale.copy(b.scale); a.visible = b.visible; }
      S.phase = H.phase; S.fall = H.fall; S.cheer = H.cheer;
      f(t, run, dt, dead);
      // on the floor: a leg swung from the hip and a knee bent lift the foot, and nothing lowered the body, so a
      // running hero floated (Lyra up to 20 cm). The body comes down until the lower foot is where it stands
      // (not while falling, or in the hop of a victory)
      // (eased: snapping to the lower foot every frame made a running hero hop, 4.5 times jerkier than a classic one)
      if (S.ankle0 != null && !dead && !(H.cheer > 0)) {
        const want = ankleY(S) - S.ankle0;
        H.ground = H.ground == null ? want : H.ground + (want - H.ground) * (1 - Math.exp(-(dt || 1 / 60) / GROUND_T));
        S.parts.body.position.y -= H.ground;
      } else H.ground = null;
      for (const [a, b] of pairs) { b.position.copy(a.position); b.rotation.copy(a.rotation); b.scale.copy(a.scale); b.visible = a.visible; }
    };
  }
  return H;
}
function makeRemade(id) {
  return (cos = null) => copyLook(lookOnce(id, cos));
}
// the saved hero's look built ahead (the game's boot, behind its loading screen)
export function prepareHero(id, cos = null) {
  if (SW_HEROES[id]) lookOnce(id, cos);
}
// a look built a little at a time (main.js runs it on the map, a few ms a frame); nothing when it is built already.
// A battle drops it unfinished (a hero's colour table is shared while it builds: see port-sw.mjs)
// It yields 'wait' while another build of the same hero is under way: a caller then stops for this frame.
export function heroPrepSteps(id, cos = null) {
  const key = lookKey(id, cos);
  if (!SW_STEPS[id] || _looks.has(key)) return null;
  return (function* () {
    const tok = {};
    for (;;) {
      if (_looks.has(key)) return;
      const o = _owner.get(id);
      if (o && o.tok !== tok && performance.now() - o.at < 1500) { yield 'wait'; continue; }
      const ep = claimBuild(id, tok), g = SW_STEPS[id](cos);
      let r, lost = false;
      for (;;) {
        r = g.next();
        if (r.done) break;
        const own = _owner.get(id);
        if (_epoch.get(id) !== ep || !own || own.tok !== tok) { lost = true; break; }
        own.at = performance.now();
        yield;
        if (_epoch.get(id) !== ep) { lost = true; break; }
      }
      if (lost) continue; // (another build of this hero ran in between: start again, with clean colours)
      if (_owner.get(id)?.tok === tok) _owner.delete(id);
      if (!_looks.has(key)) keepLook(id, cos, r.value);
      return;
    }
  })();
}

// a copy of a hero, each piece's copy found by its original (map). Object3D.clone keeps a skinned mesh tied to the
// first hero's bones (the copy would be drawn where the hero is), so each copy's skin is tied to its own copied bones
function cloneMapped(group) {
  const out = group.clone(true), map = new Map(), back = new Map();
  const walk = (a, b) => { map.set(a, b); back.set(b, a); for (let i = 0; i < a.children.length; i++) walk(a.children[i], b.children[i]); };
  walk(group, out);
  out.traverse((o) => {
    if (!o.isSkinnedMesh) return;
    const src = back.get(o);
    o.bind(new THREE.Skeleton(src.skeleton.bones.map((b) => map.get(b)), src.skeleton.boneInverses), src.bindMatrix);
  });
  return { out, map };
}
// Another player's hero in a live room (or an Arena bot). A computer draws it remade. On a phone it is remade too when
// that hero's look is built already, and classic when not: a build on the phone takes 0.5 to 1.4 s, so building a
// friend's hero as the race starts froze it. The map builds friends' heroes ahead, a few ms a frame (main.js lookQueue),
// so the next race shows them remade. (Measured: a remade hero has fewer meshes than its classic one, 9 to 24 against
// 18 to 37, and its moves cost 0.04 ms a frame; only its shape is finer, about 20 thousand triangles.)
// ROOM_LOOK.classic: every friend classic (for comparing on a phone)
export const ROOM_LOOK = { classic: false };
export function makeRoomHero(id, light = false) {
  if (light && CLASSIC[id] && (ROOM_LOOK.classic || !lookBuilt(id))) return CLASSIC[id]();
  return (HERO_MODELS[id] || makeLyra)();
}

// (a dash's after-images, Merope's reflection). still: a copy that never moves its limbs (an after-image): its skin
// becomes plain meshes of the same shape, as the hero stands. Measured on an iPhone: four after-images on bones made
// each battle's load 0.7 s slower (their first drawing), plain ones cost nothing
export function cloneHero(group, still = false) {
  const out = cloneMapped(group).out;
  if (still) {
    const skins = [];
    out.traverse((o) => o.isSkinnedMesh && skins.push(o));
    for (const o of skins) {
      const m = new THREE.Mesh(o.geometry, o.material);
      m.position.copy(o.position); m.quaternion.copy(o.quaternion); m.scale.copy(o.scale);
      m.visible = o.visible; m.renderOrder = o.renderOrder;
      const p = o.parent, i = p.children.indexOf(o);
      p.children[i] = m; m.parent = p; o.parent = null;
    }
  }
  return out;
}

export const HERO_MODELS = { ...CLASSIC, ...Object.fromEntries(Object.keys(SW_HEROES).map((id) => [id, makeRemade(id)])) };

// ---------------------------------------------------------------------------
// The ascended forms a hero takes in the special stages, laid over any hero and costume: the
// Solar form inside the central sun (a crown of sun-rays behind the head, a golden aura, sparks of
// light circling), the Eclipse form inside Sol (a black sun with a burning rim behind the head, a
// violet aura, motes of night circling). The crown and aura always face the camera, so they read
// from the battle camera above.
// ---------------------------------------------------------------------------
let crownTexs = {};
function crownTexture(kind) {
  if (crownTexs[kind]) return crownTexs[kind];
  const S = 256, c = S / 2, cv = document.createElement('canvas');
  cv.width = cv.height = S;
  const x = cv.getContext('2d');
  if (kind === 'solar') {
    // long and short rays round a bright ring
    x.translate(c, c);
    for (let i = 0; i < 24; i++) {
      const long = i % 2 === 0, L = c * (long ? 0.98 : 0.7), w = c * (long ? 0.06 : 0.04);
      const g = x.createLinearGradient(0, 0, L, 0);
      g.addColorStop(0.3, 'rgba(255,255,255,0.95)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      x.fillStyle = g;
      x.beginPath();
      x.moveTo(c * 0.3, -w);
      x.lineTo(L, 0);
      x.lineTo(c * 0.3, w);
      x.fill();
      x.rotate(TAU / 24);
    }
    x.strokeStyle = 'rgba(255,255,255,0.95)';
    x.lineWidth = 6;
    x.beginPath();
    x.arc(0, 0, c * 0.32, 0, TAU);
    x.stroke();
  } else {
    // an eclipse: a black disc, its burning rim, and a violet corona round it
    const g = x.createRadialGradient(c, c, c * 0.36, c, c, c);
    g.addColorStop(0, 'rgba(255,240,255,1)');
    g.addColorStop(0.06, 'rgba(200,150,255,0.9)');
    g.addColorStop(0.35, 'rgba(120,60,220,0.35)');
    g.addColorStop(1, 'rgba(60,20,120,0)');
    x.fillStyle = g;
    x.fillRect(0, 0, S, S);
    x.fillStyle = '#000';
    x.beginPath();
    x.arc(c, c, c * 0.36, 0, TAU);
    x.fill();
  }
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  return (crownTexs[kind] = t);
}

export function ascend(H, form) {
  const solar = form === 'solar', p = H.parts;
  const g = new THREE.Group();
  p.body.add(g);
  const crown = new THREE.Sprite(new THREE.SpriteMaterial({
    map: crownTexture(solar ? 'solar' : 'eclipse'), color: solar ? glow(0xffd27a, 1.4) : 0xffffff, transparent: true, depthWrite: false,
    blending: solar ? THREE.AdditiveBlending : THREE.NormalBlending,
  }));
  crown.position.set(0, 1.95, -0.3);
  crown.scale.setScalar(solar ? 1.5 : 1.2);
  const aura = new THREE.Sprite(new THREE.SpriteMaterial({ map: softDot(), color: glow(solar ? 0xffb347 : 0x8a5cff, 0.8), transparent: true, opacity: 0.32, blending: THREE.AdditiveBlending, depthWrite: false }));
  aura.position.y = 1.1;
  aura.scale.setScalar(2.6);
  g.add(aura, crown);
  // lights circling the hero
  const orbit = new THREE.Group();
  orbit.position.y = 1.0;
  g.add(orbit);
  const orbMat = new THREE.MeshBasicMaterial({ color: solar ? glow(0xfff0c0, 2.6) : glow(0xc8a0ff, 2.2) });
  const orbs = [];
  for (let i = 0; i < 4; i++) {
    const o = new THREE.Mesh(new THREE.OctahedronGeometry(0.075, 0), orbMat);
    orbit.add(o);
    orbs.push(o);
  }
  const prev = p.anim;
  p.anim = (t, run, dt, dead) => {
    if (prev) prev(t, run, dt, dead);
    g.visible = !dead && !g.userData.off; // (off: put away when the hero changes form)
    if (!g.visible) return;
    crown.material.rotation = solar ? t * 0.25 : 0;
    crown.scale.setScalar((solar ? 1.5 : 1.2) * (1 + Math.sin(t * 2.2) * 0.05));
    aura.material.opacity = 0.28 + Math.sin(t * 3) * 0.06;
    orbit.rotation.y = t * (solar ? 1.8 : -1.4);
    orbs.forEach((o, i) => {
      const a = (i / 4) * TAU;
      o.position.set(Math.cos(a) * 0.8, Math.sin(t * 2.4 + i * 1.7) * 0.35, Math.sin(a) * 0.8);
      o.rotation.y = t * 3;
    });
  };
  p.form = { g, crown, aura, kind: form };
}

export function animateHero(H, t, move, dt, dead, blink, lean = 0) {
  const p = H.parts;
  const run = Math.min(1, move);
  H.phase += dt * (3.5 + 14.5 * run); // a quicker stride at speed: the feet keep up with the ground
  const sw = Math.sin(H.phase) * 0.75 * run;
  p.legL.rotation.x = sw;
  p.legR.rotation.x = -sw;
  p.armL.rotation.x = -sw * 0.8;
  p.armR.rotation.x = sw * 0.8;
  p.armL.rotation.z = -0.12;
  p.armR.rotation.z = 0.12;
  p.body.position.y = Math.abs(Math.cos(H.phase)) * 0.06 * run + Math.sin(t * 2) * 0.02 * (1 - run);
  p.body.rotation.x = run * 0.16;
  p.body.rotation.z = lean;
  p.crystal.position.set(Math.cos(t * 2.2) * 0.55, 1.75 + Math.sin(t * 3) * 0.1, Math.sin(t * 2.2) * 0.4);
  p.crystal.rotation.y = t * 3;
  p.halo.rotation.z = t * 1.5;
  const rs = 1 + Math.sin(t * 4) * 0.06;
  p.ring.scale.set(rs, 1, rs);
  if (p.cape) p.cape.rotation.x = 0.12 + run * 0.55 + Math.sin(t * 6) * 0.06 * (0.3 + run);
  // costume pieces: wings breathe (and sweep back when running), crowns and orbits turn
  if (p.wings) {
    const f = 0.35 + Math.sin(t * 3.2) * 0.16 - run * 0.25;
    p.wings[0].rotation.y = f;
    p.wings[1].rotation.y = -f;
  }
  if (p.crown) p.crown.rotation.y = t * 0.8;
  if (p.orbit) p.orbit.rotation.y = t * 1.7;
  // the legendary heroes move in their own way too (a glide, flowing hair, rising embers)
  if (p.anim) p.anim(t, run, dt, dead);
  // the Arena's rank look (addRankLook)
  if (p.rank) p.rank(t, run, dead);
  // victory: both arms raised high, a little hop of joy
  if (H.cheer && !dead) {
    const c = H.cheer;
    p.armL.rotation.x *= 1 - c;
    p.armR.rotation.x *= 1 - c;
    p.armL.rotation.z = -0.12 - c * 2.45;
    p.armR.rotation.z = 0.12 + c * 2.45;
    p.legL.rotation.x *= 1 - c;
    p.legR.rotation.x *= 1 - c;
    p.body.rotation.x *= 1 - c;
    p.body.position.y += Math.abs(Math.sin(t * 5)) * 0.1 * c;
  }
  if (dead) {
    H.fall = Math.min(1, H.fall + dt * 1.6);
    p.body.rotation.x = -H.fall * 1.45;
    p.body.position.y = 0.1 * H.fall;
    p.crystal.position.y = 1.75 - H.fall * 1.4;
    p.ring.material.opacity = 0.65 * (1 - H.fall);
  }
  H.group.visible = !blink || Math.floor(t * 28) % 2 === 0;
}

// ---------------------------------------------------------------------------
// Boss, spire, beacon
// ---------------------------------------------------------------------------
// Draco Warlord: a towering reptilian in machined armour (chest plate, pauldrons, horned crown,
// belt) with a war-hammer. The burning rune heart is the accent: it shows through a hole in the
// chest plate, and at half health the armour flies off and the heart blazes in the open.
const WAR = { armour: 0x55476b, trim: 0xc9a24e, bone: 0xe6dcc0, steel: 0x3a3f46, rune: 0xff4a1a };
export function makeWarlord() {
  const group = new THREE.Group();
  const inner = new THREE.Group();
  group.add(inner);
  const g = bruteGeo(true);
  const bodyMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, metalness: 0 });
  const body = new THREE.Mesh(g.body, bodyMat);
  body.scale.setScalar(2.3);
  inner.add(body);
  outline(body, 0.025);
  const gl = new THREE.Mesh(g.glow, new THREE.MeshBasicMaterial({ vertexColors: true }));
  gl.scale.setScalar(2.3);
  inner.add(gl);
  const armourMat = pbr({ vertexColors: true, roughness: 0.5, metalness: 0.2 });
  const mk = (geo, x, y, z, ink = 0.04) => {
    const m = new THREE.Mesh(geo, armourMat);
    m.position.set(x, y, z);
    inner.add(m);
    outline(m, ink);
    return m;
  };

  // the rune heart (the accent) sits behind a round hole in the chest plate
  const runeMat = new THREE.MeshBasicMaterial({ color: glow(WAR.rune, 3) });
  const heart = new THREE.Group();
  heart.position.set(0, 3.45, 0.95);
  heart.rotation.x = 0.2;
  inner.add(heart);
  heart.add(new THREE.Mesh(G.sphere(0.3, 16, 12), runeMat));
  const rune = new THREE.Mesh(G.torus(0.42, 0.06, 6, 28), runeMat);
  heart.add(rune);

  // chest plate: a beveled shield with a hole for the heart
  const sh = new THREE.Shape();
  [[-0.95, 0.75], [0.95, 0.75], [0.82, -0.35], [0, -0.85], [-0.82, -0.35]].forEach(([x, y], i) => (i ? sh.lineTo(x, y) : sh.moveTo(x, y)));
  sh.closePath();
  const hole = new THREE.Path();
  hole.absarc(0, 0.02, 0.3, 0, TAU, true);
  sh.holes.push(hole);
  const chestGeo = new THREE.ExtrudeGeometry(sh, { depth: 0.2, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.06, bevelSegments: 2, curveSegments: 16 });
  const chest = mk(mergeParts([
    part(chestGeo, WAR.armour, [0, 0, 0]),
    part(G.torus(0.36, 0.05, 6, 28), WAR.trim, [0, 0.02, 0.27]),
  ]), 0, 3.45, 0.82);
  chest.rotation.x = 0.2;

  // pauldrons: turned shells with bone spikes
  const pauldron = (sx) => mergeParts([
    part(lathe([[0, 0.55], [0.35, 0.5], [0.6, 0.3], [0.72, 0], [0.74, -0.16], [0.6, -0.22]], 20), WAR.armour, [0, 0, 0]),
    part(lathe([[0.74, -0.1], [0.78, -0.12], [0.78, -0.2], [0.74, -0.22]], 20), WAR.trim, [0, 0, 0]),
    part(G.cone(0.1, 0.55, 5), WAR.bone, [sx * 0.25, 0.62, 0], [0, 0, -sx * 0.5]),
    part(G.cone(0.08, 0.4, 5), WAR.bone, [sx * 0.5, 0.42, -0.2], [-0.3, 0, -sx * 0.9]),
  ]);
  const pauldrons = [-1, 1].map((sx) => {
    const p = mk(pauldron(sx), sx * 1.65, 3.95, 0.1);
    p.rotation.z = -sx * 0.35;
    return p;
  });

  // a horned crown band round the head
  const crown = mk(mergeParts([
    part(lathe([[0.6, 0], [0.66, 0.04], [0.66, 0.2], [0.58, 0.26], [0.56, 0.02]], 24), WAR.trim, [0, 0, 0], [0, 0, 0], [1, 1, 1.15]),
    ...[-0.5, -0.25, 0, 0.25, 0.5].map((x) => part(G.cone(0.09, 0.75 - Math.abs(x) * 0.5, 5), WAR.trim, [x, 0.5 - Math.abs(x) * 0.25, 0.45 - Math.abs(x) * 0.35], [-0.25, 0, -x * 0.6])),
  ]), 0, 5.1, 0.5, 0.03);

  // a belt of plates
  const belt = mk(mergeParts([
    part(lathe([[1.28, -0.2], [1.34, -0.14], [1.34, 0.14], [1.28, 0.2], [1.2, 0], [1.28, -0.2]], 28), WAR.steel, [0, 0, 0], [0, 0, 0], [1, 1, 0.85]),
    part(new THREE.BoxGeometry(0.5, 0.42, 0.12), WAR.trim, [0, 0, 1.14]),
  ]), 0, 2.55, 0.05, 0.03);

  // the war-hammer: turned shaft, a heavy head with bone spikes (stays in hand)
  const hammer = new THREE.Group();
  hammer.position.set(2.05, 2.45, 0.7);
  hammer.rotation.set(2.2, 0, -0.25);
  inner.add(hammer);
  const hm = new THREE.Mesh(mergeParts([
    part(lathe([[0, -1.6], [0.1, -1.6], [0.1, 1.3], [0.15, 1.38], [0.15, 1.5], [0, 1.55]], 10), WAR.steel, [0, 0, 0]),
    part(new THREE.BoxGeometry(0.95, 0.5, 0.5), WAR.armour, [0, 1.7, 0]),
    part(new THREE.BoxGeometry(1.05, 0.12, 0.56), WAR.trim, [0, 1.7, 0]),
    part(G.cone(0.12, 0.45, 5), WAR.bone, [0.62, 1.7, 0], [0, 0, -Math.PI / 2]),
    part(G.cone(0.12, 0.45, 5), WAR.bone, [-0.62, 1.7, 0], [0, 0, Math.PI / 2]),
  ]), armourMat);
  hammer.add(hm);
  outline(hm, 0.035);

  const aura = new THREE.Mesh(
    new THREE.RingGeometry(2.2, 2.6, 48).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: glow(WAR.rune, 1.8), transparent: true, opacity: 0.7, blending: THREE.AdditiveBlending, depthWrite: false })
  );
  aura.position.y = 0.06;
  group.add(aura);

  const armour = [
    piece(chest, [0, 3, 6], [2.2, 0.4, 0.6]),
    piece(pauldrons[0], [-5, 4, 0.5], [0.4, 0.8, 2]),
    piece(pauldrons[1], [5, 4, 0.5], [0.4, -0.8, -2]),
    piece(crown, [0.5, 7, -1], [-1.5, 2, 0.5]),
    piece(belt, [0, 0.5, 3], [0.8, 0, 0.3]),
  ];
  let brokeAt = -1;
  const update = (B, t) => {
    const f = B.flash > 0 ? 0.25 : 0;
    bodyMat.emissive.setRGB(f, f * 0.5, f * 0.5);
    armourMat.emissive.setRGB(f * 0.6, f * 0.4, f * 0.4);
    const k = B.broken ? 1 : 0;
    runeMat.color.set(WAR.rune).multiplyScalar(2.2 + Math.sin(t * 6) * 1 + k * 1.5);
    rune.rotation.z = t * 2;
    heart.scale.setScalar(1 + k * (0.35 + Math.sin(t * 9) * 0.08));
    const walk = B.act ? 0 : Math.sin(B.t * 4);
    inner.rotation.z = walk * 0.05;
    inner.rotation.x = B.act && B.act.type === 'charge' ? (B.act.t < 0.8 ? -0.15 : 0.35) : 0.05;
    hammer.rotation.x = 2.2 + (B.act && B.act.type === 'slam' ? -1.2 * Math.max(0, Math.sin(Math.min(1, B.act.t / 0.6) * Math.PI)) : 0);
    aura.scale.setScalar(1 + Math.sin(t * 3) * 0.06);
    aura.material.opacity = 0.5 + (B.act && B.act.type === 'slam' ? 0.4 : 0) + k * 0.2;
    if (B.broken) {
      if (brokeAt < 0) brokeAt = B.t;
      flyAway(armour, B.t - brokeAt);
    }
  };
  return { group, inner, update, armoured: true };
}

export function chestGeo() {
  return mergeParts([
    part(G.box(0.7, 0.42, 0.48), new THREE.Color(0xb8862e).multiplyScalar(1.3), [0, 0.21, 0]),
    part(G.cyl(0.24, 0.24, 0.7, 10, 1), new THREE.Color(0xd9a640).multiplyScalar(1.4), [0, 0.42, 0], [0, 0, Math.PI / 2], [1, 1, 1]),
    part(G.box(0.74, 0.07, 0.52), glow(0xffd27a, 2.6), [0, 0.42, 0]),
    part(G.box(0.12, 0.16, 0.06), glow(0xfff2c0, 3), [0, 0.36, 0.26]),
    part(G.box(0.08, 0.46, 0.5), glow(0xffd27a, 2), [-0.33, 0.24, 0]),
    part(G.box(0.08, 0.46, 0.5), glow(0xffd27a, 2), [0.33, 0.24, 0]),
  ]);
}

export function makeSpire() {
  const group = new THREE.Group();
  mesh(G.cyl(0.32, 0.42, 0.28, 6), new THREE.MeshStandardMaterial({ color: 0xe0b85c, roughness: 0.3, metalness: 0.55 }), 0, 0.14, 0, group);
  const crystal = mesh(G.oct(0.26), new THREE.MeshBasicMaterial({ color: glow(0xb48cff, 3) }), 0, 1.0, 0, group);
  crystal.scale.set(1, 2.2, 1);
  const ring = mesh(G.torus(0.42, 0.02, 4, 24), new THREE.MeshBasicMaterial({ color: glow(0xb48cff, 2) }), 0, 0.5, 0, group);
  ring.rotation.x = Math.PI / 2;
  return { group, crystal, ring };
}

export function makeBeacon() {
  const group = new THREE.Group();
  const stone = new THREE.MeshLambertMaterial({ color: 0x9fb2c2 });
  mesh(G.cyl(2.2, 2.5, 0.35, 8), stone, 0, 0.17, 0, group);
  const ob = mesh(G.cyl(0.42, 0.75, 4.2, 4), stone, 0, 2.4, 0, group);
  ob.rotation.y = Math.PI / 4;
  const capMat = new THREE.MeshBasicMaterial({ color: glow(0x8ff0ff, 2) });
  const cap = mesh(G.cone(0.6, 0.8, 4), capMat, 0, 4.9, 0, group);
  cap.rotation.y = Math.PI / 4;
  const coreMat = new THREE.MeshBasicMaterial({ color: glow(0x8ff0ff, 2.5) });
  const ring1 = mesh(G.torus(1.1, 0.05, 4, 40), coreMat, 0, 2.4, 0, group);
  const ring2 = mesh(G.torus(1.4, 0.04, 4, 40), coreMat, 0, 2.4, 0, group);
  return { group, capMat, coreMat, ring1, ring2 };
}

// ---------------------------------------------------------------------------
// Arena: ground, light wall, sacred-geometry sigil, sky and themed decor.
// ---------------------------------------------------------------------------
// the ground's shape and colours: the same each time for a world's theme, so shaped once per visit
// and copied after (18 to 49 ms a battle on a desktop); shaped ahead in slices too (preArena)
const groundGeos = new Map();
function shapeJob(th, R, size) {
  let J = groundGeos.get(th);
  if (!J || J.size !== size) {
    if (groundGeos.size >= 8) groundGeos.clear(); // (a few worlds kept, not every one ever played)
    J = { size, R, base: groundBase(size, R), geo: null, cols: null, i: 0, done: false, busy: false };
    groundGeos.set(th, J);
  }
  return J;
}
// What every world's ground is shaped from is the same for every world: its noise and the hills beyond the wall
// (only the colours are a world's own). Worked out for each world, it took about 140 ms of a world's first battle
// on an iPhone; now once a visit (groundBase), and each of the three shapes of the land beyond the wall (hills, a
// cloud sea's drop, the void's) with its normals once too (baseShape). The same numbers as before.
const groundBases = new Map();
function groundBase(size, R) {
  const key = size + ':' + R;
  let B = groundBases.get(key);
  if (!B) {
    const geo = new THREE.PlaneGeometry(size, size, 120, 120);
    geo.rotateX(-Math.PI / 2);
    const N = geo.attributes.position.count, F = () => new Float64Array(N);
    B = { geo, R, N, i: 0, done: false, n: F(), fine: F(), ripple: F(), r: F(), hill: F(), shapes: {} };
    groundBases.set(key, B);
  }
  return B;
}
// the base worked out until it is done or the time is up (true once done)
function shapeBase(B, until) {
  const pos = B.geo.attributes.position, R = B.R;
  for (; B.i < B.N; B.i++) {
    const i = B.i;
    if ((i & 255) === 0 && i && performance.now() > until) return false;
    const x = pos.getX(i), z = pos.getZ(i);
    const n = fbm(x * 0.05 + 100, z * 0.05 + 100, 4);
    B.n[i] = n;
    B.fine[i] = fbm(x * 0.35 + 7, z * 0.35 + 3, 2);
    B.ripple[i] = Math.sin(x * 0.9 + z * 0.35 + n * 6) * 0.5 + 0.5;
    const r = (B.r[i] = Math.hypot(x, z));
    if (r > R) B.hill[i] = Math.pow(fbm(x * 0.03, z * 0.03, 3), 1.6) * 9;
  }
  B.done = true;
  return true;
}
// the land beyond the wall: rolling hills, or (a city in the clouds) the paving falling away under the cloud, or
// (a shard of a broken world) the rock breaking off into the dark; with its normals
function baseShape(B, kind) {
  let g = B.shapes[kind];
  if (!g) {
    g = B.geo.clone();
    const pos = g.attributes.position, R = B.R;
    for (let i = 0; i < B.N; i++) {
      const r = B.r[i];
      if (r <= R) continue;
      const k = clamp((r - R - 2) / 14, 0, 1);
      pos.setY(i, kind === 'clouds' ? -16 * k : kind === 'void' ? -42 * k : B.hill[i] * k);
    }
    g.computeVertexNormals();
    B.shapes[kind] = g;
  }
  return g;
}
// a world's ground coloured until it is done or the time is up
function shapeGround(th, J, until) {
  const B = J.base;
  if (!B.done && !shapeBase(B, until)) return;
  const R = J.R, N = B.N, cols = J.cols || (J.cols = new Float32Array(N * 3));
  const c1 = new THREE.Color(th.ground[0]), c2 = new THREE.Color(th.ground[1]), c = new THREE.Color();
  const dusk = new THREE.Color(th.fog);
  for (; J.i < N; J.i++) {
    const i = J.i;
    if ((i & 255) === 0 && i && performance.now() > until) return;
    const n = B.n[i], fine = B.fine[i], r = B.r[i];
    c.copy(c1).lerp(c2, clamp(n * 1.9 - 0.45 + (fine - 0.5) * 0.5 + B.ripple[i] * 0.12, 0, 1));
    c.multiplyScalar(0.95 + fine * 0.3);
    if (r > R) {
      const k = clamp((r - R - 2) / 14, 0, 1);
      // beyond the wall: the colour drains toward the dusk and the light falls away
      const o = clamp((r - R) / 5, 0, 1);
      c.lerp(dusk, 0.55 * o).multiplyScalar(1 - 0.45 * o - 0.2 * k);
    }
    cols[i * 3] = c.r;
    cols[i * 3 + 1] = c.g;
    cols[i * 3 + 2] = c.b;
  }
  if (!J.done) {
    const geo = baseShape(B, th.clouds ? 'clouds' : th.void ? 'void' : 'land').clone();
    geo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
    J.geo = geo;
    J.done = true;
  }
}
// ahead of a battle (a stage chosen on the map, the next stage on the results screen): its ground
// shaped and painted a few milliseconds at a time, so the battle finds them ready
export function preArena(th, R) {
  if (!th) return;
  preGround(th.decor);
  const J = shapeJob(th, R, R * 2 + 110);
  if (J.done || J.busy) return;
  J.busy = true;
  const step = () => {
    if (!J.done) shapeGround(th, J, performance.now() + 4);
    if (J.done) J.busy = false;
    else setTimeout(step, 30);
  };
  setTimeout(step, 0);
}
export function buildArena(scene, th, R, avoid = []) {
  LANDMARK_TOPS.length = 0; // (the decor records its landmark's tops: strike.js)
  const animated = [];
  const size = R * 2 + 110;
  const J = shapeJob(th, R, size);
  if (!J.done) shapeGround(th, J, Infinity);
  const geo = J.geo.clone();
  // fine surface detail: a tiling texture painted once at load (no per-frame cost)
  const detail = groundDetail(th.decor);
  detail.repeat.set(size / 8, size / 8);
  // the same texture drives a bump map, so ripples/cracks/tiles catch the light
  const ground = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true, map: detail, bumpMap: detail, bumpScale: 3 }));
  scene.add(ground);
  const casters = [];
  const before = new Set(scene.children);

  // light wall around the arena
  const wallMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    uniforms: { uTime: { value: 0 }, uColor: { value: new THREE.Color(th.accent) } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'uniform float uTime; uniform vec3 uColor; varying vec2 vUv; void main(){ float a = pow(clamp(1.0 - vUv.y, 0.0, 1.0), 2.2) * 0.5; a *= 0.55 + 0.45 * sin(vUv.x * 260.0 + uTime * 2.0); gl_FragColor = vec4(uColor * 1.8, a); }',
  });
  const wall = new THREE.Mesh(new THREE.CylinderGeometry(R, R, 3.2, 160, 1, true), wallMat);
  wall.position.y = 1.6;
  scene.add(wall);
  const base = new THREE.Mesh(G.torus(R, 0.07, 4, 160), new THREE.MeshBasicMaterial({ color: glow(th.accent, 3) }));
  base.rotation.x = Math.PI / 2;
  base.position.y = 0.06;
  scene.add(base);
  animated.push((dt, t) => (wallMat.uniforms.uTime.value = t));

  // beyond the wall: a slow mist lies over the land outside (the hilltops rise through it),
  // so the arena reads as a lit place in a darker world
  // (over a cloud sea the mist is the cloud itself: lit gold by the low sun)
  // (over the void it is the dust of the broken world, lit violet by the core far below)
  const mistC = th.clouds ? new THREE.Color(0xc88a58) : th.void ? new THREE.Color(0x3a2a62) : new THREE.Color(th.fog).lerp(new THREE.Color(th.accent), 0.18).multiplyScalar(1.6);
  const mistMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, fog: false,
    uniforms: { uTime: { value: 0 }, uC: { value: mistC }, uR: { value: R } },
    vertexShader: 'varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `uniform float uTime; uniform vec3 uC; uniform float uR; varying vec3 vW;
      float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(h(i), h(i + vec2(1.0, 0.0)), f.x), mix(h(i + vec2(0.0, 1.0)), h(i + vec2(1.0, 1.0)), f.x), f.y); }
      float fbm(vec2 p){ float v = 0.0, a = 0.5; for (int i = 0; i < 4; i++){ v += a * n2(p); p *= 2.03; a *= 0.5; } return v; }
      void main(){
        float r = length(vW.xz);
        float edge = smoothstep(uR + 0.4, uR + 7.0, r);
        vec2 q = vW.xz * 0.055;
        float m = fbm(q + vec2(uTime * 0.035, -uTime * 0.025) + fbm(q * 1.7 - uTime * 0.02));
        float a = edge * (0.6 + 0.35 * smoothstep(0.25, 0.8, m));
        gl_FragColor = vec4(uC * (0.75 + 0.55 * m), a);
      }`,
  });
  const mist = new THREE.Mesh(new THREE.RingGeometry(R + 0.2, R + 120, 160, 8).rotateX(-Math.PI / 2), mistMat);
  mist.position.y = 2.4;
  mist.renderOrder = 1;
  scene.add(mist);
  animated.push((dt, t) => (mistMat.uniforms.uTime.value = t));

  // sacred-geometry sigil: a soft glowing decal painted once
  const sigMat = new THREE.MeshBasicMaterial({
    map: sigilTexture(), color: glow(th.accent, 1.4), transparent: true, opacity: 0.55,
    blending: THREE.AdditiveBlending, depthWrite: false,
  });
  const sigil = new THREE.Mesh(new THREE.PlaneGeometry(14, 14).rotateX(-Math.PI / 2), sigMat);
  sigil.position.y = 0.05;
  scene.add(sigil);
  animated.push((dt, t) => {
    sigMat.opacity = 0.42 + Math.sin(t * 1.2) * 0.12;
    sigil.rotation.y = t * 0.03;
  });

  // floating dust / light motes around the player
  const MN = 160, mp = new Float32Array(MN * 3);
  for (let i = 0; i < MN; i++) {
    mp[i * 3] = rand(-18, 18);
    mp[i * 3 + 1] = rand(0.3, 6);
    mp[i * 3 + 2] = rand(-18, 18);
  }
  const mg = new THREE.BufferGeometry();
  mg.setAttribute('position', new THREE.BufferAttribute(mp, 3));
  const motes = new THREE.Points(mg, new THREE.PointsMaterial({
    color: glow(th.accent, 1.2), size: 0.12, transparent: true, opacity: 0.7,
    blending: THREE.AdditiveBlending, depthWrite: false,
  }));
  motes.frustumCulled = false;
  scene.add(motes);
  animated.push((dt, t, px = 0, pz = 0) => {
    motes.position.set(px, Math.sin(t * 0.5) * 0.3, pz);
    motes.rotation.y = t * 0.05;
  });

  // stars (none show through a world's cloud)
  if (!th.clouds) {
    const sp = [];
    for (let i = 0; i < 900; i++) {
      const a = Math.random() * TAU, e = Math.random() * 1.3 + 0.1;
      sp.push(Math.cos(a) * Math.cos(e) * 170, Math.sin(e) * 170, Math.sin(a) * Math.cos(e) * 170);
    }
    const sg = new THREE.BufferGeometry();
    sg.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3));
    scene.add(new THREE.Points(sg, new THREE.PointsMaterial({ color: 0xffffff, size: 1.6, sizeAttenuation: false, fog: false })));
  }

  const obstacles = [];
  if (th.decor === 'giza') decorGiza(scene, R, obstacles, avoid);
  if (th.night) {
    animated.push(nightLamps(scene, R, obstacles, avoid, th.lampRing || 0));
    animated.push(searchlights(scene, R));
  }
  if (th.decor === 'plasma') animated.push(decorPlasma(scene, R, th));
  if (th.decor === 'blacksun') animated.push(decorBlackSun(scene, R));
  if (th.decor === 'ice') animated.push(decorIce(scene, R, obstacles, avoid));
  if (th.decor === 'atlantis') animated.push(decorAtlantis(scene, R, obstacles, avoid));
  if (th.decor === 'sun' || th.decor === 'moon') {
    const f = decorLuminary(th.decor, scene, R, obstacles, avoid, { freeSpot, placeProp });
    if (f) animated.push(f);
  }
  if (th.decor === 'farside') animated.push(decorFarside(scene, R, obstacles, avoid, { freeSpot, placeProp }));
  if (th.decor === 'cloudcity') animated.push(decorCloudcity(scene, R, obstacles, avoid, { freeSpot, placeProp }));
  if (th.decor === 'shardbelt') animated.push(decorShardbelt(scene, R, obstacles, avoid, { freeSpot, placeProp }));
  if (th.decor === 'docks') animated.push(decorDocks(scene, R, obstacles, avoid, { freeSpot, placeProp }));
  if (th.decor === 'hexstorm') animated.push(decorHexstorm(scene, R, obstacles, avoid, { freeSpot, placeProp }));
  if (th.decor === 'titan') animated.push(decorTitan(scene, R, obstacles, avoid, { freeSpot, placeProp }));
  if (th.decor === 'ringcourt') animated.push(decorRingcourt(scene, R, obstacles, avoid, { freeSpot, placeProp }));
  if (th.decor === 'redwastes') animated.push(decorRedwastes(scene, R, obstacles, avoid, { freeSpot, placeProp }));
  if (th.decor === 'riftgate') animated.push(decorRiftgate(scene, R, obstacles, avoid, { freeSpot, placeProp }));
  if (th.decor === 'throne') animated.push(decorThrone(scene, R, obstacles, avoid, { freeSpot, placeProp }));
  if (th.decor === 'glassshore') animated.push(decorGlassshore(scene, R, obstacles, avoid, { freeSpot, placeProp }));
  if (th.decor === 'mirrorspires') animated.push(decorMirrorspires(scene, R, obstacles, avoid, { freeSpot, placeProp }));
  if (th.decor === 'falsecourt') animated.push(decorFalsecourt(scene, R, obstacles, avoid, { freeSpot, placeProp }));
  if (th.decor === 'stillreef') animated.push(decorStillreef(scene, R, obstacles, avoid, { freeSpot, placeProp }));
  if (th.decor === 'drowneddocks') animated.push(decorDrowneddocks(scene, R, obstacles, avoid, { freeSpot, placeProp }));
  if (th.decor === 'siriusb') animated.push(decorSiriusb(scene, R, obstacles, avoid, { freeSpot, placeProp }));
  if (th.decor === 'vegashore') animated.push(decorVegashore(scene, R, obstacles, avoid, { freeSpot, placeProp }));
  if (th.decor === 'elderarches') animated.push(decorElderarches(scene, R, obstacles, avoid, { freeSpot, placeProp }));
  if (th.decor === 'harpofvega') animated.push(decorHarpofvega(scene, R, obstacles, avoid, { freeSpot, placeProp }));
  if (th.decor === 'mendsteps') animated.push(decorMendsteps(scene, R, obstacles, avoid, { freeSpot, placeProp }));
  if (th.decor === 'feverwards') animated.push(decorFeverwards(scene, R, obstacles, avoid, { freeSpot, placeProp }));
  if (th.decor === 'healheart') animated.push(decorHealheart(scene, R, obstacles, avoid, { freeSpot, placeProp }));
  if (th.decor === 'emberfields') animated.push(decorEmberfields(scene, R, obstacles, avoid, { freeSpot, placeProp }));
  if (th.decor === 'broodfurnace') animated.push(decorBroodfurnace(scene, R, obstacles, avoid, { freeSpot, placeProp }));
  if (th.decor === 'heartofantares') animated.push(decorHeartofantares(scene, R, obstacles, avoid, { freeSpot, placeProp }));
  if (th.decor === 'frostgate') animated.push(decorFrostgate(scene, R, obstacles, avoid, { freeSpot, placeProp }));
  if (th.decor === 'scalespire') animated.push(decorScalespire(scene, R, obstacles, avoid, { freeSpot, placeProp }));
  if (th.decor === 'coldthrone') animated.push(decorColdthrone(scene, R, obstacles, avoid, { freeSpot, placeProp }));
  if (th.decor === 'cydonia' || th.decor === 'olympus' || th.decor === 'canyon') {
    const f = decorMars(th.decor, scene, R, obstacles, avoid, { freeSpot, placeProp });
    if (f) animated.push(f);
  }
  // solid decor (pyramids, blocks, columns, ice) casts shadows
  for (const o of scene.children) {
    if (!before.has(o) && o.isMesh && o.material && !o.material.transparent && !o.material.isMeshBasicMaterial) casters.push(o);
  }
  return { ground, casters, obstacles, tops: LANDMARK_TOPS.slice(), update: (dt, t, px, pz) => animated.forEach((f) => f(dt, t, px, pz)) };
}

function pyramid(scene, x, z, s, mat, capColor) {
  const m = new THREE.Mesh(G.cone(s, s * 0.95, 4), mat);
  m.rotation.y = Math.PI / 4;
  m.position.set(x, s * 0.475 - 0.2, z);
  scene.add(m);
  const cap = new THREE.Mesh(G.cone(s * 0.08, s * 0.076, 4), new THREE.MeshBasicMaterial({ color: glow(capColor, 3) }));
  cap.rotation.y = Math.PI / 4;
  cap.position.set(x, s * 0.95 - 0.2 - s * 0.034, z);
  scene.add(cap);
}

// ---- solid props inside the arena (they collide) ----------------------------
// find a free spot: away from the centre, portals, other props and the wall
function freeSpot(R, obs, avoid, minR, rad) {
  for (let tries = 0; tries < 60; tries++) {
    const a = Math.random() * TAU, r = rand(minR, R - 4);
    const x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (obs.some((o) => Math.hypot(o.x - x, o.z - z) < o.r + rad + 2.5)) continue;
    if (avoid.some(([ax, az]) => Math.hypot(ax - x, az - z) < rad + 4)) continue;
    return [x, z];
  }
  return null;
}
function placeProp(scene, obs, geo, glowGeo, mat, glowMat, x, z, rot, rad) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = rot;
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = true;
  m.receiveShadow = true;
  g.add(m);
  if (glowGeo) g.add(new THREE.Mesh(glowGeo, glowMat));
  scene.add(g);
  obs.push({ x, z, r: rad });
  return m;
}
const SAND = [0xd8b780, 0xc4a06a, 0xe6cc98, 0xb99462];
const sandC = () => SAND[Math.floor(Math.random() * SAND.length)];

function ruinColumn() {
  const parts = [part(G.box(1.5, 0.35, 1.5), 0xb99462, [0, 0.17, 0]), part(G.box(1.25, 0.2, 1.25), 0xc9a873, [0, 0.45, 0])];
  const n = 1 + Math.floor(Math.random() * 3);
  for (let i = 0; i < n; i++) {
    parts.push(part(G.cyl(0.48, 0.52, 0.72, 12), sandC(), [rand(-0.04, 0.04), 0.9 + i * 0.73, rand(-0.04, 0.04)], [0, rand(0, 1), 0]));
    parts.push(part(G.torus(0.5, 0.04, 4, 16), 0x9c7a4a, [0, 0.55 + i * 0.73, 0], [Math.PI / 2, 0, 0]));
  }
  // broken top and a fallen capital
  parts.push(part(G.cyl(0.46, 0.5, 0.3, 10), sandC(), [0.06, 0.62 + n * 0.73, 0], [0.12, 0, 0.25]));
  parts.push(part(G.box(1.1, 0.38, 1.1), 0xd2b07a, [1.35, 0.19, 0.5], [0.15, 0.6, 0.18]));
  return { geo: mergeParts(parts), glow: null, r: 0.85 };
}
function ruinBlocks() {
  const parts = [];
  const n = 2 + Math.floor(Math.random() * 3);
  for (let i = 0; i < n; i++) {
    const w = rand(1.1, 1.7), h = rand(0.6, 1.0), d = rand(0.9, 1.3);
    const x = (i - n / 2) * 0.9 + rand(-0.2, 0.2), stack = i === 1 && Math.random() < 0.6;
    const y = stack ? 0.95 + h / 2 : h / 2;
    parts.push(part(G.box(w, h, d), sandC(), [stack ? x - 0.9 : x, y, rand(-0.3, 0.3)], [rand(-0.06, 0.06), rand(-0.4, 0.4), rand(-0.08, 0.08)]));
    parts.push(part(G.box(w * 1.02, 0.08, d * 1.02), 0x9c7a4a, [stack ? x - 0.9 : x, y + h * 0.18, 0], [0, 0, 0]));
  }
  const glowGeo = mergeParts([part(G.box(0.5, 0.06, 0.02), glow(0x6fe7ff, 2), [0, 0.45, 0.62])]);
  return { geo: mergeParts(parts), glow: glowGeo, r: 1.5 };
}
function ruinObelisk() {
  const parts = [
    part(G.box(1.4, 0.4, 1.4), 0xb99462, [0, 0.2, 0]),
    part(G.box(1.05, 0.3, 1.05), 0xc9a873, [0, 0.55, 0]),
    part(G.cyl(0.3, 0.5, 4.4, 4), 0xd8b780, [0, 2.9, 0], [0, Math.PI / 4, 0]),
  ];
  const glowParts = [part(G.cone(0.34, 0.55, 4), glow(0xffd27a, 2.6), [0, 5.35, 0], [0, Math.PI / 4, 0])];
  for (let i = 0; i < 5; i++) glowParts.push(part(G.box(0.18, 0.12, 0.02), glow(0x6fe7ff, 2.2), [0, 1.6 + i * 0.6, 0.4 - i * 0.025]));
  return { geo: mergeParts(parts), glow: mergeParts(glowParts), r: 0.8 };
}

// (x, z, size) of Giza's pyramids: the three behind the arena are the world strike's (strike.js); the two at the
// sides are too low, their beams ran flat across the screen
const GIZA_PYRAMIDS = [[-30, -42, 14], [-4, -52, 19], [24, -44, 11], [46, 6, 9], [-48, 12, 10]];
function decorGiza(scene, R, obs, avoid) {
  const sand = new THREE.MeshLambertMaterial({ color: 0xc2a06a });
  for (const [x, z, s] of GIZA_PYRAMIDS) pyramid(scene, x, z, s, sand, 0xffd27a);
  for (const [x, z, s] of GIZA_PYRAMIDS.slice(0, 3)) markTop(x, s * 0.95 - 0.2, z, s);
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, flatShading: true });
  const gmat = new THREE.MeshBasicMaterial({ vertexColors: true });
  const kinds = [ruinColumn, ruinColumn, ruinColumn, ruinBlocks, ruinBlocks, ruinBlocks, ruinObelisk, ruinObelisk, ruinColumn, ruinBlocks];
  for (const make of kinds) {
    const p = make();
    const spot = freeSpot(R, obs, avoid, 9, p.r);
    if (spot) placeProp(scene, obs, p.geo, p.glow, mat, gmat, spot[0], spot[1], rand(0, TAU), p.r);
  }
  const moon = new THREE.Mesh(G.sphere(7, 24, 16), new THREE.MeshBasicMaterial({ color: 0xe9eeff, fog: false }));
  moon.position.set(-50, 55, -150);
  scene.add(moon);
}

// ---- inside the dome's sun: a living floor of plasma ------------------------------------------
// The floor boils: bright granules with dark lanes between them, slowly churning (one shader
// over the ground). Loops of plasma arch out of the floor round the edge and pour light along
// themselves, and photons rise from the surface everywhere.
// (each sun its own plasma: the theme's plasma.lane (the cool lanes), .hot (the granules) and .loop (the
// arches) as plain RGB; without them, the usual red and orange)
function decorPlasma(scene, R, th = {}) {
  const PL = th.plasma || {}, v3 = (a, d) => new THREE.Vector3(...(a || d));
  const lane = v3(PL.lane, [0.45, 0.06, 0.01]), hot = v3(PL.hot, [1.0, 0.5, 0.1]), loopC = v3(PL.loop, [1.0, 0.4, 0.08]);
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uTime: { value: 0 }, uR: { value: R }, uLane: { value: lane }, uHot: { value: hot } },
    vertexShader: 'varying vec2 vP; void main(){ vP = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform float uTime; uniform float uR; uniform vec3 uLane; uniform vec3 uHot; varying vec2 vP;
      vec2 h2(vec2 p){ p = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3))); return fract(sin(p) * 43758.5453); }
      // cells: the distance to the nearest and second-nearest moving seed
      vec2 cells(vec2 p){ vec2 i = floor(p), f = fract(p); float d1 = 9.0, d2 = 9.0;
        for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
          vec2 g = vec2(float(x), float(y)), o = h2(i + g); o = 0.5 + 0.38 * sin(uTime * 0.35 + 6.2831 * o);
          float d = length(g + o - f); if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d; }
        return vec2(d1, d2); }
      void main(){
        float r = length(vP);
        vec2 c = cells(vP * 0.42);
        float lane = smoothstep(0.0, 0.18, c.y - c.x);            // dark lanes between the granules
        float gran = (1.0 - c.x * 0.9) * lane;
        vec2 c2 = cells(vP * 1.3 + 7.0);
        float fine = (1.0 - c2.x) * smoothstep(0.0, 0.12, c2.y - c2.x);
        float k = gran * 0.75 + fine * 0.25;
        // hot granules rising (gold to white at their hearts), cooler plasma sinking in the red lanes,
        // and a slow shimmer of heat over it all
        float shimmer = 0.85 + 0.15 * sin(vP.x * 0.7 + uTime * 1.3) * sin(vP.y * 0.6 - uTime * 1.1);
        vec3 col = mix(uLane, uHot, k) + vec3(1.0, 0.92, 0.7) * pow(k, 5.0) * 0.9;
        float edge = 1.0 - smoothstep(uR - 2.0, uR + 1.0, r);
        gl_FragColor = vec4(col * shimmer * 0.62, edge * (0.5 + k * 0.32));
      }`,
  });
  const floor = new THREE.Mesh(new THREE.CircleGeometry(R + 1, 96).rotateX(-Math.PI / 2), mat);
  floor.position.y = 0.025;
  floor.renderOrder = 0;
  scene.add(floor);
  // loops of plasma: arches of light rising out of the floor round the edge, light running along them
  const loopMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uTime: { value: 0 }, uLoop: { value: loopC } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform float uTime; uniform vec3 uLoop; varying vec2 vUv;
      void main(){ float flow = 0.55 + 0.45 * sin(vUv.x * 40.0 - uTime * 5.0);
        float ends = smoothstep(0.0, 0.08, vUv.x) * (1.0 - smoothstep(0.92, 1.0, vUv.x));
        vec3 c = mix(uLoop, vec3(1.0, 0.92, 0.7), flow);
        gl_FragColor = vec4(c * 1.4, (0.35 + flow * 0.45) * ends); }`,
  });
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * TAU + 0.4, r = R + rand(2, 8), span = rand(5, 9), h = rand(4, 9);
    const c = new THREE.Vector3(Math.cos(a) * r, 0, Math.sin(a) * r), t = new THREE.Vector3(-Math.sin(a), 0, Math.cos(a));
    const pts = [];
    for (let k = 0; k <= 16; k++) {
      const u = k / 16, ang = u * Math.PI;
      pts.push(c.clone().addScaledVector(t, -Math.cos(ang) * span).setY(Math.sin(ang) * h));
    }
    const loop = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 48, 0.32, 8, false), loopMat);
    scene.add(loop);
  }
  // photons rising from the surface
  const N = 220, pos = new Float32Array(N * 3), sp = [];
  for (let i = 0; i < N; i++) {
    const a = rand(0, TAU), r = Math.sqrt(Math.random()) * (R + 4);
    pos[i * 3] = Math.cos(a) * r;
    pos[i * 3 + 1] = rand(0, 9);
    pos[i * 3 + 2] = Math.sin(a) * r;
    sp.push(rand(0.8, 2.2));
  }
  const pg = new THREE.BufferGeometry();
  pg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const motes = new THREE.Points(pg, new THREE.PointsMaterial({ size: 0.16, map: softDot(), color: glow(0xfff0c8, 1.6), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  motes.frustumCulled = false;
  scene.add(motes);
  return (dt, t) => {
    mat.uniforms.uTime.value = t;
    loopMat.uniforms.uTime.value = t;
    for (let i = 0; i < N; i++) {
      let y = pos[i * 3 + 1] + dt * sp[i];
      if (y > 9) y = 0;
      pos[i * 3 + 1] = y;
    }
    pg.attributes.position.needsUpdate = true;
  };
}

// ---- inside Sol: a dark plain under a starless sky, a slow violet nebula turning far off ------
function decorBlackSun(scene, R) {
  const neb = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.BackSide, fog: false,
    uniforms: { uTime: { value: 0 } },
    vertexShader: 'varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform float uTime; varying vec3 vD;
      float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(h(i), h(i + vec2(1.0, 0.0)), f.x), mix(h(i + vec2(0.0, 1.0)), h(i + vec2(1.0, 1.0)), f.x), f.y); }
      void main(){
        float a = atan(vD.z, vD.x), e = vD.y;
        float n = n2(vec2(a * 3.0 + uTime * 0.02, e * 4.0)) * 0.6 + n2(vec2(a * 7.0 - uTime * 0.03, e * 9.0)) * 0.4;
        float band = exp(-pow((e - 0.12) * 4.0, 2.0));
        gl_FragColor = vec4(mix(vec3(0.25, 0.1, 0.5), vec3(0.8, 0.3, 0.6), n) * n * band * 0.45, 1.0);
      }`,
  });
  scene.add(new THREE.Mesh(new THREE.SphereGeometry(160, 32, 16), neb));
  return (dt, t) => (neb.uniforms.uTime.value = t);
}

// ---- the night: braziers and searchlights -------------------------------------------------
// Braziers burn round the arena: stone pedestals and bronze bowls (one mesh for them all), flames
// that flicker (three layers of points, one draw each), and a warm pool of light on the sand
// under each (one mesh). No real lights: the pools are painted light, cheap on any phone.
function nightLamps(scene, R, obs, avoid, inner = 0) {
  const spots = [];
  // (a theme's lampRing: that many more in a ring nearer the middle, where the fight is, so their firelight
  // is on screen in battle and not only round the wall)
  for (let i = 0; i < inner; i++) {
    const a = (i / inner) * TAU + 0.45, r = R * 0.4;
    const x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (avoid.some(([ax, az]) => Math.hypot(ax - x, az - z) < 4.5)) continue;
    if (obs.some((o) => Math.hypot(o.x - x, o.z - z) < o.r + 1.6)) continue;
    spots.push([x, z, true]);
  }
  const N = 12;
  for (let i = 0; i < N; i++) {
    const a = (i / N) * TAU + 0.13, r = R - 2.6;
    const x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (avoid.some(([ax, az]) => Math.hypot(ax - x, az - z) < 4.5)) continue;
    if (obs.some((o) => Math.hypot(o.x - x, o.z - z) < o.r + 1.6)) continue;
    spots.push([x, z]);
  }
  // a few more out among the ruins
  for (let i = 0; i < 3; i++) {
    const s = freeSpot(R, obs, avoid, 8, 0.6);
    if (s) spots.push(s);
  }
  const parts = [];
  for (const [x, z, ring] of spots) {
    parts.push(part(G.cyl(0.26, 0.4, 0.2, 8), 0x4a3c2c, [x, 0.1, z]));
    parts.push(part(G.cyl(0.2, 0.28, 0.85, 8), 0x6e5a40, [x, 0.62, z]));
    parts.push(part(G.cyl(0.52, 0.26, 0.32, 12), 0x7a4a22, [x, 1.2, z]));
    parts.push(part(G.torus(0.52, 0.045, 4, 20), 0xc89a4a, [x, 1.36, z], [Math.PI / 2, 0, 0]));
    parts.push(part(G.sphere(0.38, 10, 6), 0x2a1408, [x, 1.3, z], [0, 0, 0], [1, 0.35, 1]));
    // (the inner ring stands where a new player circles: walk-through, so nobody snags on one)
    if (!ring) obs.push({ x, z, r: 0.55 });
  }
  const stands = new THREE.Mesh(mergeParts(parts), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, metalness: 0.2, emissive: 0x2a1004 }));
  scene.add(stands);
  // the pools of firelight on the sand
  const pool = [];
  for (const [x, z] of spots) pool.push(place(new THREE.PlaneGeometry(6, 6).rotateX(-Math.PI / 2), [x, 0.04, z]));
  const pg = new THREE.BufferGeometry();
  {
    const n = pool.reduce((s, g) => s + g.attributes.position.count, 0);
    const P = new Float32Array(n * 3), U = new Float32Array(n * 2), I = [];
    let at = 0;
    for (const g of pool) {
      P.set(g.attributes.position.array, at * 3);
      U.set(g.attributes.uv.array, at * 2);
      for (let k = 0; k < g.index.count; k++) I.push(g.index.getX(k) + at);
      at += g.attributes.position.count;
    }
    pg.setAttribute('position', new THREE.BufferAttribute(P, 3));
    pg.setAttribute('uv', new THREE.BufferAttribute(U, 2));
    pg.setIndex(I);
  }
  const poolMat = new THREE.MeshBasicMaterial({ map: softDot(), color: glow(0xffa050, 0.3), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
  const pools = new THREE.Mesh(pg, poolMat);
  pools.renderOrder = 1;
  scene.add(pools);
  // the flames: a wide orange glow, a bright core, and tongues that rise and fade
  const layer = (size, col, per) => {
    const n = spots.length * per, g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    const p = new THREE.Points(g, new THREE.PointsMaterial({ size, map: softDot(), vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    p.frustumCulled = false;
    scene.add(p);
    return { p, g, per, base: new THREE.Color(col) };
  };
  const outer = layer(1.9, 0xff7a20, 1), core = layer(0.75, 0xfff0b0, 1), tongues = layer(0.42, 0xffb040, 4);
  const life = spots.map(() => [0, 1, 2, 3].map((k) => ({ t: k / 4, x: 0, z: 0 })));
  const ph = spots.map(() => rand(0, 10));
  return (dt, t) => {
    const set = (L, i, x, y, z, k) => {
      L.g.attributes.position.setXYZ(i, x, y, z);
      L.g.attributes.color.setXYZ(i, L.base.r * k, L.base.g * k, L.base.b * k);
    };
    spots.forEach(([x, z], i) => {
      const f = 0.82 + Math.sin(t * 9 + ph[i]) * 0.1 + Math.sin(t * 23 + ph[i] * 2) * 0.08;
      set(outer, i, x, 1.75, z, f * 0.9);
      set(core, i, x + Math.sin(t * 7 + ph[i]) * 0.04, 1.55, z, f * 1.4);
      life[i].forEach((L, k) => {
        L.t += dt * 1.6;
        if (L.t > 1) {
          L.t -= 1;
          L.x = rand(-0.18, 0.18);
          L.z = rand(-0.18, 0.18);
        }
        set(tongues, i * 4 + k, x + L.x, 1.5 + L.t * 1.1, z + L.z, (1 - L.t) * 1.3);
      });
    });
    for (const L of [outer, core, tongues]) {
      L.g.attributes.position.needsUpdate = true;
      L.g.attributes.color.needsUpdate = true;
    }
    poolMat.opacity = 0.85 + Math.sin(t * 11) * 0.06 + Math.sin(t * 29) * 0.04;
  };
}

// The Draco ships overhead sweep searchlights across the plateau: tall beams of cold light, and
// bright ovals sliding over the sand, never still.
function searchlights(scene, R) {
  const beamMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false,
    uniforms: { uC: { value: new THREE.Color(0xbfe4ff) } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    // brightest just above the sand, gone well before it nears the camera
    fragmentShader: 'uniform vec3 uC; varying vec2 vUv; void main(){ float a = smoothstep(0.0, 0.12, vUv.y) * pow(1.0 - vUv.y, 2.2) * 0.05; gl_FragColor = vec4(uC, a); }',
  });
  // the oval on the sand: evenly lit, with a crisp rim (a searchlight, not a cloud)
  const cv = document.createElement('canvas');
  cv.width = cv.height = 128;
  const cx = cv.getContext('2d'), gr = cx.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, 'rgba(255,255,255,0.75)');
  gr.addColorStop(0.72, 'rgba(255,255,255,0.6)');
  gr.addColorStop(0.86, 'rgba(255,255,255,0.95)');
  gr.addColorStop(1, 'rgba(255,255,255,0)');
  cx.fillStyle = gr;
  cx.fillRect(0, 0, 128, 128);
  const spotMat = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cv), color: glow(0xe4efff, 0.42), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
  const beams = [];
  for (let i = 0; i < 3; i++) {
    const g = new THREE.Group();
    const H = 18;
    const cone = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 2.2, H, 20, 1, true).translate(0, H / 2, 0), beamMat);
    g.add(cone);
    const spot = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 5.2).rotateX(-Math.PI / 2), spotMat);
    spot.position.y = 0.05;
    spot.renderOrder = 1;
    scene.add(g, spot);
    beams.push({ g, cone, spot, ph: i * 2.1, sp: 0.16 + i * 0.05, r: R * (0.45 + i * 0.18) });
  }
  return (dt, t) => {
    for (const B of beams) {
      const a = t * B.sp + B.ph;
      const x = Math.cos(a) * B.r + Math.sin(t * 0.37 + B.ph) * 4, z = Math.sin(a * 1.3) * B.r * 0.8;
      B.spot.position.set(x, 0.05, z);
      // the beam leans in from its ship, far out and high up
      B.g.position.set(x, 0, z);
      B.g.rotation.set(Math.sin(a * 0.7) * 0.25, 0, Math.cos(a * 0.9) * 0.25);
    }
  };
}

function iceCluster() {
  const parts = [];
  const cols = [0xeaf8ff, 0xbfe6ff, 0x9fd4f5, 0x7fc0e8];
  const n = 4 + Math.floor(Math.random() * 3);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU + rand(-0.3, 0.3), off = i === 0 ? 0 : rand(0.4, 0.9);
    const h = i === 0 ? rand(2.4, 3.4) : rand(1.0, 2.2);
    parts.push(part(G.oct(0.45), cols[i % cols.length], [Math.cos(a) * off, h * 0.42, Math.sin(a) * off], [Math.cos(a) * 0.35 * (i ? 1 : 0), rand(0, 1), Math.sin(a) * 0.35 * (i ? 1 : 0)], [1, h, 1]));
  }
  const glowGeo = mergeParts([part(G.oct(0.16), glow(0x8ff0ff, 2.4), [0, 1.0, 0], [0, 0, 0], [1, 2.4, 1])]);
  return { geo: mergeParts(parts), glow: glowGeo, r: 1.2 };
}

function decorIce(scene, R, obs, avoid) {
  const ice = new THREE.MeshLambertMaterial({ color: 0xbfe6ff, emissive: 0x16344a });
  const imat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.18, metalness: 0.1, flatShading: true, emissive: 0x0d2a40 });
  const gmat = new THREE.MeshBasicMaterial({ vertexColors: true });
  for (let i = 0; i < 9; i++) {
    const p = iceCluster();
    const spot = freeSpot(R, obs, avoid, 8, p.r);
    if (spot) placeProp(scene, obs, p.geo, p.glow, imat, gmat, spot[0], spot[1], rand(0, TAU), p.r);
  }
  for (let i = 0; i < 70; i++) {
    // (the first three always tall by the north wall: the glacier's strike needs them)
    const north = i < 3;
    const a = north ? -Math.PI / 2 + rand(-0.45, 0.45) : Math.random() * TAU, r = north ? rand(R + 5, R + 18) : rand(R + 3, R + 45);
    const h = north ? rand(7.4, 9) : rand(2, 9);
    const s = new THREE.Mesh(G.oct(1), ice);
    s.scale.set(rand(0.6, 1.4), h, rand(0.6, 1.4));
    s.position.set(Math.cos(a) * r, h * 0.4, Math.sin(a) * r);
    // (the tallest near the north wall are the glacier's strike: strike.js)
    if (h > 7.2 && r < R + 25 && Math.sin(a) * r < -R && Math.abs(Math.cos(a) * r) < 35) markTop(Math.cos(a) * r, h * 1.4, Math.sin(a) * r, h);
    s.rotation.set(rand(-0.3, 0.3), Math.random() * 3, rand(-0.3, 0.3));
    scene.add(s);
  }
  // snowfall around the player
  const N = 500, arr = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) {
    arr[i * 3] = rand(-30, 30);
    arr[i * 3 + 1] = rand(0, 22);
    arr[i * 3 + 2] = rand(-30, 30);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(arr, 3));
  const pts = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xffffff, size: 0.18, transparent: true, opacity: 0.8 }));
  pts.frustumCulled = false;
  scene.add(pts);
  return (dt, t, px = 0, pz = 0) => {
    for (let i = 0; i < N; i++) {
      arr[i * 3 + 1] -= dt * 2.2;
      arr[i * 3] += Math.sin(t + i) * dt * 0.6;
      if (arr[i * 3 + 1] < 0) arr[i * 3 + 1] = 22;
    }
    pts.position.set(px, 0, pz);
    g.attributes.position.needsUpdate = true;
  };
}

function marbleColumn(h) {
  const parts = [
    part(G.box(1.5, 0.3, 1.5), 0xb8d2ca, [0, 0.15, 0]),
    part(G.cyl(0.5, 0.58, h, 14), 0xd6ebe4, [0, 0.3 + h / 2, 0]),
  ];
  for (let i = 0; i < 4; i++) parts.push(part(G.torus(0.53, 0.035, 4, 18), 0x9fc4b8, [0, 0.5 + (i * h) / 4, 0], [Math.PI / 2, 0, 0]));
  if (h > 3) parts.push(part(G.box(1.3, 0.3, 1.3), 0xc6ded6, [0, 0.45 + h, 0]));
  else parts.push(part(G.cyl(0.5, 0.5, 0.25, 10), 0xc6ded6, [0.05, 0.4 + h, 0], [0.2, 0, 0.3]));
  const glowGeo = mergeParts([part(G.torus(0.6, 0.03, 4, 24), glow(0x5fffd8, 2), [0, 0.35, 0], [Math.PI / 2, 0, 0])]);
  return { geo: mergeParts(parts), glow: glowGeo, r: 0.8 };
}

function decorAtlantis(scene, R, obs, avoid) {
  const marble = new THREE.MeshLambertMaterial({ color: 0xcfe3dc });
  const mmat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, flatShading: true });
  const gmat = new THREE.MeshBasicMaterial({ vertexColors: true });
  // a ring of temple columns, with gaps you can use for cover
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU + 0.13;
    const r = 22;
    const x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (avoid.some(([ax, az]) => Math.hypot(ax - x, az - z) < 4)) continue;
    const ch = i % 3 === 0 ? rand(1.2, 2.4) : rand(4, 5.5), p = marbleColumn(ch);
    placeProp(scene, obs, p.geo, p.glow, mmat, gmat, x, z, rand(0, TAU), p.r);
    if (i % 3) markTop(x, ch + 0.6, z, 4); // (the tall ones' capitals: the temple's strike, strike.js)
  }
  for (let i = 0; i < 26; i++) {
    const a = Math.random() * TAU, r = rand(R + 4, R + 40);
    const h = rand(3, 12);
    const col = new THREE.Mesh(G.cyl(0.9, 1.1, h, 10), marble);
    col.position.set(Math.cos(a) * r, h / 2 - 0.5, Math.sin(a) * r);
    col.rotation.z = rand(-0.25, 0.25);
    scene.add(col);
  }
  const cry = new THREE.MeshBasicMaterial({ color: glow(0x5fffd8, 2.2) });
  for (let i = 0; i < 22; i++) {
    const a = Math.random() * TAU, r = rand(R * 0.45, R - 4);
    const s = new THREE.Mesh(G.oct(0.35), cry);
    s.scale.set(1, rand(1.6, 3), 1);
    s.position.set(Math.cos(a) * r, 0.5, Math.sin(a) * r);
    scene.add(s);
  }
  const N = 260, arr = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) {
    arr[i * 3] = rand(-R, R);
    arr[i * 3 + 1] = rand(0, 18);
    arr[i * 3 + 2] = rand(-R, R);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(arr, 3));
  const pts = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xaefff0, size: 0.22, transparent: true, opacity: 0.6 }));
  pts.frustumCulled = false;
  scene.add(pts);
  return (dt, t) => {
    for (let i = 0; i < N; i++) {
      arr[i * 3 + 1] += dt * (1 + (i % 5) * 0.3);
      arr[i * 3] += Math.sin(t * 2 + i) * dt * 0.3;
      if (arr[i * 3 + 1] > 18) arr[i * 3 + 1] = 0;
    }
    g.attributes.position.needsUpdate = true;
  };
}
