// Inside the Star: the three trials in a world's star (data.js: STAR, and SE1-SE3 for Earth). None
// plays like a stage: no swarm to burn down, no level-ups. The mission asks its rule every frame, like
// the special stages (special.js): update, director, check, text, progress, and some hooks of their own.
//  - The Ascent: the hero runs up the beam of light into the star. No weapons: the hero's light is
//    their health. It fades as they climb; motes of light and rings of light give it back, shards of
//    shadow falling down the beam and walls of shadow across it take it away.
//  - The Memory: the star remembers the world's darkest hour, drained to silver. Lost souls wander it
//    and its wraiths hunt them. No weapons: the hero gathers the souls into a line behind them and
//    leads them into the light; a Light Step or Gather breaks the wraiths. Each soul saved gives the
//    memory some of its colour back.
//  - The Bargain: the shadow the war left in the world offers its power. Refuse it, and break it on a
//    floor of light while its dark spreads (the hero is weak in the dark, and it heals there); take
//    it, and the hero, now of the shadow, faces the world's own light on a floor of dark while the
//    light spreads. Break the anchors it drives into the floor to push its half back.
import * as THREE from 'three';
import { STAR, ENEMIES, THEMES, WORLDS } from './data.js';
import { TAU, clamp, rand, lerp, damp, glow, softDot, fmtTime, part, mergeParts, angleLerp } from './util.js';
import { houndGeo } from './orion.js';

// the shadow's colour: a crimson edge on black glass (never gold, never a world's own aura)
export const SHADOW = 0xff2a48;
const NIGHT = 0x0c0812;
const SOUL = 0xfff1dc; // a lost soul's warm white

const starOf = (m) => STAR[m.def.inStar] || STAR.earth;

// Each star looks like its own world. Along its beam: Earth's tall obelisks of crystal light; Mars' red
// canyon walls of broken rock; the Moon's pale boulders and the Greys' thin relay masts, a cold light
// blinking at each tip. Round the floor of its Bargain: Earth's standing stones; Mars' hive spires; the
// low domes of the Greys' bases, a seam of cold light round each.
const SIDE_LEN = 120, GREY_LIGHT = 0x8ff6ff;
function sideDecor(world, col) {
  if (world === 'moon') return moonSide();
  if (world === 'venus') return venusSide();
  if (world === 'maldek') return maldekSide();
  if (world === 'orion') return orionSide();
  if (world === 'saturn') return saturnSide();
  if (world === 'nibiru') return nibiruSide();
  if (world === 'pleiades') return pleiadesSide();
  if (world === 'sirius') return siriusSide();
  if (world === 'draco') return dracoSide();
  if (world === 'lyra') return lyraSide();
  if (world === 'arcturus') return arcturusSide();
  if (world === 'antares') return antaresSide();
  const out = [], mars = world === 'mars';
  const body = mars ? new THREE.MeshLambertMaterial({ color: 0x6a2c1a, emissive: 0x1a0804 }) : new THREE.MeshStandardMaterial({ color: 0x1a2a40, roughness: 0.2, metalness: 0.5, emissive: new THREE.Color(col).multiplyScalar(0.08) });
  const edge = new THREE.MeshBasicMaterial({ color: glow(mars ? 0xffa060 : col, mars ? 1.2 : 1.8) });
  for (let i = 0; i < 16; i++) {
    for (const s of [-1, 1]) {
      const g = new THREE.Group(), h = mars ? rand(5, 12) : rand(6, 11);
      if (mars) {
        // a slab of canyon wall, leaning out, its broken top lit by a thin seam of the far sun
        const w = rand(3, 6);
        const slab = new THREE.Mesh(new THREE.BoxGeometry(w, h, rand(2, 4)), body);
        slab.position.y = h / 2 - 1;
        slab.rotation.z = s * rand(0.05, 0.2);
        const seam = new THREE.Mesh(new THREE.BoxGeometry(w * 0.8, 0.08, 0.1), edge);
        seam.position.set(0, h - 1.2, 1.2);
        g.add(slab, seam);
      } else {
        // a four-sided obelisk of dark crystal, its edges and tip of the star's light
        const ob = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.9, h, 4), body);
        ob.position.y = h / 2;
        ob.rotation.y = Math.PI / 4;
        const tip = new THREE.Mesh(new THREE.OctahedronGeometry(0.45, 0), edge);
        tip.position.y = h + 0.5;
        g.add(ob, tip);
      }
      g.position.set(s * (ROAD_W / 2 + (mars ? rand(4, 7) : rand(3, 6))), 0, NEAR - (i / 16) * SIDE_LEN + rand(-2, 2));
      out.push(g);
    }
  }
  return out;
}
function moonSide() {
  const out = [];
  const rock = new THREE.MeshStandardMaterial({ color: 0x8a8e98, roughness: 0.95, flatShading: true });
  const metal = new THREE.MeshStandardMaterial({ color: 0x4a4e5a, roughness: 0.4, metalness: 0.6 });
  const lit = new THREE.MeshBasicMaterial({ color: glow(GREY_LIGHT, 2.2) });
  for (let i = 0; i < 16; i++) {
    for (const s of [-1, 1]) {
      const g = new THREE.Group();
      if ((i + (s > 0 ? 1 : 0)) % 3 === 0) {
        // a Grey relay mast: a thin pole, two cross-bars, a cold light at its tip
        const h = rand(8, 12);
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.22, h, 6), metal);
        pole.position.y = h / 2;
        g.add(pole);
        for (const y of [h * 0.55, h * 0.8]) {
          const bar = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.08, 0.08), metal);
          bar.position.y = y;
          g.add(bar);
        }
        const tip = new THREE.Mesh(new THREE.OctahedronGeometry(0.3, 0), lit);
        tip.position.y = h + 0.3;
        g.add(tip);
      } else {
        // a pale boulder of the far side, half sunk in the dust
        const r = rand(1.2, 2.6);
        const b = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 0), rock);
        b.position.y = r * 0.35;
        b.rotation.set(rand(0, TAU), rand(0, TAU), 0);
        b.scale.set(1, rand(0.6, 0.9), 1);
        g.add(b);
      }
      g.position.set(s * (ROAD_W / 2 + rand(3, 7)), 0, NEAR - (i / 16) * SIDE_LEN + rand(-2, 2));
      out.push(g);
    }
  }
  return out;
}
function moonRing() {
  const g = new THREE.Group(), n = 10;
  const shell = new THREE.MeshStandardMaterial({ color: 0x9aa0ac, roughness: 0.35, metalness: 0.5 });
  const lit = new THREE.MeshBasicMaterial({ color: glow(GREY_LIGHT, 1.8) });
  for (let i = 0; i < n; i++) {
    // a low dome of a Grey base, a seam of cold light round its foot, a thin mast on top
    const a = (i / n) * TAU, r = 42 + rand(-1, 1), R = rand(2.4, 3.6);
    const p = new THREE.Group();
    const dome = new THREE.Mesh(new THREE.SphereGeometry(R, 18, 8, 0, TAU, 0, Math.PI / 2), shell);
    dome.scale.y = 0.7;
    const seam = new THREE.Mesh(new THREE.TorusGeometry(R * 1.01, 0.08, 4, 32).rotateX(Math.PI / 2), lit);
    seam.position.y = 0.15;
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.1, R * 1.4, 5), shell);
    mast.position.y = R * 0.7 + R * 0.7;
    const tip = new THREE.Mesh(new THREE.OctahedronGeometry(0.2, 0), lit);
    tip.position.y = R * 0.7 + R * 1.45;
    p.add(dome, seam, mast, tip);
    p.position.set(Math.sin(a) * r, 0, -Math.cos(a) * r);
    g.add(p);
  }
  return g;
}
// Venus: towers of golden cloud along the beam, a slender spire of a cloud city on some; round its
// Bargain, the cloud cities' floating terraces, a gold lamp at each
const V_GOLD = 0xffd98a;
function venusSide() {
  const out = [];
  const cloud = new THREE.MeshLambertMaterial({ color: 0xe8c890, emissive: 0x3a2408 });
  const spire = new THREE.MeshStandardMaterial({ color: 0xf4e4c0, roughness: 0.3, metalness: 0.4 });
  const lit = new THREE.MeshBasicMaterial({ color: glow(V_GOLD, 2.2) });
  for (let i = 0; i < 16; i++) {
    for (const s of [-1, 1]) {
      const g = new THREE.Group(), puffs = 3 + Math.floor(Math.random() * 3);
      for (let j = 0; j < puffs; j++) {
        const r = rand(1.4, 2.6) * (1 - j * 0.12);
        const p = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), cloud);
        p.position.set(rand(-1.2, 1.2), j * 1.6 + r * 0.4, rand(-1, 1));
        g.add(p);
      }
      if ((i + (s > 0 ? 1 : 0)) % 4 === 0) {
        // a cloud city's spire rising out of the cloud, a lamp at its tip
        const h = rand(6, 9);
        const sp = new THREE.Mesh(new THREE.ConeGeometry(0.35, h, 6), spire);
        sp.position.y = puffs * 1.6 + h / 2;
        const tip = new THREE.Mesh(new THREE.OctahedronGeometry(0.3, 0), lit);
        tip.position.y = puffs * 1.6 + h + 0.2;
        g.add(sp, tip);
      }
      g.position.set(s * (ROAD_W / 2 + rand(4, 8)), -1.5, NEAR - (i / 16) * SIDE_LEN + rand(-2, 2));
      out.push(g);
    }
  }
  return out;
}
function venusRing() {
  const g = new THREE.Group(), n = 9;
  const stone = new THREE.MeshStandardMaterial({ color: 0xe8d8b8, roughness: 0.45, metalness: 0.25 });
  const lit = new THREE.MeshBasicMaterial({ color: glow(V_GOLD, 2) });
  const cloud = new THREE.MeshLambertMaterial({ color: 0xe0c088, emissive: 0x2a1a06 });
  for (let i = 0; i < n; i++) {
    // a floating terrace of a cloud city: a round tier on a bed of cloud, a thin tower, a gold lamp
    const a = (i / n) * TAU, r = 43 + rand(-1, 1), R = rand(2.6, 3.6), y = rand(1.5, 4);
    const p = new THREE.Group();
    const tier = new THREE.Mesh(new THREE.CylinderGeometry(R, R * 0.8, 0.7, 16), stone);
    tier.position.y = y;
    const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.4, R * 1.8, 8), stone);
    tower.position.y = y + R * 0.9 + 0.35;
    const lamp = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), lit);
    lamp.position.y = y + R * 1.8 + 0.6;
    p.add(tier, tower, lamp);
    for (let j = 0; j < 3; j++) {
      const c = new THREE.Mesh(new THREE.IcosahedronGeometry(R * rand(0.45, 0.6), 1), cloud);
      c.position.set(rand(-R * 0.6, R * 0.6), y - 0.8, rand(-R * 0.6, R * 0.6));
      p.add(c);
    }
    p.position.set(Math.sin(a) * r, 0, -Math.cos(a) * r);
    g.add(p);
  }
  return g;
}
// Maldek: shards of the broken world hanging beside the beam, tilted, violet light in their cracks, and the
// ribs of its ghost fleet's hulls; round its Bargain, broken pillars and the curved ribs of a wreck
const M_VIOLET = 0xb59bff;
function maldekSide() {
  const out = [];
  const rock = new THREE.MeshStandardMaterial({ color: 0x4a4256, roughness: 0.9, flatShading: true });
  const crack = new THREE.MeshBasicMaterial({ color: glow(M_VIOLET, 2) });
  const ghost = new THREE.MeshBasicMaterial({ color: glow(M_VIOLET, 0.7), transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false });
  for (let i = 0; i < 16; i++) {
    for (const s of [-1, 1]) {
      const g = new THREE.Group();
      if ((i + (s > 0 ? 1 : 0)) % 4 === 0) {
        // the ribs of a ghost ship's hull, curving up out of the dark
        for (let j = 0; j < 4; j++) {
          const rib = new THREE.Mesh(new THREE.TorusGeometry(3.2, 0.12, 4, 16, Math.PI * 0.8), ghost);
          rib.rotation.set(0, Math.PI / 2, Math.PI * 0.1);
          rib.position.set(0, 1, j * 1.6 - 2.4);
          g.add(rib);
        }
      } else {
        // a shard of Maldek hanging in the air, a seam of violet light down its broken face
        const r = rand(1.2, 2.4);
        const sh = new THREE.Mesh(new THREE.OctahedronGeometry(r, 0).scale(1, rand(1.3, 2), 0.7), rock);
        sh.rotation.set(rand(-0.6, 0.6), rand(0, TAU), rand(-0.6, 0.6));
        const seam = new THREE.Mesh(new THREE.BoxGeometry(0.08, r * 2.2, 0.08), crack);
        seam.rotation.copy(sh.rotation);
        g.add(sh, seam);
        g.position.y = rand(1, 5);
      }
      g.position.set(s * (ROAD_W / 2 + rand(4, 8)), g.position.y, NEAR - (i / 16) * SIDE_LEN + rand(-2, 2));
      out.push(g);
    }
  }
  return out;
}
function maldekRing() {
  const g = new THREE.Group(), n = 11;
  const stone = new THREE.MeshStandardMaterial({ color: 0x5a5266, roughness: 0.85, flatShading: true });
  const lit = new THREE.MeshBasicMaterial({ color: glow(M_VIOLET, 1.8) });
  for (let i = 0; i < n; i++) {
    // a broken pillar of the dead world, snapped off at a slant, violet light where it broke
    const a = (i / n) * TAU, r = 42 + rand(-1, 1), h = rand(3, 8);
    const p = new THREE.Group();
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.1, h, 7), stone);
    col.position.y = h / 2;
    const top = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 0.12, 7), lit);
    top.position.y = h;
    top.rotation.z = rand(-0.4, 0.4);
    p.add(col, top);
    p.position.set(Math.sin(a) * r, 0, -Math.cos(a) * r);
    p.rotation.z = rand(-0.12, 0.12);
    g.add(p);
  }
  return g;
}
// Orion's star: the Syndicate's trade road. Along its beam, dock gantries with a crate hung from each
// and gate anchors, tall spikes ringed with the Belt's blue; round its Bargain, the anchors in a ring,
// and the Belt's three suns in a row low over its far side
const O_BLUE = 0x5c8cff, O_STAR = 0xdfe8ff, O_CRATE = 0x3a4266;
function orionSide() {
  const out = [];
  const steel = new THREE.MeshStandardMaterial({ color: 0x2a3050, roughness: 0.45, metalness: 0.7 });
  const crate = new THREE.MeshStandardMaterial({ color: O_CRATE, roughness: 0.6, metalness: 0.4 });
  const lamp = new THREE.MeshBasicMaterial({ color: glow(O_BLUE, 2) });
  for (let i = 0; i < 16; i++) {
    for (const s of [-1, 1]) {
      const g = new THREE.Group();
      if ((i + (s > 0 ? 1 : 0)) % 3 === 0) {
        // a gate anchor: a tall spike of dark steel, a ring of blue light round its waist
        const h = rand(7, 11);
        const spike = new THREE.Mesh(new THREE.ConeGeometry(0.7, h, 6), steel);
        spike.position.y = h / 2;
        const ring = new THREE.Mesh(new THREE.TorusGeometry(1.0, 0.07, 6, 24), lamp);
        ring.rotation.x = Math.PI / 2;
        ring.position.y = h * 0.45;
        g.add(spike, ring);
      } else {
        // a dock gantry: two posts and a beam, a crate hung from it, a blue lamp at each end
        const h = rand(5, 7.5), w = 3.2;
        for (const k of [-1, 1]) {
          const post = new THREE.Mesh(new THREE.BoxGeometry(0.3, h, 0.3), steel);
          post.position.set((k * w) / 2, h / 2, 0);
          g.add(post);
          const l = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), lamp);
          l.position.set((k * w) / 2, h + 0.15, 0);
          g.add(l);
        }
        const beam = new THREE.Mesh(new THREE.BoxGeometry(w + 0.4, 0.3, 0.4), steel);
        beam.position.y = h;
        const line = new THREE.Mesh(new THREE.BoxGeometry(0.04, 1.4, 0.04), steel);
        line.position.y = h - 0.7;
        const box = new THREE.Mesh(new THREE.BoxGeometry(1.3, 1.1, 1.3), crate);
        box.position.y = h - 1.95;
        box.rotation.y = rand(-0.4, 0.4);
        g.add(beam, line, box);
        g.rotation.y = Math.PI / 2;
      }
      g.position.set(s * (ROAD_W / 2 + rand(4, 8)), 0, NEAR - (i / 16) * SIDE_LEN + rand(-2, 2));
      out.push(g);
    }
  }
  return out;
}
function orionRing() {
  const g = new THREE.Group(), n = 10;
  const steel = new THREE.MeshStandardMaterial({ color: 0x2a3050, roughness: 0.45, metalness: 0.7 });
  const lamp = new THREE.MeshBasicMaterial({ color: glow(O_BLUE, 1.8) });
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU, r = 42 + rand(-1, 1), h = rand(6, 10);
    const p = new THREE.Group();
    const spike = new THREE.Mesh(new THREE.ConeGeometry(0.9, h, 6), steel);
    spike.position.y = h / 2;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.25, 0.09, 6, 24), lamp);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = h * 0.42;
    p.add(spike, ring);
    p.position.set(Math.sin(a) * r, 0, -Math.cos(a) * r);
    g.add(p);
  }
  // the Belt's three suns in a row, low over the far side
  for (let k = -1; k <= 1; k++) {
    const sun = addSprite(new THREE.Color(O_STAR), 0.75, k === 0 ? 11 : 9);
    sun.position.set(k * 13, 16 + (k === 0 ? 1.2 : 0), -70);
    g.add(sun);
  }
  return g;
}
// Saturn: the Council's pale pillars along the beam, a ring of gold on each, between shards of
// ring-ice; round the arena the pillars stand in a circle, and Saturn's rings arch over the far side
const S_GOLD = 0xffd27a, S_ICE = 0xe8f0ff;
function saturnSide() {
  const out = [];
  const stone = new THREE.MeshStandardMaterial({ color: 0xd8ccb0, roughness: 0.6, metalness: 0.1 });
  const ice = new THREE.MeshStandardMaterial({ color: 0xcfe2f4, roughness: 0.15, metalness: 0.3, emissive: new THREE.Color(S_ICE).multiplyScalar(0.06) });
  const gold = new THREE.MeshBasicMaterial({ color: glow(S_GOLD, 1.9) });
  for (let i = 0; i < 16; i++) {
    for (const s of [-1, 1]) {
      const g = new THREE.Group();
      if ((i + (s > 0 ? 1 : 0)) % 2 === 0) {
        const h = rand(6, 10);
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.7, h, 8), stone);
        col.position.y = h / 2;
        const cap = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.35, 1.7), stone);
        cap.position.y = h + 0.17;
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.06, 6, 24), gold);
        ring.rotation.x = Math.PI / 2;
        ring.position.y = h + 0.6;
        g.add(col, cap, ring);
      } else {
        // shards of ring-ice, leaning out
        for (let k = 0; k < 3; k++) {
          const h = rand(2.5, 5.5);
          const sh = new THREE.Mesh(new THREE.ConeGeometry(rand(0.35, 0.6), h, 5), ice);
          sh.position.set(rand(-1, 1), h / 2 - 0.3, rand(-1, 1));
          sh.rotation.z = s * rand(0.1, 0.4);
          g.add(sh);
        }
      }
      g.position.set(s * (ROAD_W / 2 + rand(4, 8)), 0, NEAR - (i / 16) * SIDE_LEN + rand(-2, 2));
      out.push(g);
    }
  }
  return out;
}
function saturnRing() {
  const g = new THREE.Group(), n = 12;
  const stone = new THREE.MeshStandardMaterial({ color: 0xd8ccb0, roughness: 0.6, metalness: 0.1 });
  const gold = new THREE.MeshBasicMaterial({ color: glow(S_GOLD, 1.8) });
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU, r = 42 + rand(-1, 1), h = rand(6, 9);
    const p = new THREE.Group();
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.85, h, 8), stone);
    col.position.y = h / 2;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.08, 6, 24), gold);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = h + 0.3;
    p.add(col, ring);
    p.position.set(Math.sin(a) * r, 0, -Math.cos(a) * r);
    g.add(p);
  }
  // Saturn's rings, a great pale arch over the far side, and the planet's glow under them
  const arch = new THREE.Mesh(new THREE.TorusGeometry(70, 2.2, 4, 96), new THREE.MeshBasicMaterial({ color: glow(0xf0dcab, 0.9), transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  arch.position.set(0, -10, -95);
  arch.rotation.x = 1.35;
  g.add(arch);
  const planet = addSprite(new THREE.Color(0xf0dcab), 0.55, 46);
  planet.position.set(0, 6, -110);
  g.add(planet);
  return g;
}
// Nibiru: spikes of black iron along the beam, an ember burning in the seam of each, and red cracks of
// the rift glowing in the ground between them; round the arena iron spires in a ring, and the Ember
// moon low and red over the far side (Nibiru has no sun)
const N_EMBER = 0xff7a3a, N_RIFT = 0xff3a2a;
function nibiruSide() {
  const out = [];
  const iron = new THREE.MeshStandardMaterial({ color: 0x2a1612, roughness: 0.55, metalness: 0.6 });
  const ember = new THREE.MeshBasicMaterial({ color: glow(N_EMBER, 2.0) });
  const rift = new THREE.MeshBasicMaterial({ color: glow(N_RIFT, 1.6), transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false });
  for (let i = 0; i < 16; i++) {
    for (const s of [-1, 1]) {
      const g = new THREE.Group();
      if ((i + (s > 0 ? 1 : 0)) % 2 === 0) {
        // a spike of black iron, leaning out, an ember in its seam
        const h = rand(6, 11);
        const sp = new THREE.Mesh(new THREE.ConeGeometry(rand(0.6, 0.9), h, 4), iron);
        sp.position.y = h / 2 - 0.2;
        sp.rotation.z = s * rand(0.05, 0.25);
        const e = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), ember);
        e.position.y = h * 0.42;
        e.scale.set(0.6, 1.6, 0.6);
        g.add(sp, e);
      } else {
        // a crack of the rift in the ground, glowing red, and a lump of iron by it
        const c = new THREE.Mesh(new THREE.PlaneGeometry(rand(0.35, 0.6), rand(4, 7)).rotateX(-Math.PI / 2), rift);
        c.position.y = 0.05;
        c.rotation.y = rand(-0.6, 0.6);
        const r = new THREE.Mesh(new THREE.DodecahedronGeometry(rand(0.6, 1.1), 0), iron);
        r.position.set(rand(-1.2, 1.2), 0.3, rand(-1.5, 1.5));
        g.add(c, r);
      }
      g.position.set(s * (ROAD_W / 2 + rand(4, 8)), 0, NEAR - (i / 16) * SIDE_LEN + rand(-2, 2));
      out.push(g);
    }
  }
  return out;
}
function nibiruRing() {
  const g = new THREE.Group(), n = 12;
  const iron = new THREE.MeshStandardMaterial({ color: 0x2a1612, roughness: 0.55, metalness: 0.6 });
  const ember = new THREE.MeshBasicMaterial({ color: glow(N_EMBER, 1.9) });
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU, r = 42 + rand(-1, 1), h = rand(7, 11);
    const p = new THREE.Group();
    const sp = new THREE.Mesh(new THREE.ConeGeometry(0.9, h, 4), iron);
    sp.position.y = h / 2;
    const e = new THREE.Mesh(new THREE.OctahedronGeometry(0.35, 0), ember);
    e.position.y = h * 0.45;
    e.scale.set(0.6, 1.5, 0.6);
    p.add(sp, e);
    p.position.set(Math.sin(a) * r, 0, -Math.cos(a) * r);
    g.add(p);
  }
  // the Ember moon, low and red over the far side
  const moon = addSprite(new THREE.Color(0xff8c6a), 0.6, 30);
  moon.position.set(0, 14, -105);
  g.add(moon);
  return g;
}
// the Pleiades: pale crystal prisms along the beam and slabs of mirror, true again, between them; round
// the arena seven crystal spires, one for each Sister, and the Seven Sisters themselves high over it
// Sirius: coral standing out of the light along the beam, and the Tide Singers' stones with a band of the
// moving sea round each; round the arena the Tide Chorus, a ring of standing stones each crowned with a
// ring, and the twin suns over the far side, the little one bright again
const SI_TIDE = 0x4fd8d0, SI_CORAL = [0xff5a96, 0xff8240, 0xa868ff];
function siriusSide() {
  const out = [];
  const stone = new THREE.MeshStandardMaterial({ color: 0x5a7a88, roughness: 0.6, metalness: 0.1, emissive: new THREE.Color(SI_TIDE).multiplyScalar(0.06) });
  const sea = new THREE.MeshBasicMaterial({ color: glow(SI_TIDE, 1.7) });
  const corals = SI_CORAL.map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.5, emissive: new THREE.Color(c).multiplyScalar(0.18) }));
  for (let i = 0; i < 16; i++) {
    for (const sd of [-1, 1]) {
      const g = new THREE.Group();
      if ((i + (sd > 0 ? 1 : 0)) % 2 === 0) {
        // a head of coral: stems branching up and out, a light at the tip of each
        const m = corals[(i + (sd > 0 ? 1 : 0)) % 3];
        for (let k = 0; k < 5; k++) {
          const h = rand(2.5, 5), a = (k / 5) * TAU, tilt = rand(0.15, 0.45);
          const st = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.28, h, 6), m);
          st.position.set(Math.cos(a) * Math.sin(tilt) * h * 0.5, h / 2, Math.sin(a) * Math.sin(tilt) * h * 0.5);
          st.rotation.set(Math.sin(a) * tilt, 0, -Math.cos(a) * tilt);
          const tip = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 6), sea);
          tip.position.set(Math.cos(a) * Math.sin(tilt) * h, Math.cos(tilt) * h + 0.1, Math.sin(a) * Math.sin(tilt) * h);
          g.add(st, tip);
        }
      } else {
        // a Tide Singer's stone, a band of the moving sea round it
        const h = rand(5, 9);
        const p = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.8, h, 7), stone);
        p.position.y = h / 2;
        const band = new THREE.Mesh(new THREE.TorusGeometry(0.85, 0.08, 6, 24), sea);
        band.rotation.x = Math.PI / 2;
        band.position.y = h * 0.55;
        g.add(p, band);
      }
      g.position.set(sd * (ROAD_W / 2 + rand(4, 8)), 0, NEAR - (i / 16) * SIDE_LEN + rand(-2, 2));
      out.push(g);
    }
  }
  return out;
}
function siriusRing() {
  const g = new THREE.Group(), n = 8;
  const stone = new THREE.MeshStandardMaterial({ color: 0x5a7a88, roughness: 0.6, metalness: 0.1, emissive: new THREE.Color(SI_TIDE).multiplyScalar(0.06) });
  const sea = new THREE.MeshBasicMaterial({ color: glow(SI_TIDE, 1.8) });
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU, r = 42 + rand(-1, 1), h = rand(7, 10);
    const p = new THREE.Group();
    const sp = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 1.0, h, 7), stone);
    sp.position.y = h / 2;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.1, 0.12, 6, 28), sea);
    ring.position.y = h + 0.6;
    p.add(sp, ring);
    p.position.set(Math.sin(a) * r, 0, -Math.cos(a) * r);
    g.add(p);
  }
  // the twin suns over the far side: the bright giant, and the little white star, bright again
  const A = addSprite(new THREE.Color(0xdcefff), 0.75, 34);
  A.position.set(-22, 34, -110);
  const B = addSprite(new THREE.Color(0xf4f8ff), 0.8, 14);
  B.position.set(14, 42, -105);
  g.add(A, B);
  return g;
}
const PL_SISTER = 0x9fc4ff;
function pleiadesSide() {
  const out = [];
  const glass = new THREE.MeshStandardMaterial({ color: 0xcfdcf4, roughness: 0.12, metalness: 0.5, emissive: new THREE.Color(PL_SISTER).multiplyScalar(0.12) });
  const mirror = new THREE.MeshStandardMaterial({ color: 0xe8eeff, roughness: 0.05, metalness: 0.85 });
  const edge = new THREE.MeshBasicMaterial({ color: glow(PL_SISTER, 1.9) });
  for (let i = 0; i < 16; i++) {
    for (const s of [-1, 1]) {
      const g = new THREE.Group();
      if ((i + (s > 0 ? 1 : 0)) % 2 === 0) {
        // a crystal prism, leaning out, a light at its tip
        const h = rand(6, 10);
        const p = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.7, h, 6), glass);
        p.position.y = h / 2;
        p.rotation.z = s * rand(0.05, 0.2);
        const tip = new THREE.Mesh(new THREE.OctahedronGeometry(0.4, 0), edge);
        tip.position.set(-Math.sin(p.rotation.z) * h, h + 0.3, 0);
        g.add(p, tip);
      } else {
        // a slab of mirror in a crystal frame
        const h = rand(3, 5);
        const sl = new THREE.Mesh(new THREE.BoxGeometry(2.2, h, 0.15), mirror);
        sl.position.y = h / 2;
        sl.rotation.y = s * rand(0.3, 0.8);
        const fr = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.15, 0.3), edge);
        fr.position.y = h;
        fr.rotation.y = sl.rotation.y;
        g.add(sl, fr);
      }
      g.position.set(s * (ROAD_W / 2 + rand(4, 8)), 0, NEAR - (i / 16) * SIDE_LEN + rand(-2, 2));
      out.push(g);
    }
  }
  return out;
}
function pleiadesRing() {
  const g = new THREE.Group(), n = 7;
  const glass = new THREE.MeshStandardMaterial({ color: 0xcfdcf4, roughness: 0.12, metalness: 0.5, emissive: new THREE.Color(PL_SISTER).multiplyScalar(0.12) });
  const edge = new THREE.MeshBasicMaterial({ color: glow(PL_SISTER, 1.9) });
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU, r = 42 + rand(-1, 1), h = rand(8, 11);
    const p = new THREE.Group();
    const sp = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.95, h, 6), glass);
    sp.position.y = h / 2;
    const tip = new THREE.Mesh(new THREE.OctahedronGeometry(0.55, 0), edge);
    tip.position.y = h + 0.4;
    p.add(sp, tip);
    p.position.set(Math.sin(a) * r, 0, -Math.cos(a) * r);
    g.add(p);
  }
  // the Seven Sisters high over the far side, in their own shape
  for (const [x, y, b] of [[0, 0, 1], [1.1, 0.35, 0.8], [1.9, 0.1, 0.7], [1.5, -0.7, 0.75], [0.6, -0.9, 0.7], [-0.6, -0.5, 0.6], [2.6, 0.9, 0.45]]) {
    const s = addSprite(new THREE.Color(0xdfe8ff), 0.5 + b * 0.4, 6 + b * 6);
    s.position.set(-14 + x * 10, 30 + y * 10, -100);
    g.add(s);
  }
  return g;
}
function ringDecor(world, col) {
  if (world === 'saturn') return saturnRing();
  if (world === 'pleiades') return pleiadesRing();
  if (world === 'sirius') return siriusRing();
  if (world === 'draco') return dracoRing();
  if (world === 'lyra') return lyraRing();
  if (world === 'arcturus') return arcturusRing();
  if (world === 'antares') return antaresRing();
  if (world === 'nibiru') return nibiruRing();
  if (world === 'moon') return moonRing();
  if (world === 'venus') return venusRing();
  if (world === 'maldek') return maldekRing();
  if (world === 'orion') return orionRing();
  const g = new THREE.Group(), mars = world === 'mars', n = mars ? 12 : 9;
  const body = mars ? new THREE.MeshLambertMaterial({ color: 0x4a2a1e, emissive: 0x140604 }) : new THREE.MeshStandardMaterial({ color: 0x20262e, roughness: 0.6, metalness: 0.2 });
  const lit = new THREE.MeshBasicMaterial({ color: glow(mars ? 0xff8a40 : col, 1.8) });
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU, r = 41 + rand(-1, 1), h = mars ? rand(6, 10) : rand(5, 8);
    const p = new THREE.Group();
    if (mars) {
      // a hive spire: curved segments of chitin, a glowing tip
      for (let j = 0; j < 4; j++) {
        const seg = new THREE.Mesh(new THREE.ConeGeometry(1.1 - j * 0.22, h / 3.2, 7), body);
        seg.position.set(j * 0.35, j * h * 0.24 + h / 6, 0);
        seg.rotation.z = -0.1 * j;
        p.add(seg);
      }
      const tip = new THREE.Mesh(new THREE.SphereGeometry(0.28, 8, 6), lit);
      tip.position.set(1.3, h * 0.92, 0);
      p.add(tip);
    } else {
      // a standing stone, a band of light across it
      const st = new THREE.Mesh(new THREE.BoxGeometry(1.6, h, 0.9), body);
      st.position.y = h / 2;
      const band = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.12, 1.0), lit);
      band.position.y = h * 0.7;
      p.add(st, band);
    }
    p.position.set(Math.sin(a) * r, 0, -Math.cos(a) * r);
    p.rotation.y = -a;
    g.add(p);
  }
  return g;
}

