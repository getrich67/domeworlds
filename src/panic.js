// Panic stages: no weapons, a dark that only lights cut, and a hunter that cannot be killed. Light
// the three lights, then reach the way out; or flee whenever you want (what you carry out is yours).
// Every world has one, hidden under the mist of its map (data.js: LP, EP, MP, VP, BP, OP), and each is
// that world's own fear:
//  - the Moon (The Dark Side): the Watcher, a tall Grey. It walks after you, lunges (its eyes flare
//    first), and never steps into light.
//  - Earth (The Tomb Under the Sand): a Draco stalker that hunts by sound. Stand still and it loses
//    you; a Light Step is loud. It walks right into torchlight.
//  - Mars (The Buried Hive): the Burrower Queen moves under the ground. A red ring marks where she
//    will burst up: be out of it. She stays up a moment, then goes under again.
//  - Venus (The Smothering Fog): no black here but hot amber fog, and the heat frightens too. The
//    Veil Hound shows only as a heat shimmer: it strikes, then melts back into the fog.
//  - Maldek (The Grave of Maldek): the Grieving Engine is slow, but it drags you toward it. False
//    eyes watch from the dark, and are nothing.
//  - Orion (The Cold Hold): the Jailer's searchlight sweeps the hold. Its beam cuts the dark too:
//    be caught in it, and the Jailer charges.
//  - Saturn (The Silent Rings): the Shepherd runs round and round on a ring of its own, and its ring
//    creeps toward yours. Its ring glows on the ground: step off it as the Shepherd comes round.
//  - Nibiru (The Starless Waste): the Follower walks in your footsteps, every one of them. Your steps
//    glow behind you: keep moving, and never cross your own trail, or it takes the shortcut.
//  - The Pleiades (The Hall of Mirrors): your Reflection stands across a mirror that slowly turns, and
//    moves as you move. Where the mirror's line reaches you, so does your copy: keep off the line.
// Shared: the dark (a small canvas over the 3D view), fear (rises in the dark and as the hunter
// nears, falls in a lit light; full for three seconds and panic takes you, a revive calms it), the
// heartbeat, creepers drifting in from the dark, a ping toward the next light, and Flee. Everything
// outside the scene (the dark, the fear bar, Flee) is removed by cleanupPanic, which the mission calls
// whenever it ends.
import * as THREE from 'three';
import { TAU, clamp, rand, glow } from './util.js';
import * as Moon from './moon.js';
import * as Models from './models.js';
import * as Mars from './mars.js';
import * as Venus from './venus.js';
import * as Maldek from './maldek.js';
import * as Orion from './orion.js';
import * as Saturn from './saturn.js';
import * as Nibiru from './nibiru.js';
import * as Pleiades from './pleiades.js';
import * as Sirius from './sirius.js';
import * as Draco from './draco.js';
import * as Lyra from './lyra.js';
import * as Arcturus from './arcturus.js';
import * as Antares from './antares.js';

const LIGHT_R_MIN = 4, SIGIL_R = 3.4, SIGIL_HOLD = 3.5, EXIT_R = 2.6;
const HUNT_SPD = 2.5, HUNT_DARK = 1.3, HUNT_HIT = 28, HUNT_STUN = 3.2, LUNGE_WARN = 0.8, LUNGE_T = 0.6;
const FEAR_DARK = 2.4, FEAR_NEAR = 20, FEAR_LIGHT = 18, FEAR_CATCH = 35, FEAR_CREEP = 8, FEAR_STUN = 25, BREAK_T = 3;

// each world's panic: its words, its hunter's body and eyes, its creepers, its dark
const WORLD = {
  moon: {
    title: 'THE DARK SIDE', rule: 'No weapons here · light the three sigils, then reach the rift · flee whenever you want',
    hunter: 'The Watcher', geo: () => Moon.walkerGeo(), scale: 2.3, tint: 0x6a6e7c, eye: 0xff3355, eyeRGB: '255,60,90', eyes: [0.28, 3.04, 0.6],
    creeper: 'A far-side creeper', creeperGeo: () => Moon.walkerGeo(), creeperRGB: '200,215,255', dark: 'rgba(1, 2, 6, 0.965)', light: 7,
    sigil: 0xdfe8ff, lit: 0xffe7a0, one: 'SIGIL', many: 'sigils', exit: 'rift', out: 'THE RIFT OPENS',
    how: 'The Watcher walks after you, and lunges when its red eyes flare. It never steps into a lit sigil.', dodge: 'step aside when its eyes flare',
  },
  earth: {
    title: 'THE TOMB UNDER THE SAND', rule: 'It hunts by sound · stand still and it loses you · light the three torches, then climb the shaft of light',
    hunter: 'The Draco Stalker', geo: () => Models.scalelingGeo(), scale: 2.4, tint: 0x4a6a3a, eye: 0xffc23a, eyeRGB: '255,194,58',
    creeper: 'A scarab swarm', creeperGeo: () => Models.swarmerGeo(), creeperRGB: '230,205,130', dark: 'rgba(6, 4, 2, 0.965)', light: 7,
    sigil: 0xffb060, lit: 0xffc870, one: 'TORCH', many: 'torches', exit: 'shaft of light', out: 'THE SHAFT OF LIGHT OPENS',
    how: 'The stalker hunts by sound. Stand still and it loses you; a Light Step is loud.', dodge: 'stand still and it loses you',
  },
  mars: {
    title: 'THE BURIED HIVE', rule: 'The Queen moves under the ground · a red ring marks where she will burst up: get out of it · light the three hive lamps',
    hunter: 'The Burrower Queen', geo: () => Mars.burrowerGeo(), scale: 2.2, tint: 0x8a4a30, eye: 0xff6a2a, eyeRGB: '255,110,50',
    creeper: 'A hive larva', creeperGeo: () => Mars.mantlingGeo(), creeperRGB: '255,170,120', dark: 'rgba(8, 2, 1, 0.965)', light: 7,
    sigil: 0xff9a5a, lit: 0xffc07a, one: 'HIVE LAMP', many: 'hive lamps', exit: 'tunnel up', out: 'THE TUNNEL UP OPENS',
    how: 'The Queen moves under the ground (the dust stirs where she is). When a red ring marks the ground round you, get out of it: she bursts up there.', dodge: 'get out of the red ring',
  },
  venus: {
    title: 'THE SMOTHERING FOG', rule: 'The heat frightens too · the Veil Hound shows only as a shimmer · light the three Sentinel lamps',
    hunter: 'The Veil Hound', geo: () => Venus.corsairGeo(), scale: 1.9, tint: 0x8a5a2a, eye: 0xffa040, eyeRGB: '255,160,64',
    creeper: 'A fog wisp', creeperGeo: () => Venus.corsairGeo(), creeperRGB: '255,220,170', dark: 'rgba(58, 38, 16, 0.93)', light: 6,
    sigil: 0xffe0a0, lit: 0xfff0c0, one: 'SENTINEL LAMP', oneL: 'Sentinel lamp', many: 'Sentinel lamps', exit: 'break in the cloud', out: 'THE CLOUD BREAKS',
    how: 'The heat fills your fear faster here. The Veil Hound is only a shimmer in the fog: when its orange line flares, step off it.', dodge: 'step off its flaring line',
  },
  maldek: {
    title: 'THE GRAVE OF MALDEK', rule: 'The Engine is slow, but it drags you toward it · run against the pull · not every pair of eyes is real',
    hunter: 'The Grieving Engine', geo: () => Maldek.shadeGeo(), scale: 2.6, tint: 0x4a4060, eye: 0xb59bff, eyeRGB: '181,155,255',
    creeper: 'A shade of the dead', creeperGeo: () => Maldek.shadeGeo(), creeperRGB: '200,190,255', dark: 'rgba(3, 1, 8, 0.965)', light: 7,
    sigil: 0xc9b6ff, lit: 0xe6dcff, one: 'GRAVE LIGHT', many: 'grave lights', exit: 'way out of the grave', out: 'THE WAY OUT OPENS',
    how: 'The Engine is slow, but when a violet ring closes on it, it drags you in: run the other way. Some eyes in the dark are not real.', dodge: 'run against its pull',
  },
  orion: {
    title: 'THE COLD HOLD', rule: 'Keep out of the Jailer\'s searchlight · caught in its beam, it charges · open the three cell locks',
    hunter: 'The Jailer', geo: () => Orion.hunterGeo(), scale: 2.2, tint: 0x3a4070, eye: 0x8fd0ff, eyeRGB: '143,208,255',
    creeper: 'A hold rat', creeperGeo: () => Orion.houndGeo(), creeperRGB: '180,200,255', dark: 'rgba(1, 2, 8, 0.97)', light: 5.5,
    sigil: 0x9fb8ff, lit: 0xdfe8ff, one: 'CELL LOCK', many: 'cell locks', exit: 'airlock', out: 'THE AIRLOCK OPENS',
    how: 'Keep out of the Jailer\'s searchlight. Caught in its beam, it charges at you.', dodge: 'keep out of its searchlight',
  },
  saturn: {
    title: 'THE SILENT RINGS', rule: 'The Shepherd runs round on its own ring · step off its ring as it comes round · light the three Council lanterns',
    hunter: 'The Shepherd', geo: () => Saturn.reaverGeo(), scale: 2.3, tint: 0x5a5a78, eye: 0x9ff0ff, eyeRGB: '159,240,255',
    creeper: 'A ring-ice mite', creeperGeo: () => Models.swarmerGeo(), creeperRGB: '200,230,255', dark: 'rgba(1, 2, 7, 0.965)', light: 6.5,
    sigil: 0xd8e4ff, lit: 0xf0f4ff, one: 'COUNCIL LANTERN', oneL: 'Council lantern', many: 'Council lanterns', exit: 'way up', out: 'THE WAY UP OPENS',
    how: 'The Shepherd runs round and round on its own ring, and its ring creeps toward yours. Its ring glows on the ground: step off it as the Shepherd comes round.', dodge: 'step off its glowing ring as it comes round',
  },
  nibiru: {
    title: 'THE STARLESS WASTE', rule: 'The Follower walks in your footsteps · keep moving · never cross your own trail · light the three ember braziers',
    hunter: 'The Follower', geo: () => Nibiru.thrallGeo(), scale: 2.0, tint: 0x5a3028, eye: 0xff3a2a, eyeRGB: '255,70,50',
    creeper: 'An iron mite', creeperGeo: () => Models.swarmerGeo(), creeperRGB: '255,160,130', dark: 'rgba(6, 1, 1, 0.965)', light: 6.5,
    sigil: 0xff9a6a, lit: 0xffd0b0, one: 'EMBER BRAZIER', oneL: 'ember brazier', many: 'ember braziers', exit: 'way out', out: 'THE WAY OUT OPENS',
    how: 'The Follower walks in your footsteps, every one of them, and your steps glow behind you. Keep moving, and never cross your own trail: it takes the shortcut.', dodge: 'keep moving, and never cross your own trail',
  },
  pleiades: {
    title: 'THE HALL OF MIRRORS', rule: 'Your Reflection moves as you move, across a turning mirror · keep off its line · light the three starlamps',
    hunter: 'The Reflection', geo: () => Pleiades.mimicGeo(), scale: 2.0, tint: 0x8a9ad0, eye: 0xdfe8ff, eyeRGB: '223,232,255',
    creeper: 'A glass splinter', creeperGeo: () => Pleiades.glintGeo(), creeperRGB: '191,216,255', dark: 'rgba(1, 2, 10, 0.965)', light: 6.5,
    sigil: 0x9fc4ff, lit: 0xe6f0ff, one: 'STARLAMP', many: 'starlamps', exit: 'way out', out: 'THE WAY OUT OPENS',
    how: 'Your Reflection stands across the mirror from you and moves as you move. The mirror slowly turns round the hall: where its line reaches you, so does your copy. Keep off the line.', dodge: 'keep off the mirror’s line',
  },
  arcturus: {
    title: 'THE QUARANTINE HALL', rule: 'The Fever hunts when its heart spikes · when it spikes, get into the light · light the three healing lamps',
    hunter: 'The Fever', geo: () => Arcturus.feverHunterGeo(), scale: 2.1, tint: 0x5a2a3a, eye: 0xff2ec4, eyeRGB: '255,46,196',
    creeper: 'A feverling', creeperGeo: () => Arcturus.feverlingGeo(), creeperRGB: '255,208,236', dark: 'rgba(6, 2, 5, 0.965)', light: 6.5,
    sigil: 0x8affd8, lit: 0xd8fff2, one: 'HEALING LAMP', oneL: 'healing lamp', many: 'healing lamps', exit: 'way out', out: 'THE WAY OUT OPENS',
    how: 'The Fever walks in a healer’s shape and beats like a heart. While its heart is slow it drifts after you; the beat quickens as a warning, then the fever spikes for a few seconds and it comes. Get into the light of a healing lamp, or keep far away; a Light Step through it stuns it.',
  },
  antares: {
    title: 'THE DARK HOLD', rule: 'The Brood-Stalker hunts while its fire burns · when it kindles, get into the light · light the three ark lamps',
    hunter: 'The Brood-Stalker', geo: () => Antares.stalkerGeo(), scale: 2.0, tint: 0x5a2a1a, eye: 0xff6a1a, eyeRGB: '255,106,26',
    creeper: 'An ember wisp', creeperGeo: () => Antares.emberGeo(), creeperRGB: '255,206,160', dark: 'rgba(6, 3, 2, 0.965)', light: 6.5,
    sigil: 0xffd0a0, lit: 0xfff0d8, one: 'ARK LAMP', oneL: 'ark lamp', many: 'ark lamps', exit: 'hatch', out: 'THE HATCH OPENS',
    how: 'The Brood-Stalker is a young wyrm left in the hold. While its fire is banked it creeps after you; its fire kindles as a warning, then burns for a few seconds and it comes. Get into the light of an ark lamp, or keep far away; a Light Step through it stuns it.',
  },
  lyra: {
    title: 'THE SILENT CHOIR', rule: 'The Hush hunts when the silence falls · when it falls, get into the light · ring the three bells of song',
    hunter: 'The Hush', geo: () => Lyra.choirGeo(), scale: 2.2, tint: 0x3a2a5a, eye: 0xb08aff, eyeRGB: '176,138,255',
    creeper: 'A hush wraith', creeperGeo: () => Lyra.hushGeo(), creeperRGB: '232,220,255', dark: 'rgba(3, 2, 8, 0.965)', light: 6.5,
    sigil: 0xffd8a0, lit: 0xfff0d0, one: 'BELL OF SONG', oneL: 'bell of song', many: 'bells of song', exit: 'way out', out: 'THE WAY OUT OPENS',
    how: 'The Hush cannot see: it hunts by the silence. While the choir’s last echo lingers it drifts slowly after you; the echo fades, then the silence falls for a few seconds and it comes. Get into the light of a ringing bell before the silence, or Light Step through it.', dodge: 'get into the light of a bell of song when the silence falls',
  },
  draco: {
    title: 'THE SIGNAL WELL', rule: 'The Hollow Wyrm hunts when the cold signal pulses · when it pulses, get into the light · light the three warm stones',
    hunter: 'The Hollow Wyrm', geo: () => Draco.wyrmGeo(), scale: 2.4, tint: 0x3a5a4a, eye: 0x7affd8, eyeRGB: '122,255,216',
    creeper: 'A drakeling', creeperGeo: () => Draco.drakelingGeo(), creeperRGB: '216,240,255', dark: 'rgba(2, 6, 6, 0.965)', light: 6.5,
    sigil: 0xff9a5a, lit: 0xffd8b0, one: 'WARM STONE', oneL: 'warm stone', many: 'warm stones', exit: 'way out', out: 'THE WAY OUT OPENS',
    how: 'The Hollow Wyrm is blind: it hunts by the cold signal. While the signal is quiet it creeps after you; a hum, then the signal pulses for a few seconds and it lunges. Get into a lit warm stone before the pulse, or Light Step through it.', dodge: 'get into the light of a warm stone when the signal pulses',
  },
  sirius: {
    title: 'THE SINGING CAVES', rule: 'The Undertow rides the tide · when the tide comes in, get into the light · light the three song stones',
    hunter: 'The Undertow', geo: () => Sirius.diverGeo(), scale: 2.2, tint: 0x2a5a68, eye: 0x4fd8d0, eyeRGB: '79,216,208',
    creeper: 'A tide leech', creeperGeo: () => Sirius.leechGeo(), creeperRGB: '191,228,255', dark: 'rgba(1, 4, 8, 0.965)', light: 6.5,
    sigil: 0x4fd8d0, lit: 0xc8fff6, one: 'SONG STONE', oneL: 'song stone', many: 'song stones', exit: 'way up', out: 'THE WAY UP OPENS',
    how: 'The Undertow rides the tide. While the tide is out it drags itself slowly after you; when the tide comes in, it surges. Get into a lit song stone before the water comes, or Light Step through it.', dodge: 'get into the light when the tide comes in',
  },
};

