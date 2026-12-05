// A hero's lasting power: everything the save carries into a battle. The Ark, the costume worn, the
// shards of Earth's Sun and Moon and of the special places, the sanctums solved, the Stars' gifts
// (by the road chosen in each), the gifts of every stage won (the story's and the suns' and moons'),
// and the hero's own mastery. One source for the battle (mission.js) and for the "your power" card
// (ui.js), so the card can never say something the battle does not do.
import { HEROES, MISSIONS, STAR, COSTUMES, HIDDEN, starGift } from './data.js';

// Mastery: each hero grows from their own runs. Level 1 to 20; every level past the first adds a
// little power and health, and every fifth gives the hero a new look in battle (a ring of light).
export const MASTERY = {
  max: 20,
  dmg: 0.005, // +0.5% power a level
  hp: 1, // +1 health a level
  looks: [ // [from level, name, colour]
    [5, 'Bronze halo', 0xd9905a],
    [10, 'Silver halo', 0xcfe3ff],
    [15, 'Gold halo', 0xffd27a],
    [20, 'Radiant halo', 0xfff4d6],
  ],
};
// the experience to go from one level to the next (the first levels come quickly)
export const masteryNeed = (lv) => 100 + 60 * (lv - 1);
// a run's experience: foes, a win, and how far along the story the stage is
export const runXp = (r, M) => Math.max(5, Math.round((r.kills || 0) / 8 + (r.won ? 40 : 10) + 4 * (M.tier || M.num || 1)));
// a hero's level, from the experience the save holds for them, with how far into the next level
export function masteryOf(S, heroId) {
  let xp = Math.max(0, ((S.mastery || {})[heroId]) || 0), lv = 1;
  while (lv < MASTERY.max && xp >= masteryNeed(lv)) xp -= masteryNeed(lv++);
  return { lv, into: xp, need: lv < MASTERY.max ? masteryNeed(lv) : 0 };
}
export const masteryLook = (lv) => MASTERY.looks.filter(([at]) => lv >= at).pop() || null;

// the hero's base stats for a battle, and (parts) what each source added, in order
export function lastingPower(S, heroId) {
  const H = HEROES[heroId] || Object.values(HEROES)[0];
  const cid = S.costume && S.costume[H.id];
  const costume = cid && (S.costumes || []).includes(cid) && COSTUMES[cid] && COSTUMES[cid].hero === H.id ? COSTUMES[cid] : null;
  const cpow = (costume && costume.pow) || {};
  const ark = S.ark || {}, stars = S.stars || {};
  // (crit: the chance of a critical hit, added to rather than multiplied: 0.08 for every hero)
  // (xp: the experience a hero earns, multiplied: the Star of Saturn's gift)
  const b = { maxHp: H.hp, speed: H.speed, dmg: 1, pickR: 3.0, stepCd: 1, crit: 0.08, xp: 1 };
  const parts = [];
  // each source changes b; what it changed is kept, as ratios and added health and crit, for the card
  const step = (key, label, fn) => {
    const before = { ...b };
    fn(b);
    const d = { key, label, dmg: b.dmg / before.dmg, hp: b.maxHp - before.maxHp, speed: b.speed / before.speed, magnet: b.pickR / before.pickR, step: b.stepCd / before.stepCd, crit: b.crit - before.crit, xp: b.xp / before.xp };
    if (d.dmg !== 1 || d.hp || d.speed !== 1 || d.magnet !== 1 || d.step !== 1 || d.crit || d.xp !== 1) parts.push(d);
  };
  step('ark', 'The Ark', (b) => {
    b.maxHp += (ark.hp || 0) * 10;
    b.dmg *= 1 + (ark.power || 0) * 0.06;
    b.pickR *= 1 + (ark.magnet || 0) * 0.12;
  });
  step('costume', costume ? costume.name : 'Costume', (b) => {
    b.maxHp *= 1 + (cpow.hp || 0);
    b.speed *= 1 + (cpow.speed || 0);
    b.dmg *= 1 + (cpow.dmg || 0);
  });
  // the luminary shards of Earth's Sun and Moon, and of the special places
  step('shards', 'Earth\'s Sun and Moon, the special places', (b) => {
    if ((stars.ES || 0) > 0) b.dmg *= 1.1;
    if ((stars.EM || 0) > 0) b.maxHp += 15;
    if ((stars.CS || 0) > 0) b.speed *= 1.08;
    if ((stars.SH || 0) > 0) b.maxHp += 20;
  });
  // every sanctum solved: its gift, as data.js HIDDEN says it (pow)
  step('sanctums', 'Sanctums solved', (b) => {
    const solved = S.solved || [];
    for (const w of Object.keys(HIDDEN)) {
      for (const H of HIDDEN[w]) {
        const g = H.pow;
        if (!g || !solved.includes(w + ':' + H.id)) continue;
        b.dmg *= 1 + (g.dmg || 0);
        b.speed *= 1 + (g.speed || 0);
        b.pickR *= 1 + (g.magnet || 0);
        b.stepCd *= 1 - (g.step || 0);
        b.maxHp += g.hpAdd || 0;
      }
    }
  });
  // the Stars whose last trial you have won, by the road chosen in each (added up)
  step('stars', 'The Stars\' gifts', (b) => {
    let dmg = 0, hp = 0, speed = 0, mag = 0, stp = 0, crit = 0, xp = 0;
    for (const w of Object.keys(S.align || {})) {
      if (!STAR[w]) continue;
      const G = starGift(w, S.align[w].a);
      dmg += G.dmg || 0;
      hp += G.hp || 0;
      speed += G.speed || 0;
      mag += G.magnet || 0;
      stp += G.step || 0;
      crit += G.crit || 0;
      xp += G.xp || 0;
    }
    b.dmg *= 1 + dmg;
    b.maxHp *= 1 + hp;
    b.speed *= 1 + speed;
    b.pickR *= 1 + mag;
    b.stepCd *= Math.max(0.5, 1 - stp);
    b.crit += crit;
    b.xp *= 1 + xp;
  });
  // the gifts of the stages won: the story's, and the suns' and moons' trials' (data.js: gift)
  const giftStep = (key, label, pick) => step(key, label, (b) => {
    for (const id in MISSIONS) {
      const M = MISSIONS[id], g = M.gift;
      if (!g || !pick(M) || !((stars[id] || 0) > 0)) continue;
      b.dmg *= 1 + (g.dmg || 0);
      b.speed *= 1 + (g.speed || 0);
      b.pickR *= 1 + (g.magnet || 0);
      b.stepCd *= 1 - (g.step || 0);
      b.maxHp += g.hpAdd || 0;
      b.crit += g.crit || 0;
      b.xp *= 1 + (g.xp || 0);
    }
  });
  giftStep('story', 'Story stages won', (M) => !M.lum && !M.trial && !M.watch);
  giftStep('watch', 'Beside the Watch', (M) => !!M.watch);
  giftStep('lights', 'Suns and moons of the worlds', (M) => !!(M.lum || M.trial));
  // the hero's own mastery
  const m = masteryOf(S, H.id);
  step('mastery', `${H.name}'s mastery, level ${m.lv}`, (b) => {
    b.dmg *= 1 + MASTERY.dmg * (m.lv - 1);
    b.maxHp += MASTERY.hp * (m.lv - 1);
  });
  return { base: b, parts, hero: H, costume, cpow, mastery: m };
}