// take a group (and everything in it) off the scene for good (keep: shared geometries and materials)
function drop(scene, g, keep = null) {
  if (!g) return;
  scene.remove(g);
  g.traverse((o) => {
    if (o.geometry && !(keep && keep.has(o.geometry))) o.geometry.dispose();
    if (o.material && !(keep && keep.has(o.material))) o.material.dispose();
  });
}

const G = {
  sphere: (r = 1, w = 12, h = 8) => new THREE.SphereGeometry(r, w, h),
  cap: (r, l, cs = 3, rs = 8) => new THREE.CapsuleGeometry(r, l, cs, rs),
  cone: (r, h, s = 6) => new THREE.ConeGeometry(r, h, s),
  oct: (r) => new THREE.OctahedronGeometry(r, 0),
  torus: (r, t, rs = 6, ts = 24) => new THREE.TorusGeometry(r, t, rs, ts),
};

// ---------------------------------------------------------------- foes
// a Memory Wraith: a tall hooded shadow with no legs, a rag of dark trailing it, two crimson eyes
export function wraithGeo() {
  const body = mergeParts([
    part(G.cone(0.42, 1.5, 8), 0x1a1424, [0, 0.85, 0], [Math.PI, 0, 0]), // the robe, wide at the top
    part(G.sphere(0.3, 10, 8), 0x120e1a, [0, 1.72, 0.02], [0, 0, 0], [1, 1.15, 1]), // the hood
    part(G.cone(0.16, 0.6, 5), 0x1a1424, [0.36, 1.25, 0.05], [0, 0, -1.2]), // reaching arms
    part(G.cone(0.16, 0.6, 5), 0x1a1424, [-0.36, 1.25, 0.05], [0, 0, 1.2]),
    part(G.cone(0.3, 0.7, 6), 0x0e0a14, [0, 0.4, -0.25], [-1.1, 0, 0]), // the trailing rag
  ]);
  const glowGeo = mergeParts([
    part(G.sphere(0.05, 6, 5), glow(SHADOW, 3), [0.1, 1.74, 0.26]),
    part(G.sphere(0.05, 6, 5), glow(SHADOW, 3), [-0.1, 1.74, 0.26]),
  ]);
  return { body, glow: glowGeo };
}

// a shadow's anchor: a spike of black glass driven into the floor, ringed with crimson (in the
// light's road, the same spike in white)
export function umbraGeo() {
  const body = mergeParts([
    part(G.cone(0.7, 3.2, 5), 0x1a1220, [0, 1.6, 0]),
    part(G.cone(0.45, 1.6, 5), 0x1a1220, [0.6, 0.8, 0.2], [0, 0, -0.35]),
    part(G.cone(0.4, 1.4, 5), 0x1a1220, [-0.55, 0.7, -0.25], [0.2, 0, 0.4]),
  ]);
  const glowGeo = mergeParts([
    part(G.torus(1.0, 0.06, 4, 28), glow(SHADOW, 2.4), [0, 0.1, 0], [Math.PI / 2, 0, 0]),
    part(G.oct(0.22), glow(SHADOW, 3), [0, 3.3, 0]),
  ]);
  return { body, glow: glowGeo };
}

export function makeAstral(m) {
  const t = m.def.obj.type;
  if (t === 'ascent') return new Ascent(m);
  if (t === 'memory') return new Memory(m);
  if (t === 'bargain') return new Bargain(m);
  return null;
}

// the rays a star's light shines with (drawn once, tinted per use)
let _rays = null;
function raysTex() {
  if (_rays) return _rays;
  const S = 256, c = document.createElement('canvas');
  c.width = c.height = S;
  const g = c.getContext('2d'), h = S / 2;
  g.globalCompositeOperation = 'lighter';
  const core = g.createRadialGradient(h, h, 0, h, h, h * 0.35);
  core.addColorStop(0, 'rgba(255,255,255,1)');
  core.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = core;
  g.fillRect(0, 0, S, S);
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * TAU, len = h * (i % 2 ? 0.55 : 0.98), w = i % 2 ? 3 : 5;
    g.save();
    g.translate(h, h);
    g.rotate(a);
    const gr = g.createLinearGradient(0, 0, len, 0);
    gr.addColorStop(0, 'rgba(255,255,255,0.9)');
    gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr;
    g.beginPath();
    g.moveTo(0, -w);
    g.lineTo(len, 0);
    g.lineTo(0, w);
    g.fill();
    g.restore();
  }
  _rays = new THREE.CanvasTexture(c);
  _rays.colorSpace = THREE.SRGBColorSpace;
  return _rays;
}
const addSprite = (col, op, size, map = softDot()) => {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, color: col, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  s.scale.setScalar(size);
  return s;
};