// a world's light, said in a sentence (oneL where a name keeps its capital)
const oneOf = (cfg) => cfg.oneL || cfg.one.toLowerCase();

// the creepers' body, by world (mission.js builds the 'creeper' kind from it)
export const creeperGeo = (world) => (WORLD[world] || WORLD.moon).creeperGeo();

let DOM = null;
export function cleanupPanic() {
  if (!DOM) return;
  for (const el of DOM.all) el.remove();
  for (const f of DOM.off || []) f();
  try {
    if (DOM.said && 'speechSynthesis' in window) speechSynthesis.cancel();
  } catch (e) {
    /* (no speech here) */
  }
  DOM = null;
}

export function makePanic(m) {
  const w = m.def.world;
  const C = { earth: PanicEarth, mars: PanicMars, venus: PanicVenus, maldek: PanicMaldek, orion: PanicOrion, saturn: PanicSaturn, nibiru: PanicNibiru, pleiades: PanicPleiades, sirius: PanicSirius, draco: PanicDraco, lyra: PanicLyra, arcturus: PanicArcturus, antares: PanicAntares }[w] || Panic;
  return new C(m, WORLD[w] || WORLD.moon);
}

export class Panic {
  constructor(m, cfg = WORLD.moon) {
    this.m = m;
    this.cfg = cfg;
    this.o = m.def.obj;
    m.silent = true; // (no weapons: nothing fires, no ultimate)
    m.noSpawn = true; // (the rule brings its own creepers)
    this.fear = 0;
    this.breakT = 0;
    this.catches = 0;
    this.lit = 0;
    this.creepT = 3;
    this.pingT = 4;
    this.beatT = 1;
    this.v = new THREE.Vector3();
    // a stage won before: the arrows show only on each ping, and the guide only warns
    this.veteran = (((m.app.save && m.app.save.stars) || {})[m.def.id] || 0) > 0;
    this.build();
    this.buildDom();
    // (the title comes up on the first frame: after the how-to card, the first time a stage is played)
  }

  // ---------------------------------------------------------------- the guide's voice
  // The coach's lines are spoken too, by the device's own speech (no recordings): a player whose eyes
  // are on the hero hears what to do. Quiet when the sound or the announcer is off, and in the
  // automated tests (window.__quiet, or the balance bot). iOS speaks only once a tap has let it: the
  // first touch in the stage says the line that is showing.
  say(text) {
    const app = this.m.app, sfx = app.sfx || {};
    if (!('speechSynthesis' in window) || sfx.muted || sfx.voiceOff || app.botRoad || window.__quiet) return;
    try {
      const u = new SpeechSynthesisUtterance(text.replace(/^[^A-Za-z]+/, '').replace(/\s*·\s*/g, ', '));
      u.rate = 1.0;
      u.pitch = 0.85;
      u.volume = 0.95;
      speechSynthesis.cancel();
      speechSynthesis.speak(u);
    } catch (e) {
      /* (no voice on this device: the line on screen still says it) */
    }
  }

