// Measures every weapon at every level, for the stat bars (data.js WEAPON_BARS). Dev only: run in the
// browser on the local server, then paste its output into data.js:
//   const W = await import('/tools/weapon-bars.js'); const t = await W.measure(); copy(W.table(t));
// Each weapon alone, with no passives, on Lyra running a steady circle (as a player kites) in the
// Weapon Lab's arena, against a swarm that keeps coming (12 foes of equal health; each that falls comes
// again somewhere 4 to 14 units off), 20 s a level:
//  - damage a second, and hits a second
//  - reach: how far from the hero its hits land (the 90th percentile of the distances)
// Measure again when a weapon's numbers change.
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
export async function measure({ secs = 20, ids = null } = {}) {
  const a = window.__dw.app, S = a.save, D = await import('/src/data.js');
  const keep = { hero: S.hero };
  S.hero = 'lyra';
  const out = {};
  const realMove = a.input.move;
  let ang = 0;
  a.input.move = () => {
    ang += 0.08; // (a tight circle, about 3 units across: dodging inside the swarm)
    return { x: -Math.sin(ang), z: Math.cos(ang) };
  };
  for (const [id, W] of Object.entries(D.WEAPONS)) {
    if (ids && !ids.includes(id)) continue;
    out[id] = [];
    for (let lv = 1; lv <= W.max + (W.evo ? 1 : 0); lv++) {
      a.startLab('E1');
      await sleep(400);
      const m = a.mission, P = m.player, L = m.special;
      L.built = true; // (no lab dummies: this test brings its own foes)
      for (const e of m.enemies) e.dead = true;
      for (const k of Object.keys(m.weapons)) delete m.weapons[k];
      for (const k of Object.keys(m.passives)) delete m.passives[k];
      m.weapons[id] = lv;
      m.recalc();
      let hits = 0;
      const dists = [];
      const hit0 = m.hit.bind(m);
      m.hit = function (e, d, kx, kz) {
        if (this.src === id && !e.dead) {
          hits++;
          dists.push(Math.hypot(e.x - P.x, e.z - P.z));
        }
        return hit0(e, d, kx, kz);
      };
      const foe = (x, z, still) => {
        m.noSpawn = false;
        const e = m.spawn('scaleling', x, z);
        m.noSpawn = true;
        if (!e) return null;
        e.hp = e.maxHp = 120;
        e.dmg = 0;
        e.spawnT = 1;
        if (still) e.speed = 0;
        return e;
      };
      // the swarm
      L.director = () => {
        let alive = 0;
        for (const e of m.enemies) if (!e.dead) alive++;
        for (; alive < 12; alive++) {
          const t = Math.random() * Math.PI * 2, r = 4 + Math.random() * 10;
          foe(P.x + Math.cos(t) * r, P.z + Math.sin(t) * r, false);
        }
      };
      const step = async (s) => {
        for (let i = 0; i < s * 30; i++) {
          a.update(1 / 30);
          if (i % 90 === 0) await sleep(0);
        }
      };
      await step(1.5);
      const d0 = m.dmgBy[id] || 0;
      hits = 0;
      dists.length = 0;
      await step(secs);
      const dps = ((m.dmgBy[id] || 0) - d0) / secs, rate = hits / secs;
      dists.sort((x, y) => x - y);
      const reach = dists.length ? +dists[Math.floor((dists.length - 1) * 0.9)].toFixed(1) : 0;
      out[id].push([Math.round(dps), +rate.toFixed(1), reach]);
    }
  }
  try { a.quitMission(); } catch (e) { /* out */ }
  a.input.move = realMove;
  S.hero = keep.hero;
  return out;
}

// the table as it goes into data.js
export function table(t) {
  return 'export const WEAPON_BARS = {\n' + Object.entries(t).map(([id, rows]) => `  ${id}: ${JSON.stringify(rows)},`).join('\n') + '\n};';
}