// ================================================================ the Ascent
// LAT: how fast the hero steers across the beam (the same for every hero: no weapons, no stats here);
// SPEED: the run, from the foot of the beam to the star; a ring's BOOST; a LEAP's time in the air
const ROAD_W = 13, LANE = 5.8, FAR = -96, NEAR = 10, LAT = 13, SPEED = [19, 30], BOOST = 1.4, LEAP_T = 0.85, LEAP_CD = 2.2, STORM_WIND = 6, ECL_T = 5;
const SILVER = 0xe8eeff; // (a mote in Earth's shadow)
// (Venus' beam: an updraft lifts the hero RIDE_H high for RIDE_T seconds, over everything; a bank of
// golden haze closes the view for HAZE_T)
const RIDE_T = 2.4, RIDE_H = 4.4, HAZE_T = 4.5, HAZE_C = 0xffcf7a;
// (Maldek's beam: gaps of void across it to leap, pieces of the world tumbling across it)
const GAP_D = 3.0, DEBRIS_C = 0xb59bff;
// (Orion's: a crate CRATE_W wide drops once it is nearer than CRATE_DROP_Z; a hound runs HOUND_RUN
// faster than the beam)
const CRATE_W = 2.6, CRATE_H = 2.4, CRATE_DROP_Z = -34, HOUND_RUN = 7;
class Ascent {
  constructor(m) {
    this.m = m;
    this.o = m.def.obj;
    this.col = new THREE.Color(starOf(m).col);
    m.silent = true;
    m.noSpawn = true;
    m.arenaRoot.visible = false; // (the beam is the ground here)
    if (m.pool) m.pool.visible = false;
    this.items = [];
    this.timers = { mote: 0.4, shard: 2.2, ring: 4, wall: 16, bar: 22, updraft: 7, gap: 10, debris: 8, cargo: 8, hound: 11 };
    this.speed = SPEED[0];
    this.ran = 0;
    this.light = 0;
    this.vx = 0;
    this.vz = 0;
    this.leapT = 0;
    this.boostT = 0;
    this.chain = 0;
    this.chainT = 0;
    this.fov0 = m.camera.fov;
    // (on the Moon's beam the hero weighs almost nothing: a leap floats longer and higher)
    this.leapMax = this.o.lowg ? 1.35 : LEAP_T;
    this.leapH = this.o.lowg ? 3.8 : 3.1;
    this.jumpLabel = 'LEAP'; // (the Gather button leaps on the beam)
    this.endCamera = true; // (the Ascent ends in its own shot: running on into the star)
    this.build();
    const P = m.player;
    P.x = 0;
    P.z = 0;
    m.app.ui.banner('THE ASCENT', 'No weapons here: your light is your health · gather it, dodge the shadow', 3, true);
  }

  // LEAP (the Gather button): up over shards and the low barriers of shadow
  gather() {
    const m = this.m;
    if (this.leapT > 0 || this.rideT > 0) return false;
    this.leapT = this.leapMax;
    m.gatherCd = m.gatherMax = LEAP_CD;
    m.particles.burst(m.player.x, 0.3, m.player.z, this.col.getHex(), 16, 4, 0.1, 0.4, 1);
    m.app.sfx.play('pickup');
    return true;
  }

