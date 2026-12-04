// The look of a boss fight's big moments, drawn in code:
// - the duel ring: a wall of light that rises round the hero and the final boss
// - phases: the boss glows hotter, sparks and burns, and pieces of it break away
// - essence: when a boss falls, what lived in it (fire, signal, soul, spark…) rises out of
//   the wreck and flies into the hero; when the hero falls, their light rises to the sky
import * as THREE from 'three';
import { glow, softDot, rand, shuffle, easeOut, easeOutBack, lerp, TAU } from './util.js';

// what each boss lets go of when it falls
export const ESSENCE = {
  warlord: { name: 'Draco fire', c: 0x6dff7a, c2: 0xe6ff9a, form: 'flame' },
  abductor: { name: 'Grey signal', c: 0x8ff6ff, c2: 0xffffff, form: 'spark' },
  mothership: { name: 'Reactor heart', c: 0xff6a3a, c2: 0xffd27a, form: 'core' },
  praetor: { name: 'Hive soul', c: 0xd8ff5a, c2: 0xf4ffc0, form: 'wings' },
  seer: { name: 'Seer’s mind', c: 0xb9a6ff, c2: 0x8ff6ff, form: 'wings' },
  queen: { name: 'Mother soul', c: 0xffb84a, c2: 0xffe8b0, form: 'wings' },
  sentinel: { name: 'Solar spark', c: 0xffd27a, c2: 0xffffff, form: 'star' },
  shadow: { name: 'Your reflection', c: 0xb070ff, c2: 0xeadcff, form: 'wisp' },
  overseer: { name: 'The Overseer’s mind', c: 0x8ff6ff, c2: 0xffffff, form: 'star' },
  broker: { name: 'The Belt’s three stars', c: 0xcfe0ff, c2: 0xff8fa0, form: 'star' },
  engine: { name: 'The grief of Maldek, set free', c: 0xd88aff, c2: 0xcfe2ff, form: 'core' },
  magister: { name: 'The Belt’s three suns', c: 0x5c8cff, c2: 0xdfe8ff, form: 'star' },
  herald: { name: 'Nibiru’s ember', c: 0xff6a2a, c2: 0xffd27a, form: 'core' },
  wanderking: { name: 'The ember heart of Nibiru', c: 0xff7a3a, c2: 0xfff2d0, form: 'core' },
  solheart: { name: 'The dome’s own heart, set free', c: 0xfff2d0, c2: 0xff2a48, form: 'star' },
};

// ------------------------------------------------------------------ the duel ring
let _wallTex = null;
function wallTex() {
  if (_wallTex) return _wallTex;
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 128;
  const g = c.getContext('2d');
  // bright at the foot, fading up; thin brighter streaks give it a woven, shimmering look
  const v = g.createLinearGradient(0, 128, 0, 0);
  v.addColorStop(0, 'rgba(255,255,255,1)');
  v.addColorStop(0.25, 'rgba(255,255,255,0.45)');
  v.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = v;
  g.fillRect(0, 0, 64, 128);
  g.globalCompositeOperation = 'destination-in';
  const h = g.createLinearGradient(0, 0, 64, 0);
  for (let i = 0; i <= 8; i++) h.addColorStop(i / 8, i % 2 ? 'rgba(255,255,255,0.55)' : 'rgba(255,255,255,1)');
  g.fillStyle = h;
  g.fillRect(0, 0, 64, 128);
  _wallTex = new THREE.CanvasTexture(c);
  _wallTex.wrapS = THREE.RepeatWrapping;
  _wallTex.repeat.set(18, 1);
  _wallTex.colorSpace = THREE.SRGBColorSpace;
  return _wallTex;
}

export function makeDuelRing(scene, R, color = 0xffd27a) {
  const group = new THREE.Group();
  const tex = wallTex().clone();
  tex.needsUpdate = true;
  const wall = new THREE.Mesh(
    new THREE.CylinderGeometry(R, R, 3, 96, 1, true),
    new THREE.MeshBasicMaterial({ map: tex, color: glow(color, 1.5), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }),
  );
  const floor = new THREE.Mesh(
    new THREE.RingGeometry(R - 0.22, R + 0.12, 128).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: glow(color, 2.4), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }),
  );
  floor.position.y = 0.06;
  group.add(wall, floor);
  scene.add(group);
  return {
    group,
    // k: 0 (gone) … 1 (risen)
    set(k, clock) {
      const e = easeOut(Math.max(0, Math.min(1, k)));
      wall.scale.y = 0.05 + 0.95 * e;
      wall.position.y = 1.5 * wall.scale.y;
      wall.material.opacity = 0.5 * e * (0.85 + 0.15 * Math.sin(clock * 3));
      floor.material.opacity = 0.95 * e;
      tex.offset.x = clock * 0.03;
    },
    dispose() {
      scene.remove(group);
      wall.geometry.dispose();
      wall.material.dispose();
      floor.geometry.dispose();
      floor.material.dispose();
      tex.dispose();
    },
  };
}

