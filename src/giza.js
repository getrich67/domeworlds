// Giza (Earth, World I): the pyramids fight with you. Every gem the hero gathers sends its light across the
// plateau into the pyramids (the meter under the timer fills); when they are full the tips of the three behind
// the arena wake and fire five beams down on the thickest knots of the swarm round the hero. The first time in a battle the view lifts for a
// moment so the player sees where the light comes from; after that the beams come in from the edge of the screen.
// (Dec 2026, "the world fights with you": the worlds were only a backdrop the battle camera never showed.)
// Built from primitives with plain additive basic materials, the same kinds the braziers' pools already use, so a
// strike builds no new shader in the middle of a fight.
import * as THREE from 'three';
import { glow, rand, TAU, softDot } from './util.js';
import { GIZA_PYRAMIDS } from './models.js';

const GOLD = 0xffd27a, WHITE = 0xfff2d6;
const WAKE = 0.75, LIFT_IN = 0.7, HOLD = 1.0, LIFT_OUT = 0.7, STAGGER = 0.11, BEAM_LIFE = 0.55;
const easeIO = (x) => x * x * (3 - 2 * x);
// (the three pyramids behind the arena fire, the great one twice: the two at the sides are too low, their beams
// ran flat across the screen)
const FIRE = [1, 0, 2, 1, 2];