  build() {
    const m = this.m, sc = m.scene, col = this.col;
    const g = (this.g = new THREE.Group());
    sc.add(g);
    sc.background = new THREE.Color(0x02030a);
    sc.fog = new THREE.Fog(0x050816, 30, 92);
    // the beam: a road of light running away into the star, chevrons of light flowing back past the hero
    this.uni = { uTime: { value: 0 }, uRun: { value: 0 }, uC: { value: col.clone() } };
    const roadMat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, uniforms: this.uni, fog: false,
      vertexShader: 'varying vec2 vUv; varying float vZ; void main(){ vUv = uv; vec4 w = modelMatrix * vec4(position, 1.0); vZ = w.z; gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: `uniform float uTime; uniform float uRun; uniform vec3 uC; varying vec2 vUv; varying float vZ;
        void main(){
          float x = abs(vUv.x - 0.5) * 2.0;
          float edge = smoothstep(0.86, 0.98, x) * (1.0 - smoothstep(0.98, 1.0, x));
          float z = vZ + uRun;
          float chev = smoothstep(0.82, 1.0, sin((z * 0.35 + x * 1.6) * 3.14159));
          float lanes = smoothstep(0.96, 1.0, sin(x * 3.14159 * 3.0 + 1.57)) * 0.25;
          float far = smoothstep(-150.0, -20.0, vZ);
          vec3 c = uC * (0.1 + edge * 1.2 + chev * 0.38 + lanes * 0.7);
          gl_FragColor = vec4(c, (0.5 + edge * 0.45) * (0.35 + 0.65 * far));
        }`,
    });
    const road = new THREE.Mesh(new THREE.PlaneGeometry(ROAD_W, 240, 1, 1).rotateX(-Math.PI / 2), roadMat);
    road.position.set(0, 0.02, -100);
    g.add(road);
    // the tunnel of the beam: rings of light rushing past, and the dark of space beyond them
    const tunMat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: THREE.BackSide, blending: THREE.AdditiveBlending, uniforms: this.uni, fog: false,
      vertexShader: 'varying vec2 vUv; varying float vZ; void main(){ vUv = uv; vec4 w = modelMatrix * vec4(position, 1.0); vZ = w.z; gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: `uniform float uTime; uniform float uRun; uniform vec3 uC; varying vec2 vUv; varying float vZ;
        void main(){
          float z = vZ + uRun;
          float ring = smoothstep(0.93, 1.0, sin(z * 0.12));
          float strands = smoothstep(0.9, 1.0, sin(vUv.x * 6.2832 * 18.0 + z * 0.05)) * 0.35;
          float far = smoothstep(-160.0, -30.0, vZ) * (1.0 - smoothstep(-2.0, 8.0, vZ));
          gl_FragColor = vec4(uC * (ring * 0.5 + strands * 0.7), (ring * 0.28 + strands * 0.3) * far);
        }`,
    });
    const tun = new THREE.Mesh(new THREE.CylinderGeometry(15, 15, 200, 48, 1, true).rotateX(Math.PI / 2), tunMat);
    tun.position.set(0, 3, -90);
    g.add(tun);
    // streaks of light rushing past
    const N = 220, pos = new Float32Array(N * 3);
    this.streaks = [];
    for (let i = 0; i < N; i++) {
      const a = rand(0, TAU), r = rand(7, 14);
      this.streaks.push({ x: Math.cos(a) * r, y: 3 + Math.sin(a) * r * 0.8, z: rand(FAR - 60, NEAR), s: rand(0.7, 1.4) });
    }
    const sg = new THREE.BufferGeometry();
    sg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    this.streakGeo = sg;
    this.streakCol = glow(col.getHex(), 1.4);
    this.dustCol = new THREE.Color(0xd08050);
    this.streakMat = new THREE.PointsMaterial({ color: this.streakCol.clone(), size: 0.22, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
    const pts = new THREE.Points(sg, this.streakMat);
    pts.frustumCulled = false;
    g.add(pts);
    // the star ahead: it grows as the hero climbs
    this.star = new THREE.Group();
    this.star.position.set(0, 9, -150);
    this.starCore = addSprite(glow(col.getHex(), 1.6), 1, 7);
    this.starRays = addSprite(col.clone(), 0.6, 30, raysTex());
    this.starHalo = addSprite(col.clone(), 0.3, 50);
    this.star.add(this.starHalo, this.starRays, this.starCore);
    g.add(this.star);
    // the pools of things that come down the beam
    this.moteMat = new THREE.MeshBasicMaterial({ color: glow(col.getHex(), 2.6) });
    this.moteGeo = new THREE.IcosahedronGeometry(0.28, 1);
    this.shardMat = new THREE.MeshStandardMaterial({ color: NIGHT, roughness: 0.15, metalness: 0.6, emissive: new THREE.Color(SHADOW).multiplyScalar(0.12) });
    this.shardGeo = new THREE.OctahedronGeometry(0.75, 0).scale(0.8, 1.4, 0.8);
    this.ringMat = new THREE.MeshBasicMaterial({ color: glow(col.getHex(), 2.0), transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
    this.ringGeo = new THREE.TorusGeometry(2.2, 0.12, 8, 48);
    this.wallMat = new THREE.MeshBasicMaterial({ color: 0x14060c, transparent: true, opacity: 0.88, side: THREE.DoubleSide, depthWrite: false });
    this.wallEdge = new THREE.MeshBasicMaterial({ color: glow(SHADOW, 2.2), side: THREE.DoubleSide });
    // along the beam, each star's own: Earth's crystal obelisks, Mars' red canyon walls
    this.side = sideDecor(this.m.def.inStar, col);
    for (const p of this.side) g.add(p);
    this.shade = new THREE.Mesh(new THREE.CircleGeometry(0.9, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.5, depthWrite: false }));
    g.add(this.shade);
    this.barMat = new THREE.MeshStandardMaterial({ color: NIGHT, roughness: 0.2, metalness: 0.6, emissive: new THREE.Color(SHADOW).multiplyScalar(0.1) });
    this.barGeo = new THREE.BoxGeometry(ROAD_W, 1.25, 0.35);
    this.barTopGeo = new THREE.BoxGeometry(ROAD_W, 0.08, 0.42);
    this.chevGeo = new THREE.ConeGeometry(0.32, 0.5, 3);
  }

  spawn(kind) {
    const m = this.m, g = new THREE.Group();
    const it = { kind, x: 0, z: FAR, g, hit: false };
    if (kind === 'mote') {
      it.x = rand(-LANE, LANE);
      const core = new THREE.Mesh(this.moteGeo, this.moteMat);
      core.position.y = 1.0;
      const h = addSprite(this.col.clone(), 0.7, 2.2);
      h.position.y = 1.0;
      g.add(core, h);
    } else if (kind === 'shard') {
      it.x = rand(-LANE, LANE);
      // (later on, half of them fall where the hero is: never sit still on the beam)
      if (Math.random() < 0.25 + 0.35 * this.k()) it.x = clamp(m.player.x + rand(-1, 1), -LANE, LANE);
      const s = new THREE.Mesh(this.shardGeo, this.shardMat);
      s.position.y = 1.1;
      const h = addSprite(new THREE.Color(SHADOW), 0.45, 2.6);
      h.position.y = 1.1;
      g.add(s, h);
      it.spin = rand(1.5, 3.5);
      it.mesh = s;
    } else if (kind === 'ring') {
      it.x = rand(-LANE + 1.6, LANE - 1.6);
      const r = new THREE.Mesh(this.ringGeo, this.ringMat);
      r.position.y = 1.8;
      g.add(r);
      it.mesh = r;
    } else if (kind === 'wall') {
      // a wall of shadow across the whole beam, with one gap of light in it
      it.x = rand(-LANE + 1.8, LANE - 1.8);
      const gap = 3.4, H = 3.6;
      const left = it.x - gap / 2 + ROAD_W / 2, right = ROAD_W / 2 - (it.x + gap / 2);
      if (left > 0.05) {
        const w = new THREE.Mesh(new THREE.PlaneGeometry(left, H), this.wallMat);
        w.position.set(-ROAD_W / 2 + left / 2, H / 2, 0);
        g.add(w);
      }
      if (right > 0.05) {
        const w = new THREE.Mesh(new THREE.PlaneGeometry(right, H), this.wallMat);
        w.position.set(ROAD_W / 2 - right / 2, H / 2, 0);
        g.add(w);
      }
      const top = new THREE.Mesh(new THREE.BoxGeometry(ROAD_W, 0.08, 0.08), this.wallEdge);
      top.position.y = H;
      g.add(top);
      // the gap: two pillars of the star's light
      for (const s of [-1, 1]) {
        const p = new THREE.Mesh(new THREE.BoxGeometry(0.12, H, 0.12), this.moteMat);
        p.position.set(it.x + (s * gap) / 2, H / 2, 0);
        g.add(p);
      }
      g.position.x = 0;
    } else if (kind === 'gap') {
      // a gap of void across the whole beam (Maldek): the beam broken off, violet light along its edges
      // (the hole is drawn after the beam's own see-through light, or the beam shows through it and the
      // gap reads as two thin lines)
      if (!this.gapMat) {
        this.gapMat = new THREE.MeshBasicMaterial({ color: 0x020104, transparent: true, opacity: 0.97, depthWrite: false });
        this.gapEdge = new THREE.MeshBasicMaterial({ color: glow(DEBRIS_C, 1.3) });
        this.gapGeo = new THREE.PlaneGeometry(ROAD_W + 0.2, GAP_D).rotateX(-Math.PI / 2);
        this.gapEdgeGeo = new THREE.BoxGeometry(ROAD_W, 0.08, 0.14);
      }
      const hole = new THREE.Mesh(this.gapGeo, this.gapMat);
      hole.position.y = 0.05;
      hole.renderOrder = 3;
      g.add(hole);
      for (const s of [-1, 1]) {
        const e = new THREE.Mesh(this.gapEdgeGeo, this.gapEdge);
        e.position.set(0, 0.06, (s * GAP_D) / 2);
        g.add(e);
      }
      // chevrons of light over it, as over a barrier: leap here (on the dark beam the hole alone reads
      // too little)
      const c0 = g.children.length;
      for (let i = -2; i <= 2; i++) {
        const c = new THREE.Mesh(this.chevGeo, this.moteMat);
        c.position.set(i * 2.6, 1.4, 0);
        g.add(c);
      }
      it.chevs = g.children.slice(c0);
      it.x = 0;
    } else if (kind === 'debris') {
      // a piece of the dead world tumbling across the beam from one side to the other
      if (!this.debrisMat) {
        this.debrisMat = new THREE.MeshStandardMaterial({ color: 0x4a4256, roughness: 0.85, flatShading: true, emissive: new THREE.Color(DEBRIS_C).multiplyScalar(0.12) });
        this.debrisGeo = new THREE.DodecahedronGeometry(0.95, 0);
      }
      const rk = new THREE.Mesh(this.debrisGeo, this.debrisMat);
      rk.position.y = 1.0;
      const h = addSprite(new THREE.Color(DEBRIS_C), 0.35, 2.6);
      h.position.y = 1.0;
      g.add(rk, h);
      it.dir = Math.random() < 0.5 ? -1 : 1;
      it.x = -it.dir * (LANE + 2);
      it.vx = it.dir * rand(3.2, 4.6);
      it.mesh = rk;
      it.spin = rand(2, 4);
    } else if (kind === 'updraft') {
      // an updraft of warm cloud (Venus): a column of golden light rising off the beam, puffs climbing it
      it.x = rand(-LANE + 1.6, LANE - 1.6);
      if (!this.draftMat) {
        this.draftMat = new THREE.MeshBasicMaterial({ color: glow(HAZE_C, 1.3), transparent: true, opacity: 0.28, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
        this.draftGeo = new THREE.CylinderGeometry(1.5, 1.9, 9, 20, 1, true).translate(0, 4.5, 0);
        this.draftRingGeo = new THREE.RingGeometry(1.5, 1.9, 32).rotateX(-Math.PI / 2);
      }
      const col = new THREE.Mesh(this.draftGeo, this.draftMat);
      const base = new THREE.Mesh(this.draftRingGeo, this.moteMat);
      base.position.y = 0.06;
      g.add(col, base);
      it.puffs = [];
      for (let i = 0; i < 4; i++) {
        const p = addSprite(new THREE.Color(HAZE_C), 0.5, 1.6);
        p.position.y = i * 2.2;
        g.add(p);
        it.puffs.push(p);
      }
    } else if (kind === 'cargo') {
      // the Syndicate's cargo (Orion): a ring of cold light marks the beam where a crate will fall; it
      // drops out of the sky well ahead of the hero and stays, blocking that part of the lane
      if (!this.crateMat) {
        this.crateMat = new THREE.MeshStandardMaterial({ color: O_CRATE, roughness: 0.55, metalness: 0.45, emissive: new THREE.Color(O_BLUE).multiplyScalar(0.08) });
        this.crateGeo = new THREE.BoxGeometry(CRATE_W, CRATE_H, 1.6);
        this.crateEdge = new THREE.MeshBasicMaterial({ color: glow(O_BLUE, 2.2) });
        this.crateEdgeGeo = new THREE.BoxGeometry(CRATE_W + 0.06, 0.08, 1.66);
        this.dropMat = new THREE.MeshBasicMaterial({ color: glow(O_STAR, 1.8), transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
        this.dropGeo = new THREE.RingGeometry(CRATE_W * 0.62, CRATE_W * 0.72, 32).rotateX(-Math.PI / 2);
      }
      // (half of them where the hero is running: never settle in one lane)
      it.x = Math.random() < 0.5 ? clamp(m.player.x + rand(-0.6, 0.6), -LANE + 1.2, LANE - 1.2) : rand(-LANE + 1.2, LANE - 1.2);
      const ring = new THREE.Mesh(this.dropGeo, this.dropMat);
      ring.position.y = 0.06;
      const box = new THREE.Group();
      const b = new THREE.Mesh(this.crateGeo, this.crateMat);
      b.position.y = CRATE_H / 2;
      const e = new THREE.Mesh(this.crateEdgeGeo, this.crateEdge);
      e.position.y = CRATE_H;
      box.add(b, e);
      box.position.y = 16;
      box.visible = false;
      g.add(ring, box);
      it.ring = ring;
      it.box = box;
      it.fall = 0;
    } else if (kind === 'hound') {
      // a rift hound of the Syndicate running down the beam at the hero, its eyes red; close in, it
      // veers into the hero's lane
      if (!this.houndGeo) {
        const H = houndGeo();
        this.houndGeo = H.body;
        this.houndGlowGeo = H.glow;
        this.houndMat = new THREE.MeshLambertMaterial({ vertexColors: true });
        this.houndGlowMat = new THREE.MeshBasicMaterial({ vertexColors: true });
      }
      it.x = rand(-LANE + 0.8, LANE - 0.8);
      const body = new THREE.Mesh(this.houndGeo, this.houndMat);
      const gl = new THREE.Mesh(this.houndGlowGeo, this.houndGlowMat);
      const hg = new THREE.Group();
      hg.add(body, gl);
      hg.scale.setScalar(1.25);
      hg.rotation.y = 0; // (it faces +z: down the beam, at the hero)
      const eyes = addSprite(new THREE.Color(0xff4a3a), 0.8, 1.2);
      eyes.position.set(0, 0.9, 0.7);
      g.add(hg, eyes);
      it.mesh = hg;
    } else if (kind === 'bar') {
      // a low barrier of shadow across the whole beam, light-chevrons over it: leap it
      const H = 1.25;
      const w = new THREE.Mesh(this.barGeo, this.barMat);
      w.position.y = H / 2;
      const top = new THREE.Mesh(this.barTopGeo, this.wallEdge);
      top.position.y = H;
      g.add(w, top);
      for (let i = -2; i <= 2; i++) {
        const c = new THREE.Mesh(this.chevGeo, this.moteMat);
        c.position.set(i * 2.6, H + 0.75, 0);
        g.add(c);
      }
      it.x = 0;
      it.chevs = g.children.slice(2);
    }
    if (kind !== 'wall') g.position.x = it.x;
    g.position.z = it.z;
    this.g.add(g);
    this.items.push(it);
  }

  k() {
    return clamp(this.m.t / this.o.time, 0, 1);
  }

  director(dt) {
    const m = this.m;
    if (m.phase !== 'play') return;
    const k = this.k(), T = this.timers;
    if (k >= 0.97) return; // (the star is close: nothing more comes down)
    if ((T.mote -= dt) <= 0) {
      T.mote = rand(0.55, 0.85);
      this.spawn('mote');
    }
    if ((T.shard -= dt) <= 0) {
      T.shard = Math.max(0.34, 1.15 - k * 0.85) * rand(0.8, 1.2);
      this.spawn('shard');
      if (k > 0.5 && Math.random() < 0.35) this.spawn('shard');
    }
    if ((T.ring -= dt) <= 0) {
      T.ring = rand(5, 7);
      this.spawn('ring');
    }
    if (m.t > 12 && (T.wall -= dt) <= 0) {
      T.wall = Math.max(6.5, 12 - k * 6);
      this.spawn('wall');
    }
    // low barriers to leap (never right on a wall's heels; on Maldek's broken beam its gaps take their place)
    if (!this.o.broken && m.t > 18 && (T.bar -= dt) <= 0) {
      T.bar = Math.max(7, 12 - k * 5) * rand(0.85, 1.15);
      if (T.wall < 1.6) T.wall += 2;
      this.spawn('bar');
    }
    // a dust storm (the Star of Mars): a warning, then four seconds of wind across the beam and a short
    // view, never in the last stretch
    if (this.o.storm && k < 0.92 && !(this.stormT > 0)) {
      this.stormIn = (this.stormIn ?? 14) - dt;
      if (this.stormIn <= 0) {
        this.stormIn = rand(11, 15);
        this.stormT = 4.5;
        this.wind = Math.random() < 0.5 ? -1 : 1;
        m.app.ui.banner('DUST STORM', `The wind blows ${this.wind > 0 ? 'right' : 'left'} across the beam · steer against it`, 1.8);
        m.app.sfx.play('alarm');
      }
    }
    // Maldek's beam: gaps of void to leap (never on a wall's or a barrier's heels), and pieces of the
    // world tumbling across it
    if (this.o.broken && m.t > 8 && (T.gap -= dt) <= 0) {
      T.gap = Math.max(6.5, 10 - k * 3) * rand(0.85, 1.15);
      if (T.wall > 1.4) this.spawn('gap');
      else T.gap = 1.4;
    }
    if (this.o.debris && m.t > 5 && (T.debris -= dt) <= 0) {
      T.debris = Math.max(3.5, 6.5 - k * 2.5) * rand(0.8, 1.2);
      this.spawn('debris');
    }
    // Orion's beam: cargo dropped across it (never on a wall's heels), and rift hounds running down it,
    // in pairs later on
    if (this.o.cargo && m.t > 6 && (T.cargo -= dt) <= 0) {
      T.cargo = Math.max(5.5, 9 - k * 3) * rand(0.85, 1.15);
      if (T.wall > 1.5) this.spawn('cargo');
      else T.cargo = 1.5;
      if (!this.cargoTold) {
        this.cargoTold = true;
        m.app.ui.banner('CARGO DROP', 'A ring marks where it falls · steer round the crate, or Light Step through it', 2.2);
      }
    }
    if (this.o.hounds && m.t > 10 && (T.hound -= dt) <= 0) {
      T.hound = Math.max(4, 7.5 - k * 3) * rand(0.8, 1.2);
      this.spawn('hound');
      if (k > 0.55 && Math.random() < 0.3) this.spawn('hound');
      if (!this.houndTold) {
        this.houndTold = true;
        m.app.ui.banner('RIFT HOUNDS', 'They run down the beam at you · a Light Step breaks them', 2.2);
      }
    }
    // Venus' beam: updrafts of warm cloud now and then (never on a wall's heels), and banks of golden
    // haze rolling down it that hide what comes until it is close
    if (this.o.updraft && m.t > 6 && (T.updraft -= dt) <= 0) {
      T.updraft = rand(8, 11);
      if (T.wall > 1.5) this.spawn('updraft');
      else T.updraft = 1.5;
    }
    if (this.o.haze && k < 0.92 && !(this.hazeT > 0)) {
      this.hazeIn = (this.hazeIn ?? 15) - dt;
      if (this.hazeIn <= 0) {
        this.hazeIn = rand(13, 17);
        this.hazeT = HAZE_T;
        m.app.ui.banner('GOLDEN HAZE', 'A bank of cloud rolls down the beam · what comes is hidden until close', 1.8);
        m.app.sfx.play('alarm');
      }
    }
    // Earth's shadow (the Star of the Moon): now and then Earth turns its night to the Moon and the beam
    // goes dark for five seconds; its motes shine silver then, worth double, and four or more caught in
    // one shadow make a FULL MOON
    if (this.o.eclipse && k < 0.92 && !(this.eclT > 0)) {
      this.eclIn = (this.eclIn ?? 13) - dt;
      if (this.eclIn <= 0) {
        this.eclIn = rand(12, 16);
        this.eclT = ECL_T;
        this.eclMotes = 0;
        m.app.ui.banner('EARTH\'S SHADOW', 'Earth turns its night to the Moon · the beam goes dark · its motes shine silver: worth double', 1.8);
        m.app.sfx.play('alarm');
      }
    }
  }

  // the end of Earth's shadow: a FULL MOON for four or more silver motes caught in it
  endEclipse() {
    const m = this.m, P = m.player, n = this.eclMotes || 0;
    if (n < 4 || m.phase !== 'play' || P.dead) return;
    m.hp = Math.min(m.stats.maxHp, m.hp + m.stats.maxHp * 0.06);
    this.light += 3;
    m.app.ui.multikill(`FULL MOON ×${n}`, null, 1.3);
    m.rings.spawn(P.x, P.z, 3.4, SILVER, 0.5);
    m.particles.burst(P.x, 1.6, P.z, SILVER, 34, 6, 0.12, 0.6, 2);
    m.app.flash(0.2);
    m.app.sfx.play('rare');
  }

  // on the beam the hero steers quicker than they run anywhere else (the same for every hero), and
  // keeps to it (a storm's wind pushes them sideways)
  pullPlayer(P, dt) {
    const m = this.m;
    if (!(m.dashT > 0) && !P.dead && m.phase === 'play') {
      P.x -= P.vx * dt;
      P.z -= P.vz * dt;
      const mv = m.app.input.move(m);
      this.vx = damp(this.vx, (mv.x || 0) * LAT, 16, dt);
      this.vz = damp(this.vz, (mv.z || 0) * 5, 10, dt);
      P.x += this.vx * dt;
      P.z += this.vz * dt;
      P.vx = this.vx;
      P.vz = this.vz;
      if (this.stormT > 0) P.x += this.wind * STORM_WIND * Math.min(1, this.stormT, 4.5 - this.stormT + 0.3) * dt;
    }
    P.x = clamp(P.x, -LANE, LANE);
    P.z = clamp(P.z, -2.5, 2.5);
  }

  update(dt) {
    const m = this.m, P = m.player, k = this.k();
    this.boostT = Math.max(0, this.boostT - dt);
    this.speed = lerp(SPEED[0], SPEED[1], k) * (this.boostT > 0 ? BOOST : 1);
    // (won, the hero runs on into the star; lost, the beam slows to a stop)
    const run = m.phase === 'play' || m.phase === 'won' ? this.speed * dt : this.speed * dt * Math.max(0, 0.3 - m.endT * 0.15);
    this.ran += run;
    this.uni.uTime.value = m.clock;
    this.uni.uRun.value = this.ran;
    // the hero runs up the beam (always running, facing the star, leaning into the steering); a leap
    // carries them up over the shadow
    if (!P.dead) {
      P.moving = 1;
      P.yaw = angleLerp(P.yaw, Math.PI - clamp(P.vx * 0.04, -0.4, 0.4), 1 - Math.exp(-12 * dt));
      if (m.hero) m.hero.cheer = 0;
    }
    if (this.leapT > 0) {
      this.leapT = Math.max(0, this.leapT - dt);
      const q = 1 - this.leapT / this.leapMax;
      P.y = Math.sin(q * Math.PI) * this.leapH;
      if (this.leapT === 0) {
        P.y = 0;
        m.particles.burst(P.x, 0.2, P.z, this.col.getHex(), 12, 3, 0.1, 0.4, 0.5);
      }
    }
    // riding an updraft (Venus): up, held high over everything, down again; three motes or more caught
    // up there make a SKY RIDE
    if (this.rideT > 0) {
      this.rideT = Math.max(0, this.rideT - dt);
      const q = 1 - this.rideT / RIDE_T;
      P.y = RIDE_H * Math.min(1, q / 0.22, (1 - q) / 0.22);
      if (Math.random() < 0.5) m.particles.burst(P.x, P.y - 0.4, P.z + 0.3, HAZE_C, 1, 1, 0.12, 0.5, -1);
      if (this.rideT === 0) {
        P.y = 0;
        const n = this.rideMotes || 0;
        if (n >= 3 && m.phase === 'play' && !P.dead) {
          m.hp = Math.min(m.stats.maxHp, m.hp + m.stats.maxHp * 0.05);
          this.light += 2;
          m.app.ui.multikill(`SKY RIDE ×${n}`, null, 1.2);
          m.rings.spawn(P.x, P.z, 3.2, HAZE_C, 0.45);
          m.app.sfx.play('rare');
        }
      }
    }
    const air = (P.y || 0) > 1.0;
    // (once the opening card has gone: what the hero can do on the beam)
    if (!this.hinted && m.t > 3.4) {
      this.hinted = true;
      m.app.ui.banner('LEAP · STEP · RUSH', `${m.app.isMobile ? 'LEAP' : 'LEAP (E)'} over shards and barriers${this.o.lowg ? ' (here your leaps float)' : ''} · Light Step breaks a shard · rings send you rushing`, 3.2);
    }
    // the hero's shadow on the beam (it shows how high a leap is)
    this.shade.position.set(P.x, 0.04, P.z);
    this.shade.scale.setScalar(Math.max(0.4, 1 - (P.y || 0) * 0.18));
    this.shade.material.opacity = 0.5 - (P.y || 0) * 0.08;
    // a trail of the star's light behind the hero, brighter at speed
    this.trailT = (this.trailT || 0) - dt;
    if (this.trailT <= 0 && !P.dead) {
      this.trailT = this.boostT > 0 ? 0.02 : 0.04;
      m.particles.burst(P.x + rand(-0.2, 0.2), (P.y || 0) + rand(0.4, 1.4), P.z + 0.5, this.col.getHex(), this.boostT > 0 ? 3 : 1, 0.6, 0.12, 0.45, -2);
    }
    // a chain of motes caught one after another
    this.chainT = Math.max(0, this.chainT - dt);
    if (this.chainT === 0) this.chain = 0;
    // the view widens as the run quickens
    const cam = m.camera, fov = this.fov0 + (this.speed - SPEED[0]) * 0.55 + (this.boostT > 0 ? 3 : 0);
    if (Math.abs(cam.fov - fov) > 0.05) {
      cam.fov = damp(cam.fov, fov, 3, dt);
      cam.updateProjectionMatrix();
    }
    // the light fades as the hero climbs (more toward the top)
    if (m.phase === 'play' && !P.dead) {
      m.hp -= m.stats.maxHp * (0.026 + 0.012 * k) * dt;
      if (m.hp <= 0) {
        m.hp = 0;
        m.lastHit = { by: 'The climb', dmg: 0 };
        m.lose('Your light ran out on the beam');
      }
    }
    // what comes down the beam
    for (const it of this.items) {
      it.z += run;
      it.g.position.z = it.z;
      if (it.mesh && it.spin) it.mesh.rotation.set(m.clock * it.spin, m.clock * it.spin * 0.7, 0);
      if (it.kind === 'ring') it.mesh.rotation.z = m.clock * 0.8;
      if (it.chevs) for (let i = 0; i < it.chevs.length; i++) it.chevs[i].position.y = 2.0 + Math.sin(m.clock * 6 + i) * 0.15;
      if (it.puffs) for (let i = 0; i < it.puffs.length; i++) it.puffs[i].position.y = ((m.clock * 3 + i * 2.2) % 8.8) + 0.3;
      // (a crate falls into its ring well ahead of the hero; a hound runs on down the beam, faster than
      // it, veering into the hero's lane as it nears)
      if (it.kind === 'cargo') {
        if (!it.box.visible && it.z > CRATE_DROP_Z) {
          it.box.visible = true;
          m.app.sfx.play('whoosh');
        }
        if (it.box.visible && it.fall < 1) {
          it.fall = Math.min(1, it.fall + dt / 0.55);
          it.box.position.y = 16 * (1 - it.fall * it.fall);
          if (it.fall >= 1) {
            it.ring.visible = false;
            m.particles.burst(it.x, 0.4, it.z, O_STAR, 14, 5, 0.14, 0.5, 2);
            if (it.z > -40) m.shake = Math.max(m.shake, 0.25);
          }
        } else if (!it.box.visible) it.ring.material.opacity = 0.55 + 0.4 * Math.abs(Math.sin(m.clock * 7));
      }
      if (it.kind === 'hound' && m.phase === 'play') {
        it.z += HOUND_RUN * dt;
        it.g.position.z = it.z;
        if (P.z - it.z < 16) it.x = damp(it.x, clamp(P.x, -LANE, LANE), 1.4, dt);
        it.g.position.x = it.x;
        it.mesh.position.y = Math.abs(Math.sin(m.clock * 14 + it.z)) * 0.18;
      }
      // (a tumbling piece of the dead world crosses the beam as it comes down it)
      if (it.kind === 'debris') {
        it.x += it.vx * dt;
        it.g.position.x = it.x;
        if (Math.abs(it.x) > LANE + 3) it.done = true;
      }
      // an updraft: run into its column and it lifts you
      if (it.kind === 'updraft' && !it.hit && m.phase === 'play' && !P.dead && Math.abs(it.z - P.z) < 0.8 && Math.abs(it.x - P.x) < 1.7 && !(this.rideT > 0)) {
        it.hit = true;
        this.rideT = RIDE_T;
        this.rideMotes = 0;
        this.leapT = 0;
        m.particles.burst(P.x, 0.6, P.z, HAZE_C, 24, 5, 0.12, 0.6, 3);
        m.app.sfx.play('whoosh');
      }
      if (it.hit || m.phase !== 'play' || P.dead) continue;
      const dz = Math.abs(it.z - P.z), dx = Math.abs(it.x - P.x);
      // (on the Moon's beam a floating leap still catches the motes it passes)
      if (it.kind === 'mote' && dz < 1.0 && dx < 1.1 && ((P.y || 0) < (this.o.lowg ? 3.4 : 2) || this.rideT > 0)) {
        if (this.rideT > 0) this.rideMotes = (this.rideMotes || 0) + 1;
        it.hit = true;
        it.g.visible = false;
        // a chain of motes, one soon after another, gives more light the longer it runs (in Earth's
        // shadow a mote shines silver: double)
        const silver = this.eclT > 0;
        this.chain++;
        this.chainT = 1.6;
        m.hp = Math.min(m.stats.maxHp, m.hp + m.stats.maxHp * (0.03 + Math.min(0.02, this.chain * 0.002)) * (silver ? 2 : 1));
        this.light += silver ? 2 : 1;
        if (silver) this.eclMotes = (this.eclMotes || 0) + 1;
        m.particles.burst(P.x, 1.2 + (P.y || 0), P.z, silver ? SILVER : this.col.getHex(), silver ? 14 : 8, 3, 0.1, 0.4, 1);
        m.app.sfx.play('pickup');
        if (this.chain >= 5 && this.chain % 5 === 0) {
          m.app.ui.multikill(`LIGHT CHAIN ×${this.chain}`, null, 1.1);
          m.rings.spawn(P.x, P.z, 2.6, this.col.getHex(), 0.4);
        }
      } else if (it.kind === 'shard' && dz < 0.9 && dx < 1.15 && !air) {
        it.hit = true;
        it.g.visible = false;
        m.particles.burst(it.x, 1.1, P.z, SHADOW, 14, 5, 0.12, 0.5, 2);
        // (a Light Step breaks a shard unharmed)
        if (m.dashT > 0) m.app.sfx.play('zap');
        else {
          m.damagePlayer(m.stats.maxHp * 0.16, 'A shard of shadow');
          this.chain = 0;
        }
      } else if (it.kind === 'ring' && dz < 0.6) {
        it.hit = true;
        if (dx < 1.9) {
          // a ring of light: light back, and a rush up the beam
          it.g.visible = false;
          m.hp = Math.min(m.stats.maxHp, m.hp + m.stats.maxHp * 0.1);
          this.light += 3;
          this.boostT = 2.2;
          m.particles.burst(P.x, 1.8, P.z, this.col.getHex(), 30, 6, 0.12, 0.6, 2);
          m.app.flash(0.15);
          m.app.sfx.play('rare');
          m.app.ui.multikill('RUSH', null, 0.8);
        }
      } else if (it.kind === 'bar' && dz < 0.5) {
        it.hit = true;
        if (!air && !(m.dashT > 0)) {
          m.damagePlayer(m.stats.maxHp * 0.18, 'A barrier of shadow');
          m.shake = Math.max(m.shake, 0.5);
          this.chain = 0;
        } else m.particles.burst(P.x, 0.6, P.z, this.col.getHex(), 10, 3, 0.1, 0.4, 1);
      } else if (it.kind === 'gap' && dz < 0.5) {
        // a gap of void: over it in the air, or into the void (it hurts, and the run stumbles); three
        // cleared one after another, UNBROKEN
        it.hit = true;
        if (!air && !(this.rideT > 0)) {
          m.damagePlayer(m.stats.maxHp * 0.2, 'The void of a broken beam');
          m.shake = Math.max(m.shake, 0.6);
          m.particles.burst(P.x, 0.2, P.z, DEBRIS_C, 16, 4, 0.12, 0.5, -2);
          this.chain = 0;
          this.gapRun = 0;
        } else {
          // (cleared: the void gives a little light back)
          m.hp = Math.min(m.stats.maxHp, m.hp + m.stats.maxHp * 0.02);
          this.gapRun = (this.gapRun || 0) + 1;
          if (this.gapRun % 3 === 0) {
            m.hp = Math.min(m.stats.maxHp, m.hp + m.stats.maxHp * 0.05);
            this.light += 2;
            m.app.ui.multikill(`UNBROKEN ×${this.gapRun}`, null, 1.1);
            m.rings.spawn(P.x, P.z, 3, DEBRIS_C, 0.4);
          }
        }
      } else if (it.kind === 'debris' && dz < 1.0 && dx < 1.35 && !air && !(this.rideT > 0)) {
        it.hit = true;
        it.g.visible = false;
        m.particles.burst(it.x, 1.0, P.z, DEBRIS_C, 18, 5, 0.12, 0.5, 2);
        if (m.dashT > 0) m.app.sfx.play('zap');
        else {
          m.damagePlayer(m.stats.maxHp * 0.11, 'A piece of the dead world');
          m.shake = Math.max(m.shake, 0.5);
          this.chain = 0;
        }
      } else if (it.kind === 'cargo' && it.fall >= 1 && dz < 1.1 && dx < CRATE_W / 2 + 0.45) {
        // a landed crate: steer round it, or a Light Step bursts it open (its cargo spills as light)
        it.hit = true;
        it.box.visible = false;
        m.particles.burst(it.x, 1.1, P.z, O_BLUE, 22, 6, 0.14, 0.6, 2);
        if (m.dashT > 0) {
          m.hp = Math.min(m.stats.maxHp, m.hp + m.stats.maxHp * 0.03);
          this.light += 1;
          m.app.ui.multikill('CARGO BURST', null, 0.8);
          m.app.sfx.play('zap');
        } else {
          m.damagePlayer(m.stats.maxHp * 0.17, 'A Syndicate crate');
          m.shake = Math.max(m.shake, 0.5);
          this.chain = 0;
        }
      } else if (it.kind === 'hound' && dz < 0.9 && dx < 1.05 && !air && !(this.rideT > 0)) {
        it.hit = true;
        it.g.visible = false;
        m.particles.burst(it.x, 0.9, P.z, 0xff4a3a, 14, 5, 0.12, 0.5, 2);
        if (m.dashT > 0) {
          // broken by a Light Step: a little light back; three in a row, THE PACK BROKEN
          m.hp = Math.min(m.stats.maxHp, m.hp + m.stats.maxHp * 0.02);
          this.houndRun = (this.houndRun || 0) + 1;
          if (this.houndRun % 3 === 0) {
            m.hp = Math.min(m.stats.maxHp, m.hp + m.stats.maxHp * 0.05);
            this.light += 2;
            m.app.ui.multikill(`THE PACK BROKEN ×${this.houndRun}`, null, 1.1);
            m.rings.spawn(P.x, P.z, 3, O_BLUE, 0.4);
          }
          m.app.sfx.play('zap');
        } else {
          m.damagePlayer(m.stats.maxHp * 0.09, 'A rift hound');
          this.houndRun = 0;
          this.chain = 0;
        }
      } else if (it.kind === 'wall' && dz < 0.5) {
        it.hit = true;
        if (dx > 1.55 && !(m.dashT > 0) && !(this.rideT > 0)) {
          m.damagePlayer(m.stats.maxHp * 0.24, 'A wall of shadow');
          m.shake = Math.max(m.shake, 0.6);
        }
      }
    }
    for (const it of this.items) if (it.z > NEAR) it.done = true;
    if (!this.keep) this.keep = new Set([this.moteGeo, this.shardGeo, this.ringGeo, this.moteMat, this.shardMat, this.ringMat, this.wallMat, this.wallEdge, this.barGeo, this.barTopGeo, this.barMat, this.chevGeo]);
    if (this.draftMat && !this.keep.has(this.draftMat)) for (const x of [this.draftMat, this.draftGeo, this.draftRingGeo]) this.keep.add(x);
    if (this.gapMat && !this.keep.has(this.gapMat)) for (const x of [this.gapMat, this.gapEdge, this.gapGeo, this.gapEdgeGeo]) this.keep.add(x);
    if (this.debrisMat && !this.keep.has(this.debrisMat)) for (const x of [this.debrisMat, this.debrisGeo]) this.keep.add(x);
    if (this.crateMat && !this.keep.has(this.crateMat)) for (const x of [this.crateMat, this.crateGeo, this.crateEdge, this.crateEdgeGeo, this.dropMat, this.dropGeo]) this.keep.add(x);
    if (this.houndMat && !this.keep.has(this.houndMat)) for (const x of [this.houndMat, this.houndGeo, this.houndGlowMat, this.houndGlowGeo]) this.keep.add(x);
    for (const it of this.items) if (it.done) drop(this.g, it.g, this.keep);
    this.items = this.items.filter((x) => !x.done);
    // a dust storm: the view closes in, red dust blows across, the streaks go with the wind
    const storm = this.stormT > 0 ? Math.min(1, this.stormT, 4.5 - this.stormT) : 0;
    if (this.stormT > 0) this.stormT -= dt;
    if (this.o.storm) {
      const F = m.scene.fog;
      F.near = lerp(30, 6, storm);
      F.far = lerp(92, 30, storm);
      F.color.setRGB(lerp(0.02, 0.2, storm), lerp(0.03, 0.085, storm), lerp(0.09, 0.05, storm));
      m.scene.background.copy(F.color);
      this.streakMat.color.copy(this.streakCol).lerp(this.dustCol, storm);
      if (storm > 0.2 && Math.random() < storm * 0.8) m.particles.burst(P.x - this.wind * rand(4, 8), rand(0.5, 4), P.z - rand(2, 14), 0xc06a3a, 2, 2, 0.14, 0.6, 0);
    }
    // a bank of golden haze (Venus): the view closes in to a few steps, all gold
    const haze = this.hazeT > 0 ? Math.min(1, this.hazeT, HAZE_T - this.hazeT) : 0;
    if (this.hazeT > 0) this.hazeT -= dt;
    if (this.o.haze) {
      const F = m.scene.fog;
      F.near = lerp(30, 4, haze);
      F.far = lerp(92, 24, haze);
      F.color.setRGB(lerp(0.02, 0.42, haze), lerp(0.03, 0.3, haze), lerp(0.09, 0.12, haze));
      m.scene.background.copy(F.color);
      this._hazeS = this._hazeS || new THREE.Color(HAZE_C);
      this.streakMat.color.copy(this.streakCol).lerp(this._hazeS, haze);
    }
    // Earth's shadow: the beam, its tunnel and the far view go dark; the motes turn silver
    const ecl =this.eclT > 0 ? Math.min(1, this.eclT, ECL_T - this.eclT) : 0;
    if (this.eclT > 0) {
      this.eclT -= dt;
      if (this.eclT <= 0) this.endEclipse();
    }
    if (this.o.eclipse) {
      const F = m.scene.fog;
      F.near = lerp(30, 9, ecl);
      F.far = lerp(92, 46, ecl);
      F.color.setRGB(lerp(0.02, 0.004, ecl), lerp(0.03, 0.006, ecl), lerp(0.09, 0.02, ecl));
      m.scene.background.copy(F.color);
      this.uni.uC.value.copy(this.col).multiplyScalar(1 - 0.72 * ecl);
      this._moteC = this._moteC || glow(this.col.getHex(), 2.6);
      this._silverC = this._silverC || glow(SILVER, 3.2);
      this.moteMat.color.copy(this._moteC).lerp(this._silverC, ecl);
      this.streakMat.opacity = 0.8 * (1 - 0.6 * ecl);
    }
    // the streaks rush past
    const a = this.streakGeo.attributes.position.array;
    for (let i = 0; i < this.streaks.length; i++) {
      const s = this.streaks[i];
      s.z += run * s.s * 1.6;
      if (storm > 0) {
        s.x += this.wind * 26 * storm * dt;
        if (Math.abs(s.x) > 16) s.x = -Math.sign(s.x) * 16;
      }
      if (s.z > NEAR) s.z -= NEAR - (FAR - 60);
      a[i * 3] = s.x;
      a[i * 3 + 1] = s.y;
      a[i * 3 + 2] = s.z;
    }
    this.streakGeo.attributes.position.needsUpdate = true;
    // the star's own shapes along the beam
    for (const p of this.side) {
      p.position.z += run;
      if (p.position.z > NEAR + 4) p.position.z -= SIDE_LEN;
    }
    // the star draws near, and at the end floods the view
    const near = k * k;
    this.star.position.z = lerp(-150, -60, near);
    this.star.position.y = lerp(9, 5, near);
    const grow = 1 + near * 2.5 + (this.finale ? this.finale * 3.2 : 0);
    this.starCore.scale.setScalar(7 * grow);
    this.starRays.scale.setScalar(30 * grow);
    this.starHalo.scale.setScalar(50 * grow);
    this.starRays.material.rotation = m.clock * 0.1;
    if (this.finale !== undefined) this.finale = Math.min(1, this.finale + dt * 0.6);
  }

  camera(cam, dt) {
    const m = this.m, P = m.player;
    if (m.cine && m.cine.kind === 'intro') {
      m.cine = null;
      m.app.ui.cine(false);
    }
    // low behind the hero, looking up the beam to the star
    const tr = m.app.save.noShake ? 0 : Math.min(1.2, m.shake), amp = tr * tr, tt = m.clock * 24;
    m.shake = Math.max(0, m.shake - dt * 1.8);
    const up = cam.aspect < 0.9;
    this.cx = damp(this.cx ?? 0, P.x * 0.8, 8, dt);
    this.cy = damp(this.cy ?? 0, (P.y || 0) * 0.45, 8, dt);
    // won: the view rises behind the hero as they run on into the star's light
    const e = m.phase === 'won' ? Math.min(1, (this.endK = (this.endK || 0) + dt * 0.45)) : 0, ee = e * e * (3 - 2 * e);
    const sway = Math.sin(m.clock * 9) * 0.04 * (this.speed / SPEED[1]); // (the run's stride, felt in the view)
    cam.position.set(this.cx + Math.sin(tt) * amp * 0.4, (up ? 4.6 : 3.4) + this.cy + sway + ee * 3 + Math.sin(tt * 1.3) * amp * 0.3, P.z + (up ? 10.5 : 8.5) + ee * 4);
    cam.up.set(0, 1, 0);
    cam.lookAt(this.cx * 1.05, (up ? 1.0 : 1.4) + this.cy + ee * 4, P.z - 14 - ee * 20);
    return true;
  }

  check() {
    const m = this.m;
    if (m.phase !== 'play') return;
    if (m.t >= this.o.time - 2.5 && this.finale === undefined) {
      this.finale = 0;
      m.app.ui.banner('THE STAR', 'Its light takes you in', 2, true);
      m.app.sfx.play('portal');
    }
    if (m.t >= this.o.time) {
      m.app.flash(1);
      m.win();
    }
  }

  text() {
    return `RUN UP THE BEAM  ${fmtTime(Math.max(0, this.o.time - this.m.t))}`;
  }

  progress() {
    return { label: `Climbed ${Math.round(this.k() * 100)}% of the way into the star`, v: this.k() };
  }

  // the balance bot: run toward the light, away from the shadow, through the gaps
  botSteer(mv) {
    const P = this.m.player;
    let best = P.x, bs = -Infinity;
    for (let cx = -LANE; cx <= LANE + 0.01; cx += 0.5) {
      let s = -Math.abs(cx - P.x) * 0.15;
      for (const it of this.items) {
        if (it.hit) continue;
        const ahead = P.z - it.z;
        if (ahead < -0.5 || ahead > 26) continue;
        const w = 1 - ahead / 30, d = Math.abs(cx - it.x);
        if (it.kind === 'mote' && d < 1.0) s += 1 * w;
        if (it.kind === 'ring' && d < 1.6) s += 3 * w;
        if (it.kind === 'updraft' && d < 1.5) s += 4 * w;
        if (it.kind === 'debris' && Math.abs(it.x + it.vx * Math.max(0, ahead / this.speed) - cx) < 1.6) s -= 8 * w;
        if (it.kind === 'shard' && d < 1.5) s -= 7 * w;
        if (it.kind === 'wall' && d > 1.3) s -= 12 * w;
        if (it.kind === 'cargo' && d < CRATE_W / 2 + 0.9) s -= 10 * w;
        if (it.kind === 'hound' && d < 1.3) s -= 5 * w;
      }
      if (s > bs) {
        bs = s;
        best = cx;
      }
    }
    mv.x = clamp((best - P.x) * 0.9, -1, 1);
    mv.z = 0;
    // leap a barrier as it comes, or a shard right ahead that can no longer be stepped round; a hound
    // or a crate right ahead and in the way: a Light Step through it
    const soon = this.speed * 0.42;
    for (const it of this.items) {
      if (it.hit) continue;
      const ahead = P.z - it.z;
      if ((it.kind === 'hound' || it.kind === 'cargo') && ahead > 0 && ahead < 2.4 && Math.abs(it.x - P.x) < (it.kind === 'cargo' ? CRATE_W / 2 + 0.4 : 1.0)) {
        this.m.dash();
        break;
      }
      if (ahead > 0 && ahead < soon && (it.kind === 'bar' || it.kind === 'gap' || (it.kind === 'shard' && Math.abs(it.x - P.x) < 1.1 && ahead < soon * 0.6))) {
        this.m.gather();
        break;
      }
    }
  }

  dispose() {
    drop(this.m.scene, this.g);
  }
}

// ================================================================ the Memory
const SOUL_R = 0.42, GATHER_CD = 9, QUAKE_WARN = 2.4, QUAKE_OPEN = 2.0;
// (Orion's memory: a soul is lifted LIFT_H high in LIFT_T seconds)
const LIFT_T = 4.2, LIFT_H = 7;
class Memory {
  constructor(m) {
    this.m = m;
    this.o = m.def.obj;
    this.need = this.o.need;
    m.silent = true;
    m.noSpawn = true;
    this.souls = [];
    this.line = [];
    this.trail = [];
    this.saved = 0;
    this.lost = 0;
    this.soulT = 0.5;
    this.wraithT = 2.5;
    this.deliverT = 0;
    this.colourK = -1;
    this.gate = { x: this.o.gate[0], z: this.o.gate[1] };
    this.build();
    if (this.o.relays) this.buildRelays();
    this.grabColours();
    this.applyColour(0);
    m.app.ui.banner('THE MEMORY', `In ${starOf(m).memory}, only you are in colour · lead the lost souls into the light`, 3.2, true);
  }

  build() {
    const m = this.m, sc = m.scene;
    const g = (this.g = new THREE.Group());
    sc.add(g);
    // the light the souls go home into: a column of warm light over a ring on the ground
    const gate = new THREE.Group();
    gate.position.set(this.gate.x, 0, this.gate.z);
    this.colMat = new THREE.MeshBasicMaterial({ color: glow(SOUL, 0.7), transparent: true, opacity: 0.18, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
    const col = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 2.4, 30, 32, 1, true).translate(0, 15, 0), this.colMat);
    const ring = new THREE.Mesh(new THREE.RingGeometry(2.6, 3.0, 64).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: glow(SOUL, 2.2), transparent: true, opacity: 0.9, depthWrite: false }));
    ring.position.y = 0.06;
    const disk = new THREE.Mesh(new THREE.CircleGeometry(2.6, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: glow(SOUL, 0.6), transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false }));
    disk.position.y = 0.05;
    const gl = addSprite(new THREE.Color(SOUL), 0.5, 9);
    gl.position.y = 2;
    gate.add(col, ring, disk, gl);
    g.add(gate);
    this.gateG = gate;
    // a lost soul: a figure of warm light, a little see-through, a glow round it
    this.soulBody = new THREE.MeshBasicMaterial({ color: glow(SOUL, 0.95), transparent: true, opacity: 0.8, depthWrite: false });
    this.soulGeo = mergeParts([
      part(G.cap(0.2, 0.55, 3, 8), 0xffffff, [0, 0.75, 0]),
      part(G.sphere(0.16, 10, 8), 0xffffff, [0, 1.38, 0]),
    ]);
    // the arrow at the hero's feet: to the light when souls follow, else to the nearest lost soul
    const ag = new THREE.ShapeGeometry(new THREE.Shape([new THREE.Vector2(0, 0.6), new THREE.Vector2(0.36, 0), new THREE.Vector2(0.13, 0.07), new THREE.Vector2(0, -0.05), new THREE.Vector2(-0.13, 0.07), new THREE.Vector2(-0.36, 0)]));
    ag.rotateX(Math.PI / 2);
    this.arrow = new THREE.Mesh(ag, new THREE.MeshBasicMaterial({ color: glow(SOUL, 2), transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    this.arrow.visible = false;
    g.add(this.arrow);
  }

  // the Overseer's relay masts (the Star of the Moon): in the memory's silver they alone keep their cold
  // light. Each one standing makes the wraiths an eighth quicker; a Light Step through one cuts it
  buildRelays() {
    const metal = new THREE.MeshStandardMaterial({ color: 0x5a5e6a, roughness: 0.4, metalness: 0.6 });
    const lit = new THREE.MeshBasicMaterial({ color: glow(GREY_LIGHT, 2.4) });
    this.relays = this.o.relays.map(([x, z]) => {
      const g = new THREE.Group(), h = 9;
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.34, h, 6), metal);
      pole.position.y = h / 2;
      g.add(pole);
      for (const y of [h * 0.5, h * 0.72, h * 0.9]) {
        const bar = new THREE.Mesh(new THREE.BoxGeometry(2.6 - y * 0.14, 0.1, 0.1), metal);
        bar.position.y = y;
        g.add(bar);
      }
      const tip = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), lit);
      tip.position.y = h + 0.4;
      const halo = addSprite(new THREE.Color(GREY_LIGHT), 0.6, 4.5);
      halo.position.y = h + 0.4;
      const ring = new THREE.Mesh(new THREE.RingGeometry(1.6, 1.9, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: glow(GREY_LIGHT, 1.6), transparent: true, opacity: 0.7, depthWrite: false }));
      ring.position.y = 0.06;
      g.add(tip, halo, ring);
      g.position.set(x, 0, z);
      this.g.add(g);
      return { x, z, g, tip, halo, ring, alive: true, fall: 0, side: 1 };
    });
  }

  relaysUp() {
    return (this.relays || []).filter((r) => r.alive).length;
  }

  // Maldek's memory: the night it broke, again and again. A crack glows across the floor (through the
  // line of souls, or near the hero) for QUAKE_WARN seconds, then opens for QUAKE_OPEN: every soul on it
  // as it opens falls into the void (and every wraith: THE VOID TAKES THEM). Three souls or more in the
  // line and none lost to it: ALL SAFE
  crackDist(C, x, z) {
    return Math.abs((x - C.cx) * C.uz - (z - C.cz) * C.ux);
  }

  updateQuakes(dt, wraiths) {
    const m = this.m, P = m.player, live = (s) => s.state === 'wander' || s.state === 'line' || s.state === 'bound';
    if (m.phase === 'play' && !this.crack) {
      this.quakeIn = (this.quakeIn ?? 14) - dt;
      if (this.quakeIn <= 0) {
        this.quakeIn = rand(18, 22);
        const c = this.line.length ? this.line[Math.floor(this.line.length / 2)] : P, a = rand(0, Math.PI);
        const cx = c.x + rand(-1.5, 1.5), cz = c.z + rand(-1.5, 1.5);
        const mat = new THREE.MeshBasicMaterial({ color: glow(M_VIOLET, 2), transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending });
        const mesh = new THREE.Mesh(new THREE.PlaneGeometry(80, 1).rotateX(-Math.PI / 2), mat);
        mesh.position.set(cx, 0.07, cz);
        mesh.rotation.y = -a;
        mesh.renderOrder = 2;
        this.g.add(mesh);
        this.crack = { cx, cz, ux: Math.cos(a), uz: Math.sin(a), t: 0, mesh, mat, inLine: this.line.length, lostBefore: this.lost };
        m.app.ui.banner('THE GROUND CRACKS', 'Lead your souls off the glowing crack before it opens', 1.6);
        m.app.sfx.play('alarm');
      }
    }
    const C = this.crack;
    if (!C) return;
    C.t += dt;
    if (C.t < QUAKE_WARN) {
      C.mat.opacity = 0.35 + 0.4 * Math.abs(Math.sin(C.t * 8));
      C.mesh.scale.z = 0.5 + (C.t / QUAKE_WARN) * 0.6;
      return;
    }
    if (C.t < QUAKE_WARN + QUAKE_OPEN) {
      if (!C.opened) {
        C.opened = true;
        // open: a black chasm with its edges burning violet (dark alone, it vanished on the dark floor)
        C.mat.color.set(0x05020a);
        C.mat.blending = THREE.NormalBlending;
        C.mat.opacity = 0.95;
        C.mat.needsUpdate = true;
        C.mesh.scale.z = 2.2;
        C.edgeMat = new THREE.MeshBasicMaterial({ color: glow(M_VIOLET, 2.2), transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false });
        C.edges = [-1, 1].map((s) => {
          const e = new THREE.Mesh(new THREE.PlaneGeometry(80, 0.3).rotateX(-Math.PI / 2), C.edgeMat);
          e.position.set(C.cx - C.uz * s * 1.15, 0.09, C.cz + C.ux * s * 1.15);
          e.rotation.y = C.mesh.rotation.y;
          e.renderOrder = 3;
          this.g.add(e);
          return e;
        });
        m.shake = Math.max(m.shake, 0.7);
        m.app.sfx.play('boom');
        for (const s of this.souls) if (live(s) && this.crackDist(C, s.x, s.z) < 1.2) this.loseSoul(s);
        let fell = 0;
        for (const e of wraiths) {
          if (e.dead || this.crackDist(C, e.x, e.z) > 1.3) continue;
          m.particles.burst(e.x, 0.4, e.z, M_VIOLET, 8, 3, 0.1, 0.5, -2);
          m.kill(e, false);
          fell++;
        }
        if (!P.dead && this.crackDist(C, P.x, P.z) < 1.2) m.damagePlayer(m.stats.maxHp * 0.1, 'The breaking ground');
        if (fell >= 3) m.app.ui.multikill(`THE VOID TAKES ${fell}`, null, 1.1);
        if (C.inLine >= 3 && this.lost === C.lostBefore && m.phase === 'play') {
          m.hp = Math.min(m.stats.maxHp, m.hp + m.stats.maxHp * 0.06);
          m.app.ui.banner('ALL SAFE', 'Not one soul lost to the breaking ground', 1.6);
          m.rings.spawn(P.x, P.z, 4, SOUL, 0.45);
          m.app.sfx.play('rare');
        }
      }
      return;
    }
    this.g.remove(C.mesh);
    C.mesh.geometry.dispose();
    C.mat.dispose();
    for (const e of C.edges || []) {
      this.g.remove(e);
      e.geometry.dispose();
    }
    if (C.edgeMat) C.edgeMat.dispose();
    this.crack = null;
  }

  // The Syndicate's ships (Orion's memory): now and then one hangs over a soul, wandering or in the
  // line, and lifts it in a beam of cold light; LIFT_T seconds and it is gone. Reach it before then
  // (stand under it) and it comes back down, into the line: SNATCHED BACK
  updateTractor(dt) {
    const m = this.m, P = m.player;
    if (m.phase === 'play' && !this.lifting) {
      this.liftIn = (this.liftIn ?? 9) - dt;
      if (this.liftIn <= 0) {
        this.liftIn = rand(11, 15);
        // (a soul the hero can see and reach: not right beside them, not across the memory; none in
        // reach, the ship tries again soon)
        const pool = this.souls.filter((s) => (s.state === 'wander' || s.state === 'line') && Math.hypot(s.x - P.x, s.z - P.z) > 4 && Math.hypot(s.x - P.x, s.z - P.z) < 13);
        if (pool.length) this.startLift(pool[Math.floor(Math.random() * pool.length)]);
        else this.liftIn = 3;
      }
    }
    const L = this.lifting;
    if (!L) return;
    const s = L.s;
    L.t += dt;
    s.lift = clamp(L.t / LIFT_T, 0, 1);
    L.beamMat.opacity = 0.18 + 0.12 * Math.abs(Math.sin(m.clock * 6)) + 0.15 * s.lift;
    L.ring.material.opacity = 0.6 + 0.35 * Math.abs(Math.sin(m.clock * 8));
    L.ship.position.y = LIFT_H + 6 + Math.sin(m.clock * 1.5) * 0.3;
    L.ship.rotation.y += dt * 0.4;
    if (m.phase === 'play' && !P.dead && Math.hypot(P.x - s.x, P.z - s.z) < 1.9) {
      // snatched back: down into the line
      s.state = 'line';
      s.lift = 0;
      this.line.push(s);
      m.rings.spawn(s.x, s.z, 2.6, O_STAR, 0.45);
      m.particles.burst(s.x, 1.2, s.z, O_STAR, 22, 5, 0.12, 0.6, 2);
      m.app.ui.multikill('SNATCHED BACK', null, 0.9);
      m.app.sfx.play('crystal');
      this.endLift();
    } else if (L.t >= LIFT_T || m.phase !== 'play') {
      if (m.phase === 'play') {
        this.loseSoul(s);
        m.app.ui.banner('TAKEN', 'A ship lifted a soul away', 1.2);
      } else s.state = 'line';
      this.endLift();
    }
  }

  startLift(s) {
    const m = this.m;
    if (s.state === 'line') this.line = this.line.filter((x) => x !== s);
    s.state = 'lifted';
    s.lift = 0;
    if (!this.liftGeo) {
      this.liftGeo = new THREE.CylinderGeometry(1.0, 1.5, LIFT_H + 6, 18, 1, true).translate(0, (LIFT_H + 6) / 2, 0);
      this.liftRingGeo = new THREE.RingGeometry(1.5, 1.8, 32).rotateX(-Math.PI / 2);
    }
    const beamMat = new THREE.MeshBasicMaterial({ color: glow(O_STAR, 1.2), transparent: true, opacity: 0.2, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
    const beam = new THREE.Mesh(this.liftGeo, beamMat);
    const ring = new THREE.Mesh(this.liftRingGeo, new THREE.MeshBasicMaterial({ color: glow(O_BLUE, 2), transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false }));
    ring.position.y = 0.07;
    // the ship: a long dark hull, blue lamps along it, hanging over the soul
    const ship = new THREE.Group();
    const hull = new THREE.Mesh(new THREE.BoxGeometry(5.5, 0.7, 2.2), new THREE.MeshStandardMaterial({ color: 0x1e2348, roughness: 0.5, metalness: 0.6 }));
    ship.add(hull);
    for (let k = -2; k <= 2; k++) {
      const l = addSprite(new THREE.Color(O_BLUE), 0.9, 0.9);
      l.position.set(k * 1.2, -0.4, 0);
      ship.add(l);
    }
    const g = new THREE.Group();
    g.position.set(s.x, 0, s.z);
    g.add(beam, ring, ship);
    this.g.add(g);
    this.lifting = { s, t: 0, g, beamMat, ring, ship };
    m.app.sfx.play('alarm');
    if (!this.liftTold) {
      this.liftTold = true;
      m.app.ui.banner('THE SYNDICATE\'S SHIPS', 'A beam of cold light lifts a soul away · reach it before it is gone', 2.6);
    }
  }

  endLift() {
    const L = this.lifting;
    if (!L) return;
    this.g.remove(L.g);
    L.beamMat.dispose();
    L.ring.material.dispose();
    L.ship.traverse((o) => {
      if (o.material) o.material.dispose();
      if (o.geometry && !o.isSprite && o.geometry !== this.liftGeo && o.geometry !== this.liftRingGeo) o.geometry.dispose();
    });
    this.lifting = null;
  }

  cutRelay(r) {
    const m = this.m;
    r.alive = false;
    r.side = Math.random() < 0.5 ? -1 : 1;
    r.halo.visible = r.ring.visible = r.tip.visible = false;
    m.particles.burst(r.x, 5, r.z, GREY_LIGHT, 30, 8, 0.14, 0.7, 3);
    m.particles.burst(r.x, 9, r.z, 0xffffff, 12, 5, 0.1, 0.5, 2);
    m.rings.spawn(r.x, r.z, 5, GREY_LIGHT, 0.6);
    m.shake = Math.max(m.shake, 0.4);
    m.app.sfx.play('boom');
    const up = this.relaysUp();
    if (up) {
      m.app.ui.multikill('RELAY CUT', null, 1.1);
      m.app.ui.banner(`${up} ${up > 1 ? 'MASTS STILL STAND' : 'MAST STILL STANDS'}`, 'Each one standing makes the wraiths quicker', 1.6);
    } else {
      // the last one: the voice is gone, and the hero's light comes back
      m.app.ui.banner('THE RELAYS FALL SILENT', 'The Overseer\'s voice is gone · the wraiths slow', 2.2, true);
      m.hp = Math.min(m.stats.maxHp, m.hp + m.stats.maxHp * 0.15);
      m.gatherCd = 0;
      m.app.flash(0.3);
      m.app.sfx.play('rare');
    }
  }

  // the memory's colours: kept as they are, then drained to silver (and brought back soul by soul)
  grabColours() {
    const m = this.m;
    this.cols = [];
    const grey = (r, g, b) => (r * 0.3 + g * 0.59 + b * 0.11) * 1.05;
    m.arenaRoot.traverse((o) => {
      if (!o.isMesh && !o.isPoints) return;
      const ca = o.geometry && o.geometry.attributes.color;
      if (ca && ca.count < 60000) {
        const orig = ca.array.slice();
        const sil = new Float32Array(orig.length);
        for (let i = 0; i < orig.length; i += 3) {
          // (a memory is dim: silver in the dark, not white)
          const l = grey(orig[i], orig[i + 1], orig[i + 2]) * 0.72;
          sil[i] = l * 0.86;
          sil[i + 1] = l * 0.9;
          sil[i + 2] = l * 1.02;
        }
        this.cols.push({ kind: 'attr', ca, orig, sil });
      }
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      for (const mt of mats) {
        if (!mt || !mt.color || mt.isShaderMaterial) continue;
        const orig = mt.color.clone(), l = grey(orig.r, orig.g, orig.b) * 0.6;
        this.cols.push({ kind: 'mat', mt, orig, sil: new THREE.Color(l * 0.86, l * 0.9, l * 1.02) });
      }
    });
    const th = m.theme;
    // (the colours it comes back to: the world's own, as its stages show it)
    const home = THEMES[th.memoryOf] || THEMES.giza;
    this.sky = { a: new THREE.Color(th.sky), b: new THREE.Color(home.sky) };
    this.lightA = { hemi: new THREE.Color(th.hemi[0]), sun: new THREE.Color(th.sun[0]) };
    this.lightB = { hemi: new THREE.Color(home.hemi[0]), sun: new THREE.Color(home.sun[0]) };
  }

  applyColour(k) {
    if (Math.abs(k - this.colourK) < 0.001) return;
    this.colourK = k;
    const m = this.m, c = new THREE.Color();
    for (const C of this.cols) {
      if (C.kind === 'attr') {
        const a = C.ca.array;
        for (let i = 0; i < a.length; i++) a[i] = C.sil[i] + (C.orig[i] - C.sil[i]) * k;
        C.ca.needsUpdate = true;
      } else C.mt.color.copy(C.sil).lerp(C.orig, k);
    }
    m.scene.background.copy(this.sky.a).lerp(this.sky.b, k);
    m.hemi.color.copy(c.copy(this.lightA.hemi).lerp(this.lightB.hemi, k));
    m.sun.color.copy(c.copy(this.lightA.sun).lerp(this.lightB.sun, k));
  }

  addSoul() {
    const m = this.m, P = m.player;
    for (let tries = 0; tries < 30; tries++) {
      const a = rand(0, TAU), r = rand(9, 30), x = Math.cos(a) * r, z = Math.sin(a) * r;
      if (Math.hypot(x - P.x, z - P.z) < 9 || Math.hypot(x - this.gate.x, z - this.gate.z) < 8) continue;
      const g = new THREE.Group();
      g.add(new THREE.Mesh(this.soulGeo, this.soulBody));
      const h = addSprite(new THREE.Color(SOUL), 0.3, 2.0);
      h.position.y = 1.0;
      g.add(h);
      g.position.set(x, 0, z);
      g.scale.setScalar(0.01);
      this.g.add(g);
      const s = { g, x, z, vx: 0, vz: 0, state: 'wander', t: 0, ph: rand(0, TAU) };
      // (Venus' memory: some souls are still in the Syndicate's chains: two rings of dark gold round them.
      // They cannot follow until a Light Step breaks the chains; freed, each counts twice)
      if (this.o.chains && Math.random() < 0.35) {
        if (!this.chainMat) {
          this.chainMat = new THREE.MeshStandardMaterial({ color: 0x6a4a1a, roughness: 0.3, metalness: 0.8, emissive: 0x2a1404 });
          this.chainGeo = new THREE.TorusGeometry(0.5, 0.06, 6, 20);
        }
        s.state = 'bound';
        s.chains = [];
        for (const [y, rx] of [[0.6, Math.PI / 2], [1.05, Math.PI / 2 + 0.35]]) {
          const c = new THREE.Mesh(this.chainGeo, this.chainMat);
          c.position.y = y;
          c.rotation.x = rx;
          g.add(c);
          s.chains.push(c);
        }
      }
      this.souls.push(s);
      m.particles.burst(x, 1, z, SOUL, 10, 2, 0.1, 0.6, -0.5);
      return;
    }
  }

  director(dt) {
    const m = this.m;
    if (m.phase !== 'play') return;
    const wandering = this.souls.filter((s) => s.state === 'wander' || s.state === 'bound').length;
    if ((this.soulT -= dt) <= 0 && wandering < 5) {
      this.soulT = rand(2.5, 4);
      this.addSoul();
    }
    // the wraiths: more and more of them as the memory goes on (never a swarm: twelve at most)
    if ((this.wraithT -= dt) <= 0) {
      this.wraithT = Math.max(0.9, 2.6 - m.t / 60);
      const n = m.enemies.filter((e) => !e.dead && e.type === 'wraith').length;
      if (n < 7 + Math.floor(m.t / 25)) {
        // (a memory of the hive: half of them burrow up out of the dust a few steps from a soul, a ring
        // of shadow on the ground a moment before)
        let at = null;
        if (this.o.burrow && Math.random() < 0.5) {
          const near = this.souls.filter((s) => s.state === 'wander' || s.state === 'line');
          const s = near[Math.floor(Math.random() * near.length)];
          if (s) {
            const a = rand(0, TAU), d = rand(5, 7);
            at = { x: s.x + Math.cos(a) * d, z: s.z + Math.sin(a) * d };
          }
        }
        if (at) {
          m.rings.spawn(at.x, at.z, 1.8, SHADOW, 0.7);
          m.particles.burst(at.x, 0.3, at.z, 0x6a3a28, 14, 3, 0.14, 0.6, 1.5);
        }
        const e = at ? m.spawn('wraith', at.x, at.z) : m.spawn('wraith');
        if (e && at) e.frozen = 0.9; // (it rises out of the dust before it moves: a moment to react)
        if (e) {
          e.hp = e.maxHp = 1;
          e.speed *= 1.05 + m.t / 300;
          e.spd0 = e.speed; // (its own pace; the relays still standing quicken it, see update)
        }
      }
    }
  }

  // the wraiths go for the nearest soul (in the line or wandering); with none near, for the hero
  foeTarget(e) {
    if (e.type !== 'wraith') return null;
    let best = null, bd = 22 * 22;
    for (const s of this.souls) {
      if (s.state !== 'wander' && s.state !== 'line' && s.state !== 'bound') continue;
      const d = (s.x - e.x) ** 2 + (s.z - e.z) ** 2;
      if (d < bd) {
        bd = d;
        best = s;
      }
    }
    return best;
  }

  // Gather in the memory: a ring of light that breaks every wraith near the hero (and, with no
  // weapons here, it is ready again much sooner)
  onGather() {
    const m = this.m, P = m.player;
    m.gatherCd = m.gatherMax = GATHER_CD;
    for (const e of m.enemies) {
      if (e.dead || e.type !== 'wraith' || (e.x - P.x) ** 2 + (e.z - P.z) ** 2 > 7 * 7) continue;
      m.particles.burst(e.x, 1.2, e.z, 0xffffff, 8, 3, 0.1, 0.5, 2);
      m.kill(e, false);
    }
  }

  // where the line's i-th soul walks: that far back along the path the hero ran
  trailAt(dist) {
    const T = this.trail, P = this.m.player;
    let px = P.x, pz = P.z, acc = 0;
    for (let i = T.length - 1; i >= 0; i--) {
      const q = T[i], d = Math.hypot(q.x - px, q.z - pz);
      if (acc + d >= dist) {
        const k = (dist - acc) / (d || 1);
        return { x: px + (q.x - px) * k, z: pz + (q.z - pz) * k };
      }
      acc += d;
      px = q.x;
      pz = q.z;
    }
    return { x: px, z: pz };
  }

  loseSoul(s) {
    const m = this.m;
    s.state = 'lost';
    s.t = 0;
    this.line = this.line.filter((x) => x !== s);
    this.lost++;
    m.particles.burst(s.x, 1, s.z, 0x2a1a30, 16, 3, 0.14, 0.7, 1.5);
    m.particles.burst(s.x, 1.2, s.z, SHADOW, 6, 2, 0.08, 0.5, 1);
    m.app.sfx.play('hurt');
  }

  update(dt) {
    const m = this.m, P = m.player, t = m.clock;
    // the hero's path, for the line to walk
    const last = this.trail[this.trail.length - 1];
    if (!last || Math.hypot(last.x - P.x, last.z - P.z) > 0.2) this.trail.push({ x: P.x, z: P.z });
    if (this.trail.length > 400) this.trail.splice(0, this.trail.length - 400);
    // (once the opening card has gone: what the hero fights with here)
    if (!this.hinted && m.t > 3.6) {
      this.hinted = true;
      m.app.ui.banner('NO WEAPONS IN A MEMORY', 'Your light breaks the wraiths: Light Step through them, Gather, or let them touch you', 3.4);
    }
    // a wraith that reaches the hero breaks on their light (it hurts, a little)
    for (const e of m.enemies) {
      if (e.dead || e.type !== 'wraith' || m.phase !== 'play' || P.dead) continue;
      if ((e.x - P.x) ** 2 + (e.z - P.z) ** 2 < (e.r + 0.55) ** 2) {
        m.damagePlayer(e.dmg * 0.8, ENEMIES.wraith.name);
        m.particles.burst(e.x, 1.2, e.z, 0xffffff, 10, 3, 0.1, 0.5, 2);
        m.kill(e, false);
      }
    }
    const wraiths = m.enemies.filter((e) => !e.dead && e.type === 'wraith');
    // the relay masts: each one standing quickens every wraith; a Light Step through one cuts it, and it
    // topples
    if (this.relays) {
      const f = 1 + 0.12 * this.relaysUp();
      for (const e of wraiths) if (e.spd0) e.speed = e.spd0 * f;
      for (const r of this.relays) {
        if (r.alive) {
          r.halo.material.opacity = Math.sin(t * 5 + r.x) > 0.55 ? 0.75 : 0.25;
          r.ring.material.opacity = 0.5 + Math.sin(t * 2 + r.z) * 0.2;
          if (m.phase === 'play' && !P.dead && m.dashT > 0 && (P.x - r.x) ** 2 + (P.z - r.z) ** 2 < 2.3 * 2.3) this.cutRelay(r);
        } else if (r.fall < 1) {
          r.fall = Math.min(1, r.fall + dt * 1.1);
          r.g.rotation.z = r.fall * r.fall * 1.45 * r.side;
          r.g.position.y = -r.fall * 0.3;
        }
      }
      if (!this.relayHint && m.t > 8.5 && this.relaysUp()) {
        this.relayHint = true;
        m.app.ui.banner('THE OVERSEER\'S RELAYS', 'Each mast standing makes the wraiths quicker · Light Step through one to cut it', 3);
      }
    }
    if (this.o.quakes) this.updateQuakes(dt, wraiths);
    if (this.o.tractor) this.updateTractor(dt);
    if (this.o.chains && !this.chainHint && m.t > 8.5 && this.souls.some((s) => s.state === 'bound')) {
      this.chainHint = true;
      // (a star may say it in its own words: the Pleiades' souls are held in mirrors)
      const CH = starOf(m).chains || ['CHAINED SOULS', 'The Syndicate’s chains hold some of them · Light Step through the chains: a freed soul counts twice'];
      m.app.ui.banner(CH[0], CH[1], 3);
    }
    for (const s of this.souls) {
      s.t += dt;
      if (s.state === 'wander') {
        // drifting, lost, about where it woke
        s.vx = damp(s.vx, Math.sin(t * 0.4 + s.ph) * 0.8, 1, dt);
        s.vz = damp(s.vz, Math.cos(t * 0.33 + s.ph * 1.7) * 0.8, 1, dt);
        s.x += s.vx * dt;
        s.z += s.vz * dt;
        const r = Math.hypot(s.x, s.z);
        if (r > 33) {
          s.x *= 33 / r;
          s.z *= 33 / r;
        }
        if (m.phase === 'play' && !P.dead && (s.x - P.x) ** 2 + (s.z - P.z) ** 2 < 1.8 * 1.8) {
          s.state = 'line';
          this.line.push(s);
          m.rings.spawn(s.x, s.z, 1.6, SOUL, 0.35);
          m.app.sfx.play('crystal');
        }
      } else if (s.state === 'bound') {
        // in its chains: it cannot follow; the chains turn slowly; a Light Step through it breaks them
        s.chains[0].rotation.z = t * 0.8 + s.ph;
        s.chains[1].rotation.z = -t * 0.6 + s.ph;
        if (m.phase === 'play' && !P.dead && m.dashT > 0 && (s.x - P.x) ** 2 + (s.z - P.z) ** 2 < 2.0 * 2.0) {
          for (const c of s.chains) s.g.remove(c);
          s.chains = null;
          s.worth = 2;
          s.state = 'line';
          this.line.push(s);
          m.rings.spawn(s.x, s.z, 2.4, 0xffd98a, 0.45);
          m.particles.burst(s.x, 0.9, s.z, 0xffd98a, 22, 5, 0.12, 0.6, 2);
          m.app.ui.multikill('UNCHAINED', null, 0.9);
          m.app.sfx.play('crystal');
        }
      } else if (s.state === 'line') {
        const i = this.line.indexOf(s), to = this.trailAt((i + 1) * 1.15);
        s.x = damp(s.x, to.x, 8, dt);
        s.z = damp(s.z, to.z, 8, dt);
      } else if (s.state === 'in') {
        // into the light: up the column, fading
        s.x = damp(s.x, this.gate.x, 5, dt);
        s.z = damp(s.z, this.gate.z, 5, dt);
        if (s.t > 1.2) s.state = 'gone';
      } else if (s.state === 'lost' && s.t > 0.6) s.state = 'gone';
      // a wraith that reaches a soul takes it
      if ((s.state === 'wander' || s.state === 'line' || s.state === 'bound') && m.phase === 'play') {
        for (const e of wraiths) {
          if ((e.x - s.x) ** 2 + (e.z - s.z) ** 2 < 0.85 * 0.85) {
            this.loseSoul(s);
            break;
          }
        }
      }
      const g = s.g;
      g.position.set(s.x, s.state === 'in' ? s.t * 6 : s.state === 'lifted' ? (s.lift || 0) * LIFT_H : Math.sin(t * 2 + s.ph) * 0.08, s.z);
      const sc = s.state === 'in' ? Math.max(0.01, 1 - s.t / 1.2) : s.state === 'lost' ? Math.max(0.01, 1 - s.t / 0.6) : Math.min(1, s.t * 2);
      g.scale.setScalar(sc);
      g.rotation.y = Math.atan2(P.x - s.x, P.z - s.z);
    }
    if (!this.keep) this.keep = new Set([this.soulGeo, this.soulBody]);
    for (const s of this.souls) if (s.state === 'gone') drop(this.g, s.g, this.keep);
    this.souls = this.souls.filter((x) => x.state !== 'gone');
    // at the light, the line goes home one soul at a time
    const atGate = (P.x - this.gate.x) ** 2 + (P.z - this.gate.z) ** 2 < 3.4 * 3.4;
    this.deliverT -= dt;
    if (atGate && this.line.length && this.deliverT <= 0 && m.phase === 'play') {
      this.deliverT = 0.22;
      const s = this.line.shift();
      s.state = 'in';
      s.t = 0;
      // (a soul freed from its chains counts twice)
      const before = this.saved;
      this.saved += s.worth || 1;
      m.hp = Math.min(m.stats.maxHp, m.hp + m.stats.maxHp * 0.04);
      m.particles.burst(this.gate.x, 1.5, this.gate.z, SOUL, 20, 5, 0.12, 0.7, 4);
      m.rings.spawn(this.gate.x, this.gate.z, 4 + this.saved * 0.25, SOUL, 0.5);
      m.app.sfx.play('rare');
      if (Math.floor(before / 4) < Math.floor(this.saved / 4) && this.saved < this.need) m.app.ui.banner(`${this.saved} SOULS ARE FREE`, 'The memory remembers its colours', 1.8);
    }
    this.applyColour(clamp(this.saved / this.need, 0, 1));
    this.colMat.opacity = 0.15 + Math.sin(t * 2) * 0.04 + (atGate ? 0.08 : 0);
    // the arrow
    let tgt = null;
    // (a soul being lifted away first: it is gone in a few seconds)
    if (this.lifting) tgt = this.lifting.s;
    else if (this.line.length) tgt = this.gate;
    else {
      let bd = Infinity;
      for (const s of this.souls) {
        if (s.state !== 'wander' && s.state !== 'bound') continue;
        const d = (s.x - P.x) ** 2 + (s.z - P.z) ** 2;
        if (d < bd) {
          bd = d;
          tgt = s;
        }
      }
    }
    const far = tgt && Math.hypot(tgt.x - P.x, tgt.z - P.z) > 4.5;
    this.arrow.visible = !!far && m.phase === 'play' && !P.dead;
    if (this.arrow.visible) {
      const ang = Math.atan2(tgt.x - P.x, tgt.z - P.z);
      this.arrow.position.set(P.x + Math.sin(ang) * 2.4, 0.12, P.z + Math.cos(ang) * 2.4);
      this.arrow.rotation.y = ang;
      this.arrow.scale.setScalar(1.1 + Math.sin(t * 6) * 0.12);
      this.arrow.material.color.copy(glow(this.line.length ? SOUL : 0xbfd8ff, 2));
    }
  }

  check() {
    const m = this.m;
    if (m.phase !== 'play') return;
    if (this.saved >= this.need) {
      m.app.flash(0.8);
      m.win();
    } else if (m.t >= this.o.time) {
      m.lastHit = m.lastHit || { by: 'The memory', dmg: 0 };
      m.lose('The memory faded before its souls were free');
    }
  }

  // a revive after the memory faded gives it back half a minute (else the clock ends it at once)
  onRevive() {
    const m = this.m;
    if (m.t >= this.o.time - 5) this.o = { ...this.o, time: m.t + 30 };
  }

  // ★★★ with no more than two souls lost, ★★ with five
  stars() {
    return this.lost <= 2 ? 3 : this.lost <= 5 ? 2 : 1;
  }

  text() {
    const left = Math.max(0, this.o.time - this.m.t);
    const up = this.relaysUp();
    return `LEAD THE SOULS INTO THE LIGHT  ${this.saved}/${this.need}` + (this.line.length ? `  · ${this.line.length} WITH YOU` : '') + (up ? `  · ${up} MAST${up > 1 ? 'S' : ''}` : '') + `   ${fmtTime(left)}`;
  }

  progress() {
    return { label: `Led ${this.saved} of ${this.need} souls into the light` + (this.lost ? ` · ${this.lost} taken` : ''), v: clamp(this.saved / this.need, 0, 1) };
  }

  // the balance bot: to the nearest lost soul (away from wraiths), home to the light with four or
  // more in the line (or with the clock running out); a Light Step or Gather on wraiths close in
  botSteer(mv) {
    const m = this.m, P = m.player;
    let tgt = null;
    // (a glowing or open crack: off it first, at right angles, as a player would)
    const C = this.crack;
    if (C && this.crackDist(C, P.x, P.z) < 3.5) {
      const side = (P.x - C.cx) * C.uz - (P.z - C.cz) * C.ux >= 0 ? 1 : -1;
      mv.x = C.uz * side;
      mv.z = -C.ux * side;
      return;
    }
    // (a chained soul is gone to like any other, and freed with a Light Step once close)
    const wander = this.souls.filter((s) => s.state === 'wander' || s.state === 'bound');
    // (with no souls in the line, a relay mast still standing is cut first, as a player would)
    const mast = !this.line.length && (this.relays || []).find((r) => r.alive);
    // (a soul being lifted away and within reach: to it first, as a player would)
    const L = this.lifting;
    if (L && Math.hypot(L.s.x - P.x, L.s.z - P.z) < 20) tgt = L.s;
    else if (mast) {
      tgt = mast;
      if ((mast.x - P.x) ** 2 + (mast.z - P.z) ** 2 < 3.5 * 3.5) m.dash();
    } else if (this.line.length >= 4 || (this.line.length && (!wander.length || this.saved + this.line.length >= this.need))) tgt = this.gate;
    else {
      let bd = Infinity;
      for (const s of wander) {
        const d = (s.x - P.x) ** 2 + (s.z - P.z) ** 2;
        if (d < bd) {
          bd = d;
          tgt = s;
        }
      }
      if (tgt && tgt.state === 'bound' && bd < 2.6 * 2.6) m.dash();
    }
    let fx = 0, fz = 0;
    if (tgt) {
      const dx = tgt.x - P.x, dz = tgt.z - P.z, d = Math.hypot(dx, dz) || 1;
      fx = dx / d;
      fz = dz / d;
    }
    let close = 0;
    for (const e of m.enemies) {
      if (e.dead) continue;
      const dx = P.x - e.x, dz = P.z - e.z, d = Math.hypot(dx, dz) || 0.1;
      if (d < 4) {
        fx += (dx / d) * (4 - d) * 0.35;
        fz += (dz / d) * (4 - d) * 0.35;
        close++;
      }
    }
    const l = Math.hypot(fx, fz) || 1;
    mv.x = fx / l;
    mv.z = fz / l;
    if (close >= 3) m.gather();
  }

  dispose() {
    drop(this.m.scene, this.g);
  }
}

// ================================================================ the Bargain
// road 'light' (refused): the shadow's dark spreads over a floor of light; the hero is strong in the
// light. Road 'shadow' (taken): the world's light spreads over a floor of dark; the hero, now of the
// shadow, is strong in the dark. Either way: "theirs" grows, the hero's own half is where to fight.
const THEIRS_START = 0.22, THEIRS_MAX = 0.8, THEIRS_GROW = 0.009, ANCHOR_BACK = 0.12, WEAK = 0.35, REGEN = 0.005;
class Bargain {
  constructor(m) {
    this.m = m;
    this.o = m.def.obj;
    this.S = starOf(m);
    m.noSpawn = true;
    this.state = 'wait';
    this.road = null;
    this.theirs = THEIRS_START;
    this.ang = 0;
    this.anchorT = 10;
    this.broken = 0;
    this.offerT = 1.6;
    this.build();
    // (no swarm here to grow on: the star's light fills the hero, as many levels as a stage would give)
    for (let i = 0; i < (this.o.levels || 10); i++) {
      m.applyUpgrade(m.autoChoose(m.rollChoices()));
      m.level++;
    }
    m.choices = null;
    m.hp = m.stats.maxHp;
    m.app.ui.banner('THE BARGAIN', 'The star\'s light fills you · at its heart, something waits', 2.6, true);
  }

  build() {
    const m = this.m, sc = m.scene, col = new THREE.Color(this.S.col);
    const g = (this.g = new THREE.Group());
    sc.add(g);
    // the floor of the star: two halves, the hero's and theirs, a seam of fire between them
    this.uni = { uTime: { value: 0 }, uTheirs: { value: this.theirs }, uAng: { value: 0 }, uRoad: { value: 0 }, uC: { value: col }, uS: { value: new THREE.Color(SHADOW) }, uK: { value: 0 } };
    const floorMat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, uniforms: this.uni,
      vertexShader: 'varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `uniform float uTime; uniform float uTheirs; uniform float uAng; uniform float uRoad; uniform vec3 uC; uniform vec3 uS; uniform float uK; varying vec2 vP;
        float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        void main(){
          float r = length(vP), a = atan(vP.x, -vP.y);
          float d = abs(mod(a - uAng + 3.14159, 6.28318) - 3.14159);
          float lim = uTheirs * 3.14159;
          float theirs = 1.0 - smoothstep(lim - 0.04, lim + 0.04, d);
          float seam = exp(-pow((d - lim) * 9.0, 2.0)) * step(0.5, r);
          float veins = smoothstep(0.94, 1.0, sin(r * 0.9 + sin(a * 5.0 + uTime * 0.3) * 1.5 - uTime * 1.2));
          // light: the star's own colour, soft; dark: black glass with crimson veins
          vec3 lightC = uC * (0.16 + 0.06 * sin(r * 0.6 - uTime));
          vec3 darkC = vec3(0.02, 0.01, 0.03) + uS * veins * 0.3;
          float isDark = mix(theirs, 1.0 - theirs, uRoad);
          vec3 c = mix(lightC, darkC, isDark) + uS * seam * 1.6;
          float fade = 1.0 - smoothstep(35.0, 38.0, r);
          gl_FragColor = vec4(c, (0.82 + seam * 0.18) * fade * uK);
        }`,
    });
    const floor = new THREE.Mesh(new THREE.CircleGeometry(38, 96), floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = 0.04;
    floor.renderOrder = 1;
    g.add(floor);
    // the star round the floor: its light far off on every side
    const halo = addSprite(col.clone(), 0.25, 220);
    halo.position.set(0, -40, -60);
    g.add(halo);
    const rays = addSprite(col.clone(), 0.35, 160, raysTex());
    rays.position.set(0, 40, -140);
    g.add(rays);
    this.rays = rays;
    // the shadow before the bargain: a figure of black glass across the floor
    this.figure = new THREE.Group();
    const fMat = new THREE.MeshStandardMaterial({ color: NIGHT, roughness: 0.12, metalness: 0.7, emissive: new THREE.Color(SHADOW).multiplyScalar(0.08) });
    this.figure.add(new THREE.Mesh(mergeParts([
      part(G.cone(0.9, 3.4, 8), 0xffffff, [0, 1.7, 0], [Math.PI, 0, 0]),
      part(G.sphere(0.55, 12, 10), 0xffffff, [0, 3.6, 0]),
      part(G.cone(0.3, 1.6, 6), 0xffffff, [0.85, 2.8, 0], [0, 0, -1.0]),
      part(G.cone(0.3, 1.6, 6), 0xffffff, [-0.85, 2.8, 0], [0, 0, 1.0]),
    ]), fMat));
    const eyes = new THREE.MeshBasicMaterial({ color: glow(SHADOW, 3) });
    for (const s of [-1, 1]) {
      const e = new THREE.Mesh(G.sphere(0.08, 6, 5), eyes);
      e.position.set(s * 0.18, 3.65, 0.48);
      this.figure.add(e);
    }
    const fh = addSprite(new THREE.Color(SHADOW), 0.35, 7);
    fh.position.y = 2.4;
    this.figure.add(fh);
    this.figure.position.set(0, 0, -10);
    this.figure.scale.setScalar(1.3);
    g.add(this.figure);
    // round the floor, each star's own: Earth's standing stones, Mars' hive spires
    g.add(ringDecor(this.m.def.inStar, this.S.col));
  }

  director(dt) {
    const m = this.m;
    if (m.phase !== 'play') return;
    if (this.state === 'wait') {
      if ((this.offerT -= dt) <= 0) this.offer();
      return;
    }
    if (this.state !== 'fight') return;
    if (this.spawnIn !== undefined && !m.boss) {
      this.spawnIn -= dt;
      if (this.spawnIn <= 0) {
        this.spawnIn = undefined;
        m.spawnBoss(this.o.boss);
        this.skin(m.boss, this.road === 'light' ? 'shadow' : 'light');
        this.ang = Math.atan2(m.boss.x, -m.boss.z);
      }
      return;
    }
    // its anchors: driven into its own half of the floor; each broken pushes its half back
    if ((this.anchorT -= dt) <= 0) {
      this.anchorT = 13;
      const n = m.enemies.filter((e) => !e.dead && e.type === 'umbra').length;
      for (let i = n; i < Math.min(3, n + 2); i++) {
        const a = this.ang + rand(-0.8, 0.8) * this.theirs * Math.PI, r = rand(10, 26);
        const e = m.spawn('umbra', Math.sin(a) * r, -Math.cos(a) * r);
        if (!e) continue;
        e.fixed = true;
        e.quiet = true;
        e.speed = 0;
        e.hp = e.maxHp = 260 * m.tier.hp * (1 + m.t / 160);
        m.rings.spawn(e.x, e.z, 3, SHADOW, 0.5);
      }
      m.app.ui.banner('ITS ANCHORS RISE', 'Break them to push its half of the floor back', 1.8);
    }
  }

  // the offer: the shadow speaks, and the hero chooses (the balance bot chooses for itself)
  offer() {
    const m = this.m, S = this.S;
    this.state = 'offer';
    const botRoad = m.botRoad || m.app.botRoad;
    if (botRoad) return this.choose(botRoad);
    m.app.sfx.play('portal');
    m.app.paused = true;
    m.app.ui.starOffer({
      name: S.shadow.name, sub: S.shadow.sub, offer: S.shadow.offer, gifts: m.app.ui.starGiftText(m.def.inStar),
      onRefuse: () => this.choose('light'),
      onTake: () => this.choose('shadow'),
    });
  }

  choose(road) {
    const m = this.m, S = this.S;
    m.app.paused = false;
    this.road = road;
    m.starChoice = road;
    this.uni.uRoad.value = road === 'shadow' ? 1 : 0;
    this.state = 'fight';
    this.figure.visible = false;
    const foe = road === 'light' ? S.shadow : S.light;
    // (the stage's boss, named for the road: a copy of the stage's own data, never the shared one)
    m.def = { ...m.def, obj: { ...m.def.obj, bossName: foe.name, bossSub: foe.sub } };
    if (road === 'shadow') {
      m.setForm('eclipse');
      m.app.ui.banner('YOU TAKE ITS POWER', 'Now the light of ' + this.worldName() + ' comes against you · fight in the dark', 2.6, true);
    } else m.app.ui.banner('YOU REFUSE IT', 'Then break it · fight in the light, its dark makes you weak', 2.6, true);
    m.app.flash(0.6);
    this.spawnIn = 1.4; // (on game time, so the balance bot's fast runs keep the same beat)
  }

  worldName() {
    const w = (WORLDS.find((x) => x.id === this.m.def.inStar) || {}).name;
    return w || 'the world';
  }

  // the boss in black glass (the shadow) or white crystal (the world's light)
  skin(B, look) {
    if (!B) return;
    const dark = look === 'shadow';
    B.model.group.traverse((o) => {
      if (!o.isMesh) return;
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      const out = mats.map((mt) => {
        if (!mt) return mt;
        const c = mt.clone();
        const bright = mt.isMeshBasicMaterial || mt.blending === THREE.AdditiveBlending;
        if (c.color) c.color.set(bright ? (dark ? glow(SHADOW, 1.1) : glow(this.S.col, 1.3)) : dark ? NIGHT : 0xe8f4ff);
        if (c.emissive) c.emissive.set(dark ? 0x1a0206 : 0x1a3040);
        if (c.vertexColors && !bright) c.vertexColors = false;
        if ('metalness' in c) c.metalness = dark ? 0.7 : 0.2;
        if ('roughness' in c) c.roughness = dark ? 0.15 : 0.35;
        // a rim of light round its edges: black glass on its own black half of the floor vanished
        // (the user could not see it once its armour broke); crimson for the shadow, the star's
        // colour for the light
        if (!bright && (c.isMeshStandardMaterial || c.isMeshLambertMaterial || c.isMeshPhongMaterial)) {
          const rim = new THREE.Color(dark ? SHADOW : this.S.col).multiplyScalar(dark ? 1.3 : 0.9);
          c.onBeforeCompile = (sh) => {
            sh.uniforms.uRim = { value: rim };
            sh.fragmentShader = 'uniform vec3 uRim;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
              totalEmissiveRadiance += uRim * pow(1.0 - clamp(abs(dot(normalize(normal), normalize(vViewPosition))), 0.0, 1.0), 3.2);`);
          };
          c.customProgramCacheKey = () => 'bargainRim' + look;
        }
        c.needsUpdate = true;
        return c;
      });
      o.material = Array.isArray(o.material) ? out : out[0];
    });
  }

  // is the hero on their half of the floor?
  onTheirs() {
    const P = this.m.player, a = Math.atan2(P.x, -P.z);
    const d = Math.abs(((a - this.ang + Math.PI * 3) % TAU) - Math.PI);
    return d < this.theirs * Math.PI;
  }

  bossDmg(dmg) {
    return this.state === 'fight' && this.onTheirs() ? dmg * WEAK : dmg;
  }

  onKill(e) {
    const m = this.m;
    if (e.type !== 'umbra' || this.state !== 'fight') return;
    this.broken++;
    this.theirs = Math.max(0.12, this.theirs - ANCHOR_BACK);
    m.rings.spawn(e.x, e.z, 7, this.road === 'light' ? this.S.col : SHADOW, 0.6);
    m.particles.burst(e.x, 2, e.z, SHADOW, 30, 8, 0.2, 0.8, 4);
    m.shake = Math.max(m.shake, 0.5);
    m.app.sfx.play('boom');
  }

  update(dt) {
    const m = this.m, B = m.boss, t = m.clock;
    this.uni.uTime.value = t;
    this.uni.uK.value = Math.min(1, this.uni.uK.value + dt * 0.8);
    this.rays.material.rotation = t * 0.03;
    if (this.state === 'wait' || this.state === 'offer') {
      this.figure.position.y = Math.sin(t * 1.4) * 0.2;
      this.figure.rotation.y = Math.atan2(m.player.x - this.figure.position.x, m.player.z - this.figure.position.z);
    }
    if (this.state !== 'fight' || m.phase !== 'play') return;
    // their half spreads, turning slowly toward the hero
    this.theirs = Math.min(THEIRS_MAX, this.theirs + THEIRS_GROW * dt);
    const P = m.player, toHero = Math.atan2(P.x, -P.z);
    this.ang = angleLerp(this.ang, toHero, 1 - Math.exp(-0.05 * dt));
    this.uni.uTheirs.value = this.theirs;
    this.uni.uAng.value = this.ang;
    // on their half, the boss mends
    if (B && B.active && !B.dead && this.onTheirs()) B.hp = Math.min(B.max, B.hp + B.max * REGEN * dt);
    this.weak = this.onTheirs();
  }

  check() {
    const m = this.m;
    if (m.phase === 'play' && this.state === 'fight' && m.boss && m.boss.dead && !m.boss.mini) m.win();
  }

  text() {
    if (this.state !== 'fight') return 'THE SHADOW SPEAKS';
    const where = this.road === 'light' ? 'LIGHT' : 'DARK';
    return this.weak ? `YOU ARE WEAK HERE · GET BACK TO THE ${where}` : `FIGHT IN THE ${where}` + (this.broken ? `  · ${this.broken} ANCHORS BROKEN` : '');
  }

  progress() {
    const B = this.m.boss;
    if (!B) return { label: this.road ? 'Chose, but the fight had not begun' : 'Had not yet chosen', v: 0 };
    return { label: `${B.name} ${B.dead ? 'broken' : Math.max(1, Math.round((B.hp / B.max) * 100)) + '% left'}`, v: 1 - B.hp / B.max };
  }

  // the balance bot: keep to its own half of the floor, near enough to the boss to hurt it
  botSteer(mv) {
    if (this.state !== 'fight' || !this.weak) return false;
    const P = this.m.player;
    // step out of their half, the short way round
    const a = Math.atan2(P.x, -P.z), d = ((a - this.ang + Math.PI * 3) % TAU) - Math.PI, out = this.ang + Math.sign(d || 1) * (this.theirs * Math.PI + 0.4);
    const r = Math.max(8, Math.hypot(P.x, P.z));
    const tx = Math.sin(out) * r, tz = -Math.cos(out) * r, dx = tx - P.x, dz = tz - P.z, l = Math.hypot(dx, dz) || 1;
    mv.x = dx / l;
    mv.z = dz / l;
    return true;
  }

  dispose() {
    drop(this.m.scene, this.g);
  }
}

