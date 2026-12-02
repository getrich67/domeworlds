// Maldek's sky (data.js: BSN): the trial in its one sun, the witness of the breaking. It plays as a stage
// (weapons, the swarm, level-ups) with a twist asked every frame (mission.js: this.twist).
//  - The Witness Sun: shards of the dead world still fall into it, near the hero, out of the sky (a red
//    circle first). Where one lands it burns on for a while, a ring of light round it: in that light the
//    hero's power burns brighter (+35%). Cut down eight or more of the swarm in one shard's light before it
//    goes out: a SHATTERPOINT. Cinders of Maldek, burning pieces of it, roll out of the fire at the hero.
import * as THREE from 'three';
import { TAU, rand, damp, glow, softDot, part, mergeParts } from './util.js';

const EMBER = 0xffb060, VIOLET = 0xb59bff, GOLD = 0xffd38a;
const G = {
  ico: (r, d = 0) => new THREE.IcosahedronGeometry(r, d),
  sphere: (r = 1, w = 12, h = 8) => new THREE.SphereGeometry(r, w, h),
  box: (x, y, z) => new THREE.BoxGeometry(x, y, z),
};

// ---------------------------------------------------------------- foes
// a cinder of Maldek: a lump of the dead world's rock, cracked and burning from inside
export function cinderGeo() {
  const body = mergeParts([
    part(G.ico(0.42, 0), 0x3a2a30, [0, 0.5, 0], [0.4, 0.7, 0]),
    part(G.ico(0.22, 0), 0x2a2026, [0.28, 0.72, -0.1], [0.2, 0.1, 0.5]),
  ]);
  const glowGeo = mergeParts([
    part(G.box(0.62, 0.05, 0.05), glow(EMBER, 2.4), [0, 0.52, 0.18], [0, 0.4, 0.3]),
    part(G.box(0.05, 0.5, 0.05), glow(EMBER, 2.2), [0.12, 0.5, 0.22], [0.2, 0, 0.2]),
    part(G.sphere(0.12, 8, 6), glow(0xffe0a0, 2.6), [0, 0.5, 0]),
  ]);
  return { body, glow: glowGeo };
}

function drop(scene, g) {
  scene.remove(g);
  g.traverse((o) => {
    if (o.geometry) o.geometry.dispose();
    if (o.material) o.material.dispose();
  });
}

export function makeMaldekTwist(m) {
  return m.def.twist === 'witness' ? new Witness(m) : null;
}

// ================================================================ The Witness Sun
// a shard falls every FALL_EVERY seconds (two at times), lands after FALL_T, burns LIT_T seconds; in its
// LIT_R the hero's power is LIT_MUL
const FALL_EVERY = [8, 11], FALL_T = 1.4, LIT_T = 9, LIT_R = 3.8, LIT_MUL = 1.35, SHATTER = 8;
class Witness {
  constructor(m) {
    this.m = m;
    this.fallIn = 5;
    this.falling = [];
    this.lit = [];
    const g = (this.g = new THREE.Group());
    m.scene.add(g);
    // the sun's disc far overhead, and the dead world's shards drifting across it
    const sky = new THREE.Sprite(new THREE.SpriteMaterial({ map: softDot(), color: new THREE.Color(GOLD), transparent: true, opacity: 0.4, blending: THREE.AdditiveBlending, depthWrite: false }));
    sky.scale.setScalar(140);
    sky.position.set(0, 60, -120);
    g.add(sky);
    this.crystalMat = new THREE.MeshStandardMaterial({ color: 0x2a1a3a, roughness: 0.2, metalness: 0.5, emissive: new THREE.Color(VIOLET).multiplyScalar(0.35) });
    this.crystalGeo = new THREE.OctahedronGeometry(0.9, 0).scale(0.7, 1.6, 0.7);
    this.ringGeo = new THREE.RingGeometry(LIT_R - 0.25, LIT_R, 56).rotateX(-Math.PI / 2);
    this.poolGeo = new THREE.CircleGeometry(LIT_R, 40).rotateX(-Math.PI / 2);
    m.app.ui.banner('THE WITNESS SUN', 'Shards of Maldek still fall into it · fight in a fallen shard\'s light', 3, true);
  }

  // in a fallen shard's light the hero's blows burn brighter
  dmgMul() {
    return this.inLight ? LIT_MUL : 1;
  }

  fall() {
    const m = this.m, P = m.player, n = Math.random() < 0.35 ? 2 : 1;
    for (let i = 0; i < n; i++) {
      // near the hero, a little ahead of where they run (never right on top of them)
      const a = rand(0, TAU), r = rand(3.5, 8);
      const x = Math.max(-33, Math.min(33, P.x + P.vx * 0.6 + Math.cos(a) * r)), z = Math.max(-33, Math.min(33, P.z + P.vz * 0.6 + Math.sin(a) * r));
      m.twists.hazards.push({ x, z, r: 2.6, t: 0, delay: FALL_T, dmg: 18 });
      this.falling.push({ x, z, t: 0 });
    }
    if (!this.told) {
      this.told = true;
      m.app.ui.banner('SHARDFALL', 'Out of the red circle · then into the fallen shard\'s light', 1.8);
    }
  }