// ------------------------------------------------------------------ phases: heat and broken pieces
// the boss's lit materials, with their own glow, so heat can be laid over them and taken off again
export function collectHeat(group) {
  const out = [];
  group.traverse((o) => {
    if (!o.isMesh || o.userData.outline) return;
    for (const mt of [].concat(o.material)) if (mt && mt.emissive && !out.some((h) => h.m === mt)) out.push({ m: mt, e0: mt.emissive.clone() });
  });
  return out;
}
export function resetHeat(B) {
  if (B.heat) for (const h of B.heat) h.m.emissive.copy(h.e0);
}
// phase 2 smoulders; phase 3 burns with a heartbeat
export function applyHeat(B, clock) {
  if (!B.heat || B.phaseN < 2) return;
  const k = B.phaseN >= 3 ? 0.45 + 0.55 * Math.pow(Math.max(0, Math.sin(clock * 6.5)), 3) : 0.22 + 0.08 * Math.sin(clock * 3);
  for (const h of B.heat) {
    h.m.emissive.r += 0.42 * k;
    h.m.emissive.g += 0.07 * k;
    h.m.emissive.b += 0.01 * k;
  }
}

// ------------------------------------------------------------------ lighter boss models
// A boss is built from many separate pieces (14 to 110), each its own draw call, twice with shadows.
// The pieces that never move on their own are merged, per parent, when they look the same (a
// material that ever changes keeps its own pieces, so flashes, heat and every glow still show). What moves is found by
// watching, since a model animates its pieces from inside its own update: a few updates are run
// first, and whatever they move, turn, size or hide is left alone. After that, should the update
// ever change a merged piece (a rare attack, a late phase), that piece's merge is undone at once and
// its pieces are drawn on their own again. A piece a phase breaks away is taken out the same way.
const _plain = THREE.Object3D.prototype.onBeforeRender;
const T11 = (o) => [o.position.x, o.position.y, o.position.z, o.quaternion.x, o.quaternion.y, o.quaternion.z, o.quaternion.w, o.scale.x, o.scale.y, o.scale.z, o.visible ? 1 : 0];
const same = (o, s) => {
  const p = o.position, q = o.quaternion, c = o.scale, E = 1e-6;
  return Math.abs(p.x - s[0]) < E && Math.abs(p.y - s[1]) < E && Math.abs(p.z - s[2]) < E && Math.abs(q.x - s[3]) < E && Math.abs(q.y - s[4]) < E &&
    Math.abs(q.z - s[5]) < E && Math.abs(q.w - s[6]) < E && Math.abs(c.x - s[7]) < E && Math.abs(c.y - s[8]) < E && Math.abs(c.z - s[9]) < E && (o.visible ? 1 : 0) === s[10];
};
// a material's changing values (what a flash, a heat or a phase would touch)
const M8 = (mt) => [mt.color ? mt.color.r : 0, mt.color ? mt.color.g : 0, mt.color ? mt.color.b : 0, mt.emissive ? mt.emissive.r : 0, mt.emissive ? mt.emissive.g : 0, mt.emissive ? mt.emissive.b : 0, mt.emissiveIntensity ?? 0, mt.opacity ?? 1, mt.visible ? 1 : 0];
const sameM = (mt, s) => { const v = M8(mt); for (let i = 0; i < 9; i++) if (Math.abs(v[i] - s[i]) > 1e-6) return false; return true; };
const fnId = new WeakMap();
let fnN = 0;
const idOf = (f) => (f ? fnId.get(f) || (fnId.set(f, ++fnN), fnN) : 0);
// what a material looks like, for one that never changes: pieces that look the same are drawn as one
const lookOf = (mt) => [mt.type, M8(mt).map((x) => x.toFixed(4)).join(','), mt.roughness, mt.metalness, mt.vertexColors, mt.flatShading, mt.transparent, mt.side, mt.blending, mt.depthWrite, mt.depthTest,
  mt.fog, mt.toneMapped, mt.wireframe, mt.alphaTest, mt.map ? mt.map.uuid : '', mt.emissiveMap ? mt.emissiveMap.uuid : '', idOf(mt.onBeforeCompile), mt.customProgramCacheKey ? mt.customProgramCacheKey() : ''].join('|');
