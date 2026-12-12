// Progress is kept in localStorage. Inside some iframes storage is blocked,
// so every access is guarded and the game keeps working from memory.
import { MISSIONS, HEROES, ARK, ASTRAL, GOALS, WEAPONS, COSTUMES, ENEMIES, BOSSES, QUESTS, ASC_MAX, STAR, ENDINGS, SHIP } from './data.js';
import { LIFE } from './goals.js';

const KEY = 'domeworlds.save.v1';
const BACKUP = KEY + '.backup';

const fresh = () => ({
  v: 1, crystals: 0, stars: {}, diffs: {}, heroes: ['lyra'], hero: 'lyra',
  ark: { hp: 0, power: 0, magnet: 0, reroll: 0, luck: 0 }, seenIntro: false, lastSeen: 0,
  muted: false, quality: 'auto', runs: 0, best: {}, autoPick: false, hints: 0, view: 'close', noShake: false, noNums: false, glow: 'soft', autoUlt: false, mouseFollow: false, announcer: true, pace: 1.25, armsStyle: 'star', defaults2: true, ctlSeen: 0, tipsDone: {}, showFps: false,
  musicStyle: 'calm', musicVol: 0.6, sfxVol: 0.8, voiceVol: 0.45,
  homecoming: false, // the journey home to the Source is complete
  wayOpen: false, // the way home to the Source has opened once (it stays open as chapters are added)
  prologue: false, // the story's beginning has been seen (the first time the worlds are shown)
  mastery: {}, // each hero's experience from their own runs (power.js: their mastery level)
  rose: 3, // the highest layer of the great map the player has risen into (3D, 4D, 5D: data.js DENSITY)
  charted: [], landed: [], signals: [],
  // the world maps: land explored (a 32×32 grid of bits per world, as hex), hidden sites found ('world:site'), sanctums solved
  explored: {}, found: [], solved: [], // other domes: routes, landings, and the signals found ('dome:world'): routes past the Gate Warden, and domes you have landed in
  blue: 0, astral: { keys: 0, armor: 0, head: 0, seen: 0 }, // blue rubies (from the Astral Vault) and what they bought at the Ark
  rubies: 0, costumes: [], costume: {}, rubyClaims: [], vaultDay: '', rubyDay: '', // rubyDay: the day the day's-first-win rubies were last paid
  trials: {}, // a locked hero's free trial run: the day each hero was last tried (one a day)
  newsSeen: 0, // the last What's new shown (NEWS n)
  asc: {}, // Ascension: the highest level won on each stage
  align: {}, // Inside the Star: the road chosen in each star's last trial ({ a: 'light' or 'shadow', at })
  endings: {}, // the Heart of Sol: the endings seen ({ light | shadow | balance: when first seen })
  shipLook: {}, shipOwned: [], // the light-ship's look ({ paint, wing, trail }), and the looks bought ('paint:dawn')
  flight: { best: 0, runs: 0, done: false }, // the Asteroid Run: the best time (s), runs flown, finished once
  fallen: {}, // stages lost in a row ({ id: 1 to 3 }): the next try is stronger; a win clears it
  // daily quests: the day they were given, the three (id, progress, done; a hero or world when the
  // quest names one), the all-three bonus paid, the day of the last swap, the day they were seen
  quests: { day: '', list: [], all: false, swap: '', seen: '' },
  // the daily gifts: the day the last was claimed (UTC) and the next day of the seven (0 to 6)
  login: { day: '', n: 0 },
  // first-time guides already shown (arena, lab)
  tips: {},
  // the Arena's rank: rank points, the highest rank paid (0 Bronze to 3 Crystal), Crystal stars paid,
  // races run and won (data.js ARENA_RANKS)
  arena: { pts: 0, top: 0, stars: 0, races: 0, wins: 0 },
  // the Weapon Lab's trials passed (weapon ids; data.js LAB_TRIALS)
  labWins: [],
  // the rank look worn ('' none, 'gold', 'crystal': data.js RANK_LOOKS)
  rankLook: '',
  // the games' link (link.js): the Watch's marks taken ('Y', 'P', 'S': data.js WATCH), and whether the
  // invitation to link has been answered
  marks: [],
  linkAsked: false,
  // the Arena's weekly cup: this week's first places and the cup they have won (paid), and the shelf of
  // past weeks' cups ({ week, tier 1 to 3, mod }; data.js ARENA_CUPS)
  cup: { week: '', wins: 0, tier: 0 },
  cups: [],
  // the Daily Challenge: the name on its board, today's best, and the run of days in a row (UTC days)
  nick: '', dailyBest: { day: '', score: 0 }, dailyStreak: 0, dailyLast: '',
  // the collection: weapons taken (w), evolutions (x), foes defeated (e), bosses beaten (b)
  seen: { w: [], x: [], e: [], b: [] },
  life: {}, goals: [], weaponsOpen: [], goalsInit: 0, // lifetime tallies, goals met, weapons opened by goals // the rare currency, what it bought, which firsts paid out
  codeAt: 0, nudgeAt: 0, // this device: last backup code copied, last "keep it safe" reminder
  updated: 0,
});

