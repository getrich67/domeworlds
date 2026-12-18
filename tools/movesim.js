// A driver for trying the world strikes and their moves on the local server (Dec 2026). In the page's console:
//   const S = await import('/tools/movesim.js');
//   await S.sim('M1', { secs: 34, force: [24], policy: S.pol.dodge, hurt: true });
// It steps the game by hand (a background tab pauses itself), so the numbers do not depend on the frame rate;
// S.show() draws the current moment (the game held) for a picture. Runs on localhost only, like smoke.js.
const app = () => window.__dw.app;

if (!/^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname)) throw new Error('movesim.js runs on the local server only');

export const errs = [];
addEventListener('error', (e) => errs.push(String(e.message)));
const realLoop = () => Object.getPrototypeOf(app()).loop.bind(app());

// one battle: force the landmark full at each time in force; returns each state change [state, t, caught, note],
// the most caught by one strike (beam hits) and the kills by each strike; the hero is kept whole (hurt: it takes its
// hits from the first forced strike on), and moveHurt counts the hits the moves themselves gave it
export async function sim(id, { secs = 40, force = [20], policy = null, until = null, hurt = false, need = false } = {}) {
  const a = app();
  a.loop = realLoop();
  a.paused = false;
  Object.assign(a.save, { ctlSeen: 99, autoPick: true, autoUlt: true, noShake: false });
  a.input.move = () => ({ x: 0, z: 0 });
  a.startMission(id, {});
  await new Promise((r) => setTimeout(r, 300));
  a.loop = () => {};
  const m = a.mission, L = m.landmark, ev = [], caught = [], kills = [], moveHurt = {};
  if (need) m.need = 1e9;
  let kn = 0;
  if (L) {
    const bf = L.burnFoe.bind(L);
    L.burnFoe = (e, f, el) => {
      const r = bf(e, f, el);
      if (r) kn++;
      return r;
    };
  }
  const dp = m.damagePlayer.bind(m);
  m.damagePlayer = (d, by) => {
    const P = m.player, can = !(P.invuln > 0) && !P.dead;
    dp(d, by);
    if (can && P.invuln > 0 && by && /gaze|ember|false light/i.test(by) && L && L.state) moveHurt[by] = (moveHurt[by] || 0) + 1;
  };
  const todo = force.slice();
  let last = -1, max = 0, on = false, hp0 = 0;
  const dt = 1 / 30;
  for (let s = 0; s < secs / dt && !m.done; s++) {
    if (m.phase === 'play') a.paused = false;
    if (!(hurt && on) && m.stats && m.hp < m.stats.maxHp) m.hp = m.stats.maxHp;
    if (L && todo.length && m.t >= todo[0]) {
      todo.shift();
      if (!on) hp0 = m.hp;
      on = true;
      L.cool = 0;
      L.c = 1;
    }
    if (policy) policy(m, L, a);
    a.update(dt);
    if (L) {
      max = Math.max(max, L.caught || 0);
      if (L.state !== last) {
        if (last === 3) caught.push(max), kills.push(kn + (L.move === 'gaze' ? max : 0)), (max = 0), (kn = 0);
        ev.push([L.state, +m.t.toFixed(1), L.caught || 0, L.plain ? 'plain' : L.held ? 'held' : '']);
        last = L.state;
      }
    }
    if (until && until(m, L)) break;
    if (s % 30 === 0) await new Promise((r) => setTimeout(r, 0));
  }
  if (max) caught.push(max), kills.push(kn);
  return { id, move: L && L.move, ev, caught, kills, moveHurt, hpLost: Math.round(hp0 - m.hp), t: +m.t.toFixed(1), done: !!m.done, errs: errs.slice() };
}

// draw the moment (the game held, the real loop back) for a picture
export async function show(ms = 2000) {
  const a = app();
  a.paused = true;
  a.loop = realLoop();
  requestAnimationFrame((t) => a.loop(t));
  await new Promise((r) => setTimeout(r, ms));
}