function mergeParts(list, mats) {
  const m = list[0].material;
  let names = Object.keys(list[0].geometry.attributes);
  for (const o of list) names = names.filter((n) => o.geometry.attributes[n] && o.geometry.attributes[n].itemSize === list[0].geometry.attributes[n].itemSize);
  if (!m.map) names = names.filter((n) => n !== 'uv');
  if (!names.includes('position') || !names.includes('normal') || (m.vertexColors && !names.includes('color'))) return null;
  const indexed = list.every((o) => o.geometry.index);
  const geos = list.map((o, i) => {
    const g = o.geometry.clone().applyMatrix4(mats[i]);
    return indexed ? g : g.index ? g.toNonIndexed() : g;
  });
  // (where each piece's corners lie in the merged one: a piece that breaks away is folded out of it)
  const ranges = [];
  let v0 = 0;
  for (const g of geos) {
    ranges.push([v0, g.attributes.position.count]);
    v0 += g.attributes.position.count;
  }
  const out = new THREE.BufferGeometry();
  for (const n of names) {
    const size = geos[0].attributes[n].itemSize, arr = new Float32Array(geos.reduce((s, g) => s + g.attributes[n].count * size, 0));
    let at = 0;
    for (const g of geos) {
      const a = g.attributes[n];
      for (let i = 0; i < a.count; i++) for (let j = 0; j < size; j++) arr[at++] = a.getComponent(i, j);
    }
    out.setAttribute(n, new THREE.BufferAttribute(arr, size, geos[0].attributes[n].normalized));
  }
  if (indexed) {
    const total = geos.reduce((s, g) => s + g.index.count, 0), verts = geos.reduce((s, g) => s + g.attributes.position.count, 0);
    const idx = verts > 65535 ? new Uint32Array(total) : new Uint16Array(total);
    let at = 0, base = 0;
    for (const g of geos) {
      for (let i = 0; i < g.index.count; i++) idx[at++] = g.index.getX(i) + base;
      base += g.attributes.position.count;
    }
    out.setIndex(new THREE.BufferAttribute(idx, 1));
  }
  for (const g of geos) g.dispose();
  out.computeBoundingSphere();
  out.computeBoundingBox();
  const mesh = new THREE.Mesh(out, m);
  const o0 = list[0];
  mesh.renderOrder = o0.renderOrder;
  mesh.castShadow = o0.castShadow;
  mesh.receiveShadow = o0.receiveShadow;
  mesh.frustumCulled = o0.frustumCulled;
  mesh.userData.bossMerged = true;
  mesh.userData.ranges = ranges;
  if (o0.userData.outline) mesh.userData.outline = o0.userData.outline;
  return mesh;
}
// (a piece merged away stays where it is, on a layer no camera draws: its children, a phase that
// breaks it off, and an undone merge all find it in its place)
const HIDE = 31;
// a merge undone: its pieces drawn on their own again
function unmerge(k, why = 'watch') {
  if (k.off) return;
  k.off = true;
  k.why = why;
  k.root.remove(k.mesh);
  for (const p of k.parts) {
    p.o.layers.mask = p.layers;
    p.o.castShadow = p.o.castShadow || k.mesh.castShadow;
    delete p.o.userData.bossBucket;
  }
  k.mesh.geometry.dispose();
}
// one piece taken out of its merge (it breaks away): its corners folded into a point, so the rest
// stays drawn as one; the piece itself back on its own layer, to be cloned and hidden as before
function foldOut(o) {
  const k = o.userData.bossBucket;
  if (!k || k.off) return;
  const i = k.parts.findIndex((p) => p.o === o);
  if (i < 0) return;
  const [start, count] = k.mesh.userData.ranges[i], pos = k.mesh.geometry.attributes.position;
  const x = pos.getX(start), y = pos.getY(start), z = pos.getZ(start);
  for (let v = start; v < start + count; v++) pos.setXYZ(v, x, y, z);
  pos.needsUpdate = true;
  const p = k.parts[i];
  o.layers.mask = p.layers;
  delete o.userData.bossBucket;
  k.parts.splice(i, 1);
  k.mesh.userData.ranges.splice(i, 1);
  // (it will be hidden: the watch no longer looks at it)
  k.watch = k.watch.filter((w) => w.o !== o);
}
export function bakeBoss(m) {
  if (!m || !m.group || m.bakeBuckets) return m;
  const G = m.group, nodes = [];
  G.traverse((o) => nodes.push(o));
  const before = new Map(nodes.map((o) => [o, T11(o)]));
  const moved = new Set();
  const mats = new Map(), live = new Set();
  for (const o of nodes) if (o.isMesh && o.material && !Array.isArray(o.material) && !mats.has(o.material)) mats.set(o.material, M8(o.material));
  const setM = (mt, v) => {
    if (mt.color) mt.color.setRGB(v[0], v[1], v[2]);
    if (mt.emissive) mt.emissive.setRGB(v[3], v[4], v[5]);
    if (mt.emissiveIntensity !== undefined) mt.emissiveIntensity = v[6];
    mt.opacity = v[7];
    mt.visible = !!v[8];
  };
  // the probe: the model's own update at a few moments, phases and flashes
  if (typeof m.update === 'function') {
    const B = { kind: '', t: 0, hp: 100, max: 100, phaseN: 1, flash: 0, act: null, beam: null, x: 0, y: 0, z: 0, yaw: 0, enter: 0, dead: false, active: true, guard: 0 };
    try {
      for (const [t, ph, fl] of [[0.3, 1, 0], [1.7, 1, 0.05], [3.1, 2, 0], [5.9, 3, 0.05], [8.4, 3, 0]]) {
        // (not broken: the armour that flies off at the second phase stays merged until then, and the
        // watch hands it back as it goes)
        Object.assign(B, { t, phaseN: ph, flash: fl, hp: 100 - ph * 30 });
        m.update(B, t);
        for (const o of nodes) if (!moved.has(o) && !same(o, before.get(o))) moved.add(o);
        for (const [mt, v] of mats) if (!live.has(mt) && !sameM(mt, v)) live.add(mt);
      }
    } catch (e) { /* an update that needs a real fight: the watch below still guards it */ }
    for (const o of nodes) {
      const s = before.get(o);
      o.position.set(s[0], s[1], s[2]);
      o.quaternion.set(s[3], s[4], s[5], s[6]);
      o.scale.set(s[7], s[8], s[9]);
      o.visible = !!s[10];
    }
    for (const [mt, v] of mats) setM(mt, v);
  }
  // each still piece goes to the nearest part above it that moves (or the model itself): everything
  // between them is still, so it can be drawn there as one with the pieces that look like it
  G.updateMatrixWorld(true);
  const inv = new THREE.Matrix4(), groups = new Map();
  for (const o of nodes) {
    if (!o.isMesh || o === G || o.isInstancedMesh || o.isSkinnedMesh || moved.has(o)) continue;
    const mt = o.material, g = o.geometry;
    if (!mt || Array.isArray(mt) || g.groups.length > 1 || g.drawRange.start || g.drawRange.count !== Infinity || Object.keys(g.morphAttributes).length || o.onBeforeRender !== _plain) continue;
    const path = [o];
    let r = o.parent, ok = o.visible;
    while (r && r !== G && !moved.has(r)) {
      if (!r.visible) ok = false;
      path.push(r);
      r = r.parent;
    }
    if (!ok || !r) continue;
    const key = r.uuid + '|' + (live.has(mt) || mt.isShaderMaterial ? 'm:' + mt.uuid : lookOf(mt)) + '|' + o.renderOrder + '|' + o.layers.mask + '|' + o.castShadow + o.receiveShadow + o.frustumCulled + '|' + !!g.index + '|' + !!o.userData.outline;
    if (!groups.has(key)) groups.set(key, { root: r, list: [], paths: [] });
    const B = groups.get(key);
    B.list.push(o);
    B.paths.push(path);
  }
  const buckets = [];
  for (const { root, list, paths } of groups.values()) {
    if (list.length < 2) continue;
    inv.copy(root.matrixWorld).invert();
    const rel = list.map((o) => new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld));
    const mesh = mergeParts(list, rel);
    if (!mesh) continue;
    const watch = new Map();
    for (const p of paths) for (const o of p) if (!watch.has(o)) watch.set(o, T11(o));
    const k = { root, mesh, off: false, parts: list.map((o) => ({ o, layers: o.layers.mask, mt: o.material, ms: M8(o.material) })), watch: [...watch].map(([o, s]) => ({ o, s })) };
    for (const o of list) {
      o.layers.set(HIDE);
      o.userData.bossBucket = k;
    }
    root.add(mesh);
    buckets.push(k);
  }
  m.bakeBuckets = buckets;
  // the watch: should the update ever change a merged piece, or anything between it and where it is
  // drawn, that merge is undone at once
  if (buckets.length && typeof m.update === 'function') {
    const up = m.update;
    m.update = function (B, clock) {
      up.call(this, B, clock);
      for (const k of buckets) {
        if (k.off) continue;
        let bad = '';
        for (const w of k.watch) if (!same(w.o, w.s)) { bad = 'moved ' + (w.o.isMesh ? 'piece' : 'group') + (w.o.visible ? '' : ' hidden'); break; }
        // (a piece drawn in the merge's own material shows any change to it already: only a piece
        // merged by its look, whose own material then changes, needs drawing on its own again)
        if (!bad) for (const p of k.parts) if (p.mt !== k.mesh.material && !sameM(p.mt, p.ms)) { bad = 'colour'; break; }
        // (why and when, for a test to read)
        if (bad) unmerge(k, bad + ' · ' + (B.dead ? 'dead' : 'phase ' + (B.phaseN || 1) + (B.act ? ' ' + B.act.type : '') + (B.beam ? ' beam' : '') + (B.guard > 0 ? ' guard' : '')));
      }
    };
  }
  return m;
}

