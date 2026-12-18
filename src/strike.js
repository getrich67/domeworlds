// The world fights with you (Dec 2026). Every gem the hero gathers sends its light into the world's landmark (the
// meter under the timer fills); when it is full the landmark's tips wake and fire five beams down on the swarm.
// The first time in a battle the view lifts for a moment so the player sees where the light comes from; after that
// the beams come in from the edge of the screen. (The worlds were only a backdrop the battle camera never showed.)
//
// Each map's decor records its landmark's tops as it is built (util.markTop, kept in arena.tops); STRIKES below gives
// each map's landmark its name and colours. A map can ask for the lure (Giza first): when the landmark is full a
// gold circle opens on the ground near the hero, and the beams fall into it when its ring has closed. The player
// leads the swarm in (the hero's own light is never hurt), and the more foes it catches the sooner the next one.
// Built from primitives with plain additive basic materials, the kinds the braziers' pools already use, so a strike
// builds no new shader in the middle of a fight; the beams and the circle are never culled, so the battle's warm-up
// draws them once while it loads.
import * as THREE from 'three';
import { glow, rand, TAU, softDot } from './util.js';

const WHITE = 0xfff2d6;
const WAKE = 0.75, LIFT_IN = 0.7, HOLD = 1.0, LIFT_OUT = 0.7, STAGGER = 0.11, BEAM_LIFE = 0.55;
const LURE_T = 6, LURE_T1 = 7.5, LURE_R = 4.3; // (the circle's time to close, the first of a battle longer; its size)
const BEAMS = 5;
const easeIO = (x) => x * x * (3 - 2 * x);