let mem = null;

export function load() {
  try {
    const s = localStorage.getItem(KEY);
    if (s) {
      mem = sanitize(JSON.parse(s));
      return mem;
    }
  } catch (e) { /* storage blocked or corrupt */ }
  mem = mem || fresh();
  return mem;
}

export function save() {
  if (!mem) return;
  mem.updated = Date.now();
  try {
    localStorage.setItem(KEY, JSON.stringify(mem));
  } catch (e) { /* storage blocked */ }
  for (const fn of listeners) fn(mem);
}

// other parts (the account sync) can listen for saves
const listeners = [];
export function onSave(fn) {
  listeners.push(fn);
}

export function reset() {
  mem = fresh();
  save();
  return mem;
}

// ---------------------------------------------------------------------------
// A save from outside (a pasted code, the account copy) is never trusted:
// it is rebuilt field by field from a fresh save, with types checked and numbers clamped.
// ---------------------------------------------------------------------------
const int = (v, lo, hi) => (Number.isFinite(+v) ? Math.max(lo, Math.min(hi, Math.floor(+v))) : lo);
// a name for the Daily board: letters, numbers, spaces and . _ - only, up to 16
export const cleanNick = (v) => String(v || '').replace(/<[^>]*>/g, '').normalize('NFKC').replace(/[^\p{L}\p{N} ._-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 16);
const QUALITIES = ['auto', 'high', 'medium', 'low'];
const VIEWS = ['normal', 'wide', 'close'];

export function sanitize(d) {
  const f = fresh();
  if (!d || typeof d !== 'object' || Array.isArray(d)) return f;
  f.crystals = int(d.crystals, 0, 1e7);
  f.runs = int(d.runs, 0, 1e7);
  for (const id of Object.keys(MISSIONS)) {
    if (d.stars && d.stars[id] != null) f.stars[id] = int(d.stars[id], 0, 3);
    // (1 cleared on Normal, 2 on Hard, 3 on Nightmare: a Nightmare clear must survive a reload)
    if (d.diffs && d.diffs[id] != null) f.diffs[id] = int(d.diffs[id], 0, 3);
  }
  const hs = Array.isArray(d.heroes) ? d.heroes.filter((h) => typeof h === 'string' && HEROES[h]) : [];
  f.heroes = [...new Set(['lyra', ...hs])];
  f.hero = f.heroes.includes(d.hero) ? d.hero : 'lyra';
  for (const k of Object.keys(ARK)) f.ark[k] = int(d.ark && d.ark[k], 0, ARK[k].costs.length);
  f.seenIntro = !!d.seenIntro;
  f.muted = !!d.muted;
  f.autoPick = !!d.autoPick;
  f.noShake = !!d.noShake;
  f.noNums = !!d.noNums; // damage numbers hidden (the words for feats and the health you lose stay)
  // (a new player starts on the camera Close, Glow Soft, Game pace Quick and Fire style Starlight; a
  // player's own choice is kept)
  f.glow = ['full', 'balanced', 'soft'].includes(d.glow) ? d.glow : 'soft';
  f.autoUlt = !!d.autoUlt;
  f.mouseFollow = !!d.mouseFollow;
  f.armsStyle = ['astral', 'prism', 'ribbon', 'darts', 'star', 'alien'].includes(d.armsStyle) ? d.armsStyle : 'star'; // the Fire style: how the hero's fire looks and sounds, and which arms drop (firefx.js)
  f.announcer = d.announcer !== false;
  const pace = d.pace !== undefined ? +d.pace : +d.heroSpeed;
  // (Quick and Swift were ×1.15 and ×1.3, too close to Normal to feel; a choice made then keeps its name)
  f.pace = { 1: 1, 1.15: 1.25, 1.25: 1.25, 1.3: 1.5, 1.5: 1.5 }[pace] || 1.25;
  f.showFps = !!d.showFps;
  f.ctlSeen = int(d.ctlSeen, 0, 99);
  f.tipsDone = {};
  for (const k of ['dash', 'jump', 'step', 'gather', 'ult']) if (d.tipsDone && d.tipsDone[k]) f.tipsDone[k] = 1;
  f.quality = QUALITIES.includes(d.quality) ? d.quality : 'auto';
  f.view = VIEWS.includes(d.view) ? d.view : 'close';
  // Once (2026-12-05), every player already playing moves to the new defaults too: Camera Close, Glow
  // Soft, Game pace Quick, Fire style Starlight. The mark keeps it to once: a setting changed after
  // that is the player's own and stays.
  if (!d.defaults2) {
    f.view = 'close';
    f.glow = 'soft';
    f.pace = 1.25;
    f.armsStyle = 'star';
  }
  f.defaults2 = true;
  f.hints = int(d.hints, 0, 99);
  f.musicStyle = ['calm', 'space', 'heroic', 'lofi', 'off'].includes(d.musicStyle) ? d.musicStyle : 'calm';
  const vol = (v, dflt) => (Number.isFinite(+v) ? Math.max(0, Math.min(1, +v)) : dflt);
  f.musicVol = vol(d.musicVol, 0.6);
  f.sfxVol = vol(d.sfxVol, 0.8);
  f.voiceVol = vol(d.voiceVol, 0.45);
  const domes = (a) => (Array.isArray(a) ? [...new Set(a.map(Number).filter((x) => Number.isInteger(x) && x >= 0 && x <= 4))] : []);
  f.charted = domes(d.charted);
  f.homecoming = !!d.homecoming;
  f.wayOpen = !!d.wayOpen;
  f.prologue = !!d.prologue;
  f.rose = Math.min(5, Math.max(3, Math.floor(+d.rose) || 3));
  f.signals = Array.isArray(d.signals) ? [...new Set(d.signals.filter((x) => typeof x === 'string' && /^[0-4]:[0-4]$/.test(x)))] : [];
  f.landed = domes(d.landed);
  f.explored = {};
  if (d.explored && typeof d.explored === 'object' && !Array.isArray(d.explored)) {
    for (const [k, v] of Object.entries(d.explored)) if (/^[a-z]{2,12}$/.test(k) && typeof v === 'string' && /^[0-9a-f]{256}$/.test(v)) f.explored[k] = v;
  }
  const sites = (a) => (Array.isArray(a) ? [...new Set(a.filter((x) => typeof x === 'string' && /^[a-z]{2,12}:[A-Za-z0-9]{1,16}$/.test(x)))] : []);
  f.found = sites(d.found);
  f.solved = sites(d.solved);
  f.lastSeen = int(d.lastSeen, 0, Date.now());
  f.codeAt = int(d.codeAt, 0, Date.now());
  f.newsSeen = int(d.newsSeen, 0, 1e6);
  // mastery: each known hero's experience
  f.mastery = {};
  if (d.mastery && typeof d.mastery === 'object' && !Array.isArray(d.mastery)) {
    for (const [k, v] of Object.entries(d.mastery)) if (HEROES[k]) f.mastery[k] = int(v, 0, 1e7);
  }
  // Ascension: a level 1 to 10 for each stage the game knows
  f.asc = {};
  if (d.asc && typeof d.asc === 'object' && !Array.isArray(d.asc)) {
    for (const [k, v] of Object.entries(d.asc)) if (MISSIONS[k] && !MISSIONS[k].mode) f.asc[k] = int(v, 0, ASC_MAX);
  }
  // Inside the Star: the road chosen in each star's last trial (light or shadow), and when
  // stages lost in a row: 1 to 3, known stages only
  f.fallen = {};
  if (d.fallen && typeof d.fallen === 'object' && !Array.isArray(d.fallen)) {
    for (const [id, n] of Object.entries(d.fallen)) if (MISSIONS[id]) f.fallen[id] = int(n, 1, 3);
  }
  f.align = {};
  if (d.align && typeof d.align === 'object' && !Array.isArray(d.align)) {
    for (const [w, v] of Object.entries(d.align)) {
      if (STAR[w] && v && (v.a === 'light' || v.a === 'shadow')) f.align[w] = { a: v.a, at: int(v.at, 0, 1e15) };
    }
  }
  f.shipLook = {};
  if (d.shipLook && typeof d.shipLook === 'object') for (const k of ['paint', 'wing', 'trail']) if (SHIP[k][d.shipLook[k]]) f.shipLook[k] = d.shipLook[k];
  f.shipOwned = Array.isArray(d.shipOwned) ? [...new Set(d.shipOwned.filter((x) => typeof x === 'string' && SHIP[x.split(':')[0]] && SHIP[x.split(':')[0]][x.split(':')[1]]))] : [];
  const fl = d.flight && typeof d.flight === 'object' ? d.flight : {};
  f.flight = { best: Math.max(0, Math.min(999, +fl.best || 0)), runs: int(fl.runs, 0, 1e6), done: !!fl.done };
  f.endings = {};
  if (d.endings && typeof d.endings === 'object' && !Array.isArray(d.endings)) {
    for (const [k, at] of Object.entries(d.endings)) if (ENDINGS[k]) f.endings[k] = int(at, 1, 1e15);
  }
  // daily quests: only quests the game knows, each once, progress kept in range
  const dq = d.quests && typeof d.quests === 'object' ? d.quests : {};
  const dayOf = (v) => (typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : '');
  f.quests = { day: dayOf(dq.day), all: !!dq.all, swap: dayOf(dq.swap), seen: dayOf(dq.seen), list: [] };
  if (Array.isArray(dq.list)) {
    for (const q of dq.list.slice(0, 3)) {
      const D = q && QUESTS.find((x) => x.id === q.id);
      if (!D || f.quests.list.some((x) => x.id === D.id)) continue;
      const o = { id: D.id, p: int(q.p, 0, D.n), done: !!q.done };
      if (D.k === 'heroWin') {
        if (!HEROES[q.hero]) continue;
        o.hero = q.hero;
      }
      if (D.k === 'worldWin') {
        if (typeof q.world !== 'string' || !/^[a-z]{2,12}$/.test(q.world)) continue;
        o.world = q.world;
      }
      f.quests.list.push(o);
    }
  }
  f.rubies = int(d.rubies, 0, 1e7);
  f.life = {};
  for (const k of LIFE) f.life[k] = int(d.life && d.life[k], 0, 1e12);
  f.goals = Array.isArray(d.goals) ? [...new Set(d.goals.filter((g) => typeof g === 'string' && GOALS.some((x) => x.id === g)))] : [];
  f.weaponsOpen = Array.isArray(d.weaponsOpen) ? [...new Set(d.weaponsOpen.filter((w) => typeof w === 'string' && WEAPONS[w]))] : [];
  f.goalsInit = d.goalsInit ? 1 : 0;
  const ids = (a, re) => (Array.isArray(a) ? [...new Set(a.filter((x) => typeof x === 'string' && re.test(x)))] : []);
  f.costumes = ids(d.costumes, /^[a-z0-9_]{1,24}$/);
  // (every key main.js and worldmap.js claim: 'welcome', 'perfect:E1', 'asc:E1:3', 'ch:2026-12-12'; the older pattern
  // dropped the first and the last two on every load, so their rubies were paid again)
  f.rubyClaims = ids(d.rubyClaims, /^(welcome|[a-z]{1,8}:[A-Z0-9]{1,8}(:\d{1,2})?|ch:\d{4}-\d\d-\d\d)$/);
  f.costume = {};
  if (d.costume && typeof d.costume === 'object' && !Array.isArray(d.costume)) {
    for (const [h, c] of Object.entries(d.costume)) if (HEROES[h] && typeof c === 'string' && f.costumes.includes(c)) f.costume[h] = c;
  }
  // the daily gifts, and the first-time guides seen
  const lg = d.login && typeof d.login === 'object' ? d.login : {};
  f.login = { day: dayOf(lg.day), n: int(lg.n, 0, 6) };
  f.tips = {};
  if (d.tips && typeof d.tips === 'object') for (const k of ['arena', 'lab']) if (d.tips[k]) f.tips[k] = true;
  // the Arena's rank, and the Lab's trials passed
  const ar = d.arena && typeof d.arena === 'object' && !Array.isArray(d.arena) ? d.arena : {};
  f.arena = { pts: int(ar.pts, 0, 1e6), top: int(ar.top, 0, 3), stars: int(ar.stars, 0, 1e5), races: int(ar.races, 0, 1e7), wins: int(ar.wins, 0, 1e7) };
  f.rankLook = d.rankLook === 'gold' || d.rankLook === 'crystal' || d.rankLook === 'watch' ? d.rankLook : '';
  f.marks = Array.isArray(d.marks) ? [...new Set(d.marks.filter((c) => c === 'Y' || c === 'P' || c === 'S'))] : [];
  f.linkAsked = !!d.linkAsked;
  const wk = (v) => (typeof v === 'string' && /^\d{4}-W\d{2}$/.test(v) ? v : '');
  const cu = d.cup && typeof d.cup === 'object' && !Array.isArray(d.cup) ? d.cup : {};
  f.cup = { week: wk(cu.week), wins: int(cu.wins, 0, 1e4), tier: int(cu.tier, 0, 3) };
  f.cups = [];
  if (Array.isArray(d.cups)) for (const c of d.cups) if (c && wk(c.week) && !f.cups.some((x) => x.week === c.week)) f.cups.push({ week: c.week, tier: int(c.tier, 1, 3), mod: typeof c.mod === 'string' ? c.mod.slice(0, 12) : '' });
  f.cups = f.cups.slice(-24);
  f.labWins = Array.isArray(d.labWins) ? [...new Set(d.labWins.filter((w) => typeof w === 'string' && WEAPONS[w]))] : [];
  f.vaultDay = typeof d.vaultDay === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d.vaultDay) ? d.vaultDay : '';
  f.rubyDay = typeof d.rubyDay === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d.rubyDay) ? d.rubyDay : '';
  f.trials = {};
  if (d.trials && typeof d.trials === 'object' && !Array.isArray(d.trials)) {
    for (const [h, day] of Object.entries(d.trials)) if (HEROES[h] && typeof day === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(day)) f.trials[h] = day;
  }
  f.blue = int(d.blue, 0, 1e6);
  const da = d.astral && typeof d.astral === 'object' ? d.astral : {};
  f.astral = { keys: int(da.keys, 0, 2), armor: int(da.armor, 0, 2), head: int(da.head, 0, 1), seen: int(da.seen, 0, 1e7) };
  const isDay = (v) => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v);
  f.nick = cleanNick(d.nick);
  if (d.dailyBest && isDay(d.dailyBest.day)) f.dailyBest = { day: d.dailyBest.day, score: int(d.dailyBest.score, 0, 5e6) };
  f.dailyStreak = int(d.dailyStreak, 0, 1e5);
  f.dailyLast = isDay(d.dailyLast) ? d.dailyLast : '';
  const known = (a, table) => (Array.isArray(a) ? [...new Set(a.filter((x) => typeof x === 'string' && table[x]))] : []);
  const sn = d.seen && typeof d.seen === 'object' ? d.seen : {};
  f.seen = { w: known(sn.w, WEAPONS), x: known(sn.x, WEAPONS), e: known(sn.e, ENEMIES), b: known(sn.b, BOSSES) };
  f.nudgeAt = int(d.nudgeAt, 0, Date.now());
  f.updated = int(d.updated, 0, Date.now());
  f.best = { combo: int(d.best && d.best.combo, 0, 1e6), endless: int(d.best && d.best.endless, 0, 1e6) };
  return f;
}