  // ---------------------------------------------------------------- the world
  build() {
    const m = this.m, sc = m.scene, cfg = this.cfg, g = (this.g = new THREE.Group());
    sc.add(g);
    // three lights, far apart and far from the start
    const spots = [];
    for (let k = 0; spots.length < (this.o.sigils || 3) && k < 400; k++) {
      const a = rand(0, TAU), r = rand(17, 33), x = Math.cos(a) * r, z = Math.sin(a) * r;
      // (never on a rock: the hero must be able to stand in it)
      if (spots.every((s) => Math.hypot(s.x - x, s.z - z) > 22) && this.clear(x, z, 1.4)) spots.push({ x, z });
    }
    const mat = (col, k) => new THREE.MeshBasicMaterial({ color: glow(col, k), transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
    this.sigils = spots.map(({ x, z }) => {
      const s = new THREE.Group();
      s.position.set(x, 0, z);
      const ring = new THREE.Mesh(new THREE.RingGeometry(SIGIL_R - 0.3, SIGIL_R, 48).rotateX(-Math.PI / 2), mat(cfg.sigil, 1.4));
      ring.position.y = 0.06;
      const glyph = new THREE.Mesh(new THREE.OctahedronGeometry(0.55, 0), mat(cfg.sigil, 2.2));
      glyph.position.y = 1.4;
      const disk = new THREE.Mesh(new THREE.CircleGeometry(SIGIL_R, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: glow(cfg.lit, 0.5), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
      disk.position.y = 0.05;
      s.add(ring, glyph, disk);
      g.add(s);
      return { x, z, g: s, ring, glyph, disk, hold: 0, lit: false };
    });
    // the way out: hidden until every light is lit
    const rift = (this.rift = new THREE.Group());
    rift.visible = false;
    const riftMat = mat(0xb9a8ff, 2.2);
    const tall = new THREE.Mesh(new THREE.TorusGeometry(1.6, 0.12, 8, 48), riftMat);
    tall.scale.set(0.7, 1.4, 1);
    tall.position.y = 2.2;
    const floor = new THREE.Mesh(new THREE.RingGeometry(EXIT_R - 0.3, EXIT_R, 48).rotateX(-Math.PI / 2), riftMat);
    floor.position.y = 0.06;
    rift.add(tall, floor);
    g.add(rift);
    // the hunter: one of this world's own, grown tall, its eyes the only colour on it
    const G = cfg.geo(), geo = G.body || G;
    geo.computeBoundingBox();
    const bb = geo.boundingBox, S = cfg.scale;
    // (Lambert, as the foes are: a phone builds its shader in a moment, where a Standard one stalled an
    // iPhone for seconds the first time the Queen burst up)
    const body = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true, color: cfg.tint }));
    body.scale.setScalar(S);
    this.eyeMat = new THREE.MeshBasicMaterial({ color: glow(cfg.eye, 2.6) });
    const hunter = new THREE.Group();
    hunter.add(body);
    // (its eyes high on its front, wherever its body puts its head)
    const E = cfg.eyes || [Math.max(0.12, (bb.max.x - bb.min.x) * S * 0.12), bb.max.y * S * 0.86, bb.max.z * S * 0.8];
    [this.eyeS, this.eyeY, this.eyeF] = E;
    for (const sx of [-1, 1]) {
      const e = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 6), this.eyeMat);
      e.position.set(sx * this.eyeS, this.eyeY, this.eyeF);
      hunter.add(e);
    }
    g.add(hunter);
    // (it has not noticed you yet: for the first seconds it only watches, far off in the dark)
    const far = this.darkSpot(28);
    this.hunter = { g: hunter, x: far.x, z: far.z, y: 0, yaw: 0, stun: 0, gone: 0, lungeCd: 9, lunge: null, wait: 5 };
    // the arrow at the hero's feet (on each ping): to the nearest unlit light, then the way out
    const ag = new THREE.ShapeGeometry(new THREE.Shape([new THREE.Vector2(0, 0.6), new THREE.Vector2(0.36, 0), new THREE.Vector2(0.13, 0.07), new THREE.Vector2(0, -0.05), new THREE.Vector2(-0.13, 0.07), new THREE.Vector2(-0.36, 0)]));
    ag.rotateX(Math.PI / 2);
    this.arrow = new THREE.Group();
    [[2.2, 1.9], [3.5, 1.6], [4.7, 1.35]].forEach(([d, s]) => {
      const c = new THREE.Mesh(ag, mat(cfg.sigil, 3));
      c.position.z = d;
      c.scale.setScalar(s);
      this.arrow.add(c);
    });
    this.arrow.visible = false;
    g.add(this.arrow);
    // crystals lie in the dark: what you carry out is yours, even if you flee
    for (let i = 0; i < 14; i++) {
      const a = rand(0, TAU), r = rand(8, 32);
      m.pickups.push({ kind: 'cry', v: 4, x: Math.cos(a) * r, z: Math.sin(a) * r, t: 0, mag: false, sp: 0 });
    }
  }

  // whether (x, z) is clear of the arena's rocks by `pad`
  clear(x, z, pad) {
    return (this.m.obstacles || []).every((o) => Math.hypot(o.x - x, o.z - z) > o.r + pad);
  }

  // a spot in the dark, at least `min` from the hero and away from every lit light
  darkSpot(min) {
    const P = this.m.player;
    for (let k = 0; k < 60; k++) {
      const a = rand(0, TAU), r = rand(12, 32), x = Math.cos(a) * r, z = Math.sin(a) * r;
      if (Math.hypot(x - P.x, z - P.z) < min) continue;
      if ((this.sigils || []).some((s) => s.lit && Math.hypot(s.x - x, s.z - z) < SIGIL_R + 3)) continue;
      return { x, z };
    }
    return { x: -P.x * 0.8, z: -P.z * 0.8 + 20 };
  }

  // ---------------------------------------------------------------- outside the scene
  buildDom() {
    cleanupPanic();
    const ui = document.getElementById('ui'), view = this.m.app.canvas;
    const cv = document.createElement('canvas');
    cv.className = 'panic-dark';
    view.after(cv); // (over the world, under the labels, the joystick and the HUD)
    // (the fear bar, Flee and the coach sit with the HUD, under every menu and card: the pause menu,
    // the results, a level-up all cover them)
    const under = ui.querySelector(':scope > .modal');
    const put = (el) => ui.insertBefore(el, under);
    const bar = document.createElement('div');
    bar.className = 'panic-fear';
    bar.innerHTML = '<small>FEAR</small><i><b></b></i>';
    put(bar);
    const flee = document.createElement('button');
    flee.className = 'panic-flee';
    flee.textContent = 'Flee';
    flee.title = 'Leave the dark: keep the crystals you carry, earn no stars';
    flee.onclick = (e) => {
      e.stopPropagation();
      this.m.flee('You fled the dark');
    };
    put(flee);
    const tip = document.createElement('div');
    tip.className = 'panic-tip';
    tip.style.setProperty('--pc', '#' + new THREE.Color(this.cfg.sigil).getHexString());
    put(tip);
    // (iOS speaks only after a tap: the first touch in the stage says the line that is showing)
    const unlock = () => {
      window.removeEventListener('pointerdown', unlock, true);
      if (DOM && DOM.said && DOM.tipT > 0) this.say(DOM.said);
    };
    window.addEventListener('pointerdown', unlock, true);
    DOM = { tip, tipT: 0, told: {}, toldAt: {}, said: '', off: [() => window.removeEventListener('pointerdown', unlock, true)], cv, ctx: cv.getContext('2d'), bar, fill: bar.querySelector('b'), lab: bar.querySelector('small'), labT: 'FEAR', flee, all: [cv, bar, flee, tip] };
  }

  // the dark, drawn small (a quarter of the screen's pixels: its edges are soft anyway)
  drawDark() {
    if (!DOM) return;
    const m = this.m, cv = DOM.cv, view = m.app.canvas, W = Math.max(1, Math.round(view.clientWidth / 4)), H = Math.max(1, Math.round(view.clientHeight / 4));
    if (cv.width !== W || cv.height !== H) {
      cv.width = W;
      cv.height = H;
    }
    const c = DOM.ctx, cam = m.camera, v = this.v;
    const scr = (x, y, z) => {
      v.set(x, y, z).project(cam);
      const sx = (v.x * 0.5 + 0.5) * W, sy = (-v.y * 0.5 + 0.5) * H;
      // (behind the camera, or before it is placed: not drawn)
      return { x: sx, y: sy, behind: v.z > 1 || !Number.isFinite(sx) || !Number.isFinite(sy) };
    };
    // a radius of r metres at (x, z) on screen: the distance to a point r to the camera's right
    const right = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 0);
    const radius = (x, z, r) => {
      const a = scr(x, 0.5, z), b = scr(x + right.x * r, 0.5, z + right.z * r);
      return Math.hypot(b.x - a.x, b.y - a.y);
    };
    const D = { c, scr, radius, W, H };
    c.globalCompositeOperation = 'source-over';
    c.clearRect(0, 0, W, H);
    c.fillStyle = this.cfg.dark;
    c.fillRect(0, 0, W, H);
    c.globalCompositeOperation = 'destination-out';
    D.hole = (x, z, r, soft = 0.55) => {
      const p = scr(x, 0.5, z), R = radius(x, z, r);
      if (p.behind || !Number.isFinite(R) || R < 1) return;
      const g = c.createRadialGradient(p.x, p.y, R * (1 - soft), p.x, p.y, R);
      g.addColorStop(0, 'rgba(0,0,0,1)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      c.fillStyle = g;
      c.beginPath();
      c.arc(p.x, p.y, R, 0, TAU);
      c.fill();
    };
    const P = m.player, k = this.fear / 100, L = this.cfg.light;
    D.hole(P.x, P.z, L + (LIGHT_R_MIN - L) * k + Math.sin(m.clock * 9) * 0.08 * k);
    for (const s of this.sigils) if (s.lit) D.hole(s.x, s.z, SIGIL_R + 1.5, 0.5);
    if (this.rift.visible) D.hole(this.rift.position.x, this.rift.position.z, EXIT_R + 1.6, 0.6);
    this.holes(D);
    // eyes over the dark
    c.globalCompositeOperation = 'source-over';
    D.eye = (x, y, z, rgb, size, a) => {
      const p = scr(x, y, z);
      if (p.behind || !(a > 0)) return;
      const g = c.createRadialGradient(p.x, p.y, 0, p.x, p.y, size * 3.2);
      g.addColorStop(0, `rgba(${rgb},${a})`);
      g.addColorStop(1, `rgba(${rgb},0)`);
      c.fillStyle = g;
      c.beginPath();
      c.arc(p.x, p.y, size * 3.2, 0, TAU);
      c.fill();
    };
    if (this.eyesShown()) {
      const Hn = this.hunter, flare = this.eyeFlare();
      const sx = Math.cos(Hn.yaw) * this.eyeS, sz = -Math.sin(Hn.yaw) * this.eyeS, fx = Math.sin(Hn.yaw) * this.eyeF, fz = Math.cos(Hn.yaw) * this.eyeF;
      for (const s of [-1, 1]) D.eye(Hn.x + s * sx + fx, this.eyeY + (Hn.y || 0), Hn.z + s * sz + fz, this.cfg.eyeRGB, 1.1 + flare, flare);
    }
    for (const e of m.enemies) if (!e.dead && e.type === 'creeper') D.eye(e.x, 1.0, e.z, this.cfg.creeperRGB, 0.7, 0.55);
    this.overlay(D);
    // on a ping, where the next light is (a faint pulse over it)
    if (this.pingShow > 0 && this.target) {
      const tg = this.target, p = scr(tg.x, 0.6, tg.z), r = 2 + (1 - this.pingShow / 2.5) * 10;
      if (!p.behind) {
        c.strokeStyle = `rgba(223,232,255,${(0.5 * this.pingShow) / 2.5})`;
        c.lineWidth = 1;
        c.beginPath();
        c.arc(p.x, p.y, r, 0, TAU);
        c.stroke();
      }
    }
    // (once the run is over, Flee and the fear bar step aside)
    const over = m.phase !== 'play';
    DOM.flee.style.display = DOM.bar.style.display = over ? 'none' : '';
    DOM.fill.style.width = Math.round(this.fear) + '%';
    DOM.bar.classList.toggle('high', this.fear >= 70);
    // (the bar says what to do once it is filling: light one, or get back into the light)
    const lab = this.fear >= 60 ? (this.lit ? 'FEAR · GET INTO THE LIGHT' : `FEAR · LIGHT A ${this.cfg.one}`) : 'FEAR';
    if (DOM.labT !== lab) {
      DOM.lab.textContent = DOM.labT = lab;
      DOM.bar.classList.toggle('warn', lab !== 'FEAR');
    }
    DOM.flee.classList.toggle('pulse', this.fear >= 85);
  }

  // ---------------------------------------------------------------- the coach
  // The guide, in the middle of play: one big line just above the hero, spoken too, the moment it
  // matters, and again while the player still has not done it. Where to go, what the red bar is, to
  // stand still while a light lights, that fear is rising, and this world's danger as it comes.
  // (again: seconds before the same line may come back; max: how many times a run)
  coach(key, text, dur = 4, urgent = false, again = 0, max = 1) {
    if (!DOM) return;
    const n = DOM.told[key] || 0;
    if (n >= max || (n && this.m.t - DOM.toldAt[key] < again)) return;
    // (a calm line waits for the one showing; a danger line takes its place)
    if (DOM.tipT > 0 && !urgent) return;
    DOM.told[key] = n + 1;
    DOM.toldAt[key] = this.m.t;
    DOM.tip.textContent = text;
    DOM.tip.classList.toggle('urgent', urgent);
    DOM.tip.classList.remove('on');
    void DOM.tip.offsetWidth; // (the pop plays again for a new line)
    DOM.tip.classList.add('on');
    DOM.tipT = dur;
    DOM.said = text;
    this.say(text);
  }

  coachCheck(dt, lighting) {
    if (!DOM) return;
    if (DOM.tipT > 0 && (DOM.tipT -= dt) <= 0) DOM.tip.classList.remove('on');
    const m = this.m, cfg = this.cfg, one = oneOf(cfg), n = this.sigils.length;
    if (m.phase !== 'play') return DOM.tip.classList.remove('on');
    const d = this.danger();
    if (d) this.coach('danger', d, 3, true, 10, this.veteran ? 1 : 3);
    // (once a stage is won, the guide only warns: the way and the steps are yours to remember)
    if (this.veteran) return;
    if (this.fear >= 60) this.coach('fear', this.lit ? '♥ Your fear is rising: get back into the light' : `♥ Your fear is rising: light a ${one}`, 3.5, true, 12, 3);
    if (lighting && this.lit < n) this.coach('hold', `◎ Stay in the circle: lighting it calls ${cfg.hunter.replace(/^The /, 'the ')}`, 3, false, 8, 3);
    if (!this.lit && !lighting) {
      if (m.t > 3.4) this.coach('go', `➜ Follow the arrows to a ${one}`, 4, false, 9, 4); // (after the stage's title)
      if (this.fear >= 22) this.coach('bar', `♥ That bar is your fear: a lit ${one} calms it`, 5);
    }
    if (this.lit && this.lit < n && !lighting) this.coach('next', `➜ Follow the arrows to the next ${one}`, 4, false, 12, 3);
  }

  // this world's danger, the moment it comes (the Moon's: the Watcher's eyes flare before it lunges)
  danger() {
    const Hn = this.hunter;
    return Hn.lunge && Hn.lunge.t < LUNGE_WARN ? '! Its eyes flare: step aside!' : null;
  }

  // a world's own cuts in the dark, and what it draws over it (the variants add theirs)
  holes() {}
  overlay() {}
  eyesShown() {
    return !this.hunter.gone;
  }
  eyeFlare() {
    const Hn = this.hunter;
    return Hn.lunge && Hn.lunge.t < LUNGE_WARN ? 1 : Hn.stun > 0 ? 0.25 : 0.75;
  }
  // fear a second on top of the dark's (Venus's heat)
  extraFear() {
    return 0;
  }
  // whether the hunter frightens you by being near (the variants hide it at times)
  hunterNear() {
    return !this.hunter.gone;
  }

  // ---------------------------------------------------------------- every frame
  inLight(x, z) {
    return this.sigils.some((s) => s.lit && Math.hypot(s.x - x, s.z - z) < SIGIL_R + 0.4) || (this.rift.visible && Math.hypot(this.rift.position.x - x, this.rift.position.z - z) < EXIT_R + 0.6);
  }

  update(dt) {
    const m = this.m, P = m.player, t = m.clock, play = m.phase === 'play' && !P.dead;
    // (no golden elites, no power-ups in the dark: only the hunter and its creepers)
    m.nextElite = Infinity;
    m.powerT = 1e9;
    const Hn = this.hunter, dH = Math.hypot(Hn.x - P.x, Hn.z - P.z), lit = this.inLight(P.x, P.z);
    // the lights: stand in one to light it
    let lighting = false;
    for (const s of this.sigils) {
      s.glyph.rotation.y = t * (s.lit ? 2 : 0.6);
      s.glyph.position.y = 1.4 + Math.sin(t * 2 + s.x) * 0.12;
      if (s.lit) {
        s.disk.material.opacity = 0.32 + Math.sin(t * 2 + s.z) * 0.05;
        continue;
      }
      const on = play && Math.hypot(s.x - P.x, s.z - P.z) < SIGIL_R;
      if (on) lighting = true;
      s.hold = on ? s.hold + dt : Math.max(0, s.hold - dt * 2);
      s.ring.material.opacity = 0.5 + (s.hold / SIGIL_HOLD) * 0.5;
      if (s.hold >= SIGIL_HOLD) this.light(s);
    }
    // fear
    if (play) {
      // (in a light's circle while you light it, the dark itself frightens you no more)
      let f = lit ? -FEAR_LIGHT : lighting ? 0 : FEAR_DARK + this.extraFear();
      if (this.hunterNear() && dH < 12) f += FEAR_NEAR * (1 - dH / 12) ** 2;
      this.fear = clamp(this.fear + f * dt, 0, 100);
      if (!this.warned && this.fear >= 85) {
        this.warned = true;
        m.app.ui.banner('PANIC RISING', `Stand in a lit ${oneOf(this.cfg)} to calm down · or Flee: the way out is always open`, 2.6);
      }
      this.breakT = this.fear >= 100 ? this.breakT + dt : 0;
      if (this.breakT >= BREAK_T) {
        this.fellToFear = true;
        m.lastHit = { by: 'Panic', dmg: 0 };
        m.lose('Panic took you in the dark');
      }
    }
    // the heartbeat, quicker with fear
    this.beatT -= dt;
    if (this.beatT <= 0 && play) {
      this.beatT = 1.15 - 0.72 * (this.fear / 100);
      if (this.fear > 15) m.app.sfx.play('heart');
    }
    Hn.stun = Math.max(0, Hn.stun - dt);
    // (lighting a light calls the hunter: each world's answers it in its own way, below)
    this.lightingNow = lighting && play;
    this.updateHunter(dt, dH, lit, play);
    Hn.g.position.set(Hn.x, Hn.y || 0, Hn.z);
    Hn.g.rotation.y = Hn.yaw;
    // The first sight of anything new makes a phone build its shader there and then, which can freeze
    // it at the worst moment (the hunter's first appearance). So everything in the scene is built on the
    // first frame, while the title is up, and the hunter is drawn for two frames, shrunk to nothing
    // under the hero's feet, so even a phone that builds only on first draw has done it.
    if (this.warm === undefined) {
      this.warm = 2;
      try {
        m.app.renderer.compile(m.scene, m.camera);
      } catch (e) {
        /* (a renderer without compile: the two frames below still do it) */
      }
    }
    if (this.warm > 0) {
      this.warm--;
      Hn.g.visible = true;
      Hn.g.position.set(P.x, -6, P.z);
      Hn.g.scale.setScalar(0.001);
    } else if (this.warm === 0) {
      this.warm = -1;
      Hn.g.scale.setScalar(1);
    }
    this.updateCreepers(dt, play);
    this.coachCheck(dt, lighting);
    // the ping: where the next light is
    this.target = this.lit < this.sigils.length ? this.nearestUnlit() : this.rift.position;
    this.pingT -= dt;
    if (this.pingT <= 0) {
      this.pingT = 7;
      this.pingShow = 2.5;
    }
    this.pingShow = Math.max(0, (this.pingShow || 0) - dt);
    // the arrows at your feet show the way: three, a wave of light running out along them; always
    // until the stage is won once, after that only on each ping (you must keep your bearings)
    const tg = this.target, far = tg && Math.hypot(tg.x - P.x, tg.z - P.z) > 4;
    this.arrow.visible = !!far && play && (!this.veteran || this.pingShow > 0);
    if (this.arrow.visible) {
      this.arrow.position.set(P.x, 0.14, P.z);
      this.arrow.rotation.y = Math.atan2(tg.x - P.x, tg.z - P.z);
      this.arrow.children.forEach((c, i) => (c.material.opacity = 0.45 + 0.55 * Math.max(0, Math.sin(t * 4.5 - i * 1.1))));
    }
    // the way out
    if (this.rift.visible) {
      this.rift.rotation.y = t * 0.8;
      if (play && Math.hypot(this.rift.position.x - P.x, this.rift.position.z - P.z) < EXIT_R) {
        m.app.flash(0.7);
        m.win();
      }
    }
    this.drawDark();
    // the first frame: the stage's name (what to do comes from the coach, in play)
    if (!this.started) {
      this.started = true;
      m.app.ui.banner(this.cfg.title, 'No weapons here · follow the arrows · flee any time', 3.2, true);
    }
  }

  nearestUnlit() {
    const P = this.m.player;
    let best = null, bd = Infinity;
    for (const s of this.sigils) {
      if (s.lit) continue;
      const d = (s.x - P.x) ** 2 + (s.z - P.z) ** 2;
      if (d < bd) {
        bd = d;
        best = s;
      }
    }
    return best;
  }

  light(s) {
    const m = this.m, cfg = this.cfg;
    s.lit = true;
    this.lit++;
    this.fear = Math.max(0, this.fear - 20);
    s.ring.material.color.copy(glow(cfg.lit, 2));
    s.glyph.material.color.copy(glow(cfg.lit, 2.6));
    m.rings.spawn(s.x, s.z, SIGIL_R + 2, cfg.lit, 0.6);
    m.particles.burst(s.x, 1.4, s.z, cfg.lit, 30, 6, 0.15, 0.8, 4);
    m.app.sfx.play('rare');
    if (this.lit >= this.sigils.length) {
      // the way out opens far from the hunter
      const H = this.hunter;
      let best = null, bd = -1;
      for (let k = 0; k < 40; k++) {
        const a = rand(0, TAU), r = rand(16, 30), x = Math.cos(a) * r, z = Math.sin(a) * r, d = Math.hypot(x - H.x, z - H.z);
        if (d > bd && Math.hypot(x - m.player.x, z - m.player.z) > 12 && this.clear(x, z, 1.2)) {
          bd = d;
          best = { x, z };
        }
      }
      if (!best) best = { x: -m.player.x * 0.7, z: -m.player.z * 0.7 + 14 };
      this.rift.position.set(best.x, 0, best.z);
      this.rift.visible = true;
      m.app.ui.banner(cfg.out, `Every one of the ${cfg.many} burns · reach the ${cfg.exit} before the dark takes you`, 2.6);
      m.app.sfx.play('portal');
      this.coach('exit', `➜ Follow the arrows to the ${cfg.exit}`, 4, true);
    } else {
      m.app.ui.banner(`${cfg.one} ${this.lit} OF ${this.sigils.length}`, 'Its light holds the dark back', 1.8);
      const left = this.sigils.length - this.lit;
      this.coach('lit1', `✦ Lit! Its light calms your fear · ${left} more`, 4, true);
    }
  }

  // the Moon's Watcher: it walks after you, quicker in the dark and with every light you have lit,
  // lunges (its eyes flare first), and waits at the edge of a lit sigil
  updateHunter(dt, d, lit, play) {
    const m = this.m, P = m.player, Hn = this.hunter;
    Hn.g.visible = !Hn.gone;
    if (Hn.gone > 0) {
      Hn.gone = Math.max(0, Hn.gone - dt);
      return;
    }
    this.eyeMat.color.copy(glow(this.cfg.eye, Hn.stun > 0 ? 0.6 : Hn.lunge && Hn.lunge.t < LUNGE_WARN ? 4 : 2.6));
    Hn.wait = Math.max(0, (Hn.wait || 0) - dt);
    if (!play || Hn.stun > 0 || Hn.wait > 0) {
      Hn.yaw = Math.atan2(P.x - Hn.x, P.z - Hn.z);
      return;
    }
    // (while you light a sigil it comes quicker, and readier to lunge)
    let spd = this.baseSpeed() * (lit ? 0.6 : HUNT_DARK) * (this.lightingNow ? 1.35 : 1);
    Hn.lungeCd -= dt * (this.lightingNow ? 1.8 : 1);
    if (!Hn.lunge && Hn.lungeCd <= 0 && d < 9) {
      Hn.lunge = { t: 0 };
      m.app.sfx.play('alarm');
    }
    if (Hn.lunge) {
      Hn.lunge.t += dt;
      if (Hn.lunge.t < LUNGE_WARN) spd *= 0.2;
      else if (Hn.lunge.t < LUNGE_WARN + LUNGE_T) spd *= 3.2;
      else {
        Hn.lunge = null;
        Hn.lungeCd = rand(7, 10);
      }
    }
    this.stepToward(P.x, P.z, spd, dt, true);
    Hn.yaw = Math.atan2(P.x - Hn.x, P.z - Hn.z);
    if (m.dashT > 0 && d < 2.4) return this.stunHunter();
    if (d < 1.4) this.caught();
  }

  // quicker as the time drags on, and with every light you have lit
  baseSpeed() {
    return HUNT_SPD + Math.min(1.4, this.m.t * 0.008) + 0.35 * this.lit;
  }

  // a step toward (x, z); with keepOut, it stops at the edge of every lit light; it walks round the
  // rocks, unless it moves under the ground
  stepToward(x, z, spd, dt, keepOut, under = false) {
    const Hn = this.hunter, dx = x - Hn.x, dz = z - Hn.z, dd = Math.hypot(dx, dz) || 1, st = Math.min(dd, spd * dt);
    let nx = Hn.x + (dx / dd) * st, nz = Hn.z + (dz / dd) * st;
    if (keepOut) {
      for (const s of this.sigils) {
        if (!s.lit) continue;
        const ox = nx - s.x, oz = nz - s.z, od = Math.hypot(ox, oz) || 1, lim = SIGIL_R + 1.2;
        if (od < lim) {
          nx = s.x + (ox / od) * lim;
          nz = s.z + (oz / od) * lim;
        }
      }
    }
    const r = Math.hypot(nx, nz);
    if (r > 35) {
      nx *= 35 / r;
      nz *= 35 / r;
    }
    // (a rock in the way: out of it, and along its side toward where it is going, so it never stands
    // stuck behind one)
    if (!under) {
      for (const o of this.m.obstacles || []) {
        const ox = nx - o.x, oz = nz - o.z, od = Math.hypot(ox, oz) || 0.01, rr = o.r + 0.8;
        if (od >= rr) continue;
        const ux = ox / od, uz = oz / od;
        let tx = -uz, tz = ux;
        if (tx * dx + tz * dz < 0) {
          tx = -tx;
          tz = -tz;
        }
        nx = o.x + ux * rr + tx * st;
        nz = o.z + uz * rr + tz * st;
      }
    }
    Hn.x = nx;
    Hn.z = nz;
  }

  // it catches you: it hurts, frightens, and slips back into the dark
  caught(dmg = HUNT_HIT) {
    const m = this.m, P = m.player, Hn = this.hunter;
    if (P.invuln > 0) return;
    this.catches++;
    m.damagePlayer(dmg, this.cfg.hunter);
    this.fear = Math.min(100, this.fear + FEAR_CATCH);
    m.shake = Math.max(m.shake, 0.8);
    m.app.flash(0.4);
    m.app.sfx.play('boom');
    P.invuln = Math.max(P.invuln || 0, 1.2);
    Hn.gone = 2.4;
    Hn.lunge = null;
    const far = this.darkSpot(18);
    Hn.x = far.x;
    Hn.z = far.z;
    this.onCaught();
    this.coach('caught', `! Caught · ${this.cfg.dodge}`, 4, true);
  }
  onCaught() {}

  stunHunter() {
    const m = this.m, Hn = this.hunter;
    if (Hn.stun > 0 || Hn.gone) return;
    Hn.stun = HUNT_STUN;
    Hn.lunge = null;
    Hn.lungeCd = Math.max(Hn.lungeCd, 4);
    this.fear = Math.max(0, this.fear - FEAR_STUN);
    m.rings.spawn(Hn.x, Hn.z, 3, this.cfg.lit, 0.5);
    m.particles.burst(Hn.x, 2.4, Hn.z, this.cfg.lit, 26, 6, 0.12, 0.6, 3);
    m.app.ui.multikill('STUNNED', null, 0.8);
    m.app.sfx.play('crit');
    this.onStun();
  }
  onStun() {}

  // Gather here is a flare of your light: it stuns the hunter if it is close, breaks the creepers round
  // you, and calms you a little
  gather() {
    const m = this.m, P = m.player, Hn = this.hunter;
    m.gatherCd = 10;
    m.gatherMax = 10;
    m.rings.spawn(P.x, P.z, 8, this.cfg.lit, 0.6);
    m.app.flash(0.25);
    if (!Hn.gone && this.canFlare() && Math.hypot(Hn.x - P.x, Hn.z - P.z) < 8) this.stunHunter();
    for (const e of m.enemies) if (!e.dead && e.type === 'creeper' && Math.hypot(e.x - P.x, e.z - P.z) < 7) m.kill(e, false);
    this.fear = Math.max(0, this.fear - 10);
    return true;
  }
  // (a hunter under the ground cannot be flared)
  canFlare() {
    return true;
  }

  updateCreepers(dt, play) {
    const m = this.m, P = m.player;
    const live = m.enemies.filter((e) => !e.dead && e.type === 'creeper');
    this.creepT -= dt;
    if (play && this.creepT <= 0 && live.length < 6) {
      this.creepT = rand(3, 5);
      const a = rand(0, TAU), r = rand(14, 20);
      const e = m.spawn('creeper', P.x + Math.cos(a) * r, P.z + Math.sin(a) * r);
      // (their touch is dealt here, under this world's name: none from the mission's own contact)
      if (e) {
        e.pdmg = e.dmg;
        e.dmg = 0;
      }
    }
    for (const e of live) {
      if (!play) continue;
      if ((e.x - P.x) ** 2 + (e.z - P.z) ** 2 < (e.r + 0.55) ** 2) {
        m.damagePlayer(e.pdmg || e.dmg, this.cfg.creeper);
        this.fear = Math.min(100, this.fear + FEAR_CREEP);
        m.particles.burst(e.x, 1, e.z, this.cfg.lit, 10, 3, 0.1, 0.5, 2);
        m.kill(e, false);
      } else if (this.inLight(e.x, e.z)) m.kill(e, false); // (a lit light breaks them)
    }
  }

  // ---------------------------------------------------------------- the mission asks
  check() {}

  // a revive after panic took you: calm again, and the hunter back in the far dark
  onRevive() {
    this.fear = 35;
    this.breakT = 0;
    this.fellToFear = false;
    const far = this.darkSpot(22), Hn = this.hunter;
    Hn.x = far.x;
    Hn.z = far.z;
    Hn.gone = 2;
    Hn.lunge = null;
    this.onCaught();
  }

  // the end screen: what took you down, in words a player can act on (health was not it, if fear was)
  recapText() {
    if (this.m.fled) return null;
    const one = oneOf(this.cfg), who = this.cfg.hunter.replace(/^The /, 'the ');
    if (this.fellToFear) return `<b>Your fear filled up.</b> Fear rises in the dark and when ${who} is near; a lit ${one} calms it. Your health was not the problem.`;
    return `<b>${this.cfg.hunter}</b> caught you ${this.catches} time${this.catches === 1 ? '' : 's'}.`;
  }

  tip(won) {
    if (won) return null;
    const one = oneOf(this.cfg);
    return this.fellToFear ? `Follow the arrows at your feet to a ${one} and stand in its circle until it lights: a lit ${one} calms your fear.` : this.cfg.how;
  }

  // ★★★ never caught, ★★ caught twice at most
  stars() {
    return this.catches === 0 ? 3 : this.catches <= 2 ? 2 : 1;
  }

  text() {
    return this.lit < this.sigils.length ? `LIGHT THE ${this.cfg.many.toUpperCase()}  ${this.lit}/${this.sigils.length}` : `REACH THE ${this.cfg.exit.toUpperCase()}`;
  }

  progress() {
    return { label: this.rift.visible ? `Every one of the ${this.cfg.many} lit · the ${this.cfg.exit} was open` : `Lit ${this.lit} of ${this.sigils.length} ${this.cfg.many}`, v: clamp((this.lit + (this.rift.visible ? 0.5 : 0)) / (this.sigils.length + 1), 0, 1) };
  }

  // the balance bot: it knows where the next light is only from the pings, as a player does; away
  // from the danger when it is close (a Light Step through the hunter when it is on top of you)
  botSteer(mv) {
    const m = this.m, P = m.player, Hn = this.hunter;
    if (this.pingShow > 0 || (this.lit >= this.sigils.length && this.rift.visible)) this.botTarget = this.target;
    const tg = this.botTarget;
    let fx = 0, fz = 0;
    if (tg) {
      const dx = tg.x - P.x, dz = tg.z - P.z, d = Math.hypot(dx, dz) || 1;
      fx = dx / d;
      fz = dz / d;
    }
    const T = this.botThreat();
    if (T) {
      const dx = P.x - T.x, dz = P.z - T.z, d = Math.hypot(dx, dz) || 0.1;
      const dHn = Math.hypot(P.x - Hn.x, P.z - Hn.z);
      if (dHn < 2.2 && !Hn.gone && this.canFlare() && !(m.dashCd > 0)) {
        mv.x = (P.x - Hn.x) / (dHn || 1);
        mv.z = (P.z - Hn.z) / (dHn || 1);
        m.dash();
        return true;
      }
      if (d < T.r) {
        fx += (dx / d) * (T.r - d) * 0.5;
        fz += (dz / d) * (T.r - d) * 0.5;
      }
    }
    const l = Math.hypot(fx, fz) || 1;
    mv.x = fx / l;
    mv.z = fz / l;
    if (this.fear > 80 && !(m.gatherCd > 0)) m.gather();
    return true;
  }

  // what the bot keeps away from: the hunter, unless it is gone or stunned
  botThreat() {
    const Hn = this.hunter;
    return !Hn.gone && Hn.stun <= 0 ? { x: Hn.x, z: Hn.z, r: 7 } : null;
  }

  dispose() {
    this.m.scene.remove(this.g);
    cleanupPanic();
  }
}

