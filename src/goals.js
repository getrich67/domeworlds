// Goals: a long list of small aims, each paying something (crystals, rubies) or opening
// something (a weapon now; heroes, costumes and modes as they arrive). The first ones come
// almost at once, so a new player unlocks things in their first session; the long ones keep
// players returning.
import { GOALS, LOCKED_WEAPONS, MISSIONS, COSTUMES, HEROES, WEAPONS, STAR } from './data.js';
import { masteryOf } from './power.js';

// lifetime tallies kept in the save (sums, and best-in-one-run marks)
export const LIFE = ['kills', 'runs', 'wins', 'bosses', 'elites', 'evolutions', 'chests', 'dashes', 'ults', 'arms', 'synergies',
  'time', 'crystals', 'rubies', 'vault', 'rushWins', 'hard', 'nightmare', 'maxCombo', 'maxLevel', 'maxKills', 'godModes',
  'chWins']; // (chWins: friends' challenges beaten, counted in main.js)

// how far along a goal is
export function value(g, S) {
  const L = S.life;
  const journey = (id) => MISSIONS[id] && !MISSIONS[id].mode;
  // the hidden stages of a kind (rescue, lair) won, or won with ★★★
  const hidden = (kind, min = 1) => Object.keys(MISSIONS).filter((id) => MISSIONS[id].hidden === kind && (S.stars[id] || 0) >= min).length;
  switch (g.k) {
    case 'rescues': return hidden('rescue');
    case 'rescuePerfect': return hidden('rescue', 3);
    case 'lairs': return hidden('lair');
    case 'stars': return Object.entries(S.stars).filter(([id]) => journey(id)).reduce((a, [, v]) => a + v, 0);
    case 'perfects': return Object.entries(S.stars).filter(([id, v]) => journey(id) && v === 3).length;
    case 'mission': return (S.stars[g.m] || 0) > 0 ? 1 : 0;
    case 'claim': return S.rubyClaims.includes(g.c) ? 1 : 0; // (a reward key in the save: an event won in its days)
    case 'found': return S.found.length;
    case 'solved': return S.solved.length;
    case 'heroes': return S.heroes.length;
    case 'starsWalked': return Object.keys(S.align || {}).filter((w) => STAR[w]).length; // (the stars whose Bargain is won)
    case 'endings': return Object.keys(S.endings || {}).length; // (the endings seen at the Heart of Sol)
    case 'shadowRoads': return Object.values(S.align || {}).filter((v) => v && v.a === 'shadow').length; // (the stars where the shadow was taken)
    case 'bossKinds': return ((S.seen && S.seen.b) || []).length; // (the kinds of boss broken)
    case 'ascMax': return Math.max(0, ...Object.values(S.asc || {}));
    case 'asc3': return Object.values(S.asc || {}).filter((v) => v >= 3).length;
    case 'mastery': return masteryOf(S, g.h).lv; // (a hero's mastery level)
    case 'costumeSet': return (g.set || []).filter((c) => S.costumes.includes(c)).length;
    case 'cleared': return (g.ms || []).filter((id) => (S.stars[id] || 0) > 0).length + (g.sv || []).filter((k) => S.solved.includes(k)).length;
    default: return L[g.k] || 0;
  }
}

// a goal's reward, said plainly
export function rewardText(r, WEAPONS) {
  if (r.hero) return 'New hero: ' + HEROES[r.hero].name;
  if (r.costume) return 'Costume: ' + COSTUMES[r.costume].name;
  if (r.weapon) return 'Unlocks ' + WEAPONS[r.weapon].name;
  if (r.rubies) return `+${r.rubies} ♦`;
  if (r.crystals) return `+${r.crystals} ◆`;
  return '';
}

// The next goals in sight, for the end of a run: the closest few not yet met, those that open
// something (a hero, a weapon, a costume) a little ahead of those that pay, each said plainly:
// "2 more bosses for Colossus Breaker". (Stage goals are left out: the map says those.)
const UNIT = { kills: 'foe', runs: 'run', wins: 'win', bosses: 'boss', elites: 'golden elite', evolutions: 'evolution', chests: 'chest',
  dashes: 'Light Step', ults: 'ultimate', arms: 'alien arm', synergies: 'synergy', crystals: 'crystal', rubies: 'ruby', vault: 'vault raid',
  rushWins: 'Gauntlet win', hard: 'win on Hard', nightmare: 'win on Nightmare', godModes: 'God Mode', stars: 'star', perfects: 'perfect stage',
  found: 'hidden place', solved: 'sanctum', heroes: 'hero', asc3: 'stage at Ascension 3', rescues: 'hidden rescue', lairs: 'hidden lair' };