// each map's landmark (by the theme's decor): name, on the meter; title, the banner the first time a battle's
// landmark fires; full, the lure's banner; its light's colour (core: the beam's white heart, white unless given;
// tint: the wide glow, the tips' halos, the meter)
export const STRIKES = {
  giza: { name: 'PYRAMIDS', title: 'THE PYRAMIDS ANSWER', full: 'THE PYRAMIDS ARE FULL', tint: 0xffd27a, lure: true },
  // ---- the maps whose decor records its own tops (placed at random, or moving): the glacier's tallest spikes by the
  // north wall, the temple columns' capitals, Venus' Sentinel spires, Maldek's ghost fleet (each ship's prow)
  ice: { name: 'GLACIER', title: 'THE GLACIER ANSWERS', tint: 0x8ff0ff },
  atlantis: { name: 'TEMPLE', title: 'THE TEMPLE ANSWERS', tint: 0x5fffd8 },
  cloudcity: { name: 'SENTINELS', title: 'THE SENTINELS ANSWER', tint: 0xff8fa0 },
  shardbelt: { name: 'GHOST FLEET', title: 'THE GHOST FLEET ANSWERS', tint: 0xc8b8ff },
  // ---- the maps whose landmark stands still: its tops written here ([x, y, z, size] in the arena's own space,
  // R 38; from each map's decor, Dec 2026). A top must stand at least a quarter as high as it is far, or its beams
  // run flat across the screen (Giza's two side pyramids). Where the map's light is a sky body (a star, a moon, the
  // rift) the tops sit 70 out along the line to it, on its face as the battle sees it.
  // Mars (mars.js): the Face's eyes (it lies on the plain north of the arena: its beams come in low, up the screen),
  // the near rim of Olympus' caldera, Phobos and Deimos over the canyon
  cydonia: { name: 'THE FACE', title: 'THE FACE OPENS ITS EYES', tint: 0xa6ff7a, tops: [[0.6, 3.6, -56.5, 4], [6.7, 3.6, -57.3, 4]] },
  olympus: { name: 'OLYMPUS', title: 'OLYMPUS ANSWERS', tint: 0xff8a3a, tops: [[0, 23.6, -95.5, 10], [8.3, 23.6, -97.7, 9], [-8.3, 23.6, -97.7, 9]] },
  canyon: { name: 'MOONS', title: 'PHOBOS AND DEIMOS ANSWER', tint: 0xffc27a, tops: [[-26, 25.1, -65, 9], [17.3, 29.6, -67.8, 8]] },
  // the Moon (moon.js): Earth in its sky
  farside: { name: 'EARTHLIGHT', title: 'EARTH ANSWERS', tint: 0x8fd0ff, tops: [[-29.6, 26.2, -63.4, 12]] },
  // Saturn (saturn.js): the Hexagon's storm wall to the north, Saturn's face over Titan, the Council's lights over
  // its benches (Saturn itself lies below the Ring-Court)
  hexstorm: { name: 'THE STORM', title: 'THE HEXAGON STORM ANSWERS', tint: 0xfff0c0, tops: [[-20, 30, -68, 9], [0, 32, -72, 10], [20, 30, -68, 9]] },
  titan: { name: 'SATURN', title: 'SATURN ANSWERS', tint: 0xffcf8a, tops: [[23, 24, -66.1, 12]] },
  ringcourt: { name: 'THE COUNCIL', title: 'THE COUNCIL ANSWERS', tint: 0xdfe6f0, tops: [[-41.4, 22, -41.4, 8], [-12, 24, -56, 8], [14, 22, -54, 8]] },
  // Orion (orion.js): the Belt's three blue suns
  docks: { name: 'THE BELT', title: "ORION'S BELT ANSWERS", tint: 0x9ab8ff, tops: [[-10, 18.4, -69.3, 10], [4.1, 18.9, -69.9, 12], [17.7, 18.7, -67.7, 10]] },
  // the Pleiades (pleiades.js): the Seven Sisters' brightest three; at the False Court, the false light breaking
  glassshore: { name: 'THE SISTERS', title: 'THE SEVEN SISTERS ANSWER', tint: 0xbfd6ff, tops: [[-13.7, 24, -68.6, 9], [-7.8, 26.3, -69.6, 9], [-5.6, 20.5, -69.8, 8]] },
  mirrorspires: { name: 'THE SISTERS', title: 'THE SEVEN SISTERS ANSWER', tint: 0xbfd6ff, tops: [[16.2, 24.3, -68.1, 9], [20.8, 25.4, -66.8, 9], [22.4, 20.6, -66.3, 8]] },
  falsecourt: { name: 'FALSE LIGHT', title: 'THE FALSE LIGHT BREAKS', tint: 0xdfe8ff, tops: [[0, 27.3, -70, 10], [-6.3, 24.7, -70, 8], [6.3, 24.7, -70, 8]] },
  // Sirius (sirius.js): the drained little star still gives its light; at its own stage, Sirius A
  stillreef: { name: 'SIRIUS B', title: 'SIRIUS B ANSWERS', tint: 0xbfe4ff, tops: [[17.7, 27.4, -67.8, 12]] },
  drowneddocks: { name: 'SIRIUS B', title: 'SIRIUS B ANSWERS', tint: 0xbfe4ff, tops: [[-13.1, 26.2, -68.8, 12]] },
  siriusb: { name: 'SIRIUS A', title: 'SIRIUS A ANSWERS', tint: 0xeaf6ff, tops: [[23, 27.3, -66.1, 14]] },
  // Draco (draco.js): the Frost Gate's twin towers, the frozen spires, the frost crown over the Cold Throne
  frostgate: { name: 'THE GATE', title: 'THE FROST GATE ANSWERS', tint: 0x7affd8, tops: [[-12, 29, -52, 8], [12, 29, -52, 8]] },
  scalespire: { name: 'SPIRES', title: 'THE SPIRES ANSWER', tint: 0x7affd8, tops: [[0, 39, -78, 10], [-13.7, 32, -87.7, 9], [25.2, 32, -64.2, 9]] },
  coldthrone: { name: 'FROST CROWN', title: 'THE FROST CROWN ANSWERS', tint: 0xd8f0ff, tops: [[0, 19.5, -50, 8], [-3.5, 16.9, -50, 6], [3.5, 16.9, -50, 6]] },
  // Lyra (lyra.js): the far strings (on each, two thirds up), the Elder Arches' lintels, the Harp of Vega
  vegashore: { name: 'STRINGS', title: 'THE STRINGS ANSWER', tint: 0xffd8a0, tops: [[-15, 42, -78, 8], [0, 42, -78, 8], [15, 42, -78, 8]] },
  elderarches: { name: 'ARCHES', title: 'THE ELDER ARCHES ANSWER', tint: 0xffd8a0, tops: [[-12, 23, -50, 8], [0, 23, -50, 9], [12, 23, -50, 8]] },
  harpofvega: { name: 'THE HARP', title: 'THE HARP OF VEGA ANSWERS', tint: 0xffd8a0, tops: [[-21.5, 43, -52, 9], [0, 40.5, -52, 8], [19.7, 33.9, -52, 7]] },
  // Arcturus (arcturus.js): the mending domes (not the fevered ones), the great heart
  mendsteps: { name: 'DOMES', title: 'THE HEALING DOMES ANSWER', tint: 0x8affd8, tops: [[-14, 29.6, -60, 9], [28, 29.6, -60, 9], [0, 17.6, -60, 7]] },
  feverwards: { name: 'DOMES', title: 'THE HEALING DOMES ANSWER', tint: 0x8affd8, tops: [[0, 29.6, -72, 9], [21, 17.6, -72, 7], [-42, 17.6, -72, 7]] },
  healheart: { name: 'THE HEART', title: 'THE HEART ANSWERS', tint: 0x8affd8, tops: [[0, 38, -78, 14]] },
  // Antares (antares.js): its flares (on the line to the star, higher), the fire falls' cliffs, the star's own face
  emberfields: { name: 'FLARES', title: 'ANTARES ANSWERS', tint: 0xffb04a, tops: [[-20, 34, -66, 9], [-6, 38, -70, 10], [8, 32, -66, 9]] },
  broodfurnace: { name: 'FIRE FALLS', title: 'THE FIRE FALLS ANSWER', tint: 0xff6a1a, tops: [[0, 34, -60, 10], [-43.8, 34, -34.9, 9], [50, 34, -39.9, 9]] },
  heartofantares: { name: 'ANTARES', title: 'ANTARES ANSWERS', tint: 0xffb04a, tops: [[-12, 22, -70, 10], [0, 26, -70, 12], [12, 22, -70, 10]] },
  // Nibiru (nibiru.js): the Ember moon's upper face, the rift turned on the swarm, the Wanderer's crown
  redwastes: { name: 'EMBER MOON', title: 'THE EMBER MOON ANSWERS', tint: 0xff8c6a, tops: [[-23.1, 22, -66.1, 12]] },
  riftgate: { name: 'THE RIFT', title: 'THE RIFT TURNS ON THEM', tint: 0xff5a3a, tops: [[10.9, 22.7, -69.1, 12]] },
  throne: { name: 'THE CROWN', title: 'THE CROWN ANSWERS', tint: 0xff7a3a, tops: [[0, 19, -62.4, 8], [-1.8, 19, -62.4, 6], [1.8, 19, -62.4, 6]] }
};

