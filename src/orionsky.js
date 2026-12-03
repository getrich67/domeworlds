// Orion's sky (data.js: OSN): the trial in the Belt, one for its three suns. It plays as a stage
// (weapons, the swarm, level-ups) with a twist asked every frame (mission.js: this.twist).
//  - The Belt: its three suns burn in a row, and their light lies across the floor in one long line
//    through the middle, turning slowly round. Foes caught in the line burn; in it, the hero's blows
//    strike true more often (critAdd). Every so often the three suns align: the line brightens, then
//    flares white, striking every foe in it and giving the hero in it some health back. Fight on the
//    line, and move with it.
import * as THREE from 'three';
import { TAU, rand, glow, softDot } from './util.js';

const BLUE = 0x5c8cff, STAR = 0xdfe8ff;

export function makeOrionTwist(m) {
  return m.def.twist === 'belt' ? new Belt(m) : null;
}

// the line: BAND wide, turning TURN radians a second; foes in it are struck BURN every BURN_T; the
// hero in it +CRIT chance of a critical hit; the suns align every ALIGN_EVERY seconds (a warning
// ALIGN_WARN first), the flare striking FLARE
const BAND = 3.4, TURN = 0.24, BURN = 3.5, BURN_T = 0.5, CRIT = 0.12, ALIGN_EVERY = [22, 27], ALIGN_WARN = 1.6, FLARE = 34;
class Belt {
  constructor(m) {
    this.m = m;
    this.a = rand(0, TAU);
    this.burnT = BURN_T;
    this.alignIn = 18;
    this.warnT = 0;
    const g = (this.g = new THREE.Group());
    m.scene.add(g);
    // the line of light across the floor, and a brighter core down its middle
    this.lineMat = new THREE.MeshBasicMaterial({ color: glow(BLUE, 1.0), transparent: true, opacity: 0.28, blending: THREE.AdditiveBlending, depthWrite: false });
    this.coreMat = new THREE.MeshBasicMaterial({ color: glow(STAR, 1.6), transparent: true, opacity: 0.4, blending: THREE.AdditiveBlending, depthWrite: false });
    const line = new THREE.Mesh(new THREE.PlaneGeometry(BAND, 80).rotateX(-Math.PI / 2), this.lineMat);
    line.position.y = 0.07;
    const core = new THREE.Mesh(new THREE.PlaneGeometry(BAND * 0.25, 80).rotateX(-Math.PI / 2), this.coreMat);
    core.position.y = 0.08;
    this.line = new THREE.Group();
    this.line.add(line, core);
    g.add(this.line);
    // the three suns of the Belt, high over the line, in a row along it
    this.suns = [-1, 0, 1].map((k) => {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: softDot(), color: new THREE.Color(STAR), transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
      s.scale.setScalar(k === 0 ? 12 : 9);
      g.add(s);
      return { s, k };
    });
    m.app.ui.banner('THE BELT', 'Its three suns lay a line of light across the floor · fight in it: your blows strike true', 3, true);
  }

  // how far (x, z) lies from the line, sideways
  off(x, z) {
    return Math.abs(x * Math.cos(this.a) - z * Math.sin(this.a));
  }

  inLine(x, z) {
    return this.off(x, z) < BAND / 2;
  }

  // in the line, the hero's blows strike true more often
  critAdd() {
    return this.heroIn ? CRIT : 0;
  }

  update(dt) {
    const m = this.m, P = m.player, play = m.phase === 'play' && !P.dead;
    this.a += TURN * dt;
    this.line.rotation.y = this.a;
    // (the suns ride high along the line, far out, turning with it)
    for (const S of this.suns) S.s.position.set(Math.sin(this.a) * (30 + S.k * 12), 26, Math.cos(this.a) * (30 + S.k * 12));
    this.heroIn = play && this.inLine(P.x, P.z);
    if (this.heroIn && Math.random() < 0.35) m.particles.burst(P.x, 0.9, P.z, STAR, 1, 1.5, 0.1, 0.4, 1);
    if (!this.toldIn && this.heroIn && m.t > 4) {
      this.toldIn = true;
      m.app.ui.multikill('IN THE BELT\'S LIGHT', null, 1.0);
    }
    // the line burns the foes in it
    if (play && (this.burnT -= dt) <= 0) {
      this.burnT = BURN_T;
      for (const e of m.enemies) if (!e.dead && this.inLine(e.x, e.z)) m.hit(e, BURN, 0, 0);
    }
    // the three suns align: a warning, then the flare
    const warn = this.warnT > 0;
    if (play && !warn) {
      this.alignIn -= dt;
      if (this.alignIn <= 0) {
        this.alignIn = rand(ALIGN_EVERY[0], ALIGN_EVERY[1]);
        this.warnT = ALIGN_WARN;
        m.app.ui.banner('THE BELT ALIGNS', 'Into the line: it flares', 1.4);
        m.app.sfx.play('alarm');
      }
    }
    if (warn) {
      this.warnT -= dt;
      const k = 1 - this.warnT / ALIGN_WARN;
      this.lineMat.opacity = 0.28 + 0.4 * k * (0.6 + 0.4 * Math.sin(m.clock * 30));
      this.coreMat.opacity = 0.4 + 0.5 * k;
      if (this.warnT <= 0) this.flare();
    } else {
      this.lineMat.opacity = 0.26 + Math.sin(m.clock * 2) * 0.04;
      this.coreMat.opacity = 0.38 + Math.sin(m.clock * 3) * 0.06;
    }
  }

  flare() {
    const m = this.m, P = m.player;
    if (m.phase !== 'play') return;
    let n = 0;
    for (const e of m.enemies) {
      if (e.dead || !this.inLine(e.x, e.z)) continue;
      m.hit(e, FLARE, 0, 0);
      if (e.dead) n++;
    }
    m.app.flash(0.35);
    m.shake = Math.max(m.shake, 0.4);
    m.app.sfx.play('boom');
    for (let i = -6; i <= 6; i++) {
      const x = Math.sin(this.a) * i * 5, z = Math.cos(this.a) * i * 5;
      m.particles.burst(x, 0.8, z, STAR, 6, 5, 0.14, 0.6, 3);
    }
    if (this.heroIn && !P.dead) {
      m.hp = Math.min(m.stats.maxHp, m.hp + m.stats.maxHp * 0.06);
      m.rings.spawn(P.x, P.z, 3.2, STAR, 0.45);
    }
    if (n >= 6) m.app.ui.multikill(`ALIGNED ×${n}`, null, 1.2);
  }

  // the balance bot: onto the line when it is near (the usual steering otherwise)
  botSteer(mv) {
    const P = this.m.player, d = this.off(P.x, P.z);
    if (d < BAND / 2 || d > 9) return false;
    // the nearest point of the line: straight across to it
    const nx = Math.cos(this.a), nz = -Math.sin(this.a), side = P.x * nx + P.z * nz > 0 ? -1 : 1;
    mv.x = nx * side;
    mv.z = nz * side;
    return true;
  }

  dispose() {
    this.m.scene.remove(this.g);
    this.g.traverse((o) => {
      if (o.geometry && !o.isSprite) o.geometry.dispose();
      if (o.material) o.material.dispose();
    });
  }
}
