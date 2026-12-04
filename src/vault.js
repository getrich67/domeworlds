// The Astral Vault. Now and then a star falls into a battle. Reach it within fifteen seconds and a
// wormhole takes the hero to a vault of sealed star-orbs: a game of keys and nerve. Every orb opened
// shows how many voids touch it; open a void and the vault closes, taking back half of what was
// found there. Bank whenever you like. The battle waits, frozen, until the hero comes back through
// the wormhole to the very spot they left. Crystals are common in the vault; rubies are rare, and
// blue rubies (spent on the Ark's astral upgrades) rarer still.
import * as THREE from 'three';
import { glow, rand, TAU } from './util.js';
import { WEAPONS, THEMES } from './data.js';
import * as Save from './save.js';

const SIZE = 4, STAY = 15;

// Every stage has its vault, and each vault is as deep as its stage: the level is the stage's tier
// plus two for Hard and four for Nightmare (Giza on Normal is 1, Mars's canyon on Nightmare 10).
// The deeper the level, the more voids hide among the orbs, and the richer what the others hold.
export function vaultLevel(m) {
  return Math.max(1, (m.def.tier || 1) + 2 * (m.diffIdx || 0));
}
function prizes(lv) {
  const k = 1 + 0.25 * (lv - 1), cry = Math.round(15 * k), cry2 = Math.round(40 * k);
  // w: how often; max: at most so many on one board
  return [
  // (short: the word on the opened orb itself, under its icon; label: in the list of finds)
    { id: 'cry', w: 30, v: cry, label: `+${cry} ◆`, short: `+${cry}`, icon: '◆', col: '#58e6ff' },
    { id: 'cry2', w: 12, v: cry2, label: `+${cry2} ◆`, short: `+${cry2}`, icon: '◆', col: '#8ff0ff' },
    { id: 'heal', w: 10, label: 'Full health', short: 'Health', icon: '✚', col: '#ff8fb0' },
    { id: 'weapon', w: 12, label: 'Weapon +1', short: 'Weapon', icon: '✦', col: '#ffd27a' },
    { id: 'skill', w: 10, label: 'A free skill', short: 'Skill', icon: '✧', col: '#b8ffb0' },
    { id: 'armor', w: 6, label: 'Astral armour', short: 'Armour', icon: '⛨', col: '#9fd8ff', max: 1 },
    { id: 'ruby', w: 4 + lv * 0.6, v: 1, label: '+1 ♦', short: '+1', icon: '♦', col: '#ff6a85', max: 2 },
    { id: 'ruby3', w: 1 + lv * 0.3, v: 3, label: '+3 ♦', short: '+3', icon: '♦', col: '#ff3a5c', max: 1 },
    { id: 'blue', w: 2 + lv * 0.4, label: '+1 blue ruby', short: 'Blue', icon: '♦', col: '#4fb2ff', max: lv >= 8 ? 2 : 1 },
  ];
}

// every stage has one (not the Daily, Endless, the Boss Rush or the Crystal Vault, which are
// challenges rather than stages, nor the first battle's surge)
export function eligible(m) {
  return !m.def.mode && !m.def.inStar && !m.opts.surge && !m.opts.trialHero; // (a trial run pays crystals only; a star's trials have none)
}

export class AstralVault {
  constructor(m, R) {
    this.m = m;
    this.R = R;
    this.state = 'wait'; // wait | falling | here | gone | inside | done
    this.frozen = false;
    this.lv = vaultLevel(m);
    this.voids = this.lv >= 8 ? 5 : this.lv >= 4 ? 4 : 3;
    // the stage's own colour tints its vault
    const th = THEMES[m.def.theme] || {};
    this.tint = '#' + new THREE.Color(th.accent ?? 0xb48cff).getHexString();
    // the star falls in every stage, well before the stage's boss comes (when the stage says when)
    const o = m.def.obj || {}, bossAt = o.type === 'boss' ? o.at : o.time && o.boss ? o.time : null;
    let at = rand(35, 80);
    if (bossAt) at = Math.min(at, Math.max(14, bossAt - 18));
    this.at = at;
  }