  land(x, z) {
    const m = this.m, g = new THREE.Group();
    const crystal = new THREE.Mesh(this.crystalGeo, this.crystalMat);
    crystal.position.y = 1.0;
    crystal.rotation.set(rand(-0.3, 0.3), rand(0, TAU), rand(-0.3, 0.3));
    const ringMat = new THREE.MeshBasicMaterial({ color: glow(GOLD, 1.8), transparent: true, opacity: 0.85, depthWrite: false, blending: THREE.AdditiveBlending });
    const poolMat = new THREE.MeshBasicMaterial({ color: glow(EMBER, 0.6), transparent: true, opacity: 0.22, depthWrite: false, blending: THREE.AdditiveBlending });
    const ring = new THREE.Mesh(this.ringGeo, ringMat);
    ring.position.y = 0.07;
    const pool = new THREE.Mesh(this.poolGeo, poolMat);
    pool.position.y = 0.06;
    const flame = new THREE.Sprite(new THREE.SpriteMaterial({ map: softDot(), color: new THREE.Color(EMBER), transparent: true, opacity: 0.7, blending: THREE.AdditiveBlending, depthWrite: false }));
    flame.scale.setScalar(4);
    flame.position.y = 1.2;
    g.add(crystal, ring, pool, flame);
    g.position.set(x, 0, z);
    this.g.add(g);
    this.lit.push({ g, x, z, t: 0, kills: 0, ringMat, poolMat, flame, crystal });
    // a few cinders roll out of the fire
    for (let i = 0; i < 2; i++) {
      const a = rand(0, TAU);
      m.spawn('cinder', x + Math.cos(a) * 1.5, z + Math.sin(a) * 1.5);
    }
  }

  update(dt) {
    const m = this.m, P = m.player, play = m.phase === 'play' && !P.dead;
    if (play) {
      this.fallIn -= dt;
      if (this.fallIn <= 0) {
        this.fallIn = rand(FALL_EVERY[0], FALL_EVERY[1]);
        this.fall();
      }
    }
    for (const F of this.falling) {
      F.t += dt;
      if (F.t >= FALL_T && !F.done) {
        F.done = true;
        this.land(F.x, F.z);
      }
    }
    this.falling = this.falling.filter((F) => !F.done);
    // the fallen shards burn on, then go out (a SHATTERPOINT if the swarm fell in their light)
    this.inLight = null;
    for (const L of this.lit) {
      L.t += dt;
      const k = Math.min(1, L.t * 3, (LIT_T - L.t) / 1.2);
      L.ringMat.opacity = 0.85 * Math.max(0, k);
      L.poolMat.opacity = 0.22 * Math.max(0, k);
      L.flame.material.opacity = 0.7 * Math.max(0, k) * (0.8 + Math.sin(m.clock * 9 + L.x) * 0.2);
      L.crystal.rotation.y += dt * 0.6;
      if (play && L.t < LIT_T && (P.x - L.x) ** 2 + (P.z - L.z) ** 2 < LIT_R * LIT_R) this.inLight = L;
      if (L.t >= LIT_T && !L.done) {
        L.done = true;
        if (L.kills >= SHATTER && play) {
          m.crystalsGot += Math.min(8, Math.round(L.kills / 3));
          m.hp = Math.min(m.stats.maxHp, m.hp + m.stats.maxHp * 0.06);
          m.app.ui.multikill(`SHATTERPOINT ×${L.kills}`, null, 1.3);
          m.rings.spawn(L.x, L.z, 5, GOLD, 0.5);
          m.particles.burst(L.x, 1.2, L.z, VIOLET, 30, 7, 0.14, 0.6, 2);
          m.app.sfx.play('rare');
        }
      }
    }
    for (const L of this.lit) if (L.done) this.g.remove(L.g);
    this.lit = this.lit.filter((L) => !L.done);
    // the hero lit: a little fire round them
    if (this.inLight && Math.random() < 0.3) m.particles.burst(P.x, 0.8, P.z, EMBER, 1, 1.5, 0.1, 0.4, 1);
  }

  onKill() {
    if (this.inLight) this.inLight.kills++;
  }

  // the balance bot: into a fallen shard's light when one burns near (the usual steering otherwise)
  botSteer(mv) {
    const P = this.m.player;
    if (this.inLight) return false;
    let best = null, bd = 14 * 14;
    for (const L of this.lit) {
      if (L.t > LIT_T - 1.5) continue;
      const d = (L.x - P.x) ** 2 + (L.z - P.z) ** 2;
      if (d < bd) {
        bd = d;
        best = L;
      }
    }
    if (!best) return false;
    const dx = best.x - P.x, dz = best.z - P.z, l = Math.hypot(dx, dz) || 1;
    mv.x = dx / l;
    mv.z = dz / l;
    return true;
  }

  dispose() {
    drop(this.m.scene, this.g);
  }
}
