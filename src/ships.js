// Ships and boss machines, built the "teardown" way:
// - machined parts: extruded plates and lathe-turned shells instead of stretched primitives
// - PBR materials with roughness ≥ 0.45 on big surfaces, mid tones that read on a dark arena
// - one accent colour per machine, marking the part that does the work (reactor, drive, emitter)
// - a thin ink outline so every silhouette reads, in any light and at any size
// - armour that breaks away at half health to expose the core (see breakArmor in each boss)
import * as THREE from 'three';
import { part, mergeParts, glow, TAU } from './util.js';

export const INK = 0x07090d;

// ---------------------------------------------------------------- the kit
// smooth normals for the outline shell, so hard-edged parts do not crack open along their seams
function outlineNormals(geo) {
  const pos = geo.attributes.position, nrm = geo.attributes.normal;
  const key = (i) => `${Math.round(pos.getX(i) * 1000)},${Math.round(pos.getY(i) * 1000)},${Math.round(pos.getZ(i) * 1000)}`;
  const sum = new Map();
  for (let i = 0; i < pos.count; i++) {
    const k = key(i);
    const s = sum.get(k) || [0, 0, 0];
    s[0] += nrm.getX(i);
    s[1] += nrm.getY(i);
    s[2] += nrm.getZ(i);
    sum.set(k, s);
  }
  const out = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const s = sum.get(key(i));
    const l = Math.hypot(s[0], s[1], s[2]) || 1;
    out[i * 3] = s[0] / l;
    out[i * 3 + 1] = s[1] / l;
    out[i * 3 + 2] = s[2] / l;
  }
  geo.setAttribute('outlineNormal', new THREE.BufferAttribute(out, 3));
}

const inkCache = new Map();
function inkMat(thick) {
  let m = inkCache.get(thick);
  if (m) return m;
  m = new THREE.MeshBasicMaterial({ color: INK, side: THREE.BackSide });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uThick = { value: thick };
    sh.vertexShader = 'attribute vec3 outlineNormal;\nuniform float uThick;\n' +
      sh.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed = position + outlineNormal * uThick;');
  };
  m.customProgramCacheKey = () => 'ink-' + thick;
  inkCache.set(thick, m);
  return m;
}

// an inverted-hull ink outline as a child of the mesh (same geometry, pushed out, back faces only)
export function outline(mesh, thick = 0.05) {
  if (!mesh.geometry.attributes.outlineNormal) outlineNormals(mesh.geometry);
  const o = new THREE.Mesh(mesh.geometry, inkMat(thick));
  o.userData.outline = true;
  o.castShadow = false;
  o.raycast = () => {};
  mesh.add(o);
  return o;
}

// a flat machined plate from a 2D outline: nose (+y of the outline) points +z, it sits on y = 0
export function plate(pts, s, depth, bevel = 0.08) {
  const sh = new THREE.Shape();
  pts.forEach(([x, y], i) => (i ? sh.lineTo(x * s, y * s) : sh.moveTo(x * s, y * s)));
  sh.closePath();
  const g = new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 2, curveSegments: 1 });
  g.rotateX(Math.PI / 2);
  g.translate(0, depth + bevel, 0);
  return g;
}

// a lathe-turned shell from [radius, height] pairs, around the y axis
export const lathe = (pts, seg = 32) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg);
// the same, turned to lie along z (height +y becomes −z: the "exhaust" end points back)
const latheZ = (pts, seg) => lathe(pts, seg).rotateX(-Math.PI / 2);

// the arenas have no reflections to show, so metal reads black: keep surfaces mostly painted
export const pbr = (o) => new THREE.MeshStandardMaterial({ roughness: 0.55, metalness: 0.15, ...o });
const glowMat = (hex, k) => new THREE.MeshBasicMaterial({ color: glow(hex, k) });

function add(parent, geo, mat, x = 0, y = 0, z = 0, ink = 0) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  parent.add(m);
  if (ink) outline(m, ink);
  return m;
}