const go = (a, x, z) => {
  const l = Math.hypot(x, z);
  a.input.move = () => (l > 0.6 ? { x: x / l, z: z / l } : { x: 0, z: 0 });
};
// ways to play: each sets the hero's stick for the frame
export const pol = {
  circle: (m, L, a) => {
    const t = m.t / 2.6;
    a.input.move = () => ({ x: Math.cos(t), z: Math.sin(t) });
  },
  // to the open ring (the lure, the ice, the hold) and stay in it
  toRing: (m, L, a) => {
    const P = m.player;
    if (L && L.state === 4 && L.at) go(a, L.at[0] - P.x, L.at[1] - P.z);
    else go(a, 0, 0);
  },
  // out of the gaze's marked path by its nearer edge
  dodge: (m, L, a) => {
    const P = m.player;
    let mz = 0;
    if (L && L.state === 6 && L.k < L.aimT + 0.5) {
      const up = P.z - L.z0, dn = L.z1 - P.z;
      if (up > -1.5 && dn > -1.5) mz = up < dn ? -1 : 1;
    }
    go(a, 0, mz);
  },
  // at the thickest of the swarm near the hero
  atThem: (m, L, a) => {
    const P = m.player;
    let sx = 0, sz = 0, n = 0;
    for (const e of m.query(P.x, P.z, 12).slice()) {
      if (e.dead) continue;
      sx += e.x - P.x;
      sz += e.z - P.z;
      n++;
    }
    go(a, n ? sx : 0, n ? sz : 0);
  },
  // away from the swarm near the hero (how most play when they ignore a move)
  flee: (m, L, a) => {
    const P = m.player;
    let sx = 0, sz = 0;
    for (const e of m.query(P.x, P.z, 10).slice()) if (!e.dead) (sx += e.x - P.x), (sz += e.z - P.z);
    // (and back towards the middle near the edge)
    const c = Math.hypot(P.x, P.z) > 26 ? 3 : 0;
    go(a, -sx - (c * P.x) / 10, -sz - (c * P.z) / 10);
  },
  // to and fro across the arena, east and west (a move left undone: no loop, nothing touched on purpose)
  pace: (m, L, a) => go(a, Math.sin(m.t * 0.9) > 0 ? 1 : -1, 0),
  // the move's own way to play it (each move's play(m, a), when it has one)
  move: (m, L, a) => {
    if (L && L.mv && L.state === 4 && L.mv.play) L.mv.play(m, a, go);
    else go(a, 0, 0);
  }
};

// how many shader programs the renderer holds (a new one in the middle of a battle is a freeze)
export const programs = () => (app().renderer.info.programs || []).length;

// on a fresh page: the battle loads and draws a while, then the move opens and runs to its end, drawing every
// frame; the shader programs the move added (none, or the move builds a shader in the middle of a fight)
export async function shaders(id, pol = pol0) {
  const a = app();
  a.loop = realLoop();
  a.paused = false;
  Object.assign(a.save, { ctlSeen: 99, autoPick: true, noShake: true });
  a.input.move = () => ({ x: 0, z: 0 });
  a.startMission(id, {});
  await new Promise((r) => setTimeout(r, 600));
  a.loop = () => {};
  const m = a.mission, L = m.landmark, R = a.renderer;
  m.need = 1e9; // (no level-up: a new weapon's first shader is not the move's)
  const step = () => {
    if (m.phase === 'play') a.paused = false;
    m.hp = m.stats.maxHp;
    a.update(1 / 30);
    a.render();
  };
  for (let s = 0; s < 60; s++) step();
  const keys = () => R.info.programs.map((p) => p.cacheKey);
  const before = new Set(keys()), n0 = R.info.programs.length;
  L.cool = 0;
  L.c = 1;
  let seen = false;
  for (let s = 0; s < 30 * 30; s++) {
    if (pol) pol(m, L, a);
    step();
    if (L.state) seen = true;
    if (seen && L.state === 0) break;
    if (s % 30 === 0) await new Promise((r) => setTimeout(r, 0));
  }
  const added = R.info.programs.filter((p) => !before.has(p.cacheKey));
  return { id, move: L.move, before: n0, after: R.info.programs.length, added: added.map((p) => p.cacheKey.slice(0, 160)) };
}
const pol0 = (m, L, a) => pol.move(m, L, a);