// crystals and the Ark move together (crystals are spent on the Ark), so a merge takes
// both from the "richer" save; this way merging an old copy can never duplicate crystals
function wealth(s) {
  let w = s.crystals;
  for (const k of Object.keys(ARK)) for (let i = 0; i < (s.ark[k] || 0); i++) w += ARK[k].costs[i];
  return w;
}

// rubies spent: costumes bought, and heroes bought rather than earned by a clear
// blue rubies spent on the Ark's astral upgrades
function astralSpent(A) {
  let w = 0;
  for (const k in ASTRAL) for (let i = 0; i < ((A && A[k]) || 0); i++) w += ASTRAL[k].costs[i] || 0;
  return w;
}
function rubySpent(s) {
  let w = 0;
  for (const c of s.costumes) if (COSTUMES[c] && COSTUMES[c].price) w += COSTUMES[c].price;
  for (const h of s.heroes) {
    const H = HEROES[h];
    const earned = H && H.unlock && ((H.unlock.mission && (s.stars[H.unlock.mission] || 0) > 0) || (H.unlock.goal && s.goals.includes(H.unlock.goal)));
    if (H && H.price && !earned) w += H.price;
  }
  return w;
}

// merge two saves without losing anything either one has earned
export function merge(a, b) {
  a = sanitize(a);
  b = sanitize(b);
  const out = sanitize(a); // settings and the chosen hero stay as on this device
  for (const id of Object.keys(MISSIONS)) {
    const s = Math.max(a.stars[id] || 0, b.stars[id] || 0);
    if (s || a.stars[id] != null || b.stars[id] != null) out.stars[id] = s;
    const d = Math.max(a.diffs[id] || 0, b.diffs[id] || 0);
    if (d || a.diffs[id] != null || b.diffs[id] != null) out.diffs[id] = d;
  }
  out.heroes = [...new Set([...a.heroes, ...b.heroes])];
  out.charted = [...new Set([...a.charted, ...b.charted])];
  out.homecoming = a.homecoming || b.homecoming;
  out.wayOpen = a.wayOpen || b.wayOpen;
  out.prologue = a.prologue || b.prologue;
  out.rose = Math.max(a.rose || 3, b.rose || 3);
  out.signals = [...new Set([...a.signals, ...b.signals])];
  out.landed = [...new Set([...a.landed, ...b.landed])];
  out.found = [...new Set([...a.found, ...b.found])];
  out.solved = [...new Set([...a.solved, ...b.solved])];
  // explored land: either copy's explored cells count
  out.explored = { ...a.explored };
  for (const [k, v] of Object.entries(b.explored)) {
    const x = out.explored[k];
    out.explored[k] = x ? Array.from(v, (ch, i) => (parseInt(ch, 16) | parseInt(x[i], 16)).toString(16)).join('') : v;
  }
  const rich = wealth(b) > wealth(a) ? b : a;
  out.crystals = rich.crystals;
  out.ark = { ...rich.ark };
  out.runs = Math.max(a.runs, b.runs);
  out.costumes = [...new Set([...a.costumes, ...b.costumes])];
  // rubies: every purchase from both copies stays, and what is left is the richer copy's
  // lifetime rubies (in hand + spent) minus the price of everything owned now. (Keeping the larger
  // balance gave back rubies already spent, for example by loading an older save code.)
  out.rubies = Math.max(0, Math.max(a.rubies + rubySpent(a), b.rubies + rubySpent(b)) - rubySpent(out));
  out.life = {};
  for (const k of LIFE) out.life[k] = Math.max(a.life[k] || 0, b.life[k] || 0);
  out.goals = [...new Set([...a.goals, ...b.goals])];
  out.weaponsOpen = [...new Set([...a.weaponsOpen, ...b.weaponsOpen])];
  out.goalsInit = a.goalsInit || b.goalsInit;
  out.rubyClaims = [...new Set([...a.rubyClaims, ...b.rubyClaims])];
  out.vaultDay = a.vaultDay > b.vaultDay ? a.vaultDay : b.vaultDay;
  // the daily gifts: the copy that claimed last (on the same day, the one further on), so a gift is
  // never claimed twice from two devices; the guides seen on either
  const la = a.login || { day: '', n: 0 }, lb = b.login || { day: '', n: 0 };
  out.login = { ...(la.day !== lb.day ? (la.day > lb.day ? la : lb) : la.n >= lb.n ? la : lb) };
  out.tips = { ...(a.tips || {}), ...(b.tips || {}) };
  // the Arena's rank: the further on of each (points never fall, so a rank or star is never paid twice);
  // the trials passed on either
  const arA = a.arena || {}, arB = b.arena || {};
  out.arena = {};
  for (const k of ['pts', 'top', 'stars', 'races', 'wins']) out.arena[k] = Math.max(arA[k] || 0, arB[k] || 0);
  out.labWins = [...new Set([...(a.labWins || []), ...(b.labWins || [])])];
  out.marks = [...new Set([...(a.marks || []), ...(b.marks || [])])];
  out.linkAsked = !!(a.linkAsked || b.linkAsked);
  out.rankLook = a.rankLook || b.rankLook || '';
  // the weekly cup: the later week's; the same week, the further on (a cup is never paid twice)
  const ca = a.cup || {}, cb = b.cup || {};
  out.cup = ca.week !== cb.week ? { ...((ca.week || '') > (cb.week || '') ? ca : cb) } : { week: ca.week || '', wins: Math.max(ca.wins || 0, cb.wins || 0), tier: Math.max(ca.tier || 0, cb.tier || 0) };
  const shelf = new Map();
  for (const c of [...(a.cups || []), ...(b.cups || [])]) if (!shelf.has(c.week) || shelf.get(c.week).tier < c.tier) shelf.set(c.week, c);
  out.cups = [...shelf.values()].sort((x, y) => (x.week < y.week ? -1 : 1)).slice(-24);
  out.rubyDay = a.rubyDay > b.rubyDay ? a.rubyDay : b.rubyDay;
  out.trials = { ...a.trials };
  for (const [h, day] of Object.entries(b.trials || {})) if (!out.trials[h] || day > out.trials[h]) out.trials[h] = day;
  // blue rubies: like rubies, the larger earned total minus what this save has spent
  const blueSpent = (s) => astralSpent(s.astral);
  out.astral = { keys: Math.max(a.astral.keys, b.astral.keys), armor: Math.max(a.astral.armor, b.astral.armor), head: Math.max(a.astral.head, b.astral.head), seen: Math.max(a.astral.seen, b.astral.seen) };
  out.blue = Math.max(0, Math.max(a.blue + blueSpent(a), b.blue + blueSpent(b)) - blueSpent(out));
  out.nick = a.nick || b.nick;
  out.seen = {};
  for (const k of ['w', 'x', 'e', 'b']) out.seen[k] = [...new Set([...a.seen[k], ...b.seen[k]])];
  const ab = a.dailyBest, bb = b.dailyBest;
  out.dailyBest = ab.day === bb.day ? { day: ab.day, score: Math.max(ab.score, bb.score) } : { ...(ab.day > bb.day ? ab : bb) };
  // the streak belongs to the copy that played the Daily most recently
  out.dailyStreak = a.dailyLast === b.dailyLast ? Math.max(a.dailyStreak, b.dailyStreak) : a.dailyLast > b.dailyLast ? a.dailyStreak : b.dailyStreak;
  out.dailyLast = a.dailyLast > b.dailyLast ? a.dailyLast : b.dailyLast;
  out.best = { combo: Math.max(a.best.combo || 0, b.best.combo || 0), endless: Math.max(a.best.endless || 0, b.best.endless || 0) };
  out.seenIntro = a.seenIntro || b.seenIntro;
  out.hints = Math.max(a.hints, b.hints);
  out.lastSeen = Math.max(a.lastSeen, b.lastSeen);
  out.newsSeen = Math.max(a.newsSeen || 0, b.newsSeen || 0);
  out.asc = { ...a.asc };
  for (const [k, v] of Object.entries(b.asc || {})) out.asc[k] = Math.max(out.asc[k] || 0, v);
  // a hero's mastery: the most experience either device has
  out.mastery = { ...(a.mastery || {}) };
  for (const [k, v] of Object.entries(b.mastery || {})) out.mastery[k] = Math.max(out.mastery[k] || 0, v);
  // a star's road: the one chosen last, on whichever device
  out.align = { ...(a.align || {}) };
  for (const [w, v] of Object.entries(b.align || {})) if (!out.align[w] || v.at > out.align[w].at) out.align[w] = v;
  // the light-ship: every look bought on either device; the look chosen here
  out.shipOwned = [...new Set([...(a.shipOwned || []), ...(b.shipOwned || [])])];
  out.shipLook = { ...(b.shipLook || {}), ...(a.shipLook || {}) };
  // the Asteroid Run: the better best time, the runs added up as the larger count, finished on either
  const fa = a.flight || {}, fb = b.flight || {};
  out.flight = { best: fa.best && fb.best ? Math.min(fa.best, fb.best) : fa.best || fb.best || 0, runs: Math.max(fa.runs || 0, fb.runs || 0), done: !!(fa.done || fb.done) };
  // the endings seen: on either device, the first time each was seen
  out.endings = { ...(a.endings || {}) };
  for (const [k, at] of Object.entries(b.endings || {})) out.endings[k] = Math.min(out.endings[k] || at, at);
  // daily quests: the newer day's set; on the same day, the one further along
  const qp = (x) => (x.quests.list || []).reduce((s, q) => s + (q.done ? 1000 : 0) + q.p, 0);
  const qa = a.quests, qb = b.quests;
  out.quests = JSON.parse(JSON.stringify(qa.day !== qb.day ? (qa.day > qb.day ? qa : qb) : qp(a) >= qp(b) ? qa : qb));
  out.updated = Date.now();
  return out;
}