// the pace (a stage's own in its def.strike): the gem light for the first strike, each next one needing grow times
// more up to max; start: part full at the start, so the first comes early
const PACE = { start: 0.3, need: 30, grow: 1.3, max: 110 };

// a strike for this battle, or none: only where the map has a landmark, and only in the story's own battles (no
// strike in a race or a room, a challenge, the Lab, the daily, endless, vault, rush or event stages, a world's first
// look, or the star, memory, panic and plasma stages, which have their own rules)
export function make(m) {
  const th = m.theme, S = th && STRIKES[th.decor];
  const tops = m.arena && m.arena.tops && m.arena.tops.length ? m.arena.tops : S && S.tops;
  if (!S || !tops || !tops.length) return null;
  const o = m.opts || {};
  if (m.def.mode || o.room || o.challenge || o.lab || o.preview) return null;
  if (/^(memory|panic|plasma|astral|moon)_|^astral$/.test(m.def.theme || '')) return null;
  return new WorldStrike(m, S, tops, { ...PACE, ...(m.def.strike || {}) });
}

export class WorldStrike {
  constructor(m, S, tops, P) {
    this.m = m;
    this.S = S;
    this.need = P.need;
    this.grow = P.grow;
    this.maxNeed = P.max;
    this.rad = P.radius || 3.8; // (each beam's blast)
    this.foe = P.foe ?? 1; // (a share of a plain foe's health: 1 burns it away)
    this.elite = P.elite ?? 0.35; // (and of an elite's)
    this.c = P.start || 0; // 0..1
    this.state = 0; // 0 charging, 4 the lure circle open, 1 waking, 2 firing, 3 settling
    this.cool = 0; // (a rest after a strike, before the light gathers again)
    this.k = 0;
    this.n = 0; // strikes so far this battle
    this.lift = 0; // (read by Mission.updateCamera: 0 the battle view, 1 lifted to the landmark)
    this.lure = !!S.lure;
    // the tops, the tallest first ([x, y, z, size]: the size sets the halo)
    // (at most eight; a moving one follows its object, o, at off from it)
    this.tops = tops
      .map(([x, y, z, s, o, off]) => ({ p: new THREE.Vector3(x, y, z), s: s || 10, o: o || null, off: off ? new THREE.Vector3(...off) : null }))
      .sort((a, b) => b.p.y - a.p.y)
      .slice(0, 8);
    const tint = S.tint ?? 0xffd27a, core = S.core ?? WHITE;
    this.tint = tint;
    this.core = core;
    this.g = new THREE.Group();
    // the beams: a white core and a wide glow, pooled, shown for a strike
    const tube = (rt, rb) => new THREE.CylinderGeometry(rt, rb, 1, 10, 1, true).translate(0, 0.5, 0);
    this.coreMat = new THREE.MeshBasicMaterial({ color: glow(core, 2.6), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
    this.glowMat = new THREE.MeshBasicMaterial({ color: glow(tint, 1.6), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
    const coreGeo = tube(0.1, 0.32), glowGeo = tube(0.45, 1.25);
    this.beams = [];
    for (let i = 0; i < BEAMS; i++) {
      const b = new THREE.Group();
      b.add(new THREE.Mesh(glowGeo, this.glowMat.clone()), new THREE.Mesh(coreGeo, this.coreMat.clone()));
      for (const o of b.children) o.frustumCulled = false;
      b.visible = false;
      b.life = 0;
      this.g.add(b);
      this.beams.push(b);
    }
    // the tips waking: a soft glow over each one (a camera-facing card, like the braziers' pools of light)
    this.haloMat = new THREE.MeshBasicMaterial({ map: softDot(), color: glow(tint, 2.2), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
    const halo = new THREE.PlaneGeometry(1, 1);
    this.halos = this.tops.map((t) => {
      const h = new THREE.Mesh(halo, this.haloMat);
      h.position.copy(t.p);
      this.g.add(h);
      return h;
    });
    if (this.lure) this.buildLure();
    m.scene.add(this.g);
    this.buildDom();
  }

  // ---------------------------------------------------------------- the lure circle
  // flat on the ground: a soft disc, its edge, and a ring closing in from outside it (the time left)
  buildLure() {
    const L = (this.ring = new THREE.Group());
    const mk = (geo, color, op) => {
      const o = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false }));
      o.rotation.x = -Math.PI / 2;
      o.frustumCulled = false;
      L.add(o);
      return o;
    };
    // (soft: plain colours, no glow past white, so the bloom does not wash it out)
    this.disc = mk(new THREE.CircleGeometry(1, 40), new THREE.Color(this.tint).multiplyScalar(0.45), 0);
    this.edge = mk(new THREE.RingGeometry(0.965, 1, 64), new THREE.Color(this.tint), 0);
    this.closer = mk(new THREE.RingGeometry(0.975, 1, 64), new THREE.Color(this.tint).lerp(new THREE.Color(0xffffff), 0.35), 0);
    L.position.y = 0.07;
    L.scale.setScalar(LURE_R);
    L.visible = false;
    this.g.add(L);
  }

  // where the circle opens: a few steps ahead of the hero (up the screen, towards the landmark, but below the HUD),
  // clear of anything solid and inside the floor; the hero's own spot when nothing else fits
  lureSpot() {
    const m = this.m, P = m.player, obs = m.obstacles || [], R = 38 - LURE_R - 1;
    for (let i = 0; i < 16; i++) {
      const a = rand(-1.3, 1.3), d = rand(4.8, 6.3), x = P.x + Math.sin(a) * d, z = P.z - Math.cos(a) * d;
      if (Math.hypot(x, z) > R) continue;
      if (obs.some((o) => Math.hypot(o.x - x, o.z - z) < o.r + 1.2)) continue;
      return [x, z];
    }
    return [P.x, P.z];
  }

  openLure() {
    const m = this.m, [x, z] = this.lureSpot();
    this.state = 4;
    this.k = 0;
    this.lureT = this.n === 0 ? LURE_T1 : LURE_T;
    this.at = [x, z];
    this.ring.position.x = x;
    this.ring.position.z = z;
    this.ring.visible = true;
    m.rings.spawn(x, z, LURE_R, this.tint, 0.6);
    m.app.sfx.play('rise');
    const T = m.app.save.tipsDone || (m.app.save.tipsDone = {});
    if (!T.lure) {
      T.lure = 1;
      m.app.ui.banner(this.S.full || 'THE LIGHT IS READY', 'Lead the swarm into the circle · the light falls when it closes', 3.4);
    }
  }

  updateLure(dt) {
    if (!this.ring || !this.ring.visible) return;
    const u = this.state === 4 ? Math.min(1, this.k / this.lureT) : 1;
    const out = this.state === 4 ? 0 : Math.min(1, this.k / 0.4);
    const beat = 0.5 + 0.5 * Math.sin(this.m.t * (6 + 8 * u));
    this.disc.material.opacity = (0.06 + 0.05 * beat + 0.1 * u) * (1 - out);
    this.edge.material.opacity = (0.4 + 0.25 * beat) * (1 - out);
    // (the closing ring: from twice the circle's size down to its edge)
    this.closer.scale.setScalar(2 - u);
    this.closer.material.opacity = (0.25 + 0.4 * u) * (1 - out);
    if (out >= 1 && this.state !== 4) this.ring.visible = false;
  }

  // ---------------------------------------------------------------- the meter
  buildDom() {
    // (in the HUD's own column under the objective line, so it moves with the rest and overlaps nothing)
    const top = document.querySelector('#hud .hud-top');
    if (!top) return;
    const bar = document.createElement('div');
    bar.className = 'giza-charge';
    bar.innerHTML = '<small></small><i><b></b></i>';
    top.insertBefore(bar, top.querySelector(':scope > .kit'));
    this.bar = bar;
    this.fill = bar.querySelector('b');
    this.lab = bar.querySelector('small');
    this.lab.textContent = this.S.name;
    this.bar.style.setProperty('--tint', '#' + new THREE.Color(this.tint).getHexString());
    this.shown = -1;
    this.mode = '';
  }
  paint() {
    if (!this.bar) return;
    const on = this.m.phase === 'play' && !this.m.done;
    this.bar.classList.toggle('off', !on);
    const v = this.state === 4 ? Math.round(100 * (1 - this.k / this.lureT)) : this.state ? 100 : Math.round(this.c * 100);
    if (v !== this.shown) {
      this.shown = v;
      this.fill.style.width = v + '%';
    }
    const mode = this.state === 4 ? 'lure' : this.state === 1 || this.state === 2 ? 'full' : '';
    if (mode !== this.mode) {
      this.mode = mode;
      this.bar.classList.toggle('full', mode !== '');
      this.lab.textContent = mode === 'lure' ? 'LEAD THEM IN' : this.S.name + (mode ? ' · STRIKE' : '');
    }
  }

  // every gem's light (its plain value, before the hero's own xp bonus, so a strike comes at the same pace for all)
  charge(v) {
    if (this.state || this.cool > 0 || this.m.phase !== 'play') return;
    this.c = Math.min(1, this.c + v / this.need);
  }

  update(dt) {
    const m = this.m;
    this.k += dt;
    if (this.cool > 0) this.cool -= dt;
    // the tips glow with the charge, and blaze when they wake
    const hot = this.state === 1 || this.state === 2 ? 1 : this.state === 4 ? 0.5 : this.state === 3 ? Math.max(0, 1 - this.k / 0.6) : 0;
    this.haloMat.opacity = Math.min(0.9, 0.12 + this.c * 0.4 + hot * 0.4 + (hot ? Math.sin(this.k * 18) * 0.08 : 0));
    const cam = m.camera;
    this.halos.forEach((h, i) => {
      const t = this.tops[i];
      if (t.o) h.position.copy(t.p.copy(t.o.position).add(t.off));
      h.quaternion.copy(cam.quaternion);
      h.scale.setScalar(this.tops[i].s * (0.16 + this.c * 0.12 + hot * 0.26));
    });
    this.updateBeams(dt);
    if (this.lure) this.updateLure(dt);
    const alive = m.phase === 'play' && !m.done && !m.player.dead;
    if (this.state === 0) {
      if (this.c >= 1 && alive) this.lure ? this.openLure() : this.wake();
    } else if (this.state === 4) {
      if (!alive) this.reset();
      else if (this.k >= this.lureT) this.wake();
    } else if (this.state === 1) {
      // (the first strike of a battle waits for the view to reach the landmark)
      if (this.liftOn) this.lift = easeIO(Math.min(1, this.k / LIFT_IN));
      if (this.k >= (this.liftOn ? LIFT_IN : WAKE)) this.fire();
    } else if (this.state === 2) {
      // the beams, a moment apart
      while (this.next < BEAMS && this.k >= this.next * STAGGER) this.beam(this.next++);
      if (this.k >= BEAMS * STAGGER + (this.liftOn ? HOLD : 0.3)) {
        this.state = 3;
        this.k = 0;
        if (this.lure) this.caughtNote();
      }
    } else if (this.state === 3) {
      if (this.liftOn) this.lift = 1 - easeIO(Math.min(1, this.k / LIFT_OUT));
      if (this.k >= (this.liftOn ? LIFT_OUT : 0.6)) this.reset();
    }
    this.paint();
  }

  // back to charging (after a strike, or a circle the hero did not live to close); a full circle starts the next
  // charge part full
  reset() {
    this.state = 0;
    this.k = 0;
    this.lift = 0;
    this.liftOn = false;
    this.c = this.lure ? Math.min(0.5, (this.caught || 0) / 40) : 0;
    this.caught = 0;
    this.need = Math.min(this.maxNeed, this.need * this.grow);
    // (a rest before the light gathers again: the strike's own gems, picked up at once, filled the next circle
    // a second after the last; measured Dec 2026)
    this.cool = this.lure ? 8 : 4;
    if (this.ring) this.ring.visible = false;
  }

  wake() {
    const m = this.m;
    this.state = 1;
    this.k = 0;
    this.liftOn = this.n === 0 && !m.app.save.noShake; // (the first strike of each battle; not with shake turned off)
    m.app.sfx.play('rise');
    const T = m.app.save.tipsDone || (m.app.save.tipsDone = {});
    if (this.lure) return; // (the circle had its own words)
    if (!T.strike) {
      T.strike = 1;
      m.app.ui.banner(this.S.title, 'The light you gather wakes the world · then it strikes the swarm', 3.2);
    } else if (this.n === 0) m.app.ui.banner(this.S.title, 'Strike!', 1.2);
  }

  fire() {
    this.state = 2;
    this.k = 0;
    this.next = 0;
    this.n++;
    this.hit = [];
    this.caught = 0;
    this.m.shake = Math.max(this.m.shake || 0, 0.25);
    // the tops that fire: those up the screen (beyond the hero, so the beams come down in sight), the tallest first
    // (a moving one only while it is over the battle)
    const P = this.m.player, ahead = this.tops.filter((t) => t.p.z < P.z - 6 && (!t.o || Math.abs(t.p.x - P.x) < 55));
    this.from = (ahead.length ? ahead : this.tops).slice(0, 3);
  }

  // where a beam lands: in the lure's circle (its middle, then round it), or else the foe with the most others round
  // it, near the hero, not on a spot already struck
  target(i) {
    const m = this.m, P = m.player;
    if (this.lure && this.at) {
      if (i === 0) return this.at;
      const a = (i / (BEAMS - 1)) * TAU + rand(-0.3, 0.3), r = LURE_R * 0.55;
      return [this.at[0] + Math.cos(a) * r, this.at[1] + Math.sin(a) * r];
    }
    const near = m.query(P.x, P.z, 12);
    let best = null, bestN = -1;
    for (let j = 0; j < near.length; j += Math.max(1, Math.floor(near.length / 40))) {
      const e = near[j];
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
    const m = this.m, [tx, tz] = this.target(i), from = this.from[i % this.from.length].p;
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
      this.caught++;
      if (e.hp <= 0) m.kill(e, true);
    }
    m.rings.spawn(tx, tz, this.rad, this.tint, 0.5);
    m.rings.spawn(tx, tz, this.rad * 0.5, this.core, 0.3);
    m.particles.burst(tx, 0.6, tz, this.tint, 22, 7, 0.16, 0.6, 3);
    m.particles.burst(tx, 0.4, tz, this.core, 10, 4, 0.12, 0.4, 2);
    m.shake = Math.max(m.shake || 0, 0.3);
    m.app.sfx.play(i % 2 ? 'boom' : 'slam');
  }

  // how many the circle caught (the more, the fuller the landmark starts again)
  caughtNote() {
    const n = this.caught || 0;
    if (n < 3) return;
    this.m.app.ui.banner(n + ' CAUGHT', n >= 12 ? 'The next strike comes sooner' : 'Lead more of them in', 1.4);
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
    const done = new Set();
    this.g.traverse((o) => {
      if (o.geometry && !done.has(o.geometry)) {
        done.add(o.geometry);
        o.geometry.dispose();
      }
      if (o.material && o.material !== this.haloMat) o.material.dispose();
    });
    this.coreMat.dispose();
    this.glowMat.dispose();
    this.haloMat.dispose();
    if (this.bar) this.bar.remove();
  }
}