// Draco: pillars of great scales along the beam, frost on their crowns, and braziers of the old warm flame
// the first Draco kept before the cold signal; round the arena a ring of scale obelisks, each burning warm
// at its tip, and the red sun over the far side, a little less dim
const DR_WARM = 0xffa860, DR_FROST = 0xd8f0ff;
function dracoSide() {
  const out = [];
  const scale = new THREE.MeshStandardMaterial({ color: 0x3f7a3a, roughness: 0.55, metalness: 0.1, emissive: new THREE.Color(0x0a1a0c) });
  const frost = new THREE.MeshStandardMaterial({ color: DR_FROST, roughness: 0.2, emissive: new THREE.Color(0x203840) });
  const iron = new THREE.MeshStandardMaterial({ color: 0x3a4048, roughness: 0.4, metalness: 0.6 });
  const warm = new THREE.MeshBasicMaterial({ color: glow(DR_WARM, 1.8) });
  for (let i = 0; i < 16; i++) {
    for (const sd of [-1, 1]) {
      const g = new THREE.Group();
      if ((i + (sd > 0 ? 1 : 0)) % 2 === 0) {
        // a pillar of great scales, frost on its crown
        const h = rand(4, 8);
        const p = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 1.0, h, 6), scale);
        p.position.y = h / 2;
        const cap = new THREE.Mesh(new THREE.SphereGeometry(0.9, 8, 6), frost);
        cap.scale.set(1.2, 0.4, 1.2);
        cap.position.y = h + 0.1;
        g.add(p, cap);
      } else {
        // a brazier of the old warm flame
        const b = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.5, 1.4, 8), iron);
        b.position.y = 0.7;
        const f = new THREE.Mesh(new THREE.ConeGeometry(0.5, 1.4, 7), warm);
        f.position.y = 2.0;
        g.add(b, f);
      }
      g.position.set(sd * (ROAD_W / 2 + rand(4, 8)), 0, NEAR - (i / 16) * SIDE_LEN + rand(-2, 2));
      out.push(g);
    }
  }
  return out;
}
function dracoRing() {
  const g = new THREE.Group(), n = 8;
  const scale = new THREE.MeshStandardMaterial({ color: 0x3f7a3a, roughness: 0.55, metalness: 0.1, emissive: new THREE.Color(0x0a1a0c) });
  const warm = new THREE.MeshBasicMaterial({ color: glow(DR_WARM, 1.9) });
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU, r = 42 + rand(-1, 1), h = rand(8, 11);
    const p = new THREE.Group();
    const ob = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 1.2, h, 6), scale);
    ob.position.y = h / 2;
    const tip = new THREE.Mesh(new THREE.OctahedronGeometry(0.6, 0), warm);
    tip.scale.set(1, 1.6, 1);
    tip.position.y = h + 0.7;
    p.add(ob, tip);
    p.position.set(Math.sin(a) * r, 0, -Math.cos(a) * r);
    g.add(p);
  }
  // the red sun over the far side
  const S = addSprite(new THREE.Color(0xff7a4a), 0.7, 40);
  S.position.set(0, 36, -112);
  g.add(S);
  return g;
}

