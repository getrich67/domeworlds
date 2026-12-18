import * as THREE from 'three';
import { rankLookOpen, tryWeapon } from './data.js';
import { ENEMIES, WEAPONS, PASSIVES, HEROES, MISSIONS, THEMES, BOSSES, RARITY, DIFFS, xpNeed, POWERUPS, AFFIXES, tierScale, SYNERGIES, ARMS, armsPool, RUBY, LOCKED_WEAPONS, COSTUMES, dailyScore, CURSES, ASCENSION, STAR, starGift, COUNCIL, FACTIONS, LIBERATED_BY, partnerWeapon } from './data.js';
import * as Models from './models.js';
import * as Mars from './mars.js';
import * as Moon from './moon.js';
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
import * as Giza from './giza.js';
import * as Watch from './watch.js';
import { makeSolHeart } from './heartboss.js';
import * as Astral from './astral.js';
import * as MarsSky from './marssky.js';
import { makeTwist } from './marssky.js';
import * as VenusSky from './venussky.js';
import * as MaldekSky from './maldeksky.js';
import * as OrionSky from './orionsky.js';
import * as SaturnSky from './saturnsky.js';
import * as Lum from './luminaries.js';
import { earthMapCanvas } from './worldmap.js';
import { Batch, Particles, Lightning, Rings, Numbers } from './fx.js';
import { FireFX, fireStyleOf } from './firefx.js';
import { Twists } from './twists.js';
import * as BFX from './bossfx.js';
import { makeSpecial } from './special.js';
import * as Vault from './vault.js';
import { lastingPower, masteryLook } from './power.js';
import { cleanupPanic, creeperGeo } from './panic.js';
import { TAU, clamp, rand, lerp, damp, dist2, weightedPick, shuffle, angleLerp, pick, easeOut, easeOutBack, fmtTime, fmtInt, glow, disposeTree, bakeStatic } from './util.js';

export const ARENA_R = 38;
// big flying bosses take every shot in a duel, so they need more health to last as long
// every kind of foe's shape, built once per visit: all 33 were built afresh at the start of every
// battle (60 to 95 ms on a desktop, a good part of the pause before it); nothing changes them after
const ENEMY_GEOS = new Map();
const foeMakers = (world) => ({
  scaleling: () => Models.scalelingGeo(), drone: () => Models.droneGeo(), brute: () => Models.bruteGeo(),
  spitter: () => Models.spitterGeo(), exploder: () => Models.exploderGeo(), guard: () => Models.guardGeo(),
  splitter: () => Models.splitterGeo(), splitling: () => Models.splitterGeo(true), swarmer: () => Models.swarmerGeo(),
  flamer: () => Models.flamerGeo(),
  flare: () => Lum.flareGeo(),
  mantling: () => Mars.mantlingGeo(), stalker: () => Mars.stalkerGeo(), burrower: () => Mars.burrowerGeo(), hivewing: () => Mars.hivewingGeo(), vent: () => Mars.ventGeo(),
  walker: () => Moon.walkerGeo(), relay: () => Moon.relayGeo(), creeper: () => creeperGeo(world),
  corsair: () => Venus.corsairGeo(), warden: () => Venus.wardenGeo(),
  shade: () => Maldek.shadeGeo(), binder: () => Maldek.binderGeo(),
  hunter: () => Orion.hunterGeo(), hound: () => Orion.houndGeo(), anchor: () => Orion.anchorGeo(),
  reaver: () => Saturn.reaverGeo(), cradle: () => Saturn.cradleGeo(),
  thrall: () => Nibiru.thrallGeo(), keystone: () => Nibiru.keystoneGeo(),
  glint: () => Pleiades.glintGeo(), mimic: () => Pleiades.mimicGeo(), facet: () => Pleiades.facetGeo(),
  hush: () => Lyra.hushGeo(), cutter: () => Lyra.cutterGeo(), stake: () => Lyra.stakeGeo(),
  feverling: () => Arcturus.feverlingGeo(), mender: () => Arcturus.menderGeo(), crucible: () => Arcturus.crucibleGeo(),
  ember: () => Antares.emberGeo(), slag: () => Antares.slagGeo(), wyrmegg: () => Antares.wyrmEggGeo(),
  drakeling: () => Draco.drakelingGeo(), scaleguard: () => Draco.scaleguardGeo(), spire: () => Draco.spireGeo(),
  leech: () => Sirius.leechGeo(), diver: () => Sirius.diverGeo(), pylon: () => Sirius.pylonGeo(),
  wraith: () => Astral.wraithGeo(), umbra: () => Astral.umbraGeo(),
  cwisp: () => MarsSky.cwispGeo(), grunner: () => MarsSky.grunnerGeo(), dusker: () => MarsSky.duskerGeo(),
  vmoth: () => VenusSky.vmothGeo(), cinder: () => MaldekSky.cinderGeo(),
});
// (the creeper takes its world's look)
const foeKey = (k, world) => (k === 'creeper' ? 'creeper:' + world : k);
// A moving body's (SkinnedMesh) bounding sphere: three builds it at its first drawing, to sort what it draws, by
// running every vertex through its bones (a hero's 54,000: about 0.16 s on an iPhone, in every battle's first frame,
// as each battle has new copies). Taken from the resting shape instead (the shape's own sphere, worked out once and
// kept with it), a little wider for the limbs; such a body is never left out of a drawing for being off screen.
function restSpheres(root) {
  root.traverse((o) => {
    if (!o.isSkinnedMesh || o.boundingSphere) return;
    const g = o.geometry;
    if (!g.boundingSphere) g.computeBoundingSphere();
    o.boundingSphere = g.boundingSphere.clone();
    o.boundingSphere.radius *= 1.3;
    o.frustumCulled = false;
  });
}
const enemyGeo = (key, make) => {
  let g = ENEMY_GEOS.get(key);
  if (!g) ENEMY_GEOS.set(key, (g = make()));
  return g;
};
// ahead of a battle: the foes' shapes built one kind at a time, a few milliseconds each
export function preFoes(world) {
  const M = foeMakers(world), todo = Object.keys(M).filter((k) => !ENEMY_GEOS.has(foeKey(k, world)));
  const step = () => {
    const k = todo.shift();
    if (!k) return;
    enemyGeo(foeKey(k, world), M[k]);
    setTimeout(step, 40);
  };
  setTimeout(step, 0);
}
const DUEL_TOUGH = { abductor: 2.2, mothership: 1.7, overseer: 1.6, broker: 1.6, engine: 1.5, magister: 1.5 };
const UNDERTOW_R = 4.5; // how far Sera's Undertow reaches
const ROSE_R = 7, ROSE_TIME = 4; // Vesper's Rose of Venus: its reach and how long it burns
const TOWER_FIRST = 18, TOWER_GAP = 6; // the Sentinel towers: when the first wakes, the pause between them
// the Maldek Belt's echoes: when the first comes, how many are set free, how long each takes to free,
// and how many wander at once
const ECHO_FIRST = 10, ECHO_DWELL = 3, ECHO_AT_ONCE = 2, ECHO_GAP = [8, 6]; // (the gap: after each of the first two, then after the rest)
const ECHO_SHIELD = 0.7; // the damage a hero still takes standing by an echo (the dead shield the living)
const CHAIN_DMG = 7, CHAIN_SLOW = 0.65; // a binders' chain: what it burns each time, and the hero's pace while slowed
// Tarn's Wayfinder: a shard every 10 s, two at most, each taking half of one hit (shards that stopped
// whole hits made him all but untouchable: measured with tools/balance-bot.js against Vesper on the
// Maldek stages)
const WAY_EVERY = 10, WAY_MAX = 2;
const FLEET_N = 5; // Tarn's Remnant Fleet: how many ships answer
// the Syndicate Hunters' snares: how long one holds the hero (a Light Step breaks free), what it
// bites, how many lie out at most, how long one lies
const SNARE_ROOT = 0.6, SNARE_DMG = 5, SNARE_MAX = 4, SNARE_LIFE = 10;
// Rigel's Hunter's Mark: how often, how long, how far it looks, the extra damage; his volley's arrows
const MARK_EVERY = 6, MARK_TIME = 4, MARK_R = 14, MARK_MUL = 1.3, VOLLEY_N = 24;
// Vael: the twin moons' pulse (every, reach) and Moonfall's reach
// (Vael's twin moons: a pulse every 5 s. Its push is soft: thrown far, the foes left the reach of
// Vael's own halo, and Vael, with nothing to strike at range, fell behind on the normal stages)
const TWIN_EVERY = 5, TWIN_R = 4, MOON_R = 5, TWIN_PUSH = 4;
// Selen: the Mirror Ward forms every MIRROR_EVERY s and turns the next hit back on the foes within
// MIRROR_R (as MIRROR_MUL times that hit, at least MIRROR_MIN); Earth's Shadow lasts ECLIPSE_T, every
// foe at ECLIPSE_SLOW of its pace and taking ECLIPSE_VULN from every blow
const MIRROR_EVERY = 8, MIRROR_R = 4.5, MIRROR_MUL = 3, MIRROR_MIN = 30, ECLIPSE_T = 5, ECLIPSE_SLOW = 0.5, ECLIPSE_VULN = 1.3;
// what a fixed foe (it never moves) is and does: the foes it calls while awake, its light, its words
const FIXED = {
  vent: { calls: ['burrower', 'mantling'], col: 0xff7a1a, spark: 0xff9a3a, burst: 0xff9a3a, ring: 0xffb070, y: 2.4, verb: 'SEAL THE VENTS', did: 'Sealed', thing: 'vents', one: 'VENT SEALED', next: 'The next vent wakes higher up the slope', all: 'The mountain falls silent…' },
  relay: { calls: ['walker', 'drone'], col: 0x8ff6ff, spark: 0xbffaff, burst: 0x8ff6ff, ring: 0xbffaff, y: 4.2, verb: 'CUT THE RELAYS', did: 'Cut', thing: 'relays', one: 'RELAY CUT', next: 'The next relay powers up', all: 'The Overseer turns its mind to you…' },
  keystone: { calls: ['reaver', 'thrall', 'reaver'], col: 0xff3a2a, spark: 0xffb070, burst: 0xff5a2a, ring: 0xff7a3a, y: 5.7, verb: 'BREAK THE KEYSTONES', did: 'Broke', thing: 'keystones', one: 'A KEYSTONE FALLS', next: 'The rift holds on its next keystone', all: 'The rift is closing. Its Herald comes back for you…' },
  crucible: { calls: ['feverling', 'feverling', 'glint'], col: 0xff2ec4, spark: 0xffb0e8, burst: 0xffd0f0, ring: 0xff2ec4, y: 4.4, verb: 'BREAK THE CRUCIBLES', did: 'Broke', thing: 'fever crucibles', one: 'A CRUCIBLE BREAKS', next: 'The fever boils on in the next crucible', all: 'The crucibles are broken. The Ward-Keeper comes for you…' },
  wyrmegg: { calls: ['ember', 'ember', 'scaleling'], col: 0xff6a1a, spark: 0xffb04a, burst: 0xffd0a0, ring: 0xff6a1a, y: 4.7, verb: 'BREAK THE EGGS', did: 'Broke', thing: 'Wyrm eggs', one: 'AN EGG BREAKS', next: 'The brood stirs in the next egg', all: 'The eggs are broken. The Broodmother comes for you…' },
  stake: { calls: ['hush', 'hush', 'scaleling'], col: 0xb08aff, spark: 0xffd8a0, burst: 0xe8dcff, ring: 0xb08aff, y: 5.9, verb: 'BREAK THE STAKES', did: 'Broke', thing: 'silence stakes', one: 'A STAKE FALLS', next: 'The silence runs to the next stake', all: 'The stakes are broken. The Stake-Warden comes for you…' },
  spire: { calls: ['drakeling', 'drakeling', 'scaleling'], col: 0x7affd8, spark: 0xd8f0ff, burst: 0xc8fff0, ring: 0x7affd8, y: 6.1, verb: 'BREAK THE SPIRES', did: 'Broke', thing: 'signal spires', one: 'A SPIRE FALLS', next: 'The signal runs to the next spire', all: 'The spires are silent. The Spire-Keeper comes for you…' },
  pylon: { calls: ['diver', 'leech', 'leech'], col: 0xbfe4ff, spark: 0xf4f8ff, burst: 0xdff0ff, ring: 0xbfe4ff, y: 6.0, verb: 'BREAK THE PYLONS', did: 'Broke', thing: 'drain pylons', one: 'A PYLON FALLS', next: 'The light runs to the next pylon', all: 'The pylons are down. The Tidebreaker comes for you…' },
  facet: { calls: ['mimic', 'glint', 'glint'], col: 0x9fc4ff, spark: 0xffffff, burst: 0xbfd8ff, ring: 0xdfe8ff, y: 6.25, verb: 'BREAK THE MIRRORS', did: 'Broke', thing: 'mirror spires', one: 'A MIRROR SHATTERS', next: 'The false light turns to its next mirror', all: 'The mirrors are broken. Its oldest host walks out to you…' },
  cradle: { calls: ['reaver', 'scaleling', 'scaleling'], col: 0xff9a3a, spark: 0xffd0a0, burst: 0xff9a3a, ring: 0xffb070, y: 4.4, verb: 'BREAK THE CRADLES', did: 'Broke', thing: 'fuel cradles', one: 'A CRADLE BURNS', next: 'The fleet guards its next cradle', all: 'The fleet is stranded. Its admiral comes for you…' },
  anchor: { calls: ['hound', 'hound', 'hunter'], col: 0x5c8cff, spark: 0xdfe8ff, burst: 0x8fb0ff, ring: 0xdfe8ff, y: 4.4, verb: 'BREAK THE ANCHORS', did: 'Broke', thing: 'gate anchors', one: 'A GATE SHUTS', next: 'The next gate opens: break its anchor', all: 'The gates are shut. The Magister sends word…' },
};
const TOWER_SHIELD = 0.65; // the damage a hero still takes standing in a tower's light
const EVENING_R = 14, EVENING_EVERY = 5; // Vesper's Evening Star: how far it looks, how often it falls
// Merope's True Reflection: how often it forms, how long it stands, how far foes turn to it, its burst
const REFLECT_EVERY = 9, REFLECT_T = 3, REFLECT_LURE = 11, REFLECT_R = 4.5, REFLECT_DMG = 50;
const SISTERS_R = 6.5, MEROPE = 0xc9a6ff; // her Seven Sisters: the ring the stars fall in; her colour
// Nereus's Whirlpool: how often, how long it pulls, its reach and pull, how far he looks for a crowd, its
// closing blow; The Tide Comes Home: how long the flood lasts, how much it mends a second, its waves
// Ysra's Ember Trail: an ember falls every so far she runs, how long it burns, its reach, how often it burns
// what is on it, and how hard; The Old Warmth: how long, how much it mends a second, its reach and waves
// Ilen's Resonance: how many foes fall before her chord rings, its reach, its blow and how long foes wade
// after it; The Harp Sings Again: how long, how many strings fall, their reach and blow
// Arcturus's fever (feverRise): how long a fallen foe takes to rise, how close the hero must pass to cleanse it, how
// much that mends, how strong the risen come back, and how many can wait at once; a mender's staff (updateEnemies)
const FEVER_RISE = 1.8, FEVER_CLEANSE = 2.2, FEVER_MEND = 3, FEVER_HP = 1.25, FEVER_SPEED = 1.1, FEVER_Q = 6;
const MEND_EVERY = 4, MEND_R = 4, MEND_SHARE = 0.1;
// Neyla's Mending (health a kill gives back, at most so much a second) and The First Healing (how much of her health it
// mends, its reach, its blow, its blow on a boss)
const MEND_KILL = 0.5, MEND_PER_S = 4, FIRST_HEAL = 0.33, FIRST_R = 12, FIRST_DMG = 70, FIRST_BOSS = 55;
// Torin's Kindling (heat each second unhurt, its most, as a damage bonus in percent; the share a hit leaves) and The
// Last Flare (its reach, its blow, its blow on a boss)
const KINDLE_RATE = 1.5, KINDLE_MAX = 30, KINDLE_KEEP = 0.5, LFLARE_R = 13, LFLARE_DMG = 80, LFLARE_BOSS = 62;
const CHORD_NOTES = 6, CHORD_R = 9, CHORD_DMG = 38, CHORD_SLOW = 1.5;
const HARP_T = 3.4, HARP_N = 7, HARP_LEN = 22, HARP_W = 1.4, HARP_DMG = 50, ILEN_SONG = 0xffd8a0;
// Harp Strings (the weapon): the gap between strings side by side, a string's half-width as it cuts and as it sings,
// how long it takes to stretch out, how far it throws a foe back, its colour
const STR_GAP = 0.85, STR_W = 0.22, STR_SING_W = 0.6, STR_GROW = 0.14, STR_PUSH = 1.6, STR_C = 0xe8d0ff, STR_Y = 0.55;
// (a string cuts the same foe once each STR_EVERY seconds; at most STR_MAX strings at once, as the batches hold)
const STR_EVERY = 0.5, STR_MAX = 42;
// Tide Wave: how fast a wave rolls out, the depth of its crest, how far from the hero it rises, how long it takes to rise
// and to crash, how hard it throws a foe it meets, how much of its pace a heavy foe is carried at, the most waves up at
// once (TW_MAX full rings of 36 pieces, 3 parts each, fit the batch), and the degrees of arc each piece of a wave spans
const TW_SPEED = 12, TW_BAND = 0.8, TW_R0 = 0.9, TW_RISE = 0.15, TW_CRASH = 0.35, TW_PUSH = 3, TW_HEAVY = 0.35, TW_MAX = 6, TW_SEG = 10;
// (how far a wave carries a foe it meets: a shove, not a sweep to its end, so the hero's other weapons still find them)
const TW_CARRY = 2.5;
// Prism Beam: the crystal hovers PR_Y over the hero and its rays slope down to the ground at their far end; a fan's rays
// PR_SPREAD apart; a ray pushes a foe it cuts PR_PUSH; the rays' width (solid core, glow) and how long they take to
// open and to close; the seven colours of the spectrum (a fan of n rays takes them evenly, red to violet)
const PR_Y = 3.0, PR_END_Y = 0.35, PR_SPREAD = (13 * Math.PI) / 180, PR_PUSH = 1.2, PR_W = 0.085, PR_GLOW_W = 0.3, PR_GROW = 0.07, PR_FADE = 0.12;
// (a boss is wide: three of Seven Sisters' rays can cross it in one sweep, and Focus makes the sweeps come faster; at most
// PR_BOSS_RAYS of them cut it a sweep, so the evolution strikes a boss about as hard as the other evolutions do)
const PR_BOSS_RAYS = 2;
const PR_COLS = [[1, 0.22, 0.28], [1, 0.58, 0.12], [1, 0.95, 0.25], [0.3, 1, 0.42], [0.22, 0.62, 1], [0.45, 0.32, 1], [0.86, 0.32, 1]];
const PR_HEX = [0xff4050, 0xff9a20, 0xfff040, 0x50ff70, 0x40a0ff, 0x7050ff, 0xdc50ff];
// Comet Tail (Antares): the tail is laid at the hero's feet as they run, a piece each CT_STEP units (or each CT_STILL
// seconds standing still, so a hero who stops stands in a little fire of their own); each piece burns its life on the
// ground, and a foe that touches one catches fire, hurt each CT_TICK seconds while it burns. The pieces look for foes
// each CT_SCAN seconds; at most CT_MAX pieces. The Red Giant's flares burst CT_FLARE_R wide (and Amplify).
const CT_STEP = 0.6, CT_STILL = 0.25, CT_MAX = 80, CT_TICK = 0.4, CT_SCAN = 0.1, CT_FLARE_R = 2.2;
// Fever Bloom (Arcturus): a flower opens (BL_OPEN s) under a crowd and lasts BL_LIFE s; it fevers the foes on it as it
// opens, and any that step on it after (it looks each BL_SCAN s). A fevered foe is hurt each BL_TICK s till it falls; then the
// fever jumps to the foes nearest it (within BL_JUMP_R) not yet fevered, as many as the weapon spreads to (and in the
// Fever Dream a flower opens where it fell), and a petal flies BL_FLY s to each. At most BL_MAX flowers, BL_SEEDS falls waiting.
// Cold Crown (Draco): the shards turn over the hero's head (CR_RING out, CR_Y high); a shard grown back flies (CR_GAP s
// after the last) at CR_SPEED, homing on its foe; it strikes and holds the foe still, and its splinters hurt the foes
// within CR_SPLASH (CR_SPLASH_K of the blow); the Cold Throne's shatter reaches CR_SHATTER, freezing them too. A shard
// goes at the boss at most each CR_BOSS_GAP s (the others at the crowd), and strikes it for CR_BOSS_K of its blow (every
// shard on the boss hurt it far more than any other weapon could)
// Saturn's Rings (Saturn): a foe in a ring is ground each SR_TICK s (a boss each SR_BOSS_TICK s) and nudged out at
// SR_PUSH; the rocks float SR_Y high, one each SR_CHUNK units round the ring (at most SR_ROCKS a ring, with SR_DUST
// flecks of dust a rock between them); the second ring turns SR_OUTER as far out; a shepherd moon strikes a foe each SR_MOON_CD s; the moons' mending is at most SR_HEAL a second
// Star-Gate (Orion): gates open over a crowd within GT_REACH of the hero (on screen); an exit sits within GT_EXIT_R of
// the hero, GT_APART or more from its entry and GT_SAFE or more from the hero, inside the arena and clear of rocks and pods, or behind a boss within GT_BOSS_R; a foe
// is thrown once each GT_AGAIN s, landing within GT_LAND of the exit; its landing hurts foes within GT_SPLASH by
// GT_SPLASH_K of the gate's damage, a boss by GT_BOSS_K at most each GT_BOSS_GAP s; a gate takes a foe each GT_GULP s
// (so the swarm streams through), and a spent gate fades in GT_FADE s; at most GT_MAX gates at once
// Rogue Planet (Nibiru): the orbit's eccentricity RG_ECC; its far end turns toward the thickest crowd within RG_LOOK at
// RG_TURN radians a second; a foe is crushed at most each RG_AGAIN s and hurled at RG_KNOCK, a boss hit by RG_BOSS_K of
// it at most each RG_BOSS_GAP s; The Destroyer's slam reaches RG_SLAM; RG_DOTS faint dots mark the orbit's path
// Dust Devil (Mars): a devil heads for the thickest crowd within DD_LOOK of it (or of the hero), never more than DD_LEASH
// from the hero, and keeps DD_POD from a rescue pod; it stings every foe in it each DD_TICK s, a boss by DD_BOSS_K of it;
// a foe it holds rides round it DD_HOLD s at DD_SPIN radians a second, then is flung at DD_FLING and hurt by DD_FLING_K of
// the sting (not caught again for DD_AGAIN s); the Great Dust Storm's flung foe hurts the foes within DD_LAND of where it
// lands; a devil gone, the next rises DD_REST s later; DD_RINGS rings make its funnel, DD_DUST motes whirl round it
// Moon Shadow (the Moon): a moon looks for the thickest crowd within LS_LOOK of the hero (away from the other moons; the
// boss when no crowd is near) each LS_AIM s and drifts there at LS_SPD; it stings each foe in its shadow every LS_TICK s
// (a boss by LS_BOSS_K of it) and marks it LS_MARK s: a marked foe takes its vuln times the damage of the hero's other
// weapons (with the Eclipse power, the larger of the two, not both); the New Moon slows them by LS_SLOW; the moon floats
// LS_Y up, LS_DOTS motes of moonlight drift in each shadow
// Shard Burst (Maldek): a shard flies at the nearest foe within SB_REACH (at the boss one time in three, when it is near)
// at SB_SPD; it and every splinter fly SB_SPD; a foe killed while the hero carries the weapon bursts into splinters (the
// kill waits in a queue of SB_QUEUE, the oldest let go, while SB_MAX shards are in the air); a splinter's kill bursts
// again with SB_FALL of its damage, SB_GEN bursts deep at most; a shard hits a boss for SB_BOSS_K (a splinter SB_SPLIT_K of that); World Breaker's elites
// and brutes burst into SB_BIG; a shard touches a foe within SB_HIT of its body
// Star Flail (Venus): each star is a weight on a rope (the chain) from the hero: the rope only pulls (when the hero runs
// off, the star is dragged after them, keeping their pace), the star loses FL_DRAG of its speed (beside the hero's) a second, and the hero
// swings it round (FL_DRIVE, until it goes round them at spin), against the way they turn (once that is past FL_TURN radians
// a second); a foe it strikes (once each FL_AGAIN s) takes its damage times
// its speed over FL_VREF (FL_MIN to FL_MAX of it) and is knocked along its way by FL_KNOCK; a boss by FL_BOSS_K at most
// each FL_BOSS_GAP s; a whip faster than FL_WHIP of FL_VREF sounds; Venus Ascendant's star, striking at FL_HARD of FL_VREF
// or more, sends out a shockwave FL_SHOCK wide, at most each FL_SHOCK_GAP s; a hero moved further than FL_SNAP in a
// frame (sent across the field) takes the star along; two stars nearer than their chains push apart at FL_APART; FL_LINKS
// links make each chain
const FL_DRAG = 0.6, FL_DRIVE = 14, FL_VREF = 10, FL_MIN = 0.5, FL_MAX = 2, FL_AGAIN = 0.3, FL_KNOCK = 2.5, FL_BOSS_K = 0.6, FL_BOSS_GAP = 0.3, FL_WHIP = 1.4, FL_HARD = 1.3, FL_SHOCK = 1.9, FL_SHOCK_GAP = 0.45, FL_SNAP = 3, FL_LINKS = 9, FL_MAX_N = 2, FL_APART = 12, FL_TURN = 1;
const SB_REACH = 12, SB_SPD = 18, SB_FALL = 0.6, SB_GEN = 2, SB_MAX = 70, SB_QUEUE = 24, SB_BOSS_K = 0.3, SB_SPLIT_K = 0.4, SB_BIG = 12, SB_HIT = 0.3;
const LS_LOOK = 10, LS_AIM = 0.8, LS_SPD = 4.5, LS_TICK = 0.5, LS_BOSS_K = 0.8, LS_MARK = 0.6, LS_SLOW = 0.4, LS_Y = 2.6, LS_MAX = 3, LS_DOTS = 16;
const DD_LOOK = 7, DD_LEASH = 10, DD_POD = 6, DD_TICK = 0.35, DD_BOSS_K = 0.8, DD_HOLD = 1.6, DD_SPIN = 5, DD_FLING = 9, DD_FLING_K = 1.5, DD_AGAIN = 1, DD_LAND = 1.6, DD_REST = 0.6, DD_MAX = 4, DD_RINGS = 7, DD_DUST = 24;
const RG_ECC = 0.65, RG_LOOK = 12, RG_TURN = 0.7, RG_AGAIN = 0.5, RG_KNOCK = 9, RG_BOSS_K = 0.7, RG_BOSS_GAP = 0.45, RG_SLAM = 3.2, RG_DOTS = 28;
const GT_REACH = 9, GT_EXIT_R = 12, GT_APART = 6, GT_SAFE = 5, GT_BOSS_R = 16, GT_AGAIN = 1.5, GT_LAND = 1.2, GT_SPLASH = 1.8, GT_SPLASH_K = 0.6, GT_BOSS_K = 0.9, GT_BOSS_GAP = 0.35, GT_FADE = 0.35, GT_GULP = 0.1, GT_MAX = 12;
const SR_TICK = 0.4, SR_BOSS_TICK = 0.3, SR_PUSH = 0.6, SR_Y = 0.8, SR_CHUNK = 0.5, SR_ROCKS = 80, SR_DUST = 2, SR_OUTER = 1.45, SR_MOON_CD = 0.45, SR_HEAL = 3;
// (a fixed hash of n, 0 to 1: each rock keeps its own place, size and colour in the band)
const satHash = (n) => {
  const x = Math.sin(n) * 43758.5453;
  return x - Math.floor(x);
};
const CR_RING = 0.95, CR_Y = 3.1, CR_GAP = 0.15, CR_SPEED = 24, CR_SPLASH = 1.7, CR_SPLASH_K = 0.6, CR_SHATTER = 2.4, CR_BOSS_GAP = 0.6, CR_BOSS_K = 0.7;
const BL_OPEN = 0.3, BL_LIFE = 1.4, BL_SCAN = 0.15, BL_TICK = 0.5, BL_JUMP_R = 3.5, BL_FLY = 0.3, BL_MAX = 16, BL_SEEDS = 40;
const BL_BOSS_MIN = 9; // (a boss burns with at least this fever a second: the low levels hardly touched one)
const EMBER_STEP = 1.4, EMBER_LIFE = 3.2, EMBER_R = 1.05, EMBER_TICK = 0.5, EMBER_DMG = 9, EMBER_MAX = 18;
const WARM_T = 5, WARM_HEAL = 0.02, WARM_R = 20, WARM_DMG = 42, WARM_WAVES = [0.4, 1.6, 2.8], YSRA_WARM = 0xff9a4a;
const WHIRL_EVERY = 9, WHIRL_T = 3, WHIRL_R = 7, WHIRL_PULL = 6, WHIRL_REACH = 14, WHIRL_DMG = 32;
const FLOOD_T = 6, FLOOD_HEAL = 0.02, FLOOD_R = 22, FLOOD_DMG = 45, FLOOD_WAVES = [1, 3, 5], NEREUS_SEA = 0x14a07e;
const BOSS_CDS = ['ringCd', 'volleyCd', 'spawnCd', 'slamCd', 'chargeCd', 'beamCd', 'spiralCd', 'breathCd', 'laserCd'];
// the hero's sigil: its stages, their names and colours (stage 1 takes the hero's own colour)
const SIGIL = [
  { name: 'Spark', c: 0x6fe7ff },
  { name: 'Awakened', c: 0x5dffc0 },
  { name: 'Radiant', c: 0xffd27a },
  { name: 'Ascendant', c: 0xd08cff },
  { name: 'Godlike', c: 0xfff2c0 },
];
// Light Step: the hero streaks through the swarm as light (untouchable for the moment it lasts),
// burning and slowing every foe it passes through. How long, how fast, how long until the next.
const DASH_TIME = 0.17, DASH_SPEED = 27, DASH_COOLDOWN = 1.6;
// Gather: every gem on screen flies to the hero (choose the moment: a level just before a boss)
const GATHER_COOLDOWN = 25, GATHER_R = 34;
const CS = 2.5; // spatial grid cell size
// The colours of the hero's fire: strong and clear, each its own (cyan bolts, violet shards, gold
// lances, green plasma). Pushed two or three times brighter, as they were, every one of them burned
// out to the same white with a wide glare round it.
const BOLT_C = new THREE.Color(0x38d4ff).multiplyScalar(1.5);
const SPIRE_C = new THREE.Color(0xb07cff).multiplyScalar(1.7);
const LANCE_C = new THREE.Color(0xffb020).multiplyScalar(1.6);
const PLASMA_C = new THREE.Color(0x4dff9a).multiplyScalar(1.6);
// the astral arms: starlight cyan, sunlight gold, comet violet; and the lances' own beam
const NEEDLE_C = new THREE.Color(0x7fe9ff).multiplyScalar(1.6);
const SUN_C = new THREE.Color(0xffd36b).multiplyScalar(1.5);
const RAIL_C = new THREE.Color(0x9fd0ff).multiplyScalar(1.5);
const COMET_C = new THREE.Color(0xc9a0ff).multiplyScalar(1.6);
const BEAM_C = glow(0xffe27a, 1.25);
// Fire style Alien tech: toxic-green plasma bolts, red-orange lances, magenta shards, green
// lightning, a red laser beam, teal plasma orbs (whatever the sigil's colour)
const ALIEN_BOLT_C = new THREE.Color(0x5dff6a).multiplyScalar(1.7);
const ALIEN_LANCE_C = new THREE.Color(0xff5a2a).multiplyScalar(1.7);
const ALIEN_SPIRE_C = new THREE.Color(0xff3dd8).multiplyScalar(1.7);
const ALIEN_ARC_C = new THREE.Color(0x7dff5a).multiplyScalar(1.8);
const ALIEN_BEAM_C = new THREE.Color(0xff4a2a).multiplyScalar(1.5);
const ALIEN_HALO_C = new THREE.Color(0x5dffb0).multiplyScalar(1.5);
const ASTRAL_HALO_C = glow(0xffaa28, 1.45);
const WHITE = new THREE.Color(1, 1, 1);

// the combo ladder (from the top): the mark, the word, the announcer's line
const LADDER = [
  [1500, 'LIGHT ETERNAL', 'c1000'], [1200, 'STARBORN', 'c800'], [1000, 'MASTER OF LIGHT', 'c700'], [900, 'BEYOND THE LIGHT', 'c600'],
  [800, 'LEGENDARY', 'c500'], [700, 'SUPERNOVA', 'c400'], [600, 'ASCENDED', 'c300'], [500, 'GODLIKE', 'c200'],
  [400, 'LIGHTSTORM', 'c100'], [300, 'UNSTOPPABLE', 'c50'], [200, 'RAMPAGE', 'c25'],
];

// the winner's film (see updateCamera): one unbroken move in slow motion, its length in seconds of
// real time, and its keys: at a share of the film, the distance (a share of the battle view's), the
// pitch and the height looked at. Between keys it eases; the camera never cuts.
const WIN_FILM = 6.8;
const WIN_SLOW = 0.35; // the world's speed while it runs (the fireworks drift, the cheer floats)
const WIN_HOLD = 2.6; // then the camera rests, still, close on the cheering hero, before the results
const WIN_KEYS = [
  [0, 1, null, 0.8], // (the battle view, as it was)
  [0.2, 0.46, 0.3, 1.45], // in close and low on the cheer
  [0.56, 0.86, 0.78, 1.0], // out and up over the arena and the fireworks
  [1, 0.37, 0.34, 1.35], // and in again, close to the face
];

// impact: every hit shoves a foe and rocks it back (IMPACT times the weapon's own push; a crit twice
// more). A killing blow that lands hard (a crit, the ultimate, a big push, or a body flying into it)
// launches the body: it flies and tumbles, bowls over the foes in its path (a knock-on: a little damage,
// a big shove, and a knock-on kill launches in turn), and with a Fire style bursts where it lands.
const IMPACT = 1.8, CRIT_PUSH = 1.8, LAUNCH_PUSH = 9, LAUNCH_MAX = 14, LAUNCH_T = 0.6, BOWL_DMG = 8;

export class Mission {
  constructor(app, id, heroId, opts = {}) {
    this.app = app;
    this.id = id;
    this.def = opts.def || MISSIONS[id];
    this.heroDef = HEROES[heroId];
    // A newcomer's first battles (fewer than three runs played): on the iPhone, a player who never
    // touched the screen saw the move hint for three seconds and died 36 s in, and one who moved waited
    // 29 s for a first level-up. So until the first move a hint stays up and hits land softer; and the
    // first level comes sooner (a lower first need, light gathered from twice as far until level 4).
    this.newcomer = (app.save.runs || 0) < 3 && !this.def.mode && !opts.trialHero && !opts.room;
    // a live room (rooms.js): a race against the clock, or a raid with the room's shared boss
    this.room = opts.room || null;
    this.roomDmg = 0;
    this.roomPlayers = (opts.room && opts.room.players) || 1;
    this.movedOnce = false;
    this.stillT = 0;
    // a legendary hero's own gift (Sera's Undertow, Kael's Sunforged)
    this.trait = (this.heroDef.trait && this.heroDef.trait.id) || null;
    this.scorchT = 1;
    // the costume worn (if it is yours): its look, its trail, its power
    const cid = app.save.costume && app.save.costume[heroId];
    this.costume = cid && app.save.costumes.includes(cid) && COSTUMES[cid] && COSTUMES[cid].hero === heroId ? COSTUMES[cid] : null;
    this.cpow = (this.costume && this.costume.pow) || {};
    this.opts = opts;
    this.theme = THEMES[this.def.theme];
    this.diffIdx = opts.diff || 0;
    this.diff = DIFFS[this.diffIdx];
    this.cryMul = opts.cryMul || 1; // the Crystal Vault pays more
    this.rubiesGot = 0;
    // tallies for goals
    this.bossKills = 0;
    this.eliteKills = 0;
    this.dashes = 0;
    this.ultsUsed = 0;
    this.armsTaken = 0;
    this.maxEnemies = app.isMobile ? 170 : 250;
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(40, 1, 0.5, 300);
    this.camDist = 28;
    this.camPitch = THREE.MathUtils.degToRad(54);
    this.camTarget = new THREE.Vector3();
    this.clock = 0;
    this.t = 0;
    this.phase = opts.surge ? 'intro' : 'play';
    this.introT = 0;
    this.endT = 0;
    this.done = null;
    this.enemies = [];
    this.shots = [];
    this.ebullets = [];
    this.pickups = [];
    this.spires = [];
    this.kills = 0;
    this.crystalsGot = 0;
    this.level = 1;
    this.xp = 0;
    this.need = this.firstNeed();
    this.pendingLevels = 0;
    this.ult = 0;
    this.spawnAcc = 0;
    this.eventIdx = 0;
    this.boss = null;
    this.pace = []; // (a challenge's pace: see trackPace)
    this.beacon = null;
    this.shake = 0; // camera "trauma": 0 calm … 1+ violent
    this.camZoom = 1;
    this.camPunch = 0;
    this.slow = 0;
    this.slowScale = 1;
    this.realDt = 0;
    // the mission opens with the camera swooping down from high above (or, on a stage with a view of its
    // own, until it is first won, across to its landmarks and in: def.reveal)
    this.reveal = this.def.reveal && !((app.save.stars[this.def.id] || 0) > 0) ? this.def.reveal : null;
    this.cine = { kind: 'intro', t: 0, dur: this.reveal ? this.reveal.dur : 1.8 };
    this.viewScale = { close: 0.86, normal: 1, wide: 1.15 }[app.save.view] || 1;
    this.blink = 0;
    this.vacuum = false;
    this.duel = null; // the final duel: just the hero and the boss, inside a ring of light
    this.debris = []; // pieces broken off a boss
    this.essences = []; // a fallen boss's essence, or the hero's light
    this.warn = BFX.makeWarnings(this.scene); // red marks on the ground before a big hit
    this._sigC = new THREE.Color();
    this.boltC = BOLT_C.clone();
    this.lanceC = LANCE_C.clone();
    this.spireC = SPIRE_C.clone();
    // everything the save carries into battle (the Ark, the costume, the shards, the sanctums, the
    // Stars' gifts, the gifts of the stages won, the hero's mastery): power.js, shared with the card
    // (a room on Fair: the hero's base strength only, no Ark, gifts, costume powers or mastery)
    const S0 = app.save, fair = opts.room && opts.room.fair;
    const P = lastingPower(fair ? { ...S0, ark: {}, stars: {}, align: {}, mastery: {}, solved: [], costume: {}, costumes: [] } : S0, heroId);
    this.base = P.base;
    this.mastery = P.mastery;
    // Aurel's All Light (the mythic hero): +15% power and health in every battle
    if (this.heroDef.trait && this.heroDef.trait.id === 'alllight') {
      this.base.maxHp *= 1.15;
      this.base.dmg *= 1.15;
    }
    // a stage lost before, in a row: the light returns stronger, +10% health and +8% power for each
    // fall, up to three (main.js counts them; a win ends it)
    this.fallen = (!this.def.mode && !opts.asc && (app.save.fallen || {})[id]) || 0;
    if (this.fallen) {
      this.base.maxHp *= 1 + 0.1 * this.fallen;
      this.base.dmg *= 1 + 0.08 * this.fallen;
      const n = this.fallen;
      setTimeout(() => app.ui.toast(`<b>Your light returns stronger:</b> +${n * 10}% health, +${n * 8}% power, for falling here ${n === 1 ? 'once' : n === 2 ? 'twice' : 'three times'}`, 4), 1600);
    }
    // an ascended form burns brighter: +10% power in its special stage
    if (this.def.form) this.base.dmg *= 1.1;
    // (a moon that races: the hero is quicker in it too)
    if (this.def.heroSpeed) this.base.speed *= this.def.heroSpeed;
    // a star's trial: its own rule plays it (astral.js)
    this.inStar = this.def.inStar || null;
    // the Daily Challenge's two twists for today
    this.xpMul = 1;
    this.powerMul = 1;
    this.endlessN = 0;
    const mods = this.def.mods || [];
    // Endless: the curses chosen before the run
    this.foeSpeed = this.def.foeSpeed || 1; // (a moon that races: everything in it is quicker)
    const curses = this.def.curses || [];
    if (curses.length) {
      const D = (this.diff = { ...this.diff });
      if (curses.includes('frail')) this.base.maxHp *= 0.7;
      if (curses.includes('swarm')) D.spawn *= 1.5;
      if (curses.includes('haste')) this.foeSpeed = 1.25;
      if (curses.includes('glass')) D.dmg *= 1.4;
      if (curses.includes('giants')) D.hp *= 1.6;
      if (curses.includes('gilded')) D.elite = 15;
    }
    if (mods.length) {
      const D = (this.diff = { ...this.diff });
      if (mods.includes('glass')) {
        this.base.dmg *= 1.4;
        D.dmg *= 1.4;
      }
      if (mods.includes('horde')) {
        D.spawn *= 1.35;
        D.hp *= 0.75;
      }
      if (mods.includes('gold')) D.elite = 15;
      if (mods.includes('tailwind')) this.base.speed *= 1.2;
      if (mods.includes('giants')) {
        D.hp *= 1.6;
        this.xpMul = 2;
      }
      if (mods.includes('surge')) this.powerMul = 0.5;
    }
    // Ascension: every twist of the chosen level and of the levels below it
    this.asc = opts.asc || 0;
    this.ascBoss = 1;
    if (this.asc > 0) {
      const D = (this.diff = { ...this.diff });
      for (const A of ASCENSION.slice(0, this.asc)) {
        if (A.hp) D.hp *= A.hp;
        if (A.dmg) D.dmg *= A.dmg;
        if (A.spawn) D.spawn *= A.spawn;
        if (A.speed) this.foeSpeed *= A.speed;
        if (A.elite) D.elite = Math.max(12, Math.round(D.elite * A.elite));
        if (A.maxHp) this.base.maxHp *= A.maxHp;
        if (A.boss) this.ascBoss *= A.boss;
      }
      D.cry = (D.cry || 1) * (1 + 0.2 * this.asc);
    }
    // run modifiers: rerolls / banishes / luck / combo / crits / chests
    this.rerolls = 2 + (ark.reroll || 0);
    this.banishes = 1;
    this.banished = new Set();
    this.luck = ark.luck || 0;
    this.combo = 0;
    this.comboT = 0;
    // adrenaline (0–1): kills pump it up, so a hot streak makes the hero run and shoot faster
    // (instead of slow-motion beats, which made a busy fight feel like lag)
    this.adren = 0;
    this.adrenHold = 0;
    this.adrenCalled = -99;
    this.bestCombo = 0;
    this.nextMilestone = 25;
    this.comboRung = LADDER.length; // the highest rung of the ladder this combo has called
    this.crits = 0;
    this.evolutions = 0;
    this.chestsPending = 0;
    this.chestsOpened = 0;
    this.nextElite = 24;
    // every stage is a step harder (data.js tierScale); later worlds ramp faster
    this.tier = tierScale(this.def.tier || this.def.num || 1);
    // situational power-ups: active timers, and when the next one drops
    this.powers = {};
    this.powerT = 15;
    this.floaters = [];
    this.weapons = { ...this.heroDef.start };
    this.headStart();
    if (mods.includes('armory') && this.def.armory) this.weapons[this.def.armory] = (this.weapons[this.def.armory] || 0) + 1;
    const seen = app.save.seen;
    this.seenSets = { w: new Set(seen.w), x: new Set(seen.x), e: new Set(seen.e), b: new Set(seen.b) };
    for (const w in this.weapons) this.note('w', w);
    this.passives = {};
    this.recalc();
    this.hp = this.stats.maxHp;
    this.timers = { bolt: 0.2, pulse: 1.2, arc: 0.8, spire: 0.4 };
    this.haloAngle = 0;
    this.player = { x: this.def.start ? this.def.start[0] : 0, z: this.def.start ? this.def.start[1] : this.def.obj.type === 'defend' ? 4 : 0, vx: 0, vz: 0, yaw: 0, invuln: 0, moving: 0, dead: false };
    this.camTarget.set(this.player.x, 0, this.player.z);
    this.grid = new Map();
    this._near = [];
    this.build();
    if (opts.surge) this.startSurge();
    else {
      this.app.ui.banner(this.def.name.toUpperCase(), this.def.goal + (this.diffIdx ? ' · ' + this.diff.name.toUpperCase() + ' MODE' : ''), 2.4, true);
      // (not while the controls card is still shown at a stage's start: it says all of this; and never over a
      // banner, such as a challenge's: one message at a time)
      if ((app.save.hints || 0) < 5 && (app.save.ctlSeen || 0) >= 3) {
        app.save.hints = (app.save.hints || 0) + 1;
        const how = app.isMobile ? 'Drag anywhere to move · DASH to dodge · the round button for your ultimate'
          : 'Hold the mouse to run toward it, or WASD · Shift = dash · Space = ultimate';
        app.ui.whenFree(() => app.mission === this && app.ui.toast(how, 4), 2600);
      }
    }
  }

  // ---------------------------------------------------------------- setup
  build() {
    const th = this.theme, sc = this.scene;
    sc.background = new THREE.Color(th.sky);
    sc.fog = new THREE.Fog(th.fog, th.fogNear, th.fogFar);
    // softer fill + stronger key light = more shape and contrast
    this.hemi = new THREE.HemisphereLight(th.hemi[0], th.hemi[1], th.hemi[2] * 0.75);
    sc.add(this.hemi);
    const sun = new THREE.DirectionalLight(th.sun[0], th.sun[1] * 1.35);
    sun.position.set(-8, 16, 6);
    sun.shadow.mapSize.set(2048, 2048);
    const sc2 = sun.shadow.camera;
    sc2.left = -24;
    sc2.right = 24;
    sc2.top = 24;
    sc2.bottom = -24;
    sc2.near = 1;
    sc2.far = 60;
    sun.shadow.bias = -0.0008;
    sun.shadow.normalBias = 0.03;
    sc.add(sun, sun.target);
    this.sun = sun;
    const O = this.def.obj, path = O.path || [];
    const avoid = [...(this.def.portals || []).flat(), ...(O.vents || []), ...(O.towers || []), ...(O.keep || []), ...path, ...(this.def.start ? [this.def.start] : [])];
    for (let i = 1; i < path.length; i++) for (const k of [0.33, 0.66]) avoid.push([path[i - 1][0] + (path[i][0] - path[i - 1][0]) * k, path[i - 1][1] + (path[i][1] - path[i - 1][1]) * k]);
    if (this.def.start && path.length) avoid.push([(this.def.start[0] + path[0][0]) / 2, (this.def.start[1] + path[0][1]) / 2]);
    // the arena lives in a group of its own, so a portal can carry the stage into another realm
    this.arenaRoot = new THREE.Group();
    sc.add(this.arenaRoot);
    this.arena = Models.buildArena(this.arenaRoot, th, ARENA_R, avoid);
    this.obstacles = this.arena.obstacles;
    if (th.decor === 'moon') Lum.earthInTheSky(sc, earthMapCanvas(512, true));

    this.hero = (Models.HERO_MODELS[this.heroDef.id] || Models.makeLyra)(this.costume);
    // in a special stage the hero takes an ascended form (Solar inside the central sun, Eclipse in Sol)
    if (this.def.form) Models.ascend(this.hero, this.def.form);
    // the Arena rank look worn (Gold Laurel, Crystal Mantle), on any hero
    const S0 = this.app.save;
    if (S0.rankLook && rankLookOpen(S0, S0.rankLook)) Models.addRankLook(this.hero, S0.rankLook);
    this.hero.group.scale.setScalar(1.3);
    sc.add(this.hero.group);
    const look = this.costume ? this.costume.color : this.heroDef.color;
    this.pool = Models.lightPool(look);
    this.heroCol = new THREE.Color(look);
    this.pool.material.color.copy(glow(this.heroDef.color, 0.32));
    {
      const shade = new THREE.Mesh(new THREE.CircleGeometry(1.15, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.5, depthWrite: false }));
      shade.position.y = -0.02;
      shade.renderOrder = -1;
      const ring = new THREE.Mesh(new THREE.RingGeometry(1.05, 1.2, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: glow(this.heroDef.color, 1.25), transparent: true, opacity: 0.85, depthWrite: false }));
      ring.position.y = 0.02;
      this.pool.add(shade, ring);
      this.buildSigil(ring);
    }
    sc.add(this.pool);
    // at night the hero carries a warm lamp: the foes coming at them stay in sight
    if (th.night) {
      this.heroLamp = new THREE.PointLight(0xffd8a8, 70, 24, 2);
      sc.add(this.heroLamp);
    }

    this.etypes = {};
    const makers = foeMakers(this.def.world), geos = {};
    for (const k in makers) geos[k] = enemyGeo(foeKey(k, this.def.world), makers[k]);
    // default tint per kind (multiplied with the vertex colours)
    this.tints = this.theme.silver ? {} : { swarmer: [1.25, 1.3, 0.7], ...(this.theme.tints || {}) };
    for (const k in geos) {
      const max = k === 'scaleling' || k === 'swarmer' || k === 'splitling' || k === 'mantling' || k === 'walker' || k === 'corsair' || k === 'shade' ? this.maxEnemies + 90 : 190;
      const body = new Batch(geos[k].body, new THREE.MeshLambertMaterial({ vertexColors: true }), max, true);
      const gl = new Batch(geos[k].glow, new THREE.MeshBasicMaterial({ vertexColors: true }), max);
      if (th.silver) {
        // reflections: one silver body for every kind (their eyes still glow)
        body.mesh.material.vertexColors = false;
        body.mesh.material.color.set(th.silver);
      }
      sc.add(body.mesh, gl.mesh);
      this.etypes[k] = { body, glow: gl };
    }
    this.shadows = new Batch(
      new THREE.CircleGeometry(1, 18).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.3, depthWrite: false }),
      this.maxEnemies + 220
    );
    this.shadows.mesh.renderOrder = -1;
    this.shotB = new Batch(new THREE.CapsuleGeometry(0.09, 0.55, 2, 6).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffffff }), 500, true);
    this.ebB = new Batch(new THREE.IcosahedronGeometry(0.24, 1), new THREE.MeshBasicMaterial({ color: glow(0xff3d6e, 2.6) }), 400);
    this.xpB = new Batch(new THREE.OctahedronGeometry(0.17, 0), new THREE.MeshBasicMaterial({ color: 0xffffff }), 900, true);
    this.cryB = new Batch(new THREE.OctahedronGeometry(0.24, 0), new THREE.MeshBasicMaterial({ color: glow(0x58e6ff, 2.8) }), 150);
    this.rubyB = new Batch(new THREE.OctahedronGeometry(0.3, 0), new THREE.MeshBasicMaterial({ color: glow(0xff3a5c, 3.2) }), 12);
    this.healB = new Batch(new THREE.IcosahedronGeometry(0.25, 1), new THREE.MeshBasicMaterial({ color: glow(0xff6f9a, 2.8) }), 40);
    this.chestB = new Batch(Models.chestGeo(), new THREE.MeshBasicMaterial({ vertexColors: true }), 12);
    this.vortexB = new Batch(new THREE.TorusGeometry(0.32, 0.08, 6, 24), new THREE.MeshBasicMaterial({ color: glow(0xffffff, 3) }), 8);
    this.auraB = new Batch(
      new THREE.RingGeometry(0.9, 1.15, 32).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: glow(0xffc94d, 2.4), transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false }),
      20
    );
    for (const b of [this.shadows, this.shotB, this.ebB, this.xpB, this.cryB, this.rubyB, this.healB, this.chestB, this.vortexB, this.auraB]) sc.add(b.mesh);

    this.particles = new Particles(sc, this.app.isMobile ? 380 : 800);
    this.fireFx = new FireFX(sc); // the Fire styles Prism, Ribbons, Darts and Starlight (firefx.js)
    this.nums = new Numbers(sc); // damage numbers, drawn in the picture (fx.js)
    this.lightning = new Lightning(sc);
    this.rings = new Rings(sc);

    this.haloMeshes = [];
    const hg = new THREE.SphereGeometry(0.24, 14, 10);
    const hm = new THREE.MeshBasicMaterial({ color: glow(0xffaa28, 1.45) }); // (a deep gold orb: at 3 times this it was a white-hot ball of glare)
    for (let i = 0; i < 5; i++) {
      const m = new THREE.Mesh(hg, hm);
      m.visible = false;
      sc.add(m);
      this.haloMeshes.push(m);
    }
    this.haloMat = hm;
    this.applyFireStyle();
    this.spireModels = [];
    for (let i = 0; i < 10; i++) {
      const s = Models.makeSpire();
      s.group.visible = false;
      s.used = false;
      sc.add(s.group);
      this.spireModels.push(s);
    }
    if (this.def.obj.type === 'defend') {
      const b = this.def.obj.beacon;
      // (the Ring-Court: the Speaker's Stone, where the Council's votes are counted; every seat the
      // hero's stars have won makes the count 2 s quicker, at most 40 s)
      this.beacon = { x: 0, z: 0, hp: b, max: b, r: 1.5, model: this.def.obj.vote ? Saturn.makeSpeaker() : Models.makeBeacon() };
      if (this.def.obj.vote) {
        this.vote = this.councilVote();
        this.voteTime = this.def.obj.time - Math.min(40, this.vote.sway * 2);
      }
      sc.add(this.beacon.model.group);
    }
    this.corpses = [];
    this.launched = 0; // bodies in flight (see kill)
    // new enemy attacks and new weapons
    this.lobs = [];
    this.puddles = [];
    this.strikes = [];
    this.chakrams = [];
    const add = (b) => (sc.add(b.mesh), b);
    const addMat = (col, k, op) => new THREE.MeshBasicMaterial({ color: glow(col, k), transparent: op < 1, opacity: op, blending: op < 1 ? THREE.AdditiveBlending : THREE.NormalBlending, depthWrite: op >= 1 });
    this.lobB = add(new Batch(new THREE.IcosahedronGeometry(0.28, 1), addMat(0x9adf4a, 2.4, 1), 40));
    this.puddleB = add(new Batch(new THREE.CircleGeometry(1, 28).rotateX(-Math.PI / 2), addMat(0x7adf3a, 1.1, 0.42), 40));
    this.strikeWarnB = add(new Batch(new THREE.RingGeometry(0.9, 1, 40).rotateX(-Math.PI / 2), addMat(0xffb85a, 1.1, 0.5), 30));
    this.strikeB = add(new Batch(new THREE.IcosahedronGeometry(0.5, 1), addMat(0xffc070, 1.8, 1), 30));
    this.chakB = add(new Batch(new THREE.TorusGeometry(0.42, 0.09, 6, 22).rotateX(Math.PI / 2), addMat(0x9fe9ff, 2.0, 1), 24));
    this.mines = [];
    this.wisps = [];
    this.wells = [];
    this.mineB = add(new Batch(new THREE.OctahedronGeometry(0.32, 0), addMat(0xffe36b, 2.2, 1), 24));
    this.mineRingB = add(new Batch(new THREE.RingGeometry(0.55, 0.68, 28).rotateX(-Math.PI / 2), addMat(0xffe36b, 1.4, 0.7), 24));
    this.wispB = add(new Batch(new THREE.IcosahedronGeometry(0.2, 1), addMat(0xb8ffcf, 2.6, 1), 48));
    this.rocketB = add(new Batch(new THREE.CapsuleGeometry(0.1, 0.42, 2, 6).rotateX(Math.PI / 2), addMat(0xffb070, 2.4, 1), 64));
    // the Arms Cache: a dark alien crate with a glowing band in its weapon's colour
    this.crateB = add(new Batch(new THREE.BoxGeometry(1.1, 0.66, 0.78), new THREE.MeshStandardMaterial({ color: 0x2c3650, roughness: 0.45, metalness: 0.65 }), 4));
    this.crateBandB = add(new Batch(new THREE.BoxGeometry(1.16, 0.12, 0.84), new THREE.MeshBasicMaterial({ color: 0xffffff }), 4, true));
    // the star shard (astral arms): a crystal of light standing on its point, a fine ring round it
    this.shardB = add(new Batch(new THREE.OctahedronGeometry(0.42, 0).scale(1, 1.7, 1), new THREE.MeshBasicMaterial({ color: 0xffffff }), 4, true));
    this.shardRingB = add(new Batch(new THREE.TorusGeometry(0.62, 0.025, 4, 32).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffffff }), 4, true));
    // the Comet Choir's comets: small turning stars
    this.cometB = add(new Batch(new THREE.OctahedronGeometry(0.17, 0), new THREE.MeshBasicMaterial({ color: 0xffffff }), 64, true));
    // the astral emblem at the hero's shoulder while a gift lasts: a long crystal pointing where it
    // strikes, inside two fine rings that turn
    {
      const g = new THREE.Group(), glowM = new THREE.MeshBasicMaterial({ color: 0xffffff });
      const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0).scale(1, 1, 2.4), glowM);
      const rA = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.018, 4, 28), glowM);
      const rB = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.018, 4, 28), glowM);
      rB.rotation.y = Math.PI / 2;
      g.add(core, rA, rB);
      g.visible = false;
      sc.add(g);
      this.armsStar = { g, mat: glowM, aim: undefined, rA, rB };
    }
    // the alien gun that floats at the hero's shoulder
    {
      const g = new THREE.Group(), glowM = new THREE.MeshBasicMaterial({ color: 0xffffff });
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.2, 0.9, 8).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x28324a, metalness: 0.7, roughness: 0.35 }));
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.05, 6, 20), glowM);
      ring.position.z = -0.12;
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.32, 8).rotateX(Math.PI / 2), glowM);
      tip.position.z = 0.58;
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.04, 0.3), glowM);
      fin.position.z = -0.28;
      g.add(body, ring, tip, fin);
      g.visible = false;
      sc.add(g);
      this.armsGun = { g, mat: glowM, aim: undefined };
    }
    this.wellB = add(new Batch(new THREE.RingGeometry(0.15, 1, 48, 1).rotateX(-Math.PI / 2), addMat(0x9a6aff, 1.1, 0.3), 6));
    this.wellRimB = add(new Batch(new THREE.TorusGeometry(1, 0.06, 6, 48).rotateX(Math.PI / 2), addMat(0xd8b8ff, 2, 1), 6));
    // Harp Strings: a bright solid string (solid, so it reads on a pale floor too) with a dark line under it on the
    // ground; the lilac blur of a string that shakes when it cuts (a long diamond: wide in the middle, still at the
    // ends, as a plucked string looks); gold pegs on little posts at its ends, and a gold frame joining a harp's ends
    this.strings = [];
    this.strB = add(new Batch(new THREE.BoxGeometry(1, 0.075, 0.075), new THREE.MeshBasicMaterial({ color: 0xffffff }), 48, true));
    this.strBlurB = add(new Batch(new THREE.OctahedronGeometry(0.5, 0), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false }), 48, true));
    this.strShadeB = add(new Batch(new THREE.BoxGeometry(1, 0.01, 0.2), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.32, depthWrite: false }), 48));
    this.strPegB = add(new Batch(new THREE.OctahedronGeometry(0.13, 0), new THREE.MeshBasicMaterial({ color: glow(0xffc870, 1.6) }), 96));
    this.strGoldB = add(new Batch(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshLambertMaterial({ color: 0xc9953a, emissive: 0x4a3010 }), 192));
    // Tide Wave: each wave is a row of short pieces along its arc, each a deep-blue wall of water (solid, so it reads on
    // Sirius' pale sand), a brighter band and a white foam crest along its front. (Solid, and the same plain material
    // as the harp's string: no new shader is built, and no wide see-through sheet to fill on a phone.)
    this.tideWaves = [];
    this.twB = add(new Batch(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: 0xffffff }), 660, true));
    // Prism Beam: a crystal turning over the hero, and its rays: a bright solid core in its colour (solid, so it reads on a
    // pale floor) inside a soft glow (the same plain and see-through materials as the harp's: no new shader is built)
    this.prismCast = null;
    this.prismB = add(new Batch(new THREE.OctahedronGeometry(0.36, 0), new THREE.MeshBasicMaterial({ color: 0xffffff }), 2, true));
    this.rayB = add(new Batch(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: 0xffffff }), 16, true));
    this.rayGlowB = add(new Batch(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false }), 24, true));
    // Comet Tail: the pieces of the tail, the foes burning, the boss's own burn; flames and their glow on the ground
    this.cometTail = [];
    this.cometBurn = [];
    this.cometBoss = null;
    this.tailB = add(new Batch(new THREE.ConeGeometry(0.5, 1, 7).translate(0, 0.5, 0), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.75, blending: THREE.AdditiveBlending, depthWrite: false }), CT_MAX + 120, true));
    this.tailGlowB = add(new Batch(new THREE.CircleGeometry(1, 14).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.45, blending: THREE.AdditiveBlending, depthWrite: false }), CT_MAX, true));
    // Fever Bloom: the flowers, the fevered foes, the falls waiting to spread, the petals flying, the boss's own fever;
    // petals (a flattened egg from its base out along z), a ring of glow round each flower and under each fevered foe
    this.blooms = [];
    this.bloomSick = [];
    this.bloomSeeds = [];
    this.bloomFlights = [];
    this.bloomBoss = null;
    this.petalB = add(new Batch(new THREE.SphereGeometry(0.5, 8, 6).scale(0.42, 0.14, 1).translate(0, 0, 0.5), new THREE.MeshBasicMaterial({ color: 0xffffff }), BL_MAX * 7 + 60, true));
    // Cold Crown: each shard's growth (0 to 1; 1 ready), the shards flying, the foes held in ice; the shards (an
    // octahedron drawn out along z: the crown's, those in flight, and the ice round each foe held), the crown's circlet
    // Saturn's Rings: how far the rings have turned, the moons' mending to spend; the rocks and the moons (lit, the
    // swarm's own material: no new shader)
    // Star-Gate: the open gates; their rims (lit, as the rings' rocks: no new shader), the stars riding them and the
    // star road between each pair (as the crown's ice), and the swirl inside (as the bloom's glow)
    this.gates = [];
    // Rogue Planet: how far round the orbit (the mean anomaly), the orbit's far end and where it turns to, each planet's
    // last place; the planets (faceted iron, mottled face by face; lit as the swarm: no new shader), their burning bands,
    // the glow under them and the dots of the path
    // Dust Devil: the devils (each: where it is, where it heads, its life, the foes it holds); their funnels (rings of
    // dust, see-through as the planets' glow: no new shader), the dust whirling round them, and the shadow on the ground (as the planets' glow)
    this.devils = [];
    const ddGeo = (g) => g.setAttribute('color', new THREE.Float32BufferAttribute(new Array(g.attributes.position.count * 3).fill(1), 3));
    // Moon Shadow: the moons (each: where it is, where it drifts to); the moons themselves (mottled, lit as the rogue
    // planets: no new shader), their shadows on the ground (see-through, as the dust devils' rings), the pale rim of each
    // shadow and the halo round each moon (as the planets' glow), and the motes of moonlight
    this.moons = [];
    // Shard Burst: the shards in the air (each: where, its way, how far it has gone, its damage, its burst's depth),
    // the kills waiting to burst; the shards drawn as long splinters of pale violet crystal (as the planets' dots)
    this.shards = [];
    this.sbQueue = [];
    this.sbGen = 0;
    // Star Flail: the stars (each: where, how fast); the chains' links (as the planets' dots), the stars themselves (three
    // long crossed points each, lit as the planets: no new shader) and the glow under each (as the planets' glow)
    this.flails = [];
    this.flailB = add(new Batch(ddGeo(new THREE.OctahedronGeometry(1, 0)), new THREE.MeshLambertMaterial({ vertexColors: true }), FL_MAX_N * 3, true));
    this.flailLinkB = add(new Batch(new THREE.OctahedronGeometry(0.06, 0), new THREE.MeshBasicMaterial({ color: 0xffffff }), FL_MAX_N * FL_LINKS, true));
    this.flailGlowB = add(new Batch(new THREE.RingGeometry(0.3, 1, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false }), FL_MAX_N, true));
    this.shardB = add(new Batch(new THREE.OctahedronGeometry(1, 0), new THREE.MeshBasicMaterial({ color: 0xffffff }), (SB_MAX + 8) * 2, true));
    this.devilRingB = add(new Batch(ddGeo(new THREE.TorusGeometry(1, 0.08, 5, 28).rotateX(Math.PI / 2)), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.36, depthWrite: false }), DD_MAX * DD_RINGS, true));
    this.devilDustB = add(new Batch(new THREE.OctahedronGeometry(0.08, 0), new THREE.MeshBasicMaterial({ color: 0xffffff }), DD_MAX * DD_DUST, true));
    this.devilGlowB = add(new Batch(new THREE.RingGeometry(0.3, 1, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false }), DD_MAX, true));
    this.rogueM = 0;
    this.rogueAx = 0;
    this.rogueLook = 0;
    this.rogueAxT = 0;
    this.rogueLast = [];
    const rgGeo = (g, mottle) => {
      const n = g.attributes.position.count, c = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) c[i * 3] = c[i * 3 + 1] = c[i * 3 + 2] = mottle ? 0.6 + 0.55 * satHash(Math.floor(i / 3) * 3.7 + 1) : 1;
      return g.setAttribute('color', new THREE.BufferAttribute(c, 3));
    };
    this.rogueB = add(new Batch(rgGeo(new THREE.IcosahedronGeometry(1, 2), true), new THREE.MeshLambertMaterial({ vertexColors: true }), 2, true));
    this.rogueBandB = add(new Batch(rgGeo(new THREE.TorusGeometry(1.3, 0.05, 6, 48).rotateX(Math.PI / 2), false), new THREE.MeshLambertMaterial({ vertexColors: true }), 2, true));
    this.rogueGlowB = add(new Batch(new THREE.RingGeometry(0.3, 1, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false }), 2, true));
    this.rogueDotB = add(new Batch(new THREE.OctahedronGeometry(0.07, 0), new THREE.MeshBasicMaterial({ color: 0xffffff }), RG_DOTS, true));
    this.lunarMoonB = add(new Batch(rgGeo(new THREE.IcosahedronGeometry(1, 2), true), new THREE.MeshLambertMaterial({ vertexColors: true }), LS_MAX, true));
    this.lunarDiscB = add(new Batch(new THREE.CircleGeometry(1, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.55, depthWrite: false }), LS_MAX, true));
    this.lunarRimB = add(new Batch(new THREE.RingGeometry(0.94, 1, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false }), LS_MAX * 2, true));
    this.lunarDotB = add(new Batch(new THREE.OctahedronGeometry(0.06, 0), new THREE.MeshBasicMaterial({ color: 0xffffff }), LS_MAX * LS_DOTS, true));
    const gtGeo = (g) => g.setAttribute('color', new THREE.Float32BufferAttribute(new Array(g.attributes.position.count * 3).fill(1), 3));
    this.gateRimB = add(new Batch(gtGeo(new THREE.TorusGeometry(1, 0.05, 6, 40).rotateX(Math.PI / 2)), new THREE.MeshLambertMaterial({ vertexColors: true }), GT_MAX * 2, true));
    this.gateStarB = add(new Batch(new THREE.OctahedronGeometry(0.08, 0), new THREE.MeshBasicMaterial({ color: 0xffffff }), GT_MAX * 20, true));
    this.gateGlowB = add(new Batch(new THREE.RingGeometry(0.9, 1, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false }), GT_MAX * 6, true));
    this.satSpin = 0;
    this.satHeal = 0;
    const satGeo = (g) => g.setAttribute('color', new THREE.Float32BufferAttribute(new Array(g.attributes.position.count * 3).fill(1), 3));
    this.satRockB = add(new Batch(satGeo(new THREE.IcosahedronGeometry(0.2, 0)), new THREE.MeshLambertMaterial({ vertexColors: true }), SR_ROCKS * 2 * (1 + SR_DUST), true));
    this.satMoonB = add(new Batch(satGeo(new THREE.SphereGeometry(0.42, 14, 10)), new THREE.MeshLambertMaterial({ vertexColors: true }), 2, true));
    this.crown = [];
    this.crownShots = [];
    this.crownIcy = [];
    this.crownGap = 0;
    this.iceB = add(new Batch(new THREE.OctahedronGeometry(0.2, 0).scale(0.55, 0.55, 2), new THREE.MeshBasicMaterial({ color: 0xffffff }), 220, true));
    this.circletB = add(new Batch(new THREE.RingGeometry(0.88, 1, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.6, blending: THREE.AdditiveBlending, depthWrite: false }), 1, true));
    this.bloomGlowB = add(new Batch(new THREE.RingGeometry(0.84, 1, 28).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false }), BL_MAX + 260, true));
    // fire breath: a flickering cone from the mouth (tip) to the far end
    this.fireMat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
      uniforms: { uTime: { value: 0 } },
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0); }',
      fragmentShader: `uniform float uTime; varying vec2 vUv;
        float hh(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float nn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
          return mix(mix(hh(i), hh(i + vec2(1.0, 0.0)), f.x), mix(hh(i + vec2(0.0, 1.0)), hh(i + vec2(1.0, 1.0)), f.x), f.y); }
        void main(){
          float along = 1.0 - vUv.y;
          float fl = nn(vec2(vUv.x * 9.0, along * 5.0 - uTime * 7.0)) * 0.7 + nn(vec2(vUv.x * 21.0, along * 11.0 - uTime * 13.0)) * 0.3;
          vec3 c = mix(vec3(1.0, 0.78, 0.35), vec3(1.0, 0.32, 0.04), smoothstep(0.0, 0.45, along));
          c = mix(c, vec3(0.6, 0.08, 0.02), smoothstep(0.6, 1.0, along));
          float a = (0.12 + fl * 0.55) * (1.0 - smoothstep(0.7, 1.0, along)) * smoothstep(0.0, 0.05, along);
          gl_FragColor = vec4(c * 1.15, a);
        }`,
    });
    this.fireB = add(new Batch(new THREE.ConeGeometry(2.6, 6, 18, 6, true).rotateX(-Math.PI / 2).translate(0, 0, 3), this.fireMat, 24));
    const sec = [];
    for (let i = 0; i < 12; i++) {
      const a0 = -0.42 + (0.84 * i) / 12, a1 = -0.42 + (0.84 * (i + 1)) / 12;
      sec.push(0, 0, 0, Math.sin(a1) * 6.2, 0, Math.cos(a1) * 6.2, Math.sin(a0) * 6.2, 0, Math.cos(a0) * 6.2);
    }
    const secGeo = new THREE.BufferGeometry();
    secGeo.setAttribute('position', new THREE.Float32BufferAttribute(sec, 3));
    secGeo.computeVertexNormals();
    const warnMat = addMat(0xff5a2a, 1.2, 0.26);
    warnMat.side = THREE.DoubleSide;
    this.fireWarnB = add(new Batch(secGeo, warnMat, 24));
    this.firePudB = add(new Batch(new THREE.CircleGeometry(1, 20).rotateX(-Math.PI / 2), addMat(0xff6a1a, 1.6, 0.5), 80));
    this.powB = add(new Batch(new THREE.OctahedronGeometry(0.42, 0), new THREE.MeshBasicMaterial({ color: 0xffffff }), 8, true));
    // the shield round the hero (the Light Shield, and Kael's Sun Bastion in gold): an energy shell,
    // clear in the middle and bright at its rim, a faint lattice over it and a band of light
    // sweeping up it (a plain glowing ball read as a bubble over the hero)
    this.shieldMat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      uniforms: { uTime: { value: 0 }, uC: { value: new THREE.Color(0x9fd8ff) }, uA: { value: 1 } },
      vertexShader: `varying vec3 vN; varying vec3 vV; varying vec3 vP;
        void main(){ vP = position; vec4 w = modelMatrix * vec4(position, 1.0); vN = normalize(mat3(modelMatrix) * normal);
          vV = normalize(cameraPosition - w.xyz); gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: `uniform float uTime; uniform vec3 uC; uniform float uA; varying vec3 vN; varying vec3 vV; varying vec3 vP;
        void main(){
          vec3 p = normalize(vP);
          float fr = pow(1.0 - abs(dot(normalize(vN), vV)), 2.8);
          float lon = atan(p.z, p.x) * 1.9099 + uTime * 0.25, lat = asin(clamp(p.y, -1.0, 1.0)) * 3.8197;
          vec2 g = abs(fract(vec2(lon * 2.0, lat * 1.5)) - 0.5);
          float lat_ = 1.0 - smoothstep(0.0, 0.05, min(g.x, g.y));
          float sweep = exp(-pow((p.y - (fract(uTime * 0.55) * 2.6 - 1.3)) * 5.0, 2.0));
          float a = (fr * 0.8 + lat_ * 0.1 * (0.35 + fr) + sweep * (0.08 + fr * 0.25)) * uA;
          gl_FragColor = vec4(uC * (1.1 + fr * 0.8 + sweep * 0.6), a);
        }`,
    });
    this.shieldMesh = new THREE.Mesh(new THREE.SphereGeometry(1.25, 40, 24), this.shieldMat);
    this.shieldMesh.visible = false;
    sc.add(this.shieldMesh);
    this.beams = [];
    // soft-edged beam: bright core, fading sides
    const bc = document.createElement('canvas');
    bc.width = 64;
    bc.height = 4;
    const bx = bc.getContext('2d');
    const gr = bx.createLinearGradient(0, 0, 64, 0);
    gr.addColorStop(0, 'rgba(255,255,255,0)');
    gr.addColorStop(0.38, 'rgba(255,255,255,0.35)');
    gr.addColorStop(0.5, 'rgba(255,255,255,1)');
    gr.addColorStop(0.62, 'rgba(255,255,255,0.35)');
    gr.addColorStop(1, 'rgba(255,255,255,0)');
    bx.fillStyle = gr;
    bx.fillRect(0, 0, 64, 4);
    const beamTex = new THREE.CanvasTexture(bc);
    for (let i = 0; i < 8; i++) {
      const mat = addMat(0xffe27a, 1.25, 0.6);
      mat.map = beamTex;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2).translate(0, 0, 0.5), mat);
      m.visible = false;
      sc.add(m);
      this.beams.push({ m, t: 1 });
    }
    this.frostDisc = new THREE.Mesh(new THREE.CircleGeometry(1, 48).rotateX(-Math.PI / 2), addMat(0xbfefff, 0.9, 0.04)); // (faint: at 0.16 a wide field washed the ground and the hero white)
    this.frostRim = new THREE.Mesh(new THREE.RingGeometry(0.975, 1, 64).rotateX(-Math.PI / 2), addMat(0x9fdcff, 1.1, 0.4)); // (a fine line marks the field)
    this.frostDisc.position.y = 0.07;
    this.frostRim.position.y = 0.08;
    this.frostDisc.visible = this.frostRim.visible = false;
    sc.add(this.frostDisc, this.frostRim);
    this.dustT = 0;
    this.arms = null; // the arms held right now ({ id, t, cd }): an alien gun or an astral gift
    this.nextCache = 120; // the kill count that drops the next Arms Cache (the gaps grow)
    this.cachesDropped = 0;
    this.dmgBy = {}; // damage dealt, by weapon (for the run report)
    this.takenBy = {}; // damage taken, by what dealt it (for the death recap)
    this.lastHit = null;
    this.src = null; // the weapon dealing damage right now
    this.syn = new Set();
    this.dustColor = new THREE.Color(this.theme.ground[1]).multiplyScalar(1.4);
    this.twists = new Twists(this);
    // what casts real shadows (on High quality)
    this.hero.group.traverse((o) => {
      if (o.isMesh && !o.material.transparent && !o.material.isMeshBasicMaterial) o.castShadow = true;
    });
    for (const k in this.etypes) this.etypes[k].body.mesh.castShadow = true;
    this.arena.ground.receiveShadow = true;
    for (const o of this.arena.casters) o.castShadow = true;
    this.applyShadows(this.app.quality === 'high' && !this.app.isMobile);
    this.buildObjective();
    // a special stage's own rule (special.js): the black sun's pull, the photon storm
    this.special = makeSpecial(this);
    // a sun's or moon's own twist over a stage (marssky.js: Mars' far sun, Phobos, Deimos)
    this.twist = makeTwist(this) || VenusSky.makeVenusTwist(this) || MaldekSky.makeMaldekTwist(this) || OrionSky.makeOrionTwist(this) || SaturnSky.makeSaturnTwist(this) || Nibiru.makeNibiruTwist(this) || Pleiades.makePleiadesTwist(this) || Sirius.makeSiriusTwist(this) || Watch.makeWatchTwist(this) || Draco.makeDracoTwist(this) || Lyra.makeLyraTwist(this) || Arcturus.makeArcturusTwist(this) || Antares.makeAntaresTwist(this);
    // Antares's flares sweep its story stages (antares.js SolarFlares): the shade behind anything solid is safe
    this.flares = this.def.flare ? new Antares.SolarFlares(this, ARENA_R, this.def.flare) : null;
    // (the world fighting with you: Giza's pyramids fire on the swarm when the gathered light fills them)
    this.landmark = this.def.pyramids ? new Giza.PyramidStrike(this, this.def.pyramids) : null;
    // now and then a star falls: it opens the Astral Vault (vault.js)
    this.vault = Vault.eligible(this) ? new Vault.AstralVault(this, ARENA_R) : null;
  }

  // Mars: the vents to seal up Olympus, the light gates down Valles Marineris, and an arrow
  // on the ground that points the way to the next one
  // a ring of fire: a band rising out of (x, z) with a few gaps to slip through; it only hurts you
  spawnFireRing(x, z, nGaps = 3, speed = 7) {
    if (!this.ringMat) {
      this.ringMat = new THREE.MeshBasicMaterial({ color: glow(0xff8a2a, 2.3), transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
      this.fireRings = this.fireRings || [];
    }
    const gw = 0.6, off = rand(0, TAU), gaps = [];
    for (let i = 0; i < nGaps; i++) gaps.push((((off + (i / nGaps) * TAU + rand(-0.35, 0.35)) % TAU) + TAU) % TAU);
    gaps.sort((p, q) => p - q);
    const g = new THREE.Group();
    g.position.set(x, 0.14, z);
    for (let i = 0; i < nGaps; i++) {
      const a0 = gaps[i] + gw, a1 = i + 1 < nGaps ? gaps[i + 1] : gaps[0] + TAU;
      if (a1 - a0 > 0.05) g.add(new THREE.Mesh(new THREE.RingGeometry(0.93, 1, 96, 1, a0, a1 - a0).rotateX(-Math.PI / 2), this.ringMat));
    }
    this.scene.add(g);
    this.fireRings.push({ x, z, r: 0.8, speed, gaps, gw, g, hit: false });
    this.app.sfx.play('whoosh');
  }

  updateFireRings(dt) {
    if (!this.fireRings || !this.fireRings.length) return;
    const P = this.player;
    for (const F of this.fireRings) {
      F.r += F.speed * dt;
      F.g.scale.setScalar(F.r);
      if (!F.hit && this.phase === 'play' && !P.dead) {
        const dx = P.x - F.x, dz = P.z - F.z, d = Math.hypot(dx, dz);
        if (d > F.r * 0.93 - 0.45 && d < F.r + 0.45) {
          // the ring's arcs run the other way round from the world's angle (the geometry is laid flat)
          const th = (((-Math.atan2(dz, dx)) % TAU) + TAU) % TAU;
          const inGap = F.gaps.some((s) => (((th - s) % TAU) + TAU) % TAU < F.gw);
          if (!inGap) {
            F.hit = true;
            this.damagePlayer(14 * this.diff.dmg);
            this.particles.burst(P.x, 0.8, P.z, 0xff8a2a, 12, 5, 0.12, 0.4, 2);
          }
        }
      }
      if (F.r > ARENA_R + 6) F.done = true;
    }
    for (const F of this.fireRings) if (F.done) this.dropRing(F);
    this.fireRings = this.fireRings.filter((F) => !F.done);
  }

  dropRing(F) {
    this.scene.remove(F.g);
    F.g.traverse((o) => o.geometry && o.geometry.dispose());
  }

  clearRings() {
    if (!this.fireRings) return;
    for (const F of this.fireRings) this.dropRing(F);
    this.fireRings = [];
  }

  buildObjective() {
    const O = this.def.obj, sc = this.scene;
    if (O.type === 'vents') {
      this.vents = O.vents.map(([x, z], i) => {
        this.spawn(O.kind || 'vent', x, z); // (kind: 'relay' on the Moon; a magma vent elsewhere)
        const e = this.enemies[this.enemies.length - 1];
        e.fixed = true;
        e.yaw = rand(0, TAU);
        e.spawnT = 1;
        e.hp = e.maxHp = e.hp * [0.3, 0.6, 0.8][i]; // the first one is met with the weapons you start with
        e.under = i > 0; // only the lowest vent is awake; the next wakes when it is sealed
        e.shootCd = 4;
        e.ob = { x: e.x, z: e.z, r: 1.35 };
        this.obstacles.push(e.ob);
        return e;
      });
      this.ventsSealed = 0;
      // Orion's star-gates: each stands behind its anchor, facing the middle; it shuts when the anchor
      // breaks (see the render)
      if (O.kind === 'anchor') {
        this.starGates = this.vents.map((v) => {
          const d = Math.hypot(v.x, v.z) || 1, gx = v.x + (v.x / d) * 5, gz = v.z + (v.z / d) * 5;
          const g = Orion.makeStarGate(4.2);
          g.group.position.set(gx, 0, gz);
          g.group.rotation.y = Math.atan2(-gx, -gz);
          sc.add(g.group);
          this.obstacles.push({ x: gx, z: gz, r: 2.2 });
          return { g, v, open: 0.35 };
        });
      }
    }
    if (O.type === 'run') {
      this.gateIdx = 0;
      // the gates light one by one: the first after a little while, each next one some time after you pass
      this.gateOpenAt = 12;
      this.runGates = O.path.map(([x, z], i) => {
        const g = Mars.makeRunGate(this.theme.accent);
        const prev = O.path[i - 1] || this.def.start || [x, z + 1];
        const nxt = O.path[i + 1] || [x + (x - prev[0]), z + (z - prev[1])];
        g.group.position.set(x, 0, z);
        g.group.rotation.y = Math.atan2(nxt[0] - prev[0], nxt[1] - prev[1]);
        g.group.visible = i === 0;
        sc.add(g.group);
        return { x, z, ...g };
      });
    }
    if (O.type === 'towers') {
      // the Sentinel towers: dark until the hero stands in their light; one wakes at a time
      this.towers = O.towers.map(([x, z], i) => {
        const m = Venus.makeTower(this.theme.accent);
        m.group.position.set(x, 0, z);
        sc.add(m.group);
        this.obstacles.push({ x, z, r: 1.6 });
        // (the first wakes a little into the stage, so the hero has grown before standing still)
        return { x, z, model: m, k: 0, awake: false, wakeAt: i === 0 ? TOWER_FIRST : null, lit: false, on: false };
      });
      this.towersLit = 0;
    }
    if (O.type === 'echoes') {
      // the echoes of Maldek's dead: they come one or two at a time (see updateEchoes)
      this.echoes = [];
      this.echoFx = Maldek.makeEchoes(sc, 3);
      this.echoesFreed = 0;
      this.echoNext = ECHO_FIRST;
    }
    if (O.type === 'vents' || O.type === 'run' || O.type === 'towers' || O.type === 'echoes' || O.type === 'rescue') {
      this.guide = Mars.guideArrow(this.theme.accent);
      this.guide.visible = false;
      sc.add(this.guide);
    }
  }

  // where the arrow points: the vent that is awake, the next gate, or the tower to relight
  objTarget() {
    if (this.vents) return this.vents.find((v) => !v.dead && !v.under) || null;
    if (this.runGates && !this.runDone) return this.runGates[this.gateIdx] || null;
    // (the tower to relight, or the one about to wake)
    if (this.towers) return this.towers.find((T) => T.awake && !T.lit) || this.towers.find((T) => !T.lit && T.wakeAt != null) || null;
    // (the nearest echo still waiting)
    if (this.echoes) {
      const P = this.player;
      let best = null, bd = Infinity;
      for (const E of this.echoes) if (!E.rise && dist2(E.x, E.z, P.x, P.z) < bd) {
        bd = dist2(E.x, E.z, P.x, P.z);
        best = E;
      }
      return best;
    }
    // (a rescue: the captive with the least time left, or one already half freed)
    const pods = this.twists && this.twists.pods;
    if (pods && pods.length) return pods.reduce((a, b) => (b.life - b.p * 30 < a.life - a.p * 30 ? b : a));
    return null;
  }

  // the tower that is awake fills while the hero stands in its light (each takes a little longer
  // than the one before) and slowly fades while they are away; the Syndicate sends its corsairs at
  // whoever stands there
  updateTowers(dt) {
    const P = this.player;
    for (const t of this.towers) {
      t.on = false;
      if (!t.awake && t.wakeAt != null && this.t >= t.wakeAt && this.phase === 'play') {
        t.awake = true;
        this.rings.spawn(t.x, t.z, 5, this.theme.accent, 0.8);
        this.app.ui.banner(this.towersLit ? 'THE NEXT TOWER WAKES' : 'A TOWER WAKES', 'Stand in its light until it burns again: its light shields you', 2.2);
        this.app.sfx.play('portal');
      }
    }
    const T = this.towers.find((t) => t.awake && !t.lit);
    if (T && this.phase === 'play' && !this.finalSpawned) {
      T.on = !P.dead && dist2(P.x, P.z, T.x, T.z) < Venus.TOWER_R * Venus.TOWER_R;
      // (14, 17, 20 s of light: with the pauses between towers the stage lasts about as long as the
      // Moon's relays, so a hero has grown before the Broker's envoy comes; the first tower calls
      // fewer corsairs, and later. Measured with tools/balance-bot.js against the Moon's L2.)
      const need = 14 + this.towersLit * 3;
      T.k = clamp(T.k + (T.on ? dt / need : -dt * 0.03), 0, 1);
      if (T.on) {
        T.callCd = (T.callCd ?? (this.towersLit ? 1.5 : 3)) - dt;
        if (T.callCd <= 0) {
          T.callCd = this.towersLit ? 4 : 4.5;
          const a = rand(0, TAU), n = this.towersLit ? 3 : 2;
          for (let i = 0; i < n; i++) this.spawn('corsair', T.x + Math.cos(a + i * 0.5) * 15, T.z + Math.sin(a + i * 0.5) * 15);
        }
        // motes of light rise from the circle into the crystal
        if (Math.random() < dt * 12) this.particles.burst(T.x + rand(-3, 3), 0.3, T.z + rand(-3, 3), this.theme.accent, 2, 0.6, 0.12, 0.9, 6);
      }
      if (T.k >= 1) this.towerLit(T);
    }
    for (const t of this.towers) t.model.update(t.k, t.awake, t.lit, t.on, this.clock);
  }

  towerLit(T) {
    T.lit = true;
    T.k = 1;
    this.towersLit++;
    const n = this.towers.length;
    this.particles.burst(T.x, 9.5, T.z, this.theme.accent, 70, 12, 0.3, 1, 6);
    this.rings.spawn(T.x, T.z, 9, this.theme.accent, 0.7);
    this.rings.spawn(T.x, T.z, 5, 0xffffff, 0.45);
    // the light pushes the Syndicate back from the tower and mends the hero a little
    this.blast(T.x, T.z, 7, 0, 60);
    this.hp = Math.min(this.stats.maxHp, this.hp + this.stats.maxHp * 0.2);
    this.shake = Math.max(this.shake, 0.6);
    this.app.flash(0.3);
    this.app.sfx.play('rare');
    const next = this.towers.find((t) => !t.lit && !t.awake);
    if (next) {
      // a breath before the next one wakes
      next.wakeAt = this.t + TOWER_GAP;
      this.app.ui.banner(`TOWER RELIT ${this.towersLit}/${n}`, `The next tower wakes in ${TOWER_GAP} seconds`, 2.2);
    } else this.app.ui.banner(`ALL ${n} TOWERS BURN`, 'Someone has come to collect…', 2.2);
  }

  ventSealed(e) {
    const i = this.obstacles.indexOf(e.ob);
    if (i >= 0) this.obstacles.splice(i, 1);
    this.ventsSealed++;
    const n = this.vents.length;
    const F = FIXED[e.type] || FIXED.vent;
    this.particles.burst(e.x, 2, e.z, F.burst, 60, 12, 0.3, 1, 6);
    this.rings.spawn(e.x, e.z, 7, F.ring, 0.6);
    this.shake = Math.max(this.shake, 0.7);
    this.app.flash(0.3);
    this.app.sfx.play('boom');
    const next = this.vents.find((v) => !v.dead && v.under);
    if (next) {
      next.under = false;
      // it has been heating while you fought: it wakes with the strength of the moment
      const g = 1 + this.t / 150;
      next.hp *= g;
      next.maxHp *= g;
      this.rings.spawn(next.x, next.z, 5, F.col, 0.8);
      this.app.ui.banner(`${F.one} ${this.ventsSealed}/${n}`, F.next, 2.2);
    } else this.app.ui.banner(`ALL ${n} ${F.thing.toUpperCase()} ${F.did.toUpperCase()}`.replace('GATE ANCHORS BROKE', 'GATES SHUT'), F.all, 2.2);
  }

  updateRun() {
    const G = this.runGates[this.gateIdx], P = this.player;
    if (!G || P.dead || this.t < this.gateOpenAt) return;
    if (!G.lit) {
      G.lit = true;
      this.rings.spawn(G.x, G.z, 5, this.theme.accent, 0.6);
      this.app.ui.toast(`Gate ${this.gateIdx + 1} is lit: run!`, 1.6);
      this.app.sfx.play('portal');
    }
    if (dist2(P.x, P.z, G.x, G.z) > 2.8 * 2.8) return;
    this.gateOpenAt = this.t + 18;
    G.group.visible = false;
    this.gateIdx++;
    const n = this.runGates.length;
    this.particles.burst(G.x, 2.3, G.z, this.theme.accent, 40, 9, 0.2, 0.8, 4);
    this.rings.spawn(G.x, G.z, 6, this.theme.accent, 0.5);
    this.hp = Math.min(this.stats.maxHp, this.hp + this.stats.maxHp * 0.08);
    this.crystalsGot += 2;
    this.app.sfx.play('rare');
    const next = this.runGates[this.gateIdx];
    if (next) {
      next.group.visible = true;
      this.app.ui.banner(`GATE ${this.gateIdx}/${n}`, this.gateIdx === n - 1 ? 'One more: the queen nests past the last gate' : 'Keep running: the next gate is lit', 1.8);
    } else {
      this.runDone = true;
      this.app.ui.banner("THE CANYON'S END", 'Something vast stirs in the dust', 1.8);
    }
  }

  // the hero's ascended form changes with the realm (Solar in the central sun, Eclipse in Sol)
  setForm(form) {
    const f = this.hero.parts.form;
    if (f) {
      if (f.kind === form) return;
      f.g.userData.off = true;
    }
    Models.ascend(this.hero, form);
    this.particles.burst(this.player.x, 1.2, this.player.z, form === 'solar' ? 0xffd27a : 0xb48cff, 30, 6, 0.14, 0.7, 3);
  }

  // through a portal into another realm, mid-stage (the Event Horizon's journey between the suns):
  // the arena is rebuilt round the hero in the new realm's look. The hero keeps everything (level,
  // weapons, health); the swarm, its shots and the gems on the ground stay behind.
  shiftRealm(key) {
    const th = (this.theme = THEMES[key]), sc = this.scene;
    sc.remove(this.arenaRoot);
    disposeTree(this.arenaRoot);
    this.arenaRoot = new THREE.Group();
    sc.add(this.arenaRoot);
    sc.background = new THREE.Color(th.sky);
    sc.fog.color.set(th.fog);
    this.hemi.color.set(th.hemi[0]);
    this.hemi.groundColor.set(th.hemi[1]);
    this.hemi.intensity = th.hemi[2] * 0.75;
    this.sun.color.set(th.sun[0]);
    this.sun.intensity = th.sun[1] * 1.35;
    this.arena = Models.buildArena(this.arenaRoot, th, ARENA_R, [[this.player.x, this.player.z]]);
    this.obstacles = this.arena.obstacles;
    this.arena.ground.receiveShadow = true;
    for (const o of this.arena.casters) o.castShadow = true;
    this.dustColor = new THREE.Color(th.ground[1]).multiplyScalar(1.4);
    for (const e of this.enemies) e.dead = true; // (left behind, not killed: no credit, no drops)
    this.ebullets.length = 0;
    for (const p of this.pickups) if (p.kind !== 'chest') p.done = true;
    this.warn.clear();
    this.applyShadows(this.app.quality === 'high' && !this.app.isMobile);
  }

  // (real shadows on computers only: on a phone they drew every caster a second time, a fifth of
  // the battle's draws; phones keep the soft round shadows under each figure)
  applyShadows(on) {
    const r = this.app.renderer;
    if (r.shadowMap.enabled !== on) {
      r.shadowMap.enabled = on;
      this.scene.traverse((o) => {
        if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => (m.needsUpdate = true));
      });
    }
    this.sun.castShadow = on;
    this.shadows.mesh.visible = !on;
    this.shadowsOn = on;
  }

  resize(w, h) {
    const cam = this.camera;
    cam.aspect = w / h;
    const upright = cam.aspect < 0.9;
    cam.fov = upright ? 50 : 40;
    this.camPitch = THREE.MathUtils.degToRad(upright ? 62 : 54);
    const t = Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
    this.camDist = clamp(Math.max(15.5 / (2 * t), 11.5 / (2 * t * cam.aspect)), 18, 38);
    cam.updateProjectionMatrix();
    // keep fog behind the play area whatever the camera distance
    this.scene.fog.near = this.camDist + 14;
    this.scene.fog.far = this.camDist + 80;
  }

  recalc() {
    const p = this.passives;
    this.stats = {
      maxHp: this.base.maxHp + 20 * (p.vital || 0),
      speed: this.base.speed * (1 + 0.08 * (p.swift || 0)),
      dmg: this.base.dmg * (1 + 0.12 * (p.might || 0)),
      pickR: this.base.pickR * (1 + 0.35 * (p.magnet || 0)),
      cd: 1 - 0.08 * (p.focus || 0),
      crit: this.base.crit ?? 0.08,
      area: (1 + 0.12 * (p.amplify || 0)) * (1 + (this.cpow.area || 0)),
      echo: p.echo || 0,
      dur: 1 + 0.12 * (p.sustain || 0), // (Sustain: strings, spires, wells and comet tails last longer)
      mass: 1 + 0.15 * (p.mass || 0), // (Mass: bosses, elites and brutes take more)
      // (the Astral Vault's armour, and the Ark's Star Armour bought with blue rubies)
      armor: (1 - 0.08 * (p.aegis || 0)) * (this.trait === 'sunforged' ? 0.85 : 1) * (this.vaultArmor || 1) * (1 - 0.04 * ((this.app.save.astral && this.app.save.astral.armor) || 0)),
      xp: (1 + 0.12 * (p.wisdom || 0)) * (this.base.xp ?? 1), // (the Star of Saturn's gift: power.js)
    };
  }

  // ---------------------------------------------------------------- intro surge
  startSurge() {
    this.weapons = { bolt: 5, halo: 4, pulse: 4, arc: 4 };
    if (this.heroDef.start.spire) this.weapons.spire = 4;
    const how = this.app.isMobile ? 'Drag anywhere to move' : 'Hold the mouse to run to it, or use WASD';
    this.app.ui.banner('SURGE OF LIGHT', how + ' · your light fights for you', 3.4);
    this.app.sfx.play('level');
  }
  endSurge() {
    this.solarFlash(true);
    this.weapons = { ...this.heroDef.start };
    this.headStart();
    this.timers = { bolt: 0.6, pulse: 1.2, arc: 0.8, spire: 0.4 };
    this.xp = 0;
    this.level = 1;
    this.need = this.firstNeed();
    this.pendingLevels = 0;
    this.ult = 0;
    this.phase = 'play';
    this.t = 0;
    this.spawnAcc = -2;
    setTimeout(() => this.app.ui.banner('THE FLASH DRAINED YOUR LIGHT', 'Gather it back: ' + this.def.goal.toLowerCase(), 3.2), 700);
    // then a friend's challenge, once that banner has gone (main.js startMission), then the controls (one message
    // at a time)
    if (this.afterFlash) this.app.ui.whenFree(this.afterFlash, 900);
    if ((this.app.save.ctlSeen || 0) < 3) this.app.ui.whenFree(() => this.app.mission === this && this.phase === 'play' && this.app.ui.controlsCard(false), 700 + 3200 + 400);
  }

  // adrenaline: a kill pumps it up (a brute or a boss much more); at full the hero shoots 15%
  // faster, gold embers streaming off them. Nothing slows down: the fight speeds up as you win it.
  // (Their running speed stays as it is: a speed that rose and fell made steering feel loose.)
  rush(v) {
    const was = this.adren;
    this.adren = Math.min(1, this.adren + v);
    this.adrenHold = 0.9;
    if (was < 0.9 && this.adren >= 0.9 && this.clock - this.adrenCalled > 25 && this.phase === 'play') {
      this.adrenCalled = this.clock;
      this.app.ui.multikill('ADRENALINE', null, 1);
      this.kick(0.04);
    }
  }

  // ---------------------------------------------------------------- main update
  update(dt) {
    // the battle waits, frozen, while the hero is in the Astral Vault
    if (this.vault && this.vault.frozen) return;
    // camera moves run on real time, even while the game is slowed
    this.realDt = dt;
    let scale = 1;
    // cinematic slow motion only (the boss reveal's camera turn, the hero's fall); kills never
    // slow the game (they pump adrenaline instead)
    if (this.slow > 0) {
      this.slow -= dt;
      scale = Math.min(scale, this.slowScale);
    }
    const heroDt = dt * scale;
    this.heroDt = heroDt;
    this.heroClock = (this.heroClock || 0) + heroDt;
    dt *= scale;
    this.clock += dt;
    for (const k in this.powers) {
      this.powers[k] -= dt;
      if (this.powers[k] <= 0) delete this.powers[k];
    }
    this.fireMat.uniforms.uTime.value = this.clock;
    if (this.phase === 'intro') {
      this.introT += dt;
      this.spawnRate(dt, 7, { scaleling: 0.85, brute: 0.15 });
      if (this.introT >= 8.5) this.endSurge();
    } else if (this.phase === 'play') {
      this.t += dt;
      if (this.room) this.roomTick(dt);
      this.director(dt);
      this.checkObjective();
      this.trackPace();
      if (this.vault) this.vault.update(dt);
      // 45 s in the thick of it without a single hit: untouchable (again after the next hit)
      if (this.t - (this.hurtAt || 0) >= 45 && this.kills - (this.untouchKills || 0) >= 60 && !this.untouchDone) {
        this.untouchDone = true;
        this.app.ui.multikill('UNTOUCHABLE', null, 2);
        this.app.sfx.announce('untouch', 4);
      }
    }
    this.buildGrid();
    this.updatePlayer(heroDt);
    this.autoUlt();
    this.updateWeapons(dt);
    this.updateEnemies(dt);
    this.updateBoss(dt);
    if (this.boss) this.bossExtras(this.boss, dt);
    this.updateDuel(dt);
    BFX.updateDebris(this, dt);
    BFX.updateEssences(this, dt);
    this.warn.update(dt);
    this.updateBastion(dt);
    this.updateRose(dt);
    if (this.fleet) this.updateFleet(dt);
    this.updateTrait(dt);
    if (this.special) this.special.update(dt);
    if (this.twist) this.twist.update(dt);
    this.updateShots(dt);
    this.endShots();
    this.updateEBullets(dt);
    this.updatePickups(dt);
    this.updateSpires(dt);
    this.updateExtras(dt);
    this.updateBeacon(dt);
    this.twists.update(dt);
    this.updateFireRings(dt);
    if (this.towers) this.updateTowers(dt);
    if (this.binders) this.updateChain(dt);
    if (this.snares) this.updateSnares(dt);
    if (this.volley) this.updateVolley(dt);
    if (this.sisters) this.updateSisters(dt);
    if (this.floodT > 0) this.updateFlood(dt);
    if (this.warmT > 0) this.updateWarm(dt);
    if (this.harpT > 0) this.updateHarp(dt);
    if (this.feverQ && this.feverQ.length) this.updateFever(dt);
    if (this.flares) this.flares.update(dt);
    if (this.landmark) this.landmark.update(dt);
    if (this.moonfallList) this.updateMoonfall(dt);
    if (this.eclipseT > 0) this.updateEclipse(dt);
    if (this.echoes) this.updateEchoes(dt);
    this.updateBeam(dt);
    this.updateCorpses(dt);
    this.compact();
    if (this.phase === 'won' || this.phase === 'lost') this.updateEnd(dt);
    // adrenaline holds a moment after the last kill, then ebbs away
    // (it always ebbs a little, so only a real burst of kills keeps it high)
    if (this.adrenHold > 0) this.adrenHold -= dt;
    if (this.adren > 0) this.adren = Math.max(0, this.adren - dt * (this.adrenHold > 0 ? 0.14 : 0.4));
    this.comboT -= dt;
    if (this.comboT <= 0 && this.combo) {
      this.combo = 0;
      this.nextMilestone = 25;
      this.comboRung = LADDER.length;
    }
    for (const f of this.floaters) f.t += dt;
    this.floaters = this.floaters.filter((f) => f.t < 0.75);
    this.particles.update(dt);
    this.lightning.update(dt);
    this.rings.update(dt);
    this.arena.update(dt, this.clock, this.player.x, this.player.z);
    this.sync(dt);
  }

  chestBeam(x, z) {
    if (!this.beamMesh) {
      this.beamMesh = new THREE.Mesh(
        new THREE.CylinderGeometry(0.7, 1.2, 30, 24, 1, true),
        new THREE.MeshBasicMaterial({ color: glow(0xffd27a, 2.4), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })
      );
      this.scene.add(this.beamMesh);
    }
    this.beamT = 0;
    this.beamMesh.position.set(x, 15, z);
    this.rings.spawn(x, z, 5, 0xffd27a, 0.6);
    this.particles.burst(x, 1, z, 0xffd27a, 40, 7, 0.18, 1, 8);
    this.shake = Math.max(this.shake, 0.5);
  }

  updateBeam(dt) {
    if (!this.beamMesh || this.beamT === undefined) return;
    this.beamT += dt;
    const k = this.beamT;
    this.beamMesh.material.opacity = k < 0.15 ? k / 0.15 : Math.max(0, 1 - (k - 0.15) / 0.9);
    this.beamMesh.scale.set(1 + k * 0.6, 1, 1 + k * 0.6);
  }

  floater(x, y, z, v, crit) {
    if (this.floaters.length > 40) return;
    // (Settings: damage numbers off hides the hits; a feat's word and the health you lose still show)
    if (this.app.save.noNums && typeof v !== 'string' && crit !== 'hurt') return;
    if (!crit && Math.random() > (this.app.isMobile ? 0.3 : 0.6)) return;
    this.floaters.push({ x: x + rand(-0.3, 0.3), y, z, text: typeof v === 'string' ? v : (crit === 'hurt' ? '-' : '') + Math.max(1, Math.round(v)), crit, t: 0 }); // (a word, for a feat)
  }

  // ---------------------------------------------------------------- spatial grid
  buildGrid() {
    for (const a of this.grid.values()) a.length = 0;
    for (const e of this.enemies) {
      if (e.under) continue;
      const k = this.key(Math.floor(e.x / CS), Math.floor(e.z / CS));
      let a = this.grid.get(k);
      if (!a) this.grid.set(k, (a = []));
      a.push(e);
    }
  }
  key(ix, iz) {
    return (ix + 512) * 1024 + (iz + 512);
  }
  query(x, z, r) {
    const out = this._near;
    out.length = 0;
    const x0 = Math.floor((x - r) / CS), x1 = Math.floor((x + r) / CS);
    const z0 = Math.floor((z - r) / CS), z1 = Math.floor((z + r) / CS);
    for (let ix = x0; ix <= x1; ix++) {
      for (let iz = z0; iz <= z1; iz++) {
        const a = this.grid.get(this.key(ix, iz));
        if (a) for (let i = 0; i < a.length; i++) out.push(a[i]);
      }
    }
    return out;
  }
  nearest(x, z, maxR) {
    let best = null, bd = maxR * maxR;
    for (const e of this.enemies) {
      if (e.dead || e.under || e.spawnT < 0.2) continue;
      const d = dist2(e.x, e.z, x, z);
      if (d < bd) {
        bd = d;
        best = e;
      }
    }
    const B = this.boss;
    if (B && B.active && !B.dead && dist2(B.x, B.z, x, z) < maxR * maxR * 1.6) {
      if (!best || dist2(B.x, B.z, x, z) < bd * 2.5) best = B;
    }
    return best;
  }

  // ---------------------------------------------------------------- player
  updatePlayer(dt) {
    const P = this.player;
    if (P.dead) {
      P.vx = P.vz = 0;
      return;
    }
    const mv = this.app.input.move(this);
    // (held in a hunter's snare: no running until it lets go, or a Light Step breaks free)
    const sp = this.stats.speed * (this.powers.haste > 0 ? 1.6 : 1) * (this.chainSlow > 0 ? CHAIN_SLOW : 1) * (this.rootT > 0 ? 0 : 1);
    if (this.powers.haste > 0 && Math.random() < 0.5) this.particles.burst(P.x - P.vx * 0.04, 0.9, P.z - P.vz * 0.04, 0x7fe8ff, 1, 0.6, 0.1, 0.35, 0.2);
    // adrenaline shows as gold embers streaming off the running hero
    else if (this.adren > 0.4 && P.moving > 0.4 && Math.random() < this.adren * 0.55) this.particles.burst(P.x - P.vx * 0.05, 0.7 + Math.random() * 0.6, P.z - P.vz * 0.05, 0xffb040, 1, 0.7, 0.1, 0.32, 0.4);
    // snappy: up to speed almost at once and quick to stop (a hint of weight, no slide)
    // (the same on a touch screen: answering the thumb at once, 48 and 40, passed on every little
    // wobble of the thumb and the hero felt loose on the iPhone; the user wanted it tight again)
    const steer = Math.hypot(mv.x, mv.z) > 0.05, tx = mv.x * sp, tz = mv.z * sp;
    this.watchStill(steer, dt);
    const cs = Math.hypot(P.vx, P.vz), ts = Math.hypot(tx, tz);
    if (steer && cs > 0.8 && ts > 0.8 && (P.vx * tx + P.vz * tz) / (cs * ts) < 0.6) {
      // a sharp turn: swing the run round to the new way instead of sliding through a stop
      const k = 1 - Math.exp(-dt * 16), ux = lerp(P.vx / cs, tx / ts, k), uz = lerp(P.vz / cs, tz / ts, k), ul = Math.hypot(ux, uz) || 1;
      P.vx = (ux / ul) * cs;
      P.vz = (uz / ul) * cs;
    }
    P.vx = damp(P.vx, tx, steer ? 22 : 16, dt);
    P.vz = damp(P.vz, tz, steer ? 22 : 16, dt);
    this.dashCd = Math.max(0, (this.dashCd || 0) - dt);
    if (this.dashQueued && this.dashCd <= 0) {
      this.dashQueued = false;
      this.dash();
    }
    if (this.dashT > 0) {
      this.dashT -= dt;
      const D = this.dashDir;
      P.vx = D.x * DASH_SPEED;
      P.vz = D.z * DASH_SPEED;
      // a streak of light behind, and afterimages of the hero
      this.particles.burst(P.x, 0.9, P.z, this.heroCol, 3, 1.2, 0.15, 0.35, 0.5);
      // every foe the light passes through burns, and is slowed for a moment
      this.src = 'step';
      for (const e of this.query(P.x, P.z, 1.6).slice()) {
        if (e.dead || e.under || e.stepHit === this.stepId) continue;
        if (dist2(e.x, e.z, P.x, P.z) > (1.1 + e.r) ** 2) continue;
        e.stepHit = this.stepId;
        e.frozen = Math.max(e.frozen || 0, 1.6);
        e.slow = Math.max(e.slow || 0, 0.55);
        this.hit(e, 18 * this.stats.dmg, 0, 0);
        this.particles.burst(e.x, 0.8, e.z, 0xffffff, 4, 2.5, 0.1, 0.35, 1);
      }
      this.src = null;
      this.ghostT -= dt;
      if (this.ghostT <= 0) {
        this.ghostT = 0.05;
        this.dropGhost();
      }
      // out of the dash at full running speed, the way it went
      if (this.dashT <= 0) {
        P.vx = D.x * sp;
        P.vz = D.z * sp;
      }
    }
    this.gatherCd = Math.max(0, (this.gatherCd || 0) - dt);
    P.x += P.vx * dt;
    P.z += P.vz * dt;
    if (this.special && this.special.pullPlayer) this.special.pullPlayer(P, dt);
    if (this.twist && this.twist.pullPlayer) this.twist.pullPlayer(P, dt);
    const r = Math.hypot(P.x, P.z);
    if (r > ARENA_R - 1) {
      P.x *= (ARENA_R - 1) / r;
      P.z *= (ARENA_R - 1) / r;
    }
    if (this.beacon) {
      const d = Math.hypot(P.x, P.z);
      if (d < 2.4 && d > 0.001) {
        P.x = (P.x / d) * 2.4;
        P.z = (P.z / d) * 2.4;
      }
    }
    if (!(this.dashT > 0)) this.collide(P, 0.45); // a Light Step passes through the crowd
    const spd = Math.hypot(P.vx, P.vz);
    P.moving = spd / sp;
    // a costume leaves a glowing trail where the hero runs
    if (this.costume && P.moving > 0.3 && !P.dead) {
      this.trailT = (this.trailT || 0) - (this.realDt || 1 / 60);
      if (this.trailT <= 0) {
        this.trailT = 0.05;
        this.particles.burst(P.x, 0.3, P.z, this.heroCol, 2, 0.7, 0.1, 0.55, 0.7);
      }
    }
    if (this.dashT > 0) P.yaw = Math.atan2(this.dashDir.x, this.dashDir.z);
    else if (this.phase === 'won') {
      // (the winner stands facing the film's camera: a thumb left on the stick no longer turns them)
    } else if (spd > 0.4 || steer) {
      // face where you steer, not where the run still carries you
      const want = steer ? Math.atan2(mv.x, mv.z) : Math.atan2(P.vx, P.vz);
      const diff = angleLerp(0, want - P.yaw, 1);
      P.yaw = angleLerp(P.yaw, want, 1 - Math.exp(-20 * dt));
      // bank into turns
      P.lean = damp(P.lean || 0, clamp(-diff * 0.7, -0.38, 0.38) * Math.min(1, P.moving), 8, dt);
    } else P.lean = damp(P.lean || 0, 0, 8, dt);
    // dust kicked up while running
    this.dustT -= dt;
    if (P.moving > 0.55 && this.dustT <= 0) {
      this.dustT = 0.11;
      this.particles.burst(P.x - P.vx * 0.05, 0.12, P.z - P.vz * 0.05, this.dustColor, 2, 1.2, 0.09, 0.4, 0.8);
    }
    P.invuln -= dt;
    this.blink -= dt;
  }

  // solid props: push out and slide along them
  collide(o, rad) {
    for (const ob of this.obstacles) {
      const dx = o.x - ob.x, dz = o.z - ob.z;
      const rr = ob.r + rad;
      const d2 = dx * dx + dz * dz;
      if (d2 < rr * rr) {
        const d = Math.sqrt(d2) || 0.01;
        o.x = ob.x + (dx / d) * rr;
        o.z = ob.z + (dz / d) * rr;
        return true;
      }
    }
    return false;
  }

  // ---------------------------------------------------------------- arms (alien and astral)
  // An Arms Cache or a star shard drops out in the open; taking it wakes an ambush, so it is a risk
  // worth weighing. Which kinds turn up is the player's choice (Settings · Arms).
  dropCache() {
    const P = this.player;
    let cx = 0, cz = 0;
    for (const e of this.query(P.x, P.z, 9)) {
      cx += e.x - P.x;
      cz += e.z - P.z;
    }
    // out in the open, any side: reaching it can mean cutting through the crowd
    const a = rand(0, TAU), r = rand(7.5, 10);
    let x = P.x + Math.sin(a) * r, z = P.z + Math.cos(a) * r;
    const rr = Math.hypot(x, z);
    if (rr > ARENA_R - 3) {
      x *= (ARENA_R - 3) / rr;
      z *= (ARENA_R - 3) / rr;
    }
    const pool = armsPool(this.app.save.armsStyle);
    const id = pick(pool.length > 1 ? pool.filter((k) => !this.arms || k !== this.arms.id) : pool);
    this.pickups.push({ kind: 'arms', id, x, z, t: 0, mag: false, sp: 0 });
    const col = new THREE.Color(ARMS[id].color).getHex();
    this.rings.spawn(x, z, 3.2, col, 0.7);
    this.particles.burst(x, 1, z, col, 24, 6, 0.14, 0.7, 4);
    this.app.ui.banner(ARMS[id].kind === 'astral' ? 'A STAR SHARD' : 'ARMS CACHE', `${ARMS[id].name} inside · the swarm will come for it`, 2.2);
    this.app.sfx.play('chest');
  }

  takeArms(id) {
    const A = ARMS[id], P = this.player, col = new THREE.Color(A.color);
    this.arms = { id, t: A.dur, cd: 0.2 };
    this.armsTaken++;
    // (an astral gift shows as the star emblem, an alien one as the gun; the other one is put away)
    const astral = A.kind === 'astral', G = astral ? this.armsStar : this.armsGun;
    (astral ? this.armsGun : this.armsStar).g.visible = false;
    G.mat.color.copy(col).multiplyScalar(astral ? 1.6 : 2.4);
    G.g.visible = true;
    G.aim = undefined;
    this.rings.spawn(P.x, P.z, 4.5, col.getHex(), 0.5);
    this.particles.burst(P.x, 1.3, P.z, col.getHex(), 30, 7, 0.14, 0.6, 3);
    this.kick(0.08);
    this.app.sfx.play('evolve');
    this.app.ui.banner(A.icon + ' ' + A.name.toUpperCase(), `${A.desc} · ${A.dur} s · here they come!`, 1.8);
    this.ambush();
  }

  // taking an Arms Cache wakes the swarm: a ring of foes closes in from every side
  ambush() {
    const d = this.def, P = this.player;
    let w = d.waves[0];
    for (const x of d.waves) if (this.t >= x.t) w = x;
    const room = Math.max(0, this.maxEnemies - this.enemies.length);
    const n = Math.min(room, Math.round((16 + this.t / 12) * this.diff.spawn));
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU + rand(-0.15, 0.15), r = rand(12, 15);
      let x = P.x + Math.sin(a) * r, z = P.z + Math.cos(a) * r;
      const rr = Math.hypot(x, z);
      if (rr > ARENA_R - 1) {
        x *= (ARENA_R - 1) / rr;
        z *= (ARENA_R - 1) / rr;
      }
      this.spawn(weightedPick(w.mix), x, z);
    }
    this.app.sfx.play('alarm');
  }

  // the gun (or the star emblem) floats at the hero's shoulder, turns to its target and strikes on its own
  updateArms(dt, cdm) {
    const A = this.arms, P = this.player;
    const G = A && ARMS[A.id].kind === 'astral' ? this.armsStar : this.armsGun;
    if (!A) {
      this.armsGun.g.visible = this.armsStar.g.visible = false;
      return;
    }
    A.t -= dt;
    if (A.t <= 0 || P.dead || this.phase !== 'play') {
      if (A.t <= 0) this.app.ui.toast(`The ${ARMS[A.id].name} fades`, 1.8);
      this.arms = null;
      G.g.visible = false;
      return;
    }
    const B = this.boss;
    let tgt = this.nearest(P.x, P.z, 18);
    if (B && B.active && !B.dead && dist2(B.x, B.z, P.x, P.z) < 18 * 18 && (!tgt || (this.armsFlip = !this.armsFlip))) tgt = B;
    const aim = tgt ? Math.atan2(tgt.x - P.x, tgt.z - P.z) : P.yaw;
    G.aim = G.aim === undefined ? aim : angleLerp(G.aim, aim, 1 - Math.exp(-dt * 18));
    const side = G.aim + Math.PI / 2;
    G.g.position.set(P.x + Math.sin(side) * 0.75, 1.55 + Math.sin(this.clock * 4) * 0.06, P.z + Math.cos(side) * 0.75);
    G.g.rotation.y = G.aim;
    if (G.rA) {
      G.rA.rotation.x = this.clock * 3;
      G.rB.rotation.z = this.clock * 2.2;
    }
    G.g.visible = A.t > 2.5 || Math.sin(this.clock * 20) > 0; // it flickers as it runs out
    A.cd -= dt;
    if (!tgt || A.cd > 0) return;
    const mx = G.g.position.x + Math.sin(G.aim) * 0.6, mz = G.g.position.z + Math.cos(G.aim) * 0.6;
    // it grows with your own arsenal (an amplifier, not a replacement) and with tougher worlds
    let lv = 0;
    for (const w in this.weapons) lv += this.weapons[w];
    const k = Math.sqrt(this.tier.hp) * clamp(0.35 + 0.08 * lv, 0.5, 2);
    this.src = 'arms_' + A.id;
    if (A.id === 'needles') {
      // fine needles of starlight, from either side of the emblem in turn
      A.cd = 0.1 * cdm;
      A.side = -(A.side || 1);
      const a = G.aim + rand(-0.04, 0.04), sx = Math.cos(G.aim) * 0.18 * A.side, sz = -Math.sin(G.aim) * 0.18 * A.side;
      this.shots.push({ x: mx + sx, z: mz + sz, y: 1.45, vx: Math.sin(a) * 38, vz: Math.cos(a) * 38, dmg: 5 * k, life: 0.7, pierce: 1, last: null, c: NEEDLE_C, src: 'arms_needles', needle: true });
      this.app.sfx.play('shoot');
    } else if (A.id === 'sunthread') {
      // a thread of sunlight through the line (a thin gold beam; the foes it crosses light up)
      A.cd = 0.65 * cdm;
      this.fireBeam(P.x, P.z, G.aim, 24, 1.1 * this.stats.area, 20 * k, SUN_C);
      this.app.sfx.play('zap');
    } else if (A.id === 'comets') {
      // three little comets that seek out foes and burst into stardust
      A.cd = 0.85 * cdm;
      for (let i = 0; i < 3; i++) {
        const a = G.aim + (i - 1) * 0.5;
        this.wisps.push({ x: mx, z: mz, vx: Math.sin(a) * 9, vz: Math.cos(a) * 9, sp: 16, turn: 6, dmg: 10 * k, life: 2.6, tgt: null, rocket: 2.2, comet: true });
      }
      this.app.sfx.play('shoot');
    } else if (A.id === 'plasma') {
      A.cd = 0.1 * cdm;
      const a = G.aim + rand(-0.05, 0.05);
      this.shots.push({ x: mx, z: mz, y: 1.45, vx: Math.sin(a) * 34, vz: Math.cos(a) * 34, dmg: 5 * k, life: 0.75, pierce: 1, last: null, c: PLASMA_C, src: 'arms_plasma' });
      if (Math.random() < 0.5) this.particles.burst(mx, 1.45, mz, 0x7dffb0, 1, 1.5, 0.08, 0.15, 0.3);
      this.app.sfx.play('shoot');
    } else if (A.id === 'rail') {
      A.cd = 0.65 * cdm;
      this.fireBeam(P.x, P.z, G.aim, 24, 1.1 * this.stats.area, 20 * k, RAIL_C);
      this.particles.burst(mx, 1.45, mz, 0x9fd0ff, 8, 4, 0.1, 0.3, 1);
      this.kick(0.02);
      this.app.sfx.play('zap');
    } else {
      A.cd = 0.85 * cdm;
      for (let i = 0; i < 3; i++) {
        const a = G.aim + (i - 1) * 0.5;
        this.wisps.push({ x: mx, z: mz, vx: Math.sin(a) * 9, vz: Math.cos(a) * 9, sp: 16, turn: 6, dmg: 10 * k, life: 2.6, tgt: null, rocket: 2.2 });
      }
      this.app.sfx.play('shoot');
    }
    this.src = null;
  }

  // a rocket bursts (or a comet, into stardust): a small blast (no screen shake: there are many of them)
  rocketBurst(x, z, r, dmg, comet) {
    for (const o of this.query(x, z, r + 1).slice()) {
      if (o.dead || o.under) continue;
      const ox = o.x - x, oz = o.z - z, od = Math.hypot(ox, oz) || 0.1;
      if (od < r + o.r) this.hit(o, dmg, (ox / od) * 5, (oz / od) * 5);
    }
    const B = this.boss;
    if (B && B.active && !B.dead && dist2(B.x, B.z, x, z) < (r + B.r) ** 2) this.hitBoss(dmg);
    if (comet) {
      this.particles.burst(x, 0.8, z, COMET_C, 8, 5, 0.09, 0.4, 2.5);
      this.rings.spawn(x, z, r, 0xc9a0ff, 0.25);
    } else {
      this.particles.burst(x, 0.7, z, 0xffa050, 10, 6, 0.15, 0.45, 3);
      this.rings.spawn(x, z, r * 1.2, 0xffa050, 0.3);
    }
  }

  // a level-up: a ring of light bursts out and throws the nearest foes back (a breath of room)
  levelBurst() {
    const P = this.player;
    if (P.dead) return;
    this.rings.spawn(P.x, P.z, 5.5, 0xffe9a0, 0.5);
    this.particles.burst(P.x, 1, P.z, 0xffe9a0, 22, 7, 0.14, 0.6, 3);
    for (const e of this.query(P.x, P.z, 5.5)) {
      if (e.dead || e.fixed) continue;
      const dx = e.x - P.x, dz = e.z - P.z, d = Math.hypot(dx, dz) || 1;
      e.kx = (e.kx || 0) + (dx / d) * 14;
      e.kz = (e.kz || 0) + (dz / d) * 14;
    }
  }

  // the ultimate on its own (a setting): when it is full and it counts: a crowd round you,
  // the boss near, or your light running low
  autoUlt() {
    if (!this.app.save.autoUlt || this.ult < 1 || this.phase !== 'play' || this.cine || this.silent) return;
    const P = this.player, B = this.boss;
    if (P.dead) return;
    const bossNear = B && B.active && !B.dead && dist2(B.x, B.z, P.x, P.z) < 14 * 14;
    if (bossNear || this.query(P.x, P.z, 7).length >= 12 || this.hp < this.stats.maxHp * 0.3) this.useUlt();
  }

  // Gather: every gem, crystal and ruby on screen flies to the hero, and a ring of light calls them
  gather() {
    const P = this.player;
    if (this.phase !== 'play' || P.dead || (this.gatherCd || 0) > 0 || this.app.paused || this.cine) return false;
    // (on the beam into a star the same button leaps)
    if (this.special && this.special.gather) return this.special.gather();
    this.gatherCd = GATHER_COOLDOWN;
    this.gatherMax = GATHER_COOLDOWN;
    let n = 0;
    for (const p of this.pickups) {
      if (p.done || p.kind === 'power' || p.kind === 'arms' || dist2(p.x, p.z, P.x, P.z) > GATHER_R * GATHER_R) continue;
      p.mag = true;
      p.sp = Math.max(p.sp || 0, 10);
      n++;
    }
    this.rings.spawn(P.x, P.z, 14, this.heroCol, 0.7);
    this.rings.spawn(P.x, P.z, 7, 0xffffff, 0.45);
    this.particles.burst(P.x, 1.2, P.z, this.heroCol, 26, 3, 0.12, 0.6, 3);
    this.app.sfx.play(n ? 'rare' : 'pickup');
    if (this.special && this.special.onGather) this.special.onGather();
    if (this.twist && this.twist.onGather) this.twist.onGather();
    return true;
  }

  // ---------------------------------------------------------------- a live room (rooms.js)
  // every frame of a room's battle: the race's clock, the others' ghosts
  // seconds left in a race: a live room's own clock (a level-up card stops the battle, never the room: on the
  // battle's clock every pick put a phone behind, and the room finished first and paid nothing); the Arena's
  // race keeps the battle's clock
  roomLeft() {
    const L = this.app.rooms && this.app.rooms.raceLeft();
    return L ?? Math.max(0, this.room.dur - this.t);
  }
  roomTick(dt) {
    const R = this.room;
    if (R.mode === 'race' && this.phase === 'play' && this.roomLeft() <= 0) this.win();
    if (this.app.rooms) this.app.rooms.ghosts(this, dt);
  }
  // the room's shared boss: its health as the room counts it (everyone's blows)
  roomBoss(f) {
    const B = this.boss;
    if (!B || B.dead || B.mini) return;
    B.hp = Math.min(B.hp, B.max * Math.max(0, f));
    if (f <= 0) this.roomRaidWin();
  }
  roomRaidWin() {
    const B = this.boss;
    if (B && !B.dead && !B.mini) {
      B.guard = 0;
      this.hitBoss(B.hp + 1);
    } else if (this.phase === 'play') this.win();
  }
  // a fall in a raid: not the end, while a teammate may send light
  roomFall(reason) {
    if (this.roomFallen) return;
    this.roomFallen = true;
    this.player.dead = true;
    this.hero.group.visible = false;
    this.app.sfx.play('lose');
    this.app.ui.banner('YOUR LIGHT FADES', 'A teammate can send you light · ' + reason, 3.6, true);
    if (this.app.rooms) this.app.rooms.send({ t: 'fell' });
  }
  roomRevive(by) {
    if (!this.roomFallen) return;
    this.roomFallen = false;
    this.player.dead = false;
    this.hero.group.visible = true;
    this.hp = this.stats.maxHp * 0.5;
    this.player.invuln = 2.5;
    this.app.sfx.announce('revive', 9);
    this.app.ui.banner('RISE AGAIN', (by || 'A teammate') + ' sent you light', 2.4, true);
  }

  // the first level's need: lower in a newcomer's first battles, so the first level-up comes early
  firstNeed() {
    return this.newcomer ? Math.max(3, xpNeed(1) - 3) : xpNeed(1);
  }

  // a newcomer who has not moved yet: after 4 s the move hint comes up and stays until the first move
  watchStill(steer, dt) {
    if (!this.newcomer || this.movedOnce) return;
    if (steer) {
      this.movedOnce = true;
      if (this.stillHint) this.app.ui.moveHint(false);
      this.stillHint = false;
      return;
    }
    if (this.phase !== 'play' && this.phase !== 'intro') return;
    // (one message at a time: while a banner or the controls card is up the hint steps aside and the wait pauses;
    // a new player saw the banner, the controls card and this hint all at once in the first seconds)
    if (this.app.ui.topBusy()) {
      this.app.ui.stillHintAside();
      return;
    }
    this.stillT += dt;
    if (this.stillT > 4 && !this.stillHint) {
      this.stillHint = true;
      this.app.ui.moveHint(true);
    }
  }

  // Light Step: a quick streak the way you steer (or face), untouchable for a moment; every foe it
  // passes through burns and is slowed
  dash() {
    const P = this.player;
    if ((this.dashCd || 0) > 0 && this.dashCd < 0.25) this.dashQueued = true; // pressed a touch early: it goes when ready
    if (this.phase !== 'play' || P.dead || (this.dashCd || 0) > 0 || this.app.paused || this.cine) return false;
    const mv = this.app.input.move(this);
    let dx = mv.x, dz = mv.z;
    if (Math.hypot(dx, dz) < 0.1) {
      dx = Math.sin(P.yaw);
      dz = Math.cos(P.yaw);
    }
    const l = Math.hypot(dx, dz) || 1;
    this.dashDir = { x: dx / l, z: dz / l };
    this.dashT = DASH_TIME;
    // (the stars' and the suns' gifts can make it ready sooner)
    this.dashMax = DASH_COOLDOWN * (this.base.stepCd || 1);
    this.dashCd = this.dashMax;
    this.rootT = 0; // (a Light Step breaks a snare's hold)
    this.stepId = (this.stepId || 0) + 1;
    this.ghostT = 0;
    P.invuln = Math.max(P.invuln, DASH_TIME + 0.15);
    P.yaw = Math.atan2(this.dashDir.x, this.dashDir.z);
    this.rings.spawn(P.x, P.z, 2.2, this.heroCol, 0.3);
    this.particles.burst(P.x, 0.4, P.z, this.heroCol, 10, 4, 0.12, 0.35, 0.6);
    if (this.weapons.mine) {
      const s = WEAPONS.mine.stats(this.weapons.mine);
      this.mines.push({ x: P.x, z: P.z, t: 0, arm: s.arm, r: s.r * this.stats.area, dmg: s.dmg });
      if (this.mines.length > s.max + 2) this.mines.shift();
    }
    this.kick(0.03);
    this.app.sfx.play('whoosh');
    this.dashes++;
    return true;
  }

  // three see-through copies of the hero, left behind along a dash and fading. Made while the battle loads
  // (warmUp), so their shaders are built with the rest (the skeleton Lyra's were built on her first Light Step,
  // in the middle of the fight). Plain copies, not on bones (Models.cloneHero still): see there
  makeGhosts() {
    if (!this.ghosts) {
      this.ghosts = [0, 1, 2, 3].map(() => {
        const g = Models.cloneHero(this.hero.group, true);
        const mat = new THREE.MeshBasicMaterial({ color: this.heroCol.clone().multiplyScalar(1.3), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
        g.traverse((o) => {
          if (o.isMesh) o.material = mat;
          else if (o.isSprite || o.isPoints || o.isLine) o.visible = false;
        });
        g.visible = false;
        this.scene.add(g);
        return { g, mat, t: 1 };
      });
      this.ghostI = 0;
    }
  }

  dropGhost() {
    this.makeGhosts();
    const G = this.ghosts[this.ghostI++ % this.ghosts.length];
    G.g.position.copy(this.hero.group.position);
    G.g.rotation.copy(this.hero.group.rotation);
    G.g.visible = true;
    G.t = 0;
  }

  updateGhosts(dt) {
    for (const G of this.ghosts || []) {
      if (!G.g.visible) continue;
      G.t += dt;
      G.mat.opacity = 0.5 * Math.max(0, 1 - G.t / 0.32);
      if (G.t >= 0.32) G.g.visible = false;
    }
  }

  damagePlayer(d, by) {
    const P = this.player;
    if (P.invuln > 0 || P.dead || this.phase !== 'play') return;
    if (this.newcomer && !this.movedOnce) d *= 0.35; // (a newcomer who has not found the controls yet)
    const B = this.boss;
    by = by || (B && B.active && !B.dead ? B.name : 'The swarm');
    if (this.powers.shield > 0) {
      // the Light Shield turns the hit aside
      P.invuln = 0.3;
      this.particles.burst(P.x, 1, P.z, 0x9fd8ff, 6, 4, 0.1, 0.3, 1);
      return;
    }
    // Selen's Mirror Ward: the mirror takes the whole hit and turns it back, a burst of moonlight on
    // every foe round her (a boss in reach too); it forms again a few seconds later
    if (this.trait === 'mirror' && this.mirrorUp) {
      this.mirrorUp = false;
      this.mirrorT = MIRROR_EVERY;
      const src = this.src, back = Math.max(MIRROR_MIN, d * MIRROR_MUL);
      this.src = 'trait';
      for (const e of this.query(P.x, P.z, MIRROR_R).slice()) {
        if (e.dead) continue;
        const dx = e.x - P.x, dz = e.z - P.z, dd = Math.hypot(dx, dz) || 1;
        this.hit(e, back, (dx / dd) * 3, (dz / dd) * 3);
      }
      if (B && B.active && !B.dead && dist2(B.x, B.z, P.x, P.z) < (MIRROR_R + B.r) ** 2) this.hitBoss(back * 0.5);
      this.src = src;
      P.invuln = 0.4;
      this.rings.spawn(P.x, P.z, MIRROR_R, 0xffe8b0, 0.4);
      this.particles.burst(P.x, 1.2, P.z, 0xffe8b0, 24, 6, 0.12, 0.5, 2);
      this.app.ui.multikill('MIRRORED', null, 0.8);
      this.app.sfx.play('crit');
      return;
    }
    // Tarn's Wayfinder: a shard of Maldek breaks to take half the hit, and strikes back at the foes
    // round him
    if (this.trait === 'wayfinder' && this.wayShards > 0) {
      this.wayShards--;
      d *= 0.5;
      const src = this.src;
      this.src = 'trait';
      for (const e of this.query(P.x, P.z, 3.2).slice()) if (!e.dead) this.hit(e, 40, 0, 0);
      this.src = src;
      this.particles.burst(P.x, 1.2, P.z, Maldek.VIOLET, 18, 6, 0.14, 0.45, 2);
      this.rings.spawn(P.x, P.z, 3.2, Maldek.VIOLET, 0.35);
      this.app.sfx.play('zap');
    }
    // a Sentinel tower's light shields whoever stands in it (standing still is the price of it)
    if (this.towers && this.towers.some((T) => T.on)) d *= TOWER_SHIELD;
    // an echo of Maldek's dead shields whoever stands by it
    if (this.echoes && this.echoes.some((E) => E.on)) d *= ECHO_SHIELD;
    this.hp -= d * this.stats.armor;
    if (this.trait === 'kindling') this.kindle = (this.kindle || 0) * KINDLE_KEEP; // (a hit cools Torin's fire)
    P.invuln = 0.45;
    this.blink = 0.45;
    this.shake = Math.max(this.shake, 0.35);
    this.app.sfx.play('hurt');
    this.app.ui.hurt();
    const taken = d * this.stats.armor;
    this.takenBy[by] = (this.takenBy[by] || 0) + taken;
    this.hurtAt = this.t;
    this.hurtCount = (this.hurtCount || 0) + 1;
    this.untouchKills = this.kills;
    this.untouchDone = false;
    this.lastHit = { by, dmg: Math.round(taken) };
    this.rings.spawn(P.x, P.z, 2.4, 0xff3050, 0.3);
    this.particles.burst(P.x, 1.2, P.z, 0xff4060, 8, 4.5, 0.12, 0.4, 2);
    this.floater(P.x, 2.7, P.z, taken, 'hurt');
    if (this.hp <= 0) {
      this.hp = 0;
      this.lose('Your light went out');
    }
  }

  // ---------------------------------------------------------------- weapons
  updateWeapons(dt) {
    const P = this.player;
    // (some of a star's trials are played without weapons: silent)
    if (P.dead || this.phase === 'won' || this.silent) {
      for (const m of this.haloMeshes) m.visible = false;
      this.strings.length = 0;
      this.tideWaves.length = 0;
      this.prismCast = null;
      this.cometTail.length = 0;
      this.cometStop();
      this.blooms.length = 0;
      this.bloomStop();
      this.crownShots.length = 0;
      this.gates.length = 0;
      if (this.devils.length) this.devilsEnd();
      this.moons.length = 0;
      this.shards.length = 0;
      this.sbQueue.length = 0;
      this.flails.length = 0;
      return;
    }
    const W = this.weapons, cdm = this.stats.cd * (this.powers.overdrive > 0 ? 0.5 : 1) * (1 - 0.15 * (this.adren || 0));
    this.src = 'halo';
    if (W.bolt) {
      const s = WEAPONS.bolt.stats(W.bolt);
      this.timers.bolt -= dt;
      if (this.timers.bolt <= 0) {
        let tgt = this.nearest(P.x, P.z, 17);
        const B = this.boss;
        // every other volley goes to the boss while it is in range
        if (B && B.active && !B.dead && dist2(B.x, B.z, P.x, P.z) < 18 * 18 && (this.boltFlip = !this.boltFlip)) tgt = B;
        if (tgt) {
          this.timers.bolt = s.cd * cdm;
          this.fireBolts(P.x, P.z, tgt, { ...s, n: s.n + this.stats.echo });
        } else this.timers.bolt = 0.1;
      }
    }
    if (W.halo) {
      const s = WEAPONS.halo.stats(W.halo);
      this.haloAngle += dt * s.spd;
      for (let i = 0; i < 5; i++) {
        const m = this.haloMeshes[i];
        if (i >= s.n) {
          m.visible = false;
          continue;
        }
        const a = this.haloAngle + (i * TAU) / s.n;
        const hr = s.r * this.stats.area;
        const ox = P.x + Math.cos(a) * hr, oz = P.z + Math.sin(a) * hr;
        m.visible = true;
        m.position.set(ox, 1.0 + Math.sin(this.clock * 4 + i) * 0.12, oz);
        m.scale.setScalar(s.big ? 1.7 : 1);
        const near = this.query(ox, oz, 1.6);
        for (let j = 0; j < near.length; j++) {
          const e = near[j];
          if (e.dead || e.haloCd > 0) continue;
          const rr = e.r + 0.32;
          if (dist2(e.x, e.z, ox, oz) < rr * rr) {
            e.haloCd = 0.32;
            const d = Math.hypot(e.x - P.x, e.z - P.z) || 1;
            this.hit(e, s.dmg, ((e.x - P.x) / d) * 3, ((e.z - P.z) / d) * 3);
            if (s.heal && Math.random() < 0.15) this.hp = Math.min(this.stats.maxHp, this.hp + 1);
          }
        }
        const B = this.boss;
        if (B && B.active && B.haloCd <= 0 && dist2(B.x, B.z, ox, oz) < (B.r + 0.2) ** 2) {
          B.haloCd = 0.25;
          this.hitBoss(s.dmg);
        }
      }
    } else for (const m of this.haloMeshes) m.visible = false;
    this.src = 'pulse';
    if (W.pulse) {
      const s = WEAPONS.pulse.stats(W.pulse);
      this.timers.pulse -= dt;
      if (this.timers.pulse <= 0) {
        this.timers.pulse = s.cd * cdm;
        this.doPulse(P.x, P.z, s.r * this.stats.area, s.dmg, 0xffb86b);
      }
    }
    this.src = 'arc';
    if (W.arc) {
      const s = WEAPONS.arc.stats(W.arc);
      this.timers.arc -= dt;
      if (this.timers.arc <= 0) {
        const first = this.nearest(P.x, P.z, 12);
        if (first) {
          this.timers.arc = s.cd * cdm;
          for (let k = 0; k < s.strikes; k++) this.doArc(first, s);
        } else this.timers.arc = 0.15;
      }
    }
    if (W.spire) {
      const s = WEAPONS.spire.stats(W.spire);
      this.timers.spire -= dt;
      if (this.timers.spire <= 0) {
        this.timers.spire = s.cd * cdm;
        const mine = this.spires.filter((x) => !x.temp).length;
        if (mine < s.max) this.placeSpire(P.x + rand(-1.2, 1.2), P.z + rand(-1.2, 1.2), s.life * this.stats.dur, s.rate, s.dmg, false);
      }
    }
    const area = this.stats.area, echo = this.stats.echo;
    // Sun Spear: piercing beams of light
    this.src = 'spear';
    if (W.spear) {
      const s = WEAPONS.spear.stats(W.spear);
      this.timers.spear = (this.timers.spear ?? 0.5) - dt;
      if (this.timers.spear <= 0) {
        const tgt = this.nearest(P.x, P.z, 16);
        if (tgt) {
          this.timers.spear = s.cd * cdm;
          this.spearBase = s.sweep ? (this.spearBase || 0) + 0.45 : Math.atan2(tgt.x - P.x, tgt.z - P.z);
          const n = s.n + (s.sweep ? 0 : echo);
          for (let i = 0; i < n; i++) {
            // first lance on the target, second behind you, extra (Echo) lances fan out to the sides
            const off = i === 0 ? 0 : i === 1 ? Math.PI : (i % 2 ? -1 : 1) * 0.35 * Math.ceil((i - 1) / 2);
            const a = this.spearBase + (s.sweep ? (i * TAU) / n : off);
            this.fireBeam(P.x, P.z, a, s.len, s.width * area, s.dmg);
          }
          this.app.sfx.play('zap');
        } else this.timers.spear = 0.15;
      }
    }
    // Star Chakram: discs fly out and come back
    if (W.chakram) {
      const s = WEAPONS.chakram.stats(W.chakram);
      this.timers.chakram = (this.timers.chakram ?? 0.3) - dt;
      if (this.timers.chakram <= 0 && this.chakrams.length === 0) {
        const tgt = this.nearest(P.x, P.z, 14);
        this.timers.chakram = s.cd * cdm;
        const n = s.n + echo + (this.trait === 'rings' ? 1 : 0); // (Tethys's Rings of the Council: one more)
        const base = tgt ? Math.atan2(tgt.x - P.x, tgt.z - P.z) : P.yaw;
        for (let i = 0; i < n; i++) {
          const a = base + (i - (n - 1) / 2) * (TAU / Math.max(3, n));
          this.chakrams.push({ x: P.x, z: P.z, dx: Math.sin(a), dz: Math.cos(a), out: true, dist: 0, range: s.range, dmg: s.dmg, size: s.size, spin: 0 });
        }
      }
    }
    // Meteor Call: stars fall where the foes are
    if (W.meteor) {
      const s = WEAPONS.meteor.stats(W.meteor);
      this.timers.meteor = (this.timers.meteor ?? 1) - dt;
      if (this.timers.meteor <= 0) {
        this.timers.meteor = s.cd * cdm;
        const near = this.enemies.filter((e) => !e.dead && dist2(e.x, e.z, P.x, P.z) < 15 * 15);
        const n = s.n + echo;
        // (with no other foe near, as in a duel, the stars fall on the boss)
        const B = this.boss;
        if (!near.length && B && B.active && !B.dead && dist2(B.x, B.z, P.x, P.z) < 15 * 15) {
          for (let i = 0; i < n; i++) this.strikes.push({ x: B.x + rand(-1, 1), z: B.z + rand(-1, 1), r: s.r * area, dmg: s.dmg, t: 0, delay: 0.6 + i * 0.12 });
        }
        for (let i = 0; i < n && near.length; i++) {
          const e = near.splice(Math.floor(Math.random() * near.length), 1)[0];
          this.strikes.push({ x: e.x + e.vx * 0.5, z: e.z + e.vz * 0.5, r: s.r * area, dmg: s.dmg, t: 0, delay: 0.6 + i * 0.12 });
        }
      }
    }
    // Frost Field: a slowing aura
    this.src = 'frost';
    if (W.frost) {
      const s = WEAPONS.frost.stats(W.frost);
      const r = s.r * area;
      this.frostDisc.visible = this.frostRim.visible = true;
      this.frostDisc.position.x = this.frostRim.position.x = P.x;
      this.frostDisc.position.z = this.frostRim.position.z = P.z;
      this.frostDisc.scale.set(r, 1, r);
      const rs = r * (1 + Math.sin(this.clock * 3) * 0.02);
      this.frostRim.scale.set(rs, 1, rs);
      this.frostDisc.rotation.y += dt * 0.5;
      this.timers.frost = (this.timers.frost ?? 0) - dt;
      if (this.timers.frost <= 0) {
        this.timers.frost = 0.5;
        for (const e of this.query(P.x, P.z, r + 1).slice()) {
          if (e.dead || dist2(e.x, e.z, P.x, P.z) > (r + e.r) ** 2) continue;
          e.frozen = 0.7;
          e.slow = s.slow;
          e.vuln = s.vuln;
          this.hit(e, s.dmg, 0, 0);
        }
        if (Math.random() < 0.5) this.particles.burst(P.x + rand(-r, r) * 0.7, 0.4, P.z + rand(-r, r) * 0.7, 0xbfefff, 3, 1, 0.08, 0.6, 1);
      }
    } else this.frostDisc.visible = this.frostRim.visible = false;
    this.src = null;
    // Light Mines: dropped where you run; a foe that steps on one sets it off
    if (W.mine) {
      const s = WEAPONS.mine.stats(W.mine);
      this.timers.mine = (this.timers.mine ?? 0.5) - dt;
      if (this.timers.mine <= 0 && (P.moving > 0.3 || this.mines.length === 0)) {
        this.timers.mine = s.cd * cdm;
        if (this.mines.length >= s.max) this.mines.shift();
        this.mines.push({ x: P.x, z: P.z, t: 0, arm: s.arm, r: s.r * area, dmg: s.dmg });
      }
    }
    // Seeker Wisps: hunt foes wherever they are
    if (W.wisp) {
      const s = WEAPONS.wisp.stats(W.wisp);
      this.timers.wisp = (this.timers.wisp ?? 0.6) - dt;
      if (this.timers.wisp <= 0) {
        this.timers.wisp = s.cd * cdm;
        for (let i = 0; i < s.n + echo; i++) {
          const a = rand(0, TAU);
          this.wisps.push({ x: P.x, z: P.z, vx: Math.cos(a) * s.speed * 0.6, vz: Math.sin(a) * s.speed * 0.6, sp: s.speed, turn: s.turn, dmg: s.dmg, life: 3.2, tgt: null });
        }
      }
    }
    // Gravity Well: over the thickest crowd, drag them together, then burst
    if (W.gravity) {
      const s = WEAPONS.gravity.stats(W.gravity);
      this.timers.gravity = (this.timers.gravity ?? 1.5) - dt;
      if (this.timers.gravity <= 0) {
        const near = this.enemies.filter((e) => !e.dead && !e.under && dist2(e.x, e.z, P.x, P.z) < 13 * 13);
        if (near.length) {
          this.timers.gravity = s.cd * cdm;
          for (let i = 0; i < s.n; i++) {
            let best = near[Math.floor(Math.random() * near.length)], bc = -1;
            for (let k = 0; k < 6; k++) {
              const e = near[Math.floor(Math.random() * near.length)], c = this.query(e.x, e.z, 3).length;
              if (c > bc) {
                bc = c;
                best = e;
              }
            }
            this.wells.push({ x: best.x, z: best.z, r: s.r * area, pull: s.pull, dmg: s.dmg, tick: s.tick, t: 0, life: s.life * this.stats.dur, tickT: 0 });
          }
          this.app.sfx.play('vortex');
        } else this.timers.gravity = 0.3;
      }
    }
    // Harp Strings: strings laid across the way the thickest crowd near comes (or the boss, alone in a duel)
    if (W.harp) {
      const s = WEAPONS.harp.stats(W.harp);
      this.timers.harp = (this.timers.harp ?? 0.8) - dt;
      if (this.timers.harp <= 0) {
        const near = this.enemies.filter((e) => !e.dead && !e.under && dist2(e.x, e.z, P.x, P.z) < 12 * 12);
        const B = this.boss;
        let tgt = null;
        if (near.length) {
          let bc = -1;
          for (let k = 0; k < 6; k++) {
            const e = near[Math.floor(Math.random() * near.length)], c = this.query(e.x, e.z, 3).length;
            if (c > bc) {
              bc = c;
              tgt = e;
            }
          }
        } else if (B && B.active && !B.dead && dist2(B.x, B.z, P.x, P.z) < 14 * 14) tgt = B;
        if (tgt) {
          this.timers.harp = s.cd * cdm;
          this.layHarp(P.x, P.z, tgt.x, tgt.z, s);
        } else this.timers.harp = 0.3;
      }
    } else if (this.strings.length) this.strings.length = 0;
    // Tide Wave: a wave rolls out at the thickest crowd near (or at the boss, alone in a duel); a second wave goes to
    // another crowd (or, with none, beside the first); the Tide of Sirius rolls out all round
    if (W.wave) {
      const s = WEAPONS.wave.stats(W.wave), reach = s.range * area;
      this.timers.wave = (this.timers.wave ?? 1) - dt;
      if (this.timers.wave <= 0) {
        const near = this.enemies.filter((e) => !e.dead && !e.under && dist2(e.x, e.z, P.x, P.z) < reach * reach);
        const B = this.boss, bossNear = B && B.active && !B.dead && dist2(B.x, B.z, P.x, P.z) < (reach + B.r) ** 2;
        const tg = [];
        if (s.arc >= 360) {
          if (near.length || bossNear) tg.push(0);
        } else if (near.length) {
          for (let j = 0; j < s.n; j++) {
            let best = null, bc = -1;
            for (let k = 0; k < 6; k++) {
              const e = near[Math.floor(Math.random() * near.length)], a = Math.atan2(e.z - P.z, e.x - P.x);
              if (tg.some((b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b))) < 1.2)) continue;
              const c = this.query(e.x, e.z, 3).length;
              if (c > bc) {
                bc = c;
                best = a;
              }
            }
            tg.push(best ?? tg[0] + s.arc * (Math.PI / 180) * (j % 2 ? 1 : -1));
          }
        } else if (bossNear) tg.push(Math.atan2(B.z - P.z, B.x - P.x));
        if (tg.length) {
          this.timers.wave = s.cd * cdm;
          for (const a of tg) this.rollWave(P.x, P.z, a, s);
          this.app.sfx.play('surf');
        } else this.timers.wave = 0.3;
      }
    } else if (this.tideWaves.length) this.tideWaves.length = 0;
    // Prism Beam: the prism sweeps its fan across the thickest crowd near, one way and back the next time; with a boss in
    // reach every other sweep goes to the boss (every one, with no crowd); Seven Sisters turns its seven rays all round
    if (W.prism) {
      const s = WEAPONS.prism.stats(W.prism), reach = s.range * area;
      this.timers.prism = (this.timers.prism ?? 0.8) - dt;
      if (this.timers.prism <= 0 && !this.prismCast) {
        const near = this.enemies.filter((e) => !e.dead && !e.under && dist2(e.x, e.z, P.x, P.z) < reach * reach);
        const B = this.boss, bossNear = B && B.active && !B.dead && dist2(B.x, B.z, P.x, P.z) < (reach + B.r) ** 2;
        let a = null;
        if (bossNear && (!near.length || (this.prismBoss = !this.prismBoss))) a = Math.atan2(B.x - P.x, B.z - P.z);
        else if (near.length) {
          let bc = -1;
          for (let k = 0; k < 6; k++) {
            const e = near[Math.floor(Math.random() * near.length)], c = this.query(e.x, e.z, 3).length;
            if (c > bc) {
              bc = c;
              a = Math.atan2(e.x - P.x, e.z - P.z);
            }
          }
        }
        if (a !== null) {
          this.timers.prism = s.cd * cdm;
          this.castPrism(a, s, reach);
        } else this.timers.prism = 0.3;
      }
    } else if (this.prismCast) this.prismCast = null;
    // Comet Tail: a piece of the tail is laid at the hero's feet each CT_STEP units they run (each CT_STILL seconds
    // standing still); with the Red Giant two flares burst from the tail every so often
    if (W.comet) {
      const s = WEAPONS.comet.stats(W.comet), L = this.cometLast;
      this.cometStill = (this.cometStill || 0) + dt;
      if (!L || dist2(L.x, L.z, P.x, P.z) >= CT_STEP * CT_STEP || this.cometStill >= CT_STILL) {
        this.cometLast = { x: P.x, z: P.z };
        this.cometStill = 0;
        if (this.cometTail.length >= CT_MAX) this.cometTail.shift();
        this.cometTail.push({ x: P.x, z: P.z, t: 0, life: s.life * this.stats.dur, r: s.w * area, dps: s.dps, burn: s.burn, ph: Math.random() * TAU, sz: 0.6 + Math.random() * 0.5, ox: rand(-0.35, 0.35), oz: rand(-0.35, 0.35) });
      }
      if (s.flare) {
        this.timers.comet = (this.timers.comet ?? s.flare) - dt;
        if (this.timers.comet <= 0 && this.cometTail.length > 3) {
          this.timers.comet = s.flare * cdm;
          for (let k = 0; k < 2; k++) {
            const p = this.cometTail[Math.floor(Math.random() * (this.cometTail.length - 2))];
            this.cometFlare(p.x, p.z, s);
          }
        }
      }
    } else if (this.cometTail.length || this.cometBurn.length) {
      this.cometTail.length = 0;
      this.cometStop();
    }
    // Fever Bloom: flowers open under the crowd near (one under a boss in reach), spread apart; Echo adds a flower
    if (W.bloom) {
      const s = WEAPONS.bloom.stats(W.bloom), reach = s.range * area, r = s.r * area, n = s.n + this.stats.echo;
      this.timers.bloom = (this.timers.bloom ?? 0.6) - dt;
      if (this.timers.bloom <= 0) {
        const near = this.enemies.filter((e) => !e.dead && !e.under && dist2(e.x, e.z, P.x, P.z) < reach * reach);
        const B = this.boss, spots = [];
        if (B && B.active && !B.dead && dist2(B.x, B.z, P.x, P.z) < (reach + B.r) ** 2) spots.push([B.x, B.z]);
        for (let k = 0; k < 12 && spots.length < n && near.length; k++) {
          const e = near[Math.floor(Math.random() * near.length)];
          if (spots.every(([x, z]) => dist2(x, z, e.x, e.z) > r * r * 1.4)) spots.push([e.x, e.z]);
        }
        if (spots.length) {
          this.timers.bloom = s.cd * cdm;
          for (const [x, z] of spots) this.sowBloom(x, z, s, r);
          this.app.sfx.play('bloom');
        } else this.timers.bloom = 0.3;
      }
    } else if (this.blooms.length || this.bloomSick.length) {
      this.blooms.length = 0;
      this.bloomStop();
    }
    // Cold Crown: the shards grow back one by one; a grown one flies at the best foe in reach, CR_GAP s after the last
    if (W.crown) {
      const s = WEAPONS.crown.stats(W.crown), C = this.crown;
      while (C.length < s.n) C.push(0);
      for (let i = 0; i < C.length; i++) if (C[i] < 1) C[i] = Math.min(1, C[i] + dt / (s.regrow * cdm));
      this.crownGap -= dt;
      this.crownBossT = (this.crownBossT || 0) - dt;
      const i = this.crownGap <= 0 ? C.indexOf(1) : -1;
      if (i >= 0) {
        const tg = this.crownTarget(P, s.range * area, this.crownBossT <= 0);
        if (tg) {
          C[i] = 0;
          this.crownGap = CR_GAP;
          if (tg.boss) this.crownBossT = CR_BOSS_GAP;
          const a = this.clock * 1.2 + (i / C.length) * TAU;
          this.crownShots.push({ x: P.x + Math.sin(a) * CR_RING, y: CR_Y, z: P.z + Math.cos(a) * CR_RING, e: tg.e, boss: !!tg.boss, tx: tg.x, tz: tg.z, dmg: s.dmg, freeze: s.freeze, shatter: !!s.shatter, t: 0, dx: 0, dy: 0, dz: 1 });
          this.app.sfx.play('crown');
        } else this.crownGap = 0.2;
      }
    } else if (this.crown.length || this.crownShots.length) {
      this.crown.length = 0;
      this.crownShots.length = 0;
    }
    // Saturn's Rings: the rings turn; a foe in one (and not in its gap) is ground down each SR_TICK s, the boss too
    if (W.rings) {
      const s = WEAPONS.rings.stats(W.rings), B = this.boss;
      this.satSpin += dt * s.spd;
      if (s.moons) this.satHeal = Math.min(SR_HEAL, this.satHeal + SR_HEAL * dt);
      this.src = 'rings';
      let hits = 0;
      for (let k = 0; k < s.n; k++) {
        const R = this.satR(s, k), hw = this.satHW(s, k), g0 = this.satGap(k);
        for (const e of this.query(P.x, P.z, R + hw + 1.2).slice()) {
          if (e.dead || e.under || (e.satT || 0) > this.clock) continue;
          const dx = e.x - P.x, dz = e.z - P.z, d = Math.hypot(dx, dz) || 1;
          if (Math.abs(d - R) > hw + e.r * 0.6 || this.satInGap(Math.atan2(dx, dz), g0, s.gap)) continue;
          e.satT = this.clock + SR_TICK;
          this.hit(e, s.dmg, (dx / d) * SR_PUSH, (dz / d) * SR_PUSH);
          hits++;
          // (Shepherd Moons: a foe ground down mends the hero, a little)
          if (s.moons && e.dead && this.satHeal >= 1) {
            this.satHeal -= 1;
            this.hp = Math.min(this.stats.maxHp, this.hp + 1);
          }
          if (Math.random() < 0.25) this.particles.burst(e.x, 0.8, e.z, 0xd8cdb0, 2, 2, 0.08, 0.3, 1);
        }
        if (B && B.active && !B.dead && (B.satT || 0) <= this.clock) {
          const dx = B.x - P.x, dz = B.z - P.z;
          if (Math.abs(Math.hypot(dx, dz) - R) < hw + B.r && !this.satInGap(Math.atan2(dx, dz), g0, s.gap)) {
            B.satT = this.clock + SR_BOSS_TICK;
            this.hitBoss(s.dmg);
            hits++;
          }
        }
      }
      // the shepherd moons ride the outer ring, striking what they meet
      for (let i = 0; i < (s.moons || 0); i++) {
        const R = this.satR(s, 0), a = this.satSpin * 1.6 + i * Math.PI, mx = P.x + Math.sin(a) * R, mz = P.z + Math.cos(a) * R;
        for (const e of this.query(mx, mz, 1.6).slice()) {
          if (e.dead || e.under || (e.moonT || 0) > this.clock || dist2(e.x, e.z, mx, mz) > (e.r + 0.55) ** 2) continue;
          e.moonT = this.clock + SR_MOON_CD;
          const dx = e.x - P.x, dz = e.z - P.z, d = Math.hypot(dx, dz) || 1;
          this.hit(e, s.mdmg, (dx / d) * 2.5, (dz / d) * 2.5);
          this.app.sfx.play('moon');
        }
        if (B && B.active && !B.dead && (B.moonT || 0) <= this.clock && dist2(B.x, B.z, mx, mz) < (B.r + 0.5) ** 2) {
          B.moonT = this.clock + SR_MOON_CD;
          this.hitBoss(s.mdmg);
          this.app.sfx.play('moon');
        }
      }
      if (hits) this.app.sfx.play('grind');
      this.src = null;
    }
    // Star-Gate: every cd s, gates open under the thickest crowd near the hero, each tied to an exit in another crowd
    if (W.warpgate) {
      const s = WEAPONS.warpgate.stats(W.warpgate);
      this.timers.warpgate = (this.timers.warpgate ?? 1.2) - dt;
      if (this.timers.warpgate <= 0) {
        const near = this.enemies.filter((e) => !e.dead && !e.under && dist2(e.x, e.z, P.x, P.z) < GT_REACH * GT_REACH);
        if (near.length) {
          this.timers.warpgate = s.cd * cdm;
          this.openGates(P, near, s);
        } else this.timers.warpgate = 0.4;
      }
    } else if (this.gates.length) this.gates.length = 0;
    // Rogue Planet: the planets swing round the hero on a long ellipse whose far end turns toward the thickest crowd
    if (W.rogue) {
      const s = WEAPONS.rogue.stats(W.rogue), B = this.boss, pr = s.pr * area;
      this.rogueAxT -= dt;
      if (this.rogueAxT <= 0) {
        this.rogueAxT = 0.8;
        const near = this.query(P.x, P.z, RG_LOOK).slice();
        let best = null, bc = -1;
        for (let k = 0; k < 8 && near.length; k++) {
          const e = near[Math.floor(Math.random() * near.length)], c = this.query(e.x, e.z, 3).length;
          if (c > bc) {
            bc = c;
            best = e;
          }
        }
        // (a boss near draws the orbit to it before any crowd)
        if (B && B.active && !B.dead && dist2(B.x, B.z, P.x, P.z) < (RG_LOOK + 4) ** 2) best = B;
        if (best) this.rogueLook = this.rogueAim(s, best.x - P.x, best.z - P.z);
      }
      const dA = ((((this.rogueLook - this.rogueAx) % TAU) + TAU + Math.PI) % TAU) - Math.PI;
      this.rogueAx += clamp(dA, -RG_TURN * dt, RG_TURN * dt);
      this.rogueM += (TAU / s.per) * dt;
      this.src = 'rogue';
      let crushed = 0;
      for (let i = 0; i < s.n; i++) {
        const q = this.roguePos(s, i), L = this.rogueLast[i] || (this.rogueLast[i] = { x: q.x, z: q.z, E: q.E });
        const vx = q.x - L.x, vz = q.z - L.z, vl = Math.hypot(vx, vz) || 1;
        for (const e of this.query(q.x, q.z, pr + 1.2).slice()) {
          if (e.dead || e.under || (e.rogueT || 0) > this.clock || dist2(e.x, e.z, q.x, q.z) > (pr + e.r) ** 2) continue;
          e.rogueT = this.clock + RG_AGAIN;
          const dx = e.x - q.x, dz = e.z - q.z, d = Math.hypot(dx, dz) || 1;
          this.hit(e, s.dmg, ((vx / vl) * 0.6 + (dx / d) * 0.4) * RG_KNOCK, ((vz / vl) * 0.6 + (dz / d) * 0.4) * RG_KNOCK);
          crushed++;
          this.particles.burst(e.x, 0.8, e.z, 0xff9a5a, 4, 3, 0.1, 0.35, 1);
        }
        if (B && B.active && !B.dead && (B.rogueT || 0) <= this.clock && dist2(B.x, B.z, q.x, q.z) < (pr + B.r) ** 2) {
          B.rogueT = this.clock + RG_BOSS_GAP;
          this.hitBoss(s.dmg * RG_BOSS_K);
          crushed++;
        }
        // (whipping past the hero: a rush of air; The Destroyer: a slam at the far end of each swing, and a trail of fire)
        if (q.E < L.E) this.app.sfx.play('rogue');
        if (s.slam) {
          if (L.E < Math.PI && q.E >= Math.PI) this.rogueSlam(q.x, q.z, s);
          if (Math.random() < 0.5) this.particles.burst(q.x, pr, q.z, 0xff6a2a, 1, 1, 0.14, 0.5, 1);
        }
        L.x = q.x;
        L.z = q.z;
        L.E = q.E;
      }
      if (crushed) this.app.sfx.play('crush');
      this.src = null;
    } else if (this.rogueLast.length) this.rogueLast.length = 0;
    // Dust Devil: a devil rises in the thickest crowd near (up to n at once; the next DD_REST s after one ends)
    if (W.devil) {
      const s = WEAPONS.devil.stats(W.devil);
      this.timers.devil = (this.timers.devil ?? 0.5) - dt;
      if (this.timers.devil <= 0 && this.devils.length < s.n) {
        const t = this.devilTarget(P.x, P.z, null);
        if (t) {
          this.timers.devil = DD_REST * cdm;
          const dx = t.x - P.x, dz = t.z - P.z, d = Math.hypot(dx, dz) || 1, k = Math.min(1, 6 / d);
          const q = this.devilKeep(P.x + dx * k, P.z + dz * k, P);
          this.devils.push({ x: q.x, z: q.z, tx: t.x, tz: t.z, t: 0, life: s.life * this.stats.dur, aimT: 0.7, tickT: 0, held: [], spin: Math.random() * TAU });
          this.app.sfx.play('devil');
        } else this.timers.devil = 0.3;
      }
    } else if (this.devils.length) this.devilsEnd();
    // Moon Shadow: n moons over the swarm (updateMoons drifts them and casts the shadow)
    if (W.lunar) {
      const s = WEAPONS.lunar.stats(W.lunar);
      while (this.moons.length < s.n) {
        const a = Math.random() * TAU;
        this.moons.push({ x: P.x + Math.cos(a) * 3, z: P.z + Math.sin(a) * 3, tx: P.x, tz: P.z, aimT: 0, tickT: 0.2, t: 0 });
        this.app.sfx.play('lunar');
      }
      if (this.moons.length > s.n) this.moons.length = s.n;
    } else if (this.moons.length) this.moons.length = 0;
    // Shard Burst: n shards at the nearest foe (one in three at the boss, when it is near)
    if (W.sburst) {
      const s = WEAPONS.sburst.stats(W.sburst);
      this.timers.sburst = (this.timers.sburst ?? 0.5) - dt;
      if (this.timers.sburst <= 0) {
        const B = this.boss, boss = B && B.active && !B.dead && dist2(B.x, B.z, P.x, P.z) < SB_REACH * SB_REACH;
        const near = this.query(P.x, P.z, SB_REACH).filter((e) => !e.dead && !e.under).sort((p, q) => dist2(p.x, p.z, P.x, P.z) - dist2(q.x, q.z, P.x, P.z));
        if (near.length || boss) {
          this.timers.sburst = s.cd * cdm;
          for (let i = 0; i < s.n; i++) {
            const t = boss && (this.sbTurn = ((this.sbTurn || 0) + 1) % 3) === 0 ? B : near[i % Math.max(1, near.length)] || B;
            const dx = t.x - P.x, dz = t.z - P.z, d = Math.hypot(dx, dz) || 1;
            this.shards.push({ x: P.x, z: P.z, vx: (dx / d) * SB_SPD, vz: (dz / d) * SB_SPD, d: 0, range: SB_REACH + 2, dmg: s.seed, gen: 0, seed: true, pierce: 0, skip: null });
          }
          this.app.sfx.play('shard');
        } else this.timers.sburst = 0.2;
      }
    } else if (this.shards.length || this.sbQueue.length) {
      this.shards.length = 0;
      this.sbQueue.length = 0;
    }
    // Star Flail: n stars on their chains (updateFlails swings them); a new one hangs opposite the first
    if (W.flail) {
      const s = WEAPONS.flail.stats(W.flail), L = s.len * this.stats.area;
      while (this.flails.length < s.n) {
        const f0 = this.flails[0], a = f0 ? Math.atan2(f0.z - P.z, f0.x - P.x) + Math.PI : Math.random() * TAU;
        this.flails.push({ x: P.x + Math.cos(a) * L, z: P.z + Math.sin(a) * L, vx: -Math.sin(a) * s.spin * L, vz: Math.cos(a) * s.spin * L, shockT: 0, whip: false });
      }
      if (this.flails.length > s.n) this.flails.length = s.n;
    } else if (this.flails.length) this.flails.length = 0;
    this.updateArms(dt, cdm);
  }

  fireBeam(x, z, a, len, width, dmg, col) {
    const dx = Math.sin(a), dz = Math.cos(a);
    for (const e of this.enemies) {
      if (e.dead) continue;
      const px = e.x - x, pz = e.z - z;
      const along = px * dx + pz * dz;
      if (along < 0 || along > len) continue;
      if (Math.abs(px * dz - pz * dx) < width / 2 + e.r) this.hit(e, dmg, dx * 4, dz * 4);
    }
    const B = this.boss;
    if (B && B.active) {
      const px = B.x - x, pz = B.z - z, along = px * dx + pz * dz;
      if (along > 0 && along < len && Math.abs(px * dz - pz * dx) < width / 2 + B.r) this.hitBoss(dmg);
    }
    const b = this.beams.find((q) => q.t >= 0.2) || this.beams[0];
    b.t = 0;
    b.m.visible = true;
    // (the beam is drawn from a step out of the hero, so the lances never cover the one who throws them)
    b.m.position.set(x + dx * 1.1, 1.0, z + dz * 1.1);
    b.m.rotation.y = a;
    b.m.material.color.copy(col || (this.fire === 'alien' ? ALIEN_BEAM_C : BEAM_C));
    // (drawn as a fine line, a third of the width it strikes: it is the foes it hits that light up)
    // (Alien tech: a laser twice as wide)
    b.m.scale.set(width * (this.fire === 'alien' ? 0.6 : 0.34), 1, Math.max(0.1, len - 1.1));
    this.particles.burst(x + dx * 1.2, 1, z + dz * 1.2, col || 0xfff0a0, 6, 4, 0.1, 0.3, 1);
  }

  // Harp Strings: n strings side by side across the way from the hero to (tx, tz), stacked along that way around
  // (tx, tz) (the nearest at least a step and a half out), each fixed where it falls until it fades
  layHarp(px, pz, tx, tz, s) {
    const dx = tx - px, dz = tz - pz, d = Math.hypot(dx, dz) || 1, ux = dx / d, uz = dz / d;
    // (across the crowd itself, so they fall cutting; the rest of the swarm must walk through them to reach the hero)
    const c = clamp(d, 2.2, 8), gap = STR_GAP, n = s.n;
    const o0 = Math.max(1.5, c - ((n - 1) * gap) / 2);
    const len = s.len * this.stats.area, life = s.life * this.stats.dur, g = (this.harpSeq = (this.harpSeq || 0) + 1);
    // (at most STR_MAX strings at once: the oldest harp goes first, as the oldest mine does)
    while (this.strings.length && this.strings.length + n > STR_MAX) {
      const g0 = this.strings[0].g;
      this.strings = this.strings.filter((q) => q.g !== g0);
    }
    for (let i = 0; i < n; i++) {
      const o = o0 + i * gap;
      this.strings.push({ id: g * 16 + i, g, k: i, x: px + ux * o, z: pz + uz * o, nx: ux, nz: uz, tx: -uz, tz: ux, len, t: 0, life, dmg: s.dmg, sing: s.sing, amp: 0, cut: new Map() });
    }
    this.app.sfx.play('pluck', n > 3 ? 7 : 0);
  }
  // Tide Wave: a wave rises at (px, pz) and rolls out toward the angle ang (the Tide of Sirius: on every side)
  rollWave(px, pz, ang, s) {
    while (this.tideWaves.length >= TW_MAX) this.tideWaves.shift();
    const full = s.arc >= 360;
    this.tideWaves.push({
      id: (this.twSeq = (this.twSeq || 0) + 1), x: px, z: pz, ang, half: (s.arc * Math.PI) / 360, full, segs: Math.max(5, Math.round(s.arc / TW_SEG)),
      r: TW_R0, r1: s.range * this.stats.area, t: 0, crashT: 0, dmg: s.dmg, brk: s.brk, hit: new Map(), bossHit: false,
    });
  }
  // the waves: each strikes a foe it meets once, and carries it a few steps out on its crest (as fast as it rolls; a
  // brute or an elite only partly; a vent not at all); where it ends it crashes, and a wave that crashes hard strikes once more
  updateTideWaves(dt) {
    if (!this.tideWaves.length) return;
    this.src = 'wave';
    const B = this.boss;
    // (inside the wave's arc, given the angle of the line from its origin to a point and how wide the thing there is)
    const inArc = (w, dx, dz, d, r) => w.full || Math.abs(Math.atan2(Math.sin(Math.atan2(dz, dx) - w.ang), Math.cos(Math.atan2(dz, dx) - w.ang))) <= w.half + r / Math.max(d, 0.5);
    for (const w of this.tideWaves) {
      w.t += dt;
      if (w.crashT) {
        w.crashT += dt;
        if (w.crashT >= TW_CRASH) w.done = true;
        continue;
      }
      w.r = Math.min(w.r1, w.r + TW_SPEED * dt);
      const rIn = w.r - TW_BAND, rOut = w.r + TW_BAND * 0.5;
      for (const e of this.query(w.x, w.z, rOut + 1.5).slice()) {
        if (e.dead || e.under) continue;
        const dx = e.x - w.x, dz = e.z - w.z, d = Math.hypot(dx, dz) || 0.001;
        if (d < rIn - e.r || d > rOut + e.r || !inArc(w, dx, dz, d, e.r)) continue;
        const ux = dx / d, uz = dz / d;
        const r0 = w.hit.get(e);
        if (r0 === undefined) {
          w.hit.set(e, w.r);
          this.hit(e, w.dmg, ux * TW_PUSH, uz * TW_PUSH);
          if (e.dead) continue;
        } else if (w.r - r0 > TW_CARRY) continue;
        if (e.fixed) continue;
        // carried on the crest for a few steps: kept going out at least as fast as the wave rolls
        const want = TW_SPEED * (e.type === 'brute' || e.elite ? TW_HEAVY : 1), vr = ((e.vx || 0) + (e.kx || 0)) * ux + ((e.vz || 0) + (e.kz || 0)) * uz;
        if (vr < want) {
          e.kx += ux * (want - vr);
          e.kz += uz * (want - vr);
        }
      }
      if (B && B.active && !B.dead && !w.bossHit) {
        const dx = B.x - w.x, dz = B.z - w.z, d = Math.hypot(dx, dz) || 0.001;
        if (d >= rIn - B.r && d <= rOut + B.r && inArc(w, dx, dz, d, B.r)) {
          // (a boss stands like a rock in it: a wave that crashes hard breaks on the boss itself, there and then)
          w.bossHit = true;
          this.hitBoss(w.dmg + w.brk);
          if (w.brk) this.particles.burst(B.x - (dx / d) * B.r, 0.9, B.z - (dz / d) * B.r, 0xe6f7ff, 8, 5, 0.12, 0.5, 1.5);
        }
      }
      if (w.r >= w.r1) {
        // it crashes: spray along its crest, and a wave that crashes hard strikes all along it once more
        w.crashT = 1e-6;
        const span = w.full ? Math.PI * 2 : w.half * 2, n = Math.max(3, Math.round(w.segs / 2));
        for (let i = 0; i < n; i++) {
          const a = (w.full ? 0 : w.ang - w.half) + ((i + 0.5) / n) * span;
          this.particles.burst(w.x + Math.cos(a) * w.r1, 0.6, w.z + Math.sin(a) * w.r1, 0xe6f7ff, 3, 4, 0.1, 0.4, 1.2);
        }
        if (w.brk) {
          for (const e of this.query(w.x, w.z, w.r1 + 2).slice()) {
            if (e.dead || e.under) continue;
            const dx = e.x - w.x, dz = e.z - w.z, d = Math.hypot(dx, dz) || 0.001;
            if (Math.abs(d - w.r1) > 1.4 + e.r || !inArc(w, dx, dz, d, e.r)) continue;
            this.hit(e, w.brk, (dx / d) * TW_PUSH * 1.5, (dz / d) * TW_PUSH * 1.5);
          }
          if (B && B.active && !B.dead && !w.bossHit) {
            const dx = B.x - w.x, dz = B.z - w.z, d = Math.hypot(dx, dz) || 0.001;
            if (Math.abs(d - w.r1) <= 1.4 + B.r && inArc(w, dx, dz, d, B.r)) this.hitBoss(w.brk);
          }
          this.app.sfx.play('splash');
        }
      }
    }
    this.tideWaves = this.tideWaves.filter((w) => !w.done);
    this.src = null;
  }

  drawTideWaves() {
    const Bt = this.twB, t = this.clock;
    Bt.begin();
    for (const w of this.tideWaves) {
      const rise = Math.min(1, w.t / TW_RISE), c = w.crashT ? Math.min(1, w.crashT / TW_CRASH) : 0;
      const n = w.segs, span = w.full ? Math.PI * 2 : w.half * 2, step = span / n, a0 = (w.full ? 0 : w.ang - w.half) + step / 2;
      // (as it crashes the foam spills on forward and the water sinks away)
      const r = w.r + c * 0.9, sn = 2 * Math.sin(step / 2) * 1.06;
      // (each piece as wide as the arc at its outer edge, so the pieces close up into one wall)
      const chord = (mid, depth) => Math.max(0.05, (mid + depth / 2) * sn);
      for (let i = 0; i < n; i++) {
        const a = a0 + i * step, ca = Math.cos(a), sa = Math.sin(a), ry = Math.atan2(-ca, -sa);
        // (lower toward the tips of the crescent; a little swell running along it)
        const e = w.full ? 0 : Math.abs(i - (n - 1) / 2) / ((n - 1) / 2 || 1);
        const sw = Math.sin(t * 8 + i * 1.7 + w.id), h = (0.62 + 0.1 * sw) * rise * (1 - 0.55 * e * e) * (1 - c);
        if (h > 0.02) {
          // the body of the wave, deep blue (its top is what the camera sees), then a brighter band just behind the foam
          let m = r - 0.45, j = Bt.push(w.x + ca * m, h / 2, w.z + sa * m, ry, chord(m, 0.85), h, 0.85);
          const g = 1 + 0.08 * sw;
          Bt.color(j, 0.07 * g, 0.3 * g, 0.74 * g);
          m = r - 0.02;
          j = Bt.push(w.x + ca * m, h * 0.53, w.z + sa * m, ry, chord(m, 0.2), h * 1.06, 0.2);
          Bt.color(j, 0.3, 0.66, 1.0);
        }
        // the white foam along its front
        const fm = r + 0.1 + 0.35 * c, fd = 0.16 + 0.8 * c, fh = Math.max(0.06, h * 1.1) + 0.03;
        const j = Bt.push(w.x + ca * fm, fh / 2, w.z + sa * fm, ry, chord(fm, fd), fh * (1 - 0.6 * c), fd);
        const fb = 1.4 * (1 - 0.6 * c);
        Bt.color(j, fb, fb, fb);
      }
      // spray off the crest now and then
      if (!w.crashT && Math.random() < 0.35) {
        const a = (w.full ? 0 : w.ang - w.half) + Math.random() * span;
        this.particles.burst(w.x + Math.cos(a) * r, 0.7, w.z + Math.sin(a) * r, 0xe6f7ff, 1, 2.5, 0.07, 0.3, 1);
      }
    }
    Bt.end();
  }

  // Prism Beam: a sweep begins, aimed at the angle a (as a beam's: x = sin, z = cos), one way and the next time back
  castPrism(a, s, reach) {
    const full = s.n >= 7, n = s.n, cols = [];
    this.prismDir = -(this.prismDir || 1);
    for (let i = 0; i < n; i++) cols.push(full ? i : Math.round((i * 6) / Math.max(1, n - 1)));
    this.prismCast = {
      a, dir: this.prismDir, sweep: (s.sweep * Math.PI) / 180, spread: full ? (Math.PI * 2) / n : PR_SPREAD, n, full, t: 0, dur: s.dur, dmg: s.dmg,
      range: reach, cols, hit: cols.map(() => new Set()), bossHit: cols.map(() => false),
    };
    this.app.sfx.play('prism');
  }
  // the angle of ray i at time t of a sweep (a fan's middle eases from one side of the sweep to the other; the seven
  // rays all round turn evenly)
  prismAng(c, i, t) {
    const u = clamp(t / c.dur, 0, 1), k = c.full ? u : u * u * (3 - 2 * u);
    return c.a + c.dir * c.sweep * (k - 0.5) + (i - (c.n - 1) / 2) * c.spread;
  }
  // the rays: each cuts each foe it crosses once a sweep (all it swept over since the last frame, so a fast ray misses no one)
  updatePrism(dt) {
    const c = this.prismCast;
    if (!c) return;
    this.src = 'prism';
    const P = this.player, B = this.boss, t0 = Math.min(c.t, c.dur);
    c.t += dt;
    const t1 = Math.min(c.t, c.dur), near = this.query(P.x, P.z, c.range + 1.5).slice();
    for (let i = 0; i < c.n; i++) {
      const a0 = this.prismAng(c, i, t0), a1 = this.prismAng(c, i, t1), mid = (a0 + a1) / 2, half = Math.abs(a1 - a0) / 2;
      const set = c.hit[i];
      const swept = (x, z, r) => {
        const dx = x - P.x, dz = z - P.z, d = Math.hypot(dx, dz);
        if (d > c.range + r || d < 0.2) return false;
        const fa = Math.atan2(dx, dz);
        return Math.abs(Math.atan2(Math.sin(fa - mid), Math.cos(fa - mid))) <= half + (r + PR_W * 2) / Math.max(d, 0.5);
      };
      for (const e of near) {
        if (e.dead || e.under || set.has(e) || !swept(e.x, e.z, e.r)) continue;
        set.add(e);
        const dx = e.x - P.x, dz = e.z - P.z, d = Math.hypot(dx, dz) || 1;
        this.hit(e, c.dmg, (dx / d) * PR_PUSH, (dz / d) * PR_PUSH);
        this.particles.burst(e.x, 0.9, e.z, PR_HEX[c.cols[i]], 2, 3, 0.08, 0.3, 1);
      }
      if (B && B.active && !B.dead && !c.bossHit[i] && !(c.full && c.bossN >= PR_BOSS_RAYS) && swept(B.x, B.z, B.r)) {
        c.bossHit[i] = true;
        c.bossN = (c.bossN || 0) + 1;
        this.hitBoss(c.dmg);
      }
    }
    if (c.t >= c.dur + PR_FADE) this.prismCast = null;
    this.src = null;
  }

  drawPrism() {
    const P = this.player, Bp = this.prismB, Br = this.rayB, Bg = this.rayGlowB, c = this.prismCast, t = this.clock;
    Bp.begin();
    Br.begin();
    Bg.begin();
    if (this.weapons.prism && !P.dead && !this.silent) {
      // the crystal turning over the hero (fast while it sweeps), a white heart in a soft violet glow
      const py = PR_Y + Math.sin(t * 2.2) * 0.12, sp = c ? 9 : 1.6, k = c ? 1.7 : 1.25;
      let j = Bp.push(P.x, py, P.z, t * sp, 1, 1.35, 1);
      Bp.color(j, 0.92 * k, 0.9 * k, k);
      j = Bg.push(P.x, py, P.z, -t * sp * 0.7, 0.75, 0.75, 0.75, 0.6, 0.4);
      Bg.color(j, 0.5, 0.45, 0.8);
      if (c) {
        // (the rays open quickly, and close as the sweep ends)
        const tt = Math.min(c.t, c.dur), w = Math.min(1, c.t / PR_GROW) * (c.t > c.dur ? Math.max(0, 1 - (c.t - c.dur) / PR_FADE) : 1);
        const L = c.range, drop = py - PR_END_Y, len = Math.hypot(L, drop), rx = Math.atan2(drop, L), my = (py + PR_END_Y) / 2;
        for (let i = 0; i < c.n; i++) {
          const a = this.prismAng(c, i, tt), dx = Math.sin(a), dz = Math.cos(a), col = PR_COLS[c.cols[i]];
          const mx = P.x + (dx * L) / 2, mz = P.z + (dz * L) / 2;
          // each ray slopes from the crystal down to the ground at its far end: a bright core, a glow round it
          j = Br.push(mx, my, mz, a, PR_W * w, PR_W * w, len, rx);
          Br.color(j, 0.35 + col[0] * 1.2, 0.35 + col[1] * 1.2, 0.35 + col[2] * 1.2);
          j = Bg.push(mx, my, mz, a, PR_GLOW_W * w, PR_GLOW_W * 0.5 * w, len, rx);
          Bg.color(j, col[0] * 0.9, col[1] * 0.9, col[2] * 0.9);
          // (a spark where it meets the ground)
          if (w > 0.5 && Math.random() < 0.3) this.particles.burst(P.x + dx * L, PR_END_Y, P.z + dz * L, PR_HEX[c.cols[i]], 1, 2.5, 0.07, 0.25, 1);
        }
      }
    }
    Bp.end();
    Br.end();
    Bg.end();
  }

  // Comet Tail: a foe catches fire (hurt at once, then each CT_TICK seconds), or burns on longer if it already burns
  cometIgnite(e, dps, burn) {
    if (!(e.cbT > 0)) {
      this.cometBurn.push(e);
      e.cbK = 0;
      this.app.sfx.play('comet');
    }
    e.cbT = Math.max(e.cbT || 0, burn);
    e.cbD = Math.max(e.cbD || 0, dps);
  }
  cometIgniteBoss(dps, burn) {
    const c = this.cometBoss || (this.cometBoss = { t: 0, k: 0, d: 0 });
    c.t = Math.max(c.t, burn);
    c.d = Math.max(c.d, dps);
  }
  // (every fire out: the weapon is gone, or the hero)
  cometStop() {
    for (const e of this.cometBurn) e.cbT = e.cbD = 0;
    this.cometBurn.length = 0;
    this.cometBoss = null;
  }
  // how far a piece of the tail has flared up, or burned down (0 to 1)
  cometK(p) {
    return Math.min(1, p.t / 0.12) * Math.min(1, (p.life - p.t) / (p.life * 0.35));
  }
  // the Red Giant: a flare bursts from the tail, hurting every foe near at once and setting it on fire (a boss: fire only)
  cometFlare(x, z, s) {
    const R = CT_FLARE_R * this.stats.area, B = this.boss, src = this.src;
    this.src = 'comet';
    for (const e of this.query(x, z, R + 1).slice()) {
      if (e.dead || e.under || dist2(e.x, e.z, x, z) > (R + e.r) ** 2) continue;
      this.cometIgnite(e, s.dps, s.burn);
      const dx = e.x - x, dz = e.z - z, d = Math.hypot(dx, dz) || 1;
      this.hit(e, s.fdmg, (dx / d) * 3, (dz / d) * 3);
    }
    // (a boss only catches fire: it is too big for the blast to hurt)
    if (B && B.active && !B.dead && dist2(B.x, B.z, x, z) < (R + B.r) ** 2) this.cometIgniteBoss(s.dps, s.burn);
    this.rings.spawn(x, z, R, 0xff8a3a, 0.4);
    this.particles.burst(x, 0.6, z, 0xffb050, 14, 7, 0.14, 0.45, 4);
    this.app.sfx.play('cflare');
    this.src = src;
  }
  // the tail burns down; each CT_SCAN seconds each piece sets alight the foes on it (and the boss); the burning burn
  updateComet(dt) {
    if (!this.cometTail.length && !this.cometBurn.length && !this.cometBoss) return;
    this.src = 'comet';
    const T = this.cometTail, B = this.boss, bossOn = B && B.active && !B.dead;
    for (const p of T) p.t += dt;
    while (T.length && T[0].t >= T[0].life) T.shift();
    this.cometScan = (this.cometScan || 0) - dt;
    if (this.cometScan <= 0) {
      this.cometScan = CT_SCAN;
      for (const p of T) {
        const r = p.r * this.cometK(p);
        if (r < 0.2) continue;
        // (catching fire hurts nothing yet, so the shared search can be walked as it is)
        for (const e of this.query(p.x, p.z, r + 1)) {
          if (e.dead || e.under || dist2(e.x, e.z, p.x, p.z) > (r + e.r) ** 2) continue;
          this.cometIgnite(e, p.dps, p.burn);
        }
        if (bossOn && dist2(B.x, B.z, p.x, p.z) < (r + B.r) ** 2) this.cometIgniteBoss(p.dps, p.burn);
      }
    }
    let gone = false;
    for (const e of this.cometBurn) {
      if (e.dead || !(e.cbT > 0)) {
        gone = true;
        continue;
      }
      e.cbT -= dt;
      e.cbK -= dt;
      if (e.cbK <= 0) {
        e.cbK += CT_TICK;
        this.hit(e, e.cbD * CT_TICK, 0, 0);
        if (Math.random() < 0.5) this.particles.burst(e.x, 1.1, e.z, 0xff7a30, 1, 1.2, 0.09, 0.4, 2.5);
      }
      if (e.cbT <= 0) {
        e.cbD = 0;
        gone = true;
      }
    }
    if (gone) this.cometBurn = this.cometBurn.filter((e) => !e.dead && e.cbT > 0);
    const c = this.cometBoss;
    if (c) {
      if (!bossOn) this.cometBoss = null;
      else {
        c.t -= dt;
        c.k -= dt;
        if (c.k <= 0) {
          c.k += CT_TICK;
          this.hitBoss(c.d * CT_TICK);
        }
        if (c.t <= 0) this.cometBoss = null;
      }
    }
    this.src = null;
  }

  // the tail: tongues of flame on the ground, orange where they are young and deep red as they burn down, a glow under
  // each and embers rising; and a flame licking up round each foe on fire (the tint alone is lost on a green body)
  drawComet() {
    const Bf = this.tailB, Bg = this.tailGlowB, t = this.clock;
    Bf.begin();
    Bg.begin();
    for (const p of this.cometTail) {
      const k = this.cometK(p), u = p.t / p.life;
      if (k <= 0.02) continue;
      const fl = 1 + Math.sin(t * 17 + p.ph) * 0.25 + Math.sin(t * 29 + p.ph * 2) * 0.12, r = p.r * k;
      let j = Bf.push(p.x + p.ox * r, 0, p.z + p.oz * r, p.ph + t * 2, r * 0.32 * p.sz, r * (1.0 - u * 0.45) * fl * p.sz, r * 0.32 * p.sz, Math.sin(t * 6 + p.ph) * 0.25);
      if (j >= 0) Bf.color(j, (1.05 - 0.45 * u) * k, (0.42 - 0.32 * u) * k, (0.08 - 0.06 * u) * k);
      j = Bg.push(p.x, 0.06, p.z, 0, r * 0.95, 1, r * 0.95);
      if (j >= 0) Bg.color(j, 0.24 * k, 0.065 * k * (1 - u * 0.6), 0.015 * k);
      if (Math.random() < 0.03) this.particles.burst(p.x + rand(-r, r) * 0.5, 0.3, p.z + rand(-r, r) * 0.5, 0xff9a40, 1, 0.8, 0.08, 0.6, 3);
    }
    for (const e of this.cometBurn) {
      if (e.dead || !(e.cbT > 0)) continue;
      const fl = 1 + Math.sin(t * 19 + e.phase) * 0.25, r = e.r || 0.5;
      const j = Bf.push(e.x, 0.1, e.z, t * 3 + e.phase, r * 1.0, r * 2.6 * fl, r * 1.0);
      if (j >= 0) Bf.color(j, 1.3, 0.5, 0.1);
    }
    Bf.end();
    Bg.end();
  }

  // Star Flail: the stars swing on their chains (two half steps a frame: the rope holds at any frame rate), and strike
  updateFlails(dt) {
    const P = this.player, W = this.weapons.flail;
    const hvx = this.flailPx === undefined ? 0 : (P.x - this.flailPx) / Math.max(dt, 1e-3), hvz = this.flailPz === undefined ? 0 : (P.z - this.flailPz) / Math.max(dt, 1e-3);
    const jumped = this.flailPx !== undefined && dist2(P.x, P.z, this.flailPx, this.flailPz) > FL_SNAP * FL_SNAP;
    this.flailPx = P.x;
    this.flailPz = P.z;
    // (which way the hero is turning, smoothed: the star is swung the other way, so a hero running round in circles still
    // sweeps it all round them, and every sharp turn whips it back)
    const hs = Math.hypot(hvx, hvz);
    if (hs > 1 && !jumped) {
      if (this.flailHx !== undefined) {
        const turn = (this.flailHx * hvz - this.flailHz * hvx) / (hs * (Math.hypot(this.flailHx, this.flailHz) || 1));
        this.flailTurn = (this.flailTurn || 0) + (clamp(turn, -1, 1) / Math.max(dt, 1e-3) - (this.flailTurn || 0)) * Math.min(1, dt * 3);
      }
      this.flailHx = hvx;
      this.flailHz = hvz;
    }
    if ((this.flailTurn || 0) > FL_TURN) this.flailDir = -1;
    else if ((this.flailTurn || 0) < -FL_TURN) this.flailDir = 1;
    const dir = this.flailDir || 1;
    if (!W || !this.flails.length) return;
    const s = WEAPONS.flail.stats(W), L = s.len * this.stats.area, hr = s.hr * this.stats.area, B = this.boss, vt0 = s.spin * L;
    this.src = 'flail';
    let struck = 0;
    for (const f of this.flails) {
      // (the hero sent across the field: the star comes with them, hanging where it was)
      if (jumped) {
        const a = Math.atan2(f.z - (P.z - hvz * dt), f.x - (P.x - hvx * dt));
        f.x = P.x + Math.cos(a) * L;
        f.z = P.z + Math.sin(a) * L;
        f.vx = -Math.sin(a) * vt0;
        f.vz = Math.cos(a) * vt0;
      }
      const h = dt / 2, ux = jumped ? 0 : hvx, uz = jumped ? 0 : hvz;
      for (let k = 0; k < 2; k++) {
        let rx = f.x - P.x, rz = f.z - P.z, d = Math.hypot(rx, rz) || 0.01;
        // the hero's swing: round and round, at spin at the least
        const tx = (-rz / d) * dir, tz = (rx / d) * dir, vt = (f.vx - ux) * tx + (f.vz - uz) * tz;
        if (vt < vt0) {
          f.vx += tx * FL_DRIVE * h;
          f.vz += tz * FL_DRIVE * h;
        }
        // (it slows against the hero's own pace, so a running hero carries the swing along)
        const drag = Math.min(1, FL_DRAG * h);
        f.vx -= (f.vx - ux) * drag;
        f.vz -= (f.vz - uz) * drag;
        f.x += f.vx * h;
        f.z += f.vz * h;
        // the chain: held at its length (pulling only), and the star keeps no speed away from the hero beyond theirs
        rx = f.x - P.x;
        rz = f.z - P.z;
        d = Math.hypot(rx, rz) || 0.01;
        if (d > L) {
          const nx = rx / d, nz = rz / d;
          f.x = P.x + nx * L;
          f.z = P.z + nz * L;
          const vr = (f.vx - ux) * nx + (f.vz - uz) * nz;
          if (vr > 0) {
            f.vx -= nx * vr;
            f.vz -= nz * vr;
          }
        }
      }
      // (two stars keep apart: the second is pushed round, away from the first, until they swing opposite)
      for (const g of this.flails) {
        if (g === f) continue;
        const gx = f.x - g.x, gz = f.z - g.z, gd = Math.hypot(gx, gz) || 0.01;
        if (gd < L * 1.6) {
          const rx = f.x - P.x, rz = f.z - P.z, rd = Math.hypot(rx, rz) || 0.01, tx = -rz / rd, tz = rx / rd, side = gx * tx + gz * tz >= 0 ? 1 : -1;
          f.vx += tx * side * FL_APART * dt;
          f.vz += tz * side * FL_APART * dt;
        }
      }
      // strikes: the faster the star flies, the harder (a whip sounds; Venus Ascendant's hard blow sends out a shockwave)
      const sp = Math.hypot(f.vx, f.vz), kk = clamp(sp / FL_VREF, FL_MIN, FL_MAX), ux2 = f.vx / (sp || 1), uz2 = f.vz / (sp || 1);
      const whip = sp > FL_VREF * FL_WHIP;
      if (whip && !f.whip) this.app.sfx.play('whip');
      f.whip = whip;
      let hard = false;
      for (const e of this.query(f.x, f.z, hr + 1.2).slice()) {
        if (e.dead || e.under || (e.flailT || 0) > this.clock || dist2(e.x, e.z, f.x, f.z) > (hr + e.r) ** 2) continue;
        e.flailT = this.clock + FL_AGAIN;
        const ox = e.x - f.x, oz = e.z - f.z, ol = Math.hypot(ox, oz) || 1;
        this.hit(e, s.dmg * kk, (ux2 * 0.7 + (ox / ol) * 0.3) * FL_KNOCK * kk, (uz2 * 0.7 + (oz / ol) * 0.3) * FL_KNOCK * kk);
        struck++;
        if (kk >= FL_HARD) hard = true;
        this.particles.burst(e.x, 0.8, e.z, 0xffd27a, 3, 3, 0.1, 0.3, 1);
      }
      if (B && B.active && !B.dead && (B.flailT || 0) <= this.clock && dist2(B.x, B.z, f.x, f.z) < (hr + B.r) ** 2) {
        B.flailT = this.clock + FL_BOSS_GAP;
        this.hitBoss(s.dmg * kk * FL_BOSS_K);
        struck++;
        if (kk >= FL_HARD) hard = true;
      }
      if (s.shock && hard && f.shockT <= this.clock) {
        f.shockT = this.clock + FL_SHOCK_GAP;
        const R = FL_SHOCK * this.stats.area;
        for (const e of this.query(f.x, f.z, R + 0.6).slice()) {
          if (e.dead || e.under || dist2(e.x, e.z, f.x, f.z) > (R + e.r) ** 2) continue;
          const ox = e.x - f.x, oz = e.z - f.z, ol = Math.hypot(ox, oz) || 1;
          this.hit(e, s.shock, (ox / ol) * 5, (oz / ol) * 5);
        }
        if (B && B.active && !B.dead && dist2(B.x, B.z, f.x, f.z) < (R + B.r) ** 2) this.hitBoss(s.shock * FL_BOSS_K);
        this.rings.spawn(f.x, f.z, R, 0xffb040, 0.35);
        this.particles.burst(f.x, 0.6, f.z, 0xffa040, 12, 5, 0.12, 0.45, 2);
        this.app.sfx.play('flailshock');
      }
      if (sp > FL_VREF && Math.random() < 0.6) this.particles.burst(f.x, 0.7, f.z, s.shock ? 0xff8a30 : 0xffd27a, 1, 0.6, 0.1, 0.35, 0.5);
    }
    if (struck) this.app.sfx.play('flailhit');
    this.src = null;
  }
  // the stars: each a golden star of three crossed spikes tumbling as it flies, a chain of links from the hero's hand
  // sagging a little, and a warm glow on the ground under it (Venus Ascendant: bigger, red-gold and burning)
  drawFlails() {
    const Bf = this.flailB, Bl = this.flailLinkB, Bg = this.flailGlowB, W = this.weapons.flail, P = this.player;
    Bf.begin();
    Bl.begin();
    Bg.begin();
    if (W && this.flails.length && !P.dead && !this.silent) {
      const s = WEAPONS.flail.stats(W), hr = s.hr * this.stats.area, hot = !!s.shock;
      for (let i = 0; i < this.flails.length; i++) {
        const f = this.flails[i], sp = Math.hypot(f.vx, f.vz), turn = this.clock * (3 + sp * 0.4) + i, y = 0.75;
        let j = 0;
        for (let k = 0; k < 3; k++) {
          const w = hr * 0.3, l = hr * 1.25;
          j = Bf.push(f.x, y, f.z, turn + k * 1.05, k === 0 ? l : w, k === 1 ? l : w, k === 2 ? l : w, turn * 0.7 + k, 0.4 * k);
          if (j >= 0) Bf.color(j, hot ? 1.25 : 1.15, hot ? 0.42 : 0.72, hot ? 0.08 : 0.12);
        }
        j = Bg.push(f.x, 0.06, f.z, 0, hr * 1.05);
        if (j >= 0) Bg.color(j, hot ? 0.16 : 0.12, hot ? 0.05 : 0.08, 0.01);
        for (let k = 1; k <= FL_LINKS; k++) {
          const t = k / (FL_LINKS + 1), sag = Math.sin(t * Math.PI) * 0.25;
          j = Bl.push(P.x + (f.x - P.x) * t, 1 + (y - 1) * t - sag, P.z + (f.z - P.z) * t, t * 3 + i);
          if (j >= 0) Bl.color(j, 0.62, 0.48, 0.22);
        }
      }
    }
    Bf.end();
    Bl.end();
    Bg.end();
  }
  // Shard Burst: k splinters cast evenly round (x, z) (as many as there is room for in the air), each flying out rng;
  // skip: the foe (or the boss) the burst came from, which its own splinters pass by
  shardBurst(x, z, gen, big, s, skip) {
    let k = big && s.big ? SB_BIG : s.k;
    k = Math.min(k, SB_MAX - this.shards.length);
    if (k <= 0) return;
    const a0 = Math.random() * TAU, dmg = s.dmg * SB_FALL ** Math.max(0, gen - 1), rng = s.rng * this.stats.area;
    for (let i = 0; i < k; i++) {
      const a = a0 + (i / k) * TAU;
      this.shards.push({ x, z, vx: Math.cos(a) * SB_SPD, vz: Math.sin(a) * SB_SPD, d: 0, range: rng, dmg, gen, seed: false, pierce: s.pierce || 0, skip });
    }
    this.particles.burst(x, 0.8, z, 0xb59bff, 4, 3, 0.08, 0.3, 1);
    this.app.sfx.play('shardburst');
  }
  // the shards fly; each hits the first foe it meets (World Breaker's go through one); a seed bursts where it strikes; the
  // kills waiting burst while there is room in the air
  updateShards(dt) {
    const W = this.weapons.sburst;
    if (!W) return;
    const s = WEAPONS.sburst.stats(W), B = this.boss, bossOn = B && B.active && !B.dead;
    this.src = 'sburst';
    while (this.sbQueue.length && this.shards.length < SB_MAX) {
      const q = this.sbQueue.shift();
      this.shardBurst(q.x, q.z, Math.max(1, q.gen), q.big, s, null);
    }
    for (const sh of this.shards) {
      const step = SB_SPD * dt, n = Math.max(1, Math.ceil(step / 0.45));
      for (let k = 0; k < n && !sh.done; k++) {
        sh.x += (sh.vx * dt) / n;
        sh.z += (sh.vz * dt) / n;
        let hit = null;
        for (const e of this.query(sh.x, sh.z, 1.6)) {
          if (e.dead || e.under || e === sh.skip || dist2(e.x, e.z, sh.x, sh.z) > (e.r + SB_HIT) ** 2) continue;
          hit = e;
          break;
        }
        if (hit) {
          this.sbGen = sh.gen;
          sh.skip = hit;
          this.hit(hit, sh.dmg, (sh.vx / SB_SPD) * 3, (sh.vz / SB_SPD) * 3);
          if (sh.seed) this.shardBurst(hit.x, hit.z, 1, false, s, hit);
          if (sh.pierce > 0) sh.pierce--;
          else sh.done = true;
        } else if (bossOn && sh.skip !== B && dist2(B.x, B.z, sh.x, sh.z) < (B.r + SB_HIT) ** 2) {
          this.sbGen = sh.gen;
          sh.skip = B;
          this.hitBoss(sh.dmg * SB_BOSS_K * (sh.seed ? 1 : SB_SPLIT_K));
          if (sh.seed) this.shardBurst(sh.x, sh.z, 1, false, s, B);
          if (sh.pierce > 0) sh.pierce--;
          else sh.done = true;
        }
      }
      sh.d += step;
      if (sh.d >= sh.range) sh.done = true;
    }
    this.sbGen = 0;
    this.src = null;
    if (this.shards.some((sh) => sh.done)) this.shards = this.shards.filter((sh) => !sh.done);
  }
  // the shards: long splinters of pale violet crystal along their way, a fainter one trailing (a seed bigger and brighter)
  drawShards() {
    const Bs = this.shardB;
    Bs.begin();
    if (this.weapons.sburst && this.shards.length && !this.player.dead && !this.silent) {
      for (const sh of this.shards) {
        const ry = Math.atan2(sh.vx, sh.vz), w = sh.seed ? 0.15 : 0.09, l = sh.seed ? 0.6 : 0.38, f = Math.max(0.4, 1 - sh.d / sh.range);
        let j = Bs.push(sh.x, 0.8, sh.z, ry, w, w, l);
        if (j >= 0) Bs.color(j, (sh.seed ? 1.4 : 0.95) * f, (sh.seed ? 1.2 : 0.74) * f, (sh.seed ? 1.7 : 1.45) * f);
        j = Bs.push(sh.x - sh.vx * 0.035, 0.8, sh.z - sh.vz * 0.035, ry, w * 0.6, w * 0.6, l * 1.3);
        if (j >= 0) Bs.color(j, 0.45 * f, 0.35 * f, 0.7 * f);
      }
    }
    Bs.end();
  }
  // Moon Shadow: the moons drift over the thickest crowds near the hero; each sting marks the foes in the shadow
  updateMoons(dt) {
    if (!this.moons.length) return;
    const W = this.weapons.lunar, P = this.player, B = this.boss;
    if (!W) return void (this.moons.length = 0);
    const s = WEAPONS.lunar.stats(W), r = s.r * this.stats.area;
    this.src = 'lunar';
    let stung = 0;
    for (const o of this.moons) {
      o.t += dt;
      o.aimT -= dt;
      if (o.aimT <= 0) {
        o.aimT = LS_AIM;
        const near = this.query(P.x, P.z, LS_LOOK).slice();
        let best = null, bc = -1;
        for (let k = 0; k < 8 && near.length; k++) {
          const e = near[Math.floor(Math.random() * near.length)];
          if (e.dead || e.under) continue;
          let c = this.query(e.x, e.z, r).length;
          for (const q of this.moons) if (q !== o && (dist2(q.tx, q.tz, e.x, e.z) < r * r * 3 || dist2(q.x, q.z, e.x, e.z) < r * r * 3)) c *= 0.15;
          if (c > bc) {
            bc = c;
            best = e;
          }
        }
        if (!best && B && B.active && !B.dead && dist2(B.x, B.z, P.x, P.z) < (LS_LOOK + 4) ** 2) best = B;
        o.tx = best ? best.x : P.x;
        o.tz = best ? best.z : P.z;
      }
      const dx = o.tx - o.x, dz = o.tz - o.z, dl = Math.hypot(dx, dz);
      if (dl > 0.05) {
        const step = Math.min(dl, LS_SPD * dt * Math.min(1, dl / 1.5 + 0.3));
        o.x += (dx / dl) * step;
        o.z += (dz / dl) * step;
      }
      // (two moons never lie on one another: they push apart)
      for (const q of this.moons) {
        if (q === o) continue;
        const px = o.x - q.x, pz = o.z - q.z, pd = Math.hypot(px, pz) || 0.01;
        if (pd < r * 1.6) {
          o.x += (px / pd) * LS_SPD * dt;
          o.z += (pz / pd) * LS_SPD * dt;
        }
      }
      const q = this.gateClamp(o.x, o.z, P, false);
      o.x = q.x;
      o.z = q.z;
      // the shadow: every foe in it stung and marked (the New Moon: slowed); the boss too
      o.tickT -= dt;
      if (o.tickT <= 0) {
        o.tickT = LS_TICK;
        for (const e of this.query(o.x, o.z, r + 0.6).slice()) {
          if (e.dead || e.under || dist2(e.x, e.z, o.x, o.z) > (r + e.r) ** 2) continue;
          e.lunarT = this.clock + LS_MARK;
          e.lunarV = s.vuln;
          if (s.slow && e.speed) {
            e.frozen = Math.max(e.frozen || 0, LS_MARK);
            e.slow = Math.max(e.slow || 0, LS_SLOW);
          }
          this.hit(e, s.dmg, 0, 0);
          stung++;
        }
        if (B && B.active && !B.dead && dist2(B.x, B.z, o.x, o.z) < (r + B.r) ** 2) {
          B.lunarT = this.clock + LS_MARK;
          B.lunarV = s.vuln;
          this.hitBoss(s.dmg * LS_BOSS_K);
          stung++;
        }
      }
    }
    if (stung) this.app.sfx.play('lunar');
    this.src = null;
  }
  // the moons: each a pale, mottled moon floating over its shadow, with a soft halo; the shadow a dark round on the
  // ground with a cold pale rim, motes of moonlight rising slowly in it (the New Moon: dark moons, a blue-black shadow)
  drawMoons() {
    const Bm = this.lunarMoonB, Bs = this.lunarDiscB, Br = this.lunarRimB, Bd = this.lunarDotB, W = this.weapons.lunar;
    Bm.begin();
    Bs.begin();
    Br.begin();
    Bd.begin();
    if (W && this.moons.length && !this.player.dead && !this.silent) {
      const s = WEAPONS.lunar.stats(W), r = s.r * this.stats.area, nm = !!s.slow;
      for (let i = 0; i < this.moons.length; i++) {
        const o = this.moons[i], g = Math.min(1, o.t * 2), R = r * g, y = LS_Y + Math.sin(this.clock * 1.2 + i * 2) * 0.15;
        let j = Bm.push(o.x, y, o.z, this.clock * 0.2 + i, 0.42, 0.42, 0.42, 0.3, 0);
        if (j >= 0) Bm.color(j, nm ? 0.32 : 1.15, nm ? 0.3 : 1.15, nm ? 0.42 : 1.25);
        j = Br.push(o.x, y - 0.05, o.z, 0, 0.75, 0.75, 0.75, 1.15, 0);
        if (j >= 0) Br.color(j, nm ? 0.3 : 0.35, nm ? 0.28 : 0.38, nm ? 0.55 : 0.5);
        j = Bs.push(o.x, 0.04, o.z, 0, R);
        if (j >= 0) Bs.color(j, nm ? 0.02 : 0.04, nm ? 0.01 : 0.04, nm ? 0.08 : 0.1);
        j = Br.push(o.x, 0.06, o.z, 0, R * 1.02);
        if (j >= 0) Br.color(j, nm ? 0.25 : 0.32, nm ? 0.3 : 0.36, nm ? 0.6 : 0.55);
        for (let k = 0; k < LS_DOTS; k++) {
          const f = (k * 0.618 + o.t * 0.25) % 1, a = k * 2.4 + i, rr = R * Math.sqrt((k * 0.37) % 1) * 0.92;
          j = Bd.push(o.x + Math.cos(a) * rr, 0.1 + f * 1.6, o.z + Math.sin(a) * rr, a);
          if (j >= 0) Bd.color(j, 0.55 * (1 - f), 0.6 * (1 - f), 0.85 * (1 - f));
        }
      }
    }
    Bm.end();
    Bs.end();
    Br.end();
    Bd.end();
  }
  // Dust Devil: the thickest crowd within DD_LOOK of (x, z), away from the other devils (a few foes sampled; the boss
  // when it is near and no crowd is)
  devilTarget(x, z, self) {
    const near = this.query(x, z, DD_LOOK).slice(), B = this.boss;
    let best = null, bc = -1;
    for (let k = 0; k < 8 && near.length; k++) {
      const e = near[Math.floor(Math.random() * near.length)];
      if (e.dead || e.under) continue;
      let c = this.query(e.x, e.z, 2.5).length;
      for (const o of this.devils) if (o !== self && dist2(o.x, o.z, e.x, e.z) < 9) c *= 0.3;
      if (c > bc) {
        bc = c;
        best = e;
      }
    }
    if (!best && B && B.active && !B.dead && dist2(B.x, B.z, x, z) < (DD_LOOK + 3) ** 2) best = B;
    return best ? { x: best.x, z: best.z } : null;
  }
  // a devil's place kept inside the arena, out of the rocks, near the hero and away from the rescue pods
  devilKeep(x, z, P) {
    const dx = x - P.x, dz = z - P.z, d = Math.hypot(dx, dz);
    if (d > DD_LEASH) {
      x = P.x + (dx / d) * DD_LEASH;
      z = P.z + (dz / d) * DD_LEASH;
    }
    for (const p of (this.twists && this.twists.pods) || []) {
      const px = x - p.x, pz = z - p.z, pd = Math.hypot(px, pz) || 1;
      if (pd < DD_POD) {
        x = p.x + (px / pd) * DD_POD;
        z = p.z + (pz / pd) * DD_POD;
      }
    }
    return this.gateClamp(x, z, P, false);
  }
  // a foe the devil may pick up (it stings the rest, but leaves them where they stand: rooted foes, a pod's guards,
  // a runner, the Lab's dummies)
  devilCan(e) {
    return !(e.dead || e.under || e.fixed || !e.speed || e.guardOf || e.runner || e.devil || (e.devilT || 0) > this.clock);
  }
  // a foe flung out of the devil: outward and along its whirl, hurt as it goes (the Great Dust Storm: and where it lands)
  devilFling(d, h, s, hurt) {
    const e = h.e;
    e.devil = null;
    e.lift = 0;
    e.devilT = this.clock + DD_AGAIN;
    if (e.dead) return;
    const ox = e.x - d.x, oz = e.z - d.z, ol = Math.hypot(ox, oz) || 1, ux = ox / ol, uz = oz / ol;
    const fx = ux * 0.7 - uz * 0.7, fz = uz * 0.7 + ux * 0.7;
    if (!hurt) return;
    this.hit(e, s.dmg * DD_FLING_K, fx * DD_FLING, fz * DD_FLING);
    if (s.storm) {
      const lx = e.x + fx * 2.2, lz = e.z + fz * 2.2;
      for (const o of this.query(lx, lz, DD_LAND + 0.6).slice()) {
        if (o === e || o.dead || o.under || dist2(o.x, o.z, lx, lz) > (DD_LAND + o.r) ** 2) continue;
        this.hit(o, s.dmg, fx * 3, fz * 3);
      }
      this.particles.burst(lx, 0.4, lz, 0xd8743e, 6, 3, 0.12, 0.4, 1);
    }
    this.app.sfx.play('fling');
  }
  // every devil gone at once (the weapon gone, the hero down): the foes it held set down where they are
  devilsEnd() {
    for (const d of this.devils) for (const h of d.held) this.devilFling(d, h, null, false);
    this.devils.length = 0;
  }
  // the devils wander through the crowd: stinging all in them, whirling the foes they hold, flinging them out
  updateDevils(dt) {
    if (!this.devils.length) return;
    const W = this.weapons.devil, P = this.player, B = this.boss;
    if (!W) return this.devilsEnd();
    const s = WEAPONS.devil.stats(W), r = s.r * this.stats.area;
    this.src = 'devil';
    for (const d of this.devils) {
      d.t += dt;
      d.spin += DD_SPIN * dt;
      // heads for the thickest crowd near it, or near the hero; back to the hero when it strays
      d.aimT -= dt;
      if (d.aimT <= 0) {
        d.aimT = 0.7;
        const t = this.devilTarget(d.x, d.z, d) || this.devilTarget(P.x, P.z, d);
        if (t) {
          d.tx = t.x;
          d.tz = t.z;
        } else {
          d.tx = P.x;
          d.tz = P.z;
        }
      }
      const dx = d.tx - d.x, dz = d.tz - d.z, dl = Math.hypot(dx, dz);
      if (dl > 0.2) {
        const step = Math.min(dl, s.spd * dt);
        d.x += (dx / dl) * step + Math.sin(d.t * 1.7 + d.spin * 0.1) * 0.6 * dt;
        d.z += (dz / dl) * step + Math.cos(d.t * 1.3) * 0.6 * dt;
      }
      const q = this.devilKeep(d.x, d.z, P);
      d.x = q.x;
      d.z = q.z;
      // catches the foes it may lift
      if (d.t < d.life) {
        for (const e of this.query(d.x, d.z, r + 0.6)) {
          if (d.held.length >= s.cap) break;
          if (!this.devilCan(e) || dist2(e.x, e.z, d.x, d.z) > (r + e.r) ** 2) continue;
          e.devil = d;
          d.held.push({ e, a: Math.atan2(e.z - d.z, e.x - d.x), rr: Math.hypot(e.x - d.x, e.z - d.z), t: 0 });
        }
      }
      // the foes it holds ride round it, lifted, and are flung out in time
      for (let i = d.held.length - 1; i >= 0; i--) {
        const h = d.held[i], e = h.e;
        if (e.dead || e.devil !== d) {
          d.held.splice(i, 1);
          if (e.devil === d) e.devil = null;
          e.lift = 0;
          continue;
        }
        h.t += dt;
        h.a += DD_SPIN * dt;
        h.rr += (r * 0.55 - h.rr) * Math.min(1, dt * 4);
        e.x = d.x + Math.cos(h.a) * h.rr;
        e.z = d.z + Math.sin(h.a) * h.rr;
        e.kx = e.kz = 0;
        e.yaw += DD_SPIN * 1.5 * dt;
        e.lift = Math.min(1.2, h.t * 2) * (0.8 + 0.2 * Math.sin(h.a * 2));
        if (h.t >= DD_HOLD || d.t >= d.life) {
          d.held.splice(i, 1);
          this.devilFling(d, h, s, true);
        }
      }
      // stings every foe in it, and the boss
      d.tickT -= dt;
      if (d.tickT <= 0 && d.t < d.life) {
        d.tickT = DD_TICK;
        for (const e of this.query(d.x, d.z, r + 0.6).slice()) {
          if (e.dead || e.under || dist2(e.x, e.z, d.x, d.z) > (r + e.r) ** 2) continue;
          this.hit(e, s.dmg, 0, 0);
        }
        if (B && B.active && !B.dead && dist2(B.x, B.z, d.x, d.z) < (r + B.r) ** 2) this.hitBoss(s.dmg * DD_BOSS_K);
      }
      if (Math.random() < 0.35) this.particles.burst(d.x + rand(-r, r) * 0.6, 0.2, d.z + rand(-r, r) * 0.6, s.storm ? 0xc8602e : 0xc99a6a, 1, 1.2, 0.1, 0.6, 1.5);
      if (d.t >= d.life + 0.4) d.done = true;
    }
    this.src = null;
    if (this.devils.some((d) => d.done)) this.devils = this.devils.filter((d) => !d.done);
  }
  // the devils: a leaning funnel of turning rings, dust whirling up it, and a dark patch on the ground below (the Great
  // Dust Storm's red); a devil grows as it rises and shrinks away at its end
  drawDevils() {
    const Br = this.devilRingB, Bd = this.devilDustB, Bg = this.devilGlowB, W = this.weapons.devil;
    Br.begin();
    Bd.begin();
    Bg.begin();
    if (W && this.devils.length && !this.player.dead && !this.silent) {
      const s = WEAPONS.devil.stats(W), r = s.r * this.stats.area, red = !!s.storm;
      for (const d of this.devils) {
        const g = Math.min(1, d.t * 2.5) * Math.max(0, Math.min(1, (d.life + 0.4 - d.t) / 0.4)), R = r * g;
        if (R < 0.05) continue;
        for (let k = 0; k < DD_RINGS; k++) {
          const f = k / (DD_RINGS - 1), y = 0.15 + f * 2.6 * g, rr = R * (0.2 + 0.62 * f * f);
          const lx = Math.sin(this.clock * 2.3 + k * 0.6 + d.spin * 0.05) * 0.35 * f, lz = Math.cos(this.clock * 1.9 + k * 0.5) * 0.35 * f;
          const j = Br.push(d.x + lx, y, d.z + lz, d.spin * (1 + f), rr, rr * 0.6, rr, Math.sin(this.clock * 3 + k) * 0.12, 0);
          if (j >= 0) Br.color(j, red ? 0.95 : 0.85, red ? 0.4 : 0.58, red ? 0.26 : 0.38);
        }
        for (let k = 0; k < DD_DUST; k++) {
          const f = ((k * 0.618 + d.t * 0.45) % 1), a = d.spin * 1.4 + k * 2.4, rr = R * (0.22 + 0.65 * f * f) + 0.15, y = 0.1 + f * 2.7 * g;
          const j = Bd.push(d.x + Math.cos(a) * rr, y, d.z + Math.sin(a) * rr, a, 1, 1, 1);
          if (j >= 0) Bd.color(j, red ? 0.85 : 0.8, red ? 0.4 : 0.6, red ? 0.25 : 0.42);
        }
        const j = Bg.push(d.x, 0.05, d.z, 0, R * 1.05);
        if (j >= 0) Bg.color(j, red ? 0.3 : 0.22, red ? 0.1 : 0.14, 0.05);
      }
    }
    Br.end();
    Bd.end();
    Bg.end();
  }
  // Rogue Planet: where planet i is in its orbit (half an orbit apart; Kepler's own swing: fast near the hero, slow far
  // out), and the place at eccentric anomaly E along the orbit (E = π is the far end, along the axis)
  roguePos(s, i) {
    const M = (this.rogueM + i * Math.PI) % TAU;
    let E = M + RG_ECC * Math.sin(M);
    for (let k = 0; k < 4; k++) E -= (E - RG_ECC * Math.sin(E) - M) / (1 - RG_ECC * Math.cos(E));
    E = ((E % TAU) + TAU) % TAU;
    const q = this.rogueAt(s, E);
    q.E = E;
    return q;
  }
  // the far end's direction that lays the orbit's path through a spot (dx, dz) from the hero: straight at it when it is
  // beyond the far end; else turned by its true anomaly, whichever way turns least
  rogueAim(s, dx, dz) {
    const a = s.a * this.stats.area, d = Math.hypot(dx, dz), ang = Math.atan2(dx, dz);
    if (d >= a * (1 + RG_ECC)) return ang;
    const nu = Math.acos(clamp((a * (1 - RG_ECC * RG_ECC) / Math.max(d, 0.1) - 1) / RG_ECC, -1, 1));
    const t1 = ang - Math.PI + nu, t2 = ang - Math.PI - nu, turn = (t) => Math.abs(((((t - this.rogueAx) % TAU) + TAU + Math.PI) % TAU) - Math.PI);
    return turn(t1) < turn(t2) ? t1 : t2;
  }
  rogueAt(s, E) {
    const P = this.player, a = s.a * this.stats.area, b = a * Math.sqrt(1 - RG_ECC * RG_ECC), ux = Math.sin(this.rogueAx), uz = Math.cos(this.rogueAx);
    const X = a * (Math.cos(E) - RG_ECC), Y = b * Math.sin(E);
    return { x: P.x - X * ux + Y * uz, z: P.z - X * uz - Y * ux };
  }
  // The Destroyer: the planet slams the ground at the far end of its swing, throwing back all around it
  rogueSlam(x, z, s) {
    const R = RG_SLAM * this.stats.area, B = this.boss;
    for (const e of this.query(x, z, R + 0.6).slice()) {
      if (e.dead || e.under || dist2(e.x, e.z, x, z) > (R + e.r) ** 2) continue;
      const dx = e.x - x, dz = e.z - z, d = Math.hypot(dx, dz) || 1;
      this.hit(e, s.slam, (dx / d) * 5, (dz / d) * 5);
    }
    if (B && B.active && !B.dead && dist2(B.x, B.z, x, z) < (R + B.r) ** 2) this.hitBoss(s.slam * RG_BOSS_K);
    this.rings.spawn(x, z, R, 0xff6a30, 0.45);
    this.particles.burst(x, 0.5, z, 0xff7a3a, 18, 6, 0.14, 0.5, 2);
    this.app.sfx.play('rogueslam');
  }
  // the planets: faceted dark iron turning as they swing, a burning band round each, a glow on the ground below, and
  // faint dots along the orbit's path (The Destroyer's planets red-hot)
  drawRogue() {
    const Bp = this.rogueB, Bb = this.rogueBandB, Bg = this.rogueGlowB, Bd = this.rogueDotB, P = this.player, W = this.weapons.rogue;
    Bp.begin();
    Bb.begin();
    Bg.begin();
    Bd.begin();
    if (W && !P.dead && !this.silent) {
      const s = WEAPONS.rogue.stats(W), pr = s.pr * this.stats.area, hot = !!s.slam;
      for (let i = 0; i < s.n; i++) {
        const q = this.roguePos(s, i), y = pr + 0.1;
        let j = Bp.push(q.x, y, q.z, this.clock * 0.7 + i, pr, pr, pr, 0.4, 0.2);
        if (j >= 0) Bp.color(j, hot ? 0.62 : 0.4, hot ? 0.3 : 0.36, hot ? 0.22 : 0.42);
        j = Bb.push(q.x, y, q.z, this.clock * 2.2 + i * 1.3, pr, pr, pr, 0.45, 0.25);
        if (j >= 0) Bb.color(j, hot ? 2.2 : 1.6, hot ? 0.6 : 0.75, hot ? 0.15 : 0.3);
        j = Bg.push(q.x, 0.06, q.z, 0, pr * 1.6);
        if (j >= 0) Bg.color(j, hot ? 0.7 : 0.45, hot ? 0.22 : 0.2, hot ? 0.08 : 0.1);
      }
      for (let k = 0; k < RG_DOTS; k++) {
        const q = this.rogueAt(s, (k / RG_DOTS) * TAU), j = Bd.push(q.x, 0.15, q.z, k);
        if (j >= 0) Bd.color(j, hot ? 0.55 : 0.4, hot ? 0.2 : 0.22, hot ? 0.1 : 0.14);
      }
    }
    Bp.end();
    Bb.end();
    Bg.end();
    Bd.end();
  }

  // Star-Gate: n gates side by side across the thickest of a few crowds near the hero (a belt: three in a line, a
  // little bent), each tied to an exit spread the same way round one spot (gateExit)
  openGates(P, near, s) {
    let best = near[0], bc = -1;
    for (let k = 0; k < 8; k++) {
      const e = near[Math.floor(Math.random() * near.length)], c = this.query(e.x, e.z, 3).length;
      if (c > bc) {
        bc = c;
        best = e;
      }
    }
    const r = s.r * this.stats.area, life = s.life * this.stats.dur, X = this.gateExit(P, best, s);
    const dx = best.x - P.x, dz = best.z - P.z, d = Math.hypot(dx, dz) || 1, ux = dx / d, uz = dz / d;
    while (this.gates.length + s.n > GT_MAX) this.gates.shift();
    for (let i = 0; i < s.n; i++) {
      const o = (i - (s.n - 1) / 2) * r * 2.1, bend = s.belt ? Math.abs(o) * 0.15 : 0;
      const g = this.gateClamp(best.x - uz * o - ux * bend, best.z + ux * o - uz * bend, P, false);
      const x = this.gateClamp(X.x - uz * o * 0.7, X.z + ux * o * 0.7, P, !X.boss);
      this.gates.push({ x: g.x, z: g.z, ex: x.x, ez: x.z, r, t: 0, life, cap: s.cap, used: 0, next: 0.15, dmg: s.dmg, flash: 0, k: Math.random() * TAU });
    }
    this.app.sfx.play('gateopen');
  }
  // where a gate's foes come out: behind the boss when one is near; (Belt) else on the strongest foe near; else the
  // thickest crowd well away from the entry and the hero; else off to one side of the hero, away from the entry
  gateExit(P, src, s) {
    const B = this.boss;
    if (B && B.active && !B.dead && dist2(B.x, B.z, P.x, P.z) < GT_BOSS_R * GT_BOSS_R) {
      const dx = B.x - P.x, dz = B.z - P.z, d = Math.hypot(dx, dz) || 1, o = B.r + 0.8;
      return { x: B.x + (dx / d) * o, z: B.z + (dz / d) * o, boss: true };
    }
    const far = this.enemies.filter((e) => !e.dead && !e.under && dist2(e.x, e.z, src.x, src.z) > GT_APART * GT_APART && dist2(e.x, e.z, P.x, P.z) > GT_SAFE * GT_SAFE && dist2(e.x, e.z, P.x, P.z) < GT_EXIT_R * GT_EXIT_R);
    let best = null, bc = -1;
    if (s.belt) for (const e of far) if ((e.elite || e.maxHp > 300) && e.hp > bc) {
      bc = e.hp;
      best = e;
    }
    if (!best) for (let k = 0; k < 8 && far.length; k++) {
      const e = far[Math.floor(Math.random() * far.length)], c = this.query(e.x, e.z, 3).length;
      if (c > bc) {
        bc = c;
        best = e;
      }
    }
    if (best) return { x: best.x, z: best.z };
    const a = Math.atan2(src.x - P.x, src.z - P.z) + (Math.random() < 0.5 ? 1.9 : -1.9);
    return { x: P.x + Math.sin(a) * 8, z: P.z + Math.cos(a) * 8 };
  }
  // a gate's place: inside the arena, out of the rocks, (an exit) off the pods and GT_SAFE or more from the hero
  gateClamp(x, z, P, exit) {
    const rr = Math.hypot(x, z), lim = ARENA_R - 3;
    if (rr > lim) {
      x *= lim / rr;
      z *= lim / rr;
    }
    for (const ob of this.obstacles) {
      const dx = x - ob.x, dz = z - ob.z, d = Math.hypot(dx, dz) || 1;
      if (d < ob.r + 1) {
        x = ob.x + (dx / d) * (ob.r + 1);
        z = ob.z + (dz / d) * (ob.r + 1);
      }
    }
    if (exit) {
      for (const p of (this.twists && this.twists.pods) || []) {
        const dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz) || 1;
        if (d < 4) {
          x = p.x + (dx / d) * 4;
          z = p.z + (dz / d) * 4;
        }
      }
      const dx = x - P.x, dz = z - P.z, d = Math.hypot(dx, dz) || 1;
      if (d < GT_SAFE) {
        x = P.x + (dx / d) * GT_SAFE;
        z = P.z + (dz / d) * GT_SAFE;
      }
    }
    return { x, z };
  }
  // the open gates: a foe that steps in (not one fixed to its post or rooted, a pod's guard, a runner or one below ground) is
  // thrown through, until the gate has taken cap; a spent gate fades
  updateGates(dt) {
    if (!this.gates.length) return;
    this.src = 'warpgate';
    let thrown = 0;
    for (const g of this.gates) {
      g.t += dt;
      g.flash = Math.max(0, g.flash - dt * 4);
      if (g.t > g.life || g.t < g.next) continue;
      for (const e of this.query(g.x, g.z, g.r + 1).slice()) {
        if (g.used >= g.cap || g.t < g.next) break;
        if (e.dead || e.under || e.fixed || (!e.speed && !e.lab) || e.guardOf || e.runner || (e.gateT || 0) > this.clock) continue;
        if (dist2(e.x, e.z, g.x, g.z) > (g.r + e.r * 0.5) ** 2) continue;
        e.gateT = this.clock + GT_AGAIN;
        g.used++;
        g.next = g.t + GT_GULP;
        thrown++;
        this.throwThrough(e, g);
      }
      if (g.used >= g.cap) g.life = Math.min(g.life, g.t);
    }
    this.gates = this.gates.filter((g) => g.t < g.life + GT_FADE);
    if (thrown) this.app.sfx.play('gatethrow');
    this.src = null;
  }
  // one foe through a gate: out of the exit (a Lab dummy stays on its post), hurt, and its landing hurts all around it
  throwThrough(e, g) {
    const P = this.player, a = Math.random() * TAU, rr = Math.sqrt(Math.random()) * GT_LAND;
    let x = g.ex + Math.sin(a) * rr, z = g.ez + Math.cos(a) * rr;
    // (the hero may have walked up to the exit: never drop a foe at their feet)
    const hx = x - P.x, hz = z - P.z, hd = Math.hypot(hx, hz) || 1;
    if (hd < GT_SAFE - 1.5) {
      x = P.x + (hx / hd) * (GT_SAFE - 1.5);
      z = P.z + (hz / hd) * (GT_SAFE - 1.5);
    }
    this.particles.burst(e.x, 0.6, e.z, 0x8fa2ff, 6, 3, 0.1, 0.35, 1);
    if (!e.lab) {
      e.x = x;
      e.z = z;
      e.vx = e.vz = 0;
      e.kx = e.kz = 0;
    } else {
      x = e.x;
      z = e.z;
    }
    this.hit(e, g.dmg, Math.sin(a) * 3, Math.cos(a) * 3);
    for (const o of this.query(x, z, GT_SPLASH + 0.6).slice()) {
      if (o === e || o.dead || o.under || dist2(o.x, o.z, x, z) > (GT_SPLASH + o.r) ** 2) continue;
      const dx = o.x - x, dz = o.z - z, d = Math.hypot(dx, dz) || 1;
      this.hit(o, g.dmg * GT_SPLASH_K, (dx / d) * 2, (dz / d) * 2);
    }
    const B = this.boss;
    if (B && B.active && !B.dead && (B.gateT || 0) <= this.clock && dist2(B.x, B.z, x, z) < (GT_SPLASH + B.r) ** 2) {
      B.gateT = this.clock + GT_BOSS_GAP;
      this.hitBoss(g.dmg * GT_BOSS_K);
    }
    this.particles.burst(x, 0.9, z, 0xfff2d0, 8, 4, 0.12, 0.4, 1);
    g.flash = 1;
  }
  // the gates: a violet rim with seven stars turning on it and a swirl falling in (the entry), a white-gold rim with
  // the swirl rising out (the exit), and a road of stars arcing from each entry to its exit
  drawGates() {
    const Br = this.gateRimB, Bs = this.gateStarB, Bg = this.gateGlowB;
    Br.begin();
    Bs.begin();
    Bg.begin();
    for (const g of this.gates) {
      const grow = Math.min(1, g.t / 0.25), fade = g.t > g.life ? Math.max(0, 1 - (g.t - g.life) / GT_FADE) : 1, o = grow * fade, pulse = 1 + g.flash * 0.15;
      if (o <= 0.01) continue;
      const ends = [[g.x, g.z, g.r * o * pulse, 1], [g.ex, g.ez, (GT_LAND + 0.5) * o * pulse, -1]];
      for (const [x, z, R, dir] of ends) {
        const j = Br.push(x, 0.12, z, 0, R, 1, R);
        if (j >= 0) {
          if (dir > 0) Br.color(j, 0.55, 0.5, 1.35);
          else Br.color(j, 1.35, 1.05, 0.55);
        }
        for (let i = 0; i < 7; i++) {
          const a = g.k + dir * g.t * 1.8 + (i / 7) * TAU, q = Bs.push(x + Math.sin(a) * R, 0.3 + 0.08 * Math.sin(g.t * 6 + i), z + Math.cos(a) * R, a, 1, 1.6, 1);
          if (q >= 0) {
            if (dir > 0) Bs.color(q, 0.7, 0.7, 1.0);
            else Bs.color(q, 1.0, 0.9, 0.6);
          }
        }
        for (let i = 0; i < 3; i++) {
          let f = (g.t * 1.1 + i / 3) % 1;
          if (dir > 0) f = 1 - f;
          const sc = R * (0.15 + 0.85 * f), w = (1 - Math.abs(f - 0.5) * 2) * o;
          const q = Bg.push(x, 0.08 + i * 0.01, z, 0, sc);
          if (q >= 0) {
            if (dir > 0) Bg.color(q, 0.22 * w, 0.2 * w, 0.6 * w);
            else Bg.color(q, 0.6 * w, 0.45 * w, 0.2 * w);
          }
        }
      }
      // (the road: specks flowing from the entry, up and over, down into the exit)
      const dx = g.ex - g.x, dz = g.ez - g.z, h = 1 + Math.hypot(dx, dz) * 0.08;
      for (let i = 0; i < 6; i++) {
        const f = (i / 6 + g.t * 0.9) % 1, q = Bs.push(g.x + dx * f, 0.4 + h * 4 * f * (1 - f), g.z + dz * f, f * 9, 0.45 * o, 0.45 * o, 0.45 * o);
        if (q >= 0) Bs.color(q, 0.6 + 0.4 * f, 0.65 + 0.3 * f, 1.0 - 0.3 * f);
      }
    }
    Br.end();
    Bs.end();
    Bg.end();
  }

  // Saturn's Rings: ring k's radius and half its width (the second ring, outside, a little narrower), where its gap is
  // (the second turns the other way), and whether an angle a falls in a gap of gap radians round g0
  satR(s, k) {
    return s.r * this.stats.area * (k ? SR_OUTER : 1);
  }
  satHW(s, k) {
    return s.w * this.stats.area * 0.5 * (k ? 0.85 : 1);
  }
  satGap(k) {
    return k ? 2 - this.satSpin * 0.8 : this.satSpin;
  }
  satInGap(a, g0, gap) {
    let d = (a - g0) % TAU;
    if (d > Math.PI) d -= TAU;
    else if (d < -Math.PI) d += TAU;
    return Math.abs(d) < gap / 2;
  }
  // the rings: rocks and ice floating round the hero at knee height, each keeping its own place, size and colour in
  // the band, none in the gap; the shepherd moons riding the outer ring
  drawRings() {
    const Br = this.satRockB, Bm = this.satMoonB, P = this.player, W = this.weapons.rings;
    Br.begin();
    Bm.begin();
    if (W && !P.dead && !this.silent) {
      const s = WEAPONS.rings.stats(W), big = s.moons ? 1.2 : 1;
      for (let k = 0; k < s.n; k++) {
        const R = this.satR(s, k), hw = this.satHW(s, k), g0 = this.satGap(k), n = Math.min(SR_ROCKS, Math.round((TAU * R) / SR_CHUNK));
        for (let i = 0; i < n; i++) {
          const h1 = satHash(i * 12.99 + k * 78.2), h2 = satHash(i * 39.35 + k * 11.1), h3 = satHash(i * 7.77 + k * 5.3);
          const a = g0 + s.gap / 2 + ((i + h2 * 0.6) / n) * (TAU - s.gap), rr = R + (h1 - 0.5) * 1.7 * hw, sc = (0.55 + h3 * 1.0) * big;
          const j = Br.push(P.x + Math.sin(a) * rr, SR_Y + (h2 - 0.5) * 0.4, P.z + Math.cos(a) * rr, a + h2 * 6, sc, sc * (0.55 + h1 * 0.5), sc * (0.8 + h2 * 0.5), h3 * 3, h1 * 3);
          // (pale gold, cream ice and sandy rock: Saturn's own colours)
          if (j >= 0) {
            if (h3 < 0.4) Br.color(j, 1.25, 0.98, 0.6);
            else if (h3 < 0.75) Br.color(j, 1.15, 1.05, 0.82);
            else Br.color(j, 1.05, 0.7, 0.4);
          }
          // (and flecks of dust between the rocks, so the ring reads as one band)
          for (let f = 0; f < SR_DUST; f++) {
            const g1 = satHash(i * 3.1 + f * 17.7 + k * 2.9), g2 = satHash(i * 5.3 + f * 9.1 + k * 4.4);
            const af = a + ((f + 1) / (SR_DUST + 1)) * ((TAU - s.gap) / n), rf = R + (g1 - 0.5) * 1.9 * hw, sf = (0.22 + g2 * 0.18) * big;
            const q = Br.push(P.x + Math.sin(af) * rf, SR_Y + (g2 - 0.5) * 0.25, P.z + Math.cos(af) * rf, g1 * 6, sf, sf, sf);
            if (q >= 0) Br.color(q, 1.25, 0.95, 0.6);
          }
        }
      }
      for (let i = 0; i < (s.moons || 0); i++) {
        const R = this.satR(s, 0), a = this.satSpin * 1.6 + i * Math.PI;
        const j = Bm.push(P.x + Math.sin(a) * R, SR_Y + 0.15, P.z + Math.cos(a) * R, a * 2, 1);
        if (j >= 0) Bm.color(j, i ? 1.0 : 0.95, i ? 0.95 : 0.85, i ? 0.85 : 0.7);
      }
    }
    Br.end();
    Bm.end();
  }

  // Cold Crown: the foe a shard flies at (the boss in reach first, when bossOk; then an elite or golden runner, then a
  // brute, the nearer the better; a foe already held waits its turn), or null
  crownTarget(P, reach, bossOk) {
    const B = this.boss;
    if (bossOk && B && B.active && !B.dead && !(B.guard > 0) && dist2(B.x, B.z, P.x, P.z) < (reach + B.r) ** 2) return { boss: true, x: B.x, z: B.z };
    let best = null, bs = -Infinity;
    for (const e of this.query(P.x, P.z, reach)) {
      if (e.dead || e.under) continue;
      const d2 = dist2(e.x, e.z, P.x, P.z);
      if (d2 > reach * reach) continue;
      const sc = (e.elite || e.runner ? 3 : e.type === 'brute' ? 2 : 1) - (e.heldT > 0.2 ? 1.5 : 0) - d2 / (reach * reach);
      if (sc > bs) {
        bs = sc;
        best = e;
      }
    }
    return best && { e: best, x: best.x, z: best.z };
  }
  // the shards fly, homing on their foe (on to where it fell, if it fell first), and strike
  updateCrown(dt) {
    if (!this.crownShots.length) return;
    this.src = 'crown';
    const B = this.boss;
    for (const c of this.crownShots) {
      c.t += dt;
      if (c.boss) {
        if (B && B.active && !B.dead) {
          c.tx = B.x;
          c.tz = B.z;
        }
      } else if (c.e && !c.e.dead) {
        c.tx = c.e.x;
        c.tz = c.e.z;
      }
      const ty = c.boss ? 1.6 : 0.8, dx = c.tx - c.x, dy = ty - c.y, dz = c.tz - c.z, d = Math.hypot(dx, dy, dz) || 1, step = CR_SPEED * dt;
      c.dx = dx / d;
      c.dy = dy / d;
      c.dz = dz / d;
      const near = c.boss ? (B ? B.r * 0.8 : 0.5) : c.e ? c.e.r * 0.6 + 0.2 : 0.3;
      if (d <= step + near || c.t > 1.5) {
        c.done = true;
        this.crownStrike(c);
      } else {
        c.x += c.dx * step;
        c.y += c.dy * step;
        c.z += c.dz * step;
      }
    }
    if (this.crownShots.some((c) => c.done)) this.crownShots = this.crownShots.filter((c) => !c.done);
    this.src = null;
  }
  // a shard strikes: its foe is hurt and held still (a boss only hurt), and the splinters hurt the foes beside it (the
  // Cold Throne: it shatters, and freezes them too)
  crownStrike(c) {
    const B = this.boss, x = c.tx, z = c.tz;
    if (c.boss) {
      if (B && B.active && !B.dead) this.hitBoss(c.dmg * CR_BOSS_K);
    } else if (c.e && !c.e.dead) {
      this.crownFreeze(c.e, c.freeze);
      this.hit(c.e, c.dmg, c.dx * 2, c.dz * 2);
    }
    const R = (c.shatter ? CR_SHATTER : CR_SPLASH) * this.stats.area, k = c.shatter ? 0.6 : CR_SPLASH_K;
    for (const e of this.query(x, z, R + 1).slice()) {
      if (e === c.e || e.dead || e.under || dist2(e.x, e.z, x, z) > (R + e.r) ** 2) continue;
      if (c.shatter) this.crownFreeze(e, c.freeze * 0.6);
      this.hit(e, c.dmg * k, 0, 0);
    }
    this.particles.burst(x, 1, z, 0xbff4ff, c.shatter ? 16 : 7, c.shatter ? 7 : 4, 0.12, 0.4, 2);
    this.rings.spawn(x, z, R, 0x9fe8ff, c.shatter ? 0.4 : 0.25);
    this.app.sfx.play(c.shatter ? 'shatter' : 'icehit');
  }
  // a foe held in the ice (not a vent: it never moves anyway)
  crownFreeze(e, t) {
    if (e.fixed) return;
    e.heldT = Math.max(e.heldT || 0, t);
    if (!e.icy) {
      e.icy = true;
      this.crownIcy.push(e);
    }
  }

  // the crown: its shards turning over the hero's head on a thin circlet of light, leaning out like a crown's points (dim
  // while they grow back); the shards in flight, pointing the way they fly; spikes of ice round each foe held
  drawCrown() {
    const Bs = this.iceB, Bg = this.circletB, P = this.player, t = this.clock, C = this.crown;
    Bs.begin();
    Bg.begin();
    if (this.weapons.crown && C.length && !P.dead && !this.silent) {
      const big = this.weapons.crown >= 6 ? 1.35 : 1;
      for (let i = 0; i < C.length; i++) {
        const a = t * 1.2 + (i / C.length) * TAU, g = C[i], s = (0.35 + 0.65 * g) * 1.6 * big;
        const j = Bs.push(P.x + Math.sin(a) * CR_RING, CR_Y + Math.sin(t * 3 + i) * 0.08, P.z + Math.cos(a) * CR_RING, a, s, s, s * 1.6, -Math.PI / 2 + 1.0);
        if (j >= 0) Bs.color(j, g >= 1 ? 0.55 : 0.25, g >= 1 ? 0.88 : 0.42, g >= 1 ? 1 : 0.6);
      }
      const j = Bg.push(P.x, CR_Y - 0.2, P.z, 0, CR_RING * 1.05, 1, CR_RING * 1.05);
      if (j >= 0) Bg.color(j, 0.35, 0.7, 1);
    }
    for (const c of this.crownShots) {
      const j = Bs.push(c.x, c.y, c.z, Math.atan2(c.dx, c.dz), 1.7, 1.7, 2.1, -Math.asin(clamp(c.dy, -1, 1)));
      if (j >= 0) Bs.color(j, 0.65, 0.92, 1);
      if (Math.random() < 0.5) this.particles.burst(c.x, c.y, c.z, 0xcff6ff, 1, 0.5, 0.07, 0.25, 0);
    }
    let gone = false;
    for (const e of this.crownIcy) {
      if (e.dead || !(e.heldT > 0)) {
        e.icy = false;
        gone = true;
        continue;
      }
      // (three spikes of ice jutting up round its feet, leaning out)
      const r = e.r || 0.5, s = 1.3 + r * 1.2;
      for (let k = 0; k < 3; k++) {
        const a = (e.phase || 0) + (k / 3) * TAU, j = Bs.push(e.x + Math.sin(a) * r * 0.7, 0.15, e.z + Math.cos(a) * r * 0.7, a, s, s, s, -Math.PI / 2 + 0.45);
        if (j >= 0) Bs.color(j, 0.5, 0.82, 1);
      }
    }
    if (gone) this.crownIcy = this.crownIcy.filter((e) => e.icy);
    Bs.end();
    Bg.end();
  }

  // Fever Bloom: a flower opens at x, z
  sowBloom(x, z, s, r) {
    if (this.blooms.length >= BL_MAX) this.blooms.shift();
    this.blooms.push({ x, z, t: 0, life: BL_LIFE, r, dps: s.dps, dur: s.dur, g: s.jumps, ph: Math.random() * TAU, open: false });
  }
  // a foe takes the fever: hurt at once, then each BL_TICK s until it falls (a fever does not wear off); g: how many more
  // times its fever may jump on
  bloomInfect(e, dps, dur, g) {
    if (!(e.bfT > 0)) {
      this.bloomSick.push(e);
      e.bfK = 0;
      e.bfG = g;
      e.bfT = 1;
    } else e.bfG = Math.max(e.bfG || 0, g);
    e.bfD = Math.max(e.bfD || 0, dps);
  }
  bloomInfectBoss(dps, dur) {
    const c = this.bloomBoss || (this.bloomBoss = { t: 0, k: 0, d: 0 });
    c.t = Math.max(c.t, dur);
    c.d = Math.max(c.d, dps);
  }
  // a fevered foe fell (from kill: nothing is searched here, the shared search may be in use; updateBloom spreads it)
  bloomFell(e) {
    if (this.bloomSeeds.length < BL_SEEDS && (e.bfG > 0 || WEAPONS.bloom.stats(this.weapons.bloom).seed)) this.bloomSeeds.push({ x: e.x, z: e.z, d: e.bfD, g: e.bfG || 0 });
  }
  // (every fever gone: the weapon is gone, or the hero)
  bloomStop() {
    for (const e of this.bloomSick) e.bfT = e.bfD = 0;
    this.bloomSick.length = 0;
    this.bloomSeeds.length = 0;
    this.bloomFlights.length = 0;
    this.bloomBoss = null;
  }
  // the flowers fever what is on them; the fever jumps from the fallen; the fevered are hurt
  updateBloom(dt) {
    if (!this.blooms.length && !this.bloomSick.length && !this.bloomSeeds.length && !this.bloomFlights.length && !this.bloomBoss) return;
    this.src = 'bloom';
    const B = this.boss, bossOn = B && B.active && !B.dead;
    this.bloomScan = (this.bloomScan || 0) - dt;
    const scan = this.bloomScan <= 0;
    if (scan) this.bloomScan = BL_SCAN;
    for (const f of this.blooms) {
      f.t += dt;
      if (f.t < BL_OPEN || (f.open && !scan)) continue;
      f.open = true;
      // (taking the fever hurts nothing yet, so the shared search can be walked as it is)
      for (const e of this.query(f.x, f.z, f.r + 1)) {
        if (e.dead || e.under || dist2(e.x, e.z, f.x, f.z) > (f.r + e.r) ** 2) continue;
        this.bloomInfect(e, f.dps, f.dur, f.g);
      }
      if (bossOn && dist2(B.x, B.z, f.x, f.z) < (f.r + B.r) ** 2) this.bloomInfectBoss(f.dps, f.dur);
    }
    if (this.blooms.some((f) => f.t >= f.life)) this.blooms = this.blooms.filter((f) => f.t < f.life);
    if (this.bloomSeeds.length) {
      const S = this.weapons.bloom ? WEAPONS.bloom.stats(this.weapons.bloom) : null, nJ = S ? S.spread : 1;
      for (const sd of this.bloomSeeds.splice(0)) {
        if (sd.g > 0) {
          const near = this.query(sd.x, sd.z, BL_JUMP_R).filter((e) => !e.dead && !e.under && !(e.bfT > 0));
          near.sort((p, q) => dist2(p.x, p.z, sd.x, sd.z) - dist2(q.x, q.z, sd.x, sd.z));
          for (let i = 0; i < near.length && i < nJ; i++) {
            this.bloomInfect(near[i], sd.d, 0, sd.g - 1);
            this.bloomFlights.push({ x: sd.x, z: sd.z, e: near[i], t: 0 });
          }
          if (near.length) this.app.sfx.play('spread');
        }
        if (S && S.seed && this.blooms.length < BL_MAX) this.sowBloom(sd.x, sd.z, S, S.r * this.stats.area * 0.6);
      }
    }
    for (const F of this.bloomFlights) F.t += dt;
    if (this.bloomFlights.some((F) => F.t >= BL_FLY)) this.bloomFlights = this.bloomFlights.filter((F) => F.t < BL_FLY);
    let gone = false;
    for (const e of this.bloomSick) {
      if (e.dead || !(e.bfT > 0)) {
        gone = true;
        continue;
      }
      e.bfK -= dt;
      if (e.bfK <= 0) {
        e.bfK += BL_TICK;
        this.hit(e, e.bfD * BL_TICK, 0, 0);
        if (Math.random() < (this.bloomSick.length > 40 ? 0.2 : 0.6)) this.particles.burst(e.x, 1.1, e.z, 0xffc04a, 1, 1, 0.08, 0.5, 2);
      }
    }
    if (gone) this.bloomSick = this.bloomSick.filter((e) => !e.dead && e.bfT > 0);
    const c = this.bloomBoss;
    if (c) {
      if (!bossOn) this.bloomBoss = null;
      else {
        c.t -= dt;
        c.k -= dt;
        if (c.k <= 0) {
          c.k += BL_TICK;
          this.hitBoss(Math.max(c.d, BL_BOSS_MIN) * BL_TICK);
        }
        if (c.t <= 0) this.bloomBoss = null;
      }
    }
    this.src = null;
  }

  // the flowers: six petals, orange and red, that open out flat from a bud and breathe, a bright heart, a warm ring on the
  // ground; a ring under each fevered foe; and a petal flying to each foe the fever jumps to
  drawBloom() {
    const Bp = this.petalB, Bg = this.bloomGlowB, t = this.clock;
    Bp.begin();
    Bg.begin();
    for (const f of this.blooms) {
      const o = easeOut(Math.min(1, f.t / BL_OPEN)), k = Math.max(0, Math.min(1, (f.life - f.t) / 0.35)), L = f.r * 0.62 * (0.4 + 0.6 * o) * k;
      if (L < 0.02) continue;
      for (let i = 0; i < 6; i++) {
        const a = f.ph + (i / 6) * TAU + t * 0.5, rx = lerp(-1.25, -0.18, o) + Math.sin(t * 4 + f.ph + i) * 0.07;
        const j = Bp.push(f.x, 0.12, f.z, a, L, L, L, rx);
        if (j >= 0) Bp.color(j, 1, i % 2 ? 0.25 : 0.55, i % 2 ? 0.12 : 0.1);
      }
      let j = Bp.push(f.x, 0.25, f.z, t * 2, L * 0.45, L * 0.9, L * 0.45, -Math.PI / 2);
      if (j >= 0) Bp.color(j, 1.6, 1.2, 0.4);
      j = Bg.push(f.x, 0.05, f.z, t * 0.3, f.r * o * k, 1, f.r * o * k);
      if (j >= 0) Bg.color(j, 0.9 * k, 0.4 * k, 0.08 * k);
    }
    // (a fevered foe: a warm ring at its feet, beating)
    for (const e of this.bloomSick) {
      if (e.dead) continue;
      const r = (e.r || 0.5) * 1.3 * (1 + Math.sin(t * 6 + (e.phase || 0)) * 0.08), j = Bg.push(e.x, 0.06, e.z, 0, r, 1, r);
      if (j >= 0) Bg.color(j, 0.85, 0.42, 0.1);
    }
    for (const F of this.bloomFlights) {
      const u = F.t / BL_FLY, x = lerp(F.x, F.e.x, u), z = lerp(F.z, F.e.z, u), y = 0.6 + Math.sin(u * Math.PI) * 1.4;
      const j = Bp.push(x, y, z, t * 9, 0.32, 0.32, 0.32, t * 7);
      if (j >= 0) Bp.color(j, 1.6, 1.1, 0.3);
    }
    Bp.end();
    Bg.end();
  }

  // the strings: a foe that touches one is cut and thrown back a step, once a string each STR_EVERY seconds (each
  // string keeps its own count, so a foe that walks through a harp is cut by each string it crosses); at the end a
  // string that sings strikes all along itself once more. One search a harp, from the middle of its strings.
  updateStrings(dt) {
    if (!this.strings.length) return;
    this.src = 'harp';
    const B = this.boss, L = this.strings;
    let near = null, g = -1, head = null;
    for (let i = 0; i < L.length; i++) {
      const s = L[i];
      s.t += dt;
      s.amp *= Math.exp(-7 * dt);
      const end = s.t >= s.life;
      if (end && !s.sing) {
        s.done = true;
        continue;
      }
      if (s.g !== g) {
        g = s.g;
        head = s;
        let j = i;
        while (j + 1 < L.length && L[j + 1].g === g) j++;
        const b = L[j];
        near = this.query((s.x + b.x) / 2, (s.z + b.z) / 2, s.len / 2 + Math.hypot(b.x - s.x, b.z - s.z) / 2 + 1.4).slice();
      }
      const half = (s.len * Math.min(1, s.t / STR_GROW)) / 2, w = end ? STR_SING_W : STR_W;
      for (const e of near) {
        if (e.dead || e.under) continue;
        const rx = e.x - s.x, rz = e.z - s.z, along = rx * s.tx + rz * s.tz, across = rx * s.nx + rz * s.nz;
        if (Math.abs(along) > half || Math.abs(across) > w + e.r) continue;
        const side = across >= 0 ? 1 : -1;
        if (end) {
          this.hit(e, s.sing, s.nx * side * 2, s.nz * side * 2);
          continue;
        }
        const last = s.cut.get(e);
        if (last !== undefined && last + STR_EVERY > this.clock) continue;
        s.cut.set(e, this.clock);
        this.hit(e, s.dmg, s.nx * side * STR_PUSH, s.nz * side * STR_PUSH);
        s.amp = 1;
        if (Math.random() < 0.5) this.particles.burst(s.x + s.tx * along, 0.55, s.z + s.tz * along, STR_C, 3, 2.5, 0.07, 0.3, 1);
        this.app.sfx.play('pluck', s.k);
      }
      if (B && B.active && !B.dead) {
        const rx = B.x - s.x, rz = B.z - s.z, along = rx * s.tx + rz * s.tz, across = rx * s.nx + rz * s.nz;
        if (Math.abs(along) <= half + B.r * 0.5 && Math.abs(across) <= w + B.r) {
          if (end) {
            if (!head.singB) {
              head.singB = 1;
              this.hitBoss(s.sing);
            }
          } else if ((head.cutB || -9) + STR_EVERY <= this.clock) {
            // (a boss is wide enough to touch every string of a harp at once: it is cut once a harp)
            head.cutB = this.clock;
            this.hitBoss(s.dmg);
            s.amp = 1;
          }
        }
      }
      if (end) {
        s.done = true;
        for (let k = -2; k <= 2; k++) this.particles.burst(s.x + s.tx * half * k * 0.45, 0.55, s.z + s.tz * half * k * 0.45, STR_C, 3, 3, 0.08, 0.4, 1.2);
        if (s.k === 0) this.app.sfx.play('pluck', 7);
      }
    }
    this.strings = L.filter((s) => !s.done);
    this.src = null;
  }

  drawStrings() {
    const S = this.strB, U = this.strBlurB, D = this.strShadeB, Pg = this.strPegB, G = this.strGoldB, t = this.clock;
    S.begin();
    U.begin();
    D.begin();
    Pg.begin();
    G.begin();
    let prev = null;
    for (const s of this.strings) {
      // it stretches out from its middle, then thins away in its last quarter second
      const L = s.len * Math.min(1, s.t / STR_GROW), f = clamp((s.life - s.t) / 0.25, 0, 1);
      const ry = Math.atan2(-s.tz, s.tx), y = STR_Y;
      // (a cut shakes it: the bright line jumps side to side, the blur swells and fades)
      const off = Math.sin(t * 57 + s.id) * 0.09 * s.amp, x = s.x + s.nx * off, z = s.z + s.nz * off;
      const i = S.push(x, y, z, ry, L, f, f);
      // (cream-lilac, kept under white so its colour shows; brighter while it shakes)
      const k = 1.2 + 1.1 * s.amp;
      S.color(i, 1.0 * k, 0.86 * k, 1.08 * k);
      // (a soft lilac haze round it at rest, which swells when it cuts)
      const a = 0.16 + 0.4 * s.amp;
      const j = U.push(s.x, y, s.z, ry, L, a, a);
      const c = (0.3 + 0.7 * s.amp) * f;
      U.color(j, 0.85 * c, 0.6 * c, 1.0 * c);
      D.push(s.x, 0.03, s.z, ry, L, 1, f);
      // the pegs on their posts at both ends
      const hx = s.tx * L * 0.5, hz = s.tz * L * 0.5;
      for (const sg of [-1, 1]) {
        const px = s.x + hx * sg, pz = s.z + hz * sg;
        Pg.push(px, y + 0.06, pz, t * 2 + s.id, f);
        G.push(px, y * 0.5, pz, ry, 0.07, y, 0.07);
      }
      // a harp: the gold frame from this string's ends to the one before (the neck above, the pillar below)
      if (prev && prev.g === s.g && f > 0.5) {
        const Lp = prev.len * Math.min(1, prev.t / STR_GROW), ra = Math.atan2(s.nx, s.nz);
        for (const sg of [-1, 1]) {
          const ax = prev.x + prev.tx * Lp * 0.5 * sg, az = prev.z + prev.tz * Lp * 0.5 * sg, bx = s.x + hx * sg, bz = s.z + hz * sg;
          G.push((ax + bx) / 2, y + 0.06, (az + bz) / 2, ra, 0.06, 0.06, Math.hypot(bx - ax, bz - az));
        }
      }
      prev = s;
    }
    S.end();
    U.end();
    D.end();
    Pg.end();
    G.end();
  }

  // enemy lobs, acid puddles, meteor strikes, chakrams, spear beams
  updateExtras(dt) {
    this.src = 'meteor';
    const P = this.player;
    for (const L of this.lobs) {
      if (!L.marked) {
        L.marked = true;
        this.twists.hazards.push({ x: L.x1, z: L.z1, r: 1.5, t: 0, delay: L.dur, dmg: 0, ring: true });
      }
      L.t += dt;
      if (L.t >= L.dur) {
        L.done = true;
        // first tick comes a moment after landing, so a player on the move can step out
        this.puddles.push({ x: L.x1, z: L.z1, r: 1.5, life: 3.0, tick: 0.35 });
        this.particles.burst(L.x1, 0.3, L.z1, 0x9adf4a, 8, 3, 0.12, 0.4, 2);
      }
    }
    this.lobs = this.lobs.filter((l) => !l.done);
    for (const p of this.puddles) {
      p.life -= dt;
      p.tick -= dt;
      if (p.tick <= 0 && dist2(P.x, P.z, p.x, p.z) < p.r * p.r) {
        p.tick = 0.5;
        this.damagePlayer((p.fire ? 6 : 4) * this.diff.dmg, p.fire ? 'Fire spit' : 'Acid spit');
      }
    }
    this.puddles = this.puddles.filter((p) => p.life > 0);
    for (const s of this.strikes) {
      s.t += dt;
      if (s.t >= s.delay && !s.done) {
        s.done = true;
        this.blast(s.x, s.z, s.r, 0, s.dmg * this.stats.dmg);
        const B = this.boss;
        if (B && B.active && dist2(B.x, B.z, s.x, s.z) < (s.r + B.r) ** 2) this.hitBoss(s.dmg);
      }
    }
    this.strikes = this.strikes.filter((s) => !s.done);
    this.src = 'chakram';
    for (const c of this.chakrams) {
      c.spin += dt * 18;
      const sp = 15;
      if (c.out) {
        c.x += c.dx * sp * dt;
        c.z += c.dz * sp * dt;
        c.dist += sp * dt;
        if (c.dist >= c.range) c.out = false;
      } else {
        const dx = P.x - c.x, dz = P.z - c.z, d = Math.hypot(dx, dz) || 1;
        c.x += (dx / d) * sp * 1.15 * dt;
        c.z += (dz / d) * sp * 1.15 * dt;
        if (d < 0.8) {
          c.done = true;
          // (Tethys's Rings of the Council: a ring that comes home heals her 1)
          if (this.trait === 'rings' && !P.dead && this.phase === 'play') this.hp = Math.min(this.stats.maxHp, this.hp + 1);
        }
      }
      const rr = 0.6 * c.size;
      for (const e of this.query(c.x, c.z, rr + 1).slice()) {
        if (e.dead || (e.chakCd || 0) > this.clock) continue;
        if (dist2(e.x, e.z, c.x, c.z) < (rr + e.r) ** 2) {
          e.chakCd = this.clock + 0.3;
          this.hit(e, c.dmg, c.dx * 3, c.dz * 3);
        }
      }
      const B = this.boss;
      if (B && B.active && (B.chakCd || 0) < this.clock && dist2(B.x, B.z, c.x, c.z) < (rr + B.r) ** 2) {
        B.chakCd = this.clock + 0.3;
        this.hitBoss(c.dmg);
      }
    }
    this.chakrams = this.chakrams.filter((c) => !c.done);
    const B = this.boss;
    this.src = 'mine';
    // mines: armed after a moment; the first foe to touch one sets it off
    for (const m of this.mines) {
      m.t += dt;
      if (m.t > 25) m.done = true;
      if (m.t < m.arm || m.done) continue;
      let trip = false;
      for (const e of this.query(m.x, m.z, 1.6)) if (!e.dead && !e.under && dist2(e.x, e.z, m.x, m.z) < (0.8 + e.r) ** 2) trip = true;
      if (!trip && B && B.active && !B.dead && dist2(B.x, B.z, m.x, m.z) < (0.8 + B.r) ** 2) trip = true;
      if (trip) {
        m.done = true;
        this.blast(m.x, m.z, m.r, 0, m.dmg * this.stats.dmg);
        if (B && B.active && dist2(B.x, B.z, m.x, m.z) < (m.r + B.r) ** 2) this.hitBoss(m.dmg);
      }
    }
    this.mines = this.mines.filter((m) => !m.done);
    this.src = 'wisp';
    // wisps: each picks a foe and curves onto it
    for (const w of this.wisps) {
      w.life -= dt;
      if (w.life <= 0) {
        w.done = true;
        continue;
      }
      if (!w.tgt || w.tgt.dead || (w.tgt !== B && w.tgt.under)) {
        const close = this.query(w.x, w.z, 9).filter((e) => !e.dead && !e.under);
        w.tgt = close.length ? close[Math.floor(Math.random() * close.length)] : this.nearest(w.x, w.z, 22);
        if (!w.tgt && B && B.active && !B.dead && dist2(B.x, B.z, w.x, w.z) < 22 * 22) w.tgt = B;
      }
      if (w.tgt) {
        const dx = w.tgt.x - w.x, dz = w.tgt.z - w.z, d = Math.hypot(dx, dz) || 1;
        const k = 1 - Math.exp(-w.turn * dt), vl = Math.hypot(w.vx, w.vz) || 1;
        const ux = lerp(w.vx / vl, dx / d, k), uz = lerp(w.vz / vl, dz / d, k), ul = Math.hypot(ux, uz) || 1;
        w.vx = (ux / ul) * w.sp;
        w.vz = (uz / ul) * w.sp;
        if (d < (w.tgt.r || 0.5) + 0.35) {
          w.done = true;
          if (w.rocket) {
            this.src = w.comet ? 'arms_comets' : 'arms_swarm';
            this.rocketBurst(w.x, w.z, w.rocket, w.dmg, w.comet);
            this.src = 'wisp';
          } else if (w.tgt === B) this.hitBoss(w.dmg);
          else {
            this.hit(w.tgt, w.dmg, (w.vx / w.sp) * 2, (w.vz / w.sp) * 2);
            if (this.syn.has('storm') && !w.tgt.dead) this.doArc(w.tgt, { chain: 3, dmg: w.dmg * 0.6 });
          }
          this.particles.burst(w.x, 1, w.z, 0xb8ffcf, 4, 3, 0.09, 0.3, 1);
          continue;
        }
      }
      w.x += w.vx * dt;
      w.z += w.vz * dt;
      if (Math.random() < (w.rocket ? 0.6 : 0.25)) this.particles.burst(w.x, 1, w.z, w.comet ? COMET_C : w.rocket ? 0xffb070 : 0xb8ffcf, 1, 0.4, 0.07, w.comet ? 0.35 : 0.25, 0.2);
    }
    this.wisps = this.wisps.filter((w) => !w.done);
    this.src = 'gravity';
    // wells: drag foes in, sting them, then burst
    for (const g of this.wells) {
      g.t += dt;
      g.tickT -= dt;
      const tick = g.tickT <= 0;
      if (tick) g.tickT = 0.25;
      for (const e of this.query(g.x, g.z, g.r + 1).slice()) {
        if (e.dead || e.fixed || e.under) continue;
        const dx = g.x - e.x, dz = g.z - e.z, d = Math.hypot(dx, dz);
        if (d > g.r + e.r) continue;
        if (d > 0.3) {
          const step = Math.min(d - 0.25, g.pull * dt * (0.6 + 0.4 * (1 - d / g.r)));
          e.x += (dx / d) * step;
          e.z += (dz / d) * step;
        }
        if (tick) this.hit(e, g.tick, 0, 0);
      }
      if (Math.random() < 0.6) {
        const a = rand(0, TAU);
        this.particles.burst(g.x + Math.cos(a) * g.r, 0.5, g.z + Math.sin(a) * g.r, 0xc59bff, 1, 0.5, 0.08, 0.35, 0.3);
      }
      if (g.t >= g.life) {
        g.done = true;
        this.blast(g.x, g.z, g.r * 0.8, 0, g.dmg * this.stats.dmg);
        if (this.syn.has('collapse')) this.strikes.push({ x: g.x, z: g.z, r: 2.8 * this.stats.area, dmg: WEAPONS.meteor.stats(this.weapons.meteor || 1).dmg, t: 0, delay: 0.3 });
        if (B && B.active && dist2(B.x, B.z, g.x, g.z) < (g.r * 0.8 + B.r) ** 2) this.hitBoss(g.dmg);
      }
    }
    this.wells = this.wells.filter((g) => !g.done);
    this.updateStrings(dt);
    this.updateTideWaves(dt);
    this.updatePrism(dt);
    this.updateComet(dt);
    this.updateBloom(dt);
    this.updateCrown(dt);
    this.updateGates(dt);
    this.updateDevils(dt);
    this.updateMoons(dt);
    this.updateShards(dt);
    this.updateFlails(dt);
    this.src = null;
    for (const b of this.beams) {
      if (!b.m.visible) continue;
      b.t += dt;
      b.m.material.opacity = Math.max(0, 0.6 * (1 - b.t / 0.2));
      if (b.t >= 0.2) b.m.visible = false;
    }
  }

  fireBolts(x, z, tgt, s) {
    const base = Math.atan2(tgt.x - x, tgt.z - z);
    // bolts aimed at the flying mothership fly high, over the ground swarm
    const air = tgt === this.boss && this.boss.flying;
    for (let i = 0; i < s.n; i++) {
      const a = base + (i - (s.n - 1) / 2) * (air ? 0.06 : 0.16);
      this.shots.push({ x, z, y: air ? 2.6 : 1.1, vx: Math.sin(a) * s.speed, vz: Math.cos(a) * s.speed, dmg: s.dmg, life: 1.1, pierce: s.pierce, last: null, c: s.big ? this.lanceC : this.boltC, air, big: s.big, src: 'bolt' });
    }
    this.app.sfx.play('shoot');
  }

  doPulse(x, z, r, dmg, color) {
    this.rings.spawn(x, z, r, color, 0.4);
    const near = this.query(x, z, r + 1).slice();
    for (const e of near) {
      if (e.dead) continue;
      const dx = e.x - x, dz = e.z - z, d = Math.hypot(dx, dz) || 0.01;
      if (d < r + e.r) this.hit(e, dmg * (e.frozen > 0 && this.syn.has('thermal') ? 1.6 : 1), (dx / d) * 8, (dz / d) * 8);
    }
    const B = this.boss;
    if (B && B.active && dist2(B.x, B.z, x, z) < (r + B.r) * (r + B.r)) this.hitBoss(dmg);
    this.app.sfx.play('pulse');
  }

  doArc(first, s) {
    const P = this.player;
    const pts = [[P.x, 1.3, P.z]];
    const done = new Set();
    let cur = first;
    for (let i = 0; i < s.chain && cur; i++) {
      const isBoss = cur === this.boss;
      pts.push([cur.x, isBoss ? 3 : 0.9, cur.z]);
      done.add(cur);
      if (isBoss) this.hitBoss(s.dmg);
      else this.hit(cur, s.dmg, 0, 0);
      let best = null, bd = 36;
      const near = this.query(cur.x, cur.z, 6);
      for (const e of near) {
        if (e.dead || done.has(e)) continue;
        const d = dist2(e.x, e.z, cur.x, cur.z);
        if (d < bd) {
          bd = d;
          best = e;
        }
      }
      const B = this.boss;
      if (B && B.active && !done.has(B) && dist2(B.x, B.z, cur.x, cur.z) < 64) best = best && bd < 4 ? best : B;
      cur = best;
    }
    this.lightning.add(pts);
    this.app.sfx.play('zap');
  }

  placeSpire(x, z, life, rate, dmg, temp) {
    const model = this.spireModels.find((m) => !m.used);
    if (!model) return;
    model.used = true;
    model.group.visible = true;
    this.spires.push({ x, z, life, max: life, rate, dmg, cd: 0.3, model, temp, t: 0 });
    this.rings.spawn(x, z, 1.6, 0xb48cff, 0.35);
  }

  updateSpires(dt) {
    for (const s of this.spires) {
      s.life -= dt;
      s.t += dt;
      s.cd -= dt;
      if (s.life <= 0) {
        s.model.used = false;
        s.model.group.visible = false;
        continue;
      }
      if (s.cd <= 0 && this.phase !== 'won') {
        const tgt = this.nearest(s.x, s.z, 11);
        if (tgt) {
          s.cd = s.rate;
          const a = Math.atan2(tgt.x - s.x, tgt.z - s.z);
          this.shots.push({ x: s.x, z: s.z, y: 1.6, vx: Math.sin(a) * 19, vz: Math.cos(a) * 19, dmg: s.dmg, life: 0.9, pierce: 0, last: null, c: this.spireC, src: 'spire' });
        } else s.cd = 0.15;
      }
    }
    this.spires = this.spires.filter((s) => s.life > 0);
  }

  // the beacon defends itself a little
  updateBeacon(dt) {
    const B = this.beacon;
    if (!B || this.phase !== 'play') return;
    // standing next to the beacon repairs it: a choice between guarding it and roaming for gems
    const P = this.player;
    if (!P.dead && B.hp > 0 && B.hp < B.max && dist2(P.x, P.z, B.x, B.z) < 4.5 * 4.5) {
      B.hp = Math.min(B.max, B.hp + 9 * dt);
      B.fixT = (B.fixT || 0) - dt;
      if (B.fixT <= 0) {
        B.fixT = 0.35;
        this.particles.burst(B.x + rand(-0.8, 0.8), rand(0.8, 3), B.z + rand(-0.8, 0.8), 0x8ff0ff, 3, 2, 0.08, 0.5, 2);
      }
      if (!this.fixHint) {
        this.fixHint = true;
        this.app.ui.toast('Stand next to the beacon to repair it', 3);
      }
    }
    B.cd = (B.cd || 0) - dt;
    if (B.cd > 0) return;
    const tgt = this.nearest(B.x, B.z, 9);
    if (!tgt) {
      B.cd = 0.2;
      return;
    }
    B.cd = 0.55;
    const a = Math.atan2(tgt.x - B.x, tgt.z - B.z);
    this.shots.push({ x: B.x, z: B.z, y: 2.4, vx: Math.sin(a) * 18, vz: Math.cos(a) * 18, dmg: 12, life: 0.7, pierce: 1, last: null, c: BOLT_C, src: 'beacon' });
  }

  // ---------------------------------------------------------------- ultimate
  useUlt() {
    if (this.ult < 1 || this.phase !== 'play' || this.player.dead) return false;
    this.ult = 0;
    this.ultsUsed++;
    this.ultAt = this.clock;
    this.kick(-0.16); // the view blows outward with the ultimate
    if (this.heroDef.ult === 'grid') {
      const P = this.player;
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * TAU;
        this.placeSpire(P.x + Math.cos(a) * 3.6, P.z + Math.sin(a) * 3.6, 10, 0.22, 15, true);
      }
      this.doPulse(P.x, P.z, 6, 30, 0xb48cff);
      this.app.flash(0.35);
      this.app.ui.banner('CRYSTAL GRID', '', 1.2);
      this.app.sfx.play('flash');
    } else if (this.heroDef.ult === 'tide') this.tidalSong();
    else if (this.heroDef.ult === 'bastion') this.sunBastion();
    else if (this.heroDef.ult === 'rose') this.roseOfVenus();
    else if (this.heroDef.ult === 'fleet') this.remnantFleet();
    else if (this.heroDef.ult === 'volley') this.huntersVolley();
    else if (this.heroDef.ult === 'verdict') this.councilVerdict();
    else if (this.heroDef.ult === 'source') this.returnToSource();
    else if (this.heroDef.ult === 'moonfall') this.moonfall();
    else if (this.heroDef.ult === 'eclipse') this.earthsShadow();
    else if (this.heroDef.ult === 'sisters') this.sevenSisters();
    else if (this.heroDef.ult === 'homecoming') this.tideHome();
    else if (this.heroDef.ult === 'oldwarmth') this.oldWarmth();
    else if (this.heroDef.ult === 'harpsong') this.harpSong();
    else if (this.heroDef.ult === 'firstlight') this.firstHealing();
    else if (this.heroDef.ult === 'lastflare') this.lastFlare();
    else this.solarFlash(false);
    return true;
  }

  // Sera's song: a wave of sea-light rolls out, throws every foe near her back, and the cold of
  // it slows them all to a crawl for a few seconds
  tidalSong() {
    this.src = 'ult';
    const P = this.player, R = 15;
    for (const e of this.query(P.x, P.z, R).slice()) {
      if (e.dead) continue;
      const dx = e.x - P.x, dz = e.z - P.z, d = Math.hypot(dx, dz) || 1;
      e.kx += (dx / d) * 22;
      e.kz += (dz / d) * 22;
      this.hit(e, 55 * this.stats.dmg, 0, 0);
    }
    if (this.boss && this.boss.active && Math.hypot(this.boss.x - P.x, this.boss.z - P.z) < R + this.boss.r) this.hitBoss(160);
    this.powers.stasis = Math.max(this.powers.stasis || 0, 4);
    for (let i = 0; i < 3; i++) setTimeout(() => this.rings.spawn(this.player.x, this.player.z, R * (0.55 + i * 0.25), i === 1 ? 0xffffff : 0x5ff0d0, 0.7), i * 120);
    this.particles.burst(P.x, 1.2, P.z, 0x5ff0d0, 70, 16, 0.2, 1, 3);
    this.shake = Math.max(this.shake, 0.7);
    this.app.flash(0.35);
    this.app.ui.banner('TIDAL SONG', 'Every foe slows to a crawl', 1.3);
    this.app.sfx.play('flash');
  }

  // Kael's bastion: for a few seconds nothing can hurt him, and sunfire pulses out all round him
  sunBastion() {
    this.src = 'ult';
    this.powers.shield = Math.max(this.powers.shield || 0, 5);
    this.bastionT = 5;
    this.bastionTick = 0;
    this.app.flash(0.3);
    this.app.ui.banner('SUN BASTION', 'Untouchable · sunfire burns all round you', 1.3);
    this.app.sfx.play('flash');
  }
  updateBastion(dt) {
    if (!(this.bastionT > 0)) return;
    this.bastionT -= dt;
    this.bastionTick -= dt;
    if (this.bastionTick <= 0 && this.phase === 'play') {
      this.bastionTick = 0.45;
      const P = this.player;
      this.src = 'ult';
      this.doPulse(P.x, P.z, 6.5, 26 * this.stats.dmg, 0xffb347);
      if (this.boss && this.boss.active && Math.hypot(this.boss.x - P.x, this.boss.z - P.z) < 6.5 + this.boss.r) this.hitBoss(26);
      this.particles.burst(P.x, 0.6, P.z, 0xffb347, 14, 7, 0.14, 0.5, 2);
    }
  }

  // Vesper's Rose of Venus: the five-pointed star of Venus flares on the ground round her for four
  // seconds; its light burns every foe inside it and mends her a little with each beat
  roseOfVenus() {
    this.src = 'ult';
    this.roseT = ROSE_TIME;
    this.roseTick = 0;
    if (!this.roseFx) this.roseFx = Venus.makeRoseFx(this.scene);
    this.app.flash(0.25);
    this.app.ui.banner('ROSE OF VENUS', 'Its light burns everything inside it', 1.3);
    this.app.sfx.play('flash');
  }
  updateRose(dt) {
    if (this.roseFx) this.roseFx.set(this.player.x, this.player.z, ROSE_R, this.roseT > 0 ? this.roseT : 0, this.clock);
    if (!(this.roseT > 0)) return;
    this.roseT -= dt;
    this.roseTick -= dt;
    if (this.roseTick > 0 || this.phase !== 'play') return;
    this.roseTick = 0.35;
    const P = this.player;
    this.src = 'ult';
    for (const e of this.query(P.x, P.z, ROSE_R + 1).slice()) {
      if (e.dead) continue;
      const dx = e.x - P.x, dz = e.z - P.z, d = Math.hypot(dx, dz) || 0.1;
      if (d < ROSE_R + e.r) this.hit(e, 28, (dx / d) * 2, (dz / d) * 2);
    }
    const B = this.boss;
    if (B && B.active && !B.dead && Math.hypot(B.x - P.x, B.z - P.z) < ROSE_R + B.r) this.hitBoss(26);
    this.hp = Math.min(this.stats.maxHp, this.hp + this.stats.maxHp * 0.02);
    this.particles.burst(P.x, 0.5, P.z, 0xff9ab0, 12, 8, 0.14, 0.5, 2);
  }

  // Tarn's Remnant Fleet: the ghost ships of Maldek answer his call. One after another they sweep in
  // low over the arena, each across the thickest crowd near him (or the boss), raking every foe on
  // its line once with ghost-fire.
  remnantFleet() {
    this.src = 'ult';
    if (!this.fleetFx) this.fleetFx = Maldek.makeFleetFx(this.scene, FLEET_N);
    this.fleet = [];
    for (let i = 0; i < FLEET_N; i++) this.fleet.push({ i, t: -i * 0.45, dur: 1.1, len: 46, hit: new Set(), hitB: false, aimed: false, ang: 0, x0: 0, z0: 0 });
    this.app.flash(0.25);
    this.app.ui.banner('REMNANT FLEET', 'The ghost ships of Maldek answer his call', 1.3);
    this.app.sfx.play('flash');
  }
  updateFleet(dt) {
    const P = this.player, B = this.boss;
    let live = 0;
    for (const R of this.fleet) {
      R.t += dt;
      if (R.t < 0) {
        live++;
        continue;
      }
      if (!R.aimed) {
        // aimed as it sets out: through the boss, or the thickest crowd near him, from a new side
        R.aimed = true;
        let tx = P.x, tz = P.z;
        if (B && B.active && !B.dead && dist2(B.x, B.z, P.x, P.z) < 22 * 22 && R.i % 2 === 0) {
          tx = B.x;
          tz = B.z;
        } else {
          const near = this.enemies.filter((e) => !e.dead && !e.under && dist2(e.x, e.z, P.x, P.z) < 16 * 16);
          let bc = -1;
          for (let k = 0; k < Math.min(8, near.length); k++) {
            const e = near[Math.floor(Math.random() * near.length)], c = this.query(e.x, e.z, 3.5).length;
            if (c > bc) {
              bc = c;
              tx = e.x;
              tz = e.z;
            }
          }
        }
        R.ang = (R.i / FLEET_N) * Math.PI + rand(-0.3, 0.3);
        R.x0 = tx - Math.sin(R.ang) * R.len * 0.5;
        R.z0 = tz - Math.cos(R.ang) * R.len * 0.5;
        this.app.sfx.play('zap');
      }
      if (R.t <= R.dur) {
        live++;
        const k = clamp(R.t / R.dur, 0, 1), fx = Math.sin(R.ang), fz = Math.cos(R.ang);
        const x = R.x0 + fx * R.len * k, z = R.z0 + fz * R.len * k;
        this.src = 'ult';
        for (const e of this.query(x, z, 3.2).slice()) {
          if (e.dead || R.hit.has(e)) continue;
          R.hit.add(e);
          this.hit(e, 60, fx * 3, fz * 3);
        }
        if (B && B.active && !B.dead && !R.hitB && dist2(B.x, B.z, x, z) < (3 + B.r) * (3 + B.r)) {
          R.hitB = true;
          this.hitBoss(45);
        }
        if (Math.random() < dt * 30) this.particles.burst(x, 1.4, z, Maldek.VIOLET, 3, 3, 0.14, 0.4, 1);
      } else if (R.t <= R.dur + 0.6) live++;
    }
    if (!live) this.fleet = null;
  }

  // Rigel's Hunter's Volley: arrows of light fall over two seconds, each on a foe near him (a boss in
  // reach takes a share of them); each strikes where its foe stands as it lands
  // Vael's Moonfall: Phobos and Deimos fall, one on the boss (or the thickest crowd), one on the next
  // crowd; a red mark shows each a moment before
  moonfall() {
    const P = this.player, T = [], B = this.boss;
    if (B && B.active && !B.dead && dist2(B.x, B.z, P.x, P.z) < 22 * 22) T.push({ x: B.x, z: B.z });
    const crowd = (skip) => {
      let best = null, bn = 0;
      for (const e of this.enemies) {
        if (e.dead || dist2(e.x, e.z, P.x, P.z) > 18 * 18 || (skip && dist2(e.x, e.z, skip.x, skip.z) < 7 * 7)) continue;
        const n = this.query(e.x, e.z, 4).length;
        if (n > bn) {
          bn = n;
          best = e;
        }
      }
      return best ? { x: best.x, z: best.z } : null;
    };
    for (let i = T.length; i < 2; i++) T.push(crowd(T[0]) || { x: P.x + Math.cos(i * 2.4) * 6, z: P.z + Math.sin(i * 2.4) * 6 });
    this.moonfallList = T.map((M, i) => {
      const big = i === 0, mesh = new THREE.Mesh(new THREE.SphereGeometry(big ? 1.4 : 1.0, 16, 12), new THREE.MeshLambertMaterial({ color: big ? 0x8a6a5a : 0xb8b0b8, emissive: big ? 0x3a1408 : 0x201c28 }));
      mesh.position.set(M.x, 30, M.z);
      this.scene.add(mesh);
      this.warn.cone(M.x, M.z, 0, MOON_R, Math.PI, 1.0 + i * 0.3);
      return { ...M, t: -i * 0.3, mesh, big };
    });
    this.app.ui.banner('MOONFALL', 'Phobos and Deimos fall', 1.2);
    this.app.sfx.play('alarm');
  }

  // Selen's Earth's Shadow: Earth's night falls over the battle for a few seconds. Every foe crawls at
  // half its pace and takes more from every blow; the light dims, then comes back
  earthsShadow() {
    const P = this.player;
    this.eclipseT = ECLIPSE_T;
    // (Earth's shadow on the real Moon glows copper-red: sunsets all round the Earth light it)
    this.rings.spawn(P.x, P.z, 22, 0xff7a52, 1.1);
    this.rings.spawn(P.x, P.z, 16, 0xe8e2ff, 0.8);
    this.rings.spawn(P.x, P.z, 9, 0x9fb4ff, 0.6);
    this.app.ui.banner('EARTH’S SHADOW', 'Every foe slows, and takes more from every blow', 1.4);
    this.app.sfx.play('flash');
  }

  updateEclipse(dt) {
    this.eclipseT = Math.max(0, this.eclipseT - dt);
    // (the light dims at once, holds, and comes back over the last second. updateClarity dims the
    // whole picture by it, the glow too: the lights themselves are left alone, since a world's own
    // sky, like Mars' dust or Venus' haze, sets them every frame)
    this.eclK = Math.min(1, (ECLIPSE_T - this.eclipseT) / 0.3, this.eclipseT / 1.0);
  }

  updateMoonfall(dt) {
    for (const M of this.moonfallList) {
      M.t += dt;
      const k = clamp(M.t / 1.0, 0, 1);
      M.mesh.position.y = 30 * (1 - k * k);
      M.mesh.rotation.x += dt * 3;
      if (k > 0 && Math.random() < 0.6) this.particles.burst(M.x, M.mesh.position.y + 1, M.z, M.big ? 0xff9a6a : 0xdcd6e8, 2, 1, 0.14, 0.4, 2);
      if (k >= 1 && !M.hit) {
        M.hit = true;
        this.src = 'ult';
        for (const e of this.query(M.x, M.z, MOON_R).slice()) {
          if (e.dead) continue;
          const dx = e.x - M.x, dz = e.z - M.z, d = Math.hypot(dx, dz) || 1;
          this.hit(e, (M.big ? 160 : 120) * this.stats.dmg, (dx / d) * 10, (dz / d) * 10);
        }
        const B = this.boss;
        if (B && B.active && !B.dead && dist2(B.x, B.z, M.x, M.z) < (MOON_R + B.r) ** 2) this.hitBoss((M.big ? 140 : 100) * this.stats.dmg);
        this.src = null;
        this.rings.spawn(M.x, M.z, MOON_R + 1, 0xff9a6a, 0.6);
        this.particles.burst(M.x, 1, M.z, M.big ? 0xff9a6a : 0xdcd6e8, 50, 12, 0.22, 0.9, 5);
        this.shake = Math.max(this.shake, 0.9);
        this.app.flash(0.3);
        this.app.sfx.play('boom');
        this.scene.remove(M.mesh);
        M.mesh.geometry.dispose();
        M.mesh.material.dispose();
      }
    }
    this.moonfallList = this.moonfallList.filter((M) => !M.hit);
    if (!this.moonfallList.length) this.moonfallList = null;
  }

  // Tethys's ultimate, the Council's Verdict: a great ring of gold spreads out from her; every foe it
  // reaches is struck and held still (frozen, at no pace) to hear the verdict; a boss is struck harder
  councilVerdict() {
    this.src = 'ult';
    const P = this.player, B = this.boss, R = 17, GOLD = 0xffd27a;
    for (const e of this.enemies) {
      if (e.dead || e.under || dist2(e.x, e.z, P.x, P.z) > R * R) continue;
      this.hit(e, 60, 0, 0);
      if (!e.dead && !e.fixed) e.heldT = 2; // (held still: see the foes' pace)
    }
    if (B && B.active && !B.dead && dist2(B.x, B.z, P.x, P.z) < (R + B.r) ** 2) this.hitBoss(140);
    for (const [k, d] of [[R, 0.7], [R * 0.72, 0.55], [R * 0.45, 0.4]]) this.rings.spawn(P.x, P.z, k, GOLD, d);
    this.particles.burst(P.x, 1.2, P.z, GOLD, 40, 10, 0.16, 0.7, 4);
    this.app.flash(0.3);
    this.shake = Math.max(this.shake, 0.4);
    this.app.ui.banner('THE COUNCIL’S VERDICT', 'Every foe in reach is held still', 1.3);
    this.app.sfx.play('flash');
  }

  // Aurel's ultimate, Return to the Source: the battle floods with white light; every foe on screen is
  // struck hard (a boss harder), and Aurel cannot be hurt for 3 s
  returnToSource() {
    this.src = 'ult';
    const P = this.player, B = this.boss, R = 26, WHITE = 0xfff6e0;
    for (const e of this.enemies) {
      if (e.dead || e.under || dist2(e.x, e.z, P.x, P.z) > R * R) continue;
      const dx = e.x - P.x, dz = e.z - P.z, d = Math.hypot(dx, dz) || 1;
      this.hit(e, 120, (dx / d) * 6, (dz / d) * 6);
    }
    if (B && B.active && !B.dead && dist2(B.x, B.z, P.x, P.z) < (R + B.r) ** 2) this.hitBoss(260);
    P.invuln = Math.max(P.invuln, 3);
    for (const [k, d] of [[R, 0.9], [R * 0.66, 0.7], [R * 0.33, 0.5]]) this.rings.spawn(P.x, P.z, k, WHITE, d);
    this.particles.burst(P.x, 2, P.z, WHITE, 60, 14, 0.2, 0.9, 6);
    this.app.flash(0.75);
    this.shake = Math.max(this.shake, 0.55);
    this.app.ui.banner('RETURN TO THE SOURCE', 'All light comes home · nothing can touch you', 1.5);
    this.app.sfx.play('flash');
  }

  // Merope's ultimate, the Seven Sisters: seven stars fall at once in a ring round her, then the
  // eighth, her own hidden star, falls on her: the hardest blow, and it mends her
  sevenSisters() {
    const P = this.player, a0 = rand(0, TAU);
    // (the eight falling stars, made once and kept: solid, so they show on a bright floor too)
    if (!this.sisterFx) {
      const geo = new THREE.OctahedronGeometry(0.42, 0).scale(1, 2.4, 1);
      const white = new THREE.MeshBasicMaterial({ color: 0xffffff }), own = new THREE.MeshBasicMaterial({ color: MEROPE });
      this.sisterFx = [];
      for (let i = 0; i < 8; i++) {
        const s = new THREE.Mesh(geo, i < 7 ? white : own);
        if (i === 7) s.scale.setScalar(1.7);
        s.visible = false;
        this.scene.add(s);
        this.sisterFx.push(s);
      }
    }
    this.sisters = [];
    for (let i = 0; i < 7; i++) {
      const a = a0 + (i / 7) * TAU, x = P.x + Math.cos(a) * SISTERS_R, z = P.z + Math.sin(a) * SISTERS_R;
      this.sisters.push({ x, z, t: 0, delay: 0.35 + i * 0.06, r: 3.2, dmg: 90, boss: 45, i });
      this.rings.spawn(x, z, 3.2, MEROPE, 0.45);
    }
    this.sisters.push({ own: true, t: 0, delay: 1.15, r: 5, dmg: 150, boss: 110 });
    this.app.flash(0.2);
    this.app.ui.banner('THE SEVEN SISTERS', 'Seven stars fall round you, then the hidden one', 1.3);
    this.app.sfx.play('flash');
  }
  updateSisters(dt) {
    const P = this.player, B = this.boss;
    this.sisters.forEach((S, j) => {
      S.t += dt;
      if (S.done) return;
      // (her own star falls where she is when it lands)
      const x = S.own ? P.x : S.x, z = S.own ? P.z : S.z, fx = this.sisterFx[j];
      if (S.t < S.delay) {
        const k = S.t / S.delay;
        fx.visible = true;
        fx.position.set(x, 0.8 + 16 * (1 - k * k), z);
        fx.rotation.y += dt * 7;
        return;
      }
      S.done = true;
      fx.visible = false;
      this.src = 'ult';
      for (const e of this.query(x, z, S.r).slice()) {
        if (e.dead) continue;
        const dx = e.x - x, dz = e.z - z, d = Math.hypot(dx, dz) || 1;
        this.hit(e, S.dmg * this.stats.dmg, (dx / d) * 8, (dz / d) * 8);
      }
      if (B && B.active && !B.dead && dist2(B.x, B.z, x, z) < (S.r + B.r) ** 2) this.hitBoss(S.boss * this.stats.dmg);
      this.src = null;
      // the star: a streak of light falling, a burst and a ring where it lands
      const col = S.own ? MEROPE : 0xf2ecff;
      for (let k = 0; k < 6; k++) this.particles.burst(x, 1 + k * 1.6, z, col, 3, 0.4, 0.22, 0.25 + k * 0.03, -6);
      this.particles.burst(x, 0.6, z, S.own ? MEROPE : 0xdcd0ff, S.own ? 40 : 16, S.own ? 10 : 7, 0.16, 0.6, 3);
      this.rings.spawn(x, z, S.r + 0.6, S.own ? 0xff8fd8 : MEROPE, 0.5);
      this.rings.spawn(x, z, S.r * 0.5, 0xffffff, 0.3);
      if (S.own) {
        if (!P.dead) this.hp = Math.min(this.stats.maxHp, this.hp + this.stats.maxHp * 0.1);
        this.rings.spawn(x, z, 2, 0xffffff, 0.35);
        this.app.flash(0.3);
        this.shake = Math.max(this.shake, 0.6);
        this.app.sfx.play('boom');
      } else if (S.i % 2 === 0) this.app.sfx.play('zap');
    });
    if (this.sisters.every((S) => S.done)) this.sisters = null;
  }

  // Neyla's Mending: every foe that falls mends her a little (at most MEND_PER_S a second, so a swarm does not make her
  // unkillable)
  mendOnKill() {
    const s = Math.floor(this.clock);
    if (this.mendSec !== s) {
      this.mendSec = s;
      this.mendGiven = 0;
    }
    if (this.mendGiven >= MEND_PER_S || this.hp >= this.stats.maxHp) return;
    const h = Math.min(MEND_KILL, MEND_PER_S - this.mendGiven);
    this.mendGiven += h;
    this.hp = Math.min(this.stats.maxHp, this.hp + h);
  }
  // Neyla's ultimate, The First Healing: a wave of the clean light spreads from her lantern. It mends her by a third,
  // cleanses every fever waiting to rise, and strikes every foe in its reach (the fevered twice as hard)
  firstHealing() {
    const P = this.player, B = this.boss;
    this.hp = Math.min(this.stats.maxHp, this.hp + this.stats.maxHp * FIRST_HEAL);
    for (const q of this.feverQ || []) this.particles.burst(q.x, 0.6, q.z, Arcturus.MEND, 12, 5, 0.12, 0.5, 2);
    if (this.feverQ) this.feverQ.length = 0;
    this.src = 'ult';
    for (const e of this.query(P.x, P.z, FIRST_R).slice()) {
      if (e.dead) continue;
      const dx = e.x - P.x, dz = e.z - P.z, d = Math.hypot(dx, dz) || 1;
      this.hit(e, FIRST_DMG * this.stats.dmg * (e.fevered ? 2 : 1), (dx / d) * 8, (dz / d) * 8);
    }
    if (B && B.active && !B.dead && dist2(B.x, B.z, P.x, P.z) < (FIRST_R + B.r) ** 2) this.hitBoss(FIRST_BOSS * this.stats.dmg);
    this.src = null;
    for (const [r, d] of [[FIRST_R, 0.9], [FIRST_R * 0.7, 0.7], [FIRST_R * 0.4, 0.5]]) this.rings.spawn(P.x, P.z, r, Arcturus.MEND, d);
    this.particles.burst(P.x, 1.2, P.z, Arcturus.MEND, 40, 9, 0.16, 0.8, 3);
    this.app.flash(0.25);
    this.shake = Math.max(this.shake, 0.3);
    this.app.ui.banner('THE FIRST HEALING', 'The clean light mends you, cleanses the fever, and burns every foe near you', 1.4);
    this.app.sfx.play('heal');
    this.app.sfx.play('flash');
  }
  // Torin's ultimate, The Last Flare: a flare of the dying star bursts out of him and strikes every foe in its reach,
  // hotter the hotter his fire (hit and hitBoss count the heat); then his fire is stoked to white heat
  lastFlare() {
    const P = this.player, B = this.boss;
    this.src = 'ult';
    for (const e of this.query(P.x, P.z, LFLARE_R).slice()) {
      if (e.dead) continue;
      const dx = e.x - P.x, dz = e.z - P.z, d = Math.hypot(dx, dz) || 1;
      this.hit(e, LFLARE_DMG * this.stats.dmg, (dx / d) * 9, (dz / d) * 9);
    }
    if (B && B.active && !B.dead && dist2(B.x, B.z, P.x, P.z) < (LFLARE_R + B.r) ** 2) this.hitBoss(LFLARE_BOSS * this.stats.dmg);
    this.src = null;
    this.kindle = KINDLE_MAX;
    for (const [r, d] of [[LFLARE_R, 0.9], [LFLARE_R * 0.7, 0.7], [LFLARE_R * 0.4, 0.5]]) this.rings.spawn(P.x, P.z, r, Antares.FLARE, d);
    this.particles.burst(P.x, 1.2, P.z, Antares.FLARE, 46, 11, 0.16, 0.8, 3);
    this.particles.burst(P.x, 1.0, P.z, Antares.EMBER, 30, 8, 0.14, 0.7, 2.5);
    this.app.flash(0.3);
    this.shake = Math.max(this.shake, 0.4);
    this.app.ui.banner('THE LAST FLARE', 'A flare of the dying star bursts out of you, hotter the hotter your fire', 1.4);
    this.app.sfx.play('boom');
    this.app.sfx.play('flash');
  }

  // Arcturus's fever: a fallen foe that will rise again. A magenta ring marks the spot for FEVER_RISE seconds: walk
  // through it and the fever is cleansed, and mends you a little; else the foe rises, fevered: half again its health
  // and quicker. Never more than the stage's fever.max risen at once, nor more than FEVER_Q waiting
  feverRise(e) {
    const Q = this.feverQ || (this.feverQ = []);
    if (Q.length >= FEVER_Q) return;
    Q.push({ type: e.type, x: e.x, z: e.z, t: FEVER_RISE });
    this.rings.spawn(e.x, e.z, FEVER_CLEANSE, Arcturus.FEVER, FEVER_RISE);
    const T = this.app.save.tipsDone || (this.app.save.tipsDone = {});
    if (!T.fever) {
      T.fever = 1;
      this.app.ui.tip('The fever: a fallen foe can rise again · <b>walk through the magenta ring</b> before it rises to cleanse it and mend yourself', 6);
    }
  }
  updateFever(dt) {
    const P = this.player, Q = this.feverQ;
    this.feverCount = (this.feverCount || 0) - dt;
    if (this.feverCount <= 0) {
      this.feverCount = 0.5;
      let n = 0;
      for (const o of this.enemies) if (o.fevered && !o.dead) n++;
      this.feverAlive = n;
    }
    for (let i = Q.length - 1; i >= 0; i--) {
      const q = Q[i];
      q.t -= dt;
      if (Math.random() < dt * 9) this.particles.burst(q.x + rand(-0.4, 0.4), 0.3, q.z + rand(-0.4, 0.4), Arcturus.FEVER, 1, 1.2, 0.09, 0.5, 2.5);
      if (dist2(q.x, q.z, P.x, P.z) < FEVER_CLEANSE * FEVER_CLEANSE) {
        // cleansed: the healing light comes back, and mends the one who walked through it
        Q.splice(i, 1);
        this.hp = Math.min(this.stats.maxHp, this.hp + FEVER_MEND);
        this.particles.burst(q.x, 0.6, q.z, Arcturus.MEND, 10, 4, 0.1, 0.5, 2);
        this.app.sfx.play('heal');
        continue;
      }
      if (q.t > 0) continue;
      Q.splice(i, 1);
      if (this.phase !== 'play' || (this.feverAlive || 0) >= this.def.fever.max) continue;
      const s = this.spawn(q.type, q.x, q.z);
      if (!s) continue;
      s.fevered = true;
      s.hp = s.maxHp = s.maxHp * FEVER_HP;
      s.speed *= FEVER_SPEED;
      this.feverAlive = (this.feverAlive || 0) + 1;
      this.particles.burst(q.x, 0.8, q.z, Arcturus.FEVER, 14, 5, 0.12, 0.5, 2.5);
    }
  }

  // Ilen's Resonance: every foe that falls is a note; when enough have rung, her chord rings out round her,
  // striking every foe near it and leaving them wading for a moment
  chordNote() {
    this.chordN = (this.chordN || 0) + 1;
    if (this.chordN < CHORD_NOTES) return;
    this.chordN = 0;
    const P = this.player, B = this.boss, src = this.src;
    this.src = 'trait';
    for (const e of this.query(P.x, P.z, CHORD_R).slice()) {
      if (e.dead || e.fixed) continue;
      this.hit(e, CHORD_DMG * this.stats.dmg, 0, 0);
      e.frozen = Math.max(e.frozen || 0, CHORD_SLOW); // (wading a moment: frozen is how long, slow how much)
      e.slow = Math.max(e.slow || 0, 0.4);
    }
    if (B && B.active && !B.dead && dist2(B.x, B.z, P.x, P.z) < (CHORD_R + B.r) ** 2) this.hitBoss(14 * this.stats.dmg);
    this.src = src;
    this.rings.spawn(P.x, P.z, CHORD_R, ILEN_SONG, 0.5);
    this.rings.spawn(P.x, P.z, CHORD_R * 0.6, 0xdce8ff, 0.4);
    this.app.sfx.play('zap');
  }

  // Ilen's ultimate, The Harp Sings Again: seven strings of the harp fall one after another across the field
  // round her, each a line of song striking every foe along it. (Solid gold bars, made once and reused)
  harpSong() {
    this.harpT = HARP_T;
    this.harpN = 0;
    this.makeHarpFx();
    this.app.flash(0.15);
    this.app.ui.banner('THE HARP SINGS AGAIN', 'Seven strings of the harp fall across the field · every foe along one is struck', 1.4);
    this.app.sfx.play('flash');
  }
  // its strings, made while the battle loads (warmUp), so the first ultimate does not build their shader mid-fight
  makeHarpFx() {
    if (!this.harpFx) {
      this.harpMat = [];
      this.harpFx = Array.from({ length: HARP_N }, () => {
        const mat = new THREE.MeshBasicMaterial({ color: ILEN_SONG, transparent: true, opacity: 0, depthWrite: false });
        const bar = new THREE.Mesh(new THREE.BoxGeometry(HARP_LEN * 2, 0.1, 0.35), mat);
        bar.position.y = 0.2;
        bar.visible = false;
        this.scene.add(bar);
        return { bar, mat, t: 0 };
      });
    }
  }
  updateHarp(dt) {
    const P = this.player, B = this.boss;
    this.harpT = Math.max(0, this.harpT - dt);
    const el = HARP_T - this.harpT;
    for (const F of this.harpFx) {
      if (F.t <= 0) continue;
      F.t = Math.max(0, F.t - dt);
      F.mat.opacity = 0.9 * (F.t / 0.5);
      if (!F.t) F.bar.visible = false;
    }
    if (this.harpN < HARP_N && el >= 0.2 + this.harpN * 0.42) {
      const F = this.harpFx[this.harpN++];
      // a string through a point near her, at any angle
      const a = rand(0, Math.PI), ox = P.x + rand(-5, 5), oz = P.z + rand(-5, 5), nx = -Math.sin(a), nz = Math.cos(a);
      F.bar.position.set(ox, 0.2, oz);
      F.bar.rotation.y = -a;
      F.bar.visible = true;
      F.t = 0.5;
      this.src = 'ult';
      for (const e of this.enemies) {
        if (e.dead) continue;
        const dx = e.x - ox, dz = e.z - oz;
        if (Math.abs(dx * nx + dz * nz) < HARP_W && Math.abs(dx * Math.cos(a) + dz * Math.sin(a)) < HARP_LEN) this.hit(e, HARP_DMG * this.stats.dmg, nx * 4, nz * 4);
      }
      if (B && B.active && !B.dead) {
        const dx = B.x - ox, dz = B.z - oz;
        if (Math.abs(dx * nx + dz * nz) < HARP_W + B.r) this.hitBoss(40 * this.stats.dmg);
      }
      this.src = null;
      this.particles.burst(ox, 0.5, oz, ILEN_SONG, 18, 8, 0.12, 0.5, 2);
      this.shake = Math.max(this.shake, 0.2);
      this.app.sfx.play('boom');
    }
  }

  // Ysra's ultimate, The Old Warmth: the first Draco's warmth breaks out of her in three waves of warm
  // flame over the frost; it mends her while it lasts, and the waves burn the foes near her. (Solid warm light
  // on the floor, made once: added light vanished on a bright floor)
  oldWarmth() {
    this.warmT = WARM_T;
    this.warmN = 0;
    this.makeWarmFx();
    this.warmFx.visible = true;
    this.app.flash(0.2);
    this.app.ui.banner('THE OLD WARMTH', 'The first Draco’s warmth breaks out of her · it mends her, and its waves burn her foes', 1.4);
    this.app.sfx.play('flash');
  }
  // its wash, made while the battle loads (warmUp), as Ilen's strings are
  makeWarmFx() {
    if (!this.warmFx) {
      this.warmMat = new THREE.MeshBasicMaterial({ color: YSRA_WARM, transparent: true, opacity: 0, depthWrite: false });
      this.warmFx = new THREE.Mesh(new THREE.CircleGeometry(WARM_R, 56).rotateX(-Math.PI / 2), this.warmMat);
      this.warmFx.position.y = 0.05;
      this.warmFx.visible = false;
      this.scene.add(this.warmFx);
    }
  }

  updateWarm(dt) {
    const P = this.player, B = this.boss;
    this.warmT = Math.max(0, this.warmT - dt);
    const el = WARM_T - this.warmT;
    this.warmFx.position.set(P.x, 0.05, P.z);
    this.warmMat.opacity = 0.16 * clamp(Math.min(el / 0.5, this.warmT / 0.8), 0, 1); // (soft: a strong wash hid the whole field on a phone)
    if (!P.dead) this.hp = Math.min(this.stats.maxHp, this.hp + this.stats.maxHp * WARM_HEAL * dt);
    if (this.warmN < WARM_WAVES.length && el >= WARM_WAVES[this.warmN]) {
      this.warmN++;
      this.src = 'ult';
      for (const e of this.query(P.x, P.z, WARM_R).slice()) {
        if (e.dead) continue;
        const dx = e.x - P.x, dz = e.z - P.z, d = Math.hypot(dx, dz) || 1;
        this.hit(e, WARM_DMG * this.stats.dmg, (dx / d) * 7, (dz / d) * 7);
      }
      if (B && B.active && !B.dead && dist2(B.x, B.z, P.x, P.z) < (WARM_R + B.r) ** 2) this.hitBoss(42 * this.stats.dmg);
      this.src = null;
      this.rings.spawn(P.x, P.z, WARM_R, 0xffd8a0, 0.8);
      this.rings.spawn(P.x, P.z, WARM_R * 0.6, YSRA_WARM, 0.6);
      this.particles.burst(P.x, 0.6, P.z, 0xffc070, 30, 10, 0.16, 0.7, 2);
      this.shake = Math.max(this.shake, 0.35);
      this.app.sfx.play('boom');
    }
    if (this.warmT <= 0) this.warmFx.visible = false;
  }

  // Nereus's ultimate, The Tide Comes Home: the sea floods back over the whole floor for a while. It mends
  // him, every foe in it wades, and three waves break outward from him on the foes near him. (The water:
  // solid sea-green seen through, made once, as the Turning Tide's is: added light vanished on a bright floor)
  tideHome() {
    this.floodT = FLOOD_T;
    this.floodN = 0;
    if (!this.floodFx) {
      this.floodMat = new THREE.MeshBasicMaterial({ color: NEREUS_SEA, transparent: true, opacity: 0, depthWrite: false });
      this.floodFx = new THREE.Mesh(new THREE.CircleGeometry(44, 64).rotateX(-Math.PI / 2), this.floodMat);
      this.floodFx.position.y = 0.05;
      this.scene.add(this.floodFx);
    }
    this.floodFx.visible = true;
    this.app.flash(0.2);
    this.app.ui.banner('THE TIDE COMES HOME', 'The sea floods back · it mends you, and its waves break on your foes', 1.4);
    this.app.sfx.play('flash');
  }
  updateFlood(dt) {
    const P = this.player, B = this.boss;
    this.floodT = Math.max(0, this.floodT - dt);
    const el = FLOOD_T - this.floodT;
    this.floodMat.opacity = 0.42 * clamp(Math.min(el / 0.6, this.floodT / 0.8), 0, 1);
    if (!P.dead) this.hp = Math.min(this.stats.maxHp, this.hp + this.stats.maxHp * FLOOD_HEAL * dt);
    for (const e of this.enemies) if (!e.dead && !e.fixed) {
      e.frozen = Math.max(e.frozen || 0, 0.2);
      e.slow = Math.max(e.slow || 0, 0.4);
    }
    // the waves break, one after another, outward from him
    if (this.floodN < FLOOD_WAVES.length && el >= FLOOD_WAVES[this.floodN]) {
      this.floodN++;
      this.src = 'ult';
      for (const e of this.query(P.x, P.z, FLOOD_R).slice()) {
        if (e.dead) continue;
        const dx = e.x - P.x, dz = e.z - P.z, d = Math.hypot(dx, dz) || 1;
        this.hit(e, FLOOD_DMG * this.stats.dmg, (dx / d) * 8, (dz / d) * 8);
      }
      if (B && B.active && !B.dead && dist2(B.x, B.z, P.x, P.z) < (FLOOD_R + B.r) ** 2) this.hitBoss(45 * this.stats.dmg);
      this.src = null;
      this.rings.spawn(P.x, P.z, FLOOD_R, 0xc8fff6, 0.8);
      this.rings.spawn(P.x, P.z, FLOOD_R * 0.6, NEREUS_SEA, 0.6);
      this.particles.burst(P.x, 0.6, P.z, 0xc8fff6, 30, 10, 0.16, 0.7, 2);
      this.shake = Math.max(this.shake, 0.35);
      this.app.sfx.play('boom');
    }
    if (this.floodT <= 0) this.floodFx.visible = false;
  }

  // Nereus's Whirlpool: it opens in the thickest crowd near him and drags it in, round and round, then
  // closes on it. (Its water: made once and kept)
  openWhirl(x, z) {
    if (!this.whirlFx) {
      this.whirlMat = new THREE.MeshBasicMaterial({ color: NEREUS_SEA, transparent: true, opacity: 0.45, depthWrite: false, side: THREE.DoubleSide });
      const g = new THREE.Group();
      for (let i = 0; i < 3; i++) g.add(new THREE.Mesh(new THREE.RingGeometry(1.5 + i * 2, 2.2 + i * 2, 40, 1, i * 1.3, TAU * 0.7).rotateX(-Math.PI / 2), this.whirlMat));
      this.whirlFx = g;
      this.scene.add(g);
    }
    this.whirl = { x, z, t: WHIRL_T };
    this.whirlFx.visible = true;
    this.whirlFx.position.set(x, 0.07, z);
    this.rings.spawn(x, z, WHIRL_R, 0xc8fff6, 0.4);
    this.app.sfx.play('zap');
  }
  closeWhirl() {
    const W = this.whirl, B = this.boss;
    this.whirl = null;
    if (this.whirlFx) this.whirlFx.visible = false;
    if (!W) return;
    this.src = 'trait';
    for (const e of this.query(W.x, W.z, WHIRL_R * 0.6).slice()) if (!e.dead && !e.fixed) this.hit(e, WHIRL_DMG * this.stats.dmg, 0, 0);
    if (B && B.active && !B.dead && dist2(B.x, B.z, W.x, W.z) < (WHIRL_R * 0.6 + B.r) ** 2) this.hitBoss(20 * this.stats.dmg);
    this.src = null;
    this.rings.spawn(W.x, W.z, WHIRL_R * 0.6, NEREUS_SEA, 0.45);
    this.particles.burst(W.x, 0.8, W.z, 0xc8fff6, 26, 8, 0.15, 0.6, 3);
    this.app.sfx.play('zap');
  }

  // Merope's True Reflection: a likeness of her left where she stood (her model as it stood, every
  // part in one see-through lilac); the foes near it turn to it, and when it bursts it strikes them
  // and throws them back
  formReflection() {
    const P = this.player;
    // (solid lilac seen through, not added light: added light vanished on a bright floor such as Earth’s sand)
    if (!this.reflMat) this.reflMat = new THREE.MeshBasicMaterial({ color: MEROPE, transparent: true, opacity: 0.6, depthWrite: false, side: THREE.DoubleSide });
    const g = Models.cloneHero(this.hero.group, true);
    g.traverse((o) => {
      if (o.isMesh) o.material = this.reflMat;
      else if (o.isPoints || o.isSprite || o.isLine) o.visible = false;
    });
    g.visible = true;
    g.position.set(P.x, P.y || 0, P.z);
    g.rotation.y = P.yaw;
    this.scene.add(g);
    this.lure = { x: P.x, z: P.z, t: REFLECT_T, fx: g };
    this.rings.spawn(P.x, P.z, REFLECT_LURE, MEROPE, 0.5);
    this.rings.spawn(P.x, P.z, 1.4, 0xffffff, 0.3);
    this.particles.burst(P.x, 1.2, P.z, MEROPE, 14, 3, 0.12, 0.5, 1);
    this.app.sfx.play('zap');
  }
  burstReflection() {
    const L = this.lure, B = this.boss;
    this.dropReflection();
    this.src = 'trait';
    for (const e of this.query(L.x, L.z, REFLECT_R).slice()) {
      if (e.dead || e.fixed) continue;
      const dx = e.x - L.x, dz = e.z - L.z, d = Math.hypot(dx, dz) || 1;
      this.hit(e, REFLECT_DMG * this.stats.dmg, (dx / d) * 6, (dz / d) * 6);
    }
    if (B && B.active && !B.dead && dist2(B.x, B.z, L.x, L.z) < (REFLECT_R + B.r) ** 2) this.hitBoss(25 * this.stats.dmg);
    this.src = null;
    this.rings.spawn(L.x, L.z, REFLECT_R, MEROPE, 0.45);
    this.rings.spawn(L.x, L.z, REFLECT_R * 0.6, 0xffffff, 0.3);
    this.particles.burst(L.x, 1, L.z, MEROPE, 30, 8, 0.15, 0.6, 3);
    this.app.sfx.play('zap');
  }
  dropReflection() {
    if (!this.lure) return;
    this.scene.remove(this.lure.fx); // (its parts share the hero's own geometry: nothing to free)
    this.lure = null;
  }

  huntersVolley() {
    this.src = 'ult';
    if (!this.arrowFx) this.arrowFx = Orion.makeArrows(this.scene, 32);
    const P = this.player, B = this.boss;
    const near = this.enemies.filter((e) => !e.dead && !e.under && dist2(e.x, e.z, P.x, P.z) < 18 * 18);
    const bossIn = B && B.active && !B.dead && dist2(B.x, B.z, P.x, P.z) < 20 * 20;
    this.volley = [];
    for (let i = 0; i < VOLLEY_N; i++) {
      const tgt = bossIn && (i % 4 === 0 || !near.length) ? B : near.length ? near[i % near.length] : null;
      const x = tgt ? tgt.x : P.x + rand(-8, 8), z = tgt ? tgt.z : P.z + rand(-8, 8);
      this.volley.push({ tgt, x, z, t: 0, delay: 0.35 + i * 0.07 });
    }
    this.app.flash(0.2);
    this.app.ui.banner('HUNTER\'S VOLLEY', 'Arrows of light fall on your prey', 1.3);
    this.app.sfx.play('flash');
  }
  updateVolley(dt) {
    const B = this.boss;
    for (const A of this.volley) {
      A.t += dt;
      // (it follows its foe until it lands)
      if (A.tgt && !A.tgt.dead && A.t < A.delay) {
        A.x = A.tgt.x;
        A.z = A.tgt.z;
      }
      if (!A.done && A.t >= A.delay) {
        A.done = true;
        this.src = 'ult';
        if (A.tgt === B && B && B.active && !B.dead) this.hitBoss(30);
        for (const e of this.query(A.x, A.z, 1.6).slice()) if (!e.dead) this.hit(e, 55, 0, 0);
        this.particles.burst(A.x, 0.4, A.z, Orion.STAR, 8, 4, 0.12, 0.35, 1);
      }
    }
    if (this.arrowFx) this.arrowFx.update(this.volley);
    if (this.volley.every((A) => A.done)) {
      this.volley = null;
      if (this.arrowFx) this.arrowFx.update([]);
    }
  }

  // a Syndicate hunter's snare: iron jaws on the ground (four out at most: the oldest goes); a hero who
  // steps in one is held a moment and bitten (a Light Step breaks free)
  laySnare(x, z, by) {
    const rr = Math.hypot(x, z);
    if (rr > ARENA_R - 2) {
      x *= (ARENA_R - 2) / rr;
      z *= (ARENA_R - 2) / rr;
    }
    if (this.obstacles.some((o) => dist2(o.x, o.z, x, z) < (o.r + 1) * (o.r + 1))) return;
    this.snares = this.snares || [];
    if (this.snares.length >= SNARE_MAX) this.snares.shift();
    this.snares.push({ x, z, t: 0, sprung: 0 });
    if (by) this.particles.burst(by.x, 0.6, by.z, Orion.SNARE, 4, 2, 0.1, 0.35, 1);
  }
  updateSnares(dt) {
    const P = this.player;
    this.rootT = Math.max(0, (this.rootT || 0) - dt);
    for (const S of this.snares) {
      S.t += dt;
      if (S.sprung) {
        S.sprung += dt;
        continue;
      }
      // (it arms after a moment: long enough to see it land and step aside)
      if (S.t > 0.6 && !P.dead && this.phase === 'play' && !(P.invuln > 0) && dist2(P.x, P.z, S.x, S.z) < (Orion.SNARE_R + 0.3) ** 2) {
        S.sprung = 0.001;
        this.rootT = SNARE_ROOT;
        this.damagePlayer(SNARE_DMG, 'A hunter\'s snare');
        this.particles.burst(S.x, 0.4, S.z, Orion.SNARE, 14, 4, 0.12, 0.4, 2);
        this.app.sfx.play('hit');
      }
    }
    this.snares = this.snares.filter((S) => (S.sprung ? S.sprung < 0.4 : S.t < SNARE_LIFE));
  }

  // the binders' chain: closer than its width to the line between the first two binders, it burns
  // and slows the hero (it only holds while they are near enough to each other, and have arrived)
  updateChain(dt) {
    this.chainSlow = (this.chainSlow || 0) - dt;
    this.chainCd = (this.chainCd || 0) - dt;
    const a = this.binders[0], b = this.binders[1];
    this.chainOn = !!(a && b && a.spawnT > 0.6 && b.spawnT > 0.6 && dist2(a.x, a.z, b.x, b.z) < 22 * 22);
    if (!this.chainOn || this.phase !== 'play') return;
    const P = this.player;
    const vx = b.x - a.x, vz = b.z - a.z, L2 = vx * vx + vz * vz || 1;
    const k = clamp(((P.x - a.x) * vx + (P.z - a.z) * vz) / L2, 0, 1);
    const cx = a.x + vx * k, cz = a.z + vz * k, w = Maldek.CHAIN_W + 0.35;
    if (this.chainCd <= 0 && !P.dead && dist2(P.x, P.z, cx, cz) < w * w) {
      this.chainCd = 0.9;
      this.chainSlow = 1;
      this.damagePlayer(CHAIN_DMG, 'A binders\' chain');
      this.particles.burst(P.x, 1, P.z, Maldek.GHOST, 10, 4, 0.12, 0.45, 2);
    }
  }

  // The echoes of Maldek's dead (the second stage): up to two wander the shard at once. Standing by
  // one fills its ring (it fades a little while the hero is away); set free, it rises into the dark,
  // mends the hero a little and its light throws the Remnant back. The shades are drawn to the
  // living: from the fourth echo on, each brings two.
  updateEchoes(dt) {
    const P = this.player, need = this.def.obj.need;
    const waiting = this.echoes.filter((E) => !E.rise).length;
    if (this.phase === 'play' && !this.finalSpawned && this.echoesFreed + waiting < need && waiting < ECHO_AT_ONCE && this.t >= this.echoNext) {
      // somewhere open, a fair walk from the hero
      let x = 0, z = 0;
      for (let k = 0; k < 24; k++) {
        const a = rand(0, TAU), r = rand(9, 15);
        x = P.x + Math.cos(a) * r;
        z = P.z + Math.sin(a) * r;
        const rr = Math.hypot(x, z);
        if (rr > ARENA_R - 6) {
          x *= (ARENA_R - 6) / rr;
          z *= (ARENA_R - 6) / rr;
        }
        if (!this.obstacles.some((o) => dist2(o.x, o.z, x, z) < (o.r + 2.5) * (o.r + 2.5))) break;
      }
      this.echoes.push({ x, z, k: 0, rise: 0, age: 0, ph: rand(0, TAU) });
      this.echoNext = this.t + ECHO_GAP[this.echoesFreed < 2 ? 0 : 1];
      if (!this.echoesFreed && !waiting) this.app.ui.banner('AN ECHO OF MALDEK', 'Stand by it until it is free: its light shields you', 2.2);
      // (from a fair way off, like the corsairs a Sentinel tower calls: shades that rise beside a hero
      // standing by an echo killed slow heroes; measured with tools/balance-bot.js against Venus's V2)
      if (this.echoesFreed >= 3) {
        const a = rand(0, TAU);
        for (let i = 0; i < 2; i++) this.spawn('shade', x + Math.cos(a + i * 0.5) * 15, z + Math.sin(a + i * 0.5) * 15);
      }
      this.app.sfx.play('portal');
    }
    for (const E of this.echoes) {
      E.age += dt;
      if (E.rise) {
        E.rise += dt / 1.6;
        continue;
      }
      // it wanders slowly where it fell
      E.ph += dt * 0.35;
      const nx = E.x + Math.cos(E.ph) * 0.45 * dt, nz = E.z + Math.sin(E.ph) * 0.45 * dt;
      if (Math.hypot(nx, nz) < ARENA_R - 5) {
        E.x = nx;
        E.z = nz;
      }
      const on = (E.on = !P.dead && this.phase === 'play' && dist2(P.x, P.z, E.x, E.z) < Maldek.ECHO_R * Maldek.ECHO_R);
      E.k = clamp(E.k + (on ? dt / ECHO_DWELL : -dt * 0.05), 0, 1);
      if (on && Math.random() < dt * 10) this.particles.burst(E.x + rand(-2, 2), 0.3, E.z + rand(-2, 2), Maldek.GHOST, 1, 0.6, 0.1, 0.8, 5);
      if (E.k >= 1) this.echoFreed(E);
    }
    this.echoes = this.echoes.filter((E) => !E.rise || E.rise < 1);
  }

  echoFreed(E) {
    E.rise = 0.001;
    E.on = false;
    this.echoesFreed++;
    const need = this.def.obj.need;
    this.particles.burst(E.x, 1.2, E.z, Maldek.GHOST, 40, 9, 0.2, 1, 5);
    this.rings.spawn(E.x, E.z, 6, Maldek.GHOST, 0.6);
    // its light throws the Remnant back, and mends the hero a little
    for (const o of this.query(E.x, E.z, 6).slice()) {
      if (o.dead) continue;
      const ox = o.x - E.x, oz = o.z - E.z, od = Math.hypot(ox, oz) || 0.1;
      this.hit(o, 25, (ox / od) * 9, (oz / od) * 9);
    }
    this.hp = Math.min(this.stats.maxHp, this.hp + this.stats.maxHp * 0.06);
    this.app.sfx.play('rare');
    if (this.echoesFreed >= need) this.app.ui.banner(`ALL ${need} ECHOES ARE FREE`, 'Something vast has noticed…', 2.2);
    else if (this.echoesFreed % 3 === 0) this.app.ui.banner(`${this.echoesFreed} OF ${need} ARE FREE`, 'They rise, and are gone', 1.6);
  }

  // the legendary heroes' gifts, every frame: Kael's sunfire scorches foes beside him once a
  // second; Sera's Undertow shows as a slow ring of sea-light (its pull is in the foes' movement);
  // Vesper's Evening Star falls on the toughest foe near her every few seconds
  updateTrait(dt) {
    if (!this.trait || this.phase !== 'play' || this.player.dead) {
      if (this.lure) this.dropReflection();
      if (this.whirl) this.closeWhirl();
      return;
    }
    const P = this.player;
    // Torin's Kindling: his fire grows hotter each second he goes unhurt (a hit cools it by half: damagePlayer)
    if (this.trait === 'kindling') {
      const was = this.kindle || 0;
      this.kindle = Math.min(KINDLE_MAX, was + KINDLE_RATE * dt);
      if (was < KINDLE_MAX && this.kindle >= KINDLE_MAX) this.app.ui.multikill('WHITE HEAT', null, 0.9);
    }
    // Ysra's Ember Trail: an ember falls every few steps she runs and burns for a while; every foe on one
    // burns too. (A pool of embers made once and reused, the oldest first)
    if (this.trait === 'embers') {
      if (!this.embers) {
        const geo = new THREE.CircleGeometry(EMBER_R, 18).rotateX(-Math.PI / 2);
        this.embers = Array.from({ length: EMBER_MAX }, () => {
          const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: 0xff8a3a, transparent: true, opacity: 0, depthWrite: false }));
          mesh.position.y = 0.04;
          mesh.visible = false;
          this.scene.add(mesh);
          return { mesh, x: 0, z: 0, life: 0 };
        });
        this.emberAt = 0;
        this.emberLX = P.x;
        this.emberLZ = P.z;
        this.emberRun = 0;
      }
      this.emberRun += Math.hypot(P.x - this.emberLX, P.z - this.emberLZ);
      this.emberLX = P.x;
      this.emberLZ = P.z;
      if (this.emberRun >= EMBER_STEP) {
        this.emberRun = 0;
        const E = this.embers[this.emberAt];
        this.emberAt = (this.emberAt + 1) % EMBER_MAX;
        E.x = P.x;
        E.z = P.z;
        E.life = EMBER_LIFE;
        E.mesh.position.set(P.x, 0.04, P.z);
        E.mesh.visible = true;
      }
      this.emberTick = (this.emberTick ?? EMBER_TICK) - dt;
      const burn = this.emberTick <= 0;
      if (burn) this.emberTick = EMBER_TICK;
      for (const E of this.embers) {
        if (E.life <= 0) continue;
        E.life -= dt;
        E.mesh.material.opacity = 0.45 * clamp(E.life / EMBER_LIFE, 0, 1);
        if (E.life <= 0) E.mesh.visible = false;
        else if (burn) {
          this.src = 'trait';
          for (const e of this.query(E.x, E.z, EMBER_R)) if (!e.dead && !e.fixed) this.hit(e, EMBER_DMG * this.stats.dmg, 0, 0);
          this.src = null;
        }
      }
      return;
    }
    // Nereus's Whirlpool: every few seconds (when there is a crowd) it opens in the thickest one near him,
    // drags it in for a while, round and round, then closes on it
    if (this.trait === 'whirlpool') {
      const W = this.whirl;
      if (W) {
        W.t -= dt;
        for (const e of this.query(W.x, W.z, WHIRL_R)) {
          if (e.dead || e.fixed || e.under) continue;
          const dx = W.x - e.x, dz = W.z - e.z, d = Math.hypot(dx, dz) || 1, st = Math.min(d, WHIRL_PULL * dt);
          e.x += (dx / d) * st - (dz / d) * st * 0.6;
          e.z += (dz / d) * st + (dx / d) * st * 0.6;
        }
        this.whirlFx.rotation.y += dt * 3;
        this.whirlMat.opacity = 0.35 + 0.15 * Math.sin(this.clock * 6);
        if (W.t <= 0) this.closeWhirl();
        return;
      }
      this.whirlT = (this.whirlT ?? 3) - dt;
      if (this.whirlT > 0) return;
      let best = null, bn = 0;
      for (const e of this.query(P.x, P.z, WHIRL_REACH)) {
        if (e.dead || e.fixed || e.under) continue;
        const n = this.query(e.x, e.z, 4).length;
        if (n > bn) {
          bn = n;
          best = e;
        }
      }
      if (!best || bn < 3) {
        this.whirlT = 0.5;
        return;
      }
      this.whirlT = WHIRL_EVERY;
      this.openWhirl(best.x, best.z);
      return;
    }
    // Merope's True Reflection: every few seconds (when foes are near) a likeness of her forms where
    // she stands; the foes near it turn to it, it flickers quicker and quicker, then bursts
    if (this.trait === 'reflection') {
      this.reflT = (this.reflT ?? 3) - dt;
      const L = this.lure;
      if (L) {
        L.t -= dt;
        const k = 1 - L.t / REFLECT_T;
        this.reflMat.opacity = 0.45 + 0.3 * Math.abs(Math.sin(this.clock * (3 + k * 9)));
        if (L.t <= 0) this.burstReflection();
        return;
      }
      if (this.reflT > 0) return;
      let near = false;
      for (const e of this.query(P.x, P.z, REFLECT_LURE)) if (!e.dead && !e.fixed) near = true;
      if (!near) {
        this.reflT = 0.5;
        return;
      }
      this.reflT = REFLECT_EVERY;
      this.formReflection();
      return;
    }
    // Selen's Mirror Ward: a ring of moonlight round her while it stands; it forms again after a hit
    if (this.trait === 'mirror') {
      if (!this.mirrorFx) {
        // (soft: a bright ring at her waist washed the close camera out)
        const mat = new THREE.MeshBasicMaterial({ color: 0xffe2a8, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
        this.mirrorFx = new THREE.Mesh(new THREE.TorusGeometry(1.05, 0.032, 6, 40), mat);
        this.mirrorFx.rotation.x = Math.PI / 2;
        this.scene.add(this.mirrorFx);
      }
      if (!this.mirrorUp) {
        this.mirrorT = (this.mirrorT ?? 2) - dt;
        if (this.mirrorT <= 0) {
          this.mirrorUp = true;
          this.rings.spawn(P.x, P.z, 1.6, 0xffe8b0, 0.3);
          this.app.sfx.play('zap');
        }
      }
      const fx = this.mirrorFx;
      fx.position.set(P.x, 0.95, P.z);
      fx.material.opacity = this.mirrorUp ? 0.34 + Math.sin(this.clock * 4) * 0.08 : 0;
      return;
    }
    // Vael's Twin Moons: every few seconds the two little moons pulse round Vael, burning and throwing
    // back every foe close by (a boss in reach takes a little too)
    if (this.trait === 'twins') {
      this.twinT = (this.twinT ?? 3) - dt;
      if (this.twinT > 0) return;
      this.twinT = TWIN_EVERY;
      this.src = 'trait';
      for (const e of this.query(P.x, P.z, TWIN_R).slice()) {
        if (e.dead || e.fixed) continue;
        const dx = e.x - P.x, dz = e.z - P.z, d = Math.hypot(dx, dz) || 1;
        this.hit(e, 36 * this.stats.dmg, (dx / d) * TWIN_PUSH, (dz / d) * TWIN_PUSH);
      }
      const B = this.boss;
      if (B && B.active && !B.dead && dist2(B.x, B.z, P.x, P.z) < (TWIN_R + B.r) ** 2) this.hitBoss(16 * this.stats.dmg);
      this.src = null;
      this.rings.spawn(P.x, P.z, TWIN_R, 0x9fd8ff, 0.45);
      this.rings.spawn(P.x, P.z, TWIN_R * 0.7, 0xdcd6e8, 0.35);
      this.app.sfx.play('zap');
      return;
    }
    // Rigel's Hunter's Mark: every few seconds he marks the toughest foe near him (a boss in reach
    // above all); it takes more from everything while marked
    if (this.trait === 'mark') {
      if (!this.markFx) this.markFx = Orion.makeMark(this.scene);
      this.markT = Math.max(0, (this.markT || 0) - dt);
      if (this.marked && (this.marked.dead || this.markT <= 0)) this.marked = null;
      this.markCd = (this.markCd ?? 1.5) - dt;
      if (this.markCd > 0) return;
      const B = this.boss;
      let best = B && B.active && !B.dead && dist2(B.x, B.z, P.x, P.z) < MARK_R * MARK_R ? B : null;
      if (!best) for (const e of this.query(P.x, P.z, MARK_R)) if (!e.dead && !e.under && !e.fixed && (!best || e.hp > best.hp)) best = e;
      if (!best) {
        this.markCd = 0.5;
        return;
      }
      this.markCd = MARK_EVERY;
      this.marked = best;
      this.markT = MARK_TIME;
      this.rings.spawn(best.x, best.z, 2.2, Orion.SNARE, 0.4);
      this.app.sfx.play('zap');
      return;
    }
    // Tarn's Wayfinder: every few seconds another shard of Maldek joins the ring round him
    if (this.trait === 'wayfinder') {
      if (!this.wayFx) this.wayFx = Maldek.makeWayShards(this.scene, WAY_MAX);
      this.wayShards = this.wayShards || 0;
      if (this.wayShards < WAY_MAX) {
        this.wayT = (this.wayT ?? 3) - dt;
        if (this.wayT <= 0) {
          this.wayT = WAY_EVERY;
          this.wayShards++;
          this.particles.burst(P.x, 1.2, P.z, Maldek.VIOLET, 8, 3, 0.1, 0.4, 1);
        }
      }
      return;
    }
    if (this.trait === 'evening') {
      this.starT = (this.starT ?? 2) - dt;
      if (this.starT > 0) return;
      // the toughest foe within reach (a boss in reach above all)
      const B = this.boss, bossNear = B && B.active && !B.dead && dist2(B.x, B.z, P.x, P.z) < EVENING_R * EVENING_R;
      let best = null;
      if (!bossNear) for (const e of this.query(P.x, P.z, EVENING_R)) if (!e.dead && !e.under && (!best || e.hp > best.hp)) best = e;
      if (!bossNear && !best) {
        this.starT = 0.5;
        return;
      }
      this.starT = EVENING_EVERY;
      const tx = bossNear ? B.x : best.x, tz = bossNear ? B.z : best.z;
      this.src = 'trait';
      if (bossNear) this.hitBoss(55);
      else this.hit(best, 70, 0, 0);
      for (const e of this.query(tx, tz, 2.4).slice()) if (!e.dead && e !== best) this.hit(e, 22, 0, 0);
      // the star: a streak of light falling, a ring where it lands
      for (let k = 0; k < 6; k++) this.particles.burst(tx, 1 + k * 1.3, tz, 0xffd8e0, 3, 0.4, 0.2, 0.25 + k * 0.03, -6);
      this.particles.burst(tx, 0.6, tz, 0xff9ab0, 26, 7, 0.16, 0.6, 3);
      this.rings.spawn(tx, tz, 3, 0xff9ab0, 0.45);
      this.app.sfx.play('zap');
      return;
    }
    if (this.trait === 'sunforged') {
      this.scorchT -= dt;
      if (this.scorchT > 0) return;
      this.scorchT = 1;
      this.src = 'trait';
      let n = 0;
      for (const e of this.query(P.x, P.z, 2.8).slice()) {
        if (e.dead) continue;
        this.hit(e, 9 * this.stats.dmg, 0, 0);
        n++;
      }
      if (n) this.particles.burst(P.x, 0.5, P.z, 0xffb347, 10, 5, 0.12, 0.45, 2);
    }
    if (this.trait === 'undertow') {
      if (!this.undertowRing) {
        // twelve arcs of sea-light at the Undertow's reach
        const g = new THREE.Group();
        const m = new THREE.MeshBasicMaterial({ color: glow(0x5ff0d0, 1.3), transparent: true, opacity: 0.2, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
        for (let i = 0; i < 12; i++) g.add(new THREE.Mesh(new THREE.RingGeometry(UNDERTOW_R - 0.1, UNDERTOW_R, 10, 1, (i / 12) * TAU, TAU / 20).rotateX(-Math.PI / 2), m));
        this.scene.add(g);
        this.undertowRing = g;
        this.undertowMat = m;
      }
      this.undertowRing.position.set(P.x, 0.06, P.z);
      this.undertowRing.rotation.y += dt * 0.4;
      this.undertowMat.opacity = 0.16 + Math.sin(this.clock * 2) * 0.05;
    }
  }

  solarFlash(intro) {
    this.src = 'ult';
    const P = this.player;
    for (const e of this.enemies) {
      if (!e.dead && dist2(e.x, e.z, P.x, P.z) < 30 * 30) {
        if (intro) this.kill(e, false);
        else this.hit(e, 99999, 0, 0);
      }
    }
    if (this.boss && this.boss.active) this.hitBoss(320);
    this.rings.spawn(P.x, P.z, 26, 0xfff2c0, 0.8);
    this.rings.spawn(P.x, P.z, 14, 0xffffff, 0.5);
    this.particles.burst(P.x, 1.2, P.z, 0xfff2c0, 60, 16, 0.22, 0.9, 4);
    this.shake = 1;
    this.app.flash(1);
    this.app.sfx.play('flash');
    if (!intro) this.app.ui.banner('SOLAR FLASH', '', 1.2);
  }

  // ---------------------------------------------------------------- enemies
  director(dt) {
    // (a star's trial brings its own foes, and no elites, events or power-ups)
    if (this.special && this.special.director) return this.special.director(dt);
    const d = this.def, waves = this.wavesOverride || d.waves; // (another realm brings its own swarm)
    let w = waves[0];
    for (const x of waves) if (this.t >= x.t) w = x;
    const duelOn = !!(this.duel && this.duel.on);
    if (!duelOn) this.spawnRate(dt, w.rate, w.mix);
    // during a duel the stage's events pass by unseen (none are saved up for later)
    while (this.eventIdx < d.events.length && this.t >= d.events[this.eventIdx].t) {
      const ev = d.events[this.eventIdx++];
      if (!duelOn) this.runEvent(ev);
    }
    if (d.obj.type === 'boss' && !this.finalSpawned && this.t >= d.obj.at && !(this.boss && !this.boss.dead)) {
      this.finalSpawned = true;
      this.spawnBoss(d.obj.boss || 'mothership');
    }
    if (d.solar && !(this.boss && !this.boss.dead)) {
      this.ringT = (this.ringT ?? 3) - dt;
      if (this.ringT <= 0) {
        this.ringT = Math.max(3.4, 5.8 - this.t / 40);
        this.spawnFireRing(0, 0, this.t > 40 ? 2 : 3, 6.5 + this.t / 50);
        this.rings.spawn(0, 0, 3, 0xffd27a, 0.5);
      }
      this.flareT = (this.flareT ?? 10) - dt;
      if (this.flareT <= 0 && !this.twists.laserShot) {
        this.flareT = rand(8, 11);
        this.twists.fireLaser({ x: 0, z: 0 });
      }
    }
    // a mini-boss partway through
    if (d.mini && !this.miniSpawned && this.t >= d.mini.at && !(this.boss && !this.boss.dead)) {
      this.miniSpawned = true;
      this.spawnBoss(d.mini.kind, true);
    }
    if (this.t >= this.nextElite && !this.boss) {
      this.nextElite = Math.max(this.nextElite + this.diff.elite, this.t + this.diff.elite * 0.5);
      this.spawnElite();
    }
    // a situational power-up every 16-24 s
    this.powerT -= this.duel && this.duel.on ? dt * 0.6 : dt;
    if (this.powerT <= 0) {
      this.powerT = rand(16, 24) * this.powerMul;
      const [id, why] = this.choosePower();
      this.spawnPower(id, why);
    }
  }

  // ---------------------------------------------------------------- situational power-ups
  // reads the scene and picks what would help most right now
  choosePower() {
    const P = this.player, hpR = this.hp / this.stats.maxHp;
    const crowd = this.query(P.x, P.z, 6).length;
    const B = this.boss;
    if (this.beacon && this.beacon.hp / this.beacon.max < 0.45) return ['mend', 'The beacon is failing'];
    if (hpR < 0.35) return [Math.random() < 0.5 ? 'shield' : 'mend', 'Your light is fading'];
    if (crowd >= 14) return [Math.random() < 0.6 ? 'shockwave' : 'stasis', 'Surrounded'];
    if (B && B.active && !B.dead) return [Math.random() < 0.5 ? 'overdrive' : 'frenzy', 'Boss fight'];
    if (this.pickups.filter((p) => p.kind === 'xp' && !p.mag).length > 30) return [Math.random() < 0.6 ? 'vacuum' : 'haste', 'Light everywhere'];
    return [pick(['haste', 'overdrive', 'frenzy', 'stasis']), ''];
  }

  // drop it a few steps away, on the side away from the crowd: reaching it is a small choice
  spawnPower(id, why, x, z) {
    const P = this.player;
    if (x === undefined) {
      let cx = 0, cz = 0;
      for (const e of this.query(P.x, P.z, 9)) {
        cx += e.x - P.x;
        cz += e.z - P.z;
      }
      const a = cx || cz ? Math.atan2(-cx, -cz) + rand(-0.6, 0.6) : rand(0, TAU);
      const r = rand(5, 7);
      x = P.x + Math.sin(a) * r;
      z = P.z + Math.cos(a) * r;
      const rr = Math.hypot(x, z);
      if (rr > ARENA_R - 3) {
        x *= (ARENA_R - 3) / rr;
        z *= (ARENA_R - 3) / rr;
      }
    }
    const pk = { kind: 'power', id, x, z, t: 0, mag: false, sp: 0 };
    this.pickups.push(pk);
    const U = POWERUPS[id];
    this.rings.spawn(x, z, 2.4, new THREE.Color(U.color).getHex(), 0.6);
    // (its line waits while a banner or the controls card is up, and is let go once the power is taken or fading:
    // over a new player's controls card it hid the card's words, 2026-12-12)
    const line = `${why ? why + ' · ' : ''}<b style="color:${U.color}">${U.icon} ${U.name}</b> appeared, grab it!`;
    this.app.ui.whenFree(() => this.app.mission === this && !pk.done && pk.t < 9 && this.app.ui.toast(line, 2.4));
  }

  activatePower(id) {
    const U = POWERUPS[id], P = this.player;
    this.src = 'power';
    const col = new THREE.Color(U.color).getHex();
    this.rings.spawn(P.x, P.z, 4, col, 0.5);
    this.particles.burst(P.x, 1.2, P.z, col, 26, 7, 0.14, 0.6, 3);
    this.kick(0.07);
    this.app.sfx.play('evolve');
    this.app.ui.banner(U.icon + ' ' + U.name.toUpperCase(), U.desc, 1.3);
    if (U.dur > 0) this.powers[id] = U.dur;
    if (id === 'shockwave') {
      for (const e of this.query(P.x, P.z, 8.5).slice()) {
        if (e.dead) continue;
        const ex = e.x - P.x, ez = e.z - P.z, ed = Math.hypot(ex, ez) || 1;
        if (ed < 8.5) this.hit(e, 45, (ex / ed) * 16, (ez / ed) * 16);
      }
      const B = this.boss;
      if (B && B.active && dist2(B.x, B.z, P.x, P.z) < 10 * 10) this.hitBoss(60);
      this.rings.spawn(P.x, P.z, 9, 0xffffff, 0.5);
      this.shake = Math.max(this.shake, 0.6);
      this.app.sfx.play('boom');
    }
    if (id === 'vacuum') {
      // every light on the field flies to you
      for (const p of this.pickups) if (p.kind === 'xp' || p.kind === 'cry') p.mag = true;
      this.app.sfx.play('vortex');
    }
    if (id === 'mend') {
      this.hp = Math.min(this.stats.maxHp, this.hp + this.stats.maxHp * 0.4);
      if (this.beacon) this.beacon.hp = Math.min(this.beacon.max, this.beacon.hp + this.beacon.max * 0.3);
    }
  }

  // golden elites carry a treasure chest
  spawnElite() {
    const P = this.player;
    const a = Math.random() * TAU;
    const [early, late] = this.def.elites || ['scaleling', 'brute'];
    const type = this.t > 60 ? late : early;
    const e = this.spawn(type, P.x + Math.sin(a) * 18, P.z + Math.cos(a) * 18);
    if (!e) return;
    e.elite = true;
    e.hp *= (type === late ? 350 : 140) / ENEMIES[type].hp;
    e.r *= 1.3;
    e.dmg *= 1.5;
    e.speed *= 0.9;
    e.xp = 12;
    e.maxHp = e.hp;
    // from stage 2 on, elites carry traits that call for a plan
    const traits = shuffle(Object.keys(AFFIXES)).slice(0, this.tier.affixes);
    e.affix = traits;
    if (traits.includes('swift')) e.speed *= 1.45;
    if (traits.includes('shielded')) e.shell = e.hp * 0.4;
    if (traits.includes('regen')) e.regen = true;
    if (traits.includes('burning')) e.burning = true;
    const names = traits.map((k) => AFFIXES[k].name.toUpperCase());
    this.app.ui.banner(['GOLDEN ELITE', ...names].join(' · '), traits.length ? AFFIXES[traits[0]].tip : 'Defeat it for a treasure chest', 2.2);
    this.app.sfx.play('alarm');
  }

  spawnRate(dt, rate, mix) {
    if (this.noSpawn) return;
    // pressure keeps building through the mission, and harder modes spawn more
    if (this.phase === 'play') rate *= this.diff.spawn * this.tier.spawn * (1 + this.t / 240);
    if (this.spawnMul != null) rate *= this.spawnMul; // (a lighter swarm while the black sun wakes)
    this.spawnAcc += rate * dt;
    const cap = this.boss && !this.boss.dead ? 55 : this.maxEnemies;
    while (this.spawnAcc >= 1) {
      this.spawnAcc -= 1;
      if (this.enemies.length >= cap) {
        this.spawnAcc = 0;
        break;
      }
      const type = weightedPick(mix);
      if (ENEMIES[type].pack) {
        // hatchlings come in a pack from one direction
        const P = this.player, a = Math.random() * TAU, r = rand(18, 22) * Math.max(1, this.camZoom);
        const cx = P.x + Math.sin(a) * r, cz = P.z + Math.cos(a) * r;
        for (let i = 0; i < ENEMIES[type].pack; i++) this.spawn(type, cx + rand(-1.5, 1.5), cz + rand(-1.5, 1.5));
      } else this.spawn(type);
    }
  }

  spawn(type, x, z) {
    if (this.duel && this.duel.on) return null; // a duel: nothing else joins the fight
    // no more than two wardens at once (more domes would hide the fight)
    if (type === 'warden' && this.wardens && this.wardens.length >= 2) type = 'corsair';
    // binders come in pairs (one chain between two), and never more than two
    const binders = type === 'binder' ? this.enemies.filter((o) => o.type === 'binder' && !o.dead).length : 0;
    if (type === 'binder' && binders >= 2) type = 'shade';
    const P = this.player;
    let raider = false;
    if (x === undefined) {
      raider = !!this.beacon && Math.random() < (this.def.raiders || 0);
      const cx = raider ? 0 : P.x, cz = raider ? 0 : P.z;
      // spawn just beyond the edge of the view, which widens with the camera
      const a = Math.random() * TAU, r = rand(19, 24) * Math.max(1, this.camZoom);
      x = cx + Math.sin(a) * r;
      z = cz + Math.cos(a) * r;
    }
    const rr = Math.hypot(x, z);
    if (rr > ARENA_R - 1.5) {
      x *= (ARENA_R - 1.5) / rr;
      z *= (ARENA_R - 1.5) / rr;
    }
    const E = ENEMIES[type];
    // enemies get tougher as the mission goes on (faster than before: power ramps quickly too)
    const tt = this.t / 160;
    const hpMul = this.def.hpMul * this.diff.hp * this.tier.hp * (1 + this.t / 95 + tt * tt);
    const en = {
      type, x, z, vx: 0, vz: 0, kx: 0, kz: 0, hp: E.hp * hpMul, maxHp: E.hp * hpMul, r: E.r,
      speed: E.speed * rand(0.9, 1.12) * (1 + this.t / 350) * this.foeSpeed, dmg: E.dmg * this.diff.dmg * this.tier.dmg * (1 + this.t / 300), xp: E.xp,
      chargeCd: rand(3, 6),
      phase: Math.random() * 10, flash: 0, cd: 0, haloCd: 0, shootCd: rand(1.5, 3),
      dead: false, raider, yaw: 0, spawnT: 0,
    };
    this.enemies.push(en);
    // a binder alone brings its partner, a little way off across the hero's line
    if (type === 'binder' && binders === 0) {
      const ax = P.x - x, az = P.z - z, al = Math.hypot(ax, az) || 1;
      this.spawn('binder', x + (-az / al) * 9, z + (ax / al) * 9);
    }
    return en;
  }

  runEvent(ev) {
    if (this.noSpawn || this.noEvents) return;
    const P = this.player;
    if (['runner', 'gemrain', 'meteors', 'pod'].includes(ev.type)) {
      this.twists.start(ev.type);
      return;
    }
    if (ev.type === 'ring') {
      for (let i = 0; i < ev.count; i++) {
        const a = (i / ev.count) * TAU;
        this.spawn(ev.enemy, P.x + Math.cos(a) * 15, P.z + Math.sin(a) * 15);
      }
      this.app.ui.banner('SWARM!', 'They are closing in', 1.6);
      this.app.sfx.play('alarm');
    } else if (ev.type === 'pack') {
      const a = Math.random() * TAU;
      for (let i = 0; i < ev.count; i++) this.spawn(ev.enemy, P.x + Math.cos(a) * 21 + rand(-2.5, 2.5), P.z + Math.sin(a) * 21 + rand(-2.5, 2.5));
      this.app.ui.banner((ENEMIES[ev.enemy].name + 's').toUpperCase() + ' INCOMING', '', 1.6);
      this.app.sfx.play('alarm');
    }
  }

  updateEnemies(dt) {
    const P = this.player;
    const B = this.beacon;
    // the Syndicate's wardens: the foes under a warden's dome take half damage (see hit)
    const W = this.wardens = [];
    for (const e of this.enemies) if (e.type === 'warden' && !e.dead) W.push(e);
    const WR2 = Venus.WARD_R * Venus.WARD_R;
    // the Remnant's binders: the first two hold a chain of ghost-light between them (see updateChain)
    const BN = this.binders = [];
    for (const e of this.enemies) if (e.type === 'binder' && !e.dead) BN.push(e);
    for (const e of this.enemies) {
      if (e.dead) continue;
      e.warded = false;
      if (W.length && e.type !== 'warden' && !e.fixed) for (const w of W) if (dist2(e.x, e.z, w.x, w.z) < WR2) {
        e.warded = true;
        break;
      }
      e.spawnT += dt;
      e.cd -= dt;
      e.haloCd -= dt;
      e.flash -= dt;
      // a fevered mender: its staff mends the foes round it every few seconds (break it first)
      if (e.type === 'mender' && this.phase === 'play') {
        e.healCd = (e.healCd ?? rand(1.5, 3)) - dt;
        if (e.healCd <= 0) {
          e.healCd = MEND_EVERY;
          let n = 0;
          for (const o of this.query(e.x, e.z, MEND_R)) {
            if (o === e || o.dead || o.fixed || o.type === 'mender' || o.hp >= o.maxHp) continue; // (never another mender: a knot of them was unkillable)
            o.hp = Math.min(o.maxHp, o.hp + o.maxHp * MEND_SHARE);
            n++;
          }
          if (n) this.rings.spawn(e.x, e.z, MEND_R, Arcturus.MEND, 0.45);
        }
      }
      if (e.fixed) {
        // a magma vent: it never moves; awake, it breeds burrowers and spits embers
        // (a shadow's anchor in a star calls nothing: quiet)
        if (!e.under && this.phase === 'play' && !e.quiet) {
          e.shootCd -= dt;
          const F = FIXED[e.type] || FIXED.vent;
          if (e.shootCd <= 0) {
            e.shootCd = rand(8.5, 11);
            for (const k of F.calls) {
              const a = rand(0, TAU);
              this.spawn(k, e.x + Math.cos(a) * 2.8, e.z + Math.sin(a) * 2.8);
            }
            this.particles.burst(e.x, F.y, e.z, F.col, 18, 6, 0.18, 0.8, 4);
          }
          if (Math.random() < dt * 3) this.particles.burst(e.x + rand(-0.3, 0.3), F.y, e.z + rand(-0.3, 0.3), F.spark, 2, 2, 0.1, 0.6, 3);
        }
        continue;
      }
      let tx = P.x, tz = P.z;
      if (e.raider && B) {
        tx = B.x;
        tz = B.z;
      }
      // (in a star's memory the wraiths hunt the lost souls, not the hero)
      const FT = this.special && this.special.foeTarget && this.special.foeTarget(e);
      if (FT) {
        tx = FT.x;
        tz = FT.z;
      } else if (this.lure && !e.raider && dist2(e.x, e.z, this.lure.x, this.lure.z) < REFLECT_LURE * REFLECT_LURE) {
        // (Merope's True Reflection: the foes near it go to it instead of her)
        tx = this.lure.x;
        tz = this.lure.z;
      }
      let dx = tx - e.x, dz = tz - e.z;
      const d = Math.hypot(dx, dz) || 1;
      dx /= d;
      dz /= d;
      let ux = dx, uz = dz;
      if (e.runner) {
        // the gilded drone flees, weaving; it escapes when its time runs out
        e.life -= dt;
        e.dropCd -= dt;
        const w = Math.sin(e.phase * 0.6) * 0.8;
        ux = -dx + -dz * w;
        uz = -dz + dx * w;
        const rr = Math.hypot(e.x, e.z);
        if (rr > ARENA_R - 5) {
          ux -= (e.x / rr) * 1.5;
          uz -= (e.z / rr) * 1.5;
        }
        const ul = Math.hypot(ux, uz) || 1;
        ux /= ul;
        uz /= ul;
        if (e.life <= 0) {
          e.dead = true;
          this.particles.burst(e.x, 1.2, e.z, 0xffc94d, 14, 5, 0.12, 0.5, 4);
          this.app.ui.toast('The gilded drone escaped…', 2);
          continue;
        }
      } else if (e.type === 'drone') {
        const want = d > 8.5 ? 1 : d < 5.5 ? -0.7 : 0;
        const s = Math.sin(e.phase * 0.35) > 0 ? 1 : -1;
        ux = dx * want - dz * 0.85 * s;
        uz = dz * want + dx * 0.85 * s;
        e.shootCd -= dt;
        if (e.shootCd <= 0 && this.phase === 'play' && Math.hypot(P.x - e.x, P.z - e.z) < 14) {
          e.shootCd = rand(2.4, 3.4);
          const a = Math.atan2(P.x - e.x, P.z - e.z);
          this.ebullets.push({ x: e.x, z: e.z, vx: Math.sin(a) * 7.5, vz: Math.cos(a) * 7.5, dmg: 7, life: 3 });
        }
      } else if (e.type === 'spitter') {
        // keeps its distance and lobs acid where you are heading
        const want = d > 10 ? 1 : d < 7 ? -0.6 : 0;
        const s = Math.sin(e.phase * 0.3) > 0 ? 1 : -1;
        ux = dx * want - dz * 0.5 * s;
        uz = dz * want + dx * 0.5 * s;
        e.shootCd -= dt;
        if (e.shootCd <= 0 && this.phase === 'play' && d < 13) {
          e.shootCd = rand(3, 4);
          this.lobs.push({ x0: e.x, z0: e.z, x1: P.x + P.vx * 0.9, z1: P.z + P.vz * 0.9, t: 0, dur: 1.1 });
          this.app.sfx.play('hit');
        }
      } else if (e.type === 'flamer') {
        // closes in, stops, its throat glows (the wind-up), then breathes a cone of fire
        const F = e.fire;
        if (!F) {
          const want = d > 4.6 ? 1 : d < 3 ? -0.5 : 0;
          ux = dx * want;
          uz = dz * want;
          e.shootCd -= dt;
          if (e.shootCd <= 0 && d < 6 && this.phase === 'play' && !e.raider) e.fire = { t: 0, a: Math.atan2(dx, dz), tick: 0 };
        } else {
          ux = uz = 0;
          F.t += dt;
          F.a = angleLerp(F.a, Math.atan2(dx, dz), 1 - Math.exp(-dt * (F.t < 0.6 ? 6 : 1.1)));
          e.yaw = F.a;
          if (F.t < 0.6) {
            e.tele = true;
            e.flash = Math.sin(F.t * 40) > 0 ? 0.05 : 0;
          } else if (F.t < 2.0) {
            e.tele = false;
            if (!F.lit) {
              F.lit = true;
              this.app.sfx.play('whoosh');
            }
            F.tick -= dt;
            if (F.tick <= 0) {
              F.tick = 0.3;
              const px = P.x - e.x, pz = P.z - e.z;
              if (px * px + pz * pz < 6.2 * 6.2 && Math.abs(angleLerp(0, Math.atan2(px, pz) - F.a, 1)) < 0.42) this.damagePlayer(e.dmg * 0.8, 'Fire breath');
            }
          } else {
            e.fire = null;
            e.tele = false;
            e.shootCd = rand(3.2, 4.6);
          }
        }
      } else if (e.type === 'walker') {
        // a Grey walker: a fair way off, it blinks: gone in a flash, and back a few steps nearer
        // (it stops short of you)
        e.shootCd -= dt;
        if (e.shootCd <= 0 && d > 5 && d < 16 && this.phase === 'play' && !e.raider) {
          e.shootCd = rand(3.5, 6);
          const step = Math.min(4.5, d - 3);
          this.particles.burst(e.x, 1, e.z, 0x8ff6ff, 6, 3, 0.1, 0.4, 3);
          e.x += dx * step;
          e.z += dz * step;
          this.particles.burst(e.x, 1, e.z, 0xdffcff, 8, 4, 0.12, 0.45, 3);
        }
      } else if (e.type === 'corsair') {
        // a Syndicate corsair: from a fair way off it darts forward on its disc
        const S = e.surge;
        if (!S) {
          e.shootCd -= dt;
          if (e.shootCd <= 0 && d > 5 && d < 14 && this.phase === 'play' && !e.raider) {
            e.surge = { t: 0, dx, dz };
            this.particles.burst(e.x, 0.3, e.z, 0x9a8cff, 6, 3, 0.1, 0.35, 1);
          }
        } else {
          S.t += dt;
          ux = S.dx;
          uz = S.dz;
          if (Math.random() < dt * 30) this.particles.burst(e.x, 0.25, e.z, 0x9a8cff, 1, 0.5, 0.12, 0.35, 0.5);
          if (S.t > 0.5) {
            e.surge = null;
            e.shootCd = rand(4.5, 7);
          }
        }
      } else if (e.type === 'warden') {
        // a warden hangs back behind the swarm its dome shields
        const want = d > 6.5 ? 1 : d < 4.5 ? -0.6 : 0;
        const s = Math.sin(e.phase * 0.25) > 0 ? 1 : -1;
        ux = dx * want - dz * 0.4 * s;
        uz = dz * want + dx * 0.4 * s;
      } else if (e.type === 'shade') {
        // a Remnant shade: now and then it fades, and surges forward through the fade (while faded it
        // takes half damage: see hit)
        const S = e.fade;
        if (!S) {
          e.shootCd -= dt;
          if (e.shootCd <= 0 && d > 4 && d < 15 && this.phase === 'play' && !e.raider) {
            e.fade = { t: 0 };
            this.particles.burst(e.x, 1, e.z, Maldek.GHOST, 6, 2.5, 0.12, 0.45, 1.5);
          }
        } else {
          S.t += dt;
          if (S.t > 1.1) {
            e.fade = null;
            e.shootCd = rand(4, 6.5);
            this.particles.burst(e.x, 1, e.z, Maldek.GHOST, 5, 2, 0.1, 0.4, 1.5);
          }
        }
        e.faded = !!e.fade;
      } else if (e.type === 'hunter') {
        // a Syndicate hunter keeps its distance, circling, and now and then lays a snare where the
        // hero is heading
        const want = d > 10 ? 1 : d < 7 ? -0.8 : 0;
        const s = Math.sin(e.phase * 0.3) > 0 ? 1 : -1;
        ux = dx * want - dz * 0.5 * s;
        uz = dz * want + dx * 0.5 * s;
        e.shootCd -= dt;
        if (e.shootCd <= 0 && d < 16 && this.phase === 'play' && !e.raider) {
          e.shootCd = rand(6, 8.5);
          // (where the hero is heading; a hero standing still gets one a few steps off, to see and avoid)
          const still = Math.hypot(P.vx, P.vz) < 1, a = rand(0, TAU);
          this.laySnare(still ? P.x + Math.cos(a) * 2.6 : P.x + P.vx * 1.1 + rand(-1, 1), still ? P.z + Math.sin(a) * 2.6 : P.z + P.vz * 1.1 + rand(-1, 1), e);
        }
      } else if (e.type === 'binder') {
        // a binder keeps its distance and circles the hero, its partner beside it: the chain between
        // them is a fence that turns round the fight
        const want = d > 10 ? 1 : d < 7 ? -0.7 : 0;
        ux = dx * want - dz * 0.55;
        uz = dz * want + dx * 0.55;
      } else if (e.type === 'stalker' || e.type === 'dusker' || e.type === 'reaver') { // (Deimos' dust-stalkers pounce like the hive's; Saturn's reavers charge the same way)
        // stalks close, rears up (the wind-up), then pounces through where you stand
        const J = e.leap;
        if (!J) {
          e.shootCd -= dt;
          if (e.shootCd <= 0 && d < 6.5 && d > 2.2 && this.phase === 'play' && !e.raider) e.leap = { t: 0, dx, dz };
        } else {
          J.t += dt;
          if (J.t < 0.65) {
            ux = uz = 0;
            e.tele = true;
            if (J.t < 0.4) {
              J.dx = dx;
              J.dz = dz;
            }
          } else if (J.t < 0.95) {
            e.tele = false;
            ux = J.dx;
            uz = J.dz;
          } else {
            e.leap = null;
            e.tele = false;
            e.shootCd = e.type === 'reaver' ? rand(5, 7) : rand(3.2, 5); // (a reaver charges less often: it comes in numbers)
          }
        }
        e.hop = e.leap && e.leap.t >= 0.65 ? Math.sin(((e.leap.t - 0.65) / 0.3) * Math.PI) * 1.3 : 0;
      } else if (e.type === 'hivewing' || e.type === 'flare') {
        // circles on buzzing wings, then dives straight through you
        const S = e.dive;
        if (!S) {
          const want = d > 8 ? 1 : d < 5 ? -0.6 : 0;
          const s = Math.sin(e.phase * 0.3) > 0 ? 1 : -1;
          ux = dx * want - dz * 0.9 * s;
          uz = dz * want + dx * 0.9 * s;
          e.shootCd -= dt;
          if (e.shootCd <= 0 && d < 10 && this.phase === 'play' && !e.raider) e.dive = { t: 0, dx, dz };
        } else {
          S.t += dt;
          if (S.t < 0.45) {
            ux = uz = 0;
            e.tele = true;
            S.dx = dx;
            S.dz = dz;
          } else if (S.t < 1.1) {
            e.tele = false;
            ux = S.dx;
            uz = S.dz;
          } else {
            e.dive = null;
            e.tele = false;
            e.shootCd = rand(3, 4.5);
          }
        }
      } else if (e.type === 'burrower') {
        // tunnels under the dust where nothing can touch it, surfaces under you, erupts, lingers exposed
        const U = e.dig || (e.dig = { s: 'under', t: 0 });
        U.t += dt;
        if (U.s === 'under') {
          e.under = true;
          if (d < 2.2 && U.t > 1.6 && this.phase === 'play' && !e.raider) {
            U.s = 'rise';
            U.t = 0;
            this.twists.hazards.push({ x: e.x, z: e.z, r: 2.4, t: 0, delay: 0.7, dmg: 0, ring: true });
          }
          if (Math.random() < dt * 8) this.particles.burst(e.x, 0.2, e.z, this.dustColor, 2, 2, 0.12, 0.4, 1);
        } else if (U.s === 'rise') {
          ux = uz = 0;
          if (Math.random() < dt * 20) this.particles.burst(e.x + rand(-1, 1), 0.2, e.z + rand(-1, 1), 0xff7a1a, 2, 3, 0.12, 0.4, 2);
          if (U.t >= 0.7) {
            U.s = 'up';
            U.t = 0;
            e.under = false;
            if (dist2(P.x, P.z, e.x, e.z) < 2.1 * 2.1) this.damagePlayer(e.dmg * 0.85, ENEMIES[e.type].name);
            this.particles.burst(e.x, 0.4, e.z, 0xff7a1a, 18, 7, 0.18, 0.6, 4);
            this.rings.spawn(e.x, e.z, 3, 0xff7a1a, 0.4);
            for (let i = 0; i < 5; i++) {
              const a = (i / 5) * TAU + rand(0, 1);
              this.ebullets.push({ x: e.x, z: e.z, vx: Math.sin(a) * 6, vz: Math.cos(a) * 6, dmg: 6, life: 1.4 });
            }
            this.shake = Math.max(this.shake, 0.2);
          }
        } else if (U.t > 3.2) {
          U.s = 'under';
          U.t = 0;
        }
      } else if (e.type === 'exploder') {
        // runs at you, then swells and blows up
        if (!e.fuse && d < 2.0 && this.phase === 'play') e.fuse = 0.001;
        if (e.fuse) {
          ux = uz = 0;
          e.fuse += dt;
          if (e.fuse >= 0.75) {
            this.blast(e.x, e.z, 3.0, 22 * this.diff.dmg, 30);
            e.dead = true;
            continue;
          }
        }
      }
      if (e.raider && B && d < e.r + B.r + 0.2) {
        ux = uz = 0;
        if (e.cd <= 0 && this.phase === 'play') {
          e.cd = 1.0;
          B.hp -= e.dmg * 0.45;
          this.app.sfx.play('hit');
          this.particles.burst(e.x, 1, e.z, 0x8ff0ff, 4, 3, 0.1, 0.3, 1);
          if (B.hp <= 0) {
            B.hp = 0;
            this.lose('The beacon fell');
          }
        }
      }
      let sp = e.spawnT < 0.35 ? 0 : e.speed;
      if (e.type === 'burrower') sp *= e.under ? 1.6 : 0.5;
      if (e.leap) sp = e.leap.t >= 0.65 && e.leap.t < 0.95 ? 13 : 0;
      if (e.dive) sp = e.dive.t >= 0.45 && e.dive.t < 1.1 ? 13 : 0;
      if (e.surge) sp = 8.5; // (a dart, but one a hero can still step away from)
      if (e.fade) sp *= 1.7; // (a shade surges through its fade)
      // chilled by the Frost Field
      if (e.frozen > 0) {
        e.frozen -= dt;
        sp *= 1 - (e.slow || 0.3);
      }
      // the Stasis power-up slows every foe to a crawl
      if (this.powers.stasis > 0) sp *= 0.35;
      // Tethys's Council's Verdict holds a foe still a moment
      if (e.heldT > 0) {
        e.heldT -= dt;
        sp = 0;
      }
      // Selen's Earth's Shadow: every foe at half its pace
      if (this.eclipseT > 0) sp *= ECLIPSE_SLOW;
      // Sera's Undertow: the sea round her drags at every foe that comes near
      if (this.trait === 'undertow') {
        const ux = e.x - this.player.x, uz = e.z - this.player.z;
        if (ux * ux + uz * uz < UNDERTOW_R * UNDERTOW_R) sp *= 0.75;
      }
      if (e.regen && this.clock - (e.lastHit || 0) > 2) e.hp = Math.min(e.maxHp, e.hp + e.maxHp * 0.05 * dt);
      if (e.burning) {
        e.trailT = (e.trailT || 0) - dt;
        if (e.trailT <= 0) {
          e.trailT = 0.45;
          this.puddles.push({ x: e.x, z: e.z, r: 1.1, life: 2.6, tick: 0.3, fire: true });
        }
      }
      // brutes wind up (they stop and glow red), then charge in a straight line
      if ((e.type === 'brute' || e.type === 'grunner') && !e.raider && this.phase === 'play') { // (Phobos' groove-runners charge like brutes)
        e.chargeCd -= dt;
        if (!e.charge && e.chargeCd <= 0 && d < 12 && d > 3) {
          e.charge = { t: 0, dx, dz };
          this.rings.spawn(e.x, e.z, 2.2, 0xff3d3d, 0.6);
        }
        if (e.charge) {
          const C = e.charge;
          C.t += dt;
          if (C.t < 0.65) {
            sp = 0; // wind-up
            e.flash = Math.sin(C.t * 40) > 0 ? 0.05 : 0;
            e.tele = true;
          } else if (C.t < 1.1) {
            ux = C.dx;
            uz = C.dz;
            sp = 15;
            e.tele = false;
            if (Math.random() < 0.5) this.particles.burst(e.x, 0.3, e.z, this.dustColor, 2, 2, 0.12, 0.4, 0.5);
          } else {
            e.charge = null;
            e.chargeCd = rand(4, 7);
          }
        }
      }
      const k = Math.min(1, dt * ((e.charge && e.charge.t >= 0.65) || (e.leap && e.leap.t >= 0.65) || (e.dive && e.dive.t >= 0.45) || e.surge ? 14 : 5));
      e.vx += (ux * sp - e.vx) * k;
      e.vz += (uz * sp - e.vz) * k;
      // separation from neighbours
      const near = this.query(e.x, e.z, 1.8);
      for (let i = 0; i < near.length; i++) {
        const o = near[i];
        if (o === e || o.dead) continue;
        const ox = e.x - o.x, oz = e.z - o.z;
        const rr = e.r + o.r;
        const dd = ox * ox + oz * oz;
        if (dd < rr * rr && dd > 0.0001) {
          const dl = Math.sqrt(dd);
          const push = (rr - dl) * 0.5;
          e.x += (ox / dl) * push;
          e.z += (oz / dl) * push;
        }
      }
      e.x += (e.vx + e.kx) * dt;
      e.z += (e.vz + e.kz) * dt;
      if (this.special && this.special.pullFoe) this.special.pullFoe(e, dt);
      const kd = Math.exp(-dt * 7);
      e.kx *= kd;
      e.kz *= kd;
      // walk around props instead of through them (drones fly over)
      if (e.type !== 'drone' && !ENEMIES[e.type].fly && !e.under && this.collide(e, e.r)) {
        // slide sideways along the obstacle toward the target
        e.x += -dz * e.speed * dt * 0.6;
        e.z += dx * e.speed * dt * 0.6;
      }
      const r = Math.hypot(e.x, e.z);
      if (r > ARENA_R - 0.8) {
        e.x *= (ARENA_R - 0.8) / r;
        e.z *= (ARENA_R - 0.8) / r;
      }
      if (B) {
        const db = Math.hypot(e.x - B.x, e.z - B.z);
        if (db < B.r + e.r && db > 0.001) {
          e.x = B.x + ((e.x - B.x) / db) * (B.r + e.r);
          e.z = B.z + ((e.z - B.z) / db) * (B.r + e.r);
        }
      }
      const fx = e.type === 'drone' ? P.x - e.x : e.vx;
      const fz = e.type === 'drone' ? P.z - e.z : e.vz;
      if (!e.fire && fx * fx + fz * fz > 0.01) e.yaw = angleLerp(e.yaw, Math.atan2(fx, fz), 1 - Math.exp(-8 * dt));
      e.phase += dt * (2 + Math.hypot(e.vx, e.vz) * 2.2);
      // contact damage
      const pr = e.r + 0.45;
      if (e.cd <= 0 && e.dmg && !e.under && dist2(e.x, e.z, P.x, P.z) < pr * pr) {
        e.cd = 0.8;
        this.damagePlayer(e.dmg, ENEMIES[e.type].name);
      }
    }
  }

  // dying bodies. A launched one flies on, slowing, and bowls over the foes in its path (knock-ons: a
  // little damage and a big shove, so a knock-on kill is launched in turn); where it lands, a Fire
  // style's burst (or a puff of dust)
  updateCorpses(dt) {
    for (const c of this.corpses) {
      c.t += dt;
      if (!c.launch) continue;
      c.x += c.vx * dt;
      c.z += c.vz * dt;
      const dmp = Math.exp(-dt * 2.2);
      c.vx *= dmp;
      c.vz *= dmp;
      const r = Math.hypot(c.x, c.z);
      if (r > ARENA_R - 0.8) {
        c.x *= (ARENA_R - 0.8) / r;
        c.z *= (ARENA_R - 0.8) / r;
        c.vx *= -0.4;
        c.vz *= -0.4;
      }
      if (c.t < c.life * 0.85 && this.phase === 'play' && c.hits.length < 6) {
        const sp = Math.hypot(c.vx, c.vz) || 1;
        for (const o of this.query(c.x, c.z, 1.6).slice()) {
          if (o.dead || o.fixed || o.under || c.hits.includes(o)) continue;
          const ox = o.x - c.x, oz = o.z - c.z, rr = o.r + 0.5;
          if (ox * ox + oz * oz > rr * rr) continue;
          c.hits.push(o);
          // shoved on along the body's way, and out to the side it was struck on
          const od = Math.hypot(ox, oz) || 1;
          const px = (c.vx / sp) * 0.65 + (ox / od) * 0.55, pz = (c.vz / sp) * 0.65 + (oz / od) * 0.55;
          o.bowled = true;
          const src0 = this.src;
          this.src = 'fling';
          this.hit(o, BOWL_DMG, px * 7, pz * 7);
          this.src = src0;
          o.bowled = false;
          c.vx *= 0.8;
          c.vz *= 0.8;
          if (c.hits.length >= 6) break;
        }
      }
      if (c.t >= c.life) {
        this.launched = Math.max(0, this.launched - 1);
        if (c.burst && this.fxOn) this.fireFx.breakUp(this.fire, c.x, c.z, c.burst.r, c.burst.col, c.burst.big, c.vx * 0.4, c.vz * 0.4);
        else this.particles.burst(c.x, 0.3, c.z, this.dustColor, 6, 3, 0.12, 0.4, 1);
      }
    }
    this.corpses = this.corpses.filter((c) => c.t < (c.life || 0.32));
  }

  // an explosion: hurts the player (playerDmg) and foes (enemyDmg) inside r
  blast(x, z, r, playerDmg, enemyDmg) {
    const P = this.player;
    if (playerDmg > 0 && dist2(P.x, P.z, x, z) < r * r) this.damagePlayer(playerDmg, 'An explosion');
    if (enemyDmg > 0) {
      for (const o of this.query(x, z, r + 1).slice()) {
        if (o.dead) continue;
        const ox = o.x - x, oz = o.z - z, od = Math.hypot(ox, oz) || 0.1;
        if (od < r + o.r) this.hit(o, enemyDmg / this.stats.dmg, (ox / od) * 8, (oz / od) * 8);
      }
    }
    this.particles.burst(x, 0.6, z, 0xffa030, 22, 9, 0.2, 0.6, 4);
    this.rings.spawn(x, z, r * 1.3, 0xffa030, 0.35);
    this.shake = Math.max(this.shake, 0.35);
    // many blasts at once (Starfall, chain reactions) share one boom
    if (this.clock - (this.lastBoom || -1) > 0.12) {
      this.lastBoom = this.clock;
      this.app.sfx.play('boom');
    }
  }

  // the chance of a critical hit: the hero's own (power.js: the Star of Orion adds to it), and a sun's
  // twist's while the hero stands in its light (the Belt's line)
  critChance() {
    return this.stats.crit + (this.twist && this.twist.critAdd ? this.twist.critAdd() : 0);
  }

  hit(e, dmg, kx, kz) {
    if (e.dead || e.under) return;
    const crit = Math.random() < this.critChance();
    const vuln = e.frozen > 0 ? 1 + (e.vuln || 0) : 1;
    let d = dmg * this.stats.dmg * (crit ? 2.2 : 1) * vuln * (this.powers.frenzy > 0 ? 1.8 : 1) * (this.eclipseT > 0 ? ECLIPSE_VULN : 1) * (this.kindle ? 1 + this.kindle / 100 : 1);
    if (e.warded) d *= 0.5; // under a Syndicate warden's dome
    if (e.faded) d *= 0.5; // a Remnant shade in its fade
    if (this.markT > 0 && this.marked === e) d *= MARK_MUL; // Rigel's Hunter's Mark
    if (this.twist && this.twist.dmgMul) d *= this.twist.dmgMul(); // (a light's own twist: in a fallen shard's light, say)
    if (this.stats.mass > 1 && !e.fixed && (e.elite || e.r >= 0.8)) d *= this.stats.mass; // (Mass: elites and brutes, not vents)
    // (Moon Shadow: a foe in the moon's shadow takes more from the other weapons; with the Eclipse power, the larger only)
    let lunarK = 1;
    if ((e.lunarT || 0) > this.clock && this.src !== 'lunar') {
      lunarK = this.eclipseT > 0 ? Math.max(1, e.lunarV / ECLIPSE_VULN) : e.lunarV;
      d *= lunarK;
    }
    if (e.fixed) d = Math.min(d, e.maxHp * 0.12); // a vent cannot be one-shot by the ultimate
    e.lastHit = this.clock;
    if (e.shell > 0) {
      // the elite's shell soaks most of it until it cracks
      const soak = Math.min(e.shell, d * 0.75);
      e.shell -= soak;
      d -= soak;
      if (e.shell <= 0) {
        this.particles.burst(e.x, 1.2, e.z, 0x7fe8ff, 24, 6, 0.12, 0.5, 3);
        this.rings.spawn(e.x, e.z, 2, 0x7fe8ff, 0.35);
        this.app.sfx.play('crit');
      }
    }
    e.hp -= d;
    const dealt = Math.min(d, e.hp + d), lx = lunarK > 1 ? dealt * (1 - 1 / lunarK) : 0;
    this.dmgBy[this.src || 'other'] = (this.dmgBy[this.src || 'other'] || 0) + dealt - lx;
    if (lx) this.dmgBy.lunar = (this.dmgBy.lunar || 0) + lx;
    e.flash = 0.08;
    e.sq = 1;
    if (e.runner && e.dropCd <= 0 && this.phase === 'play') {
      e.dropCd = 0.12;
      this.pickups.push({ kind: 'xp', v: 2, x: e.x + rand(-0.5, 0.5), z: e.z + rand(-0.5, 0.5), t: 0, mag: false, sp: 0 });
      if (Math.random() < 0.25) this.pickups.push({ kind: 'cry', v: 1, x: e.x, z: e.z, t: 0, mag: false, sp: 0 });
    }
    if (crit) {
      this.crits++;
      this.app.sfx.play('crit');
    }
    this.floater(e.x, e.type === 'brute' || e.elite ? 2.6 : 1.7, e.z, d, crit);
    const kr = (e.type === 'brute' || e.elite ? 0.3 : 1) * IMPACT * (crit ? CRIT_PUSH : 1);
    e.kx += kx * kr;
    e.kz += kz * kr;
    // (it rocks back from the blow: see the draw; the harder the push, the further)
    if (kx || kz) e.rock = Math.min(1, (e.rock || 0) + 0.3 + Math.hypot(kx, kz) * kr * 0.04);
    e.lastCrit = crit;
    if (e.hp <= 0) this.kill(e, true);
    else this.app.sfx.play('hit');
  }

  // the collection: the first time this player meets something, it is written into their save
  note(kind, id) {
    const set = this.seenSets && this.seenSets[kind];
    if (!set || set.has(id)) return;
    set.add(id);
    this.app.save.seen[kind].push(id);
  }

  kill(e, drops) {
    if (e.dead) return;
    e.dead = true;
    if (this.special && this.special.onKill) this.special.onKill(e);
    if (this.twist && this.twist.onKill) this.twist.onKill(e);
    // (Shard Burst: the fallen foe bursts into splinters; a splinter's kill one deeper)
    if (this.weapons.sburst && drops && this.phase === 'play' && !e.fixed) {
      const gen = this.src === 'sburst' ? this.sbGen + 1 : 0;
      if (gen <= SB_GEN) {
        if (this.sbQueue.length >= SB_QUEUE) this.sbQueue.shift();
        this.sbQueue.push({ x: e.x, z: e.z, gen, big: !!(e.elite || e.r >= 0.8) });
      }
    }
    if (this.trait === 'resonance' && this.phase === 'play') this.chordNote();
    if (this.trait === 'mending' && this.phase === 'play') this.mendOnKill();
    this.note('e', e.type);
    if (FIXED[e.type] && this.phase === 'play') this.ventSealed(e);
    if (this.def.fever && this.phase === 'play' && !e.fixed && !e.fevered && !e.elite && !e.runner && !e.guardOf && Math.random() < this.def.fever.chance) this.feverRise(e);
    // (a foe that falls in a Fever Bloom's fever passes it on: see updateBloom)
    if (e.bfT > 0 && this.phase === 'play' && this.weapons.bloom) this.bloomFell(e);
    if (e.affix && e.affix.includes('splitting') && this.phase === 'play') for (let i = 0; i < 6; i++) this.spawn('swarmer', e.x + rand(-1, 1), e.z + rand(-1, 1));
    if (e.elite && drops && this.phase === 'play') this.spawnPower(this.choosePower()[0], '', e.x, e.z);
    const E = ENEMIES[e.type];
    const col = e.runner || e.elite ? 0xffc94d : e.type === 'corsair' || e.type === 'warden' ? 0xa898ff : e.type === 'shade' || e.type === 'binder' ? Maldek.GHOST : e.type === 'hunter' || e.type === 'hound' || e.type === 'anchor' ? Orion.RIFT : e.type === 'drone' || e.type === 'walker' || e.type === 'relay' ? 0x7dffd8 : e.type === 'brute' || e.type === 'burrower' || e.type === 'vent' || e.type === 'flare' ? 0xff6a3a : 0x9dff6a;
    // (with the Fire styles Prism, Ribbons, Darts and Starlight a foe breaks apart into the style itself:
    // cubes, rings and sparks, shards, stars; firefx.js breakUp. The other two: sparks, and the body
    // flips up and shrinks away)
    const broke = this.fxOn && !e.fixed && this.phase === 'play';
    const bigK = e.type === 'brute' || e.elite || e.runner;
    // the way it goes: the way it was shoved (else straight away from the hero)
    const push = Math.hypot(e.kx, e.kz);
    let ux = e.kx, uz = e.kz;
    if (push < 0.5) {
      ux = e.x - this.player.x;
      uz = e.z - this.player.z;
    }
    const ul = Math.hypot(ux, uz) || 1;
    ux /= ul;
    uz /= ul;
    // launched: a hard blow sends the body flying (see the corpses in update: it bowls over foes)
    const launch = !e.fixed && this.phase === 'play' && this.launched < LAUNCH_MAX && !(this.duel && this.duel.on) &&
      (e.lastCrit || push > LAUNCH_PUSH || e.bowled || this.clock - (this.ultAt ?? -9) < 1.5);
    if (launch) {
      this.launched++;
      const sp = (bigK ? 8 : rand(12, 15)) + Math.min(6, push * 0.25);
      this.corpses.push({ type: e.type, x: e.x, z: e.z, yaw: e.yaw, t: 0, life: LAUNCH_T, vx: ux * sp, vz: uz * sp, spin: rand(9, 15) * (Math.random() < 0.5 ? -1 : 1), gold: e.elite || e.runner, launch: true, hits: [], burst: broke ? { r: (E.r || 0.5) * (E.scale || 1), col, big: bigK } : null });
      this.particles.burst(e.x, 0.9, e.z, col, 5, 4, 0.1, 0.3, 1.5);
    } else {
      if (broke) this.fireFx.breakUp(this.fire, e.x, e.z, (E.r || 0.5) * (E.scale || 1), col, bigK, ux * 2.5, uz * 2.5);
      else this.particles.burst(e.x, 0.9, e.z, col, e.type === 'brute' || e.elite ? 16 : 7, 5, 0.13, 0.5, 2.5);
      // death pop: the body flips up and shrinks away instead of vanishing
      if (!broke && this.corpses.length < 90 && !e.fixed) {
        const kx = e.kx + e.vx * 0.3, kz = e.kz + e.vz * 0.3;
        this.corpses.push({ type: e.type, x: e.x, z: e.z, yaw: e.yaw, t: 0, vx: kx * 0.4, vz: kz * 0.4, spin: rand(-8, 8), gold: e.elite || e.runner });
      }
    }
    if (e.type === 'brute' || e.elite || e.runner) {
      this.rush(0.12);
      this.kick(e.elite || e.runner ? 0.07 : 0.03);
    }
    // a killed exploder still goes off, but only hurts its own kind (chain reactions)
    if (e.type === 'exploder' && drops) this.blast(e.x, e.z, 2.6, 0, 30);
    // a counterfeit guide shatters into two glints
    if (e.type === 'mimic' && this.phase === 'play') {
      for (let i = 0; i < 2; i++) {
        const a = rand(0, TAU), s = this.spawn('glint', e.x + Math.cos(a) * 0.6, e.z + Math.sin(a) * 0.6);
        if (s) {
          s.spawnT = 0.3;
          s.kx = Math.cos(a) * 5;
          s.kz = Math.sin(a) * 5;
        }
      }
    }
    // splitters break into three smaller ones
    if (e.type === 'splitter' && this.phase === 'play') {
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * TAU + rand(0, 1);
        const s = this.spawn('splitling', e.x + Math.cos(a) * 0.6, e.z + Math.sin(a) * 0.6);
        if (!s) continue;
        s.spawnT = 0.3;
        s.kx = Math.cos(a) * 6;
        s.kz = Math.sin(a) * 6;
      }
    }
    if (this.phase === 'play') {
      this.kills++;
      if (this.kills >= this.nextCache && this.phase === 'play') {
        // 120, 370, 750, 1260 ... kills: a treat a few times a run, not a second arsenal
        this.cachesDropped++;
        this.nextCache += 120 + this.cachesDropped * 130;
        this.dropCache();
      }
      this.ult = Math.min(1, this.ult + (e.type === 'brute' ? 0.05 : 0.013) * (1 + (this.cpow.ult || 0)) * (this.godMode ? 1.25 : 1));
      this.rush(0.022);
      // kill combo with milestone bonuses
      this.combo++;
      this.comboT = 2.2;
      this.bestCombo = Math.max(this.bestCombo, this.combo);
      // beating your best combo ever (a real one) is worth a shout, once a run
      const best = (this.app.save.best && this.app.save.best.combo) || 0;
      if (!this.recordCalled && best >= 50 && this.combo === best + 1) {
        this.recordCalled = true;
        this.app.ui.toast('<b>NEW BEST COMBO!</b>', 1.6);
        this.app.sfx.announce('record', 2);
      }
      // many kills at once (a blast, the ultimate): overkill, wipeout, annihilation
      if (this.burstAt === undefined || this.clock - this.burstAt > 0.6) {
        this.burstAt = this.clock;
        this.burstN = 0;
        this.burstTier = 0;
      }
      this.burstN++;
      const bt = this.clock - (this.ultAt ?? -9) < 1.5 ? 0 : this.burstN >= 150 ? 4 : this.burstN >= 100 ? 3 : this.burstN >= 70 ? 2 : this.burstN >= 40 ? 1 : 0;
      if (bt > this.burstTier) {
        this.burstTier = bt;
        this.app.ui.multikill(['', 'OVERKILL', 'WIPEOUT', 'ANNIHILATION', 'OBLITERATION'][bt], this.burstN, Math.min(3, bt));
        this.app.sfx.play('mkill');
        this.app.sfx.announce(['', 'm12', 'm25', 'm50', 'm100'][bt], bt + 1);
      }
      if (this.combo >= this.nextMilestone) {
        const m = this.nextMilestone;
        this.nextMilestone = m < 100 ? m * 2 : m + 100;
        const bonus = Math.round(m / 5);
        this.gainXp(bonus);
        // the ladder: small combos get a quiet word; from 200 each rung has its own name, its voice
        // and its slam, and each rung speaks only once a combo (higher marks are true streaks)
        const rung = LADDER.findIndex(([n]) => m >= n);
        if (rung < 0) {
          this.app.ui.streak(m >= 100 ? 'SUPERB' : m >= 50 ? 'GREAT' : 'NICE', m, bonus, 1);
          this.app.sfx.play('combo');
        } else {
          const [, call, voice] = LADDER[rung], step = LADDER.length - 1 - rung;
          const fresh = rung < this.comboRung;
          this.comboRung = Math.min(this.comboRung, rung);
          this.app.ui.streak(call, m, bonus, Math.min(5, 2 + Math.floor(step / 2)));
          this.app.sfx.play('combo');
          if (fresh) {
            this.app.sfx.play(step >= 3 ? 'slamBig' : 'slam');
            this.app.sfx.announce(voice, 3 + step);
            if (step >= 2) this.app.flash(0.12 + Math.min(step, 8) * 0.03);
          }
        }
        this.rings.spawn(this.player.x, this.player.z, 4, 0xffd27a, 0.4);
      }
    }
    this.app.sfx.play('kill');
    if (!drops || this.phase !== 'play') return;
    const pk = (kind, v, spread = 0.3) => this.pickups.push({ kind, v, x: e.x + rand(-spread, spread), z: e.z + rand(-spread, spread), t: 0, mag: false, sp: 0 });
    if (e.runner) {
      for (let i = 0; i < 14; i++) pk('xp', 3, 2);
      for (let i = 0; i < 8; i++) pk('cry', 1, 2);
      this.particles.burst(e.x, 1.2, e.z, 0xffc94d, 40, 10, 0.2, 0.9, 5);
      this.app.ui.banner('JACKPOT!', 'The gilded drone burst open', 1.6);
      this.app.sfx.play('burst');
      return;
    }
    if (e.elite) {
      this.eliteKills++;
      pk('chest', 1, 0.1);
      // (the Daily Challenge drops none: its ruby comes from a seven-day streak)
      if (this.def.mode !== 'daily' && this.def.mode !== 'endless' && Math.random() < RUBY.eliteDrop) pk('ruby', 1, 0.6);
      for (let i = 0; i < 6; i++) pk('xp', 3, 1.2);
      for (let i = 0; i < 3; i++) pk('cry', 1, 1);
      this.particles.burst(e.x, 1.2, e.z, 0xffc94d, 30, 8, 0.2, 0.8, 4);
      this.app.sfx.play('crystal');
      return;
    }
    pk('xp', e.xp, 0.2);
    if (Math.random() < ENEMIES[e.type].cry) pk('cry', 1, 0.4);
    if (Math.random() < 0.012) pk('heal', 25, 0);
    if (Math.random() < 0.004) pk('vortex', 1, 0);
  }

  // ---------------------------------------------------------------- boss
  // kind: 'mothership' | 'warlord' | 'abductor'; mini-bosses are smaller, drop a chest and don't end the stage
  // the Council's seats as the vote stands: the Alliance, the undecided, the Coalition. As on the
  // Council screen: a power whose world you freed joins the Alliance, a free Earth votes with it, and
  // every few stars you earn sway one undecided seat
  councilVote() {
    const S = this.app.save, stars = Object.values(S.stars).reduce((a, b) => a + b, 0);
    const won = (w) => (S.stars[LIBERATED_BY[w]] || 0) > 0;
    const T = { left: 0, centre: 0, right: 0 };
    for (const id in COUNCIL.seats) {
      const F = FACTIONS[id], side = F.joins && won(F.joins) ? 'left' : { ally: 'left', enemy: 'right' }[F.stance] || 'centre';
      T[side] += COUNCIL.seats[id];
    }
    T[won('earth') ? 'left' : 'right'] += COUNCIL.earthSeats;
    const sway = Math.min(T.centre, Math.floor(stars / COUNCIL.starsPerSway));
    return { left: T.left + sway, centre: T.centre - sway, right: T.right, sway };
  }

  // (its still pieces merged: far fewer draw calls; bossfx.js bakeBoss)
  buildBossModel(kind) {
    return BFX.bakeBoss(this.buildBossModel0(kind));
  }
  buildBossModel0(kind) {
    return kind === 'shadow' ? this.makeShadow() : kind === 'sentinel' ? Lum.makeSentinel() : Mars.isMantidBoss(kind) ? Mars.makeMantidBoss(kind) : kind === 'warlord' ? Models.makeWarlord() : kind === 'abductor' ? Models.makeAbductor() : kind === 'overseer' ? Moon.makeOverseer() : kind === 'broker' ? Venus.makeBroker() : kind === 'engine' ? Maldek.makeEngine() : kind === 'magister' ? Orion.makeMagister() : kind === 'herald' ? Saturn.makeHerald() : kind === 'wanderking' ? Nibiru.makeWanderKing() : kind === 'falselyra' ? Pleiades.makeFalseLyra(Models.makeLyra) : kind === 'stardrain' ? Sirius.makeStarDrain() : kind === 'sovereign' ? Draco.makeSovereign() : kind === 'stringcutter' ? Lyra.makeStringCutter() : kind === 'feverengine' ? Arcturus.makeFeverEngine() : kind === 'flarewyrm' ? Antares.makeFlareWyrm() : kind === 'solheart' ? makeSolHeart() : Models.makeMothership();
  }

  spawnBoss(kind = 'mothership', mini = false) {
    if (this.boss && !this.boss.dead) return;
    this.app.sfx.announce('boss', mini ? 5 : 8);
    if (this.boss) this.boss.model.group.visible = false;
    const D = BOSSES[kind];
    // (the one built hidden at the start, its shaders ready; else a new one)
    let m = this.bossPool && this.bossPool[kind];
    if (m) {
      this.bossPool[kind] = null;
      m.group.visible = true;
    } else m = this.buildBossModel(kind);
    if (mini) m.group.scale.setScalar(0.72);
    else if (this.def.obj.bossScale) m.group.scale.setScalar(this.def.obj.bossScale);
    this.scene.add(m.group);
    // in an endless run each guardian is a third tougher than the one before
    const hp = D.hp * this.def.hpMul * this.diff.hp * (mini ? 0.4 : this.def.obj.bossHp || 1) * (1 + this.t / 400) * (1 + 0.35 * Math.max(0, this.endlessN - 1)) * (this.ascBoss || 1);
    const P = this.player;
    const a = Math.random() * TAU;
    this.boss = {
      kind, mini, name: (!mini && this.def.obj.bossName) || D.name, flying: D.flying, hoverY: D.y,
      x: D.flying ? P.x : P.x + Math.sin(a) * 12, z: D.flying ? P.z - 13 : P.z + Math.cos(a) * 12,
      y: D.flying ? 26 : -4, yaw: 0, hp, max: hp, model: m, t: 0, enter: D.flying ? 3 : 1.6,
      ringCd: 3.2, volleyCd: 2.2, spawnCd: 6, slamCd: 3.5, chargeCd: 6, beamCd: 6, spiralCd: 3, haloCd: 0,
      flash: 0, active: false, dead: false, deathT: 0, r: D.r * (mini ? 0.75 : 1), phaseN: 1, guard: 0,
    };
    if (kind === 'shadow') {
      // it rises where your reflection stands, straight across the centre
      const mx = -P.x, mz = -P.z;
      this.boss.x = Math.hypot(mx - P.x, mz - P.z) < 6 ? P.x + 8 : mx;
      this.boss.z = Math.hypot(mx - P.x, mz - P.z) < 6 ? P.z : mz;
    }
    this.boss.heat = BFX.collectHeat(m.group);
    if (!mini && this.def.obj.type !== 'endless' && this.def.obj.duel !== false) this.startDuel(this.boss);
    const sub = mini ? 'A champion blocks your way' : this.def.obj.bossSub || D.sub;
    this.app.ui.banner(mini ? 'MINI-BOSS · ' + D.name : this.boss.name, sub, 3, !mini); // (a stage's own name for its boss, when it gives one)
    this.app.sfx.play('boss');
    this.shake = 0.8;
    this.ebullets.length = 0;
    this.clearRings();
    // boss reveal: the camera turns to the boss in slow motion, then comes back to you
    const dur = mini ? 1.5 : 2.4;
    this.cine = { kind: 'boss', t: 0, dur, mini };
    this.slow = dur * 0.8;
    this.slowScale = 0.3;
    this.player.invuln = Math.max(this.player.invuln, dur + 0.5);
    this.app.ui.cine(true);
    if (!D.flying) this.rings.spawn(this.boss.x, this.boss.z, 7, 0xff5a3a, 0.8);
  }

  updateBoss(dt) {
    const B = this.boss;
    if (!B) return;
    B.t += dt;
    B.flash -= dt;
    B.haloCd -= dt;
    const P = this.player;
    if (B.dead) {
      B.deathT += dt;
      if (B.flying) {
        B.y -= dt * 2.5;
        B.model.inner.rotation.z += dt * 0.6;
      } else {
        B.y -= dt * 1.2;
        B.model.group.rotation.z = Math.min(1.3, B.deathT * 1.2);
      }
      if (Math.random() < 0.5) this.particles.burst(B.x + rand(-2, 2), Math.max(0.5, B.y + 1.5), B.z + rand(-2, 2), 0xff9a3a, 6, 7, 0.25, 0.7, 3);
      if (B.deathT > 2.2) {
        B.model.group.visible = false;
        if (B.mini || this.def.obj.type === 'endless') this.boss = null; // the stage goes on
      }
      return;
    }
    if (B.t < B.enter) {
      const k = easeOut(B.t / B.enter);
      if (B.flying) B.y = lerp(26, B.hoverY, k);
      else {
        // the warlord bursts out of the ground
        B.y = lerp(-4, 0, k);
        if (Math.random() < 0.6) this.particles.burst(B.x + rand(-1.5, 1.5), 0.3, B.z + rand(-1.5, 1.5), this.dustColor, 4, 4, 0.2, 0.6, 3);
        this.shake = Math.max(this.shake, 0.3);
      }
      return;
    }
    B.active = true;
    if (B.kind === 'warlord' || B.kind === 'wanderking') return this.updateWarlord(B, dt); // (the Wanderer King fights as the warlord does)
    if (B.kind === 'abductor') return this.updateAbductor(B, dt);
    if (B.kind === 'praetor') return this.updatePraetor(B, dt);
    if (B.kind === 'sentinel') return this.updateSentinel(B, dt);
    if (B.kind === 'shadow') return this.updateShadow(B, dt);
    if (B.kind === 'seer') return this.updateSeer(B, dt);
    if (B.kind === 'queen') return this.updateQueen(B, dt);
    if (B.kind === 'overseer') return this.updateOverseer(B, dt);
    if (B.kind === 'broker') return this.updateBroker(B, dt);
    if (B.kind === 'engine') return this.updateEngine(B, dt);
    if (B.kind === 'magister') return this.updateMagister(B, dt);
    B.y = B.hoverY + Math.sin(B.t * 1.3) * 0.3;
    const dx = P.x - B.x, dz = P.z - B.z, d = Math.hypot(dx, dz) || 1;
    const want = d > 8.5 ? 1 : d < 5.5 ? -0.6 : 0;
    const rage = B.hp < B.max * 0.5;
    const spd = d > 14 ? 5.5 : rage ? 3.1 : 2.4;
    const side = Math.sin(B.t * 0.6) * 1.3;
    B.x += ((dx / d) * want * spd + (-dz / d) * side) * dt;
    B.z += ((dz / d) * want * spd + (dx / d) * side) * dt;
    const r = Math.hypot(B.x, B.z);
    if (r > ARENA_R - 4) {
      B.x *= (ARENA_R - 4) / r;
      B.z *= (ARENA_R - 4) / r;
    }
    B.yaw = angleLerp(B.yaw, Math.atan2(dx, dz), 1 - Math.exp(-2 * dt));
    if (this.phase !== 'play') return;
    B.ringCd -= dt;
    if (B.ringCd <= 0) {
      B.ringCd = rage ? 3.0 : 4.2;
      const n = rage ? 22 : 16, off = Math.random();
      for (let i = 0; i < n; i++) {
        const a = off + (i / n) * TAU;
        this.ebullets.push({ x: B.x, z: B.z, vx: Math.sin(a) * 6.5, vz: Math.cos(a) * 6.5, dmg: 10, life: 5 });
      }
      this.app.sfx.play('bossfire');
    }
    B.volleyCd -= dt;
    if (B.volleyCd <= 0) {
      B.volleyCd = rage ? 1.5 : 2.2;
      const a = Math.atan2(dx, dz);
      for (let i = -1; i <= 1; i++) this.ebullets.push({ x: B.x, z: B.z, vx: Math.sin(a + i * 0.18) * 9.5, vz: Math.cos(a + i * 0.18) * 9.5, dmg: 9, life: 4 });
    }
    B.laserCd = (B.laserCd ?? 6) - dt;
    if (B.laserCd <= 0 && !this.twists.laserShot) {
      B.laserCd = rage ? 5.5 : 7.5;
      this.twists.fireLaser(B);
    }
    B.spawnCd -= dt;
    if (B.spawnCd <= 0) {
      B.spawnCd = rage ? 7 : 9;
      // (the foes it calls: its own, if it has any; the Counterfeit Lyra calls glints)
      const call = (BOSSES[B.kind] && BOSSES[B.kind].calls) || 'scaleling';
      for (let i = 0; i < 4; i++) this.spawn(call, B.x + rand(-3, 3), B.z + rand(-3, 3));
    }
    if (d < 3) this.damagePlayer(18);
  }

  // Draco Warlord: a ground giant. Walks you down, slams the ground, charges, calls its swarm.
  updateWarlord(B, dt) {
    const P = this.player;
    const dx = P.x - B.x, dz = P.z - B.z, d = Math.hypot(dx, dz) || 1;
    const rage = B.hp < B.max * 0.5;
    B.y = 0;
    if (B.act) {
      const A = B.act;
      A.t += dt;
      if (A.type === 'slam') {
        // raise up, then crash down: the red ring shows where it hits
        B.y = A.t < 0.9 ? Math.sin((A.t / 0.9) * Math.PI * 0.5) * 1.2 : 0;
        if (A.t >= 0.9 && !A.hit) {
          A.hit = true;
          this.shake = Math.max(this.shake, 0.9);
          this.app.sfx.play('boom');
          this.rings.spawn(B.x, B.z, A.r * 1.2, 0xff6a3a, 0.5);
          this.particles.burst(B.x, 0.3, B.z, this.dustColor, 40, 12, 0.22, 0.7, 3);
          if (dist2(P.x, P.z, B.x, B.z) < A.r * A.r) this.damagePlayer(26);
          for (const e of this.query(B.x, B.z, A.r).slice()) {
            const ex = e.x - B.x, ez = e.z - B.z, ed = Math.hypot(ex, ez) || 1;
            e.kx += (ex / ed) * 10;
            e.kz += (ez / ed) * 10;
          }
          if (rage) {
            // a second shockwave ring of bullets
            for (let i = 0; i < 18; i++) {
              const a = (i / 18) * TAU;
              this.ebullets.push({ x: B.x, z: B.z, vx: Math.sin(a) * 7, vz: Math.cos(a) * 7, dmg: 10, life: 3 });
            }
          }
        }
        if (A.t > 1.3) B.act = null;
      } else if (A.type === 'breath') {
        // it rears back (wind-up), then sweeps a long cone of fire after you
        A.a = angleLerp(A.a, Math.atan2(dx, dz), 1 - Math.exp(-dt * (A.t < 0.8 ? 6 : 0.9)));
        B.yaw = A.a;
        if (A.t < 0.8) B.flash = Math.sin(A.t * 40) > 0 ? 0.05 : 0;
        else if (A.t < 2.6) {
          A.tick = (A.tick || 0) - dt;
          if (A.tick <= 0) {
            A.tick = 0.3;
            const px = P.x - B.x, pz = P.z - B.z;
            if (px * px + pz * pz < 10 * 10 && Math.abs(angleLerp(0, Math.atan2(px, pz) - A.a, 1)) < 0.45) this.damagePlayer(14);
          }
          if (!A.lit) {
            A.lit = true;
            this.app.sfx.play('whoosh');
          }
        } else B.act = null;
      } else if (A.type === 'charge') {
        if (A.t < 0.8) {
          B.yaw = angleLerp(B.yaw, Math.atan2(A.dx, A.dz), 1 - Math.exp(-10 * dt));
          B.flash = Math.sin(A.t * 40) > 0 ? 0.05 : 0;
        } else if (A.t < 1.55) {
          B.x += A.dx * 19 * dt;
          B.z += A.dz * 19 * dt;
          if (Math.random() < 0.7) this.particles.burst(B.x, 0.3, B.z, this.dustColor, 3, 3, 0.18, 0.4, 1);
          if (dist2(P.x, P.z, B.x, B.z) < (B.r + 0.6) ** 2) this.damagePlayer(28);
        } else B.act = null;
      }
    } else {
      // walk toward the hero
      const spd = rage ? 3.0 : 2.3;
      B.x += (dx / d) * spd * dt;
      B.z += (dz / d) * spd * dt;
      B.yaw = angleLerp(B.yaw, Math.atan2(dx, dz), 1 - Math.exp(-4 * dt));
      if (this.phase === 'play') {
        B.slamCd -= dt;
        B.chargeCd -= dt;
        B.breathCd = (B.breathCd ?? 5) - dt;
        if (B.breathCd <= 0 && d < 9 && d > 3) {
          B.breathCd = rage ? 5 : 7.5;
          B.act = { type: 'breath', t: 0, a: Math.atan2(dx, dz) };
          const A = B.act;
          this.warn.cone(B.x, B.z, A.a, 10, 0.45, 2.6, { fillT: 0.8, follow: () => (B.act === A && !B.dead ? { x: B.x, z: B.z, ang: A.a } : null) });
          this.app.sfx.play('alarm');
        } else if (B.slamCd <= 0 && d < 9) {
          B.slamCd = rage ? 3.2 : 4.5;
          const r = B.mini ? 4.5 : 6.5;
          B.act = { type: 'slam', t: 0, r };
          this.twists.hazards.push({ x: B.x, z: B.z, r, t: 0, delay: 0.9, dmg: 0, ring: true });
        } else if (B.chargeCd <= 0 && d > 5) {
          B.chargeCd = rage ? 4.5 : 6.5;
          B.act = { type: 'charge', t: 0, dx: dx / d, dz: dz / d };
          this.warn.lane(B.x, B.z, Math.atan2(dx, dz), 19 * 0.75 + B.r, B.r * 1.9, 0.8);
          this.rings.spawn(B.x, B.z, 3, 0xff3d3d, 0.6);
          this.app.sfx.play('alarm');
        }
      }
    }
    this.collide(B, B.r * 0.6);
    const rr = Math.hypot(B.x, B.z);
    if (rr > ARENA_R - 3) {
      B.x *= (ARENA_R - 3) / rr;
      B.z *= (ARENA_R - 3) / rr;
    }
    if (this.phase !== 'play') return;
    B.spawnCd -= dt;
    if (B.spawnCd <= 0) {
      B.spawnCd = rage ? 6 : 8;
      for (let i = 0; i < (B.mini ? 3 : 5); i++) this.spawn('scaleling', B.x + rand(-3, 3), B.z + rand(-3, 3));
    }
    if (!B.act && d < B.r + 0.6) this.damagePlayer(16);
  }

  // Grey Abductor: a giant saucer. Spiral fire, drone drops, and a tractor beam that drags the beacon (or you).
  updateAbductor(B, dt) {
    const P = this.player;
    const target = this.beacon && !B.mini ? this.beacon : P;
    const dx = P.x - B.x, dz = P.z - B.z, d = Math.hypot(dx, dz) || 1;
    const rage = B.hp < B.max * 0.5;
    B.y = B.hoverY + Math.sin(B.t * 1.1) * 0.35;
    const beaming = B.beam && B.beam.t < B.beam.dur;
    if (!beaming) {
      // circle the target at a distance
      const tx = target.x - B.x, tz = target.z - B.z, td = Math.hypot(tx, tz) || 1;
      const want = td > 9 ? 1 : td < 6 ? -0.5 : 0;
      const side = rage ? 2.4 : 1.6;
      B.x += ((tx / td) * want * 3 + (-tz / td) * side) * dt;
      B.z += ((tz / td) * want * 3 + (tx / td) * side) * dt;
    }
    B.yaw += dt * 0.6;
    const rr = Math.hypot(B.x, B.z);
    if (rr > ARENA_R - 4) {
      B.x *= (ARENA_R - 4) / rr;
      B.z *= (ARENA_R - 4) / rr;
    }
    if (this.phase !== 'play') return;
    // spiral bursts
    B.spiralCd -= dt;
    if (B.spiralCd <= 0) {
      B.spiralT = (B.spiralT || 0) + dt;
      B.spiralEmit = (B.spiralEmit || 0) - dt;
      if (B.spiralEmit <= 0) {
        B.spiralEmit = 0.12;
        B.spiralA = (B.spiralA || 0) + 0.42;
        for (let k = 0; k < (rage ? 3 : 2); k++) {
          const a = B.spiralA + (k * TAU) / (rage ? 3 : 2);
          this.ebullets.push({ x: B.x, z: B.z, vx: Math.sin(a) * 6.5, vz: Math.cos(a) * 6.5, dmg: 8, life: 4 });
        }
      }
      if (B.spiralT > 2.6) {
        B.spiralT = 0;
        B.spiralCd = rage ? 3.5 : 5;
      }
    }
    // tractor beam
    B.beamCd -= dt;
    if (!B.beam && B.beamCd <= 0) {
      B.beam = { t: 0, dur: B.mini ? 2.5 : 3.5 };
      this.app.ui.banner('TRACTOR BEAM!', target === P ? 'Break free · keep moving' : 'It is stealing the beacon: hit it hard!', 1.6);
      this.app.sfx.play('alarm');
    }
    if (B.beam) {
      B.beam.t += dt;
      const bx = target.x, bz = target.z;
      B.x += (bx - B.x) * Math.min(1, dt * 2);
      B.z += (bz - B.z) * Math.min(1, dt * 2);
      if (target === this.beacon) {
        this.beacon.hp -= (B.mini ? 8 : 15) * this.diff.dmg * dt;
        if (this.beacon.hp <= 0) {
          this.beacon.hp = 0;
          this.lose('The beacon was abducted');
        }
      } else if (dist2(P.x, P.z, B.x, B.z) < 9) {
        // pulled toward the centre of the beam
        P.x += (B.x - P.x) * dt * 1.6;
        P.z += (B.z - P.z) * dt * 1.6;
        B.beamTick = (B.beamTick || 0) - dt;
        if (B.beamTick <= 0) {
          B.beamTick = 0.5;
          this.damagePlayer(6);
        }
      }
      if (B.beam.t >= B.beam.dur) {
        B.beam = null;
        B.beamCd = rage ? 6 : 8.5;
      }
    }
    B.spawnCd -= dt;
    if (B.spawnCd <= 0) {
      B.spawnCd = rage ? 6.5 : 9;
      for (let i = 0; i < (B.mini ? 2 : 3); i++) this.spawn('drone', B.x + rand(-2, 2), B.z + rand(-2, 2));
    }
  }

  // The Overseer: it hovers at a distance and thinks at you. Mind-lances in a fan; mind-spears that
  // strike where you stand (a red mark first); it splits away in a flash, leaving an echo of itself
  // that bursts into a ring of lances; wounded, it locks your mind and draws you in under its brow.
  updateOverseer(B, dt) {
    const P = this.player;
    const dx = P.x - B.x, dz = P.z - B.z, d = Math.hypot(dx, dz) || 1;
    const rage = B.hp < B.max * 0.5;
    B.y = B.hoverY + Math.sin(B.t * 1.2) * 0.4;
    if (!B.lock) {
      const want = d > 12 ? 1 : d < 8 ? -0.7 : 0;
      const side = rage ? 1.8 : 1.2;
      B.x += ((dx / d) * want * 3 + (-dz / d) * side) * dt;
      B.z += ((dz / d) * want * 3 + (dx / d) * side) * dt;
    }
    B.yaw = angleLerp(B.yaw, Math.atan2(dx, dz), Math.min(1, dt * 3));
    const rr = Math.hypot(B.x, B.z);
    if (rr > ARENA_R - 4) {
      B.x *= (ARENA_R - 4) / rr;
      B.z *= (ARENA_R - 4) / rr;
    }
    // the echoes it leaves behind burst into rings of lances
    if (B.echoes) {
      for (const E of B.echoes) {
        E.t += dt;
        if (Math.random() < dt * 24) this.particles.burst(E.x + rand(-0.7, 0.7), B.hoverY + rand(0, 2.4), E.z + rand(-0.7, 0.7), 0x8ff6ff, 2, 2, 0.1, 0.5, 3);
        if (!E.done && E.t >= 0.9) {
          E.done = true;
          for (let k = 0; k < 12; k++) {
            const a = (k / 12) * TAU;
            this.ebullets.push({ x: E.x, z: E.z, vx: Math.sin(a) * 6, vz: Math.cos(a) * 6, dmg: 8, life: 4 });
          }
          this.rings.spawn(E.x, E.z, 4, 0x8ff6ff, 0.5);
        }
      }
      B.echoes = B.echoes.filter((E) => !E.done);
    }
    if (this.phase !== 'play') return;
    // mind-lances: a fan of them, at you
    B.volleyCd -= dt;
    if (B.volleyCd <= 0) {
      B.volleyCd = rage ? 1.7 : 2.4;
      const a0 = Math.atan2(dx, dz), n = rage ? 7 : 5;
      for (let k = 0; k < n; k++) {
        const a = a0 + (k - (n - 1) / 2) * 0.16;
        this.ebullets.push({ x: B.x, z: B.z, vx: Math.sin(a) * 7.5, vz: Math.cos(a) * 7.5, dmg: 9, life: 4 });
      }
    }
    // mind-spears: three red marks, one under you, then they strike
    B.slamCd -= dt;
    if (B.slamCd <= 0 && !B.spears) {
      B.slamCd = rage ? 4.5 : 6.5;
      B.spears = [[P.x, P.z], [P.x + rand(-5, 5), P.z + rand(-5, 5)], [P.x + rand(-5, 5), P.z + rand(-5, 5)]].map(([x, z]) => ({ x, z, t: 0 }));
      for (const S of B.spears) this.warn.cone(S.x, S.z, 0, 2.3, Math.PI, 1.1, { fillT: 1.05 });
      this.app.sfx.play('alarm');
    }
    if (B.spears) {
      for (const S of B.spears) {
        S.t += dt;
        if (!S.hit && S.t >= 1.05) {
          S.hit = true;
          this.rings.spawn(S.x, S.z, 3, 0x8ff6ff, 0.5);
          this.particles.burst(S.x, 1.5, S.z, 0xdffcff, 26, 9, 0.18, 0.7, 4);
          if (dist2(P.x, P.z, S.x, S.z) < 2.3 * 2.3) this.damagePlayer(22, 'Mind spear');
        }
      }
      if (B.spears.every((S) => S.hit)) B.spears = null;
    }
    // the split: a flash, it is somewhere else, and its echo is left behind to burst
    B.spawnCd -= dt;
    if (B.spawnCd <= 0 && !B.lock) {
      B.spawnCd = rage ? 7 : 10;
      (B.echoes = B.echoes || []).push({ x: B.x, z: B.z, t: 0 });
      this.particles.burst(B.x, B.y + 1, B.z, 0x8ff6ff, 40, 10, 0.2, 0.8, 5);
      const a = rand(0, TAU), r = rand(9, 12);
      let nx = P.x + Math.sin(a) * r, nz = P.z + Math.cos(a) * r;
      const nr = Math.hypot(nx, nz);
      if (nr > ARENA_R - 4) {
        nx *= (ARENA_R - 4) / nr;
        nz *= (ARENA_R - 4) / nr;
      }
      B.x = nx;
      B.z = nz;
      this.particles.burst(B.x, B.y + 1, B.z, 0xdffcff, 40, 10, 0.2, 0.8, 5);
      this.app.flash(0.15);
      this.app.sfx.play('portal');
      // a few walkers step out of its light (none come during a duel: spawn refuses them then)
      for (let i = 0; i < 2; i++) this.spawn('walker', B.x + rand(-2, 2), B.z + rand(-2, 2));
    }
    // mind-lock, once wounded: it draws you in under its brow; run against it
    if (rage) {
      B.beamCd -= dt;
      if (!B.lock && B.beamCd <= 0) {
        B.lock = { t: 0, dur: B.mini ? 2.2 : 3 };
        this.app.ui.banner('MIND LOCK!', 'It is drawing you in: run against it', 1.6);
        this.app.sfx.play('alarm');
      }
    }
    if (B.lock) {
      B.lock.t += dt;
      const pull = Math.min(1, dt * 0.55);
      P.x += (B.x - P.x) * pull;
      P.z += (B.z - P.z) * pull;
      if (dist2(P.x, P.z, B.x, B.z) < 9) {
        B.lockTick = (B.lockTick || 0) - dt;
        if (B.lockTick <= 0) {
          B.lockTick = 0.5;
          this.damagePlayer(7, 'Mind lock');
        }
      }
      if (B.lock.t >= B.lock.dur) {
        B.lock = null;
        B.beamCd = 7.5;
      }
    }
  }

  // The Broker: it keeps its distance on its dais and deals in light. The Belt: its three stars
  // line up beside it and fire three beams side by side (red lanes show them first: stand between
  // them, or step aside); fans of star-bolts; acid called down from the clouds where you stand;
  // corsairs sent in (and once wounded a warden with them, and the Belt fires twice).
  updateBroker(B, dt) {
    const P = this.player;
    const dx = P.x - B.x, dz = P.z - B.z, d = Math.hypot(dx, dz) || 1;
    const rage = B.hp < B.max * 0.5;
    B.y = B.hoverY + Math.sin(B.t * 1.1) * 0.35;
    const A = B.act && B.act.type === 'belt' ? B.act : null;
    if (!A) {
      const want = d > 13 ? 1 : d < 8.5 ? -0.7 : 0;
      const side = (rage ? 1.7 : 1.1) * (Math.sin(B.t * 0.3) >= 0 ? 1 : -1);
      B.x += ((dx / d) * want * 3 + (-dz / d) * side) * dt;
      B.z += ((dz / d) * want * 3 + (dx / d) * side) * dt;
      B.yaw = angleLerp(B.yaw, Math.atan2(dx, dz), 1 - Math.exp(-3 * dt));
    } else B.yaw = angleLerp(B.yaw, A.ang, 1 - Math.exp(-6 * dt));
    const rr = Math.hypot(B.x, B.z);
    if (rr > ARENA_R - 4) {
      B.x *= (ARENA_R - 4) / rr;
      B.z *= (ARENA_R - 4) / rr;
    }
    if (A) {
      A.t += dt;
      if (!A.hit && A.t >= A.warm) {
        if (!A.boomed) {
          A.boomed = true;
          this.shake = Math.max(this.shake, 0.45);
          this.app.sfx.play('boom');
        }
        // along the aim, and across it (the beams stand at -gap, 0 and +gap across it)
        const fx = Math.sin(A.ang), fz = Math.cos(A.ang), px = P.x - A.x, pz = P.z - A.z;
        const along = px * fx + pz * fz, across = px * fz - pz * fx;
        if (along > -1 && along < A.len) {
          for (let i = -1; i <= 1; i++) {
            if (Math.abs(across - i * A.gap) < A.w / 2 + 0.4) {
              A.hit = true;
              this.damagePlayer(24, 'The Belt');
              break;
            }
          }
        }
      }
      if (A.t >= A.warm + A.fire) {
        if (A.reps > 1) this.startBelt(B, A.reps - 1, true); // wounded, it fires again, aimed anew
        else B.act = null;
      }
      return;
    }
    // (nothing new while it reels from a broken phase: its lanes would show with no beam behind them)
    if (this.phase !== 'play' || B.guard > 0) return;
    // a fan of star-bolts
    B.volleyCd -= dt;
    if (B.volleyCd <= 0) {
      B.volleyCd = rage ? 1.8 : 2.5;
      const a0 = Math.atan2(dx, dz), n = rage ? 7 : 5;
      for (let k = 0; k < n; k++) {
        const a = a0 + (k - (n - 1) / 2) * 0.15;
        this.ebullets.push({ x: B.x, z: B.z, vx: Math.sin(a) * 8, vz: Math.cos(a) * 8, dmg: 9, life: 4 });
      }
      this.app.sfx.play('bossfire');
    }
    // the Belt
    B.chargeCd -= dt;
    if (B.chargeCd <= 0) {
      B.chargeCd = rage ? 6 : 8;
      this.startBelt(B, rage ? 2 : 1);
      return;
    }
    // acid from the clouds: red circles where you stand and round you, then it falls
    B.slamCd -= dt;
    if (B.slamCd <= 0) {
      B.slamCd = rage ? 5.5 : 7.5;
      for (let i = 0; i < (rage ? 5 : 4); i++) {
        const a = rand(0, TAU), r = i ? rand(3, 5.5) : 0;
        this.twists.hazards.push({ x: clamp(P.x + P.vx * 0.5 + Math.cos(a) * r, -34, 34), z: clamp(P.z + P.vz * 0.5 + Math.sin(a) * r, -34, 34), r: 2.2, t: 0, delay: 1.3 + i * 0.12, dmg: 18 });
      }
    }
    // it sends its corsairs in (none come during a duel: spawn refuses them then)
    B.spawnCd -= dt;
    if (B.spawnCd <= 0) {
      B.spawnCd = rage ? 8 : 10;
      for (let i = 0; i < 3; i++) this.spawn('corsair', B.x + rand(-3, 3), B.z + rand(-3, 3));
      if (rage) this.spawn('warden', B.x + rand(-2, 2), B.z + rand(-2, 2));
    }
  }

  // the Belt lines up: three red lanes side by side toward the hero, then the beams
  startBelt(B, reps = 1, again = false) {
    const P = this.player, ang = Math.atan2(P.x - B.x, P.z - B.z);
    const A = { type: 'belt', t: 0, warm: again ? 0.9 : 1.15, fire: 0.45, ang, x: B.x, z: B.z, len: 30, w: 1.5, gap: 3.6, reps, hit: false };
    B.act = A;
    for (let i = -1; i <= 1; i++) this.warn.lane(B.x + Math.cos(ang) * i * A.gap, B.z - Math.sin(ang) * i * A.gap, ang, A.len, A.w, A.warm);
    this.app.sfx.play('alarm');
  }

  // The Mourning Engine: it stalks the hero slowly on its three legs. It draws everything toward
  // itself: the ring round it turns inward (the warning), then for a moment the hero is pulled in
  // (run against it, or dash) and its heart bursts in a ring of grief-bolts, hardest right beside it.
  // Shards of the dead world fall where the hero stands; slow fans of ghost-bolts; it calls its shades
  // and, wounded, a pair of binders.
  updateEngine(B, dt) {
    const P = this.player;
    const dx = P.x - B.x, dz = P.z - B.z, d = Math.hypot(dx, dz) || 1;
    const rage = B.hp < B.max * 0.5, sc = B.model.group.scale.x || 1;
    B.y = 0;
    const A = B.act && B.act.type === 'pull' ? B.act : null;
    if (!A) {
      const want = d > 9 ? 1 : d < 5.5 ? -0.5 : 0, spd = rage ? 2.0 : 1.5;
      B.x += (dx / d) * want * spd * dt;
      B.z += (dz / d) * want * spd * dt;
      B.yaw = angleLerp(B.yaw, Math.atan2(dx, dz), 1 - Math.exp(-2.5 * dt));
    }
    const rr = Math.hypot(B.x, B.z);
    if (rr > ARENA_R - 4) {
      B.x *= (ARENA_R - 4) / rr;
      B.z *= (ARENA_R - 4) / rr;
    }
    if (A) {
      A.t += dt;
      // (it draws the hero to its feet, not into its body)
      if (A.t >= A.warm && A.t < A.warm + A.dur && !P.dead && d < A.r && d > B.r + 1 && this.phase === 'play') {
        // the pull: toward its heart, stronger the nearer
        const f = A.force * (0.55 + 0.45 * (1 - d / A.r));
        P.x -= (dx / d) * f * dt;
        P.z -= (dz / d) * f * dt;
        if (Math.random() < dt * 25) this.particles.burst(P.x, 1, P.z, Maldek.VIOLET, 2, 2, 0.1, 0.35, 1);
      }
      if (!A.burst && A.t >= A.warm + A.dur) {
        A.burst = true;
        const n = rage ? 18 : 14, a0 = rand(0, TAU);
        for (let k = 0; k < n; k++) {
          const a = a0 + (k / n) * TAU;
          this.ebullets.push({ x: B.x, z: B.z, vx: Math.sin(a) * 7, vz: Math.cos(a) * 7, dmg: 10, life: 4 });
        }
        if (d < 3.4 * sc + 0.5) this.damagePlayer(20, B.name);
        this.rings.spawn(B.x, B.z, 6 * sc, Maldek.VIOLET, 0.6);
        this.particles.burst(B.x, 3 * sc, B.z, 0xd88aff, 40, 10, 0.2, 0.8, 4);
        this.shake = Math.max(this.shake, 0.5);
        this.app.sfx.play('boom');
      }
      if (A.t >= A.warm + A.dur + 0.3) B.act = null;
      return;
    }
    if (this.phase !== 'play' || B.guard > 0) return;
    // a slow fan of ghost-bolts
    B.volleyCd -= dt;
    if (B.volleyCd <= 0) {
      B.volleyCd = rage ? 1.8 : 2.6;
      const a0 = Math.atan2(dx, dz), n = rage ? 7 : 5;
      for (let k = 0; k < n; k++) {
        const a = a0 + (k - (n - 1) / 2) * 0.2;
        this.ebullets.push({ x: B.x, z: B.z, vx: Math.sin(a) * 6.5, vz: Math.cos(a) * 6.5, dmg: 9, life: 4.5 });
      }
      this.app.sfx.play('bossfire');
    }
    // the pull
    B.chargeCd -= dt;
    if (B.chargeCd <= 0) {
      B.chargeCd = rage ? 6 : 8.5;
      B.act = { type: 'pull', t: 0, warm: 1.1, dur: 1.4, r: Maldek.PULL_R * sc, force: rage ? 5.2 : 4.2, burst: false };
      B.pulls = (B.pulls || 0) + 1;
      if (B.pulls <= 2) this.app.ui.banner('IT DRAWS YOU IN', 'Run against the pull, or dash', 1.1);
      this.app.sfx.play('alarm');
      return;
    }
    // shards of the dead world fall where you stand and round you
    B.slamCd -= dt;
    if (B.slamCd <= 0) {
      B.slamCd = rage ? 5 : 7;
      for (let i = 0; i < (rage ? 5 : 4); i++) {
        const a = rand(0, TAU), r = i ? rand(3, 5.5) : 0;
        this.twists.hazards.push({ x: clamp(P.x + P.vx * 0.5 + Math.cos(a) * r, -34, 34), z: clamp(P.z + P.vz * 0.5 + Math.sin(a) * r, -34, 34), r: 2.2, t: 0, delay: 1.3 + i * 0.12, dmg: 18 });
      }
    }
    // it calls its dead (none come during a duel: spawn refuses them then)
    B.spawnCd -= dt;
    if (B.spawnCd <= 0) {
      B.spawnCd = rage ? 8 : 10;
      for (let i = 0; i < 3; i++) this.spawn('shade', B.x + rand(-3, 3), B.z + rand(-3, 3));
      if (rage) this.spawn('binder', B.x + rand(-2, 2), B.z + rand(-2, 2));
    }
  }

  // The Magister: it walks slowly toward the hero, glaive in hand. It opens small gates round the
  // hero that fire through after a moment (a red lane shows each line first: step out of it); it
  // steps through a gate to a marked spot in front of or beside the hero and strikes there (a red
  // circle shows where: never behind, under the buttons on a phone); it scatters snares; it calls
  // its hunters and hounds.
  updateMagister(B, dt) {
    const P = this.player;
    if (!this.gateMarks) this.gateMarks = Orion.makeGateMarks(this.scene, 6);
    const dx = P.x - B.x, dz = P.z - B.z, d = Math.hypot(dx, dz) || 1;
    const rage = B.hp < B.max * 0.5;
    B.y = 0;
    // its gates round the hero: open, fire through, close
    this.gateList = this.gateList || [];
    for (const g of this.gateList) {
      g.t += dt;
      g.k = clamp(g.t / 0.3, 0, 1) * (g.t > g.warm + 0.5 ? clamp(1 - (g.t - g.warm - 0.5) / 0.3, 0, 1) : 1);
      if (!g.fired && g.t >= g.warm) {
        g.fired = true;
        for (let k = -1; k <= 1; k++) {
          const a = g.face + k * 0.1;
          this.ebullets.push({ x: g.x, z: g.z, vx: Math.sin(a) * 11, vz: Math.cos(a) * 11, dmg: 10, life: 2.4 });
        }
        this.app.sfx.play('bossfire');
      }
    }
    this.gateList = this.gateList.filter((g) => g.t < g.warm + 0.8);
    const S = B.act && B.act.type === 'step' ? B.act : null;
    if (S) {
      S.t += dt;
      if (!S.moved && S.t >= S.warm) {
        S.moved = true;
        B.x = S.x;
        B.z = S.z;
        if (dist2(P.x, P.z, S.x, S.z) < 3.5 * 3.5) this.damagePlayer(18, B.name);
        this.rings.spawn(S.x, S.z, 3.5, Orion.BLUE, 0.5);
        this.particles.burst(S.x, 1.5, S.z, Orion.STAR, 30, 8, 0.2, 0.7, 3);
        this.shake = Math.max(this.shake, 0.5);
        this.app.sfx.play('boom');
      }
      if (S.t >= S.warm + 0.35) B.act = null;
      return;
    }
    const want = d > 8 ? 1 : d < 5 ? -0.6 : 0, spd = rage ? 2.4 : 1.8;
    B.x += (dx / d) * want * spd * dt;
    B.z += (dz / d) * want * spd * dt;
    B.yaw = angleLerp(B.yaw, Math.atan2(dx, dz), 1 - Math.exp(-3 * dt));
    const rr = Math.hypot(B.x, B.z);
    if (rr > ARENA_R - 4) {
      B.x *= (ARENA_R - 4) / rr;
      B.z *= (ARENA_R - 4) / rr;
    }
    if (this.phase !== 'play' || B.guard > 0) return;
    // the gates round the hero
    B.volleyCd -= dt;
    if (B.volleyCd <= 0) {
      B.volleyCd = rage ? 3.4 : 4.6;
      const n = rage ? 4 : 3, a0 = rand(0, TAU);
      for (let i = 0; i < n; i++) {
        const a = a0 + (i / n) * TAU, gx = P.x + Math.sin(a) * 7, gz = P.z + Math.cos(a) * 7;
        const face = Math.atan2(P.x - gx, P.z - gz);
        this.gateList.push({ x: gx, z: gz, face, t: 0, warm: 1.1, k: 0, fired: false });
        this.warn.lane(gx, gz, face, 14, 1.4, 1.1);
      }
      this.app.sfx.play('alarm');
    }
    // stepping through a gate to a spot in front of or beside the hero (the camera looks toward -z
    // from behind the hero: in front is -z), inside the duel's ring when there is one
    B.chargeCd -= dt;
    if (B.chargeCd <= 0) {
      B.chargeCd = rage ? 6.5 : 9;
      const side = Math.random() < 0.5 ? -1 : 1;
      let x = P.x + side * rand(2.5, 4), z = P.z - rand(1, 3);
      const D = this.duel && this.duel.on ? this.duel : null;
      if (D) {
        const ox = x - D.x, oz = z - D.z, od = Math.hypot(ox, oz), lim = D.r - 2.5;
        if (od > lim) {
          x = D.x + (ox / od) * lim;
          z = D.z + (oz / od) * lim;
        }
      }
      B.act = { type: 'step', t: 0, warm: 1.2, x, z, moved: false };
      this.warn.cone(x, z, 0, 3.5, Math.PI, 1.2);
      this.app.sfx.play('alarm');
      return;
    }
    // snares round the hero
    B.slamCd -= dt;
    if (B.slamCd <= 0) {
      B.slamCd = rage ? 6 : 8;
      for (let i = 0; i < 3; i++) {
        const a = rand(0, TAU), r = rand(2.5, 5);
        this.laySnare(P.x + Math.cos(a) * r, P.z + Math.sin(a) * r, null);
      }
    }
    // it calls its hunters and hounds (none come during a duel: spawn refuses them then)
    B.spawnCd -= dt;
    if (B.spawnCd <= 0) {
      B.spawnCd = rage ? 8 : 10;
      for (let i = 0; i < 2; i++) this.spawn('hunter', B.x + rand(-3, 3), B.z + rand(-3, 3));
      for (let i = 0; i < 4; i++) this.spawn('hound', B.x + rand(-3, 3), B.z + rand(-3, 3));
    }
  }

  // your Shadow's body: your own hero, cast in dark violet glass
  makeShadow() {
    const H = (Models.HERO_MODELS[this.heroDef.id] || Models.makeLyra)();
    const violet = new THREE.Color(0x2a1048);
    H.group.traverse((o) => {
      if (!(o.isMesh || o.isPoints) || o.userData.outline) return;
      o.material = o.material.clone();
      if (!o.material.color) return; // (a shader of its own keeps its look)
      if (o.material.isMeshBasicMaterial || o.isPoints) o.material.color = glow(0xb070ff, 2.4);
      else {
        o.material.color.multiplyScalar(0.22).lerp(violet, 0.55);
        if (o.material.emissive) o.material.emissive.set(0x1a0638);
      }
    });
    H.group.scale.setScalar(1.55);
    const group = new THREE.Group();
    group.add(H.group);
    group.add(Models.lightPool(0x8a5cff, 3.4));
    let last = 0;
    const update = (B, t) => {
      const dt = Math.min(0.1, Math.max(0, t - last));
      last = t;
      Models.animateHero(H, t, B.moving || 0, dt, false, false, 0);
    };
    return { group, inner: H.group, update, armoured: false };
  }

  // The Shadow: your reflection. It stands where your mirror image stands (straight across the
  // centre), throws your own light back at you, sends out dark pulses, and now and then trades places.
  updateShadow(B, dt) {
    const P = this.player, rage = B.hp < B.max * 0.5;
    B.y = 0;
    const A = B.act;
    if (A && A.type === 'swap') {
      A.t += dt;
      B.moving = 0;
      if (A.t >= 1.0 && !A.done) {
        A.done = true;
        const px = P.x, pz = P.z;
        P.x = B.x;
        P.z = B.z;
        B.x = px;
        B.z = pz;
        P.invuln = Math.max(P.invuln, 0.6);
        this.collide(P, 0.45);
        this.app.flash(0.35);
        this.app.sfx.play('portal');
        this.rings.spawn(P.x, P.z, 3, 0xb070ff, 0.5);
        this.rings.spawn(B.x, B.z, 3, 0xb070ff, 0.5);
      }
      if (A.t > 1.3) B.act = null;
    } else {
      // it stands where your mirror image would: across the middle of the fight, the duel ring's
      // middle once the ring is drawn (round the arena's middle that spot mostly lay outside the
      // ring, and it stood pressed against the ring's wall, looking stuck)
      const D = this.duel && this.duel.on ? this.duel : null, ox = D ? D.x : 0, oz = D ? D.z : 0;
      let mx = 2 * ox - P.x, mz = 2 * oz - P.z;
      if (Math.hypot(mx - P.x, mz - P.z) < 5) {
        // near the centre it keeps a few steps away
        const a = Math.atan2(P.z - oz, P.x - ox) + Math.PI / 2;
        mx = P.x + Math.cos(a) * 5;
        mz = P.z + Math.sin(a) * 5;
      }
      const dx = mx - B.x, dz = mz - B.z, d = Math.hypot(dx, dz);
      const spd = (rage ? 1.15 : 0.95) * this.stats.speed;
      if (d > 0.2) {
        const st = Math.min(d, spd * dt);
        let ux = dx / d, uz = dz / d;
        // a rock in the way: it walks round it, not into it (its mirror path crosses the middle of the
        // arena, and on Phobos two rocks stand on Stickney's rim: pushed straight back out, it stood
        // pinned against them, grinding round at a fifth of its speed)
        for (const ob of this.obstacles) {
          const ox = ob.x - B.x, oz = ob.z - B.z, rr = ob.r + B.r * 0.6 + 0.3;
          const ahead = ox * ux + oz * uz;
          if (ahead <= -0.2 || ahead > Math.min(d, rr + 2.5)) continue;
          const lat = oz * ux - ox * uz; // where the rock stands beside the path (+ on its left)
          if (Math.abs(lat) >= rr) continue;
          const s = lat >= 0 ? 1 : -1, wx = ob.x + uz * s * rr * 1.2, wz = ob.z - ux * s * rr * 1.2;
          const wd = Math.hypot(wx - B.x, wz - B.z) || 1;
          ux = (wx - B.x) / wd;
          uz = (wz - B.z) / wd;
          break;
        }
        B.x += ux * st;
        B.z += uz * st;
      }
      B.moving = d > 0.4 ? 1 : 0;
    }
    const tx = P.x - B.x, tz = P.z - B.z, td = Math.hypot(tx, tz) || 1;
    B.yaw = angleLerp(B.yaw, Math.atan2(tx, tz), 1 - Math.exp(-8 * dt));
    this.collide(B, B.r * 0.6);
    const rr = Math.hypot(B.x, B.z);
    if (rr > ARENA_R - 2) {
      B.x *= (ARENA_R - 2) / rr;
      B.z *= (ARENA_R - 2) / rr;
    }
    if (this.phase !== 'play' || (A && A.type === 'swap')) return;
    // hide from it and it comes for you: untouched for a while, it steps through the mirror to your side
    B.calm = B.hp < (B.prevHp ?? B.hp) ? 0 : (B.calm || 0) + dt;
    B.prevHp = B.hp;
    if (B.calm > 9) {
      B.calm = 0;
      const a = rand(0, TAU);
      this.particles.burst(B.x, 1.2, B.z, 0xb070ff, 24, 6, 0.15, 0.5, 2);
      B.x = clamp(P.x + Math.cos(a) * 5.5, -ARENA_R + 3, ARENA_R - 3);
      B.z = clamp(P.z + Math.sin(a) * 5.5, -ARENA_R + 3, ARENA_R - 3);
      this.particles.burst(B.x, 1.2, B.z, 0xb070ff, 24, 6, 0.15, 0.5, 2);
      this.rings.spawn(B.x, B.z, 3, 0xb070ff, 0.5);
      this.app.ui.toast('Your Shadow steps through the mirror…', 1.6);
      this.app.sfx.play('portal');
    }
    // your own bolts, turned against you
    B.volleyCd -= dt;
    if (B.volleyCd <= 0) {
      B.volleyCd = rage ? 0.9 : 1.3;
      const a = Math.atan2(tx, tz);
      for (let i = -1; i <= 1; i++) this.ebullets.push({ x: B.x, z: B.z, vx: Math.sin(a + i * 0.12) * 11, vz: Math.cos(a + i * 0.12) * 11, dmg: 8, life: 4 });
    }
    // a pulse of dark light
    B.ringCd -= dt;
    if (B.ringCd <= 0) {
      B.ringCd = rage ? 4.5 : 6.5;
      const n = rage ? 20 : 14, off = rand(0, TAU);
      for (let i = 0; i < n; i++) {
        const a = off + (i / n) * TAU;
        this.ebullets.push({ x: B.x, z: B.z, vx: Math.sin(a) * 6, vz: Math.cos(a) * 6, dmg: 9, life: 4 });
      }
      this.app.sfx.play('bossfire');
    }
    // trading places: a warning ring under you both, then the world flips
    B.chargeCd -= dt;
    if (B.chargeCd <= 0 && td > 6) {
      B.chargeCd = rage ? 7 : 10;
      B.act = { type: 'swap', t: 0 };
      this.twists.hazards.push({ x: P.x, z: P.z, r: 1.6, t: 0, delay: 1, dmg: 0, ring: true });
      this.twists.hazards.push({ x: B.x, z: B.z, r: 1.6, t: 0, delay: 1, dmg: 0, ring: true });
      this.app.ui.banner('MIRROR', 'It is about to trade places with you', 1.2);
      this.app.sfx.play('alarm');
    }
    // reflections come to its side
    B.spawnCd -= dt;
    if (B.spawnCd <= 0) {
      B.spawnCd = rage ? 7 : 9;
      for (let i = 0; i < 4; i++) this.spawn('scaleling', B.x + rand(-3, 3), B.z + rand(-3, 3));
    }
    if (td < B.r + 0.6) this.damagePlayer(12);
  }

  // Solar Sentinel: floats round you at a distance; throws rings of fire from its own heart, sweeps
  // flares, calls sunspots down where you stand, and wakes Flare Sprites.
  updateSentinel(B, dt) {
    const P = this.player;
    const dx = P.x - B.x, dz = P.z - B.z, d = Math.hypot(dx, dz) || 1;
    const rage = B.hp < B.max * 0.5;
    B.y = B.hoverY + Math.sin(B.t * 1.4) * 0.35;
    const want = d > 10 ? 1 : d < 6.5 ? -0.6 : 0, side = (rage ? 2.4 : 1.6) * (Math.sin(B.t * 0.35) >= 0 ? 1 : -1);
    B.x += ((dx / d) * want * 3.2 + (-dz / d) * side) * dt;
    B.z += ((dz / d) * want * 3.2 + (dx / d) * side) * dt;
    B.yaw = angleLerp(B.yaw, Math.atan2(dx, dz), 1 - Math.exp(-3 * dt));
    const rr = Math.hypot(B.x, B.z);
    if (rr > ARENA_R - 4) {
      B.x *= (ARENA_R - 4) / rr;
      B.z *= (ARENA_R - 4) / rr;
    }
    if (B.act) {
      B.act.t += dt;
      if (B.act.t > 0.6) B.act = null;
    }
    if (this.phase !== 'play') return;
    B.ringCd -= dt;
    if (B.ringCd <= 0) {
      B.ringCd = rage ? 3.4 : 4.8;
      B.act = { type: 'ring', t: 0 };
      this.spawnFireRing(B.x, B.z, rage ? 2 : 3, rage ? 8.5 : 7.5);
    }
    B.laserCd = (B.laserCd ?? 5) - dt;
    if (B.laserCd <= 0 && !this.twists.laserShot) {
      B.laserCd = rage ? 5 : 7;
      this.twists.fireLaser(B);
    }
    B.beamCd -= dt;
    if (B.beamCd <= 0) {
      // sunspots: the ground under you darkens, then burns
      B.beamCd = rage ? 5.5 : 7.5;
      for (let i = 0; i < (rage ? 4 : 3); i++) {
        const a = rand(0, TAU), r = i ? rand(3, 5) : 0;
        this.twists.hazards.push({ x: clamp(P.x + P.vx * 0.5 + Math.cos(a) * r, -34, 34), z: clamp(P.z + P.vz * 0.5 + Math.sin(a) * r, -34, 34), r: 2.2, t: 0, delay: 1.3 + i * 0.15, dmg: 18 });
      }
    }
    B.spawnCd -= dt;
    if (B.spawnCd <= 0) {
      B.spawnCd = rage ? 7 : 9;
      for (let i = 0; i < 3; i++) this.spawn('flare', B.x + rand(-3, 3), B.z + rand(-3, 3));
    }
  }

  // Mantid Praetor: walks you down; whirls its scythes in a ring (the red ring shows the reach),
  // leaps across the field to land where you were going, and calls stalkers from the hive.
  updatePraetor(B, dt) {
    const P = this.player;
    const dx = P.x - B.x, dz = P.z - B.z, d = Math.hypot(dx, dz) || 1;
    const rage = B.hp < B.max * 0.5;
    const A = B.act;
    if (A) {
      A.t += dt;
      if (A.type === 'whirl') {
        B.y = 0;
        if (A.t >= 0.75 && !A.hit) {
          A.hit = true;
          this.shake = Math.max(this.shake, 0.6);
          this.app.sfx.play('whoosh');
          this.rings.spawn(B.x, B.z, A.r * 1.15, 0xd8ff5a, 0.45);
          this.particles.burst(B.x, 1.5, B.z, 0xd8ff5a, 30, 10, 0.18, 0.6, 2);
          if (dist2(P.x, P.z, B.x, B.z) < A.r * A.r) this.damagePlayer(B.mini ? 15 : 24);
          for (const e of this.query(B.x, B.z, A.r).slice()) {
            const ex = e.x - B.x, ez = e.z - B.z, ed = Math.hypot(ex, ez) || 1;
            e.kx += (ex / ed) * 9;
            e.kz += (ez / ed) * 9;
          }
          if (rage) {
            for (let i = 0; i < 14; i++) {
              const a = (i / 14) * TAU;
              this.ebullets.push({ x: B.x, z: B.z, vx: Math.sin(a) * 7, vz: Math.cos(a) * 7, dmg: 9, life: 3 });
            }
          }
        }
        if (A.t > 1.35) B.act = null;
      } else if (A.type === 'leap') {
        const k = clamp((A.t - 0.35) / A.dur, 0, 1);
        if (A.t < 0.35) B.y = 0;
        else {
          B.x = lerp(A.x0, A.x1, k);
          B.z = lerp(A.z0, A.z1, k);
          B.y = Math.sin(k * Math.PI) * 7;
        }
        if (k >= 1 && !A.hit) {
          A.hit = true;
          B.y = 0;
          this.shake = Math.max(this.shake, 0.9);
          this.app.sfx.play('boom');
          this.rings.spawn(B.x, B.z, A.r * 1.3, 0xd8ff5a, 0.5);
          this.particles.burst(B.x, 0.3, B.z, this.dustColor, 40, 12, 0.22, 0.7, 3);
          if (dist2(P.x, P.z, B.x, B.z) < A.r * A.r) this.damagePlayer(B.mini ? 16 : 26);
          const n = B.mini ? 0 : rage ? 16 : 8;
          for (let i = 0; i < n; i++) {
            const a = (i / n) * TAU + 0.2;
            this.ebullets.push({ x: B.x, z: B.z, vx: Math.sin(a) * 6.5, vz: Math.cos(a) * 6.5, dmg: 9, life: 3 });
          }
        }
        if (A.t > 0.35 + A.dur + 0.45) B.act = null;
      }
    } else {
      B.y = 0;
      const spd = rage ? 3.1 : 2.4;
      B.x += (dx / d) * spd * dt;
      B.z += (dz / d) * spd * dt;
      B.yaw = angleLerp(B.yaw, Math.atan2(dx, dz), 1 - Math.exp(-4 * dt));
      if (this.phase === 'play') {
        B.slamCd -= dt;
        B.chargeCd -= dt;
        if (B.slamCd <= 0 && d < 6.5) {
          B.slamCd = rage ? 3.2 : 4.4;
          const r = B.mini ? 4.2 : 5.6;
          B.act = { type: 'whirl', t: 0, r };
          this.twists.hazards.push({ x: B.x, z: B.z, r, t: 0, delay: 0.75, dmg: 0, ring: true });
          this.app.sfx.play('alarm');
        } else if (B.chargeCd <= 0 && d > 3.5) {
          B.chargeCd = rage ? 4.6 : 6.5;
          const tx = clamp(P.x + P.vx * 0.6, -ARENA_R + 5, ARENA_R - 5), tz = clamp(P.z + P.vz * 0.6, -ARENA_R + 5, ARENA_R - 5);
          const r = B.mini ? 3.4 : 4.2, dur = 1.0;
          B.act = { type: 'leap', t: 0, x0: B.x, z0: B.z, x1: tx, z1: tz, dur, r };
          B.yaw = Math.atan2(tx - B.x, tz - B.z);
          this.twists.hazards.push({ x: tx, z: tz, r, t: 0, delay: 0.35 + dur, dmg: 0, ring: true });
          this.app.sfx.play('alarm');
        }
      }
    }
    if (!B.act || B.act.type !== 'leap') this.collide(B, B.r * 0.6);
    const rr = Math.hypot(B.x, B.z);
    if (rr > ARENA_R - 3) {
      B.x *= (ARENA_R - 3) / rr;
      B.z *= (ARENA_R - 3) / rr;
    }
    if (this.phase !== 'play') return;
    B.spawnCd -= dt;
    if (B.spawnCd <= 0) {
      B.spawnCd = rage ? 6.5 : 8.5;
      for (let i = 0; i < (B.mini ? 2 : 3); i++) this.spawn(i ? 'mantling' : 'stalker', B.x + rand(-3, 3), B.z + rand(-3, 3));
    }
    if (!B.act && d < B.r + 0.6) this.damagePlayer(16);
  }

  // Mantid Seer: floats over the slope, calls lava down round you, throws fans of mind-lances,
  // and blinks away when you close in. Burrowers answer its call.
  updateSeer(B, dt) {
    const P = this.player;
    const dx = P.x - B.x, dz = P.z - B.z, d = Math.hypot(dx, dz) || 1;
    const rage = B.hp < B.max * 0.5;
    const base = B.mini ? 0.72 : 1;
    B.y = B.hoverY + Math.sin(B.t * 1.2) * 0.4;
    B.yaw = angleLerp(B.yaw, Math.atan2(dx, dz), 1 - Math.exp(-3 * dt));
    const A = B.act;
    if (A) {
      A.t += dt;
      if (A.type === 'blink') {
        // it fades out, moves, and fades back in somewhere else
        const s = A.t < 0.35 ? 1 - A.t / 0.35 : A.t < 0.55 ? 0 : Math.min(1, (A.t - 0.55) / 0.35);
        B.model.group.scale.setScalar(Math.max(0.02, s) * base);
        if (A.t >= 0.35 && !A.moved) {
          A.moved = true;
          B.x = A.x;
          B.z = A.z;
          this.particles.burst(B.x, B.y, B.z, 0x8ff6ff, 30, 8, 0.18, 0.6, 2);
        }
        if (A.t > 0.95) {
          B.act = null;
          B.model.group.scale.setScalar(base);
        }
      } else if (A.t > 0.9) B.act = null;
    } else {
      // keep its distance, drifting sideways
      const want = d > 10 ? 1 : d < 7 ? -0.7 : 0;
      const side = (rage ? 2.2 : 1.5) * (Math.sin(B.t * 0.4) >= 0 ? 1 : -1);
      B.x += ((dx / d) * want * 3 + (-dz / d) * side) * dt;
      B.z += ((dz / d) * want * 3 + (dx / d) * side) * dt;
    }
    const rr = Math.hypot(B.x, B.z);
    if (rr > ARENA_R - 4) {
      B.x *= (ARENA_R - 4) / rr;
      B.z *= (ARENA_R - 4) / rr;
    }
    if (this.phase !== 'play' || (A && A.type === 'blink')) return;
    // the mountain answers: lava bombs round where you are going
    B.beamCd -= dt;
    if (B.beamCd <= 0) {
      B.beamCd = rage ? 4.2 : 5.8;
      B.act = { type: 'eruption', t: 0 };
      const n = rage ? 8 : 6, cx = P.x + P.vx * 0.6, cz = P.z + P.vz * 0.6;
      this.twists.hazards.push({ x: clamp(cx, -34, 34), z: clamp(cz, -34, 34), r: 2.4, t: 0, delay: 1.4, dmg: 22 });
      for (let i = 0; i < n; i++) {
        const a = (i / n) * TAU + rand(0, 0.5), r = rand(3.5, 6);
        this.twists.hazards.push({ x: clamp(cx + Math.cos(a) * r, -34, 34), z: clamp(cz + Math.sin(a) * r, -34, 34), r: 2.1, t: 0, delay: 1.4 + rand(0, 0.6), dmg: 20 });
      }
      this.app.sfx.play('alarm');
    }
    B.volleyCd -= dt;
    if (B.volleyCd <= 0) {
      B.volleyCd = rage ? 1.8 : 2.6;
      if (!B.act) B.act = { type: 'lance', t: 0 };
      const a = Math.atan2(dx, dz), n = rage ? 7 : 5;
      for (let i = 0; i < n; i++) {
        const o = (i - (n - 1) / 2) * 0.16;
        this.ebullets.push({ x: B.x, z: B.z, vx: Math.sin(a + o) * 9, vz: Math.cos(a + o) * 9, dmg: 9, life: 4 });
      }
      this.app.sfx.play('bossfire');
    }
    B.chargeCd -= dt;
    if (B.chargeCd <= 0 && (d < 4.5 || B.chargeCd < -6)) {
      B.chargeCd = rage ? 5 : 7.5;
      const a = rand(0, TAU), r = rand(9, 12);
      B.act = { type: 'blink', t: 0, x: clamp(P.x + Math.cos(a) * r, -30, 30), z: clamp(P.z + Math.sin(a) * r, -30, 30) };
      this.app.sfx.play('portal');
    }
    B.spawnCd -= dt;
    if (B.spawnCd <= 0) {
      B.spawnCd = rage ? 7 : 9.5;
      for (let i = 0; i < (B.mini ? 2 : 3); i++) {
        const a = rand(0, TAU);
        // in a duel the mountain answers with falling rock where the hero stands
        if (B.duel) this.twists.hazards.push({ x: P.x + Math.cos(a) * rand(0, 3), z: P.z + Math.sin(a) * rand(0, 3), r: 2, t: 0, delay: 1.2, dmg: 14 });
        else this.spawn('burrower', P.x + Math.cos(a) * 8, P.z + Math.sin(a) * 8);
      }
    }
  }

  // Hive Queen: slow and huge. She spits acid where you are going, lays a brood that hatches at
  // once, charges, and once wounded screams out rings of spines.
  updateQueen(B, dt) {
    const P = this.player;
    const dx = P.x - B.x, dz = P.z - B.z, d = Math.hypot(dx, dz) || 1;
    const rage = B.hp < B.max * 0.5;
    B.y = 0;
    const A = B.act;
    if (A) {
      A.t += dt;
      if (A.type === 'charge') {
        if (A.t < 0.9) {
          B.yaw = angleLerp(B.yaw, Math.atan2(A.dx, A.dz), 1 - Math.exp(-8 * dt));
          B.flash = Math.sin(A.t * 40) > 0 ? 0.05 : 0;
        } else if (A.t < 1.6) {
          B.x += A.dx * 16 * dt;
          B.z += A.dz * 16 * dt;
          if (Math.random() < 0.7) this.particles.burst(B.x, 0.3, B.z, this.dustColor, 3, 3, 0.18, 0.4, 1);
          if (!A.hit && dist2(P.x, P.z, B.x, B.z) < (B.r + 0.6) ** 2) {
            A.hit = true;
            this.damagePlayer(30);
          }
        } else B.act = null;
      } else if (A.type === 'acid') {
        if (A.t >= 0.5 && !A.fired) {
          A.fired = true;
          const n = rage ? 6 : 4;
          for (let i = 0; i < n; i++) {
            const lead = 0.6 + i * 0.25;
            this.lobs.push({ x0: B.x, z0: B.z, x1: P.x + P.vx * lead + rand(-2.5, 2.5), z1: P.z + P.vz * lead + rand(-2.5, 2.5), t: 0, dur: 1.1 + i * 0.1 });
          }
          this.app.sfx.play('hit');
        }
        if (A.t > 1.0) B.act = null;
      } else if (A.type === 'brood') {
        if (A.t >= 0.6 && !A.fired) {
          A.fired = true;
          for (let i = 0; i < (B.mini ? 3 : rage ? 6 : 4); i++) {
            const a = rand(0, TAU);
            this.spawn('hivewing', B.x + Math.cos(a) * 3, B.z + Math.sin(a) * 3);
          }
          for (let i = 0; i < 5; i++) {
            const a = rand(0, TAU);
            this.spawn('mantling', B.x + Math.cos(a) * 3.5, B.z + Math.sin(a) * 3.5);
          }
          // in a duel the brood is acid: it rains round the hero
          if (B.duel) for (let i = 0; i < 6; i++) this.lobs.push({ x0: B.x, z0: B.z, x1: P.x + rand(-4, 4), z1: P.z + rand(-4, 4), t: 0, dur: 0.9 + i * 0.12 });
          this.particles.burst(B.x, 1, B.z, 0xffb84a, 40, 8, 0.2, 0.8, 3);
          this.rings.spawn(B.x, B.z, 5, 0xffb84a, 0.5);
        }
        if (A.t > 1.2) B.act = null;
      } else if (A.type === 'screech') {
        if (A.t >= 0.5 && !A.fired) {
          A.fired = true;
          this.shake = Math.max(this.shake, 0.6);
          for (let i = 0; i < 24; i++) {
            const a = (i / 24) * TAU;
            this.ebullets.push({ x: B.x, z: B.z, vx: Math.sin(a) * 6.5, vz: Math.cos(a) * 6.5, dmg: 10, life: 4 });
          }
          this.app.sfx.play('bossfire');
        }
        if (A.t > 1.0) B.act = null;
      } else B.act = null;
    } else {
      const spd = rage ? 2.3 : 1.7;
      B.x += (dx / d) * spd * dt;
      B.z += (dz / d) * spd * dt;
      B.yaw = angleLerp(B.yaw, Math.atan2(dx, dz), 1 - Math.exp(-2.5 * dt));
      if (this.phase === 'play') {
        B.volleyCd -= dt;
        B.spawnCd -= dt;
        B.chargeCd -= dt;
        B.ringCd -= dt;
        if (B.chargeCd <= 0 && d > 4 && d < 22) {
          B.chargeCd = rage ? 5.5 : 7.5;
          B.act = { type: 'charge', t: 0, dx: dx / d, dz: dz / d };
          this.warn.lane(B.x, B.z, Math.atan2(dx, dz), 16 * 0.7 + B.r, B.r * 1.9, 0.9);
          this.rings.spawn(B.x, B.z, 4, 0xff3d3d, 0.6);
          this.app.sfx.play('alarm');
        } else if (B.spawnCd <= 0) {
          B.spawnCd = rage ? 8 : 11;
          B.act = { type: 'brood', t: 0 };
        } else if (rage && B.ringCd <= 0) {
          B.ringCd = 5;
          B.act = { type: 'screech', t: 0 };
        } else if (B.volleyCd <= 0) {
          B.volleyCd = rage ? 2.4 : 3.2;
          B.act = { type: 'acid', t: 0 };
        }
      }
    }
    this.collide(B, B.r * 0.6);
    const rr = Math.hypot(B.x, B.z);
    if (rr > ARENA_R - 3.5) {
      B.x *= (ARENA_R - 3.5) / rr;
      B.z *= (ARENA_R - 3.5) / rr;
    }
    if (!B.act && d < B.r + 0.6 && this.phase === 'play') this.damagePlayer(18);
  }

  // ---------------------------------------------------------------- the final duel
  startDuel(B) {
    const P = this.player, R = 16;
    // the ring: round the hero (round the beacon on a beacon stage), kept inside the arena
    let cx = this.beacon ? this.beacon.x : P.x, cz = this.beacon ? this.beacon.z : P.z;
    const lim = ARENA_R - R - 1.5, cr = Math.hypot(cx, cz);
    if (cr > lim) {
      cx *= lim / cr;
      cz *= lim / cr;
    }
    // the boss comes down inside it
    const bx = B.x - cx, bz = B.z - cz, bd = Math.hypot(bx, bz) || 1;
    if (bd > R - 4) {
      B.x = cx + (bx / bd) * (R - 4);
      B.z = cz + (bz / bd) * (R - 4);
    }
    // the field clears: every foe bursts into light (a golden elite leaves its chest)
    let n = 0;
    for (const e of this.enemies) {
      if (e.dead || e.fixed) continue;
      e.dead = true;
      if (e.elite) this.pickups.push({ kind: 'chest', v: 1, x: e.x, z: e.z, t: 0, mag: false, sp: 0 });
      if (n++ < 90) this.particles.burst(e.x, 0.9, e.z, 0xfff2c0, 3, 4, 0.12, 0.5, 2);
    }
    this.vacuum = true; // the light on the ground gathers to the hero
    B.duel = true;
    // with no swarm to soak up the hero's fire a duel boss needs far more health. It grows with the
    // hero's level (their damage climbs steeply with it), so the fight lasts about the same at any
    // point; the first stage is gentler
    const soft = (this.def.tier || 1) <= 1;
    B.hp = B.max = Math.max(B.max * 1.5, 160 * Math.pow(this.level, 1.6) * this.diff.hp * (soft ? 0.7 : 1)) * (DUEL_TOUGH[B.kind] || 1);
    if (this.duel) this.duel.ring.dispose();
    this.duel = { on: true, x: cx, z: cz, r: R, t: 0, k: 0, ring: BFX.makeDuelRing(this.scene, R) };
    this.duel.ring.group.position.set(cx, 0, cz);
  }

  updateDuel(dt) {
    const D = this.duel;
    if (!D) return;
    D.t += dt;
    const B = this.boss;
    if (D.on && (!B || B.dead)) {
      // the boss has fallen: the ring sinks away
      D.on = false;
      if (this.phase === 'play') this.vacuum = false;
    }
    D.k = D.on ? Math.min(1, D.t / 1.2) : Math.max(0, D.k - dt / 1.1);
    D.ring.set(D.k, this.clock);
    if (!D.on) {
      if (D.k <= 0) {
        D.ring.dispose();
        this.duel = null;
      }
      return;
    }
    if (D.t > 2.7 && !D.told && this.phase === 'play') {
      D.told = true;
      this.app.ui.banner('FINAL DUEL', 'Just you and the guardian · nothing else comes', 1.8, true);
    }
    // the hero stays inside (eased in during the first moments if the fight began outside it)
    const P = this.player, lim = D.r - 0.7;
    const dx = P.x - D.x, dz = P.z - D.z, d = Math.hypot(dx, dz);
    if (d > lim) {
      const k = D.t < 2.6 ? Math.min(1, dt * 5) : 1;
      P.x += (D.x + (dx / d) * lim - P.x) * k;
      P.z += (D.z + (dz / d) * lim - P.z) * k;
    }
    // and so does the boss, once it has landed
    if (B && B.active) {
      const bl = D.r - Math.max(1.2, B.r * 0.6);
      const bx = B.x - D.x, bz = B.z - D.z, bd = Math.hypot(bx, bz);
      if (bd > bl) {
        B.x = D.x + (bx / bd) * bl;
        B.z = D.z + (bz / bd) * bl;
      }
    }
  }

  // a final boss loses a third of its health: it roars, throws the hero back, breaks and burns
  bossPhase(B) {
    B.phaseN++;
    B.guard = 1.3;
    B.act = null;
    B.beam = null;
    this.warn.clear();
    const last = B.phaseN >= 3, col = last ? 0xff3a2a : 0xffa040;
    const P = this.player;
    this.ebullets.length = 0;
    const dx = P.x - B.x, dz = P.z - B.z, d = Math.hypot(dx, dz) || 1;
    if (d < 7) {
      P.x += (dx / d) * (7 - d);
      P.z += (dz / d) * (7 - d);
    }
    this.rings.spawn(B.x, B.z, 9, col, 0.7);
    this.rings.spawn(B.x, B.z, 5, 0xffffff, 0.45);
    this.particles.burst(B.x, Math.max(1, B.y + 1), B.z, col, 60, 13, 0.24, 1, 5);
    this.shake = Math.max(this.shake, 1);
    this.kick(0.12);
    this.app.flash(0.5);
    this.rush(0.5);
    this.app.sfx.play('boom');
    this.app.sfx.play('boss');
    // the armour gives way at the second phase: the core takes +25% from then on
    B.broken = true;
    BFX.breakOff(this, B, last ? 6 : 5);
    this.app.ui.banner(last ? 'LAST STAND' : 'PHASE 2', last ? 'Its core is burning out · it throws everything it has' : 'The armour breaks: +25% damage · it gets faster', 2);
  }

  // what a wounded final boss adds to its own moves: quicker attacks, then new ones
  bossExtras(B, dt) {
    if (B.dead || !B.active || B.mini) return;
    BFX.smoulder(this, B, dt);
    if (B.guard > 0) {
      B.guard -= dt;
      B.act = null;
      B.beam = null;
      return;
    }
    if (this.phase !== 'play' || B.phaseN < 2) return;
    const P = this.player, last = B.phaseN >= 3;
    const soft = (this.def.tier || 1) <= 1; // the first stage stays gentler
    // cooldowns run faster (never the wind-ups: those stay readable)
    const extra = (last ? 0.35 : 0.18) * (soft ? 0.5 : 1);
    if (!B.act && !B.beam) for (const k of BOSS_CDS) if (typeof B[k] === 'number') B[k] -= dt * extra;
    const dx = P.x - B.x, dz = P.z - B.z;
    // a fan of shots at the hero
    if (!soft || last) {
      B.fanCd = (B.fanCd ?? 2.5) - dt;
      if (B.fanCd <= 0) {
        B.fanCd = last ? 3.6 : 4.8;
        const a = Math.atan2(dx, dz);
        for (let i = -2; i <= 2; i++) this.ebullets.push({ x: B.x, z: B.z, vx: Math.sin(a + i * 0.16) * 8.5, vz: Math.cos(a + i * 0.16) * 8.5, dmg: 8, life: 4 });
        this.app.sfx.play('bossfire');
      }
    }
    // the last stand: a nova with one gap to slip through, shown a moment before
    if (last) {
      if (B.nova) {
        B.nova.t += dt;
        if (B.nova.t >= 0.8) {
          const n = 28, gap = B.nova.gap;
          for (let i = 0; i < n; i++) {
            const a = (i / n) * TAU;
            const off = Math.abs(((a - gap + Math.PI * 3) % TAU) - Math.PI);
            if (off < 0.42) continue;
            this.ebullets.push({ x: B.x, z: B.z, vx: Math.sin(a) * (soft ? 5.2 : 6.5), vz: Math.cos(a) * (soft ? 5.2 : 6.5), dmg: 10, life: 5 });
          }
          this.rings.spawn(B.x, B.z, 6, 0xff3a2a, 0.5);
          this.app.sfx.play('bossfire');
          B.nova = null;
        }
      } else {
        B.novaCd = (B.novaCd ?? 2) - dt;
        if (B.novaCd <= 0) {
          B.novaCd = soft ? 8 : 6.5;
          B.nova = { t: 0, gap: Math.atan2(dx, dz) + rand(-1.2, 1.2) };
          this.twists.hazards.push({ x: B.x, z: B.z, r: 3.5, t: 0, delay: 0.8, dmg: 0, ring: true });
          B.flash = 0.8;
        }
      }
    }
  }

  hitBoss(dmg) {
    const B = this.boss;
    if (!B || !B.active || B.dead) return;
    // (in a star's last trial, the hero's blows are weak where the floor is not theirs)
    if (this.special && this.special.bossDmg) dmg = this.special.bossDmg(dmg);
    if (this.twist && this.twist.dmgMul) dmg *= this.twist.dmgMul();
    if (this.kindle) dmg *= 1 + this.kindle / 100; // (Torin's fire)
    if (B.guard > 0) {
      B.flash = 0.03; // changing phase: nothing gets through
      return;
    }
    const crit = Math.random() < this.critChance();
    // once its armour is broken the exposed core takes extra damage
    // (Moon Shadow: a boss in the moon's shadow takes more from the other weapons; with the Eclipse power, the larger only)
    const lunarK = (B.lunarT || 0) > this.clock && this.src !== 'lunar' ? (this.eclipseT > 0 ? Math.max(1, B.lunarV / ECLIPSE_VULN) : B.lunarV) : 1;
    const d = dmg * this.stats.dmg * (this.stats.mass || 1) * (crit ? 2.2 : 1) * (B.broken ? 1.25 : 1) * (this.powers.frenzy > 0 ? 1.8 : 1) * (this.markT > 0 && this.marked === B ? MARK_MUL : 1) * (this.eclipseT > 0 ? ECLIPSE_VULN : 1) * lunarK;
    B.hp -= d;
    // (a raid: the blow counts toward the room's shared boss, as a share of this phone's own)
    if (this.room && this.room.mode === 'raid' && !B.mini) this.roomDmg += (d / B.max) * (this.room.bossMax || 6000) / Math.max(1, this.roomPlayers || 1);
    const lx = lunarK > 1 ? d * (1 - 1 / lunarK) : 0;
    this.dmgBy[this.src || 'other'] = (this.dmgBy[this.src || 'other'] || 0) + d - lx;
    if (lx) this.dmgBy.lunar = (this.dmgBy.lunar || 0) + lx;
    B.flash = 0.06;
    if (crit) this.crits++;
    this.floater(B.x, B.y + (B.flying ? 1.5 : 3.5), B.z, d, crit);
    // a final boss changes at two thirds and at one third of its health (one big hit can't skip a phase)
    if (!B.mini && B.hp > 0) {
      const at = B.phaseN === 1 ? 0.66 : B.phaseN === 2 ? 0.33 : 0;
      if (at && B.hp < B.max * at) {
        B.hp = B.max * at;
        this.bossPhase(B);
      }
    }
    // in a duel there is nothing else to kill: hurting the boss charges the ultimate
    if (B.duel) this.ult = Math.min(1, this.ult + (d / B.max) * 1.1 * (1 + (this.cpow.ult || 0)));
    // mini-bosses: at half health the armour blows off and the core shows (machines built with armour only)
    if (B.mini && !B.broken && B.model.armoured && B.hp > 0 && B.hp < B.max * 0.5) {
      B.broken = true;
      this.shake = Math.max(this.shake, 0.9);
      this.kick(0.1);
      this.rush(0.3);
      this.app.sfx.play('boom');
      this.particles.burst(B.x, Math.max(1, B.y + 0.5), B.z, 0xffc070, 50, 12, 0.25, 0.9, 4);
      this.rings.spawn(B.x, B.z, 6, 0xffc070, 0.5);
      this.app.ui.banner('ARMOUR BROKEN', 'The core is exposed: +25% damage', 1.8);
    }
    if (B.hp <= 0) {
      B.hp = 0;
      B.dead = true;
      this.bossKills++;
      if (!B.mini) this.note('b', B.kind);
      B.active = false;
      B.beam = null;
      this.shake = 1.2;
      this.app.flash(0.8);
      this.app.sfx.play('bossdie');
      this.rush(1);
      // (smaller sparks for the last boss: in a duel the hero stands right beside it)
      this.particles.burst(B.x, Math.max(1, B.y), B.z, 0xff9a3a, B.mini ? 80 : 50, 14, B.mini ? 0.35 : 0.2, 1.1, 5);
      BFX.resetHeat(B);
      const E = BFX.ESSENCE[B.kind] || BFX.ESSENCE.mothership;
      BFX.spawnEssence(this, { kind: B.kind, x: B.x, y: B.flying ? B.y : 1.6, z: B.z, size: B.mini ? 0.65 : 1.1, label: B.mini ? '' : E.name });
      if (B.mini) {
        // mini-boss: a chest and a shower of gems, then the stage continues
        this.pickups.push({ kind: 'chest', v: 1, x: B.x, z: B.z, t: 0, mag: false, sp: 0 });
        for (let i = 0; i < 16; i++) this.pickups.push({ kind: 'xp', v: 3, x: B.x + rand(-3, 3), z: B.z + rand(-3, 3), t: 0, mag: false, sp: 0 });
        this.app.ui.banner('MINI-BOSS DEFEATED', 'It dropped a treasure chest', 2);
      } else {
        this.app.sfx.announce('hero', 8);
        if (this.def.mode !== 'daily' && this.def.mode !== 'endless' && !this.opts.trialHero && Math.random() < RUBY.bossDrop) this.pickups.push({ kind: 'ruby', v: 1, x: B.x, z: B.z, t: 0, mag: false, sp: 0 });
        const o = this.def.obj;
        if (o.type === 'endless') {
          // the Daily Challenge: a chest, a shower of crystals, and the next guardian later on
          this.endlessAt = this.t + o.every;
          this.pickups.push({ kind: 'chest', v: 1, x: B.x, z: B.z, t: 0, mag: false, sp: 0 });
          for (let i = 0; i < 14; i++) this.pickups.push({ kind: 'cry', v: 1, x: B.x + rand(-3, 3), z: B.z + rand(-3, 3), t: 0, mag: false, sp: 0 });
          this.app.ui.banner('GUARDIAN DOWN', '+250 points · it dropped a treasure chest', 2);
        } else if (o.type === 'rush' && (this.rushNext || 0) < o.bosses.length) {
          // Boss Rush: a breath, a shower of crystals, and the next guardian
          this.rushAt = this.t + 3.5;
          for (let i = 0; i < 14; i++) this.pickups.push({ kind: 'cry', v: 1, x: B.x + rand(-3, 3), z: B.z + rand(-3, 3), t: 0, mag: false, sp: 0 });
          this.app.ui.banner('GUARDIAN DOWN', `${this.rushNext} of ${o.bosses.length} · the next one is coming`, 2);
        } else {
          // the hero fell in the same breath as the boss (their last shots still flying): the
          // victory stands, and the hero gets back up for it
          if (this.phase === 'lost' && this.endT < 2 && !this.done) this.lastBreath();
          this.win();
        }
      }
    }
  }

  // ---------------------------------------------------------------- projectiles & pickups
  updateShots(dt) {
    const B = this.boss;
    for (const s of this.shots) {
      if (s.life <= 0) continue;
      this.src = s.src || 'bolt';
      s.x += s.vx * dt;
      s.z += s.vz * dt;
      s.life -= dt;
      const near = s.air ? [] : this.query(s.x, s.z, 1.2);
      for (let i = 0; i < near.length; i++) {
        const e = near[i];
        if (e.dead || e === s.last) continue;
        const rr = e.r + 0.2;
        if (dist2(e.x, e.z, s.x, s.z) < rr * rr) {
          // Draco Guards block shots that hit their shield from the front
          const sp = Math.hypot(s.vx, s.vz) || 1;
          const front = e.type === 'guard' && (e.shield ?? 6) > 0 && (s.vx * Math.sin(e.yaw) + s.vz * Math.cos(e.yaw)) / sp < -0.35;
          if (front) {
            // the shield soaks most of it, and cracks after a few hits
            e.shield = (e.shield ?? 6) - 1;
            this.hit(e, s.dmg * 0.35, s.vx * 0.04, s.vz * 0.04);
            this.particles.burst(s.x, 0.9, s.z, 0x7fe8ff, 5, 4, 0.08, 0.25, 1);
            if (e.shield <= 0) {
              this.particles.burst(e.x, 1, e.z, 0x7fe8ff, 22, 6, 0.12, 0.5, 3);
              this.rings.spawn(e.x, e.z, 1.6, 0x7fe8ff, 0.3);
              this.app.sfx.play('crit');
            } else if (Math.random() < 0.2) this.app.sfx.play('tick');
          } else {
            this.hit(e, s.dmg, s.vx * 0.12, s.vz * 0.12);
            // the hit shows on the foe: one bright flash where the shot lands, and sparks thrown off it
            // (the four firefx.js styles have bursts of their own: cubes, a ring, shards, a star)
            if (this.fxOn && s.fx) this.fireFx.hit(s, e.x, e.z);
            else {
              this.particles.burst(e.x, 1.0, e.z, s.c, 1, 0, s.big ? 0.3 : 0.2, 0.09, 0);
              this.particles.burst(s.x, 0.9, s.z, s.c, s.big ? 5 : 3, s.big ? 5.5 : 3.5, 0.07, 0.24, 1.4);
            }
            if (s.src === 'spire' && this.syn.has('cryo') && !e.dead) {
              e.frozen = Math.max(e.frozen || 0, 0.8);
              e.slow = Math.max(e.slow || 0, 0.45);
            }
          }
          if (s.pierce > 0) {
            s.pierce--;
            s.last = e;
          } else {
            s.life = 0;
            break;
          }
        }
      }
      if (s.life > 0 && B && B.active && dist2(B.x, B.z, s.x, s.z) < B.r * B.r) {
        this.hitBoss(s.dmg);
        this.particles.burst(s.x, 2.5, s.z, s.c, 3, 3, 0.08, 0.25, 1);
        s.life = 0;
      }
    }
  }

  // (the shots' ledger closes here)
  endShots() {
    this.src = null;
  }

  updateEBullets(dt) {
    const P = this.player;
    for (const b of this.ebullets) {
      if (b.life <= 0) continue;
      b.x += b.vx * dt;
      b.z += b.vz * dt;
      b.life -= dt;
      if (this.phase !== 'play') {
        b.life = 0;
        continue;
      }
      if (dist2(b.x, b.z, P.x, P.z) < 0.62 * 0.62) {
        b.life = 0;
        this.damagePlayer(b.dmg);
      }
    }
  }

  updatePickups(dt) {
    // (a newcomer gathers light from twice as far until level 4: on the iPhone the light of kills
    // lay out of reach, and the first level-up waited 30 s)
    const P = this.player, R = this.stats.pickR * (this.newcomer && this.level < 4 ? 2 : 1);
    for (const p of this.pickups) {
      if (p.done) continue;
      p.t += dt;
      if (p.fall > 0) {
        p.fall -= dt;
        continue;
      }
      const dx = P.x - p.x, dz = P.z - p.z, d = Math.hypot(dx, dz);
      if ((p.kind === 'power' && p.t > 12) || (p.kind === 'arms' && p.t > 15)) {
        p.done = true;
        continue;
      }
      if (!p.mag && (d < (p.kind === 'chest' || p.kind === 'power' || p.kind === 'arms' ? 1.4 : R) || (this.vacuum && p.kind !== 'power' && p.kind !== 'arms'))) p.mag = true;
      if (p.mag && !P.dead) {
        p.sp = Math.min(28, (p.sp || 5) + dt * 32);
        const k = Math.min(1, (p.sp * dt) / (d || 1));
        p.x += dx * k;
        p.z += dz * k;
      }
      if (d < 0.8 && !P.dead) {
        p.done = true;
        this.collect(p);
      }
    }
  }

  collect(p) {
    if (p.kind === 'xp') {
      this.gainXp(p.v);
      this.app.sfx.play('pickup');
    } else if (p.kind === 'ruby') {
      this.rubiesGot += p.v;
      this.app.sfx.play('rare');
      this.app.ui.autoGain('<b>♦</b> A ruby!', '#ff5470');
      this.particles.burst(p.x, 0.8, p.z, 0xff4d6d, 20, 5, 0.12, 0.6, 3);
    } else if (p.kind === 'cry') {
      this.crystalsGot += Math.round(p.v * this.cryMul);
      this.app.sfx.play('crystal');
    } else if (p.kind === 'heal') {
      this.hp = Math.min(this.stats.maxHp, this.hp + p.v);
      this.app.sfx.play('heal');
      this.particles.burst(this.player.x, 1, this.player.z, 0xff6f9a, 12, 3, 0.1, 0.5, 3);
    } else if (p.kind === 'chest') {
      this.chestsPending++;
      this.chestWait = 0;
      // a pillar of light hits the chest
      this.chestBeam(p.x, p.z);
      this.app.sfx.play('drum');
    } else if (p.kind === 'arms') {
      this.takeArms(p.id);
    } else if (p.kind === 'power') {
      this.activatePower(p.id);
    } else if (p.kind === 'vortex') {
      // pull every gem on the map
      for (const q of this.pickups) if (q.kind !== 'chest' && q.kind !== 'power') {
        q.mag = true;
        q.sp = 6;
      }
      this.rings.spawn(this.player.x, this.player.z, 30, 0xffffff, 0.7);
      this.app.ui.banner('LIGHT VORTEX', 'All gems fly to you', 1.4);
      this.app.sfx.play('vortex');
    }
  }

  gainXp(v) {
    if (this.phase !== 'play') return;
    if (this.landmark) this.landmark.charge(v);
    this.xp += v * this.stats.xp * this.xpMul;
    while (this.xp >= this.need) {
      this.xp -= this.need;
      this.level++;
      this.need = xpNeed(this.level);
      this.pendingLevels++;
      this.kick(0.06);
      this.levelBurst();
      // (Aurel's All Light: every level-up heals 15%)
      if (this.trait === 'alllight' && !this.player.dead) this.hp = Math.min(this.stats.maxHp, this.hp + this.stats.maxHp * 0.15);
    }
  }

  compact() {
    if (this.enemies.some((e) => e.dead)) this.enemies = this.enemies.filter((e) => !e.dead);
    this.shots = this.shots.filter((s) => s.life > 0);
    this.ebullets = this.ebullets.filter((b) => b.life > 0);
    this.pickups = this.pickups.filter((p) => !p.done);
  }

  // ---------------------------------------------------------------- level up
  canEvolve(id) {
    const W = WEAPONS[id];
    return this.weapons[id] === W.max && (this.passives[W.evo.with] || 0) > 0;
  }

  rollRarity() {
    const boost = 1 + 0.35 * this.luck;
    const ws = RARITY.map((r, i) => (i === 0 ? r.w : r.w * boost));
    let x = Math.random() * ws.reduce((a, b) => a + b, 0);
    for (let i = 0; i < RARITY.length; i++) {
      x -= ws[i];
      if (x <= 0) return RARITY[i];
    }
    return RARITY[0];
  }

  // all upgrades that could be offered right now
  upgradePool(exclude = new Set()) {
    const pool = [];
    const wCount = Object.keys(this.weapons).length, pCount = Object.keys(this.passives).length;
    for (const id in WEAPONS) {
      if (exclude.has('w' + id)) continue;
      // weapons not yet opened by a goal stay out of the draw
      if (LOCKED_WEAPONS.includes(id) && !this.weapons[id] && !this.app.save.weaponsOpen.includes(id)) continue;
      if (this.canEvolve(id)) {
        pool.push({ kind: 'evo', id, w: 6 });
        continue;
      }
      const l = this.weapons[id] || 0;
      if (l >= WEAPONS[id].max || this.banished.has('w' + id) || (!l && wCount >= 4)) continue;
      // owned weapons come up far more often, so a build can grow (9 weapons would dilute it)
      pool.push({ kind: 'w', id, cur: l, w: l ? 3 : 0.8 });
    }
    for (const id in PASSIVES) {
      if (exclude.has('p' + id)) continue;
      const l = this.passives[id] || 0;
      if (l >= PASSIVES[id].max || this.banished.has('p' + id) || (!l && pCount >= 4)) continue;
      // (Sustain only once something lasts: strings, spires, wells or a comet's tail)
      if (id === 'sustain' && !l && !(this.weapons.harp || this.weapons.spire || this.weapons.gravity || this.weapons.comet)) continue;
      // (Mass only once the hero swings a rogue planet or carries Maldek's shards: its partners)
      if (id === 'mass' && !l && !(this.weapons.rogue || this.weapons.sburst)) continue;
      // passives that unlock an evolution for an owned weapon are offered more often
      const helps = Object.keys(this.weapons).some((w) => WEAPONS[w].evo.with === id && this.weapons[w] >= 3);
      pool.push({ kind: 'p', id, cur: l, w: helps && !l ? 1.6 : 0.8 });
    }
    return pool;
  }

  pickFrom(pool) {
    let tot = 0;
    for (const c of pool) tot += c.w;
    let r = Math.random() * tot, idx = 0;
    for (; idx < pool.length; idx++) {
      r -= pool[idx].w;
      if (r <= 0) break;
    }
    return pool.splice(Math.min(idx, pool.length - 1), 1)[0];
  }

  finishChoice(c) {
    if (c.kind === 'evo') return { ...c, level: 6, rarity: RARITY[3] };
    const max = c.kind === 'w' ? WEAPONS[c.id].max : PASSIVES[c.id].max;
    const rarity = this.rollRarity();
    const level = Math.min(max, c.cur + rarity.levels);
    return { kind: c.kind, id: c.id, level, gain: level - c.cur, rarity };
  }

  rollChoices() {
    const pool = this.upgradePool();
    const out = [];
    while (out.length < 3 && pool.length) out.push(this.finishChoice(this.pickFrom(pool)));
    if (!out.length) out.push({ kind: 'heal', id: 'heal', level: 0, rarity: RARITY[0] });
    this.choices = out;
    return out;
  }

  // auto-pick: evolution first, then rarer cards, then weapons you already own
  autoChoose(list) {
    const rank = (c) => {
      if (c.kind === 'evo') return 1000;
      let s = RARITY.indexOf(c.rarity) * 10;
      if (c.kind === 'w') s += this.weapons[c.id] ? 8 : 5;
      if (c.kind === 'p') {
        const helps = Object.keys(this.weapons).some((w) => WEAPONS[w].evo.with === c.id);
        s += helps ? 7 : 3;
      }
      return s + Math.random();
    };
    return list.slice().sort((a, b) => rank(b) - rank(a))[0];
  }

  reroll() {
    if (this.rerolls <= 0) return null;
    this.rerolls--;
    return this.rollChoices();
  }

  banish(c) {
    if (this.banishes <= 0 || (c.kind !== 'w' && c.kind !== 'p')) return null;
    this.banishes--;
    this.banished.add(c.kind + c.id);
    return this.rollChoices();
  }

  skip() {
    this.hp = Math.min(this.stats.maxHp, this.hp + 15);
    this.crystalsGot += 3;
    this.pendingLevels = Math.max(0, this.pendingLevels - 1);
  }

  // Evolutions, told in the battle (most players never found them: the cards showed only a small icon sum). Once a
  // save: weapons evolve. And until a player has made an evolution once: a weapon just maxed asks for its partner, and a
  // partner taken for a maxed weapon says the evolution comes at the next level-up.
  evoTips(kind, id) {
    const app = this.app, T = app.save.tipsDone || (app.save.tipsDone = {});
    const w = kind === 'w' ? id : partnerWeapon(id, this.weapons);
    if (!w) return;
    const W = WEAPONS[w], P = PASSIVES[W.evo.with], lv = this.weapons[w] || 0, has = (this.passives[W.evo.with] || 0) > 0;
    if (lv >= 6 || this.seenSets.x.has(w)) return;
    let msg = '';
    if (lv >= W.max && has) msg = `<b>${W.evo.name}</b> is ready: it comes at your next level-up`;
    else if (kind === 'w' && lv >= W.max) msg = `<b>${W.name}</b> is at its peak · take <b>${P.name}</b> and it evolves into <b>${W.evo.name}</b>`;
    else if (kind === 'w' && lv >= 3 && !T.evo) {
      T.evo = 1;
      msg = `Weapons evolve: max one (LV 5) and own its partner item. <b>${W.name}</b> + <b>${P.name}</b> → <b>${W.evo.name}</b>`;
    }
    if (!msg) return;
    this.evoTipped = this.evoTipped || new Set();
    if (this.evoTipped.has(msg)) return;
    this.evoTipped.add(msg);
    app.ui.tip(msg, 6);
  }

  applyUpgrade(c) {
    if (c.kind === 'evo') {
      this.weapons[c.id] = 6;
      this.note('x', c.id);
      this.evolutions++;
      this.kick(0.14);
      this.shake = Math.max(this.shake, 0.55);
      const P = this.player;
      this.rings.spawn(P.x, P.z, 9, 0xffc94d, 0.7);
      this.particles.burst(P.x, 1.5, P.z, 0xffc94d, 50, 10, 0.2, 1, 5);
      this.app.flash(0.6);
      this.app.sfx.play('evolve');
      this.app.ui.banner('EVOLUTION!', WEAPONS[c.id].evo.name, 2.2);
      this.app.sfx.announce('evolve', 7);
    } else if (c.kind === 'w') {
      this.weapons[c.id] = c.level;
      this.note('w', c.id);
      this.evoTips('w', c.id);
    }
    if (c.kind === 'w' || c.kind === 'evo') this.checkSynergies();
    setTimeout(() => this.checkGodMode(), 0);
    if (c.kind === 'p') {
      this.passives[c.id] = c.level;
      this.recalc();
      this.evoTips('p', c.id);
      if (c.id === 'vital') this.hp = Math.min(this.stats.maxHp, this.hp + 30 * (c.gain || 1));
    } else if (c.kind === 'heal') this.hp = Math.min(this.stats.maxHp, this.hp + 40);
    const r = c.rarity;
    if (r && c.kind !== 'evo') {
      if (r.cry) this.crystalsGot += r.cry;
      if (r.heal) this.hp = this.stats.maxHp;
    }
  }

  makeMasteryLook() {
    const look = masteryLook((this.mastery || {}).lv || 1);
    if (!look) return null;
    const [at, , col] = look;
    const mat = (o) => new THREE.MeshBasicMaterial({ color: glow(col, 1.25), transparent: true, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
    const g = new THREE.Group(), ring = new THREE.Group(), arcs = 2 + at / 5;
    for (let i = 0; i < arcs; i++) ring.add(new THREE.Mesh(new THREE.RingGeometry(1.0, 1.24, 18, 1, (i * TAU) / arcs, ((TAU / arcs) * 0.72)).rotateX(-Math.PI / 2), mat(0.9)));
    ring.position.y = 0.06;
    g.add(ring);
    let halo = null;
    if (at >= 20) {
      halo = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.03, 6, 40), mat(0.85));
      halo.rotation.x = Math.PI / 2;
      g.add(halo);
    }
    this.scene.add(g);
    return { g, ring, halo };
  }

  // God Mode: four weapons and four passives, every one at its highest level (evolved counts).
  // A golden aura for the rest of the run, +15% damage, a faster ultimate, and the voice.
  checkGodMode() {
    if (this.godMode || this.phase !== 'play') return;
    const ws = Object.entries(this.weapons), ps = Object.entries(this.passives);
    if (ws.length < 4 || ps.length < 4) return;
    if (!ws.every(([id, l]) => l >= WEAPONS[id].max) || !ps.every(([id, l]) => l >= PASSIVES[id].max)) return;
    this.godMode = true;
    this.base.dmg *= 1.15;
    this.recalc();
    const P = this.player;
    this.app.ui.banner('GOD MODE', 'Every skill at full power · +15% damage, a faster ultimate', 2.8);
    this.app.sfx.play('evolve');
    this.app.sfx.announce('god', 10);
    this.app.flash(0.8);
    this.shake = Math.max(this.shake, 0.8);
    this.rings.spawn(P.x, P.z, 14, 0xffd27a, 1);
    this.particles.burst(P.x, 1.5, P.z, 0xffd27a, 70, 12, 0.22, 1.2, 6);
    const g = new THREE.Group();
    const mat = (o) => new THREE.MeshBasicMaterial({ color: glow(0xffd27a, 2.2), transparent: true, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
    const ring = new THREE.Mesh(new THREE.RingGeometry(1.25, 1.42, 64).rotateX(-Math.PI / 2), mat(0.7));
    ring.position.y = 0.08;
    const halo = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.03, 6, 64), mat(0.85));
    halo.rotation.x = Math.PI / 2;
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 1.15, 7, 32, 1, true), mat(0.14));
    beam.position.y = 3.5;
    g.add(ring, halo, beam);
    this.scene.add(g);
    this.godAura = { g, ring, halo, beam };
  }

  // two weapons that work together: the first time both are yours, the effect switches on
  checkSynergies() {
    for (const S of SYNERGIES) {
      if (this.syn.has(S.id) || !this.weapons[S.a] || !this.weapons[S.b]) continue;
      this.syn.add(S.id);
      const P = this.player;
      setTimeout(() => {
        this.app.ui.banner('SYNERGY · ' + S.name.toUpperCase(), S.desc, 2.6);
        this.app.sfx.play('combo');
        this.rings.spawn(P.x, P.z, 6, 0xd8b8ff, 0.6);
      }, 400);
    }
  }

  applyChoice(c) {
    this.applyUpgrade(c);
    this.pendingLevels = Math.max(0, this.pendingLevels - 1);
    this.player.invuln = Math.max(this.player.invuln, 0.6);
    this.rings.spawn(this.player.x, this.player.z, 3, c.rarity ? c.rarity.color : 0xffd27a, 0.4);
  }

  // treasure chest: 1, 3 or 5 upgrades; an evolution comes first if one is ready
  openChest() {
    this.kick(0.08);
    this.chestsPending = Math.max(0, this.chestsPending - 1);
    this.chestsOpened++;
    const roll = Math.random() * (1 - 0.06 * this.luck);
    const count = roll < 0.06 ? 5 : roll < 0.3 ? 3 : 1;
    const rewards = [];
    const used = new Set();
    for (let i = 0; i < count; i++) {
      const pool = this.upgradePool(used);
      const evo = pool.find((c) => c.kind === 'evo');
      const pickc = evo || (pool.length ? this.pickFrom(pool) : null);
      if (!pickc) break;
      used.add((pickc.kind === 'p' ? 'p' : 'w') + pickc.id);
      const c = this.finishChoice(pickc);
      this.applyUpgrade(c);
      rewards.push(c);
    }
    const cry = Math.round(rand(6, 14) * count);
    this.crystalsGot += cry;
    this.player.invuln = Math.max(this.player.invuln, 1);
    return { rewards, cry, count };
  }

  // ---------------------------------------------------------------- objective & end
  // the Daily Challenge's score (the stats worker works it out the same way)
  score() {
    return dailyScore(this.kills, this.t, this.bossKills);
  }

  checkObjective() {
    const o = this.def.obj;
    if (this.special) {
      this.special.check();
      return;
    }
    if (o.type === 'endless') {
      // no end but the hero's: a guardian every so often, each a little tougher
      if (this.boss && !this.boss.dead) return;
      if (this.t >= (this.endlessAt ?? o.first)) {
        const kind = o.bosses[this.endlessN % o.bosses.length];
        this.endlessN++;
        this.endlessAt = Infinity; // set again when it falls
        this.spawnBoss(kind);
      }
      return;
    }
    if (o.type === 'rush') {
      if (this.boss && !this.boss.dead) return;
      this.rushNext = this.rushNext || 0;
      if (this.rushNext < o.bosses.length && this.t >= (this.rushAt ?? 4)) {
        this.spawnBoss(o.bosses[this.rushNext]);
        this.rushNext++;
      }
      return;
    }
    if (o.type === 'vents' && !this.finalSpawned && this.ventsSealed >= this.vents.length && !(this.boss && !this.boss.dead)) {
      this.finalSpawned = true;
      this.spawnBoss(o.boss);
    }
    if (o.type === 'towers' && !this.finalSpawned && this.towersLit >= this.towers.length && !(this.boss && !this.boss.dead)) {
      this.finalSpawned = true;
      this.spawnBoss(o.boss);
    }
    if (o.type === 'echoes' && !this.finalSpawned && this.echoesFreed >= o.need && !(this.boss && !this.boss.dead)) {
      this.finalSpawned = true;
      this.spawnBoss(o.boss);
    }
    if (o.type === 'run' && !this.finalSpawned) {
      if (!this.runDone) this.updateRun();
      else if (!(this.boss && !this.boss.dead)) {
        this.finalSpawned = true;
        this.spawnBoss(o.boss);
      }
    }
    // a rescue: free enough of the frozen explorers; it ends when every pod is freed or lost
    if (o.type === 'rescue') {
      const T = this.twists;
      if (T.podTotal - T.lost < o.need) this.lose(`Too many ${T.who.many} were taken`);
      else if (T.rescued + T.lost >= T.podTotal) this.win();
      return;
    }
    if ((o.type === 'survive' || o.type === 'defend') && this.t >= (this.voteTime || o.time) && !this.finalSpawned) {
      if (o.boss) {
        // the timer is only half the stage: the guardian comes for you
        if (this.boss && !this.boss.dead) return; // a mini-boss is still up; wait for it
        this.finalSpawned = true;
        if (o.vote) {
          // the vote is cast: the Alliance wins it, and the Coalition breaks the peace of the rings
          const V = this.vote;
          // (if the Coalition holds as many seats, the undecided break for the Alliance: it was the
          // Coalition that broke the peace)
          const tip = V.left > V.right ? '' : ` The ${V.centre} undecided break for the Alliance.`;
          this.app.ui.toast(`<b>The vote is cast:</b> ${V.left} seats for the Alliance, ${V.right} for the Coalition${V.sway ? ` (your stars won ${V.sway})` : ''}.${tip} The Coalition walks out, and Nibiru answers.`, 5);
          this.rings.spawn(0, 0, 10, Saturn.GOLD, 0.8);
        }
        this.spawnBoss(o.boss);
        if (this.beacon) {
          // the beacon flares up to face the guardian
          this.beacon.hp = Math.min(this.beacon.max, this.beacon.hp + this.beacon.max * 0.3);
          this.rings.spawn(0, 0, 8, 0x8ff0ff, 0.6);
        }
      } else this.win();
    }
  }

  objectiveText() {
    const o = this.def.obj;
    const B = this.boss;
    if (this.phase === 'intro') return 'SURGE OF LIGHT';
    if (this.room && this.room.mode === 'race') return this.roomFallen || this.player.dead ? 'YOUR SCORE IS IN' : (this.room.team ? 'TEAM RACE  ' : 'RACE  ') + fmtTime(this.roomLeft()) + '   ·   ' + this.score();
    if (B && !B.dead) return B.mini ? 'MINI-BOSS · ' + B.name : 'DEFEAT ' + (/^THE /.test(B.name) ? '' : 'THE ') + B.name;
    if (this.special) return this.special.text();
    if (o.type === 'rescue') return `FREE THE ${this.twists.who.many.toUpperCase()}  ${this.twists.rescued}/${o.need}` + (this.twists.lost ? `   · ${this.twists.lost} lost` : '');
    if (o.type === 'vents') return this.finalSpawned ? 'FINISH IT' : `${(FIXED[o.kind] || FIXED.vent).verb}  ${this.ventsSealed}/${this.vents.length}`;
    if (o.type === 'towers') {
      if (this.finalSpawned) return 'FINISH IT';
      const T = this.towers.find((t) => t.awake && !t.lit);
      const W = !T && this.towers.find((t) => !t.lit && t.wakeAt != null);
      if (W) return `${this.towersLit ? 'NEXT TOWER' : 'A TOWER'} WAKES IN ${fmtTime(Math.max(0, W.wakeAt - this.t))}`;
      return `RELIGHT THE TOWERS  ${this.towersLit}/${this.towers.length}` + (T && T.k > 0 ? `  · ${Math.floor(T.k * 100)}%` : '');
    }
    if (o.type === 'echoes') {
      if (this.finalSpawned) return 'FINISH IT';
      if (this.t < this.echoNext && !this.echoes.some((E) => !E.rise)) return `AN ECHO COMES IN ${fmtTime(Math.max(0, this.echoNext - this.t))}`;
      const E = this.objTarget();
      return `FREE THE ECHOES  ${this.echoesFreed}/${o.need}` + (E && E.k > 0 ? `  · ${Math.floor(E.k * 100)}%` : '');
    }
    if (o.type === 'run') return this.runDone ? 'FINISH IT' : this.t < this.gateOpenAt ? `GATE ${this.gateIdx + 1}/${this.runGates.length} LIGHTS IN  ${fmtTime(this.gateOpenAt - this.t)}` : `RUN THE CANYON  GATE ${this.gateIdx + 1}/${this.runGates.length}`;
    if (o.type === 'survive' && o.par) return (this.finalSpawned ? 'FINISH IT' : 'SURVIVE  ' + fmtTime(o.time - this.t)) + '   ' + this.parText();
    if (o.type === 'survive') return this.finalSpawned ? 'FINISH IT' : 'SURVIVE  ' + fmtTime(o.time - this.t);
    if (o.type === 'defend' && o.vote) return this.finalSpawned ? 'PROTECT THE STONE' : 'THE COUNCIL VOTES  ' + fmtTime((this.voteTime || o.time) - this.t);
    if (o.type === 'defend') return this.finalSpawned ? 'PROTECT THE BEACON' : 'DEFEND THE BEACON  ' + fmtTime(o.time - this.t);
    if (o.type === 'endless') {
      const next = (this.endlessAt ?? o.first) - this.t;
      return `SCORE ${fmtInt(this.score())}   ⏱ ${fmtTime(this.t)}` + (next < 1e6 ? `   · GUARDIAN IN ${fmtTime(Math.max(0, next))}` : '');
    }
    if (o.type === 'rush') return 'BOSS RUSH  ' + Math.max(0, (this.rushNext || 0)) + '/' + o.bosses.length + '  · NEXT IN ' + Math.max(0, Math.ceil((this.rushAt ?? 4) - this.t)) + 's';
    return (o.arrive || 'MOTHERSHIP ARRIVES') + '  ' + fmtTime(o.at - this.t);
  }

  // a stage won against the clock: the time left for the next star (★★★ under the first par time,
  // ★★ under the second), instead of a clock counting up
  parText() {
    const par = this.def.obj.par;
    if (!par) return '';
    if (this.t < par[0]) return `★★★ in ${fmtTime(par[0] - this.t)}`;
    if (this.t < par[1]) return `★★ in ${fmtTime(par[1] - this.t)}`;
    return '★';
  }

  // how far through the stage the hero is (0 to 1), whatever the stage asks: shown as a thin bar
  // under the objective. null while a boss's own health bar is up (or the stage has no measure).
  // A challenge's pace: the second this run reached each quarter of the stage (0-2: 25, 50, 75%), met its last
  // guardian (3), and brought that guardian down to each quarter of its health (4-6: 75, 50, 25%). Sent with a
  // challenge link (challenge.js), so a friend's run can say how far ahead or behind it is at each one, and show on
  // the guardian's bar where the challenger had it at the same moment. (A stage whose measure is the clock itself,
  // a survival or the wait for a guardian, has no stage quarters: everyone reaches them at the same second.)
  trackPace() {
    const P = this.pace, o = this.def.obj;
    const hit = (k) => {
      P[k] = Math.floor(this.t); // (whole seconds, as the run's own time is sent: never past it)
      const C = this.opts.challenge;
      if (C && C.pace && C.pace[k] != null && !(k === 3 && this.paceTimed)) this.app.ui.paceSplit(this.t - C.pace[k], C);
    };
    if (this.paceTimed === undefined) this.paceTimed = !this.special && ['survive', 'defend', 'boss', 'endless'].includes(o.type);
    if (!this.paceTimed && P[2] == null) {
      const sp = this.stageProgress();
      if (sp !== null) for (let k = 0; k < 3; k++) if (P[k] == null && sp >= (k + 1) / 4) hit(k);
    }
    const B = this.boss;
    if (!this.paceBoss && B && !B.mini) {
      this.paceBoss = B; // (the first last-guardian only)
      if (P[3] == null) hit(3);
    }
    const F = this.paceBoss;
    // the gold line on its bar is the challenger: said once, when the bar first shows
    if (F && F.active && !this.paceNoted) {
      this.paceNoted = true;
      const C = this.opts.challenge;
      if (C && C.pace && C.pace[3] != null) this.app.ui.paceMsg(`⚔ Gold line: ${C.by}'s pace`, '', true);
    }
    if (F && F.max > 0) for (let k = 0; k < 3; k++) if (P[4 + k] == null && F.hp / F.max <= 0.75 - 0.25 * k) hit(4 + k);
  }
  // where the challenger had the last guardian's health at this moment of the run (0 to 1), or null: from their
  // pace, a straight line between their quarters (full until they met it, none once they had won)
  paceBossAt() {
    const C = this.opts.challenge, p = C && C.pace;
    if (!p || p[3] == null || !this.paceBoss) return null;
    const pts = [[p[3], 1], [p[4], 0.75], [p[5], 0.5], [p[6], 0.25], [C.time, 0]].filter((q) => q[0] != null);
    const t = this.t;
    if (t <= pts[0][0]) return 1;
    for (let i = 1; i < pts.length; i++) if (t <= pts[i][0]) { const [t0, f0] = pts[i - 1], [t1, f1] = pts[i]; return t1 > t0 ? f0 + ((f1 - f0) * (t - t0)) / (t1 - t0) : f1; }
    return 0;
  }

  stageProgress() {
    const o = this.def.obj, B = this.boss;
    if (this.phase === 'intro' || (B && B.active && !B.dead)) return null;
    if (this.special) return clamp(this.special.progress().v, 0, 1);
    switch (o.type) {
      case 'survive':
      case 'defend':
        return this.finalSpawned ? 1 : clamp(this.t / (this.voteTime || o.time), 0, 1);
      case 'boss':
        return clamp(this.t / o.at, 0, 1);
      case 'rescue':
        return clamp(this.twists.rescued / o.need, 0, 1);
      case 'vents':
        return this.vents && this.vents.length ? clamp(this.ventsSealed / this.vents.length, 0, 1) : null;
      case 'towers': {
        if (!this.towers || !this.towers.length) return null;
        const T = this.towers.find((t) => t.awake && !t.lit);
        return clamp((this.towersLit + (T ? T.k : 0)) / this.towers.length, 0, 1);
      }
      case 'echoes': {
        const E = this.echoes ? this.objTarget() : null;
        return clamp(((this.echoesFreed || 0) + (E ? E.k : 0)) / o.need, 0, 1);
      }
      case 'run':
        return this.runGates && this.runGates.length ? clamp(this.gateIdx / this.runGates.length, 0, 1) : null;
      case 'rush':
        return clamp((this.rushNext || 0) / o.bosses.length, 0, 1);
      case 'endless': {
        // the time to the next guardian
        const at = this.endlessAt ?? o.first, span = this.endlessAt ? o.every : o.first;
        return at === Infinity ? null : clamp(1 - (at - this.t) / span, 0, 1);
      }
      default:
        return null;
    }
  }

  win() {
    if (this.phase !== 'play') return;
    this.phase = 'won';
    this.clearRings();
    this.endT = 0;
    this.pendingLevels = 0;
    for (const e of this.enemies) this.kill(e, false);
    this.ebullets.length = 0;
    // the gems on the ground are counted at once: hundreds of them flying into the hero together
    // made a white blaze that hid the hero (it looked like dying). Chests still fly in.
    for (const p of this.pickups) {
      if (p.kind === 'cry') this.crystalsGot += Math.round(p.v * this.cryMul);
      else if (p.kind === 'ruby') this.rubiesGot += p.v;
      else continue;
      p.done = true;
    }
    for (const p of this.pickups) if (p.kind === 'xp' || p.kind === 'heal') p.done = true;
    this.vacuum = true;
    // a boss that just fell has already lit the screen
    if (!(this.boss && this.boss.dead)) this.app.flash(0.5);
    this.app.sfx.play('win');
    this.app.ui.banner('MISSION COMPLETE', this.lastBreathWin ? 'With your last breath!' : this.def.name, 2.2, true);
    // victory: the hero raises both arms, gold rings break out from their feet, and fireworks of
    // gold and their own colour burst in the air round them
    this.hero.cheer = 0.001;
    const P = this.player, look = new THREE.Color(this.costume ? this.costume.color : this.heroDef.color).getHex();
    for (let i = 0; i < 3; i++) setTimeout(() => this.phase === 'won' && this.rings.spawn(this.player.x, this.player.z, 3 + i * 2.2, i === 1 ? look : 0xffd27a, 0.7), 250 + i * 220);
    for (let i = 0; i < 6; i++) {
      setTimeout(() => {
        if (this.phase !== 'won') return;
        const a = (i / 6) * TAU + rand(-0.3, 0.3), r = rand(2.2, 3.6);
        this.particles.burst(P.x + Math.cos(a) * r, rand(3.2, 4.6), P.z + Math.sin(a) * r, i % 2 ? look : 0xffd27a, 20, 6, 0.085, 0.9, 0.5);
      }, 500 + i * 260);
    }
    this.cine = { kind: 'end', t: 0, won: true };
    this.app.ui.cine(true);
    // the film runs in slow motion (the camera on real time)
    this.slow = WIN_FILM;
    this.slowScale = WIN_SLOW;
    this.fwT = 0.9;
    // (a tap, a click or a key skips the rest of the winner's film, once it has run a second)
    this.winSkip = () => {
      if (this.phase === 'won' && !this.done && this.endT > 1) this.endT = 1e3;
    };
    addEventListener('pointerdown', this.winSkip);
    addEventListener('keydown', this.winSkip);
  }

  // a panic stage left by its Flee button: an ending of its own, no fall, no revive (main.js
  // fleeMission): the crystals carried out are kept, no stars
  flee(reason) {
    if (this.phase !== 'play') return;
    this.fled = true;
    this.phase = 'lost';
    this.reason = reason;
    this.soulT = 0;
    this.endT = 4.6; // (the ending comes at once: 0.6 s, not the fall)
    this.player.invuln = 99;
    this.app.sfx.play('portal');
    this.app.flash(0.5);
    this.app.ui.banner('YOU ESCAPED', reason, 1.6, true);
  }

  lose(reason) {
    if (this.phase !== 'play') return;
    if (this.room && this.room.mode === 'raid' && !this.room.offline && reason !== 'Every light in the raid went out') return this.roomFall(reason);
    this.phase = 'lost';
    this.reason = reason;
    this.endT = 0;
    this.player.dead = true;
    this.pendingLevels = 0;
    this.app.sfx.play('lose');
    this.app.ui.banner('YOUR LIGHT FADES', reason, 3.6, true);
    // death, in beats slow enough to follow (real seconds): the world slows and the hero falls
    // (0-2), their light leaves the body (1) and climbs a column of light into the sky (1-4.5)
    // while the camera, come down beside them, tilts up after it; then the defeat panel (5.2)
    this.soulT = 1.0;
    this.cine = { kind: 'end', t: 0, won: false };
    this.slow = 2.0;
    this.slowScale = 0.3;
    this.app.ui.cine(true);
  }

  // the fall undone without spending the revive: the boss went down with the hero
  lastBreath() {
    this.phase = 'play';
    this.reason = '';
    this.lastBreathWin = true;
    this.soulT = 0;
    const P = this.player;
    P.dead = false;
    P.invuln = 3;
    this.hero.fall = 0;
    this.hero.parts.ring.material.opacity = 0.5;
    for (const es of this.essences) if (es.mode === 'ascend') es.done = true;
    this.hp = Math.max(this.hp, Math.round(this.stats.maxHp * 0.15));
    this.clearCine();
  }

  revive() {
    this.revived = true;
    this.app.sfx.announce('revive', 9);
    this.phase = 'play';
    this.done = null;
    this.endT = 0;
    this.reason = '';
    this.soulT = 0;
    const P = this.player;
    P.dead = false;
    P.invuln = 2.5;
    this.blink = 2.5;
    this.hero.fall = 0;
    this.hero.parts.ring.material.opacity = 0.5;
    for (const es of this.essences) if (es.mode === 'ascend') es.done = true; // the light comes back
    if (this.special && this.special.onRevive) this.special.onRevive();
    this.hp = Math.round(this.stats.maxHp * 0.6);
    if (this.beacon && this.beacon.hp <= 0) this.beacon.hp = this.beacon.max * 0.4;
    // (a rescue lost to the takers: the captives still needed come back, each in a pod of its own.
    // Without them the stage failed again the moment it went on)
    if (this.def.obj.type === 'rescue') {
      const T = this.twists, short = this.def.obj.need - (T.podTotal - T.lost);
      for (let i = 0; i < short; i++) {
        T.lost--;
        T.spawnPod();
      }
    }
    this.solarFlash(true);
    this.app.ui.banner('REBORN IN LIGHT', '', 1.6);
    this.clearCine();
    this.kick(-0.15);
  }

  clearCine() {
    this.cine = null;
    this.slow = 0;
    this.camera.up.set(0, 1, 0);
    this.app.ui.cine(false);
  }

  // ---------------------------------------------------------------- the hero's sigil
  // The circles of light under the hero grow with their power: new shapes and a new colour
  // at each stage (level, evolutions, God Mode)
  buildSigil(baseRing) {
    const flat = (geo) => geo.rotateX(-Math.PI / 2);
    const matA = new THREE.MeshBasicMaterial({ color: glow(this.heroDef.color, 1.4), transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
    const matB = matA.clone();
    matB.opacity = 0.55;
    const G = new THREE.Group();
    G.position.y = 0.03;
    const add = (parent, geo, mat, y = 0) => {
      const m = new THREE.Mesh(flat(geo), mat);
      m.position.y = y;
      parent.add(m);
      return m;
    };
    const part = (name) => {
      const g = new THREE.Group();
      g.visible = false;
      g.name = name;
      G.add(g);
      return g;
    };
    // Awakened: a second ring and four compass points that turn
    const compass = part('compass');
    add(compass, new THREE.RingGeometry(1.42, 1.48, 64), matA);
    for (let i = 0; i < 4; i++) {
      const tri = add(compass, new THREE.CircleGeometry(0.16, 3), matA, 0.01);
      const a = (i / 4) * TAU;
      tri.position.set(Math.cos(a) * 1.62, 0.01, Math.sin(a) * 1.62);
      tri.rotation.y = -a;
    }
    // Radiant: a hexagram turning the other way, and eight small points
    const hexa = part('hexa');
    for (let i = 0; i < 2; i++) add(hexa, new THREE.RingGeometry(1.24, 1.31, 3, 1, i * Math.PI), matA, 0.005 * i);
    for (let i = 0; i < 8; i++) {
      const dot = add(hexa, new THREE.CircleGeometry(0.06, 10), matB, 0.01);
      const a = (i / 8) * TAU + 0.2;
      dot.position.set(Math.cos(a) * 1.84, 0.01, Math.sin(a) * 1.84);
    }
    // Ascendant: an eight-pointed star and a dashed outer ring
    const star = part('star');
    for (let i = 0; i < 2; i++) add(star, new THREE.RingGeometry(1.72, 1.78, 4, 1, i * Math.PI * 0.25), matA, 0.004 * i);
    for (let i = 0; i < 16; i++) add(star, new THREE.RingGeometry(2.0, 2.07, 6, 1, (i / 16) * TAU, TAU / 32), matB);
    // Godlike: sixteen rays of a sun
    const rays = part('rays');
    {
      const pos = [];
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * TAU, w = i % 2 ? 0.05 : 0.08, r0 = 2.2, r1 = i % 2 ? 2.7 : 3.05;
        const ca = Math.cos(a), sa = Math.sin(a), px = -sa, pz = ca;
        pos.push(ca * r0 + px * w, 0, sa * r0 + pz * w, ca * r1, 0, sa * r1, ca * r0 - px * w, 0, sa * r0 - pz * w);
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      const m = new THREE.Mesh(geo, matB);
      rays.add(m);
    }
    // each turning part is one or two meshes, not up to eighteen: the sigil was 34 separate draws
    // under a level-16 hero, a fifth of everything the battle drew (the iPhone's frame time in a
    // fight is mostly the number of draws)
    for (const g of [compass, hexa, star]) bakeStatic(g, [], [matA, matB]);
    this.pool.add(G);
    const look = new THREE.Color(this.costume ? this.costume.color : this.heroDef.color);
    const norm = (c) => {
      const k = Math.max(c.r, c.g, c.b) || 1;
      return new THREE.Color(c.r / k, c.g / k, c.b / k);
    };
    const lookN = norm(look), body = [];
    this.hero.group.traverse((o) => {
      if (!o.isMesh || o.userData.outline || !o.material || !o.material.isMeshBasicMaterial) return;
      const m = o.material;
      if (body.some((b) => b.m === m) || m === this.hero.parts.ring?.material) return;
      const n = norm(m.color);
      if (Math.abs(n.r - lookN.r) + Math.abs(n.g - lookN.g) + Math.abs(n.b - lookN.b) < 0.45) body.push({ m, c0: m.color.clone(), k: Math.max(m.color.r, m.color.g, m.color.b) });
    });
    this.sigil = { G, matA, matB, baseRing, compass, hexa, star, rays, stage: 0, glowT: 0, body };
    this.setSigilStage(1, true);
  }

  sigilStage() {
    if (this.godMode) return 5;
    const L = this.level, E = this.evolutions;
    return L >= 16 || E >= 2 ? 4 : L >= 10 || E >= 1 ? 3 : L >= 5 ? 2 : 1;
  }

  setSigilStage(n, quiet) {
    const S = this.sigil;
    S.stage = n;
    const st = SIGIL[n - 1];
    S.col = new THREE.Color(n === 1 ? (this.costume ? this.costume.color : this.heroDef.color) : st.c);
    S.compass.visible = n >= 2;
    S.hexa.visible = n >= 3;
    S.star.visible = n >= 4;
    S.rays.visible = n >= 5;
    this.tintPowers(n === 1 ? null : S.col);
    if (quiet) return;
    // the new stage rises from the ground in its colour
    const P = this.player, hex = S.col.getHex();
    S.glowT = 1;
    this.rings.spawn(P.x, P.z, 3.6, hex, 0.6);
    this.rings.spawn(P.x, P.z, 2, 0xffffff, 0.4);
    this.particles.burst(P.x, 0.4, P.z, hex, 30, 6, 0.14, 0.8, 4);
    this.app.sfx.play('rare');
    if (n < 5) this.app.ui.autoGain(`<b>✦</b> Your light grows <em>${st.name}</em>`, '#' + S.col.getHexString());
  }

  // the hero's fire and the glow of their body take the sigil's colour (null: their own again)
  tintPowers(c) {
    const S = this.sigil, LG = this.lightning; // (the lightning is made after the sigil)
    if (LG && !this.lightC0) this.lightC0 = LG.mat.color.clone();
    // Alien tech keeps its own plasma colours, whatever the sigil (the body still takes its colour)
    if (this.fire === 'alien') {
      this.boltC.copy(ALIEN_BOLT_C);
      this.lanceC.copy(ALIEN_LANCE_C);
      this.spireC.copy(ALIEN_SPIRE_C);
      if (LG) LG.mat.color.copy(ALIEN_ARC_C);
      if (S) for (const b of S.body) {
        if (c) b.m.color.copy(c).multiplyScalar(Math.min(b.k, 1.7));
        else b.m.color.copy(b.c0);
      }
      return;
    }
    if (!c) {
      this.boltC.copy(BOLT_C);
      this.lanceC.copy(LANCE_C);
      this.spireC.copy(SPIRE_C);
      if (LG && this.lightC0) LG.mat.color.copy(this.lightC0);
      if (S) for (const b of S.body) b.m.color.copy(b.c0);
      return;
    }
    const w = this._sigW || (this._sigW = new THREE.Color());
    // (the sigil's colour, kept as a colour: see BOLT_C)
    this.boltC.copy(c).multiplyScalar(1.5);
    this.lanceC.copy(c).multiplyScalar(1.6);
    this.spireC.copy(c).multiplyScalar(1.7);
    if (LG) LG.mat.color.copy(w.copy(c).lerp(WHITE, 0.2)).multiplyScalar(1.8);
    if (S) for (const b of S.body) b.m.color.copy(c).multiplyScalar(Math.min(b.k, 1.7));
  }

  // the Fire style (Settings): Astral light or Alien tech. Their colours here, their shapes where the
  // shots and beams are drawn, their sounds in audio.js; it also picks which arms drop (armsPool)
  applyFireStyle() {
    this.fire = fireStyleOf(this.app.save.armsStyle);
    // (the four drawn by firefx.js; Astral light and Alien tech are drawn here)
    this.fxOn = this.fire !== 'astral' && this.fire !== 'alien';
    if (!this.fxOn && this.fireFx) this.fireFx.clear();
    const S = this.sigil;
    this.tintPowers(S && S.stage > 1 ? S.col : null);
    if (this.haloMat) this.haloMat.color.copy(this.fire === 'alien' ? ALIEN_HALO_C : ASTRAL_HALO_C);
  }

  updateSigil(dt) {
    const S = this.sigil;
    if (!S) return;
    const n = this.sigilStage();
    if (n !== S.stage && this.phase === 'play') this.setSigilStage(n, false);
    const t = this.clock, dead = this.player.dead;
    S.glowT = Math.max(0, S.glowT - dt * 0.8);
    // its colour (God Mode cycles through the spectrum), brighter for a moment after it grows
    const c = S.stage >= 5 ? this._sigC.setHSL((t * 0.08) % 1, 0.75, 0.72) : this._sigC.copy(S.col);
    // kept just under the glow threshold, so the bloom never washes over the hero (a short flare when it grows)
    const k = 0.95 + S.glowT * 0.9 + (S.stage >= 5 ? Math.sin(t * 4) * 0.15 : 0);
    S.matA.color.copy(c).multiplyScalar(k);
    S.matB.color.copy(c).multiplyScalar(k * 0.8);
    S.matA.opacity = dead ? 0.2 : 0.85;
    S.matB.opacity = dead ? 0.12 : 0.55 + Math.sin(t * 3) * 0.1;
    S.baseRing.material.color.copy(c).multiplyScalar(1.05 + S.glowT * 0.6);
    if (S.stage >= 5) this.tintPowers(c); // God Mode: the fire cycles through the spectrum with the sigil
    if (this.hero.parts.ring) this.hero.parts.ring.material.color.copy(c).multiplyScalar(1.4);
    this.pool.material.color.copy(c).multiplyScalar(0.24 + S.glowT * 0.12);
    S.compass.rotation.y = t * 0.35;
    S.hexa.rotation.y = -t * 0.22;
    S.star.rotation.y = t * 0.12;
    S.rays.rotation.y = -t * 0.08;
    S.rays.scale.setScalar(1 + Math.sin(t * 2.4) * 0.05);
  }

  // a quick camera punch: positive pulls in, negative pushes out
  kick(a) {
    if (Math.abs(a) > Math.abs(this.camPunch)) this.camPunch = a;
  }

  updateEnd(dt) {
    // a defeat runs on real time (its slow motion must not stretch it); a win on game time
    // (the win's film runs on real time too, whatever the game pace)
    this.endT += this.phase === 'lost' || this.phase === 'won' ? this.realDt : dt;
    // fireworks all through the winner's film, in the hero's colour and gold, drifting in the slow motion
    if (this.phase === 'won' && !this.done && this.fwT !== undefined && (this.fwT -= this.realDt) <= 0) {
      this.fwT = 0.55 + Math.random() * 0.35;
      const P = this.player, look = new THREE.Color(this.costume ? this.costume.color : this.heroDef.color).getHex();
      const a = Math.random() * TAU, r = rand(2, 4.2);
      this.particles.burst(P.x + Math.cos(a) * r, rand(3, 5.2), P.z + Math.sin(a) * r, Math.random() < 0.5 ? look : 0xffd27a, 22, 6, 0.09, 1.1, 0.4);
      if (Math.random() < 0.35) this.rings.spawn(P.x, P.z, rand(3, 6), Math.random() < 0.5 ? look : 0xffd27a, 0.6);
    }
    if (this.phase === 'lost' && this.soulT > 0) {
      this.soulT -= this.realDt;
      if (this.soulT <= 0) {
        const P = this.player, look = this.costume ? this.costume.color : this.heroDef.color;
        BFX.spawnEssence(this, { E: { c: new THREE.Color(look).getHex(), c2: 0xffffff, form: 'wisp' }, x: P.x, y: 1.1, z: P.z, mode: 'ascend', size: 0.85 });
      }
    }
    // a win lingers a second longer: the hero cheering under the fireworks
    if (this.endT > (this.phase === 'won' ? (this.special || this.room ? 3.4 : WIN_FILM + WIN_HOLD) : 5.2) && !this.done) {
      if (this.winSkip) {
        removeEventListener('pointerdown', this.winSkip);
        removeEventListener('keydown', this.winSkip);
        this.winSkip = null;
      }
      const won = this.phase === 'won';
      const hpR = this.hp / this.stats.maxHp;
      const objR = this.beacon ? this.beacon.hp / this.beacon.max : 1;
      const ratio = Math.min(hpR, objR);
      const par = this.def.obj.par;
      const Tw = this.twists, rescue = this.def.obj.type === 'rescue';
      let stars = !won ? 0 : rescue ? 1 + (Tw.rescued > this.def.obj.need ? 1 : 0) + (Tw.rescued >= Tw.podTotal ? 1 : 0)
        : par ? (this.t <= par[0] ? 3 : this.t <= par[1] ? 2 : 1) : 1 + (ratio >= 0.5 ? 1 : 0) + (ratio >= 0.85 ? 1 : 0);
      if (won && this.special && this.special.stars) stars = this.special.stars();
      this.crystalsGot += this.chestsPending * 12; // chests picked up after the end
      const o = this.def.obj;
      let progress;
      if (o.type === 'boss') {
        progress = this.boss
          ? { label: this.boss.dead ? `${o.label || 'Mothership'} destroyed` : `${o.label || 'Mothership'} ${Math.max(1, Math.round((this.boss.hp / this.boss.max) * 100))}% left`, v: 1 - this.boss.hp / this.boss.max }
          : { label: `${o.label || 'The mothership'} had not come yet`, v: clamp(this.t / o.at, 0, 1) * 0.3 };
      } else if (o.type === 'vents') {
        const n = this.vents.length;
        progress = { label: `${(FIXED[o.kind] || FIXED.vent).did} ${this.ventsSealed} of ${n} ${(FIXED[o.kind] || FIXED.vent).thing}`, v: (this.ventsSealed + (this.boss && this.boss.dead ? 1 : 0)) / (n + 1) };
      } else if (o.type === 'towers') {
        const n = this.towers.length;
        progress = { label: `Relit ${this.towersLit} of ${n} towers`, v: (this.towersLit + (this.boss && this.boss.dead ? 1 : 0)) / (n + 1) };
      } else if (o.type === 'echoes') {
        progress = { label: `Freed ${this.echoesFreed || 0} of ${o.need} echoes`, v: ((this.echoesFreed || 0) + (this.boss && this.boss.dead ? 2 : 0)) / (o.need + 2) };
      } else if (o.type === 'rescue') {
        progress = { label: `Freed ${Tw.rescued} of ${Tw.podTotal} ${Tw.who.many}`, v: clamp(Tw.rescued / o.need, 0, 1) };
      } else if (o.type === 'run') {
        const n = this.runGates.length;
        progress = { label: `Reached ${this.gateIdx} of ${n} gates`, v: (this.gateIdx + (this.boss && this.boss.dead ? 1 : 0)) / (n + 1) };
      } else if (o.type === 'endless') {
        progress = { label: `Held out ${fmtTime(this.t)} · ${this.bossKills} ${this.bossKills === 1 ? "guardian" : "guardians"} down`, v: 1 };
      } else progress = { label: `Held out ${Math.floor(this.t / 60)}:${String(Math.floor(this.t % 60)).padStart(2, '0')} of ${Math.floor(o.time / 60)}:${String(o.time % 60).padStart(2, '0')}`, v: clamp(this.t / o.time, 0, 1) };
      if (this.special) progress = this.special.progress();
      const tips = [
        'Max a weapon and own its partner passive to EVOLVE it.',
        'Golden elites drop treasure chests: hunt them down.',
        'Step into a portal to escape when you are surrounded.',
        'Rerolls are free: use them to chase your build.',
        'Spend crystals in the Ark for permanent power.',
        'Chain kills fast: combos give bonus light.',
      ];
      this.done = {
        fled: !!this.fled,
        id: this.id, won, stars, kills: this.kills, level: this.level, time: this.t, pace: this.pace.slice(0, 7),
        crystals: this.crystalsGot + (won ? (20 + stars * 10) * this.diff.cry : 4), found: this.crystalsGot, diff: this.diffIdx,
        rubies: this.rubiesGot,
        godMode: !!this.godMode, bossKills: this.bossKills, eliteKills: this.eliteKills, dashes: this.dashes, ults: this.ultsUsed, arms: this.armsTaken, synCount: this.syn.size,
        reason: this.reason || '', combo: this.bestCombo, evolutions: this.evolutions,
        crits: this.crits, chests: this.chestsOpened, rescued: this.twists.rescued, pods: this.twists.podTotal, podWho: this.twists.who.many,
        dmgBy: Object.entries(this.dmgBy).filter(([, v]) => v >= 1).sort((a, b) => b[1] - a[1]).slice(0, 6),
        // (a stage of its own rules says in its own words what took you down, and what to try)
        recap: !won && this.special && this.special.recapText ? (this.special.recapText() ? { text: this.special.recapText() } : null) : !won && this.lastHit ? { last: this.lastHit, most: Object.entries(this.takenBy).sort((a, b) => b[1] - a[1])[0] } : null,
        syn: [...this.syn],
        hpRatio: hpR, progress, tip: (this.special && this.special.tip && this.special.tip(won)) || tips[Math.floor(Math.random() * tips.length)],
        bonus: won ? 20 + stars * 10 : 4, hero: this.heroDef.id, asc: this.asc || 0, align: this.starChoice || null,
        score: this.score(), day: this.def.day || '', mods: this.def.mods || [], curses: this.def.curses || [],
      };
    }
  }

  // ---------------------------------------------------------------- render sync
  sync(dt) {
    const P = this.player, H = this.hero;
    H.group.position.set(P.x, P.y || 0, P.z);
    H.group.rotation.y = P.yaw;
    this.pool.position.set(P.x, 0.06, P.z);
    if (this.heroLamp) this.heroLamp.position.set(P.x, 4.2, P.z);
    this.pool.material.opacity = P.dead ? 0.2 : 0.85 + Math.sin(this.clock * 3) * 0.15;
    this.updateSigil(dt);
    if (H.cheer) H.cheer = Math.min(1, H.cheer + dt * 3);
    Models.animateHero(H, this.heroClock || this.clock, P.moving, this.heroDt || dt, P.dead, this.blink > 0, P.lean || 0);
    if (H.parts.wake) H.parts.wake(this.ult || 0); // (Merope’s faint seventh star wakes as her ultimate fills)
    // the hero's mastery look: from level 5 a ring of light at their feet, cut into more arcs at each
    // fifth level (bronze, silver, gold), and at 20 a radiant halo too; God Mode's own aura covers it
    if (this.mLook === undefined) this.mLook = this.makeMasteryLook();
    if (this.mLook) {
      const L = this.mLook;
      L.g.position.set(P.x, 0, P.z);
      L.g.visible = !P.dead && !this.godAura;
      L.ring.rotation.y = -this.clock * 0.5;
      if (L.halo) L.halo.position.y = 2.05 + Math.sin(this.clock * 2.2) * 0.08;
    }
    if (this.godAura) {
      // the God Mode aura follows the hero: a turning floor ring, a floating halo, a pillar of light
      const A = this.godAura;
      A.g.position.set(P.x, 0, P.z);
      A.g.visible = !P.dead;
      A.ring.rotation.y = this.clock * 0.6;
      A.halo.position.y = 1.25 + Math.sin(this.clock * 3) * 0.15;
      A.halo.rotation.z = this.clock * 2;
      A.beam.material.opacity = 0.11 + Math.sin(this.clock * 4) * 0.04;
      if (Math.random() < 0.25) this.particles.burst(P.x + rand(-0.8, 0.8), 0.3, P.z + rand(-0.8, 0.8), 0xffd27a, 1, 0.4, 0.09, 0.9, 3);
    }

    for (const k in this.etypes) {
      this.etypes[k].body.begin();
      this.etypes[k].glow.begin();
    }
    this.auraB.begin();
    const sh = this.shadows;
    sh.begin();
    sh.push(P.x, 0.03, P.z, 0, 0.6, 1, 0.6);
    for (const e of this.enemies) {
      const T = this.etypes[e.type];
      const grow = e.spawnT < 0.35 ? easeOutBack(e.spawnT / 0.35) : 1;
      // exploders swell up while their fuse burns
      const swell = e.fuse ? 1 + Math.min(1, e.fuse / 0.75) * 0.6 + Math.sin(this.clock * 40) * 0.05 : 1;
      const s = ENEMIES[e.type].scale * Math.max(0.05, grow) * (e.elite ? 1.35 : e.runner ? 1.3 : 1) * swell;
      // squash & stretch when hit
      e.sq = Math.max(0, (e.sq || 0) - dt * 7);
      const sxz = s * (1 + 0.22 * e.sq), sy = s * (1 - 0.2 * e.sq);
      // rocked back by a blow (a foe mostly faces the hero, whose shots push it away: so it leans back)
      if (e.rock > 0) e.rock = Math.max(0, e.rock - dt * 5);
      const rk = e.rock > 0 ? -0.55 * Math.sin(Math.min(1, e.rock) * Math.PI * 0.5) : 0;
      const drone = e.type === 'drone' || e.type === 'hivewing' || e.type === 'flare' || e.type === 'corsair' || e.type === 'shade'; // (corsairs ride hover-discs; shades float)
      const bob = drone ? Math.sin(e.phase * 1.3) * 0.15 : Math.abs(Math.sin(e.phase)) * 0.08;
      const roll = drone ? Math.sin(e.phase * 0.8) * 0.2 : Math.sin(e.phase) * 0.12;
      const sp2 = Math.hypot(e.vx, e.vz);
      const pitch = drone ? 0.12 + sp2 * 0.03 : 0.05 + Math.min(0.25, sp2 * 0.05);
      const fixed = !!e.fixed;
      let by = fixed ? 0 : bob + (e.hop || 0) + (e.lift || 0);
      if (e.dig) by -= e.dig.s === 'under' ? 0.45 : e.dig.s === 'rise' ? 0.45 * (1 - Math.min(1, e.dig.t / 0.7)) : 0;
      const pi = fixed ? 0 : pitch + rk, ro = fixed ? 0 : roll;
      const i = T.body.push(e.x, by, e.z, e.yaw, sxz, sy, sxz, pi, ro);
      // a guard whose shield has cracked loses its glowing shield; a sleeping vent shows no fire
      if (!(e.type === 'guard' && e.shield <= 0) && !(fixed && e.under)) T.glow.push(e.x, by, e.z, e.yaw, sxz, sy, sxz, pi, ro);
      if (e.elite || e.runner) {
        const g = e.flash > 0 ? 4 : 1.6 + Math.sin(this.clock * 6) * 0.3;
        if (e.shell > 0) T.body.color(i, g * 0.8, g * 1.1, g * 1.6);
        else T.body.color(i, g * 1.25, g, g * 0.35);
        this.auraB.push(e.x, 0.08, e.z, this.clock * 2, e.r * 1.6, 1, e.r * 1.6);
      } else if (e.tele || e.fuse) {
        const f = 1.5 + Math.sin(this.clock * (e.fuse ? 40 : 30)) * 1;
        T.body.color(i, f * 1.8, f * 0.35, f * 0.3); // red warning: charge wind-up or exploder fuse
      } else if (fixed && e.under) {
        T.body.color(i, 0.5, 0.45, 0.45); // a vent still asleep
      } else if (e.frozen > 0 && !(e.flash > 0)) {
        T.body.color(i, 0.7, 1.1, 1.6); // chilled by the Frost Field (a hit still flashes it white)
      } else if (e.warded && !(e.flash > 0)) {
        T.body.color(i, 1.05, 0.95, 1.75); // shielded by a warden's dome
      } else if (e.faded && !(e.flash > 0)) {
        T.body.color(i, 0.75, 0.9, 1.9); // a shade in its fade: thin and pale
      } else if (e.fevered && !(e.flash > 0)) {
        const f = 1.35 + Math.sin(this.clock * 6 + e.phase) * 0.25;
        T.body.color(i, f * 1.45, f * 0.38, f * 0.85); // risen in the fever: hot magenta, pulsing
      } else if (e.cbT > 0 && !(e.flash > 0)) {
        const f = 1.25 + Math.sin(this.clock * 14 + e.phase) * 0.2;
        T.body.color(i, f * 1.6, f * 0.62, f * 0.3); // on fire from a Comet Tail: flickering orange
      } else if (e.bfT > 0 && !(e.flash > 0)) {
        const f = 1.2 + Math.sin(this.clock * 5 + e.phase) * 0.15;
        T.body.color(i, f * 1.5, f * 1.25, f * 0.35); // in a Fever Bloom's fever: a slow gold pulse
      } else if (e.icy && e.heldT > 0 && !(e.flash > 0)) {
        T.body.color(i, 1.25, 1.7, 2.3); // held in the Cold Crown's ice: pale and cold
      } else {
        const f = e.flash > 0 ? 4 : 1;
        const tn = this.tints[e.type];
        // how hurt it is shows on its body: the less health left, the redder (a foe that takes several hits)
        const w = f === 1 && e.maxHp > 0 && e.hp < e.maxHp ? Math.min(1, 1 - e.hp / e.maxHp) : 0;
        if (w > 0.05) {
          const r0 = tn ? tn[0] : 1, g0 = tn ? tn[1] : 1, b0 = tn ? tn[2] : 1;
          T.body.color(i, r0 * (1 + 0.9 * w), g0 * (1 - 0.5 * w), b0 * (1 - 0.55 * w));
        } else if (tn && f === 1) T.body.color(i, tn[0], tn[1], tn[2]);
        else T.body.color(i, f, f, f);
      }
      const sr = e.r * 1.15 * s;
      sh.push(e.x, 0.03, e.z, 0, sr, 1, sr);
    }
    // dying bodies: pop up, spin, shrink, flash white
    for (const c of this.corpses) {
      const T = this.etypes[c.type];
      if (c.launch) {
        // launched: whole, flung high and tumbling end over end; white-hot at first; it shrinks away
        // as it lands
        const k = Math.min(1, c.t / c.life), sc = ENEMIES[c.type].scale * (c.gold ? 1.3 : 1);
        const s = sc * (k < 0.8 ? 1 : 1 - ((k - 0.8) / 0.2) ** 2);
        if (s <= 0.02) continue;
        const y = 6 * k * (1 - k), pi = c.spin * c.t, ro = c.spin * c.t * 0.35;
        const i = T.body.push(c.x, y, c.z, c.yaw, s, s, s, pi, ro);
        T.glow.push(c.x, y, c.z, c.yaw, s, s, s, pi, ro);
        const f = 1 + 3 * Math.max(0, 1 - c.t / 0.14);
        if (c.gold) T.body.color(i, f * 1.3, f, f * 0.4);
        else T.body.color(i, f, f, f);
        sh.push(c.x, 0.03, c.z, 0, 0.5 * s, 1, 0.5 * s);
        continue;
      }
      const k = c.t / 0.32;
      const s = ENEMIES[c.type].scale * (1 - k * k) * (1 + 0.25 * Math.sin(k * Math.PI));
      if (s <= 0.02) continue;
      const x = c.x + c.vx * c.t * 3, z = c.z + c.vz * c.t * 3;
      const y = Math.sin(k * Math.PI) * 0.9;
      const i = T.body.push(x, y, z, c.yaw + c.spin * c.t, s, s, s, -k * 1.2, c.spin * c.t * 0.3);
      T.glow.push(x, y, z, c.yaw + c.spin * c.t, s, s, s, -k * 1.2, c.spin * c.t * 0.3);
      const f = 3.2 * (1 - k) + 1;
      if (c.gold) T.body.color(i, f * 1.3, f, f * 0.4);
      else T.body.color(i, f, f, f);
    }
    for (const s of this.spires) sh.push(s.x, 0.03, s.z, 0, 0.5, 1, 0.5);
    // the wardens' domes (made the first time a warden comes)
    if (this.wardens && (this.wardens.length || this.wardDomes)) {
      if (!this.wardDomes) this.wardDomes = Venus.makeWardDomes(this.scene);
      this.wardDomes.update(this.wardens, this.clock);
    }
    // the binders' chain (made the first time a binder comes)
    if (this.binders && (this.binders.length || this.chain)) {
      if (!this.chain) this.chain = Maldek.makeChain(this.scene);
      this.chain.update(this.chainOn ? this.binders[0] : null, this.chainOn ? this.binders[1] : null, this.clock);
    }
    // Orion: the hunters' snares, the star-gates (they shut as their anchors break), Rigel's mark,
    // the Magister's gates
    if (this.snares && (this.snares.length || this.snareFx)) {
      if (!this.snareFx) this.snareFx = Orion.makeSnares(this.scene, SNARE_MAX + 2);
      this.snareFx.update(this.snares, this.clock);
    }
    if (this.starGates) {
      for (const S of this.starGates) {
        const want = S.v.dead ? 0 : S.v.under ? 0.35 : 1;
        S.open += (want - S.open) * Math.min(1, dt * 2);
        S.g.update(S.open, this.clock);
      }
    }
    if (this.markFx) {
      const M = this.markT > 0 && this.marked && !this.marked.dead ? this.marked : null;
      this.markFx.update(!!M, M ? M.x : 0, M ? M.z : 0, M ? (M === this.boss ? M.r * 1.3 : (M.r || 0.5) * 1.8) : 1, this.clock);
    }
    if (this.gateMarks) this.gateMarks.update(this.gateList || [], this.clock);
    // the echoes of the second stage, and Tarn's shards and fleet
    if (this.echoes) this.echoFx.update(this.echoes, this.clock);
    if (this.wayFx) this.wayFx.update(this.wayShards || 0, P.x, P.z, this.clock);
    if (this.fleetFx) this.fleetFx.update(this.fleet || [], this.clock);
    const B = this.boss;
    if (B && !B.dead) sh.push(B.x, 0.03, B.z, B.yaw, B.r, 1, B.kind === 'mothership' ? B.r * 1.4 : B.r);
    sh.end();
    this.auraB.end();
    for (const k in this.etypes) {
      this.etypes[k].body.end();
      this.etypes[k].glow.end();
    }

    this.shotB.begin();
    for (const s of this.shots) {
      if (this.fxOn && s.src !== 'beacon') continue; // (drawn by firefx.js, below)
      // a shot leaves the hero small and grows as it flies (in its first 0.1 s), so a volley never
      // covers the hero it comes from; a Star Lance is a slim lance, long rather than fat
      // Thin streaks of light, long rather than fat: the weight of a shot shows where it lands (the
      // flash and sparks on the foe, see updateShots), and the field and the hero stay readable.
      // (Alien tech: round plasma bolts, short and fat; Astral light: thin streaks)
      const g = Math.min(1, 0.2 + (1.1 - s.life) * 9), al = this.fire === 'alien' && !s.needle;
      const k = (al ? (s.big ? 2.0 : 1.5) : s.big ? 0.8 : s.needle ? 0.45 : 0.75) * g;
      const i = this.shotB.push(s.x, s.y, s.z, Math.atan2(s.vx, s.vz), k, k, (al ? (s.big ? 1.9 : 1.0) : s.big ? 3.8 : s.needle ? 2.4 : 1.7) * g);
      this.shotB.color(i, s.c.r, s.c.g, s.c.b);
    }
    this.shotB.end();
    if (this.fxOn) this.fireFx.draw(this.shots, this.fire, this.clock, this.camera, dt);
    this.ebB.begin();
    for (const b of this.ebullets) this.ebB.push(b.x, 1.0, b.z, 0, 1 + Math.sin(this.clock * 20) * 0.15);
    this.ebB.end();
    // acid lobs arc through the air, puddles shrink as they dry
    this.lobB.begin();
    for (const L of this.lobs) {
      const k = Math.min(1, L.t / L.dur);
      this.lobB.push(lerp(L.x0, L.x1, k), 0.6 + Math.sin(k * Math.PI) * 3.2, lerp(L.z0, L.z1, k), L.t * 8, 1);
    }
    this.lobB.end();
    this.puddleB.begin();
    // the landing spot shows as a growing stain while the lob is in the air
    for (const L of this.lobs) {
      const s = 1.5 * Math.min(1, L.t / L.dur) * 0.9;
      this.puddleB.push(L.x1, 0.045, L.z1, 0, s, 1, s);
    }
    for (const p of this.puddles) {
      if (p.fire) continue;
      const s = p.r * Math.min(1, p.life / 0.6) * (1 + Math.sin(this.clock * 5 + p.x) * 0.03);
      this.puddleB.push(p.x, 0.05, p.z, 0, s, 1, s);
    }
    this.puddleB.end();
    // meteor strikes: a shrinking ring warns, then the star drops
    this.strikeWarnB.begin();
    this.strikeB.begin();
    for (const s of this.strikes) {
      const k = Math.min(1, s.t / s.delay);
      this.strikeWarnB.push(s.x, 0.09, s.z, this.clock * 2, s.r * (1.25 - 0.25 * k), 1, s.r * (1.25 - 0.25 * k));
      if (k > 0.55) {
        const f = (k - 0.55) / 0.45;
        this.strikeB.push(s.x - 4 * (1 - f), 14 * (1 - f) + 0.5, s.z - 2 * (1 - f), this.clock * 9, 1.2);
      }
    }
    this.strikeWarnB.end();
    this.strikeB.end();
    this.chakB.begin();
    for (const c of this.chakrams) this.chakB.push(c.x, 0.9, c.z, c.spin, c.size, 1, c.size, 0.25);
    this.chakB.end();
    this.mineB.begin();
    this.mineRingB.begin();
    for (const m of this.mines) {
      const armed = m.t >= m.arm, s = armed ? 1 : 0.6;
      this.mineB.push(m.x, 0.38 + Math.sin(this.clock * 5 + m.x) * 0.06, m.z, this.clock * 2, s);
      this.mineRingB.push(m.x, 0.08, m.z, 0, s * (armed ? 1 + Math.sin(this.clock * 8 + m.z) * 0.1 : 1));
    }
    this.mineB.end();
    this.mineRingB.end();
    this.wispB.begin();
    this.rocketB.begin();
    this.cometB.begin();
    for (const w of this.wisps) {
      if (w.comet) {
        const ci = this.cometB.push(w.x, 1.0, w.z, this.clock * 6 + w.x, 1);
        this.cometB.color(ci, COMET_C.r, COMET_C.g, COMET_C.b);
      } else if (w.rocket) this.rocketB.push(w.x, 1.0, w.z, Math.atan2(w.vx, w.vz), 1);
      else this.wispB.push(w.x, 1.0, w.z, 0, 1);
    }
    this.rocketB.end();
    this.cometB.end();
    this.wispB.end();
    this.wellB.begin();
    this.wellRimB.begin();
    for (const g of this.wells) {
      const k = g.t / g.life;
      this.wellB.push(g.x, 0.1, g.z, -this.clock * 4, g.r, 1, g.r);
      this.wellRimB.push(g.x, 0.45, g.z, this.clock * 3, g.r * (1 - 0.35 * k), 1, g.r * (1 - 0.35 * k));
    }
    this.wellB.end();
    this.wellRimB.end();
    this.drawStrings();
    this.drawTideWaves();
    this.drawPrism();
    this.drawComet();
    this.drawBloom();
    this.drawCrown();
    this.drawRings();
    this.drawGates();
    this.drawRogue();
    this.drawDevils();
    this.drawMoons();
    this.drawShards();
    this.drawFlails();
    // fire breath: the ground warning while it winds up, then the cone itself
    this.fireB.begin();
    this.fireWarnB.begin();
    for (const e of this.enemies) {
      const F = e.fire;
      if (!F || e.dead) continue;
      if (F.t < 0.6) this.fireWarnB.push(e.x, 0.07, e.z, F.a, 0.4 + F.t);
      else {
        const k = Math.min(1, (F.t - 0.6) / 0.2) * (F.t > 1.85 ? Math.max(0, (2.0 - F.t) / 0.15) : 1);
        const fl = 1 + Math.sin(this.clock * 30 + e.phase) * 0.06;
        this.fireB.push(e.x + Math.sin(F.a) * 0.45, 1.15, e.z + Math.cos(F.a) * 0.45, F.a, k * fl, k * fl, Math.max(0.01, k), 0.12);
        if (Math.random() < 0.3) this.particles.burst(e.x + Math.sin(F.a) * 5, 0.8, e.z + Math.cos(F.a) * 5, 0xff7a2a, 2, 2, 0.1, 0.4, 1.5);
      }
    }
    const WB = this.boss && this.boss.act && this.boss.act.type === 'breath' && !this.boss.dead ? this.boss : null;
    if (WB) {
      const A = WB.act;
      if (A.t < 0.8) this.fireWarnB.push(WB.x, 0.07, WB.z, A.a, 1.6 * (0.6 + A.t / 2));
      else if (A.t < 2.6) {
        const k = Math.min(1, (A.t - 0.8) / 0.2) * (A.t > 2.45 ? Math.max(0, (2.6 - A.t) / 0.15) : 1);
        this.fireB.push(WB.x + Math.sin(A.a) * 1.3, 4.2, WB.z + Math.cos(A.a) * 1.3, A.a, 1.6 * k, 1.6 * k, 1.65 * Math.max(0.01, k), 0.42);
      }
    }
    this.fireB.end();
    this.fireWarnB.end();
    this.firePudB.begin();
    for (const p of this.puddles) if (p.fire) this.firePudB.push(p.x, 0.06, p.z, this.clock, p.r * Math.min(1, p.life / 0.5) * (1 + Math.sin(this.clock * 9 + p.x) * 0.08), 1);
    this.firePudB.end();
    this.powB.begin();
    for (const p of this.pickups) {
      if (p.kind !== 'power' || p.done) continue;
      const blink = p.t > 9 && Math.sin(p.t * 18) < 0;
      const c = new THREE.Color(POWERUPS[p.id].color);
      const i = this.powB.push(p.x, 1.0 + Math.sin(p.t * 3) * 0.2, p.z, p.t * 2.5, blink ? 0.001 : 1.1, 1.4, 1.1);
      this.powB.color(i, c.r * 2.4, c.g * 2.4, c.b * 2.4);
      if (Math.random() < 0.04) this.rings.spawn(p.x, p.z, 1.8, c.getHex(), 0.5);
    }
    this.powB.end();
    this.shieldMesh.visible = this.powers.shield > 0;
    if (this.shieldMesh.visible) {
      const left = this.powers.shield, U = this.shieldMat.uniforms;
      // gold while the Sun Bastion holds, else the Light Shield's blue; it opens and fades softly
      this.shieldOn = Math.min(1, (this.shieldOn || 0) + dt * 6);
      U.uTime.value = this.clock;
      U.uC.value.set(this.bastionT > 0 ? 0xffc061 : 0x9fd8ff);
      U.uA.value = Math.min(1, left / 0.4) * this.shieldOn;
      this.shieldMesh.position.set(P.x, 0.95, P.z);
      this.shieldMesh.scale.setScalar((0.7 + 0.3 * easeOut(this.shieldOn)) * (1 + Math.sin(this.clock * 4) * 0.02));
    } else this.shieldOn = 0;

    this.xpB.begin();
    this.cryB.begin();
    this.rubyB.begin();
    this.healB.begin();
    this.chestB.begin();
    this.vortexB.begin();
    this.crateB.begin();
    this.crateBandB.begin();
    this.shardB.begin();
    this.shardRingB.begin();
    for (const p of this.pickups) {
      const y = 0.45 + Math.sin(p.t * 5 + p.x) * 0.08 + (p.fall > 0 ? p.fall * 20 : 0);
      if (p.kind === 'xp') {
        // gem tiers: gold (1), green (2-3), blue (5+)
        const big = p.v >= 5 ? 1.5 : p.v >= 2 ? 1.2 : 1;
        const i = this.xpB.push(p.x, y, p.z, p.t * 3, big, big * 1.3, big);
        if (p.v >= 5) this.xpB.color(i, 0.45, 1.2, 2.6);
        else if (p.v >= 2) this.xpB.color(i, 0.6, 2.2, 0.9);
        else this.xpB.color(i, 1.9, 1.6, 0.8);
      } else if (p.kind === 'cry') this.cryB.push(p.x, y + 0.15, p.z, p.t * 3, 1, 1.6, 1);
      else if (p.kind === 'ruby') this.rubyB.push(p.x, y + 0.4 + Math.sin(p.t * 3) * 0.12, p.z, p.t * 2.5, 1.3, 2, 1.3);
      else if (p.kind === 'heal') this.healB.push(p.x, y + 0.1, p.z, 0, 1 + Math.sin(p.t * 8) * 0.1);
      else if (p.kind === 'chest') this.chestB.push(p.x, 0.1 + Math.abs(Math.sin(p.t * 3)) * 0.25, p.z, p.t * 1.5, 1.2);
      else if (p.kind === 'vortex') this.vortexB.push(p.x, 0.7, p.z, p.t * 4, 1 + Math.sin(p.t * 6) * 0.15, 1, 1, Math.PI / 2 - 0.4);
      else if (p.kind === 'arms' && !p.done) {
        const s = p.t > 11 && Math.sin(p.t * 18) < 0 ? 0.001 : 1;
        const c = this._armsC || (this._armsC = new THREE.Color());
        c.set(ARMS[p.id].color);
        if (ARMS[p.id].kind === 'astral') {
          // a star shard: a crystal of light turning above the ground, a fine tilted ring round it
          const sy = 1.0 + Math.sin(p.t * 2.5) * 0.15;
          const i0 = this.shardB.push(p.x, sy, p.z, p.t * 1.2, s);
          this.shardB.color(i0, c.r * 1.6, c.g * 1.6, c.b * 1.6);
          const i1 = this.shardRingB.push(p.x, sy, p.z, -p.t * 0.9, s, s, s, Math.sin(p.t * 1.3) * 0.35);
          this.shardRingB.color(i1, c.r * 1.3, c.g * 1.3, c.b * 1.3);
        } else {
          const cy = 0.36 + Math.abs(Math.sin(p.t * 2.5)) * 0.12;
          this.crateB.push(p.x, cy, p.z, p.t * 0.8, s);
          const i = this.crateBandB.push(p.x, cy, p.z, p.t * 0.8, s);
          this.crateBandB.color(i, c.r * 2.4, c.g * 2.4, c.b * 2.4);
        }
        if (Math.random() < 0.05) this.rings.spawn(p.x, p.z, 2.2, c.getHex(), 0.6);
        if (Math.random() < 0.3) this.particles.burst(p.x + rand(-0.4, 0.4), 0.9, p.z + rand(-0.4, 0.4), c.getHex(), 1, 0.3, 0.07, 0.6, 3);
      }
    }
    this.xpB.end();
    this.crateB.end();
    this.crateBandB.end();
    this.shardB.end();
    this.shardRingB.end();
    this.cryB.end();
    this.rubyB.end();
    this.healB.end();
    this.chestB.end();
    this.vortexB.end();
    if (this.pickups.some((p) => p.kind === 'chest') && Math.random() < 0.05) {
      const c = this.pickups.find((p) => p.kind === 'chest');
      this.rings.spawn(c.x, c.z, 2.2, 0xffc94d, 0.6);
    }

    for (const s of this.spires) {
      const g = s.model.group;
      const grow = Math.min(1, s.t / 0.25);
      g.position.set(s.x, 0, s.z);
      g.scale.setScalar(grow * (s.life < 0.4 ? s.life / 0.4 : 1));
      s.model.crystal.rotation.y = this.clock * 2;
      s.model.crystal.position.y = 1.0 + Math.sin(this.clock * 3 + s.x) * 0.1;
    }

    if (this.beacon) {
      const m = this.beacon.model, k = this.beacon.hp / this.beacon.max;
      m.ring1.rotation.set(Math.PI / 2 + Math.sin(this.clock) * 0.3, this.clock, 0);
      m.ring2.rotation.set(Math.PI / 2, 0, -this.clock * 0.7);
      m.coreMat.color.set(m.col || 0x8ff0ff).multiplyScalar(0.5 + 1.3 * k);
      m.capMat.color.set(k > 0.3 ? m.col || 0x8ff0ff : 0xff5470).multiplyScalar(1.4 + Math.sin(this.clock * 6) * 0.4);
    }

    if (this.beltBeams || (B && B.kind === 'broker')) {
      this.beltBeams = this.beltBeams || Venus.makeBeltBeams(this.scene);
      const A = B && !B.dead && B.act && B.act.type === 'belt' ? B.act : null;
      this.beltBeams.update(A, A ? A.x : 0, A ? A.z : 0);
    }
    if (B && !B.dead) {
      const m = B.model;
      m.group.position.set(B.x, B.y, B.z);
      m.group.rotation.y = B.yaw;
      BFX.resetHeat(B);
      m.update(B, this.clock);
      BFX.applyHeat(B, this.clock);
    } else if (B && B.dead) {
      B.model.group.position.y = B.y;
    }

    if (this.runGates) {
      const G = this.runGates[this.gateIdx];
      if (G) {
        // dim while it charges, bright once it is lit
        const lit = this.t >= this.gateOpenAt;
        G.ring.rotation.z += dt * (lit ? 1.2 : 0.3);
        G.ringMat.color.set(this.theme.accent).multiplyScalar(lit ? 2.4 : 0.6 + 0.6 * clamp(1 - (this.gateOpenAt - this.t) / 18, 0, 1));
        G.veilMat.opacity = lit ? 0.14 + Math.sin(this.clock * 3) * 0.06 : 0.03;
        G.beamMat.opacity = lit ? 0.2 + Math.sin(this.clock * 2) * 0.06 : 0.06;
      }
    }
    if (this.guide) {
      const tg = this.phase === 'play' && !P.dead ? this.objTarget() : null;
      const gx = tg ? tg.x - P.x : 0, gz = tg ? tg.z - P.z : 0, gd = Math.hypot(gx, gz);
      this.guide.visible = !!tg && gd > 5;
      if (this.guide.visible) {
        this.guide.position.set(P.x + (gx / gd) * 2.7, 0.09, P.z + (gz / gd) * 2.7);
        this.guide.rotation.y = Math.atan2(gx, gz);
        this.guide.material.opacity = 0.55 + Math.sin(this.clock * 5) * 0.25;
      }
    }
    // the sun's shadow box follows the hero
    if (this.cine && this.cine.kind === 'end' && this.cine.won && this.cine.yawNow !== undefined) {
      // (the winner's film: the light comes round with the camera, so the hero is always lit in front)
      const y = this.cine.yawNow + 0.55;
      this.sun.position.set(P.x + Math.sin(y) * 10, 16, P.z + Math.cos(y) * 10);
    } else this.sun.position.set(P.x - 8, 16, P.z + 6);
    this.sun.target.position.set(P.x, 0, P.z);
    if (this.boss && this.boss.model.group.visible && !this.boss.castSet) {
      this.boss.castSet = true;
      this.boss.model.group.traverse((o) => o.isMesh && !o.material.transparent && !o.userData.outline && (o.castShadow = true));
    }

    this.updateCamera();
    this.updateClarity();
  }

  // Keep the picture clear when the fight gets thick: the busier the screen, the softer the glow
  // (bloom, exposure, sparks and rings), so the hero and the enemies always read. The Glow setting
  // (Full / Balanced / Soft) sets how far it goes.
  updateClarity() {
    this.updateGhosts(this.realDt || 1 / 60);
    const rdt = this.realDt || 1 / 60, P = this.player, app = this.app;
    const GL = app.save.glow || 'balanced', G = { full: 1, balanced: 0.82, soft: 0.62 }[GL] ?? 0.82;
    const want = clamp((this.particles.p.length / this.particles.max) * 0.6 + (this.pickups.length / 240) * 0.35 + (this.query(P.x, P.z, 9).length / 45) * 0.4 + (this.powers.haste > 0 ? 0.1 : 0), 0, 1);
    this.busy = damp(this.busy || 0, want, 2.5, rdt);
    const b = this.busy;
    // The three Glow settings stand clearly apart (a player has to see the change at once; the steps
    // were a fraction of each other, and in a busy fight they looked the same): Soft draws no glow at
    // all, the sharpest picture; Balanced a light glow on the brightest points; Full a rich glow with
    // wide halos. A busy screen still tones each of them down a little, so the foes stay clear.
    // (Balanced is exactly the light glow tuned before; Soft the same picture with no glow at all)
    app.bloom.strength = GL === 'soft' ? 0 : GL === 'full' ? 0.65 * (1 - 0.4 * b) : 0.45 * G * (1 - 0.5 * b);
    app.bloom.threshold = GL === 'full' ? 1.05 + 0.25 * b : 1.15 + (1 - G) * 0.3 + 0.3 * b;
    app.bloom.radius = GL === 'full' ? 0.4 : 0.22;
    app.renderer.toneMappingExposure = (1 - (GL === 'full' ? 0.12 : 0.12 + 0.35 * (1 - 0.82)) * b) * (1 - 0.55 * (this.eclK || 0));
    this.particles.gain = (0.4 + 0.6 * G) * (1 - 0.62 * b);
    this.rings.gain = (0.4 + 0.6 * G) * (1 - 0.55 * b);
  }

  // ---------------------------------------------------------------- camera director
  // Follow with look-ahead, breathe out when the swarm thickens, punch in on big moments,
  // smooth "trauma" shake, and short cinematic moves (intro swoop, boss reveal, end shots).
  updateCamera() {
    const cam = this.camera, P = this.player, B = this.boss;
    const rdt = this.realDt || 1 / 60;
    // (a star's trial may hold the camera its own way, until the end's own shot)
    if (this.special && this.special.camera && (!(this.cine && this.cine.kind === 'end') || this.special.endCamera) && this.special.camera(cam, rdt)) return;
    // look a little ahead of where the hero is running
    // The hero stays at the centre of the view: the lead (1/26 s of their run) exactly cancels the
    // follow's own lag (26, below), so the screen moves with the thumb. Before, the view led by 0.12 s
    // and followed at 13: the hero sat 0.36 units off centre and swung to the other side at every turn
    // (0.54 with a follow of 18, measured on the iPhone), which read as loose and laggy.
    let tgtx = P.x + P.vx / 26, tgtz = P.z + P.vz / 26;
    // during the boss fight the view still follows the hero step for step. (It used to aim a third of
    // the way to the boss: on the iPhone the hero then sat 8-30% of the screen off centre and the view
    // moved only 0.7 of each step, so the hero felt loose and laggy the moment a boss came.) Only a
    // boss far off draws the view a little its way, slowly, so it stays in sight (from 10 units off,
    // at most 2.5: more made the hero drift 25-60 px a second across the phone's screen).
    let bgx = 0, bgz = 0;
    if (B && B.active && !B.dead) {
      const dx = B.x - P.x, dz = B.z - P.z, dd = Math.hypot(dx, dz) || 1, k = Math.min(2.5, Math.max(0, dd - 10) * 0.25) / dd;
      bgx = dx * k;
      bgz = dz * k;
    }
    const BB = this.bossBias || (this.bossBias = { x: 0, z: 0 });
    BB.x = damp(BB.x, bgx, 1, rdt);
    BB.z = damp(BB.z, bgz, 1, rdt);
    tgtx += BB.x;
    tgtz += BB.z;
    // the bigger the crowd around you, the wider the view (capped so spawns stay off screen). A boss
    // no longer pulls the view back: that was 14% further for the whole fight (Close became about
    // Normal), the hero smaller and slower across the screen at the same speed: it felt laggy.
    const crowd = this.query(P.x, P.z, 9).length;
    const zoomGoal = Math.min(1.32, (1 + Math.min(0.12, crowd * 0.004)) * this.viewScale);
    this.camZoom = damp(this.camZoom, zoomGoal, 1.2, rdt);
    this.camPunch = damp(this.camPunch, 0, 5, rdt);
    let d = this.camDist * this.camZoom * (1 - this.camPunch);
    let pitch = this.camPitch, yawOff = 0, follow = 26, lookY = 0.8;
    const C = this.cine;
    if (C) {
      C.t += rdt;
      const k = C.dur ? Math.min(1, C.t / C.dur) : 0;
      if (C.kind === 'intro' && this.reveal) {
        // from low across the plateau (the landmarks to the north, the moon above them) up and in to the
        // battle view, eased at both ends; still no yaw, so the controls keep their screen axes
        // (held still a moment first, while the loading screen fades and the eye finds the pyramids)
        const RV = this.reveal, u = clamp((C.t - (RV.hold || 0)) / (C.dur - (RV.hold || 0)), 0, 1), e = u * u * (3 - 2 * u);
        d *= lerp(RV.dist, 1, e);
        pitch = lerp(RV.pitch, pitch, e);
        tgtz -= RV.north * (1 - e);
        lookY = lerp(RV.lookY, lookY, e);
      } else if (C.kind === 'intro') {
        // from high above the arena down into the action (no yaw: controls stay on screen axes)
        const e = easeOut(k);
        d *= lerp(2.3, 1, e);
        pitch = lerp(1.38, pitch, e);
      } else if (C.kind === 'boss' && B) {
        // turn to the boss, hold, come back
        const w = k < 0.22 ? easeOut(k / 0.22) : k > 0.72 ? 1 - easeOut((k - 0.72) / 0.28) : 1;
        tgtx = lerp(tgtx, B.x, w);
        tgtz = lerp(tgtz, B.z, w);
        d *= lerp(1, C.mini ? 0.9 : 0.82, w);
        pitch = lerp(pitch, pitch - 0.16, w);
        follow = 7;
      } else if (C.kind === 'end' && C.won) {
        // the winner's film: one unbroken move, round the hero from the battle view to their face,
        // in close on the cheer, out and up over the arena, then in again, eased all the way
        const k = clamp(C.t / WIN_FILM, 0, 1), sm = (x) => x * x * (3 - 2 * x);
        if (C.face === undefined) {
          // (round to just beside their face, the long way if it is near: at least a third of a turn)
          let turn = angleLerp(0, (P.yaw || 0) + 0.3, 1);
          if (Math.abs(turn) < 2.2) turn += turn < 0 ? -TAU : TAU;
          C.face = turn;
        }
        let j = 0;
        while (j < WIN_KEYS.length - 2 && k > WIN_KEYS[j + 1][0]) j++;
        const K0 = WIN_KEYS[j], K1 = WIN_KEYS[j + 1], u = sm(clamp((k - K0[0]) / (K1[0] - K0[0]), 0, 1));
        d *= lerp(K0[1], K1[1], u);
        pitch = lerp(K0[2] ?? pitch, K1[2] ?? pitch, u);
        lookY = lerp(K0[3], K1[3], u);
        // (round smoothly: from still, at the battle view, gathering pace, and slowing to still on the face)
        yawOff = C.face * (k - Math.sin(TAU * k) / TAU);
        tgtx = P.x;
        tgtz = P.z;
        follow = 12;
        C.yawNow = yawOff;
      } else if (C.kind === 'end') {
        // on defeat the camera comes down low
        // beside the fallen hero and tilts up after their light as it climbs its column into the
        // sky (seen from straight above, the rise could not be seen at all)
        const e = easeOut(Math.min(1, C.t / 2.2));
        tgtx = P.x;
        tgtz = P.z;
        d *= lerp(1, C.won ? 0.5 : 0.62, e);
        pitch = lerp(pitch, C.won ? 0.6 : 0.3, C.won ? e : easeOut(Math.min(1, C.t / 1.4)));
        yawOff = C.won ? e * C.t * 0.3 : e * C.t * 0.1;
        // at the black sun the camera comes round to the open side, so the sphere is never
        // between it and the fallen hero
        if (!C.won && this.special && this.special.R) yawOff += lerp(0, Math.atan2(P.x, P.z), easeOut(Math.min(1, C.t / 1.4)));
        if (!C.won) lookY = 0.8 + easeOut(Math.min(1, Math.max(0, C.t - 1.3) / 3.2)) * 5.5;
        follow = 3;
      }
      if (C.dur && C.t >= C.dur) {
        this.cine = null;
        this.app.ui.cine(false);
      }
    }
    // (a world's landmark taking its first shot of the battle: the view lifts to it for a moment, no yaw, so the
    // controls keep their screen axes; see giza.js)
    const LF = this.landmark ? this.landmark.lift : 0;
    if (LF > 0) {
      d *= 1 + 1.15 * LF;
      pitch = lerp(pitch, 0.4, LF);
      tgtz -= 7 * LF;
      lookY = lerp(lookY, 4, LF);
    }
    this.camTarget.x = damp(this.camTarget.x, tgtx, follow, rdt);
    this.camTarget.z = damp(this.camTarget.z, tgtz, follow, rdt);
    // trauma shake: smooth, squared, with a little roll
    const tr = this.app.save.noShake ? 0 : Math.min(1.2, this.shake);
    const amp = tr * tr, tt = this.clock * 24;
    const sx = amp * 0.55 * (Math.sin(tt) + Math.sin(tt * 2.31 + 1.7) * 0.5);
    const sy = amp * 0.45 * (Math.sin(tt * 1.27 + 0.5) + Math.sin(tt * 2.93 + 2.1) * 0.5);
    const roll = amp * 0.03 * (Math.sin(tt * 1.71 + 3) + Math.sin(tt * 3.13) * 0.5);
    this.shake = Math.max(0, this.shake - rdt * 1.8);
    const h = Math.cos(pitch) * d;
    cam.position.set(this.camTarget.x + Math.sin(yawOff) * h + sx, Math.sin(pitch) * d + sy, this.camTarget.z + Math.cos(yawOff) * h);
    cam.up.set(Math.sin(roll), Math.cos(roll), 0);
    cam.lookAt(this.camTarget.x + sx * 0.5, lookY, this.camTarget.z);
    // keep the fog behind the play area at any distance
    this.scene.fog.near = d + 14;
    this.scene.fog.far = d + 80;
  }

  debugState() {
    return {
      phase: this.phase, t: +this.t.toFixed(1), hp: Math.round(this.hp), maxHp: this.stats.maxHp,
      level: this.level, xp: this.xp, need: this.need, enemies: this.enemies.length, shots: this.shots.length,
      pickups: this.pickups.length, kills: this.kills, ult: +this.ult.toFixed(2), weapons: { ...this.weapons },
      combo: this.combo, bestCombo: this.bestCombo, crits: this.crits, evolutions: this.evolutions,
      chests: this.chestsOpened, rerolls: this.rerolls, elites: this.enemies.filter((e) => e.elite).length,
      passives: { ...this.passives }, boss: this.boss ? Math.round(this.boss.hp) : null,
      beacon: this.beacon ? Math.round(this.beacon.hp) : null, player: [+this.player.x.toFixed(1), +this.player.z.toFixed(1)],
    };
  }

  // Build every shader the battle may need while it loads, not in the middle of a fight: the first
  // ultimate or effect of a session used to stall the screen for a moment (up to 125 ms measured)
  // while the graphics driver built its shader. Hidden pieces (effects waiting their turn) are
  // shown for the moment of the compile, then hidden again.
  // The stage's shaders, built before its first frame, hidden things and its bosses too (built hidden
  // now, see preBosses). They must be built exactly as they will be drawn: into the glow pass's buffer
  // (linear colour, no tone mapping). Built for the screen, as they were, not one was ever used: all
  // were built again on the battle's first frame (over a second on a computer, a long freeze on a
  // phone), and each hidden effect and the boss again when they first showed. Where the browser can
  // build shaders in the background, this returns a promise and the battle waits for it; elsewhere
  // they are built here, by drawing the scene once off screen (its shadows' shaders too).
  warmUp() {
    this.preBosses();
    this.makeGhosts();
    // (the newest heroes' ultimates, made now: Ilen's strings, Ysra's wash)
    if (this.heroDef.ult === 'harpsong') this.makeHarpFx();
    if (this.heroDef.ult === 'oldwarmth') this.makeWarmFx();
    restSpheres(this.scene);
    const R = this.app.renderer, prev = R.getRenderTarget(), P = R.info.programs, n0 = P.length;
    const hidden = this.showAll();
    let wait = null;
    R.setRenderTarget(this.app.composer.readBuffer);
    // A computer's other shadow setting is built too. Its automatic quality steps down mid-battle when the game runs
    // slow (High to Medium switches the shadows off), and every lit surface then needed a new shader: about 30 at
    // once, a stall at the very moment it was already struggling (measured: 31-33 shaders). (A phone has no shadows.)
    const both = !this.app.isMobile, on = this.shadowsOn;
    try {
      if (R.getContext().getExtension('KHR_parallel_shader_compile')) {
        wait = R.compileAsync(this.scene, this.camera);
        if (both) {
          this.applyShadows(!on);
          wait = Promise.all([wait, R.compileAsync(this.scene, this.camera)]);
          this.applyShadows(on);
        }
      } else {
        // built without drawing; drawn (everything, hidden things too) only when a shader was missing, as the
        // shadows' own shaders are built only by a drawing
        R.compile(this.scene, this.camera);
        if (both) {
          this.applyShadows(!on);
          R.compile(this.scene, this.camera);
          this.applyShadows(on);
        }
        if (P.length > n0) {
          R.render(this.scene, this.camera);
          if (both) {
            this.applyShadows(!on);
            R.render(this.scene, this.camera);
            this.applyShadows(on);
          }
        }
      }
    } catch (e) { /* a driver that cannot: the shaders build on first use as before */ }
    // (compiled shaders are kept for the visit, main.js keepPrograms: a battle whose shaders were all built before
    // needs no drawing to warm them, which took a whole frame of drawing everything at every battle start)
    this.newShaders = P.length > n0;
    if (this.shadowsOn !== on) this.applyShadows(on);
    R.setRenderTarget(prev);
    for (const o of hidden) o.visible = false;
    return wait;
  }

  // after a background build: the shadows' own shaders (a background build does not reach them)
  warmShadows() {
    const R = this.app.renderer, prev = R.getRenderTarget();
    const hidden = this.showAll();
    R.setRenderTarget(this.app.composer.readBuffer);
    try {
      R.render(this.scene, this.camera);
      // (and on a computer, the shadows' own shaders even when they are off, for a switch to High: see warmUp)
      if (!this.app.isMobile && !this.shadowsOn) {
        this.applyShadows(true);
        R.render(this.scene, this.camera);
        this.applyShadows(false);
      }
    } catch (e) { /* as above */ }
    R.setRenderTarget(prev);
    for (const o of hidden) o.visible = false;
  }

  // every hidden thing in the scene shown for a moment (the list, to hide them again)
  showAll() {
    const hidden = [];
    this.scene.traverse((o) => {
      if (!o.visible) {
        hidden.push(o);
        o.visible = true;
      }
    });
    return hidden;
  }

  // The bosses this stage will bring, built hidden at the start, so their shaders are built with the
  // rest: the first boss's arrival used to freeze the battle (its outline alone, a quarter second on a
  // computer). One of each kind; another of the same kind is built when it comes (its shaders ready).
  preBosses() {
    const d = this.def, o = d.obj, kinds = new Set();
    if (o.type === 'boss') kinds.add(o.boss || 'mothership');
    else if (o.boss) kinds.add(o.boss);
    if (d.mini) kinds.add(d.mini.kind);
    for (const k of o.bosses || []) kinds.add(k);
    this.bossPool = {};
    for (const k of kinds) {
      if (!BOSSES[k]) continue;
      const m = this.buildBossModel(k);
      m.group.visible = false;
      this.scene.add(m.group);
      this.bossPool[k] = m;
    }
  }

  // the Ark's Head Start (blue rubies): the hero's first weapon starts one level up
  headStart() {
    // (a test copy trying a weapon: ?try=harp, data.js tryWeapon)
    const T = tryWeapon();
    if (T && !this.weapons[T]) this.weapons[T] = 1;
    const A = this.app.save.astral;
    if (!A || !A.head) return;
    const first = Object.keys(this.heroDef.start)[0];
    if (first && WEAPONS[first] && this.weapons[first] < WEAPONS[first].max) this.weapons[first]++;
  }

  dispose() {
    if (this.winSkip) {
      removeEventListener('pointerdown', this.winSkip);
      removeEventListener('keydown', this.winSkip);
      this.winSkip = null;
    }
    if (this.roomGhosts) for (const g of this.roomGhosts.values()) g.tag.remove();
    if (this.stillHint) this.app.ui.moveHint(false);
    if (this.vault) this.vault.dispose();
    if (this.twist && this.twist.dispose) this.twist.dispose();
    if (this.flares) this.flares.dispose();
    if (this.landmark) this.landmark.dispose();
    // (a stage left while a Star's Bargain was still offered, by quitting: its card goes with it)
    const offer = document.getElementById('starOffer');
    if (offer) offer.classList.remove('on');
    // (a panic stage's dark, fear bar and Flee button live outside the scene: they go too)
    cleanupPanic();
    disposeTree(this.scene);
  }
}
