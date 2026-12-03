// Saturn's sky (data.js: SEN): the trial on Enceladus, the moon of ice over a hidden ocean. It plays as a
// stage (weapons, the swarm, level-ups) with a twist asked every frame (mission.js: this.twist).
//  - The Geysers: every few seconds a ring of frost marks where the ice will break; a moment later a
//    geyser bursts there. Foes caught in it are hurt and flung outward; the hero standing in it is
//    sheltered by its spray a moment (no harm) and gets a little health back. Lure the swarm onto the
//    frost, and step in yourself.
import * as THREE from 'three';
import { TAU, rand, glow } from './util.js';

const ICE = 0x9fe8ff, SPRAY = 0xeaf8ff;

export function makeSaturnTwist(m) {
  return m.def.twist === 'geysers' ? new Geysers(m) : null;
}

// a geyser: R across; WARN seconds of frost first, then BURST seconds of spray striking DMG and
// flinging FLING; the hero in it sheltered SHELTER seconds and healed HEAL of their health; a new one
// every EVERY seconds (some near the hero, so they matter)
const R = 3.2, WARN = 1.5, BURST = 0.7, DMG = 42, FLING = 14, SHELTER = 1.0, HEAL = 0.02, EVERY = [2.4, 3.4];
class Geysers {
  constructor(m) {
    this.m = m;
    this.next = 3;
    this.list = [];
    this.g = new THREE.Group();
    m.scene.add(this.g);
    this.ringGeo = new THREE.RingGeometry(R * 0.82, R, 40).rotateX(-Math.PI / 2);
    this.discGeo = new THREE.CircleGeometry(R * 0.82, 32).rotateX(-Math.PI / 2);
    this.colGeo = new THREE.CylinderGeometry(R * 0.45, R * 0.75, 1, 18, 1, true);
    this.colGeo.translate(0, 0.5, 0);
    m.app.ui.banner('THE GEYSERS OF ENCELADUS', 'A ring of frost marks the next geyser · lure the swarm onto it, and step in for shelter', 3, true);
  }

  spawn() {
    const m = this.m, P = m.player;
    // most near the hero (ahead of where they run), the rest anywhere on the ice
    let x, z;
    if (Math.random() < 0.65) {
      const a = Math.atan2(P.vx, P.vz) + rand(-1, 1), d = rand(3, 8);
      x = P.x + Math.sin(a) * d;
      z = P.z + Math.cos(a) * d;
    } else {
      const a = rand(0, TAU), d = rand(4, 24);
      x = Math.cos(a) * d;
      z = Math.sin(a) * d;
    }
    const r = Math.hypot(x, z);
    if (r > 26) {
      x *= 26 / r;
      z *= 26 / r;
    }
    const mk = (geo, col, op) => new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: glow(col, 1.4), transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    const ring = mk(this.ringGeo, ICE, 0.6), disc = mk(this.discGeo, ICE, 0.12), col = mk(this.colGeo, SPRAY, 0);
    ring.position.set(x, 0.06, z);
    disc.position.set(x, 0.05, z);
    col.position.set(x, 0, z);
    col.visible = false;
    this.g.add(ring, disc, col);
    this.list.push({ x, z, t: 0, ring, disc, col, fired: false });
  }

  update(dt) {
    const m = this.m, play = m.phase === 'play';
    if (play && (this.next -= dt) <= 0) {
      this.next = rand(EVERY[0], EVERY[1]);
      this.spawn();
    }
    for (const G of this.list) {
      G.t += dt;
      if (G.t < WARN) {
        // the frost spreads and glows brighter as the ice is about to break
        const k = G.t / WARN;
        G.ring.material.opacity = 0.35 + 0.45 * k * (0.7 + 0.3 * Math.sin(m.clock * 18));
        G.disc.material.opacity = 0.08 + 0.18 * k;
        G.ring.scale.setScalar(0.6 + 0.4 * k);
      } else {
        if (!G.fired) this.fire(G);
        const k = (G.t - WARN) / BURST;
        G.col.visible = k < 1;
        G.col.scale.set(1, 9 * Math.sin(Math.min(1, k) * Math.PI) + 0.01, 1);
        G.col.material.opacity = 0.55 * (1 - k);
        G.ring.material.opacity = Math.max(0, 0.6 * (1 - k));
        G.disc.material.opacity = Math.max(0, 0.25 * (1 - k));
      }
    }
    // (spent geysers go)
    for (const G of this.list) {
      if (G.t > WARN + BURST + 0.2) {
        this.g.remove(G.ring, G.disc, G.col);
        for (const o of [G.ring, G.disc, G.col]) o.material.dispose();
        G.gone = true;
      }
    }
    this.list = this.list.filter((G) => !G.gone);
  }

  fire(G) {
    const m = this.m, P = m.player;
    G.fired = true;
    if (m.phase !== 'play') return;
    let n = 0;
    for (const e of m.enemies) {
      if (e.dead) continue;
      const dx = e.x - G.x, dz = e.z - G.z, d = Math.hypot(dx, dz);
      if (d > R) continue;
      m.hit(e, DMG, (dx / (d || 1)) * FLING, (dz / (d || 1)) * FLING);
      if (e.dead) n++;
    }
    m.particles.burst(G.x, 1.5, G.z, SPRAY, 26, 9, 0.16, 0.8, 4);
    m.rings.spawn(G.x, G.z, R + 0.5, ICE, 0.45);
    m.app.sfx.play('boom');
    m.shake = Math.max(m.shake, 0.18);
    if (!P.dead && Math.hypot(P.x - G.x, P.z - G.z) < R) {
      P.invuln = Math.max(P.invuln, SHELTER);
      m.hp = Math.min(m.stats.maxHp, m.hp + m.stats.maxHp * HEAL);
      if (!this.toldIn) {
        this.toldIn = true;
        m.app.ui.multikill('SHELTERED BY THE SPRAY', null, 1.0);
      }
    }
    if (n >= 4) m.app.ui.multikill(`GEYSER ×${n}`, null, 1.1);
  }

  // the balance bot: into a geyser about to burst, when one is close
  botSteer(mv) {
    const P = this.m.player;
    let best = null, bd = 7;
    for (const G of this.list) {
      if (G.fired || G.t < WARN * 0.4) continue;
      const d = Math.hypot(G.x - P.x, G.z - P.z);
      if (d < bd) {
        bd = d;
        best = G;
      }
    }
    if (!best || bd < R * 0.5) return false;
    mv.x = (best.x - P.x) / bd;
    mv.z = (best.z - P.z) / bd;
    return true;
  }

  dispose() {
    this.m.scene.remove(this.g);
    this.g.traverse((o) => o.material && o.material.dispose());
    for (const g of [this.ringGeo, this.discGeo, this.colGeo]) g.dispose();
  }
}
