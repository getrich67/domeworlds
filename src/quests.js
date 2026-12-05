// Daily quests: three small aims for the day, each paying a few rubies, and a bonus for all three.
// A quest left unfinished carries over to the next day with its progress; finished ones are
// replaced with new ones each day (UTC, like the Daily Challenge). One quest a day can be swapped.
// Each quest counts what a run already reports (foes, bosses, wins, time…), or a few things of its
// own: a win with a named hero the player has, a win on a named world that is open.
import { QUESTS, QUEST_ALL, HEROES, WORLDS, MISSIONS, utcDay } from './data.js';

const SLOTS = 3;

// the quest's own text (a hero's or a world's name put in)
export function text(q) {
  const D = QUESTS.find((x) => x.id === q.id);
  if (!D) return '';
  return D.text.replace('{hero}', (HEROES[q.hero] || {}).name || '').replace('{world}', (WORLDS.find((w) => w.id === q.world) || {}).name || '');
}
// (its short name, for the Today card)
export function short(q) {
  const D = QUESTS.find((x) => x.id === q.id);
  if (!D) return '';
  return (D.short || D.text).replace('{hero}', (HEROES[q.hero] || {}).name || '').replace('{world}', (WORLDS.find((w) => w.id === q.world) || {}).name || '');
}
export const def = (q) => QUESTS.find((x) => x.id === q.id);

// what can be asked of this player today (a hero win needs two heroes; a world win an open world
// with stages; Hard a stage already won)
function pool(S, taken) {
  const open = WORLDS.filter((w) => w.missions && w.missions.some((m) => (S.stars[m] || 0) > 0 || !MISSIONS[m].requires || (S.stars[MISSIONS[m].requires] || 0) > 0));
  return QUESTS.filter((D) => {
    if (taken.includes(D.id)) return false;
    if (D.k === 'heroWin') return S.heroes.length >= 2;
    if (D.k === 'worldWin') return open.length >= 2;
    if (D.k === 'hard') return Object.values(S.stars).some((v) => v > 0);
    return true;
  }).map((D) => ({ D, open }));
}

function pick(S, taken) {
  const P = pool(S, taken);
  if (!P.length) return null;
  const { D, open } = P[Math.floor(Math.random() * P.length)];
  const q = { id: D.id, p: 0, done: false };
  if (D.k === 'heroWin') q.hero = S.heroes[Math.floor(Math.random() * S.heroes.length)];
  if (D.k === 'worldWin') q.world = open[Math.floor(Math.random() * open.length)].id;
  return q;
}

// a new day: finished quests make way for new ones (unfinished ones stay, with their progress)
export function refresh(S, day = utcDay()) {
  const Q = S.quests;
  if (Q.day === day && Q.list.length >= SLOTS) return false;
  if (Q.day !== day) {
    Q.list = Q.list.filter((q) => !q.done && def(q));
    Q.all = false;
    Q.day = day;
  }
  while (Q.list.length < SLOTS) {
    const q = pick(S, Q.list.map((x) => x.id));
    if (!q) break;
    Q.list.push(q);
  }
  return true;
}

// one quest a day can be swapped for another
export function swap(S, i) {
  const Q = S.quests, q = Q.list[i];
  if (!q || q.done || Q.swap === Q.day) return false;
  const n = pick(S, Q.list.map((x) => x.id));
  if (!n) return false;
  Q.list[i] = n;
  Q.swap = Q.day;
  return true;
}

// a run is over: what it counts toward each quest. Returns the quests it finished, the rubies they
// paid (the bonus too) and whether all three are now done.
export function addRun(S, r, M) {
  refresh(S);
  const Q = S.quests, journey = !M.mode, out = { done: [], rubies: 0, all: false };
  const runOf = {
    kills: r.kills, bosses: r.bossKills, elites: r.eliteKills, wins: r.won && journey ? 1 : 0, time: Math.round(r.time || 0),
    ults: r.ults, dashes: r.dashes, chests: r.chests, evolutions: r.evolutions, daily: M.mode === 'daily' ? 1 : 0,
    hard: r.won && journey && r.diff >= 1 ? 1 : 0,
  };
  for (const q of Q.list) {
    const D = def(q);
    if (!D || q.done) continue;
    if (D.best) q.p = Math.max(q.p, D.k === 'combo' ? r.combo || 0 : r.level || 0);
    else if (D.k === 'heroWin') q.p += r.won && journey && r.hero === q.hero ? 1 : 0;
    else if (D.k === 'worldWin') q.p += r.won && journey && MISSIONS[r.id] && MISSIONS[r.id].world === q.world ? 1 : 0;
    else q.p += runOf[D.k] || 0;
    if (q.p >= D.n) {
      q.p = D.n;
      q.done = true;
      out.done.push(q);
      out.rubies += D.ruby;
    }
  }
  if (!Q.all && Q.list.length >= SLOTS && Q.list.every((q) => q.done)) {
    Q.all = true;
    out.all = true;
    out.rubies += QUEST_ALL;
  }
  return out;
}

// the time to the next day's quests (UTC midnight), said plainly
export function untilNext() {
  const t = new Date(), m = Math.max(1, Math.round((Date.UTC(t.getUTCFullYear(), t.getUTCMonth(), t.getUTCDate() + 1) - t) / 60000));
  return m >= 60 ? `${Math.floor(m / 60)} h ${m % 60} min` : `${m} min`;
}