  // ---------------------------------------------------------------- the falling star
  update(dt) {
    const m = this.m, P = m.player;
    if (this.state === 'wait') {
      const B = m.boss;
      if (m.t >= this.at && !(B && !B.dead) && !m.duel && !P.dead) this.drop();
      return;
    }
    if (this.state !== 'falling' && this.state !== 'here') return;
    this.t += dt;
    const g = this.g;
    this.gem.rotation.y += dt * 2.2;
    this.gem.rotation.x += dt * 0.9;
    if (this.state === 'falling') {
      const k = Math.min(1, this.t / 1.1);
      g.position.y = 30 + (1.5 - 30) * k * k;
      this.beamMat.opacity = 0.15 + k * 0.3;
      if (k >= 1) {
        this.state = 'here';
        this.t = 0;
        m.rings.spawn(g.position.x, g.position.z, 3.2, 0xb48cff, 0.7);
        m.particles.burst(g.position.x, 0.6, g.position.z, 0xd8c8ff, 30, 7, 0.2, 0.7, 3);
        m.shake = Math.max(m.shake, 0.3);
        m.app.sfx.play('rare');
      }
      return;
    }
    this.left -= dt;
    g.position.y = 1.5 + Math.sin(this.t * 3) * 0.15;
    const blink = this.left < 4 ? 0.55 + 0.45 * Math.sin(this.t * 18) : 1;
    this.gemMat.color.copy(this.gemCol).multiplyScalar(blink);
    this.beamMat.opacity = (0.35 + Math.sin(this.t * 4) * 0.1) * blink;
    this.ring.scale.setScalar(1 + ((this.t * 0.9) % 1) * 1.4);
    this.ringMat.opacity = 0.8 * (1 - ((this.t * 0.9) % 1));
    if (this.left <= 0) return this.vanish();
    if (Math.hypot(P.x - g.position.x, P.z - g.position.z) < 1.8 && !P.dead) this.enter();
  }