// ---------------------------------------------------------------- Earth: it hunts by sound
// It hears you move (a Light Step most of all) and goes where it last heard you, fast. Stand still
// and, unless it is right on you, it loses you and sniffs about there. It walks into torchlight.
class PanicEarth extends Panic {
  updateHunter(dt, d, lit, play) {
    const m = this.m, P = m.player, Hn = this.hunter;
    Hn.g.visible = !Hn.gone;
    if (Hn.gone > 0) {
      Hn.gone = Math.max(0, Hn.gone - dt);
      return;
    }
    this.eyeMat.color.copy(glow(this.cfg.eye, Hn.stun > 0 ? 0.6 : Hn.hunting ? 3.4 : 1.4));
    Hn.wait = Math.max(0, (Hn.wait || 0) - dt);
    if (!play || Hn.stun > 0 || Hn.wait > 0) return;
    if (!this.hinted && m.t > 7) {
      this.hinted = true;
      m.app.ui.banner('IT HUNTS BY SOUND', 'Stand still and it loses you · a Light Step is loud', 2.6);
    }
    // what it hears: your steps within 15 m, a Light Step within 34, anything within 4
    const moving = Math.hypot(P.vx || 0, P.vz || 0) > 0.6;
    this.still = moving || m.dashT > 0 ? 0 : (this.still || 0) + dt;
    // (a torch being lit crackles: it hears that from anywhere)
    if ((moving && d < 15) || (m.dashT > 0 && d < 34) || d < 4 || this.lightingNow) {
      Hn.heard = { x: P.x, z: P.z };
      if (!Hn.hunting) m.app.sfx.play('alarm');
      Hn.hunting = true;
    } else if (this.still > 1.2) Hn.hunting = false;
    let tx, tz, spd;
    if (Hn.heard) {
      tx = Hn.heard.x;
      tz = Hn.heard.z;
      spd = Hn.hunting ? this.baseSpeed() * 1.25 : 1.3;
      // (where it last heard you, and you quiet: it sniffs about)
      if (!Hn.hunting && Math.hypot(tx - Hn.x, tz - Hn.z) < 1.2) Hn.heard = { x: tx + rand(-7, 7), z: tz + rand(-7, 7) };
    } else {
      tx = Math.sin(m.t * 0.21) * 22;
      tz = Math.cos(m.t * 0.17) * 22;
      spd = 1.2;
    }
    this.stepToward(tx, tz, spd, dt, false);
    if (Math.hypot(tx - Hn.x, tz - Hn.z) > 0.3) Hn.yaw = Math.atan2(tx - Hn.x, tz - Hn.z);
    if (m.dashT > 0 && d < 2.4) return this.stunHunter();
    if (d < 1.4) this.caught();
  }

  onCaught() {
    this.hunter.heard = null;
    this.hunter.hunting = false;
  }

  hunterNear() {
    return !this.hunter.gone && !!this.hunter.hunting;
  }

  danger() {
    const Hn = this.hunter, P = this.m.player;
    return Hn.hunting && !Hn.gone && Math.hypot(Hn.x - P.x, Hn.z - P.z) < 14 ? '! It heard you: stand still!' : null;
  }

  // (eyes dim while it has lost you)
  eyeFlare() {
    const Hn = this.hunter;
    return Hn.stun > 0 ? 0.25 : Hn.hunting ? 0.95 : 0.35;
  }

  // the bot: still while it hunts close by but not on top of it (as a player learns to)
  botSteer(mv) {
    const Hn = this.hunter, P = this.m.player, d = Math.hypot(Hn.x - P.x, Hn.z - P.z);
    if (Hn.hunting && !Hn.gone && Hn.stun <= 0 && d > 4 && d < 11 && !this.inLight(P.x, P.z) && this.fear < 85) {
      mv.x = 0;
      mv.z = 0;
      return true;
    }
    return super.botSteer(mv);
  }
}