export class PyramidStrike {
  constructor(m, opt = {}) {
    this.m = m;
    this.need = opt.need || 40; // (gem light for the first strike)
    this.grow = opt.grow || 1.3; // (each strike after it needs that much more)
    this.maxNeed = opt.max || 120;
    this.rad = opt.radius || 3.8; // (each beam's blast)
    this.foe = opt.foe ?? 1; // (a share of a plain foe's health: 1 burns it away)
    this.elite = opt.elite ?? 0.35; // (and of an elite's)
    this.c = opt.start || 0; // 0..1 (a battle may start part full, so the first strike comes early)
    this.state = 0; // 0 charging, 1 waking, 2 firing, 3 settling
    this.k = 0;
    this.n = 0; // strikes so far this battle
    this.lift = 0; // (read by Mission.updateCamera: 0 the battle view, 1 lifted to the pyramids)
    this.tips = GIZA_PYRAMIDS.slice(0, 3).map(([x, z, s]) => new THREE.Vector3(x, s * 0.95 - 0.2, z));
    this.g = new THREE.Group();
    // the beams: a white core and a wide gold glow, one pair for each pyramid (pooled, shown for a strike)
    const tube = (rt, rb) => new THREE.CylinderGeometry(rt, rb, 1, 10, 1, true).translate(0, 0.5, 0);
    this.coreMat = new THREE.MeshBasicMaterial({ color: glow(WHITE, 2.6), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
    this.glowMat = new THREE.MeshBasicMaterial({ color: glow(GOLD, 1.6), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
    const coreGeo = tube(0.1, 0.32), glowGeo = tube(0.45, 1.25);
    this.beams = FIRE.map(() => {
      const b = new THREE.Group();
      b.add(new THREE.Mesh(glowGeo, this.glowMat.clone()), new THREE.Mesh(coreGeo, this.coreMat.clone()));
      // (never culled, so the battle's warm-up draws them once, out of sight: their first drawing, at the first strike,
      // held the browser's graphics for about 0.1 s, a small freeze just as the pyramids fired; measured Dec 2026)
      for (const o of b.children) o.frustumCulled = false;
      b.visible = false;
      b.life = 0;
      this.g.add(b);
      return b;
    });
    // the tips waking: a soft glow over each one (a camera-facing card, like the braziers' pools of light)
    this.haloMat = new THREE.MeshBasicMaterial({ map: softDot(), color: glow(GOLD, 2.2), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
    this.halos = this.tips.map((p) => {
      const h = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), this.haloMat);
      h.position.copy(p);
      this.g.add(h);
      return h;
    });
    m.scene.add(this.g);
    this.buildDom();
  }

  // ---------------------------------------------------------------- the meter
  buildDom() {
    // (in the HUD's own column under the objective line, so it moves with the rest and overlaps nothing)
    const top = document.querySelector('#hud .hud-top');
    if (!top) return;
    const bar = document.createElement('div');
    bar.className = 'giza-charge';
    bar.innerHTML = '<small>PYRAMIDS</small><i><b></b></i>';
    top.insertBefore(bar, top.querySelector(':scope > .kit'));
    this.bar = bar;
    this.fill = bar.querySelector('b');
    this.lab = bar.querySelector('small');
    this.shown = -1;
  }
  paint() {
    if (!this.bar) return;
    const on = this.m.phase === 'play' && !this.m.done;
    this.bar.classList.toggle('off', !on);
    const v = this.state ? 100 : Math.round(this.c * 100);
    if (v !== this.shown) {
      this.shown = v;
      this.fill.style.width = v + '%';
    }
    const full = this.state === 1 || this.state === 2;
    if (full !== this.bar.classList.contains('full')) {
      this.bar.classList.toggle('full', full);
      this.lab.textContent = full ? 'PYRAMIDS · STRIKE' : 'PYRAMIDS';
    }
  }

  // every gem's light (its plain value, before the hero's own xp bonus, so a strike comes at the same pace for all)
  charge(v) {
    if (this.state || this.m.phase !== 'play') return;
    this.c = Math.min(1, this.c + v / this.need);
  }

  update(dt) {
    const m = this.m;
    this.k += dt;
    // the tips glow with the charge, and blaze when they wake
    const hot = this.state === 1 || this.state === 2 ? 1 : this.state === 3 ? Math.max(0, 1 - this.k / 0.6) : 0;
    this.haloMat.opacity = Math.min(0.9, 0.12 + this.c * 0.4 + hot * 0.4 + (hot ? Math.sin(this.k * 18) * 0.08 : 0));
    const cam = m.camera;
    this.halos.forEach((h, i) => {
      h.quaternion.copy(cam.quaternion);
      h.scale.setScalar(GIZA_PYRAMIDS[i][2] * (0.16 + this.c * 0.12 + hot * 0.26));
    });
    this.updateBeams(dt);
    if (this.state === 0) {
      if (this.c >= 1 && m.phase === 'play' && !m.player.dead) this.wake();
    } else if (this.state === 1) {
      // (the first strike of a battle waits for the view to reach the pyramids)
      if (this.liftOn) this.lift = easeIO(Math.min(1, this.k / LIFT_IN));
      if (this.k >= (this.liftOn ? LIFT_IN : WAKE)) this.fire();
    } else if (this.state === 2) {
      // the beams, a moment apart
      while (this.next < FIRE.length && this.k >= this.next * STAGGER) this.beam(this.next++);
      if (this.k >= FIRE.length * STAGGER + (this.liftOn ? HOLD : 0.3)) {
        this.state = 3;
        this.k = 0;
      }
    } else if (this.state === 3) {
      if (this.liftOn) this.lift = 1 - easeIO(Math.min(1, this.k / LIFT_OUT));
      if (this.k >= (this.liftOn ? LIFT_OUT : 0.6)) {
        this.state = 0;
        this.k = 0;
        this.lift = 0;
        this.liftOn = false;
        this.c = 0;
        this.need = Math.min(this.maxNeed, this.need * this.grow);
      }
    }
    this.paint();
  }

  wake() {
    const m = this.m;
    this.state = 1;
    this.k = 0;
    this.liftOn = this.n === 0 && !m.app.save.noShake; // (the first strike of each battle; not with shake turned off)
    m.app.sfx.play('rise');
    const T = m.app.save.tipsDone || (m.app.save.tipsDone = {});
    if (!T.pyramids) {
      T.pyramids = 1;
      m.app.ui.banner('THE PYRAMIDS ANSWER', 'The light you gather fills them · then they strike the swarm', 3.2);
    } else if (this.n === 0) m.app.ui.banner('THE PYRAMIDS', 'Strike!', 1.2);
  }

  fire() {
    this.state = 2;
    this.k = 0;
    this.next = 0;
    this.n++;
    this.hit = [];
    this.m.shake = Math.max(this.m.shake || 0, 0.25);
  }

  // where a beam lands: the foe with the most others round it, near the hero, not on a spot already struck
  target() {
    const m = this.m, P = m.player, near = m.query(P.x, P.z, 12);
    let best = null, bestN = -1;
    for (let i = 0; i < near.length; i += Math.max(1, Math.floor(near.length / 40))) {
      const e = near[i];
      if (e.dead || e.fixed) continue;
      if (this.hit.some(([x, z]) => Math.hypot(x - e.x, z - e.z) < this.rad * 1.2)) continue;
      const n = m.query(e.x, e.z, this.rad).length;
      if (n > bestN) {
        bestN = n;
        best = e;
      }
    }
    if (best) return [best.x, best.z];
    const a = rand(0, TAU), r = rand(4, 8);
    return [P.x + Math.cos(a) * r, P.z + Math.sin(a) * r];
  }

  beam(i) {
    const m = this.m, [tx, tz] = this.target(), from = this.tips[FIRE[i]];
    this.hit.push([tx, tz]);
    const b = this.beams[i], to = new THREE.Vector3(tx, 0, tz), d = from.clone().sub(to), L = d.length();
    b.position.copy(to);
    b.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
    b.scale.set(1, L, 1);
    b.visible = true;
    b.life = BEAM_LIFE;
    // the blast: every foe in it burns (a share of its health: plain foes go, elites are hurt, the fixed stay)
    for (const e of m.query(tx, tz, this.rad)) {
      if (e.dead || e.fixed) continue;
      e.hp -= e.maxHp * (e.elite ? this.elite : this.foe);
      e.flash = 0.1;
      if (e.hp <= 0) m.kill(e, true);
    }
    m.rings.spawn(tx, tz, this.rad, GOLD, 0.5);
    m.rings.spawn(tx, tz, this.rad * 0.5, WHITE, 0.3);
    m.particles.burst(tx, 0.6, tz, GOLD, 22, 7, 0.16, 0.6, 3);
    m.particles.burst(tx, 0.4, tz, WHITE, 10, 4, 0.12, 0.4, 2);
    m.shake = Math.max(m.shake || 0, 0.3);
    m.app.sfx.play(i % 2 ? 'boom' : 'slam');
  }

  updateBeams(dt) {
    for (const b of this.beams) {
      if (!b.visible) continue;
      b.life -= dt;
      const f = Math.max(0, b.life / BEAM_LIFE);
      b.children[0].material.opacity = 0.55 * f;
      b.children[1].material.opacity = Math.min(1, 1.4 * f);
      // (it narrows as it fades)
      b.scale.x = b.scale.z = 0.4 + 0.6 * f;
      if (b.life <= 0) b.visible = false;
    }
  }

  dispose() {
    this.m.scene.remove(this.g);
    this.g.traverse((o) => {
      if (o.geometry) o.geometry.dispose();
      if (o.material && o.material !== this.haloMat) o.material.dispose();
    });
    this.coreMat.dispose();
    this.glowMat.dispose();
    this.haloMat.dispose();
    if (this.bar) this.bar.remove();
  }
}