const PLURAL = { boss: 'bosses', synergy: 'synergies', ruby: 'rubies', 'hidden place': 'hidden places', hero: 'heroes', 'win on Hard': 'wins on Hard',
  'win on Nightmare': 'wins on Nightmare', 'stage at Ascension 3': 'stages at Ascension 3' };
const many = (u, n) => (n === 1 ? u : PLURAL[u] || u + 's');
export function nudges(S, count = 2) {
  const out = [];
  for (const g of GOALS) {
    if (S.goals.includes(g.id) || g.k === 'mission') continue;
    const v = value(g, S), n = g.n || 1, p = v / n;
    if (p >= 1 || p < 0.3) continue;
    const r = g.reward || {}, unlock = !!(r.hero || r.weapon || r.costume);
    let text;
    if (g.k === 'maxCombo') text = `Reach a combo of ${n} (best ${v})`;
    else if (g.k === 'maxLevel') text = `Reach level ${n} in a run (best ${v})`;
    else if (g.k === 'maxKills') text = `Defeat ${n} foes in one run (best ${v})`;
    else if (g.k === 'ascMax') text = `Win Ascension ${n} (best ${v})`;
    else if (g.k === 'time') text = `${Math.ceil((n - v) / 60)} more minutes of play`;
    else if (g.k === 'mastery') text = `Reach Mastery ${n} with ${HEROES[g.h].name} (now ${v})`;
    else if (g.k === 'costumeSet') text = `${n - v} more of the newer heroes’ costumes`;
    else if (g.k === 'cleared') text = `${n - v} more ${many(g.u || 'hidden place', n - v)}`;
    else if (UNIT[g.k]) text = `${n - v} more ${many(UNIT[g.k], n - v)}`;
    else continue;
    out.push({ p: p + (unlock ? 0.25 : 0), text: `${text} for <b>${g.name}</b>`, reward: rewardText(r, WEAPONS) });
  }
  return out.sort((a, b) => b.p - a.p).slice(0, count);
}

// mark every goal that is now met, pay its reward, and return the new ones
export function check(S) {
  const fresh = [];
  for (const g of GOALS) {
    if (S.goals.includes(g.id) || value(g, S) < (g.n || 1)) continue;
    S.goals.push(g.id);
    const r = g.reward || {};
    if (r.crystals) S.crystals += r.crystals;
    if (r.rubies) {
      S.rubies += r.rubies;
      S.life.rubies = (S.life.rubies || 0) + r.rubies;
    }
    if (r.weapon && !S.weaponsOpen.includes(r.weapon)) S.weaponsOpen.push(r.weapon);
    if (r.costume && !S.costumes.includes(r.costume)) S.costumes.push(r.costume);
    if (r.hero && !S.heroes.includes(r.hero)) S.heroes.push(r.hero);
    fresh.push(g);
  }
  return fresh;
}

// once, when goals first arrive: players who already played keep every weapon they had,
// and what they have already done counts (its rewards are paid now)
export function init(S) {
  if (S.goalsInit) return [];
  S.goalsInit = 1;
  if (S.runs > 0) for (const w of LOCKED_WEAPONS) if (!S.weaponsOpen.includes(w)) S.weaponsOpen.push(w);
  S.life.runs = Math.max(S.life.runs || 0, S.runs);
  S.life.maxCombo = Math.max(S.life.maxCombo || 0, (S.best && S.best.combo) || 0);
  return check(S);
}

// a run is over: add it to the lifetime tallies
export function addRun(S, r, M, rubies) {
  const L = S.life;
  const add = (k, v) => (L[k] = (L[k] || 0) + (v || 0));
  add('kills', r.kills);
  add('runs', 1);
  if (r.won) add('wins', 1);
  add('bosses', r.bossKills);
  add('elites', r.eliteKills);
  add('evolutions', r.evolutions);
  add('chests', r.chests);
  add('dashes', r.dashes);
  add('ults', r.ults);
  add('arms', r.arms);
  add('synergies', r.synCount);
  add('time', Math.round(r.time || 0));
  add('crystals', r.crystals);
  add('rubies', rubies);
  if (r.godMode) add('godModes', 1);
  if (M.mode === 'vault') add('vault', 1);
  if (M.mode === 'rush' && r.won) add('rushWins', 1);
  if (r.won && !M.mode && r.diff === 1) add('hard', 1);
  if (r.won && !M.mode && r.diff === 2) add('nightmare', 1);
  L.maxCombo = Math.max(L.maxCombo || 0, r.combo || 0);
  L.maxLevel = Math.max(L.maxLevel || 0, r.level || 0);
  L.maxKills = Math.max(L.maxKills || 0, r.kills || 0);
}