// ---------------------------------------------------------------- Mars: the Queen under the ground
// She moves under the dust toward you (it stirs where she goes). A red ring marks where she will
// burst up; then she stays up a moment (a Light Step through her stuns her) and goes under again.
// She cannot rise inside a lit hive lamp.
const RISE_WARN = 1.1, RISE_R = 2.6, UP_T = 2.4;
class PanicMars extends Panic {
  build() {
    super.build();
    Object.assign(this.hunter, { under: true, riseCd: 6, rise: null, upT: 0, y: -6 });
  }

  updateHunter(dt, d, lit, play) {
    const m = this.m, P = m.player, Hn = this.hunter;
    if (Hn.gone > 0) {
      Hn.gone = Math.max(0, Hn.gone - dt);
      Hn.under = true;
      Hn.rise = null;
    }
    Hn.g.visible = !Hn.under && !Hn.gone;
    Hn.y = Hn.under ? -6 : 0;
    this.eyeMat.color.copy(glow(this.cfg.eye, Hn.stun > 0 ? 0.6 : 2.8));
    Hn.wait = Math.max(0, (Hn.wait || 0) - dt);
    if (!play || Hn.stun > 0 || Hn.gone > 0) return;
    if (Hn.rise) {
      // the ring is marked: she bursts up there
      Hn.rise.t += dt;
      if (Hn.rise.t >= RISE_WARN) {
        Hn.under = false;
        Hn.y = 0;
        Hn.x = Hn.rise.x;
        Hn.z = Hn.rise.z;
        Hn.upT = UP_T;
        m.rings.spawn(Hn.x, Hn.z, RISE_R + 1, 0xff6a2a, 0.5);
        m.particles.burst(Hn.x, 0.8, Hn.z, 0xc08060, 40, 7, 0.2, 0.8, 4);
        m.shake = Math.max(m.shake, 0.5);
        m.app.sfx.play('boom');
        Hn.rise = null;
        if (Math.hypot(P.x - Hn.x, P.z - Hn.z) < RISE_R) this.caught(32);
      }
      return;
    }
    if (!Hn.under) {
      // up: she turns on you and crawls a little; touch her and she has you; then she goes under
      Hn.upT -= dt;
      Hn.yaw = Math.atan2(P.x - Hn.x, P.z - Hn.z);
      this.stepToward(P.x, P.z, 1.6, dt, true);
      if (m.dashT > 0 && d < 2.6) return this.stunHunter();
      if (d < 1.6) return this.caught();
      if (Hn.upT <= 0) this.dive();
      return;
    }
    if (Hn.wait > 0) return;
    // under: after you, under the dust (quick: nothing slows her down there)
    this.stepToward(P.x, P.z, this.baseSpeed() * 1.6, dt, false, true);
    Hn.yaw = Math.atan2(P.x - Hn.x, P.z - Hn.z);
    Hn.riseCd -= dt * (this.lightingNow ? 2 : 1); // (a lamp being lit draws her up quicker)
    if (Hn.riseCd <= 0 && d < 14 && !lit) {
      Hn.rise = { x: P.x, z: P.z, t: 0 };
      m.app.sfx.play('alarm');
    }
  }

  dive() {
    const Hn = this.hunter;
    Hn.under = true;
    Hn.riseCd = rand(3.2, 4.8);
    this.m.particles.burst(Hn.x, 0.5, Hn.z, 0xc08060, 24, 5, 0.18, 0.6, 3);
  }

  // after a stun she goes back under (the stun is her moment to dig)
  onStun() {
    this.hunter.upT = Math.min(this.hunter.upT, 0.01);
  }

  onCaught() {
    const Hn = this.hunter;
    Hn.under = true;
    Hn.rise = null;
    Hn.riseCd = 6;
  }

  canFlare() {
    return !this.hunter.under;
  }

  // (she frightens you once you can see her: up, or her ring marked round you; never unseen below)
  hunterNear() {
    const Hn = this.hunter;
    return !Hn.gone && (!Hn.under || !!Hn.rise);
  }

  danger() {
    return this.hunter.rise ? '! Red ring: get out of it!' : null;
  }

  eyesShown() {
    return !this.hunter.gone && !this.hunter.under;
  }

  // the dust over her as she moves under, and the ring where she will rise
  overlay(D) {
    const Hn = this.hunter, c = D.c, t = this.m.clock;
    if (Hn.under && !Hn.gone && !Hn.rise) {
      // a mound of stirring dust over her, and grit thrown up round it
      const o = D.scr(Hn.x, 0.2, Hn.z), R = D.radius(Hn.x, Hn.z, 1.6);
      if (!o.behind && Number.isFinite(R) && R > 0.5) {
        const g = c.createRadialGradient(o.x, o.y, 0, o.x, o.y, R);
        g.addColorStop(0, `rgba(220,140,90,${0.45 + 0.1 * Math.sin(t * 9)})`);
        g.addColorStop(1, 'rgba(220,140,90,0)');
        c.fillStyle = g;
        c.beginPath();
        c.ellipse(o.x, o.y, R, R * 0.6, 0, 0, TAU);
        c.fill();
      }
      for (let i = 0; i < 8; i++) {
        const a = t * 3 + i * 0.8, rr = 0.9 + 0.5 * Math.sin(t * 5 + i), p = D.scr(Hn.x + Math.cos(a) * rr, 0.3 + 0.3 * Math.abs(Math.sin(t * 6 + i)), Hn.z + Math.sin(a) * rr);
        if (p.behind) continue;
        c.fillStyle = `rgba(235,165,110,${0.5 + 0.2 * Math.sin(t * 7 + i)})`;
        c.beginPath();
        c.arc(p.x, p.y, 1.5, 0, TAU);
        c.fill();
      }
    }
    if (Hn.rise) {
      const p = D.scr(Hn.rise.x, 0.1, Hn.rise.z), R = D.radius(Hn.rise.x, Hn.rise.z, RISE_R);
      if (!p.behind && Number.isFinite(R)) {
        const k = Hn.rise.t / RISE_WARN;
        c.fillStyle = `rgba(255,50,40,${0.12 + 0.18 * k})`;
        c.strokeStyle = `rgba(255,70,60,${0.6 + 0.4 * Math.sin(t * 20)})`;
        c.lineWidth = 1.5;
        c.beginPath();
        c.arc(p.x, p.y, R, 0, TAU);
        c.fill();
        c.stroke();
      }
    }
  }

  // the bot: out of the marked ring first
  botThreat() {
    const Hn = this.hunter;
    if (Hn.rise) return { x: Hn.rise.x, z: Hn.rise.z, r: RISE_R + 2.5 };
    if (!Hn.under && !Hn.gone && Hn.stun <= 0) return { x: Hn.x, z: Hn.z, r: 6 };
    return null;
  }
}

// ---------------------------------------------------------------- Venus: the hound in the hot fog
// No black here: thick hot fog, and the heat frightens too. The hound is only a shimmer in it until
// it is close; it strikes (its shimmer flares first), then melts back into the fog.
const STRIKE_WARN = 0.75, STRIKE_T = 0.5, SEEN_R = 5.5;
class PanicVenus extends Panic {
  extraFear() {
    return 1.9; // (the heat)
  }

  updateHunter(dt, d, lit, play) {
    const m = this.m, P = m.player, Hn = this.hunter;
    if (Hn.gone > 0) {
      Hn.gone = Math.max(0, Hn.gone - dt);
      Hn.g.visible = false;
      Hn.strike = Hn.back = null;
      return;
    }
    Hn.g.visible = d < SEEN_R || !!(Hn.strike && Hn.strike.t >= STRIKE_WARN);
    this.eyeMat.color.copy(glow(this.cfg.eye, Hn.stun > 0 ? 0.6 : 2.6));
    Hn.wait = Math.max(0, (Hn.wait || 0) - dt);
    if (!play || Hn.stun > 0 || Hn.wait > 0) {
      Hn.strike = null;
      return;
    }
    Hn.strikeCd = (Hn.strikeCd ?? 3.5) - dt * (this.lightingNow ? 2 : 1); // (a lamp being lit draws it in)
    if (Hn.strike) {
      const S = Hn.strike;
      S.t += dt;
      if (S.t >= STRIKE_WARN) {
        // the strike: along the line it marked, very fast
        const k = Math.min(1, (S.t - STRIKE_WARN) / STRIKE_T);
        Hn.x = S.x0 + (S.tx - S.x0) * k;
        Hn.z = S.z0 + (S.tz - S.z0) * k;
        if (m.dashT > 0 && Math.hypot(P.x - Hn.x, P.z - Hn.z) < 2.4) {
          Hn.strike = null;
          return this.stunHunter();
        }
        if (Math.hypot(P.x - Hn.x, P.z - Hn.z) < 1.5) {
          Hn.strike = null;
          return this.caught(24);
        }
        if (k >= 1) {
          Hn.strike = null;
          Hn.strikeCd = rand(3.5, 5);
          Hn.back = this.darkSpot(14); // (back into the fog)
        }
      }
      return;
    }
    if (m.dashT > 0 && d < 2.4) return this.stunHunter();
    if (Hn.back) {
      this.stepToward(Hn.back.x, Hn.back.z, 6.5, dt, true);
      Hn.yaw = Math.atan2(Hn.back.x - Hn.x, Hn.back.z - Hn.z);
      if (Math.hypot(Hn.back.x - Hn.x, Hn.back.z - Hn.z) < 1) Hn.back = null;
      return;
    }
    // circling in the fog, drawing in
    const ang = Math.atan2(Hn.x - P.x, Hn.z - P.z) + dt * 0.5, want = Math.max(6.5, d - 2);
    this.stepToward(P.x + Math.sin(ang) * want, P.z + Math.cos(ang) * want, this.baseSpeed() * 1.3, dt, true);
    Hn.yaw = Math.atan2(P.x - Hn.x, P.z - Hn.z);
    if (Hn.strikeCd <= 0 && d < 14 && !lit) {
      // it marks the line through where you stand, a little past you
      const ux = (P.x - Hn.x) / (d || 1), uz = (P.z - Hn.z) / (d || 1);
      Hn.strike = { t: 0, x0: Hn.x, z0: Hn.z, tx: P.x + ux * 3, tz: P.z + uz * 3 };
      m.app.sfx.play('alarm');
    }
    if (d < 1.4) this.caught(24);
  }

  eyesShown() {
    const Hn = this.hunter, P = this.m.player;
    return !Hn.gone && (Math.hypot(Hn.x - P.x, Hn.z - P.z) < SEEN_R || !!Hn.strike);
  }

  danger() {
    const S = this.hunter.strike;
    return S && S.t < STRIKE_WARN ? '! Its line flares: step off it!' : null;
  }

  // the heat shimmer where the hound is (brighter as it is about to strike), and the line it will take
  overlay(D) {
    const Hn = this.hunter, P = this.m.player, c = D.c, t = this.m.clock;
    if (Hn.gone) return;
    const d = Math.hypot(Hn.x - P.x, Hn.z - P.z);
    const warn = Hn.strike && Hn.strike.t < STRIKE_WARN ? 1 : 0;
    if (warn) {
      const a = D.scr(Hn.strike.x0, 0.3, Hn.strike.z0), b = D.scr(Hn.strike.tx, 0.3, Hn.strike.tz);
      if (!a.behind && !b.behind) {
        c.strokeStyle = `rgba(255,120,60,${0.35 + 0.35 * Math.sin(t * 24)})`;
        c.lineWidth = 2;
        c.beginPath();
        c.moveTo(a.x, a.y);
        c.lineTo(b.x, b.y);
        c.stroke();
      }
    }
    if (d > 20) return;
    const p = D.scr(Hn.x, 1.2, Hn.z), R = D.radius(Hn.x, Hn.z, 1.4);
    if (p.behind || !Number.isFinite(R)) return;
    const A = (0.32 + 0.5 * warn) * (1 - d / 20) ** 0.6;
    for (let i = 0; i < 3; i++) {
      const r = R * (0.6 + 0.25 * i) * (1 + 0.08 * Math.sin(t * 13 + i * 2));
      c.strokeStyle = `rgba(255,${warn ? 120 : 236},${warn ? 60 : 190},${A})`;
      c.lineWidth = 1.5;
      c.beginPath();
      c.ellipse(p.x, p.y, r, r * 1.6, 0, 0, TAU);
      c.stroke();
    }
  }

  // the bot: off the marked line, else away from the shimmer
  botThreat() {
    const Hn = this.hunter, P = this.m.player;
    if (Hn.strike) {
      // the nearest point of the line to the hero
      const S = Hn.strike, lx = S.tx - S.x0, lz = S.tz - S.z0, L = lx * lx + lz * lz || 1;
      const k = clamp(((P.x - S.x0) * lx + (P.z - S.z0) * lz) / L, 0, 1);
      return { x: S.x0 + lx * k, z: S.z0 + lz * k, r: 3.5 };
    }
    return !Hn.gone && Hn.stun <= 0 ? { x: Hn.x, z: Hn.z, r: 6 } : null;
  }
}

// ---------------------------------------------------------------- Maldek: the Engine's pull
// The Grieving Engine is slow, but now and then it pulls (a violet ring closes on it first): run
// against it. It cannot pull you while you stand in a lit grave light. False eyes watch from the
// dark, and fade when you come near.
const PULL_WARN = 1.2, PULL_T = 2.4, PULL_SPD = 4.0;
class PanicMaldek extends Panic {
  build() {
    super.build();
    this.decoys = Array.from({ length: 4 }, () => ({ ...this.decoySpot(), ph: rand(0, TAU), fade: 1 }));
  }

  // a false pair of eyes: at the edge of your light, where you can see them (7 to 11 m), never in a
  // lit grave light
  decoySpot() {
    const P = this.m.player;
    for (let k = 0; k < 30; k++) {
      const a = rand(0, TAU), r = rand(7, 11), x = clamp(P.x + Math.cos(a) * r, -34, 34), z = clamp(P.z + Math.sin(a) * r, -34, 34);
      if (!this.inLight(x, z)) return { x, z };
    }
    return { x: P.x + 9, z: P.z };
  }

