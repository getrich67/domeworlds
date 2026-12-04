// The Weapon Lab: a quiet arena with training dummies, to try every weapon and Fire style before a run.
// - A ring of dummies (the stage's own foes and one brute) that never hurt the hero, are shoved by
//   blows and walk back to their place, and come back a moment after they fall.
// - A panel: each weapon's level (from none to its last, then evolved), the Fire style, the damage
//   done a second (and by which weapons), clear all, and the way out.
// - Nothing counts: no level-ups, no drops, no crystals, no quests, no run in the stats. It never ends
//   by itself; the hero leaves from the panel (or the pause menu).
// It plays as a special stage (special.js asks it: update, director, onKill, check, text, progress).
import { MISSIONS, WEAPONS } from './data.js';
import { FIRE_STYLES, FIRE_ORDER, fireStyleOf } from './firefx.js';
import { TAU } from './util.js';

const RING = 7, RESPAWN = 1.2, WINDOW = 3;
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
    const mix = Object.keys((m.def.waves[0] || {}).mix || { scaleling: 1 });
    const kinds = [];
    for (let i = 0; i < 7; i++) kinds.push(mix[i % mix.length]);
    kinds.push('brute');
    kinds.forEach((type, i) => {
      const a = (i / kinds.length) * TAU;
      this.place(type, P.x + Math.cos(a) * RING, P.z + Math.sin(a) * RING);
    });
  }

  place(type, x, z) {
    const m = this.m;
    m.noSpawn = false;
    const e = m.spawn(type, x, z);
    m.noSpawn = true;
    if (!e) return;
    e.lab = { type, x, z };
    e.speed = 0;
    e.dmg = 0;
    e.chargeCd = e.shootCd = 1e9;
    // (tough enough to take a moment of fire, so the meter reads; it still falls, so the Fire style's
    // break-up and the flying bodies show)
    e.hp = e.maxHp = e.maxHp * (type === 'brute' ? 14 : 6);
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
    if (e.lab) this.queue.push({ ...e.lab, at: this.m.clock + RESPAWN });
  }

  update(dt) {
    const m = this.m;
    m.hp = m.stats.maxHp;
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
    el.innerHTML = `<div class="lab-head"><b>⚗ WEAPON LAB</b><span class="lab-mini" id="labMini"></span><button class="lab-fold" id="labFold" aria-label="Fold or open the panel">–</button></div>
      <div class="lab-body"><div class="lab-dps"><em id="labDps">0</em><small>damage a second</small><div class="lab-top" id="labTop"></div></div>
      <button class="lab-fire" id="labFire"></button>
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
      for (const k of Object.keys(m.weapons)) delete m.weapons[k];
      m.weapons.bolt = 1;
      m.recalc();
      this.list();
    });
    tapOn('labLeave', () => app.quitMission());
    this.list();
  }

  // the weapons, each with its level: none, 1 to its last, then evolved
  list() {
    const m = this.m, box = this.el && this.el.querySelector('#labList');
    if (!box) return;
    const st = FIRE_STYLES[fireStyleOf(m.app.save.armsStyle)] || {};
    this.el.querySelector('#labFire').innerHTML = `Fire style: <b>${esc(st.name || '')}</b> ›`;
    box.innerHTML = Object.entries(WEAPONS).map(([id, W]) => {
      const lv = m.weapons[id] || 0, top = W.evo ? W.max + 1 : W.max;
      const label = lv > W.max ? 'EVO' : lv ? String(lv) : '–';
      return `<div class="lrow ${lv ? 'on' : ''}" data-w="${id}"><i style="color:${W.color}">${W.icon}</i><span>${esc(lv > W.max && W.evo ? W.evo.name : W.name)}</span><button data-d="-1" ${lv ? '' : 'disabled'}>−</button><b>${label}</b><button data-d="1" ${lv >= top ? 'disabled' : ''}>+</button></div>`;
    }).join('');
    box.querySelectorAll('.lrow button').forEach((b) => (b.onclick = (ev) => {
      ev.stopPropagation();
      const id = b.closest('.lrow').dataset.w, W = WEAPONS[id], top = W.evo ? W.max + 1 : W.max;
      const lv = Math.max(0, Math.min(top, (m.weapons[id] || 0) + +b.dataset.d));
      if (lv) m.weapons[id] = lv;
      else delete m.weapons[id];
      m.recalc();
      this.list();
    }));
  }

  show() {
    const el = this.el;
    if (!el || !el.isConnected) return;
    const d = el.querySelector('#labDps');
    if (d) d.textContent = Math.round(this.dps).toLocaleString('en-GB');
    const mini = el.querySelector('#labMini');
    if (mini) mini.textContent = Math.round(this.dps).toLocaleString('en-GB') + '/s';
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