  drop() {
    const m = this.m, P = m.player;
    let x = 0, z = 0;
    for (let i = 0; i < 12; i++) {
      const a = Math.random() * TAU;
      x = P.x + Math.cos(a) * 9;
      z = P.z + Math.sin(a) * 9;
      if (Math.hypot(x, z) < this.R - 3) break;
    }
    if (Math.hypot(x, z) > this.R - 3) {
      const k = (this.R - 3) / Math.hypot(x, z);
      x *= k;
      z *= k;
    }
    const g = new THREE.Group();
    g.position.set(x, 30, z);
    this.gemCol = glow(0xe6dcff, 3.2);
    this.gemMat = new THREE.MeshBasicMaterial({ color: this.gemCol.clone() });
    this.gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.55, 0), this.gemMat);
    this.gem.scale.set(1, 1.5, 1);
    g.add(this.gem);
    const halo = new THREE.Mesh(new THREE.IcosahedronGeometry(0.9, 1), new THREE.MeshBasicMaterial({ color: glow(0x8a6aff, 1.4), transparent: true, opacity: 0.25, blending: THREE.AdditiveBlending, depthWrite: false }));
    g.add(halo);
    m.scene.add(g);
    // a pillar of starlight from the sky, and a ring on the ground where it lands
    this.beamMat = new THREE.MeshBasicMaterial({ color: glow(0xb48cff, 1.8), transparent: true, opacity: 0.15, blending: THREE.AdditiveBlending, depthWrite: false });
    this.beam = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.6, 40, 12, 1, true), this.beamMat);
    this.beam.position.set(x, 20, z);
    m.scene.add(this.beam);
    this.ringMat = new THREE.MeshBasicMaterial({ color: glow(0xd8c8ff, 2.2), transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
    this.ring = new THREE.Mesh(new THREE.RingGeometry(1.5, 1.7, 48).rotateX(-Math.PI / 2), this.ringMat);
    this.ring.position.set(x, 0.06, z);
    m.scene.add(this.ring);
    this.g = g;
    this.state = 'falling';
    this.t = 0;
    this.left = STAY;
    m.app.ui.banner('A STAR HAS FALLEN', 'Reach it in 15 seconds: it opens the Astral Vault', 2.6);
    m.app.sfx.play('whoosh');
  }

  clearStar() {
    for (const o of [this.g, this.beam, this.ring]) {
      if (!o) continue;
      this.m.scene.remove(o);
      o.traverse((x) => {
        if (x.geometry) x.geometry.dispose();
        if (x.material) x.material.dispose();
      });
    }
    this.g = this.beam = this.ring = null;
  }

  vanish() {
    const m = this.m, p = this.g.position;
    m.particles.burst(p.x, p.y, p.z, 0xb48cff, 20, 5, 0.2, 0.6, 2);
    this.clearStar();
    this.state = 'gone';
    m.app.ui.toast('The star faded back into the sky', 2.5);
  }

  // ---------------------------------------------------------------- into the vault
  enter() {
    const m = this.m, S = m.app.save;
    this.clearStar();
    this.state = 'inside';
    this.frozen = true;
    m.player.invuln = 3;
    m.app.sfx.play('portal');
    // keys: three, one more for a big tally, one more for a minute untouched, and the Ark's Star Keys
    // (a deep vault, level 6 and up, gives one more: it hides more voids)
    const deep = this.lv >= 6 ? 1 : 0;
    this.keys = 3 + deep + (m.kills >= 100 ? 1 : 0) + (m.t - (m.hurtAt || 0) >= 60 ? 1 : 0) + (S.astral.keys || 0);
    this.why = [deep ? '+1 for a deep vault' : '', m.kills >= 100 ? '+1 for 100 foes' : '', m.t - (m.hurtAt || 0) >= 60 ? '+1 for a minute untouched' : '', S.astral.keys ? `+${S.astral.keys} Star ${S.astral.keys > 1 ? 'Keys' : 'Key'}` : ''].filter(Boolean);
    this.keys0 = this.keys; // (the key pips: one for each key you came in with)
    this.cells = this.makeBoard();
    this.voidsSet = false;
    this.found = [];
    this.over = false;
    wormhole(m.app, true, () => this.showBoard());
  }

  makeBoard() {
    const used = {}, cells = [], all = prizes(this.lv);
    for (let i = 0; i < SIZE * SIZE; i++) {
      const pool = all.filter((p) => !p.max || (used[p.id] || 0) < p.max);
      let r = Math.random() * pool.reduce((s, p) => s + p.w, 0), pick = pool[0];
      for (const p of pool) {
        r -= p.w;
        if (r <= 0) {
          pick = p;
          break;
        }
      }
      used[pick.id] = (used[pick.id] || 0) + 1;
      cells.push({ prize: pick, void: false, open: false });
    }
    return cells;
  }

  // the voids are placed on the first touch, never under it (the first orb is always safe)
  placeVoids(safe) {
    const free = this.cells.map((_, i) => i).filter((i) => i !== safe);
    for (let k = 0; k < this.voids; k++) {
      const j = free.splice(Math.floor(Math.random() * free.length), 1)[0];
      this.cells[j].void = true;
    }
    this.voidsSet = true;
  }

  around(i) {
    const x = i % SIZE, y = Math.floor(i / SIZE);
    let n = 0;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      if (!dx && !dy) continue;
      const X = x + dx, Y = y + dy;
      if (X < 0 || Y < 0 || X >= SIZE || Y >= SIZE) continue;
      if (this.cells[Y * SIZE + X].void) n++;
    }
    return n;
  }

  showBoard() {
    let el = document.getElementById('vault');
    if (!el) {
      el = document.createElement('div');
      el.id = 'vault';
      el.className = 'vaultfx';
      document.getElementById('ui').appendChild(el);
    }
    el.style.setProperty('--vc', this.tint);
    // a jewel case: a dark glass panel with fine gold lines, a serif title, the keys as gold pips,
    // sealed orbs of night glass with a star asleep inside each
    el.innerHTML = `<div class="vsky"></div><div class="vpanel">
      <small class="vtop">THE ASTRAL VAULT · ${this.m.def.name.toUpperCase()}</small><h2>Open the star-orbs</h2>
      <div class="vlevel"><span>Level <b>${this.lv}</b></span><i></i><span><b>${this.voids}</b> voids hidden</span>${this.lv >= 4 ? '<i></i><span>richer prizes</span>' : ''}</div>
      <div class="vkeys" id="vKeys"></div>
      <div class="vgrid" id="vGrid">${this.cells.map((_, i) => `<button class="vorb" data-i="${i}" aria-label="Sealed orb"><i class="vglint"></i></button>`).join('')}</div>
      <div class="vfound" id="vFound"></div>
      <p class="vhint">Each orb you open counts the voids that touch it. Open a void and the vault closes, taking back half of your finds. Bank whenever you like.</p>
      <button class="vbank" id="vBank">Bank &amp; return</button></div>`;
    el.classList.remove('hidden');
    void el.offsetWidth;
    el.classList.add('on');
    // (once it has faded in, the battle under it stops being drawn: main.js render)
    setTimeout(() => { if (this.state === 'inside') this.boardOn = true; }, 400);
    el.querySelectorAll('.vorb').forEach((b) => (b.onclick = () => this.open(+b.dataset.i)));
    document.getElementById('vBank').onclick = () => this.leave(false);
    this.refresh();
  }

  refresh() {
    const keys = document.getElementById('vKeys');
    if (keys) {
      const all = Math.max(this.keys0 || 0, this.keys), pips = Array.from({ length: all }, (_, k) => `<i class="${k < this.keys ? '' : 'used'}"></i>`).join('');
      keys.innerHTML = `<span class="vk-l">Keys</span><span class="vk-pips">${pips}</span><b>${this.keys}</b>${this.why.length ? `<small>${this.why.join(' · ')}</small>` : ''}`;
    }
    const f = document.getElementById('vFound');
    if (f) f.innerHTML = this.found.length ? this.found.map((p) => `<span style="--c:${p.col}"><i>${p.icon}</i>${p.label}</span>`).join('') : '<em>Nothing found yet</em>';
    const bank = document.getElementById('vBank');
    if (bank) bank.classList.toggle('pulse', this.keys <= 0 && !this.over);
  }

  open(i) {
    const c = this.cells[i];
    if (this.over || c.open || this.keys <= 0) return;
    if (!this.voidsSet) this.placeVoids(i);
    this.keys--;
    c.open = true;
    const b = document.querySelector(`.vorb[data-i="${i}"]`);
    const app = this.m.app;
    if (c.void) {
      // the void: half of what was found here is lost
      this.over = true;
      const lose = Math.floor(this.found.length / 2);
      for (let k = 0; k < lose; k++) this.found.splice(Math.floor(Math.random() * this.found.length), 1);
      if (b) {
        b.className = 'vorb void';
        b.innerHTML = '<i class="vring"></i><b>VOID</b>';
      }
      app.sfx.play('hurt');
      this.refresh();
      const h = document.querySelector('#vault .vhint');
      if (h) h.textContent = lose ? `The void took ${lose} of your finds. The vault is closing…` : 'The void! The vault is closing…';
      setTimeout(() => this.leave(true), 1600);
      return;
    }
    this.found.push(c.prize);
    const n = this.around(i);
    if (b) {
      b.className = 'vorb open';
      b.style.setProperty('--c', c.prize.col);
      b.innerHTML = `<i class="vglint"></i><b class="vi">${c.prize.icon}</b><span>${c.prize.short || c.prize.label}</span>${n ? `<em class="vn n${Math.min(3, n)}">${n}</em>` : ''}`;
      b.setAttribute('aria-label', `${c.prize.label}, ${n} ${n === 1 ? 'void' : 'voids'} near`);
    }
    app.sfx.play(c.prize.id === 'blue' || c.prize.id.startsWith('ruby') ? 'rare' : 'crystal');
    this.refresh();
  }

  // ---------------------------------------------------------------- back to the battle
  leave(voided) {
    if (this.state !== 'inside') return;
    this.state = 'done';
    this.over = true;
    const m = this.m, S = m.app.save;
    const got = this.found.slice();
    for (const p of got) this.give(p);
    S.astral.seen = (S.astral.seen || 0) + 1;
    Save.save();
    this.boardOn = false; // (the battle is drawn again, under the fading board and the wormhole)
    const el = document.getElementById('vault');
    if (el) {
      el.classList.remove('on');
      setTimeout(() => el.classList.add('hidden'), 400);
    }
    wormhole(m.app, false, () => {
      this.frozen = false;
      m.player.invuln = Math.max(m.player.invuln, 2.5);
      const sum = got.length ? got.map((p) => p.label).join(' · ') : voided ? 'The void took everything' : 'You left with nothing';
      m.app.ui.banner(voided ? 'THE VOID CLOSED THE VAULT' : 'BACK FROM THE VAULT', sum, 3);
      m.rings.spawn(m.player.x, m.player.z, 4, 0xb48cff, 0.7);
    });
  }

  give(p) {
    const m = this.m, S = m.app.save;
    if (p.id === 'cry' || p.id === 'cry2') m.crystalsGot += p.v;
    else if (p.id === 'heal') m.hp = m.stats.maxHp;
    else if (p.id === 'skill') m.pendingLevels++;
    else if (p.id === 'armor') {
      m.vaultArmor = 0.75; // a quarter less damage for the rest of the stage
      m.recalc();
    } else if (p.id === 'ruby') m.rubiesGot += 1;
    else if (p.id === 'ruby3') m.rubiesGot += 3;
    else if (p.id === 'blue') S.blue = (S.blue || 0) + 1;
    else if (p.id === 'weapon') {
      const ids = Object.keys(m.weapons).filter((id) => WEAPONS[id] && m.weapons[id] < WEAPONS[id].max);
      if (ids.length) m.weapons[ids[Math.floor(Math.random() * ids.length)]]++;
      else m.crystalsGot += 25; // every weapon is already at its peak: crystals instead
    }
  }

  dispose() {
    this.clearStar();
    const el = document.getElementById('vault');
    if (el) el.remove();
    const w = document.getElementById('wormhole');
    if (w) w.remove();
  }
}