  updateHunter(dt, d, lit, play) {
    const m = this.m, P = m.player, Hn = this.hunter;
    // the false eyes drift, and are nothing when you come near
    for (const e of this.decoys) {
      e.ph += dt * 0.3;
      e.x += Math.sin(e.ph) * dt * 0.6;
      e.z += Math.cos(e.ph * 0.8) * dt * 0.6;
      // (come within 5 m and they are nothing; left far behind, they find you again)
      const de = Math.hypot(e.x - P.x, e.z - P.z), near = de < 5;
      e.fade = clamp(e.fade + (near ? -dt * 2 : dt * 0.4), 0, 1);
      if (e.fade <= 0 || de > 14) Object.assign(e, this.decoySpot(), { fade: Math.min(e.fade, 0) });
    }
    Hn.g.visible = !Hn.gone;
    if (Hn.gone > 0) {
      Hn.gone = Math.max(0, Hn.gone - dt);
      Hn.pull = null;
      return;
    }
    this.eyeMat.color.copy(glow(this.cfg.eye, Hn.stun > 0 ? 0.6 : Hn.pull ? 3.6 : 2.4));
    Hn.wait = Math.max(0, (Hn.wait || 0) - dt);
    if (!play || Hn.stun > 0 || Hn.wait > 0) {
      Hn.pull = null;
      Hn.yaw = Math.atan2(P.x - Hn.x, P.z - Hn.z);
      return;
    }
    Hn.pullCd = (Hn.pullCd ?? 6) - dt * (this.lightingNow ? 2 : 1); // (a grave light being lit wakes its pull)
    if (!Hn.pull && Hn.pullCd <= 0 && d < 22 && !lit) {
      Hn.pull = { t: 0 };
      m.app.sfx.play('alarm');
    }
    if (Hn.pull) {
      Hn.pull.t += dt;
      if (Hn.pull.t >= PULL_WARN + PULL_T) {
        Hn.pull = null;
        Hn.pullCd = rand(5.5, 8);
      }
    }
    this.stepToward(P.x, P.z, 2.5 + 0.3 * this.lit, dt, true);
    Hn.yaw = Math.atan2(P.x - Hn.x, P.z - Hn.z);
    if (m.dashT > 0 && d < 2.6) return this.stunHunter();
    if (d < 1.6) this.caught();
  }

  onStun() {
    this.hunter.pull = null;
  }

  danger() {
    return this.hunter.pull ? '! It is pulling you in: run the other way!' : null;
  }

  // the pull drags the hero toward the Engine (not in a lit grave light); mission.js calls it after
  // the hero's own move each frame
  pullPlayer(P, dt) {
    const Hn = this.hunter;
    if (!Hn.pull || Hn.pull.t < PULL_WARN || Hn.gone || Hn.stun > 0 || P.dead || this.m.phase !== 'play' || this.inLight(P.x, P.z)) return;
    const dx = Hn.x - P.x, dz = Hn.z - P.z, d = Math.hypot(dx, dz) || 1;
    if (d < 0.5) return;
    P.x += (dx / d) * PULL_SPD * dt;
    P.z += (dz / d) * PULL_SPD * dt;
  }

  overlay(D) {
    const c = D.c, t = this.m.clock, Hn = this.hunter, s = this.eyeS;
    for (const e of this.decoys) {
      const a = 0.8 * e.fade * (0.65 + 0.35 * Math.sin(t * 2 + e.ph));
      for (const k of [-1, 1]) D.eye(e.x + k * s, this.eyeY, e.z, this.cfg.eyeRGB, 1.6, a);
    }
    if (Hn.pull && !Hn.gone) {
      const k = Math.min(1, Hn.pull.t / PULL_WARN), p = D.scr(Hn.x, 0.2, Hn.z), R = D.radius(Hn.x, Hn.z, 2 + 10 * (1 - k));
      if (!p.behind && Number.isFinite(R)) {
        c.strokeStyle = `rgba(181,155,255,${0.35 + 0.4 * k})`;
        c.lineWidth = 1.5;
        c.beginPath();
        c.arc(p.x, p.y, R, 0, TAU);
        c.stroke();
      }
    }
  }

  botThreat() {
    const Hn = this.hunter;
    return !Hn.gone && Hn.stun <= 0 ? { x: Hn.x, z: Hn.z, r: Hn.pull ? 14 : 7 } : null;
  }
}

// ---------------------------------------------------------------- Orion: the Jailer's searchlight
// The Jailer walks its rounds through the hold, its searchlight sweeping ahead of it (the beam cuts
// the dark: you see where it looks). Stand in the beam and it sees you: it charges.
const BEAM_L = 15, BEAM_A = 0.42, SEEN_T = 0.45, CHARGE_T = 2.8;
class PanicOrion extends Panic {
  updateHunter(dt, d, lit, play) {
    const m = this.m, P = m.player, Hn = this.hunter;
    Hn.g.visible = !Hn.gone;
    if (Hn.gone > 0) {
      Hn.gone = Math.max(0, Hn.gone - dt);
      Hn.charge = 0;
      Hn.seen = 0;
      return;
    }
    this.eyeMat.color.copy(glow(this.cfg.eye, Hn.stun > 0 ? 0.6 : Hn.charge > 0 ? 4 : 2.4));
    Hn.wait = Math.max(0, (Hn.wait || 0) - dt);
    if (!play || Hn.stun > 0) return;
    // in the beam? (not in a lit lock's light)
    const dx = P.x - Hn.x, dz = P.z - Hn.z, ang = Math.atan2(dx, dz);
    const diff = Math.abs((((ang - Hn.yaw) % TAU) + TAU * 1.5) % TAU - Math.PI);
    const inBeam = d < BEAM_L && diff < BEAM_A && !lit;
    // (after a charge it has lost you for a moment: a sighting cannot chain into the next)
    Hn.blind = Math.max(0, (Hn.blind || 0) - dt);
    Hn.seen = inBeam && !Hn.blind ? (Hn.seen || 0) + dt : Math.max(0, (Hn.seen || 0) - dt * 2);
    if (Hn.seen >= SEEN_T && !(Hn.charge > 0)) {
      Hn.charge = CHARGE_T;
      this.fear = Math.min(100, this.fear + 8);
      m.app.ui.banner('SEEN', 'The Jailer charges · get out of its sight', 1.2);
      m.app.sfx.play('alarm');
    }
    if (Hn.charge > 0) {
      Hn.charge -= dt;
      Hn.yaw = ang;
      this.stepToward(P.x, P.z, this.baseSpeed() * 1.8, dt, true);
      // (it loses you if you reach a light)
      if (lit) Hn.charge = Math.min(Hn.charge, 0.3);
      if (Hn.charge <= 0) {
        Hn.blind = 2.5;
        Hn.way = null;
      }
    } else {
      // its rounds: past the locks still shut (where you must go), now and then toward where you are,
      // the beam sweeping side to side as it walks; a lock being opened, it comes to see
      if (this.lightingNow && !Hn.toLock) {
        Hn.toLock = true;
        Hn.way = { x: P.x, z: P.z };
      } else if (!this.lightingNow) Hn.toLock = false;
      if (!Hn.way || Math.hypot(Hn.way.x - Hn.x, Hn.way.z - Hn.z) < 1.5) {
        const shut = this.sigils.filter((q) => !q.lit), to = shut.length ? shut[Math.floor(rand(0, shut.length))] : this.rift.visible ? { x: this.rift.position.x, z: this.rift.position.z } : null;
        const near = !to || Math.random() < 0.35, a = rand(0, TAU), r = near ? rand(3, 8) : SIGIL_R + rand(2, 5);
        const cx = near ? P.x : to.x, cz = near ? P.z : to.z;
        Hn.way = { x: clamp(cx + Math.cos(a) * r, -33, 33), z: clamp(cz + Math.sin(a) * r, -33, 33) };
      }
      const base = Math.atan2(Hn.way.x - Hn.x, Hn.way.z - Hn.z);
      Hn.yaw = base + Math.sin(m.clock * 1.1) * 0.8;
      if (Hn.wait <= 0) this.stepToward(Hn.way.x, Hn.way.z, 3 + 0.25 * this.lit, dt, true);
    }
    if (m.dashT > 0 && d < 2.4) return this.stunHunter();
    if (d < 1.4) this.caught();
  }

  onStun() {
    Object.assign(this.hunter, { charge: 0, seen: 0, blind: 2.5, way: null });
  }
  onCaught() {
    Object.assign(this.hunter, { charge: 0, seen: 0, blind: 2.5, way: null });
  }

  hunterNear() {
    const Hn = this.hunter;
    return !Hn.gone && (Hn.charge > 0 || (Hn.seen || 0) > 0);
  }

  danger() {
    return (this.hunter.seen || 0) > 0 ? '! The searchlight: get out of its beam!' : null;
  }

  beam(D) {
    const Hn = this.hunter;
    if (Hn.gone || Hn.stun > 0) return null;
    const at = (a, L) => D.scr(Hn.x + Math.sin(Hn.yaw + a) * L, 0.5, Hn.z + Math.cos(Hn.yaw + a) * L);
    const o = D.scr(Hn.x, 0.5, Hn.z), l = at(-BEAM_A, BEAM_L), r = at(BEAM_A, BEAM_L), f = at(0, BEAM_L);
    return o.behind || l.behind || r.behind || f.behind ? null : { o, l, r, f };
  }

  // its beam cuts the dark
  holes(D) {
    const B = this.beam(D), c = D.c;
    if (!B) return;
    const g = c.createLinearGradient(B.o.x, B.o.y, B.f.x, B.f.y);
    g.addColorStop(0, 'rgba(0,0,0,0.92)');
    g.addColorStop(1, 'rgba(0,0,0,0.2)');
    c.fillStyle = g;
    c.beginPath();
    c.moveTo(B.o.x, B.o.y);
    c.lineTo(B.l.x, B.l.y);
    c.lineTo(B.r.x, B.r.y);
    c.closePath();
    c.fill();
  }

  // a cold tint over the beam, red while it charges
  overlay(D) {
    const B = this.beam(D), c = D.c;
    if (!B) return;
    c.fillStyle = this.hunter.charge > 0 ? 'rgba(255,60,80,0.14)' : 'rgba(150,200,255,0.1)';
    c.beginPath();
    c.moveTo(B.o.x, B.o.y);
    c.lineTo(B.l.x, B.l.y);
    c.lineTo(B.r.x, B.r.y);
    c.closePath();
    c.fill();
  }

  // the bot: away from the Jailer and out of the line it looks along
  botThreat() {
    const Hn = this.hunter;
    if (Hn.gone || Hn.stun > 0) return null;
    return { x: Hn.x + Math.sin(Hn.yaw) * 5, z: Hn.z + Math.cos(Hn.yaw) * 5, r: Hn.charge > 0 ? 10 : 7 };
  }
}

// ---------------------------------------------------------------- Saturn: the Shepherd's ring
// The Shepherd runs round the middle of the rings on a ring of its own, faster than you can run, and
// its ring creeps toward the one you stand on (quicker while you light a lantern: it hears it). Its
// ring glows faintly on the ground, and brightly just ahead of it. You cannot outrun it along its
// ring: step off it, in or out, as it comes round. A lit lantern's light is safe: there it cannot
// see you, and its ring stops creeping.
const LANE_W = 1.6, SHEP_V = 10, SHEP_W = 1.25, CREEP_V = 1.5, WARN_A = 1.15;
class PanicSaturn extends Panic {
  build() {
    super.build();
    const Hn = this.hunter;
    Hn.r = clamp(Math.hypot(Hn.x, Hn.z), 8, 30);
    Hn.ang = Math.atan2(Hn.z, Hn.x);
    Hn.dir = Math.random() < 0.5 ? 1 : -1;
  }

  // how far round its ring the Shepherd is behind you (0 when level with you, up to a full turn)
  behind() {
    const P = this.m.player, Hn = this.hunter, a = Math.atan2(P.z, P.x);
    return ((((a - Hn.ang) * Hn.dir) % TAU) + TAU) % TAU;
  }

  onLane() {
    const P = this.m.player;
    return Math.abs(Math.hypot(P.x, P.z) - this.hunter.r) < LANE_W;
  }

  updateHunter(dt, d, lit, play) {
    const m = this.m, P = m.player, Hn = this.hunter;
    Hn.g.visible = !Hn.gone;
    if (Hn.gone > 0) {
      Hn.gone = Math.max(0, Hn.gone - dt);
      Hn.warn = false;
      return;
    }
    Hn.y = 0.3 + Math.sin(m.clock * 3) * 0.15;
    Hn.wait = Math.max(0, (Hn.wait || 0) - dt);
    // (stunned, or still watching from the dark: it stands on its ring)
    if (!play || Hn.stun > 0 || Hn.wait > 0) {
      Hn.warn = false;
      return;
    }
    // round its ring: as fast along it at any size (but never a dizzying spin near the middle)
    const v = SHEP_V + 0.3 * this.lit + (this.lightingNow ? 1.2 : 0);
    Hn.ang += Hn.dir * Math.min(SHEP_W, v / Math.max(3, Hn.r)) * dt;
    // its ring creeps toward yours (not while you stand in a lantern's light)
    const rP = Math.hypot(P.x, P.z);
    if (!lit) {
      const step = CREEP_V * (this.lightingNow ? 2 : 1) * dt, dr = clamp(rP, 3, 33) - Hn.r;
      Hn.r += clamp(dr, -step, step);
    }
    Hn.x = Math.cos(Hn.ang) * Hn.r;
    Hn.z = Math.sin(Hn.ang) * Hn.r;
    Hn.yaw = Math.atan2(-Math.sin(Hn.ang) * Hn.dir, Math.cos(Hn.ang) * Hn.dir);
    // coming round on your ring: its eyes flare, the guide warns
    const warn = !lit && this.onLane() && this.behind() < WARN_A;
    if (warn && !Hn.warn) m.app.sfx.play('alarm');
    Hn.warn = warn;
    if (m.dashT > 0 && d < 2.4) return this.stunHunter();
    if (d < 1.5 && !lit) this.caught();
  }

  // after it catches you (or a revive): it carries on from where it went, its ring wide of yours
  onCaught() {
    const Hn = this.hunter;
    Hn.r = clamp(Math.hypot(Hn.x, Hn.z), 8, 30);
    Hn.ang = Math.atan2(Hn.z, Hn.x);
    Hn.warn = false;
  }

  danger() {
    return this.hunter.warn ? '! The Shepherd comes round: step off its ring!' : null;
  }

  eyeFlare() {
    const Hn = this.hunter;
    return Hn.warn ? 1 : Hn.stun > 0 ? 0.25 : 0.75;
  }

  // its ring on the ground: faint all round, bright just ahead of it (red while it comes for you)
  overlay(D) {
    const Hn = this.hunter, c = D.c;
    if (Hn.gone || this.warm > 0) return;
    const ring = (a0, a1, n) => {
      let open = false;
      c.beginPath();
      for (let i = 0; i <= n; i++) {
        const a = a0 + ((a1 - a0) * i) / n, p = D.scr(Math.cos(a) * Hn.r, 0.1, Math.sin(a) * Hn.r);
        if (p.behind) {
          open = false;
          continue;
        }
        if (open) c.lineTo(p.x, p.y);
        else c.moveTo(p.x, p.y);
        open = true;
      }
      c.stroke();
    };
    // (strong enough to read on a phone: the dark is drawn at a quarter of the screen and stretched)
    c.lineWidth = 1.2;
    c.strokeStyle = 'rgba(170,215,255,0.3)';
    ring(0, TAU, 72);
    if (Hn.stun > 0) return;
    c.lineWidth = 2;
    c.strokeStyle = Hn.warn ? 'rgba(255,90,110,0.7)' : 'rgba(170,235,255,0.5)';
    ring(Hn.ang, Hn.ang + Hn.dir * 1.2, 20);
  }

