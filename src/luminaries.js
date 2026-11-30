// The luminaries: the trials inside a world's Sun and its Moon. Arenas, the Flare Sprite, the
// Solar Sentinel and the Moon's mirror decor, all drawn in code.
import * as THREE from 'three';
import { part, mergeParts, glow, rand, TAU } from './util.js';
import { outline, flyAway, piece, pbr } from './ships.js';

const G = {
  sphere: (r = 1, w = 12, h = 8) => new THREE.SphereGeometry(r, w, h),
  cone: (r, h, s = 6) => new THREE.ConeGeometry(r, h, s),
  torus: (r, t, rs = 6, ts = 24, arc = TAU) => new THREE.TorusGeometry(r, t, rs, ts, arc),
  oct: (r) => new THREE.OctahedronGeometry(r, 0),
  ico: (r, d = 1) => new THREE.IcosahedronGeometry(r, d),
  cyl: (rt, rb, h, s = 8) => new THREE.CylinderGeometry(rt, rb, h, s),
  dode: (r, d = 0) => new THREE.DodecahedronGeometry(r, d),
};

// Flare Sprite: a living spark of the sun. A dark ember core in a crown of flame; it circles, then
// dives through you (it flies, like the Hive Wing)
export function flareGeo() {
  const y = 1.2;
  const body = mergeParts([
    part(G.ico(0.26, 1), 0x6a2408, [0, y, 0]),
    ...Array.from({ length: 6 }, (_, i) => {
      const a = (i / 6) * TAU;
      return part(G.cone(0.09, 0.34, 4), 0xa8400c, [Math.cos(a) * 0.24, y, Math.sin(a) * 0.24], [Math.sin(a) * 1.4, 0, -Math.cos(a) * 1.4]);
    }),
  ]);
  const glowGeo = mergeParts([
    part(G.ico(0.34, 1), glow(0xffa030, 1.6), [0, y, 0], [0, 0, 0], [1, 0.9, 1.25]),
    part(G.ico(0.17, 1), glow(0xfff0b0, 3), [0, y, 0.05]),
    part(G.cone(0.2, 0.7, 6), glow(0xff6a1a, 1.8), [0, y, -0.5], [-Math.PI / 2, 0, 0]),
  ]);
  return { body, glow: glowGeo };
}

// Solar Sentinel: the keeper of the sun's heart. A burning core inside a great ring of fire, gold
// armour plates round the ring (they fly off at half health), shards of light orbiting it
export function makeSentinel() {
  const group = new THREE.Group();
  const inner = new THREE.Group();
  group.add(inner);
  const coreMat = new THREE.MeshBasicMaterial({ color: glow(0xffc060, 2.2) });
  const core = new THREE.Mesh(G.ico(1.15, 3), coreMat);
  inner.add(core);
  const heart = new THREE.Mesh(G.ico(0.6, 2), new THREE.MeshBasicMaterial({ color: glow(0xfff4d0, 3) }));
  inner.add(heart);
  const ringMat = new THREE.MeshBasicMaterial({ color: glow(0xff7a20, 2.1) });
  const ring = new THREE.Mesh(G.torus(2.6, 0.2, 10, 96), ringMat);
  inner.add(ring);
  const ring2 = new THREE.Mesh(G.torus(2.05, 0.07, 6, 80), new THREE.MeshBasicMaterial({ color: glow(0xffe0a0, 2.6) }));
  ring2.rotation.x = Math.PI / 2;
  inner.add(ring2);
  const plateMat = pbr({ color: 0xd8a640, roughness: 0.32, metalness: 0.6, emissive: 0x3a1600 });
  const armour = [];
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU;
    const p = new THREE.Mesh(mergeParts([
      part(new THREE.BoxGeometry(0.95, 0.5, 0.42), 0xffffff, [0, 0, 0]),
      part(G.cone(0.14, 0.5, 4), 0xffffff, [0, 0.45, 0]),
    ]), plateMat);
    p.position.set(Math.cos(a) * 2.6, Math.sin(a) * 2.6, 0);
    p.rotation.z = a - Math.PI / 2;
    inner.add(p);
    outline(p, 0.03);
    armour.push(piece(p, [Math.cos(a) * 6, Math.sin(a) * 6, rand(-2, 2)], [rand(-3, 3), rand(-3, 3), rand(-3, 3)]));
  }
  const shards = new THREE.Group();
  const shardMat = new THREE.MeshBasicMaterial({ color: glow(0xffd890, 2.4) });
  for (let i = 0; i < 6; i++) {
    const s = new THREE.Mesh(G.oct(0.22), shardMat);
    const a = (i / 6) * TAU;
    s.position.set(Math.cos(a) * 3.5, Math.sin(a) * 0.6, Math.sin(a) * 3.5);
    s.scale.y = 2;
    shards.add(s);
  }
  inner.add(shards);
  const halo = new THREE.Mesh(new THREE.RingGeometry(1.6, 1.75, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: glow(0xffa040, 1.6), transparent: true, opacity: 0.6, blending: THREE.AdditiveBlending, depthWrite: false }));
  group.add(halo);
  let brokeAt = -1;
  const update = (B, t) => {
    const f = B.flash > 0 ? 1.6 : 1;
    coreMat.color.set(0xffc060).multiplyScalar(2.2 * f + Math.sin(t * 6) * 0.3 + (B.broken ? 0.8 : 0));
    core.scale.setScalar(1 + Math.sin(t * 4) * 0.06);
    ring.rotation.z = t * 0.7;
    ring2.rotation.z = -t * 1.4;
    shards.rotation.y = t * 1.6;
    halo.position.y = -B.y + 0.06;
    halo.scale.setScalar(1 + Math.sin(t * 3) * 0.08);
    inner.rotation.z = B.act && B.act.type === 'ring' ? Math.sin(B.act.t * 30) * 0.05 : 0;
    if (B.broken) {
      if (brokeAt < 0) brokeAt = B.t;
      flyAway(armour, B.t - brokeAt);
    }
  };
  return { group, inner, update, armoured: true };
}

