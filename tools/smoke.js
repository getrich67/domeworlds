// The smoke test: every stage of the game is opened and played for a while, and any error it
// throws, in a step of play or in drawing it, is reported. Run it on the local server before a push,
// so nothing breaks unseen as worlds are added. Dev only:
//   const T = await import('/tools/smoke.js');
//   const r = await T.run();              // every stage, 60 s of play each
//   const r = await T.run({ only: ['V2'], secs: 120 });
// r.failed lists the stages that threw (their first errors); r.rows has every stage. The hero cannot
// die (so the stage runs its whole time), nobody steers, and level-ups are picked for you. Your save
// is put back as it was at the end, and the dome map comes back.
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export async function run({ secs = 60, only = null, dt = 1 / 20, drawEvery = 20 } = {}) {
  // (only on the local server: there the save never reaches an account, and no stats are sent, so
  // 48 make-believe runs cannot land in the funnel or on a player's cloud save)
  if (!/^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname)) throw new Error('smoke.js runs on the local server only');
  const a = window.__dw.app;
  const { MISSIONS } = await import('../src/data.js');
  const ids = only || Object.keys(MISSIONS);
  const saved = JSON.parse(JSON.stringify(a.save));
  const realLoop = Object.getPrototypeOf(a).loop.bind(a), realReport = a.reportError, realMove = a.input.move;
  let errs = [];
  const take = (e, where) => errs.push({ where, msg: String((e && e.message) || e), at: ((e && e.stack) || '').split('\n').slice(1, 3).map((s) => s.trim()).join(' ← ') });
  a.reportError = (e) => take(e, 'frame');
  const onErr = (ev) => take(ev.error || ev.message, 'async');
  const onRej = (ev) => take(ev.reason, 'promise');
  addEventListener('error', onErr);
  addEventListener('unhandledrejection', onRej);
  a.input.move = () => ({ x: 0, z: 0 });
  const rows = [];
  for (const id of ids) {
    errs = [];
    const t0 = performance.now();
    let m = null, step = 0;
    try {
      Object.assign(a.save, { autoPick: true, autoUlt: true, ctlSeen: 99 });
      a.loop = realLoop;
      a.startMission(id, {});
      await sleep(300);
      a.loop = () => {};
      m = a.mission;
      if (m) m.vault = null; // (the Astral Vault's star stops play until a tap)
      const n = Math.round(secs / dt);
      for (step = 0; step < n && m && !m.done; step++) {
        if (m.phase === 'play' || m.phase === undefined) a.paused = false;
        if (m.stats && m.hp < m.stats.maxHp) m.hp = m.stats.maxHp;
        try {
          a.update(dt);
        } catch (e) {
          take(e, 'update');
        }
        if (step % drawEvery === 0) {
          try {
            a.render();
          } catch (e) {
            take(e, 'render');
          }
          await sleep(0);
        }
        if (errs.length > 5) break;
      }
    } catch (e) {
      take(e, 'start');
    }
    rows.push({ id, name: (MISSIONS[id] || {}).name, ok: !errs.length, t: m ? Math.round(m.t) : 0, ended: !!(m && m.done), ms: Math.round(performance.now() - t0), errors: errs.slice(0, 3) });
    a.ui.hide('results');
    a.resultsShown = false;
  }
  // put everything back: the save as it was, the real controls and loop, the dome map
  removeEventListener('error', onErr);
  removeEventListener('unhandledrejection', onRej);
  a.reportError = realReport;
  a.input.move = realMove;
  for (const k of Object.keys(a.save)) if (!(k in saved)) delete a.save[k];
  Object.assign(a.save, saved);
  a.saveNow();
  a.loop = realLoop;
  a.paused = false;
  try {
    a.goOverworld();
  } catch (e) { /* the page can be reloaded */ }
  requestAnimationFrame(a.loop);
  const failed = rows.filter((r) => !r.ok);
  return { stages: rows.length, failed, rows };
}