const _v = new THREE.Vector3(), _box = new THREE.Box3(), _q = new THREE.Quaternion(), _s = new THREE.Vector3();
// pieces of the boss break away: copies fly off and tumble to the ground; the originals hide
// (a piece that was merged with others is one of the choices too: its merge is undone first)
export function breakOff(m, B, n) {
  const g = B.model.group;
  g.updateMatrixWorld(true);
  _box.setFromObject(g);
  const size = _box.getSize(_v).length();
  const cands = [];
  const look = (o) => {
    if (!o.isMesh || o.isInstancedMesh || o.userData.outline || o.userData.broke || o.userData.bossMerged || !o.visible) return;
    const mt = Array.isArray(o.material) ? o.material[0] : o.material;
    if (!mt || mt.transparent || mt.blending === THREE.AdditiveBlending) return;
    if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
    o.matrixWorld.decompose(_v, _q, _s);
    const r = o.geometry.boundingSphere.radius * Math.max(_s.x, _s.y, _s.z);
    if (r < size * 0.035 || r > size * 0.2) return;
    cands.push(o);
  };
  g.traverse(look);
  const cx = B.x, cy = B.flying ? B.y : 1.4, cz = B.z;
  for (const o of shuffle(cands).slice(0, n)) {
    o.traverse((p) => p.userData.bossBucket && foldOut(p)); // (its outline too)
    // (it is about to be hidden: no merge watches it or anything on it any more)
    const sub = new Set();
    o.traverse((p) => sub.add(p));
    for (const k of B.model.bakeBuckets || []) if (!k.off) k.watch = k.watch.filter((w) => !sub.has(w.o));
    const c = o.clone(); // its ink outline comes along (it is a child)
    o.matrixWorld.decompose(c.position, c.quaternion, c.scale);
    m.scene.add(c);
    o.visible = false;
    o.userData.broke = true;
    const dx = c.position.x - cx, dz = c.position.z - cz, d = Math.hypot(dx, dz) || 1;
    m.debris.push({
      o: c, t: 0, s0: c.scale.clone(),
      vx: (dx / d) * rand(3, 6) + rand(-1, 1), vy: rand(3.5, 7) + (c.position.y > cy ? 2 : 0), vz: (dz / d) * rand(3, 6) + rand(-1, 1),
      sx: rand(-7, 7), sy: rand(-7, 7), sz: rand(-7, 7), bounced: false,
    });
    m.particles.burst(c.position.x, c.position.y, c.position.z, 0xffc070, 8, 5, 0.12, 0.5, 3);
  }
}