// armour that flies off: each piece gets a push and a spin, shrinks away, then hides
export function flyAway(pieces, t) {
  for (const p of pieces) {
    if (!p.o.visible) continue;
    const k = t;
    p.o.position.set(p.base.x + p.v.x * k, p.base.y + p.v.y * k - 4 * k * k, p.base.z + p.v.z * k);
    p.o.rotation.set(p.r.x * k, p.r.y * k, p.r.z * k);
    const s = Math.max(0.001, 1 - Math.max(0, k - 0.6) / 0.7);
    p.o.scale.setScalar(s);
    if (k > 1.3) p.o.visible = false;
  }
}
export const piece = (o, v, r) => ({ o, base: o.position.clone(), v: new THREE.Vector3(...v), r: new THREE.Vector3(...r) });

// ---------------------------------------------------------------- Draco Mothership
// A delta warship: a heavy hull plate, two armour plates and a command tower on top, three
// drives at the back. The reactor (the accent) sits under the armour; at half health the armour
// blows off and the reactor glows in the open.
const DELTA = [[0, 5.2], [4.6, -3.6], [1.6, -2.4], [0, -3.0], [-1.6, -2.4], [-4.6, -3.6]];
const DRACO = { hull: 0x46574b, armour: 0x56685b, trim: 0x8a9a7c, steel: 0x343c42, accent: 0xff7a2a, lights: 0x6dff7a };