// ---------------------------------------------------------------- the wormhole
// Streaks of starlight rush past from a turning centre (inward: into the vault, ending in a violet
// flash; outward: back to the battle, the flash fading to show it again). Drawn on its own canvas
// over everything, by its own clock (the battle is frozen meanwhile).
function wormhole(app, inward, done) {
  let cv = document.getElementById('wormhole');
  if (!cv) {
    cv = document.createElement('canvas');
    cv.id = 'wormhole';
    document.getElementById('game').appendChild(cv);
  }
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const W = (cv.width = Math.round(innerWidth * dpr)), H = (cv.height = Math.round(innerHeight * dpr));
  cv.style.display = 'block';
  const x = cv.getContext('2d'), cx = W / 2, cy = H / 2, R = Math.hypot(W, H) / 2;
  const N = 220, st = Array.from({ length: N }, () => ({ a: Math.random() * TAU, r: Math.random(), v: 0.6 + Math.random() * 1.4, h: 250 + Math.random() * 60, l: 60 + Math.random() * 30 }));
  const DUR = 1.35;
  const t0 = performance.now();
  const frame = (now) => {
    const t = Math.min(1, (now - t0) / 1000 / DUR);
    const k = inward ? t : 1 - t; // how deep in the tunnel
    x.fillStyle = `rgba(8, 3, 24, ${0.25 + k * 0.6})`;
    x.fillRect(0, 0, W, H);
    const twist = t * 2.4 * (inward ? 1 : -1);
    x.lineCap = 'round';
    for (const s of st) {
      const r = ((s.r + t * s.v * 1.6) % 1) ** 2 * R, len = (0.04 + k * 0.18) * R * s.v;
      const a = s.a + twist * (1 - s.r);
      x.strokeStyle = `hsla(${s.h}, 90%, ${s.l}%, ${0.35 + k * 0.6})`;
      x.lineWidth = (1 + k * 2.5) * dpr;
      x.beginPath();
      x.moveTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
      x.lineTo(cx + Math.cos(a) * (r + len), cy + Math.sin(a) * (r + len));
      x.stroke();
    }
    // the mouth of the tunnel, and the flash at its end
    const g = x.createRadialGradient(cx, cy, 0, cx, cy, R * (0.15 + k * 0.5));
    g.addColorStop(0, `rgba(255, 250, 255, ${0.3 + k * 0.6})`);
    g.addColorStop(0.4, `rgba(180, 140, 255, ${0.2 + k * 0.4})`);
    g.addColorStop(1, 'rgba(60, 20, 140, 0)');
    x.fillStyle = g;
    x.fillRect(0, 0, W, H);
    const flash = inward ? Math.max(0, (t - 0.75) / 0.25) : Math.max(0, 1 - t / 0.35);
    if (flash > 0) {
      x.fillStyle = `rgba(236, 226, 255, ${flash * 0.95})`;
      x.fillRect(0, 0, W, H);
    }
    if (t < 1) requestAnimationFrame(frame);
    else {
      if (inward) {
        // hold the violet until the vault is drawn over it, then let it go
        done();
        setTimeout(() => (cv.style.display = 'none'), 250);
      } else {
        cv.style.display = 'none';
        done();
      }
    }
  };
  requestAnimationFrame(frame);
  if (app.flash && !inward) app.flash(0.6);
}