export function updateDebris(m, dt) {
  if (!m.debris.length) return;
  for (const d of m.debris) {
    d.t += dt;
    const o = d.o;
    d.vy -= 20 * dt;
    o.position.x += d.vx * dt;
    o.position.y += d.vy * dt;
    o.position.z += d.vz * dt;
    if (o.position.y < 0.25) {
      o.position.y = 0.25;
      d.vy = d.bounced ? 0 : -d.vy * 0.35;
      d.vx *= 0.55;
      d.vz *= 0.55;
      d.sx *= 0.5;
      d.sy *= 0.5;
      d.sz *= 0.5;
      if (!d.bounced) m.particles.burst(o.position.x, 0.3, o.position.z, m.dustColor || 0x9a8a70, 5, 3, 0.15, 0.5, 1);
      d.bounced = true;
    }
    o.rotation.x += d.sx * dt;
    o.rotation.y += d.sy * dt;
    o.rotation.z += d.sz * dt;
    // smoulder, then shrink away
    if (Math.random() < dt * 4) m.particles.burst(o.position.x, o.position.y + 0.2, o.position.z, 0xff8a3a, 1, 1, 0.08, 0.5, 2);
    if (d.t > 2.4) o.scale.copy(d.s0).multiplyScalar(Math.max(0.001, 1 - (d.t - 2.4) / 0.6));
    if (d.t > 3) {
      m.scene.remove(o);
      d.done = true;
    }
  }
  m.debris = m.debris.filter((d) => !d.done);
}

