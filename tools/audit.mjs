// Data integrity audit for Domeworlds: every reference between missions, worlds, stars, trials, goals
// and news points at something that exists, every unlock chain can be walked from the start, and the
// great map's layers hold (every place and stage in one density, the road only climbs, each place's
// side agrees with its people). Run: node tools/audit.mjs
const D = await import(new URL('../src/data.js', import.meta.url));
const { MISSIONS, WORLDS, STAR, STAR_GIFTS, THEMES, ENEMIES, NEWS, SKIES, HEROES } = D;
const GOALS = D.GOALS || [];
const issues = [], note = (s) => issues.push(s);
const W = Object.fromEntries(WORLDS.map((w) => [w.id, w]));
const SPECIAL_WORLDS = new Set(['core', 'sol', 'daily', 'endless']);
for (const [id, M] of Object.entries(MISSIONS)) {
  if (M.id !== id) note(`${id}: id field is ${M.id}`);
  if (M.requires && !MISSIONS[M.requires]) note(`${id}: requires ${M.requires}, which does not exist`);
  if (M.world && !W[M.world] && !SPECIAL_WORLDS.has(M.world)) note(`${id}: world ${M.world} is not a world`);
  if (M.theme && !THEMES[M.theme]) note(`${id}: theme ${M.theme} missing`);
  if (M.inStar) {
    const S = STAR[M.inStar];
    if (!S) note(`${id}: inStar ${M.inStar} has no STAR entry`);
    else if (!S.missions.includes(id)) note(`${id}: not listed in STAR.${M.inStar}.missions`);
  }
  if (M.lum) {
    const sky = SKIES[M.world] || {};
    const list = M.lum[0] === 'sun' ? sky.suns : sky.moons;
    if (!list || !list[M.lum[1]]) note(`${id}: lum ${M.lum} has no such light in ${M.world}'s sky`);
    if (!(W[M.world] && (W[M.world].trials || []).includes(id))) note(`${id}: not listed in ${M.world}.trials`);
  }
  for (const k of Object.keys(M.gift || {})) if (!['dmg', 'speed', 'hpAdd', 'magnet', 'step', 'crit', 'xp'].includes(k)) note(`${id}: gift key ${k} is not applied anywhere`);
  for (const wv of M.waves || []) for (const e of Object.keys(wv.mix || {})) if (!ENEMIES[e]) note(`${id}: wave foe ${e} not in ENEMIES`);
  for (const e of M.elites || []) if (!ENEMIES[e]) note(`${id}: elite ${e} not in ENEMIES`);
}
for (const w of WORLDS) {
  for (const m of w.missions || []) if (!MISSIONS[m]) note(`world ${w.id}: mission ${m} missing`);
  for (const m of w.trials || []) if (!MISSIONS[m]) note(`world ${w.id}: trial ${m} missing`);
  if (w.opensAfter && !MISSIONS[w.opensAfter]) note(`world ${w.id}: opensAfter ${w.opensAfter} missing`);
}
for (const [k, S] of Object.entries(STAR)) {
  if (!W[k]) note(`STAR.${k}: no such world`);
  for (const m of S.missions) if (!MISSIONS[m] || MISSIONS[m].inStar !== k) note(`STAR.${k}: ${m} missing or not inStar ${k}`);
  if (!STAR_GIFTS[k]) note(`STAR.${k}: no STAR_GIFTS entry (falls back to Earth's)`);
  for (const road of ['light', 'shadow']) if (/undefined/.test(D.starGift(k, road).text)) note(`STAR_GIFTS.${k}.${road}: a gift word is missing`);
}
for (const g of GOALS) { const m = g.extra && g.extra.m; if (m && !MISSIONS[m]) note(`goal ${g.id}: mission ${m} missing`); }
for (const n of NEWS) for (const it of n.items) {
  if (!it.go) continue;
  const [kind, val] = it.go.split(':');
  if (kind === 'world' && !W[val]) note(`news ${n.n}: world ${val} missing`);
  if (kind === 'hero' && val && !HEROES[val]) note(`news ${n.n}: hero ${val} missing`);
}
// the great map's layers: every place and stage in exactly one density, and the road only climbs
const { COSMOS, DENSITY, densityOf } = D;
const OUT = await import(new URL('../src/outer.js', import.meta.url));
const { ERAS, FACTIONS } = D, STANCE = { enemy: -1, neutral: 0, ally: 1 };
const space = [], glimpse = [];
for (const k of [...WORLDS.map((w) => w.id), ...OUT.OUTER.map((o) => o.key), 'core', 'sol', 'source']) {
  const c = COSMOS[k];
  if (!c) { note(`cosmos: ${k} has no density`); continue; }
  if (!DENSITY[c.d]) note(`cosmos: ${k} density ${c.d} is not 3, 4 or 5`);
  if (![-1, 0, 1].includes(c.side)) note(`cosmos: ${k} side ${c.side} is not -1, 0 or 1`);
  if (c.era !== undefined && !ERAS[c.era]) note(`cosmos: ${k} era ${c.era} is not in ERAS`);
  if (c.f && !FACTIONS[c.f]) note(`cosmos: ${k} people ${c.f} not in FACTIONS`);
  else if (c.f && STANCE[FACTIONS[c.f].stance] !== undefined && STANCE[FACTIONS[c.f].stance] !== c.side) note(`cosmos: ${k} is on side ${c.side}, but its people (${c.f}) are ${FACTIONS[c.f].stance}`);
  const w = W[k];
  if (w && !w.under && !w.onEarth) { // where it hangs in the dome against where the map puts it
    const band = w.pos[1] <= 3.5 ? 3 : w.pos[1] <= 6.4 ? 4 : 5, sx = Math.sign(Math.round(w.pos[0] / 4));
    if (band !== c.d) space.push(`${k}: hangs in the ${band}D band (y ${w.pos[1]}), the map says ${c.d}D`);
    if (c.side && sx && sx !== c.side) space.push(`${k}: hangs on the ${sx < 0 ? 'left' : 'right'} (x ${w.pos[0]}), the map says ${c.side < 0 ? 'dark left' : 'light right'}`);
  }
}
for (const [id, M] of Object.entries(MISSIONS)) {
  const d = densityOf(M);
  if (!DENSITY[d]) { note(`${id}: no density (world ${M.world})`); continue; }
  const g = M.requires && MISSIONS[M.requires];
  if (g && M.special && densityOf(g) < d) glimpse.push(`${id} (${d}D, after ${M.requires} in ${densityOf(g)}D)`); // a one-off visit, not the road
  if (g && densityOf(g) > d) note(`${id}: ${d}D, but it opens after ${M.requires} in ${densityOf(MISSIONS[M.requires])}D (the road drops)`);
}
const byD = {};
for (const [id, M] of Object.entries(MISSIONS)) (byD[densityOf(M)] = byD[densityOf(M)] || []).push(id);
console.log('stages by density', JSON.stringify(Object.fromEntries(Object.entries(byD).map(([d, l]) => [d + 'D', l.length]))));
if (glimpse.length) console.log('glimpses (special stages above the road, on purpose): ' + glimpse.join(', '));
if (space.length) console.log('space (where worlds hang against the map):\n  ' + space.join('\n  '));
// the story only gets harder: along every unlock of a story stage, the foes grow (health x the stage's
// tier) by more than the power the stage before left the hero as its gift
const story = new Set(WORLDS.flatMap((w) => w.missions || []));
const foes = (M) => (M.hpMul || 1) * D.tierScale(M.tier || M.num || 1).hp;
const curve = [];
for (const id of story) {
  const M = MISSIONS[id], G = M.requires && MISSIONS[M.requires];
  if (!G || !story.has(M.requires)) continue;
  const step = foes(M) / foes(G) - 1, gain = (G.gift && G.gift.dmg) || 0;
  curve.push(`${M.requires}>${id} +${Math.round(step * 100)}%`);
  if (step <= gain) note(`${id}: foes only ${Math.round(step * 100)}% stronger than ${M.requires}, whose gift gave +${Math.round(gain * 100)}% power (the story should get harder)`);
}
console.log('foe growth along the story: ' + curve.join(' · '));
// can every world's stages be reached from a fresh save, opening worlds as their gate stage is won?
const won = {};
let grew = true;
while (grew) {
  grew = false;
  D.openWorlds(won);
  for (const [id, M] of Object.entries(MISSIONS)) {
    // (a special stage on the road, as the Heart of Sol is, is won too: the Pleiades open after it)
    if (won[id] || M.mode || M.hidden) continue;
    const w = W[M.world];
    if (w && w.opensAfter && !w.open) continue;
    if (D.stageOpen(M, won)) { won[id] = 3; grew = true; }
  }
}
const never = Object.entries(MISSIONS).filter(([id, M]) => !won[id] && !M.mode && !M.special && !M.hidden && !M.daily).map(([id]) => id);
if (never.length) note(`never reachable from a fresh save by winning: ${never.join(', ')}`);
console.log(JSON.stringify({ missions: Object.keys(MISSIONS).length, stars: Object.keys(STAR).length, reachable: Object.keys(won).length, issues }, null, 1));