// Lyra: pillars of the first travellers along the beam, gold strings of the harp slanting from some of them;
// round the arena a ring of tall harp-arms with a string of light in each, and Vega over the far side
const LY_SONG = 0xffd8a0;
function lyraSide() {
  const out = [];
  const stone = new THREE.MeshStandardMaterial({ color: 0xd8d0e8, roughness: 0.55, metalness: 0.1, emissive: new THREE.Color(0x141020) });
  const song = new THREE.MeshBasicMaterial({ color: glow(LY_SONG, 1.7) });
  for (let i = 0; i < 16; i++) {
    for (const sd of [-1, 1]) {
      const g = new THREE.Group(), h = rand(5, 9);
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.7, h, 10), stone);
      p.position.y = h / 2;
      g.add(p);
      if ((i + (sd > 0 ? 1 : 0)) % 2 === 0) {
        const st = new THREE.Mesh(new THREE.BoxGeometry(0.08, h * 1.1, 0.08), song);
        st.position.set(sd * -1.2, h * 0.55, 0);
        st.rotation.z = sd * 0.25;
        g.add(st);
      }
      g.position.set(sd * (ROAD_W / 2 + rand(4, 8)), 0, NEAR - (i / 16) * SIDE_LEN + rand(-2, 2));
      out.push(g);
    }
  }
  return out;
}
// Arcturus: temple pillars along the beam, each crowned with its glass cap of the healing light; round the arena a
// ring of temple towers under domes of glass, and Arcturus itself, huge and orange, over the far side
const AR_MEND = 0x8affd8;
function arcturusSide() {
  const out = [];
  const stone = new THREE.MeshStandardMaterial({ color: 0xe8dcc8, roughness: 0.6, metalness: 0.1, emissive: new THREE.Color(0x1a120a) });
  const mend = new THREE.MeshBasicMaterial({ color: glow(AR_MEND, 1.7) });
  for (let i = 0; i < 16; i++) {
    for (const sd of [-1, 1]) {
      const g = new THREE.Group(), h = rand(5, 9);
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.7, h, 10), stone);
      p.position.y = h / 2;
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.7, 12, 8, 0, TAU, 0, Math.PI / 2), mend);
      cap.position.y = h;
      g.add(p, cap);
      g.position.set(sd * (ROAD_W / 2 + rand(4, 8)), 0, NEAR - (i / 16) * SIDE_LEN + rand(-2, 2));
      out.push(g);
    }
  }
  return out;
}
function arcturusRing() {
  const g = new THREE.Group(), n = 8;
  const stone = new THREE.MeshStandardMaterial({ color: 0xe8dcc8, roughness: 0.6, metalness: 0.1, emissive: new THREE.Color(0x1a120a) });
  const mend = new THREE.MeshBasicMaterial({ color: glow(AR_MEND, 1.6) });
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU, r = 42 + rand(-1, 1), h = rand(9, 13);
    const t = new THREE.Group();
    const tower = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 2, h, 10), stone);
    tower.position.y = h / 2;
    const dome = new THREE.Mesh(new THREE.SphereGeometry(1.9, 14, 8, 0, TAU, 0, Math.PI / 2), mend);
    dome.position.y = h;
    t.add(tower, dome);
    t.position.set(Math.sin(a) * r, 0, -Math.cos(a) * r);
    g.add(t);
  }
  const S = addSprite(new THREE.Color(0xffa860), 0.85, 46);
  S.position.set(-12, 38, -110);
  g.add(S);
  return g;
}

