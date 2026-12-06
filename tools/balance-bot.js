// A balance bot: plays a stage the way a player does, with real damage, so a new chapter can be
// measured against the one before it. Dev only: run in the browser on the local server.
//   const B = await import('/tools/balance-bot.js');
//   const r = await B.run('V2', 'lyra');            // one run
//   const t = await B.table(['L1','V1'], ['lyra'], 3); // several, summed up
// It kites the swarm (circling round it rather than straight into a wall), steps out of red
// circles, attack lanes and incoming shots, uses the Light Step when cornered, Gather when the
// ground is full of light, fires the ultimate itself, picks level-ups like the auto-pick option,
// stands in a tower's light, closes in on vents and relays, frees a rescue's captives, and takes
// one revive, as a player can.
// Profiles: what the Ark holds for a player who has reached the chapter.
const PROFILES = {
  fresh: { hp: 0, power: 0, magnet: 0, reroll: 0, luck: 0 },
  typical: { hp: 3, power: 3, magnet: 2, reroll: 1, luck: 1 },
  // (a player who has climbed Ascensions a while: the Ark full)
  veteran: { hp: 5, power: 5, magnet: 5, reroll: 3, luck: 3 },
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function steer(m, mv) {
  const P = m.player, B = m.boss, R = 38;
  let fx = 0, fz = 0, tx = 0, tz = 0, threat = 0;
  for (const e of m.enemies) {
    if (e.dead || e.under) continue;
    const dx = P.x - e.x, dz = P.z - e.z, d2 = dx * dx + dz * dz;
    if (d2 > 64) continue;
    const d = Math.sqrt(d2) || 0.1, w = ((8 - d) / 8) ** 2 * (e.fixed ? 0.2 : 1);
    fx += (dx / d) * w;
    fz += (dz / d) * w;
    threat += w;
  }
  // circle round the swarm instead of backing straight away from it
  if (threat > 0) {
    const l = Math.hypot(fx, fz) || 1;
    tx = (fx / l) * 0.8 - (fz / l) * 0.6;
    tz = (fz / l) * 0.8 + (fx / l) * 0.6;
    fx = tx * Math.min(3, threat) * 1.4;
    fz = tz * Math.min(3, threat) * 1.4;
  }
  if (B && B.active && !B.dead) {
    const dx = P.x - B.x, dz = P.z - B.z, d = Math.hypot(dx, dz) || 0.1;
    if (d < 8) {
      fx += (dx / d) * (8 - d) * 0.8;
      fz += (dz / d) * (8 - d) * 0.8;
    }
    // the Overseer's mind-spears: out of their marks
    for (const S of B.spears || []) {
      if (S.hit) continue;
      const sx = P.x - S.x, sz = P.z - S.z, sd = Math.hypot(sx, sz) || 0.1;
      if (sd < 3.2) {
        fx += (sx / sd) * 6;
        fz += (sz / sd) * 6;
      }
    }
    // the Mourning Engine's pull: run against it (and Light Step away if close when its heart bursts)
    const PL = B.act && B.act.type === 'pull' ? B.act : null;
    if (PL && d < PL.r + 1) {
      fx += (dx / d) * 6;
      fz += (dz / d) * 6;
      if (d < 5.5 && PL.t > PL.warm + PL.dur - 0.4 && !(m.dashCd > 0)) m.dash();
    }
    // the Magister: out of the circle where it will step through, and out of its gates' lanes
    const ST = B.act && B.act.type === 'step' ? B.act : null;
    if (ST && !ST.moved) {
      const sx = P.x - ST.x, sz = P.z - ST.z, sd = Math.hypot(sx, sz) || 0.1;
      if (sd < 5) {
        fx += (sx / sd) * 6;
        fz += (sz / sd) * 6;
      }
    }
    for (const g of m.gateList || []) {
      if (g.fired) continue;
      const ax = Math.sin(g.face), az = Math.cos(g.face), px = P.x - g.x, pz = P.z - g.z;
      const along = px * ax + pz * az, across = px * az - pz * ax;
      if (along > -1 && along < 14 && Math.abs(across) < 1.6) {
        const s = across >= 0 ? 1 : -1;
        fx += az * s * 5;
        fz += -ax * s * 5;
      }
    }
    // the Broker's Belt: out of its three lanes while they are still red
    const A = B.act && B.act.type === 'belt' ? B.act : null;
    if (A && A.t < A.warm + A.fire) {
      const ax = Math.sin(A.ang), az = Math.cos(A.ang), px = P.x - A.x, pz = P.z - A.z;
      const along = px * ax + pz * az, across = px * az - pz * ax;
      if (along > -1 && along < A.len) {
        // the nearest lane, and which way is out of it
        let best = null;
        for (let i = -1; i <= 1; i++) if (!best || Math.abs(across - i * A.gap) < Math.abs(best.d)) best = { d: across - i * A.gap };
        if (Math.abs(best.d) < A.w / 2 + 0.9) {
          const s = best.d >= 0 ? 1 : -1;
          fx += az * s * 7;
          fz += -ax * s * 7;
        }
      }
    }
  }
  // a hunter's snare: keep off it
  for (const S of m.snares || []) {
    if (S.sprung) continue;
    const sx = P.x - S.x, sz = P.z - S.z, sd = Math.hypot(sx, sz) || 0.1;
    if (sd < 2.2) {
      fx += (sx / sd) * 3;
      fz += (sz / sd) * 3;
    }
  }
  // a binders' chain: keep off its line
  const BN = m.binders || [];
  if (m.chainOn && BN[0] && BN[1]) {
    const a = BN[0], b = BN[1], vx = b.x - a.x, vz = b.z - a.z, L2 = vx * vx + vz * vz || 1;
    const k = Math.max(0, Math.min(1, ((P.x - a.x) * vx + (P.z - a.z) * vz) / L2));
    const ox = P.x - (a.x + vx * k), oz = P.z - (a.z + vz * k), od = Math.hypot(ox, oz) || 0.1;
    if (od < 2.4) {
      fx += (ox / od) * 4;
      fz += (oz / od) * 4;
    }
  }
  // red circles on the ground (meteors, acid, sunspots, burrowers): out of them
  for (const h of m.twists.hazards) {
    const hx = P.x - h.x, hz = P.z - h.z, hd = Math.hypot(hx, hz) || 0.1;
    if (hd < h.r + 1.2) {
      fx += (hx / hd) * 5;
      fz += (hz / hd) * 5;
    }
  }
  // shots coming in
  for (const b of m.ebullets) {
    const bx = P.x - b.x, bz = P.z - b.z, bd = Math.hypot(bx, bz);
    if (bd > 3.5 || bd < 0.01) continue;
    const toward = -(bx * b.vx + bz * b.vz);
    if (toward > 0) continue; // moving away
    const sp = Math.hypot(b.vx, b.vz) || 1;
    // step across its path
    fx += (-b.vz / sp) * Math.sign(bx * -b.vz / sp + bz * b.vx / sp || 1) * 1.5;
    fz += (b.vx / sp) * Math.sign(bx * -b.vz / sp + bz * b.vx / sp || 1) * 1.5;
  }
  // the stage's objective: a tower's light, a vent or relay, a gate
  const T = m.objTarget ? m.objTarget() : null;
  if (T) {
    const ox = T.x - P.x, oz = T.z - P.z, od = Math.hypot(ox, oz) || 0.1;
    if (T.prog && T.ice) {
      // a rescue pod: close by it (it frees within 2.2) until the captive is out
      const k = od > 1.2 ? Math.min(4, (od - 1.2) * 1.5) : 0;
      fx = fx * (od < 2.2 ? 0.5 : 0.35) + (ox / od) * k;
      fz = fz * (od < 2.2 ? 0.5 : 0.35) + (oz / od) * k;
    } else if (m.echoes) {
      // an echo: well inside its ring (3.4) until it is free
      const k = od > 1.6 ? Math.min(4, (od - 1.6) * 1.5) : 0;
      fx = fx * (od < 3.4 ? 0.5 : 0.35) + (ox / od) * k;
      fz = fz * (od < 3.4 ? 0.5 : 0.35) + (oz / od) * k;
    } else if (m.towers && T.awake) {
      const want = 2.6; // well inside the circle (4.2)
      const k = od > want ? Math.min(4, (od - want) * 1.5) : 0;
      fx = fx * (od < 4 ? 0.5 : 0.3) + (ox / od) * k;
      fz = fz * (od < 4 ? 0.5 : 0.3) + (oz / od) * k;
    } else {
      // (a vent or relay to hit; a tower not yet awake: stay near it and fight)
      const want = m.towers ? 8 : 5;
      const k = od > want + 1 ? Math.min(2.5, (od - want) * 0.5) : od < want - 1 ? -1 : 0;
      fx += (ox / od) * k;
      fz += (oz / od) * k;
    }
  } else {
    // the light on the ground, a little (levels matter), when nothing presses
    if (threat < 0.5) {
      let best = null, bd = 49;
      for (const p of m.pickups) {
        if (p.done) continue;
        const d2 = (p.x - P.x) ** 2 + (p.z - P.z) ** 2;
        if (d2 < bd) {
          bd = d2;
          best = p;
        }
      }
      if (best) {
        const d = Math.sqrt(bd) || 0.1;
        fx += ((best.x - P.x) / d) * 0.8;
        fz += ((best.z - P.z) / d) * 0.8;
      }
    }
  }
  // Antares's flares: while the sky burns, into the shade just behind the nearest solid thing, as a player does
  const FL = m.flares;
  if (FL && (FL.state === 1 || FL.state === 2) && !FL.inShade(P.x, P.z)) {
    let best = null, bd = 1e9;
    for (const c of FL.casters) {
      const sx = c.x + FL.d.x * (c.r + 1.6), sz = c.z + FL.d.y * (c.r + 1.6), d2 = (sx - P.x) ** 2 + (sz - P.z) ** 2;
      if (d2 < bd) {
        bd = d2;
        best = [sx, sz];
      }
    }
    if (best) {
      const d = Math.sqrt(bd) || 0.1;
      fx = fx * 0.3 + ((best[0] - P.x) / d) * 6;
      fz = fz * 0.3 + ((best[1] - P.z) / d) * 6;
    }
  }
  // the wall
  const r = Math.hypot(P.x, P.z);
  if (r > R - 9) {
    fx -= (P.x / r) * (r - (R - 9)) * 0.6;
    fz -= (P.z / r) * (r - (R - 9)) * 0.6;
  }
  const l = Math.hypot(fx, fz);
  if (l < 0.15) {
    // nothing to do: a slow walk round the middle
    mv.x = (P.z / (r || 1)) * 0.6;
    mv.z = (-P.x / (r || 1)) * 0.6;
  } else {
    mv.x = fx / Math.max(1, l);
    mv.z = fz / Math.max(1, l);
  }
  // cornered or standing in a red circle about to fall: the Light Step
  let near = 99;
  for (const e of m.enemies) if (!e.dead && !e.under) near = Math.min(near, Math.hypot(e.x - P.x, e.z - P.z));
  const inHaz = m.twists.hazards.some((h) => Math.hypot(P.x - h.x, P.z - h.z) < h.r && h.t > h.delay - 0.35);
  // (held in a snare: a Light Step breaks free)
  if ((near < 1.1 || inHaz || m.rootT > 0) && !(m.dashCd > 0)) m.dash();
  if (m.pickups.length > 30 && !(m.gatherCd > 0)) m.gather();
}

// one run: { stage, hero, won, t, death1 (when the first death came, if one did), level, kills, hpLow }
export async function run(stage, hero, { profile = 'typical', diff = 0, asc = 0, maxT = 420, dt = 1 / 30, road = 'light', mastery = 0 } = {}) {
  const a = window.__dw.app, S = a.save;
  const keep = { ark: { ...S.ark }, hero: S.hero, heroes: [...S.heroes], autoPick: S.autoPick, autoUlt: S.autoUlt, stars: { ...S.stars }, align: { ...(S.align || {}) }, mastery: { ...(S.mastery || {}) } };
  S.ark = { ...PROFILES[profile] };
  // (no hero mastery in a measured run, unless asked for, and the run's experience is not kept)
  S.mastery = mastery ? { [hero]: mastery } : {};
  // (no star's gift in a measured run; in a star's last trial the bot takes the road it is given)
  S.align = {};
  a.botRoad = road;
  // (the controls card of a new save opens on a timer and holds the game: a run that met it stood
  // still for good, and counted as lost at 0:00)
  keep.ctlSeen = S.ctlSeen;
  S.ctlSeen = 99;
  if (!S.heroes.includes(hero)) S.heroes.push(hero);
  S.hero = hero;
  S.autoPick = true;
  S.autoUlt = true;
  a.selDiff = diff;
  a.loop = Object.getPrototypeOf(a).loop.bind(a);
  a.startMission(stage, { diff, asc });
  await sleep(600);
  a.loop = () => {};
  const m = a.mission, P = m.player, mv = { x: 0, z: 0 };
  // (no Astral Vault: its falling star stops the battle until a player taps, and the bot would walk in)
  m.vault = null;
  const realMove = a.input.move;
  a.input.move = () => mv;
  let death1 = null, hpLow = 1, steps = 0, cause = null;
  while (steps++ < maxT / dt) {
    // (a star's trial knows how it is played: its own steering, or the usual when it says so)
    if (m.phase === 'play' && !(m.twist && m.twist.botSteer && m.twist.botSteer(mv) !== false) && !(m.special && m.special.botSteer && m.special.botSteer(mv) !== false)) steer(m, mv);
    if (m.phase === 'play') a.paused = false;
    a.update(dt);
    hpLow = Math.min(hpLow, m.hp / m.stats.maxHp);
    if (m.done || a.resultsShown) {
      if (!m.done.won && death1 === null) {
        // the one revive a player gets (and what took the first life: the last hit, the most damage)
        death1 = Math.round(m.t);
        const most = Object.entries(m.takenBy || {}).sort((x, y) => y[1] - x[1])[0];
        cause = { last: m.lastHit && m.lastHit.by, most: most && most[0] + ' ' + Math.round(most[1]), lvl: m.level, towers: m.towersLit, echoes: m.echoesFreed };
        m.revive();
        a.resultsShown = false;
        a.paused = false;
        a.ui.hide('results');
        continue;
      }
      break;
    }
    if (steps % 600 === 0) await sleep(0); // (let the page breathe)
  }
  const out = { stage, hero, won: !!(m.done && m.done.won), t: Math.round(m.t), death1, cause, level: m.level, kills: m.kills, hpLow: Math.round(hpLow * 100), boss: m.boss ? Math.round((m.boss.hp / m.boss.max) * 100) : null, rescued: m.twists.podTotal ? m.twists.rescued : undefined };
  a.input.move = realMove;
  a.ui.hide('results');
  Object.assign(S, { ark: keep.ark, hero: keep.hero, heroes: keep.heroes, autoPick: keep.autoPick, autoUlt: keep.autoUlt, stars: keep.stars, align: keep.align, mastery: keep.mastery });
  a.botRoad = null;
  S.ctlSeen = keep.ctlSeen;
  return out;
}

// several runs of each stage with each hero: wins, first deaths, and how long it took
export async function table(stages, heroes, n = 3, opts = {}) {
  const rows = [];
  for (const st of stages) {
    for (const h of heroes) {
      const rs = [];
      for (let i = 0; i < n; i++) rs.push(await run(st, h, opts));
      rows.push({
        stage: st, hero: h, runs: n,
        wins: rs.filter((r) => r.won).length,
        cleanWins: rs.filter((r) => r.won && r.death1 === null).length,
        deaths: rs.map((r) => r.death1).filter((x) => x !== null),
        t: Math.round(rs.reduce((s, r) => s + r.t, 0) / n),
        lvl: Math.round(rs.reduce((s, r) => s + r.level, 0) / n),
        hpLow: Math.round(rs.reduce((s, r) => s + r.hpLow, 0) / n),
        bossLeft: rs.map((r) => r.boss),
        rescued: rs[0].rescued !== undefined ? rs.map((r) => r.rescued) : undefined,
      });
    }
  }
  return rows;
}