export function makeMothership() {
  const group = new THREE.Group();
  const inner = new THREE.Group();
  group.add(inner);
  const hullMat = pbr({ vertexColors: true });
  const steelMat = pbr({ color: DRACO.steel, roughness: 0.45, metalness: 0.3 });
  const hotMat = new THREE.MeshStandardMaterial({ color: DRACO.accent, emissive: DRACO.accent, emissiveIntensity: 2.2, roughness: 0.4 });

  // the hull: base plate, wing fins, under-wing cannons, rear deck (one merged mesh)
  const hullGeo = mergeParts([
    part(plate(DELTA, 1, 0.5, 0.12), DRACO.hull, [0, -0.35, 0]),
    part(new THREE.BoxGeometry(0.14, 1.1, 1.2), DRACO.armour, [-4.15, 0.3, -3.2]),
    part(new THREE.BoxGeometry(0.14, 1.1, 1.2), DRACO.armour, [4.15, 0.3, -3.2]),
    part(latheZ([[0, -1.7], [0.15, -1.7], [0.15, -0.2], [0.26, 0], [0.26, 0.6], [0, 0.6]], 12), DRACO.steel, [-2.4, -0.55, 0.2], [Math.PI, 0, 0]),
    part(latheZ([[0, -1.7], [0.15, -1.7], [0.15, -0.2], [0.26, 0], [0.26, 0.6], [0, 0.6]], 12), DRACO.steel, [2.4, -0.55, 0.2], [Math.PI, 0, 0]),
    part(new THREE.BoxGeometry(2.4, 0.4, 1.4), DRACO.armour, [0, 0.35, -2.4]),
  ]);
  add(inner, hullGeo, hullMat, 0, 0, 0, 0.06);

  // the reactor, under the armour
  const core = new THREE.Group();
  core.position.set(0, 0.62, 0.5);
  inner.add(core);
  add(core, new THREE.SphereGeometry(0.62, 24, 16), hotMat);
  const rings = [0, 1].map((i) => {
    const r = add(core, new THREE.TorusGeometry(0.95 + i * 0.28, 0.07, 8, 48), steelMat, 0, 0, 0, 0.03);
    r.rotation.x = Math.PI / 2;
    return r;
  });

  // armour: a middle plate, a top plate with the command tower
  const mid = add(inner, mergeParts([
    part(plate(DELTA, 0.78, 0.3, 0.1), DRACO.armour, [0, 0, 0]),
    // a raised spine and rows of dark vents break up the big flat plate
    part(new THREE.BoxGeometry(0.35, 0.16, 5.2), DRACO.trim, [0, 0.5, 0.4]),
    ...[-1, 1].flatMap((sx) => [0, 1, 2].map((i) => part(new THREE.BoxGeometry(0.7, 0.06, 0.18), 0x1c2226, [sx * (1.0 + i * 0.5), 0.5, -1.0 - i * 0.45], [0, sx * 0.55, 0]))),
  ]), hullMat, 0, 0.4, 0.3, 0.05);
  const topGeo = mergeParts([
    part(plate(DELTA, 0.5, 0.26, 0.08), DRACO.armour, [0, 0, 0]),
    part(lathe([[0, 0], [0.95, 0], [0.95, 0.2], [0.74, 0.36], [0.74, 0.82], [0.55, 0.98], [0.5, 1.24], [0, 1.3]], 24), DRACO.hull, [0, 0.4, -0.9], [0, 0, 0], [1, 1, 1.25]),
    part(new THREE.TorusGeometry(0.75, 0.07, 6, 32), 0x111820, [0, 1.25, -0.9], [Math.PI / 2, 0, 0], [1, 1.25, 1]),
  ]);
  const top = add(inner, topGeo, hullMat, 0, 0.82, 0.6, 0.05);

  // three drives: lathed shells around glowing exhausts, turbines inside
  const drives = [];
  for (const [x, s] of [[-1.9, 0.8], [0, 1], [1.9, 0.8]]) {
    const d = new THREE.Group();
    d.position.set(x, 0.1, -3.1);
    d.scale.setScalar(s);
    inner.add(d);
    const shell = add(d, latheZ([[0.55, -1.2], [0.72, -1.05], [0.75, 0.6], [0.62, 1.2], [0.5, 1.25], [0.5, -1.15]], 24), steelMat, 0, 0, 0, 0.05);
    const turbine = add(d, new THREE.CylinderGeometry(0.46, 0.46, 0.08, 10).rotateX(Math.PI / 2), pbr({ color: 0xc9ccd2 }), 0, 0, 0.2);
    add(d, new THREE.CircleGeometry(0.48, 24).rotateY(Math.PI), hotMat, 0, 0, -1.22);
    drives.push({ shell, turbine });
  }
  // faction running lights on the wing tips and the sensor eye underneath
  const lightMat = glowMat(DRACO.lights, 3);
  for (const sx of [-1, 1]) add(inner, new THREE.SphereGeometry(0.11, 8, 6), lightMat, sx * 4.25, 0.9, -3.2);
  const eyeMat = new THREE.MeshBasicMaterial({ color: glow(0xff2a2a, 3) });
  const eye = add(inner, new THREE.SphereGeometry(0.7, 20, 12), eyeMat, 0, -0.45, 0.6);
  eye.scale.set(1, 0.45, 1);
  const beam = new THREE.Mesh(
    new THREE.ConeGeometry(2.2, 3.6, 24, 1, true),
    new THREE.MeshBasicMaterial({ color: glow(0xff4a3a, 1.2), transparent: true, opacity: 0.18, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })
  );
  beam.position.set(0, -2.2, 0.6);
  inner.add(beam);

  const armour = [
    piece(top, [1.5, 7, 2], [1.8, 0.6, -1.2]),
    piece(mid, [-1.2, 5, -1.5], [-1.1, 0.4, 0.9]),
    ...drives.map((d, i) => piece(d.shell, [(i - 1) * 0.8, 1.5, -5], [0.6, 0, (i - 1) * 1.4])),
  ];
  let brokeAt = -1;
  const update = (B, t) => {
    inner.rotation.z = Math.sin(B.t * 0.9) * 0.05;
    // a light pulse on hits: under steady fire a strong flash would wash the hull white
    const f = B.flash > 0 ? 0.18 : 0;
    hullMat.emissive.setRGB(f, f * 0.9, f * 0.8);
    eyeMat.color.set(0xff2a2a).multiplyScalar(2 + Math.sin(B.t * 5) * 1);
    beam.material.opacity = 0.12 + Math.sin(B.t * 3) * 0.06;
    core.rotation.y = t * 0.6;
    rings[0].rotation.y = t * 1.4;
    rings[1].rotation.x = Math.PI / 2 + Math.sin(t * 1.1) * 0.5;
    for (const d of drives) d.turbine.rotation.z = t * 9;
    if (B.broken) {
      if (brokeAt < 0) brokeAt = B.t;
      flyAway(armour, B.t - brokeAt);
      hotMat.emissiveIntensity = 2.6 + Math.sin(t * 7) * 0.4; // the exposed reactor burns
    }
  };
  return { group, inner, hullMat, eyeMat, beam, update, armoured: true };
}