// ---------------------------------------------------------------- arenas
// the ground's fine detail: the Sun's granules of plasma; the Moon's fine silver dust
export function lumGround(decor, n, m, x, y, S) {
  if (decor === 'sun') {
    // granulation: bright cells with dark lanes between them
    const cell = Math.abs(Math.sin((x / S) * Math.PI * 2 * 14 + n * 6) * Math.sin((y / S) * Math.PI * 2 * 14 + m * 6));
    return 0.82 + Math.pow(cell, 0.4) * 0.22 + (m - 0.5) * 0.1;
  }
  return 0.9 + (n - 0.5) * 0.2 + (m - 0.5) * 0.1;
}

function particles(scene, n, color, size, opacity, spread, height, rise) {
  const arr = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) arr.set([rand(-spread, spread), rand(0, height), rand(-spread, spread)], i * 3);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(arr, 3));
  const pts = new THREE.Points(g, new THREE.PointsMaterial({ color, size, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false }));
  pts.frustumCulled = false;
  scene.add(pts);
  return (dt, t, px = 0, pz = 0) => {
    for (let i = 0; i < n; i++) {
      arr[i * 3 + 1] += dt * (rise ? 1 + (i % 4) * 0.5 : -0.3);
      arr[i * 3] += Math.sin(t * 0.6 + i) * dt * 0.4;
      if (arr[i * 3 + 1] > height) arr[i * 3 + 1] = 0;
      if (arr[i * 3 + 1] < 0) arr[i * 3 + 1] = height;
    }
    pts.position.set(px, 0, pz);
    g.attributes.position.needsUpdate = true;
  };
}

