// Goals: a long list of small aims, each paying something (crystals, rubies) or opening
// something (a weapon now; heroes, costumes and modes as they arrive). The first ones come
// almost at once, so a new player unlocks things in their first session; the long ones keep
// players returning.
import { GOALS, LOCKED_WEAPONS, MISSIONS, COSTUMES, HEROES } from './data.js';

// lifetime tallies kept in the save (sums, and best-in-one-run marks)
export const LIFE = ['kills', 'runs', 'wins', 'bosses', 'elites', 'evolutions', 'chests', 'dashes', 'ults', 'arms', 'synergies',
  'time', 'crystals', 'rubies', 'vault', 'rushWins', 'hard', 'nightmare', 'maxCombo', 'maxLevel', 'maxKills', 'godModes'];

// how far along a goal is
export function value(g, S) {
  const L = S.life;
  const journey = (id) => MISSIONS[id] && !MISSIONS[id].mode;
  switch (g.k) {
    case 'stars': return Object.entries(S.stars).filter(([id]) => journey(id)).reduce((a, [, v]) => a + v, 0);
    case 'perfects': return Object.entries(S.stars).filter(([id, v]) => journey(id) && v === 3).length;
    case 'mission': return (S.stars[g.m] || 0) > 0 ? 1 : 0;
    case 'found': return S.found.length;
    case 'solved': return S.solved.length;
    case 'heroes': return S.heroes.length;
    case 'ascMax': return Math.max(0, ...Object.values(S.asc || {}));
    case 'asc3': return Object.values(S.asc || {}).filter((v) => v >= 3).length;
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
