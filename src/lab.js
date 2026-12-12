// The Weapon Lab: a quiet arena with training dummies, to try every weapon and Fire style before a run.
// - A ring of dummies (the stage's own foes and one brute) that never hurt the hero, are shoved by
//   blows and walk back to their place, and come back a moment after they fall.
// - A panel: each weapon's level (from none to its last, then evolved), each passive's, the hero (any
//   the player has: the lab starts again with them, the same weapons kept), the Fire style, the damage
//   done a second (and by which weapons), clear all, and the way out.
// - Nothing counts: no level-ups, no drops, no crystals, no quests, no run in the stats. It never ends
//   by itself; the hero leaves from the panel (or the pause menu).
// - Trials (data.js LAB_TRIALS): one a weapon, at its last level and alone, the dummies back up in
//   their places: break so many in TRIAL_S seconds (only that weapon's own blows count). Each pays its
//   rubies once, all of them a bonus; the weapons tried before come back after it.
// It plays as a special stage (special.js asks it: update, director, onKill, check, text, progress).
import { MISSIONS, WEAPONS, PASSIVES, HEROES, weaponBars, LAB_TRIALS, TRIAL_S, TRIAL_PAY } from './data.js';
import { FIRE_STYLES, FIRE_ORDER, fireStyleOf } from './firefx.js';
import { TAU, wbarsMarkup } from './util.js';