// replace the live save's contents in place (the app keeps a reference to it)
export function adopt(next) {
  if (!mem) mem = fresh();
  for (const k of Object.keys(mem)) delete mem[k];
  Object.assign(mem, sanitize(next));
  save();
  return mem;
}

export function backup() {
  try {
    if (mem) localStorage.setItem(BACKUP, JSON.stringify(mem));
  } catch (e) { /* storage blocked */ }
}

// ---------------------------------------------------------------------------
// Save codes: progress packed into a short text the player can copy to another device.
// Format: DW1.<base64url JSON>.<checksum>
// ---------------------------------------------------------------------------
const PROGRESS = ['seen', 'nick', 'dailyBest', 'dailyStreak', 'dailyLast', 'life', 'goals', 'weaponsOpen', 'goalsInit', 'rubies', 'costumes', 'costume', 'rubyClaims', 'vaultDay', 'rubyDay', 'trials', 'blue', 'astral', 'crystals', 'stars', 'diffs', 'heroes', 'hero', 'ark', 'runs', 'best', 'seenIntro', 'charted', 'landed', 'homecoming', 'wayOpen', 'prologue', 'rose', 'mastery', 'signals', 'explored', 'found', 'solved', 'asc', 'align', 'endings', 'shipLook', 'shipOwned', 'flight', 'login', 'tips', 'arena', 'labWins', 'rankLook', 'cup', 'cups', 'marks', 'linkAsked'];

function checksum(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(36).slice(0, 5);
}

const b64url = (s) => btoa(unescape(encodeURIComponent(s))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unb64url = (s) => decodeURIComponent(escape(atob(s.replace(/-/g, '+').replace(/_/g, '/'))));

export function exportCode(s = mem) {
  const p = {};
  for (const k of PROGRESS) p[k] = s[k];
  const body = b64url(JSON.stringify(p));
  return `DW1.${body}.${checksum(body)}`;
}

// returns { ok, save, error }: never throws, never touches the live save
export function parseCode(code) {
  const c = String(code || '').replace(/\s+/g, '');
  const m = /^DW1\.([A-Za-z0-9_-]{8,20000})\.([a-z0-9]{1,5})$/.exec(c);
  if (!m) return { ok: false, error: 'That does not look like a Domeworlds save code.' };
  if (checksum(m[1]) !== m[2]) return { ok: false, error: 'The code is damaged. Copy it again in full.' };
  try {
    return { ok: true, save: sanitize(JSON.parse(unb64url(m[1]))) };
  } catch (e) {
    return { ok: false, error: 'The code could not be read.' };
  }
}