// ---------------------------------------------------------------- Grey Abductor
// A lathe-turned saucer: armour panels round the rim hide the drive ring (the accent); a glass
// dome on top, a stepped tractor emitter underneath. At half health the rim panels blow off.
const GREY = { hull: 0xbcc5cf, panel: 0x8f98a3, steel: 0x4b525b, accent: 0x3dffc2 };

export function makeAbductor() {
  const group = new THREE.Group();
  const inner = new THREE.Group();
  group.add(inner);
  const hullMat = pbr({ color: GREY.hull, roughness: 0.45, metalness: 0.25 });
  const steelMat = pbr({ color: GREY.steel, roughness: 0.45, metalness: 0.3 });
  const panelMat = pbr({ color: GREY.panel, roughness: 0.5, metalness: 0.2 });
  const driveMat = new THREE.MeshStandardMaterial({ color: GREY.accent, emissive: GREY.accent, emissiveIntensity: 0.9, roughness: 0.4 });

  // the saucer body in one turned profile
  add(inner, lathe([[0, -0.55], [1.3, -0.55], [1.6, -0.42], [2.9, -0.14], [3.05, 0], [2.9, 0.14], [1.9, 0.38], [1.35, 0.5], [0, 0.5]], 48), hullMat, 0, 0, 0, 0.06);
  // the drive ring, inside the rim
  const drive = add(inner, new THREE.TorusGeometry(3.05, 0.16, 10, 64).rotateX(Math.PI / 2), driveMat);
  // twelve rim panels over it
  const panels = [];
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU;
    const p = add(inner, new THREE.BoxGeometry(1.5, 0.36, 0.24), panelMat, Math.cos(a) * 3.12, 0, Math.sin(a) * 3.12, 0.035);
    p.rotation.y = -a + Math.PI / 2;
    panels.push(piece(p, [Math.cos(a) * 6, 2.5, Math.sin(a) * 6], [1.5, 2.5, 1]));
  }
  // glass dome with a cyan light inside
  const glass = pbr({ color: 0x0d1820, roughness: 0.12, metalness: 0.3, transparent: true, opacity: 0.92 });
  const dome = add(inner, new THREE.SphereGeometry(1.2, 32, 16, 0, TAU, 0, Math.PI / 2), glass, 0, 0.48, 0, 0.04);
  dome.scale.y = 0.75;
  const domeMat = glowMat(GREY.accent, 1.2);
  add(inner, new THREE.SphereGeometry(0.35, 16, 10), domeMat, 0, 0.75, 0);
  // the stepped tractor emitter and its ring
  add(inner, lathe([[1.25, 0], [1.25, -0.2], [0.95, -0.3], [0.95, -0.5], [0.6, -0.62], [0, -0.62]], 32), steelMat, 0, -0.5, 0, 0.04);
  const emitter = add(inner, new THREE.TorusGeometry(0.62, 0.08, 8, 40).rotateX(Math.PI / 2), driveMat, 0, -1.1, 0);
  // three landing pods
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * TAU + 0.5;
    add(inner, lathe([[0, 0], [0.32, 0], [0.32, -0.2], [0.18, -0.42], [0, -0.45]], 16), steelMat, Math.cos(a) * 2.0, -0.38, Math.sin(a) * 2.0, 0.03);
  }
  // running lights circling on top
  const lights = new THREE.Group();
  inner.add(lights);
  const lightMat = glowMat(0x7dffd8, 3);
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * TAU;
    add(lights, new THREE.SphereGeometry(0.09, 8, 6), lightMat, Math.cos(a) * 2.55, 0.25, Math.sin(a) * 2.55);
  }
  const beamMat = new THREE.MeshBasicMaterial({ color: glow(0x7dffd8, 1.4), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  const beam = new THREE.Mesh(new THREE.ConeGeometry(2.6, 5, 32, 1, true), beamMat);
  beam.position.y = -2.6;
  group.add(beam);

  let brokeAt = -1;
  const update = (B, t) => {
    lights.rotation.y = t * 1.5;
    drive.rotation.y = -t * 2;
    const f = B.flash > 0 ? 0.18 : 0;
    hullMat.emissive.setRGB(f, f, f);
    const on = B.beam ? 0.35 + Math.sin(t * 20) * 0.08 : 0;
    beamMat.opacity += (on - beamMat.opacity) * 0.2;
    beam.position.y = -(B.y * 0.5);
    beam.scale.set(1, Math.max(0.2, B.y / 5), 1);
    emitter.scale.setScalar(1 + (B.beam ? Math.sin(t * 20) * 0.08 : 0));
    domeMat.color.set(B.hp < B.max * 0.5 ? 0xff5a7a : GREY.accent).multiplyScalar(1.2 + Math.sin(t * 4) * 0.3);
    if (B.broken) {
      if (brokeAt < 0) brokeAt = B.t;
      flyAway(panels, B.t - brokeAt);
      driveMat.emissiveIntensity = 1.25 + Math.sin(t * 9) * 0.25; // the bare drive ring overheats
    }
  };
  return { group, inner, update, armoured: true };
}

// ---------------------------------------------------------------- the player's light-ship (map)
// Nose to +z. Returns the parts the map animates: body (banks) and engine (glow). Its look (shiplook.js,
// data.js SHIP: the paint, the wings, the trail's engine colour) is the player's; none: ivory and gold.
const mirrorOutline = (half) => [...half, ...half.slice(1, -1).reverse().map(([x, y]) => [-x, y])];
export function makeLightShip(look = null) {
  const P = (look && look.paint) || { body: 0xeef3fa, trim: 0xe0b85c, glass: 0x6fe7ff };
  const wing = (look && look.wing) || 'swept';
  const eng = (look && look.trail && look.trail.engine) || 0xffb86b;
  const ship = new THREE.Group();
  const body = new THREE.Group();
  ship.add(body);
  const hull = pbr({ color: P.body, roughness: 0.45, metalness: 0.25 });
  const trim = pbr({ color: P.trim, roughness: 0.45, metalness: 0.4 });
  // fuselage, turned: nose forward
  add(body, lathe([[0, -0.5], [0.11, -0.5], [0.16, -0.38], [0.18, -0.08], [0.15, 0.22], [0.08, 0.42], [0, 0.52]], 20).rotateX(Math.PI / 2), hull, 0, 0, 0, 0.012);
  // the wings (one plate each, outlines mirrored), and where their tips carry the nacelles
  let tips = [[0.6, -0.33]];
  if (wing === 'delta') {
    add(body, plate([[0, 0.34], [0.56, -0.4], [0.2, -0.36], [0, -0.3], [-0.2, -0.36], [-0.56, -0.4]], 1, 0.03, 0.012), trim, 0, -0.04, -0.02, 0.012);
    tips = [[0.52, -0.36]];
  } else if (wing === 'crescent') {
    add(body, plate(mirrorOutline([[0, 0.14], [0.3, 0.06], [0.56, -0.12], [0.7, -0.44], [0.52, -0.3], [0.26, -0.24], [0, -0.26]]), 1, 0.03, 0.012), trim, 0, -0.04, -0.02, 0.012);
    tips = [[0.68, -0.42]];
  } else if (wing === 'twin') {
    const half = [[0, 0.1], [0.5, -0.22], [0.47, -0.3], [0, -0.2], [-0.47, -0.3], [-0.5, -0.22]];
    add(body, plate(half, 1, 0.025, 0.01), trim, 0, -0.08, -0.04, 0.01);
    add(body, plate(half, 0.82, 0.025, 0.01), trim, 0, 0.08, -0.12, 0.01);
    for (const sx of [-1, 1]) add(body, new THREE.BoxGeometry(0.025, 0.16, 0.06), hull, sx * 0.34, 0, -0.18, 0.006);
    tips = [[0.47, -0.3]];
  } else if (wing === 'halo') {
    // a ring wing round the fuselage, on four struts, and short fins
    const ring = add(body, new THREE.TorusGeometry(0.4, 0.035, 8, 40), trim, 0, 0, -0.22, 0.01);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * TAU + Math.PI / 4;
      const st = add(body, new THREE.BoxGeometry(0.02, 0.26, 0.05), hull, Math.cos(a) * 0.27, Math.sin(a) * 0.27, -0.22, 0.004);
      st.rotation.z = a - Math.PI / 2;
    }
    void ring;
    add(body, plate([[0, 0.05], [0.24, -0.2], [0, -0.16], [-0.24, -0.2]], 1, 0.02, 0.008), trim, 0, -0.02, -0.06, 0.008);
    tips = [];
  } else {
    add(body, plate([[0, 0.12], [0.64, -0.3], [0.6, -0.4], [0, -0.26], [-0.6, -0.4], [-0.64, -0.3]], 1, 0.03, 0.012), trim, 0, -0.04, -0.02, 0.012);
  }
  for (const [tx, tz] of tips) for (const sx of [-1, 1]) {
    add(body, lathe([[0, -0.14], [0.05, -0.12], [0.05, 0.1], [0, 0.14]], 10).rotateX(Math.PI / 2), hull, sx * tx, -0.02, tz, 0.01);
    add(body, new THREE.SphereGeometry(0.035, 6, 5), glowMat(eng, 3), sx * tx, -0.02, tz - 0.15);
  }
  // cockpit glass and the engine (the accent)
  const cockpit = add(body, new THREE.SphereGeometry(0.1, 14, 10), glowMat(P.glass, 2.2), 0, 0.1, 0.14);
  cockpit.scale.set(1, 0.7, 1.7);
  const engine = add(body, new THREE.SphereGeometry(0.13, 12, 8), glowMat(eng, 3), 0, 0, -0.52);
  engine.scale.set(1, 1, 1.5);
  return { ship, body, engine };
}