  // the bot: away from where the Shepherd will be in a moment, off its ring
  botThreat() {
    const Hn = this.hunter;
    if (Hn.gone || Hn.stun > 0) return null;
    const a = Hn.ang + Hn.dir * 0.5;
    return { x: Math.cos(a) * Hn.r, z: Math.sin(a) * Hn.r, r: Hn.warn ? 7 : 4.5 };
  }
}

// ---------------------------------------------------------------- Nibiru: the Follower in your steps
// Your footsteps glow behind you, and the Follower walks along them, every one, a little slower than
// you run. Stand still (to light a brazier) and it closes in. Cross your own trail where it can reach
// it and it takes the shortcut, straight to where you went next. It cannot step into a lit brazier's
// light: there it waits at the edge.
const STEP_GAP = 0.6, CUT_R = 2.6, CUT_AHEAD = 12, TRAIL_MAX = 3000, BEHIND = 7;
class PanicNibiru extends Panic {
  build() {
    super.build();
    this.trail = [{ x: this.m.player.x, z: this.m.player.z }];
    this.hunter.k = 0;
    this.cutT = 0;
    this.hunter.wait = 4; // (a head start: it comes out of the dark onto your first steps)
  }

  // its speed along your steps: slower than you run, quicker with each brazier lit and as time drags,
  // and quicker still while you light one (it hears it)
  baseSpeed() {
    return (6.6 + 0.35 * this.lit + Math.min(1.2, this.m.t * 0.006)) * (this.lightingNow ? 1.35 : 1);
  }

  updateHunter(dt, d, lit, play) {
    const m = this.m, P = m.player, Hn = this.hunter, T = this.trail;
    // your steps, as you make them
    const last = T[T.length - 1];
    if (play && Math.hypot(P.x - last.x, P.z - last.z) > STEP_GAP) {
      T.push({ x: P.x, z: P.z });
      if (T.length > TRAIL_MAX) {
        const cut = T.length - TRAIL_MAX;
        T.splice(0, cut);
        Hn.k = Math.max(0, Hn.k - cut);
      }
    }
    Hn.g.visible = !Hn.gone;
    if (Hn.gone > 0) {
      Hn.gone = Math.max(0, Hn.gone - dt);
      Hn.warn = false;
      return;
    }
    this.eyeMat.color.copy(glow(this.cfg.eye, Hn.stun > 0 ? 0.6 : Hn.warn ? 4 : 2.4));
    Hn.wait = Math.max(0, (Hn.wait || 0) - dt);
    if (!play || Hn.stun > 0 || Hn.wait > 0) {
      Hn.warn = false;
      return;
    }
    // the shortcut: a step of yours further on, within its reach (you crossed your trail by it)
    this.cutT -= dt;
    if (this.cutT <= 0) {
      this.cutT = 0.25;
      for (let j = T.length - 1; j > Hn.k + CUT_AHEAD; j--) {
        if (Math.hypot(T[j].x - Hn.x, T[j].z - Hn.z) < CUT_R) {
          Hn.k = j;
          m.app.sfx.play('alarm');
          this.coach('cut', '! You crossed your trail: it took the shortcut!', 3, true, 8, 3);
          break;
        }
      }
    }
    // along your steps (none ahead: straight at you)
    let budget = this.baseSpeed() * dt;
    for (let n = 0; budget > 1e-4 && n < 40; n++) {
      const to = Hn.k < T.length ? T[Hn.k] : { x: P.x, z: P.z };
      const dd = Math.hypot(to.x - Hn.x, to.z - Hn.z);
      if (Hn.k < T.length && dd <= Math.max(budget, 0.5)) {
        budget -= Math.min(dd, budget);
        Hn.k++;
        continue;
      }
      const before = { x: Hn.x, z: Hn.z };
      this.stepToward(to.x, to.z, budget / dt, dt, true);
      // (a step it cannot reach, in a lit brazier's light or hard by a rock it keeps clear of: it
      // skips on to the next)
      if (Hn.k < T.length && Math.hypot(Hn.x - before.x, Hn.z - before.z) < budget * 0.2) Hn.k++;
      break;
    }
    if (d > 0.01) Hn.yaw = Math.atan2(P.x - Hn.x, P.z - Hn.z);
    const w = !lit && d < BEHIND;
    if (w && !Hn.warn) m.app.sfx.play('alarm');
    Hn.warn = w;
    if (m.dashT > 0 && d < 2.4) return this.stunHunter();
    if (d < 1.4 && !lit) this.caught();
  }

  // after it catches you (or a revive): it comes back onto your trail some way behind you
  onCaught() {
    const Hn = this.hunter;
    Hn.k = Math.max(0, this.trail.length - 45);
    Hn.warn = false;
  }

  danger() {
    return this.hunter.warn ? '! It is right behind you in your steps: keep moving!' : null;
  }

  eyeFlare() {
    const Hn = this.hunter;
    return Hn.warn ? 1 : Hn.stun > 0 ? 0.25 : 0.75;
  }

  // your steps glow behind you: the way it will come (the last ones brightest)
  overlay(D) {
    const T = this.trail, Hn = this.hunter, c = D.c;
    if (this.warm > 0 || !T || T.length < 2) return;
    const from = Math.max(Hn.gone ? 0 : Hn.k, T.length - 220);
    for (let j = from; j < T.length; j += 2) {
      const p = D.scr(T[j].x, 0.1, T[j].z);
      if (p.behind) continue;
      const a = 0.22 + 0.5 * ((j - from) / Math.max(1, T.length - from));
      c.fillStyle = `rgba(255,130,90,${a.toFixed(3)})`;
      c.fillRect(p.x - 1.2, p.y - 1.2, 2.4, 2.4);
    }
  }

  // the bot: away from the Follower (it walks your steps, so the bot keeps going)
  botThreat() {
    const Hn = this.hunter;
    return !Hn.gone && Hn.stun <= 0 ? { x: Hn.x, z: Hn.z, r: 6 } : null;
  }
}

// ---------------------------------------------------------------- the Pleiades: your Reflection
// A mirror stands in the hall, its line glowing on the floor, and it slowly turns round the middle at
// a distance (MIRROR_OFF), as a door turns round its post: the middle, where you start, is never on its
// line. Across it stands your Reflection, a copy of you in glass: wherever you are, it is your mirror
// image, so it moves as you move. The nearer you are to the mirror's line, the nearer your copy; where
// the line reaches you, so does it. The mirror turns quicker as the starlamps are lit, and quicker
// still while you light one (it hears it). In a lit starlamp's light your copy cannot touch you.
const MIRROR_W = 0.2, MIRROR_LIT = 0.04, MIRROR_CALL = 2.2, MIRROR_OFF = 9, REACH = 2.4, NEAR_LINE = 7;
class PanicPleiades extends Panic {
  build() {
    super.build();
    const P = this.m.player;
    // (theta: the way the mirror faces from the middle; its line stands MIRROR_OFF out that way)
    this.theta = rand(0, TAU);
    this.spin = Math.random() < 0.5 ? 1 : -1;
  }

  // your mirror image across the mirror's line (the points MIRROR_OFF out along theta's way)
  reflect(x, z) {
    const nx = Math.cos(this.theta), nz = Math.sin(this.theta), k = x * nx + z * nz - MIRROR_OFF;
    return { x: x - 2 * k * nx, z: z - 2 * k * nz };
  }

  updateHunter(dt, d, lit, play) {
    const m = this.m, P = m.player, Hn = this.hunter;
    Hn.g.visible = !Hn.gone;
    if (Hn.gone > 0) {
      Hn.gone = Math.max(0, Hn.gone - dt);
      Hn.warn = false;
      return;
    }
    this.eyeMat.color.copy(glow(this.cfg.eye, Hn.stun > 0 ? 0.6 : Hn.warn ? 4 : 2.4));
    Hn.wait = Math.max(0, (Hn.wait || 0) - dt);
    // the mirror turns (not while your copy is stunned, nor before it has woken)
    if (play && Hn.stun <= 0 && Hn.wait <= 0) this.theta += this.spin * (MIRROR_W + MIRROR_LIT * this.lit) * (this.lightingNow ? MIRROR_CALL : 1) * dt;
    // your copy: your mirror image, kept inside the hall
    const R = this.reflect(P.x, P.z), r = Math.hypot(R.x, R.z);
    Hn.x = r > 35 ? (R.x * 35) / r : R.x;
    Hn.z = r > 35 ? (R.z * 35) / r : R.z;
    Hn.yaw = Math.atan2(P.x - Hn.x, P.z - Hn.z);
    if (!play || Hn.stun > 0 || Hn.wait > 0) {
      Hn.warn = false;
      return;
    }
    const w = !lit && d < NEAR_LINE;
    if (w && !Hn.warn) m.app.sfx.play('alarm');
    Hn.warn = w;
    if (m.dashT > 0 && d < 2.8) return this.stunHunter();
    if (d < REACH && !lit) this.caught();
  }

  // after it catches you (or a revive): the mirror swings round to the far side, your copy far again
  onCaught() {
    this.theta += Math.PI;
    this.hunter.warn = false;
  }

  danger() {
    return this.hunter.warn ? '! The mirror turns to you: step off its line!' : null;
  }

  eyeFlare() {
    const Hn = this.hunter;
    return Hn.warn ? 1 : Hn.stun > 0 ? 0.25 : 0.75;
  }

  // the mirror's line across the floor, bright where it is near you (red while your copy reaches)
  overlay(D) {
    if (this.warm > 0) return;
    const c = D.c, nx = Math.cos(this.theta), nz = Math.sin(this.theta), Hn = this.hunter;
    // (the line: through the point MIRROR_OFF out along theta, running across that way)
    const bx = nx * MIRROR_OFF, bz = nz * MIRROR_OFF, ux = -nz, uz = nx;
    const a = D.scr(bx - ux * 36, 0.1, bz - uz * 36), b = D.scr(bx + ux * 36, 0.1, bz + uz * 36), o = D.scr(bx, 0.1, bz);
    // (a point behind the camera cannot be drawn to: the line then runs from the middle to the end in view)
    const ends = [a, b].filter((p) => !p.behind);
    if (!ends.length) return;
    const from = ends.length === 2 ? a : o.behind ? null : o, to = ends.length === 2 ? b : ends[0];
    if (!from) return;
    c.lineCap = 'round';
    c.lineWidth = 3;
    c.strokeStyle = 'rgba(159,196,255,0.16)';
    c.beginPath();
    c.moveTo(from.x, from.y);
    c.lineTo(to.x, to.y);
    c.stroke();
    c.lineWidth = 1.4;
    c.strokeStyle = Hn.warn ? 'rgba(255,90,120,0.75)' : 'rgba(223,232,255,0.55)';
    c.beginPath();
    c.moveTo(from.x, from.y);
    c.lineTo(to.x, to.y);
    c.stroke();
  }

  // the bot: away from its copy (which means off the mirror's line)
  botThreat() {
    const Hn = this.hunter;
    return !Hn.gone && Hn.stun <= 0 && Hn.wait <= 0 ? { x: Hn.x, z: Hn.z, r: Hn.warn ? 8 : 5 } : null;
  }
}

// ---------------------------------------------------------------------------
// The Singing Caves (Sirius): the tide comes and goes in the dark on its own now, and the Undertow rides
// it, a drowned Syndicate diver that never stopped working. While the tide is out it drags itself slowly
// after you; a warning, the sea's roar, then the tide comes in for a few seconds and it surges. A lit
// song stone keeps it off (as every light does), and a Light Step through it stuns it. The first tide
// waits a while, and the tide comes in a little longer with every stone lit.
const TIDE_OUT = 6.5, TIDE_WARN = 2.2, TIDE_IN = 5.5, TIDE_FIRST = 4, TIDE_SLOW = 0.6, TIDE_FAST = 2.9;
class PanicSirius extends Panic {
  build() {
    super.build();
    this.tideT = -TIDE_FIRST;
    this.tide = 'out';
  }

  // the tide's cycle: out, a warning, in (a little longer with every stone lit)
  updateTide(dt) {
    const m = this.m, inT = TIDE_IN + this.lit * 0.5, cyc = TIDE_OUT + TIDE_WARN + inT;
    this.tideT += dt;
    const k = this.tideT < 0 ? -1 : this.tideT % cyc, was = this.tide;
    this.tide = k < 0 || k < TIDE_OUT ? 'out' : k < TIDE_OUT + TIDE_WARN ? 'warn' : 'in';
    if (this.tide === 'warn' && was === 'out') {
      m.app.sfx.play('alarm');
      m.app.ui.banner('THE TIDE IS COMING IN', 'Get into a lit song stone, or keep far from the Undertow', 1.6);
    }
    if (this.tide === 'out' && was === 'in') m.app.ui.banner('THE TIDE GOES OUT', 'It slows again: move now', 1.2);
  }

  updateHunter(dt, d, lit, play) {
    const m = this.m, P = m.player, Hn = this.hunter;
    if (play) this.updateTide(dt);
    Hn.g.visible = !Hn.gone;
    if (Hn.gone > 0) {
      Hn.gone = Math.max(0, Hn.gone - dt);
      return;
    }
    const surging = this.tide === 'in';
    this.eyeMat.color.copy(glow(this.cfg.eye, Hn.stun > 0 ? 0.6 : surging ? 4 : this.tide === 'warn' ? 3.2 : 2.2));
    Hn.wait = Math.max(0, (Hn.wait || 0) - dt);
    if (!play || Hn.stun > 0 || Hn.wait > 0) {
      Hn.yaw = Math.atan2(P.x - Hn.x, P.z - Hn.z);
      return;
    }
    const tideK = surging ? TIDE_FAST : this.tide === 'warn' ? 0.8 : TIDE_SLOW;
    const spd = this.baseSpeed() * tideK * (lit ? 0.6 : HUNT_DARK) * (this.lightingNow ? 1.25 : 1);
    this.stepToward(P.x, P.z, spd, dt, true);
    Hn.yaw = Math.atan2(P.x - Hn.x, P.z - Hn.z);
    if (m.dashT > 0 && d < 2.6) return this.stunHunter();
    if (d < 1.5) this.caught();
  }

