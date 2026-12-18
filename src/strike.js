// The world fights with you (Dec 2026). Every gem the hero gathers sends its light into the world's landmark (the
// meter under the timer fills); when it is full the landmark's tips wake and fire five beams down on the swarm.
// The first time in a battle the view lifts for a moment so the player sees where the light comes from; after that
// the beams come in from the edge of the screen. (The worlds were only a backdrop the battle camera never showed.)
//
// Each map's decor records its landmark's tops as it is built (util.markTop, kept in arena.tops); STRIKES below gives
// each map's landmark its name and colours. A map can give its landmark a move of its own, something the player does
// (each with a time limit, so a player who ignores it still gets the plain strike, and the landmark never goes
// quiet):
// - lure (Giza): a gold circle opens on the ground near the hero, and the beams fall into it when its ring has
//   closed. The player leads the swarm in; the more it catches, the sooner the next one.
// - ice (the glacier): a patch of thin ice cracks open; foes on it slow almost to a stop and their weight spreads the
//   cracks; when it breaks (full weight, or its time) the light falls into it.
// - hold (the Ring-Court): a ring opens; standing in it fills it, and when it is full eight beams fall round it, on
//   the swarm pressing in. Not filled in time: the plain strike.
// - gaze (the Face): the eyes open and mark a stripe across the arena round the hero, and every foe in it is held
//   there, slowed almost to a stop; then their gaze, a burning band, sweeps down it from the Face's side.
//   Everything in its path burns, the hero too (a light burn, so the hero steps out of the path and watches the
//   swarm burn; without the hold the swarm followed the hero out and few burned). (It was first a burning spot that followed the hero,
//   not the sweep the user chose, Dec 2026.)
// On a stage where the hero defends a beacon, the ice and the ring open round the beacon. The other worlds' moves
// (the Moon's orbit, Orion's arrow, Antares' flares and the rest) are classes in moves.js, run through openMv/stepMv.
// Built from primitives with plain additive basic materials, the kinds the braziers' pools already use, so a strike
// builds no new shader in the middle of a fight; the beams and the rings are never culled, so the battle's warm-up
// draws them once while it loads.
import * as THREE from 'three';
import { glow, rand, TAU, softDot } from './util.js';
import { KINDS } from './moves.js';

const WHITE = 0xfff2d6;
const WAKE = 0.75, LIFT_IN = 0.7, HOLD = 1.0, LIFT_OUT = 0.7, STAGGER = 0.11, BEAM_LIFE = 0.55;
const BEAMS = 5, POOL = 8, PLAIN_MV = 3;
// (a move left undone: three small beams that hurt more than they burn; at full strength they killed about as many
// as the move done well, so nobody needed to do it; Dec 2026)
// (40%: with the hero's own weapons hurting the swarm first, 55% still burned most of what it touched)
const FAINT = { rad: 2.8, foe: 0.4, elite: 0.1, shake: 0.15 };
const LURE_T = 6, LURE_T1 = 7.5, LURE_R = 4.3; // (the circle's time to close, the first of a battle longer; its size)
const ICE_R = 4.6, ICE_W = 22, ICE_T = 9, ICE_T1 = 10.5, ICE_MIN = 1.5; // (size; foe-seconds to break it; its time)
const HOLD_R = 3.4, HOLD_T = 3, HOLD_MAX = 12, HOLD_MAX1 = 15, HOLD_BEAMS = 8; // (size; seconds in it; its time)
// round a beacon the ring is wider, so it shows past the beacon's base (the Council's steps reach 3 m, Earth's
// plinth 2.7 m); the ice's cracks start at the base's edge
const AT_BEACON = { ice: 5.2, hold: 4.2 }, BASE_R = 2.8;
// (the gaze: the marked stripe's depth and the band's; the marking's time, the first of a battle longer; the sweep's
// time; the burn a second, a share of a foe's health; the hero's burn, each hit)
const GAZE_D = 12, GAZE_W = 3.4, GAZE_AIM = 1.6, GAZE_AIM1 = 2.4, GAZE_SWEEP = 2.6, GAZE_DPS = 4, GAZE_ELITE = 0.4, GAZE_HURT = 9;
const easeIO = (x) => x * x * (3 - 2 * x);

// each move's words: the banner the first time a player meets it (once a save), and the meter's label while it is on
const MOVES = {
  lure: { r: LURE_R, sub: 'Lead the swarm into the circle · the light falls when it closes', label: 'LEAD THEM IN', word: 'CAUGHT' },
  ice: { r: ICE_R, title: 'THE ICE IS THIN', sub: 'Lead the swarm onto the ice · it breaks under them', label: 'LEAD THEM ON', word: 'CAUGHT' },
  hold: { r: HOLD_R, title: 'THE COUNCIL CALLS', sub: 'Stand in the ring until it fills · the light falls round you', label: 'HOLD THE RING', word: 'CAUGHT' },
  gaze: { r: 0, title: 'THE FACE IS WATCHING', sub: 'Step out of the marked path · its gaze burns the swarm', label: 'STEP OUT OF ITS PATH', word: 'BURNED' }
};