// ---------------------------------------------------------------- map traffic
// Small machined hulls for the ships that fly between gates: Draco wedges, Nibiru gold, Grey saucers.
export function makeTrafficHull(kind) {
  const body = new THREE.Group();
  let engineColor, ring = null;
  if (kind === 'draco') {
    const hull = pbr({ vertexColors: true, roughness: 0.55, metalness: 0.45 });
    add(body, mergeParts([
      part(plate(DELTA, 0.17, 0.1, 0.02), DRACO.hull, [0, -0.06, 0]),
      part(plate(DELTA, 0.1, 0.06, 0.015), DRACO.armour, [0, 0.06, 0.05]),
      part(new THREE.BoxGeometry(0.22, 0.12, 0.3), DRACO.armour, [0, 0.08, -0.32]),
    ]), hull, 0, 0, 0, 0.018);
    for (const sx of [-1, 1]) add(body, new THREE.SphereGeometry(0.045, 6, 5), glowMat(DRACO.lights, 3), sx * 0.72, 0.02, -0.58);
    engineColor = 0x6dff7a;
  } else if (kind === 'gold') {
    const hull = pbr({ color: 0xd9ac55, roughness: 0.45, metalness: 0.8 });
    add(body, lathe([[0, -0.6], [0.12, -0.55], [0.17, -0.2], [0.15, 0.3], [0.07, 0.55], [0, 0.62]], 14).rotateX(Math.PI / 2), hull, 0, 0, 0, 0.015);
    add(body, plate([[0, 0.1], [0.62, -0.3], [0.56, -0.4], [0, -0.22], [-0.56, -0.4], [-0.62, -0.3]], 1, 0.03, 0.01), hull, 0, -0.03, -0.1, 0.012);
    engineColor = 0xffb84d;
  } else {
    const hull = pbr({ color: GREY.hull, roughness: 0.45, metalness: 0.6 });
    add(body, lathe([[0, -0.1], [0.24, -0.1], [0.5, -0.03], [0.55, 0], [0.5, 0.03], [0.3, 0.08], [0, 0.09]], 24), hull, 0, 0, 0, 0.015);
    add(body, new THREE.SphereGeometry(0.2, 14, 8, 0, TAU, 0, Math.PI / 2), glowMat(GREY.accent, 1.2), 0, 0.08, 0).scale.y = 0.7;
    ring = new THREE.Group();
    body.add(ring);
    const lm = glowMat(0x7dffd8, 3);
    for (let i = 0; i < 8; i++) add(ring, new THREE.SphereGeometry(0.045, 6, 5), lm, Math.cos((i / 8) * TAU) * 0.5, 0.02, Math.sin((i / 8) * TAU) * 0.5);
    engineColor = 0x7dffd8;
  }
  return { body, engineColor, ring };
}
