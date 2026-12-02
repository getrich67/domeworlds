// The difficulty curve: the balance bot plays every stage of the story in order, each with a save
// that has won exactly the story stages before it (no trials, no star gifts), one hero, one Ark, a few
// runs each. Read hpLow (the least health left, %) and the first death: the curve should only climb.
// Dev only, on the local server:
//   const C = await import('/tools/curve.js');
//   window.__curve = C.run().then((r) => (window.__curveR = r)); // then poll window.__curveR
export const STORY = ['E1', 'E2', 'E3', 'M1', 'M2', 'M3', 'L1', 'L2', 'L3', 'V1', 'V2', 'V3', 'B1', 'B2', 'B3', 'O1', 'O2', 'O3'];

// mastery: the hero's experience for the runs (0: level 1)
export async function run({ stages = STORY, hero = 'lyra', profile = 'typical', n = 3, maxT = 420, mastery = 0 } = {}) {
  if (!/^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname)) throw new Error('curve.js runs on the local server only');
  const B = await import('./balance-bot.js');
  const a = window.__dw.app, S = a.save;
  const keep = { stars: { ...S.stars }, align: { ...(S.align || {}) }, solved: [...(S.solved || [])] };
  const rows = [];
  try {
    for (const st of stages) {
      const i = STORY.indexOf(st);
      S.stars = Object.fromEntries(STORY.slice(0, Math.max(0, i)).map((id) => [id, 3]));
      S.align = {};
      S.solved = [];
      const rs = [];
      for (let k = 0; k < n; k++) rs.push(await B.run(st, hero, { profile, maxT, mastery }));
      rows.push({
        stage: st,
        wins: rs.filter((r) => r.won).length + '/' + n,
        clean: rs.filter((r) => r.won && r.death1 === null).length,
        hpLow: Math.round(rs.reduce((s, r) => s + r.hpLow, 0) / n),
        death1: rs.map((r) => r.death1).filter((x) => x !== null),
        t: Math.round(rs.reduce((s, r) => s + r.t, 0) / n),
        lvl: Math.round(rs.reduce((s, r) => s + r.level, 0) / n),
        cause: rs.map((r) => r.cause).filter(Boolean), // (what took the first life: the last hit, the most damage)
      });
    }
  } finally {
    Object.assign(S, keep);
  }
  return rows;
}