// sparks (phase 2) and flames (phase 3) pour from a wounded boss
export function smoulder(m, B, dt) {
  if (B.dead || B.phaseN < 2) return;
  const yC = B.flying ? B.y : 1.5, r = B.r * 0.8;
  const n = B.phaseN >= 3 ? 22 : 7;
  let acc = (B.emberAcc || 0) + dt * n;
  while (acc >= 1) {
    acc -= 1;
    const a = rand(0, TAU), rr = rand(0.2, r);
    const fire = B.phaseN >= 3 && Math.random() < 0.6;
    m.particles.burst(B.x + Math.cos(a) * rr, yC + rand(-0.6, 1.4), B.z + Math.sin(a) * rr, fire ? 0xff5a2a : 0xffb060, 1, fire ? 1.2 : 3, fire ? 0.2 : 0.1, fire ? 0.6 : 0.45, fire ? 4 : 3);
  }
  B.emberAcc = acc;
}

// ------------------------------------------------------------------ essence
function sprite(color, k, s, op = 1) {
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: softDot(), color: glow(color, k), transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false }));
  sp.scale.setScalar(s);
  return sp;
}

function makeEssenceBody(E, size) {
  const g = new THREE.Group();
  const core = new THREE.Mesh(new THREE.SphereGeometry(0.32, 16, 12), new THREE.MeshBasicMaterial({ color: glow(E.c2, 2.4) }));
  const halo = sprite(E.c, 1.5, 1.9);
  const haze = sprite(E.c, 0.7, 3.4, 0.25);
  g.add(haze, halo, core);
  const parts = { core, halo, haze, extra: [] };
  if (E.form === 'flame') {
    // a tongue of fire: tall soft shapes that flicker
    for (let i = 0; i < 3; i++) {
      const f = sprite(i ? E.c : E.c2, 1.3, 1);
      f.position.y = 0.5 + i * 0.25;
      parts.extra.push(f);
      g.add(f);
    }
  } else if (E.form === 'core') {
    // a reactor heart in two spinning rings
    for (let i = 0; i < 2; i++) {
      const t = new THREE.Mesh(new THREE.TorusGeometry(0.85 + i * 0.3, 0.04, 6, 48), new THREE.MeshBasicMaterial({ color: glow(i ? E.c : E.c2, 2.6), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
      parts.extra.push(t);
      g.add(t);
    }
  } else if (E.form === 'wings') {
    // a soul with two wings of light
    for (const sgn of [-1, 1]) {
      const w = sprite(E.c, 1.3, 1);
      w.userData.sgn = sgn;
      parts.extra.push(w);
      g.add(w);
    }
  } else if (E.form === 'star') {
    // a four-pointed star that turns
    for (let i = 0; i < 2; i++) {
      const s = sprite(E.c2, 1.8, 1);
      s.material.rotation = i * Math.PI * 0.5;
      parts.extra.push(s);
      g.add(s);
    }
  }
  g.scale.setScalar(size);
  return { g, parts };
}

// a boss's essence (toHero) or a fallen hero's light (ascend)
export function spawnEssence(m, o) {
  const E = o.E || ESSENCE[o.kind] || ESSENCE.mothership;
  const { g, parts } = makeEssenceBody(E, o.size || 1);
  g.position.set(o.x, o.y, o.z);
  g.scale.multiplyScalar(0.01);
  m.scene.add(g);
  const es = { E, g, parts, t: 0, x0: o.x, y0: o.y, z0: o.z, size: o.size || 1, mode: o.mode || 'toHero', label: o.label };
  if (es.mode === 'ascend') {
    // a column of light the hero's light climbs
    const col = new THREE.Mesh(
      new THREE.CylinderGeometry(0.45, 0.85, 30, 24, 1, true),
      new THREE.MeshBasicMaterial({ map: wallTex(), color: glow(E.c, 1.4), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }),
    );
    col.position.set(o.x, 15, o.z);
    m.scene.add(col);
    es.col = col;
  }
  m.essences.push(es);
  return es;
}

export function updateEssences(m, dt) {
  if (!m.essences.length) return;
  const P = m.player, clock = m.clock;
  for (const es of m.essences) {
    es.t += dt;
    const { g, parts, E } = es, t = es.t;
    let x = es.x0, y = es.y0, z = es.z0, s = 1;
    if (es.mode === 'toHero') {
      // it tears free of the wreck, arcs across to the hero, then circles them, closing in
      // (the end shot closes in on the hero, so most of its flight happens near them)
      const top = 2.6;
      if (t < 0.35) {
        const k = t / 0.35;
        y = es.y0 + k * 1;
        s = easeOutBack(k);
      } else if (t < 1.15) {
        const k = (t - 0.35) / 0.8, e = k * k * (3 - 2 * k);
        x = lerp(es.x0, P.x + 1.6, e);
        z = lerp(es.z0, P.z, e);
        y = lerp(es.y0 + 1, top, e) + Math.sin(k * Math.PI) * 2.2;
        s = 1 + Math.sin(t * 9) * 0.12;
      } else {
        const k = Math.min(1, (t - 1.15) / 0.65);
        const a = k * TAU * 1.6, r = 1.6 * (1 - k * k);
        x = P.x + Math.cos(a) * r;
        z = P.z + Math.sin(a) * r;
        y = lerp(top, 1.2, k);
        s = 1 - k * 0.45;
      }
      // its trail
      if (Math.random() < 0.9) m.particles.burst(x, y, z, E.c, t > 1.15 ? 2 : 1, 1.5, 0.12 * es.size, 0.45, 0.5);
      if (E.form === 'spark' && Math.random() < dt * 14) {
        const a = rand(0, TAU), r = rand(1.2, 2.4) * es.size;
        m.lightning.add([[x, y, z], [x + Math.cos(a) * r, y + rand(-1, 1), z + Math.sin(a) * r]], 0.1);
      }
      if (t >= 1.8 && !es.hit) {
        es.hit = true;
        es.done = true;
        // the hero takes it in (gently once the stage is won, so the hero stays in sight)
        const won = m.phase === 'won';
        m.particles.burst(P.x, 1.2, P.z, E.c, won ? 18 : 46, 9, 0.16, 0.7, 4);
        m.particles.burst(P.x, 1.2, P.z, E.c2, won ? 6 : 20, 5, 0.12, 0.6, 6);
        m.rings.spawn(P.x, P.z, 4.5, E.c, 0.6);
        m.rings.spawn(P.x, P.z, 2.2, E.c2, 0.4);
        m.app.flash(won ? 0.12 : 0.35);
        m.app.sfx.play('evolve');
        if (es.label) m.app.ui.autoGain(`<b>✦</b> Essence claimed <em>${es.label}</em>`, '#' + new THREE.Color(E.c).getHexString());
      }
    } else {
      // the fallen hero: their light leaves the body and climbs a column of light into the sky
      // (slow enough to follow: it lingers over the body, then climbs steadily out of sight)
      const k = Math.min(1, t / 3.4);
      y = es.y0 + k * k * 13; // slow to leave the body, then faster
      x += Math.sin(t * 3) * 0.25 * (1 - k);
      s = (t < 0.5 ? easeOutBack(t / 0.5) : 1) * (1 - k * 0.35);
      if (Math.random() < 0.95) m.particles.burst(x + rand(-0.3, 0.3), y - 0.4, z + rand(-0.3, 0.3), E.c, 1, 0.6, 0.1, 0.9, -1.5);
      // motes spiral up from where the hero fell
      if (t < 2.8 && Math.random() < dt * 30) {
        const a = rand(0, TAU), r = rand(0.4, 1.4);
        m.particles.burst(es.x0 + Math.cos(a) * r, 0.4, es.z0 + Math.sin(a) * r, E.c2, 1, 0.3, 0.08, 1.1, 6);
      }
      if (es.col) {
        const c = es.col.material;
        c.opacity = t < 0.6 ? (t / 0.6) * 0.55 : Math.max(0, 0.55 - Math.max(0, t - 2.8) * 0.45);
        es.col.scale.x = es.col.scale.z = 1 + Math.sin(t * 6) * 0.06;
        c.map.offset.x = clock * 0.05;
      }
      if (t > 4.2) es.done = true;
    }
    g.position.set(x, y, z);
    g.scale.setScalar(Math.max(0.01, s) * es.size);
    // the form moves
    parts.halo.material.opacity = 0.85 + Math.sin(t * 11) * 0.15;
    for (let i = 0; i < parts.extra.length; i++) {
      const p = parts.extra[i];
      if (E.form === 'flame') {
        p.scale.set(0.9 - i * 0.2 + Math.sin(t * 17 + i) * 0.12, 1.8 - i * 0.3 + Math.sin(t * 13 + i * 2) * 0.3, 1);
        p.position.y = 0.45 + i * 0.3 + Math.sin(t * 11 + i) * 0.08;
      } else if (E.form === 'core') {
        p.rotation.x = t * (i ? 2.2 : -3.1);
        p.rotation.y = t * (i ? 1.4 : 2.6);
      } else if (E.form === 'wings') {
        const f = 0.6 + Math.abs(Math.sin(t * 9)) * 0.9;
        p.position.x = p.userData.sgn * (0.5 + f * 0.35);
        p.scale.set(1.4 * f, 0.7, 1);
      } else if (E.form === 'star') {
        p.material.rotation = i * Math.PI * 0.5 + t * 1.5;
        p.scale.set(3.2, 0.28, 1);
      }
    }
  }
  for (const es of m.essences) {
    if (!es.done) continue;
    m.scene.remove(es.g);
    es.g.traverse((o) => {
      if (o.geometry && !o.isSprite) o.geometry.dispose(); // sprites share one geometry
      if (o.material) o.material.dispose();
    });
    if (es.col) {
      m.scene.remove(es.col);
      es.col.geometry.dispose();
      es.col.material.dispose();
    }
  }
  m.essences = m.essences.filter((es) => !es.done);
}

// ------------------------------------------------------------------ attack warnings
// Red marks on the ground before a big hit: a lane for a charge or a beam, a cone for a breath.
// Each fills from the attacker toward its end as the hit comes, so you can read when to move.
const WARN_C = new THREE.Color(0xff3a2a).multiplyScalar(1.25);
function laneGeo(w, len) {
  const g = new THREE.PlaneGeometry(w, len).rotateX(-Math.PI / 2);
  g.translate(0, 0, len / 2); // it starts at the attacker and runs along +z
  return g;
}
function coneGeo(r, half, segs = 20) {
  const pos = [];
  for (let i = 0; i < segs; i++) {
    const a0 = -half + (2 * half * i) / segs, a1 = -half + (2 * half * (i + 1)) / segs;
    pos.push(0, 0, 0, Math.sin(a1) * r, 0, Math.cos(a1) * r, Math.sin(a0) * r, 0, Math.cos(a0) * r);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  return g;
}
export function makeWarnings(scene) {
  const list = [];
  const mat = (o) => new THREE.MeshBasicMaterial({ color: WARN_C, transparent: true, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
  const add = (geo, x, z, ang, dur, o) => {
    const g = new THREE.Group();
    const back = new THREE.Mesh(geo, mat(0.22));
    const fill = new THREE.Mesh(geo, mat(0.5));
    fill.scale.set(1, 1, 0.001);
    g.add(back, fill);
    g.position.set(x, 0.09, z);
    g.rotation.y = ang;
    scene.add(g);
    const w = { g, back, fill, geo, t: 0, dur, fillT: o.fillT || dur, follow: o.follow || null, kind: o.kind };
    list.push(w);
    return w;
  };
  return {
    // a straight path: a charge, a beam (ang: direction as atan2(dx, dz))
    lane(x, z, ang, len, w, dur, o = {}) {
      return add(laneGeo(w, len), x, z, ang, dur, { ...o, kind: 'lane' });
    },
    // a wedge: a breath of fire (half: half its width, in radians)
    cone(x, z, ang, r, half, dur, o = {}) {
      return add(coneGeo(r, half), x, z, ang, dur, { ...o, kind: 'cone' });
    },
    update(dt) {
      for (const w of list) {
        w.t += dt;
        if (w.follow) {
          const f = w.follow();
          if (!f) w.t = w.dur;
          else {
            w.g.position.x = f.x;
            w.g.position.z = f.z;
            w.g.rotation.y = f.ang;
          }
        }
        const k = Math.min(1, w.t / w.fillT);
        if (w.kind === 'cone') w.fill.scale.set(k, 1, k);
        else w.fill.scale.set(1, 1, Math.max(0.001, k));
        // it pulses faster as the hit comes, and burns bright once it is live
        const pulse = 0.5 + 0.5 * Math.sin(w.t * (8 + k * 14));
        w.back.material.opacity = (0.16 + 0.12 * pulse) * (k >= 1 ? 1.6 : 1);
        w.fill.material.opacity = k >= 1 ? 0.62 : 0.32 + 0.2 * pulse;
        if (w.t >= w.dur) w.done = true;
      }
      for (const w of list) {
        if (!w.done) continue;
        scene.remove(w.g);
        w.geo.dispose();
        w.back.material.dispose();
        w.fill.material.dispose();
      }
      for (let i = list.length - 1; i >= 0; i--) if (list[i].done) list.splice(i, 1);
    },
    clear() {
      for (const w of list) w.t = w.dur;
    },
  };
}