export function decorLuminary(kind, scene, R, obs, avoid, { freeSpot, placeProp }) {
  const anim = [];
  if (kind === 'sun') {
    // arches of fire rising off the sun's surface all round the arena
    const archMat = new THREE.MeshBasicMaterial({ color: glow(0xff7a20, 1.8) });
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * TAU + rand(-0.2, 0.2), r = R + rand(8, 22), s = rand(5, 11);
      const arch = new THREE.Mesh(G.torus(s, s * 0.06, 8, 48, Math.PI), archMat);
      arch.position.set(Math.cos(a) * r, -0.5, Math.sin(a) * r);
      arch.rotation.y = -a + Math.PI / 2 + rand(-0.5, 0.5);
      scene.add(arch);
      anim.push((dt, t) => (arch.scale.y = 1 + Math.sin(t * 0.8 + i) * 0.08));
    }
    // the heart of the sun burns in the middle of the arena: the rings of fire rise from it
    const coreMat = new THREE.MeshBasicMaterial({ color: glow(0xffd090, 1.3), transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false });
    const core = new THREE.Mesh(new THREE.CircleGeometry(1.4, 40).rotateX(-Math.PI / 2), coreMat);
    core.position.y = 0.07;
    scene.add(core);
    anim.push((dt, t) => core.scale.setScalar(1 + Math.sin(t * 3) * 0.12));
    // pillars of hardened light give cover
    const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.4, metalness: 0.3, flatShading: true });
    const gmat = new THREE.MeshBasicMaterial({ vertexColors: true });
    for (let i = 0; i < 7; i++) {
      const h = rand(1.6, 3.2);
      const geo = mergeParts([
        part(G.cyl(0.5, 0.65, h, 6), 0x9a5a1a, [0, h / 2, 0]),
        part(G.oct(0.42), 0xd89030, [0, h + 0.3, 0], [0, 0, 0], [1, 1.5, 1]),
      ]);
      const gl = mergeParts([part(G.torus(0.62, 0.04, 4, 24), glow(0xffd27a, 2.2), [0, 0.5, 0], [Math.PI / 2, 0, 0])]);
      const spot = freeSpot(R, obs, avoid, 9, 0.9);
      if (spot) placeProp(scene, obs, geo, gl, mat, gmat, spot[0], spot[1], rand(0, TAU), 0.9);
    }
    anim.push(particles(scene, 300, 0xffb050, 0.22, 0.85, 26, 14, true));
  } else if (kind === 'moon') {
    // a mirror: everything here stands twice, reflected through the centre
    const silver = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.25, metalness: 0.45, flatShading: true, emissive: 0x0c1430 });
    const gmat = new THREE.MeshBasicMaterial({ vertexColors: true });
    for (let i = 0; i < 5; i++) {
      const crater = Math.random() < 0.5;
      const geo = crater
        ? mergeParts([part(G.torus(1.2, 0.32, 6, 24), 0x9aa4bc, [0, 0.1, 0], [Math.PI / 2, 0, 0], [1, 1, 0.6])])
        : mergeParts([part(G.oct(0.5), 0xdfe8ff, [0, 1.2, 0], [0, 0, 0], [1, 2.4, 1]), part(G.oct(0.32), 0xb8c4e0, [0.5, 0.7, 0.2], [0.3, 0, 0.4], [1, 2, 1]), part(G.oct(0.28), 0xc8d4f0, [-0.4, 0.6, -0.3], [-0.3, 0, -0.3], [1, 1.8, 1])]);
      const gl = mergeParts([part(G.oct(0.16), glow(0x9fc8ff, 2.4), [0, crater ? 0.25 : 1.3, 0], [0, 0, 0], [1, 1.8, 1])]);
      const r = crater ? 1.5 : 1.0;
      const spot = freeSpot(R, obs, avoid, 7, r);
      if (!spot) continue;
      const rot = rand(0, TAU);
      placeProp(scene, obs, geo, gl, silver, gmat, spot[0], spot[1], rot, r);
      placeProp(scene, obs, geo, gl, silver, gmat, -spot[0], -spot[1], rot + Math.PI, r);
    }
    // the line of the mirror itself, faint across the floor
    const line = new THREE.Mesh(new THREE.RingGeometry(R * 0.5 - 0.05, R * 0.5 + 0.05, 128).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: glow(0x9fc8ff, 1.2), transparent: true, opacity: 0.4, blending: THREE.AdditiveBlending, depthWrite: false }));
    line.position.y = 0.06;
    scene.add(line);
    anim.push(particles(scene, 240, 0xcfe0ff, 0.16, 0.6, 26, 12, false));
  }
  return anim.length ? (dt, t, px, pz) => anim.forEach((f) => f(dt, t, px, pz)) : null;
}

// Earth seen from the Moon's mirror: a great disc of Earth's map (reversed) hanging in the sky
export function earthInTheSky(scene, mapCanvas) {
  const tex = new THREE.CanvasTexture(mapCanvas);
  const m = new THREE.Mesh(new THREE.CircleGeometry(30, 64), new THREE.MeshBasicMaterial({ map: tex, color: 0x5a74b0, transparent: true, opacity: 0.28, fog: false, blending: THREE.AdditiveBlending, depthWrite: false }));
  m.position.set(-20, 95, -175);
  m.lookAt(0, 0, 0);
  scene.add(m);
  return m;
}