  // after it catches you: the tide goes out at once, and it slips back into the dark
  onCaught() {
    this.tideT = -3;
    this.tide = 'out';
  }

  danger() {
    if (this.tide === 'warn') return '! The tide is coming in: get into the light!';
    if (this.tide === 'in' && this.hunter.stun <= 0 && !this.hunter.gone) return '! The Undertow rides the tide: keep away, or into the light!';
    return null;
  }

  eyeFlare() {
    const Hn = this.hunter;
    return this.tide === 'in' ? 1 : Hn.stun > 0 ? 0.25 : this.tide === 'warn' ? 0.9 : 0.6;
  }

  // the tide itself: the dark water washing over the floor, a sea-green tint rising as it comes in
  overlay(D) {
    if (this.warm > 0 || this.tide === 'out') return;
    const c = D.c, W = c.canvas.width, H = c.canvas.height;
    const a = this.tide === 'in' ? 0.2 + Math.sin(this.m.clock * 5) * 0.04 : 0.08 + Math.sin(this.m.clock * 9) * 0.04;
    c.fillStyle = 'rgba(30,140,150,' + a.toFixed(3) + ')';
    c.fillRect(0, 0, W, H);
  }

  // the bot: far from it, and farther while the tide is in
  botThreat() {
    const Hn = this.hunter;
    return !Hn.gone && Hn.stun <= 0 && Hn.wait <= 0 ? { x: Hn.x, z: Hn.z, r: this.tide === 'in' ? 10 : this.tide === 'warn' ? 7 : 4 } : null;
  }
}

// ---------------------------------------------------------------------------
// The Signal Well (Draco): the cold signal goes down into the dark under the throne, and something blind
// lives there, the Hollow Wyrm, which hunts by it. While the signal is quiet it creeps after you; a hum
// as a warning, then the signal pulses for a few seconds and it lunges. A lit warm stone keeps it off (as
// every light does), and a Light Step through it stuns it. (The Singing Caves' pattern: tide = pulse.)
const PULSE_QUIET = 7, PULSE_WARN = 2.2, PULSE_ON = 4.5, PULSE_FIRST = 4, PULSE_SLOW = 0.55, PULSE_FAST = 2.8;
class PanicDraco extends Panic {
  build() {
    super.build();
    this.tideT = -PULSE_FIRST;
    this.tide = 'out';
  }

  // the signal's cycle: quiet, a hum, a pulse (a little longer with every stone lit)
  updateTide(dt) {
    const m = this.m, inT = PULSE_ON + this.lit * 0.5, cyc = PULSE_QUIET + PULSE_WARN + inT;
    this.tideT += dt;
    const k = this.tideT < 0 ? -1 : this.tideT % cyc, was = this.tide;
    this.tide = k < 0 || k < PULSE_QUIET ? 'out' : k < PULSE_QUIET + PULSE_WARN ? 'warn' : 'in';
    if (this.tide === 'warn' && was === 'out') {
      m.app.sfx.play('alarm');
      m.app.ui.banner('THE SIGNAL HUMS', 'It is about to pulse: get into a lit warm stone, or keep far from the Wyrm', 1.6);
    }
    if (this.tide === 'out' && was === 'in') m.app.ui.banner('THE SIGNAL FADES', 'The Wyrm slows again: move now', 1.2);
  }

  updateHunter(dt, d, lit, play) {
    const m = this.m, P = m.player, Hn = this.hunter;
    if (play) this.updateTide(dt);
    Hn.g.visible = !Hn.gone;
    if (Hn.gone > 0) {
      Hn.gone = Math.max(0, Hn.gone - dt);
      return;
    }
    const surging = this.tide === 'in';
    this.eyeMat.color.copy(glow(this.cfg.eye, Hn.stun > 0 ? 0.6 : surging ? 4 : this.tide === 'warn' ? 3.2 : 2.2));
    Hn.wait = Math.max(0, (Hn.wait || 0) - dt);
    if (!play || Hn.stun > 0 || Hn.wait > 0) {
      Hn.yaw = Math.atan2(P.x - Hn.x, P.z - Hn.z);
      return;
    }
    const tideK = surging ? PULSE_FAST : this.tide === 'warn' ? 0.8 : PULSE_SLOW;
    const spd = this.baseSpeed() * tideK * (lit ? 0.6 : HUNT_DARK) * (this.lightingNow ? 1.25 : 1);
    this.stepToward(P.x, P.z, spd, dt, true);
    Hn.yaw = Math.atan2(P.x - Hn.x, P.z - Hn.z);
    if (m.dashT > 0 && d < 2.6) return this.stunHunter();
    if (d < 1.5) this.caught();
  }

  // after it catches you: the signal falls quiet at once, and it slips back into the dark
  onCaught() {
    this.tideT = -3;
    this.tide = 'out';
  }

  danger() {
    if (this.tide === 'warn') return '! The signal is about to pulse: get into the light!';
    if (this.tide === 'in' && this.hunter.stun <= 0 && !this.hunter.gone) return '! The Wyrm hunts on the pulse: keep away, or into the light!';
    return null;
  }

  eyeFlare() {
    const Hn = this.hunter;
    return this.tide === 'in' ? 1 : Hn.stun > 0 ? 0.25 : this.tide === 'warn' ? 0.9 : 0.6;
  }

  // the pulse itself: a cold ice-green light washing over the floor
  overlay(D) {
    if (this.warm > 0 || this.tide === 'out') return;
    const c = D.c, W = c.canvas.width, H = c.canvas.height;
    const a = this.tide === 'in' ? 0.2 + Math.sin(this.m.clock * 5) * 0.04 : 0.08 + Math.sin(this.m.clock * 9) * 0.04;
    c.fillStyle = 'rgba(90,220,180,' + a.toFixed(3) + ')';
    c.fillRect(0, 0, W, H);
  }

  // the bot: far from it, and farther while the signal pulses
  botThreat() {
    const Hn = this.hunter;
    return !Hn.gone && Hn.stun <= 0 && Hn.wait <= 0 ? { x: Hn.x, z: Hn.z, r: this.tide === 'in' ? 10 : this.tide === 'warn' ? 7 : 4 } : null;
  }
}

// ---------------------------------------------------------------------------
// The Silent Choir (Lyra): in the hall where the first travellers' choir sang, the Hush waits in the dark. It
// cannot see; it hunts by the silence. While the choir's last echo lingers it drifts slowly after you; the
// echo fades as a warning, then the silence falls for a few seconds and it comes. A ringing bell of song
// keeps it off (as every light does), and a Light Step through it stuns it. (The Signal Well's pattern.)
const HUSH_ECHO = 7.5, HUSH_WARN = 2.2, HUSH_FALL = 4.5, HUSH_FIRST = 4, HUSH_SLOW = 0.55, HUSH_FAST = 2.7;
class PanicLyra extends Panic {
  build() {
    super.build();
    this.tideT = -HUSH_FIRST;
    this.tide = 'out';
  }

  // the choir's cycle: the echo, its fading, the silence (a little longer with every bell rung)
  updateTide(dt) {
    const m = this.m, inT = HUSH_FALL + this.lit * 0.5, cyc = HUSH_ECHO + HUSH_WARN + inT;
    this.tideT += dt;
    const k = this.tideT < 0 ? -1 : this.tideT % cyc, was = this.tide;
    this.tide = k < 0 || k < HUSH_ECHO ? 'out' : k < HUSH_ECHO + HUSH_WARN ? 'warn' : 'in';
    if (this.tide === 'warn' && was === 'out') {
      m.app.sfx.play('alarm');
      m.app.ui.banner('THE ECHO FADES', 'The silence is about to fall: get into the light of a bell, or keep far from the Hush', 1.6);
    }
    if (this.tide === 'out' && was === 'in') m.app.ui.banner('THE CHOIR ECHOES', 'The Hush slows again: move now', 1.2);
  }

  updateHunter(dt, d, lit, play) {
    const m = this.m, P = m.player, Hn = this.hunter;
    if (play) this.updateTide(dt);
    Hn.g.visible = !Hn.gone;
    if (Hn.gone > 0) {
      Hn.gone = Math.max(0, Hn.gone - dt);
      return;
    }
    const surging = this.tide === 'in';
    this.eyeMat.color.copy(glow(this.cfg.eye, Hn.stun > 0 ? 0.6 : surging ? 4 : this.tide === 'warn' ? 3.2 : 2.2));
    Hn.wait = Math.max(0, (Hn.wait || 0) - dt);
    if (!play || Hn.stun > 0 || Hn.wait > 0) {
      Hn.yaw = Math.atan2(P.x - Hn.x, P.z - Hn.z);
      return;
    }
    const tideK = surging ? HUSH_FAST : this.tide === 'warn' ? 0.8 : HUSH_SLOW;
    const spd = this.baseSpeed() * tideK * (lit ? 0.6 : HUNT_DARK) * (this.lightingNow ? 1.25 : 1);
    this.stepToward(P.x, P.z, spd, dt, true);
    Hn.yaw = Math.atan2(P.x - Hn.x, P.z - Hn.z);
    if (m.dashT > 0 && d < 2.6) return this.stunHunter();
    if (d < 1.5) this.caught();
  }

  // after it catches you: the echo comes back at once, and it slips back into the dark
  onCaught() {
    this.tideT = -3;
    this.tide = 'out';
  }

  danger() {
    if (this.tide === 'warn') return '! The silence is about to fall: get into the light!';
    if (this.tide === 'in' && this.hunter.stun <= 0 && !this.hunter.gone) return '! The Hush comes in the silence: keep away, or into the light!';
    return null;
  }

  eyeFlare() {
    const Hn = this.hunter;
    return this.tide === 'in' ? 1 : Hn.stun > 0 ? 0.25 : this.tide === 'warn' ? 0.9 : 0.6;
  }

  // the silence itself: a violet dark washing over the floor
  overlay(D) {
    if (this.warm > 0 || this.tide === 'out') return;
    const c = D.c, W = c.canvas.width, H = c.canvas.height;
    const a = this.tide === 'in' ? 0.2 + Math.sin(this.m.clock * 5) * 0.04 : 0.08 + Math.sin(this.m.clock * 9) * 0.04;
    c.fillStyle = 'rgba(120,90,200,' + a.toFixed(3) + ')';
    c.fillRect(0, 0, W, H);
  }

  // the bot: far from it, and farther while the silence lasts
  botThreat() {
    const Hn = this.hunter;
    return !Hn.gone && Hn.stun <= 0 && Hn.wait <= 0 ? { x: Hn.x, z: Hn.z, r: this.tide === 'in' ? 10 : this.tide === 'warn' ? 7 : 4 } : null;
  }
}

// ---------------------------------------------------------------------------
// The Quarantine Hall (Arcturus): the Fever walks the sealed hall in a healer's shape and beats like a heart. While
// its heart is slow it drifts after you; the beat quickens as a warning, then the fever spikes for a few seconds and
// it comes. A lit healing lamp keeps it off, and a Light Step through it stuns it. (The Silent Choir's cycle.)
class PanicArcturus extends PanicLyra {
  updateTide(dt) {
    const m = this.m, inT = HUSH_FALL + this.lit * 0.5, cyc = HUSH_ECHO + HUSH_WARN + inT;
    this.tideT += dt;
    const k = this.tideT < 0 ? -1 : this.tideT % cyc, was = this.tide;
    this.tide = k < 0 || k < HUSH_ECHO ? 'out' : k < HUSH_ECHO + HUSH_WARN ? 'warn' : 'in';
    if (this.tide === 'warn' && was === 'out') {
      m.app.sfx.play('alarm');
      m.app.ui.banner('ITS HEART QUICKENS', 'The fever is about to spike: get into the light of a lamp, or keep far from it', 1.6);
    }
    if (this.tide === 'out' && was === 'in') m.app.ui.banner('THE FEVER COOLS', 'Its heart slows again: move now', 1.2);
  }
  danger() {
    if (this.tide === 'warn') return '! The fever is about to spike: get into the light!';
    if (this.tide === 'in' && this.hunter.stun <= 0 && !this.hunter.gone) return '! The Fever comes while it spikes: keep away, or into the light!';
    return null;
  }
  // the fever itself: a magenta flush over the floor, beating
  overlay(D) {
    if (this.warm > 0 || this.tide === 'out') return;
    const c = D.c, W = c.canvas.width, H = c.canvas.height, beat = Math.pow(Math.max(0, Math.sin(this.m.clock * (this.tide === 'in' ? 7 : 4))), 4);
    const a = this.tide === 'in' ? 0.14 + beat * 0.1 : 0.05 + beat * 0.06;
    c.fillStyle = 'rgba(220,40,170,' + a.toFixed(3) + ')';
    c.fillRect(0, 0, W, H);
  }
}

// ---------------------------------------------------------------------------
// The Dark Hold (Antares): a young wyrm, the Brood-Stalker, prowls the hold of an ark that never flew. While its fire
// is banked it creeps after you; its fire kindles as a warning, then burns for a few seconds and it comes. A lit ark
// lamp keeps it off, and a Light Step through it stuns it. (The Silent Choir's cycle.)
class PanicAntares extends PanicLyra {
  updateTide(dt) {
    const m = this.m, inT = HUSH_FALL + this.lit * 0.5, cyc = HUSH_ECHO + HUSH_WARN + inT;
    this.tideT += dt;
    const k = this.tideT < 0 ? -1 : this.tideT % cyc, was = this.tide;
    this.tide = k < 0 || k < HUSH_ECHO ? 'out' : k < HUSH_ECHO + HUSH_WARN ? 'warn' : 'in';
    if (this.tide === 'warn' && was === 'out') {
      m.app.sfx.play('alarm');
      m.app.ui.banner('ITS FIRE KINDLES', 'The Brood-Stalker is about to hunt: get into the light of a lamp, or keep far from it', 1.6);
    }
    if (this.tide === 'out' && was === 'in') m.app.ui.banner('ITS FIRE BANKS', 'It slows again: move now', 1.2);
  }
  danger() {
    if (this.tide === 'warn') return '! Its fire kindles: get into the light!';
    if (this.tide === 'in' && this.hunter.stun <= 0 && !this.hunter.gone) return '! The Brood-Stalker hunts while its fire burns: keep away, or into the light!';
    return null;
  }
  // its fire: an ember glow over the hold, flaring
  overlay(D) {
    if (this.warm > 0 || this.tide === 'out') return;
    const c = D.c, W = c.canvas.width, H = c.canvas.height, f = Math.pow(Math.max(0, Math.sin(this.m.clock * (this.tide === 'in' ? 9 : 5))), 3);
    const a = this.tide === 'in' ? 0.13 + f * 0.09 : 0.05 + f * 0.05;
    c.fillStyle = 'rgba(255,110,30,' + a.toFixed(3) + ')';
    c.fillRect(0, 0, W, H);
  }
}