const RING = 7, RESPAWN = 1.2, WINDOW = 3, READY = 1.5;
// The twelve trials before Harp Strings (2026-12-12). The bonus for winning every trial is paid once, ever: a ruby claim
// 'lab:ALL' marks it. Players who had already won these twelve were paid then, and are marked at their next trial ('lab:SEEN'
// says that look was taken), so a trial added later does not pay the bonus again.
const FIRST_TRIALS = ['bolt', 'halo', 'pulse', 'arc', 'spire', 'spear', 'chakram', 'meteor', 'frost', 'mine', 'wisp', 'gravity'];
const fmt = (v) => Math.round(v).toLocaleString('en-GB');
const esc = (v) => String(v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

// the stage the lab is set in, as a battle of its own: the stage's arena and foes, nothing else
export function labDef(id) {
  const M = MISSIONS[id] || MISSIONS.E1;
  const w0 = (M.waves && M.waves[0]) || { mix: { scaleling: 1 } };
  return {
    ...M, name: 'Weapon Lab', goal: 'Try your weapons and Fire styles', brief: 'Training dummies, and every weapon to try.',
    mode: 'lab', obj: { type: 'lab' }, events: [], waves: [{ t: 0, rate: 0, mix: w0.mix }], mini: undefined, raiders: 0, portals: undefined, gift: undefined,
  };
}

export function makeLab(m) {
  return new WeaponLab(m);
}

class WeaponLab {
  constructor(m) {
    this.m = m;
    m.lab = true;
    m.noSpawn = true;
    m.nextCache = Infinity; // (no Arms Cache)
    // nothing counts and nothing hurts: no experience, no drops, no damage to the hero
    m.gainXp = () => {};
    m.damagePlayer = () => {};
    const kill = m.kill.bind(m);
    m.kill = (e) => kill(e, false);
    this.queue = [];
    this.snaps = [];
    this.dps = 0;
    this.top = [];
    this.built = false;
    this.panel();
  }

  // the dummies: the stage's first foes in a ring, and a brute
  build() {
    this.built = true;
    const m = this.m, P = m.player;
    this.cx = P.x;
    this.cz = P.z;
    const mix = Object.keys((m.def.waves[0] || {}).mix || { scaleling: 1 });
    const kinds = [];
    for (let i = 0; i < 7; i++) kinds.push(mix[i % mix.length]);
    kinds.push('brute');
    kinds.forEach((type, i) => {
      const a = (i / kinds.length) * TAU;
      this.place(type, P.x + Math.cos(a) * RING, P.z + Math.sin(a) * RING);
    });
    // (the lab started again with another hero: the weapons and passives tried before come along)
    const keep = m.app.labPicks;
    if (keep) {
      m.app.labPicks = null;
      for (const k of Object.keys(m.weapons)) delete m.weapons[k];
      Object.assign(m.weapons, keep.weapons);
      for (const k of Object.keys(m.passives)) delete m.passives[k];
      Object.assign(m.passives, keep.passives);
      m.recalc();
      this.list();
    }
  }

  place(type, x, z) {
    const m = this.m;
    m.noSpawn = false;
    const e = m.spawn(type, x, z);
    m.noSpawn = true;
    if (!e) return;
    // (a dummy's strength is the first one's of its kind: a foe grows with the battle's time, a dummy
    // does not, so a trial is as hard after an hour in the lab as at once)
    const base = ((this.baseHp = this.baseHp || {})[type] = this.baseHp[type] || e.maxHp);
    e.lab = { type, x, z, base };
    e.speed = 0;
    e.dmg = 0;
    e.chargeCd = e.shootCd = 1e9;
    e.hp = e.maxHp = base * this.tough(type);
  }

  // how tough a dummy is: enough to take a moment of fire, so the meter reads (it still falls, so the
  // Fire style's break-up and the flying bodies show); in a trial, a foe's own strength, near enough
  tough(type) {
    return this.trial ? (type === 'brute' ? 4 : 1.5) : type === 'brute' ? 14 : 6;
  }

  // every dummy up again at its toughness, in its place (and the fallen ones back now)
  resetDummies() {
    const m = this.m;
    for (const e of m.enemies) if (e.lab && !e.dead) {
      e.hp = e.maxHp = e.lab.base * this.tough(e.lab.type);
      e.x = e.lab.x;
      e.z = e.lab.z;
    }
    for (const q of this.queue) this.place(q.type, q.x, q.z);
    this.queue = [];
  }

  director(dt) {
    const m = this.m;
    if (!this.built) this.build();
    for (const e of m.enemies) {
      if (e.dead || !e.lab) continue;
      // shoved by the blows, each walks back to its place
      e.x += (e.lab.x - e.x) * Math.min(1, dt * 1.6);
      e.z += (e.lab.z - e.z) * Math.min(1, dt * 1.6);
      e.leap = e.dive = e.charge = e.fire = null;
    }
    for (const q of this.queue) if (!q.done && m.clock >= q.at) {
      q.done = true;
      this.place(q.type, q.x, q.z);
    }
    this.queue = this.queue.filter((q) => !q.done);
  }

  onKill(e) {
    if (!e.lab) return;
    this.queue.push({ ...e.lab, at: this.m.clock + RESPAWN });
    // (a trial counts the dummies its weapon breaks, its own blows only)
    const T = this.trial;
    if (T && T.kind === 'break' && T.wait <= 0 && this.m.src === T.id) T.n++;
  }

  // ---------------------------------------------------------------- the trials
  startTrial(id) {
    const m = this.m, W = WEAPONS[id];
    if (!W || !LAB_TRIALS[id]) return;
    if (!this.built) this.build();
    // (what was being tried comes back after the trial)
    if (!this.trialKeep) this.trialKeep = { weapons: { ...m.weapons }, passives: { ...m.passives } };
    for (const k of Object.keys(m.weapons)) delete m.weapons[k];
    for (const k of Object.keys(m.passives)) delete m.passives[k];
    m.recalc();
    // (a moment to get ready, the weapon held back; then the clock)
    const G = LAB_TRIALS[id];
    this.trial = { id, kind: G.dmg ? 'dmg' : 'break', need: G.dmg || G.n, n: 0, t: TRIAL_S, wait: READY, d0: 0 };
    // the dummies up again, each in its place, and the hero in the middle
    this.resetDummies();
    if (this.cx !== undefined) {
      m.player.x = this.cx;
      m.player.z = this.cz;
    }
    this.last = null;
    // (on a phone the panel folds out of the way; its head shows the count)
    if (matchMedia('(max-width: 600px), (max-height: 500px)').matches && this.el) {
      this.el.classList.add('folded');
      const f = this.el.querySelector('#labFold');
      if (f) f.textContent = '+';
    }
    this.list();
  }

  trialStep(dt) {
    const T = this.trial, m = this.m;
    if (!T) return;
    if (T.wait > 0) {
      T.wait -= dt;
      if (T.wait <= 0) {
        m.weapons[T.id] = WEAPONS[T.id].max;
        m.recalc();
        T.d0 = m.dmgBy[T.id] || 0;
      }
      return;
    }
    T.t -= dt;
    // (a damage trial: the weapon's own damage since the clock began)
    if (T.kind === 'dmg') T.n = Math.floor((m.dmgBy[T.id] || 0) - T.d0);
    if (T.n >= T.need) this.endTrial(true);
    else if (T.t <= 0) this.endTrial(false);
  }

  // the trial is over (or called off): its pay, once, and the weapons tried before back
  endTrial(won, quiet) {
    const T = this.trial, m = this.m, app = m.app, S = app.save;
    if (!T) return;
    this.trial = null;
    let pay = 0, first = false;
    if (won) {
      S.labWins = S.labWins || [];
      if (!S.labWins.includes(T.id)) {
        const C = S.rubyClaims;
        if (!C.includes('lab:SEEN')) {
          C.push('lab:SEEN');
          if (FIRST_TRIALS.every((k) => S.labWins.includes(k)) && !C.includes('lab:ALL')) C.push('lab:ALL');
        }
        first = true;
        S.labWins.push(T.id);
        pay = TRIAL_PAY.each;
        if (!C.includes('lab:ALL') && Object.keys(LAB_TRIALS).every((k) => S.labWins.includes(k))) {
          C.push('lab:ALL');
          pay += TRIAL_PAY.all;
        }
        S.rubies += pay;
        if (app.saveNow) app.saveNow();
      }
    }
    this.resetDummies();
    const keep = this.trialKeep;
    this.trialKeep = null;
    if (keep) {
      for (const k of Object.keys(m.weapons)) delete m.weapons[k];
      Object.assign(m.weapons, keep.weapons);
      for (const k of Object.keys(m.passives)) delete m.passives[k];
      Object.assign(m.passives, keep.passives);
      m.recalc();
    }
    if (quiet) return this.list();
    this.last = { id: T.id, kind: T.kind, won, n: T.n, need: T.need, pay, first };
    const name = esc(WEAPONS[T.id].name);
    if (won) {
      const all = pay > TRIAL_PAY.each;
      app.ui.toast(`<b>TRIAL PASSED</b> · ${name}${pay ? ` · +${pay} <b class="ic-rub">♦</b>` : ''}${all ? ' · every trial passed!' : ''}`, 3);
      if (app.sfx) app.sfx.play(first ? 'rare' : 'level');
    } else app.ui.toast(`${name}: ${fmt(T.n)} of ${fmt(T.need)}${T.kind === 'dmg' ? ' damage' : ''}. Try again!`, 2.5);
    this.list();
  }

  update(dt) {
    const m = this.m;
    m.hp = m.stats.maxHp;
    this.trialStep(dt);
    // the meter: the damage done over the last three seconds, a second, and by which weapons
    this.snapT = (this.snapT || 0) - dt;
    if (this.snapT <= 0) {
      this.snapT = 0.25;
      this.snaps.push({ t: m.clock, by: { ...m.dmgBy } });
      while (this.snaps.length > 2 && m.clock - this.snaps[1].t >= WINDOW) this.snaps.shift();
      const a = this.snaps[0], span = Math.max(0.25, m.clock - a.t);
      const d = Object.keys(m.dmgBy).map((k) => [k, ((m.dmgBy[k] || 0) - (a.by[k] || 0)) / span]).filter(([, v]) => v > 0.5).sort((x, y) => y[1] - x[1]);
      this.dps = d.reduce((s, [, v]) => s + v, 0);
      this.top = d.slice(0, 3);
      this.show();
    }
  }

  check() {}
  text() {
    const T = this.trial;
    if (T) return WEAPONS[T.id].name.toUpperCase() + ' TRIAL  ·  ' + (T.wait > 0 ? 'GET READY' : (T.kind === 'dmg' ? fmt(T.n) + ' / ' + fmt(T.need) + ' DAMAGE' : T.n + ' / ' + T.need + ' BROKEN') + '  ·  ' + Math.max(0, T.t).toFixed(1) + ' S');
    return 'WEAPON LAB  ·  ' + Math.round(this.dps) + ' DAMAGE A SECOND';
  }
  progress() {
    return { label: 'The Weapon Lab', v: 0 };
  }

  // ---------------------------------------------------------------- the panel
  panel() {
    const m = this.m, app = m.app;
    document.getElementById('labPanel')?.remove();
    const el = document.createElement('div');
    el.id = 'labPanel';
    el.innerHTML = `<div class="lab-head"><b>⚗<span class="lab-name"> WEAPON LAB</span></b><span class="lab-mini" id="labMini"></span><button class="lab-fold" id="labFold" aria-label="Fold or open the panel">–</button></div>
      <div class="lab-body"><div class="lab-dps"><em id="labDps">0</em><small>damage a second</small><div class="lab-top" id="labTop"></div></div>
      <button class="lab-fire" id="labFire"></button>
      <div class="lab-tabs" id="labTabs"><button data-tab="w">Weapons</button><button data-tab="p">Passives</button><button data-tab="h">Hero</button><button data-tab="t">Trials</button></div>
      <div class="lab-list" id="labList"></div>
      <div class="lab-btns"><button id="labClear">Clear all</button><button class="go" id="labLeave">Leave the lab</button></div></div>`;
    (document.getElementById('ui') || document.body).appendChild(el);
    this.el = el;
    // (on a phone it starts folded: open it covered half the screen; folded, its head still shows
    // the damage a second)
    if (matchMedia('(max-width: 600px), (max-height: 500px)').matches) el.classList.add('folded');
    const foldMark = () => (el.querySelector('#labFold').textContent = el.classList.contains('folded') ? '+' : '–');
    foldMark();
    const tapOn = (id, fn) => {
      const b = el.querySelector('#' + id);
      if (b) b.onclick = (ev) => {
        ev.stopPropagation();
        fn();
      };
    };
    tapOn('labFold', () => {
      el.classList.toggle('folded');
      foldMark();
    });
    tapOn('labFire', () => {
      const S = app.save, i = FIRE_ORDER.indexOf(fireStyleOf(S.armsStyle));
      S.armsStyle = FIRE_ORDER[(i + 1) % FIRE_ORDER.length];
      m.applyFireStyle();
      if (app.saveNow) app.saveNow();
      this.list();
    });
    tapOn('labClear', () => {
      if (this.trial) this.endTrial(false, true);
      for (const k of Object.keys(m.weapons)) delete m.weapons[k];
      for (const k of Object.keys(m.passives)) delete m.passives[k];
      m.weapons.bolt = 1;
      m.recalc();
      this.list();
    });
    tapOn('labLeave', () => app.quitMission());
    this.tab = 'w';
    el.querySelectorAll('#labTabs [data-tab]').forEach((b) => (b.onclick = (ev) => {
      ev.stopPropagation();
      this.tab = b.dataset.tab;
      this.list();
    }));
    this.list();
  }

  // the panel's list: the weapons (none, 1 to the last, then evolved), the passives (none to the
  // last), or the heroes the player has
  list() {
    const m = this.m, app = m.app, S = app.save, box = this.el && this.el.querySelector('#labList');
    if (!box) return;
    const st = FIRE_STYLES[fireStyleOf(S.armsStyle)] || {};
    this.el.querySelector('#labFire').innerHTML = `Fire style: <b>${esc(st.name || '')}</b> ›`;
    this.el.querySelectorAll('#labTabs [data-tab]').forEach((b) => b.classList.toggle('sel', b.dataset.tab === this.tab));
    if (this.tab === 'h') {
      const cur = m.heroDef.id;
      box.innerHTML = Object.values(HEROES).map((H) => {
        const have = S.heroes.includes(H.id);
        return `<button class="lhero ${H.id === cur ? 'sel' : ''}" data-hero="${H.id}" ${have && H.id !== cur ? '' : 'disabled'} style="--c:${H.color}"><i>${have ? '★' : '🔒'}</i><span>${esc(H.name)}</span><small>${H.id === cur ? 'in the lab' : have ? esc(H.title || '') : 'not yet yours'}</small></button>`;
      }).join('');
      box.querySelectorAll('[data-hero]').forEach((b) => (b.onclick = (ev) => {
        ev.stopPropagation();
        if (b.disabled) return;
        // (the lab again with this hero: what was tried comes along)
        app.labPicks = this.trialKeep || { weapons: { ...m.weapons }, passives: { ...m.passives } };
        S.hero = b.dataset.hero;
        if (app.saveNow) app.saveNow();
        app.startLab(m.id);
      }));
      return;
    }
    if (this.tab === 't') return this.trialList(box);
    const passive = this.tab === 'p', T = passive ? PASSIVES : WEAPONS, have = passive ? m.passives : m.weapons;
    box.innerHTML = Object.entries(T).map(([id, W]) => {
      const lv = have[id] || 0, top = !passive && W.evo ? W.max + 1 : W.max;
      const label = lv > W.max ? 'EVO' : lv ? String(lv) : '–';
      // (a weapon in use shows its bars at its level: damage, rate, reach)
      const bars = !passive && lv ? wbarsMarkup(weaponBars(id, lv, lv)) : '';
      return `<div class="lrow ${lv ? 'on' : ''}" data-w="${id}"><i style="color:${W.color}">${W.icon}</i><span>${esc(lv > W.max && W.evo ? W.evo.name : W.name)}</span><button data-d="-1" ${lv ? '' : 'disabled'}>−</button><b>${label}</b><button data-d="1" ${lv >= top ? 'disabled' : ''}>+</button>${bars}</div>`;
    }).join('');
    box.querySelectorAll('.lrow button').forEach((b) => (b.onclick = (ev) => {
      ev.stopPropagation();
      if (this.trial) this.endTrial(false, true);
      const id = b.closest('.lrow').dataset.w, W = T[id], top = !passive && W.evo ? W.max + 1 : W.max;
      const lv = Math.max(0, Math.min(top, (have[id] || 0) + +b.dataset.d));
      if (lv) have[id] = lv;
      else delete have[id];
      m.recalc();
      this.list();
    }));
  }

  // the trials: each weapon's challenge, passed or not, and the one running
  trialList(box) {
    const S = this.m.app.save, won = S.labWins || [], ids = Object.keys(LAB_TRIALS), T = this.trial, L = this.last;
    const head = `<p class="ltr-head">${won.length} of ${ids.length} passed · <b>+${TRIAL_PAY.each} <b class="ic-rub">♦</b></b> each, once${won.length < ids.length ? ` · all of them: <b>+${TRIAL_PAY.all} <b class="ic-rub">♦</b></b> more` : ' · all done!'}</p>`;
    const res = L ? `<p class="ltr-last ${L.won ? 'ok' : ''}">${L.won ? '✓ Passed' : '✗ ' + fmt(L.n) + ' of ' + fmt(L.need) + (L.kind === 'dmg' ? ' damage' : '')} · ${esc(WEAPONS[L.id].name)}${L.pay ? ` · +${L.pay} <b class="ic-rub">♦</b>` : ''}</p>` : '';
    box.innerHTML = head + res + ids.map((id) => {
      const W = WEAPONS[id], done = won.includes(id), on = T && T.id === id;
      return `<div class="ltrial ${done ? 'done' : ''} ${on ? 'on' : ''}"><i style="color:${W.color}">${W.icon}</i><span><b>${esc(W.name)}</b><small>${LAB_TRIALS[id].dmg ? 'Deal ' + fmt(LAB_TRIALS[id].dmg) + ' damage' : 'Break ' + LAB_TRIALS[id].n + ' dummies'} in ${TRIAL_S} s · level ${W.max}, alone</small></span><button data-trial="${id}">${on ? 'Stop' : done ? '✓ Again' : 'Start'}</button></div>`;
    }).join('');
    box.querySelectorAll('[data-trial]').forEach((b) => (b.onclick = (ev) => {
      ev.stopPropagation();
      const id = b.dataset.trial;
      if (this.trial && this.trial.id === id) return this.endTrial(false, true);
      if (this.trial) this.endTrial(false, true);
      this.startTrial(id);
    }));
  }

  show() {
    const el = this.el;
    if (!el || !el.isConnected) return;
    const d = el.querySelector('#labDps');
    if (d) d.textContent = Math.round(this.dps).toLocaleString('en-GB');
    const mini = el.querySelector('#labMini');
    const T = this.trial;
    if (mini) mini.textContent = T ? (T.wait > 0 ? 'Ready' : `${T.kind === 'dmg' ? fmt(T.n) : T.n}/${T.kind === 'dmg' ? fmt(T.need) : T.need}`) : Math.round(this.dps).toLocaleString('en-GB') + '/s';
    const t = el.querySelector('#labTop');
    if (t) {
      const html = this.top.map(([k, v]) => {
        const W = WEAPONS[k];
        return `<span><i style="color:${W ? W.color : '#9fb3d4'}">${W ? W.icon : '·'}</i>${esc(W ? W.name : k === 'fling' ? 'Knock-ons' : k)} ${Math.round(v)}</span>`;
      }).join('');
      if (t._h !== html) t.innerHTML = t._h = html;
    }
  }
}