// each map's landmark (by the theme's decor): name, on the meter; title, the banner the first time a battle's
// landmark fires; full, the lure's banner; its light's colour (core: the beam's white heart, white unless given;
// tint: the wide glow, the tips' halos, the meter); move, its own move (above); ring, its ring's own colour where
// the floor is pale
export const STRIKES = {
  giza: { name: 'PYRAMIDS', title: 'THE PYRAMIDS ANSWER', full: 'THE PYRAMIDS ARE FULL', tint: 0xffd27a, move: 'lure' },
  // ---- the maps whose decor records its own tops (placed at random, or moving): the glacier's tallest spikes by the
  // north wall, the temple columns' capitals, Venus' Sentinel spires, Maldek's ghost fleet (each ship's prow)
  ice: { name: 'GLACIER', title: 'THE GLACIER ANSWERS', tint: 0x8ff0ff, move: 'ice' },
  atlantis: { name: 'TEMPLE', title: 'THE TEMPLE ANSWERS', tint: 0x5fffd8 },
  cloudcity: { name: 'SENTINELS', title: 'THE SENTINELS ANSWER', tint: 0xff8fa0, move: 'tether' },
  shardbelt: { name: 'GHOST FLEET', title: 'THE GHOST FLEET ANSWERS', tint: 0xc8b8ff, move: 'shards' },
  // ---- the maps whose landmark stands still: its tops written here ([x, y, z, size] in the arena's own space,
  // R 38; from each map's decor, Dec 2026). A top must stand at least a quarter as high as it is far, or its beams
  // run flat across the screen (Giza's two side pyramids). Where the map's light is a sky body (a star, a moon, the
  // rift) the tops sit 70 out along the line to it, on its face as the battle sees it.
  // Mars (mars.js): the Face's eyes (it lies on the plain north of the arena: its gaze comes in low, up the screen),
  // the near rim of Olympus' caldera, Phobos and Deimos over the canyon
  cydonia: { name: 'THE FACE', title: 'THE FACE OPENS ITS EYES', tint: 0xa6ff7a, move: 'gaze', tops: [[0.6, 3.6, -56.5, 4], [6.7, 3.6, -57.3, 4]] },
  olympus: { name: 'OLYMPUS', title: 'OLYMPUS ANSWERS', tint: 0xff8a3a, tops: [[0, 23.6, -95.5, 10], [8.3, 23.6, -97.7, 9], [-8.3, 23.6, -97.7, 9]] },
  canyon: { name: 'MOONS', title: 'PHOBOS AND DEIMOS ANSWER', tint: 0xffc27a, tops: [[-26, 25.1, -65, 9], [17.3, 29.6, -67.8, 8]] },
  // the Moon (moon.js): Earth in its sky
  farside: { name: 'EARTHLIGHT', title: 'EARTH ANSWERS', tint: 0x8fd0ff, move: 'orbit', tops: [[-29.6, 26.2, -63.4, 12]] },
  // Saturn (saturn.js): the Hexagon's storm wall to the north, Saturn's face over Titan, the Council's lights over
  // its benches (Saturn itself lies below the Ring-Court)
  hexstorm: { name: 'THE STORM', title: 'THE HEXAGON STORM ANSWERS', tint: 0xfff0c0, tops: [[-20, 30, -68, 9], [0, 32, -72, 10], [20, 30, -68, 9]] },
  titan: { name: 'SATURN', title: 'SATURN ANSWERS', tint: 0xffcf8a, tops: [[23, 24, -66.1, 12]] },
  ringcourt: { name: 'THE COUNCIL', title: 'THE COUNCIL ANSWERS', tint: 0xdfe6f0, ring: 0x5b3fd9, move: 'hold', tops: [[-41.4, 22, -41.4, 8], [-12, 24, -56, 8], [14, 22, -54, 8]] },
  // Orion (orion.js): the Belt's three blue suns
  docks: { name: 'THE BELT', title: "ORION'S BELT ANSWERS", tint: 0x9ab8ff, move: 'arrow', tops: [[-10, 18.4, -69.3, 10], [4.1, 18.9, -69.9, 12], [17.7, 18.7, -67.7, 10]] },
  // the Pleiades (pleiades.js): the Seven Sisters' brightest three; at the False Court, the false light breaking
  glassshore: { name: 'THE SISTERS', title: 'THE SEVEN SISTERS ANSWER', tint: 0xbfd6ff, move: 'truelight', tops: [[-13.7, 24, -68.6, 9], [-7.8, 26.3, -69.6, 9], [-5.6, 20.5, -69.8, 8]] },
  mirrorspires: { name: 'THE SISTERS', title: 'THE SEVEN SISTERS ANSWER', tint: 0xbfd6ff, tops: [[16.2, 24.3, -68.1, 9], [20.8, 25.4, -66.8, 9], [22.4, 20.6, -66.3, 8]] },
  falsecourt: { name: 'FALSE LIGHT', title: 'THE FALSE LIGHT BREAKS', tint: 0xdfe8ff, tops: [[0, 27.3, -70, 10], [-6.3, 24.7, -70, 8], [6.3, 24.7, -70, 8]] },
  // Sirius (sirius.js): the drained little star still gives its light; at its own stage, Sirius A
  stillreef: { name: 'SIRIUS B', title: 'SIRIUS B ANSWERS', tint: 0xbfe4ff, move: 'tide', tops: [[17.7, 27.4, -67.8, 12]] },
  drowneddocks: { name: 'SIRIUS B', title: 'SIRIUS B ANSWERS', tint: 0xbfe4ff, tops: [[-13.1, 26.2, -68.8, 12]] },
  siriusb: { name: 'SIRIUS A', title: 'SIRIUS A ANSWERS', tint: 0xeaf6ff, tops: [[23, 27.3, -66.1, 14]] },
  // Draco (draco.js): the Frost Gate's twin towers, the frozen spires, the frost crown over the Cold Throne
  frostgate: { name: 'THE GATE', title: 'THE FROST GATE ANSWERS', tint: 0x7affd8, move: 'shatter', tops: [[-12, 29, -52, 8], [12, 29, -52, 8]] },
  scalespire: { name: 'SPIRES', title: 'THE SPIRES ANSWER', tint: 0x7affd8, tops: [[0, 39, -78, 10], [-13.7, 32, -87.7, 9], [25.2, 32, -64.2, 9]] },
  coldthrone: { name: 'FROST CROWN', title: 'THE FROST CROWN ANSWERS', tint: 0xd8f0ff, tops: [[0, 19.5, -50, 8], [-3.5, 16.9, -50, 6], [3.5, 16.9, -50, 6]] },
  // Lyra (lyra.js): the far strings (on each, two thirds up), the Elder Arches' lintels, the Harp of Vega
  vegashore: { name: 'STRINGS', title: 'THE STRINGS ANSWER', tint: 0xffd8a0, ring: 0xb0560c, move: 'strings', tops: [[-15, 42, -78, 8], [0, 42, -78, 8], [15, 42, -78, 8]] },
  elderarches: { name: 'ARCHES', title: 'THE ELDER ARCHES ANSWER', tint: 0xffd8a0, tops: [[-12, 23, -50, 8], [0, 23, -50, 9], [12, 23, -50, 8]] },
  harpofvega: { name: 'THE HARP', title: 'THE HARP OF VEGA ANSWERS', tint: 0xffd8a0, tops: [[-21.5, 43, -52, 9], [0, 40.5, -52, 8], [19.7, 33.9, -52, 7]] },
  // Arcturus (arcturus.js): the mending domes (not the fevered ones), the great heart
  mendsteps: { name: 'DOMES', title: 'THE HEALING DOMES ANSWER', tint: 0x8affd8, move: 'stillness', tops: [[-14, 29.6, -60, 9], [28, 29.6, -60, 9], [0, 17.6, -60, 7]] },
  feverwards: { name: 'DOMES', title: 'THE HEALING DOMES ANSWER', tint: 0x8affd8, tops: [[0, 29.6, -72, 9], [21, 17.6, -72, 7], [-42, 17.6, -72, 7]] },
  healheart: { name: 'THE HEART', title: 'THE HEART ANSWERS', tint: 0x8affd8, tops: [[0, 38, -78, 14]] },
  // Antares (antares.js): its flares (on the line to the star, higher), the fire falls' cliffs, the star's own face
  emberfields: { name: 'FLARES', title: 'ANTARES ANSWERS', tint: 0xffb04a, move: 'embers', tops: [[-20, 34, -66, 9], [-6, 38, -70, 10], [8, 32, -66, 9]] },
  broodfurnace: { name: 'FIRE FALLS', title: 'THE FIRE FALLS ANSWER', tint: 0xff6a1a, tops: [[0, 34, -60, 10], [-43.8, 34, -34.9, 9], [50, 34, -39.9, 9]] },
  heartofantares: { name: 'ANTARES', title: 'ANTARES ANSWERS', tint: 0xffb04a, tops: [[-12, 22, -70, 10], [0, 26, -70, 12], [12, 22, -70, 10]] },
  // Nibiru (nibiru.js): the Ember moon's upper face, the rift turned on the swarm, the Wanderer's crown
  redwastes: { name: 'EMBER MOON', title: 'THE EMBER MOON ANSWERS', tint: 0xff8c6a, move: 'embermoon', tops: [[-23.1, 22, -66.1, 12]] },
  riftgate: { name: 'THE RIFT', title: 'THE RIFT TURNS ON THEM', tint: 0xff5a3a, tops: [[10.9, 22.7, -69.1, 12]] },
  throne: { name: 'THE CROWN', title: 'THE CROWN ANSWERS', tint: 0xff7a3a, tops: [[0, 19, -62.4, 8], [-1.8, 19, -62.4, 6], [1.8, 19, -62.4, 6]] }
};

