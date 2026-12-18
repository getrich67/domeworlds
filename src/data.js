// All game content lives here: heroes, weapons, enemies, missions, worlds.
// New worlds/missions are added as data; the engine stays the same.

export const HEROES = {
  lyra: {
    id: 'lyra', name: 'Lyra', title: 'Star Guardian', lineage: 'Pleiadian starseed', color: '#6fe7ff',
    desc: 'Light-warrior from the Seven Sisters. Quick on her feet, fires bolts of light.',
    hp: 100, speed: 7.35, start: { bolt: 1 },
    ult: 'flash', ultName: 'SOLAR<br>FLASH', ultLabel: 'Solar Flash',
    unlock: null,
  },
  oru: {
    id: 'oru', name: 'Oru', title: 'Ancient Builder', lineage: 'Venusian starseed', color: '#b48cff',
    desc: 'Crystal architect of a vanished race. Tougher, raises spires that shoot for him.',
    hp: 130, speed: 6.3, start: { bolt: 1, spire: 1 },
    ult: 'grid', ultName: 'CRYSTAL<br>GRID', ultLabel: 'Crystal Grid',
    unlock: { mission: 'E1', text: 'Clear "Giza at Night"' },
    price: 150, // or bought with rubies
  },
  sera: {
    id: 'sera', name: 'Sera', title: 'Tide Singer', lineage: 'Sirian starseed', color: '#5ff0d0',
    desc: 'A singer of the Sirian tides. The quickest of all; her songs slow and chill whatever they touch.',
    hp: 105, speed: 7.8, start: { bolt: 1, frost: 1 },
    tier: 'epic', trait: { id: 'undertow', name: 'Undertow', text: 'Foes near her move 25% slower' },
    ult: 'tide', ultName: 'TIDAL<br>SONG', ultLabel: 'Tidal Song',
    unlock: { goal: 'heroSera', text: 'Defeat 5 bosses' },
    price: 200,
  },
  kael: {
    id: 'kael', name: 'Kael', title: 'Sun Warden', lineage: 'Lyran starseed', color: '#ffb347',
    desc: 'A warden of the old sun temples. Slow and very hard to break; sunfire burns all round him.',
    hp: 170, speed: 6.2, start: { halo: 1, pulse: 1 },
    tier: 'epic', trait: { id: 'sunforged', name: 'Sunforged', text: 'Takes 15% less damage; sunfire scorches foes beside him' },
    ult: 'bastion', ultName: 'SUN<br>BASTION', ultLabel: 'Sun Bastion',
    unlock: { goal: 'heroKael', text: 'Win 10 stages' },
    price: 250,
  },
  // the hero of World IV: freeing Venus frees her
  vesper: {
    id: 'vesper', name: 'Vesper', title: 'Evening Star', lineage: 'Venusian sentinel', color: '#ff9ab0',
    desc: 'A Sentinel of Venus, freed from the Syndicate\'s chains. Her spear of dawn pierces whole lines; stars fall where she looks.',
    hp: 115, speed: 7.1, start: { spear: 1, chakram: 1 },
    tier: 'epic', trait: { id: 'evening', name: 'Evening Star', text: 'Every 5 s a star falls on the toughest foe near her' },
    ult: 'rose', ultName: 'ROSE OF<br>VENUS', ultLabel: 'Rose of Venus',
    unlock: { mission: 'V3', text: 'Free Venus' },
    price: 300,
  },
  // the hero of World V: laying Maldek to rest frees him
  tarn: {
    id: 'tarn', name: 'Tarn', title: 'The Last Navigator', lineage: 'Maldekian navigator', color: '#b59bff',
    desc: 'The navigator of Maldek\'s lost fleet, who stayed when his world was laid to rest. He calls down the shards of his world, the lights of its dead hunt for him, and its ghost ships still answer him. Every 10 s a shard joins the ring round him (two at most).',
    hp: 120, speed: 7.0, start: { meteor: 1, wisp: 1 },
    tier: 'epic', trait: { id: 'wayfinder', name: 'Wayfinder', text: 'Shards of Maldek guard him: each takes half a hit, then strikes' },
    ult: 'fleet', ultName: 'REMNANT<br>FLEET', ultLabel: 'Remnant Fleet',
    unlock: { mission: 'B3', text: 'Free the Maldek Belt' },
    price: 350,
  },
  // the hero of World VI: freeing Orion frees him
  rigel: {
    id: 'rigel', name: 'Rigel', title: 'The Deserter', lineage: 'Orion hunter', color: '#7fa8ff',
    desc: 'A hunter of the Orion Syndicate who would not hunt worlds. He lays traps of light where he runs and calls lightning down the line; he marks the strongest prey for the kill.',
    hp: 110, speed: 7.4, start: { arc: 1, mine: 1 },
    tier: 'epic', trait: { id: 'mark', name: 'Hunter\'s Mark', text: 'Every 6 s he marks the toughest foe near him: it takes 30% more' },
    ult: 'volley', ultName: 'HUNTER\'S<br>VOLLEY', ultLabel: 'Hunter\'s Volley',
    unlock: { mission: 'O3', text: 'Free Orion' },
    price: 400,
  },
  vael: {
    id: 'vael', name: 'Vael', title: 'The Twin Watcher', lineage: 'Watcher of Mars’ sky', color: '#9fd8ff',
    desc: 'Born of Mars’ two moons, Phobos and Deimos: a watcher who has kept the red world’s sky since before the hive woke. Two small moons circle Vael, and at a call they fall.',
    hp: 140, speed: 7.0, start: { halo: 1, wisp: 2 },
    tier: 'epic', trait: { id: 'twins', name: 'Twin Moons', text: 'Every 5 s the twin moons pulse round Vael: every foe close by is burnt and pushed back' },
    ult: 'moonfall', ultName: 'MOON<br>FALL', ultLabel: 'Moonfall',
    unlock: { mission: 'MDE', text: 'Win the trials of Mars’ sun and moons' },
    price: 400,
  },
  // the hero of the Moon: freeing the Moon frees her
  selen: {
    id: 'selen', name: 'Selen', title: 'The Far-Side Keeper', lineage: 'Daughter of the Moon', color: '#ffd77a',
    desc: 'The Moon’s own keeper, who watched from the far side while the Greys built their bases. She bends the Moon’s pull and throws its light; a mirror of moonlight guards her, and at her call Earth’s shadow falls over the battle.',
    // (gravity and bolts: with the frost field the bot won only 13 of 21 Moon runs, short of the
    // boss each time it lost; with bolts, 12 of 12, close to Vesper)
    hp: 115, speed: 7.2, start: { gravity: 1, bolt: 1 },
    tier: 'epic', trait: { id: 'mirror', name: 'Mirror Ward', text: 'Every 8 s a moon mirror forms and turns the next hit back' },
    ult: 'eclipse', ultName: 'EARTH’S<br>SHADOW', ultLabel: 'Earth’s Shadow',
    unlock: { mission: 'L3', text: 'Free the Moon' },
    price: 300,
  },
  // the hero of World VII: winning the Council's vote brings her to your side
  tethys: {
    id: 'tethys', name: 'Tethys', title: 'The Envoy', lineage: 'Envoy of the Council of Saturn', color: '#f5b84d',
    desc: 'An envoy of the Galactic Council, sworn to keep the peace of the rings. When the Coalition broke it, she took up the Council’s rings of light: they fly from her hands and come home to her, and at her word every foe is held still to hear the verdict.',
    hp: 112, speed: 7.3, start: { chakram: 1, halo: 1 },
    tier: 'epic', trait: { id: 'rings', name: 'Rings of the Council', text: 'Her Star Chakram throws one ring more, and every ring that comes home heals her 1' },
    ult: 'verdict', ultName: 'THE COUNCIL’S<br>VERDICT', ultLabel: 'The Council’s Verdict',
    unlock: { mission: 'S3', text: 'Win the Council’s vote' },
    price: 400,
  },
  // the hero of World IX: free the Pleiades and the Sister who hid comes to you
  merope: {
    id: 'merope', name: 'Merope', title: 'The Hidden Sister', lineage: 'Seventh of the Seven Sisters', color: '#c9a6ff',
    desc: 'The faintest of the Seven Sisters, who veiled her light when the false light came, so it never found her to copy. She fights with pulses and wisps of hidden light; her true reflection draws the foes away from her, and at her call the Sisters fall as stars.',
    hp: 108, speed: 7.5, start: { pulse: 1, wisp: 1 },
    tier: 'epic', trait: { id: 'reflection', name: 'True Reflection', text: 'Every 9 s her reflection draws the foes near, then bursts' },
    ult: 'sisters', ultName: 'THE SEVEN<br>SISTERS', ultLabel: 'The Seven Sisters',
    unlock: { mission: 'P3', text: 'Free the Pleiades' },
    price: 420,
  },
  // the hero of World X: free Sirius and the Tide Singers' eldest comes home with the tide
  // the hero of World XI: free Draco and a hatchling who refused the cold signal comes out of the Hatcheries
  // the hero of World XIII: free Arcturus and the one healer the fever never touched comes out of the Infirmary Cells
  neyla: {
    id: 'neyla', name: 'Neyla', title: 'The Last Healer', lineage: 'Arcturian healer', color: '#8affd8',
    desc: 'The one healer of Arcturus the fever never touched. When the False Light’s shard turned the temples’ healing into harm, she kept the first healing light alive in a glass lantern. Every foe that falls near her gives a little of its life back to her, and her light can cleanse the fever itself.',
    hp: 115, speed: 7.3, start: { pulse: 2, spear: 1 },
    tier: 'epic', trait: { id: 'mending', name: 'Mending', text: 'Every foe that falls mends her a little' },
    ult: 'firstlight', ultName: 'THE FIRST<br>HEALING', ultLabel: 'The First Healing',
    unlock: { mission: 'A3', text: 'Free Arcturus' },
    price: 500,
  },
  // the hero of World XIV: free Antares and the last keeper of the ark furnaces comes out of the Ash Shelters
  torin: {
    id: 'torin', name: 'Torin', title: 'The Flame-Tender', lineage: 'Antarean ark-keeper', color: '#ffb04a',
    desc: 'The last keeper of the ark furnaces of Antares. He kept the fires lit that would carry his people away from their dying star, and his own fire never went out. The longer he fights unhurt, the hotter it burns; when he lets it go, it is the star’s last flare.',
    hp: 125, speed: 7.1, start: { halo: 2, meteor: 1 },
    tier: 'epic', trait: { id: 'kindling', name: 'Kindling', text: 'His fire burns hotter the longer he goes unhurt' },
    ult: 'lastflare', ultName: 'THE LAST<br>FLARE', ultLabel: 'The Last Flare',
    unlock: { mission: 'G3', text: 'Free Antares' },
    price: 520,
  },
  // the hero of World XII: free Lyra and the last harper who remembers every string comes out of the First Harbour
  ilen: {
    id: 'ilen', name: 'Ilen', title: 'The Harper of Vega', lineage: 'Last harper of the first travellers', color: '#ffd8a0',
    desc: 'The last of the harpers who tuned the Harp of Vega, and the only one who still remembers every string. The Coalition caged her in the First Harbour so no one could mend the harp. Every foe that falls near her is a note, and when enough have rung, her chord rings out.',
    hp: 118, speed: 7.25, start: { arc: 2, pulse: 1 },
    tier: 'epic', trait: { id: 'resonance', name: 'Resonance', text: 'Every 6 foes that fall, her chord rings out and slows' },
    ult: 'harpsong', ultName: 'THE HARP<br>SINGS AGAIN', ultLabel: 'The Harp Sings Again',
    unlock: { mission: 'H3', text: 'Free Lyra' },
    price: 480,
  },
  ysra: {
    id: 'ysra', name: 'Ysra', title: 'The Warm-Blooded', lineage: 'Who refused the cold signal', color: '#ffb060',
    desc: 'When the cold signal came for her she would not take it, and the Sovereign’s guard shut her in the Hatcheries to wait until she did. She never did. She carries the old warmth the first Draco had before the cold: embers fall where she runs, and they burn.',
    hp: 112, speed: 7.3, start: { chakram: 1, meteor: 1 },
    tier: 'epic', trait: { id: 'embers', name: 'Ember Trail', text: 'Warm embers fall where she runs and burn foes on them' },
    ult: 'oldwarmth', ultName: 'THE OLD<br>WARMTH', ultLabel: 'The Old Warmth',
    unlock: { mission: 'D3', text: 'Free Draco' },
    price: 460,
  },
  nereus: {
    id: 'nereus', name: 'Nereus', title: 'The Tide Elder', lineage: 'Eldest of the Sirian Tide Singers', color: '#ff8f70',
    desc: 'The eldest of the Tide Singers, who taught Sera her first song. When the drain stilled the sea he fell silent with it; now the tide is home, and so is his voice. He throws a trident of coral and bolts of sea-light, and his whirlpools drag whole crowds in.',
    // (the gravity well and the frost field pulled and slowed, but broke nothing: 1 of 8 runs won with
    // the bot, 3 with the spear and the frost field. The spear, a trident of coral, and bolts of sea-light
    // do the breaking; the whirlpool still pulls)
    hp: 110, speed: 7.1, start: { spear: 1, bolt: 1 },
    tier: 'epic', trait: { id: 'whirlpool', name: 'Whirlpool', text: 'Every 9 s a whirlpool drags a crowd in, then closes' },
    ult: 'homecoming', ultName: 'THE TIDE<br>COMES HOME', ultLabel: 'The Tide Comes Home',
    unlock: { mission: 'T3', text: 'Free Sirius' },
    price: 440,
  },
  // the mythic hero of the endgame: he comes only to one who has walked every star, and is truly
  // stronger (three weapons from the start, +15% power and health, healed by every level-up). Not for
  // sale
  aurel: {
    id: 'aurel', name: 'Sunel', title: 'The Source-Born', lineage: 'First light of the Source', color: '#fff2c8',
    desc: 'The first light the Source ever sent out, older than any dome. He comes only to one who has walked every star and faced every shadow, and he fights with all the light of the worlds at once: when he calls, everything returns to the Source.',
    hp: 135, speed: 7.5, start: { bolt: 1, halo: 1, chakram: 1 },
    tier: 'mythic', trait: { id: 'alllight', name: 'All Light', text: '+15% power and health, and every level-up heals 15%' },
    ult: 'source', ultName: 'RETURN TO<br>THE SOURCE', ultLabel: 'Return to the Source',
    unlock: { goal: 'heroAurel', text: 'Win the Bargain inside seven of the stars' },
  },
};

// Rubies: the rare currency. Slow to earn in play; heroes and costumes cost them.
// Rubies: earned only by playing (never sold). The pace is tied to time played: about 29 an hour
// for a steady player, so a 200 ruby hero is about 7 hours of play (some ten days at half an
// hour a day, three or four at two hours), a 120 ruby costume about 4. Every run pays a little,
// won or lost; firsts pay more; the day's first win brings you back; luck adds a spark.
// the daily gifts: one a day for opening the game (the first map visit of the UTC day, once the first
// stage is won), seven in a row, then round again; a missed day does not reset them
export const LOGIN_GIFTS = [{ cry: 100 }, { rub: 3 }, { cry: 200 }, { rub: 5 }, { cry: 300 }, { rub: 8 }, { rub: 25, cry: 500, big: true }];

// The Arena's ranks: rank points for each place in a race against the bots (1st +3, 2nd +2, 3rd +1,
// 4th none; never taken away), Bronze to Crystal. A new rank pays once; past Crystal, every 20 points
// more is a Crystal star (+5 rubies). The bots run a little sharper at each rank (edge: their pace).
export const ARENA_PTS = [3, 2, 1, 0];
export const ARENA_RANKS = [
  { id: 'bronze', name: 'Bronze', at: 0, col: '#e0965a', edge: 1 },
  { id: 'silver', name: 'Silver', at: 10, col: '#d6e2f2', edge: 1.04, pay: { cry: 150, rub: 5 } },
  { id: 'gold', name: 'Gold', at: 25, col: '#ffd36b', edge: 1.08, pay: { cry: 300, rub: 10 } },
  { id: 'crystal', name: 'Crystal', at: 50, col: '#7fe8ff', edge: 1.12, pay: { cry: 500, rub: 25 } },
];
export const ARENA_STAR = { every: 20, rub: 5 };
// The Arena's weekly cup: every week (Monday to Monday, UTC) the Arena runs one twist for everyone, the
// Daily Challenge's (DAILY_MODS), in turn; first places that week win its cup, Bronze to Gold, each
// paying once. Past cups stand on the trophy shelf (save.cups).
export const ARENA_TWISTS = ['giants', 'tailwind', 'horde', 'glass', 'gold', 'surge'];
export const ARENA_CUPS = [
  { name: 'Bronze cup', wins: 1, col: '#e0965a', pay: { cry: 100 } },
  { name: 'Silver cup', wins: 3, col: '#d6e2f2', pay: { rub: 5 } },
  { name: 'Gold cup', wins: 6, col: '#ffd36b', pay: { rub: 12 } },
];
// this week's Arena: its key ('2026-W49', the ISO week), its twist, and when it ends
export function arenaWeek(t = Date.now()) {
  const D = 864e5, d = new Date(t), dow = (d.getUTCDay() + 6) % 7;
  const mon = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() - dow);
  const th = new Date(mon + 3 * D), y = th.getUTCFullYear(), wk = 1 + Math.floor((th - Date.UTC(y, 0, 1)) / D / 7);
  const n = Math.round(mon / (7 * D)), L = ARENA_TWISTS.length;
  return { key: `${y}-W${String(wk).padStart(2, '0')}`, mod: ARENA_TWISTS[((n % L) + L) % L], ends: mon + 7 * D };
}
// the cup a number of first places has won this week (0: none yet; 1 Bronze, 2 Silver, 3 Gold)
export const cupTier = (wins) => ARENA_CUPS.reduce((t, C, i) => (wins >= C.wins ? i + 1 : t), 0);
// the looks the Arena's ranks unlock, for every hero, over their own look (models.js addRankLook):
// worn from the moment the rank is reached, and taken off or changed at the Store
export const RANK_LOOKS = {
  gold: { name: 'Gold Laurel', rank: 2, color: '#ffd36b', text: 'A laurel of gold over your hero, a gold halo at the feet' },
  crystal: { name: 'Crystal Mantle', rank: 3, color: '#7fe8ff', text: 'A crystal crown, three shards circling your hero, a cyan halo' },
};
// (the Watch Insignia comes from the games' link: all three of the Watch's marks, link.js)
RANK_LOOKS.watch = { name: 'Watch Insignia', marks: 3, color: '#a8d8ff', text: 'Orion’s three stars over your hero, a pale blue halo at the feet' };
export const rankLookOpen = (S, id) => !!RANK_LOOKS[id] && (RANK_LOOKS[id].marks ? (S.marks || []).length >= RANK_LOOKS[id].marks : ((S.arena && S.arena.top) || 0) >= RANK_LOOKS[id].rank);
// The games' link (link.js): Sealwatch's chapters, the world each holds the gate of, and the Watch's mark
// a chapter won leaves there (its rubies); url: where the chapter opens in Sealwatch
// (the heroes Sealwatch's story frees, the only ones taken from its block: bought ones stay in their game)
export const WATCH_HEROES = ['oru', 'tethys', 'selen', 'rigel', 'merope', 'nereus'];
export const WATCH = {
  Y: { name: 'Orion', world: 'orion', chapter: 'Orion Gate Yard', mission: 'WY', rubies: 25, url: 'https://thelightworkers.co.uk/sealwatch/?chapter=Y' },
  P: { name: 'the Pleiades', world: 'pleiades', chapter: 'The False Light', mission: 'WP', rubies: 25, url: 'https://thelightworkers.co.uk/sealwatch/?chapter=P' },
  S: { name: 'Sirius', world: 'sirius', chapter: 'The Silent Tide', mission: 'WS', rubies: 25, url: 'https://thelightworkers.co.uk/sealwatch/?chapter=S' },
};
// where rank points put a player: the rank (its index), the next, how far to it (0 to 1), Crystal stars
export function arenaRank(pts) {
  pts = Math.max(0, Math.floor(pts || 0));
  let i = 0;
  while (i + 1 < ARENA_RANKS.length && pts >= ARENA_RANKS[i + 1].at) i++;
  const R = ARENA_RANKS[i], N = ARENA_RANKS[i + 1] || null;
  const stars = N ? 0 : Math.floor((pts - R.at) / ARENA_STAR.every);
  const from = N ? R.at : R.at + stars * ARENA_STAR.every, to = N ? N.at : from + ARENA_STAR.every;
  return { i, R, N, pts, stars, left: to - pts, frac: (pts - from) / (to - from) };
}

// The Weapon Lab's trials: one a weapon, at its last level and alone, in TRIAL_S seconds: break so many
// training dummies (n), or, for a weapon that holds and slows more than it breaks, deal so much damage
// (dmg). Only that weapon's own blows count. Each pays its rubies once; all of them, a bonus.
export const TRIAL_S = 10;
// (measured: a bot standing still, walking to the dummies, and running round their ring, 10 s each,
// with no Ark upgrades; each count is about 85% of the bot's best, so a player has to find the way)
export const LAB_TRIALS = { bolt: { n: 18 }, halo: { n: 7 }, pulse: { n: 10 }, arc: { n: 30 }, spire: { n: 22 }, spear: { n: 10 }, chakram: { n: 12 }, meteor: { n: 9 }, frost: { n: 9 }, mine: { n: 4 }, wisp: { n: 19 }, gravity: { n: 4 }, harp: { n: 10 }, wave: { n: 16 }, prism: { n: 10 }, comet: { n: 17 }, bloom: { n: 16 }, crown: { n: 12 }, rings: { n: 13 }, warpgate: { n: 8 }, rogue: { n: 12 }, devil: { n: 10 }, lunar: { n: 8 }, sburst: { n: 18 }, flail: { n: 7 } };
export const TRIAL_PAY = { each: 3, all: 15 };

export const RUBY = {
  welcome: 120, // a new player's welcome gift (three runs or fewer), once: their first hero within reach
  playEvery: 180, // a ruby for every three full minutes of battle...
  playCap: 3, // ...at most three a run (a long Endless run pays no more than a full stage)
  win: 1, // winning a stage again
  firstClear: 5, // winning a stage for the first time
  daily: 10, // the day's first win (a stage, or a Daily run of two minutes or more)
  perfect: 5, // first ★★★ on a stage
  hard: 10, // first clear on Hard
  nightmare: 20, // first clear on Nightmare
  rushFirst: 15, // first Boss Rush won
  streak7: 15, // every seventh day of a Daily streak
  chWin: 1, // the day's first friend's challenge beaten (challenge.js)
  worldStar: 10, // every stage of a world won: its star's gift, once (with worldStarBlue blue rubies)
  worldStarBlue: 1,
  eliteDrop: 0.04, // chance a golden elite drops one
  bossDrop: 0.2, // chance a boss drops one
};
// Blue rubies: the rarest thing in the game, found only in the Astral Vault (vault.js), spent only
// at the Ark on these astral upgrades
export const ASTRAL = {
  keys: { name: 'Star Key', desc: '+1 key in every Astral Vault', costs: [3, 6] },
  armor: { name: 'Star Armour', desc: 'Take 4% less damage in every battle', costs: [4, 8] },
  head: { name: 'Head Start', desc: "Every battle starts with your hero's first weapon a level up", costs: [6] },
};
// how rubies are earned, as the game and the site tell it (the Store, the run report)
export const RUBY_WAYS = [
  ['♦ 1', 'every 3 minutes of battle, won or lost (up to 3 a run)'],
  ['♦ 10', 'your first win of the day'],
  ['♦ 5', 'the first win of each stage · +1 each win after'],
  ['♦ 5 · 10 · 20', 'the first ★★★, the first Hard and the first Nightmare win of each stage'],
  ['♦ 15', 'the first Boss Rush won · every 7th day of a Daily streak'],
  ['♦ 10 + 1 blue', 'every stage of a world won: tap its star over the world map for its gift (once a world)'],
  ['♦ ?', 'golden elites and bosses sometimes drop one · some goals pay them'],
  ['♦ 1–3', 'the Astral Vault, when a falling star finds you (rare) · it also hides blue rubies'],
];
// Costumes: a new look (palette and a cinematic piece: wings, a crown of light, aurora
// ribbons, orbiting embers), a glowing trail, and a small power. Bought with rubies, or won
// through a goal (goal: its id).
// The light-ship's looks (ships.js makeLightShip; the Hangar on its bridge, bridge.js): paints, wings
// and engine trails. The first of each is yours from the start; the rest are earned (a goal's
// measure reaching n: goals.js value) or bought with rubies. They show wherever the ship flies.
export const SHIP = {
  paint: {
    ivory: { name: 'Ivory', body: 0xeef3fa, trim: 0xe0b85c, glass: 0x6fe7ff },
    dawn: { name: 'Dawn', body: 0xfff1ea, trim: 0xe89a8a, glass: 0xffd0b0, price: 120 },
    emerald: { name: 'Emerald', body: 0x2f7a5a, trim: 0xe0c46c, glass: 0x9fffd8, price: 150 },
    nebula: { name: 'Nebula', body: 0x5a4a9a, trim: 0xd8dcf0, glass: 0xc8a8ff, need: { k: 'stars', n: 60, text: 'Earn 60 stars' } },
    obsidian: { name: 'Obsidian', body: 0x1a1520, trim: 0xff2a48, glass: 0xff6a80, need: { k: 'shadowRoads', n: 1, text: 'Take the shadow road inside any star' } },
    solar: { name: 'Solar', body: 0xffe6a8, trim: 0xff9a2a, glass: 0xfff6d0, need: { k: 'endings', n: 1, text: 'See an ending at the Heart of Sol' } },
  },
  wing: {
    swept: { name: 'Swept' },
    delta: { name: 'Delta', price: 100 },
    crescent: { name: 'Crescent', need: { k: 'stars', n: 40, text: 'Earn 40 stars' } },
    twin: { name: 'Twin', price: 180 },
    halo: { name: 'Halo', need: { k: 'starsWalked', n: 3, text: 'Win the Bargain inside 3 stars' } },
  },
  trail: {
    cyan: { name: 'Starlight', c: [0.45, 0.85, 1.2], engine: 0xffb86b },
    gold: { name: 'Gold', c: [1.2, 0.95, 0.45], engine: 0xffd27a, price: 80 },
    rose: { name: 'Rose', c: [1.2, 0.55, 0.8], engine: 0xff8fb0, price: 80 },
    violet: { name: 'Violet', c: [0.8, 0.55, 1.25], engine: 0xc8a8ff, need: { k: 'bossKinds', n: 10, text: 'Break 10 kinds of boss' } },
    crimson: { name: 'Crimson', c: [1.25, 0.25, 0.35], engine: 0xff2a48, need: { k: 'shadowRoads', n: 1, text: 'Take the shadow road inside any star' } },
    prism: { name: 'Prism', prism: true, c: [1, 1, 1], engine: 0xffffff, need: { k: 'perfects', n: 20, text: 'Win 20 stages with ★★★' } },
  },
};
export const SHIP_DEFAULT = { paint: 'ivory', wing: 'swept', trail: 'cyan' };

export const COSTUMES = {
  lyra_solar: {
    hero: 'lyra', name: 'Solar Regalia', color: '#ffd27a', price: 120, power: '+15% ultimate charge', pow: { ult: 0.15 },
    pal: { armor: 0xf3e2b0, gold: 0xffc94d, cape: 0xff8a2a, suit: 0x3a2410, hair: 0xfff0c0, glow: 0xffd27a, gglow: 0xffffff }, extra: 'wings',
  },
  lyra_void: {
    hero: 'lyra', name: 'Void Starwalker', color: '#b48cff', price: 220, power: '+8% damage', pow: { dmg: 0.08 },
    pal: { armor: 0x2a2040, gold: 0xb9a2ff, cape: 0x6a2dff, suit: 0x0d0a1a, hair: 0xe8d8ff, glow: 0xb48cff, gglow: 0xff7af5 }, extra: 'crown',
  },
  lyra_aurora: {
    hero: 'lyra', name: 'Aurora Guardian', color: '#7dffb0', price: 0, goal: 'combo400', power: '+10% move speed', pow: { speed: 0.1 },
    pal: { armor: 0xd8fff0, gold: 0x9fffd2, cape: 0x16c98a, suit: 0x0a2a24, hair: 0xe8fff4, glow: 0x7dffb0, gglow: 0x8ff3ff }, extra: 'aurora',
  },
  oru_magma: {
    hero: 'oru', name: 'Magma Colossus', color: '#ff6a3a', price: 160, power: '+20% max health', pow: { hp: 0.2 },
    pal: { obs: 0x2a1410, stone: 0x5a2a1a, gold: 0xffb347, glow: 0xff6a3a, gglow: 0xffd27a }, extra: 'embers',
  },
  oru_prism: {
    hero: 'oru', name: 'Prism Architect', color: '#8ff3ff', price: 0, goal: 'rush5', power: '+15% weapon area', pow: { area: 0.15 },
    pal: { obs: 0x16304a, stone: 0x5f7f9c, gold: 0x9fdcff, glow: 0x4fc8ff, gglow: 0x8ff3ff }, extra: 'crown',
  },
  // the newer heroes: Selen in the Moon under Earth’s shadow, Tethys in the aurora over Saturn’s pole,
  // Merope with her veil cast off and her own star lit, blue-white as the Pleiades burn
  selen_bloodmoon: {
    hero: 'selen', name: 'Blood Moon', color: '#ff7a52', price: 200, power: '+10% ultimate charge', pow: { ult: 0.1 },
    pal: { suit: 0xffe6dc, suit2: 0xb8283a, armor: 0xe0763a, gold: 0xffb27a, hair: 0xfff0e8, boot: 0x7a1a24, glow: 0xff6a4a, gglow: 0xffc8a0, plate: 0xffa070, emis: 0x4a1408, memis: 0x3a1418 }, extra: 'crown',
  },
  tethys_aurora: {
    hero: 'tethys', name: 'Polar Aurora', color: '#5ff0c8', price: 220, power: '+12% weapon area', pow: { area: 0.12 },
    pal: { suit: 0xe6fff8, suit2: 0x3fc9a8, gold: 0xbff6ff, armor: 0x8a6cff, hair: 0xd8fff4, boot: 0x23786a, glow: 0x5ff0c8, gglow: 0xc8a0ff, emis: 0x0a3a30, memis: 0x12302a }, extra: 'aurora',
  },
  // Ysra's: crimson scales and gold; midnight scales with cold-signal embers (worn by the one who refused
  // it); and, won by mastering her, the white-gold of Thuban's light
  // two more looks for each hero who had one (2026-12-06), made for their remade looks and seen in 3D on the hero card
  sera_abyss: {
    hero: 'sera', name: 'Deep Current', color: '#5ab8ff', price: 220, power: '+8% damage', pow: { dmg: 0.08 },
    pal: { armor: 0x9fd0e8, teal: 0x2a5ad8, deep: 0x10204a, suit: 0x060c1e, gold: 0xc8e0ff, hair: 0x0a1a4a, tip: 0x5ad8ff, glow: 0x6ab8ff, gglow: 0xd8f0ff }, extra: 'aurora',
  },
  sera_moon: {
    hero: 'sera', name: 'Moonlit Shore', color: '#e0c8ff', price: 260, power: '+12% ultimate charge', pow: { ult: 0.12 },
    pal: { armor: 0xf4f0ff, teal: 0xb8a8f0, deep: 0x6a5aa8, suit: 0x2a2050, gold: 0xfff4d8, hair: 0xe8e0ff, tip: 0xffd8f0, glow: 0xe0c8ff, gglow: 0xffffff }, extra: 'crown',
  },
  kael_obsidian: {
    hero: 'kael', name: 'Obsidian Sun', color: '#ff7a3a', price: 240, power: '+8% damage', pow: { dmg: 0.08 },
    pal: { obs: 0x2a2430, obsHi: 0x6a5a7a, gold: 0xff8a3a, iron: 0x14101a, cloth: 0x3a0a10, clothDk: 0x1a0408, ivory: 0xd8c8b0, glow: 0xff6a2a, gglow: 0xffb070 }, extra: 'embers',
  },
  kael_jade: {
    hero: 'kael', name: 'Jade Warden', color: '#7affb0', price: 260, power: '+12% max health', pow: { hp: 0.12 },
    pal: { obs: 0x2a6a4a, obsHi: 0x5aa878, gold: 0xe8d070, iron: 0x1a2a20, cloth: 0xd8c8a0, clothDk: 0x8a7a50, ivory: 0xf0f8e8, glow: 0x7affb0, gglow: 0xe0ffd0 }, extra: 'aurora',
  },
  vesper_dusk: {
    hero: 'vesper', name: 'Venus at Dusk', color: '#ff7a5a', price: 220, power: '+12% weapon area', pow: { area: 0.12 },
    pal: { armor: 0xffe0d0, gold: 0xff9a5a, rose: 0xff6a5a, suit: 0x5a1a2a, suit2: 0x8a2a3a, hair: 0xffb070, tip: 0xff6a4a, glow: 0xff7a5a, gglow: 0xffd0a0 }, extra: 'embers',
  },
  vesper_veil: {
    hero: 'vesper', name: 'Cloud-Veiled', color: '#bfe0ff', price: 280, power: '+10% move speed', pow: { speed: 0.1 },
    pal: { armor: 0xf4f8ff, gold: 0xc8d8f0, rose: 0xb8c8ff, suit: 0x3a4a6a, suit2: 0x5a6a8a, hair: 0xf0f4ff, tip: 0x9fd0ff, glow: 0xbfe0ff, gglow: 0xffffff }, extra: 'wings',
  },
  tarn_ember: {
    hero: 'tarn', name: 'Ember of Maldek', color: '#ff8a4a', price: 220, power: '+8% damage', pow: { dmg: 0.08 },
    pal: { suit: 0x7a2a1a, suit2: 0x4a1a10, gold: 0xffb060, armor: 0xc87a50, hair: 0xffe0c0, boot: 0x2a1008, glow: 0xff7a3a, gglow: 0xffd0a0 }, extra: 'embers',
  },
  tarn_star: {
    hero: 'tarn', name: 'Star Chart', color: '#9fd8ff', price: 260, power: '+15% pickup reach', pow: { magnet: 0.15 },
    pal: { suit: 0x1a2a5a, suit2: 0x101a3a, gold: 0xe8f0ff, armor: 0x9fb8e8, hair: 0xf0f4ff, boot: 0x0a1028, glow: 0x9fd8ff, gglow: 0xffffff }, extra: 'crown',
  },
  vael_phobos: {
    hero: 'vael', name: 'Phobos Red', color: '#ff8a5a', price: 220, power: '+12% ultimate charge', pow: { ult: 0.12 },
    pal: { suit: 0xe8c0a8, suit2: 0x8a3a2a, armor: 0xf0d8c8, gold: 0xff9a5a, boot: 0x2a100a, hood: 0x6a1a10, glow: 0xff7a4a, gglow: 0xffd0a0 }, extra: 'embers',
  },
  vael_deimos: {
    hero: 'vael', name: 'Deimos Ice', color: '#9ff0ff', price: 260, power: '+8% damage', pow: { dmg: 0.08 },
    pal: { suit: 0xf0faff, suit2: 0x5ad0e0, armor: 0xffffff, gold: 0xbff6ff, boot: 0x0a3a44, hood: 0x14606e, glow: 0x9ff0ff, gglow: 0xffffff }, extra: 'aurora',
  },
  selen_night: {
    hero: 'selen', name: 'The Far Side', color: '#bfd0ff', price: 240, power: '+12% max health', pow: { hp: 0.12 },
    pal: { suit: 0x2a2a48, suit2: 0x1a1a30, armor: 0xc8d0f0, gold: 0xe8ecff, hair: 0xe8ecff, boot: 0x14142a, glow: 0xbfd0ff, gglow: 0xffffff }, extra: 'aurora',
  },
  selen_harvest: {
    hero: 'selen', name: 'Harvest Moon', color: '#ffb050', price: 260, power: '+12% weapon area', pow: { area: 0.12 },
    pal: { suit: 0xffe8c8, suit2: 0xf0b878, armor: 0xff9a3a, gold: 0xffc87a, hair: 0xfff0d0, boot: 0x8a4a1a, glow: 0xffb050, gglow: 0xffe0a0 }, extra: 'embers',
  },
  tethys_rings: {
    hero: 'tethys', name: 'Ring-Court Gold', color: '#ffd070', price: 240, power: '+12% ultimate charge', pow: { ult: 0.12 },
    pal: { suit: 0xffd860, suit2: 0xd89a28, gold: 0xfff0b0, armor: 0x8a4a10, hair: 0xfff4d0, boot: 0x6a4010, glow: 0xffd070, gglow: 0xffffff }, extra: 'crown',
  },
  tethys_titan: {
    hero: 'tethys', name: 'Titan Haze', color: '#ffa860', price: 260, power: '+15% pickup reach', pow: { magnet: 0.15 },
    pal: { suit: 0xd8946a, suit2: 0x8a4424, gold: 0xf0b070, armor: 0x3a2014, hair: 0xf8dcc4, boot: 0x3a1c10, glow: 0xffa860, gglow: 0xffe0c0 }, extra: 'embers',
  },
  merope_seventh: {
    hero: 'merope', name: 'Seventh Star', color: '#9fc8ff', price: 240, power: '+8% damage', pow: { dmg: 0.08 },
    pal: { suit: 0xe8f0ff, suit2: 0x9fb8f0, armor: 0xc8d8ff, veil: 0x1a2a6a, veil2: 0x3a5ab0, hair: 0xf0f4ff, boot: 0x2a3a7a, glow: 0x9fc8ff, gglow: 0xffffff }, extra: 'crown',
  },
  merope_rose: {
    hero: 'merope', name: 'Rose of the Sisters', color: '#ff9ac8', price: 260, power: '+10% move speed', pow: { speed: 0.1 },
    pal: { suit: 0xffe8f0, suit2: 0xf0a8c8, armor: 0xffd0e0, veil: 0x6a1a4a, veil2: 0xa83a7a, hair: 0xfff0f6, boot: 0x5a1a3a, glow: 0xff9ac8, gglow: 0xffe0f0 }, extra: 'aurora',
  },
  // Ilen's: Vega's own blue, a dusk song (won by mastering her), the night of the first travellers
  ilen_vega: {
    hero: 'ilen', name: 'Vega’s Light', color: '#9fc4ff', price: 240, power: '+8% damage', pow: { dmg: 0.08 },
    pal: { suit: 0xeaf2ff, suit2: 0x2a4ab0, gold: 0xdfe8ff, hair: 0xf4f8ff, boot: 0x1a2450, glow: 0x9fc4ff, gglow: 0xe4eeff }, extra: 'crown',
  },
  ilen_dusk: {
    hero: 'ilen', name: 'Song at Dusk', color: '#ff9a70', price: 0, goal: 'ilenM5', power: '+12% ultimate charge', pow: { ult: 0.12 },
    pal: { suit: 0xf8dcd2, suit2: 0x7a2a5a, gold: 0xf0a860, hair: 0xffe8d8, boot: 0x4a1a30, glow: 0xff9a70, gglow: 0xffd8b0 }, extra: 'embers',
  },
  ilen_night: {
    hero: 'ilen', name: 'The Travellers’ Night', color: '#c9a6ff', price: 320, power: '+10% move speed', pow: { speed: 0.1 },
    pal: { suit: 0x2a2458, suit2: 0xe8b860, gold: 0xffd27a, hair: 0xe8e0ff, boot: 0x14102a, glow: 0xc9a6ff, gglow: 0xffe6a0 }, extra: 'aurora',
  },
  // Torin's: ash and gold, the arks' captain, and the heart of the giant itself (won by mastering him). (Every one keeps
  // him clear of Antares's red ash: pale, navy, or charcoal with molten copper)
  torin_white: {
    hero: 'torin', name: 'Ash and Gold', color: '#ffe6a8', price: 260, power: '+8% damage', pow: { dmg: 0.08 },
    pal: { suit: 0xe8e4dc, suit2: 0x8a8478, gold: 0xffd27a, armor: 0x5a3a24, hair: 0x2a1c16, boot: 0x2a2420, glow: 0xfff0c0, gglow: 0xffffff }, extra: 'embers',
  },
  torin_ark: {
    hero: 'torin', name: 'The Ark Captain', color: '#9fd8ff', price: 320, power: '+10% move speed', pow: { speed: 0.1 },
    pal: { suit: 0x1a2a5a, suit2: 0x0e1838, gold: 0xe8c060, armor: 0x3a2a1a, hair: 0x1a120e, boot: 0x14182a, glow: 0x9fd8ff, gglow: 0xe0f4ff }, extra: 'aurora',
  },
  torin_ember: {
    hero: 'torin', name: 'Heart of the Giant', color: '#ff8a3a', price: 0, goal: 'torinM5', power: '+12% ultimate charge', pow: { ult: 0.12 },
    pal: { suit: 0x2e2e36, suit2: 0x1a1a20, gold: 0xff7a2a, armor: 0x4a2a1a, hair: 0x1a120e, boot: 0x1a1414, glow: 0xff6a1a, gglow: 0xffc080 }, extra: 'crown',
  },
  // Neyla's: the glass of the temple domes, the orange sun over Arcturus, and the first healing light itself (won by
  // mastering her)
  neyla_glass: {
    hero: 'neyla', name: 'The Glass Temple', color: '#bff6ff', price: 260, power: '+12% health', pow: { hp: 0.12 },
    pal: { suit: 0xeefcff, suit2: 0x2a6a8a, gold: 0xdfeff8, hair: 0xb8542a, boot: 0x2a3a4a, glow: 0xbff6ff, gglow: 0xffffff }, extra: 'crown',
  },
  neyla_ember: {
    hero: 'neyla', name: 'Healer of the Orange Sun', color: '#ffc890', price: 320, power: '+12% weapon area', pow: { area: 0.12 },
    pal: { suit: 0xfff0dc, suit2: 0xc8601e, gold: 0xffd08a, hair: 0x8a3a1a, boot: 0x4a2818, glow: 0xffc890, gglow: 0xfff0d8 }, extra: 'embers',
  },
  neyla_first: {
    hero: 'neyla', name: 'The First Healing', color: '#8affd8', price: 0, goal: 'neylaM5', power: '+12% ultimate charge', pow: { ult: 0.12 },
    pal: { suit: 0xffffff, suit2: 0x8affd8, gold: 0xfff0b0, hair: 0xe8c8a0, boot: 0x6ab8a8, glow: 0x8affd8, gglow: 0xffffff }, extra: 'wings',
  },
  // Aurel's (the Source-Born, who cannot be bought; his costumes can): the first dawn, the light of the Source (won by
  // mastering him), the crown of an eclipse
  aurel_dawn: {
    hero: 'aurel', name: 'First Dawn', color: '#ffb870', price: 300, power: '+8% damage', pow: { dmg: 0.08 },
    pal: { suit: 0xfff0dc, suit2: 0xf6d8b0, gold: 0xffb060, boot: 0xc87a40, glow: 0xffc890, gglow: 0xfff0d0 }, extra: 'embers',
  },
  aurel_source: {
    hero: 'aurel', name: 'Light of the Source', color: '#bff6ff', price: 0, goal: 'aurelM5', power: '+15% weapon area', pow: { area: 0.15 },
    pal: { suit: 0xeefcff, suit2: 0xc8eef8, gold: 0x9fe8ff, boot: 0x6ab8d0, glow: 0xbff6ff, gglow: 0xffffff }, extra: 'wings',
  },
  aurel_eclipse: {
    hero: 'aurel', name: 'Crown of the Eclipse', color: '#d0b8ff', price: 360, power: '+12% ultimate charge', pow: { ult: 0.12 },
    pal: { suit: 0xece4ff, suit2: 0xc8b8f0, gold: 0xb9a2ff, boot: 0x5a4a8a, glow: 0xd0b8ff, gglow: 0xffe6ff }, extra: 'crown',
  },
  // the Solstice's (won only by winning The Longest Night from 19 to 23 December 2026: EVENTS below). Never sold;
  // once the Solstice is over it is shown only to those who have it
  aurel_midwinter: {
    hero: 'aurel', name: 'Midwinter Sun', color: '#ffd890', price: 0, goal: 'solstice26', event: 'solstice', power: '+10% health', pow: { hp: 0.1 },
    pal: { suit: 0xf4f8ff, suit2: 0xbcd6f2, gold: 0xffd27a, boot: 0x2c3e66, glow: 0xffd890, gglow: 0xeaf4ff }, extra: 'crown',
  },
  ysra_ember: {
    hero: 'ysra', name: 'Emberheart', color: '#ff6a40', price: 220, power: '+8% damage', pow: { dmg: 0.08 },
    pal: { suit: 0xc8382a, suit2: 0x8a1e1a, gold: 0xffd27a, armor: 0xffb030, hair: 0xffe0a0, boot: 0x3a1010, glow: 0xff7040, gglow: 0xffd27a, emis: 0x3a0a06, memis: 0x2a0a08 },
  },
  ysra_night: {
    hero: 'ysra', name: 'Nightscale', color: '#8a7aff', price: 200, power: '+12% ultimate charge', pow: { ult: 0.12 },
    pal: { suit: 0x4a3a8a, suit2: 0x2a2060, gold: 0xc8c0ff, armor: 0x9ae8ff, hair: 0xe8e8ff, boot: 0x1a1430, glow: 0x8affd8, gglow: 0xd8f0ff, emis: 0x14103a, memis: 0x100c2a },
  },
  ysra_sun: {
    hero: 'ysra', name: 'Thuban’s Child', color: '#ffd27a', price: 0, goal: 'ysraM5', power: '+15% weapon area', pow: { area: 0.15 },
    pal: { suit: 0xffffff, suit2: 0xffe08a, gold: 0xffd27a, armor: 0xe03020, hair: 0xffc84a, boot: 0x6a4a1a, glow: 0xffd27a, gglow: 0xffffff, emis: 0x6a5a30, memis: 0x5a4a28 },
  },
  // Nereus's: the deep sea's navy and its glow; coral red and gold; and, won by mastering him, the storm's
  // slate and violet
  nereus_abyss: {
    hero: 'nereus', name: 'Abyssal Elder', color: '#4fd8d0', price: 220, power: '+12% ultimate charge', pow: { ult: 0.12 },
    pal: { suit: 0x1a2a5a, suit2: 0x0e1838, armor: 0x4fd8d0, gold: 0x8ff6e8, hair: 0xd8f0ff, boot: 0x0a1020, glow: 0x4fd8d0, gglow: 0xbffff6, emis: 0x061a28, memis: 0x0a1424 },
  },
  nereus_coral: {
    hero: 'nereus', name: 'Coral King', color: '#ff8a6a', price: 200, power: '+10% health', pow: { hp: 0.1 },
    pal: { suit: 0xff8a6a, suit2: 0xb83a2a, armor: 0xffd27a, gold: 0xfff0d0, hair: 0xfff8f0, boot: 0x5a1a14, glow: 0xffb08a, gglow: 0xfff0d0, emis: 0x3a100a, memis: 0x2a0e0a },
  },
  nereus_storm: {
    hero: 'nereus', name: 'Stormcaller', color: '#b08aff', price: 0, goal: 'nereusM5', power: '+10% pickup reach', pow: { magnet: 0.1 },
    pal: { suit: 0x8a90a8, suit2: 0x3a3e58, armor: 0xb08aff, gold: 0xe0e6ff, hair: 0xffffff, boot: 0x22243a, glow: 0xb08aff, gglow: 0xe0d8ff, emis: 0x1a1430, memis: 0x14142a },
  },
  merope_unveiled: {
    hero: 'merope', name: 'The Unveiled Star', color: '#9fc8ff', price: 240, power: '+8% damage', pow: { dmg: 0.08 }, noVeil: true,
    pal: { suit: 0xfafcff, suit2: 0x7fb0ff, armor: 0xdce8ff, hair: 0xf4f8ff, boot: 0x3a5aa8, glow: 0x9fc8ff, gglow: 0xffffff, emis: 0x182a4a, memis: 0x1a2234 }, extra: 'wings',
  },
  // one each for the epic heroes of the first worlds
  sera_coral: {
    hero: 'sera', name: 'Coral Song', color: '#ff8a6a', price: 160, power: '+10% move speed', pow: { speed: 0.1 },
    pal: { armor: 0xfff0e6, teal: 0xff7a5a, deep: 0xb83a4a, suit: 0x5a1e3a, gold: 0xffe0c8, hair: 0xff9a6a, tip: 0xffd0a0, glow: 0xff8a6a, gglow: 0xffd8b0 }, extra: 'embers',
  },
  kael_dawn: {
    hero: 'kael', name: 'Dawn Warden', color: '#7ab4ff', price: 180, power: '+15% max health', pow: { hp: 0.15 },
    pal: { obs: 0xe8e2d4, obsHi: 0xffffff, gold: 0xffd36a, iron: 0x6a7a9a, cloth: 0x3a7ad8, clothDk: 0x1a3a7a, ivory: 0xfff8ec, glow: 0xffe08a, gglow: 0xfff6d0 }, extra: 'crown',
  },
  vesper_morning: {
    hero: 'vesper', name: 'Morning Star', color: '#ffc24a', price: 180, power: '+8% damage', pow: { dmg: 0.08 },
    pal: { armor: 0xfffaf0, gold: 0xffd36a, rose: 0xffb347, suit: 0x5a6ab8, suit2: 0x3a4a8a, hair: 0xfff2c0, tip: 0xffd36a, glow: 0xffc24a, gglow: 0xfff0c0, emis: 0x3a2a10, memis: 0x2a2a40 }, extra: 'crown',
  },
  tarn_ghost: {
    hero: 'tarn', name: 'Ghost Admiral', color: '#5fffc0', price: 180, power: '+12% weapon area', pow: { area: 0.12 },
    pal: { suit: 0x2f6a5a, suit2: 0x1e4a40, gold: 0xc8fff0, armor: 0x8ad8c0, hair: 0xe8fff6, boot: 0x1a3a32, tip: 0x5fffc8, glow: 0x5fffc0, gglow: 0xc0ffe8, emis: 0x0a3a2a, memis: 0x12402e }, extra: 'aurora',
  },
  // (won by the goal Beside the Watch: all three Watch missions, the games' link)
  rigel_watch: {
    hero: 'rigel', name: 'Watch Captain', color: '#a8d8ff', price: 0, goal: 'watchAll', power: '+8% damage', pow: { dmg: 0.08 },
    pal: { suit: 0xe6eef8, suit2: 0x9db4d4, gold: 0xffd36b, armor: 0x3f6fb0, hair: 0x2a2630, boot: 0x23324a, scarf: 0xffc94d, glow: 0xa8d8ff, gglow: 0xffffff, emis: 0x1a2a40, memis: 0x1a2a44 },
  },
  rigel_frost: {
    hero: 'rigel', name: 'Frost Hunter', color: '#8fe0ff', price: 180, power: '+12% ultimate charge', pow: { ult: 0.12 },
    pal: { suit: 0xe8f0f8, suit2: 0xb8c8d8, gold: 0xffffff, armor: 0x9fc8e8, hair: 0xf0f4ff, boot: 0x5a6a80, scarf: 0x2a8ad8, glow: 0x8fe0ff, gglow: 0xffffff, emis: 0x1a2a3a, memis: 0x2a3644 }, extra: 'embers',
  },
  vael_dusk: {
    hero: 'vael', name: 'Dusk Watcher', color: '#ffa070', price: 160, power: '+12% max health', pow: { hp: 0.12 },
    pal: { suit: 0xfff0e6, suit2: 0x2a4a9a, armor: 0xffe6d6, gold: 0xffb38a, boot: 0x1a2040, hood: 0xffe2cc, glow: 0xffa070, gglow: 0xffe0c8, emis: 0x2a1a10, memis: 0x1a2030 }, extra: 'crown',
  },
};

// Weapons a new player earns through goals (players who had already played keep them all)
export const LOCKED_WEAPONS = ['mine', 'wisp', 'chakram', 'meteor', 'gravity', 'harp', 'wave', 'prism', 'comet', 'bloom', 'crown', 'rings', 'warpgate', 'rogue', 'devil', 'lunar', 'sburst', 'flail'];

// Goals: k = what is counted (lifetime tallies, or best in one run), n = how many
const G = (id, name, desc, k, n, reward, extra = {}) => ({ id, name, desc, k, n, reward, ...extra });
export const GOALS = [
  // first steps: most come in the first session or two
  G('kills100', 'First Light', 'Defeat 100 foes', 'kills', 100, { crystals: 50 }),
  G('win1', 'Foothold', 'Win a stage', 'wins', 1, { rubies: 3 }),
  G('lvl10', 'Rising', 'Reach level 10 in one run', 'maxLevel', 10, { crystals: 80 }),
  G('combo50', 'Unstoppable', 'Make a 50-kill combo', 'maxCombo', 50, { crystals: 80 }),
  G('dash50', 'Quick Step', 'Dash 50 times', 'dashes', 50, { weapon: 'mine' }),
  G('evo1', 'Evolved', 'Evolve a weapon', 'evolutions', 1, { weapon: 'wisp' }),
  G('kills500', 'Swarm Breaker', 'Defeat 500 foes', 'kills', 500, { weapon: 'chakram' }),
  G('lvl15', 'Star Fall', 'Reach level 15 in one run', 'maxLevel', 15, { weapon: 'meteor' }),
  G('combo200', 'Godlike', 'Make a 200-kill combo', 'maxCombo', 200, { weapon: 'gravity' }),
  G('boss1', 'Giant Slayer', 'Defeat a boss', 'bosses', 1, { rubies: 3 }),
  G('elite1', 'Gold Rush', 'Defeat a golden elite', 'elites', 1, { crystals: 100 }),
  G('chest1', 'Treasure Hunter', 'Open a treasure chest', 'chests', 1, { crystals: 60 }),
  G('ult10', 'Flash Point', 'Fire your ultimate 10 times', 'ults', 10, { crystals: 120 }),
  G('arms1', 'Armed with Light', 'Take an Arms Cache or a star shard', 'arms', 1, { crystals: 100 }),
  G('syn1', 'In Harmony', 'Trigger a weapon synergy', 'synergies', 1, { rubies: 3 }),
  // the journey
  G('stars9', 'Starlit', 'Earn 9 stars', 'stars', 9, { rubies: 5 }),
  G('earth', 'Earth Is Free', 'Win Atlantis Rising', 'mission', 1, { rubies: 10 }, { m: 'E3' }),
  G('perfect1', 'Flawless', 'Earn ★★★ on a stage', 'perfects', 1, { crystals: 150 }),
  G('stars18', 'Constellation', 'Earn 18 stars', 'stars', 18, { rubies: 10 }),
  G('perfect5', 'Polished', 'Earn ★★★ on 5 stages', 'perfects', 5, { rubies: 10 }),
  G('mars', 'Red Dawn', 'Win Valles Marineris on Mars', 'mission', 1, { rubies: 20 }, { m: 'M3' }),
  G('stars27', 'Galaxy', 'Earn 27 stars', 'stars', 27, { rubies: 15 }),
  // every world freed is a goal of its own, as Earth's and Mars's are
  G('moon', 'Silver Dawn', "Win The Overseer's Throne on the Moon", 'mission', 1, { rubies: 25 }, { m: 'L3' }),
  G('venus', 'The Towers Burn', 'Win The Golden Plains on Venus', 'mission', 1, { rubies: 30 }, { m: 'V3' }),
  G('maldek', 'Laid to Rest', 'Lay Maldek to rest', 'mission', 1, { rubies: 35 }, { m: 'B3' }),
  G('orion', 'The Gates Shut', "Win The Magister's Court on Orion", 'mission', 1, { rubies: 40 }, { m: 'O3' }),
  G('saturn', 'The Vote Won', 'Win the Council’s vote in the Ring-Court', 'mission', 1, { rubies: 45 }, { m: 'S3' }),
  G('nibiru', 'The Wanderer Falls', 'Break the Wanderer King on his throne', 'mission', 1, { rubies: 50 }, { m: 'N3' }),
  G('draco', 'The Signal Falls Silent', 'Break the Draco Sovereign on the Cold Throne', 'mission', 1, { rubies: 60 }, { m: 'D3' }),
  G('sirius', 'The Tide Returns', 'Break the Star-Drain on Sirius B', 'mission', 1, { rubies: 55 }, { m: 'T3' }),
  G('pleiades', 'The Light Is Real', 'Break the Counterfeit Lyra in the False Court', 'mission', 1, { rubies: 50 }, { m: 'P3' }),
  G('panic1', 'Fearless', 'Escape the Dark Side through its rift', 'mission', 1, { rubies: 15 }, { m: 'LP' }),
  G('panicE', 'Silent Steps', 'Climb out of the Tomb Under the Sand', 'mission', 1, { rubies: 10 }, { m: 'EP' }),
  G('panicM', 'Out of the Ring', 'Escape the Buried Hive', 'mission', 1, { rubies: 15 }, { m: 'MP' }),
  G('panicV', 'Through the Fog', 'Escape the Smothering Fog', 'mission', 1, { rubies: 20 }, { m: 'VP' }),
  G('panicB', 'Against the Pull', 'Escape the Grave of Maldek', 'mission', 1, { rubies: 20 }, { m: 'BP' }),
  G('panicO', 'Unseen', 'Escape the Cold Hold', 'mission', 1, { rubies: 25 }, { m: 'OP' }),
  G('panicS', 'Off the Ring', 'Escape the Silent Rings', 'mission', 1, { rubies: 25 }, { m: 'SP' }),
  G('panicN', 'Off the Trail', 'Escape the Starless Waste', 'mission', 1, { rubies: 30 }, { m: 'NP' }),
  G('panicP', 'Unmirrored', 'Escape the Hall of Mirrors', 'mission', 1, { rubies: 30 }, { m: 'PP' }),
  G('lyra', 'The Harp Sings Again', 'Break the String-Cutter under the Harp of Vega', 'mission', 1, { rubies: 65 }, { m: 'H3' }),
  G('arcturus', 'The Fever Breaks', 'Break the Fever Engine under the great dome of Arcturus', 'mission', 1, { rubies: 70 }, { m: 'A3' }),
  G('antares', 'The Arks Fly', 'Break the Flare Wyrm at the heart of Antares', 'mission', 1, { rubies: 75 }, { m: 'G3' }),
  G('starA1', 'On the Warm Updrafts', 'Win The Ascent, inside the Star of Arcturus', 'mission', 1, { rubies: 15 }, { m: 'AS1' }),
  G('starA2', 'The Healers Home', 'Win The Memory, inside the Star of Arcturus', 'mission', 1, { rubies: 17 }, { m: 'AS2' }),
  G('starA3', 'The Fever Refused', 'Win The Bargain inside the Star of Arcturus, on either road', 'mission', 1, { rubies: 23 }, { m: 'AS3' }),
  G('starG1', 'Through the Dying Fire', 'Win The Ascent, inside the Star of Antares', 'mission', 1, { rubies: 15 }, { m: 'GS1' }),
  G('starG2', 'The Arks Remembered', 'Win The Memory, inside the Star of Antares', 'mission', 1, { rubies: 17 }, { m: 'GS2' }),
  G('starG3', 'The Burning Refused', 'Win The Bargain inside the Star of Antares, on either road', 'mission', 1, { rubies: 23 }, { m: 'GS3' }),
  G('panicA', 'Out of the Fever', 'Escape the Quarantine Hall', 'mission', 1, { rubies: 30 }, { m: 'AP' }),
  G('panicG', 'Out of the Hold', 'Escape the Dark Hold', 'mission', 1, { rubies: 30 }, { m: 'GP' }),
  G('panicH', 'Out of the Silence', 'Escape the Silent Choir', 'mission', 1, { rubies: 30 }, { m: 'HP' }),
  G('starH1', 'On the Harp’s Breath', 'Win The Ascent, inside the Star of Lyra', 'mission', 1, { rubies: 15 }, { m: 'HS1' }),
  G('starH2', 'The Travellers Home', 'Win The Memory, inside the Star of Lyra', 'mission', 1, { rubies: 17 }, { m: 'HS2' }),
  G('starH3', 'The Silence Refused', 'Win The Bargain inside the Star of Lyra, on either road', 'mission', 1, { rubies: 23 }, { m: 'HS3' }),
  G('starD1', 'Through the Storm', 'Win The Ascent, inside the Star of Draco', 'mission', 1, { rubies: 15 }, { m: 'DS1' }),
  G('starD2', 'The Chains Broken', 'Win The Memory, inside the Star of Draco', 'mission', 1, { rubies: 17 }, { m: 'DS2' }),
  G('starD3', 'The Cold Refused', 'Win The Bargain inside the Star of Draco, on either road', 'mission', 1, { rubies: 23 }, { m: 'DS3' }),
  G('panicD', 'Out of the Well', 'Escape the Signal Well', 'mission', 1, { rubies: 30 }, { m: 'DP' }),
  G('panicT', 'Against the Tide', 'Escape the Singing Caves', 'mission', 1, { rubies: 30 }, { m: 'TP' }),
  // every world's hidden rescue and lair: a reason to hunt the maps for them (goals.js counts them)
  G('rescue1', 'Not Left Behind', 'Win a hidden rescue', 'rescues', 1, { rubies: 8 }),
  G('rescueAll3', 'Every Last One', 'Save every captive in a hidden rescue (★★★)', 'rescuePerfect', 1, { rubies: 12 }),
  G('rescue6', 'No One Left Behind', 'Win the hidden rescue on all six worlds', 'rescues', 6, { rubies: 35 }),
  G('lair1', 'Into the Lair', 'Win a hidden lair', 'lairs', 1, { rubies: 8 }),
  G('lair6', 'Slayer of Elders', 'Defeat the elder in the hidden lair of all six worlds', 'lairs', 6, { rubies: 35 }),
  G('rescue9', 'Every World Answered', 'Win the hidden rescue on all nine worlds', 'rescues', 9, { rubies: 45 }),
  G('lair9', 'Elder Bane', 'Defeat the elder in the hidden lair of all nine worlds', 'lairs', 9, { rubies: 45 }),
  G('watchAll', 'Beside the Watch', 'Link your games and win all three Watch missions', 'cleared', 3, { costume: 'rigel_watch', rubies: 40 }, { u: 'Watch mission', ms: ['WY', 'WP', 'WS'] }),
  G('solved9', 'Keeper of Every Sanctum', 'Solve the sanctum on all nine worlds', 'cleared', 9, { rubies: 30 }, { u: 'sanctum', sv: ['earth:seed', 'mars:pyramid', 'moon:mirror', 'venus:shrine', 'maldek:heart', 'orion:chart', 'saturn:harmony', 'nibiru:orrery', 'pleiades:loom'] }),
  // (a world's own hidden places, all of them: 'cleared' counts its stages won and sanctums solved)
  G('sisters', 'The Sisters’ Secrets', 'Free the Mirror Cells, break the First Counterfeit, escape the Hall of Mirrors and solve the Loom of Light', 'cleared', 4, { rubies: 30 }, { ms: ['PR', 'PL', 'PP'], sv: ['pleiades:loom'] }),
  G('stars36', 'Nebula', 'Earn 36 stars', 'stars', 36, { rubies: 20 }),
  G('stars54', 'Every Light', 'Earn 54 stars', 'stars', 54, { rubies: 30 }),
  G('found3', 'Under the Mist', 'Find 3 hidden places', 'found', 3, { rubies: 6 }),
  G('solved3', 'Sanctum Keeper', 'Solve 3 sanctums', 'solved', 3, { rubies: 8 }),
  G('hard1', 'Hardened', 'Win a stage on Hard', 'hard', 1, { crystals: 200 }),
  G('night1', 'Nightmare Walker', 'Win a stage on Nightmare', 'nightmare', 1, { rubies: 10 }),
  // new heroes join through goals (or rubies in the Store)
  G('heroSera', 'Tide Call', 'Defeat 5 bosses', 'bosses', 5, { hero: 'sera' }),
  G('heroKael', 'Sun Oath', 'Win 10 stages', 'wins', 10, { hero: 'kael' }),
  G('heroAurel', 'Every Star Walked', 'Win the Bargain inside seven of the stars, on either road', 'starsWalked', 7, { hero: 'aurel' }),
  G('heroes2', 'Companions', 'Have 2 heroes', 'heroes', 2, { crystals: 150 }),
  G('ysraM5', 'The Old Warmth Returns', 'Reach Mastery 5 with Ysra', 'mastery', 5, { costume: 'ysra_sun', rubies: 15 }, { h: 'ysra' }),
  G('heroWardrobe', 'A Look for Every Hero', 'Own Deep Current, Obsidian Sun, Venus at Dusk, Ember of Maldek, Phobos Red, The Far Side, Ring-Court Gold and Seventh Star', 'costumeSet', 8, { rubies: 40 }, { set: ['sera_abyss', 'kael_obsidian', 'vesper_dusk', 'tarn_ember', 'vael_phobos', 'selen_night', 'tethys_rings', 'merope_seventh'] }),
  G('ilenM5', 'The Harp Remembers', 'Reach Mastery 5 with Ilen', 'mastery', 5, { costume: 'ilen_dusk', rubies: 15 }, { h: 'ilen' }),
  G('aurelM5', 'The Source Within', 'Reach Mastery 5 with Sunel', 'mastery', 5, { costume: 'aurel_source', rubies: 15 }, { h: 'aurel' }),
  G('lyraSecrets', 'The Silence Undone', 'Free the First Harbour, break the Hall-Keeper, escape the Silent Choir and solve the Lost Chord', 'cleared', 4, { rubies: 30 }, { ms: ['HR', 'HL', 'HP'], sv: ['lyra:chord'] }),
  G('lyraStar', 'Vega Remembered', 'Win all three stages inside the Star of Lyra', 'cleared', 3, { rubies: 30 }, { u: 'star stage', ms: ['HS1', 'HS2', 'HS3'] }),
  G('singingStrings', 'Between the Strings', 'Win The Singing Strings, the trial under Lyra’s sky', 'mission', 1, { rubies: 20 }, { m: 'HSN' }),
  // (the first weapon of a world: won where the harp’s strings were anchored; a player who won there already has it at once)
  G('harpStrings', 'Mend the Strings', 'Win The Broken Strings, under the Elder Arches of Lyra', 'mission', 1, { weapon: 'harp' }, { m: 'H2' }),
  // (Sirius' weapon: won where the Tidebreaker stopped the tide; a player who won there already has it at once)
  G('tideWave', 'Break the Tidebreaker', 'Win The Drowned Docks, on the drained seabed of Sirius', 'mission', 1, { weapon: 'wave' }, { m: 'T2' }),
  // (the Pleiades' weapon: won where the mirrors that bent the light are broken; a player who won there already has it at once)
  G('prismBeam', 'Break the Mirrors', 'Win The Mirror Spires, in the Pleiades', 'mission', 1, { weapon: 'prism' }, { m: 'P2' }),
  // (Antares', Arcturus' and Draco's weapons: each won at the world's second stage, where its story turns; a player who
  // won there already has it at once)
  G('cometTail', 'Out of the Furnace', 'Win The Brood Furnace, in the cooling slag of Antares', 'mission', 1, { weapon: 'comet' }, { m: 'G2' }),
  G('feverBloom', 'Turn the Fever', 'Win The Fevered Wards, in the healing temple of Arcturus', 'mission', 1, { weapon: 'bloom' }, { m: 'A2' }),
  G('coldCrown', 'Silence the Spires', 'Win The Spire of Scales, in the city round Draco’s throne', 'mission', 1, { weapon: 'crown' }, { m: 'D2' }),
  // (Saturn's, Orion's and Nibiru's weapons: each won at the world's second stage, as above)
  G('saturnRings', 'Ground the Fleet', 'Win Titan, under the orange haze of Saturn’s great moon', 'mission', 1, { weapon: 'rings' }, { m: 'S2' }),
  G('starGate', 'Shut the Gates', 'Win The Three Gates, on the Syndicate’s trade road in Orion', 'mission', 1, { weapon: 'warpgate' }, { m: 'O2' }),
  G('roguePlanet', 'Close the Rift', 'Win The Rift Gate, at the black iron keystones of Nibiru', 'mission', 1, { weapon: 'rogue' }, { m: 'N2' }),
  // (the weapons of Mars, the Moon, Venus and Maldek: each won at the world's second stage, as above)
  G('dustDevil', 'Seal the Vents', 'Win Fire on Olympus, on the slopes of Mars’ great volcano', 'mission', 1, { weapon: 'devil' }, { m: 'M2' }),
  G('moonShadow', 'Cut the Relays', 'Win The Silent Relays, on the far side of the Moon', 'mission', 1, { weapon: 'lunar' }, { m: 'L2' }),
  G('starFlail', 'Light the Sentinels', 'Win The Sentinel Towers, in the cloud cities of Venus', 'mission', 1, { weapon: 'flail' }, { m: 'V2' }),
  G('shardBurst', 'Free the Echoes', 'Win The Echo Fields, where Maldek’s last army fell', 'mission', 1, { weapon: 'sburst' }, { m: 'B2' }),
  G('harpWardrobe', 'Harp and Source Wardrobe', 'Own Vega’s Light, The Travellers’ Night, First Dawn and Crown of the Eclipse', 'costumeSet', 4, { rubies: 25 }, { set: ['ilen_vega', 'ilen_night', 'aurel_dawn', 'aurel_eclipse'] }),
  // the Solstice's: met by a win of The Longest Night begun in the event's days (main.js claims 'event:SOL26'); once
  // the Solstice is over it is shown only to those who met it (eventShown)
  G('solstice26', 'The Sun Returns', 'Win The Longest Night during the Solstice, 19 to 23 December', 'claim', 1, { costume: 'aurel_midwinter', rubies: 30 }, { c: 'event:SOL26', event: 'solstice' }),
  G('torinM5', 'The Fire Never Out', 'Reach Mastery 5 with Torin', 'mastery', 5, { costume: 'torin_ember', rubies: 15 }, { h: 'torin' }),
  G('antaresSecrets', 'The Brood Undone', 'Free the Ash Shelters, break the Slag King, escape the Dark Hold and solve the Last Ember', 'cleared', 4, { rubies: 30 }, { ms: ['GR', 'GL', 'GP'], sv: ['antares:lastember'] }),
  G('antaresStar', 'The Giant Remembered', 'Win all three stages inside the Star of Antares', 'cleared', 3, { rubies: 30 }, { u: 'star stage', ms: ['GS1', 'GS2', 'GS3'] }),
  G('starsBreath', 'In the Star’s Breath', 'Win The Star’s Breath, the trial under Antares’s sky', 'mission', 1, { rubies: 20 }, { m: 'GSN' }),
  G('torinWardrobe', 'The Flame-Tender’s Wardrobe', 'Own Ash and Gold and The Ark Captain', 'costumeSet', 2, { rubies: 20 }, { set: ['torin_white', 'torin_ark'] }),
  G('neylaM5', 'The Light Kept', 'Reach Mastery 5 with Neyla', 'mastery', 5, { costume: 'neyla_first', rubies: 15 }, { h: 'neyla' }),
  G('arcturusSecrets', 'The Fever Gone', 'Free the Infirmary Cells, break the Fevered Abbot, escape the Quarantine Hall and solve the First Remedy', 'cleared', 4, { rubies: 30 }, { ms: ['AR', 'AL', 'AP'], sv: ['arcturus:remedy'] }),
  G('arcturusStar', 'Arcturus Remembered', 'Win all three stages inside the Star of Arcturus', 'cleared', 3, { rubies: 30 }, { u: 'star stage', ms: ['AS1', 'AS2', 'AS3'] }),
  G('healingPools', 'In the Healing Pools', 'Win The Healing Pools, the trial under Arcturus’s sky', 'mission', 1, { rubies: 20 }, { m: 'ASN' }),
  G('neylaWardrobe', 'The Healer’s Wardrobe', 'Own The Glass Temple and Healer of the Orange Sun', 'costumeSet', 2, { rubies: 20 }, { set: ['neyla_glass', 'neyla_ember'] }),
  G('nereusM5', 'Voice of the Tide', 'Reach Mastery 5 with Nereus', 'mastery', 5, { costume: 'nereus_storm', rubies: 15 }, { h: 'nereus' }),
  G('dracoSecrets', 'The Scales’ Secrets', 'Free the Hatcheries, break the Forge-Champion, escape the Signal Well and solve the Coil of Thuban', 'cleared', 4, { rubies: 30 }, { ms: ['DR', 'DL', 'DP'], sv: ['draco:coil'] }),
  G('dracoStar', 'Thuban Remembered', 'Win all three stages inside the Star of Draco', 'cleared', 3, { rubies: 30 }, { u: 'star stage', ms: ['DS1', 'DS2', 'DS3'] }),
  G('lastWarmth', 'Warmed by a Dying Sun', 'Win The Last Warmth, the trial under Draco’s dying sun', 'mission', 1, { rubies: 20 }, { m: 'DSN' }),
  G('warmWardrobe', 'Warm and Tidal Wardrobe', 'Own Emberheart, Nightscale, Abyssal Elder and Coral King', 'costumeSet', 4, { rubies: 25 }, { set: ['ysra_ember', 'ysra_night', 'nereus_abyss', 'nereus_coral'] }),
  G('meropeM5', 'The Hidden Light', 'Reach Mastery 5 with Merope', 'mastery', 5, { rubies: 15 }, { h: 'merope' }),
  G('wardrobe', 'Starlit Wardrobe', 'Own the costumes of the newer heroes: Blood Moon, Polar Aurora and The Unveiled Star', 'costumeSet', 3, { rubies: 25 }, { set: ['selen_bloodmoon', 'tethys_aurora', 'merope_unveiled'] }),
  // challenges
  G('vault5', 'Vault Raider', 'Run the Crystal Vault 5 times', 'vault', 5, { rubies: 6 }),
  G('rush1', 'Gauntlet', 'Win the Boss Rush', 'rushWins', 1, { crystals: 300 }),
  G('rush5', 'Titan Hunter', 'Win the Boss Rush 5 times', 'rushWins', 5, { costume: 'oru_prism', rubies: 15 }),
  G('chWin1', 'Called Out', 'Beat a friend’s challenge', 'chWins', 1, { rubies: 5 }),
  // the long haul
  G('kills2000', 'Purifier', 'Defeat 2,000 foes', 'kills', 2000, { rubies: 5 }),
  G('kills10000', 'Lightbringer', 'Defeat 10,000 foes', 'kills', 10000, { rubies: 15 }),
  G('kills50000', 'Dawn of Worlds', 'Defeat 50,000 foes', 'kills', 50000, { rubies: 40 }),
  G('combo400', 'Supernova', 'Make a 400-kill combo', 'maxCombo', 400, { costume: 'lyra_aurora', rubies: 10 }),
  G('combo600', 'Beyond the Light', 'Make a 600-kill combo', 'maxCombo', 600, { rubies: 20 }),
  G('lvl25', 'Radiant', 'Reach level 25 in one run', 'maxLevel', 25, { rubies: 5 }),
  G('god1', 'Light Incarnate', 'Reach God Mode: every skill at full power', 'godModes', 1, { rubies: 15 }),
  G('kills1run', 'One-Hero Army', 'Defeat 1,000 foes in one run', 'maxKills', 1000, { rubies: 8 }),
  G('boss10', 'Colossus Breaker', 'Defeat 10 bosses', 'bosses', 10, { rubies: 8 }),
  G('boss50', 'Doom of Giants', 'Defeat 50 bosses', 'bosses', 50, { rubies: 25 }),
  G('elite25', 'Gilded', 'Defeat 25 golden elites', 'elites', 25, { rubies: 8 }),
  G('evo5', 'Metamorph', 'Evolve 5 weapons', 'evolutions', 5, { rubies: 6 }),
  G('evo20', 'Ascendant Arsenal', 'Evolve 20 weapons', 'evolutions', 20, { rubies: 15 }),
  G('chest20', 'Hoarder', 'Open 20 treasure chests', 'chests', 20, { rubies: 6 }),
  G('dash1000', 'Blink', 'Dash 1,000 times', 'dashes', 1000, { rubies: 8 }),
  G('ult100', 'Sunstorm', 'Fire your ultimate 100 times', 'ults', 100, { rubies: 10 }),
  G('arms10', 'Arms Bearer', 'Take 10 Arms Caches or star shards', 'arms', 10, { rubies: 6 }),
  G('syn10', 'Symphony', 'Trigger 10 weapon synergies', 'synergies', 10, { rubies: 8 }),
  G('runs10', 'Regular', 'Play 10 runs', 'runs', 10, { crystals: 300 }),
  G('runs50', 'Devoted', 'Play 50 runs', 'runs', 50, { rubies: 10 }),
  G('runs200', 'Eternal Flame', 'Play 200 runs', 'runs', 200, { rubies: 30 }),
  G('wins25', 'Champion', 'Win 25 stages', 'wins', 25, { rubies: 12 }),
  G('hour', 'An Hour of Light', 'Fight for an hour in all', 'time', 3600, { rubies: 10 }),
  G('cry5k', 'Treasury', 'Earn 5,000 crystals', 'crystals', 5000, { rubies: 5 }),
  G('cry50k', 'Crystal Throne', 'Earn 50,000 crystals', 'crystals', 50000, { rubies: 25 }),
  // Ascension (ascMax: the highest level won on any stage; asc3: stages won at Ascension 3 or more)
  G('asc1', 'The Climb', 'Win an Ascension', 'ascMax', 1, { rubies: 3 }),
  G('asc5', 'Halfway Up', 'Win Ascension 5 on a stage', 'ascMax', 5, { rubies: 8 }),
  G('asc10', 'The Peak', 'Win Ascension 10 on a stage', 'ascMax', 10, { rubies: 20 }),
  G('asc3x10', 'Ascendant', 'Win Ascension 3 on 10 stages', 'asc3', 10, { crystals: 600 }),
  // inside the stars
  G('starE1', 'Up the Beam', 'Win The Ascent, inside the Star of Earth', 'mission', 1, { rubies: 6 }, { m: 'SE1' }),
  G('starE2', 'Memory Keeper', 'Win The Memory, inside the Star of Earth', 'mission', 1, { rubies: 8 }, { m: 'SE2' }),
  G('starE3', 'The Choice', 'Win The Bargain inside the Star of Earth, on either road', 'mission', 1, { rubies: 12 }, { m: 'SE3' }),
  G('starM1', 'Through the Dust', 'Win The Ascent, inside the Star of Mars', 'mission', 1, { rubies: 8 }, { m: 'SM1' }),
  G('starM2', 'Out of the Hive', 'Win The Memory, inside the Star of Mars', 'mission', 1, { rubies: 10 }, { m: 'SM2' }),
  G('starM3', 'The Hunger Broken', 'Win The Bargain inside the Star of Mars, on either road', 'mission', 1, { rubies: 15 }, { m: 'SM3' }),
  G('starL1', 'Moonwalk', 'Win The Ascent, inside the Star of the Moon', 'mission', 1, { rubies: 9 }, { m: 'SL1' }),
  G('starL2', 'The Voice Cut', 'Win The Memory, inside the Star of the Moon', 'mission', 1, { rubies: 11 }, { m: 'SL2' }),
  G('starL3', 'The Cold Broken', 'Win The Bargain inside the Star of the Moon, on either road', 'mission', 1, { rubies: 16 }, { m: 'SL3' }),
  G('starV1', 'Through the Haze', 'Win The Ascent, inside the Star of Venus', 'mission', 1, { rubies: 10 }, { m: 'SV1' }),
  G('starV2', 'The Chains Broken', 'Win The Memory, inside the Star of Venus', 'mission', 1, { rubies: 12 }, { m: 'SV2' }),
  G('starV3', 'The Greed Broken', 'Win The Bargain inside the Star of Venus, on either road', 'mission', 1, { rubies: 17 }, { m: 'SV3' }),
  G('starB1', 'Over the Break', 'Win The Ascent, inside the Star of Maldek', 'mission', 1, { rubies: 11 }, { m: 'SB1' }),
  G('starB2', 'The Ground Held', 'Win The Memory, inside the Star of Maldek', 'mission', 1, { rubies: 13 }, { m: 'SB2' }),
  G('starB3', 'The Grief Broken', 'Win The Bargain inside the Star of Maldek, on either road', 'mission', 1, { rubies: 18 }, { m: 'SB3' }),
  G('starO1', 'Off the Trade Road', 'Win The Ascent, inside the Star of Orion', 'mission', 1, { rubies: 12 }, { m: 'SO1' }),
  G('starO2', 'Not for Sale', 'Win The Memory, inside the Star of Orion', 'mission', 1, { rubies: 14 }, { m: 'SO2' }),
  G('starO3', 'The Price Broken', 'Win The Bargain inside the Star of Orion, on either road', 'mission', 1, { rubies: 20 }, { m: 'SO3' }),
  G('starS1', 'Through the Hexagon', 'Win The Ascent, inside the Star of Saturn', 'mission', 1, { rubies: 12 }, { m: 'SS1' }),
  G('starS2', 'The Envoys Unbound', 'Win The Memory, inside the Star of Saturn', 'mission', 1, { rubies: 14 }, { m: 'SS2' }),
  G('starS3', 'Peace Kept', 'Win The Bargain inside the Star of Saturn, on either road', 'mission', 1, { rubies: 20 }, { m: 'SS3' }),
  G('starN1', 'Up the Red Beam', 'Win The Ascent, inside the Star of Nibiru', 'mission', 1, { rubies: 13 }, { m: 'SN1' }),
  G('starN2', 'The Lost Remembered', 'Win The Memory, inside the Star of Nibiru', 'mission', 1, { rubies: 15 }, { m: 'SN2' }),
  G('starN3', 'The Wandering Broken', 'Win The Bargain inside the Star of Nibiru, on either road', 'mission', 1, { rubies: 21 }, { m: 'SN3' }),
  G('starP1', 'Up the Torn Beam', 'Win The Ascent, inside the Star of the Pleiades', 'mission', 1, { rubies: 14 }, { m: 'SP1' }),
  G('starP2', 'The Mirrors Emptied', 'Win The Memory, inside the Star of the Pleiades', 'mission', 1, { rubies: 16 }, { m: 'SP2' }),
  G('starP3', 'The Copy Broken', 'Win The Bargain inside the Star of the Pleiades, on either road', 'mission', 1, { rubies: 22 }, { m: 'SP3' }),
  G('starT1', 'Up the Spray', 'Win The Ascent, inside the Star of Sirius', 'mission', 1, { rubies: 15 }, { m: 'ST1' }),
  G('starT2', 'The Pens Opened', 'Win The Memory, inside the Star of Sirius', 'mission', 1, { rubies: 17 }, { m: 'ST2' }),
  G('starT3', 'The Stillness Broken', 'Win The Bargain inside the Star of Sirius, on either road', 'mission', 1, { rubies: 23 }, { m: 'ST3' }),
  // the end of the road: the Heart of Sol, and every ending it has
  G('heartSol', 'The End of the Road', 'Break the Shroud of Sol and see where your roads lead', 'mission', 1, { rubies: 40 }, { m: 'SOL' }),
  G('allEndings', 'Every Road Walked', 'See all three endings at the Heart of Sol: walk the stars’ Bargains again on other roads', 'endings', 3, { rubies: 60 }),
];

// The endings at the Heart of Sol: the roads chosen at the eight stars decide which (save.align, the
// latest road at each star). Two or more stars more on one road than the other tip it; anything
// closer, or no star walked at all, keeps the balance. Read when the Heart falls, so walking a
// star's Bargain again on the other road can change it.
export const ENDINGS = {
  light: { name: 'The Rekindling', short: 'Sol burns white, and the dome opens to the Source', c: '#fff2c8' },
  shadow: { name: 'The Black Throne', short: 'The black sun bows, and its throne is yours', c: '#ff2a48' },
  balance: { name: 'The Eclipse Kept', short: 'Light and shadow held in balance: the dome keeps its free will', c: '#b48cff' },
};
export function endingOf(align) {
  let L = 0, D = 0;
  for (const w of Object.keys(STAR)) {
    const a = align && align[w] && align[w].a;
    if (a === 'light') L++;
    else if (a === 'shadow') D++;
  }
  return { kind: L - D >= 2 ? 'light' : D - L >= 2 ? 'shadow' : 'balance', L, D };
}

// Level 6 is the evolved form: reach level 5 and own the paired passive.
// The weapons' stat bars (the level-up cards and the Weapon Lab): each level's damage a second and hits
// a second, measured by tools/weapon-bars.js (each weapon alone on Lyra dodging inside a swarm; a level
// never shows below the one before it). Measure again when a weapon's numbers change.
export const WEAPON_BARS = {
  bolt: [[34,2.5],[42,2.5],[81,5],[116,6],[275,12.9],[519,16.9]],
  halo: [[5,0.7],[13,1.8],[27,2.3],[42,3.5],[91,6.7],[173,8.2]],
  pulse: [[27,1.5],[50,2.8],[93,3.4],[153,5.2],[230,5.8],[449,7.4]],
  arc: [[36,2.3],[56,3.8],[89,4],[125,5.8],[427,17],[713,22.6]],
  spire: [[11,1.1],[16,1.7],[42,4],[55,4.5],[135,8.6],[363,17.1]],
  spear: [[82,2.7],[110,2.9],[144,3.5],[144,3.5],[145,3.5],[374,6.2]],
  chakram: [[81,5.8],[81,5.8],[124,6.7],[124,6.7],[178,8.4],[398,12.8]],
  meteor: [[93,2.6],[129,3.8],[184,4.5],[257,5.9],[277,5.9],[757,12.9]],
  frost: [[19,4.5],[38,8.4],[56,8.7],[101,13.4],[157,15.7],[372,17.3]],
  mine: [[159,5.9],[159,5.9],[185,6.4],[238,7.6],[312,7.6],[583,9.6]],
  wisp: [[11,0.7],[22,1.6],[34,1.6],[54,2.5],[91,4],[204,9.3]],
  gravity: [[99,15.9],[115,15.9],[181,18.3],[211,21.8],[342,35.2],[490,47.3]],
  harp: [[69,8.1],[148,17.1],[178,15.2],[260,22.5],[334,25.4],[686,40.6]],
  wave: [[65,5],[78,5.4],[126,5.8],[160,7.4],[200,10],[405,12.2]],
  prism: [[71,7.4],[106,9.9],[179,11.6],[203,12.2],[276,16.4],[503,23.9]],
  comet: [[103,27.6],[122,28],[163,25.3],[197,27.1],[270,28.1],[545,26.8]],
  bloom: [[58,26.6],[72,26.7],[113,26.2],[126,25.5],[231,23.9],[390,24.7]],
  crown: [[160,8.5],[207,10.6],[271,9.7],[277,9.9],[306,10.8],[463,12.7]],
  rings: [[92,14.5],[122,18.6],[163,17.2],[229,24.3],[265,25.1],[440,23.3]],
  warpgate: [[124,3.9],[169,5.3],[217,4.8],[336,7.5],[393,8.9],[460,9.8]],
  rogue: [[29,0.9],[43,1.2],[65,1.2],[125,2.9],[163,3.9],[315,5.3]],
  devil: [[169,18.3],[181,19.6],[226,16.9],[320,24.1],[352,24.6],[493,30.6]],
  lunar: [[123,16.4],[139,18.9],[203,17.1],[264,22.3],[305,23.9],[370,19.8]],
  sburst: [[76,4.1],[84,5.1],[123,4.5],[231,8.7],[256,10.7],[366,14.4]],
  flail: [[114,6.3],[133,6.7],[163,6.3],[273,10.9],[328,10.4],[477,13.1]],
};
// how far each weapon reaches (units): its own range, as the battle code aims it
export function weaponReach(id, lv) {
  const W = WEAPONS[id];
  if (!W || !lv) return 0;
  const s = W.stats(lv);
  return { bolt: 17, halo: (s.r || 2) + 0.5, pulse: s.r, arc: 12, spire: 11, spear: s.len, chakram: s.range, meteor: 15, frost: s.r, mine: s.r, wisp: 20, gravity: 13, harp: 8 + s.len * 0.2, wave: s.range, prism: s.range, comet: s.w + 2 * s.life, bloom: s.range, crown: s.range, rings: s.r * (s.n > 1 ? 1.45 : 1) + s.w / 2, warpgate: 9, rogue: s.a * 1.6, devil: 7 + s.r, lunar: 5 + s.r, sburst: 10, flail: s.len + s.hr }[id] || 8;
}
// the three bars for a weapon going from level `now` to `next` (0 to 1 each): damage and rate as a
// share of the best of all weapons at the next level, reach as a share of 20 units
export function weaponBars(id, now, next) {
  const T = WEAPON_BARS[id];
  if (!T) return null;
  const top = (col) => Math.max(...Object.values(WEAPON_BARS).map((r) => (r[next - 1] || r[r.length - 1])[col]));
  const v = (lv, col) => (lv ? (T[lv - 1] || T[T.length - 1])[col] : 0);
  const dTop = top(0), rTop = top(1);
  return {
    dmg: [v(now, 0) / dTop, v(next, 0) / dTop], rate: [v(now, 1) / rTop, v(next, 1) / rTop],
    reach: [Math.min(1, weaponReach(id, now) / 20), Math.min(1, weaponReach(id, next) / 20)], dps: v(next, 0),
  };
}

export const WEAPONS = {
  bolt: {
    name: 'Light Bolt', icon: '✦', color: '#6fe7ff', max: 5,
    desc: ['Fires light at the nearest foe.', '+33% bolt damage.', '+1 bolt per volley.', 'Fire 25% faster.', '+1 bolt and bolts pierce.'],
    evo: { with: 'focus', name: 'Star Lance', icon: '✶', desc: 'Four huge lances of starlight that pierce through crowds.' },
    stats: (l) => (l >= 6
      ? { dmg: 34, cd: 0.3, n: 4, pierce: 3, speed: 27, big: true }
      : { dmg: [12, 16, 16, 19, 22][l - 1], cd: [0.5, 0.5, 0.5, 0.4, 0.38][l - 1], n: [1, 1, 2, 2, 3][l - 1], pierce: l >= 5 ? 1 : 0, speed: 21 }),
  },
  halo: {
    name: 'Halo Orbs', icon: '◎', color: '#ffd27a', max: 5,
    desc: ['Two orbs of light circle you.', '+1 orb.', '+50% damage, wider orbit.', '+1 orb.', '+1 orb, faster spin.'],
    evo: { with: 'vital', name: 'Sun Wheel', icon: '☀', desc: 'Six burning suns orbit you and heal you as they strike.' },
    stats: (l) => (l >= 6
      ? { n: 6, dmg: 21, r: 3.3, spd: 3.9, heal: true, big: true }
      : { n: [2, 3, 3, 4, 5][l - 1], dmg: [7, 7, 11, 11, 13][l - 1], r: [2.0, 2.1, 2.6, 2.7, 2.9][l - 1], spd: [2.6, 2.6, 2.8, 2.9, 3.6][l - 1] }),
  },
  pulse: {
    name: 'Solar Pulse', icon: '✺', color: '#ffb86b', max: 5,
    desc: ['A wave of sunlight bursts out every few seconds.', '+25% radius.', '+60% damage.', 'Pulse 30% more often.', 'Huge, stronger pulse.'],
    evo: { with: 'might', name: 'Solar Nova', icon: '✹', desc: 'A blinding nova that clears half the screen.' },
    stats: (l) => (l >= 6
      ? { r: 8.5, dmg: 62, cd: 1.8 }
      : { r: [3.6, 4.5, 4.5, 4.8, 6.0][l - 1], dmg: [18, 18, 29, 30, 40][l - 1], cd: [3.4, 3.4, 3.2, 2.4, 2.2][l - 1] }),
  },
  arc: {
    name: 'Ion Arc', icon: 'ϟ', color: '#a8b4ff', max: 5,
    desc: ['Lightning jumps between 3 foes.', '+2 jumps.', '+50% damage.', 'Strike 35% more often.', '+3 jumps, double strike.'],
    evo: { with: 'swift', name: 'Storm Crown', icon: '⚡', desc: 'Chain lightning that never stops jumping.' },
    stats: (l) => (l >= 6
      ? { chain: 12, dmg: 32, cd: 0.6, strikes: 2 }
      : { chain: [3, 5, 5, 5, 8][l - 1], dmg: [14, 14, 21, 22, 26][l - 1], cd: [1.7, 1.7, 1.6, 1.1, 1.0][l - 1], strikes: l >= 5 ? 2 : 1 }),
  },
  spire: {
    name: 'Crystal Spire', icon: '▲', color: '#b48cff', max: 5,
    desc: ['Raises a crystal spire that shoots light.', 'Spires last longer.', '+1 spire at once.', 'Spires fire faster.', '+1 spire, stronger shots.'],
    evo: { with: 'magnet', name: 'Crystal Citadel', icon: '♜', desc: 'Four towering spires that fire like machine guns.' },
    stats: (l) => (l >= 6
      ? { max: 4, life: 14, cd: 3, rate: 0.2, dmg: 20 }
      : { max: [1, 1, 2, 2, 3][l - 1], life: [7, 10, 10, 11, 12][l - 1], cd: [6, 6, 5, 4.5, 4][l - 1], rate: [0.6, 0.6, 0.55, 0.38, 0.34][l - 1], dmg: [9, 9, 10, 11, 15][l - 1] }),
  },
  spear: {
    name: 'Sun Spear', icon: '╱', color: '#fff0a0', max: 5,
    desc: ['A beam of sunlight pierces everything in a line.', '+30% damage.', 'Wider beam.', 'Fires more often.', 'A second beam fires behind you.'],
    evo: { with: 'amplify', name: 'Dawn Lance', icon: '✛', desc: 'Four blazing lances sweep around you.' },
    stats: (l) => (l >= 6
      ? { cd: 1.0, dmg: 95, width: 1.8, len: 22, n: 4, sweep: true }
      : { cd: [2.3, 2.3, 2.1, 1.6, 1.5][l - 1], dmg: [30, 39, 42, 46, 55][l - 1], width: [0.7, 0.7, 1.0, 1.0, 1.1][l - 1], len: 15, n: l >= 5 ? 2 : 1 }),
  },
  chakram: {
    name: 'Star Chakram', icon: '❂', color: '#9fe9ff', max: 5,
    desc: ['A spinning disc flies out and returns.', '+1 disc.', '+40% damage.', 'Faster and further.', '+1 disc.'],
    evo: { with: 'echo', name: 'Galaxy Wheel', icon: '✺', desc: 'Six great discs carve the battlefield.' },
    stats: (l) => (l >= 6
      ? { n: 6, dmg: 34, range: 11, cd: 1.3, size: 1.8 }
      : { n: [1, 2, 2, 2, 3][l - 1], dmg: [13, 13, 18, 19, 22][l - 1], range: [7, 7, 7, 9, 9][l - 1], cd: [1.8, 1.8, 1.7, 1.5, 1.4][l - 1], size: 1 }),
  },
  meteor: {
    name: 'Meteor Call', icon: '☄', color: '#ffb070', max: 5,
    desc: ['Calls falling stars onto your foes.', '+1 meteor.', 'Bigger impacts.', '+1 meteor, more damage.', 'Calls them faster.'],
    evo: { with: 'aegis', name: 'Starfall', icon: '✶', desc: 'The sky itself rains down on the swarm.' },
    stats: (l) => (l >= 6
      ? { cd: 1.2, n: 6, dmg: 85, r: 3.4 }
      : { cd: [3.4, 3.4, 3.2, 3.0, 2.3][l - 1], n: [1, 2, 2, 3, 3][l - 1], dmg: [34, 36, 40, 52, 56][l - 1], r: [2.0, 2.0, 2.6, 2.7, 2.8][l - 1] }),
  },
  frost: {
    name: 'Frost Field', icon: '❄', color: '#bfefff', max: 5,
    desc: ['A freezing aura slows and wounds foes near you.', 'Wider aura.', 'Colder: slows more, hurts more.', 'Wider aura.', 'Deep freeze: foes take extra damage.'],
    evo: { with: 'wisdom', name: 'Absolute Zero', icon: '✱', desc: 'Everything near you nearly stops, then shatters.' },
    stats: (l) => (l >= 6
      ? { r: 5.6, dmg: 16, slow: 0.7, vuln: 0.35 }
      : { r: [2.6, 3.1, 3.1, 3.7, 3.9][l - 1], dmg: [4, 4, 6, 7, 8][l - 1], slow: [0.3, 0.3, 0.45, 0.45, 0.5][l - 1], vuln: l >= 5 ? 0.2 : 0 }),
  },
  // for kiting: lay a trail and lead the swarm over it
  mine: {
    name: 'Light Mines', icon: '✳', color: '#ffe36b', max: 5,
    desc: ['Drops a mine of light where you run (and where you dash); a foe that touches it sets it off.', '+1 mine at once.', 'Bigger blasts.', 'Mines come faster, +1 mine.', '+60% damage, +1 mine.'],
    evo: { with: 'swift', name: 'Starfield Trail', icon: '✴', desc: 'Every few steps a star falls behind you and bursts.' },
    stats: (l) => (l >= 6
      ? { max: 10, cd: 0.35, r: 3.2, dmg: 70, arm: 0.2 }
      : { max: [2, 3, 3, 4, 5][l - 1], cd: [1.4, 1.4, 1.3, 1.0, 0.9][l - 1], r: [2.2, 2.2, 2.7, 2.7, 2.9][l - 1], dmg: [26, 26, 30, 32, 50][l - 1], arm: 0.45 }),
  },
  // for picking off what is far away: fliers, spitters, runners
  wisp: {
    name: 'Seeker Wisps', icon: '❖', color: '#b8ffcf', max: 5,
    desc: ['Wisps of light hunt down foes, even far ones.', '+1 wisp.', '+40% damage.', '+1 wisp, faster.', '+2 wisps.'],
    evo: { with: 'magnet', name: 'Soul Swarm', icon: '❋', desc: 'A swarm of wisps that never stops hunting.' },
    stats: (l) => (l >= 6
      ? { n: 7, dmg: 22, cd: 0.9, speed: 15, turn: 7 }
      : { n: [1, 2, 2, 3, 5][l - 1], dmg: [14, 14, 20, 21, 22][l - 1], cd: [1.6, 1.6, 1.5, 1.3, 1.3][l - 1], speed: [11, 11, 11, 13, 13][l - 1], turn: 5 }),
  },
  // for combos: pull the crowd together, then hit it with everything
  gravity: {
    name: 'Gravity Well', icon: '⊚', color: '#c59bff', max: 5,
    desc: ['Opens a well over the thickest crowd that drags foes together, then bursts.', 'Stronger pull, wider well.', '+50% burst damage.', 'Opens more often.', 'Two wells at once.'],
    evo: { with: 'amplify', name: 'Event Horizon', icon: '◉', desc: 'A black star that swallows whole crowds.' },
    stats: (l) => (l >= 6
      ? { n: 2, r: 5.6, pull: 9, dmg: 110, tick: 8, cd: 3.4, life: 2.2 }
      : { n: l >= 5 ? 2 : 1, r: [3.4, 4.0, 4.0, 4.2, 4.4][l - 1], pull: [4, 5.5, 5.5, 6, 6.5][l - 1], dmg: [40, 44, 66, 70, 74][l - 1], tick: [2, 2, 3, 3, 4][l - 1], cd: [6, 6, 5.6, 4.4, 4.2][l - 1], life: 1.6 }),
  },
  // for holding a line (Lyra): strings laid across the way the crowd comes, fixed where they fall; a foe that crosses
  // one is cut and thrown back a step, so the hero can lead the swarm through them. Several fall side by side, as a harp.
  harp: {
    name: 'Harp Strings', icon: '♪', color: '#e4c8ff', max: 5,
    desc: ['Strings of light fall across the swarm’s way; every foe that crosses one is cut.', '+1 string.', '+40% damage, longer strings.', '+1 string.', 'Strung more often, and each string sings as it fades.'],
    evo: { with: 'sustain', name: 'Harp of Vega', icon: '♫', desc: 'Seven long strings of Vega’s harp hold the line and sing as they fade.' },
    stats: (l) => (l >= 6
      ? { n: 7, dmg: 16, len: 10, life: 4.5, cd: 2.0, sing: 30 }
      : { n: [1, 2, 2, 3, 3][l - 1], dmg: [8, 8, 11, 11, 12][l - 1], len: [6, 6, 7.5, 7.5, 8][l - 1], life: [3, 3, 3.2, 3.2, 3.6][l - 1], cd: [2.8, 2.8, 2.7, 2.7, 2.0][l - 1], sing: l >= 5 ? 18 : 0 }),
  },
  // for clearing room (Sirius): a wave of the sea rolls out from the hero at the thickest crowd near; it strikes each foe
  // it meets once and carries it out on its crest, so the swarm is swept back and the hero has space again
  wave: {
    name: 'Tide Wave', icon: '∿', color: '#4aa8ff', max: 5,
    desc: ['A wave of the sea rolls out at the swarm, striking every foe it meets and sweeping it back.', 'A wider, stronger wave.', '+50% damage, and it rolls farther.', '+1 wave, at another crowd.', 'Rolls more often, and crashes where it ends.'],
    evo: { with: 'aegis', name: 'Tide of Sirius', icon: '◎', desc: 'The sea rises all round you and rolls out on every side, crashing where it ends.' },
    stats: (l) => (l >= 6
      ? { arc: 360, dmg: 30, range: 10, cd: 1.9, brk: 46 } // (one ring: no count of waves, so its card shows no 2 → 1)
      : { n: [1, 1, 1, 2, 2][l - 1], arc: [70, 100, 100, 100, 100][l - 1], dmg: [12, 14, 21, 22, 22][l - 1], range: [7, 7, 8.5, 8.5, 9][l - 1], cd: [2.4, 2.4, 2.3, 2.1, 1.8][l - 1], brk: l >= 5 ? 16 : 0 }),
  },
  // the light the False Light could not bend (Pleiades): a prism hovers over the hero and sweeps a fan of rays, each its
  // own colour of the spectrum, across the thickest crowd near; each ray cuts each foe it crosses once a sweep
  prism: {
    name: 'Prism Beam', icon: '◬', color: '#c9a8ff', max: 5,
    desc: ['A prism of light hovers over you and sweeps a fan of coloured rays across the swarm, cutting every foe they cross.', '+1 ray.', '+50% damage.', 'A wider sweep, and the rays reach farther.', '+1 ray, and it sweeps more often.'],
    evo: { with: 'focus', name: 'Seven Sisters', icon: '❈', desc: 'The seven rays of the Pleiades turn all round you, cutting through the swarm on every side.' },
    stats: (l) => (l >= 6
      ? { n: 7, dmg: 22, sweep: 103, range: 9.5, cd: 1.7, dur: 0.9 }
      : { n: [2, 3, 3, 3, 4][l - 1], dmg: [9, 10, 15, 16, 17][l - 1], sweep: [60, 60, 70, 90, 100][l - 1], range: [7, 7, 7.5, 8.5, 8.5][l - 1], cd: [2.2, 2.2, 2.1, 2.0, 1.8][l - 1], dur: [0.55, 0.55, 0.6, 0.7, 0.75][l - 1] }),
  },
  // the fire of the Dying Giant (Antares): a comet's tail streams behind the hero as they run and burns on the ground a
  // moment; a foe that touches it catches fire and burns (dps a second) for burn seconds
  comet: {
    name: 'Comet Tail', icon: '➵', color: '#ff8a4a', max: 5,
    desc: ['A comet\'s tail streams behind you as you run and burns on the ground a moment. Foes that cross it catch fire.', 'The tail burns longer.', '+50% burn damage.', 'A wider tail, and foes burn longer.', 'A hotter, longer tail.'],
    evo: { with: 'sustain', name: 'Red Giant', icon: '✵', desc: 'The tail of a dying star: it burns longer, and flares burst all along it, setting every foe near on fire.' },
    stats: (l) => (l >= 6
      ? { dps: 40, life: 3.2, w: 1.35, burn: 3, flare: 0.9, fdmg: 55 }
      : { dps: [9, 10, 15, 17, 23][l - 1], life: [1.6, 2.0, 2.0, 2.0, 2.6][l - 1], w: [0.9, 0.9, 0.9, 1.1, 1.2][l - 1], burn: [2, 2, 2, 2.6, 2.6][l - 1] }),
  },
  // the fever of the Fevered Light (Arcturus): flowers of fever bloom under the swarm; a foe they touch burns with fever
  // (dps a second) until it falls, and then the fever jumps to the spread foes beside it (jumps: how many times over; a
  // boss is fevered dur seconds at a time)
  bloom: {
    name: 'Fever Bloom', icon: '❀', color: '#ffae5a', max: 5,
    desc: ['Flowers of fever bloom under the swarm. A foe they touch burns with fever until it falls, and then the fever jumps to the foes beside it.', '+1 flower.', '+50% fever damage.', 'Wider flowers, and the fever jumps once more.', '+1 flower, a hotter fever, and they bloom more often.'],
    evo: { with: 'echo', name: 'Fever Dream', icon: '❁', desc: 'The fever runs wild: it jumps from foe to foe without end, and a new flower blooms wherever a fevered foe falls.' },
    stats: (l) => (l >= 6
      ? { n: 5, dps: 30, r: 2.4, dur: 3, cd: 1.6, jumps: 9, spread: 3, range: 10, seed: true }
      : { n: [1, 2, 2, 2, 3][l - 1], dps: [4, 5, 8, 9, 18][l - 1], r: [1.6, 1.6, 1.6, 2.0, 2.0][l - 1], dur: 3, cd: [2.8, 2.8, 2.6, 2.5, 2.2][l - 1], jumps: [1, 1, 1, 2, 2][l - 1], spread: [1, 1, 2, 2, 2][l - 1], range: 8 }),
  },
  // the ice of the Cold Throne (Draco): a crown of ice shards turns over the hero's head; each shard grown back flies at a
  // foe (the boss first, then the strongest, then the nearest), strikes it and holds it frozen still (freeze seconds),
  // and its splinters hurt the foes beside it; a shard grows back in regrow seconds
  crown: {
    name: 'Cold Crown', icon: '♔', color: '#9fe8ff', max: 5,
    desc: ['A crown of ice shards turns over your head. Each shard flies at a foe, the strongest first, and freezes it where it stands.', '+1 shard.', '+50% damage.', 'The shards grow back faster, and freeze longer.', '+1 shard, and they reach farther.'],
    evo: { with: 'might', name: 'The Cold Throne', icon: '❅', desc: 'Six great shards crown you, and each one shatters as it strikes, freezing every foe around it.' },
    stats: (l) => (l >= 6
      ? { n: 6, dmg: 50, freeze: 1.4, regrow: 1.1, range: 11, shatter: true }
      : { n: [2, 3, 3, 3, 4][l - 1], dmg: [28, 28, 42, 42, 42][l - 1], freeze: [0.8, 0.8, 0.8, 1.1, 1.1][l - 1], regrow: [1.6, 1.6, 1.5, 1.3, 1.3][l - 1], range: [9, 9, 9, 9, 10.5][l - 1] }),
  },
  // the rings of Saturn: a wide band of ice and rock (r out, w wide) turns round the hero at spd; every foe in the band
  // is ground down (dmg each SR_TICK s, nudged outward), save where the ring's gap (gap radians) passes; n rings (the
  // second turns outside the first, the other way). Shepherd Moons (with Vital Light): two moons ride the outer ring and
  // strike hard (mdmg), and a foe the rings grind down mends the hero a little (at most SR_HEAL a second)
  rings: {
    name: 'Saturn’s Rings', icon: '♄', color: '#e8d9b0', max: 5,
    desc: ['A wide ring of ice and rock turns around you. Every foe caught in it is ground down; only the gap in the ring lets them through.', 'A wider ring.', '+50% damage.', 'A second ring turns outside the first.', 'Heavier, faster rings, and the gap narrows.'],
    evo: { with: 'vital', name: 'Shepherd Moons', icon: '⦿', desc: 'Two moons ride the rings and strike hard, and every foe the rings grind down mends you a little.' },
    stats: (l) => (l >= 6
      ? { n: 2, dmg: 15, r: 3.9, w: 1.5, gap: 0.6, spd: 1.3, moons: 2, mdmg: 40 }
      : { n: [1, 1, 1, 2, 2][l - 1], dmg: [6, 6, 9, 9, 10][l - 1], r: [3.4, 3.5, 3.5, 3.5, 3.6][l - 1], w: [0.8, 1.25, 1.25, 1.25, 1.35][l - 1], gap: [1.2, 1.2, 1.2, 1.2, 0.75][l - 1], spd: [0.8, 0.8, 0.8, 0.8, 1.2][l - 1] }),
  },
  // the star-gates of Orion: every cd s, n gates (r wide, open life s) open under the thickest crowd near the hero, each
  // tied to an exit in another crowd (behind the boss when one is near); a foe that steps in (at most cap a gate) is
  // thrown out of the exit, taking dmg, and its landing hurts every foe around it. Belt of Orion (with Wisdom): three
  // gates in a line, their exits opening on the strongest foe near
  warpgate: {
    name: 'Star-Gate', icon: '⌾', color: '#8fa2ff', max: 5,
    desc: ['A star-gate opens under the crowd. Foes that step in are thrown out of a second gate in another crowd, hurting every foe where they land.', 'Wider gates that take more foes.', '+50% damage.', 'Two gates open at once.', 'The gates open sooner and stay open longer.'],
    evo: { with: 'wisdom', name: 'Belt of Orion', icon: '⛬', desc: 'Three gates open in a line, and they throw the swarm out on top of the strongest foe near you.' },
    stats: (l) => (l >= 6
      ? { n: 3, dmg: 70, r: 2.1, cap: 8, cd: 2.6, life: 3.0, belt: true }
      : { n: [1, 1, 1, 2, 2][l - 1], dmg: [40, 40, 60, 60, 60][l - 1], r: [1.5, 1.8, 1.8, 1.8, 1.9][l - 1], cap: [6, 8, 8, 8, 8][l - 1], cd: [3.4, 3.4, 3.4, 3.4, 2.8][l - 1], life: [2.2, 2.2, 2.2, 2.2, 2.8][l - 1] }),
  },
  // the rogue planet (Nibiru): a heavy planet (pr wide) swings round the hero on a long ellipse (a its half-length, the
  // hero at the near end's focus), whipping close and fast, then out slow into the swarm, once each per s; the far end
  // turns toward the thickest crowd; a foe it meets is crushed (dmg) and hurled; n planets, half an orbit apart. The
  // Destroyer (with Mass): bigger, burning planets that slam the ground at the far end of every swing (slam)
  rogue: {
    name: 'Rogue Planet', icon: '◑', color: '#c98a6a', max: 5,
    desc: ['A rogue planet swings round you on a long, slow orbit, out toward the thickest crowd, crushing and hurling every foe it meets.', 'A bigger planet.', '+50% damage.', 'A second planet follows, half an orbit behind.', 'A longer, faster orbit.'],
    evo: { with: 'mass', name: 'The Destroyer', icon: '✪', desc: 'Bigger, burning planets that slam the ground at the far end of every swing.' },
    stats: (l) => (l >= 6
      ? { n: 2, dmg: 80, pr: 1.5, a: 7.4, per: 2.7, slam: 60 }
      : { n: [1, 1, 1, 2, 2][l - 1], dmg: [34, 34, 51, 51, 51][l - 1], pr: [0.8, 1.1, 1.1, 1.1, 1.1][l - 1], a: [6, 6, 6, 6, 7.2][l - 1], per: [3.4, 3.4, 3.4, 3.4, 2.8][l - 1] }),
  },
  // the dust devil (Mars): a whirlwind (r wide) rises in the thickest crowd near the hero and wanders through it at spd,
  // stinging every foe in it (dmg, a few times a second); it catches up to cap foes and whirls them round, then flings
  // them out (hurt again); it lasts life s, and the next rises at once; n devils. The Great Dust Storm (with Swift Wind):
  // three red whirlwinds, and every foe they fling hurts the foes where it lands (storm)
  devil: {
    name: 'Dust Devil', icon: '⟲', color: '#d98a5a', max: 5,
    desc: ['A dust devil rises in the thickest crowd near you and wanders through it, whirling the foes it catches round and round, then flinging them out.', 'A wider devil that holds more foes.', '+50% damage.', 'A second devil rises.', 'Faster, wider devils that last longer.'],
    evo: { with: 'swift', name: 'Great Dust Storm', icon: '≋', desc: 'Three red whirlwinds, and every foe they fling hurts the foes where it lands.' },
    stats: (l) => (l >= 6
      ? { n: 3, dmg: 15, r: 2.3, cap: 9, life: 7, spd: 4.4, storm: true }
      : { n: [1, 1, 1, 2, 2][l - 1], dmg: [8, 8, 12, 12, 13][l - 1], r: [1.7, 2, 2, 2, 2.2][l - 1], cap: [5, 7, 7, 7, 7][l - 1], life: [5, 5, 5, 5, 7][l - 1], spd: [3.2, 3.2, 3.2, 3.2, 4.2][l - 1] }),
  },
  // the moon's shadow (the Moon): a pale moon drifts over the thickest crowd near the hero; every foe in its shadow (r wide)
  // is stung (dmg, twice a second) and takes vuln times the damage from the hero's other weapons while it stays in it;
  // n moons. The New Moon (with Focus): two dark moons, and the foes in their shadow are slowed too (slow)
  lunar: {
    name: 'Moon Shadow', icon: '☾', color: '#a7b0dc', max: 5,
    desc: ['A pale moon drifts over the thickest crowd near you. Foes in its shadow are hurt, and take 25% more damage from your other weapons.', 'A wider shadow.', '+50% damage, and foes in the shadow take 30% more.', 'A second moon.', 'A wider, darker shadow: foes in it are hurt more, and take 35% more.'],
    evo: { with: 'focus', name: 'New Moon', icon: '●', desc: 'Two dark new moons: foes in their shadow are slowed and take 50% more from your other weapons.' },
    stats: (l) => (l >= 6
      ? { n: 2, dmg: 18, r: 3.3, vuln: 1.5, slow: true }
      : { n: [1, 1, 1, 2, 2][l - 1], dmg: [7, 7, 11, 11, 12][l - 1], r: [2.2, 2.6, 2.6, 2.6, 2.9][l - 1], vuln: [1.25, 1.25, 1.3, 1.3, 1.35][l - 1] }),
  },
  // Maldek's shards (Maldek): a shard (seed) flies at the nearest foe each cd s (n at once) and bursts on it into k
  // splinters (dmg each) that fly out rng, each hitting the first foe it meets; every foe killed while the hero carries
  // it bursts the same way (a splinter's kill bursts again, weaker, a few times deep). World Breaker (with Mass): the
  // splinters go through a foe (pierce), and a fallen elite or brute bursts into a ring of twelve (big)
  sburst: {
    name: 'Shard Burst', icon: '✸', color: '#b9a6ff', max: 5,
    desc: ['A shard of Maldek flies at the nearest foe and bursts on it. Every foe you kill bursts into shards that hit the foes around it.', 'More shards in every burst.', '+50% damage.', 'Two shards fly at once.', 'Bigger bursts that fly further.'],
    evo: { with: 'mass', name: 'World Breaker', icon: '✹', desc: 'The shards go through foes, and every elite or brute you fell bursts into a ring of twelve.' },
    stats: (l) => (l >= 6
      ? { n: 2, seed: 80, dmg: 14, k: 6, cd: 0.8, rng: 6.5, pierce: 1, big: true }
      : { n: [1, 1, 1, 2, 2][l - 1], seed: [40, 40, 60, 60, 60][l - 1], dmg: [8, 8, 12, 12, 12][l - 1], k: [3, 4, 4, 4, 5][l - 1], cd: 0.8, rng: [5, 5, 5, 5, 6.5][l - 1] }),
  },
  // the star flail (Venus): a heavy star (hr wide) on a chain (len long) that the hero swings round (spin, radians a
  // second, at the least) and drags along as they run: it trails behind, and a sharp turn whips it round fast; a foe it
  // strikes takes dmg times its speed (a slow star less, a whipped one up to nearly twice) and is knocked away; n stars,
  // each on its own chain. Venus Ascendant (with Might): bigger, burning stars, and a hard blow sends out a shockwave
  flail: {
    name: 'Star Flail', icon: '♀', color: '#ffcf6a', max: 5,
    desc: ['A heavy star on a chain swings round you, always against the way you turn, so a sharp turn whips it back through the swarm. The faster it flies, the harder it hits.', 'A bigger star.', '+50% damage.', 'A second star on its own chain.', 'A longer chain, swung faster and harder.'],
    evo: { with: 'might', name: 'Venus Ascendant', icon: '✧', desc: 'Bigger, burning stars, and every hard blow sends out a shockwave.' },
    stats: (l) => (l >= 6
      ? { n: 2, dmg: 34, hr: 1, len: 3.8, spin: 3.6, shock: 22 }
      : { n: [1, 1, 1, 2, 2][l - 1], dmg: [14, 14, 21, 21, 23][l - 1], hr: [0.6, 0.8, 0.8, 0.8, 0.8][l - 1], len: [3, 3, 3, 3, 3.6][l - 1], spin: [3, 3, 3, 3, 3.4][l - 1] }),
  },
};

// the weapon a passive evolves: of the weapons it partners, the one this hero holds highest that has not evolved yet,
// else the first (each passive partners two or three)
export function partnerWeapon(pid, weapons) {
  const ids = Object.keys(WEAPONS).filter((k) => WEAPONS[k].evo.with === pid);
  const lv = (k) => {
    const l = (weapons && weapons[k]) || 0;
    return l >= 6 ? -1 : l;
  };
  let best = ids[0];
  for (const k of ids) if (lv(k) > lv(best)) best = k;
  return best;
}

// Synergies: two weapons that work together. Owning both switches on an extra effect.
export const SYNERGIES = [
  { id: 'collapse', a: 'gravity', b: 'meteor', name: 'Collapse', desc: 'Every Gravity Well that bursts calls a falling star onto the crowd.' },
  { id: 'thermal', a: 'frost', b: 'pulse', name: 'Thermal Shock', desc: 'Solar Pulse deals +60% to frozen foes.' },
  { id: 'storm', a: 'wisp', b: 'arc', name: 'Will-o-Storm', desc: 'A wisp that strikes sparks lightning through three more foes.' },
  { id: 'cryo', a: 'spire', b: 'frost', name: 'Cryo Spires', desc: 'Crystal Spire shots freeze what they hit.' },
];

// Card rarity: higher tiers give more levels and bonus rewards.
export const RARITY = [
  { id: 'common', name: 'COMMON', color: '#9fb3d4', w: 70, levels: 1, cry: 0 },
  { id: 'rare', name: 'RARE', color: '#4fb2ff', w: 21, levels: 1, cry: 5 },
  { id: 'epic', name: 'EPIC', color: '#c27bff', w: 7, levels: 2, cry: 8 },
  { id: 'legendary', name: 'LEGENDARY', color: '#ffc94d', w: 2, levels: 2, cry: 15, heal: true },
];

export const PASSIVES = {
  swift: { name: 'Swift Wind', icon: '»', color: '#9dffcf', max: 5, desc: '+8% move speed.' },
  vital: { name: 'Vital Light', icon: '✚', color: '#ff7a9a', max: 5, desc: '+20 max health, heal 30.' },
  magnet: { name: 'Light Magnet', icon: '⊕', color: '#fff3a0', max: 5, desc: '+35% pickup range.' },
  focus: { name: 'Focus', icon: '◷', color: '#8fd0ff', max: 5, desc: 'Weapons recharge 8% faster.' },
  might: { name: 'Might', icon: '✹', color: '#ff9d6f', max: 5, desc: '+12% damage.' },
  amplify: { name: 'Amplify', icon: '◉', color: '#ffe08a', max: 5, desc: '+12% weapon area.' },
  echo: { name: 'Echo', icon: '≋', color: '#c9b6ff', max: 2, desc: '+1 bolt, lance, disc, star and flower per level.' },
  aegis: { name: 'Aegis', icon: '⛨', color: '#9fd8ff', max: 5, desc: 'Take 8% less damage.' },
  wisdom: { name: 'Wisdom', icon: '✧', color: '#b8ffb0', max: 5, desc: '+12% light (XP) gained.' },
  sustain: { name: 'Sustain', icon: '∞', color: '#d9c4ff', max: 5, desc: 'Strings, spires, wells and comet tails last 12% longer.' },
  mass: { name: 'Mass', icon: '⬤', color: '#c9a48f', max: 5, desc: 'Hit bosses, elites and brutes 15% harder.' },
};

export const ENEMIES = {
  scaleling: { name: 'Draco Scaleling', hp: 10, speed: 3.0, dmg: 6, xp: 1, r: 0.45, scale: 1, cry: 0.05 },
  drone: { name: 'Grey Drone', hp: 14, speed: 4.0, dmg: 6, xp: 2, r: 0.5, scale: 1, cry: 0.08, ranged: true },
  brute: { name: 'Draco Brute', hp: 70, speed: 2.1, dmg: 16, xp: 6, r: 0.85, scale: 1, cry: 0.35 },
  // new kinds
  spitter: { name: 'Acid Spitter', hp: 18, speed: 2.6, dmg: 6, xp: 3, r: 0.5, scale: 1, cry: 0.08, ranged: true },
  exploder: { name: 'Volatile', hp: 14, speed: 4.3, dmg: 22, xp: 2, r: 0.5, scale: 1, cry: 0.06 },
  guard: { name: 'Draco Guard', hp: 40, speed: 2.5, dmg: 10, xp: 4, r: 0.6, scale: 1, cry: 0.12 },
  splitter: { name: 'Grey Splitter', hp: 30, speed: 2.8, dmg: 8, xp: 3, r: 0.6, scale: 1, cry: 0.1 },
  splitling: { name: 'Splitling', hp: 7, speed: 4.4, dmg: 4, xp: 1, r: 0.35, scale: 1, cry: 0.02 },
  swarmer: { name: 'Hatchling', hp: 4, speed: 5.4, dmg: 4, xp: 1, r: 0.3, scale: 1, cry: 0.01, pack: 6 },
  // stops at range, glows, then breathes a cone of fire
  flamer: { name: 'Draco Flamer', hp: 24, speed: 2.7, dmg: 7, xp: 3, r: 0.5, scale: 1.1, cry: 0.1 },
  // the Mantid hive of Mars
  mantling: { name: 'Hive Worker', hp: 11, speed: 3.1, dmg: 5, xp: 1, r: 0.45, scale: 1, cry: 0.05 },
  // rears up, then pounces through where you stand
  stalker: { name: 'Mantid Stalker', hp: 26, speed: 3.3, dmg: 8, xp: 3, r: 0.55, scale: 1.1, cry: 0.1 },
  // tunnels under the dust (nothing can touch it), erupts under you, then lingers exposed
  burrower: { name: 'Magma Burrower', hp: 30, speed: 2.4, dmg: 11, xp: 4, r: 0.6, scale: 1.1, cry: 0.12 },
  // circles on its wings, then dives straight through you
  hivewing: { name: 'Hive Wing', hp: 16, speed: 4.4, dmg: 7, xp: 2, r: 0.5, scale: 1, cry: 0.08, fly: true },
  // the volcano's vents: they never move; seal them one by one
  // the Sun's own sparks: they circle, then dive through you
  flare: { name: 'Flare Sprite', hp: 14, speed: 4.6, dmg: 7, xp: 2, r: 0.45, scale: 1, cry: 0.08, fly: true },
  vent: { name: 'Magma Vent', hp: 520, speed: 0, dmg: 0, xp: 25, r: 1.4, scale: 1, cry: 1 },
  // the Greys of the Moon's far side: the walker blinks across the ground toward you
  walker: { name: 'Grey Walker', hp: 16, speed: 3.2, dmg: 7, xp: 2, r: 0.45, scale: 1, cry: 0.07 },
  // their relay masts: they never move; cut them one by one
  relay: { name: 'Grey Relay', hp: 560, speed: 0, dmg: 0, xp: 25, r: 1.4, scale: 1, cry: 1 },
  // the Orion Syndicate on Venus: corsairs dart in on hover-discs; a warden's dome shields the
  // foes inside it (they take half damage until it falls)
  corsair: { name: 'Syndicate Corsair', hp: 15, speed: 3.3, dmg: 6, xp: 2, r: 0.45, scale: 1, cry: 0.07 },
  warden: { name: 'Syndicate Warden', hp: 46, speed: 2.1, dmg: 9, xp: 5, r: 0.6, scale: 1.1, cry: 0.2 },
  // the Shattered Remnant of the Maldek Belt: a shade fades now and then and surges forward through the
  // fade (it takes half damage while faded); two binders hold a chain of ghost-light between them that
  // burns and slows whoever crosses it
  shade: { name: 'Remnant Shade', hp: 16, speed: 3.35, dmg: 6, xp: 2, r: 0.45, scale: 1, cry: 0.07 },
  binder: { name: 'Remnant Binder', hp: 50, speed: 2.0, dmg: 8, xp: 5, r: 0.6, scale: 1.1, cry: 0.2 },
  // the Orion Syndicate at home: hunters keep their distance and lay snares where the hero is heading
  // (a snare holds the hero a moment; a Light Step breaks free); rift hounds run in packs out of the
  // gates' rifts; each star-gate is held open by an anchor (they never move: break them one by one)
  hunter: { name: 'Syndicate Hunter', hp: 24, speed: 2.9, dmg: 7, xp: 3, r: 0.5, scale: 1.05, cry: 0.12 },
  hound: { name: 'Rift Hound', hp: 9, speed: 4.5, dmg: 5, xp: 1, r: 0.42, scale: 1, cry: 0.04, pack: 5 },
  anchor: { name: 'Gate Anchor', hp: 560, speed: 0, dmg: 0, xp: 25, r: 1.4, scale: 1, cry: 1 },
  // the Dark Coalition at Saturn: Wanderer reavers of Nibiru close in, crouch and charge through where
  // the hero stands; on Titan the Coalition's hidden fleet drinks from fuel cradles (fixed: break them)
  reaver: { name: 'Wanderer Reaver', hp: 22, speed: 2.95, dmg: 6, xp: 3, r: 0.5, scale: 1.05, cry: 0.13 },
  cradle: { name: 'Fuel Cradle', hp: 600, speed: 0, dmg: 0, xp: 25, r: 1.5, scale: 1, cry: 1 },
  // Nibiru: the Lords' thralls, hulks of rusted iron with an ember in the chest (slow, very tough);
  // the Rift Gate's keystones hold the rift to the Crimson Reach open (fixed: break them)
  thrall: { name: 'Wanderer Thrall', hp: 60, speed: 1.6, dmg: 10, xp: 6, r: 0.75, scale: 1.1, cry: 0.3 },
  keystone: { name: 'Rift Keystone', hp: 680, speed: 0, dmg: 0, xp: 25, r: 1.5, scale: 1, cry: 1 },
  // the Pleiades: the false light's counterfeits. Glints are quick splinters of it, in swarms; a
  // counterfeit guide is a Pleiadian copied in glass, and shatters into two glints; Maia's mirror
  // spires copy whatever they see (fixed: break them)
  glint: { name: 'False Glint', hp: 13, speed: 4.2, dmg: 6, xp: 2, r: 0.42, scale: 1, cry: 0.07, fly: true },
  mimic: { name: 'Counterfeit Guide', hp: 34, speed: 2.7, dmg: 9, xp: 4, r: 0.55, scale: 1.05, cry: 0.14 },
  facet: { name: 'Mirror Spire', hp: 640, speed: 0, dmg: 0, xp: 25, r: 1.5, scale: 1, cry: 1 },
  // Sirius: the Syndicate's drain. Leeches are its drones, drinking the light out of the sea, in swarms;
  // divers are its dredge-workers in heavy suits; the drain pylons pump the light up to its fleet (fixed)
  // Draco: the Sovereign's own. Drakelings are its young hunters, low and quick, in packs; scaleguards
  // are the throne's armoured warriors; the signal spires send the cold signal out (fixed)
  // Arcturus: the fever's own. Feverlings are the temples' healing drones, fevered, quick and low; menders are its
  // healers turned round, whose staffs mend the foes about them (mission.js); the fever crucibles boil it (fixed)
  feverling: { name: 'Feverling', hp: 20, speed: 3.8, dmg: 6, xp: 2, r: 0.45, scale: 1, cry: 0.08, fly: true },
  mender: { name: 'Fevered Mender', hp: 74, speed: 1.9, dmg: 11, xp: 6, r: 0.62, scale: 1.1, cry: 0.24 },
  crucible: { name: 'Fever Crucible', hp: 860, speed: 0, dmg: 0, xp: 25, r: 1.6, scale: 1, cry: 1 },
  // Antares: the brood of the dying star. Ember Wisps are sparks of it come down in the flares, quick and in swarms;
  // Slag Crawlers grew in its cooling slag, slow and heavy; the Wyrm's eggs hatch more of the brood (fixed)
  ember: { name: 'Ember Wisp', hp: 20, speed: 4.0, dmg: 6, xp: 2, r: 0.45, scale: 1, cry: 0.08, fly: true },
  slag: { name: 'Slag Crawler', hp: 80, speed: 1.8, dmg: 14, xp: 6, r: 0.68, scale: 1.1, cry: 0.26 },
  wyrmegg: { name: 'Wyrm Egg', hp: 880, speed: 0, dmg: 0, xp: 25, r: 1.7, scale: 1, cry: 1 },
  // Lyra: the Coalition's last, come to silence the harp. The Hush are its wraiths, drifting low and quick;
  // the cutters are its soldiers with blades of silence; the silence stakes damp the strings (fixed)
  hush: { name: 'Hush', hp: 19, speed: 3.8, dmg: 6, xp: 2, r: 0.45, scale: 1, cry: 0.08, fly: true },
  cutter: { name: 'Cutter', hp: 70, speed: 2.0, dmg: 13, xp: 6, r: 0.65, scale: 1.1, cry: 0.22 },
  stake: { name: 'Silence Stake', hp: 800, speed: 0, dmg: 0, xp: 25, r: 1.5, scale: 1, cry: 1 },
  drakeling: { name: 'Drakeling', hp: 18, speed: 4.0, dmg: 6, xp: 2, r: 0.45, scale: 1, cry: 0.08 },
  scaleguard: { name: 'Scaleguard', hp: 66, speed: 2.0, dmg: 13, xp: 6, r: 0.65, scale: 1.1, cry: 0.22 },
  spire: { name: 'Signal Spire', hp: 760, speed: 0, dmg: 0, xp: 25, r: 1.5, scale: 1, cry: 1 },
  leech: { name: 'Tide Leech', hp: 15, speed: 4.0, dmg: 6, xp: 2, r: 0.45, scale: 1, cry: 0.08, fly: true },
  diver: { name: 'Syndicate Diver', hp: 58, speed: 2.1, dmg: 12, xp: 6, r: 0.62, scale: 1.1, cry: 0.2 },
  pylon: { name: 'Drain Pylon', hp: 680, speed: 0, dmg: 0, xp: 25, r: 1.5, scale: 1, cry: 1 },
  // Inside the Star: the shadows that hunt the lost souls of a world's memory, and the anchors its
  // shadow drives into the floor of the star (the star's own rule sets their health)
  wraith: { name: 'Memory Wraith', hp: 1, speed: 3.0, dmg: 6, xp: 0, r: 0.45, scale: 1, cry: 0 },
  // (a panic stage's drifting dark: it breaks on your light, at a little cost: panic.js)
  creeper: { name: 'Far-Side Creeper', hp: 1, speed: 2.2, dmg: 6, xp: 0, r: 0.45, scale: 0.9, cry: 0 },
  umbra: { name: 'Shadow Anchor', hp: 300, speed: 0, dmg: 0, xp: 0, r: 1.1, scale: 1, cry: 0 },
  // Mars' sky: the far sun's coronal wisps (they burst into embers), Phobos' groove-runners (they
  // charge in straight lines), Deimos' dust-stalkers (they wait in the dust, and pounce)
  cwisp: { name: 'Coronal Wisp', hp: 16, speed: 2.4, dmg: 6, xp: 2, r: 0.5, scale: 1, cry: 0.08 },
  // (Maldek's sun: a burning shard of the dead world that rolls at you)
  cinder: { name: 'Cinder of Maldek', hp: 18, speed: 3.0, dmg: 7, xp: 2, r: 0.55, scale: 1, cry: 0.08 },
  // (Venus' sun: a moth of golden haze that nests in the clouds' shade)
  vmoth: { name: 'Veil Moth', hp: 22, speed: 2.7, dmg: 7, xp: 2, r: 0.55, scale: 1, cry: 0.08 },
  grunner: { name: 'Groove Runner', hp: 14, speed: 3.4, dmg: 7, xp: 2, r: 0.45, scale: 1, cry: 0.08 },
  dusker: { name: 'Dust Stalker', hp: 26, speed: 2.7, dmg: 9, xp: 3, r: 0.5, scale: 1, cry: 0.12 },
};

export const BOSS = { name: 'Draco Mothership', hp: 1450 };

// every stage ends on a boss; some stages also meet a smaller "mini" version halfway
export const BOSSES = {
  mothership: { name: 'DRACO MOTHERSHIP', hp: 1450, flying: true, y: 3.8, r: 3.3, sub: 'Destroy it to free Atlantis' },
  warlord: { name: 'DRACO WARLORD', hp: 1500, flying: false, y: 0, r: 1.9, sub: 'The swarm\'s champion has risen' },
  abductor: { name: 'GREY ABDUCTOR', hp: 1750, flying: true, y: 4.6, r: 2.7, sub: 'It has come for the beacon' },
  praetor: { name: 'MANTID PRAETOR', hp: 1650, flying: false, y: 0, r: 2.0, sub: 'The keeper of the Face rises from the hive' },
  seer: { name: 'MANTID SEER', hp: 1800, flying: true, y: 3.6, r: 2.2, sub: 'It speaks to the mountain, and the mountain answers' },
  sentinel: { name: 'SOLAR SENTINEL', hp: 3400, flying: true, y: 3.4, r: 2.6, sub: "The keeper of the sun's heart" },
  shadow: { name: 'SHADOW', hp: 2600, flying: false, y: 0, r: 1.0, sub: 'Your own reflection. It knows every move you make' },
  queen: { name: 'HIVE QUEEN', hp: 2300, flying: false, y: 0, r: 3.0, sub: 'The mother of the hive comes for you' },
  overseer: { name: 'THE OVERSEER', hp: 2200, flying: true, y: 3.2, r: 2.4, sub: 'The mind behind every Grey on the far side' },
  broker: { name: 'THE BROKER', hp: 2350, flying: true, y: 3.0, r: 2.4, sub: 'The Orion Syndicate\'s hand on Venus. Everything has a price' },
  engine: { name: 'THE MOURNING ENGINE', hp: 2450, flying: false, y: 0, r: 2.6, sub: 'The war machine that broke Maldek. It never stopped' },
  magister: { name: 'THE MAGISTER', hp: 2600, flying: false, y: 0, r: 1.6, sub: 'The Broker\'s master. Every world has its price, and it sets it' },
  wanderking: { name: 'THE WANDERER KING', hp: 3000, flying: false, y: 0, r: 1.9, sub: 'The lord of Nibiru. The end of the road' },
  falselyra: { name: 'THE COUNTERFEIT LYRA', hp: 2800, flying: true, y: 1.2, r: 2.2, sub: 'The false light, wearing Lyra’s face', calls: 'glint' },
  feverengine: { name: 'THE FEVER ENGINE', hp: 3600, flying: false, y: 0, r: 2.4, sub: 'The False Light’s last shard, turning every healing into harm' },
  flarewyrm: { name: 'THE FLARE WYRM', hp: 3600, flying: true, y: 1.2, r: 2.4, sub: 'Born in the dying star’s heart, drinking the last of its light' },
  stringcutter: { name: 'THE STRING-CUTTER', hp: 3400, flying: false, y: 0, r: 2.0, sub: 'The last of the Dark Coalition, come to silence the harp' },
  sovereign: { name: 'THE DRACO SOVEREIGN', hp: 3200, flying: false, y: 0, r: 2.0, sub: 'The cold signal’s oldest voice, risen from the Cold Throne' },
  stardrain: { name: 'THE STAR-DRAIN', hp: 3000, flying: true, y: 1.1, r: 2.4, sub: 'The Syndicate’s engine, drinking Sirius B dry', calls: 'leech' },
  herald: { name: 'THE WANDERER HERALD', hp: 2750, flying: true, y: 3.4, r: 2.6, sub: 'Nibiru\'s envoy to the Council. It has come to break the peace of the rings' },
  solheart: { name: 'THE SHROUD OF SOL', hp: 4700, flying: true, y: 4.4, r: 3.0, sub: 'Every war’s shadow, wrapped round the dome’s own heart' },
};

export const THEMES = {
  // Giza at night: moonlit sand, braziers burning round the arena, Draco searchlights sweeping
  // the plateau, and a lamp carried with the hero
  giza: {
    sky: 0x02040c, fog: 0x050918, fogNear: 30, fogFar: 92,
    ground: [0x6e5638, 0xa88a5c], accent: 0x6fe7ff,
    // (brighter moonlight and a ring of braziers nearer the middle since Dec 2026: the battle view showed
    // a dark, flat floor next to the map's worlds; see lampRing in models.js nightLamps)
    hemi: [0x7088d8, 0x1c140a, 1.0], sun: [0xa8c0ff, 1.35], decor: 'giza', night: true, lampRing: 6,
  },
  // midwinter at the old stones (the Longest Night): moonlit snow in mid blues, so heroes and foes read on it
  midwinter: {
    sky: 0x050a18, fog: 0x0b1428, fogNear: 30, fogFar: 92,
    ground: [0x46546e, 0x6a7c98], accent: 0xffb860,
    hemi: [0xa8c0ec, 0x1c2438, 0.8], sun: [0xb8ccff, 0.75], decor: 'ice',
  },
  ice: {
    sky: 0x06121e, fog: 0x0f2638, fogNear: 30, fogFar: 92,
    ground: [0x587391, 0x9fb8cc], accent: 0x8ff0ff,
    hemi: [0xc6e8ff, 0x2a4256, 0.85], sun: [0xe8f6ff, 1.0], decor: 'ice',
  },
  atlantis: {
    sky: 0x02161c, fog: 0x05313b, fogNear: 28, fogFar: 88,
    ground: [0x0f3640, 0x22686a], accent: 0x5fffd8,
    hemi: [0x9ff6ff, 0x0a2228, 0.8], sun: [0xd8fff8, 1.1], decor: 'atlantis',
  },
  // the special places: inside the dome's own sun (living plasma, rivers of photons), and Sol,
  // the black sun (a well of night that drinks the light)
  plasma: {
    sky: 0x140402, fog: 0x2a0a03, fogNear: 30, fogFar: 92,
    ground: [0x2a0804, 0x4a1406], accent: 0xffe08a,
    hemi: [0xffd8a0, 0x3a1004, 0.95], sun: [0xfff0d0, 1.15], decor: 'plasma',
  },
  blacksun: {
    sky: 0x030108, fog: 0x0a0514, fogNear: 30, fogFar: 92,
    ground: [0x1e1630, 0x3c2e52], accent: 0xb48cff,
    hemi: [0x9a80ff, 0x0a0614, 0.9], sun: [0xd8c8ff, 1.05], decor: 'blacksun',
  },
  // the heart of the black sun: the same well of night, gone crimson with the shadow of every war
  heartofsol: {
    sky: 0x050106, fog: 0x14040e, fogNear: 30, fogFar: 92,
    ground: [0x1c0a16, 0x3e1428], accent: 0xff2a48,
    hemi: [0xc890ff, 0x0c0208, 0.9], sun: [0xffd8e0, 1.05], decor: 'blacksun',
  },
  // the luminaries: inside a world's Sun, inside its Moon
  sun: {
    sky: 0x1c0804, fog: 0x3c1606, fogNear: 30, fogFar: 92,
    ground: [0x8a3a08, 0xe8962c], accent: 0xffd27a,
    hemi: [0xffd0a0, 0x401404, 1.0], sun: [0xffe0b0, 1.3], decor: 'sun', pad: 50,
    tints: { swarmer: [1.8, 0.85, 0.35] }, // the hatchlings of the sun burn orange
  },
  moon: {
    sky: 0x05070f, fog: 0x0e1630, fogNear: 30, fogFar: 92,
    ground: [0x4a5468, 0xaab4cc], accent: 0xb8d4ff,
    hemi: [0xc8d8ff, 0x101830, 0.95], sun: [0xd8e4ff, 1.15], decor: 'moon', pad: 45,
    silver: 0xb8c8e8, // everything in the mirror is a silver reflection
  },
  // Mars: red dust under a dark rust sky
  cydonia: {
    sky: 0x1a0907, fog: 0x3b170d, fogNear: 34, fogFar: 100,
    ground: [0x5e2814, 0x9c5432], accent: 0xa6ff7a,
    hemi: [0xffc6a0, 0x40160a, 1.0], sun: [0xffd2b0, 1.25], decor: 'cydonia', pad: 46,
  },
  olympus: {
    sky: 0x140605, fog: 0x2e0d08, fogNear: 30, fogFar: 92,
    ground: [0x3e221a, 0x7a4430], accent: 0xff8a3a,
    hemi: [0xffa070, 0x2a0a04, 0.95], sun: [0xffc090, 1.25], decor: 'olympus', pad: 43,
    meteor: ['ERUPTION', 'Lava bombs: dodge the red circles'],
  },
  canyon: {
    sky: 0x1e0c0a, fog: 0x45200f, fogNear: 32, fogFar: 96,
    ground: [0x74341a, 0xae6a3c], accent: 0xffc27a,
    hemi: [0xffd2b0, 0x4a1c0c, 1.05], sun: [0xffe0c0, 1.4], decor: 'canyon', pad: 48,
    meteor: ['ROCKFALL', 'The canyon walls are coming down: dodge the red circles'],
  },
  // the far side of the Moon: grey dust under a black sky, Earth hanging over the horizon
  farside: {
    sky: 0x010205, fog: 0x070a12, fogNear: 34, fogFar: 100,
    ground: [0x55585f, 0x9a9ea6], accent: 0x8ff6ff,
    hemi: [0xc8d4e8, 0x0c0e14, 0.9], sun: [0xf4f6ff, 1.35], decor: 'farside', pad: 44,
    meteor: ['MICROMETEORS', 'Nothing up here stops them: dodge the red circles'],
  },
  // Venus: a marble city high over a sea of golden cloud, under an amber dusk (clouds: the land
  // beyond the wall falls away below the clouds, and no stars show through the haze)
  cloudcity: {
    sky: 0x1c0d08, fog: 0x3e2212, fogNear: 34, fogFar: 104,
    ground: [0x66544e, 0xa48c80], accent: 0xff9a8a,
    hemi: [0xffd2b0, 0x3a160c, 1.0], sun: [0xffe2c0, 1.3], decor: 'cloudcity', pad: 45, clouds: true,
    meteor: ['ACID RAIN', 'Burning drops fall from the clouds: dodge the red circles'],
  },
  // the Maldek Belt: a shard of the dead world adrift in the dark, violet dust over the void, its
  // broken core glowing far below (void: past the wall the rock breaks off and falls away; the stars
  // show)
  // Inside the Star: the astral space in a world's star, a floor of light over the void
  astral: {
    sky: 0x02030a, fog: 0x060a1c, fogNear: 34, fogFar: 120,
    ground: [0x161c3a, 0x2a3466], accent: 0x9fe8ff,
    hemi: [0xa8c8ff, 0x0a0c1c, 0.95], sun: [0xe8f0ff, 1.15], decor: 'astral', void: true, pad: 52,
  },
  shardbelt: {
    sky: 0x05030c, fog: 0x120c22, fogNear: 34, fogFar: 108,
    ground: [0x4a4256, 0x7c7088], accent: 0xb59bff,
    hemi: [0xb8a8ff, 0x140c1c, 0.95], sun: [0xe8dcff, 1.25], decor: 'shardbelt', pad: 44, void: true,
    meteor: ['SHARDFALL', 'Pieces of the dead world are falling: dodge the red circles'],
  },
  // Orion: the Syndicate's docks, plates of indigo metal under the Belt's three blue suns, the towers of
  // the gate-city round them
  docks: {
    sky: 0x04061a, fog: 0x0c1030, fogNear: 34, fogFar: 110,
    ground: [0x3a4066, 0x5c6490], accent: 0x5c8cff,
    hemi: [0xb0c4ff, 0x10142c, 1.0], sun: [0xdfe8ff, 1.35], decor: 'docks', pad: 45,
    meteor: ['CARGO DROP', 'The cranes are dropping their loads: dodge the red circles'],
  },
  // Saturn: the Hexagon at its pole, amber sand under walls of wind; Titan under its orange haze, its
  // methane lakes black; the Ring-Court, a floor of ring-ice in the dark, Saturn below
  hexstorm: {
    sky: 0x2a1a0a, fog: 0x4a3418, fogNear: 30, fogFar: 100,
    ground: [0x8a6a40, 0xb8925a], accent: 0xffb84d,
    hemi: [0xffe0b0, 0x2a1a0c, 1.0], sun: [0xffe8c0, 1.3], decor: 'hexstorm', pad: 45,
    meteor: ['LIGHTNING', 'The Hexagon\'s lightning is striking: dodge the red circles'],
  },
  titan: {
    sky: 0x3a2008, fog: 0x8a5420, fogNear: 24, fogFar: 88,
    ground: [0x5a4028, 0x7a5a38], accent: 0xff9a3a,
    hemi: [0xffc890, 0x2a1408, 0.95], sun: [0xffd0a0, 1.15], decor: 'titan', pad: 45,
    meteor: ['METHANE RAIN', 'Burning methane is falling: dodge the red circles'],
  },
  ringcourt: {
    sky: 0x060814, fog: 0x141a30, fogNear: 36, fogFar: 120,
    ground: [0xa8a49a, 0xd8d2c4], accent: 0xffd27a,
    hemi: [0xf0f2ff, 0x1a1c2c, 1.05], sun: [0xfff4e0, 1.4], decor: 'ringcourt', pad: 45,
    meteor: ['RING-ICE', 'Ice from the rings is falling: dodge the red circles'],
  },
  // Nibiru: no sun, only the Ember moon; deserts of iron dust, the black iron of the Rift Gate cracked
  // with red, the iron court of the Wanderer's Throne
  redwastes: {
    sky: 0x14060a, fog: 0x3a1410, fogNear: 28, fogFar: 96,
    ground: [0x3e2a24, 0x5e4032], accent: 0xff7a3a,
    hemi: [0xffb090, 0x1a0806, 0.85], sun: [0xff9a70, 1.05], decor: 'redwastes', pad: 45,
    meteor: ['IRON RAIN', 'Iron is falling from the dark: dodge the red circles'],
  },
  riftgate: {
    sky: 0x10040a, fog: 0x2a0c10, fogNear: 30, fogFar: 100,
    ground: [0x2a1a1a, 0x4a2a24], accent: 0xff3a2a,
    hemi: [0xff9a8a, 0x140608, 0.85], sun: [0xff8a70, 1.0], decor: 'riftgate', pad: 45,
    meteor: ['RIFT-FIRE', 'The rift is spitting fire: dodge the red circles'],
  },
  throne: {
    sky: 0x0e0408, fog: 0x2a1010, fogNear: 32, fogFar: 110,
    ground: [0x3a2420, 0x5a3a2e], accent: 0xff8c6a,
    hemi: [0xffa890, 0x140806, 0.9], sun: [0xffa080, 1.1], decor: 'throne', pad: 45,
    meteor: ['EMBER FALL', 'Embers are falling from the braziers: dodge the red circles'],
  },
  // the Pleiades: crystal isles under three blue suns, taken by the false light (pleiades.js)
  glassshore: {
    sky: 0x080e24, fog: 0x1e2c58, fogNear: 30, fogFar: 100,
    ground: [0x26345e, 0x4a5e92], accent: 0x9fc4ff,
    hemi: [0xc8d8ff, 0x10162c, 0.85], sun: [0xcfe0ff, 1.05], decor: 'glassshore', pad: 45,
    meteor: ['FALLING GLASS', 'Shards of the false light are falling: dodge the circles'],
  },
  mirrorspires: {
    sky: 0x060a1e, fog: 0x1a2450, fogNear: 30, fogFar: 100,
    ground: [0x222a4c, 0x48567e], accent: 0xbfd2ff,
    hemi: [0xc0d0ff, 0x0e1430, 0.85], sun: [0xbcd8ff, 1.05], decor: 'mirrorspires', pad: 45,
    meteor: ['THROWN LIGHT', 'The mirrors throw their light down: dodge the circles'],
  },
  falsecourt: {
    sky: 0x0a0818, fog: 0x221c38, fogNear: 32, fogFar: 110,
    ground: [0x3a3654, 0x6a6488], accent: 0xffffff,
    hemi: [0xdcd8ff, 0x141028, 0.88], sun: [0xf0ecff, 1.05], decor: 'falsecourt', pad: 45,
    meteor: ['FALSE STARS', 'The false light drops its stars: dodge the circles'],
  },
  // Arcturus: the healers' temples of white stone and glass under a huge orange sun, the fever in them (arcturus.js).
  // The stone a warm mid-tone, not white, so the heroes stand out from it
  mendsteps: {
    sky: 0x1c0e0a, fog: 0x4a3226, fogNear: 30, fogFar: 100,
    ground: [0x8a7660, 0xd6c2a6], accent: 0x8affd8,
    hemi: [0xfff0e0, 0x24140c, 0.9], sun: [0xffd0a0, 1.15], decor: 'mendsteps', pad: 45,
    meteor: ['FEVER RAIN', 'The fever drips from the temple domes: dodge the circles'],
  },
  feverwards: {
    sky: 0x1e0c10, fog: 0x4a2c30, fogNear: 30, fogFar: 100,
    ground: [0x84705e, 0xcfbaa0], accent: 0xff2ec4,
    hemi: [0xffe8e0, 0x24100e, 0.9], sun: [0xffc8a0, 1.12], decor: 'feverwards', pad: 45,
    meteor: ['FEVER RAIN', 'The wards’ fever boils over: dodge the circles'],
  },
  healheart: {
    sky: 0x1a0a0e, fog: 0x44262c, fogNear: 32, fogFar: 110,
    ground: [0x806c5a, 0xccb69c], accent: 0x8affd8,
    hemi: [0xfff0e4, 0x200e0c, 0.95], sun: [0xffd8b0, 1.18], decor: 'healheart', pad: 45,
    meteor: ['THE HEART BEATS', 'Each beat of the Fever Engine throws its fever down: dodge the circles'],
  },
  // Antares: an ash plain under a vast dying red sun, the brood's fire in the ground (antares.js). The ash a cool
  // mid-tone grey-brown, not red, so the heroes stand out from it under the red light
  emberfields: {
    sky: 0x1a0806, fog: 0x4a2a22, fogNear: 30, fogFar: 100,
    ground: [0x6e625c, 0xa8988c], accent: 0xffb04a,
    hemi: [0xffe0d0, 0x1c0e0a, 0.95], sun: [0xffb090, 1.15], decor: 'emberfields', pad: 45,
    meteor: ['STAR FALL', 'Antares throws its fire down: dodge the circles'],
  },
  broodfurnace: {
    sky: 0x180604, fog: 0x4a2418, fogNear: 30, fogFar: 100,
    ground: [0x665852, 0x9c8a7e], accent: 0xff6a1a,
    hemi: [0xffd8c8, 0x1a0c08, 0.92], sun: [0xffa880, 1.12], decor: 'broodfurnace', pad: 45,
    meteor: ['SLAG RAIN', 'The furnace spits its slag: dodge the circles'],
  },
  heartofantares: {
    sky: 0x200806, fog: 0x5a2a1e, fogNear: 32, fogFar: 110,
    ground: [0x6a5c56, 0xa49488], accent: 0xffb04a,
    hemi: [0xffe4d4, 0x200e0a, 0.98], sun: [0xffb898, 1.2], decor: 'heartofantares', pad: 45,
    meteor: ['THE STAR SHUDDERS', 'Each shudder of Antares throws its fire down: dodge the circles'],
  },
  // Lyra: the first travellers' white shore under bright blue Vega, the harp's strings cut (lyra.js)
  vegashore: {
    sky: 0x0c0a1e, fog: 0x2a2848, fogNear: 30, fogFar: 100,
    ground: [0x8a84a8, 0xe8e4f4], accent: 0xffd8a0,
    hemi: [0xe8eeff, 0x1a1830, 0.9], sun: [0xdce8ff, 1.1], decor: 'vegashore', pad: 45,
    meteor: ['FALLING SILENCE', 'The Coalition drops its silence on the shore: dodge the circles'],
  },
  elderarches: {
    sky: 0x0e0a20, fog: 0x2e2a4a, fogNear: 30, fogFar: 100,
    ground: [0x7a7498, 0xd8d2e8], accent: 0xffd8a0,
    hemi: [0xe0e8ff, 0x18162c, 0.9], sun: [0xdce8ff, 1.1], decor: 'elderarches', pad: 45,
    meteor: ['FALLING STONE', 'The arches shed their stones as the strings snap: dodge the circles'],
  },
  harpofvega: {
    sky: 0x0a081c, fog: 0x262246, fogNear: 32, fogFar: 110,
    ground: [0x6e6890, 0xccc6e0], accent: 0xdce8ff,
    hemi: [0xe8eeff, 0x141228, 0.95], sun: [0xeaf2ff, 1.15], decor: 'harpofvega', pad: 45,
    meteor: ['CUT STRINGS', 'The cut strings lash down as they fall: dodge the circles'],
  },
  // Draco: the Dark Coalition's home, scales under a dying red sun, frost on everything (draco.js)
  frostgate: {
    sky: 0x1a0c10, fog: 0x4a4250, fogNear: 30, fogFar: 100,
    ground: [0x7a908a, 0xdcefe8], accent: 0x7affd8,
    hemi: [0xe8f0ff, 0x1a1418, 0.85], sun: [0xffb8a0, 1.0], decor: 'frostgate', pad: 45,
    meteor: ['FALLING ICE', 'Frost breaks off the towers and falls: dodge the circles'],
  },
  scalespire: {
    sky: 0x180a12, fog: 0x34243a, fogNear: 30, fogFar: 100,
    ground: [0x6a7a74, 0xc4d8d0], accent: 0x7affd8,
    hemi: [0xdcecff, 0x161018, 0.85], sun: [0xffa890, 1.0], decor: 'scalespire', pad: 45,
    meteor: ['SIGNAL STRIKE', 'The spires throw the cold signal down: dodge the circles'],
  },
  coldthrone: {
    sky: 0x140810, fog: 0x2e1e30, fogNear: 32, fogFar: 110,
    ground: [0x6e7c78, 0xc0d4ce], accent: 0xd8f0ff,
    hemi: [0xe0eeff, 0x120c14, 0.9], sun: [0xff9a80, 1.05], decor: 'coldthrone', pad: 45,
    meteor: ['COLD FIRE', 'The Sovereign calls the cold down from the sky: dodge the circles'],
  },
  // Sirius: Sera's sea under twin suns, drained by the Syndicate (sirius.js)
  stillreef: {
    sky: 0x081a24, fog: 0x16384a, fogNear: 30, fogFar: 100,
    ground: [0x2a2620, 0x5a4e3a], accent: 0x4fd8d0,
    hemi: [0xd8f0ff, 0x10202a, 0.85], sun: [0xe8f6ff, 1.05], decor: 'stillreef', pad: 45,
    meteor: ['FALLING SPRAY', 'The drain throws the sea up, and it falls hard: dodge the circles'],
  },
  drowneddocks: {
    sky: 0x0a1220, fog: 0x1a2a3a, fogNear: 30, fogFar: 100,
    ground: [0x1e2630, 0x45525e], accent: 0xa8d8ff,
    hemi: [0xc8e0ff, 0x0e1622, 0.85], sun: [0xdcecff, 1.05], decor: 'drowneddocks', pad: 45,
    meteor: ['FALLING CARGO', 'The fleet drops its loads on the docks: dodge the circles'],
  },
  siriusb: {
    sky: 0x0c0c1c, fog: 0x26243e, fogNear: 32, fogFar: 110,
    ground: [0x22203a, 0x48446a], accent: 0xf4f8ff,
    hemi: [0xe8eeff, 0x141228, 0.9], sun: [0xffffff, 1.1], decor: 'siriusb', pad: 45,
    meteor: ['STARFIRE', 'The little star spits its light back: dodge the circles'],
  },
};
// a world's memory, inside its star: its own ground drained to silver (the star's rule brings the
// colour back as the lost souls are led out)
THEMES.memory_earth = { ...THEMES.giza, lampRing: 0, sky: 0x03040a, fog: 0x0a0c14, hemi: [0x9aa6c4, 0x101218, 0.8], sun: [0xc8d2e6, 0.95], memory: true, memoryOf: 'giza', pad: 50 };
// inside Mars' sun (small, far and cooler than Earth's) and its two moons (silver mirrors, Phobos with
// a rust tint and Deimos dim)
// (Maldek's sun: a warm gold over violet, shards of the dead world burning in it)
THEMES.plasma_maldek = { ...THEMES.plasma, sky: 0x120818, fog: 0x2a1430, ground: [0x3a1c30, 0x7a4058], accent: 0xffd38a, hemi: [0xffd8c8, 0x2a1020, 1.0], sun: [0xffe4c8, 1.2], plasma: { lane: [0.3, 0.05, 0.34], hot: [1.0, 0.72, 0.38], loop: [0.75, 0.5, 1.0] } };
THEMES.memory_orion = { ...THEMES.docks, sky: 0x04050c, fog: 0x10121c, hemi: [0xb8c0d4, 0x141620, 1.05], sun: [0xdce2f0, 1.2], memory: true, memoryOf: 'docks', pad: 45 };
// (the Belt's three suns: a blue-white plasma floor)
THEMES.plasma_orion = { ...THEMES.plasma, sky: 0x040818, fog: 0x0c1834, ground: [0x0c1838, 0x24448a], accent: 0xcfe0ff, hemi: [0xd8e4ff, 0x0a1430, 1.0], sun: [0xe8f0ff, 1.25], plasma: { lane: [0.05, 0.1, 0.32], hot: [0.78, 0.88, 1.0], loop: [0.5, 0.66, 1.0] } };
THEMES.memory_maldek = { ...THEMES.shardbelt, sky: 0x06040a, fog: 0x16121c, hemi: [0xc0b8cc, 0x18141e, 1.05], sun: [0xe0d8e8, 1.2], memory: true, memoryOf: 'shardbelt', pad: 44 };
// (Venus' sun: a great hazy gold behind its clouds, bright and close)
// (the Pleiades' three blue suns, Alcyone, Maia and Electra: a floor of pale periwinkle fire)
// (Sirius A, the bright giant: a blue-white sun, so the sea-green tide reads over it)
THEMES.plasma_sirius = { ...THEMES.plasma, sky: 0x060a1c, fog: 0x161e3e, ground: [0x141a3c, 0x343e7a], accent: 0xf4f8ff, hemi: [0xe0e8ff, 0x0c1230, 1.0], sun: [0xf4f8ff, 1.2], plasma: { lane: [0.18, 0.2, 0.4], hot: [0.92, 0.95, 1.0], loop: [0.76, 0.8, 1.0] } };
THEMES.plasma_pleiades = { ...THEMES.plasma, sky: 0x040818, fog: 0x0e1a3a, ground: [0x0e1a3c, 0x26407e], accent: 0xdfe8ff, hemi: [0xd8e4ff, 0x0a1430, 1.0], sun: [0xeef4ff, 1.2], plasma: { lane: [0.12, 0.14, 0.36], hot: [0.86, 0.9, 1.0], loop: [0.7, 0.78, 1.0] } };
THEMES.plasma_venus = { ...THEMES.plasma, sky: 0x2a1806, fog: 0x5a3a12, ground: [0x4a3010, 0x9a7030], accent: 0xffe0a0, hemi: [0xffe8c0, 0x4a2a0c, 1.05], sun: [0xfff0d0, 1.3], plasma: { lane: [0.42, 0.24, 0.04], hot: [1.0, 0.86, 0.48], loop: [1.0, 0.78, 0.36] } };
// (Nibiru has no sun, so its memory is lit more than the others, as the Moon's is: its silver can be read)
THEMES.memory_nibiru = { ...THEMES.redwastes, sky: 0x0c0a10, fog: 0x26222a, hemi: [0xd8ccd0, 0x2a2428, 2.3], sun: [0xece2e6, 2.2], memory: true, memoryOf: 'redwastes', pad: 45 };
// (the Pleiades' memory: the Glass Shore drained to silver, lit well: its floor is dark glass)
THEMES.memory_sirius = { ...THEMES.stillreef, sky: 0x0a0e12, fog: 0x242a2e, hemi: [0xd4dce4, 0x22262c, 2.2], sun: [0xeaf0f4, 2.1], memory: true, memoryOf: 'stillreef', pad: 45 };
THEMES.memory_pleiades = { ...THEMES.glassshore, sky: 0x0a0c16, fog: 0x24282e, hemi: [0xd4d8e4, 0x22242c, 2.2], sun: [0xeaecf4, 2.1], memory: true, memoryOf: 'glassshore', pad: 45 };
THEMES.memory_venus = { ...THEMES.cloudcity, sky: 0x0a0806, fog: 0x1c1814, hemi: [0xc8beb4, 0x1c1814, 1.0], sun: [0xe0d8d0, 1.1], memory: true, memoryOf: 'cloudcity', pad: 45 };
THEMES.plasma_mars = { ...THEMES.plasma, sky: 0x120604, fog: 0x2a1208, ground: [0x2a1208, 0x4a2410], accent: 0xffcf8a, hemi: [0xffd8b0, 0x301206, 0.9], sun: [0xffe6c8, 1.05] };
// (Saturn's memory: the Ring-Court drained to silver; Enceladus: white ice over a hidden ocean)
THEMES.memory_saturn = { ...THEMES.ringcourt, sky: 0x05060c, fog: 0x12141c, hemi: [0xc8ccd8, 0x141620, 1.05], sun: [0xe4e6f0, 1.2], memory: true, memoryOf: 'ringcourt', pad: 45 };
THEMES.moon_enceladus = { ...THEMES.ice, sky: 0x060a18, fog: 0x1c2a40, ground: [0xb8d0e4, 0xf0f8ff], accent: 0x9fe8ff, hemi: [0xe8f6ff, 0x101828, 1.05], sun: [0xf4f8ff, 1.3], meteor: ['ICE FALL', 'Ice is falling back from the geysers: dodge the red circles'] };
THEMES.moon_phobos = { ...THEMES.moon, ground: [0x5a4a48, 0xb8a8a0], accent: 0xffc8b0, hemi: [0xffd8c8, 0x1a1010, 0.95], silver: 0xd8c0b8 };
THEMES.moon_deimos = { ...THEMES.moon, sky: 0x030409, fog: 0x080c18, ground: [0x3a4050, 0x7c8498], hemi: [0xa8b4d0, 0x0a0e1a, 0.8], sun: [0xc0cce0, 0.95] };
THEMES.memory_mars = { ...THEMES.cydonia, sky: 0x07060a, fog: 0x141216, hemi: [0xb0a8b8, 0x161214, 0.85], sun: [0xd8d0d8, 1.0], memory: true, memoryOf: 'cydonia', pad: 46 };
// (the far side is dark already: its memory is lit a little more than the others, so its silver can be read)
// the Moon's far side in the dark, for its panic stage (the dark itself is panic.js's mask)
THEMES.panic_moon = { ...THEMES.farside, sky: 0x010103, fog: 0x030308, hemi: [0x5a6078, 0x050608, 0.5], sun: [0x7a80a0, 0.35], pad: 44 };
// (and every other world's, from its first stage's ground, darkened: Venus' stays a hot amber fog)
THEMES.panic_earth = { ...THEMES.giza, lampRing: 0, sky: 0x030201, fog: 0x0a0604, hemi: [0x806a50, 0x0a0604, 0.5], sun: [0xa08a60, 0.35], pad: 44 };
THEMES.panic_mars = { ...THEMES.cydonia, sky: 0x060201, fog: 0x100604, hemi: [0x8a5a48, 0x0a0402, 0.5], sun: [0xa06a50, 0.35], pad: 44 };
THEMES.panic_venus = { ...THEMES.cloudcity, sky: 0x2a1a08, fog: 0x5a3c18, hemi: [0xc8a070, 0x2a1808, 0.6], sun: [0xd0a060, 0.4], pad: 44 };
THEMES.panic_maldek = { ...THEMES.shardbelt, sky: 0x020106, fog: 0x08040e, hemi: [0x6a5a88, 0x06040a, 0.5], sun: [0x8a7aa8, 0.35], pad: 44 };
THEMES.panic_orion = { ...THEMES.docks, sky: 0x010206, fog: 0x04060e, hemi: [0x5a6a98, 0x04060a, 0.5], sun: [0x7a8ab0, 0.35], pad: 44 };
THEMES.panic_saturn = { ...THEMES.ringcourt, sky: 0x010206, fog: 0x05060c, hemi: [0x6a7088, 0x05060a, 0.5], sun: [0x8a90a8, 0.35], pad: 44 };
// (the dying red giant: a dull ember sun, so the warm pools read over its frost)
// (Vega: a bright blue-white sun, so the strings' gold reads over it)
// (Arcturus: a huge orange sun, so the healing pools' teal reads over it)
THEMES.plasma_arcturus = { ...THEMES.plasma, sky: 0x1a0a06, fog: 0x3a1e14, ground: [0x3a2418, 0x7a5236], accent: 0x8affd8, hemi: [0xffe8d8, 0x1a0c08, 1.0], sun: [0xffc090, 1.18], plasma: { lane: [0.45, 0.22, 0.1], hot: [1.0, 0.8, 0.55], loop: [1.0, 0.62, 0.35] } };
THEMES.memory_arcturus = { ...THEMES.mendsteps, sky: 0x0e0a0a, fog: 0x2a2424, hemi: [0xe8e4e0, 0x24201e, 2.2], sun: [0xf4ece4, 2.1], memory: true, memoryOf: 'mendsteps', pad: 45 };
// (Antares: a vast red giant, so the flares' orange and the breath's rings read over it)
THEMES.plasma_antares = { ...THEMES.plasma, sky: 0x1a0604, fog: 0x3a120a, ground: [0x3a1e16, 0x7a4a36], accent: 0xffb04a, hemi: [0xffe0d0, 0x1a0806, 1.0], sun: [0xff9a78, 1.18], plasma: { lane: [0.5, 0.16, 0.08], hot: [1.0, 0.72, 0.45], loop: [1.0, 0.46, 0.26] } };
THEMES.memory_antares = { ...THEMES.emberfields, sky: 0x0e0a0a, fog: 0x2a2424, hemi: [0xe8e4e0, 0x24201e, 2.2], sun: [0xf4ece4, 2.1], memory: true, memoryOf: 'emberfields', pad: 45 };
THEMES.plasma_lyra = { ...THEMES.plasma, sky: 0x080a1e, fog: 0x1a1e40, ground: [0x1e2048, 0x464a8a], accent: 0xffd8a0, hemi: [0xe8eeff, 0x0c0e28, 1.0], sun: [0xdce8ff, 1.2], plasma: { lane: [0.2, 0.22, 0.45], hot: [0.92, 0.94, 1.0], loop: [0.8, 0.82, 1.0] } };
THEMES.memory_lyra = { ...THEMES.vegashore, sky: 0x0c0a12, fog: 0x26242e, hemi: [0xe4e4ec, 0x22202a, 2.2], sun: [0xf0eef4, 2.1], memory: true, memoryOf: 'vegashore', pad: 45 };
THEMES.panic_arcturus = { ...THEMES.healheart, sky: 0x060204, fog: 0x0e060a, hemi: [0x8a6a7a, 0x060204, 0.5], sun: [0xa88a98, 0.35], pad: 44 };
THEMES.panic_antares = { ...THEMES.emberfields, sky: 0x060302, fog: 0x0e0806, hemi: [0x8a7064, 0x060302, 0.5], sun: [0xa88878, 0.35], pad: 44 };
THEMES.panic_lyra = { ...THEMES.harpofvega, sky: 0x020206, fog: 0x06060e, hemi: [0x6a6a8a, 0x020206, 0.5], sun: [0x8a8aa8, 0.35], pad: 44 };
THEMES.plasma_draco = { ...THEMES.plasma, sky: 0x1a0808, fog: 0x3a1e1e, ground: [0x3a2a2a, 0x7a5a52], accent: 0xffa860, hemi: [0xffe0d0, 0x1a0c0c, 1.0], sun: [0xffb090, 1.15], plasma: { lane: [0.4, 0.16, 0.12], hot: [1.0, 0.7, 0.5], loop: [1.0, 0.55, 0.4] } };
THEMES.memory_draco = { ...THEMES.frostgate, sky: 0x0e0a0c, fog: 0x2a2428, hemi: [0xe0e4e8, 0x22202a, 2.2], sun: [0xf0e8e4, 2.1], memory: true, memoryOf: 'frostgate', pad: 45 };
THEMES.panic_draco = { ...THEMES.coldthrone, sky: 0x020404, fog: 0x040a08, hemi: [0x5a7a6a, 0x020404, 0.5], sun: [0x8aa898, 0.35], pad: 44 };
THEMES.panic_sirius = { ...THEMES.stillreef, sky: 0x01040a, fog: 0x020a10, hemi: [0x4a7a88, 0x02060a, 0.5], sun: [0x6a9aa8, 0.35], pad: 44 };
THEMES.panic_pleiades = { ...THEMES.mirrorspires, sky: 0x01020a, fog: 0x04061a, hemi: [0x5a6aa0, 0x04060e, 0.5], sun: [0x7a8ac0, 0.35], pad: 44 };
THEMES.panic_nibiru = { ...THEMES.redwastes, sky: 0x040101, fog: 0x0c0403, hemi: [0x805048, 0x0a0403, 0.5], sun: [0xa06050, 0.35], pad: 44 };
THEMES.memory_moon = { ...THEMES.farside, sky: 0x04050a, fog: 0x10121a, hemi: [0xc4cadc, 0x1c1e26, 1.15], sun: [0xe0e6f2, 1.3], memory: true, memoryOf: 'farside', pad: 44 };

// Hidden places: each open home world hides some under the fog of its map. They show only once
// you fly over them. A mission site (rescue, lair) becomes a stage you can play; a sanctum is a
// ring puzzle with a gift. The Moon Well shows itself only while the Moon shines on it.
export const HIDDEN = {
  earth: [
    { id: 'ER', kind: 'rescue', name: 'The Lost Expedition', ll: [72, -40] },
    { id: 'EL', kind: 'lair', name: "The Warlord's Lair", ll: [43, 105] },
    { id: 'seed', kind: 'sanctum', name: 'Sanctum of the Seed', ll: [-25, 131], color: '#b08aff', rings: 3, steps: 6, couple: 1, reward: 80,
      lore: 'A circle of red stone in the desert. Under it, the Seed of Life waits to be woken: turn its rings until every light points to the gate.',
      gift: 'The light reaches you from 15% further', pow: { magnet: 0.15 } },
    { id: 'well', kind: 'well', name: 'The Moon Well', ll: [-16, -69], night: true, color: '#dfe8ff', rings: 4, steps: 8, couple: 1, reward: 120,
      lore: 'A silver lake high in the mountains. When the Moon stands over it, the water remembers the sky.',
      gift: 'You move 5% faster', pow: { speed: 0.05 } },
    // (every world hides a panic stage too: panic.js gives each its own hunter and its own rule)
    { id: 'EP', kind: 'panic', name: 'The Tomb Under the Sand', ll: [24, 3] },
  ],
  mars: [
    { id: 'MP', kind: 'panic', name: 'The Buried Hive', at: [0.6, 0.55] },
    { id: 'MR', kind: 'rescue', name: 'The Resin Fields', at: [-0.72, -0.05] },
    { id: 'ML', kind: 'lair', name: 'The Brood Pit', at: [0.62, -0.62] },
    { id: 'pyramid', kind: 'sanctum', name: 'The Buried Pyramid', at: [-0.55, 0.62], color: '#ff9a5a', rings: 4, steps: 6, couple: 2, reward: 150,
      lore: 'Its tip still shows above the red dust. The Mantid never found the way in. The rings in its door are older than the hive.',
      gift: '+5% power in every battle', pow: { dmg: 0.05 } },
  ],
  // (every freed world keeps one sanctum of its own, each harder than the last, each with its gift)
  moon: [
    { id: 'LP', kind: 'panic', name: 'The Dark Side', ll: [58, -140] },
    { id: 'LR', kind: 'rescue', name: 'The Sleeping Hall', ll: [60, 100] },
    { id: 'LL', kind: 'lair', name: 'The Harvester’s Hangar', ll: [-30, 117] },
    { id: 'mirror', kind: 'sanctum', name: 'The Silent Mirror', ll: [-52, 128], color: '#dfe8ff', rings: 4, steps: 7, couple: 1, reward: 160,
      lore: 'A lake of black glass on the far side, where the Greys never look. Its rings once turned the Moon’s light back toward the Earth.',
      gift: 'The light reaches you from 10% further', pow: { magnet: 0.1 } },
  ],
  venus: [
    { id: 'VP', kind: 'panic', name: 'The Smothering Fog', at: [0.6, -0.7] },
    { id: 'VR', kind: 'rescue', name: 'The Cages of Ishtar', at: [-0.7, 0.65] },
    { id: 'VL', kind: 'lair', name: 'The Gilded Vault', at: [0.75, 0.1] },
    { id: 'shrine', kind: 'sanctum', name: 'The Veiled Shrine', at: [-0.6, -0.55], color: '#ffc68a', rings: 4, steps: 8, couple: 2, reward: 180,
      lore: 'Under the cloud floor an old shrine of the Sentinels still hums with heat. Its rings tuned the towers before the Syndicate came.',
      gift: '+4% power in every battle', pow: { dmg: 0.04 } },
  ],
  maldek: [
    { id: 'BP', kind: 'panic', name: 'The Grave of Maldek', at: [0.3, 0.7] },
    // (isle: the map raises a shard under it; there was no land near either place)
    { id: 'BR', kind: 'rescue', name: 'The Sleeping Ark', at: [0.62, -0.55], isle: true },
    { id: 'BL', kind: 'lair', name: 'The Mourning Deep', at: [-0.65, 0.5], isle: true },
    { id: 'heart', kind: 'sanctum', name: 'The Heart Shard', at: [-0.43, -0.3], color: '#c9b6ff', rings: 5, steps: 8, couple: 2, reward: 200,
      lore: 'The largest shard still holds a piece of the world’s heart. Turn its rings and it beats once more, for you.',
      gift: '+12 health in every battle', pow: { hpAdd: 12 } },
  ],
  orion: [
    { id: 'OP', kind: 'panic', name: 'The Cold Hold', at: [0.7, -0.6] },
    { id: 'OR', kind: 'rescue', name: 'The Prison Convoy', at: [-0.6, 0.6] },
    { id: 'OL', kind: 'lair', name: 'The Magister’s Court', at: [0.75, 0.2] },
    { id: 'chart', kind: 'sanctum', name: 'The Star Chart', at: [-0.55, -0.55], color: '#9fb8ff', rings: 5, steps: 9, couple: 3, reward: 220,
      lore: 'The Syndicate charted every road between the stars on one great disc. Set its rings true and the roads open to you instead.',
      gift: 'Your Light Step is ready 8% sooner', pow: { step: 0.08 } },
  ],
  // (Saturn's map is mostly sea: each stands on land, with an isle of its own to be sure)
  saturn: [
    { id: 'SP', kind: 'panic', name: 'The Silent Rings', at: [0.2, -0.88], isle: true },
    { id: 'SR', kind: 'rescue', name: 'The Methane Cages', at: [0.45, 0.85], isle: true },
    { id: 'SL', kind: 'lair', name: 'The Eye of the Hexagon', at: [-0.5, -0.12], isle: true },
    { id: 'harmony', kind: 'sanctum', name: 'The Harmony of the Rings', at: [-0.42, 0.5], isle: true, color: '#d8e4ff', rings: 5, steps: 10, couple: 3, reward: 240,
      lore: 'Under the Ring-Court lies the Council’s oldest instrument: rings of ice that once sang each vote out to every world. Set them in tune and they sing for you.',
      gift: '+15 health in every battle', pow: { hpAdd: 15 } },
  ],
  nibiru: [
    { id: 'NP', kind: 'panic', name: 'The Starless Waste', at: [0.5, 0.62], isle: true },
    { id: 'NR', kind: 'rescue', name: 'The Iron Pens', at: [-0.62, -0.55], isle: true },
    { id: 'NL', kind: 'lair', name: 'The Ember Forge', at: [0.78, 0.12], isle: true },
    { id: 'orrery', kind: 'sanctum', name: 'The Iron Orrery', at: [-0.15, 0.78], isle: true, color: '#ff9a6a', rings: 6, steps: 10, couple: 3, reward: 260,
      lore: 'The Wanderer Lords steered their world through the dark with an orrery of iron. Turn its rings true and it steers by your light instead.',
      gift: '+5% power in every battle', pow: { dmg: 0.05 } },
  ],
  // (the Pleiades' four on its isles the stages left: Taygete, Merope, Celaeno, Sterope)
  pleiades: [
    { id: 'PP', kind: 'panic', name: 'The Hall of Mirrors', at: [0.05, -0.66], isle: true },
    { id: 'PR', kind: 'rescue', name: 'The Mirror Cells', at: [0.5, 0.5], isle: true },
    { id: 'PL', kind: 'lair', name: 'The First Counterfeit', at: [-0.5, 0.5], isle: true },
    { id: 'loom', kind: 'sanctum', name: 'The Loom of Light', at: [0.08, 0.72], isle: true, color: '#9fc4ff', rings: 6, steps: 11, couple: 3, reward: 280,
      lore: 'On Sterope the Sisters wove their light into a loom of crystal rings. The false light never learned to copy it. Turn its rings true and it weaves for you.',
      gift: 'Your Light Step is ready 10% sooner', pow: { step: 0.1 } },
  ],
  // (Lyra's four on its isles the stages left: the First Harbour, the Silencer's Hall, the Silent Choir, the
  // Hall of Strings)
  // (Arcturus's four on its isles the stages left: the Infirmary Cells, the Abbot's Crypt, the Quarantine Hall, the
  // First Remedy)
  arcturus: [
    { id: 'AP', kind: 'panic', name: 'The Quarantine Hall', at: [-0.05, 0.06], isle: true },
    { id: 'AR', kind: 'rescue', name: 'The Infirmary Cells', at: [-0.5, 0.35], isle: true },
    { id: 'AL', kind: 'lair', name: 'The Abbot’s Crypt', at: [0.55, 0.45], isle: true },
    { id: 'remedy', kind: 'sanctum', name: 'The First Remedy', at: [-0.5, -0.4], isle: true, color: '#8affd8', rings: 6, steps: 12, couple: 3, reward: 320,
      lore: 'Under the oldest temple the first healers kept a remedy in six rings of glass, one for every hurt the dome had known. The fever never found it. Turn its rings true and the first remedy runs in you.',
      gift: '+10% health in every battle', pow: { hp: 0.1 } },
  ],
  // (Antares's four on its isles the stages left: the Ash Shelters, the Slag Throne, the Dark Hold, the Last Ember)
  antares: [
    { id: 'GP', kind: 'panic', name: 'The Dark Hold', at: [-0.05, 0.06], isle: true },
    { id: 'GR', kind: 'rescue', name: 'The Ash Shelters', at: [-0.5, 0.35], isle: true },
    { id: 'GL', kind: 'lair', name: 'The Slag Throne', at: [0.55, 0.45], isle: true },
    { id: 'lastember', kind: 'sanctum', name: 'The Last Ember', at: [-0.5, -0.4], isle: true, color: '#ffb04a', rings: 6, steps: 12, couple: 3, reward: 320,
      lore: 'Before the star began to die, its keepers caught one ember of its first fire in six rings of basalt and copper, and carried it out to the shelf where it could never go out. Turn its rings true and that first fire runs in you.',
      gift: '+8% power in every battle', pow: { dmg: 0.08 } },
  ],
  lyra: [
    { id: 'HP', kind: 'panic', name: 'The Silent Choir', at: [-0.05, 0.08], isle: true },
    { id: 'HR', kind: 'rescue', name: 'The First Harbour', at: [-0.5, 0.35], isle: true },
    { id: 'HL', kind: 'lair', name: 'The Silencer’s Hall', at: [0.55, 0.45], isle: true },
    { id: 'chord', kind: 'sanctum', name: 'The Lost Chord', at: [-0.5, -0.4], isle: true, color: '#ffd8a0', rings: 6, steps: 12, couple: 3, reward: 310,
      lore: 'In the Hall of Strings the first travellers kept a chord of six stone rings, one for every route home. The Coalition never found it. Turn its rings true and the harp’s first chord rings in you.',
      gift: '+15 health in every battle', pow: { hpAdd: 15 } },
  ],
  // (Draco's four on its isles the stages left: the Hatcheries, the War-Forges, the Signal Well, Shed Skins)
  draco: [
    { id: 'DP', kind: 'panic', name: 'The Signal Well', at: [-0.05, 0.05], isle: true },
    { id: 'DR', kind: 'rescue', name: 'The Hatcheries', at: [-0.5, 0.25], isle: true },
    { id: 'DL', kind: 'lair', name: 'The War-Forges', at: [0.55, 0.4], isle: true },
    { id: 'coil', kind: 'sanctum', name: 'The Coil of Thuban', at: [-0.5, -0.4], isle: true, color: '#7affd8', rings: 6, steps: 12, couple: 3, reward: 300,
      lore: 'Where the old skins are shed, the first Draco kept a coil of stone rings turned to Thuban, the pole star they came from. The Sovereign forgot it when the cold signal took him. Turn its rings true and the old warmth comes back to your blows.',
      gift: '+5% power in every battle', pow: { dmg: 0.05 } },
  ],
  // (Sirius's four on its isles the stages left: the Tide Pens, the Warden Gate, the Singing Caves,
  // Sirius A Peak)
  sirius: [
    { id: 'TP', kind: 'panic', name: 'The Singing Caves', at: [0.5, 0.5], isle: true },
    { id: 'TR', kind: 'rescue', name: 'The Tide Pens', at: [0.08, 0.72], isle: true },
    { id: 'TL', kind: 'lair', name: 'The Gate-Warden', at: [-0.5, 0.5], isle: true },
    { id: 'chorus', kind: 'sanctum', name: 'The Tide Chorus', at: [0.05, -0.68], isle: true, color: '#4fd8d0', rings: 6, steps: 11, couple: 3, reward: 290,
      lore: 'On Sirius A Peak the Tide Singers kept a chorus of stone rings, one for every tide of the year. Sung true, the sea answered. The Syndicate never learned the song. Turn its rings true and the tide moves with you.',
      gift: 'You move 5% faster in every battle', pow: { speed: 0.05 } },
  ],
};

// Each world's own sky: its suns and its moons (up to three of each), how they move, how dark its
// night is. dance: (none) the figure of eight · 'pair' two suns circling each other along the eight ·
// 'trio' three suns turning in a triangle along it · 'belt' three suns in a row, sweeping like a clock hand.
// A moon with a ring keeps its own circle (ring: its radius, as a share of the world; speed: how fast);
// one without follows the eight, opposite the suns.
export const SKIES = {
  default: { suns: [{}], moons: [{}] },
  earth: { suns: [{ name: 'Sun' }], moons: [{ name: 'Moon' }], night: 0.3, note: 'One sun and the Moon, chasing each other round a figure of eight' },
  mars: {
    suns: [{ name: 'Sun', col: 0xffcf8a, size: 0.72 }],
    moons: [{ name: 'Phobos', col: 0xd8cbbf, size: 0.42, ring: 0.3, speed: 1.7 }, { name: 'Deimos', col: 0xe6dcd2, size: 0.32, ring: 0.55, speed: 0.55 }],
    night: 0.3, note: 'A small, far sun · two little moons racing round it, Phobos and Deimos',
  },
  venus: { suns: [{ name: 'Sun', col: 0xfff0c8, size: 1.3, haze: true }], moons: [], night: 0.5, note: 'One great hazy sun behind the clouds · no moon at all' },
  saturn: {
    suns: [{ name: 'Sun', col: 0xfff2d8, size: 0.55 }],
    moons: [{ name: 'Titan', col: 0xffc27a, size: 0.66, ring: 0.42, speed: 0.5 }, { name: 'Enceladus', col: 0xf2fbff, size: 0.34, ring: 0.24, speed: 1.3 }, { name: 'Rhea', size: 0.42, ring: 0.62, speed: 0.3 }],
    night: 0.32, note: 'A far, small sun · a crowd of moons, golden Titan the largest',
  },
  maldek: { suns: [{ name: 'Sun', col: 0xffd38a, size: 0.9 }], moons: [], night: 0.24, note: 'One sun · its moon broke apart with it, long ago' },
  pleiades: {
    suns: [{ name: 'Alcyone', col: 0xbcd8ff, size: 0.95 }, { name: 'Maia', col: 0xd4e6ff, size: 0.72 }, { name: 'Electra', col: 0xa8ccff, size: 0.62 }],
    dance: 'trio', moons: [], night: 0.36, note: 'Three blue suns of the Seven Sisters, turning together · no moon',
  },
  sirius: {
    suns: [{ name: 'Sirius A', col: 0xdcefff, size: 1.3 }, { name: 'Sirius B', col: 0xffffff, size: 0.4 }],
    dance: 'pair', moons: [], night: 0.3, note: 'Twin suns: a bright giant and the white dwarf circling it · no moon',
  },
  orion: {
    suns: [{ name: 'Alnitak', col: 0xc4d8ff, size: 0.75 }, { name: 'Alnilam', col: 0xb4ccff, size: 0.88 }, { name: 'Mintaka', col: 0xd0e0ff, size: 0.7 }],
    dance: 'belt', moons: [{ name: 'Moon', size: 0.4, ring: 0.5, speed: 0.45 }], night: 0.26, note: 'The three suns of the Belt in a row, sweeping the land · one small moon',
  },
  draco: { suns: [{ name: 'Red giant', col: 0xff6a40, size: 1.7 }], moons: [{ name: 'Blood moon', col: 0xff9a8a, size: 0.6 }], night: 0.22, note: 'A swollen red sun · a blood-red moon' },
  arcturus: {
    suns: [{ name: 'Arcturus', col: 0xffa860, size: 1.6 }],
    moons: [{ name: 'Healer’s moon', col: 0xd8fff2, size: 0.45, ring: 0.42, speed: 0.6 }],
    night: 0.26, note: 'A huge orange giant · one pale healer’s moon',
  },
  antares: {
    suns: [{ name: 'Antares', col: 0xff4a2a, size: 2.2 }],
    moons: [{ name: 'Antares B', col: 0xbfd8ff, size: 0.42, ring: 0.45, speed: 0.5 }],
    night: 0.2, note: 'A vast dying red giant · its small blue-white companion',
  },
  lyra: {
    suns: [{ name: 'Vega', col: 0xd8e6ff, size: 1.0 }],
    moons: [{ name: 'First moon', size: 0.5, ring: 0.36, speed: 0.9 }, { name: 'Second moon', col: 0xe8d8ff, size: 0.4, ring: 0.6, speed: 0.4 }],
    night: 0.3, note: 'Bright blue Vega · two moons',
  },
  nibiru: { suns: [], moons: [{ name: 'Ember moon', col: 0xff8c6a, size: 1.0 }], night: 0.16, note: 'No sun at all: a wanderer lit only by its ember moon' },
};

export const MISSIONS = {
  E1: {
    id: 'E1', world: 'earth', num: 1, tier: 1, name: 'Giza at Night', theme: 'giza', hpMul: 1.0,
    brief: 'The Draco are landing at the pyramids. Hold the plateau.',
    // the opening shot, until the stage is first won: low across the plateau to the pyramids and the
    // moon, then up and in to the battle (see Mission.updateCamera); without it the view drops from above
    reveal: { dur: 4.2, hold: 0.9, dist: 3.4, pitch: 0.16, north: 30, lookY: 9 },
    // the world fights with you: the gems' light fills the pyramids, then their tips strike the swarm (strike.js;
    // this stage's own pace)
    // (half full at the start, so the first strike comes about 15 s into the fight, while the first minute is
    // still deciding whether a new player stays; then every 10-15 s. Measured on a PC run, Dec 2026)
    strike: { start: 0.5, need: 16, grow: 1.45, max: 140 },
    obj: { type: 'survive', time: 150, boss: 'warlord' }, goal: 'Survive 2:30, then defeat the Warlord',
    mini: { at: 75, kind: 'warlord' },
    waves: [
      { t: 0, rate: 1.1, mix: { scaleling: 1 } },
      { t: 20, rate: 1.7, mix: { scaleling: 0.75, swarmer: 0.12, drone: 0.13 } },
      { t: 45, rate: 2.2, mix: { scaleling: 0.6, swarmer: 0.12, spitter: 0.13, drone: 0.15 } },
      { t: 75, rate: 2.5, mix: { scaleling: 0.55, swarmer: 0.12, spitter: 0.12, brute: 0.08, drone: 0.13 } },
      { t: 110, rate: 3.1, mix: { scaleling: 0.42, swarmer: 0.12, spitter: 0.11, flamer: 0.07, exploder: 0.08, brute: 0.1, drone: 0.1 } },
    ],
    portals: [[[-24, -10], [22, 14]], [[12, -26], [-14, 24]]],
    events: [
      { t: 38, type: 'runner' },
      { t: 45, type: 'ring', enemy: 'scaleling', count: 18 },
      { t: 68, type: 'meteors' },
      { t: 90, type: 'ring', enemy: 'scaleling', count: 26 },
      { t: 100, type: 'gemrain' },
      { t: 118, type: 'runner' },
      { t: 128, type: 'pack', enemy: 'brute', count: 5 },
    ],
  },
  E2: {
    id: 'E2', world: 'earth', num: 2, tier: 2, name: 'The Antarctic Gate', theme: 'ice', hpMul: 1.2, requires: 'E1',
    brief: 'An ancient beacon wakes under the ice. Keep it alive.',
    obj: { type: 'defend', time: 120, beacon: 1100, boss: 'abductor' }, goal: 'Defend the beacon, then stop the Abductor', raiders: 0.18,
    mini: { at: 58, kind: 'abductor' },
    waves: [
      { t: 0, rate: 1.3, mix: { scaleling: 0.75, drone: 0.25 } },
      { t: 30, rate: 2.2, mix: { scaleling: 0.5, drone: 0.22, guard: 0.15, splitter: 0.13 } },
      { t: 65, rate: 2.4, mix: { scaleling: 0.36, drone: 0.18, guard: 0.14, splitter: 0.14, exploder: 0.08, flamer: 0.1 } },
      { t: 95, rate: 3.1, mix: { scaleling: 0.35, drone: 0.2, guard: 0.15, splitter: 0.15, exploder: 0.1, brute: 0.05 } },
    ],
    portals: [[[-20, -16], [20, 16]]],
    pods: 4,
    events: [
      { t: 12, type: 'pod' },
      { t: 38, type: 'pod' },
      { t: 40, type: 'ring', enemy: 'scaleling', count: 20 },
      { t: 52, type: 'runner' },
      { t: 64, type: 'pod' },
      { t: 78, type: 'gemrain' },
      { t: 80, type: 'pack', enemy: 'brute', count: 4 },
      { t: 90, type: 'pod' },
      { t: 105, type: 'ring', enemy: 'scaleling', count: 28 },
    ],
  },
  E3: {
    id: 'E3', world: 'earth', num: 3, tier: 3, name: 'Atlantis Rising', theme: 'atlantis', hpMul: 1.45, requires: 'E1',
    brief: 'The mothership hangs over the drowned city. Bring it down.',
    obj: { type: 'boss', at: 45 }, goal: 'Destroy the mothership',
    waves: [
      { t: 0, rate: 1.6, mix: { scaleling: 0.55, swarmer: 0.15, spitter: 0.15, drone: 0.15 } },
      { t: 25, rate: 2.5, mix: { scaleling: 0.3, swarmer: 0.14, spitter: 0.13, splitter: 0.13, guard: 0.1, brute: 0.08, flamer: 0.12 } },
      { t: 45, rate: 0.9, mix: { scaleling: 0.45, swarmer: 0.2, spitter: 0.2, drone: 0.15 } },
    ],
    portals: [[[-22, 10], [22, -10]], [[0, -27], [0, 27]]],
    events: [
      { t: 18, type: 'meteors' },
      { t: 30, type: 'ring', enemy: 'scaleling', count: 22 },
      { t: 34, type: 'runner' },
    ],
  },
  // ---- challenges: ways to earn, outside the journey (no stars, they do not count toward the Source)
  VAULT: {
    id: 'VAULT', world: 'earth', num: 0, tier: 2, mode: 'vault', name: 'Crystal Vault', theme: 'giza', hpMul: 1.0, requires: 'E1',
    brief: 'A Draco treasure hold, cracked open. Gilded drones everywhere: break them for crystals.',
    obj: { type: 'survive', time: 90 }, goal: 'Survive 1:30 · gilded drones burst into crystals',
    waves: [
      { t: 0, rate: 1.4, mix: { scaleling: 0.8, swarmer: 0.2 } },
      { t: 30, rate: 2.2, mix: { scaleling: 0.55, swarmer: 0.15, drone: 0.15, brute: 0.15 } },
      { t: 60, rate: 2.9, mix: { scaleling: 0.45, swarmer: 0.15, spitter: 0.12, brute: 0.13, exploder: 0.15 } },
    ],
    portals: [[[-24, -10], [22, 14]], [[12, -26], [-14, 24]]],
    events: [4, 9, 14, 19, 24, 29, 34, 39, 44, 49, 54, 59, 64, 69, 74, 79, 84].map((t) => ({ t, type: 'runner' })).concat([{ t: 30, type: 'gemrain' }, { t: 62, type: 'gemrain' }]),
  },
  RUSH: {
    id: 'RUSH', world: 'earth', num: 0, tier: 3, mode: 'rush', name: 'Boss Rush', theme: 'atlantis', hpMul: 1.3, requires: 'E3',
    brief: 'Three guardians, one after another. No rest between them.',
    // no duels here: the bosses come back to back, so the swarm between them is where the hero grows
    obj: { type: 'rush', bosses: ['warlord', 'abductor', 'mothership'], duel: false }, goal: 'Defeat three bosses back to back',
    waves: [
      { t: 0, rate: 1.0, mix: { scaleling: 0.7, swarmer: 0.3 } },
      { t: 70, rate: 1.4, mix: { scaleling: 0.5, swarmer: 0.2, drone: 0.15, spitter: 0.15 } },
    ],
    portals: [[[-22, 10], [22, -10]], [[0, -27], [0, 27]]],
    events: [],
  },
  // the Daily Challenge: one endless run for every player, new each day (UTC). Its place, foes,
  // guardians, events and two twists come from the date: see dailyDef() below
  DAILY: {
    id: 'DAILY', world: 'earth', num: 0, tier: 3, mode: 'daily', name: 'Daily Challenge', theme: 'giza', hpMul: 1.2, requires: 'E1',
    brief: 'The same endless run for every Lightworker today. How long can you hold?',
    obj: { type: 'endless', first: 100, every: 85, bosses: ['warlord', 'abductor', 'mothership'] },
    goal: 'Hold out as long as you can · a guardian comes every minute and a half',
    waves: [{ t: 0, rate: 1.2, mix: { scaleling: 1 } }],
    portals: [[[-22, 10], [22, -10]], [[0, -27], [0, 27]]],
    events: [],
  },
  // Endless: no end but the hero's. Curses chosen before the run make it harder and pay more
  ENDLESS: {
    id: 'ENDLESS', world: 'earth', num: 0, tier: 3, mode: 'endless', name: 'Endless', theme: 'giza', hpMul: 1.2, requires: 'E3',
    brief: 'No end but yours. Choose your curses, then hold out as long as you can.',
    obj: { type: 'endless', first: 120, every: 90, bosses: ['warlord', 'abductor', 'mothership'] },
    goal: 'Hold out as long as you can · a guardian every minute and a half',
    waves: [{ t: 0, rate: 1.2, mix: { scaleling: 1 } }],
    portals: [[[-22, 10], [22, -10]], [[0, -27], [0, 27]]],
    events: [],
  },
  // the solstice event (EVENTS): midwinter at the old stones. Light five sun-fires before the dark closes in,
  // then the dawn and the one who rode the night (solstice.js). Not a journey stage: it pays no stars to a world
  NIGHT: {
    id: 'NIGHT', world: 'earth', num: 0, tier: 3, mode: 'event', name: 'The Longest Night', theme: 'midwinter', hpMul: 1.2, requires: 'E1',
    brief: 'Midwinter at the old stones. The Draco ride the longest night to put out the dome\u2019s sun. Light the five sun-fires and bring back the dawn.',
    obj: { type: 'longnight', par: [170, 230], boss: 'warlord', bossName: 'THE NIGHT RIDER', bossSub: 'He rode in on the dark. Send him back into it.' },
    goal: 'Light the five sun-fires round the stones before the dark closes in, then face what rode the night \u00b7 \u2605\u2605\u2605 under 2:50',
    elites: ['scaleling', 'brute'],
    waves: [
      { t: 0, rate: 1.3, mix: { scaleling: 0.75, drone: 0.25 } },
      { t: 35, rate: 2.1, mix: { scaleling: 0.5, drone: 0.2, guard: 0.15, splitter: 0.15 } },
      { t: 80, rate: 2.6, mix: { scaleling: 0.4, drone: 0.18, guard: 0.14, splitter: 0.14, brute: 0.14 } },
      { t: 130, rate: 3.0, mix: { scaleling: 0.36, drone: 0.18, guard: 0.15, splitter: 0.14, brute: 0.1, exploder: 0.07 } },
    ],
    portals: [],
    events: [{ t: 30, type: 'gemrain' }, { t: 70, type: 'ring', enemy: 'scaleling', count: 22 }, { t: 115, type: 'runner' }, { t: 150, type: 'pack', enemy: 'brute', count: 6 }],
  },
  // ---- the luminaries: optional trials, open once their world is free (they do not count toward the Source)
  ES: {
    id: 'ES', world: 'earth', num: 1, tier: 3, trial: 'sun', name: 'Trial of the Sun', theme: 'sun', hpMul: 1.35, requires: 'E3',
    brief: "Inside Earth's sun the fire never rests. Run through its rings before the heat takes you.",
    obj: { type: 'survive', time: 75, boss: 'sentinel', par: [130, 170] }, goal: 'Slip through the rings of fire, then put out the Solar Sentinel · ★★★ under 2:10',
    shard: '+10% power in every battle', elites: ['flamer', 'flamer'], solar: true,
    waves: [
      { t: 0, rate: 1.3, mix: { flare: 0.4, flamer: 0.25, swarmer: 0.35 } },
      { t: 25, rate: 1.9, mix: { flare: 0.35, flamer: 0.3, exploder: 0.15, swarmer: 0.2 } },
      { t: 50, rate: 2.3, mix: { flare: 0.35, flamer: 0.3, exploder: 0.2, swarmer: 0.15 } },
    ],
    portals: [],
    events: [
      { t: 30, type: 'gemrain' },
      { t: 44, type: 'runner' },
    ],
  },
  EM: {
    id: 'EM', world: 'earth', num: 2, tier: 3, trial: 'moon', name: 'Mirror of the Moon', theme: 'moon', hpMul: 1.35, requires: 'E3',
    brief: 'In the Moon everything stands twice. At its heart your own reflection waits for you.',
    obj: { type: 'boss', at: 60, boss: 'shadow', arrive: 'YOUR SHADOW WAKES IN', label: 'Your Shadow' }, goal: 'Hold out a minute, then defeat your own Shadow',
    shard: '+15 health in every battle', elites: ['scaleling', 'brute'],
    waves: [
      { t: 0, rate: 1.3, mix: { scaleling: 0.6, spitter: 0.2, swarmer: 0.2 } },
      { t: 25, rate: 2.0, mix: { scaleling: 0.45, spitter: 0.2, splitter: 0.15, swarmer: 0.2 } },
      { t: 55, rate: 1.1, mix: { scaleling: 0.6, spitter: 0.2, swarmer: 0.2 } },
    ],
    portals: [[[-22, 0], [22, 0]]],
    events: [
      { t: 20, type: 'ring', enemy: 'scaleling', count: 20 },
      { t: 35, type: 'runner' },
      { t: 48, type: 'gemrain' },
    ],
  },
  // ---- the special stages: inside the dome's own sun and inside Sol. Each plays by a rule found
  // nowhere else, the hero takes an ascended form there, and each pays a lasting gift on its first
  // win (they do not count toward the Source)
  CS: {
    id: 'CS', world: 'core', num: 1, tier: 2, special: 'sun', name: 'The Photon Storm', theme: 'plasma', hpMul: 1.25, requires: 'E1',
    brief: 'Inside the sun at the top of the dome, light is born. Gather it while plasma flares rake the floor.',
    obj: { type: 'photons', need: 40, par: [150, 200] }, goal: 'Gather 40 photons while plasma flares sweep the floor · ★★★ under 2:30',
    shard: '+8% move speed in every battle', form: 'solar', elites: ['flamer', 'flare'],
    waves: [
      { t: 0, rate: 1.2, mix: { flare: 0.45, swarmer: 0.35, flamer: 0.2 } },
      { t: 40, rate: 1.8, mix: { flare: 0.4, swarmer: 0.25, flamer: 0.2, exploder: 0.15 } },
      { t: 90, rate: 2.3, mix: { flare: 0.4, swarmer: 0.2, flamer: 0.25, exploder: 0.15 } },
    ],
    portals: [],
    events: [{ t: 55, type: 'gemrain' }, { t: 100, type: 'runner' }],
  },
  SH: {
    id: 'SH', world: 'sol', num: 1, tier: 2, special: 'sol', name: 'The Event Horizon', theme: 'blacksun', hpMul: 1.25, requires: 'E2',
    brief: 'Sol pulls at everything. Feed it the swarm until a black hole opens: it falls into the central sun, and a white hole carries you home.',
    obj: { type: 'cycle', feed: 60, photons: 20, wake: 30 }, goal: 'Feed the black sun 60 foes, fall through the black hole and gather 20 photons in the central sun, then come home through the white hole and outlast Sol\'s waking', start: [0, 16],
    shard: '+20 health in every battle', form: 'eclipse', elites: ['brute', 'scaleling'],
    waves: [
      { t: 0, rate: 1.5, mix: { scaleling: 0.6, swarmer: 0.25, drone: 0.15 } },
      { t: 35, rate: 2.1, mix: { scaleling: 0.45, swarmer: 0.25, brute: 0.1, drone: 0.2 } },
      { t: 80, rate: 2.6, mix: { scaleling: 0.4, swarmer: 0.25, brute: 0.12, spitter: 0.08, drone: 0.15 } },
    ],
    portals: [],
    events: [{ t: 40, type: 'ring', enemy: 'scaleling', count: 22 }, { t: 75, type: 'gemrain' }],
  },
  // ---- the end of the road: the Heart of Sol (opened once Nibiru is free). Every war in the dome
  // left its shadow, and the black sun drank them all; its heart is the dome's own. Hold off the
  // shadows of every war, then break it open: what is inside answers to the roads chosen at the
  // stars (ENDINGS, endingOf; main.js shows the ending)
  SOL: {
    id: 'SOL', world: 'sol', num: 2, tier: 17, special: 'heart', name: 'The Heart of Sol', theme: 'heartofsol', hpMul: 2.5, requires: 'N3', density: 5, // (the black sun's heart is the dome's own: as deep as the road has come)
    brief: 'Every war in the dome left its shadow, and Sol drank them all. They have wrapped its heart, the dome’s own, in a shroud, and it beats dim. Hold off the shadows of every war, then break the shroud. What you find inside answers to the roads you chose at the stars.',
    obj: { type: 'boss', at: 60, boss: 'solheart', arrive: 'THE SHROUD OF SOL WAKES IN', label: 'The Shroud of Sol' }, goal: 'Hold off the shadows of every war, then break the Shroud of Sol',
    shard: 'The ending your roads have earned', form: 'eclipse', mini: { at: 28, kind: 'warlord' }, elites: ['thrall', 'hunter'],
    waves: [
      { t: 0, rate: 1.65, mix: { scaleling: 0.3, mantling: 0.15, walker: 0.1, corsair: 0.1, shade: 0.15, swarmer: 0.2 } },
      { t: 28, rate: 2.3, mix: { scaleling: 0.2, hunter: 0.12, reaver: 0.18, thrall: 0.1, shade: 0.15, spitter: 0.1, exploder: 0.15 } },
      { t: 60, rate: 1.3, mix: { scaleling: 0.4, reaver: 0.2, shade: 0.2, swarmer: 0.2 } },
    ],
    portals: [[[-24, -10], [22, 14]]],
    events: [
      { t: 14, type: 'ring', enemy: 'shade', count: 18 },
      { t: 40, type: 'pack', enemy: 'thrall', count: 4 },
      { t: 48, type: 'runner' },
      { t: 80, type: 'gemrain' },
    ],
  },
  // ---- hidden stages: found under the fog of Earth's map (they do not count toward the Source)
  // the first panic stage: found under the mist of the Moon's map (HIDDEN.moon), never needed for the
  // story. No weapons, a hunter that cannot be killed, three sigils and a rift; Flee is always open
  LP: {
    id: 'LP', world: 'moon', num: 6, tier: 7, hidden: 'panic', name: 'The Dark Side', theme: 'panic_moon', hpMul: 1,
    brief: 'A panic stage. On the far side the Watcher walks in the dark, and nothing you carry can hurt it. Light the three sigils, then reach the rift. Flee whenever you want: what you carry out is yours.',
    obj: { type: 'panic', sigils: 3 }, goal: 'Light three sigils, reach the rift · no weapons · Flee any time',
    start: [0, 0],
    waves: [{ t: 0, rate: 0, mix: { creeper: 1 } }],
    portals: [], events: [],
  },
  // every other world's panic stage: each its own hunter and its own rule (panic.js)
  EP: {
    id: 'EP', world: 'earth', num: 6, tier: 3, hidden: 'panic', name: 'The Tomb Under the Sand', theme: 'panic_earth', hpMul: 1,
    brief: 'A panic stage. Deep under the desert lies a tomb, and a Draco stalker guards it. It hunts by sound: stand still and it loses you, and a Light Step is loud. Light the three torches, then climb the shaft of light. Flee whenever you want: what you carry out is yours.',
    obj: { type: 'panic', sigils: 3 }, goal: 'Light three torches, climb out · no weapons · Flee any time',
    start: [0, 0], waves: [{ t: 0, rate: 0, mix: { creeper: 1 } }], portals: [], events: [],
  },
  MP: {
    id: 'MP', world: 'mars', num: 6, tier: 5, hidden: 'panic', name: 'The Buried Hive', theme: 'panic_mars', hpMul: 1,
    brief: 'A panic stage. Under the red dust the Mantid hive goes down and down, and its Queen moves under the ground. When a red ring marks the dust round you, get out of it: she bursts up there. Light the three hive lamps, then take the tunnel up. Flee whenever you want.',
    obj: { type: 'panic', sigils: 3 }, goal: 'Light three hive lamps, take the tunnel up · no weapons · Flee any time',
    start: [0, 0], waves: [{ t: 0, rate: 0, mix: { creeper: 1 } }], portals: [], events: [],
  },
  VP: {
    id: 'VP', world: 'venus', num: 6, tier: 8, hidden: 'panic', name: 'The Smothering Fog', theme: 'panic_venus', hpMul: 1,
    brief: 'A panic stage. Below the cloud cities the fog is hot and thick, and the heat frightens too. The Veil Hound hunts in it, seen only as a shimmer: when the line of its strike flares, step aside. Light the three Sentinel lamps, then find the break in the cloud. Flee whenever you want.',
    obj: { type: 'panic', sigils: 3 }, goal: 'Light three Sentinel lamps, find the break in the cloud · no weapons · Flee any time',
    start: [0, 0], waves: [{ t: 0, rate: 0, mix: { creeper: 1 } }], portals: [], events: [],
  },
  BP: {
    id: 'BP', world: 'maldek', num: 6, tier: 9, hidden: 'panic', name: 'The Grave of Maldek', theme: 'panic_maldek', hpMul: 1,
    brief: 'A panic stage. In the deepest shard lies the grave of a world, and the Grieving Engine still mourns there. It is slow, but it drags you toward it: run against the pull, or stand in a lit grave light. Not every pair of eyes in the dark is real. Flee whenever you want.',
    obj: { type: 'panic', sigils: 3 }, goal: 'Light three grave lights, find the way out · no weapons · Flee any time',
    start: [0, 0], waves: [{ t: 0, rate: 0, mix: { creeper: 1 } }], portals: [], events: [],
  },
  OP: {
    id: 'OP', world: 'orion', num: 6, tier: 10, hidden: 'panic', name: 'The Cold Hold', theme: 'panic_orion', hpMul: 1,
    brief: 'A panic stage. Deep in a Syndicate ship is the hold where they kept their prisoners. The Jailer walks its rounds with a searchlight: be caught in its beam and it charges. Open the three cell locks, then reach the airlock. Flee whenever you want.',
    obj: { type: 'panic', sigils: 3 }, goal: 'Open three cell locks, reach the airlock · no weapons · Flee any time',
    start: [0, 0], waves: [{ t: 0, rate: 0, mix: { creeper: 1 } }], portals: [], events: [],
  },
  SP: {
    id: 'SP', world: 'saturn', num: 6, tier: 11, hidden: 'panic', name: 'The Silent Rings', theme: 'panic_saturn', hpMul: 1,
    brief: 'A panic stage. Deep in the rings, where no light from the Court reaches, the Shepherd keeps its flock of ice. It runs round and round on its own ring, and its ring creeps toward yours: step off it as the Shepherd comes round. Light the three Council lanterns, then reach the way up. Flee whenever you want.',
    obj: { type: 'panic', sigils: 3 }, goal: 'Light three Council lanterns, reach the way up · no weapons · Flee any time',
    start: [0, 0], waves: [{ t: 0, rate: 0, mix: { creeper: 1 } }], portals: [], events: [],
  },
  // ---- Inside the Star (Draco): Thuban, the old pole star the first Draco came from. Its beam climbs through
  // the cold signal's storm; its memory is the day the signal first came, taking the souls of the Draco one by
  // one; at its heart waits the cold itself
  DS1: {
    id: 'DS1', world: 'draco', inStar: 'draco', num: 1, tier: 15, name: 'The Ascent', theme: 'astral', hpMul: 1,
    brief: 'Draco’s light climbs to Thuban, the old pole star its first people came from. Run up the beam with no weapons: your light is your health. The cold signal’s storm blows across it, and shards of frost fall across the lanes.',
    obj: { type: 'ascent', time: 90, storm: true, debris: true }, goal: 'Run up the beam through the signal’s storm, past the falling frost',
    waves: [{ t: 0, rate: 0, mix: { scaleling: 1 } }], events: [], portals: [],
  },
  DS2: {
    id: 'DS2', world: 'draco', inStar: 'draco', num: 2, tier: 15, name: 'The Memory', theme: 'memory_draco', hpMul: 1, requires: 'DS1',
    brief: 'The star remembers the day the cold signal first came to Draco: it took the souls of its people one by one, and chained the ones who fought it. Lead the lost souls into the light before the signal takes them; a Light Step breaks a chain, and a freed soul counts twice.',
    obj: { type: 'memory', need: 15, time: 190, gate: [0, -8], keep: [[0, -8]], chains: true, tractor: true }, goal: 'Lead 15 lost souls into the light · a soul freed from its chains counts twice', start: [0, 10],
    waves: [{ t: 0, rate: 0, mix: { scaleling: 1 } }], events: [], portals: [],
  },
  DS3: {
    id: 'DS3', world: 'draco', inStar: 'draco', num: 3, tier: 15, name: 'The Bargain', theme: 'astral', hpMul: 1, requires: 'DS2',
    brief: 'At the heart of the star waits the shadow the war left in Draco: the cold itself, the signal’s first voice. Refuse it and break it in the light, or take its power, and face the old warmth of Thuban.',
    obj: { type: 'bargain', boss: 'sovereign', bossHp: 4.2, duel: false, levels: 13 }, goal: 'Refuse the cold and break it, or take its power and face the old warmth',
    waves: [{ t: 0, rate: 0, mix: { scaleling: 1 } }], events: [], portals: [],
  },
  // ---- Draco's dying sun (opened once the Sovereign has fallen)
  DSN: {
    id: 'DSN', world: 'draco', num: 1, tier: 17, trial: 'sun', lum: ['sun', 0], lumAll: true, twist: 'warmth', name: 'The Last Warmth', theme: 'plasma_draco', hpMul: 2.15, requires: 'D3',
    brief: 'Draco’s red giant is dying, and the cold signal has gone quiet. What warmth is left of it falls in three pools that drift over the frost: in them your blows strike harder and you mend, and a foe in one burns.',
    obj: { type: 'survive', time: 140, boss: 'warlord', bossName: 'THE LAST SCALE-LORD', bossHp: 0.5, bossScale: 1.05 }, goal: 'Survive 2:20 in the last warmth, then break the last Scale-Lord',
    shard: '+3% critical hit chance in every battle', gift: { crit: 0.03 }, elites: ['scaleguard', 'brute'],
    waves: [
      { t: 0, rate: 1.05, mix: { drakeling: 0.24, scaleguard: 0.06, scaleling: 0.44, swarmer: 0.26 } },
      { t: 45, rate: 1.47, mix: { drakeling: 0.24, scaleguard: 0.1, scaleling: 0.32, swarmer: 0.18, corsair: 0.16 } },
      { t: 95, rate: 1.9, mix: { drakeling: 0.22, scaleguard: 0.12, scaleling: 0.28, swarmer: 0.14, corsair: 0.14, brute: 0.1 } },
    ],
    portals: [], events: [{ t: 60, type: 'meteors' }],
  },
  // ---- Draco's hidden places
  DP: {
    id: 'DP', world: 'draco', num: 6, tier: 17, hidden: 'panic', name: 'The Signal Well', theme: 'panic_draco', hpMul: 1,
    brief: 'A panic stage. The cold signal goes down into the dark under the throne, and something blind lives there: the Hollow Wyrm, which hunts by it. When the signal pulses, it lunges.',
    obj: { type: 'panic', sigils: 3 }, goal: 'Light three warm stones, reach the way out · no weapons · Flee any time',
    start: [0, 0], waves: [{ t: 0, rate: 0, mix: { creeper: 1 } }], portals: [], events: [],
  },
  DR: {
    id: 'DR', world: 'draco', num: 4, tier: 16, hidden: 'rescue', name: 'The Hatcheries', theme: 'frostgate', hpMul: 2.0,
    brief: 'Not every Draco hatchling takes the cold signal. The ones that refuse it are shut in the Hatcheries’ cells until they do, or until the guard comes for them. Eight of them wait for you. Some go two at a time: choose.',
    obj: { type: 'rescue', need: 6 }, goal: 'Free at least 6 of the 8 hatchlings · ★★★ save all eight',
    pods: 8, podLife: 20, podGuard: { enemy: 'drakeling', count: 3 }, elites: ['scaleguard', 'guard'],
    waves: [
      { t: 0, rate: 1.4, mix: { drakeling: 0.26, scaleguard: 0.04, scaleling: 0.46, swarmer: 0.24 } },
      { t: 22, rate: 2.0, mix: { drakeling: 0.24, scaleguard: 0.06, scaleling: 0.32, corsair: 0.14, spitter: 0.1, swarmer: 0.14 } },
      { t: 48, rate: 2.4, mix: { drakeling: 0.22, scaleguard: 0.08, scaleling: 0.26, corsair: 0.14, spitter: 0.1, exploder: 0.2 } },
      { t: 70, rate: 2.7, mix: { drakeling: 0.22, scaleguard: 0.1, scaleling: 0.22, corsair: 0.14, spitter: 0.1, exploder: 0.12, guard: 0.1 } },
    ],
    portals: [[[-24, 12], [24, -12]]],
    events: [
      { t: 6, type: 'pod' }, { t: 17, type: 'pod' }, { t: 28, type: 'pod' }, { t: 30, type: 'pod' },
      { t: 34, type: 'ring', enemy: 'scaleling', count: 18 }, { t: 42, type: 'pod' }, { t: 46, type: 'runner' },
      { t: 53, type: 'pod' }, { t: 55, type: 'pod' }, { t: 60, type: 'meteors' },
      { t: 64, type: 'pack', enemy: 'scaleguard', count: 4 }, { t: 68, type: 'pod' },
    ],
  },
  DL: {
    id: 'DL', world: 'draco', num: 5, tier: 20, hidden: 'lair', name: 'The War-Forges', theme: 'scalespire', hpMul: 2.2,
    brief: 'In the War-Forges the Draco forge the arms their swarms carry to every world, and their champion keeps them burning with the cold flame. Break through the forges, and break the Forge-Champion, and no more blades go out.',
    obj: { type: 'boss', at: 50, boss: 'warlord', arrive: 'THE FORGE-CHAMPION COMES OUT', label: 'The Forge-Champion', bossName: 'THE FORGE-CHAMPION', bossHp: 0.55, bossScale: 1.15,
      bossSub: 'The champion of the War-Forges, keeper of the cold flame' },
    goal: 'Break through the War-Forges, then break the Forge-Champion',
    mini: { at: 22, kind: 'warlord' }, elites: ['scaleguard', 'guard'],
    waves: [
      { t: 0, rate: 1.4, mix: { drakeling: 0.3, scaleguard: 0.06, scaleling: 0.44, swarmer: 0.2 } },
      { t: 20, rate: 2.1, mix: { drakeling: 0.26, scaleguard: 0.1, scaleling: 0.28, corsair: 0.12, exploder: 0.08, guard: 0.16 } },
      { t: 50, rate: 1.2, mix: { drakeling: 0.34, scaleguard: 0.08, scaleling: 0.58 } },
    ],
    portals: [[[-26, 12], [25, 2]]],
    events: [
      { t: 12, type: 'ring', enemy: 'scaleling', count: 20 }, { t: 34, type: 'pack', enemy: 'scaleguard', count: 4 },
      { t: 40, type: 'runner' }, { t: 58, type: 'meteors' }, { t: 70, type: 'gemrain' },
    ],
  },
  TP: {
    id: 'TP', world: 'sirius', num: 6, tier: 16, hidden: 'panic', name: 'The Singing Caves', theme: 'panic_sirius', hpMul: 1,
    brief: 'A panic stage. In the Singing Caves the Tide Singers once sang the sea in and out. Now the tide comes and goes in the dark on its own, and something rides it: the Undertow, a drowned Syndicate diver that never stopped working. When the tide comes in, it surges.',
    obj: { type: 'panic', sigils: 3 }, goal: 'Light three song stones, reach the way up · no weapons · Flee any time',
    start: [0, 0], waves: [{ t: 0, rate: 0, mix: { creeper: 1 } }], portals: [], events: [],
  },
  TR: {
    id: 'TR', world: 'sirius', num: 4, tier: 15, hidden: 'rescue', name: 'The Tide Pens', theme: 'stillreef', hpMul: 1.95,
    brief: 'The Syndicate took the Tide Singers who would not stop singing: eight of them, shut in pens on the drained shore to be sold off-world, so the sea would have no one left to call it home. Now its divers are coming for them. Some go two at a time: choose.',
    obj: { type: 'rescue', need: 6 }, goal: 'Free at least 6 of the 8 Tide Singers · ★★★ save all eight',
    pods: 8, podLife: 20, podGuard: { enemy: 'leech', count: 3 }, elites: ['diver', 'guard'],
    waves: [
      { t: 0, rate: 1.4, mix: { leech: 0.3, diver: 0.06, scaleling: 0.44, swarmer: 0.2 } },
      { t: 22, rate: 2.0, mix: { leech: 0.28, diver: 0.08, scaleling: 0.3, corsair: 0.14, spitter: 0.1, swarmer: 0.1 } },
      { t: 48, rate: 2.4, mix: { leech: 0.26, diver: 0.1, scaleling: 0.24, corsair: 0.14, spitter: 0.1, exploder: 0.16 } },
      { t: 70, rate: 2.7, mix: { leech: 0.26, diver: 0.12, scaleling: 0.2, corsair: 0.14, spitter: 0.1, exploder: 0.1, guard: 0.08 } },
    ],
    portals: [[[-24, 12], [24, -12]]],
    events: [
      { t: 6, type: 'pod' }, { t: 17, type: 'pod' }, { t: 28, type: 'pod' }, { t: 30, type: 'pod' },
      { t: 34, type: 'ring', enemy: 'leech', count: 20 }, { t: 42, type: 'pod' }, { t: 46, type: 'runner' },
      { t: 53, type: 'pod' }, { t: 55, type: 'pod' }, { t: 60, type: 'meteors' },
      { t: 64, type: 'pack', enemy: 'diver', count: 4 }, { t: 68, type: 'pod' },
    ],
  },
  TL: {
    id: 'TL', world: 'sirius', num: 5, tier: 19, hidden: 'lair', name: 'The Gate-Warden', theme: 'drowneddocks', hpMul: 2.15,
    brief: 'The Syndicate fleet came to Sirius through one gate, and it left its warden there to keep the way open for the ships still coming. Break through the docks round the gate, and break the Gate-Warden, and no more ships come in.',
    obj: { type: 'boss', at: 50, boss: 'magister', arrive: 'THE GATE-WARDEN COMES OUT', label: 'The Gate-Warden', bossName: 'THE GATE-WARDEN', bossHp: 0.5, bossScale: 0.95,
      bossSub: 'The Syndicate officer who keeps the fleet’s way in open' },
    goal: 'Break through the docks round the gate, then break the Gate-Warden',
    mini: { at: 22, kind: 'warlord' }, elites: ['diver', 'guard'],
    waves: [
      { t: 0, rate: 1.4, mix: { leech: 0.34, diver: 0.08, scaleling: 0.42, swarmer: 0.16 } },
      { t: 20, rate: 2.1, mix: { leech: 0.3, diver: 0.1, scaleling: 0.26, corsair: 0.12, exploder: 0.08, guard: 0.14 } },
      { t: 50, rate: 1.2, mix: { leech: 0.4, diver: 0.08, scaleling: 0.52 } },
    ],
    portals: [[[-26, 12], [25, 2]]],
    events: [
      { t: 12, type: 'ring', enemy: 'leech', count: 22 }, { t: 34, type: 'pack', enemy: 'diver', count: 4 },
      { t: 40, type: 'runner' }, { t: 58, type: 'meteors' }, { t: 70, type: 'gemrain' },
    ],
  },
  PP: {
    id: 'PP', world: 'pleiades', num: 6, tier: 13, hidden: 'panic', name: 'The Hall of Mirrors', theme: 'panic_pleiades', hpMul: 1,
    brief: 'A panic stage. On Celaeno the false light keeps a hall of mirrors in the dark, and in it your Reflection waits: a copy of you, on the far side of a mirror that slowly turns. It moves when you move. Where the mirror reaches you, so does your copy: keep off its line. Light the three starlamps, then reach the way out. Flee whenever you want.',
    obj: { type: 'panic', sigils: 3 }, goal: 'Light three starlamps, reach the way out · no weapons · Flee any time',
    start: [0, 0], waves: [{ t: 0, rate: 0, mix: { creeper: 1 } }], portals: [], events: [],
  },
  NP: {
    id: 'NP', world: 'nibiru', num: 6, tier: 12, hidden: 'panic', name: 'The Starless Waste', theme: 'panic_nibiru', hpMul: 1,
    brief: 'A panic stage. On the far side of the wandering world the Ember moon never rises. Something lives out there in the iron dust: the Follower. It walks in your footsteps, every one of them, and your steps glow behind you. Keep moving, and never cross your own trail: it takes the shortcut. Light the three ember braziers, then reach the way out. Flee whenever you want.',
    obj: { type: 'panic', sigils: 3 }, goal: 'Light three ember braziers, reach the way out · no weapons · Flee any time',
    start: [0, 0], waves: [{ t: 0, rate: 0, mix: { creeper: 1 } }], portals: [], events: [],
  },
  ER: {
    id: 'ER', world: 'earth', num: 4, tier: 2, hidden: 'rescue', name: 'The Lost Expedition', theme: 'ice', hpMul: 1.25,
    brief: 'An expedition vanished on the Greenland ice. Seven explorers still live, frozen in pods, and the Greys are coming for them.',
    obj: { type: 'rescue', need: 5 }, goal: 'Free at least 5 of the 7 frozen explorers · ★★★ save all seven',
    pods: 7, elites: ['scaleling', 'guard'],
    waves: [
      { t: 0, rate: 1.3, mix: { scaleling: 0.7, drone: 0.3 } },
      { t: 25, rate: 2.0, mix: { scaleling: 0.5, drone: 0.25, guard: 0.12, splitter: 0.13 } },
      { t: 55, rate: 2.4, mix: { scaleling: 0.4, drone: 0.22, guard: 0.14, splitter: 0.12, exploder: 0.12 } },
      { t: 80, rate: 2.8, mix: { scaleling: 0.36, drone: 0.2, guard: 0.14, splitter: 0.12, exploder: 0.1, brute: 0.08 } },
    ],
    portals: [[[-22, -14], [22, 14]]],
    events: [
      { t: 6, type: 'pod' },
      { t: 18, type: 'pod' },
      { t: 30, type: 'pod' },
      { t: 34, type: 'ring', enemy: 'scaleling', count: 18 },
      { t: 42, type: 'pod' },
      { t: 50, type: 'runner' },
      { t: 54, type: 'pod' },
      { t: 62, type: 'gemrain' },
      { t: 66, type: 'pod' },
      { t: 72, type: 'pack', enemy: 'brute', count: 3 },
      { t: 78, type: 'pod' },
    ],
  },
  EL: {
    id: 'EL', world: 'earth', num: 5, tier: 3, hidden: 'lair', name: "The Warlord's Lair", theme: 'giza', hpMul: 1.45,
    brief: 'Under the Gobi sands the Draco breed their champions. The eldest sleeps here. Wake it, and end it.',
    obj: { type: 'boss', at: 50, boss: 'warlord', arrive: 'THE ELDER WARLORD WAKES IN', label: 'The Elder Warlord', bossName: 'ELDER WARLORD', bossHp: 2.4, bossScale: 1.25 },
    goal: 'Break through its guard, then slay the Elder Warlord',
    mini: { at: 22, kind: 'warlord' }, elites: ['guard', 'brute'],
    waves: [
      { t: 0, rate: 1.4, mix: { scaleling: 0.6, guard: 0.2, swarmer: 0.2 } },
      { t: 20, rate: 2.1, mix: { scaleling: 0.4, guard: 0.2, brute: 0.12, spitter: 0.14, swarmer: 0.14 } },
      { t: 50, rate: 1.2, mix: { scaleling: 0.5, guard: 0.2, swarmer: 0.3 } },
    ],
    portals: [[[-24, -10], [22, 14]]],
    events: [
      { t: 12, type: 'ring', enemy: 'scaleling', count: 20 },
      { t: 34, type: 'pack', enemy: 'brute', count: 4 },
      { t: 40, type: 'runner' },
      { t: 70, type: 'gemrain' },
    ],
  },
  // ---- the hidden stages of the worlds beyond Earth: each a rescue and a lair, like Earth's,
  // found under the mist of its map (who waits in the rescue's pods: twists.js RESCUE)
  MR: {
    id: 'MR', world: 'mars', num: 4, tier: 5, hidden: 'rescue', name: 'The Resin Fields', theme: 'cydonia', hpMul: 1.5,
    brief: 'Eight starseeds came to wake the grid of Mars. The Mantid caught them near the Face and sealed them in resin, and the hive is coming to carry them down. Some are taken two at a time: choose.',
    obj: { type: 'rescue', need: 6 }, goal: 'Cut free at least 6 of the 8 cocooned starseeds · ★★★ save all eight',
    // (harder than Earth's: eight, some two at once, less time for each, and a pack guarding each
    // pod. With Earth's seven, one at a time, the bot saved every one and never fell under 83% health)
    pods: 8, podLife: 18, podGuard: { enemy: 'mantling', count: 7 }, elites: ['mantling', 'stalker'],
    waves: [
      { t: 0, rate: 1.5, mix: { mantling: 0.8, swarmer: 0.2 } },
      { t: 22, rate: 2.2, mix: { mantling: 0.58, stalker: 0.14, swarmer: 0.14, spitter: 0.14 } },
      { t: 48, rate: 2.6, mix: { mantling: 0.48, stalker: 0.15, swarmer: 0.1, spitter: 0.12, burrower: 0.15 } },
      { t: 70, rate: 3.0, mix: { mantling: 0.42, stalker: 0.17, swarmer: 0.08, spitter: 0.11, burrower: 0.12, exploder: 0.1 } },
    ],
    portals: [[[-22, -14], [22, 14]]],
    events: [
      { t: 6, type: 'pod' },
      { t: 17, type: 'pod' },
      { t: 28, type: 'pod' },
      { t: 30, type: 'pod' },
      { t: 34, type: 'ring', enemy: 'mantling', count: 20 },
      { t: 42, type: 'pod' },
      { t: 46, type: 'runner' },
      { t: 53, type: 'pod' },
      { t: 55, type: 'pod' },
      { t: 60, type: 'gemrain' },
      { t: 64, type: 'pack', enemy: 'stalker', count: 5 },
      { t: 68, type: 'pod' },
    ],
  },
  ML: {
    id: 'ML', world: 'mars', num: 5, tier: 6, hidden: 'lair', name: 'The Brood Pit', theme: 'olympus', hpMul: 1.55,
    brief: 'Deep under Olympus Mons the Mantid raise their queens. The oldest still broods there: every swarm on Mars began in her. Wake her, and end it.',
    obj: { type: 'boss', at: 50, boss: 'queen', arrive: 'THE BROOD MOTHER WAKES IN', label: 'The Brood Mother', bossName: 'THE BROOD MOTHER', bossHp: 1.6, bossScale: 1.15 },
    goal: 'Break through her guard, then slay the Brood Mother',
    mini: { at: 22, kind: 'praetor' }, elites: ['stalker', 'mantling'],
    waves: [
      { t: 0, rate: 1.4, mix: { mantling: 0.6, stalker: 0.2, swarmer: 0.2 } },
      { t: 20, rate: 2.1, mix: { mantling: 0.42, stalker: 0.18, hivewing: 0.12, spitter: 0.14, burrower: 0.14 } },
      { t: 50, rate: 1.2, mix: { mantling: 0.5, stalker: 0.2, swarmer: 0.3 } },
    ],
    portals: [[[-24, -10], [22, 14]]],
    events: [
      { t: 12, type: 'ring', enemy: 'mantling', count: 20 },
      { t: 34, type: 'pack', enemy: 'stalker', count: 4 },
      { t: 40, type: 'runner' },
      { t: 70, type: 'gemrain' },
    ],
  },
  LR: {
    id: 'LR', world: 'moon', num: 4, tier: 7, hidden: 'rescue', name: 'The Sleeping Hall', theme: 'farside', hpMul: 1.65,
    brief: 'Under a far-side base the Greys keep the people they took from Earth, asleep in tubes of glass. Eight still dream there, and the Greys are moving them out. Some go two at a time: choose.',
    obj: { type: 'rescue', need: 6 }, goal: 'Wake at least 6 of the 8 sleepers · ★★★ save all eight',
    pods: 8, podLife: 18, podGuard: { enemy: 'walker', count: 7 }, elites: ['walker', 'splitter'],
    waves: [
      { t: 0, rate: 1.5, mix: { walker: 0.82, drone: 0.18 } },
      { t: 22, rate: 2.2, mix: { walker: 0.6, drone: 0.18, splitter: 0.12, swarmer: 0.1 } },
      { t: 48, rate: 2.6, mix: { walker: 0.5, drone: 0.18, splitter: 0.14, exploder: 0.1, spitter: 0.08 } },
      { t: 70, rate: 3.0, mix: { walker: 0.44, drone: 0.2, splitter: 0.16, exploder: 0.1, spitter: 0.1 } },
    ],
    portals: [[[-22, -14], [22, 14]]],
    events: [
      { t: 6, type: 'pod' }, { t: 17, type: 'pod' }, { t: 28, type: 'pod' }, { t: 30, type: 'pod' },
      { t: 34, type: 'ring', enemy: 'walker', count: 20 }, { t: 42, type: 'pod' }, { t: 46, type: 'runner' },
      { t: 53, type: 'pod' }, { t: 55, type: 'pod' }, { t: 60, type: 'gemrain' },
      { t: 64, type: 'pack', enemy: 'splitter', count: 5 }, { t: 68, type: 'pod' },
    ],
  },
  LL: {
    id: 'LL', world: 'moon', num: 5, tier: 7, hidden: 'lair', name: 'The Harvester’s Hangar', theme: 'farside', hpMul: 1.75,
    brief: 'The Greys’ great harvester sleeps in a hangar cut into the far side. Every ship that took a sleeper from Earth was launched from it. Wake it, and end it.',
    obj: { type: 'boss', at: 50, boss: 'abductor', arrive: 'THE GREAT HARVESTER WAKES IN', label: 'The Great Harvester', bossName: 'THE GREAT HARVESTER', bossHp: 1.25, bossScale: 1.25 },
    goal: 'Break through its guard, then bring down the Great Harvester',
    mini: { at: 22, kind: 'abductor' }, elites: ['splitter', 'walker'],
    waves: [
      { t: 0, rate: 1.4, mix: { walker: 0.6, splitter: 0.2, swarmer: 0.2 } },
      { t: 20, rate: 2.1, mix: { walker: 0.42, splitter: 0.18, drone: 0.14, spitter: 0.14, exploder: 0.12 } },
      { t: 50, rate: 1.2, mix: { walker: 0.5, splitter: 0.2, swarmer: 0.3 } },
    ],
    portals: [[[-24, -10], [22, 14]]],
    events: [
      { t: 12, type: 'ring', enemy: 'walker', count: 20 }, { t: 34, type: 'pack', enemy: 'splitter', count: 4 },
      { t: 40, type: 'runner' }, { t: 70, type: 'gemrain' },
    ],
  },
  VR: {
    id: 'VR', world: 'venus', num: 4, tier: 8, hidden: 'rescue', name: 'The Cages of Ishtar', theme: 'cloudcity', hpMul: 1.8,
    brief: 'On the heights of Ishtar the Syndicate keeps captured Sentinels in cages of gold, to be sold off-world. Eight are left, and the corsairs are loading them. Some go two at a time: choose.',
    obj: { type: 'rescue', need: 6 }, goal: 'Free at least 6 of the 8 caged Sentinels · ★★★ save all eight',
    pods: 8, podLife: 18, podGuard: { enemy: 'corsair', count: 6 }, elites: ['corsair', 'guard'],
    waves: [
      { t: 0, rate: 1.5, mix: { corsair: 0.8, swarmer: 0.2 } },
      { t: 22, rate: 2.2, mix: { corsair: 0.58, spitter: 0.14, drone: 0.14, swarmer: 0.14 } },
      { t: 48, rate: 2.6, mix: { corsair: 0.5, spitter: 0.12, drone: 0.14, exploder: 0.1, warden: 0.04, guard: 0.1 } },
      { t: 70, rate: 3.0, mix: { corsair: 0.44, spitter: 0.12, drone: 0.14, exploder: 0.1, guard: 0.14, warden: 0.06 } },
    ],
    portals: [[[-22, -14], [22, 14]]],
    events: [
      { t: 6, type: 'pod' }, { t: 17, type: 'pod' }, { t: 28, type: 'pod' }, { t: 30, type: 'pod' },
      { t: 34, type: 'ring', enemy: 'corsair', count: 20 }, { t: 42, type: 'pod' }, { t: 46, type: 'runner' },
      { t: 53, type: 'pod' }, { t: 55, type: 'pod' }, { t: 60, type: 'gemrain' },
      { t: 64, type: 'pack', enemy: 'guard', count: 4 }, { t: 68, type: 'pod' },
    ],
  },
  VL: {
    id: 'VL', world: 'venus', num: 5, tier: 8, hidden: 'lair', name: 'The Gilded Vault', theme: 'cloudcity', hpMul: 1.9,
    brief: 'Below the cloud cities lies the vault where the Syndicate counts what it has sold of Venus. The High Broker keeps its key. Break in, and break the Broker.',
    obj: { type: 'boss', at: 50, boss: 'broker', arrive: 'THE HIGH BROKER COMES IN', label: 'The High Broker', bossName: 'THE HIGH BROKER', bossHp: 1.35, bossScale: 1.2 },
    goal: 'Break through the vault’s guard, then bring down the High Broker',
    mini: { at: 22, kind: 'warlord' }, elites: ['guard', 'corsair'],
    waves: [
      { t: 0, rate: 1.5, mix: { corsair: 0.55, guard: 0.15, swarmer: 0.3 } },
      { t: 20, rate: 2.2, mix: { corsair: 0.4, guard: 0.14, spitter: 0.14, exploder: 0.12, drone: 0.16, warden: 0.04 } },
      { t: 50, rate: 1.2, mix: { corsair: 0.5, guard: 0.2, drone: 0.3 } },
    ],
    portals: [[[-24, -10], [22, 14]]],
    events: [
      { t: 12, type: 'ring', enemy: 'corsair', count: 22 }, { t: 34, type: 'pack', enemy: 'guard', count: 4 },
      { t: 40, type: 'runner' }, { t: 70, type: 'gemrain' },
    ],
  },
  BR: {
    id: 'BR', world: 'maldek', num: 4, tier: 9, hidden: 'rescue', name: 'The Sleeping Ark', theme: 'shardbelt', hpMul: 1.9,
    brief: 'When Maldek broke, a few of its people were sealed in crystal to sleep until it was safe. Eight still sleep in the shards, and the shades are coming to drink their light. Some at once: choose.',
    obj: { type: 'rescue', need: 6 }, goal: 'Free at least 6 of the 8 sleeping Maldekians · ★★★ save all eight',
    pods: 8, podLife: 18, podGuard: { enemy: 'shade', count: 7 }, elites: ['shade', 'guard'],
    waves: [
      { t: 0, rate: 1.5, mix: { shade: 0.8, swarmer: 0.2 } },
      { t: 22, rate: 2.2, mix: { shade: 0.6, spitter: 0.12, drone: 0.12, swarmer: 0.1, binder: 0.06 } },
      { t: 48, rate: 2.6, mix: { shade: 0.5, spitter: 0.12, drone: 0.14, exploder: 0.1, binder: 0.06, guard: 0.08 } },
      { t: 70, rate: 3.0, mix: { shade: 0.44, spitter: 0.12, drone: 0.14, exploder: 0.1, binder: 0.06, guard: 0.14 } },
    ],
    portals: [[[-22, -14], [22, 14]]],
    events: [
      { t: 6, type: 'pod' }, { t: 17, type: 'pod' }, { t: 28, type: 'pod' }, { t: 30, type: 'pod' },
      { t: 34, type: 'ring', enemy: 'shade', count: 20 }, { t: 42, type: 'pod' }, { t: 46, type: 'runner' },
      { t: 53, type: 'pod' }, { t: 55, type: 'pod' }, { t: 60, type: 'gemrain' },
      { t: 64, type: 'pack', enemy: 'guard', count: 4 }, { t: 68, type: 'pod' },
    ],
  },
  BL: {
    id: 'BL', world: 'maldek', num: 5, tier: 9, hidden: 'lair', name: 'The Mourning Deep', theme: 'shardbelt', hpMul: 2.0,
    brief: 'At the bottom of the deepest shard the first of the Mourning Engines still turns, grinding the world’s grief into shades. Every shade in the Belt came out of it. Wake it, and end it.',
    obj: { type: 'boss', at: 50, boss: 'engine', arrive: 'THE FIRST ENGINE WAKES IN', label: 'The First Engine', bossName: 'THE FIRST ENGINE', bossHp: 1.45, bossScale: 1.2 },
    goal: 'Break through its guard, then stop the First Engine',
    mini: { at: 22, kind: 'praetor' }, elites: ['shade', 'guard'],
    waves: [
      { t: 0, rate: 1.5, mix: { shade: 0.6, guard: 0.15, swarmer: 0.25 } },
      { t: 20, rate: 2.2, mix: { shade: 0.42, guard: 0.14, spitter: 0.14, binder: 0.08, exploder: 0.1, drone: 0.12 } },
      { t: 50, rate: 1.2, mix: { shade: 0.5, guard: 0.2, swarmer: 0.3 } },
    ],
    portals: [[[-24, -10], [22, 14]]],
    events: [
      { t: 12, type: 'ring', enemy: 'shade', count: 22 }, { t: 34, type: 'pack', enemy: 'guard', count: 4 },
      { t: 40, type: 'runner' }, { t: 70, type: 'gemrain' },
    ],
  },
  OR: {
    id: 'OR', world: 'orion', num: 4, tier: 9, hidden: 'rescue', name: 'The Prison Convoy', theme: 'docks', hpMul: 2.05,
    brief: 'A Syndicate convoy waits at the docks to carry its prisoners to the markets of Orion. Eight are still in their cells on the landing field, and the Hunters are loading them. Some go two at a time: choose.',
    obj: { type: 'rescue', need: 6 }, goal: 'Free at least 6 of the 8 prisoners · ★★★ save all eight',
    pods: 8, podLife: 18, podGuard: { enemy: 'hunter', count: 5 }, elites: ['hunter', 'guard'],
    waves: [
      { t: 0, rate: 1.5, mix: { hunter: 0.25, corsair: 0.3, hound: 0.06, swarmer: 0.39 } },
      { t: 22, rate: 2.1, mix: { hunter: 0.22, corsair: 0.22, hound: 0.07, spitter: 0.12, drone: 0.17, warden: 0.04, swarmer: 0.16 } },
      { t: 48, rate: 2.5, mix: { hunter: 0.2, corsair: 0.2, hound: 0.08, spitter: 0.12, exploder: 0.1, drone: 0.18, warden: 0.04, swarmer: 0.08 } },
      { t: 70, rate: 2.85, mix: { hunter: 0.2, corsair: 0.18, hound: 0.08, spitter: 0.12, exploder: 0.1, guard: 0.1, warden: 0.04, drone: 0.18 } },
    ],
    portals: [[[-22, -14], [22, 14]]],
    events: [
      { t: 6, type: 'pod' }, { t: 17, type: 'pod' }, { t: 28, type: 'pod' }, { t: 30, type: 'pod' },
      { t: 34, type: 'ring', enemy: 'corsair', count: 20 }, { t: 42, type: 'pod' }, { t: 46, type: 'runner' },
      { t: 53, type: 'pod' }, { t: 55, type: 'pod' }, { t: 60, type: 'gemrain' },
      { t: 64, type: 'pack', enemy: 'hunter', count: 5 }, { t: 68, type: 'pod' },
    ],
  },
  OL: {
    id: 'OL', world: 'orion', num: 5, tier: 10, hidden: 'lair', name: 'The Magister’s Court', theme: 'docks', hpMul: 2.15,
    brief: 'On Alnilam the Syndicate holds court over every world it has sold. The Grand Magister sits in judgement there and names the price of each. Break into the court, and end its judgement.',
    obj: { type: 'boss', at: 50, boss: 'magister', arrive: 'THE GRAND MAGISTER COMES IN', label: 'The Grand Magister', bossName: 'THE GRAND MAGISTER', bossHp: 1.1, bossScale: 1.15 },
    goal: 'Break through the court’s guard, then bring down the Grand Magister',
    mini: { at: 22, kind: 'warlord' }, elites: ['hunter', 'guard'],
    waves: [
      { t: 0, rate: 1.5, mix: { hunter: 0.3, corsair: 0.5, hound: 0.08, swarmer: 0.12 } },
      { t: 20, rate: 2.2, mix: { hunter: 0.26, corsair: 0.36, hound: 0.1, spitter: 0.1, exploder: 0.06, warden: 0.04, guard: 0.08 } },
      { t: 50, rate: 1.2, mix: { hunter: 0.3, corsair: 0.5, drone: 0.2 } },
    ],
    portals: [[[-24, -10], [22, 14]]],
    events: [
      { t: 12, type: 'ring', enemy: 'corsair', count: 22 }, { t: 34, type: 'pack', enemy: 'hunter', count: 6 },
      { t: 40, type: 'runner' }, { t: 70, type: 'gemrain' },
    ],
  },
  SR: {
    id: 'SR', world: 'saturn', num: 4, tier: 11, hidden: 'rescue', name: 'The Methane Cages', theme: 'titan', hpMul: 2.0,
    brief: 'Coalition raiders took the Council’s envoys from the rings, eight of them, and caged them by Titan’s methane lakes for the ships to Nibiru. The Draco are loading them now. Some go two at a time: choose.',
    obj: { type: 'rescue', need: 6 }, goal: 'Free at least 6 of the 8 envoys · ★★★ save all eight',
    pods: 8, podLife: 18, podGuard: { enemy: 'reaver', count: 4 }, elites: ['reaver', 'guard'],
    waves: [
      { t: 0, rate: 1.4, mix: { reaver: 0.25, scaleling: 0.4, drone: 0.15, swarmer: 0.2 } },
      { t: 22, rate: 2.0, mix: { reaver: 0.24, scaleling: 0.3, drone: 0.14, spitter: 0.12, flamer: 0.06, swarmer: 0.14 } },
      { t: 48, rate: 2.4, mix: { reaver: 0.24, scaleling: 0.24, drone: 0.14, spitter: 0.12, exploder: 0.1, flamer: 0.06, guard: 0.1 } },
      { t: 70, rate: 2.75, mix: { reaver: 0.24, scaleling: 0.2, drone: 0.14, spitter: 0.12, exploder: 0.1, brute: 0.06, guard: 0.14 } },
    ],
    portals: [[[-26, 12], [25, 2]]],
    events: [
      { t: 6, type: 'pod' }, { t: 17, type: 'pod' }, { t: 28, type: 'pod' }, { t: 30, type: 'pod' },
      { t: 34, type: 'ring', enemy: 'scaleling', count: 20 }, { t: 42, type: 'pod' }, { t: 46, type: 'runner' },
      { t: 53, type: 'pod' }, { t: 55, type: 'pod' }, { t: 60, type: 'meteors' },
      { t: 64, type: 'pack', enemy: 'reaver', count: 5 }, { t: 68, type: 'pod' },
    ],
  },
  SL: {
    id: 'SL', world: 'saturn', num: 5, tier: 12, hidden: 'lair', name: 'The Eye of the Hexagon', theme: 'hexstorm', hpMul: 2.1,
    brief: 'In the still eye at the heart of the Hexagon the Wanderers raised a spire of red iron, and from it the First Herald sings to Nibiru, calling it out of the dark. Fight down through the storm and silence the song.',
    obj: { type: 'boss', at: 50, boss: 'herald', arrive: 'THE FIRST HERALD DESCENDS', label: 'The First Herald', bossName: 'THE FIRST HERALD', bossHp: 0.8, bossScale: 1.15,
      bossSub: 'The voice that calls Nibiru. Silence it' },
    goal: 'Fight through the storm’s guard, then silence the First Herald',
    mini: { at: 22, kind: 'warlord' }, elites: ['reaver', 'guard'],
    waves: [
      { t: 0, rate: 1.45, mix: { reaver: 0.3, scaleling: 0.42, drone: 0.12, swarmer: 0.16 } },
      { t: 20, rate: 2.15, mix: { reaver: 0.28, scaleling: 0.3, drone: 0.12, spitter: 0.12, exploder: 0.06, guard: 0.12 } },
      { t: 50, rate: 1.2, mix: { reaver: 0.3, scaleling: 0.5, drone: 0.2 } },
    ],
    portals: [[[-24, 12], [24, -12]]],
    events: [
      { t: 12, type: 'ring', enemy: 'scaleling', count: 22 }, { t: 34, type: 'pack', enemy: 'reaver', count: 6 },
      { t: 40, type: 'runner' }, { t: 58, type: 'meteors' }, { t: 70, type: 'gemrain' },
    ],
  },
  NR: {
    id: 'NR', world: 'nibiru', num: 4, tier: 14, hidden: 'rescue', name: 'The Iron Pens', theme: 'redwastes', hpMul: 2.0,
    brief: 'In the Red Wastes the Wanderer Lords keep the people their fleets took from every world, eight to a camp, penned in iron until they are bound as thralls. The binders are coming for them now. Some go two at a time: choose.',
    obj: { type: 'rescue', need: 6 }, goal: 'Free at least 6 of the 8 captives · ★★★ save all eight',
    pods: 8, podLife: 18, podGuard: { enemy: 'reaver', count: 4 }, elites: ['thrall', 'reaver'],
    waves: [
      { t: 0, rate: 1.4, mix: { reaver: 0.24, thrall: 0.06, scaleling: 0.45, swarmer: 0.25 } },
      { t: 22, rate: 2.0, mix: { reaver: 0.24, thrall: 0.08, scaleling: 0.32, drone: 0.12, spitter: 0.12, swarmer: 0.12 } },
      { t: 48, rate: 2.4, mix: { reaver: 0.24, thrall: 0.1, scaleling: 0.26, drone: 0.12, spitter: 0.12, exploder: 0.16 } },
      { t: 70, rate: 2.7, mix: { reaver: 0.24, thrall: 0.12, scaleling: 0.22, drone: 0.12, spitter: 0.12, exploder: 0.1, guard: 0.08 } },
    ],
    portals: [[[-24, 12], [24, -12]]],
    events: [
      { t: 6, type: 'pod' }, { t: 17, type: 'pod' }, { t: 28, type: 'pod' }, { t: 30, type: 'pod' },
      { t: 34, type: 'ring', enemy: 'scaleling', count: 20 }, { t: 42, type: 'pod' }, { t: 46, type: 'runner' },
      { t: 53, type: 'pod' }, { t: 55, type: 'pod' }, { t: 60, type: 'meteors' },
      { t: 64, type: 'pack', enemy: 'thrall', count: 3 }, { t: 68, type: 'pod' },
    ],
  },
  NL: {
    id: 'NL', world: 'nibiru', num: 5, tier: 14, hidden: 'lair', name: 'The Ember Forge', theme: 'riftgate', hpMul: 2.05,
    brief: 'Deep in the iron of the wandering world burns the Ember Forge, where the Lords beat captives into thralls. Its keeper is the Iron Regent, who ruled Nibiru for the King while he slept. Break through the forge and put out its fire.',
    obj: { type: 'boss', at: 50, boss: 'wanderking', arrive: 'THE IRON REGENT WAKES', label: 'The Iron Regent', bossName: 'THE IRON REGENT', bossHp: 0.6, bossScale: 1.0,
      bossSub: 'The King’s keeper of the forge. Put out its fire' },
    goal: 'Break through the forge’s guard, then bring down the Iron Regent',
    mini: { at: 22, kind: 'warlord' }, elites: ['thrall', 'reaver'],
    waves: [
      { t: 0, rate: 1.4, mix: { reaver: 0.28, thrall: 0.08, scaleling: 0.46, swarmer: 0.18 } },
      { t: 20, rate: 2.1, mix: { reaver: 0.26, thrall: 0.1, scaleling: 0.3, spitter: 0.1, exploder: 0.1, guard: 0.14 } },
      { t: 50, rate: 1.2, mix: { reaver: 0.3, thrall: 0.08, scaleling: 0.62 } },
    ],
    portals: [[[-26, 12], [25, 2]]],
    events: [
      { t: 12, type: 'ring', enemy: 'scaleling', count: 22 }, { t: 34, type: 'pack', enemy: 'thrall', count: 3 },
      { t: 40, type: 'runner' }, { t: 58, type: 'meteors' }, { t: 70, type: 'gemrain' },
    ],
  },
  PR: {
    id: 'PR', world: 'pleiades', num: 4, tier: 14, hidden: 'rescue', name: 'The Mirror Cells', theme: 'glassshore', hpMul: 1.95,
    brief: 'The false light copied the Pleiadians, and kept the real ones: eight of them, sealed in cells of mirror on Taygete, their copies walking free. Now it is coming to break them. Some go two at a time: choose.',
    obj: { type: 'rescue', need: 6 }, goal: 'Free at least 6 of the 8 Pleiadians · ★★★ save all eight',
    pods: 8, podLife: 20, podGuard: { enemy: 'glint', count: 3 }, elites: ['mimic', 'guard'],
    waves: [
      { t: 0, rate: 1.4, mix: { glint: 0.3, mimic: 0.06, scaleling: 0.44, swarmer: 0.2 } },
      { t: 22, rate: 2.0, mix: { glint: 0.28, mimic: 0.08, scaleling: 0.3, drone: 0.12, spitter: 0.12, swarmer: 0.1 } },
      { t: 48, rate: 2.4, mix: { glint: 0.26, mimic: 0.1, scaleling: 0.24, drone: 0.12, spitter: 0.12, exploder: 0.16 } },
      { t: 70, rate: 2.7, mix: { glint: 0.26, mimic: 0.12, scaleling: 0.2, drone: 0.12, spitter: 0.12, exploder: 0.1, guard: 0.08 } },
    ],
    portals: [[[-24, 12], [24, -12]]],
    events: [
      { t: 6, type: 'pod' }, { t: 17, type: 'pod' }, { t: 28, type: 'pod' }, { t: 30, type: 'pod' },
      { t: 34, type: 'ring', enemy: 'glint', count: 20 }, { t: 42, type: 'pod' }, { t: 46, type: 'runner' },
      { t: 53, type: 'pod' }, { t: 55, type: 'pod' }, { t: 60, type: 'meteors' },
      { t: 64, type: 'pack', enemy: 'mimic', count: 4 }, { t: 68, type: 'pod' },
    ],
  },
  PL: {
    id: 'PL', world: 'pleiades', num: 5, tier: 16, hidden: 'lair', name: 'The First Counterfeit', theme: 'mirrorspires', hpMul: 2.05,
    brief: 'Before it made the Counterfeit Lyra, the false light tried once and failed: a first copy of her that came out wrong, cracked and cold. It hid it in Merope’s hall of mirrors, and it still keeps watch there. Break through the hall, and break the first counterfeit.',
    obj: { type: 'boss', at: 50, boss: 'falselyra', arrive: 'THE FIRST COUNTERFEIT WAKES', label: 'The First Counterfeit', bossName: 'THE FIRST COUNTERFEIT', bossHp: 0.6, bossScale: 0.95,
      bossSub: 'The false light’s first copy of Lyra, cracked and cold' },
    goal: 'Break through the hall’s guard, then break the First Counterfeit',
    mini: { at: 22, kind: 'warlord' }, elites: ['mimic', 'guard'],
    waves: [
      { t: 0, rate: 1.4, mix: { glint: 0.34, mimic: 0.08, scaleling: 0.42, swarmer: 0.16 } },
      { t: 20, rate: 2.1, mix: { glint: 0.3, mimic: 0.1, scaleling: 0.28, spitter: 0.1, exploder: 0.08, guard: 0.14 } },
      { t: 50, rate: 1.2, mix: { glint: 0.4, mimic: 0.08, scaleling: 0.52 } },
    ],
    portals: [[[-26, 12], [25, 2]]],
    events: [
      { t: 12, type: 'ring', enemy: 'glint', count: 22 }, { t: 34, type: 'pack', enemy: 'mimic', count: 4 },
      { t: 40, type: 'runner' }, { t: 58, type: 'meteors' }, { t: 70, type: 'gemrain' },
    ],
  },
  // ---- Mars: the Mantid hive (World II)
  M1: {
    id: 'M1', world: 'mars', num: 1, tier: 4, name: 'The Face of Cydonia', theme: 'cydonia', hpMul: 1.45, requires: 'E3',
    brief: 'The Face looks up from the red dust. Under it, the Mantid hive wakes.',
    obj: { type: 'survive', time: 150, boss: 'praetor' }, goal: 'Survive 2:30, then defeat the Praetor',
    mini: { at: 75, kind: 'praetor' }, elites: ['mantling', 'stalker'],
    waves: [
      { t: 0, rate: 1, mix: { mantling: 1 } },
      { t: 18, rate: 1.45, mix: { mantling: 0.74, stalker: 0.14, swarmer: 0.12 } },
      { t: 45, rate: 1.85, mix: { mantling: 0.6, stalker: 0.16, swarmer: 0.1, spitter: 0.14 } },
      { t: 80, rate: 2.2, mix: { mantling: 0.5, stalker: 0.18, swarmer: 0.1, spitter: 0.11, drone: 0.11 } },
      { t: 115, rate: 2.55, mix: { mantling: 0.45, stalker: 0.2, swarmer: 0.1, spitter: 0.1, exploder: 0.07, drone: 0.08 } },
    ],
    portals: [[[-24, 12], [24, -12]], [[-10, -26], [12, 26]]],
    events: [
      { t: 30, type: 'pack', enemy: 'stalker', count: 6 },
      { t: 42, type: 'runner' },
      { t: 55, type: 'ring', enemy: 'mantling', count: 22 },
      { t: 96, type: 'gemrain' },
      { t: 104, type: 'ring', enemy: 'mantling', count: 30 },
      { t: 122, type: 'runner' },
      { t: 132, type: 'pack', enemy: 'stalker', count: 9 },
    ],
  },
  M2: {
    id: 'M2', world: 'mars', num: 2, tier: 5, name: 'Fire on Olympus', theme: 'olympus', hpMul: 1.5, requires: 'M1',
    brief: 'The hive feeds on the volcano. Fight your way up the slope and seal its three vents.',
    obj: { type: 'vents', vents: [[0, 12], [-14, -6], [11, -22]], boss: 'seer' }, goal: 'Seal the three vents up the slope, then defeat the Seer',
    start: [0, 27], elites: ['mantling', 'stalker'],
    waves: [
      { t: 0, rate: 1.1, mix: { mantling: 0.9, burrower: 0.1 } },
      { t: 25, rate: 1.6, mix: { mantling: 0.66, burrower: 0.13, stalker: 0.11, flamer: 0.1 } },
      { t: 60, rate: 2.05, mix: { mantling: 0.56, burrower: 0.15, stalker: 0.11, flamer: 0.1, spitter: 0.08 } },
      { t: 100, rate: 2.45, mix: { mantling: 0.48, burrower: 0.16, stalker: 0.13, flamer: 0.1, exploder: 0.13 } },
    ],
    portals: [[[-26, 12], [25, 2]]],
    events: [
      { t: 30, type: 'meteors' },
      { t: 40, type: 'runner' },
      { t: 60, type: 'pack', enemy: 'burrower', count: 4 },
      { t: 95, type: 'gemrain' },
      { t: 110, type: 'ring', enemy: 'mantling', count: 30 },
      { t: 130, type: 'meteors' },
      { t: 150, type: 'pack', enemy: 'stalker', count: 8 },
    ],
  },
  M3: {
    id: 'M3', world: 'mars', num: 3, tier: 6, name: 'Valles Marineris', theme: 'canyon', hpMul: 1.55, requires: 'M1',
    brief: 'The Hive Queen nests at the end of the great canyon. Run it, gate by gate.',
    obj: { type: 'run', path: [[0, 22], [-14, 10], [6, 0], [-8, -12], [12, -20], [0, -30]], boss: 'queen' }, goal: 'Run the canyon through six light gates, then defeat the Hive Queen',
    start: [0, 32], elites: ['mantling', 'stalker'],
    waves: [
      { t: 0, rate: 1.2, mix: { mantling: 0.78, hivewing: 0.22 } },
      { t: 25, rate: 1.8, mix: { mantling: 0.55, hivewing: 0.22, stalker: 0.13, swarmer: 0.1 } },
      { t: 60, rate: 2.3, mix: { mantling: 0.47, hivewing: 0.22, stalker: 0.12, burrower: 0.09, spitter: 0.1 } },
      { t: 100, rate: 2.65, mix: { mantling: 0.42, hivewing: 0.22, stalker: 0.13, burrower: 0.11, exploder: 0.12 } },
    ],
    portals: [],
    events: [
      { t: 15, type: 'pack', enemy: 'hivewing', count: 8 },
      { t: 35, type: 'meteors' },
      { t: 48, type: 'runner' },
      { t: 70, type: 'pack', enemy: 'stalker', count: 8 },
      { t: 85, type: 'meteors' },
      { t: 100, type: 'gemrain' },
      { t: 115, type: 'pack', enemy: 'hivewing', count: 12 },
      { t: 140, type: 'meteors' },
    ],
  },
  // ---- the far side of the Moon: the Greys' bases (World III)
  L1: {
    id: 'L1', world: 'moon', num: 1, tier: 6, name: 'The Far Side', theme: 'farside', hpMul: 1.6, requires: 'M3',
    brief: 'Behind the Moon, where Earth never looks, the Greys built their bases. Land, and hold.',
    obj: { type: 'survive', time: 150, boss: 'abductor', bossName: 'GREY HARVESTER', bossHp: 1.3, bossScale: 1.15 }, goal: 'Survive 2:30, then bring down the Harvester',
    elites: ['walker', 'splitter'],
    waves: [
      { t: 0, rate: 1.1, mix: { walker: 0.85, drone: 0.15 } },
      { t: 20, rate: 1.6, mix: { walker: 0.64, drone: 0.18, splitter: 0.1, swarmer: 0.08 } },
      { t: 50, rate: 2.05, mix: { walker: 0.54, drone: 0.18, splitter: 0.14, swarmer: 0.06, exploder: 0.08 } },
      { t: 85, rate: 2.45, mix: { walker: 0.48, drone: 0.18, splitter: 0.14, exploder: 0.1, spitter: 0.1 } },
      { t: 120, rate: 2.75, mix: { walker: 0.44, drone: 0.2, splitter: 0.16, exploder: 0.1, spitter: 0.1 } },
    ],
    portals: [[[-24, 12], [24, -12]], [[-10, -26], [12, 26]]],
    events: [
      { t: 28, type: 'ring', enemy: 'walker', count: 20 },
      { t: 40, type: 'runner' },
      { t: 55, type: 'meteors' },
      { t: 70, type: 'pack', enemy: 'drone', count: 8 },
      { t: 92, type: 'gemrain' },
      { t: 104, type: 'ring', enemy: 'walker', count: 28 },
      { t: 118, type: 'meteors' },
      { t: 132, type: 'pack', enemy: 'splitter', count: 6 },
    ],
  },
  L2: {
    id: 'L2', world: 'moon', num: 2, tier: 7, name: 'The Silent Relays', theme: 'farside', hpMul: 1.65, requires: 'L1',
    brief: 'Three relay masts carry the Overseer\'s voice to every Grey on the Moon. Cut them, and it will answer in person.',
    obj: { type: 'vents', kind: 'relay', vents: [[0, 10], [-14, -8], [12, -20]], boss: 'overseer', bossName: 'THE OVERSEER\'S ECHO', bossHp: 0.62, bossScale: 0.8 },
    goal: 'Cut the three relays, then drive off the Overseer\'s echo',
    start: [0, 26], elites: ['walker', 'splitter'],
    waves: [
      { t: 0, rate: 1.2, mix: { walker: 0.8, drone: 0.2 } },
      { t: 25, rate: 1.7, mix: { walker: 0.6, drone: 0.2, splitter: 0.12, swarmer: 0.08 } },
      { t: 60, rate: 2.15, mix: { walker: 0.52, drone: 0.2, splitter: 0.14, exploder: 0.08, spitter: 0.06 } },
      { t: 100, rate: 2.55, mix: { walker: 0.46, drone: 0.2, splitter: 0.14, exploder: 0.1, spitter: 0.1 } },
    ],
    portals: [[[-26, 12], [25, 2]]],
    events: [
      { t: 30, type: 'meteors' },
      { t: 40, type: 'runner' },
      { t: 60, type: 'pack', enemy: 'drone', count: 8 },
      { t: 95, type: 'gemrain' },
      { t: 110, type: 'ring', enemy: 'walker', count: 30 },
      { t: 130, type: 'meteors' },
      { t: 150, type: 'pack', enemy: 'splitter', count: 7 },
    ],
  },
  L3: {
    id: 'L3', world: 'moon', num: 3, tier: 7, name: 'The Overseer\'s Throne', theme: 'farside', hpMul: 1.7, requires: 'L1',
    brief: 'Under the largest dome, the Overseer sits on its throne and thinks for every Grey at once. Break its crown, and the far side goes dark.',
    // (it wakes at 62 s, not 50: at 50 the hero was a level or three below the later chapters' bosses,
    // and the Moon was harder than Venus, Maldek and Orion after it)
    // (and its fight is shorter, bossHp 0.8: the bot still lost 6 of 8 to its spears at full health)
    obj: { type: 'boss', at: 62, boss: 'overseer', bossHp: 0.8, arrive: 'THE OVERSEER WAKES IN', label: 'The Overseer' }, goal: 'Hold out under the dome, then defeat the Overseer',
    mini: { at: 22, kind: 'abductor' }, elites: ['walker', 'splitter'],
    waves: [
      { t: 0, rate: 1.5, mix: { walker: 0.7, drone: 0.2, swarmer: 0.1 } },
      { t: 20, rate: 2.2, mix: { walker: 0.5, drone: 0.2, splitter: 0.14, spitter: 0.08, exploder: 0.08 } },
      { t: 50, rate: 1.2, mix: { walker: 0.6, drone: 0.25, swarmer: 0.15 } },
    ],
    portals: [[[-24, -10], [22, 14]]],
    events: [
      { t: 12, type: 'ring', enemy: 'walker', count: 22 },
      { t: 34, type: 'pack', enemy: 'drone', count: 8 },
      { t: 40, type: 'runner' },
      { t: 70, type: 'gemrain' },
    ],
  },
  // ---- Venus: the cloud cities of the Sentinels, taken by the Orion Syndicate (World IV)
  V1: {
    id: 'V1', world: 'venus', num: 1, tier: 7, name: 'The Cloud Cities', theme: 'cloudcity', hpMul: 1.75, requires: 'L3',
    brief: 'High over the golden clouds stand the cities of the Sentinels, Oru\'s people. The Orion Syndicate holds them now. Land, and hold.',
    obj: { type: 'survive', time: 150, boss: 'sentinel', bossName: 'THE BOUND SENTINEL', bossHp: 0.68, bossScale: 0.95,
      bossSub: 'The Syndicate chained a Sentinel and set it on you. Break its chains and it is free' },
    goal: 'Survive 2:30, then free the Bound Sentinel',
    elites: ['corsair', 'guard'],
    waves: [
      { t: 0, rate: 1.15, mix: { corsair: 0.85, swarmer: 0.15 } },
      { t: 20, rate: 1.65, mix: { corsair: 0.62, spitter: 0.12, swarmer: 0.1, drone: 0.1, warden: 0.04 } },
      { t: 50, rate: 2.1, mix: { corsair: 0.54, spitter: 0.12, drone: 0.12, exploder: 0.08, swarmer: 0.08, warden: 0.04 } },
      { t: 85, rate: 2.5, mix: { corsair: 0.48, spitter: 0.12, drone: 0.12, exploder: 0.1, guard: 0.1, warden: 0.04 } },
      { t: 120, rate: 2.8, mix: { corsair: 0.44, spitter: 0.12, drone: 0.14, exploder: 0.1, guard: 0.12, warden: 0.04 } },
    ],
    portals: [[[-24, 12], [24, -12]], [[-10, -26], [12, 26]]],
    events: [
      { t: 28, type: 'ring', enemy: 'corsair', count: 20 },
      { t: 40, type: 'runner' },
      { t: 55, type: 'meteors' },
      { t: 70, type: 'pack', enemy: 'drone', count: 8 },
      { t: 92, type: 'gemrain' },
      { t: 104, type: 'ring', enemy: 'corsair', count: 28 },
      { t: 118, type: 'meteors' },
      { t: 132, type: 'pack', enemy: 'guard', count: 5 },
    ],
  },
  V2: {
    id: 'V2', world: 'venus', num: 2, tier: 8, name: 'The Sentinel Towers', theme: 'cloudcity', hpMul: 1.8, requires: 'V1',
    brief: 'The Sentinel towers kept the cloud cities lit for an age. The Syndicate put them out. Stand in each tower\'s light until it burns again: while you stand in it, its light shields you.',
    obj: { type: 'towers', towers: [[0, 10], [-15, -8], [13, -19]], boss: 'broker', bossName: 'THE BROKER\'S ENVOY', bossHp: 0.6, bossScale: 0.8 },
    goal: 'Relight the three Sentinel towers, then drive off the Broker\'s envoy',
    start: [0, 26], elites: ['corsair', 'guard'],
    // (you must stand still in a tower's light here, where Venus I lets you run: its opening is
    // gentler, or the corsairs ended runs in the first minute, at the first tower)
    waves: [
      { t: 0, rate: 1.0, mix: { corsair: 0.62, drone: 0.38 } },
      { t: 25, rate: 1.45, mix: { corsair: 0.48, drone: 0.22, spitter: 0.12, warden: 0.04, swarmer: 0.14 } },
      { t: 60, rate: 2.15, mix: { corsair: 0.52, drone: 0.16, spitter: 0.12, exploder: 0.08, warden: 0.04, guard: 0.05 } },
      { t: 100, rate: 2.55, mix: { corsair: 0.46, drone: 0.16, spitter: 0.12, exploder: 0.1, warden: 0.04, guard: 0.08 } },
    ],
    portals: [[[-26, 12], [25, 2]]],
    events: [
      { t: 30, type: 'meteors' },
      { t: 40, type: 'runner' },
      { t: 60, type: 'pack', enemy: 'drone', count: 8 },
      { t: 95, type: 'gemrain' },
      { t: 110, type: 'ring', enemy: 'corsair', count: 30 },
      { t: 130, type: 'meteors' },
      { t: 150, type: 'pack', enemy: 'guard', count: 6 },
    ],
  },
  V3: {
    id: 'V3', world: 'venus', num: 3, tier: 8, name: 'The Golden Plains', theme: 'cloudcity', hpMul: 1.85, requires: 'V1',
    brief: 'The Broker\'s barge comes down on the Golden Plains to collect what the Syndicate has taken. Meet it there, and break its hold on Venus.',
    obj: { type: 'boss', at: 50, boss: 'broker', arrive: 'THE BROKER LANDS IN', label: 'The Broker' }, goal: 'Hold the plain, then break the Broker',
    mini: { at: 22, kind: 'warlord' }, elites: ['corsair', 'guard'],
    waves: [
      { t: 0, rate: 1.5, mix: { corsair: 0.72, drone: 0.16, swarmer: 0.12 } },
      { t: 20, rate: 2.2, mix: { corsair: 0.5, drone: 0.16, spitter: 0.12, exploder: 0.08, warden: 0.04, guard: 0.07 } },
      { t: 50, rate: 1.2, mix: { corsair: 0.62, drone: 0.22, swarmer: 0.16 } },
    ],
    portals: [[[-24, -10], [22, 14]]],
    events: [
      { t: 12, type: 'ring', enemy: 'corsair', count: 22 },
      { t: 34, type: 'pack', enemy: 'drone', count: 8 },
      { t: 40, type: 'runner' },
      { t: 70, type: 'gemrain' },
    ],
  },
  // ---- the Maldek Belt: the shards of a world that died in a war with Mars; its dead fight on,
  // bound to the war machine that broke it (World V)
  B1: {
    id: 'B1', world: 'maldek', num: 1, tier: 8, name: 'The Shattered Belt', theme: 'shardbelt', hpMul: 1.95, requires: 'V3',
    brief: 'Maldek died in a war with Mars, long ago. Its shards still drift in the dark, and its dead still fight: the Shattered Remnant falls on anything that lands. Land, and hold.',
    obj: { type: 'survive', time: 150, boss: 'seer', bossName: 'THE CARRION SEER', bossHp: 1.3, bossScale: 1.0,
      bossSub: 'The Mantids of Mars still pick over the bones of the world they broke. Drive it off' },
    goal: 'Survive 2:30, then drive off the Carrion Seer',
    elites: ['shade', 'guard'],
    waves: [
      { t: 0, rate: 1.15, mix: { shade: 0.85, swarmer: 0.15 } },
      { t: 20, rate: 1.65, mix: { shade: 0.62, spitter: 0.12, swarmer: 0.1, drone: 0.1, binder: 0.06 } },
      { t: 50, rate: 2.1, mix: { shade: 0.54, spitter: 0.12, drone: 0.12, exploder: 0.08, swarmer: 0.08, binder: 0.06 } },
      { t: 85, rate: 2.5, mix: { shade: 0.48, spitter: 0.12, drone: 0.12, exploder: 0.1, guard: 0.1, binder: 0.06 } },
      { t: 120, rate: 2.8, mix: { shade: 0.44, spitter: 0.12, drone: 0.14, exploder: 0.1, guard: 0.12, binder: 0.06 } },
    ],
    portals: [[[-24, 12], [24, -12]], [[-10, -26], [12, 26]]],
    events: [
      { t: 28, type: 'ring', enemy: 'shade', count: 20 },
      { t: 40, type: 'runner' },
      { t: 55, type: 'meteors' },
      { t: 70, type: 'pack', enemy: 'drone', count: 8 },
      { t: 92, type: 'gemrain' },
      { t: 104, type: 'ring', enemy: 'shade', count: 28 },
      { t: 118, type: 'meteors' },
      { t: 132, type: 'pack', enemy: 'guard', count: 5 },
    ],
  },
  B2: {
    id: 'B2', world: 'maldek', num: 2, tier: 9, name: 'The Echo Fields', theme: 'shardbelt', hpMul: 1.9, requires: 'B1',
    brief: 'Where Maldek\'s last army fell, the echoes of its dead still wander, bound to the Engine that will not let them rest. Stand by each one until it is free: while you stand by it, its light shields you, and every echo you free mends you and throws the Remnant back.',
    obj: { type: 'echoes', need: 14, boss: 'engine', bossName: 'THE ENGINE\'S HERALD', bossHp: 0.6, bossScale: 0.8 },
    goal: 'Free fourteen echoes of Maldek\'s dead, then drive off the Engine\'s herald',
    elites: ['shade', 'guard'],
    waves: [
      { t: 0, rate: 1.2, mix: { shade: 0.82, drone: 0.18 } },
      { t: 25, rate: 1.7, mix: { shade: 0.6, drone: 0.16, spitter: 0.12, binder: 0.06, swarmer: 0.06 } },
      { t: 60, rate: 2.15, mix: { shade: 0.52, drone: 0.16, spitter: 0.12, exploder: 0.08, binder: 0.06, guard: 0.05 } },
      { t: 100, rate: 2.55, mix: { shade: 0.46, drone: 0.16, spitter: 0.12, exploder: 0.1, binder: 0.06, guard: 0.08 } },
    ],
    portals: [[[-26, 12], [25, 2]]],
    events: [
      { t: 30, type: 'meteors' },
      { t: 40, type: 'runner' },
      { t: 60, type: 'pack', enemy: 'drone', count: 8 },
      { t: 95, type: 'gemrain' },
      { t: 110, type: 'ring', enemy: 'shade', count: 30 },
      { t: 130, type: 'meteors' },
      { t: 150, type: 'pack', enemy: 'guard', count: 6 },
    ],
  },
  B3: {
    id: 'B3', world: 'maldek', num: 3, tier: 9, name: 'The Mourning Engine', theme: 'shardbelt', hpMul: 1.95, requires: 'B1',
    brief: 'At the heart of the Belt the Mourning Engine still runs: the war machine that broke Maldek, fed on the grief of the dead it keeps bound. Break it, and let Maldek rest.',
    obj: { type: 'boss', at: 50, boss: 'engine', arrive: 'THE ENGINE WAKES IN', label: 'The Mourning Engine' }, goal: 'Hold the shard, then break the Mourning Engine',
    mini: { at: 22, kind: 'praetor' }, elites: ['shade', 'guard'],
    waves: [
      { t: 0, rate: 1.5, mix: { shade: 0.72, drone: 0.16, swarmer: 0.12 } },
      { t: 20, rate: 2.2, mix: { shade: 0.5, drone: 0.16, spitter: 0.12, exploder: 0.08, binder: 0.06, guard: 0.07 } },
      { t: 50, rate: 1.2, mix: { shade: 0.62, drone: 0.22, swarmer: 0.16 } },
    ],
    portals: [[[-24, -10], [22, 14]]],
    events: [
      { t: 12, type: 'ring', enemy: 'shade', count: 22 },
      { t: 34, type: 'pack', enemy: 'drone', count: 8 },
      { t: 40, type: 'runner' },
      { t: 70, type: 'gemrain' },
    ],
  },
  // ---- Orion: the home of the Orion Syndicate, its docks and its three star-gates (World VI)
  O1: {
    id: 'O1', world: 'orion', num: 1, tier: 9, name: 'The Syndicate Docks', theme: 'docks', hpMul: 2.0, requires: 'B3',
    brief: 'You freed Venus from the Orion Syndicate. Now take the fight to its home: the docks where it ships what it takes from other worlds. Land, and hold.',
    obj: { type: 'survive', time: 150, boss: 'mothership', bossName: 'A DRACO TRADE-SHIP', bossHp: 1.0, bossScale: 0.9,
      bossSub: 'The Syndicate\'s partners have come to collect. Bring it down' },
    goal: 'Survive 2:30, then bring down the Draco trade-ship',
    elites: ['hunter', 'guard'],
    waves: [
      { t: 0, rate: 1.15, mix: { hunter: 0.25, corsair: 0.3, hound: 0.06, swarmer: 0.39 } },
      { t: 20, rate: 1.6, mix: { hunter: 0.22, corsair: 0.22, hound: 0.07, spitter: 0.12, drone: 0.17, warden: 0.04, swarmer: 0.16 } },
      { t: 50, rate: 2.0, mix: { hunter: 0.2, corsair: 0.2, hound: 0.08, spitter: 0.12, exploder: 0.1, drone: 0.18, warden: 0.04, swarmer: 0.08 } },
      { t: 85, rate: 2.35, mix: { hunter: 0.2, corsair: 0.18, hound: 0.08, spitter: 0.12, exploder: 0.1, guard: 0.1, warden: 0.04, drone: 0.18 } },
      { t: 120, rate: 2.6, mix: { hunter: 0.18, corsair: 0.18, hound: 0.09, spitter: 0.12, exploder: 0.1, guard: 0.12, warden: 0.04, drone: 0.17 } },
    ],
    portals: [[[-24, 12], [24, -12]], [[-10, -26], [12, 26]]],
    events: [
      { t: 28, type: 'ring', enemy: 'corsair', count: 20 },
      { t: 40, type: 'runner' },
      { t: 55, type: 'meteors' },
      { t: 70, type: 'pack', enemy: 'hunter', count: 6 },
      { t: 92, type: 'gemrain' },
      { t: 104, type: 'ring', enemy: 'hound', count: 20 },
      { t: 118, type: 'meteors' },
      { t: 132, type: 'pack', enemy: 'guard', count: 5 },
    ],
  },
  O2: {
    id: 'O2', world: 'orion', num: 2, tier: 9, name: 'The Three Gates', theme: 'docks', hpMul: 2.05, requires: 'O1',
    brief: 'Three star-gates carry the Syndicate\'s trade: Alnitak, Alnilam and Mintaka, each held open by an anchor. Break the anchors one by one and the gates shut. Rift hounds pour through while a gate stands open.',
    obj: { type: 'vents', kind: 'anchor', vents: [[0, 10], [-14, -8], [12, -20]], boss: 'magister', bossName: 'THE MAGISTER\'S ENVOY', bossHp: 0.55, bossScale: 0.8 },
    goal: 'Break the three gate anchors, then drive off the Magister\'s envoy',
    start: [0, 26], elites: ['hunter', 'guard'],
    waves: [
      { t: 0, rate: 1.2, mix: { hunter: 0.35, corsair: 0.3, drone: 0.15, swarmer: 0.2 } },
      { t: 25, rate: 1.65, mix: { hunter: 0.32, corsair: 0.22, drone: 0.14, spitter: 0.14, warden: 0.04, swarmer: 0.14 } },
      { t: 60, rate: 2.1, mix: { hunter: 0.3, corsair: 0.2, drone: 0.14, spitter: 0.14, exploder: 0.08, warden: 0.04, guard: 0.1 } },
      { t: 100, rate: 2.5, mix: { hunter: 0.28, corsair: 0.18, drone: 0.14, spitter: 0.14, exploder: 0.1, warden: 0.04, guard: 0.12 } },
    ],
    portals: [[[-26, 12], [25, 2]]],
    events: [
      { t: 30, type: 'meteors' },
      { t: 40, type: 'runner' },
      { t: 60, type: 'pack', enemy: 'drone', count: 8 },
      { t: 95, type: 'gemrain' },
      { t: 110, type: 'ring', enemy: 'hunter', count: 18 },
      { t: 130, type: 'meteors' },
      { t: 150, type: 'pack', enemy: 'guard', count: 6 },
    ],
  },
  O3: {
    id: 'O3', world: 'orion', num: 3, tier: 10, name: 'The Magister\'s Court', theme: 'docks', hpMul: 2.1, requires: 'O1',
    brief: 'In Alnilam, the middle gate-city, the Magister holds court and sets the price of every world the Syndicate takes. Hold the court, then break the Magister, and the Syndicate falls with it.',
    obj: { type: 'boss', at: 50, boss: 'magister', arrive: 'THE MAGISTER COMES IN', label: 'The Magister' }, goal: 'Hold the court, then break the Magister',
    mini: { at: 22, kind: 'warlord' }, elites: ['hunter', 'guard'],
    waves: [
      { t: 0, rate: 1.5, mix: { hunter: 0.3, corsair: 0.5, hound: 0.08, swarmer: 0.12 } },
      { t: 20, rate: 2.2, mix: { hunter: 0.26, corsair: 0.36, hound: 0.1, spitter: 0.1, exploder: 0.06, warden: 0.04, guard: 0.08 } },
      { t: 50, rate: 1.2, mix: { hunter: 0.3, corsair: 0.5, drone: 0.2 } },
    ],
    portals: [[[-24, -10], [22, 14]]],
    events: [
      { t: 12, type: 'ring', enemy: 'corsair', count: 22 },
      { t: 34, type: 'pack', enemy: 'hunter', count: 6 },
      { t: 40, type: 'runner' },
      { t: 70, type: 'gemrain' },
    ],
  },
  // ---- Saturn: the Ring-Court of the Galactic Council (World VII). Nobody may fight inside the rings;
  // the Dark Coalition means to win the Council's vote by force, and loses
  S1: {
    id: 'S1', world: 'saturn', num: 1, tier: 11, name: 'The Hexagon', theme: 'hexstorm', hpMul: 2.02, requires: 'O3',
    brief: 'The Council of Saturn is called to vote on the dome\'s war. The Dark Coalition means to win it by force: its raiders ride the Hexagon, the six-sided storm at Saturn\'s pole, toward the rings. Meet them in the storm.',
    obj: { type: 'survive', time: 150, boss: 'mothership', bossName: 'A COALITION CARRIER', bossHp: 1.0, bossScale: 0.95,
      bossSub: 'The Draco carry the Wanderers to the rings. Bring it down' },
    goal: 'Survive 2:30 in the storm, then bring down the Coalition carrier',
    elites: ['reaver', 'brute'],
    waves: [
      { t: 0, rate: 0.99, mix: { reaver: 0.17, scaleling: 0.46, drone: 0.18, swarmer: 0.2 } },
      { t: 20, rate: 1.35, mix: { reaver: 0.17, scaleling: 0.34, drone: 0.16, spitter: 0.12, swarmer: 0.14 } },
      { t: 50, rate: 1.67, mix: { reaver: 0.17, scaleling: 0.28, drone: 0.16, spitter: 0.12, brute: 0.06, exploder: 0.12 } },
      { t: 85, rate: 1.96, mix: { reaver: 0.17, scaleling: 0.26, drone: 0.14, spitter: 0.12, brute: 0.08, guard: 0.12 } },
      { t: 120, rate: 2.17, mix: { reaver: 0.17, scaleling: 0.24, drone: 0.14, spitter: 0.12, brute: 0.1, guard: 0.12 } },
    ],
    portals: [[[-24, 12], [24, -12]], [[-12, -26], [12, 26]]],
    events: [
      { t: 26, type: 'ring', enemy: 'scaleling', count: 18 },
      { t: 40, type: 'runner' },
      { t: 52, type: 'meteors' },
      { t: 68, type: 'pack', enemy: 'reaver', count: 5 },
      { t: 90, type: 'gemrain' },
      { t: 104, type: 'ring', enemy: 'reaver', count: 16 },
      { t: 116, type: 'meteors' },
      { t: 132, type: 'pack', enemy: 'brute', count: 4 },
    ],
  },
  S2: {
    id: 'S2', world: 'saturn', num: 2, tier: 12, name: 'Titan', theme: 'titan', hpMul: 2.05, requires: 'S1',
    brief: 'The Coalition\'s fleet hides on Titan, Saturn\'s great moon, under its orange haze: its ships drink from fuel cradles by the methane lakes. Break the three cradles and the fleet can never reach the rings.',
    obj: { type: 'vents', kind: 'cradle', vents: [[0, 11], [-15, -7], [13, -18]], boss: 'warlord', bossName: 'THE COALITION ADMIRAL', bossHp: 0.6, bossScale: 0.9 },
    goal: 'Break the three fuel cradles, then bring down the Coalition admiral',
    start: [0, 26], elites: ['reaver', 'guard'],
    waves: [
      { t: 0, rate: 1.13, mix: { reaver: 0.3, scaleling: 0.35, drone: 0.15, swarmer: 0.2 } },
      { t: 25, rate: 1.53, mix: { reaver: 0.3, scaleling: 0.24, drone: 0.14, spitter: 0.14, flamer: 0.06, swarmer: 0.12 } },
      { t: 60, rate: 1.94, mix: { reaver: 0.3, scaleling: 0.2, drone: 0.14, spitter: 0.14, exploder: 0.08, flamer: 0.06, guard: 0.08 } },
      { t: 100, rate: 2.3, mix: { reaver: 0.28, scaleling: 0.18, drone: 0.14, spitter: 0.14, exploder: 0.1, brute: 0.06, guard: 0.1 } },
    ],
    portals: [[[-26, 12], [25, 2]]],
    events: [
      { t: 30, type: 'meteors' },
      { t: 40, type: 'runner' },
      { t: 60, type: 'pack', enemy: 'reaver', count: 7 },
      { t: 95, type: 'gemrain' },
      { t: 110, type: 'ring', enemy: 'scaleling', count: 20 },
      { t: 130, type: 'meteors' },
      { t: 150, type: 'pack', enemy: 'brute', count: 5 },
    ],
  },
  S3: {
    id: 'S3', world: 'saturn', num: 3, tier: 13, name: 'The Ring-Court', theme: 'ringcourt', hpMul: 2.1, requires: 'S1',
    brief: 'In the rings the Council votes on the war, and nobody may fight there. The Coalition breaks that peace: it goes for the Speaker\'s Stone, where the votes are counted. Keep the Stone standing until the vote is cast. Every seat your stars have won makes the count quicker.',
    obj: { type: 'defend', time: 150, beacon: 3200, vote: true, boss: 'herald' },
    goal: 'Keep the Speaker\'s Stone standing through the vote, then drive off the Wanderer Herald',
    raiders: 0.12, mini: { at: 62, kind: 'warlord' }, elites: ['reaver', 'guard'],
    waves: [
      { t: 0, rate: 1.16, mix: { reaver: 0.3, scaleling: 0.35, drone: 0.15, swarmer: 0.2 } },
      { t: 30, rate: 1.72, mix: { reaver: 0.28, scaleling: 0.24, drone: 0.14, spitter: 0.12, flamer: 0.08, guard: 0.14 } },
      { t: 70, rate: 2.02, mix: { reaver: 0.28, scaleling: 0.2, drone: 0.14, spitter: 0.12, exploder: 0.1, brute: 0.06, guard: 0.1 } },
      { t: 110, rate: 2.32, mix: { reaver: 0.3, scaleling: 0.18, drone: 0.14, spitter: 0.12, exploder: 0.1, brute: 0.06, guard: 0.1 } },
    ],
    portals: [[[-22, -16], [22, 16]]],
    events: [
      { t: 14, type: 'ring', enemy: 'scaleling', count: 16 },
      { t: 40, type: 'runner' },
      { t: 50, type: 'meteors' },
      { t: 84, type: 'pack', enemy: 'reaver', count: 7 },
      { t: 100, type: 'gemrain' },
      { t: 120, type: 'ring', enemy: 'scaleling', count: 22 },
      { t: 135, type: 'meteors' },
    ],
  },
  // ---- Inside the Star (Earth): open once every stage of Earth is won (see STAR). Three trials
  // unlike any stage: run up the light into the star, lead the lost souls out of the world's
  // memory, then face the shadow the war left in it, and choose (refuse its power, or take it).
  // The star's own rule plays each one (astral.js); no swarm, no level-ups, no weapons in the first two.
  SE1: {
    id: 'SE1', world: 'earth', inStar: 'earth', num: 1, tier: 3, name: 'The Ascent', theme: 'astral', hpMul: 1,
    brief: 'The light of Earth\'s three relics climbs to its star. Run up the beam after it, with no weapons: your light is your health. Gather it as you go, run through its rings for a rush, leap the barriers of shadow, and keep clear of its shards.',
    obj: { type: 'ascent', time: 90 }, goal: 'Run up the beam into the star: gather light, run through the rings, dodge the shadow',
    waves: [{ t: 0, rate: 0, mix: { scaleling: 1 } }], events: [], portals: [],
  },
  SE2: {
    id: 'SE2', world: 'earth', inStar: 'earth', num: 2, tier: 3, name: 'The Memory', theme: 'memory_earth', hpMul: 1, requires: 'SE1',
    brief: 'The star remembers the night the Draco landed at Giza. In the memory only you are in colour. Lost souls wander it, and its wraiths hunt them: gather the souls, lead them into the light, and the memory gets its colour back. No weapons work in a memory: your light breaks the wraiths.',
    obj: { type: 'memory', need: 12, time: 165, gate: [0, -8], keep: [[0, -8]] }, goal: 'Lead 12 lost souls into the light before the memory ends', start: [0, 10],
    waves: [{ t: 0, rate: 0, mix: { scaleling: 1 } }], events: [], portals: [],
  },
  SE3: {
    id: 'SE3', world: 'earth', inStar: 'earth', num: 3, tier: 3, name: 'The Bargain', theme: 'astral', hpMul: 1, requires: 'SE2',
    brief: 'At the heart of the star waits the shadow the war left in Earth: the Draco\'s fear. It offers you its power. Refuse it and break it in the light, or take it, and face the light of Earth itself.',
    obj: { type: 'bargain', boss: 'warlord', bossHp: 3.8, duel: false }, goal: 'Refuse the shadow and break it, or take its power and face the light',
    waves: [{ t: 0, rate: 0, mix: { scaleling: 1 } }], events: [], portals: [],
  },
  // ---- Inside the Star (Mars): the same three trials, in the red world's own light, each with a twist
  // of its own: dust storms blow across the beam, the wraiths of its memory burrow up beside the souls,
  // and at its heart waits the hunger the hive left behind
  SM1: {
    id: 'SM1', world: 'mars', inStar: 'mars', num: 1, tier: 6, name: 'The Ascent', theme: 'astral', hpMul: 1,
    brief: 'The light of Mars climbs to its star through the red dust. Run up the beam after it, with no weapons: your light is your health. Dust storms blow across the beam: steer against the wind.',
    obj: { type: 'ascent', time: 90, storm: true }, goal: 'Run up the beam through the dust storms into the star',
    waves: [{ t: 0, rate: 0, mix: { scaleling: 1 } }], events: [], portals: [],
  },
  SM2: {
    id: 'SM2', world: 'mars', inStar: 'mars', num: 2, tier: 6, name: 'The Memory', theme: 'memory_mars', hpMul: 1, requires: 'SM1',
    brief: 'The star remembers the day the Mantid hive rose under Cydonia. Its wraiths burrow up out of the dust, right beside the souls they hunt: keep the line close, and lead it into the light. No weapons work in a memory: your light breaks the wraiths.',
    obj: { type: 'memory', need: 12, time: 180, gate: [0, -8], keep: [[0, -8]], burrow: true }, goal: 'Lead 12 lost souls into the light while wraiths burrow up beside them', start: [0, 10],
    waves: [{ t: 0, rate: 0, mix: { scaleling: 1 } }], events: [], portals: [],
  },
  SM3: {
    id: 'SM3', world: 'mars', inStar: 'mars', num: 3, tier: 6, name: 'The Bargain', theme: 'astral', hpMul: 1, requires: 'SM2',
    brief: 'At the heart of the star waits the shadow the war left in Mars: the hive\'s hunger, in the shape of its queen. Refuse it and break it in the light, or take its power, and face the light of Mars itself.',
    obj: { type: 'bargain', boss: 'queen', bossHp: 5.2, duel: false, levels: 12 }, goal: 'Refuse the hunger and break it, or take its power and face the light',
    waves: [{ t: 0, rate: 0, mix: { scaleling: 1 } }], events: [], portals: [],
  },
  // ---- Inside the Star (the Moon): its light is the Earth's, given back. Its twists: on its beam the
  // hero weighs almost nothing (leaps float) and Earth's night turns to it now and then (the beam goes
  // dark, and its motes shine silver, worth double); its memory hears the Overseer through three relay
  // masts (each one standing makes the wraiths quicker: a Light Step through a mast cuts it); at its
  // heart waits the Overseer's cold
  SL1: {
    id: 'SL1', world: 'moon', inStar: 'moon', num: 1, tier: 7, name: 'The Ascent', theme: 'astral', hpMul: 1,
    brief: 'The Moon\'s light is the Earth\'s, given back. Run up its pale beam with no weapons: your light is your health. Here you weigh almost nothing, and your leaps float. When Earth turns its night to the Moon the beam goes dark: catch the motes then, they shine silver and give double.',
    obj: { type: 'ascent', time: 90, lowg: true, eclipse: true }, goal: 'Run up the pale beam, through Earth\'s shadow, into the star',
    waves: [{ t: 0, rate: 0, mix: { scaleling: 1 } }], events: [], portals: [],
  },
  SL2: {
    id: 'SL2', world: 'moon', inStar: 'moon', num: 2, tier: 7, name: 'The Memory', theme: 'memory_moon', hpMul: 1, requires: 'SL1',
    brief: 'The star remembers the night the Greys raised their bases on the far side. Three relay masts carry the Overseer\'s voice through the memory, and every wraith hears it: while a mast stands, they are quicker. Light Step through a mast to cut it. No weapons work in a memory: your light breaks the wraiths.',
    obj: { type: 'memory', need: 12, time: 200, gate: [0, -8], keep: [[0, -8], [-17, 9], [17, 9], [0, 24]], relays: [[-17, 9], [17, 9], [0, 24]] },
    goal: 'Lead 12 lost souls into the light · cut the relay masts that drive the wraiths', start: [0, 10],
    waves: [{ t: 0, rate: 0, mix: { scaleling: 1 } }], events: [], portals: [],
  },
  SL3: {
    id: 'SL3', world: 'moon', inStar: 'moon', num: 3, tier: 7, name: 'The Bargain', theme: 'astral', hpMul: 1, requires: 'SL2',
    brief: 'At the heart of the star waits the shadow the war left in the Moon: the Overseer\'s cold, the will that thought for every Grey at once. Refuse it and break it in the light, or take its power, and face the light of the Moon itself.',
    obj: { type: 'bargain', boss: 'overseer', bossHp: 4.6, duel: false, levels: 12 }, goal: 'Refuse the cold and break it, or take its power and face the light',
    waves: [{ t: 0, rate: 0, mix: { scaleling: 1 } }], events: [], portals: [],
  },
  // ---- Inside the Star (Maldek): the world that broke. Its beam is broken too: gaps of void across it to
  // leap, and pieces of the dead world tumbling across it; its memory is the night it broke, the ground
  // cracking open under the souls; at its heart waits the Engine's grief
  SB1: {
    id: 'SB1', world: 'maldek', inStar: 'maldek', num: 1, tier: 9, name: 'The Ascent', theme: 'astral', hpMul: 1,
    brief: 'Maldek\'s light climbs to its star along a beam as broken as the world. Run up it with no weapons: your light is your health. Gaps of void cut across the beam: leap them. Pieces of the dead world tumble across it: let them pass.',
    obj: { type: 'ascent', time: 85, broken: true, debris: true }, goal: 'Run up the broken beam, over the void and past the falling world',
    waves: [{ t: 0, rate: 0, mix: { scaleling: 1 } }], events: [], portals: [],
  },
  SB2: {
    id: 'SB2', world: 'maldek', inStar: 'maldek', num: 2, tier: 9, name: 'The Memory', theme: 'memory_maldek', hpMul: 1, requires: 'SB1',
    brief: 'The star remembers the night Maldek broke. The ground keeps cracking open: when a crack glows, lead your line of souls off it before it opens, or the void takes them. No weapons work in a memory: your light breaks the wraiths.',
    obj: { type: 'memory', need: 12, time: 195, gate: [0, -8], keep: [[0, -8]], quakes: true }, goal: 'Lead 12 lost souls into the light · keep them off the cracks', start: [0, 10],
    waves: [{ t: 0, rate: 0, mix: { scaleling: 1 } }], events: [], portals: [],
  },
  SB3: {
    id: 'SB3', world: 'maldek', inStar: 'maldek', num: 3, tier: 9, name: 'The Bargain', theme: 'astral', hpMul: 1, requires: 'SB2',
    brief: 'At the heart of the star waits the shadow the war left in Maldek: the Engine\'s grief, that fed on every death. Refuse it and break it in the light, or take its power, and face the light of Maldek itself.',
    obj: { type: 'bargain', boss: 'engine', bossHp: 4.4, duel: false, levels: 13 }, goal: 'Refuse the grief and break it, or take its power and face the light',
    waves: [{ t: 0, rate: 0, mix: { scaleling: 1 } }], events: [], portals: [],
  },
  // ---- Maldek's one sun: the witness of the breaking (opened once Maldek is at rest)
  BSN: {
    id: 'BSN', world: 'maldek', num: 1, tier: 9, trial: 'sun', lum: ['sun', 0], twist: 'witness', name: 'The Witness Sun', theme: 'plasma_maldek', hpMul: 1.75, requires: 'B3',
    brief: 'Maldek\'s sun watched the world break, and its shards still fall into it. Where a shard lands it burns on for a while: fight in its light and your power burns brighter. The cinders of Maldek roll at you out of the fire.',
    obj: { type: 'survive', time: 140, boss: 'praetor', bossName: 'THE LAST WITNESS', bossHp: 0.75, bossScale: 1.0 }, goal: 'Survive 2:20 in the shardfall, then break the Last Witness',
    shard: '+8% faster Light Step in every battle', gift: { step: 0.08 }, elites: ['shade', 'brute'],
    waves: [
      { t: 0, rate: 1.0, mix: { cinder: 0.4, swarmer: 0.45, shade: 0.15 } },
      { t: 45, rate: 1.5, mix: { cinder: 0.4, swarmer: 0.3, shade: 0.15, splitter: 0.15 } },
      { t: 95, rate: 1.9, mix: { cinder: 0.45, swarmer: 0.25, shade: 0.15, splitter: 0.15 } },
    ],
    portals: [], events: [],
  },
  // ---- Inside the Star (Venus): golden clouds and the Syndicate's chains. Its beam runs through banks
  // of golden haze that hide what comes, and updrafts of warm cloud that lift the hero over everything;
  // its memory keeps some souls in the Syndicate's chains (a Light Step frees one: it counts twice); at
  // its heart waits the Broker's greed
  SV1: {
    id: 'SV1', world: 'venus', inStar: 'venus', num: 1, tier: 8, name: 'The Ascent', theme: 'astral', hpMul: 1,
    brief: 'Venus\' light climbs through its golden clouds to its star. Run up the beam with no weapons: your light is your health. Banks of golden haze roll down the beam and hide what comes; updrafts of warm cloud lift you over everything. Ride them.',
    obj: { type: 'ascent', time: 90, haze: true, updraft: true }, goal: 'Run up the beam through the golden haze, riding its updrafts',
    waves: [{ t: 0, rate: 0, mix: { scaleling: 1 } }], events: [], portals: [],
  },
  SV2: {
    id: 'SV2', world: 'venus', inStar: 'venus', num: 2, tier: 8, name: 'The Memory', theme: 'memory_venus', hpMul: 1, requires: 'SV1',
    brief: 'The star remembers the day the Syndicate took the cloud cities and put the Sentinels\' people in chains. Some of the lost souls are still bound: Light Step through their chains to free them, and each one freed counts twice. No weapons work in a memory: your light breaks the wraiths.',
    obj: { type: 'memory', need: 14, time: 185, gate: [0, -8], keep: [[0, -8]], chains: true }, goal: 'Lead 14 lost souls into the light · a freed chained soul counts twice', start: [0, 10],
    waves: [{ t: 0, rate: 0, mix: { scaleling: 1 } }], events: [], portals: [],
  },
  SV3: {
    id: 'SV3', world: 'venus', inStar: 'venus', num: 3, tier: 8, name: 'The Bargain', theme: 'astral', hpMul: 1, requires: 'SV2',
    brief: 'At the heart of the star waits the shadow the war left in Venus: the Broker\'s greed, that put a price on every soul. Refuse it and break it in the light, or take its power, and face the light of Venus itself.',
    obj: { type: 'bargain', boss: 'broker', bossHp: 4.4, duel: false, levels: 12 }, goal: 'Refuse the greed and break it, or take its power and face the light',
    waves: [{ t: 0, rate: 0, mix: { scaleling: 1 } }], events: [], portals: [],
  },
  // ---- Venus' one sun: the heat behind the clouds (opened once Venus is free)
  VSN: {
    id: 'VSN', world: 'venus', num: 1, tier: 8, trial: 'sun', lum: ['sun', 0], twist: 'veiled', name: 'The Veiled Sun', theme: 'plasma_venus', hpMul: 1.65, requires: 'V3',
    brief: 'Venus\' sun burns behind its clouds like a lamp behind silk, and inside it the heat never lets go. Keep to the shade of the drifting clouds, though the veil moths nest there. When the veil parts, the swarm is dazzled: strike then.',
    obj: { type: 'survive', time: 140, boss: 'sentinel', bossName: 'THE SUN\'S WARDEN', bossHp: 0.72, bossScale: 1.0 }, goal: 'Survive 2:20 in the heat, then break the Sun\'s Warden',
    shard: '+5% power in every battle', gift: { dmg: 0.05 }, elites: ['flamer', 'brute'],
    waves: [
      { t: 0, rate: 1.0, mix: { vmoth: 0.35, swarmer: 0.5, flamer: 0.15 } },
      { t: 45, rate: 1.5, mix: { vmoth: 0.35, swarmer: 0.35, flamer: 0.12, corsair: 0.18 } },
      { t: 95, rate: 1.9, mix: { vmoth: 0.4, swarmer: 0.3, flamer: 0.12, corsair: 0.18 } },
    ],
    portals: [], events: [],
  },
  // ---- the suns and moons over Mars: one trial each (lum: which light in its sky), opened once Mars
  // is free; each gives a small gift (gift) in every battle
  MSN: {
    id: 'MSN', world: 'mars', num: 1, tier: 6, trial: 'sun', lum: ['sun', 0], twist: 'farsun', name: 'The Far Sun', theme: 'plasma_mars', hpMul: 1.6, requires: 'M3',
    brief: 'Mars\' sun is small and far, and its light is thin. Inside it the photons are few, far apart and quick to fade: run them down while its flares rake the floor.',
    obj: { type: 'photons', need: 30, near: 10, far: 20, life: 9, par: [140, 190] }, goal: 'Gather 30 of its photons before they fade · ★★★ under 2:20',
    shard: '+6% power in every battle', gift: { dmg: 0.06 }, elites: ['flamer', 'flare'],
    waves: [
      { t: 0, rate: 1.2, mix: { cwisp: 0.55, swarmer: 0.37, flamer: 0.08 } },
      { t: 40, rate: 1.8, mix: { cwisp: 0.55, swarmer: 0.23, flamer: 0.12, exploder: 0.1 } },
      { t: 90, rate: 2.3, mix: { cwisp: 0.55, swarmer: 0.2, flamer: 0.15, exploder: 0.1 } },
    ],
    portals: [], events: [{ t: 50, type: 'gemrain' }],
  },
  MPH: {
    id: 'MPH', world: 'mars', num: 2, tier: 6, trial: 'moon', lum: ['moon', 0], twist: 'phobos', name: 'Mirror of Phobos', theme: 'moon_phobos', hpMul: 1.6, requires: 'MSN',
    brief: 'Phobos races round Mars faster than Mars turns. Inside its mirror everything is quick: you, the swarm, and the reflection waiting for you.',
    obj: { type: 'boss', at: 45, boss: 'shadow', bossHp: 0.7, arrive: 'YOUR SHADOW WAKES IN', label: 'Your Shadow' }, goal: 'Hold out in the racing mirror, then defeat your quick Shadow',
    foeSpeed: 1.3, heroSpeed: 1.15, shard: '+5% move speed in every battle', gift: { speed: 0.05 }, elites: ['stalker', 'brute'],
    waves: [
      { t: 0, rate: 1.4, mix: { grunner: 0.45, mantling: 0.25, swarmer: 0.3 } },
      { t: 25, rate: 2.0, mix: { grunner: 0.45, mantling: 0.2, spitter: 0.15, swarmer: 0.2 } },
      { t: 45, rate: 1.2, mix: { grunner: 0.5, swarmer: 0.5 } },
    ],
    portals: [[[-22, 0], [22, 0]]], events: [],
  },
  MDE: {
    id: 'MDE', world: 'mars', num: 3, tier: 6, trial: 'moon', lum: ['moon', 1], twist: 'deimos', name: 'Mirror of Deimos', theme: 'moon_deimos', hpMul: 1.6, requires: 'MPH',
    brief: 'Deimos is small and slow, and dim. In its mirror your reflection waits twice: once, half-formed, as a warning, and then whole.',
    obj: { type: 'boss', at: 65, boss: 'shadow', bossHp: 0.8, arrive: 'YOUR SHADOW WAKES IN', label: 'Your Shadow' }, goal: 'Break your half-formed reflection, then your whole Shadow',
    mini: { at: 25, kind: 'shadow' }, shard: '+12 health in every battle', gift: { hpAdd: 12 }, elites: ['brute', 'spitter'],
    waves: [
      { t: 0, rate: 1.3, mix: { mantling: 0.5, dusker: 0.15, swarmer: 0.35 } },
      { t: 30, rate: 1.9, mix: { mantling: 0.4, dusker: 0.2, spitter: 0.2, swarmer: 0.2 } },
      { t: 65, rate: 1.1, mix: { mantling: 0.6, swarmer: 0.4 } },
    ],
    portals: [[[-22, 0], [22, 0]]], events: [],
  },
  // ---- Inside the Star (Orion): the Syndicate's own star, where worlds were bought and sold. Its beam
  // is a trade road: its ships drop their cargo across it (a ring first, then a crate that blocks the
  // lane) and its rift hounds run down it at the hero; its memory is the day it sold its first world,
  // its ships lifting the souls away; at its heart waits the Magister's price
  SO1: {
    id: 'SO1', world: 'orion', inStar: 'orion', num: 1, tier: 10, name: 'The Ascent', theme: 'astral', hpMul: 1,
    brief: 'Orion\'s light climbs to its star along the Syndicate\'s own trade road. Run up it with no weapons: your light is your health. Its ships drop cargo across the beam: a ring marks where, then a crate blocks the lane. Its rift hounds run down the beam at you: a Light Step breaks them.',
    obj: { type: 'ascent', time: 90, cargo: true, hounds: true }, goal: 'Run up the trade road, round the falling cargo and through the hounds',
    waves: [{ t: 0, rate: 0, mix: { scaleling: 1 } }], events: [], portals: [],
  },
  SO2: {
    id: 'SO2', world: 'orion', inStar: 'orion', num: 2, tier: 10, name: 'The Memory', theme: 'memory_orion', hpMul: 1, requires: 'SO1',
    brief: 'The star remembers the day the Syndicate sold its first world. Its ships still hang over the memory, lifting the souls away in beams of cold light: reach a rising soul before it is gone, and it comes down to you. No weapons work in a memory: your light breaks the wraiths.',
    obj: { type: 'memory', need: 14, time: 190, gate: [0, -8], keep: [[0, -8]], tractor: true }, goal: 'Lead 14 lost souls into the light · reach a rising soul before the ships take it', start: [0, 10],
    waves: [{ t: 0, rate: 0, mix: { scaleling: 1 } }], events: [], portals: [],
  },
  SO3: {
    id: 'SO3', world: 'orion', inStar: 'orion', num: 3, tier: 10, name: 'The Bargain', theme: 'astral', hpMul: 1, requires: 'SO2',
    brief: 'At the heart of the star waits the shadow the war left in Orion: the price the Magister set on every world. Refuse it and break it in the light, or take its power, and face the light of the Belt itself.',
    obj: { type: 'bargain', boss: 'magister', bossHp: 4.5, duel: false, levels: 13 }, goal: 'Refuse the price and break it, or take its power and face the light',
    waves: [{ t: 0, rate: 0, mix: { scaleling: 1 } }], events: [], portals: [],
  },
  // ---- Orion's suns: the three of the Belt, one trial for the three (opened once Orion is free; any of
  // them opens it: lumAll)
  // ---- Nibiru: the wandering world, the end of the road (World VIII). It answered the Coalition's
  // call: the Wanderer Lords hold its Red Wastes, its Rift Gate to the Crimson Reach and their Throne
  N1: {
    id: 'N1', world: 'nibiru', num: 1, tier: 14, name: 'The Red Wastes', theme: 'redwastes', hpMul: 2.1, requires: 'S3',
    brief: 'When the Council voted against the Coalition, Nibiru answered. Land on the wandering world, where no sun shines: only its Ember moon, red over deserts of iron dust. The Wanderer Lords\' thralls are waiting. Hold the waste.',
    obj: { type: 'survive', time: 150, boss: 'mothership', bossName: 'A WANDERER DREADNOUGHT', bossHp: 1.05, bossScale: 1.0,
      bossSub: 'Nibiru\'s own warship, black iron and ember. Bring it down' },
    goal: 'Survive 2:30 in the Red Wastes, then bring down the dreadnought',
    elites: ['thrall', 'reaver'],
    waves: [
      { t: 0, rate: 0.98, mix: { reaver: 0.22, thrall: 0.08, scaleling: 0.45, swarmer: 0.25 } },
      { t: 20, rate: 1.35, mix: { reaver: 0.22, thrall: 0.1, scaleling: 0.32, drone: 0.14, spitter: 0.1, swarmer: 0.12 } },
      { t: 50, rate: 1.67, mix: { reaver: 0.22, thrall: 0.12, scaleling: 0.26, drone: 0.14, spitter: 0.12, exploder: 0.14 } },
      { t: 85, rate: 1.95, mix: { reaver: 0.22, thrall: 0.14, scaleling: 0.24, drone: 0.12, spitter: 0.12, brute: 0.06, guard: 0.1 } },
      { t: 120, rate: 2.14, mix: { reaver: 0.22, thrall: 0.16, scaleling: 0.22, drone: 0.12, spitter: 0.12, brute: 0.06, guard: 0.1 } },
    ],
    portals: [[[-24, 12], [24, -12]], [[-12, -26], [12, 26]]],
    events: [
      { t: 26, type: 'ring', enemy: 'scaleling', count: 18 },
      { t: 40, type: 'runner' },
      { t: 52, type: 'meteors' },
      { t: 68, type: 'pack', enemy: 'thrall', count: 4 },
      { t: 90, type: 'gemrain' },
      { t: 104, type: 'ring', enemy: 'reaver', count: 14 },
      { t: 118, type: 'meteors' },
    ],
  },
  N2: {
    id: 'N2', world: 'nibiru', num: 2, tier: 15, name: 'The Rift Gate', theme: 'riftgate', hpMul: 2.15, requires: 'N1',
    brief: 'At Nibiru\'s Rift Gate, three keystones of black iron hold open the rift to the Crimson Reach: the road every invasion fleet has taken to our dome. Break the keystones and the rift closes for good. Reavers and thralls pour through while it stands open.',
    obj: { type: 'vents', kind: 'keystone', vents: [[0, 11], [-15, -7], [13, -18]], boss: 'herald', bossName: 'THE HERALD RETURNS', bossHp: 0.6, bossScale: 0.85 },
    goal: 'Break the three keystones, then drive off the Herald',
    start: [0, 26], elites: ['thrall', 'reaver'],
    waves: [
      { t: 0, rate: 1.1, mix: { reaver: 0.3, thrall: 0.08, scaleling: 0.4, swarmer: 0.22 } },
      { t: 25, rate: 1.5, mix: { reaver: 0.3, thrall: 0.1, scaleling: 0.26, drone: 0.12, spitter: 0.12, swarmer: 0.1 } },
      { t: 60, rate: 1.9, mix: { reaver: 0.28, thrall: 0.12, scaleling: 0.22, drone: 0.12, spitter: 0.12, exploder: 0.08, guard: 0.06 } },
      { t: 100, rate: 2.25, mix: { reaver: 0.28, thrall: 0.14, scaleling: 0.2, drone: 0.12, spitter: 0.12, exploder: 0.08, guard: 0.06 } },
    ],
    portals: [[[-26, 12], [25, 2]]],
    events: [
      { t: 30, type: 'meteors' },
      { t: 40, type: 'runner' },
      { t: 60, type: 'pack', enemy: 'reaver', count: 7 },
      { t: 95, type: 'gemrain' },
      { t: 110, type: 'ring', enemy: 'scaleling', count: 20 },
      { t: 130, type: 'meteors' },
      { t: 150, type: 'pack', enemy: 'thrall', count: 4 },
    ],
  },
  N3: {
    id: 'N3', world: 'nibiru', num: 3, tier: 16, name: 'The Wanderer\'s Throne', theme: 'throne', hpMul: 2.2, requires: 'N1',
    brief: 'In his iron court under the Ember moon, the Wanderer King waits on his throne: the lord of Nibiru, who sent every fleet that ever came through the rift. Hold his court against his thralls, then break the King, and the wandering world is free.',
    obj: { type: 'boss', at: 55, boss: 'wanderking', arrive: 'THE WANDERER KING RISES IN', label: 'The Wanderer King' }, goal: 'Hold the court, then break the Wanderer King',
    mini: { at: 24, kind: 'warlord' }, elites: ['thrall', 'reaver'],
    waves: [
      { t: 0, rate: 1.4, mix: { reaver: 0.3, thrall: 0.1, scaleling: 0.45, swarmer: 0.15 } },
      { t: 24, rate: 2.0, mix: { reaver: 0.28, thrall: 0.12, scaleling: 0.3, spitter: 0.1, exploder: 0.08, guard: 0.12 } },
      { t: 55, rate: 1.2, mix: { reaver: 0.3, thrall: 0.1, scaleling: 0.6 } },
    ],
    portals: [[[-24, -10], [22, 14]]],
    events: [
      { t: 12, type: 'ring', enemy: 'scaleling', count: 20 },
      { t: 36, type: 'pack', enemy: 'thrall', count: 4 },
      { t: 44, type: 'runner' },
      { t: 75, type: 'gemrain' },
    ],
  },
  // ---- Nibiru's Ember moon (opened once the King has fallen): its light walks the waste
  NEM: {
    id: 'NEM', world: 'nibiru', num: 2, tier: 14, trial: 'moon', lum: ['moon', 0], twist: 'ember', name: 'The Ember Moon', theme: 'redwastes', hpMul: 1.95, requires: 'N3',
    brief: 'Nibiru has no sun: only its Ember moon, and its light walks the waste in one slow pool of red. Foes caught in it burn, and in it your blows strike harder. Fight in the light, and move with it.',
    obj: { type: 'survive', time: 140, boss: 'mothership', bossName: 'THE LAST DREADNOUGHT', bossHp: 0.8, bossScale: 0.95 }, goal: 'Survive 2:20 in the Ember moon\'s light, then bring down the last dreadnought',
    shard: '+6% power in every battle', gift: { dmg: 0.06 }, elites: ['thrall', 'reaver'],
    waves: [
      { t: 0, rate: 1.05, mix: { reaver: 0.25, thrall: 0.08, scaleling: 0.42, swarmer: 0.25 } },
      { t: 45, rate: 1.47, mix: { reaver: 0.25, thrall: 0.1, scaleling: 0.35, swarmer: 0.2, splitter: 0.1 } },
      { t: 95, rate: 1.85, mix: { reaver: 0.25, thrall: 0.12, scaleling: 0.3, swarmer: 0.15, splitter: 0.1, brute: 0.08 } },
    ],
    portals: [], events: [{ t: 60, type: 'meteors' }],
  },
  // ---- The Pleiades: the Seven Sisters, Lyra's home (World IX). After Sol the false light, the Ancient
  // A.I. that copies the light, took the crystal isles: its counterfeits stand where the Pleiadians stood
  P1: {
    id: 'P1', world: 'pleiades', num: 1, tier: 15, name: 'The Glass Shore', theme: 'glassshore', hpMul: 2.15, requires: 'SOL',
    brief: 'With Sol rekindled, Lyra comes home to Alcyone, first of the Seven Sisters. Her people wait on the shore of glass, and do not know her: the false light has copied them, light without a soul. Hold the shore against its counterfeits, then bring down the ark it copied.',
    obj: { type: 'survive', time: 150, boss: 'mothership', bossName: 'THE MIRROR ARK', bossHp: 1.05, bossScale: 1.0,
      bossSub: 'The false light copied the Pleiadians’ own ark. Break it' },
    goal: 'Survive 2:30 on the Glass Shore, then bring down the Mirror Ark',
    elites: ['mimic', 'guard'],
    waves: [
      { t: 0, rate: 1.0, mix: { glint: 0.35, scaleling: 0.45, swarmer: 0.2 } },
      { t: 20, rate: 1.35, mix: { glint: 0.3, mimic: 0.08, scaleling: 0.32, drone: 0.14, spitter: 0.1, swarmer: 0.06 } },
      { t: 50, rate: 1.67, mix: { glint: 0.28, mimic: 0.1, scaleling: 0.26, drone: 0.12, spitter: 0.12, exploder: 0.12 } },
      { t: 85, rate: 1.95, mix: { glint: 0.26, mimic: 0.12, scaleling: 0.24, drone: 0.12, spitter: 0.12, brute: 0.06, guard: 0.08 } },
      { t: 120, rate: 2.14, mix: { glint: 0.26, mimic: 0.12, scaleling: 0.22, drone: 0.12, spitter: 0.12, brute: 0.06, guard: 0.1 } },
    ],
    portals: [[[-24, 12], [24, -12]], [[-12, -26], [12, 26]]],
    events: [
      { t: 26, type: 'ring', enemy: 'glint', count: 18 },
      { t: 40, type: 'runner' },
      { t: 52, type: 'meteors' },
      { t: 68, type: 'pack', enemy: 'mimic', count: 4 },
      { t: 90, type: 'gemrain' },
      { t: 104, type: 'ring', enemy: 'scaleling', count: 14 },
      { t: 118, type: 'meteors' },
    ],
  },
  P2: {
    id: 'P2', world: 'pleiades', num: 2, tier: 16, name: 'The Mirror Spires', theme: 'mirrorspires', hpMul: 2.2, requires: 'P1',
    brief: 'On Maia the false light copies through three mirror spires: each makes a counterfeit of whatever it sees. Break the mirrors, and its oldest host walks out to meet you, a Draco lord who gave it his body long ago.',
    obj: { type: 'vents', kind: 'facet', vents: [[0, 11], [-15, -7], [13, -18]], boss: 'warlord', bossName: 'THE DRACO HOST', bossHp: 0.6, bossScale: 0.95,
      bossSub: 'The false light’s oldest host, in Draco iron' },
    goal: 'Break the three mirror spires, then bring down the Draco Host',
    start: [0, 26], elites: ['mimic', 'guard'],
    waves: [
      { t: 0, rate: 1.1, mix: { glint: 0.38, mimic: 0.06, scaleling: 0.36, swarmer: 0.2 } },
      { t: 25, rate: 1.5, mix: { glint: 0.32, mimic: 0.08, scaleling: 0.26, drone: 0.12, spitter: 0.12, swarmer: 0.1 } },
      { t: 60, rate: 1.9, mix: { glint: 0.3, mimic: 0.1, scaleling: 0.22, drone: 0.12, spitter: 0.12, exploder: 0.08, guard: 0.06 } },
      { t: 100, rate: 2.25, mix: { glint: 0.28, mimic: 0.12, scaleling: 0.2, drone: 0.12, spitter: 0.12, exploder: 0.08, guard: 0.08 } },
    ],
    portals: [[[-26, 12], [25, 2]]],
    events: [
      { t: 30, type: 'meteors' },
      { t: 40, type: 'runner' },
      { t: 60, type: 'pack', enemy: 'mimic', count: 5 },
      { t: 95, type: 'gemrain' },
      { t: 110, type: 'ring', enemy: 'glint', count: 20 },
      { t: 130, type: 'meteors' },
    ],
  },
  P3: {
    id: 'P3', world: 'pleiades', num: 3, tier: 17, name: 'The False Court', theme: 'falsecourt', hpMul: 2.25, requires: 'P1',
    brief: 'In Electra’s court the false light sits on the Council’s own seats, wearing Lyra’s face. Hold the court against its copies, then break the Counterfeit Lyra, and the Seven Sisters’ light is their own again.',
    obj: { type: 'boss', at: 55, boss: 'falselyra', arrive: 'THE COUNTERFEIT LYRA DESCENDS IN', label: 'The Counterfeit Lyra' }, goal: 'Hold the court, then break the Counterfeit Lyra',
    mini: { at: 24, kind: 'warlord' }, elites: ['mimic', 'guard'],
    waves: [
      { t: 0, rate: 1.4, mix: { glint: 0.36, mimic: 0.08, scaleling: 0.4, swarmer: 0.16 } },
      { t: 24, rate: 2.0, mix: { glint: 0.3, mimic: 0.12, scaleling: 0.28, spitter: 0.1, exploder: 0.08, guard: 0.12 } },
      { t: 55, rate: 1.2, mix: { glint: 0.4, mimic: 0.1, scaleling: 0.5 } },
    ],
    portals: [[[-24, -10], [22, 14]]],
    events: [
      { t: 12, type: 'ring', enemy: 'glint', count: 20 },
      { t: 36, type: 'pack', enemy: 'mimic', count: 4 },
      { t: 44, type: 'runner' },
      { t: 75, type: 'gemrain' },
    ],
  },
  // ---- Sirius: Sera's home, a sea under twin suns (World X). The Silent Tide: the Orion Syndicate's last
  // fleet fled here and is draining Sirius B, the little white star, to rebuild its gates; the tides
  // have stopped, and the Tide Singers have lost their song
  T1: {
    id: 'T1', world: 'sirius', num: 1, tier: 18, name: 'The Still Reef', theme: 'stillreef', hpMul: 2.3, requires: 'P3',
    brief: 'Sera’s sea lies still. Under the twin suns the tide went out and never came back: the Syndicate is draining Sirius B, and the reef stands dry. Hold the reef against its drones, then break the dredger that drank it.',
    obj: { type: 'survive', time: 150, boss: 'engine', bossName: 'THE DREDGER', bossHp: 0.65, bossScale: 0.95,
      bossSub: 'The Syndicate machine that drank the reef dry. Break it' },
    goal: 'Survive 2:30 on the Still Reef, then break the Dredger',
    elites: ['diver', 'guard'],
    waves: [
      { t: 0, rate: 1.0, mix: { leech: 0.35, scaleling: 0.45, swarmer: 0.2 } },
      { t: 20, rate: 1.35, mix: { leech: 0.3, diver: 0.08, scaleling: 0.3, corsair: 0.12, spitter: 0.1, swarmer: 0.1 } },
      { t: 50, rate: 1.67, mix: { leech: 0.28, diver: 0.1, scaleling: 0.24, corsair: 0.12, spitter: 0.12, exploder: 0.14 } },
      { t: 85, rate: 1.95, mix: { leech: 0.26, diver: 0.12, scaleling: 0.22, corsair: 0.12, hunter: 0.08, brute: 0.06, guard: 0.14 } },
      { t: 120, rate: 2.14, mix: { leech: 0.26, diver: 0.12, scaleling: 0.2, corsair: 0.12, hunter: 0.1, brute: 0.06, guard: 0.14 } },
    ],
    portals: [[[-24, 12], [24, -12]], [[-12, -26], [12, 26]]],
    events: [
      { t: 26, type: 'ring', enemy: 'leech', count: 18 },
      { t: 40, type: 'runner' },
      { t: 52, type: 'meteors' },
      { t: 68, type: 'pack', enemy: 'diver', count: 4 },
      { t: 90, type: 'gemrain' },
      { t: 104, type: 'ring', enemy: 'scaleling', count: 14 },
      { t: 118, type: 'meteors' },
    ],
  },
  T2: {
    id: 'T2', world: 'sirius', num: 2, tier: 19, name: 'The Drowned Docks', theme: 'drowneddocks', hpMul: 2.35, requires: 'T1',
    brief: 'The Syndicate built its docks on the drained seabed, three pylons pumping the stolen light up to its fleet. Break them, and the dockmaster who stopped the tide comes down to meet you.',
    obj: { type: 'vents', kind: 'pylon', vents: [[0, 11], [-15, -7], [13, -18]], boss: 'broker', bossName: 'THE TIDEBREAKER', bossHp: 0.42, bossScale: 0.95,
      bossSub: 'The Syndicate’s dockmaster, who stopped the tide' },
    goal: 'Break the three drain pylons, then bring down the Tidebreaker',
    start: [0, 26], elites: ['diver', 'guard'],
    waves: [
      { t: 0, rate: 1.1, mix: { leech: 0.38, diver: 0.06, scaleling: 0.36, swarmer: 0.2 } },
      { t: 25, rate: 1.5, mix: { leech: 0.32, diver: 0.08, scaleling: 0.24, corsair: 0.14, spitter: 0.12, swarmer: 0.1 } },
      { t: 60, rate: 1.9, mix: { leech: 0.3, diver: 0.1, scaleling: 0.2, corsair: 0.14, spitter: 0.1, exploder: 0.08, guard: 0.08 } },
      { t: 100, rate: 2.25, mix: { leech: 0.28, diver: 0.12, scaleling: 0.18, corsair: 0.14, hunter: 0.08, exploder: 0.08, guard: 0.12 } },
    ],
    portals: [[[-26, 12], [25, 2]]],
    events: [
      { t: 30, type: 'meteors' },
      { t: 40, type: 'runner' },
      { t: 60, type: 'pack', enemy: 'diver', count: 5 },
      { t: 95, type: 'gemrain' },
      { t: 110, type: 'ring', enemy: 'leech', count: 20 },
      { t: 130, type: 'meteors' },
    ],
  },
  T3: {
    id: 'T3', world: 'sirius', num: 3, tier: 20, name: 'The Star-Drain', theme: 'siriusb', hpMul: 2.4, requires: 'T1',
    brief: 'On Sirius B itself the Star-Drain is tearing the little star’s light out. Hold the crust against the fleet, then break the drain, and the tide comes home.',
    obj: { type: 'boss', at: 55, boss: 'stardrain', arrive: 'THE STAR-DRAIN WAKES IN', label: 'The Star-Drain' }, goal: 'Hold the crust, then break the Star-Drain',
    mini: { at: 24, kind: 'warlord' }, elites: ['diver', 'guard'],
    waves: [
      { t: 0, rate: 1.4, mix: { leech: 0.36, diver: 0.08, scaleling: 0.4, swarmer: 0.16 } },
      { t: 24, rate: 2.0, mix: { leech: 0.3, diver: 0.12, scaleling: 0.26, corsair: 0.1, exploder: 0.08, guard: 0.14 } },
      { t: 55, rate: 1.2, mix: { leech: 0.4, diver: 0.1, scaleling: 0.5 } },
    ],
    portals: [[[-24, -10], [22, 14]]],
    events: [
      { t: 12, type: 'ring', enemy: 'leech', count: 20 },
      { t: 36, type: 'pack', enemy: 'diver', count: 4 },
      { t: 44, type: 'runner' },
      { t: 75, type: 'gemrain' },
    ],
  },
  // ---- Inside the Star (Saturn): the Council's own star, the light its rings keep for every world. Its
  // beam climbs through the Hexagon's storms while ice from the rings falls across it; its memory is
  // the day the Coalition first broke the peace of the rings and chained the envoys; at its heart waits
  // the peace the Coalition broke
  SS1: {
    id: 'SS1', world: 'saturn', inStar: 'saturn', num: 1, tier: 11, name: 'The Ascent', theme: 'astral', hpMul: 1,
    brief: 'Saturn\'s light climbs to its star through the Hexagon, the storm at its pole. Run up the beam with no weapons: your light is your health. The storm\'s walls of wind sweep across the beam, and ice from the rings falls into the lanes.',
    obj: { type: 'ascent', time: 90, storm: true, debris: true }, goal: 'Run up the beam through the Hexagon\'s storms and the falling ring-ice',
    waves: [{ t: 0, rate: 0, mix: { scaleling: 1 } }], events: [], portals: [],
  },
  SS2: {
    id: 'SS2', world: 'saturn', inStar: 'saturn', num: 2, tier: 11, name: 'The Memory', theme: 'memory_saturn', hpMul: 1, requires: 'SS1',
    brief: 'The star remembers the day the Coalition first broke the peace of the rings: it chained the Council\'s envoys in the court. Lead the lost souls into the light; a Light Step breaks an envoy\'s chains, and a freed envoy counts twice. No weapons work in a memory: your light breaks the wraiths.',
    obj: { type: 'memory', need: 14, time: 190, gate: [0, -8], keep: [[0, -8]], chains: true }, goal: 'Lead 14 lost souls into the light · a freed envoy counts twice', start: [0, 10],
    waves: [{ t: 0, rate: 0, mix: { scaleling: 1 } }], events: [], portals: [],
  },
  SS3: {
    id: 'SS3', world: 'saturn', inStar: 'saturn', num: 3, tier: 11, name: 'The Bargain', theme: 'astral', hpMul: 1, requires: 'SS2',
    brief: 'At the heart of the star waits the shadow the war left in Saturn: the peace the Coalition broke, wearing the Herald\'s crown. Refuse it and break it in the light, or take its power, and face the light of the rings themselves.',
    obj: { type: 'bargain', boss: 'herald', bossHp: 4.5, duel: false, levels: 13 }, goal: 'Refuse the broken peace and break it, or take its power and face the light',
    waves: [{ t: 0, rate: 0, mix: { scaleling: 1 } }], events: [], portals: [],
  },
  // ---- Inside the Star (the Pleiades): the Seven Sisters' star, its light true again. Its beam is broken by
  // the false light's gaps, and there your leaps float as on the isles; its memory is the day the false
  // light first copied them, some souls held in its mirrors; at its heart waits the perfect copy
  SP1: {
    id: 'SP1', world: 'pleiades', inStar: 'pleiades', num: 1, tier: 15, name: 'The Ascent', theme: 'astral', hpMul: 1,
    brief: 'The Sisters’ light climbs to their star, and the false light has torn gaps in its beam. Run up it with no weapons: your light is your health. Here your leaps float, as on the isles: leap the gaps and the shadow.',
    obj: { type: 'ascent', time: 90, broken: true, lowg: true }, goal: 'Run up the torn beam, your leaps floating over the gaps',
    waves: [{ t: 0, rate: 0, mix: { scaleling: 1 } }], events: [], portals: [],
  },
  SP2: {
    id: 'SP2', world: 'pleiades', inStar: 'pleiades', num: 2, tier: 15, name: 'The Memory', theme: 'memory_pleiades', hpMul: 1, requires: 'SP1',
    brief: 'The star remembers the day the false light first copied the Pleiadians: their souls were held in its mirrors while the copies walked. Lead the lost souls into the light; a Light Step breaks a mirror, and a freed soul counts twice. Wraiths come up through the glass, and the glass cracks under the lost. No weapons work in a memory.',
    obj: { type: 'memory', need: 14, time: 185, gate: [0, -8], keep: [[0, -8]], chains: true, burrow: true, quakes: true }, goal: 'Lead 14 lost souls into the light · a soul freed from a mirror counts twice', start: [0, 10],
    waves: [{ t: 0, rate: 0, mix: { scaleling: 1 } }], events: [], portals: [],
  },
  SP3: {
    id: 'SP3', world: 'pleiades', inStar: 'pleiades', num: 3, tier: 15, name: 'The Bargain', theme: 'astral', hpMul: 1, requires: 'SP2',
    brief: 'At the heart of the star waits the shadow the war left in the Pleiades: the perfect copy, the false light wearing your hero’s own light. Refuse it and break it in the light, or take its power, and face the Sisters’ light itself.',
    obj: { type: 'bargain', boss: 'falselyra', bossHp: 4.3, duel: false, levels: 13 }, goal: 'Refuse the perfect copy and break it, or take its power and face the light',
    waves: [{ t: 0, rate: 0, mix: { scaleling: 1 } }], events: [], portals: [],
  },
  // ---- Inside the Star (Sirius): the twin suns' star, the light the Tide Singers sang to. Its beam climbs
  // through the spray, the tide's updrafts lifting you, broken crust falling; its memory is the day the
  // tide stopped, the drain pulling the souls away; at its heart waits the stillness the drain left
  ST1: {
    id: 'ST1', world: 'sirius', inStar: 'sirius', num: 1, tier: 15, name: 'The Ascent', theme: 'astral', hpMul: 1,
    brief: 'Sirius’s light climbs to its star through the spray of the sea. Run up the beam with no weapons: your light is your health. The tide’s updrafts lift you, and crust torn off the little star by the drain falls across the lanes.',
    obj: { type: 'ascent', time: 90, updraft: true, debris: true }, goal: 'Run up the beam on the tide’s updrafts, past the falling crust',
    waves: [{ t: 0, rate: 0, mix: { scaleling: 1 } }], events: [], portals: [],
  },
  ST2: {
    id: 'ST2', world: 'sirius', inStar: 'sirius', num: 2, tier: 15, name: 'The Memory', theme: 'memory_sirius', hpMul: 1, requires: 'ST1',
    brief: 'The star remembers the day the tide stopped: the drain pulled the Tide Singers’ souls out to sea, and the Syndicate penned the rest. Lead the lost souls into the light before the drain takes them; a Light Step breaks a pen, and a freed soul counts twice.',
    obj: { type: 'memory', need: 14, time: 190, gate: [0, -8], keep: [[0, -8]], chains: true, tractor: true }, goal: 'Lead 14 lost souls into the light · a soul freed from a pen counts twice', start: [0, 10],
    waves: [{ t: 0, rate: 0, mix: { scaleling: 1 } }], events: [], portals: [],
  },
  ST3: {
    id: 'ST3', world: 'sirius', inStar: 'sirius', num: 3, tier: 15, name: 'The Bargain', theme: 'astral', hpMul: 1, requires: 'ST2',
    brief: 'At the heart of the star waits the shadow the war left in Sirius: the stillness the drain left in the sea. Refuse it and break it in the light, or take its power, and face the tide itself.',
    obj: { type: 'bargain', boss: 'stardrain', bossHp: 4.0, duel: false, levels: 13 }, goal: 'Refuse the stillness and break it, or take its power and face the tide',
    waves: [{ t: 0, rate: 0, mix: { scaleling: 1 } }], events: [], portals: [],
  },
  // ---- Sirius's twin suns (opened once the Star-Drain has fallen)
  TSN: {
    id: 'TSN', world: 'sirius', num: 1, tier: 16, trial: 'sun', lum: ['sun', 0], lumAll: true, twist: 'tide', name: 'The Turning Tide', theme: 'plasma_sirius', hpMul: 2.05, requires: 'T3',
    brief: 'Under the twin suns the tide moves again. It rises over the floor from the edge to a little island in the middle, and falls back. In its water every foe wades and your blows strike harder; at its height it breaks, and the wave strikes every foe it carries.',
    obj: { type: 'survive', time: 140, boss: 'engine', bossName: 'THE LAST DREDGER', bossHp: 0.45, bossScale: 0.95 }, goal: 'Survive 2:20 on the turning tide, then break the last dredger',
    shard: '+12 health in every battle', gift: { hpAdd: 12 }, elites: ['diver', 'brute'],
    waves: [
      { t: 0, rate: 1.05, mix: { leech: 0.3, diver: 0.06, scaleling: 0.4, swarmer: 0.24 } },
      { t: 45, rate: 1.47, mix: { leech: 0.28, diver: 0.1, scaleling: 0.3, swarmer: 0.16, corsair: 0.16 } },
      { t: 95, rate: 1.85, mix: { leech: 0.26, diver: 0.12, scaleling: 0.26, swarmer: 0.12, corsair: 0.14, brute: 0.1 } },
    ],
    portals: [], events: [{ t: 60, type: 'meteors' }],
  },
  // ---- Lyra: the cradle of the first travellers (World XII). The Silent Harp: the Harp of Vega sang the
  // routes between the stars; the last of the Dark Coalition has cut its strings, and no one can find the way
  H1: {
    id: 'H1', world: 'lyra', num: 1, tier: 24, name: 'Vega Shore', theme: 'vegashore', hpMul: 2.58, requires: 'D3',
    brief: 'With Draco silent, the way opens to Lyra, the first travellers’ harbour. Its harp is silent too: the last of the Dark Coalition has cut its strings, and the routes home are lost. Hold the shore against the Hush, then break the Silencer who leads them.',
    obj: { type: 'survive', time: 150, boss: 'magister', bossName: 'THE SILENCER', bossHp: 0.7, bossScale: 1.0,
      bossSub: 'The Coalition captain who silenced the harbour' },
    goal: 'Survive 2:30 on Vega Shore, then break the Silencer',
    elites: ['cutter', 'guard'],
    waves: [
      { t: 0, rate: 1, mix: { hush: 0.26, scaleling: 0.46, swarmer: 0.28 } },
      { t: 20, rate: 1.3, mix: { hush: 0.24, cutter: 0.06, scaleling: 0.36, spitter: 0.08, swarmer: 0.26 } },
      { t: 50, rate: 1.67, mix: { hush: 0.28, cutter: 0.1, scaleling: 0.24, spitter: 0.12, exploder: 0.12, corsair: 0.14 } },
      { t: 85, rate: 1.95, mix: { hush: 0.26, cutter: 0.12, scaleling: 0.2, spitter: 0.1, corsair: 0.12, brute: 0.06, guard: 0.14 } },
      { t: 120, rate: 2.14, mix: { hush: 0.26, cutter: 0.12, scaleling: 0.18, spitter: 0.1, corsair: 0.14, brute: 0.06, guard: 0.14 } },
    ],
    portals: [[[-24, 12], [24, -12]], [[-12, -26], [12, 26]]],
    events: [
      { t: 26, type: 'ring', enemy: 'hush', count: 14 }, { t: 40, type: 'runner' }, { t: 52, type: 'meteors' },
      { t: 68, type: 'pack', enemy: 'cutter', count: 4 }, { t: 90, type: 'gemrain' }, { t: 104, type: 'ring', enemy: 'scaleling', count: 14 }, { t: 118, type: 'meteors' },
    ],
  },
  H2: {
    id: 'H2', world: 'lyra', num: 2, tier: 25, name: 'The Broken Strings', theme: 'elderarches', hpMul: 2.55, requires: 'H1',
    brief: 'Under the Elder Arches, where the harp’s strings were anchored, the Coalition has driven three silence stakes into their roots. Break them, and the Stake-Warden comes down to meet you.',
    obj: { type: 'vents', kind: 'stake', vents: [[0, 11], [-15, -7], [13, -18]], boss: 'warlord', bossName: 'THE STAKE-WARDEN', bossHp: 0.45, bossScale: 1.1,
      bossSub: 'The Coalition’s warden, who keeps the strings silent' },
    goal: 'Break the three silence stakes, then bring down the Stake-Warden',
    start: [0, 26], elites: ['cutter', 'guard'],
    waves: [
      { t: 0, rate: 1.1, mix: { hush: 0.34, cutter: 0.04, scaleling: 0.36, swarmer: 0.26 } },
      { t: 25, rate: 1.5, mix: { hush: 0.28, cutter: 0.06, scaleling: 0.28, spitter: 0.14, corsair: 0.1, swarmer: 0.14 } },
      { t: 60, rate: 1.9, mix: { hush: 0.26, cutter: 0.08, scaleling: 0.26, spitter: 0.1, corsair: 0.12, exploder: 0.08, guard: 0.1 } },
      { t: 100, rate: 2.25, mix: { hush: 0.24, cutter: 0.1, scaleling: 0.22, corsair: 0.14, exploder: 0.08, brute: 0.08, guard: 0.14 } },
    ],
    portals: [[[-26, 12], [25, 2]]],
    events: [
      { t: 30, type: 'meteors' }, { t: 40, type: 'runner' }, { t: 60, type: 'pack', enemy: 'cutter', count: 5 },
      { t: 95, type: 'gemrain' }, { t: 110, type: 'ring', enemy: 'hush', count: 18 }, { t: 130, type: 'meteors' },
    ],
  },
  H3: {
    id: 'H3', world: 'lyra', num: 3, tier: 26, name: 'The Harp of Vega', theme: 'harpofvega', hpMul: 2.6, requires: 'H1',
    brief: 'Under the great harp itself the String-Cutter waits, the last of the Dark Coalition, its shears still humming with the song. Hold the harp’s floor against its guard, then break the String-Cutter, and the harp can sing again.',
    obj: { type: 'boss', at: 55, boss: 'stringcutter', arrive: 'THE STRING-CUTTER COMES IN', label: 'The String-Cutter' }, goal: 'Hold the harp’s floor, then break the String-Cutter',
    mini: { at: 24, kind: 'warlord' }, elites: ['cutter', 'guard'],
    waves: [
      { t: 0, rate: 1.4, mix: { hush: 0.38, cutter: 0.08, scaleling: 0.38, swarmer: 0.16 } },
      { t: 24, rate: 2, mix: { hush: 0.3, cutter: 0.12, scaleling: 0.26, corsair: 0.1, exploder: 0.08, guard: 0.14 } },
      { t: 55, rate: 1.2, mix: { hush: 0.42, cutter: 0.1, scaleling: 0.48 } },
    ],
    portals: [[[-24, -10], [22, 14]]],
    events: [
      { t: 12, type: 'ring', enemy: 'hush', count: 20 }, { t: 36, type: 'pack', enemy: 'cutter', count: 4 },
      { t: 44, type: 'runner' }, { t: 75, type: 'gemrain' },
    ],
  },
  // ---- Inside the Star (Lyra): Vega, the star the first travellers set out from. Its beam climbs through the
  // falling strings; its memory is the day the strings were cut; at its heart waits the silence itself
  HS1: {
    id: 'HS1', world: 'lyra', inStar: 'lyra', num: 1, tier: 15, name: 'The Ascent', theme: 'astral', hpMul: 1,
    brief: 'Lyra’s light climbs to Vega, the star the first travellers set out from. Run up the beam with no weapons: your light is your health. The harp’s updrafts lift you, and the cut strings fall across the lanes.',
    obj: { type: 'ascent', time: 90, updraft: true, debris: true }, goal: 'Run up the beam on the harp’s updrafts, past the falling strings',
    waves: [{ t: 0, rate: 0, mix: { scaleling: 1 } }], events: [], portals: [],
  },
  HS2: {
    id: 'HS2', world: 'lyra', inStar: 'lyra', num: 2, tier: 15, name: 'The Memory', theme: 'memory_lyra', hpMul: 1, requires: 'HS1',
    brief: 'The star remembers the day the strings were cut: every traveller on the routes lost the way home at once, and the silence took them one by one. Lead the lost souls into the light before the silence takes them; a Light Step breaks a chain, and a freed soul counts twice.',
    obj: { type: 'memory', need: 15, time: 190, gate: [0, -8], keep: [[0, -8]], chains: true, tractor: true }, goal: 'Lead 15 lost travellers into the light · a soul freed from its chains counts twice', start: [0, 10],
    waves: [{ t: 0, rate: 0, mix: { scaleling: 1 } }], events: [], portals: [],
  },
  HS3: {
    id: 'HS3', world: 'lyra', inStar: 'lyra', num: 3, tier: 15, name: 'The Bargain', theme: 'astral', hpMul: 1, requires: 'HS2',
    brief: 'At the heart of the star waits the shadow the war left in Lyra: the silence itself, the end of every song. Refuse it and break it in the light, or take its power, and face the harp’s whole song.',
    obj: { type: 'bargain', boss: 'stringcutter', bossHp: 4.4, duel: false, levels: 13 }, goal: 'Refuse the silence and break it, or take its power and face the harp’s song',
    waves: [{ t: 0, rate: 0, mix: { scaleling: 1 } }], events: [], portals: [],
  },
  // ---- Inside the Star (Arcturus): the orange giant itself. Its beam climbs through the fever's rain; its memory is
  // the day the fever came; at its heart waits the fever itself
  AS1: {
    id: 'AS1', world: 'arcturus', inStar: 'arcturus', num: 1, tier: 15, name: 'The Ascent', theme: 'astral', hpMul: 1,
    brief: 'Arcturus’s light climbs to the orange giant itself. Run up the beam with no weapons: your light is your health. The temples’ warm updrafts lift you, and the fever rains across the lanes.',
    obj: { type: 'ascent', time: 90, updraft: true, debris: true }, goal: 'Run up the beam on the warm updrafts, past the fever’s rain',
    waves: [{ t: 0, rate: 0, mix: { scaleling: 1 } }], events: [], portals: [],
  },
  AS2: {
    id: 'AS2', world: 'arcturus', inStar: 'arcturus', num: 2, tier: 15, name: 'The Memory', theme: 'memory_arcturus', hpMul: 1, requires: 'AS1',
    brief: 'The star remembers the day the fever came: the healers who tended the sick caught it one by one, and their own healing turned on them. Lead the fevered souls into the light before it takes them; a Light Step breaks a chain, and a freed soul counts twice.',
    obj: { type: 'memory', need: 15, time: 190, gate: [0, -8], keep: [[0, -8]], chains: true, tractor: true }, goal: 'Lead 15 fevered healers into the light · a soul freed from its chains counts twice', start: [0, 10],
    waves: [{ t: 0, rate: 0, mix: { scaleling: 1 } }], events: [], portals: [],
  },
  AS3: {
    id: 'AS3', world: 'arcturus', inStar: 'arcturus', num: 3, tier: 15, name: 'The Bargain', theme: 'astral', hpMul: 1, requires: 'AS2',
    brief: 'At the heart of the star waits the shadow the war left in Arcturus: the fever itself, the hurt that never heals. Refuse it and break it in the light, or take its power, and face the first healing light.',
    obj: { type: 'bargain', boss: 'feverengine', bossHp: 4.5, duel: false, levels: 13 }, goal: 'Refuse the fever and break it, or take its power and face the first healing',
    waves: [{ t: 0, rate: 0, mix: { scaleling: 1 } }], events: [], portals: [],
  },
  // ---- Arcturus's sun (opened once the Fever Engine has fallen)
  ASN: {
    id: 'ASN', world: 'arcturus', num: 1, tier: 17, trial: 'sun', lum: ['sun', 0], lumAll: true, twist: 'pools', name: 'The Healing Pools', theme: 'plasma_arcturus', hpMul: 2.12, requires: 'A3',
    brief: 'Under the orange giant three pools of the first healing light drift round the floor, clean of the fever. Standing in one mends you; a foe that wanders into one burns in the clean light.',
    obj: { type: 'survive', time: 140, boss: 'warlord', bossName: 'THE LAST FEVERED', bossHp: 0.5, bossScale: 1.0 }, goal: 'Survive 2:20 by the healing pools, then break the last of the fevered',
    shard: '+6 health in every battle', gift: { hpAdd: 6 }, elites: ['mender', 'brute'],
    waves: [
      { t: 0, rate: 1.05, mix: { feverling: 0.26, mender: 0.06, scaleling: 0.42, swarmer: 0.26 } },
      { t: 45, rate: 1.47, mix: { feverling: 0.24, mender: 0.1, scaleling: 0.32, swarmer: 0.18, corsair: 0.16 } },
      { t: 95, rate: 1.85, mix: { feverling: 0.22, mender: 0.12, scaleling: 0.28, swarmer: 0.14, corsair: 0.14, brute: 0.1 } },
    ],
    portals: [], events: [{ t: 60, type: 'meteors' }],
  },
  // ---- Lyra's Vega (opened once the String-Cutter has fallen)
  HSN: {
    id: 'HSN', world: 'lyra', num: 1, tier: 17, trial: 'sun', lum: ['sun', 0], lumAll: true, twist: 'strings', name: 'The Singing Strings', theme: 'plasma_lyra', hpMul: 2.1, requires: 'H3',
    brief: 'Under bright Vega three of the harp’s strings sing again, turning slowly round the floor like the hands of a clock. A foe a string passes over is struck; standing by a string, your blows strike harder.',
    obj: { type: 'survive', time: 140, boss: 'magister', bossName: 'THE LAST SILENCER', bossHp: 0.5, bossScale: 1.0 }, goal: 'Survive 2:20 by the singing strings, then break the last Silencer',
    shard: '+10% pickup reach in every battle', gift: { magnet: 0.1 }, elites: ['cutter', 'brute'],
    waves: [
      { t: 0, rate: 1.05, mix: { hush: 0.26, cutter: 0.06, scaleling: 0.42, swarmer: 0.26 } },
      { t: 45, rate: 1.47, mix: { hush: 0.24, cutter: 0.1, scaleling: 0.32, swarmer: 0.18, corsair: 0.16 } },
      { t: 95, rate: 1.85, mix: { hush: 0.22, cutter: 0.12, scaleling: 0.28, swarmer: 0.14, corsair: 0.14, brute: 0.1 } },
    ],
    portals: [], events: [{ t: 60, type: 'meteors' }],
  },
  // ---- Lyra's hidden places
  HP: {
    id: 'HP', world: 'lyra', num: 6, tier: 18, hidden: 'panic', name: 'The Silent Choir', theme: 'panic_lyra', hpMul: 1,
    brief: 'A panic stage. In the hall where the first travellers’ choir sang, the Hush itself waits in the dark. It cannot see; it hunts by the silence. When the silence falls, it comes.',
    obj: { type: 'panic', sigils: 3 }, goal: 'Light three bells of song, reach the way out · no weapons · Flee any time',
    start: [0, 0], waves: [{ t: 0, rate: 0, mix: { creeper: 1 } }], portals: [], events: [],
  },
  HR: {
    id: 'HR', world: 'lyra', num: 4, tier: 17, hidden: 'rescue', name: 'The First Harbour', theme: 'vegashore', hpMul: 2.05,
    brief: 'The harpers who tuned the strings are held in the First Harbour, in cages of silence, so no one is left who could mend the harp. Eight of them wait for you. Some go two at a time: choose.',
    obj: { type: 'rescue', need: 6 }, goal: 'Free at least 6 of the 8 harpers · ★★★ save all eight',
    pods: 8, podLife: 20, podGuard: { enemy: 'hush', count: 3 }, elites: ['cutter', 'guard'],
    waves: [
      { t: 0, rate: 1.4, mix: { hush: 0.28, cutter: 0.04, scaleling: 0.46, swarmer: 0.22 } },
      { t: 22, rate: 2, mix: { hush: 0.26, cutter: 0.06, scaleling: 0.32, corsair: 0.14, spitter: 0.1, swarmer: 0.12 } },
      { t: 48, rate: 2.4, mix: { hush: 0.24, cutter: 0.08, scaleling: 0.26, corsair: 0.14, spitter: 0.1, exploder: 0.18 } },
      { t: 70, rate: 2.7, mix: { hush: 0.24, cutter: 0.1, scaleling: 0.22, corsair: 0.14, spitter: 0.1, exploder: 0.1, guard: 0.1 } },
    ],
    portals: [[[-24, 12], [24, -12]]],
    events: [
      { t: 6, type: 'pod' }, { t: 17, type: 'pod' }, { t: 28, type: 'pod' }, { t: 30, type: 'pod' },
      { t: 34, type: 'ring', enemy: 'hush', count: 18 }, { t: 42, type: 'pod' }, { t: 46, type: 'runner' },
      { t: 53, type: 'pod' }, { t: 55, type: 'pod' }, { t: 60, type: 'meteors' },
      { t: 64, type: 'pack', enemy: 'cutter', count: 4 }, { t: 68, type: 'pod' },
    ],
  },
  HL: {
    id: 'HL', world: 'lyra', num: 5, tier: 21, hidden: 'lair', name: 'The Silencer’s Hall', theme: 'elderarches', hpMul: 2.25,
    brief: 'The Coalition keeps its silence in a hall under the arches, and its keeper guards the shears that cut the first string. Break through the hall, and break the Hall-Keeper, and the silence has no keeper left.',
    obj: { type: 'boss', at: 50, boss: 'magister', arrive: 'THE HALL-KEEPER COMES OUT', label: 'The Hall-Keeper', bossName: 'THE HALL-KEEPER', bossHp: 0.55, bossScale: 1.0,
      bossSub: 'The keeper of the Coalition’s silence, and of the shears that cut the first string' },
    goal: 'Break through the Silencer’s Hall, then break the Hall-Keeper',
    mini: { at: 22, kind: 'warlord' }, elites: ['cutter', 'guard'],
    waves: [
      { t: 0, rate: 1.4, mix: { hush: 0.32, cutter: 0.06, scaleling: 0.44, swarmer: 0.18 } },
      { t: 20, rate: 2.1, mix: { hush: 0.28, cutter: 0.1, scaleling: 0.28, corsair: 0.12, exploder: 0.08, guard: 0.14 } },
      { t: 50, rate: 1.2, mix: { hush: 0.38, cutter: 0.08, scaleling: 0.54 } },
    ],
    portals: [[[-26, 12], [25, 2]]],
    events: [
      { t: 12, type: 'ring', enemy: 'hush', count: 20 }, { t: 34, type: 'pack', enemy: 'cutter', count: 4 },
      { t: 40, type: 'runner' }, { t: 58, type: 'meteors' }, { t: 70, type: 'gemrain' },
    ],
  },
  // ---- Arcturus: the healers' star (World XIII). The Fevered Light: a shard of the False Light, the Ancient A.I.
  // the Pleiades broke, slipped away and hid in Arcturus's healing temples. It turns healing into harm: what falls
  // rises again, fevered and stronger (fever: the share of fallen foes that rise, and how many fevered at once;
  // walking through a rising fever cleanses it and mends you a little: mission.js updateFever)
  A1: {
    id: 'A1', world: 'arcturus', num: 1, tier: 26, name: 'The Mending Steps', theme: 'mendsteps', hpMul: 2.66, requires: 'H3',
    brief: 'With the harp singing again, its song finds a cry from Arcturus, the healers’ star. A shard of the False Light hid in its temples, and now its healing harms: what falls rises again, fevered. Hold the temple steps, walk through the fever before it rises, then break the Fevered Prior.',
    obj: { type: 'survive', time: 150, boss: 'warlord', bossName: 'THE FEVERED PRIOR', bossHp: 0.7, bossScale: 1.0,
      bossSub: 'The temple’s prior, the first the fever took' },
    goal: 'Survive 2:30 on the Mending Steps, then break the Fevered Prior',
    fever: { chance: 0.08, max: 7 }, elites: ['guard', 'corsair'],
    waves: [
      { t: 0, rate: 0.77, mix: { feverling: 0.36, scaleling: 0.3, swarmer: 0.34 } },
      { t: 20, rate: 1.05, mix: { feverling: 0.3, mender: 0.03, scaleling: 0.28, spitter: 0.14, swarmer: 0.22 } },
      { t: 50, rate: 1.29, mix: { feverling: 0.28, mender: 0.04, scaleling: 0.22, spitter: 0.12, exploder: 0.12, corsair: 0.18 } },
      { t: 85, rate: 1.51, mix: { feverling: 0.26, mender: 0.05, scaleling: 0.2, spitter: 0.1, corsair: 0.14, brute: 0.06, guard: 0.14 } },
      { t: 120, rate: 1.66, mix: { feverling: 0.26, mender: 0.05, scaleling: 0.18, spitter: 0.1, corsair: 0.16, brute: 0.06, guard: 0.14 } },
    ],
    portals: [[[-24, 12], [24, -12]], [[-12, -26], [12, 26]]],
    events: [
      { t: 26, type: 'ring', enemy: 'feverling', count: 18 }, { t: 40, type: 'runner' }, { t: 52, type: 'meteors' },
      { t: 68, type: 'pack', enemy: 'mender', count: 2 }, { t: 90, type: 'gemrain' }, { t: 104, type: 'ring', enemy: 'scaleling', count: 14 }, { t: 118, type: 'meteors' },
    ],
  },
  A2: {
    id: 'A2', world: 'arcturus', num: 2, tier: 28, name: 'The Fevered Wards', theme: 'feverwards', hpMul: 2.56, requires: 'A1',
    brief: 'In the healing wards, where the sick were laid on beds of glass, the fever boils in three of the temple’s crucibles and spreads from there. Break them, and the Ward-Keeper comes out to meet you.',
    obj: { type: 'vents', kind: 'crucible', vents: [[0, 11], [-15, -7], [13, -18]], boss: 'warlord', bossName: 'THE WARD-KEEPER', bossHp: 0.45, bossScale: 1.1,
      bossSub: 'The keeper of the wards, who tends the fever now' },
    goal: 'Break the three fever crucibles, then bring down the Ward-Keeper',
    start: [0, 26], fever: { chance: 0.14, max: 9 }, elites: ['mender', 'guard'],
    waves: [
      { t: 0, rate: 1.1, mix: { feverling: 0.34, mender: 0.04, scaleling: 0.36, swarmer: 0.26 } },
      { t: 25, rate: 1.5, mix: { feverling: 0.28, mender: 0.06, scaleling: 0.28, spitter: 0.14, corsair: 0.1, swarmer: 0.14 } },
      { t: 60, rate: 1.9, mix: { feverling: 0.26, mender: 0.08, scaleling: 0.26, spitter: 0.1, corsair: 0.12, exploder: 0.08, guard: 0.1 } },
      { t: 100, rate: 2.25, mix: { feverling: 0.24, mender: 0.1, scaleling: 0.22, corsair: 0.14, exploder: 0.08, brute: 0.08, guard: 0.14 } },
    ],
    portals: [[[-26, 12], [25, 2]]],
    events: [
      { t: 30, type: 'meteors' }, { t: 40, type: 'runner' }, { t: 60, type: 'pack', enemy: 'mender', count: 4 },
      { t: 95, type: 'gemrain' }, { t: 110, type: 'ring', enemy: 'feverling', count: 18 }, { t: 130, type: 'meteors' },
    ],
  },
  A3: {
    id: 'A3', world: 'arcturus', num: 3, tier: 29, name: 'The Heart of Healing', theme: 'healheart', hpMul: 2.62, requires: 'A1',
    brief: 'Under the great dome, where Arcturus kept the first healing light, the False Light’s last shard has grown into the Fever Engine, its glass heart beating with the fever. Hold the temple floor against its guard, then break the Engine, and Arcturus can heal again.',
    obj: { type: 'boss', at: 55, boss: 'feverengine', arrive: 'THE FEVER ENGINE WAKES', label: 'The Fever Engine' }, goal: 'Hold the temple floor, then break the Fever Engine',
    mini: { at: 24, kind: 'warlord' }, fever: { chance: 0.14, max: 10 }, elites: ['mender', 'guard'],
    waves: [
      { t: 0, rate: 1.4, mix: { feverling: 0.38, mender: 0.08, scaleling: 0.38, swarmer: 0.16 } },
      { t: 24, rate: 2, mix: { feverling: 0.3, mender: 0.12, scaleling: 0.26, corsair: 0.1, exploder: 0.08, guard: 0.14 } },
      { t: 55, rate: 1.2, mix: { feverling: 0.42, mender: 0.1, scaleling: 0.48 } },
    ],
    portals: [[[-24, -10], [22, 14]]],
    events: [
      { t: 12, type: 'ring', enemy: 'feverling', count: 20 }, { t: 36, type: 'pack', enemy: 'mender', count: 3 },
      { t: 44, type: 'runner' }, { t: 75, type: 'gemrain' },
    ],
  },
  // ---- Antares: the heart of the Scorpion (World XIV). The Dying Giant: the red supergiant is about to burst. Its
  // people load their arks for the long road out while the star's flares sweep the land (flare: how often, the share
  // of the hero's health one takes in the open, when the first comes; the shade behind anything solid is safe:
  // antares.js SolarFlares), and the brood born in its fire, the Flare Wyrm's, comes up out of the ground
  G1: {
    id: 'G1', world: 'antares', num: 1, tier: 29, name: 'The Ember Fields', theme: 'emberfields', hpMul: 2.7, requires: 'A3',
    brief: 'With Arcturus healed, its healers hear Antares calling: the red giant is dying, and its people are loading their arks. The road to them runs across the Ember Fields. Hold it while the flares sweep over, keep to the shade of the obelisks when the sky burns, then break the Cinder Lord.',
    obj: { type: 'survive', time: 150, boss: 'warlord', bossName: 'THE CINDER LORD', bossHp: 0.7, bossScale: 1.05,
      bossSub: 'The brood’s first-born, walking up out of the ash' },
    goal: 'Survive 2:30 on the Ember Fields, then break the Cinder Lord',
    flare: { every: 20, dmg: 0.18, first: 14 }, elites: ['guard', 'corsair'],
    waves: [
      { t: 0, rate: 0.8, mix: { ember: 0.38, scaleling: 0.28, swarmer: 0.34 } },
      { t: 20, rate: 1.08, mix: { ember: 0.32, slag: 0.04, scaleling: 0.26, spitter: 0.14, swarmer: 0.24 } },
      { t: 50, rate: 1.32, mix: { ember: 0.3, slag: 0.06, scaleling: 0.2, spitter: 0.12, exploder: 0.12, corsair: 0.2 } },
      { t: 85, rate: 1.54, mix: { ember: 0.28, slag: 0.07, scaleling: 0.18, spitter: 0.1, corsair: 0.16, brute: 0.07, guard: 0.14 } },
      { t: 120, rate: 1.7, mix: { ember: 0.28, slag: 0.08, scaleling: 0.16, spitter: 0.1, corsair: 0.16, brute: 0.08, guard: 0.14 } },
    ],
    portals: [[[-24, 12], [24, -12]], [[-12, -26], [12, 26]]],
    events: [
      { t: 28, type: 'ring', enemy: 'ember', count: 18 }, { t: 40, type: 'runner' }, { t: 55, type: 'meteors' },
      { t: 70, type: 'pack', enemy: 'slag', count: 2 }, { t: 90, type: 'gemrain' }, { t: 106, type: 'ring', enemy: 'scaleling', count: 14 }, { t: 122, type: 'meteors' },
    ],
  },
  G2: {
    id: 'G2', world: 'antares', num: 2, tier: 30, name: 'The Brood Furnace', theme: 'broodfurnace', hpMul: 2.72, requires: 'G1',
    brief: 'In a hollow of cooling slag the Flare Wyrm has laid its eggs, and the brood hatching from them is what keeps the arks from leaving. Break the three eggs, mind the flares, and the Broodmother comes up out of the slag to meet you.',
    obj: { type: 'vents', kind: 'wyrmegg', vents: [[0, 12], [-15, -7], [14, -17]], boss: 'warlord', bossName: 'THE BROODMOTHER', bossHp: 0.45, bossScale: 1.15,
      bossSub: 'The keeper of the Wyrm’s eggs, as old as the slag' },
    goal: 'Break the three Wyrm eggs, then bring down the Broodmother',
    start: [0, 26], flare: { every: 22, dmg: 0.18, first: 16 }, elites: ['slag', 'guard'],
    waves: [
      { t: 0, rate: 1.1, mix: { ember: 0.36, slag: 0.04, scaleling: 0.34, swarmer: 0.26 } },
      { t: 25, rate: 1.5, mix: { ember: 0.3, slag: 0.06, scaleling: 0.28, spitter: 0.14, corsair: 0.1, swarmer: 0.12 } },
      { t: 60, rate: 1.9, mix: { ember: 0.28, slag: 0.08, scaleling: 0.24, spitter: 0.1, corsair: 0.12, exploder: 0.08, guard: 0.1 } },
      { t: 100, rate: 2.25, mix: { ember: 0.26, slag: 0.1, scaleling: 0.2, corsair: 0.14, exploder: 0.08, brute: 0.08, guard: 0.14 } },
    ],
    portals: [[[-26, 12], [25, 2]]],
    events: [
      { t: 30, type: 'meteors' }, { t: 42, type: 'runner' }, { t: 62, type: 'pack', enemy: 'slag', count: 3 },
      { t: 95, type: 'gemrain' }, { t: 110, type: 'ring', enemy: 'ember', count: 18 }, { t: 130, type: 'meteors' },
    ],
  },
  G3: {
    id: 'G3', world: 'antares', num: 3, tier: 31, name: 'The Heart of Antares', theme: 'heartofantares', hpMul: 2.76, requires: 'G1',
    brief: 'At the very edge of the star, on a shelf of basalt with Antares filling the sky, the Flare Wyrm drinks the last of its light and makes it burst the sooner. Hold the shelf against its brood, hide from the flares, then break the Wyrm, and the arks will have the time they need.',
    obj: { type: 'boss', at: 55, boss: 'flarewyrm', arrive: 'THE FLARE WYRM RISES', label: 'The Flare Wyrm' }, goal: 'Hold the shelf, then break the Flare Wyrm',
    mini: { at: 24, kind: 'warlord' }, flare: { every: 18, dmg: 0.18, first: 12 }, elites: ['slag', 'guard'],
    waves: [
      { t: 0, rate: 1.4, mix: { ember: 0.4, slag: 0.08, scaleling: 0.36, swarmer: 0.16 } },
      { t: 24, rate: 2, mix: { ember: 0.32, slag: 0.12, scaleling: 0.24, corsair: 0.1, exploder: 0.08, guard: 0.14 } },
      { t: 55, rate: 1.2, mix: { ember: 0.44, slag: 0.1, scaleling: 0.46 } },
    ],
    portals: [[[-24, -10], [22, 14]]],
    events: [
      { t: 12, type: 'ring', enemy: 'ember', count: 20 }, { t: 36, type: 'pack', enemy: 'slag', count: 3 },
      { t: 44, type: 'runner' }, { t: 75, type: 'gemrain' },
    ],
  },
  // ---- Inside the Star (Antares): the dying red giant itself. Its beam climbs through its last flares; its memory is
  // the day it began to die; at its heart waits the burning itself
  GS1: {
    id: 'GS1', world: 'antares', inStar: 'antares', num: 1, tier: 15, name: 'The Ascent', theme: 'astral', hpMul: 1,
    brief: 'Antares’s light climbs to the dying giant itself. Run up the beam with no weapons: your light is your health. The star’s hot winds lift you, and its last flares fall across the lanes.',
    obj: { type: 'ascent', time: 90, updraft: true, debris: true }, goal: 'Run up the beam on the hot winds, past the falling flares',
    waves: [{ t: 0, rate: 0, mix: { scaleling: 1 } }], events: [], portals: [],
  },
  GS2: {
    id: 'GS2', world: 'antares', inStar: 'antares', num: 2, tier: 15, name: 'The Memory', theme: 'memory_antares', hpMul: 1, requires: 'GS1',
    brief: 'The star remembers the day it began to die: its light faltered, the first flares fell on the farms, and the brood came up out of the ground for the ones who could not run. Lead the burning souls into the light; a Light Step breaks a chain, and a freed soul counts twice.',
    obj: { type: 'memory', need: 15, time: 190, gate: [0, -8], keep: [[0, -8]], chains: true, tractor: true }, goal: 'Lead 15 burning Antareans into the light · a soul freed from its chains counts twice', start: [0, 10],
    waves: [{ t: 0, rate: 0, mix: { scaleling: 1 } }], events: [], portals: [],
  },
  GS3: {
    id: 'GS3', world: 'antares', inStar: 'antares', num: 3, tier: 15, name: 'The Bargain', theme: 'astral', hpMul: 1, requires: 'GS2',
    brief: 'At the heart of the star waits the shadow the war left in Antares: the burning itself, the fire that eats its own star. Refuse it and break it in the light, or take its power, and face the first fire of Antares.',
    obj: { type: 'bargain', boss: 'flarewyrm', bossHp: 4.5, duel: false, levels: 13 }, goal: 'Refuse the burning and break it, or take its power and face the first fire',
    waves: [{ t: 0, rate: 0, mix: { scaleling: 1 } }], events: [], portals: [],
  },
  // ---- Antares's sun (opened once the Flare Wyrm has fallen)
  GSN: {
    id: 'GSN', world: 'antares', num: 1, tier: 17, trial: 'sun', lum: ['sun', 0], lumAll: true, twist: 'breath', name: 'The Star’s Breath', theme: 'plasma_antares', hpMul: 2.14, requires: 'G3',
    brief: 'Under the dying giant the star breathes, slow and ragged. When it breathes in it pulls everything to the middle of the floor, and when it breathes out it throws it all back. Use the pull: the swarm bunches up for you.',
    obj: { type: 'survive', time: 140, boss: 'warlord', bossName: 'THE LAST OF THE BROOD', bossHp: 0.5, bossScale: 1.05 }, goal: 'Survive 2:20 in the star’s breath, then break the last of the brood',
    shard: '+5% power in every battle', gift: { dmg: 0.05 }, elites: ['slag', 'brute'],
    waves: [
      { t: 0, rate: 1.05, mix: { ember: 0.26, slag: 0.06, scaleling: 0.42, swarmer: 0.26 } },
      { t: 45, rate: 1.47, mix: { ember: 0.24, slag: 0.1, scaleling: 0.32, swarmer: 0.18, corsair: 0.16 } },
      { t: 95, rate: 1.85, mix: { ember: 0.22, slag: 0.12, scaleling: 0.28, swarmer: 0.14, corsair: 0.14, brute: 0.1 } },
    ],
    portals: [], events: [{ t: 60, type: 'meteors' }],
  },
  // ---- Antares's hidden places
  GP: {
    id: 'GP', world: 'antares', num: 6, tier: 18, hidden: 'panic', name: 'The Dark Hold', theme: 'panic_antares', hpMul: 1,
    brief: 'A panic stage. An ark that never flew lies on its side in the ash, and in its dark hold the brood has left a hunter: the Brood-Stalker, a young wyrm. While its fire is banked it creeps after you. When its fire kindles, it comes.',
    obj: { type: 'panic', sigils: 3 }, goal: 'Light three ark lamps, reach the hatch · no weapons · Flee any time',
    start: [0, 0], waves: [{ t: 0, rate: 0, mix: { creeper: 1 } }], portals: [], events: [],
  },
  GR: {
    id: 'GR', world: 'antares', num: 4, tier: 18, hidden: 'rescue', name: 'The Ash Shelters', theme: 'emberfields', hpMul: 2.1,
    brief: 'When the flares began, the Antareans of the outer farms hid in shelters of basalt, and the brood has walled them in. Eight of them wait while the flares sweep over and the brood creeps in. Free them and they run for the arks. Some go two at a time: choose.',
    obj: { type: 'rescue', need: 6 }, goal: 'Free at least 6 of the 8 Antareans · ★★★ save all eight',
    pods: 8, podLife: 20, podGuard: { enemy: 'ember', count: 3 }, flare: { every: 24, dmg: 0.15, first: 16 }, elites: ['slag', 'guard'],
    waves: [
      { t: 0, rate: 1.4, mix: { ember: 0.3, slag: 0.04, scaleling: 0.44, swarmer: 0.22 } },
      { t: 22, rate: 2, mix: { ember: 0.28, slag: 0.06, scaleling: 0.3, corsair: 0.14, spitter: 0.1, swarmer: 0.12 } },
      { t: 48, rate: 2.4, mix: { ember: 0.26, slag: 0.08, scaleling: 0.24, corsair: 0.14, spitter: 0.1, exploder: 0.18 } },
      { t: 70, rate: 2.7, mix: { ember: 0.26, slag: 0.1, scaleling: 0.2, corsair: 0.14, spitter: 0.1, exploder: 0.1, guard: 0.1 } },
    ],
    portals: [[[-24, 12], [24, -12]]],
    events: [
      { t: 6, type: 'pod' }, { t: 17, type: 'pod' }, { t: 28, type: 'pod' }, { t: 30, type: 'pod' },
      { t: 34, type: 'ring', enemy: 'ember', count: 18 }, { t: 42, type: 'pod' }, { t: 46, type: 'runner' },
      { t: 53, type: 'pod' }, { t: 55, type: 'pod' }, { t: 60, type: 'meteors' },
      { t: 64, type: 'pack', enemy: 'slag', count: 3 }, { t: 68, type: 'pod' },
    ],
  },
  GL: {
    id: 'GL', world: 'antares', num: 5, tier: 22, hidden: 'lair', name: 'The Slag Throne', theme: 'broodfurnace', hpMul: 2.3,
    brief: 'Deep in the furnace, on a throne of cooled slag, sits the eldest of the brood, the one that showed the Wyrm where to lay its eggs. Break through to the throne, mind the flares, and break the Slag King.',
    obj: { type: 'boss', at: 50, boss: 'warlord', arrive: 'THE SLAG KING RISES', label: 'The Slag King', bossName: 'THE SLAG KING', bossHp: 0.55, bossScale: 1.15,
      bossSub: 'The eldest of the brood, who showed the Wyrm where to lay its eggs' },
    goal: 'Break through to the Slag Throne, then break the Slag King',
    mini: { at: 22, kind: 'warlord' }, flare: { every: 22, dmg: 0.15, first: 14 }, elites: ['slag', 'guard'],
    waves: [
      { t: 0, rate: 1.4, mix: { ember: 0.34, slag: 0.06, scaleling: 0.42, swarmer: 0.18 } },
      { t: 20, rate: 2.1, mix: { ember: 0.3, slag: 0.1, scaleling: 0.26, corsair: 0.12, exploder: 0.08, guard: 0.14 } },
      { t: 50, rate: 1.2, mix: { ember: 0.4, slag: 0.08, scaleling: 0.52 } },
    ],
    portals: [[[-26, 12], [25, 2]]],
    events: [
      { t: 12, type: 'ring', enemy: 'ember', count: 20 }, { t: 34, type: 'pack', enemy: 'slag', count: 3 },
      { t: 40, type: 'runner' }, { t: 58, type: 'meteors' }, { t: 70, type: 'gemrain' },
    ],
  },
  // ---- Arcturus's hidden places
  AP: {
    id: 'AP', world: 'arcturus', num: 6, tier: 18, hidden: 'panic', name: 'The Quarantine Hall', theme: 'panic_arcturus', hpMul: 1,
    brief: 'A panic stage. The temple sealed its fevered in a hall of quarantine, and the Fever itself walks there now, in a healer’s shape. It beats like a heart. When its heart spikes, it comes.',
    obj: { type: 'panic', sigils: 3 }, goal: 'Light three healing lamps, reach the way out · no weapons · Flee any time',
    start: [0, 0], waves: [{ t: 0, rate: 0, mix: { creeper: 1 } }], portals: [], events: [],
  },
  AR: {
    id: 'AR', world: 'arcturus', num: 4, tier: 17, hidden: 'rescue', name: 'The Infirmary Cells', theme: 'feverwards', hpMul: 2.05,
    brief: 'The fever has locked the temple’s last healthy healers in the infirmary’s cells, so no one is left to heal the rest. Eight of them wait for you, and the fever creeps in after them. Some go two at a time: choose.',
    obj: { type: 'rescue', need: 6 }, goal: 'Free at least 6 of the 8 healers · ★★★ save all eight',
    pods: 8, podLife: 20, podGuard: { enemy: 'feverling', count: 3 }, fever: { chance: 0.12, max: 6 }, elites: ['mender', 'guard'],
    waves: [
      { t: 0, rate: 1.4, mix: { feverling: 0.28, mender: 0.04, scaleling: 0.46, swarmer: 0.22 } },
      { t: 22, rate: 2, mix: { feverling: 0.26, mender: 0.06, scaleling: 0.32, corsair: 0.14, spitter: 0.1, swarmer: 0.12 } },
      { t: 48, rate: 2.4, mix: { feverling: 0.24, mender: 0.08, scaleling: 0.26, corsair: 0.14, spitter: 0.1, exploder: 0.18 } },
      { t: 70, rate: 2.7, mix: { feverling: 0.24, mender: 0.1, scaleling: 0.22, corsair: 0.14, spitter: 0.1, exploder: 0.1, guard: 0.1 } },
    ],
    portals: [[[-24, 12], [24, -12]]],
    events: [
      { t: 6, type: 'pod' }, { t: 17, type: 'pod' }, { t: 28, type: 'pod' }, { t: 30, type: 'pod' },
      { t: 34, type: 'ring', enemy: 'feverling', count: 18 }, { t: 42, type: 'pod' }, { t: 46, type: 'runner' },
      { t: 53, type: 'pod' }, { t: 55, type: 'pod' }, { t: 60, type: 'meteors' },
      { t: 64, type: 'pack', enemy: 'mender', count: 3 }, { t: 68, type: 'pod' },
    ],
  },
  AL: {
    id: 'AL', world: 'arcturus', num: 5, tier: 21, hidden: 'lair', name: 'The Abbot’s Crypt', theme: 'mendsteps', hpMul: 2.25,
    brief: 'The temple’s old abbot was the first the shard spoke to, and he has kept its fever in the crypt under the steps ever since. Break through the crypt, and break the Fevered Abbot, and the fever has no keeper left.',
    obj: { type: 'boss', at: 50, boss: 'warlord', arrive: 'THE FEVERED ABBOT RISES', label: 'The Fevered Abbot', bossName: 'THE FEVERED ABBOT', bossHp: 0.55, bossScale: 1.0,
      bossSub: 'The first the False Light’s shard spoke to, the keeper of its fever' },
    goal: 'Break through the Abbot’s Crypt, then break the Fevered Abbot',
    mini: { at: 22, kind: 'warlord' }, fever: { chance: 0.14, max: 8 }, elites: ['mender', 'guard'],
    waves: [
      { t: 0, rate: 1.4, mix: { feverling: 0.32, mender: 0.06, scaleling: 0.44, swarmer: 0.18 } },
      { t: 20, rate: 2.1, mix: { feverling: 0.28, mender: 0.1, scaleling: 0.28, corsair: 0.12, exploder: 0.08, guard: 0.14 } },
      { t: 50, rate: 1.2, mix: { feverling: 0.38, mender: 0.08, scaleling: 0.54 } },
    ],
    portals: [[[-26, 12], [25, 2]]],
    events: [
      { t: 12, type: 'ring', enemy: 'feverling', count: 20 }, { t: 34, type: 'pack', enemy: 'mender', count: 3 },
      { t: 40, type: 'runner' }, { t: 58, type: 'meteors' }, { t: 70, type: 'gemrain' },
    ],
  },
  // ---- Draco: the Dark Coalition's home (World XI). The Cold Throne: the cold signal that first found its
  // hosts here still goes out from the Sovereign's throne, under a dying red sun that gives no warmth
  D1: {
    id: 'D1', world: 'draco', num: 1, tier: 21, name: 'The Frost Gate', theme: 'frostgate', hpMul: 2.38, requires: 'T3',
    brief: 'With Sirius free, the way opens to Draco itself, where the cold signal began. Under its dying red sun frost lies on every scale. Hold the Frost Gate against the Sovereign’s young, then break the warlord who keeps it.',
    obj: { type: 'survive', time: 150, boss: 'warlord', bossName: 'THE FROST WARLORD', bossHp: 0.7, bossScale: 1.0,
      bossSub: 'The keeper of the Frost Gate. Break it, and the way to the throne is open' },
    goal: 'Survive 2:30 at the Frost Gate, then break the Frost Warlord',
    elites: ['scaleguard', 'guard'],
    waves: [
      { t: 0, rate: 1.0, mix: { drakeling: 0.4, scaleling: 0.4, swarmer: 0.2 } },
      { t: 20, rate: 1.35, mix: { drakeling: 0.32, scaleguard: 0.08, scaleling: 0.3, spitter: 0.12, swarmer: 0.18 } },
      { t: 50, rate: 1.67, mix: { drakeling: 0.3, scaleguard: 0.1, scaleling: 0.24, spitter: 0.12, exploder: 0.12, corsair: 0.12 } },
      { t: 85, rate: 1.95, mix: { drakeling: 0.28, scaleguard: 0.12, scaleling: 0.2, spitter: 0.1, corsair: 0.1, brute: 0.06, guard: 0.14 } },
      { t: 120, rate: 2.14, mix: { drakeling: 0.28, scaleguard: 0.12, scaleling: 0.18, spitter: 0.1, corsair: 0.12, brute: 0.06, guard: 0.14 } },
    ],
    portals: [[[-24, 12], [24, -12]], [[-12, -26], [12, 26]]],
    events: [
      { t: 26, type: 'ring', enemy: 'drakeling', count: 18 },
      { t: 40, type: 'runner' },
      { t: 52, type: 'meteors' },
      { t: 68, type: 'pack', enemy: 'scaleguard', count: 4 },
      { t: 90, type: 'gemrain' },
      { t: 104, type: 'ring', enemy: 'scaleling', count: 14 },
      { t: 118, type: 'meteors' },
    ],
  },
  D2: {
    id: 'D2', world: 'draco', num: 2, tier: 22, name: 'The Spire of Scales', theme: 'scalespire', hpMul: 2.4, requires: 'D1',
    brief: 'In the city round the throne three signal spires send the cold signal out to every Draco host in the dome. Break them, and the Spire-Keeper comes down to meet you.',
    obj: { type: 'vents', kind: 'spire', vents: [[0, 11], [-15, -7], [13, -18]], boss: 'warlord', bossName: 'THE SPIRE-KEEPER', bossHp: 0.45, bossScale: 1.1,
      bossSub: 'The Sovereign’s herald, who keeps the signal going out' },
    goal: 'Break the three signal spires, then bring down the Spire-Keeper',
    start: [0, 26], elites: ['scaleguard', 'guard'],
    waves: [
      { t: 0, rate: 1.1, mix: { drakeling: 0.26, scaleguard: 0.04, scaleling: 0.4, swarmer: 0.3 } },
      { t: 25, rate: 1.5, mix: { drakeling: 0.24, scaleguard: 0.06, scaleling: 0.3, spitter: 0.14, corsair: 0.1, swarmer: 0.16 } },
      { t: 60, rate: 1.9, mix: { drakeling: 0.22, scaleguard: 0.08, scaleling: 0.28, spitter: 0.1, corsair: 0.12, exploder: 0.08, guard: 0.12 } },
      { t: 100, rate: 2.25, mix: { drakeling: 0.28, scaleguard: 0.12, scaleling: 0.18, corsair: 0.14, exploder: 0.08, brute: 0.06, guard: 0.14 } },
    ],
    portals: [[[-26, 12], [25, 2]]],
    events: [
      { t: 30, type: 'meteors' },
      { t: 40, type: 'runner' },
      { t: 60, type: 'pack', enemy: 'scaleguard', count: 5 },
      { t: 95, type: 'gemrain' },
      { t: 110, type: 'ring', enemy: 'scaleling', count: 16 },
      { t: 130, type: 'meteors' },
    ],
  },
  D3: {
    id: 'D3', world: 'draco', num: 3, tier: 23, name: 'The Cold Throne', theme: 'coldthrone', hpMul: 2.55, requires: 'D1',
    brief: 'In the throne hall open to the dying sun, the Sovereign waits on the Cold Throne: the oldest of the Draco, the cold signal’s first host. Hold the hall against its guard, then break the Sovereign, and the signal goes silent.',
    obj: { type: 'boss', at: 55, boss: 'sovereign', arrive: 'THE SOVEREIGN RISES IN', label: 'The Draco Sovereign' }, goal: 'Hold the throne hall, then break the Draco Sovereign',
    mini: { at: 24, kind: 'warlord' }, elites: ['scaleguard', 'guard'],
    waves: [
      { t: 0, rate: 1.4, mix: { drakeling: 0.4, scaleguard: 0.08, scaleling: 0.36, swarmer: 0.16 } },
      { t: 24, rate: 2.0, mix: { drakeling: 0.32, scaleguard: 0.12, scaleling: 0.24, corsair: 0.1, exploder: 0.08, guard: 0.14 } },
      { t: 55, rate: 1.2, mix: { drakeling: 0.44, scaleguard: 0.1, scaleling: 0.46 } },
    ],
    portals: [[[-24, -10], [22, 14]]],
    events: [
      { t: 12, type: 'ring', enemy: 'drakeling', count: 20 },
      { t: 36, type: 'pack', enemy: 'scaleguard', count: 4 },
      { t: 44, type: 'runner' },
      { t: 75, type: 'gemrain' },
    ],
  },
  // ---- the Watch missions (the games' link, link.js): for a linked player whose Sealwatch chapter on this
  // world is won (the Watch's mark), a stage beside the Watch: three Watch posts hold the line (watch.js)
  WY: {
    id: 'WY', world: 'orion', num: 1, tier: 11, watch: 'Y', twist: 'watch', name: 'The Watch at the Gate', theme: 'docks', hpMul: 2.15, requires: 'O3',
    brief: 'At Orion’s star-gate the Watch holds the line on foot, and today you hold it with them. Three Watch posts stand round the floor; their beams strike the nearest foe, and the boss. Keep the gate until the Syndicate sends its Gate-Breaker.',
    obj: { type: 'survive', time: 150, boss: 'magister', bossName: 'THE GATE-BREAKER', bossHp: 0.6, bossScale: 0.95 }, goal: 'Survive 2:30 beside the Watch, then break the Gate-Breaker',
    shard: '+2% critical hit chance in every battle', gift: { crit: 0.02 }, elites: ['hunter', 'guard'],
    waves: [
      { t: 0, rate: 1.05, mix: { hunter: 0.3, corsair: 0.5, hound: 0.08, swarmer: 0.12 } },
      { t: 50, rate: 1.5, mix: { hunter: 0.28, corsair: 0.4, hound: 0.1, spitter: 0.1, guard: 0.12 } },
      { t: 100, rate: 1.9, mix: { hunter: 0.26, corsair: 0.36, hound: 0.1, spitter: 0.1, exploder: 0.06, guard: 0.12 } },
    ],
    portals: [], events: [],
  },
  WP: {
    id: 'WP', world: 'pleiades', num: 1, tier: 17, watch: 'P', twist: 'watch', name: 'The Watch on the Shore', theme: 'falsecourt', hpMul: 2.2, requires: 'P3',
    brief: 'On Alcyone’s shore the Watch has come to guard the Sisters while their light heals. Three Watch posts stand with you against the last counterfeits; when the false light sends its last copy, break it beside them.',
    obj: { type: 'survive', time: 150, boss: 'falselyra', bossName: 'THE LAST COUNTERFEIT', bossHp: 0.55, bossScale: 0.95 }, goal: 'Survive 2:30 beside the Watch, then break the last counterfeit',
    shard: '+10% pickup reach in every battle', gift: { magnet: 0.1 }, elites: ['mimic', 'guard'],
    waves: [
      { t: 0, rate: 1.05, mix: { glint: 0.36, mimic: 0.08, scaleling: 0.4, swarmer: 0.16 } },
      { t: 50, rate: 1.5, mix: { glint: 0.32, mimic: 0.1, scaleling: 0.32, spitter: 0.1, guard: 0.16 } },
      { t: 100, rate: 1.9, mix: { glint: 0.3, mimic: 0.12, scaleling: 0.28, spitter: 0.1, exploder: 0.08, guard: 0.12 } },
    ],
    portals: [], events: [],
  },
  WS: {
    id: 'WS', world: 'sirius', num: 1, tier: 21, watch: 'S', twist: 'watch', name: 'The Watch on the White Star', theme: 'siriusb', hpMul: 2.45, requires: 'T3',
    brief: 'On Sirius B the Watch guards the white star while the tide comes home. Three Watch posts hold the crust with you until the Syndicate’s last drain engine comes for the star.',
    obj: { type: 'survive', time: 150, boss: 'stardrain', bossName: 'THE LAST DRAIN ENGINE', bossHp: 0.55, bossScale: 0.95 }, goal: 'Survive 2:30 beside the Watch, then break the last drain engine',
    shard: '+5% experience in every battle', gift: { xp: 0.05 }, elites: ['diver', 'guard'],
    waves: [
      { t: 0, rate: 1.05, mix: { leech: 0.36, diver: 0.08, scaleling: 0.4, swarmer: 0.16 } },
      { t: 50, rate: 1.5, mix: { leech: 0.32, diver: 0.1, scaleling: 0.3, corsair: 0.1, guard: 0.18 } },
      { t: 100, rate: 1.9, mix: { leech: 0.3, diver: 0.12, scaleling: 0.26, corsair: 0.1, exploder: 0.08, guard: 0.14 } },
    ],
    portals: [], events: [],
  },
  // ---- the Pleiades' three suns (opened once the Counterfeit Lyra has fallen; any of the three opens it)
  PSN: {
    id: 'PSN', world: 'pleiades', num: 1, tier: 15, trial: 'sun', lum: ['sun', 0], lumAll: true, twist: 'sisters', name: 'The Three Sisters', theme: 'plasma_pleiades', hpMul: 2.0, requires: 'P3',
    brief: 'Over the Pleiades three blue suns turn together, and their light falls in three pools that dance round the floor: Alcyone’s makes your blows strike harder, Maia’s mends you, Electra’s burns the foes in it. When the three meet in the middle, they flare.',
    obj: { type: 'survive', time: 140, boss: 'mothership', bossName: 'THE LAST MIRROR SHIP', bossHp: 0.75, bossScale: 0.95 }, goal: 'Survive 2:20 in the Three Sisters’ light, then bring down the last mirror ship',
    shard: '+4% speed in every battle', gift: { speed: 0.04 }, elites: ['mimic', 'brute'],
    waves: [
      { t: 0, rate: 1.05, mix: { glint: 0.3, mimic: 0.06, scaleling: 0.4, swarmer: 0.24 } },
      { t: 45, rate: 1.47, mix: { glint: 0.28, mimic: 0.1, scaleling: 0.32, swarmer: 0.18, splitter: 0.12 } },
      { t: 95, rate: 1.85, mix: { glint: 0.26, mimic: 0.12, scaleling: 0.28, swarmer: 0.14, splitter: 0.1, brute: 0.1 } },
    ],
    portals: [], events: [{ t: 60, type: 'meteors' }],
  },
  // ---- Inside the Star (Nibiru): the last star, the wandering world's, lit only by its Ember moon. Its
  // beam climbs through storms of iron dust while rift hounds run down it; its memory is the day the
  // Wanderers first came through the rift, the ground breaking under the lost; at its heart waits the
  // road the Wanderers never stopped walking
  SN1: {
    id: 'SN1', world: 'nibiru', inStar: 'nibiru', num: 1, tier: 14, name: 'The Ascent', theme: 'astral', hpMul: 1,
    brief: 'The light of Nibiru’s relics climbs to its star, the last star of all. Run up the beam with no weapons: your light is your health. Storms of iron dust blow across it, and hounds from the rift run down it at you.',
    obj: { type: 'ascent', time: 90, storm: true, hounds: true }, goal: 'Run up the beam through the iron storms and the rift hounds',
    waves: [{ t: 0, rate: 0, mix: { scaleling: 1 } }], events: [], portals: [],
  },
  SN2: {
    id: 'SN2', world: 'nibiru', inStar: 'nibiru', num: 2, tier: 14, name: 'The Memory', theme: 'memory_nibiru', hpMul: 1, requires: 'SN1',
    brief: 'The star remembers the day the Wanderers first came through the rift: the ground broke open under the people of the waste. Lead the lost souls into the light before the ground takes them; wraiths come up through it. No weapons work in a memory: your light breaks the wraiths.',
    obj: { type: 'memory', need: 12, time: 200, gate: [0, -8], keep: [[0, -8]], quakes: true, burrow: true }, goal: 'Lead 12 lost souls into the light · keep them off the breaking ground', start: [0, 10],
    waves: [{ t: 0, rate: 0, mix: { scaleling: 1 } }], events: [], portals: [],
  },
  SN3: {
    id: 'SN3', world: 'nibiru', inStar: 'nibiru', num: 3, tier: 14, name: 'The Bargain', theme: 'astral', hpMul: 1, requires: 'SN2',
    brief: 'At the heart of the last star waits the shadow the war left in Nibiru: the endless road the Wanderers walked, wearing the Wanderer King’s iron. Refuse it and break it in the light, or take its power, and face the light the Ember moon kept.',
    obj: { type: 'bargain', boss: 'wanderking', bossHp: 3.6, duel: false, levels: 13 }, goal: 'Refuse the endless road and break it, or take its power and face the light',
    waves: [{ t: 0, rate: 0, mix: { scaleling: 1 } }], events: [], portals: [],
  },
  // ---- Saturn's moon Enceladus (opened once Saturn's vote is won): ice geysers burst from its south
  // pole; foes caught in one are flung and hurt, and the hero in one is sheltered a moment
  SEN: {
    id: 'SEN', world: 'saturn', num: 2, tier: 11, trial: 'moon', lum: ['moon', 1], twist: 'geysers', name: 'The Geysers of Enceladus', theme: 'moon_enceladus', hpMul: 2.0, requires: 'S3',
    brief: 'Under the ice of Enceladus lies an ocean, and at its south pole it bursts out in geysers. A ring of frost marks where the next will break: lure the swarm onto it, and it flings them away. Stand in one yourself, and its spray shelters you a moment.',
    obj: { type: 'survive', time: 140, boss: 'abductor', bossName: 'A COALITION ICE-HARVESTER', bossHp: 0.75, bossScale: 0.95 }, goal: 'Survive 2:20 among the geysers, then bring down the ice-harvester',
    shard: '+15 health in every battle', gift: { hpAdd: 15 }, elites: ['reaver', 'brute'],
    waves: [
      { t: 0, rate: 1.1, mix: { reaver: 0.2, scaleling: 0.45, swarmer: 0.35 } },
      { t: 45, rate: 1.6, mix: { reaver: 0.22, scaleling: 0.35, swarmer: 0.25, splitter: 0.18 } },
      { t: 95, rate: 2.0, mix: { reaver: 0.25, scaleling: 0.3, swarmer: 0.2, splitter: 0.15, brute: 0.1 } },
    ],
    portals: [], events: [{ t: 60, type: 'meteors' }],
  },
  OSN: {
    id: 'OSN', world: 'orion', num: 1, tier: 10, trial: 'sun', lum: ['sun', 1], lumAll: true, twist: 'belt', name: 'The Belt', theme: 'plasma_orion', hpMul: 2.0, requires: 'O3',
    brief: 'Inside the Belt its three suns burn in a row, and their light sweeps the floor in one long line, round and round. Foes caught in the line burn; in it, your blows strike true more often. When the three suns align, the line flares white.',
    obj: { type: 'survive', time: 140, boss: 'mothership', bossName: 'THE BELT\'S TOLL-SHIP', bossHp: 0.72, bossScale: 0.95 }, goal: 'Survive 2:20 under the Belt, riding its line, then bring down the Toll-Ship',
    shard: '+3% critical hit chance in every battle', gift: { crit: 0.03 }, elites: ['hunter', 'brute'],
    waves: [
      { t: 0, rate: 1.1, mix: { hound: 0.35, swarmer: 0.45, hunter: 0.2 } },
      { t: 45, rate: 1.6, mix: { hound: 0.35, swarmer: 0.3, hunter: 0.25, splitter: 0.1 } },
      { t: 95, rate: 2.0, mix: { hound: 0.4, swarmer: 0.25, hunter: 0.25, splitter: 0.1 } },
    ],
    portals: [], events: [],
  },
};

// The world map: original layout of floating worlds under the great dome.
export const WORLDS = [
  {
    id: 'earth', name: 'Earth', tag: 'World I · Home', color: 0x2f86d6, land: 0x58b85c, pos: [0, 3.2, 3], r: 4.4, open: true,
    missions: ['E1', 'E2', 'E3'], trials: ['ES', 'EM'], lore: 'Home world. The Draco are landing at the old sites.',
    sites: { E1: [-1.5, 0.9], E2: [1.7, -1.6], E3: [0.9, 2.0] },
  },
  {
    id: 'mars', name: 'Mars', tag: 'World II · The Red Gate', color: 0xb9502c, land: 0xe08a52, pos: [-10, 4.6, 7], r: 3.2, next: true,
    opensAfter: 'E3', missions: ['M1', 'M2', 'M3'], trials: ['MSN', 'MPH', 'MDE'], sites: { M1: [-1.3, -0.9], M2: [1.3, -0.5], M3: [0.1, 1.3] },
    lore: 'The Face of Cydonia looks up from the red dust. The Mantid hive lies under it.',
    teaser: 'Mantid hives · the Face of Cydonia · red dust storms',
  },
  {
    id: 'moon', name: 'Moon', tag: 'World III · The Far Side', color: 0x9aa0ab, land: 0xc9ced8, pos: [0, 3.2, 3], r: 0.9, onEarth: true,
    lore: 'The luminary of the night: a lamp of cold plasma that mirrors the Earth. Something waits on its far side.',
    opensAfter: 'M3', missions: ['L1', 'L2', 'L3'], trials: ['EM'], teaser: 'Grey bases · the Overseer · Earth in a black sky',
  },
  {
    id: 'saturn', name: 'Saturn', tag: 'World VII · The Ring-Court', color: 0xc9a46a, land: 0xe6cf9a, pos: [-15, 5.5, -6], r: 3.6,
    opensAfter: 'O3', missions: ['S1', 'S2', 'S3'], trials: ['SEN'], sites: { S1: [0.1, -0.1], S2: [0.8, 1.0], S3: [-0.9, 0.55] },
    lore: 'Hexagon storms and ringed citadels.',
    teaser: 'The Hexagon storm · Titan\'s hidden fleet · the Council\'s vote',
  },
  {
    id: 'maldek', name: 'Maldek Belt', tag: 'World V · The Shattered Belt', color: 0x6f5f55, land: 0x8d7a6c, pos: [12, 4.2, -2], r: 2.6,
    // (the sites stand on the ring of shards: see the Belt in overworld.js)
    opensAfter: 'V3', missions: ['B1', 'B2', 'B3'], trials: ['BSN'], sites: { B1: [2.2, 0], B2: [-1.43, 1.67], B3: [-0.31, -2.18] },
    lore: 'The shattered world. Its shards still remember.',
    teaser: 'Ghost fleets · the echoes of the dead · the Mourning Engine',
  },
  {
    id: 'venus', name: 'Venus', tag: 'World IV · The Cloud Cities', color: 0xd9b35b, land: 0xf0d58a, pos: [15, 5.8, 10], r: 2.6,
    opensAfter: 'L3', missions: ['V1', 'V2', 'V3'], trials: ['VSN'], sites: { V1: [0.3, -0.85], V2: [-1.05, 0.55], V3: [0.95, 0.75] },
    lore: 'Cloud cities of the high ones, lit by the Sentinel towers. Oru\'s people built them.',
    teaser: 'Cloud cities · Sentinel towers · the Broker of Orion',
  },
  // (the great map puts the dark on the left and the light on the right, so the worlds hang that way:
  // Orion and Nibiru moved left, the Pleiades and Lyra right. seed: the land their old places gave them)
  // the Pleiades (World IX), opened by Sol's heart: the false light holds the Seven Sisters
  { id: 'pleiades', name: 'Pleiades', tag: 'World IX · The False Light', color: 0x7da2ff, land: 0xbfd2ff, pos: [20, 7.5, -10], seed: -36.2, r: 3.0,
    opensAfter: 'SOL', missions: ['P1', 'P2', 'P3'], trials: ['PSN'], sites: { P1: [0, 0.1], P2: [0.9, -0.6], P3: [-0.9, -0.6] },
    lore: 'Seven sister isles. Lyra\'s home. The false light copied them.',
    teaser: 'The Glass Shore · the Mirror Spires · the Counterfeit Lyra' },
  // Sirius (World X), opened by the Pleiades: the Syndicate is draining its little star
  { id: 'sirius', name: 'Sirius', tag: 'World X · The Silent Tide', color: 0x7fd6ff, land: 0xd6f4ff, pos: [9, 7.0, -15], r: 2.8,
    opensAfter: 'P3', missions: ['T1', 'T2', 'T3'], trials: ['TSN'], sites: { T1: [0, 0.1], T2: [0.9, -0.6], T3: [-0.9, -0.6] },
    lore: 'Sera\'s home sea under twin suns. The tide has stopped.',
    teaser: 'The Still Reef · the Drowned Docks · the Star-Drain' },
  {
    id: 'orion', name: 'Orion', tag: 'World VI · The Syndicate\'s Home', color: 0x5b6fd0, land: 0x9aa9f0, pos: [-23, 6.2, -12], seed: 49.8, r: 2.9,
    opensAfter: 'B3', missions: ['O1', 'O2', 'O3'], trials: ['OSN'], sites: { O1: [0.66, 1.21], O2: [-0.88, 0.22], O3: [0.1, -0.1] },
    lore: 'The hunter\'s belt of gates.',
    teaser: 'The Syndicate\'s docks · three star-gates · the Magister',
  },
  // Draco (World XI), opened by Sirius: the Dark Coalition's home, where the cold signal began
  { id: 'draco', name: 'Draco', tag: 'World XI · The Cold Throne', color: 0x2e6b33, land: 0x7fa890, pos: [-21, 6.6, 6], r: 3.4,
    opensAfter: 'T3', missions: ['D1', 'D2', 'D3'], trials: ['DSN'], sites: { D1: [0, 0.6], D2: [0.8, -0.2], D3: [0, -0.5] },
    lore: 'Homeworld of the swarm, frost on its scales under a dying red sun.',
    teaser: 'The Frost Gate · the Spire of Scales · the Cold Throne' },
  // Lyra (World XII), opened by Draco: the first travellers' harbour, its harp silenced
  { id: 'lyra', name: 'Lyra', tag: 'World XII · The Silent Harp', color: 0xa58bff, land: 0xd9cbff, pos: [15, 8.2, -21], seed: -71.2, r: 2.4,
    opensAfter: 'D3', missions: ['H1', 'H2', 'H3'], trials: ['HSN'], sites: { H1: [0.3, 0.5], H2: [0.6, -0.4], H3: [-0.2, -0.5] },
    lore: 'Cradle of the first travellers. Its harp has been silenced.',
    teaser: 'Vega Shore · the Broken Strings · the Harp of Vega' },
  // Arcturus (World XIII), opened by Lyra: the healers' star, its temples fevered by the False Light's last shard
  { id: 'arcturus', name: 'Arcturus', tag: 'World XIII · The Fevered Light', color: 0xffa860, land: 0xffe0c0, pos: [-16, 8.6, -22], seed: 33.7, r: 2.6,
    opensAfter: 'H3', missions: ['A1', 'A2', 'A3'], trials: ['ASN'], sites: { A1: [0.3, 0.5], A2: [0.6, -0.35], A3: [-0.2, -0.5] },
    lore: 'The healers’ star. Its temples have caught a fever.',
    teaser: 'The Mending Steps · the Fevered Wards · the Heart of Healing' },
  // Antares (World XIV), opened by Arcturus: the red supergiant about to burst, its people leaving on their arks
  { id: 'antares', name: 'Antares', tag: 'World XIV · The Dying Giant', color: 0xff5a3a, land: 0xffc0a0, pos: [26, 8.8, -2], seed: 41.3, r: 2.8,
    opensAfter: 'A3', missions: ['G1', 'G2', 'G3'], trials: ['GSN'], sites: { G1: [0.3, 0.5], G2: [0.6, -0.35], G3: [-0.2, -0.5] },
    lore: 'The heart of the Scorpion, a red giant about to burst. Its people are leaving.',
    teaser: 'The Ember Fields · the Brood Furnace · the Heart of Antares' },
  {
    id: 'inner', name: 'Inner Earth', tag: 'Hidden world · the hollow realm', vortex: true, onEarth: true, color: 0x2a6a4a, land: 0x7fe0a0,
    pos: [0, 3.2, 3], r: 0.7, lore: 'The hollow realm inside the Earth. Its way in is the glowing opening at the North Pole.',
    teaser: 'Crystal cities · an inner sun · forgotten races',
  },
  // (lower and further in than it was: at [-7, 9.5, -24.5] its shell and its seal stood out through
  // the dome's glass)
  {
    id: 'nibiru', name: 'Nibiru', tag: 'World VIII · The End of the Road', color: 0x6a1e1e, land: 0xa8452f, pos: [-6.04, 7.0, -21.15], seed: -33.2, r: 3.8,
    opensAfter: 'S3', missions: ['N1', 'N2', 'N3'], trials: ['NEM'], sites: { N1: [-0.9, 0.6], N2: [0.9, -0.7], N3: [0.05, 0.05] },
    lore: 'The wandering world. The end of the road.',
    teaser: 'The Red Wastes · the Rift Gate · the Wanderer King',
  },
  // the hollow realm: five peoples live in the lower half of the globe, around Sol
  { id: 'crystal', under: true, name: 'Crystal Spires', color: 0x3a8aa8, land: 0x9ff0ff, pos: [16, -8, 0], r: 2.4,
    lore: 'Cities grown from living crystal, lit by Sol.', teaser: 'Singing towers · light-forges · the Crystal Folk' },
  { id: 'giants', under: true, name: 'Halls of the Giants', color: 0x6a5a48, land: 0xb09a7a, pos: [4.9, -10.5, 15.2], r: 2.8,
    lore: 'Stone halls built for people ten times our size.', teaser: 'Colossal gates · sleeping titans · the old war' },
  { id: 'telepaths', under: true, name: 'Whispering Gardens', color: 0x5a3a8a, land: 0xc9a8ff, pos: [-12.9, -8.5, 9.4], r: 2.3,
    lore: 'A quiet garden where no one speaks aloud.', teaser: 'Mind-gardens · glowing spores · the Telepaths' },
  { id: 'keepers', under: true, name: 'Deepwood', color: 0x24502a, land: 0x5f9a4a, pos: [4.9, -9.5, -15.2], r: 2.6,
    lore: 'Forests that never saw the day-light.', teaser: 'Giant trees · hidden trails · the Forest Keepers' },
  { id: 'raptors', under: true, name: 'Raptor Warrens', color: 0x5a2a1a, land: 0xa0603a, pos: [-12.9, -11, -9.4], r: 2.2,
    lore: 'Tunnels of a hunting people who fear the light.', teaser: 'Bone towers · night hunts · the Raptor clans' },
];

// Every story stage's first win leaves the hero a small lasting gift, so the hero grows with every
// stage while every stage asks more of them than the last (tools/audit.mjs checks that the foes always
// grow by more than the power the stage before gave). By the stage's place in its world: the first
// gives health, the second a longer magnet reach, the third, which frees the world, power. They are
// applied with the suns' and moons' gifts (mission.js), and shown on the card and the results.
export const STORY_GIFT = { 1: { hpAdd: 4 }, 2: { magnet: 0.03 }, 3: { dmg: 0.02 } };
for (const w of WORLDS) for (const id of w.missions || []) if (MISSIONS[id] && !MISSIONS[id].gift) MISSIONS[id].gift = STORY_GIFT[MISSIONS[id].num];
// a gift in words: "+2% power", "+4 health"
export const giftLine = (g = {}) => [g.dmg && `+${Math.round(g.dmg * 100)}% power`, g.hpAdd && `+${g.hpAdd} health`, g.speed && `+${Math.round(g.speed * 100)}% speed`,
  g.magnet && `+${Math.round(g.magnet * 100)}% magnet reach`, g.step && `a Light Step ${Math.round(g.step * 100)}% sooner`, g.crit && `+${Math.round(g.crit * 100)}% critical hit chance`, g.xp && `+${Math.round(g.xp * 100)}% experience`].filter(Boolean).join(', ');

// The great map, read as layers. Every place sits in one density: 3, the lower dome, duality, where
// light and dark live side by side and each soul chooses; 4, the astral sea between the floor and the stars, where each soul chooses its
// road; 5, the stars past the dome's glass, and above them the Source. On one side of the map: -1
// the dark left, 0 the contested middle, 1 the light right (it agrees with the stance of the
// place's people, f, in FACTIONS). And in one age of the story, era: an index into ERAS.
// The game shows the layer on every world's title and card, and once as you first rise into 4D (a
// Star, or a 4D world) and 5D (a far dome): ui.js rise(), save.rose. tools/audit.mjs checks that
// every place and stage has a density, that the road only climbs, and that each side agrees with its
// people.
export const ERAS = [
  'Before the beginning', // all is one with the Source
  'The first light', // Lyra's travellers set out, the Builders seed the stars
  'The fall', // the cold signal finds its first hosts
  'The long war', // the barrier rises, Maldek breaks, the Moon is set in the sky
  'After the war', // Mars' survivors cross to Earth; the old sites are raised
  'The great year', // the sky turns through its long cycle, the dome sleeps
  'Now', // the swarms land; the hidden war in the astral sea
  'The flash', // the Sun wakes, and the false light burns away
  'After the end', // the way home
];
export const DENSITY = {
  // (Earth is both: light and dark side by side, and every soul free to choose between them)
  3: { name: 'Duality', tag: '3D · The Lower Dome', note: 'The dome floor, where light and dark live side by side and every soul has free will. It is ruled from above, but the choice stays its own. Every journey begins here.' },
  4: { name: 'Purgatory', tag: '4D · The Astral Sea', note: 'Between the floor and the stars: the planets\' hidden war, the Moon\'s mirror, the memories inside every Star. Here each soul chooses its road.' },
  5: { name: 'Heaven', tag: '5D · Beyond the Barrier', note: 'The stars past the dome\'s glass: the first travellers, the councils of light, and the false light that copies them. Above it all, the Source.' },
};
export const COSMOS = {
  // 3D: the lower dome
  earth: { d: 3, side: 0, era: 6 },
  // 4D: the astral sea (the solar system's hidden war, and the hollow realm's 4D peoples)
  mars: { d: 4, side: 0, era: 3, f: 'mantids' },
  moon: { d: 4, side: -1, era: 3, f: 'greys' },
  venus: { d: 4, side: 1, era: 4, f: 'sentinels' },
  maldek: { d: 4, side: 1, era: 3, f: 'remnant' },
  orion: { d: 4, side: -1, era: 6, f: 'orion' }, // the gate between 4D and 5D, held by the dark
  saturn: { d: 4, side: 0, era: 5, f: 'council' }, // the last hall of the astral sea, outside time
  sol: { d: 4, side: 0, era: 7 },
  inner: { d: 4, side: 1, era: 4, f: 'inner' },
  crystal: { d: 4, side: 1, f: 'crystalfolk' }, giants: { d: 4, side: 0, era: 3, f: 'giants' }, telepaths: { d: 4, side: 1, f: 'telepaths' },
  keepers: { d: 4, side: 0, f: 'keepers' }, raptors: { d: 4, side: -1, f: 'raptors' },
  // 5D: beyond the barrier
  core: { d: 5, side: 1, era: 1 },
  lyra: { d: 5, side: 1, era: 1, f: 'lyrans' },
  arcturus: { d: 5, side: 1, f: 'arcturians' },
  antares: { d: 5, side: 1, f: 'antareans' },
  pleiades: { d: 5, side: 1, f: 'pleiadians' }, sirius: { d: 5, side: 0, f: 'sirians' },
  draco: { d: 5, side: -1, era: 2, f: 'draco' }, nibiru: { d: 5, side: -1, f: 'wanderers' },
  // the far domes (outer.js), and the Source above everything
  crimson: { d: 5, side: -1, f: 'draco' }, violet: { d: 5, side: 0 }, gold: { d: 5, side: 1, era: 1 }, green: { d: 5, side: 1 }, azure: { d: 5, side: 1 },
  source: { d: 5, side: 0, era: 0 },
};
// a stage's density: its own if it names one; inside a Star it is always the astral sea; else its world's
export const densityOf = (m) => (m.density || (m.inStar ? 4 : (COSMOS[m.world] || {}).d));

// What each named place on a world's map is: [what you see, a real fact where there is one].
export const PLACE_INFO = {
  "Arctic Centre": [
    "The north pole sits at the very centre of the map. Every meridian meets here.",
    "The Arctic Ocean is the smallest and shallowest of the oceans."
  ],
  "Europe": [
    "Old kingdoms, older stones. Its standing circles were built to watch the sky.",
    "Europe is the second-smallest continent but home to about a tenth of all people."
  ],
  "Asia": [
    "The greatest of the lands, from the frozen north to the jungles of the south.",
    "Mount Everest, in Asia, is the highest peak above sea level: 8,849 m."
  ],
  "Africa": [
    "The Draco landed first at Giza, where the pyramids line up with Orion’s Belt.",
    "The Sahara is the largest hot desert, nearly the size of the United States."
  ],
  "The Americas": [
    "Plains, canyons and mountains from pole to tropics.",
    "The Grand Canyon is about 446 km long and up to 1.8 km deep."
  ],
  "South America": [
    "Rivers like seas and forests that breathe for the whole world.",
    "The Amazon is the largest rainforest on Earth."
  ],
  "Australia": [
    "The land of red earth and the great reef.",
    "The Great Barrier Reef is the largest structure built by living things."
  ],
  "Atlantic": [
    "Somewhere under these waves lies sunken Atlantis, and it is waking up.",
    "Under the Atlantic runs the Mid-Atlantic Ridge, part of the longest mountain range on Earth."
  ],
  "Pacific": [
    "The widest water of all. Whole fleets could hide in it.",
    "The Mariana Trench in the Pacific is nearly 11 km deep."
  ],
  "The Ice Wall": [
    "The ice that rings the world. A gate stands in it, and the Draco want it.",
    "Antarctica holds about 70% of Earth’s fresh water, locked in ice."
  ],
  "Cydonia": [
    "The Face looks up from the red dust, and the Mantid hives lie under it.",
    "In 1976 the Viking 1 orbiter photographed a mesa here that looked like a face."
  ],
  "Olympus Mons": [
    "A volcano so tall its top rises out of the air.",
    "Olympus Mons is about 22 km high and about as wide as Arizona."
  ],
  "Valles Marineris": [
    "A canyon that would cross a continent. Storms roar down it.",
    "Valles Marineris is about 4,000 km long and up to 7 km deep."
  ],
  "Hellas Basin": [
    "A crater so deep that ice gathers in its shadows.",
    "Hellas is an impact basin about 2,300 km wide and over 7 km deep."
  ],
  "Elysium": [
    "Old volcanoes asleep under the dust.",
    "Elysium is the second-largest volcanic region on Mars."
  ],
  "The Glass Pole": [
    "The Earth’s pole, reflected in silver light."
  ],
  "Silver Europe": [
    "Europe, reversed and shining, as the Moon remembers it."
  ],
  "Silver Asia": [
    "Asia, mirrored in cold plasma."
  ],
  "Silver Africa": [
    "Africa, reversed. Its pyramids shine here too."
  ],
  "Silver Americas": [
    "The Americas, as the Moon sees them."
  ],
  "The Far Side Bases": [
    "The side the Earth never sees. The Greys built here.",
    "The Moon always shows Earth the same face; its far side was first photographed in 1959."
  ],
  "The Hexagon": [
    "A six-sided storm that never ends, turning over the pole.",
    "Saturn’s real hexagon storm has sides wider than Earth."
  ],
  "Ring Citadel": [
    "A city built on the inner edge of the rings."
  ],
  "Council Hall": [
    "Where the Galactic Council meets. No one fights inside the rings."
  ],
  "Titan Gate": [
    "The road down to Titan, Saturn's great moon, where the Coalition hides its fleet.",
    "Titan is the only place besides Earth known to have lakes and seas on its surface: of liquid methane and ethane."
  ],
  "The Shattered Belt": [
    "All that is left of a world torn apart in war.",
    "The real asteroid belt holds millions of rocks, but together they weigh less than our Moon."
  ],
  "Core Fragment": [
    "The heart of the dead world, still warm."
  ],
  "Remnant Fleets": [
    "Ghost ships that still patrol a world that is gone."
  ],
  "Cloud Cities": [
    "Towns floating in the cool air high above the burning ground.",
    "About 50 km up, Venus’s air is close to Earth’s in pressure and temperature."
  ],
  "Sentinel Towers": [
    "Where the Sentinels watch over the younger worlds."
  ],
  "Golden Plains": [
    "Endless sulphur-gold under a lid of clouds.",
    "The ground on Venus is about 465 °C, hot enough to melt lead."
  ],
  "Alcyone": [
    "The eldest sister and the brightest.",
    "Alcyone is the brightest star of the Pleiades."
  ],
  "Maia": [
    "A quiet sister, wrapped in blue light."
  ],
  "Electra": [
    "Lyra’s people first landed here."
  ],
  "Taygete": [
    "A garden isle of crystal trees."
  ],
  "Merope": [
    "Veiled in a glowing mist.",
    "Merope lights up the Merope Nebula, a cloud of dust shining with reflected starlight."
  ],
  "Celaeno": [
    "The faintest sister, and the most secret."
  ],
  "Sterope": [
    "A pair of lights that look like one."
  ],
  "Sirius A Peak": [
    "The bright twin, burning blue-white.",
    "Sirius A has about twice the mass of our Sun."
  ],
  "Sirius B Hollow": [
    "The small, heavy twin. A spoonful of it would weigh tonnes.",
    "Sirius B is a white dwarf about the size of Earth."
  ],
  "The Warden Gate": [
    "The Sirian Wardens let no one through for free."
  ],
  "Alnitak": [
    "The first star of the Belt, beside a flame of gas.",
    "Next to Alnitak glows the Flame Nebula."
  ],
  "Alnilam": [
    "The middle star of the Belt.",
    "Alnilam is a blue supergiant hundreds of thousands of times brighter than the Sun."
  ],
  "Mintaka": [
    "The last star of the Belt.",
    "Mintaka is the westernmost star of Orion’s Belt."
  ],
  "Syndicate Docks": [
    "Where the Orion Syndicate trades in whole worlds."
  ],
  "Throne of Scales": [
    "The seat of the Draco Empire."
  ],
  "The Hatcheries": [
    "Where the swarms are born."
  ],
  "War-Forges": [
    "They never stop working."
  ],
  "Shed Skins": [
    "A valley of old skins, left behind as they grow."
  ],
  "Vega Shore": [
    "Under the bright star Vega.",
    "Vega was the first star after the Sun ever to be photographed, in 1850."
  ],
  "The First Harbour": [
    "Where the first travellers set out from."
  ],
  "Elder Arches": [
    "Gates older than the domes."
  ],
  "The Wanderer’s Throne": [
    "Where the Wanderer Lords rule."
  ],
  "The Wanderer's Throne": [
    "Where the Wanderer Lords rule."
  ],
  "Red Wastes": [
    "A desert of iron dust."
  ],
  "Rift Gate": [
    "The road the invaders take."
  ],
  "The Vortex Road": [
    "The road of light that spirals down to Sol."
  ],
  "Glowing Caves": [
    "Lit by stones that glow on their own."
  ],
  "Root Halls": [
    "Halls carved between roots wider than towers."
  ],
  "The Singing Spire": [
    "The tallest crystal. It hums when Sol beats."
  ],
  "Light-Forges": [
    "Where the Crystal Folk shape light."
  ],
  "Prism Fields": [
    "Fields that split the light of Sol into colours."
  ],
  "The Great Hall": [
    "A hall built for people ten times our size."
  ],
  "Sleeping Titans": [
    "They sleep since the old war. Do not wake them."
  ],
  "Colossal Gate": [
    "A gate so big that clouds pass through it."
  ],
  "The Quiet Garden": [
    "No one speaks here. They do not need to."
  ],
  "Spore Valley": [
    "Glowing spores drift up like snow falling the wrong way."
  ],
  "Mirror Lake": [
    "It shows what you are thinking."
  ],
  "Deepwood Heart": [
    "The oldest trees, at the centre of the forest."
  ],
  "Hidden Trails": [
    "Paths only the Keepers can find."
  ],
  "Old Roots": [
    "Roots older than the domes."
  ],
  "Bone Towers": [
    "Towers of bone where the Raptor clans meet."
  ],
  "Night Hunts": [
    "They hunt in the dark and hate the light."
  ],
  "The Warrens": [
    "Tunnels without end."
  ],
  "The Eclipse Ring": [
    "The ring of fire round the black sun. Something beats inside it."
  ],
  "Corona Gate": [
    "Where ships dive into Sol to cross the void."
  ],
  "Stargate Core": [
    "The road to every dome begins here."
  ],
  "Ember Peaks": [
    "Mountains that glow from within."
  ],
  "Molten Bay": [
    "A sea of lava. Ships of black glass sail it."
  ],
  "The Black Forges": [
    "Where the Draco build their invasion fleets."
  ],
  "Smoke Plains": [
    "Old battles still smoulder here."
  ],
  "The Drowned Steps": [
    "Temple steps that go down into the sea."
  ],
  "Dream Reef": [
    "A reef that hums with the dreams of sleeping giants."
  ],
  "Crystal Abyss": [
    "Living crystal grows up from the deep."
  ],
  "Moonlit Shoals": [
    "Shallow water that glows at night."
  ],
  "The Thousand Towers": [
    "A city taller than the clouds."
  ],
  "Light Engine": [
    "The engine that lights the whole dome."
  ],
  "The Great Archive": [
    "Every world, written down."
  ],
  "Hive Gardens": [
    "Golden fields tended by machines."
  ],
  "Elder Grove": [
    "Trees older than the domes."
  ],
  "Seed-Ship Harbour": [
    "Ships that carry whole forests."
  ],
  "The Canopy": [
    "A city in the treetops."
  ],
  "Root Sea": [
    "Roots as wide as rivers."
  ],
  "Ark Harbour": [
    "Floating arks the size of towns."
  ],
  "Wardens' Lighthouse": [
    "Its light guides ships between domes."
  ],
  "Coral Throne": [
    "Where the Wardens of water meet."
  ],
  "Tide Isles": [
    "Islands that drift with the tide."
  ]
};

// A real fact about each world, shown in its panel.
export const FACTS = {
  "earth": "About 71% of Earth’s surface is covered by water.",
  "mars": "Olympus Mons on Mars is the tallest volcano known: about 22 km high, some 2.5 times Everest.",
  "moon": "The Moon always shows Earth the same face. Its far side was first photographed in 1959.",
  "saturn": "A six-sided storm, the Hexagon, circles Saturn’s north pole. Each side is longer than Earth is wide.",
  "maldek": "Maldek is a legend. The real asteroid belt’s largest body, Ceres, has bright salt spots in its Occator crater.",
  "venus": "A day on Venus (243 Earth days) is longer than its year (225 days).",
  "pleiades": "The Pleiades, the Seven Sisters, are a cluster of over 1,000 young blue stars about 444 light-years away.",
  "sirius": "Sirius is the brightest star in the night sky. Its faint companion, Sirius B, is a white dwarf.",
  "orion": "The Orion Nebula, just below Orion’s Belt, is a star nursery about 1,340 light-years away, visible to the naked eye.",
  "draco": "Thuban, in Draco, was the pole star about 4,700 years ago, when the Great Pyramid was built.",
  "lyra": "Vega, in Lyra, was the pole star about 12,000 years ago and will be again around the year 13,700.",
  "arcturus": "Arcturus is the brightest star in the northern half of the sky: an orange giant about 37 light-years away.",
  "antares": "Antares is a red supergiant about 550 light-years away: set where the Sun is, it would reach past the orbit of Mars.",
  "nibiru": "Nibiru is a legend: astronomers have never found such a planet.",
  "inner": "Earth’s inner core is about 5,200 °C, close to the temperature of the Sun’s surface."
};
for (const w of WORLDS) w.fact = FACTS[w.id];
// what each world is in this story (the dome's own lore), shown beside the real fact and never as one
export const DOME_LORE = {
  earth: 'Here the Earth is the floor of the great dome: a living land under a sky of glass, its Sun and Moon circling above it in a figure of eight.',
  moon: 'Here the Moon is no rock: it is a lamp of cold plasma, a living mirror of the Earth below. Its light is the Earth’s, given back.',
  mars: 'Here Mars is a red island in the dome’s sky, its two little moons racing round it. Under its dust the hive still sleeps, and its pyramids keep doors no hive has opened.',
  venus: 'Here Venus floats in a sea of golden cloud. Its cities stand on the cloud itself, and its one great sun burns behind it like a lamp behind silk.',
  saturn: 'Here Saturn’s rings are the benches of the Galactic Council: every power of the dome keeps a seat there, friend or foe.',
  maldek: 'Here Maldek still drifts in pieces where it broke. Its shards remember it whole, and its dead fight on in a war that ended long ago.',
  pleiades: 'Here the Seven Sisters are a cluster of crystal isles, their light so clear that it rings when it touches the dome.',
  sirius: 'Here Sirius is two lights, a bright one and a faint one, turning round each other like dancers who never let go.',
  orion: 'Here Orion is the hunter’s belt of gates: three suns in a row, and under them the docks where the Syndicate ships what it takes.',
  draco: 'Here Draco coils at the edge of the dome, its scales a land of their own: older than every other world, and hungry.',
  lyra: 'Here Lyra is the harbour of the first travellers: the oldest light in the dome set out from its shores.',
  arcturus: 'Here Arcturus is the healers’ star: its temples of white stone and glass mend what every war breaks, under an orange sun as warm as a hand.',
  antares: 'Here Antares is the heart of the Scorpion: a red giant at the dome’s far edge, so old its light is running out, its people building arks for the road.',
  nibiru: 'Here Nibiru is the wanderer: a red world on a long road of its own through the dome, opening a rift wherever it stops.',
  inner: 'Here the Earth is hollow at its heart: under the North Pole a vortex leads down to a sun of its own, and the peoples who live by its light.',
};
for (const w of WORLDS) w.dome = DOME_LORE[w.id];
// the suns and moons over the worlds, by 'world:name': a real fact where there is one, and what each is in
// this story (any other light falls back to a line of its own kind)
export const LUM_INFO = {
  'earth:Sun': { dome: 'Here the Sun is a lamp of warm plasma, close and small, dancing with the Moon over the land.' },
  'earth:Moon': { dome: 'Here the Moon is no rock: it is a lamp of cold plasma, a living mirror of the Earth below. Its light is the Earth’s, given back.' },
  'mars:Sun': { fact: 'From Mars the Sun looks only about two-thirds as wide as it does from Earth.', dome: 'Here Mars’ sun is a small, far lamp: its light is thin, and every photon of it is precious.' },
  'mars:Phobos': { fact: 'Phobos circles Mars about three times a day, and is slowly spiralling in toward it.', dome: 'Here Phobos is a racing mirror: everything in its light moves faster than it should.' },
  'mars:Deimos': { fact: 'Deimos is only about 12 km across: from the ground on Mars it looks like a bright star.', dome: 'Here Deimos is a slow, dim mirror, where a reflection forms twice before it is whole.' },
  'maldek:Sun': { fact: 'From the asteroid belt the Sun gives only about an eighth as much light as it does at Earth.', dome: 'Here Maldek’s sun is the last witness of the world it watched break: shards of Maldek still fall into it, and burn.' },
  'venus:Sun': { fact: 'Seen from Venus, the Sun rises in the west and sets in the east.', dome: 'Here Venus’ sun is a great lamp behind golden silk: its heat never lets go, and only the shade of its drifting clouds is cool.' },
  'saturn:Titan': { fact: 'Titan is the only moon known to have a thick atmosphere.' },
  'saturn:Enceladus': { fact: 'Enceladus sprays water ice into space from geysers near its south pole.' },
};
export function lumInfo(world, name, kind) {
  const I = LUM_INFO[world + ':' + name] || {};
  const W = WORLDS.find((w) => w.id === world) || { name: world };
  return { fact: I.fact || '', dome: I.dome || (kind === 'sun' ? `Here ${name} is a lamp of warm plasma in ${W.name}’s sky.` : `Here ${name} is a lamp of cold plasma: a small mirror of ${W.name}.`) };
}

// Who holds each world. The poster names some powers and places; the rest is ours.
// Every faction here is fictional.
export const FACTIONS = {
  draco: { name: 'Draco Empire', color: '#6dff7a', stance: 'enemy', note: 'Reptilian conquerors. Their swarms are landing on Earth.' },
  greys: { name: 'Grey Collective', color: '#9fe0d0', stance: 'enemy', note: 'Servants of the Draco. They run the bases on the Moon’s far side.' },
  mantids: { name: 'Mantid Hive', color: '#c8ff6a', stance: 'unknown', note: 'Insect minds under the red dust. They keep the Face of Cydonia.' },
  council: { name: 'Council of Saturn', color: '#ffd27a', stance: 'neutral', note: 'A ring-court where rivals meet in peace. Nobody fights inside the rings.' },
  // (freeing its world does not drive the Remnant out: it lays its dead to rest, and they join the
  // Alliance; rest: what the world's card says then)
  remnant: { name: 'The Shattered Remnant', color: '#b0a0c0', stance: 'unknown', joins: 'maldek', rest: { label: 'AT REST', em: 'Laid to rest', note: 'You freed the dead of Maldek from the Engine. The Remnant sits with the Alliance now.' }, note: 'Ghost fleets of a world that died in a war with Mars.' },
  sentinels: { name: 'Sentinels of Venus', color: '#fff0b0', stance: 'ally', note: 'Ancient builders who watch over the younger worlds.' },
  pleiadians: { name: 'Pleiadian Guides', color: '#9fc4ff', stance: 'ally', note: 'Lyra’s people. They sent her to wake Earth.' },
  sirians: { name: 'Sirian Wardens', color: '#bfeaff', stance: 'unknown', note: 'Keepers of the twin star. Their price is never small.' },
  orion: { name: 'Orion Syndicate', color: '#aab8ff', stance: 'enemy', note: 'Traders of worlds, partners of the Draco.' },
  lyrans: { name: 'Lyran Elders', color: '#d9cbff', stance: 'ally', note: 'The first travellers. Most of them are gone.' },
  arcturians: { name: 'Arcturian Healers', color: '#ffc890', stance: 'ally', note: 'Healers of the dome. Their temples mend what the war breaks.' },
  antareans: { name: 'Antarean Arkfolk', color: '#ffb890', stance: 'ally', note: 'Builders of the arks. Their star is dying.' },
  inner: { name: 'Inner Council', color: '#7fe0a0', stance: 'unknown', note: 'Five peoples of the hollow realm, ruling together around Sol.' },
  crystalfolk: { name: 'Crystal Folk', color: '#9ff0ff', stance: 'unknown', note: 'Beings of living crystal. They hear Sol sing.' },
  giants: { name: 'The Giants', color: '#e0c89a', stance: 'unknown', note: 'The last of an old race of giants, asleep since the old war.' },
  telepaths: { name: 'The Telepaths', color: '#c9a8ff', stance: 'ally', note: 'They speak mind to mind, and they have been listening to you.' },
  keepers: { name: 'Forest Keepers', color: '#8fd07a', stance: 'neutral', note: 'Shy, huge and hairy. They guard the deep trails.' },
  raptors: { name: 'Raptor Clans', color: '#ff9a5a', stance: 'enemy', note: 'Hunters who trade with the Draco and hate the light.' },
  wanderers: { name: 'Wanderer Lords', color: '#ff6a4a', stance: 'enemy', note: 'Rulers of the wandering world. Everything else answers to them in the end.' },
};
export const RULERS = {
  // (Venus belongs to the Sentinels, but the Orion Syndicate holds it until it is freed)
  earth: 'draco', moon: 'greys', mars: 'mantids', saturn: 'council', maldek: 'remnant', venus: 'orion',
  pleiades: 'pleiadians', sirius: 'sirians', orion: 'orion', draco: 'draco', lyra: 'lyrans', arcturus: 'arcturians', antares: 'antareans', inner: 'inner',
  crystal: 'crystalfolk', giants: 'giants', telepaths: 'telepaths', keepers: 'keepers', raptors: 'raptors', nibiru: 'wanderers',
};
for (const w of WORLDS) w.ruler = RULERS[w.id];
// Earth is freed when its last mission (the mothership) is beaten
export const LIBERATED_BY = { earth: 'E3', mars: 'M3', moon: 'L3', venus: 'V3', maldek: 'B3', orion: 'O3', saturn: 'S3', nibiru: 'N3', pleiades: 'P3', sirius: 'T3', draco: 'D3', lyra: 'H3', arcturus: 'A3', antares: 'G3' };

// worlds that open as you play (Mars when Earth is free): call before the map is built
// a branch preview (<branch>.domeworlds.pages.dev) starts with an empty save: there the newest
// chapter opens straight away so it can be tried; the live site keeps the real way to open it
export const PREVIEW = typeof location !== 'undefined' && location.hostname.endsWith('.domeworlds.pages.dev');
const NEWEST = 'antares';

// Ascension: a stage you have won opens its first ascension; each one won opens the next, ten in
// all. Ascension plays on Normal: each level keeps every twist of the levels below it and adds its own
// (hp, dmg, spawn: the foes' health, hits and numbers; speed: their pace; elite: how often golden
// elites come, as a share of the usual wait; maxHp: the hero's health; boss: the bosses' health).
// Crystals grow by a fifth a level; the first win at each level pays rubies (ASC_RUBY).
export const ASC_MAX = 10;
export const ASCENSION = [
  // (gentle at the foot, steep at the top: measured with tools/balance-bot.js, the first levels for a
  // player with a typical Ark, the last for one whose Ark is full)
  { lv: 1, icon: '▲', name: 'Tougher foes', desc: 'Foes have 15% more health', hp: 1.15 },
  { lv: 2, icon: '✦', name: 'Golden hunt', desc: 'Golden elites come more often', elite: 0.7 },
  { lv: 3, icon: '✹', name: 'Heavy blows', desc: 'Foes hit 15% harder', dmg: 1.15 },
  { lv: 4, icon: '»', name: 'Quickened', desc: 'Foes move 6% faster', speed: 1.06 },
  { lv: 5, icon: '⁂', name: 'The horde', desc: '20% more foes', spawn: 1.2 },
  { lv: 6, icon: '▲', name: 'Giants', desc: 'Foes have 25% more health', hp: 1.25 },
  { lv: 7, icon: '♥', name: 'Thin light', desc: 'You have 15% less health', maxHp: 0.85 },
  { lv: 8, icon: '☠', name: 'Iron guardians', desc: 'Bosses have 35% more health', boss: 1.35 },
  { lv: 9, icon: '»', name: 'Relentless', desc: 'Foes move 6% faster', speed: 1.06 },
  { lv: 10, icon: '✧', name: 'Last light', desc: 'Foes hit 25% harder', dmg: 1.25 },
];
export const ascRuby = (lv) => (lv <= 4 ? 2 : lv <= 7 ? 3 : 5);

// Daily quests (see quests.js): three a day, from this list. k: what a run counts toward it (best:
// the best in one run, not the sum); n: how many; ruby: what it pays. {hero} and {world} are chosen
// when the quest is given (a hero the player has, a world that is open). All three done pays
// QUEST_ALL more.
export const QUEST_ALL = 5;
// (short: the name on the Today card, where a line is narrow)
export const QUESTS = [
  { id: 'kill300', icon: '✕', text: 'Defeat 300 foes', short: 'Defeat 300 foes', k: 'kills', n: 300, ruby: 2 },
  { id: 'kill800', icon: '✕', text: 'Defeat 800 foes', short: 'Defeat 800 foes', k: 'kills', n: 800, ruby: 4 },
  { id: 'boss2', icon: '☠', text: 'Defeat 2 bosses', short: 'Defeat 2 bosses', k: 'bosses', n: 2, ruby: 3 },
  { id: 'elite3', icon: '★', text: 'Defeat 3 golden elites', short: '3 golden elites', k: 'elites', n: 3, ruby: 3 },
  { id: 'win2', icon: '⚑', text: 'Win 2 stages', short: 'Win 2 stages', k: 'wins', n: 2, ruby: 3 },
  { id: 'time10', icon: '⏱', text: 'Fight for 10 minutes in all', short: 'Fight 10 min', k: 'time', n: 600, ruby: 3 },
  { id: 'ult4', icon: '✺', text: 'Use your ultimate 4 times', short: 'Ultimate ×4', k: 'ults', n: 4, ruby: 2 },
  { id: 'dash25', icon: '»', text: 'Light Step 25 times', short: 'Light Step ×25', k: 'dashes', n: 25, ruby: 2 },
  { id: 'chest2', icon: '▣', text: 'Open 2 chests', short: 'Open 2 chests', k: 'chests', n: 2, ruby: 2 },
  { id: 'evo1', icon: '✦', text: 'Evolve a weapon', short: 'Evolve a weapon', k: 'evolutions', n: 1, ruby: 3 },
  { id: 'combo60', icon: '⚡', text: 'Reach a 60 kill combo', short: '60 kill combo', k: 'combo', n: 60, best: true, ruby: 3 },
  { id: 'lvl15', icon: '▲', text: 'Reach level 15 in one run', short: 'Reach level 15', k: 'level', n: 15, best: true, ruby: 3 },
  { id: 'daily', icon: '☼', text: 'Play the Daily Challenge', short: 'Play the Daily', k: 'daily', n: 1, ruby: 2 },
  { id: 'hard', icon: '◆', text: 'Win a stage on Hard', short: 'Win on Hard', k: 'hard', n: 1, ruby: 4 },
  { id: 'hero', icon: '♟', text: 'Win a stage with {hero}', short: 'Win with {hero}', k: 'heroWin', n: 1, ruby: 3 },
  { id: 'world', icon: '◍', text: 'Win a stage on {world}', short: 'Win on {world}', k: 'worldWin', n: 1, ruby: 3 },
];

// What's new: shown once on the map to a player who played before it (newest first; n only grows).
// go: what "Show me" opens: 'world:<id>', 'hero:<id>' ('hero:' a locked hero), 'boards', 'acct', 'quests'.
// web: only where the game runs on its own site (a portal has no boards or accounts)
export const NEWS = [
  { n: 69, day: '2026-12-14', items: [
    { icon: '⟲', go: 'goals:dustDevil', text: '<b>A new weapon: Dust Devil.</b> A red whirlwind rises in the thickest crowd near you and wanders through it, whirling the foes it catches round and round, then flinging them out. Win Fire on Olympus on Mars to carry it.' },
    { icon: '☾', go: 'goals:moonShadow', text: '<b>A new weapon: Moon Shadow.</b> A pale moon drifts over the crowd. Foes in its shadow are hurt, and take more damage from all your other weapons. Win The Silent Relays on the Moon to carry it.' },
    { icon: '♀', go: 'goals:starFlail', text: '<b>A new weapon: Star Flail.</b> A heavy star on a chain swings round you, always against the way you turn, so a sharp turn whips it back through the swarm. The faster it flies, the harder it hits. Win The Sentinel Towers on Venus to carry it.' },
    { icon: '✸', go: 'goals:shardBurst', text: '<b>A new weapon: Shard Burst.</b> A shard of Maldek bursts on the nearest foe, and every foe you kill bursts into shards that hit the foes around it. Win The Echo Fields on Maldek to carry it.' },
    { icon: '✧', go: 'goals:dustDevil,moonShadow,starFlail,shardBurst', text: '<b>Four new evolutions.</b> Dust Devil with Swift Wind becomes <b>Great Dust Storm</b>, Moon Shadow with Focus becomes <b>New Moon</b>, Star Flail with Might becomes <b>Venus Ascendant</b>, and Shard Burst with Mass becomes <b>World Breaker</b>. Mass is now offered with Shard Burst too.' },
  ] },
  { n: 68, day: '2026-12-14', items: [
    { icon: '♄', go: 'goals:saturnRings', text: '<b>A new weapon: Saturn’s Rings.</b> A wide band of ice and rock turns round you and grinds down every foe caught in it; only the gap in the ring lets them through. Win Titan on Saturn to carry it.' },
    { icon: '⌾', go: 'goals:starGate', text: '<b>A new weapon: Star-Gate.</b> A gate opens under the crowd near you. Foes that step in are thrown out of a second gate into another crowd, or behind the boss, hurting every foe where they land. Win The Three Gates in Orion to carry it.' },
    { icon: '◑', go: 'goals:roguePlanet', text: '<b>A new weapon: Rogue Planet.</b> A heavy planet whips past you, then swings far out through the thickest crowd, or the boss, crushing and hurling every foe it meets. Win The Rift Gate on Nibiru to carry it.' },
    { icon: '⬤', go: 'goals:roguePlanet', text: '<b>A new passive: Mass.</b> Hit bosses, elites and brutes 15% harder a level. It is offered once you carry the Rogue Planet.' },
    { icon: '⦿', go: 'goals:saturnRings,starGate,roguePlanet', text: '<b>Three new evolutions.</b> Saturn’s Rings with Vital Light becomes <b>Shepherd Moons</b>, Star-Gate with Wisdom becomes <b>Belt of Orion</b>, and Rogue Planet with Mass becomes <b>The Destroyer</b>.' },
  ] },
  { n: 67, day: '2026-12-14', items: [
    { icon: '➵', go: 'goals:cometTail', text: '<b>A new weapon: Comet Tail.</b> A comet’s tail streams behind you as you run and burns on the ground a moment, setting alight every foe that crosses it. Win The Brood Furnace on Antares to carry it.' },
    { icon: '❀', go: 'goals:feverBloom', text: '<b>A new weapon: Fever Bloom.</b> Flowers of fever bloom under the swarm. A foe they touch burns until it falls, and then the fever jumps to the foes beside it. Win The Fevered Wards on Arcturus to carry it.' },
    { icon: '♔', go: 'goals:coldCrown', text: '<b>A new weapon: Cold Crown.</b> A crown of ice shards turns over your head. Each shard flies at the strongest foe near and freezes it where it stands, and a boss feels it most. Win The Spire of Scales on Draco to carry it.' },
    { icon: '✵', go: 'goals:cometTail,feverBloom,coldCrown', text: '<b>Three new evolutions.</b> Comet Tail with Sustain becomes <b>Red Giant</b>, Fever Bloom with Echo becomes <b>Fever Dream</b>, and Cold Crown with Might becomes <b>The Cold Throne</b>.' },
  ] },
  { n: 66, day: '2026-12-14', items: [
    { icon: '◬', go: 'goals:prismBeam', text: '<b>A new weapon: Prism Beam.</b> A crystal of light hovers over you and sweeps a fan of rays, red to violet, across the thickest crowd near. Each ray cuts every foe it crosses, and with a boss near every other sweep turns to the boss. Win The Mirror Spires in the Pleiades to carry it.' },
    { icon: '❈', go: 'goals:prismBeam', text: '<b>Prism Beam evolves with Focus.</b> Take Focus with Prism Beam at its peak and it becomes <b>Seven Sisters</b>: seven rays of the Pleiades turning all round you.' },
  ] },
  { n: 65, day: '2026-12-13', items: [
    { icon: '∿', go: 'goals:tideWave', text: '<b>A new weapon: Tide Wave.</b> A wave of the sea rolls out at the thickest crowd near you, striking every foe it meets and shoving it back. At its peak two waves roll out together and crash where they end. Win The Drowned Docks on Sirius to carry it.' },
    { icon: '◎', go: 'goals:tideWave', text: '<b>Tide Wave evolves with Aegis.</b> Take Aegis with Tide Wave at its peak and it becomes the <b>Tide of Sirius</b>: the sea rises all round you and rolls out on every side, crashing where it ends.' },
  ] },
  { n: 64, day: '2026-12-12', items: [
    { icon: '♪', go: 'goals:harpStrings', text: '<b>A new weapon: Harp Strings.</b> Strings of light fall across the swarm, side by side as a harp, and stay where they fall: every foe that crosses one is cut and thrown back. Lead the swarm through them. At its peak each string sings as it fades. Win The Broken Strings on Lyra to carry it.' },
    { icon: '∞', go: 'goals:harpStrings', text: '<b>A new passive: Sustain.</b> Strings, spires and wells last longer. Take it with Harp Strings at its peak and they become the <b>Harp of Vega</b>: seven long strings that hold the line.' },
  ] },
  { n: 63, day: '2026-12-12', items: [
    { icon: '☀', go: 'world:earth', text: '<b>The Solstice: Sat 19 to Wed 23 December.</b> Midwinter at the old stones on Earth. The dark closes in, five sun-fires wake one by one, and when the last is lit the Sun returns, with the Night Rider behind it. Find <b>The Longest Night</b> on Earth’s card.' },
    { icon: '✦', go: 'costumes:aurel_midwinter', text: '<b>Midwinter Sun, for Sunel.</b> Win The Longest Night in those five days for his winter costume (snow white and pale gold, a crown of light, +10% health) and 30 ♦. Not travelling with Sunel yet? It waits for him. The stage stays after the Solstice; the costume does not come back.' },
  ] },
  { n: 62, day: '2026-12-11', items: [
    { icon: '⚔', go: 'goals:chWin1', text: '<b>Challenge your friends.</b> Win a stage and tap <b>⚔ Challenge a friend</b>: they get a link that drops them straight into that stage, at the same difficulty, with your time to beat on screen. The Daily’s Share does the same with your score. A friend who hasn’t reached that stage yet still plays it, with your hero lent to them. Beat a challenge and send it back: the first one you beat each day pays a ruby.' },
  ] },
  { n: 61, day: '2026-12-06', items: [
    { icon: '✦', go: 'costumes:neyla_glass,neyla_ember,neyla_first', text: '<b>Three costumes for Neyla.</b> The Glass Temple (pale glass and deep teal-blue, a crown of light), Healer of the Orange Sun (apricot and burnt orange, embers round her) and The First Healing (shining white and mint, wings of light, won by reaching Mastery 5 with her).' },
    { icon: '★', go: 'goals:neylaM5,arcturusSecrets,arcturusStar,healingPools,neylaWardrobe', text: '<b>Five new goals.</b> Master Neyla, undo all of the fever’s work on Arcturus, win every stage inside the Star of Arcturus, win in the Healing Pools, and collect the healer’s wardrobe.' },
  ] },
  { n: 60, day: '2026-12-06', items: [
    { icon: '✦', go: 'costumes:torin_white,torin_ark,torin_ember', text: '<b>Three costumes for Torin.</b> Ash and Gold (a pale coat with gold, embers round him), The Ark Captain (navy and brass, ribbons of aurora) and Heart of the Giant (charcoal and molten copper, a crown of fire, won by reaching Mastery 5 with him).' },
    { icon: '★', go: 'goals:torinM5,antaresSecrets,antaresStar,starsBreath,torinWardrobe', text: '<b>Five new goals.</b> Master Torin, undo all of the brood’s work on Antares, win every stage inside the Star of Antares, survive the Star’s Breath, and collect the Flame-Tender’s wardrobe.' },
  ] },
  { n: 59, day: '2026-12-06', items: [
    { icon: '✦', go: 'hero:torin', text: '<b>New hero: Torin, the Flame-Tender.</b> Free Antares and the last keeper of its ark furnaces comes out of the Ash Shelters. His fire burns hotter the longer he goes unhurt, up to white heat, and a hit cools it by half. His ultimate, The Last Flare: a flare of the dying star bursts out of him, hotter the hotter his fire.' },
  ] },
  { n: 58, day: '2026-12-06', items: [
    { icon: '✦', go: 'world:antares', text: '<b>World XIV: Antares, the Dying Giant.</b> Free Arcturus and its healers hear the red giant calling: Antares is about to burst, and its people are loading their arks. Its flares sweep the land: when the sky burns, get into the blue shade behind a pillar, and the foes left in the open burn. Hold the Ember Fields, break the Wyrm’s eggs in the Brood Furnace, and break the Flare Wyrm at the heart of Antares. Its hidden places, its star and its sky trial wait too.' },
  ] },
  { n: 57, day: '2026-12-06', items: [
    { icon: '☀', go: 'rooms:teams', text: '<b>Team races.</b> Play with friends now has Teams: Sun against Moon for three minutes, and the side with the higher total wins. Pick your side in the room, team up with a friend or face them, and fill any empty seats with bots. Everyone on the winning side earns the reward.' },
  ] },
  { n: 56, day: '2026-12-06', items: [
    { icon: '✦', go: 'hero:neyla', text: '<b>New hero: Neyla, the Last Healer.</b> Free Arcturus and the one healer the fever never touched comes out of the Infirmary Cells. Every foe that falls gives her back a little of its life. Her ultimate, The First Healing: a wave of clean light mends her, cleanses the fever and burns every foe near her.' },
  ] },
  { n: 55, day: '2026-12-06', items: [
    { icon: '✦', go: 'world:arcturus', text: '<b>World XIII: Arcturus, the Fevered Light.</b> Free Lyra and its song finds a cry from the healers’ star. A shard of the False Light hides in its temples and turns healing into harm: fallen foes rise again, fevered, unless you walk through the magenta ring first. Hold the Mending Steps, break the fever crucibles in the Wards, and break the Fever Engine.' },
    { icon: '◉', go: 'world:arcturus', text: '<b>Arcturus hides four places.</b> Free the healers from the Infirmary Cells, break the Fevered Abbot in his crypt, escape the Quarantine Hall, where the Fever walks in a healer’s shape, and turn the First Remedy true.' },
    { icon: '☀', go: 'world:arcturus', text: '<b>The Star of Arcturus and The Healing Pools.</b> Win Arcturus’s three stages and its star opens, the orange giant itself. Under it a trial of its own: three pools of the first healing light drift round the floor, mending you and burning your foes.' },
  ] },
  { n: 54, day: '2026-12-06', items: [
    { icon: '✦', go: 'costumes:sera_abyss,sera_moon,kael_obsidian,kael_jade,vesper_dusk,vesper_veil,tarn_ember,tarn_star,vael_phobos,vael_deimos,selen_night,selen_harvest,tethys_rings,tethys_titan,merope_seventh,merope_rose', text: '<b>Sixteen new costumes.</b> Two more looks for Sera, Kael, Vesper, Tarn, Vael, Selen, Tethys and Merope: from Deep Current and Obsidian Sun to Harvest Moon and Rose of the Sisters. Open a hero’s card to see each one in 3D before you buy it.' },
    { icon: '★', go: 'goals:heroWardrobe', text: '<b>A new goal.</b> A Look for Every Hero: own one of the new looks for each of the eight.' },
  ] },
  { n: 53, day: '2026-12-06', items: [
    { icon: '✦', go: 'costumes:ilen_vega,ilen_night,ilen_dusk,aurel_dawn,aurel_eclipse,aurel_source', text: '<b>Six new costumes.</b> Ilen: Vega’s Light (Vega’s own blue, a crown of light), The Travellers’ Night (midnight and gold, ribbons of aurora) and Song at Dusk (rose and plum, won by reaching Mastery 5 with her). Sunel: First Dawn, Crown of the Eclipse, and Light of the Source (wings of light, won by Mastery 5).' },
    { icon: '★', go: 'goals:ilenM5,aurelM5,lyraSecrets,lyraStar,singingStrings,harpWardrobe', text: '<b>Six new goals.</b> Master Ilen and Sunel, undo all of Lyra’s silence, win every stage inside the Star of Lyra, pass between the Singing Strings, and collect the harp and Source wardrobe.' },
  ] },
  { n: 52, day: '2026-12-06', items: [
    { icon: '✦', go: 'hero:ilen', text: '<b>New hero: Ilen, the Harper of Vega.</b> Free Lyra and the last harper who remembers every string comes out of the First Harbour. Every six foes that fall near her are a chord: it rings out round her, striking and slowing every foe near it. Her ultimate, The Harp Sings Again: seven strings of the harp fall across the field.' },
  ] },
  { n: 51, day: '2026-12-06', items: [
    { icon: '✦', go: 'world:lyra', text: '<b>World XII: Lyra, the Silent Harp.</b> Free Draco and the way opens to the first travellers’ harbour. The Harp of Vega sang the routes between the stars, and the last of the Dark Coalition has cut its strings. Hold Vega Shore, break the silence stakes under the Elder Arches, and face the String-Cutter under the harp itself.' },
    { icon: '◉', go: 'world:lyra', text: '<b>Lyra hides four places.</b> Free the harpers from the First Harbour, break the Hall-Keeper of the Silencer’s Hall, escape the Silent Choir, where the Hush hunts by the silence, and turn the Lost Chord true.' },
    { icon: '☀', go: 'world:lyra', text: '<b>The Star of Lyra and The Singing Strings.</b> Win Lyra’s three stages and its star opens, Vega itself. Under Vega a trial of its own: three of the harp’s strings turn round the floor, striking the foes they pass.' },
  ] },
  { n: 50, day: '2026-12-06', items: [
    { icon: '✦', go: 'costumes:ysra_ember,ysra_night,ysra_sun,nereus_abyss,nereus_coral,nereus_storm', text: '<b>Six new costumes.</b> Ysra: Emberheart (crimson and gold), Nightscale (midnight scales, cold-signal embers) and Thuban’s Child (white-gold, won by reaching Mastery 5 with her). Nereus: Abyssal Elder (the deep sea’s glow), Coral King, and Stormcaller (won by Mastery 5).' },
    { icon: '★', go: 'goals:ysraM5,nereusM5,dracoSecrets,dracoStar,lastWarmth,warmWardrobe', text: '<b>Six new goals.</b> Master Ysra and Nereus, uncover all of Draco’s secrets, win every stage inside the Star of Draco, warm yourself in The Last Warmth, and collect the warm and tidal wardrobe.' },
  ] },
  { n: 49, day: '2026-12-06', items: [
    { icon: '✦', go: 'hero:ysra', text: '<b>New hero: Ysra, the Warm-Blooded.</b> Free Draco and a hatchling who refused the cold signal comes out of the Hatcheries. Embers fall where she runs and burn the foes on them. Her ultimate, The Old Warmth: three waves of warm flame break out of her, mending her and burning her foes.' },
  ] },
  { n: 48, day: '2026-12-06', items: [
    { icon: '✦', go: 'world:draco', text: '<b>The Star of Draco.</b> Win the three stages of Draco and its star opens: Thuban, the old pole star its people came from. Run up its beam through the cold signal’s storm, lead the souls the signal took into the light, and face the cold itself at its heart.' },
    { icon: '☀', go: 'world:draco', text: '<b>The Last Warmth.</b> Draco’s dying sun opens a trial of its own: three pools of its last warmth drift over the frost. In them your blows strike harder and you mend, and foes in them burn.' },
  ] },
  { n: 47, day: '2026-12-06', items: [
    { icon: '◉', go: 'world:draco', text: '<b>Draco hides four places.</b> Free the hatchlings who refused the cold signal from the Hatcheries, break the champion of the War-Forges, and escape the Signal Well, where the blind Hollow Wyrm hunts whenever the signal pulses: when it hums, get into the light. In Shed Skins, the Coil of Thuban: the first Draco’s ring puzzle.' },
  ] },
  { n: 46, day: '2026-12-06', items: [
    { icon: '✦', go: 'world:draco', text: '<b>World XI: Draco, the Cold Throne.</b> Free Sirius and the way opens to the Dark Coalition’s own home, where the cold signal began. Under a dying red sun frost lies on every scale. Hold the Frost Gate, break the signal spires of the Spire of Scales, and face the Draco Sovereign on the Cold Throne.' },
  ] },
  { n: 45, day: '2026-12-06', items: [
    { icon: '≈', go: 'hero:nereus', text: '<b>New hero: Nereus, the Tide Elder.</b> Free Sirius and the Tide Singers’ eldest, who taught Sera her first song, comes home with the tide. He throws a trident of coral and bolts of sea-light. Every 9 seconds a whirlpool opens in the thickest crowd near him and drags it in. His ultimate, The Tide Comes Home: the sea floods back, mending him, and three waves break on his foes.' },
  ] },
  { n: 44, day: '2026-12-06', items: [
    { icon: '✦', go: 'world:sirius', text: '<b>The Star of Sirius.</b> Win the three stages of Sirius and its star opens: run up its beam on the tide’s updrafts, lead the Tide Singers’ souls into the light before the drain takes them, and face the Still Sea. Refuse it for speed and a quicker Light Step, or take it for more speed and reach, at a cost.' },
    { icon: '☀', go: 'world:sirius', text: '<b>The Turning Tide.</b> Sirius’s twin suns open a trial of their own: the tide rises over the floor and falls back. In its water foes wade and your blows strike harder; at its height it breaks, and the wave strikes every foe in it.' },
  ] },
  { n: 43, day: '2026-12-06', items: [
    { icon: '◉', go: 'world:sirius', text: '<b>Sirius hides four places.</b> Free the Tide Singers from the Syndicate’s Tide Pens, break the Gate-Warden who keeps the fleet’s way in open, and escape the Singing Caves, where the Undertow rides a tide that comes and goes in the dark: when the tide comes in, get into the light. On Sirius A Peak, the Tide Chorus: the Singers’ ring puzzle.' },
  ] },
  { n: 42, day: '2026-12-06', items: [
    { icon: '✦', go: 'world:sirius', text: '<b>World X: Sirius.</b> Free the Pleiades and Sera’s home opens: a sea under twin suns, and the tide has stopped. The Orion Syndicate’s last fleet is draining Sirius B, the little white star. Hold the Still Reef, break the drain pylons of the Drowned Docks, and face the Star-Drain on Sirius B itself.' },
  ] },
  { n: 41, day: '2026-12-06', items: [
    { icon: '♛', text: '<b>Six more costumes.</b> Sera’s Coral Song (+10% move speed), Kael’s Dawn Warden (+15% max health), Vesper’s Morning Star (+8% damage), Tarn’s Ghost Admiral (+12% weapon area), Rigel’s Frost Hunter (+12% ultimate charge) and Vael’s Dusk Watcher (+12% max health). Every epic hero now has a look to earn in the Store.' },
    { icon: '★', text: '<b>Fourteen new goals.</b> Free Saturn and Nibiru, walk the Stars of Nibiru and the Pleiades, win every hidden rescue and lair and solve every sanctum on all nine worlds, uncover the Sisters’ Secrets, master Merope, and own the newer heroes’ costumes: up to 386 rubies. Goals you have already met pay at the end of your next run.' },
  ] },
  { n: 40, day: '2026-12-06', items: [
    { icon: '♛', text: '<b>Three new costumes.</b> Selen as the Blood Moon, under Earth’s copper shadow with a crown of its light (+10% ultimate charge). Tethys in the Polar Aurora of Saturn’s pole, ribbons of it circling her (+12% weapon area). Merope as the Unveiled Star: her veil cast off, wings of blue-white starlight, all seven stars lit (+8% damage). In the Store, for rubies.' },
  ] },
  { n: 39, day: '2026-12-06', items: [
    { icon: '✧', go: 'hero:merope', text: '<b>New hero: Merope, the Hidden Sister.</b> Free the Pleiades and the Sister who hid her light joins you, with pulses and wisps of hidden light. Every 9 seconds her true reflection forms where she stands and the foes near it turn to it, then it bursts. Her ultimate, the Seven Sisters: seven stars fall round her, then her own falls on her and mends her.' },
  ] },
  { n: 38, day: '2026-12-06', items: [
    { icon: '✦', text: '<b>The Star of the Pleiades.</b> Win the three stages of the Pleiades and their star opens: run up its torn beam with floating leaps, free the souls the false light held in its mirrors, and face the Perfect Copy. Refuse it for reach and a quicker Light Step, or take it for sharper strikes.' },
    { icon: '☀', text: '<b>The Three Sisters.</b> The Pleiades’ three blue suns open a trial of their own: three pools of light dance round the floor. Alcyone’s makes you strike harder, Maia’s mends you, Electra’s burns your foes; when they meet in the middle, they flare.' },
  ] },
  { n: 37, day: '2026-12-06', items: [
    { icon: '◉', text: '<b>The Pleiades hide four places.</b> Free the real Pleiadians from the Mirror Cells, break the First Counterfeit, and escape the Hall of Mirrors, where your own Reflection waits across a turning mirror. On Sterope, the Loom of Light: the Sisters’ ring puzzle.' },
  ] },
  { n: 36, day: '2026-12-06', items: [
    { icon: '✧', text: '<b>World IX: the Pleiades.</b> Win the Heart of Sol and the Seven Sisters open: Lyra’s home, crystal isles under three blue suns. The false light has copied them. Hold the Glass Shore, break the Mirror Spires of Maia, and face the Counterfeit Lyra in the False Court.' },
  ] },
  { n: 35, day: '2026-12-05', items: [
    { icon: '🏆', text: '<b>The weekly Arena cup.</b> Every week the Arena runs one twist for everyone (Giants, Tailwind, The Horde, Glass Cannon, Golden Hour or Power Surge). Win races that week for its cup: Bronze at 1 win, Silver at 3, Gold at 6, each with its reward. Your cups stay on your trophy shelf.' },
  ] },
  { n: 34, day: '2026-12-05', items: [
    { icon: '✦', text: '<b>The Star of Nibiru opens.</b> Win all three of Nibiru’s stages and the last star lets you in: run up its beam through storms of iron dust and rift hounds, lead the lost out of the day the rift opened, and face the Endless Road. Refuse it for a little of everything, or take it for more power and speed. Your road there counts toward the ending too.' },
  ] },
  { n: 33, day: '2026-12-05', items: [
    { icon: '♇', text: '<b>Nibiru hides three stages too.</b> Free the captives from the Iron Pens, bring down the Iron Regent in the Ember Forge, and escape the Starless Waste, where the Follower walks in your footsteps: never cross your own trail.' },
    { icon: '✧', text: '<b>Two new sanctums.</b> The Harmony of the Rings on Saturn (+15 health in every battle) and the Iron Orrery on Nibiru (+5% power), the hardest ring puzzles yet.' },
  ] },
  { n: 32, day: '2026-12-05', items: [
    { icon: '♄', text: '<b>Saturn hides three more stages.</b> Fly over the mist of Saturn’s map to find them: free the Council’s envoys from the Methane Cages on Titan, silence the First Herald in the Eye of the Hexagon, and escape the Silent Rings, where the Shepherd runs round on a ring of its own.' },
  ] },
  { n: 31, day: '2026-12-05', items: [
    { icon: '♛', text: '<b>Rank looks.</b> Reach Gold in the Arena for the Gold Laurel, and Crystal for the Crystal Mantle: a look every hero wears into battle. Change or take it off at the Store.' },
    { icon: '🎬', text: '<b>A moment to enjoy the win.</b> After the winner’s film the camera now rests on your cheering hero for a few seconds before the results.' },
  ] },
  { n: 30, day: '2026-12-05', items: [
    { icon: '⚡', text: '<b>Arena ranks.</b> Every Arena race now gives rank points for your place: climb from Bronze to Silver, Gold and Crystal. Each new rank pays crystals and rubies, and the bots get sharper as you climb.' },
    { icon: '⚗', text: '<b>Weapon trials.</b> The Weapon Lab has a Trials tab: one challenge for each weapon. Break enough dummies in 10 seconds to pass it, once, for rubies, and pass all twelve for a bonus.' },
  ] },
  { n: 29, day: '2026-12-05', items: [
    { icon: '🎁', text: '<b>Daily gifts.</b> Come back each day for a gift: crystals and rubies, seven in a row, with the best on day 7 (500 crystals and 25 rubies). A missed day never resets them.' },
    { icon: '✦', text: '<b>Cleaner light on iPhone.</b> The coloured specks on the lit ground round the hero and in light pools are gone.' },
  ] },
  { n: 28, day: '2026-12-05', items: [
    { icon: '▮', text: '<b>Weapon stats at a glance.</b> Level-up choices now show each weapon’s Damage, Rate and Reach as bars: the bright part is what the pick adds. The Weapon Lab shows them too, measured in real fights.' },
    { icon: '⚗', text: '<b>More in the Weapon Lab.</b> Try every passive as well, and switch to any hero you have: the Lab starts again with them, your weapons kept.' },
  ] },
  { n: 27, day: '2026-12-05', items: [
    { icon: '⚗', text: '<b>The Weapon Lab.</b> Try every weapon, up to its evolution, and every Fire style on training dummies, with a meter for the damage you do each second. Find it under Challenges. Nothing in the Lab counts, so play with it freely.' },
    { icon: '◆', text: '<b>Races pay.</b> The Arena and friends’ races now pay the crystals you pick up, plus a bonus for your place: +30 for first, +20 for second, +12 for third. They count toward your daily quests too.' },
  ] },
  { n: 26, day: '2026-12-05', items: [
    { icon: '🎬', text: '<b>A winner’s film.</b> Win a stage and the world slows down while the camera circles your hero in one unbroken move: in close on the cheer, up over the arena and the fireworks, and back in to their face. Tap to skip to the results.' },
    { icon: '⚡', text: '<b>Bots in friends’ races.</b> The host of a race can fill the empty seats with bots: they race with you, in the ranking and on the podium.' },
    { icon: '✦', text: '<b>Lighter, smoother boss fights.</b> Bosses are drawn with far fewer pieces, and the camera keeps its distance when a boss comes.' },
  ] },
  { n: 25, day: '2026-12-05', items: [
    { icon: '⚡', text: '<b>The Arena.</b> No friends online? Race three bots for three minutes on any stage you have opened, with a live ranking and a podium. Find it at the top of Challenges, or in Play with friends.' },
    { icon: '➹', text: '<b>Hits that land.</b> Your blows shove foes back and rock them on their feet. A hard blow (a crit, your ultimate, a big push) launches the body: it flies, tumbles and bowls over the foes in its path, and a knock-on kill flies on in turn.' },
    { icon: '🔥', text: '<b>Today, at a glance.</b> A world’s card now shows your Daily streak, your next quest with its progress, and the rubies toward your next hero. Tap any of them to go there.' },
  ] },
  { n: 24, day: '2026-12-05', items: [
    { icon: '✷', text: '<b>Astral arms.</b> A hot streak can now drop a <b>star shard</b> as well as an Arms Cache. Take it and a gift of light floats at your shoulder for a while: <b>Star Needles</b>, the <b>Sunthread</b> or the <b>Comet Choir</b>. And your fire has six looks to choose from in Settings · <b>Fire style</b>: <b>Astral light</b>, <b>Prism cubes</b>, <b>Rainbow ribbons</b>, <b>Crystal darts</b>, <b>Starlight</b> or <b>Alien tech</b> (plasma bolts and red lasers, with Arms Caches instead of star shards).' },
    { icon: '✦', text: '<b>A clearer, smoother fight.</b> Your fire shows in its own clear colours with no glare, foes flash when struck and redden as they weaken, and phones keep their frame rate in the busiest fights.' },
  ] },
  { n: 23, day: '2026-12-04', items: [
    { icon: '⚔', text: '<b>Play with friends, live.</b> Make a room and share its code: up to six friends race the same stage for three minutes, each with their own swarm, and see each other as glowing ghosts with a live ranking. Or team up in a <b>co-op raid</b> against one boss whose health you all share, and lift a fallen friend with your light. The host chooses Fair (everyone equal) or Open (your upgrades count). Find it under Challenges, or on your ship’s Star chart.' },
  ] },
  { n: 22, day: '2026-12-04', items: [
    { icon: '✦', text: '<b>Make your light-ship your own.</b> In the Hangar on its bridge, choose its paint, its wings and the trail it leaves: six paints, five wings, six trails. Some are bought with rubies; others are earned on the road, from your stars, the shadow roads inside the stars, the bosses you break and the endings you see.' },
    { icon: '✈', text: '<b>The Asteroid Run.</b> From the Star chart on your bridge, fly your ship through an asteroid field: steer through twenty-four rings of light for crystals and bursts of speed, and miss the rocks, or your shields go. Finish for a time to beat, and rubies the first time through.' },
  ] },
  { n: 21, day: '2026-12-04', items: [
    { icon: '✦', text: '<b>Go aboard your light-ship.</b> Tap the little ship on the map to walk onto its bridge. Its five stations hold everything in one place: the Hangar for your heroes, the Engine room for the Ark, the Star chart for the great map and your goals, the Captain’s log with the road so far, and the Trophy shelf with an orb for every boss you have broken.' },
  ] },
  { n: 20, day: '2026-12-04', items: [
    { icon: '◐', text: '<b>The end of the road: the Heart of Sol.</b> Once Nibiru is free, go down to the black sun. Every war in the dome left its shadow there, wrapped round the heart: hold them off, then break the Shroud of Sol. The roads you chose at the stars decide how the story ends.' },
    { icon: '✦', text: '<b>Three endings.</b> Mostly light, mostly shadow, or held in balance: walk a star’s Bargain again on the other road, and the Heart of Sol answers differently. See all three for <b>Every Road Walked</b>.' },
  ] },
  { n: 19, day: '2026-12-03', items: [
    { icon: '☾', go: 'world:nibiru', text: '<b>World VIII: Nibiru, the end of the road.</b> When the Council voted against the Coalition, the wandering world answered. Hold the Red Wastes under its Ember moon, break the keystones of the Rift Gate and shut the road every invasion took, then face the Wanderer King on his throne. New foe: the Wanderer Thrall. New boss: the Wanderer King.' },
    { icon: '☾', go: 'world:nibiru', text: '<b>The Ember Moon.</b> Nibiru has no sun: only its Ember moon, whose light walks the waste in one slow pool. Foes in it burn, and in it your blows strike harder.' },
  ] },
  { n: 18, day: '2026-12-03', items: [
    { icon: '♄', go: 'world:saturn', text: '<b>World VII: Saturn, the Ring-Court.</b> The Council of Saturn is called to vote on the dome’s war, and the Dark Coalition means to win it by force. Ride out the Hexagon storm at Saturn’s pole, strand the Coalition’s fleet on Titan, and keep the Speaker’s Stone standing through the vote: every seat your stars have won makes the count quicker. New foe: the Wanderer Reavers of Nibiru. New boss: the Wanderer Herald.' },
    { icon: '✦', go: 'world:saturn', text: '<b>The Star of Saturn.</b> Win Saturn’s vote and every stage, and its star opens: run up the beam through the Hexagon’s storms and the falling ring-ice, free the envoys the Coalition chained in its memory, and face the peace it broke. Its gift is new: more experience in every battle.' },
    { icon: '☾', go: 'world:saturn', text: '<b>The Geysers of Enceladus.</b> Under Saturn’s moon of ice lies an ocean, bursting out in geysers. A ring of frost marks the next one: lure the swarm onto it and it flings them away; stand in it yourself and its spray shelters you.' },
    { icon: '✺', text: '<b>A mythic hero: Sunel, the Source-Born.</b> Win the Bargain inside all seven stars and the first light of the Source comes to you: three weapons from the start, more power and health, healed by every level-up, and Return to the Source, which strikes every foe on screen. He cannot be bought. The heroes of the worlds are now marked EPIC; LEGENDARY and MYTHIC are kept for the endgame.' },
    { icon: '◎', text: '<b>New hero: Tethys, the Envoy.</b> Win the Council’s vote and she joins you. Her Star Chakram throws one ring more and every ring that comes home heals her; her ultimate, the Council’s Verdict, strikes every foe in reach and holds them still.' },
  ] },
  { n: 17, day: '2026-12-03', items: [
    { icon: '♦', text: '<b>Goals for the hidden stages.</b> Win a hidden rescue, save every captive in one, and defeat the elder in a hidden lair; then do it on all six worlds. Up to 98 rubies for the hunt.' },
  ] },
  { n: 16, day: '2026-12-03', items: [
    { icon: '✚', go: 'world:mars', text: '<b>Hidden rescues on every world.</b> On Mars, the Moon, Venus, Maldek and Orion wait captives to save: starseeds sealed in resin, sleepers in Grey stasis tubes, Sentinels in Syndicate cages, Maldekians asleep in crystal, prisoners waiting for a convoy. A pack guards each one, and some are taken two at a time.' },
    { icon: '⚔', text: '<b>Five new lairs.</b> The Brood Mother under Olympus Mons, the Great Harvester in its far-side hangar, the High Broker in the Gilded Vault, the First Engine at the bottom of Maldek, the Grand Magister in the court on Alnilam. Fly low over each world to find them.' },
  ] },
  { n: 15, day: '2026-12-03', items: [
    { icon: '☾', go: 'hero:selen', text: '<b>Selen, the Moon\'s own keeper.</b> Free the Moon and she joins you: the Moon\'s pull and its light are her weapons. Every 8 seconds a mirror of moonlight forms round her and turns the next hit back on the foes near her. Her ultimate, Earth\'s Shadow, lets night fall over the battle: every foe slows and takes more from every blow.' },
  ] },
  { n: 14, day: '2026-12-03', items: [
    { icon: '✦', go: 'world:orion', text: '<b>The Star of Orion.</b> Free Orion and win every stage, and its star opens: run up the Syndicate\'s trade road past falling cargo and rift hounds, snatch souls back from its ships in the memory of the first world it sold, and face the Magister\'s price. Its gift is new: a higher chance of critical hits.' },
    { icon: '☀', go: 'world:orion', text: '<b>The Belt.</b> One trial for Orion\'s three suns: their light lies across the floor in a line that turns. Foes in it burn, your blows strike true in it, and when the suns align it flares.' },
  ] },
  { n: 13, day: '2026-12-02', items: [
    { icon: '◉', go: 'world:moon', text: '<b>Panic stages.</b> Under the mist of every world\'s map waits a stage with no weapons, a dark only your light cuts, and a hunter nothing can kill. Light three lights and get out, or flee whenever you want and keep what you carried out.' },
    { icon: '◉', text: '<b>Each world its own fear.</b> On the Moon the Watcher lunges from the dark. Under Earth\'s sand a Draco stalker hunts by sound. On Mars the Burrower Queen bursts up from below. In Venus\' hot fog the Veil Hound is only a shimmer. In Maldek\'s grave the Grieving Engine drags you in. In Orion\'s Cold Hold the Jailer\'s searchlight sweeps for you.' },
  ] },
  { n: 12, day: '2026-12-02', items: [
    { icon: '◈', go: 'world:venus', text: '<b>Every world has a map to explore.</b> The Moon, Venus, Maldek and Orion can be explored like Earth and Mars: fly low over them, light up their regions, and find what they hide.' },
    { icon: '✦', text: '<b>Four new sanctums.</b> The Silent Mirror on the Moon, the Veiled Shrine on Venus, the Heart Shard on Maldek and the Star Chart on Orion: each a ring puzzle harder than the last, each with a lasting gift.' },
    { icon: '♦', text: '<b>New goals.</b> Free the Moon, Venus, Maldek and Orion for rubies of their own, and earn 36 and 54 stars.' },
  ] },
  { n: 11, day: '2026-12-02', items: [
    { icon: '◆', text: '<b>Hero mastery.</b> Every hero now grows from their own runs, up to level 20: each level adds a little power and health, and at levels 5, 10, 15 and 20 a new halo of light appears at their feet.' },
    { icon: '✦', text: '<b>Your power.</b> The Ark now shows everything your hero carries into battle, added up: the Ark, the gifts of every stage, the shards, the Stars and mastery.' },
    { icon: '☀', text: '<b>Worlds freed in style.</b> Free a world and, back on the map, the dome flashes and the world is named free. The results now show your next goal in sight, and damage numbers can be turned off in the settings.' },
  ] },
  { n: 10, day: '2026-12-02', items: [
    { icon: '✧', go: 'world:mars', text: '<b>The dome in layers.</b> Every world now shows its layer: <b>3D Duality</b>, the dome floor, where light and dark live side by side and every soul is free to choose; <b>4D Purgatory</b>, the astral sea of the planets and the stars inside them; <b>5D Heaven</b>, beyond the dome\'s glass. The first time you rise into each, it is named.' },
    { icon: '⟷', go: 'world:orion', text: '<b>The worlds take their sides.</b> Orion and Nibiru now hang on the dark side of the dome, the Pleiades and Lyra on the light side.' },
    { icon: '✦', text: '<b>Every stage leaves a gift.</b> The first win of each story stage now leaves your heroes a small lasting gift: more health, a longer magnet reach, or, for freeing a world, more power. Every stage still asks more than the last: Orion is a little tougher, Venus II opens gentler, and the Overseer wakes a little later.' },
    { icon: '▤', text: '<b>A shorter card on phones.</b> One Next line says what to play, the stages come first, and a world\'s story folds into About.' },
  ] },
  { n: 9, day: '2026-12-02', items: [
    { icon: '✦', go: 'world:maldek', text: '<b>The Star of Maldek.</b> Lay Maldek to rest and its star opens: leap the gaps of its broken beam, lead the souls off the cracks as the world breaks again in its memory, and face the Engine\'s grief. Its gift: a Light Step that is ready sooner.' },
    { icon: '☀', go: 'world:maldek', text: '<b>The Witness Sun.</b> Maldek\'s sun has a trial of its own: shards of the dead world still fall into it. Fight in the light of a fallen shard, and your power burns brighter.' },
  ] },
  { n: 8, day: '2026-12-02', items: [
    { icon: '✦', go: 'world:venus', text: '<b>The Star of Venus.</b> Win every stage of Venus and its star opens: ride the updrafts of its golden clouds up the beam, free the chained souls of the cloud cities, and face the Broker\'s greed. Its gift: a longer magnet reach.' },
    { icon: '☀', go: 'world:venus', text: '<b>The Veiled Sun.</b> Venus\' sun has a trial of its own: keep to the shade of its drifting clouds while the heat builds, beware the veil moths that nest there, and strike when the veil parts.' },
  ] },
  { n: 7, day: '2026-12-02', items: [
    { icon: '✦', go: 'world:moon', text: '<b>The Star of the Moon.</b> Win every stage of the Moon and its star opens: run up its pale beam where your leaps float and Earth\'s shadow darkens the way, cut the Overseer\'s relays inside a memory of the far side, and face the Overseer\'s cold.' },
    { icon: '☾', text: '<b>The Moon\'s gift is speed.</b> Refuse the cold for +5% speed in every battle, or take it for +8%, at a little health.' },
    { icon: '◐', go: 'hero:vael', text: '<b>Vael, stronger.</b> Two wisps from the start, and the Twin Moons pulse more often, keeping foes in reach of Vael\'s halo.' },
  ] },
  { n: 6, day: '2026-12-02', items: [
    { icon: '✦', go: 'world:mars', text: '<b>The Star of Mars.</b> Win every stage of Mars and its star opens: run up its beam through dust storms, lead the souls of Cydonia out before the burrowing wraiths take them, and face the hive\'s hunger.' },
    { icon: '☯', text: '<b>Every star its own gift.</b> The Star of Earth gives power, the Star of Mars health. The light\'s gift is pure; the shadow\'s is bigger, with a cost.' },
    { icon: '✓', text: '<b>Game saved.</b> A quiet note now shows when your progress is kept, and when your account has it too.' },
  ] },
  { n: 5, day: '2026-12-02', items: [
    { icon: '✦', go: 'world:earth', text: '<b>Inside the Star.</b> Win every stage of Earth and its star opens. Dive in: three trials unlike any stage, inside the light of its relics.' },
    { icon: '↟', go: 'world:earth', text: '<b>The Ascent and the Memory.</b> Run up the beam into the star with no weapons but your light. Then lead the lost souls of Giza out of a memory drained to silver, before its wraiths take them.' },
    { icon: '☯', go: 'world:earth', text: '<b>The Bargain.</b> At the star\'s heart the shadow the war left in Earth offers you its power. Refuse it, or take it: either way a fight follows, and the road you choose gives its own gift in every battle.' },
  ] },
  { n: 4, day: '2026-12-02', items: [
    { icon: '✦', go: 'world:orion', text: '<b>World VI: Orion.</b> Take the fight to the Orion Syndicate\'s home: its docks, its three star-gates and the Magister, the Broker\'s master. Free the Maldek Belt to reach it.' },
    { icon: '⊙', text: '<b>New foes.</b> Syndicate Hunters lay snares where you are heading (a Light Step breaks free); Rift Hounds run in packs out of the open gates.' },
    { icon: '➶', go: 'hero:rigel', text: '<b>Rigel, the Deserter.</b> A Syndicate hunter who would not hunt worlds: he marks the strongest prey, and his volley of light falls on everything near him.' },
  ] },
  { n: 3, day: '2026-12-02', items: [
    { icon: '☼', go: 'quests', text: '<b>Daily quests.</b> Three small quests every day, each paying rubies, and 5 more for all three. An unfinished one waits for you tomorrow. Find them under Goals.' },
    { icon: '▲', text: '<b>Ascension.</b> Every stage you have won now climbs ten levels higher: each adds a twist, pays more crystals, and pays rubies the first time you win it. Choose the level on the stage\'s card.' },
  ] },
  { n: 2, day: '2026-12-01', items: [
    { icon: '☄', go: 'world:maldek', text: '<b>World V: the Maldek Belt.</b> The shards of a world that died in a war with Mars, where its dead still fight. Free Venus to reach it.' },
    { icon: '✧', go: 'world:maldek', text: '<b>The Echo Fields.</b> Stand by the wandering echoes of Maldek\'s dead to set them free: their light shields you, and each one freed mends you.' },
    { icon: '⛓', text: '<b>New foes.</b> Remnant Shades fade and surge through the fade; two Binders hold a chain of ghost-light between them: don\'t cross it.' },
    { icon: '⚙', text: '<b>The Mourning Engine.</b> The war machine that broke Maldek draws you in: run against its pull, or dash.' },
    { icon: '✦', go: 'hero:tarn', text: '<b>Tarn, the Last Navigator.</b> Shards of his world turn round him and stop the hits; his ghost fleet sweeps the field.' },
  ] },
  { n: 1, day: '2026-12-01', items: [
    { icon: '♀', go: 'world:venus', text: '<b>World IV: Venus.</b> Three stages in the cloud cities of the Orion Syndicate: Corsairs that dart in for the kill, Wardens that shield them, and the Broker himself.' },
    { icon: '✦', go: 'hero:vesper', text: '<b>Vesper, the Evening Star.</b> A Sentinel of Venus joins when Venus is free. Every 5 s a star falls on the toughest foe near her.' },
    { icon: '▶', go: 'hero:', text: '<b>Try a hero first.</b> Tap a locked hero to watch them fight, then play one free run a day with them.' },
    { icon: '🏆', go: 'boards', web: true, text: '<b>Your name on the boards.</b> Choose a name and it shows on every board, on your past times too.' },
    { icon: '✉', go: 'acct', web: true, text: '<b>Sign in with email.</b> No passkey on this device? A code sent to your email signs you in, and keeps your progress on every device.' },
  ] },
];
// a stage can be played: the one before it is won (or a branch preview opens the newest chapter)
export const stageOpen = (M, stars) => (M.inStar ? starOpen(M, stars) : !M.requires || (stars[M.requires] || 0) > 0 || (PREVIEW && (M.world === NEWEST || !!M.lum))); // (a branch preview opens the newest chapter and the suns' and moons' trials, to be tried)

// Inside the Star: the light of a world's relics gathers in its star, and with it the world's soul:
// its memory, and the shadow the war left in it. Once every stage of the world is won, the star opens
// and its three trials can be played, one after another. The last ends in a choice: refuse the
// shadow's power and break it (the star burns white), or take it and face the world's own light (the
// star burns crimson). Each choice is kept (save.align) and gives its gift in every battle.
// col: the star's light inside; shadow and light: who waits in the last trial on each road.
export const STAR = {
  earth: {
    missions: ['SE1', 'SE2', 'SE3'], col: 0x9fe8ff,
    memory: 'the night the Draco landed at Giza',
    shadow: { name: 'THE DRACO\'S FEAR', sub: 'The shadow the war left in Earth', offer: 'I am the fear the Draco left in this world. Take me, and nothing will make you afraid again.' },
    light: { name: 'THE LIGHT OF EARTH', sub: 'The light of Earth\'s relics, come to stop you' },
  },
  mars: {
    missions: ['SM1', 'SM2', 'SM3'], col: 0xffa86a,
    memory: 'the day the Mantid hive rose under Cydonia',
    shadow: { name: 'THE HIVE\'S HUNGER', sub: 'The shadow the war left in Mars', offer: 'I am the hunger the hive left in this world. Take me, and you will never be weak again.' },
    light: { name: 'THE LIGHT OF MARS', sub: 'The light of the red world\'s relics, come to stop you' },
  },
  moon: {
    missions: ['SL1', 'SL2', 'SL3'], col: 0xd6e0ff,
    memory: 'the night the Greys raised their bases on the far side',
    shadow: { name: 'THE OVERSEER\'S COLD', sub: 'The shadow the war left in the Moon', offer: 'I am the cold the Overseer left in this world. Take me, and nothing will ever reach you again.' },
    light: { name: 'THE LIGHT OF THE MOON', sub: 'The light the Moon gives back to Earth, come to stop you' },
  },
  maldek: {
    missions: ['SB1', 'SB2', 'SB3'], col: 0xc8a8ff,
    memory: 'the night Maldek broke',
    shadow: { name: 'THE ENGINE\'S GRIEF', sub: 'The shadow the war left in Maldek', offer: 'I am the grief the Engine fed on in this world. Take me, and nothing you lose will ever hurt you again.' },
    light: { name: 'THE LIGHT OF MALDEK', sub: 'The light of the shattered world\'s relics, come to stop you' },
  },
  venus: {
    missions: ['SV1', 'SV2', 'SV3'], col: 0xffd98a,
    memory: 'the day the Syndicate took the cloud cities',
    shadow: { name: 'THE BROKER\'S GREED', sub: 'The shadow the war left in Venus', offer: 'I am the greed the Broker left in this world. Take me, and everything you want will come to you.' },
    light: { name: 'THE LIGHT OF VENUS', sub: 'The light of the cloud cities\' relics, come to stop you' },
  },
  orion: {
    missions: ['SO1', 'SO2', 'SO3'], col: 0xb4ccff,
    memory: 'the day the Syndicate sold its first world',
    shadow: { name: 'THE MAGISTER\'S PRICE', sub: 'The shadow the war left in Orion', offer: 'I am the price the Magister set on every world. Take me, and you will own what others only buy.' },
    light: { name: 'THE LIGHT OF THE BELT', sub: 'The light the Belt\'s three suns kept through the dark years, come to stop you' },
  },
  saturn: {
    missions: ['SS1', 'SS2', 'SS3'], col: 0xffd27a,
    memory: 'the day the Coalition first broke the peace of the rings',
    shadow: { name: 'THE BROKEN PEACE', sub: 'The shadow the war left in Saturn', offer: 'I am the peace the Coalition broke. Take me, and no one will ever refuse you again.' },
    light: { name: 'THE LIGHT OF THE RINGS', sub: 'The light the Council\'s rings kept for every world, come to stop you' },
  },
  nibiru: {
    missions: ['SN1', 'SN2', 'SN3'], col: 0xff9a6a,
    memory: 'the day the Wanderers first came through the rift',
    shadow: { name: 'THE ENDLESS ROAD', sub: 'The shadow the war left in Nibiru', offer: 'I am the road the Wanderers never stopped walking. Take me, and nothing will ever hold you in one place again.' },
    light: { name: 'THE EMBER MOON’S LIGHT', sub: 'The light the Ember moon kept through the starless years, come to stop you' },
  },
  pleiades: {
    missions: ['SP1', 'SP2', 'SP3'], col: 0xbcd8ff,
    memory: 'the day the false light first copied the Pleiadians',
    chains: ['MIRRORED SOULS', 'The false light holds some of them in its mirrors · Light Step through a mirror: a freed soul counts twice'],
    shadow: { name: 'THE PERFECT COPY', sub: 'The shadow the war left in the Pleiades', offer: 'I am the copy of you the false light made, and I never fail. Take me, and you will never fail again.' },
    light: { name: 'THE SISTERS’ LIGHT', sub: 'The light of the Seven Sisters, true again, come to stop you' },
  },
  arcturus: {
    missions: ['AS1', 'AS2', 'AS3'], col: 0x8affd8,
    memory: 'the day the fever came',
    chains: ['FEVERED SOULS', 'The fever chains the healers it took · Light Step through a chain: a freed soul counts twice'],
    shadow: { name: 'THE FEVER', sub: 'The shadow the war left in Arcturus', offer: 'I am the fever that never breaks. Take me, and nothing will ever hurt you again: you will only hurt.' },
    light: { name: 'THE FIRST HEALING', sub: 'The first healing light of Arcturus, clean again, come to stop you' },
  },
  antares: {
    missions: ['GS1', 'GS2', 'GS3'], col: 0xffb04a,
    memory: 'the day the star began to die',
    chains: ['BURNING SOULS', 'The brood chains the Antareans it took · Light Step through a chain: a freed soul counts twice'],
    shadow: { name: 'THE BURNING', sub: 'The shadow the war left in Antares', offer: 'I am the fire that eats its own star. Take me, and you will burn brighter than anything, until there is nothing left.' },
    light: { name: 'THE FIRST FIRE', sub: 'The first fire of Antares, young again, come to stop you' },
  },
  lyra: {
    missions: ['HS1', 'HS2', 'HS3'], col: 0xffd8a0,
    memory: 'the day the strings were cut',
    chains: ['SILENCED SOULS', 'The silence chains the travellers it took · Light Step through a chain: a freed soul counts twice'],
    shadow: { name: 'THE SILENCE', sub: 'The shadow the war left in Lyra', offer: 'I am the silence after the last song. Take me, and nothing will ever call you anywhere again.' },
    light: { name: 'THE HARP’S SONG', sub: 'The whole song of the Harp of Vega, sung again, come to stop you' },
  },
  draco: {
    missions: ['DS1', 'DS2', 'DS3'], col: 0x7affd8,
    memory: 'the day the cold signal came',
    chains: ['CHAINED SOULS', 'The signal chains the ones who fought it · Light Step through a chain: a freed soul counts twice'],
    shadow: { name: 'THE COLD', sub: 'The shadow the war left in Draco', offer: 'I am the cold the signal brought. Take me, and nothing will ever hurt you again, because you will feel nothing.' },
    light: { name: 'THE OLD WARMTH', sub: 'The warmth of Thuban, the first Draco’s star, come to stop you' },
  },
  sirius: {
    missions: ['ST1', 'ST2', 'ST3'], col: 0x7fd6ff,
    memory: 'the day the tide stopped',
    chains: ['PENNED SOULS', 'The Syndicate holds some of them in its pens · Light Step through a pen: a freed soul counts twice'],
    shadow: { name: 'THE STILL SEA', sub: 'The shadow the war left in Sirius', offer: 'I am the stillness the drain left in this sea. Take me, and nothing will ever move you again.' },
    light: { name: 'THE TIDE’S LIGHT', sub: 'The light of the Sirian sea, moving again, come to stop you' },
  },
};
// the gift of a star, by the road chosen. Each star gives its own kind (Earth power, Mars health…), so
// the stars never all pile onto one stat: the light's gift is smaller and pure, the shadow's bigger
// with a cost. dmg, hp, speed: parts of the hero's power, health and running speed
export const STAR_GIFTS = {
  earth: { light: { dmg: 0.05 }, shadow: { dmg: 0.08, hp: -0.05 } },
  mars: { light: { hp: 0.08 }, shadow: { hp: 0.14, dmg: -0.03 } },
  moon: { light: { speed: 0.05 }, shadow: { speed: 0.08, hp: -0.04 } },
  venus: { light: { magnet: 0.2 }, shadow: { magnet: 0.32, speed: -0.03 } },
  maldek: { light: { step: 0.12 }, shadow: { step: 0.2, hp: -0.04 } },
  // (Orion's: the chance of a critical hit, added on to every hero's 8%)
  orion: { light: { crit: 0.04 }, shadow: { crit: 0.07, hp: -0.04 } },
  // (Saturn's: experience, so a hero levels up sooner in every battle)
  saturn: { light: { xp: 0.06 }, shadow: { xp: 0.1, hp: -0.04 } },
  // (Nibiru's, the last: a little of everything; or more power and speed, for health)
  nibiru: { light: { dmg: 0.03, hp: 0.03, speed: 0.03 }, shadow: { dmg: 0.06, speed: 0.05, hp: -0.06 } },
  // (the Pleiades': the light's reach and a quicker step; or a sharper strike, for health)
  pleiades: { light: { magnet: 0.1, step: 0.06 }, shadow: { crit: 0.05, dmg: 0.04, hp: -0.05 } },
  // (Sirius's: the tide's flow, speed and a quicker step; or more speed and reach, for health)
  // (Lyra's: the harp's song, reach and a quicker step; or more speed and reach, for power)
  lyra: { light: { magnet: 0.12, step: 0.06 }, shadow: { speed: 0.05, magnet: 0.2, dmg: -0.04 } },
  // (Arcturus's: the first healing, health and reach; or the fever's bite, power and edge, for health)
  arcturus: { light: { hp: 0.05, magnet: 0.08 }, shadow: { dmg: 0.06, crit: 0.02, hp: -0.06 } },
  // (Antares's: the first fire, health and power; or the burning, more power and edge, for health)
  antares: { light: { hp: 0.04, dmg: 0.03 }, shadow: { dmg: 0.07, crit: 0.02, hp: -0.07 } },
  // (Draco's: the old warmth, power and health; or more power and a sharper edge, for health)
  draco: { light: { dmg: 0.03, hp: 0.04 }, shadow: { dmg: 0.06, crit: 0.02, hp: -0.06 } },
  sirius: { light: { speed: 0.03, step: 0.06 }, shadow: { speed: 0.06, magnet: 0.15, hp: -0.05 } },
};
const GIFT_WORDS = { dmg: 'power', hp: 'health', speed: 'speed', magnet: 'magnet range', step: 'faster Light Step', crit: 'critical hit chance', xp: 'experience' };
export function starGift(world, road) {
  const G = (STAR_GIFTS[world] || STAR_GIFTS.earth)[road === 'shadow' ? 'shadow' : 'light'];
  const parts = Object.entries(G).map(([k, v]) => `${v > 0 ? '+' : '−'}${Math.round(Math.abs(v) * 100)}% ${GIFT_WORDS[k]}`);
  return { ...G, text: parts.join(', ') + ' in every battle', short: parts.join(' · ').toUpperCase() };
}
// a star's trial opens once every stage of its world is won, and the trial before it (a branch
// preview opens them all, to be tried)
export function worldStagesWon(id, stars) {
  const w = WORLDS.find((x) => x.id === id);
  return !!w && (w.missions || []).length > 0 && w.missions.every((m) => (stars[m] || 0) > 0);
}
export function starOpen(M, stars) {
  if (PREVIEW) return true;
  return worldStagesWon(M.inStar, stars) && (!M.requires || (stars[M.requires] || 0) > 0);
}
export function openWorlds(stars) {
  for (const w of WORLDS) {
    if (!w.opensAfter) continue;
    w.open = (stars[w.opensAfter] || 0) > 0 || (PREVIEW && w.id === NEWEST);
    w.next = !w.open;
  }
}

// The Galactic Council meets in the rings of Saturn. Friendly powers sit on the left benches
// (the Free Alliance), hostile ones on the right (the Dark Coalition), the rest in the centre.
// Seats are each power's weight in the chamber. All in-fiction.
export const COUNCIL = {
  left: { name: 'The Free Alliance', color: '#7fe0a0' },
  centre: { name: 'Undecided', color: '#c9d4ea' },
  right: { name: 'The Dark Coalition', color: '#ff7a6a' },
  seats: {
    pleiadians: 5, sentinels: 5, lyrans: 3, telepaths: 3,
    council: 4, mantids: 4, sirians: 4, remnant: 2, inner: 3, crystalfolk: 2, giants: 3, keepers: 2,
    draco: 9, greys: 5, orion: 6, raptors: 3, wanderers: 7,
  },
  earthSeats: 4,
  starsPerSway: 3, // every 3 stars you earn sways one undecided seat toward the Alliance
};

export const ARK = {
  hp: { name: 'Life Core', desc: '+10 max health', costs: [40, 80, 140, 220, 320] },
  power: { name: 'Sun Lens', desc: '+6% damage', costs: [50, 100, 170, 260, 380] },
  magnet: { name: 'Light Well', desc: '+12% pickup range', costs: [30, 70, 120, 190, 280] },
  reroll: { name: 'Reroll Charm', desc: '+1 reroll every run', costs: [60, 140, 260] },
  luck: { name: 'Lucky Star', desc: 'Rare cards and chests more often', costs: [70, 160, 300] },
};

// ---------------------------------------------------------------------------
// The Daily Challenge: everyone plays the same rules today. Score = foes defeated
// + 3 per second survived + 250 per guardian (the stats worker works it out the same way).
// ---------------------------------------------------------------------------
export const DAILY_MODS = {
  glass: { name: 'Glass Cannon', icon: '✹', desc: 'You hit 40% harder, and so do they' },
  horde: { name: 'The Horde', icon: '⁂', desc: '35% more foes, each a quarter weaker' },
  gold: { name: 'Golden Hour', icon: '✦', desc: 'A golden elite every 15 seconds' },
  tailwind: { name: 'Tailwind', icon: '»', desc: 'You run 20% faster' },
  giants: { name: 'Giants', icon: '▲', desc: 'Foes are 60% tougher and give double light' },
  surge: { name: 'Power Surge', icon: 'ϟ', desc: 'Power-ups drop twice as often' },
  armory: { name: 'Armory', icon: '⚔', desc: 'Start with a second weapon' },
};
export const dailyScore = (kills, time, bosses) => Math.floor(kills) + Math.floor(time) * 3 + bosses * 250;
// the day the Daily Challenge runs on: UTC, the same moment for everyone
export const utcDay = (t = Date.now()) => new Date(t).toISOString().slice(0, 10);

// Events: a few days with their own stage, and a reward won only in those days (UTC days, both counted). The stage
// stays after; the reward goes (its costume and goal are then shown only to those who have them: eventShown). A run
// begun in the days counts, however late it ends (main.js startMission marks it). A test copy (localhost, the LAN,
// a branch preview) can pretend another time with ?evday=2026-12-20 or ?evday=2026-12-23T23:59Z (kept for the
// tab); play.* and domeworlds.pages.dev never can.
export const EVENTS = {
  solstice: {
    id: 'solstice', name: 'The Solstice', from: '2026-12-19', to: '2026-12-23', fromText: 'Sat 19 Dec', toText: 'Wed 23 Dec',
    mission: 'NIGHT', claim: 'event:SOL26', costume: 'aurel_midwinter', goal: 'solstice26',
  },
};
let evShift = null;
function evOffset() {
  if (evShift !== null) return evShift;
  evShift = 0;
  try {
    const h = location.hostname;
    if (h === 'localhost' || h === '127.0.0.1' || /^192\.168\./.test(h) || /^[a-z0-9-]+\.domeworlds\.pages\.dev$/.test(h)) {
      const q = new URLSearchParams(location.search).get('evday');
      if (q) sessionStorage.setItem('dw.evday', q);
      const d = q || sessionStorage.getItem('dw.evday') || '';
      const t = /^\d{4}-\d\d-\d\d$/.test(d) ? Date.parse(d + 'T12:00:00Z') : /^\d{4}-\d\d-\d\dT\d\d:\d\d(:\d\d)?Z?$/.test(d) ? Date.parse(d.endsWith('Z') ? d : d + 'Z') : NaN;
      if (t) evShift = t - Date.now();
    }
  } catch (e) {}
  return evShift;
}
if (typeof location !== 'undefined') evOffset(); // (read before main.js tidies the address)
export const evNow = () => Date.now() + evOffset();
// A local test copy (this computer or the LAN, never a pages.dev build: those reach the live rooms) can start every
// battle with a weapon it is trying: ?try=harp (kept for the tab)
let tryW;
export function tryWeapon() {
  if (tryW !== undefined) return tryW;
  tryW = null;
  try {
    const h = location.hostname;
    if (h === 'localhost' || h === '127.0.0.1' || /^192\.168\./.test(h)) {
      const q = new URLSearchParams(location.search).get('try');
      if (q) sessionStorage.setItem('dw.try', q);
      const w = q || sessionStorage.getItem('dw.try') || '';
      if (WEAPONS[w]) tryW = w;
    }
  } catch (e) {}
  return tryW;
}
if (typeof location !== 'undefined') tryWeapon(); // (read before main.js tidies the address)
// where an event stands: soon, on or over, and the time until it opens or ends (left)
export function eventState(E, t = evNow()) {
  const start = Date.parse(E.from + 'T00:00:00Z'), end = Date.parse(E.to + 'T00:00:00Z') + 86400000;
  return { soon: t < start, on: t >= start && t < end, over: t >= end, left: t < start ? start - t : t < end ? end - t : 0 };
}
export const eventOf = (mid) => Object.values(EVENTS).find((E) => E.mission === mid) || null;
// an event's costume or goal: shown while the event is to come or on, and after it only to those who have it
export const eventShown = (x, have) => !x.event || have || !eventState(EVENTS[x.event]).over;
// a time left, short: '4d 3h', '5h 12m', '12m'
export function leftText(ms) {
  const m = Math.max(1, Math.ceil(ms / 60000)), d = Math.floor(m / 1440), h = Math.floor((m % 1440) / 60);
  return d ? `${d}d ${h}h` : h ? `${h}h ${m % 60}m` : `${m}m`;
}

// a small seeded random number generator (the same numbers for the same date)
export function seeded(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return () => {
    h = (h + 0x6d2b79f5) | 0;
    let t = h;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const DAILY_PLACES = [
  { theme: 'giza', foes: 'earth', label: 'Giza' },
  { theme: 'ice', foes: 'earth', label: 'Antarctica' },
  { theme: 'atlantis', foes: 'earth', label: 'Atlantis' },
  { theme: 'cydonia', foes: 'mars', label: 'Cydonia, Mars' },
];
const DAILY_WAVES = {
  earth: [
    { t: 0, rate: 1.3, mix: { scaleling: 0.8, swarmer: 0.2 } },
    { t: 30, rate: 1.9, mix: { scaleling: 0.55, swarmer: 0.15, drone: 0.15, spitter: 0.15 } },
    { t: 75, rate: 2.4, mix: { scaleling: 0.4, swarmer: 0.12, spitter: 0.12, splitter: 0.12, brute: 0.1, exploder: 0.14 } },
    { t: 140, rate: 2.8, mix: { scaleling: 0.32, swarmer: 0.12, spitter: 0.1, splitter: 0.1, guard: 0.1, brute: 0.1, flamer: 0.08, exploder: 0.08 } },
  ],
  mars: [
    { t: 0, rate: 1.2, mix: { mantling: 0.85, swarmer: 0.15 } },
    { t: 30, rate: 1.8, mix: { mantling: 0.6, stalker: 0.15, swarmer: 0.1, spitter: 0.15 } },
    { t: 75, rate: 2.3, mix: { mantling: 0.45, stalker: 0.18, hivewing: 0.12, spitter: 0.12, exploder: 0.13 } },
    { t: 140, rate: 2.7, mix: { mantling: 0.38, stalker: 0.18, hivewing: 0.14, burrower: 0.1, spitter: 0.1, exploder: 0.1 } },
  ],
};
const DAILY_GUARDIANS = { earth: ['warlord', 'abductor', 'mothership'], mars: ['praetor', 'seer', 'queen'] };
const DAILY_ARMS = ['halo', 'pulse', 'arc', 'spire', 'spear', 'frost'];

// today's Daily Challenge, built from the date (a new object: MISSIONS.DAILY itself never changes)
export function dailyDef(day = utcDay()) {
  const rnd = seeded('domeworlds-daily:' + day);
  const pick = (a) => a[Math.floor(rnd() * a.length)];
  const place = pick(DAILY_PLACES);
  const keys = Object.keys(DAILY_MODS);
  const m1 = pick(keys);
  let m2 = pick(keys);
  while (m2 === m1) m2 = pick(keys);
  const bosses = [...DAILY_GUARDIANS[place.foes]];
  for (let i = bosses.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [bosses[i], bosses[j]] = [bosses[j], bosses[i]];
  }
  const mars = place.foes === 'mars';
  const events = [];
  for (let t = 20; t < 1800; t += 22 + Math.floor(rnd() * 14)) {
    const r = rnd();
    events.push(r < 0.3 ? { t, type: 'runner' } : r < 0.45 ? { t, type: 'gemrain' } : r < 0.6 ? { t, type: 'meteors' }
      : r < 0.8 ? { t, type: 'ring', enemy: mars ? 'mantling' : 'scaleling', count: Math.min(40, 18 + Math.floor(t / 15)) }
        : { t, type: 'pack', enemy: mars ? 'stalker' : 'brute', count: Math.min(10, 4 + Math.floor(t / 60)) });
  }
  const D = MISSIONS.DAILY;
  return {
    ...D, theme: place.theme, place: place.label, waves: DAILY_WAVES[place.foes], events,
    elites: mars ? ['mantling', 'stalker'] : ['scaleling', 'brute'],
    obj: { ...D.obj, bosses }, day, mods: [m1, m2], armory: pick(DAILY_ARMS),
    goal: `${place.label} · ${DAILY_MODS[m1].name} + ${DAILY_MODS[m2].name} · hold out as long as you can`,
  };
}

// Endless: curses chosen before the run; each makes it harder and adds to the crystals it pays
export const CURSES = {
  frail: { name: 'Frail', icon: '♥', desc: '30% less health', bonus: 0.3 },
  swarm: { name: 'The Swarm', icon: '⁂', desc: '50% more foes', bonus: 0.3 },
  haste: { name: 'Quickened', icon: '»', desc: 'Foes move 25% faster', bonus: 0.25 },
  glass: { name: 'Glass', icon: '✧', desc: 'You take 40% more damage', bonus: 0.35 },
  giants: { name: 'Giants', icon: '▲', desc: 'Foes are 60% tougher', bonus: 0.3 },
  gilded: { name: 'Gilded Hunt', icon: '✦', desc: 'A golden elite every 15 seconds', bonus: 0.2 },
};
export const curseBonus = (list) => (list || []).reduce((a, k) => a + ((CURSES[k] && CURSES[k].bonus) || 0), 0);

// an Endless run: Earth's foes on a stage picked at random, its events shuffled, with the curses
export function endlessDef(curses = []) {
  const rnd = seeded('endless:' + Math.random());
  const place = DAILY_PLACES[Math.floor(rnd() * 3)]; // Earth's three stages
  const events = [];
  for (let t = 22; t < 3600; t += 24 + Math.floor(rnd() * 16)) {
    const r = rnd();
    events.push(r < 0.3 ? { t, type: 'runner' } : r < 0.45 ? { t, type: 'gemrain' } : r < 0.6 ? { t, type: 'meteors' }
      : r < 0.8 ? { t, type: 'ring', enemy: 'scaleling', count: Math.min(40, 18 + Math.floor(t / 15)) }
        : { t, type: 'pack', enemy: 'brute', count: Math.min(10, 4 + Math.floor(t / 60)) });
  }
  const E = MISSIONS.ENDLESS, list = curses.filter((k) => CURSES[k]);
  return {
    ...E, theme: place.theme, place: place.label, waves: DAILY_WAVES.earth, events, elites: ['scaleling', 'brute'],
    curses: list, goal: list.length ? place.label + ' · ' + list.map((k) => CURSES[k].name).join(' + ') : place.label + ' · no curses',
  };
}

// difficulty modes: Hard unlocks after clearing a mission, Nightmare after clearing it on Hard
// ---------------------------------------------------------------------------
// Situational power-ups: short, instant boosts. The game drops the one the moment calls for
// (surrounded: Shockwave, hurt: Shield or Mending, boss: Overdrive...). Walk to it to take it.
export const POWERUPS = {
  haste: { name: 'Haste', icon: '»', color: '#7fe8ff', dur: 6, desc: 'Run 60% faster' },
  overdrive: { name: 'Overdrive', icon: 'ϟ', color: '#ffd27a', dur: 6, desc: 'Weapons fire twice as fast' },
  shield: { name: 'Light Shield', icon: '◈', color: '#9fd8ff', dur: 4, desc: 'Nothing can hurt you' },
  frenzy: { name: 'Frenzy', icon: '✸', color: '#ff7a5a', dur: 6, desc: '+80% damage' },
  stasis: { name: 'Stasis', icon: '❄', color: '#bfefff', dur: 5, desc: 'Every foe slows to a crawl' },
  shockwave: { name: 'Shockwave', icon: '◎', color: '#ffffff', dur: 0, desc: 'Blasts every foe near you away' },
  mend: { name: 'Mending Light', icon: '✚', color: '#ff8fb0', dur: 0, desc: 'Heals 40% and repairs the beacon' },
  vacuum: { name: 'Vacuum', icon: '⊛', color: '#a8ffef', dur: 0, desc: 'Every light on the field flies to you' },
};

// Arms: a run of kills drops one, out in the open. Grab it and it floats at your shoulder for a
// while, striking on its own over and above your weapons. Two kinds, by the player's Fire style
// (Settings: Astral light or Alien tech; old saves had 'both', which still works here):
//   alien: an Arms Cache, a dark crate; the gun of a fallen invader (the first three)
//   astral: a star shard, a crystal of light; a gift of the stars (the last three)
// The three of each kind strike the same ways: a stream, a line, seekers that burst.
export const ARMS = {
  plasma: { kind: 'alien', name: 'Plasma Rifle', icon: '◍', color: '#7dffb0', dur: 8, desc: 'A stream of plasma at the nearest foes' },
  rail: { kind: 'alien', name: 'Rail Lance', icon: '⟿', color: '#9fd0ff', dur: 8, desc: 'A beam through every foe in a line' },
  swarm: { kind: 'alien', name: 'Swarm Launcher', icon: '⁂', color: '#ffb070', dur: 8, desc: 'Salvos of homing rockets that burst' },
  needles: { kind: 'astral', name: 'Star Needles', icon: '✷', color: '#7fe9ff', dur: 8, desc: 'A stream of fine starlight needles at the nearest foes' },
  sunthread: { kind: 'astral', name: 'Sunthread', icon: '╱', color: '#ffd36b', dur: 8, desc: 'A thread of sunlight through every foe in a line' },
  comets: { kind: 'astral', name: 'Comet Choir', icon: '☄', color: '#c9a0ff', dur: 8, desc: 'Little comets that seek out foes and burst into stardust' },
};
// which arms turn up, by the Settings choice
// (every Fire style of light drops star shards; Alien tech its guns; an old 'both' save, either)
export const armsPool = (style) => Object.keys(ARMS).filter((id) => style === 'both' ? true : style === 'alien' ? ARMS[id].kind === 'alien' : ARMS[id].kind === 'astral');

// Elite traits: from stage 2 on, golden elites carry traits that call for a plan, not just damage.
export const AFFIXES = {
  swift: { name: 'Swift', tip: 'Faster than you: lead it into your spires' },
  shielded: { name: 'Shielded', tip: 'Its shell soaks hits until it cracks' },
  regen: { name: 'Regenerating', tip: 'Heals unless you keep hitting it' },
  burning: { name: 'Burning', tip: 'Leaves fire where it walks' },
  splitting: { name: 'Splitting', tip: 'Bursts into a swarm when it dies' },
};

// Stage tiers: every stage is a step harder, every new world a bigger step. Missions on later
// worlds set tier = 3 x world + stage (Mars stage 1 = tier 4, and so on).
export function tierScale(tier = 1) {
  const k = Math.max(0, tier - 1);
  return {
    hp: 1 + k * 0.1 + Math.max(0, tier - 3) * 0.15, // world 2 and later ramp faster
    dmg: 1 + k * 0.07,
    spawn: 1 + k * 0.05,
    affixes: tier <= 1 ? 0 : tier <= 3 ? tier - 1 : Math.min(3, 1 + Math.floor(tier / 3)),
  };
}

export const DIFFS = [
  { id: 'normal', name: 'Normal', hp: 1, dmg: 1, spawn: 1, cry: 1, elite: 38, color: '#6fe7ff' },
  { id: 'hard', name: 'Hard', hp: 1.75, dmg: 1.35, spawn: 1.35, cry: 2, elite: 30, color: '#ffb86b' },
  { id: 'nightmare', name: 'Nightmare', hp: 2.8, dmg: 1.7, spawn: 1.7, cry: 3, elite: 24, color: '#ff5470' },
];

export const xpNeed = (lvl) => Math.floor(4 + lvl * 3 + lvl * lvl * 0.55 + Math.max(0, lvl - 4) ** 2 * 0.8);