// Antares: basalt obelisks along the beam, each with an ember burning on its tip; round the arena a ring of them, and
// the dying red giant, vast, low over the far side
const AN_EMBER = 0xff6a1a;
function antaresSide() {
  const out = [];
  const stone = new THREE.MeshStandardMaterial({ color: 0x4a403c, roughness: 0.8, metalness: 0.1, flatShading: true, emissive: new THREE.Color(0x140806) });
  const ember = new THREE.MeshBasicMaterial({ color: glow(AN_EMBER, 1.8) });
  for (let i = 0; i < 16; i++) {
    for (const sd of [-1, 1]) {
      const g = new THREE.Group(), h = rand(5, 9), w = rand(1.2, 1.8);
      const p = new THREE.Mesh(new THREE.BoxGeometry(w, h, w), stone);
      p.position.y = h / 2;
      const tip = new THREE.Mesh(new THREE.OctahedronGeometry(w * 0.45, 0), ember);
      tip.position.y = h + w * 0.3;
      g.add(p, tip);
      g.position.set(sd * (ROAD_W / 2 + rand(4, 8)), 0, NEAR - (i / 16) * SIDE_LEN + rand(-2, 2));
      out.push(g);
    }
  }
  return out;
}
function antaresRing() {
  const g = new THREE.Group(), n = 9;
  const stone = new THREE.MeshStandardMaterial({ color: 0x4a403c, roughness: 0.8, metalness: 0.1, flatShading: true, emissive: new THREE.Color(0x140806) });
  const ember = new THREE.MeshBasicMaterial({ color: glow(AN_EMBER, 1.7) });
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU, r = 42 + rand(-1, 1), h = rand(10, 14), w = rand(2.4, 3.2);
    const t = new THREE.Group();
    const ob = new THREE.Mesh(new THREE.BoxGeometry(w, h, w), stone);
    ob.position.y = h / 2;
    const tip = new THREE.Mesh(new THREE.OctahedronGeometry(w * 0.5, 0), ember);
    tip.position.y = h + w * 0.35;
    t.add(ob, tip);
    t.position.set(Math.sin(a) * r, 0, -Math.cos(a) * r);
    g.add(t);
  }
  const S = addSprite(new THREE.Color(0xff4a2a), 0.9, 70);
  S.position.set(-10, 34, -120);
  g.add(S);
  return g;
}
function lyraRing() {
  const g = new THREE.Group(), n = 8;
  const stone = new THREE.MeshStandardMaterial({ color: 0xd8d0e8, roughness: 0.55, metalness: 0.1, emissive: new THREE.Color(0x141020) });
  const song = new THREE.MeshBasicMaterial({ color: glow(LY_SONG, 1.8) });
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU, r = 42 + rand(-1, 1), h = rand(9, 12);
    const p = new THREE.Group();
    const arm = new THREE.Mesh(new THREE.TorusGeometry(h * 0.5, 0.35, 6, 20, Math.PI), stone);
    const st = new THREE.Mesh(new THREE.BoxGeometry(0.12, h * 0.95, 0.12), song);
    st.position.y = h * 0.47;
    p.add(arm, st);
    p.position.set(Math.sin(a) * r, 0, -Math.cos(a) * r);
    p.rotation.y = -a;
    g.add(p);
  }
  const V = addSprite(new THREE.Color(0xdce8ff), 0.8, 32);
  V.position.set(10, 40, -110);
  g.add(V);
  return g;
}