// the pace (a stage's own in its def.strike): the gem light for the first strike, each next one needing grow times
// more up to max; start: part full at the start, so the first comes early (def.strike.move false: the plain strike)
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
    this.state = 0; // 0 charging, 4 the move open, 1 waking, 2 firing, 6 the gaze, 3 settling
    this.cool = 0; // (a rest after a strike, before the light gathers again)
    this.k = 0;
    this.n = 0; // strikes so far this battle
    this.lift = 0; // (read by Mission.updateCamera: 0 the battle view, 1 lifted to the landmark)
    // (a move from moves.js stays off a stage with a twist of the world's own, whose words would cross it: Nibiru's
    // Ember-moon light says fight in it, the falling moon says get out from under it)
    this.move = P.move === false ? null : MOVES[S.move] || (KINDS[S.move] && !m.twist) ? S.move : null;
    this.M = MOVES[this.move] || (KINDS[this.move] && KINDS[this.move].info) || null; // (the move's words)
    this.atBeacon = !!(m.beacon && AT_BEACON[this.move]);
    this.rr = MOVES[this.move] ? (this.atBeacon ? AT_BEACON[this.move] : MOVES[this.move].r) : 0; // (the ring's size)
    this.nb = BEAMS;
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
    for (let i = 0; i < POOL; i++) {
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
    this.hit = [];
    if (KINDS[this.move]) this.mv = new KINDS[this.move](this);
    else if (this.move === 'gaze') this.buildGaze();
    else if (this.move) this.buildRing();
    m.scene.add(this.g);
    this.buildDom();
  }

  // ---------------------------------------------------------------- the move's ring on the ground
  // flat on the ground: a soft disc, its edge, and a second ring (the lure's closing in from outside, the hold's
  // filling out from the middle); the ice adds its cracks
  buildRing() {
    const L = (this.ring = new THREE.Group());
    // (a map whose floor is pale gives its ring a colour of its own, laid on, not added: added light vanished on the
    // Ring-Court's white stone)
    const own = this.S.ring != null, col = own ? this.S.ring : this.tint, blending = own ? THREE.NormalBlending : THREE.AdditiveBlending;
    const mk = (geo, color, op) => {
      const o = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: op, blending, depthWrite: false }));
      o.rotation.x = -Math.PI / 2;
      o.frustumCulled = false;
      L.add(o);
      return o;
    };
    // (soft: plain colours, no glow past white, so the bloom does not wash it out)
    this.disc = mk(new THREE.CircleGeometry(1, 40), new THREE.Color(col).multiplyScalar(own ? 1 : 0.45), 0);
    this.edge = mk(new THREE.RingGeometry(own ? 0.94 : 0.965, 1, 64), new THREE.Color(col), 0);
    this.closer = mk(new THREE.RingGeometry(own ? 0.95 : 0.975, 1, 64), new THREE.Color(col).lerp(new THREE.Color(0xffffff), own ? 0.15 : 0.35), 0);
    if (this.move === 'ice') {
      // the cracks: nine out from the middle, each of three short strips bent a little from the last, thinning as
      // they go, each strip showing at its own share of the weight (once the one before it has run its length); a
      // side crack off each one's middle
      const cr = new THREE.Group();
      cr.rotation.x = -Math.PI / 2;
      cr.position.y = 0.01;
      this.crackMat = new THREE.MeshBasicMaterial({ color: 0xe8fbff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
      const strip = new THREE.PlaneGeometry(1, 0.03).translate(0.5, 0, 0);
      this.cracks = [];
      const add = (x, y, a, len, th, g, w) => {
        const s = new THREE.Mesh(strip, this.crackMat);
        s.frustumCulled = false;
        s.position.set(x, y, 0);
        s.rotation.z = a;
        s.scale.set(0.001, w, 1);
        cr.add(s);
        this.cracks.push({ s, len, th, g });
      };
      const r0 = this.atBeacon ? BASE_R / this.rr : 0;
      for (let i = 0; i < 9; i++) {
        let a = (i / 9) * TAU + rand(-0.25, 0.25), x = Math.cos(a) * r0, y = Math.sin(a) * r0;
        const len = (rand(0.7, 1) * (1 - r0)) / 3, th = (i / 9) * 0.55;
        for (let j = 0; j < 3; j++) {
          const l = len * rand(0.8, 1.2);
          add(x, y, a, l, th + j * 0.12, 0.12, 1.4 - j * 0.35);
          if (j === 1) add(x, y, a + (Math.random() < 0.5 ? -1 : 1) * rand(0.5, 1), rand(0.12, 0.25), th + 0.2, 0.15, 0.7);
          x += Math.cos(a) * l;
          y += Math.sin(a) * l;
          a += rand(-0.55, 0.55);
        }
      }
      L.add(cr);
    }
    L.position.y = 0.07;
    L.scale.setScalar(this.rr);
    L.visible = false;
    this.g.add(L);
  }

  // where the ring opens: round the beacon on a stage that defends one (the ice, the hold); else a few steps ahead of
  // the hero (up the screen, towards the landmark, but below the HUD), clear of anything solid and inside the floor;
  // the hero's own spot when nothing else fits
  spot(r) {
    const m = this.m, P = m.player, B = m.beacon, obs = m.obstacles || [], R = 38 - r - 1;
    if (B && (this.move === 'ice' || this.move === 'hold')) return [B.x, B.z];
    for (let i = 0; i < 16; i++) {
      const a = rand(-1.3, 1.3), d = rand(4.8, 6.3), x = P.x + Math.sin(a) * d, z = P.z - Math.cos(a) * d;
      if (Math.hypot(x, z) > R) continue;
      if (obs.some((o) => Math.hypot(o.x - x, o.z - z) < o.r + 1.2)) continue;
      return [x, z];
    }
    return [P.x, P.z];
  }

  // the lure, the ice and the hold open their ring before the strike (the gaze comes after the landmark wakes)
  openMove() {
    const m = this.m, M = MOVES[this.move], first = this.n === 0;
    const [x, z] = this.spot(this.rr);
    this.state = 4;
    this.k = 0;
    this.p = 0; // (the ice's cracks, the hold's fill: 0..1)
    this.w = 0;
    this.held = false;
    this.moveT = this.move === 'lure' ? (first ? LURE_T1 : LURE_T) : this.move === 'ice' ? (first ? ICE_T1 : ICE_T) : first ? HOLD_MAX1 : HOLD_MAX;
    this.at = [x, z];
    this.ring.position.x = x;
    this.ring.position.z = z;
    this.ring.visible = true;
    m.rings.spawn(x, z, this.rr, this.tint, 0.6);
    m.app.sfx.play('rise');
    const T = m.app.save.tipsDone || (m.app.save.tipsDone = {});
    if (!T[this.move]) {
      T[this.move] = 1;
      m.app.ui.banner(M.title || this.S.full || 'THE LIGHT IS READY', M.sub, 3.4);
    }
  }

  // a move from moves.js opens: the tops that will fire are picked now (some strike while it is open)
  openMv() {
    const m = this.m, M = this.M, first = this.n === 0;
    this.state = 4;
    this.k = 0;
    this.plain = false;
    this.caught = 0;
    this.hit = [];
    this.pickFrom();
    this.mv.open(first);
    m.app.sfx.play('rise');
    const T = m.app.save.tipsDone || (m.app.save.tipsDone = {});
    if (!T[this.move]) {
      T[this.move] = 1;
      m.app.ui.banner(M.title, M.sub, 3.4);
    } else if (first) m.app.ui.banner(M.title, M.short, 1.6);
  }

  // a frame of it: the landmark wakes (its beams where the move says), or the plain strike, or it struck on its own
  stepMv(dt) {
    const r = this.mv.step(dt, this.k);
    if (r === 'wake' || r === 'plain') {
      this.plain = r === 'plain';
      this.wake();
    } else if (r === 'done') {
      // (it struck on its own: it counts as a strike, so the next is not the battle's first)
      this.n++;
      this.state = 3;
      this.k = 0;
      this.caughtNote();
    }
  }

  // a share of a foe's health (plain foes, elites; the fixed never): true if it went
  burnFoe(e, foe, elite) {
    if (e.dead || e.fixed) return false;
    e.hp -= e.maxHp * (e.elite ? elite : foe);
    e.flash = 0.1;
    if (e.hp > 0) return false;
    this.m.kill(e, true);
    return true;
  }

  // a frame of the open move: true once it has done its part (the landmark wakes)
  stepMove(dt) {
    const m = this.m, P = m.player;
    if (this.move === 'lure') return this.k >= this.moveT;
    if (this.move === 'ice') {
      // (every foe on it slows almost to a stop, and its weight spreads the cracks)
      const n = this.freeze();
      this.w += (n * dt) / ICE_W;
      this.p = Math.min(1, Math.max(this.w, this.k / this.moveT));
      return this.p >= 1 && this.k >= ICE_MIN;
    }
    // the hold: the hero inside fills it; full, the light falls round it; out of time, the plain strike
    this.inRing = Math.hypot(P.x - this.at[0], P.z - this.at[1]) < this.rr + 0.3;
    if (this.inRing) this.p = Math.min(1, this.p + dt / HOLD_T);
    if (this.p >= 1) this.held = true;
    return this.held || this.k >= this.moveT;
  }

  // the ice holds every foe on it (kept from one frame to the next, so they stay while the landmark wakes)
  freeze() {
    let n = 0;
    for (const e of this.m.query(this.at[0], this.at[1], this.rr)) {
      if (e.dead || e.fixed) continue;
      if (Math.hypot(e.x - this.at[0], e.z - this.at[1]) > this.rr) continue;
      this.holdFoe(e);
      n++;
    }
    return n;
  }

  // a foe held by a move (the ice, the gaze): wading, nearly still; its own slow is kept and comes back when the
  // move ends (the game keeps the strongest slow a foe was ever given for every later freeze)
  holdFoe(e, slow = 0.8, dur = 0.25) {
    const H = this.heldFoes || (this.heldFoes = new Map());
    const was = H.get(e), s0 = was ? was[0] : e.slow;
    e.frozen = Math.max(e.frozen || 0, dur);
    e.slow = Math.max(e.slow || 0, slow);
    H.set(e, [s0, e.slow]);
  }

  releaseFoes() {
    const H = this.heldFoes;
    if (!H || !H.size) return;
    for (const [e, [s0, set]] of H) if (!e.dead && e.slow === set) e.slow = s0;
    H.clear();
  }

  // ---------------------------------------------------------------- the gaze
  // flat on the ground, across the arena: the marked stripe (a faint fill and its two edges), and the band that
  // sweeps down it (a wide glow and a bright middle)
  buildGaze() {
    const G = (this.gazeG = new THREE.Group()), geo = new THREE.PlaneGeometry(1, 1), tint = new THREE.Color(this.tint);
    const mk = (color, y) => {
      const o = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
      o.rotation.x = -Math.PI / 2;
      o.position.y = y;
      o.frustumCulled = false;
      G.add(o);
      return o;
    };
    // (soft: plain colours, no glow past white, so the bloom does not wash it out)
    this.zone = mk(tint.clone().multiplyScalar(0.5), 0.05);
    this.zoneN = mk(tint, 0.06);
    this.zoneS = mk(tint, 0.06);
    this.band = mk(tint.clone().multiplyScalar(0.85), 0.07);
    this.bandCore = mk(tint.clone().lerp(new THREE.Color(0xffffff), 0.6), 0.08);
    G.visible = false;
    this.g.add(G);
  }

  // a strip across the arena at z, as wide as the floor there
  across(o, z, depth) {
    o.position.z = z;
    o.scale.set(2 * Math.sqrt(Math.max(4, 38 * 38 - z * z)), depth, 1);
  }

  startGaze() {
    const m = this.m, P = m.player, half = GAZE_D / 2;
    this.state = 6;
    this.k = 0;
    this.n++;
    this.caught = 0;
    this.from = this.tops.slice(0, 2);
    this.aimT = this.n === 1 ? GAZE_AIM1 : GAZE_AIM;
    // (the stripe the gaze will sweep: across the arena, the hero in its middle; the sweep comes from the north,
    // the Face's side, down the screen)
    const zc = Math.max(-38 + half + 1, Math.min(38 - half - 1, P.z));
    this.z0 = zc - half;
    this.z1 = zc + half;
    this.bz = this.z0;
    this.across(this.zone, zc, GAZE_D);
    this.across(this.zoneN, this.z0, 0.22);
    this.across(this.zoneS, this.z1, 0.22);
    this.band.visible = this.bandCore.visible = false;
    this.gazeG.visible = true;
    this.burnT = 0;
    m.app.sfx.play('rise');
  }

  stepGaze(dt) {
    const m = this.m, P = m.player, s = (this.k - this.aimT) / GAZE_SWEEP;
    // (the view comes down from the Face while the path is marked)
    if (this.liftOn) {
      this.lift = 1 - easeIO(Math.min(1, this.k / LIFT_OUT));
      if (this.k >= LIFT_OUT) (this.liftOn = false), (this.lift = 0);
    }
    // (the Face's stare holds every foe in the stripe, so the hero can leave them in its path)
    for (const e of m.enemies) {
      if (e.dead || e.fixed || e.z < this.z0 || e.z > this.z1) continue;
      this.holdFoe(e);
    }
    if (s < 0) return false;
    if (!this.band.visible) {
      this.band.visible = this.bandCore.visible = true;
      m.shake = Math.max(m.shake || 0, 0.25);
      m.app.sfx.play('slam');
    }
    const bz = (this.bz = this.z0 + (this.z1 - this.z0) * Math.min(1, s)), hw = GAZE_W / 2;
    this.across(this.band, bz, GAZE_W);
    this.across(this.bandCore, bz, GAZE_W * 0.22);
    // the burn: plain foes go in a moment, elites slowly, the fixed and the bosses never
    for (const e of m.enemies) {
      if (e.dead || e.fixed || Math.abs(e.z - bz) > hw) continue;
      e.hp -= e.maxHp * (e.elite ? GAZE_ELITE : GAZE_DPS) * dt;
      e.flash = 0.06;
      if (e.hp <= 0) {
        this.caught++;
        m.kill(e, true);
      }
    }
    // the hero in its path: a light burn (the hit's own rest stops it burning every frame), without the hit's shake
    // (a shake each 0.45 s while the hero stood in the band jittered the view, felt as lag, Dec 2026)
    if (Math.abs(P.z - bz) < hw - 0.2) {
      const sh = m.shake;
      m.damagePlayer(GAZE_HURT * ((m.diff && m.diff.dmg) || 1), "The Face's gaze");
      m.shake = sh;
    }
    // the two eyes' beams, straight down the screen from each eye onto the band
    for (let i = 0; i < this.from.length; i++) {
      const b = this.beams[i], from = this.from[i].p;
      const to = this._to || (this._to = new THREE.Vector3());
      to.set(Math.max(-30, Math.min(30, from.x)), 0, bz);
      const dv = this._dv || (this._dv = new THREE.Vector3());
      dv.copy(from).sub(to);
      const L = dv.length();
      b.position.copy(to);
      b.quaternion.setFromUnitVectors(this._up || (this._up = new THREE.Vector3(0, 1, 0)), dv.normalize());
      b.scale.set(1, L, 1);
      b.visible = true;
      b.life = BEAM_LIFE;
    }
    // (sparks along the band, more near the hero, where it is seen)
    this.burnT -= dt;
    if (this.burnT <= 0) {
      this.burnT = 0.06;
      const w = Math.sqrt(Math.max(4, 38 * 38 - bz * bz)), x = Math.random() < 0.6 ? P.x + rand(-9, 9) : rand(-w, w);
      m.particles.burst(Math.max(-w, Math.min(w, x)), 0.4, bz + rand(-hw, hw) * 0.6, this.tint, 6, 3, 0.12, 0.4, 2);
    }
    return s >= 1;
  }

  updateGaze() {
    const G = this.gazeG;
    if (!G || !G.visible) return;
    const st = this.state, live = st === 6, t = this.m.t;
    const out = live ? 0 : Math.min(1, this.k / 0.4), on = 1 - out;
    const aiming = live && this.k < this.aimT, u = aiming ? this.k / this.aimT : 1;
    // (the marked edges beat faster as the sweep comes)
    const beat = 0.5 + 0.5 * Math.sin(t * (aiming ? 8 + 14 * u : 6));
    this.zone.material.opacity = (aiming ? 0.08 + 0.07 * beat : 0.05) * on;
    this.zoneN.material.opacity = this.zoneS.material.opacity = (aiming ? 0.45 + 0.45 * beat : 0.3) * on;
    this.band.material.opacity = 0.34 * on;
    this.bandCore.material.opacity = 0.6 * on;
    if (out >= 1) G.visible = false;
  }

  updateRing() {
    const R = this.ring;
    if (!R || !R.visible) return;
    const st = this.state, mv = this.move, t = this.m.t;
    const live = st === 4 || ((mv === 'ice' || (mv === 'hold' && this.held)) && st === 1);
    const out = live ? 0 : Math.min(1, this.k / 0.4), on = 1 - out;
    if (mv === 'lure') {
      const u = st === 4 ? Math.min(1, this.k / this.moveT) : 1;
      const beat = 0.5 + 0.5 * Math.sin(t * (6 + 8 * u));
      this.disc.material.opacity = (0.06 + 0.05 * beat + 0.1 * u) * on;
      this.edge.material.opacity = (0.4 + 0.25 * beat) * on;
      // (the closing ring: from twice the circle's size down to its edge)
      this.closer.scale.setScalar(2 - u);
      this.closer.material.opacity = (0.25 + 0.4 * u) * on;
    } else if (mv === 'ice') {
      const u = st === 4 ? this.p : 1, beat = 0.5 + 0.5 * Math.sin(t * (5 + 10 * u));
      this.disc.material.opacity = (0.13 + 0.1 * u + 0.04 * beat) * on;
      this.edge.material.opacity = (0.45 + 0.2 * beat) * on;
      this.closer.material.opacity = 0;
      for (const c of this.cracks) c.s.scale.x = Math.max(0.001, Math.min(1, (u - c.th) / c.g) * c.len);
      this.crackMat.opacity = (0.45 + 0.4 * u + (st === 1 ? 0.15 * Math.sin(t * 40) : 0)) * on;
    } else {
      const u = st === 4 ? this.p : 1, inside = st === 4 && this.inRing;
      const beat = 0.5 + 0.5 * Math.sin(t * (inside ? 5 : 11));
      this.disc.material.opacity = (0.05 + 0.18 * u + 0.04 * beat) * on;
      this.edge.material.opacity = (inside ? 0.7 : 0.35 + 0.35 * beat) * on;
      // (the filling ring: out from the middle to the edge)
      this.closer.scale.setScalar(Math.max(0.03, u));
      this.closer.material.opacity = (0.4 + 0.4 * u) * on;
    }
    if (out >= 1) R.visible = false;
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
    const st = this.state;
    // (the lure and the gaze count their time down; the ice's cracks and the hold's fill count up)
    const f = st === 4 ? (this.mv ? this.mv.meter() : this.move === 'lure' ? 1 - this.k / this.moveT : this.p) : st === 6 ? 1 - this.k / (this.aimT + GAZE_SWEEP) : st ? 1 : this.c;
    const v = Math.round(100 * Math.max(0, Math.min(1, f)));
    if (v !== this.shown) {
      this.shown = v;
      this.fill.style.width = v + '%';
    }
    const mode = st === 4 || st === 6 ? 'move' : st === 1 || st === 2 ? 'full' : '';
    if (mode !== this.mode) {
      this.mode = mode;
      this.bar.classList.toggle('full', mode !== '');
      this.lab.textContent = mode === 'move' ? this.M.label : this.S.name + (mode ? ' · STRIKE' : '');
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
    // the tips glow with the charge, and blaze when they wake (and while the Face's eyes are open)
    const st = this.state;
    const hot = st === 1 || st === 2 || st === 6 ? 1 : st === 4 ? 0.5 : st === 3 ? Math.max(0, 1 - this.k / 0.6) : 0;
    this.haloMat.opacity = Math.min(0.9, 0.12 + this.c * 0.4 + hot * 0.4 + (hot ? Math.sin(this.k * 18) * 0.08 : 0));
    const cam = m.camera;
    this.halos.forEach((h, i) => {
      const t = this.tops[i];
      if (t.o) h.position.copy(t.p.copy(t.o.position).add(t.off));
      h.quaternion.copy(cam.quaternion);
      h.scale.setScalar(this.tops[i].s * (0.16 + this.c * 0.12 + hot * 0.26));
    });
    this.updateBeams(dt);
    const alive = m.phase === 'play' && !m.done && !m.player.dead;
    if (st === 0) {
      if (this.c >= 1 && alive && (!this.mv || this.mv.ready())) this.mv ? this.openMv() : this.move && this.move !== 'gaze' ? this.openMove() : this.wake();
    } else if (st === 4) {
      if (!alive) this.reset();
      else if (this.mv) this.stepMv(dt);
      else if (this.stepMove(dt)) this.wake();
    } else if (st === 1) {
      if (this.move === 'ice') this.freeze(); // (the ice holds them until the light falls)
      // (the first strike of a battle waits for the view to reach the landmark)
      if (this.liftOn) this.lift = easeIO(Math.min(1, this.k / LIFT_IN));
      if (this.k >= (this.liftOn ? LIFT_IN : WAKE)) this.move === 'gaze' ? this.startGaze() : this.fire();
    } else if (st === 6) {
      if (!alive || this.stepGaze(dt)) {
        this.state = 3;
        this.k = 0;
        this.liftOn = false;
        this.lift = 0;
        this.caughtNote();
      }
    } else if (st === 2) {
      // the beams, a moment apart
      while (this.next < this.nb && this.k >= this.next * STAGGER) this.beam(this.next++);
      if (this.k >= this.nb * STAGGER + (this.liftOn ? HOLD : 0.3)) {
        this.state = 3;
        this.k = 0;
        if (this.move) this.caughtNote();
      }
    } else if (st === 3) {
      if (this.liftOn) this.lift = 1 - easeIO(Math.min(1, this.k / LIFT_OUT));
      if (this.k >= (this.liftOn ? LIFT_OUT : 0.6)) this.reset();
    }
    if (this.ring) this.updateRing();
    if (this.gazeG) this.updateGaze();
    if (this.mv) this.mv.update(dt);
    this.paint();
  }

  // back to charging (after a strike, or a move the hero did not live to finish); a lure or ice that caught many
  // starts the next charge part full, and so does a held ring
  reset() {
    const mv = this.move;
    this.state = 0;
    this.k = 0;
    this.lift = 0;
    this.liftOn = false;
    this.c = this.mv ? (this.plain ? 0 : this.mv.bonus()) : mv === 'lure' || mv === 'ice' ? Math.min(0.5, (this.caught || 0) / 40) : mv === 'hold' && this.held ? 0.25 : 0;
    if (this.mv) this.mv.end();
    this.plain = false;
    this.caught = 0;
    this.held = false;
    this.nb = BEAMS;
    this.need = Math.min(this.maxNeed, this.need * this.grow);
    // (a rest before the light gathers again: the strike's own gems, picked up at once, filled the next circle
    // a second after the last; measured Dec 2026)
    this.cool = mv === 'gaze' ? 6 : mv ? 8 : 4;
    if (this.ring) this.ring.visible = false;
    this.releaseFoes();
  }

  wake() {
    const m = this.m;
    this.state = 1;
    this.k = 0;
    this.liftOn = this.n === 0 && !m.app.save.noShake; // (the first strike of each battle; not with shake turned off)
    m.app.sfx.play('rise');
    const T = m.app.save.tipsDone || (m.app.save.tipsDone = {});
    if (this.move === 'gaze') {
      const M = MOVES.gaze;
      if (!T.gaze) {
        T.gaze = 1;
        m.app.ui.banner(M.title, M.sub, 3.4);
      } else if (this.n === 0) m.app.ui.banner(this.S.title, 'Step out of its path', 1.6);
      return;
    }
    if (this.move) return; // (the ring had its own words)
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
    if (!this.mv) this.caught = 0; // (a move from moves.js counts from its opening)
    // (a move from moves.js left undone: the landmark answers faintly, three beams, so the move is worth doing)
    this.nb = this.mv ? (this.plain ? PLAIN_MV : this.mv.beams) : this.move === 'hold' && this.held ? HOLD_BEAMS : BEAMS;
    this.m.shake = Math.max(this.m.shake || 0, this.mv && this.plain ? 0.12 : 0.25);
    this.pickFrom();
    // (the first undone move of a battle says so, and what it wanted)
    if (this.mv && this.plain && !this.toldFaint) {
      this.toldFaint = true;
      this.m.app.ui.banner('THE LIGHT IS FAINT', this.M.short, 1.6);
    }
  }

  // the tops that fire: those up the screen (beyond the hero, so the beams come down in sight), the tallest first
  // (a moving one only while it is over the battle)
  pickFrom() {
    const P = this.m.player, ahead = this.tops.filter((t) => t.p.z < P.z - 6 && (!t.o || Math.abs(t.p.x - P.x) < 55));
    this.from = (ahead.length ? ahead : this.tops).slice(0, 3);
  }

  // where a beam lands: in the lure's circle or on the ice (its middle, then round it); or else the foe with the
  // most others round it, near the hero (round a held ring: eight of them), not on a spot already struck
  target(i) {
    const m = this.m, P = m.player, mv = this.move;
    if (this.mv && !this.plain) {
      const t = this.mv.target(i);
      if (t) return t;
    }
    if ((mv === 'lure' || mv === 'ice') && this.at) {
      // (round a beacon all five fall round it, none on the beacon itself)
      if (i === 0 && !this.atBeacon) return this.at;
      const a = (i / (this.atBeacon ? BEAMS : BEAMS - 1)) * TAU + rand(-0.3, 0.3), r = this.rr * (this.atBeacon ? 0.74 : 0.55);
      return [this.at[0] + Math.cos(a) * r, this.at[1] + Math.sin(a) * r];
    }
    // (a held ring's beams first fell in a fixed ring round it, and caught fewer than the plain strike's five)
    const [cx, cz] = mv === 'hold' && this.held ? this.at : [P.x, P.z];
    const near = m.query(cx, cz, 12).slice(); // (m.query hands back one shared list, refilled by the next query)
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
    return [cx + Math.cos(a) * r, cz + Math.sin(a) * r];
  }

  beam(i) {
    const [tx, tz] = this.target(i);
    this.beamAt(i, tx, tz, this.mv ? (this.plain ? FAINT : this.mv.blast && this.mv.blast(i)) : undefined);
    if (this.mv && !this.plain) this.mv.onBeam(i, tx, tz);
  }

  // a beam (from the pool's i-th) onto (tx, tz): its blast's size and shares, its shake, and quiet (no sound) can be
  // a move's own
  beamAt(i, tx, tz, o = {}) {
    const m = this.m, from = this.from[i % this.from.length].p, rad = o.rad || this.rad;
    this.hit.push([tx, tz]);
    const b = this.beams[i], to = new THREE.Vector3(tx, 0, tz), d = from.clone().sub(to), L = d.length();
    b.position.copy(to);
    b.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
    b.scale.set(1, L, 1);
    b.visible = true;
    b.life = BEAM_LIFE;
    // the blast: every foe in it burns (a share of its health: plain foes go, elites are hurt, the fixed stay)
    for (const e of m.query(tx, tz, rad).slice()) {
      if (e.dead || e.fixed) continue;
      // (a move's own small blast is round; the plain strike's covers the grid's cells round it, as it always has)
      if (o.rad && Math.hypot(e.x - tx, e.z - tz) > rad + (e.r || 0.5)) continue;
      this.caught++;
      this.burnFoe(e, o.foe ?? this.foe, o.elite ?? this.elite);
    }
    m.rings.spawn(tx, tz, rad, this.tint, 0.5);
    m.rings.spawn(tx, tz, rad * 0.5, this.core, 0.3);
    m.particles.burst(tx, 0.6, tz, this.tint, 22, 7, 0.16, 0.6, 3);
    m.particles.burst(tx, 0.4, tz, this.core, 10, 4, 0.12, 0.4, 2);
    if (this.move === 'ice') m.particles.burst(tx, 0.3, tz, 0xe8fbff, 14, 6, 0.1, 0.5, 2); // (the ice's shards)
    m.shake = Math.max(m.shake || 0, o.shake ?? 0.3);
    if (!o.quiet) m.app.sfx.play(i % 2 ? 'boom' : 'slam');
  }

  // how many the move caught (the more, the fuller the landmark starts again, for the lure and the ice)
  caughtNote() {
    const n = this.caught || 0, mv = this.move;
    if (this.mv) {
      const w = this.plain ? null : this.mv.note(n);
      if (w) this.m.app.ui.banner(w[0], w[1], 1.4);
      return;
    }
    if (n < 3 || (mv === 'hold' && !this.held)) return;
    const sub = mv === 'gaze' ? (n >= 12 ? 'The Face burned them' : 'Leave the swarm in its path') : mv === 'hold' ? 'You held the ring' : n >= 12 ? 'The next strike comes sooner' : 'Lead more of them in';
    this.m.app.ui.banner(n + ' ' + MOVES[mv].word, sub, 1.4);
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
    this.releaseFoes();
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
