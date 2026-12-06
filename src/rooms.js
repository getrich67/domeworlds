// Live rooms: friends play the same stage at the same moment (lightworkers-rooms, PROTOCOL.md).
// - Race: three minutes, the highest score wins (the Daily Challenge's score). Every phone fights its
//   own swarm; the room only passes positions and scores, five times a second, so the others show as
//   glowing ghosts with their names, and a live ranking runs at the top.
// - Raid (co-op): everyone fights the same boss, whose health is shared: each player's blows are added
//   up by the room. A teammate who falls can be lifted again with a teammate's light.
// - Fair power (the host's choice): every hero starts at its base strength (no Ark, gifts or mastery),
//   so a new friend can beat a veteran. Open: everything the players have earned counts.
// - Friends (a signed-in player): the players you follow, who is in a room now (Join), and invites.
// - Emotes, the podium and a rematch; each room keeps its last results, and this device its own.
// - What a race pays (the Arena too): the crystals picked up in it, a bonus for the place (1st +30,
//   2nd +20, 3rd +12, else +6; a raid won +25), and its count toward the day's quests. An Arena race
//   also gives rank points (Bronze to Crystal: data.js ARENA_RANKS; a new rank pays once).
// The room server: rooms.thelightworkers.co.uk (local tests: wrangler dev on localhost:8787).
import * as THREE from 'three';
import { MISSIONS, HEROES, BOSSES, WORLDS, dailyScore, ARENA_PTS, ARENA_RANKS, ARENA_STAR, arenaRank, RANK_LOOKS, ARENA_CUPS, arenaWeek, cupTier, DAILY_MODS } from './data.js';
import { arenaBadge, cupBadge } from './util.js';
import * as Models from './models.js';
import * as Quests from './quests.js';

const LOCAL = /^(localhost|127\.0\.0\.1|192\.168\.)/.test(location.hostname);
// (on a test machine only: localStorage dw.roomsPort points the game at a test room server on another port)
const LOCAL_PORT = (() => {
  try {
    const p = LOCAL && localStorage.getItem('dw.roomsPort');
    return /^\d{4,5}$/.test(p || '') ? p : '8787';
  } catch (e) {
    return '8787';
  }
})();
const HTTP = LOCAL ? `http://${location.hostname === '127.0.0.1' || location.hostname.startsWith('192.168.') ? location.hostname : 'localhost'}:${LOCAL_PORT}` : 'https://rooms.thelightworkers.co.uk';
const WSU = HTTP.replace(/^http/, 'ws');
const STATS = 'https://stats.thelightworkers.co.uk';
export const ROOM_COLS = ['#6fe7ff', '#ffd27a', '#c8a8ff', '#ff8fb0', '#7dffb2', '#ff9a5a'];
const EMOTES = ['👋 Hi!', 'GG', '🔥', '😂', '❤', 'Wow!', 'Help!', 'Watch this'];
const RACE_S = 180, RAID_S = 240;
// the Arena: a race on this phone alone against bots (see arena below)
const BOT_NAMES = ['Vega', 'Orrin', 'Lumen', 'Kestrel', 'Sable', 'Juno', 'Tycho', 'Rhea', 'Altair', 'Nyx'];
const BOT_SKILL = [0.8, 0.95, 1.07];
const PLACE_PAY = [30, 20, 12], PLACE_ELSE = 6, RAID_WIN_PAY = 25;
// a team race (rooms server v1.7): two sides, Sun and Moon; everyone on the winning side gets TEAM_WIN_PAY, a draw
// TEAM_DRAW_PAY each, the other side PLACE_ELSE (a full winning side of three earns about what a race's top three do)
export const TEAM = { s: { name: 'Sun', icon: '☀', col: '#ffc94a' }, m: { name: 'Moon', icon: '☾', col: '#a9c4ff' } };
const TEAM_WIN_PAY = 20, TEAM_DRAW_PAY = 12;
// what each kind of room is called: the lobby's toggle and title, the line under it, an invite, a friend in one
const MODE_WORDS = {
  race: { seg: '⚔ Race', title: '⚔ Race', what: '3 minutes, highest score wins', sub: '3-minute race', invite: 'race', busy: 'In a race' },
  raid: { seg: '✦ Raid', title: '✦ Co-op raid', what: 'One shared boss, lift each other up', line: 'one shared boss', sub: 'co-op raid', invite: 'a co-op raid', busy: 'In a raid' },
  teams: { seg: '☀☾ Teams', title: '☀☾ Team race', what: '3 minutes in two teams, the higher team total wins', sub: '3-minute team race', invite: 'a team race', busy: 'In a team race' },
};
const words = (mode) => MODE_WORDS[mode] || MODE_WORDS.race;
// a team race's totals from its rows (or the live ranking): each side's sum and size (a player who left still counts,
// with the score they had), and the score shown for it, an uneven side's total scaled to the other side's size. The
// winner is found by cross-multiplying (sum × the other side's size), so no rounding decides it; '' is a draw
export function teamTotals(rows) {
  const T = { s: { sum: 0, n: 0, score: 0 }, m: { sum: 0, n: 0, score: 0 } };
  for (const r of rows) if (T[r.tm]) {
    T[r.tm].sum += r.sc || 0;
    T[r.tm].n++;
  }
  const N = Math.max(T.s.n, T.m.n);
  for (const k of ['s', 'm']) T[k].score = T[k].n ? Math.round((T[k].sum * N) / T[k].n) : 0;
  const a = T.s.sum * Math.max(1, T.m.n), b = T.m.sum * Math.max(1, T.s.n);
  T.win = a > b ? 's' : b > a ? 'm' : '';
  T.uneven = !!(T.s.n && T.m.n && T.s.n !== T.m.n);
  return T;
}
const HIST_KEY = 'dw.roomHist';
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
// a button that answers a finger as soon as it lifts (on an iPhone a tap over the game does not always
// become a click), and a click too (a mouse, a keyboard); never twice for one tap
function tap(el, fn) {
  if (!el) return;
  let down = null, fired = 0;
  el.onpointerdown = (e) => (down = e.pointerType === 'mouse' ? null : { x: e.clientX, y: e.clientY });
  el.onpointerup = (e) => {
    if (!down || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 12) return;
    down = null;
    fired = performance.now();
    e.preventDefault();
    fn(e);
  };
  el.onclick = (e) => {
    if (performance.now() - fired < 700) return;
    fn(e);
  };
}
const showCode = (c) => (c && c.length === 6 ? c.slice(0, 3) + '-' + c.slice(3) : c || '');
const cleanCode = (c) => String(c || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);

// the stage a room plays, as a battle of its own: a race runs until the room's clock ends it; a raid
// brings the stage's boss (or the mothership) at 40 s, its health shared by the room
export function roomDef(stage, mode) {
  const base = MISSIONS[stage];
  if (!base) return null;
  if (mode === 'raid') {
    const boss = (base.obj && base.obj.boss) || 'mothership';
    return { ...base, mini: undefined, obj: { type: 'boss', at: 40, boss, arrive: 'THE RAID BOSS ARRIVES IN', label: (BOSSES[boss] || { name: 'The boss' }).name } };
  }
  return { ...base, mini: base.mini, obj: { type: 'survive', time: 99999 } };
}

export class Rooms {
  constructor(app) {
    this.app = app;
    this.ws = null;
    this.room = null;
    this.code = '';
    this.peers = new Map();
    this.clockOff = 0;
    this.myId = (() => {
      try {
        let id = localStorage.getItem('dw.roomId');
        if (!id) localStorage.setItem('dw.roomId', (id = Math.random().toString(36).slice(2, 12) + Math.random().toString(36).slice(2, 6)));
        return id;
      } catch (e) {
        return Math.random().toString(36).slice(2, 14);
      }
    })();
    this.view = 'home'; // the lobby panel's page: home | room | history
    this.invSeen = new Set();
    // a link with ?room=CODE opens that room once the game has loaded
    const q = new URLSearchParams(location.search).get('room');
    if (q) setTimeout(() => this.openLobby(cleanCode(q)), 2500);
    // invites from friends, while the player is on the map (signed in, with a handle)
    setInterval(() => this.pollInvites(), 30000);
  }

  // ---------------------------------------------------------------- who I am
  handle() {
    const C = this.app.cloud;
    return C && C.state === 'signed' && C.handle ? C.handle : '';
  }
  myName() {
    return this.app.boardName ? this.app.boardName() : this.app.save.nick || 'Lightworker';
  }
  myHero() {
    const S = this.app.save;
    return S.heroes.includes(S.hero) ? S.hero : 'lyra';
  }
  now() {
    return Date.now() + this.clockOff;
  }
  // seconds left in a live race by the room's clock (null: the Arena, or no race on), for mission.roomLeft
  raceLeft() {
    const R = this.room;
    if (!R || R.local || !R.endAt || !this.racing) return null;
    return Math.max(0, (R.endAt - this.now()) / 1000);
  }
  // time is up while a level-up card or the pause menu holds the battle: they close, so the battle can end
  closeHolds() {
    const ui = this.app.ui;
    ui.hide('lvlup');
    ui.showPause(false);
    this.app.paused = false;
  }

  // ---------------------------------------------------------------- the server
  async http(path, body) {
    const r = await fetch(HTTP + path, body ? { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) } : {});
    if (!r.ok) throw new Error('rooms ' + r.status);
    return r.json();
  }

  // (open: the room is listed for every player to find, protocol v1.4; else only its code lets anyone in)
  async create(mode, stage, power, open) {
    try {
      const r = await this.http('/create', { game: 'dw', mode, stage, power, open: open === true });
      if (!r.code) throw new Error('no code');
      this.roomOpen = open === true; // (the room's own messages do not say; the game remembers)
      this.connect(r.code);
    } catch (e) {
      this.busy('The rooms could not be reached. Try again in a moment, or play solo.');
    }
  }

  connect(code) {
    this.leave(true);
    this.code = cleanCode(code);
    const q = new URLSearchParams({ id: this.myId, name: this.myName(), hero: this.myHero() });
    if (this.handle()) q.set('p', this.handle());
    let ws;
    try {
      ws = new WebSocket(`${WSU}/ws/${this.code}?${q}`);
    } catch (e) {
      return this.busy('The rooms could not be reached.');
    }
    this.ws = ws;
    this.opened = false;
    ws.onopen = () => (this.opened = true);
    ws.onmessage = (ev) => {
      let m;
      try {
        m = JSON.parse(ev.data);
      } catch (e) {
        return;
      }
      this.handle_(m);
    };
    ws.onclose = (ev) => {
      if (this.ws !== ws) return;
      this.ws = null;
      const why = { 4000: 'This room was opened in another tab or window.', 4001: 'That room is full (6 players).', 4002: 'That room is racing right now. Wait for the podium, then join.', 4004: 'There is no room with that code.' }[ev.code];
      if (why) this.busy(why);
      else if (!this.opened) this.busy('Rooms are busy today. Try again tomorrow, or play solo.');
      else if (this.room) {
        this.app.ui.toast('The room connection dropped', 3);
        if (this.app.mission && this.app.mission.room) this.app.mission.room.offline = true;
      }
      this.room = null;
      this.renderLobby();
    };
    this.ping = setInterval(() => this.send({ t: 'ping' }), 20000);
  }

  send(o) {
    if (this.room && this.room.local) return this.arenaSend(o);
    if (this.ws && this.ws.readyState === 1) this.ws.send(JSON.stringify(o));
  }

  leave(quiet) {
    clearInterval(this.ping);
    clearInterval(this.stTimer);
    clearInterval(this.botTimer);
    if (this.ws) {
      const w = this.ws;
      this.ws = null;
      try {
        w.close(1000);
      } catch (e) { /* gone */ }
    }
    this.room = null;
    this.bots = null;
    this.peers.clear();
    this.racing = false;
    this.clearHud();
    if (!quiet) this.renderLobby();
  }

  busy(msg) {
    this.msg = msg;
    this.renderLobby();
    this.app.ui.toast(msg, 4);
  }

  // ---------------------------------------------------------------- messages from the room
  handle_(m) {
    const mission = this.app.mission;
    switch (m.t) {
      case 'room': {
        const was = this.room;
        this.room = m;
        this.clockOff = m.now - Date.now();
        // (the other players' heroes, built on the map while the lobby is open, so a phone shows them remade)
        if (this.app.isMobile && m.players) this.app.wantLooks(m.players.filter((p) => p.id !== this.myId).map((p) => p.hero));
        this.msg = '';
        // a race was called: the countdown, then everyone's battle starts together
        if ((m.phase === 'count' || m.phase === 'race') && !this.racing && m.players.some((p) => p.id === this.myId)) this.startRace();
        // the host left mid-race and the room made this phone the host: it takes over the bots
        if (this.racing && was && was.host !== this.myId && m.host === this.myId && !this.bots && m.phase === 'race' && m.players.some((p) => p.bot)) this.takeBots();
        // a rematch: the battle's end is left behind, back to the lobby
        if (m.phase === 'lobby' && was && was.phase === 'done') this.backToLobby();
        this.renderLobby();
        break;
      }
      case 'st': {
        // (each update also gives their speed, from the one before: between updates the ghost runs on
        // at that speed, so a friend's run looks smooth rather than stopping and starting)
        const now = performance.now(), old = this.peers.get(m.id);
        let vx = 0, vz = 0;
        if (m.vx !== undefined) {
          vx = m.vx;
          vz = m.vz;
        } else if (old && !m.dead) {
          const gap = Math.min(0.6, Math.max(0.08, (now - old.got) / 1000));
          const k = old.vx !== undefined ? 0.6 : 1; // (a little smoothing, so one late update does not jolt it)
          vx = (old.vx || 0) * (1 - k) + ((m.x - old.x) / gap) * k;
          vz = (old.vz || 0) * (1 - k) + ((m.z - old.z) / gap) * k;
          if (Math.hypot(vx, vz) > 30) vx = vz = 0; // (a jump: a revive or a teleport, not a run)
        }
        this.peers.set(m.id, { ...m, got: now, vx, vz, emote: old && old.emote });
        break;
      }
      case 'emote':
        this.emoteShow(m.id, m.e);
        break;
      case 'boss':
        this.bossF = m.f;
        if (mission && mission.room) mission.roomBoss(m.f);
        break;
      case 'fell':
        if (m.id !== this.myId) this.fallenShow(m.id, true);
        break;
      case 'revive':
        this.fallenShow(m.to, false);
        if (m.to === this.myId && mission && mission.room) mission.roomRevive(this.nameOf(m.by));
        else this.app.ui.toast(`✦ ${esc(this.nameOf(m.by))} lifted ${esc(this.nameOf(m.to))} up again`, 2.5);
        break;
      case 'raidwin':
        if (mission && mission.room) mission.roomRaidWin();
        break;
      case 'raidlost':
        if (mission && mission.room) mission.lose('Every light in the raid went out');
        break;
      case 'result':
        clearInterval(this.botTimer);
        this.result = m;
        this.keepHistory(m);
        // (the room finished while this phone still raced, its tab hidden a while: the battle ends now, and
        // its podium comes again with the pay once the run is in, localEnd)
        if (!this.ended && mission && mission.room && mission.room.mode === 'race' && mission.phase === 'play') {
          if (this.app.paused) this.closeHolds();
          mission.win();
        }
        this.showPodium(m);
        break;
      case 'err':
        this.app.ui.toast(esc(m.msg), 3);
        break;
    }
  }

  nameOf(id) {
    const p = this.room && this.room.players.find((q) => q.id === id);
    return p ? p.name : 'A teammate';
  }
  colOf(id) {
    const p = this.room && this.room.players.find((q) => q.id === id);
    return ROOM_COLS[(p && p.col) || 0];
  }
  // a player's side in a team race ('s' Sun, 'm' Moon; '' in any other room)
  teamOf(id) {
    const p = this.room && this.room.mode === 'teams' && this.room.players.find((q) => q.id === id);
    return (p && TEAM[p.tm] && p.tm) || '';
  }
  isHost() {
    return this.room && this.room.host === this.myId;
  }

  // ---------------------------------------------------------------- the race (or raid) itself
  startRace() {
    const R = this.room;
    this.racing = true;
    this.result = null;
    this.ended = false;
    this.myRun = null;
    this.paid = null;
    this.peers.clear();
    this.app.ui.hide('roomP');
    const wait = Math.max(0, R.startAt - this.now());
    // the countdown over the map, then the battle
    let el = $('roomCount');
    if (!el) {
      el = document.createElement('div');
      el.id = 'roomCount';
      document.body.appendChild(el);
    }
    const tick = () => {
      const left = Math.ceil((this.room ? this.room.startAt - this.now() : 0) / 1000);
      el.textContent = left > 0 ? String(left) : 'GO!';
      el.classList.add('on');
      if (left > 0 && this.racing) setTimeout(tick, 200);
      else setTimeout(() => el.classList.remove('on'), 600);
    };
    tick();
    setTimeout(() => {
      if (!this.racing || !this.room) return;
      // (a team race is a race on each phone: the battle never needs to know the sides, only its label does)
      const mode = R.mode === 'teams' ? 'race' : R.mode;
      let def = roomDef(R.stage, mode);
      if (!def) return this.app.ui.toast('That stage is not in this version of the game', 3);
      // (an Arena race: this week's twist)
      if (R.local && R.mods) def = { ...def, mods: R.mods };
      this.app.startMission(R.stage, { def, diff: 0, asc: 0, room: { mode, team: R.mode === 'teams' ? this.teamOf(this.myId) : '', dur: mode === 'raid' ? RAID_S : RACE_S, fair: R.power === 'fair', bossMax: R.bossMax || 6000 * R.players.length, players: R.players.length } });
      if (!R.local) {
        clearInterval(this.botTimer);
        if (this.isHost()) this.roomBots(R);
        else this.bots = null;
      } else if (R.mods && DAILY_MODS[R.mods[0]]) {
        const T = DAILY_MODS[R.mods[0]];
        this.app.ui.toast(`This week's Arena: <b>${T.icon} ${T.name}</b> · ${T.desc}`, 3.5);
      }
      this.hud();
      clearInterval(this.stTimer);
      this.stTimer = setInterval(() => this.sendState(), 100);
    }, wait);
  }

  // five times a second: where I am, my health, my score
  sendState() {
    const m = this.app.mission;
    if (!m || !m.room) return;
    if (this.room && this.room.local) {
      this.botStep(m);
      return this.updateHud();
    }
    if (!this.ws) return;
    if (m.room.mode === 'race' && m.phase === 'play' && this.app.paused && !this.ended && this.raceLeft() === 0) this.closeHolds();
    if (this.bots && this.isHost()) this.botStep(m);
    const P = m.player;
    // (and how the hero moves: its speed, facing, run pace, lean and a dodge, so on the others'
    // screens it runs exactly as it does on this one)
    this.send({ t: 'st', x: +P.x.toFixed(2), z: +P.z.toFixed(2), hp: +Math.max(0, m.hp / m.stats.maxHp).toFixed(2), sc: m.score(), k: m.kills, lv: m.level, dead: !!(P.dead || m.roomFallen),
      vx: +(P.vx || 0).toFixed(2), vz: +(P.vz || 0).toFixed(2), yaw: +(P.yaw || 0).toFixed(2), mv: +(P.moving || 0).toFixed(2), ln: +(P.lean || 0).toFixed(2), ds: (m.dashT || 0) > 0 });
    // (a raid: the blows on the boss since the last time, as a share of this phone's boss)
    if (m.roomDmg > 0) {
      this.send({ t: 'bd', d: Math.min(2500, Math.round(m.roomDmg)) });
      m.roomDmg = 0;
    }
    this.updateHud();
  }

  // my battle is over (the clock, a win, or a fall in a race): the score goes in, the others play on
  localEnd(r) {
    if (this.ended) return;
    this.ended = true;
    this.myRun = r; // (what the podium pays: payRun)
    if (this.room && this.room.local) return this.arenaEnd(r);
    // (the room's result came first: its podium again, now with this run's pay)
    if (this.result) {
      clearInterval(this.stTimer);
      this.app.paused = true;
      this.app.resultsShown = true;
      return this.showPodium(this.result);
    }
    const m = this.app.mission;
    this.send({ t: 'end', sc: r.score || (m ? m.score() : 0), k: r.kills, lv: r.level, b: r.bossKills || 0, dead: !r.won });
    clearInterval(this.stTimer);
    if (this.bots && this.isHost()) this.botsOn();
    this.app.paused = true;
    this.app.resultsShown = true;
    let el = $('roomWait');
    if (!el) {
      el = document.createElement('div');
      el.id = 'roomWait';
      document.body.appendChild(el);
    }
    el.innerHTML = `<b>${r.won ? 'TIME!' : 'YOUR LIGHT FADES'}</b><p>Your score: <em>${r.score || 0}</em>. Waiting for the others…</p><div class="rw-watch" id="rwWatch"></div>`;
    el.classList.add('on');
    this.myScore = r.score || 0;
    this.waitT = setInterval(() => {
      this.updateHud();
      this.watchList();
    }, 500);
    this.watchList();
  }

  // ---------------------------------------------------------------- watching friends who still play
  // Each phone has only the others' place, health and score (their swarms are their own), so watching
  // is the camera following a friend's ghost round the arena, with their health, level and score.
  stillPlaying() {
    const now = performance.now();
    return (this.room ? this.room.players : []).filter((p) => p.id !== this.myId && !p.left).map((p) => ({ p, s: this.peers.get(p.id) })).filter(({ s }) => s && !s.dead && now - s.got < 3000);
  }

  watchList() {
    const box = $('rwWatch');
    if (!box) return;
    const live = this.stillPlaying();
    const key = live.map(({ p }) => p.id).join(',') + '|' + (this.watch || '');
    if (box._k !== key) {
      box._k = key;
      const i = live.findIndex(({ p }) => p.id === this.watch), W = live[i];
      // watching: one bar, ‹ the one watched (and which of how many) ›, and a way out; a swipe
      // across the screen goes to the next one too
      box.innerHTML = !live.length ? '<small>Everyone else has finished too</small>'
        : W ? `<div class="rw-nav">${live.length > 1 ? '<button data-nav="-1" aria-label="Previous">‹</button>' : ''}<span><i style="background:${ROOM_COLS[W.p.col || 0]}"></i>${esc(W.p.name)}${live.length > 1 ? ` <small>${i + 1}/${live.length}</small>` : ''}</span>${live.length > 1 ? '<button data-nav="1" aria-label="Next">›</button>' : ''}<button class="rw-x" data-w="" aria-label="Stop watching">✕</button></div>${live.length > 1 ? '<small class="rw-hint">Swipe to watch the next one</small>' : ''}`
          : live.map(({ p }) => `<button data-w="${p.id}"><i style="background:${ROOM_COLS[p.col || 0]}"></i>👁 Watch ${esc(p.name)}</button>`).join('');
      box.querySelectorAll('[data-w]').forEach((b) => tap(b, () => this.spectate(b.dataset.w)));
      box.querySelectorAll('[data-nav]').forEach((b) => tap(b, () => this.watchStep(+b.dataset.nav)));
    }
    // the one being watched: their health, level and score, live
    const w = this.watch && this.peers.get(this.watch);
    let info = $('rwInfo');
    if (w && !info) {
      info = document.createElement('div');
      info.id = 'rwInfo';
      box.after(info);
    }
    if (info) info.innerHTML = w ? `<span>♥ <i><b style="width:${Math.round((w.hp || 0) * 100)}%"></b></i></span><span>Lv ${w.lv || 1}</span><span>${w.k || 0} foes</span><span><b>${w.sc || 0}</b></span>` : '';
    if (this.watch && !live.some(({ p }) => p.id === this.watch)) this.spectate('');
  }

  // the next (or previous) one still playing
  watchStep(d) {
    const live = this.stillPlaying();
    if (!live.length) return;
    const i = live.findIndex(({ p }) => p.id === this.watch);
    this.spectate(live[(i + d + live.length) % live.length].p.id);
    this.watchList();
  }

  // the camera follows a ghost (my own battle is paused under it); none: back to my own place
  spectate(id) {
    this.watch = id || '';
    const m = this.app.mission;
    if (!m) return;
    $('roomWait')?.classList.toggle('watching', !!this.watch);
    // a swipe across the screen: the next one (or the one before)
    if (this.watch && !this.swipeOn) {
      this.swipeOn = true;
      let x0 = null;
      this.swipeDown = (e) => (x0 = e.clientX);
      this.swipeUp = (e) => {
        if (x0 === null || !this.watch) return;
        const dx = e.clientX - x0;
        x0 = null;
        if (Math.abs(dx) > 50) this.watchStep(dx < 0 ? 1 : -1);
      };
      window.addEventListener('pointerdown', this.swipeDown);
      window.addEventListener('pointerup', this.swipeUp);
    } else if (!this.watch && this.swipeOn) {
      this.swipeOn = false;
      window.removeEventListener('pointerdown', this.swipeDown);
      window.removeEventListener('pointerup', this.swipeUp);
    }
    if (!this.watch || this.watchLoop) return;
    let last = performance.now();
    const cam = m.camera, look = new THREE.Vector3(m.player.x, 0, m.player.z);
    const step = (t) => {
      const dt = Math.min(0.05, (t - last) / 1000);
      last = t;
      if (!this.watch || this.app.mission !== m || !this.racing) {
        this.watchLoop = 0;
        return;
      }
      this.ghosts(m, dt);
      const g = m.roomGhosts && m.roomGhosts.get(this.watch);
      if (g) {
        const k = 1 - Math.exp(-dt * 4);
        look.x += (g.x - look.x) * k;
        look.z += (g.z - look.z) * k;
        cam.position.set(look.x, 15, look.z + 11);
        cam.lookAt(look.x, 0, look.z);
      }
      this.watchLoop = requestAnimationFrame(step);
    };
    this.watchLoop = requestAnimationFrame(step);
  }

  // ---------------------------------------------------------------- the battle's room HUD
  hud() {
    this.clearHud();
    const box = document.createElement('div');
    box.id = 'roomHud';
    // (first in the UI layer, so the pause menu and every panel draw over it)
    box.innerHTML = `<div class="rh-rank" id="rhRank"></div><div class="rh-fallen" id="rhFallen"></div>
      <button class="rh-emo" id="rhEmo" title="Send an emote">☺</button><div class="rh-emos hidden" id="rhEmos">${EMOTES.map((e, i) => `<button data-e="${i}">${e}</button>`).join('')}</div>`;
    ($('ui') || document.body).prepend(box);
    tap($('rhEmo'), () => $('rhEmos').classList.toggle('hidden'));
    box.querySelectorAll('#rhEmos button').forEach((b) => tap(b, () => {
      this.send({ t: 'emote', e: +b.dataset.e });
      this.emoteShow(this.myId, +b.dataset.e);
      $('rhEmos').classList.add('hidden');
    }));
    this.tags = new Map();
    this.updateHud();
  }

  clearHud() {
    this.watch = '';
    if (this.swipeOn) {
      this.swipeOn = false;
      window.removeEventListener('pointerdown', this.swipeDown);
      window.removeEventListener('pointerup', this.swipeUp);
    }
    for (const id of ['roomHud', 'roomTags', 'roomWait']) $(id)?.remove();
    clearInterval(this.waitT);
    this.tags = new Map();
  }

  updateHud() {
    const R = this.room, el = $('rhRank');
    if (!R || !el) return;
    const m = this.app.mission;
    const rows = R.players.map((p) => {
      // (my own score: the battle's while it runs, the one I sent once it is over)
      if (p.id === this.myId) return { id: p.id, name: p.name, col: p.col, tm: p.tm, sc: m && m.room ? m.score() : this.myScore || 0, dead: !!(m && (m.player.dead || m.roomFallen)) };
      const s = this.peers.get(p.id);
      return { id: p.id, name: p.name, col: p.col, tm: p.tm, sc: s ? s.sc : 0, dead: s ? s.dead : false, left: p.left };
    }).sort((a, b) => b.sc - a.sc);
    const raid = R.mode === 'raid', teams = R.mode === 'teams';
    el.innerHTML = (raid ? `<div class="rh-boss"><span>RAID BOSS</span><i><b style="width:${Math.round((this.bossF ?? 1) * 100)}%"></b></i></div>` : '') +
      (teams ? this.teamBarHTML(teamTotals(rows), this.teamOf(this.myId)) : '') +
      rows.map((r, i) => `<div class="${r.id === this.myId ? 'me' : ''} ${r.dead ? 'dead' : ''}"><em ${teams && TEAM[r.tm] ? `style="color:${TEAM[r.tm].col}"` : ''}>${raid ? '' : teams ? (TEAM[r.tm] || { icon: '' }).icon : i + 1}</em><i style="background:${ROOM_COLS[r.col || 0]}"></i><span>${esc(r.name)}${r.left ? ' · left' : ''}</span><b>${r.sc}</b></div>`).join('');
  }

  // a team race's two totals face to face, a bar between them for who leads (my side marked)
  teamBarHTML(T, mine) {
    const all = T.s.score + T.m.score, f = all ? Math.round((T.s.score / all) * 100) : 50;
    return `<div class="rh-teams"><span class="${mine === 's' ? 'mine' : ''}" style="color:${TEAM.s.col}">${TEAM.s.icon} ${T.s.score}</span><i><b style="width:${f}%"></b></i><span class="${mine === 'm' ? 'mine' : ''}" style="color:${TEAM.m.col}">${T.m.score} ${TEAM.m.icon}</span></div>`;
  }

  // a fallen teammate in a raid: a button to send them light (it takes half your ultimate's charge)
  fallenShow(id, on) {
    const box = $('rhFallen');
    if (!box) return;
    const old = box.querySelector(`[data-id="${id}"]`);
    if (!on) return old && old.remove();
    if (old) return;
    const b = document.createElement('button');
    b.dataset.id = id;
    b.innerHTML = `⚑ ${esc(this.nameOf(id))} fell · <b>Send light ✦</b>`;
    b.onclick = () => {
      const m = this.app.mission;
      if (!m || !m.room) return;
      if ((m.ult || 0) < 0.5) return this.app.ui.toast('Charge your ultimate halfway to send light', 2.5);
      m.ult -= 0.5;
      this.send({ t: 'light', to: id });
      b.remove();
    };
    box.appendChild(b);
  }

  emoteShow(id, e) {
    const text = EMOTES[e] || '';
    if (!text) return;
    if (id === this.myId || !this.app.mission) {
      this.app.ui.toast(`${esc(id === this.myId ? 'You' : this.nameOf(id))}: ${esc(text)}`, 2);
      return;
    }
    const s = this.peers.get(id);
    if (s) s.emote = { text, until: performance.now() + 2600 };
  }

  // ---------------------------------------------------------------- the ghosts (called by the battle each frame)
  ghosts(m, dt) {
    const R = this.room;
    if (!R || !m.scene) return;
    m.roomGhosts = m.roomGhosts || new Map();
    let tagsEl = $('roomTags');
    if (!tagsEl) {
      tagsEl = document.createElement('div');
      tagsEl.id = 'roomTags';
      ($('ui') || document.body).prepend(tagsEl);
    }
    const now = performance.now(), v = this._v || (this._v = new THREE.Vector3());
    const W = innerWidth, H = innerHeight;
    // (every other player's hero is built when the battle starts, so none is made mid-race)
    if (!m.roomGhostsMade) {
      m.roomGhostsMade = true;
      for (const P of R.players) if (P.id !== this.myId) this.makeGhost(m, P.id, P.hero, tagsEl);
    }
    for (const [id, s] of this.peers) {
      let g = m.roomGhosts.get(id);
      if (!g) g = this.makeGhost(m, id, s.hero || (R.players.find((q) => q.id === id) || {}).hero, tagsEl);
      g.grp.visible = true;
      // where they are now: the last place heard, carried on at their speed for the time since (at most
      // 0.35 s, so a dropped update never sends them running off), and eased into
      if (!g.placed) {
        g.placed = true;
        g.x = s.x;
        g.z = s.z;
      }
      const age = Math.min(0.25, (now - s.got) / 1000);
      const tx = s.x + (s.vx || 0) * age, tz = s.z + (s.vz || 0) * age;
      // (a gap too big to run, a revive or a teleport: there at once)
      if (Math.hypot(tx - g.x, tz - g.z) > 6) {
        g.x = tx;
        g.z = tz;
      }
      const k = 1 - Math.exp(-dt * 18);
      g.x += (tx - g.x) * k;
      g.z += (tz - g.z) * k;
      // facing, run pace and lean as their own phone has them (sent with each update); an older
      // phone's ghost faces the way it runs
      const sp = Math.hypot(s.vx || 0, s.vz || 0);
      if (s.yaw !== undefined) g.yaw = s.yaw;
      else if (sp > 0.4) g.yaw = Math.atan2(s.vx, s.vz);
      g.grp.rotation.y += (((g.yaw || 0) - g.grp.rotation.y + Math.PI * 3) % (Math.PI * 2) - Math.PI) * Math.min(1, dt * 20);
      const pace = s.mv !== undefined ? s.mv : Math.min(1, sp / 3);
      g.moving += (pace - g.moving) * Math.min(1, dt * 12);
      g.lean += ((s.ln || 0) - g.lean) * Math.min(1, dt * 10);
      g.t += dt;
      Models.animateHero(g.H, g.t, g.moving, dt, false, false, g.lean);
      // a dodge: a short streak of their colour behind them
      if (s.ds && m.particles && Math.random() < 0.6) m.particles.burst(g.x, 0.9, g.z, new THREE.Color(this.colOf(id)).getHex(), 2, 1.5, 0.1, 0.3, 0.5);
      g.grp.position.set(g.x, 0, g.z);
      g.grp.visible = !s.dead;
      v.set(g.x, 2.3, g.z).project(m.camera);
      const vis = v.z < 1 && Math.abs(v.x) < 1.1 && Math.abs(v.y) < 1.1;
      g.tag.style.display = vis ? '' : 'none';
      if (vis) {
        const em = s.emote && s.emote.until > now ? `<i>${esc(s.emote.text)}</i>` : '';
        // (a team race: the side's sign before the name, so a teammate reads at a glance)
        const tm = TEAM[this.teamOf(id)];
        const html = `${em}<b style="color:${this.colOf(id)}">${tm ? `<span class="tt" style="color:${tm.col}">${tm.icon}</span>` : ''}${esc(this.nameOf(id))}</b>`;
        if (g.tag._h !== html) g.tag.innerHTML = g.tag._h = html;
        g.tag.style.transform = `translate(${(v.x * 0.5 + 0.5) * W}px, ${(-v.y * 0.5 + 0.5) * H}px) translate(-50%, -100%)`;
      }
    }
  }

  // another player's hero, as it looks in their own game, lit with their room colour (on a phone, a hero drawn on
  // bones comes in its light body: Models.makeRoomHero)
  makeGhost(m, id, hero, tagsEl) {
    const col = new THREE.Color(this.colOf(id));
    const H = Models.makeRoomHero(hero, this.app.isMobile);
    H.group.traverse((o) => {
      if (!o.isMesh || o.userData.outline || !o.material || !o.material.color) return;
      o.material = o.material.clone();
      if (o.material.emissive) {
        o.material.emissive.copy(col);
        o.material.emissiveIntensity = 0.28;
      }
    });
    const grp = new THREE.Group();
    grp.add(H.group);
    grp.add(Models.lightPool(col.getHex(), 2.2));
    m.scene.add(grp);
    // (its shaders built now, at the race's start, not the first time it comes into view mid-race)
    const r = this.app.renderer;
    try {
      if (r && r.compileAsync) r.compileAsync(grp, m.camera, m.scene).catch(() => {}).finally(() => { if (!g.placed) grp.visible = false; });
      else if (r) r.compile(grp, m.camera, m.scene);
    } catch (e) { /* the first sight builds what is missing */ }
    const tag = document.createElement('div');
    tag.className = 'roomtag';
    tagsEl.appendChild(tag);
    const g = { grp, H, tag, x: 0, z: 0, yaw: 0, moving: 0, lean: 0, t: 0, placed: false };
    if (!(r && r.compileAsync)) grp.visible = false;
    grp.position.y = -60; // (out of sight until its first update)
    m.roomGhosts.set(id, g);
    return g;
  }

  // ---------------------------------------------------------------- the Arena: a race against bots
  // A 3-minute race on this phone alone, no room server: three bots (named as bots wherever they show)
  // run round the arena as ghosts and score at their own pace. A bot's pace is a share of the player's
  // own (kills a second, smoothed over about 20 s: a hot streak pulls you ahead, a slow patch lets them
  // catch up), with bursts and the odd stumble. The ranking, the podium and Race again as in a room.
  arena(stage) {
    stage = stage && MISSIONS[stage] ? stage : this.stagesOpen()[0];
    if (!stage) return;
    // (the first time: what the Arena is, then the race)
    if (!(this.app.save.tips || {}).arena) return this.app.ui.guideCard('arena', () => this.arena(stage));
    this.leave(true);
    const ids = Object.keys(HEROES), names = BOT_NAMES.slice().sort(() => Math.random() - 0.5);
    // (the bots run a little sharper at each Arena rank)
    const edge = arenaRank((this.app.save.arena || {}).pts).R.edge || 1;
    const me = { id: this.myId, name: this.myName(), hero: this.myHero(), col: 0, ready: true };
    // (on a phone, bots take heroes already built when it has some, so they come remade; the others it will build on
    // the map for the next race)
    const built = this.app.isMobile ? ids.filter((h) => Models.lookBuilt(h) && h !== this.myHero()).sort(() => Math.random() - 0.5) : [];
    const bots = BOT_SKILL.map((sk, i) => ({ id: 'bot' + i, name: names[i] + ' · bot', hero: built[i] || ids[Math.floor(Math.random() * ids.length)], col: i + 1, bot: true, ready: true }));
    if (this.app.isMobile) this.app.wantLooks(bots.map((b) => b.hero));
    this.bots = bots.map((b, i) => {
      const a = (i / bots.length) * Math.PI * 2 + 0.6;
      return { id: b.id, hero: b.hero, skill: BOT_SKILL[i] * edge * (0.95 + Math.random() * 0.1), k: 0, boss: 0, x: Math.cos(a) * 5, z: Math.sin(a) * 5, ang: a + Math.PI / 2, burst: 0, slump: 0 };
    });
    this.pace = 1.4; // kills a second the bots measure the player by, until the player's own is known
    this.lastK = 0;
    this.lastBoss = 0;
    this.lastT = undefined;
    this.code = '';
    // (this week's twist, the same for everyone: data.js arenaWeek)
    const W = arenaWeek();
    this.room = { local: true, mode: 'race', stage, power: 'open', host: this.myId, phase: 'race', startAt: this.now() + 3000, players: [me, ...bots], mods: [W.mod], week: W.key };
    this.ensurePanel(); // (startRace closes the lobby panel: there must be one, opened or not)
    this.startRace();
  }

  // a tenth of a second of the bots' race: their pace, their score, and a run round the arena
  // (realDt: after the host's own run has ended in a friends' room, the bots run on by the clock)
  botStep(m, realDt) {
    let dt, t;
    if (realDt) {
      dt = realDt;
      t = Math.min(RACE_S, Math.max(0, (this.now() - this.room.startAt) / 1000));
    } else {
      // (by the battle's own clock: a pause, or a slow frame, holds the bots too)
      dt = m.t - (this.lastT ?? m.t);
      this.lastT = m.t;
      t = m.t;
      if (!this.bots || dt <= 0 || m.phase !== 'play') return;
    }
    if (!this.bots) return;
    // the pace they measure: the players' own kills (in a friends' room, all the players' on average)
    let kills = m ? m.kills || 0 : this.lastK, n = 1;
    if (!this.room.local) {
      for (const p of this.room.players) {
        if (p.bot || p.id === this.myId) continue;
        const q = this.peers.get(p.id);
        if (q) {
          kills += q.k || 0;
          n++;
        }
      }
    }
    kills /= n;
    const seen = realDt ? this.pace * dt : Math.max(0, kills - this.lastK);
    if (!realDt) this.lastK = kills;
    // (the player's pace: from 15 s on it counts in full; before that it eases in from 1.4 a second)
    const w = Math.min(1, t / 15);
    this.pace += ((seen / dt) * w + 1.4 * (1 - w) - this.pace) * (1 - Math.exp(-dt / 20));
    // a boss the player beat: a bot may beat one about now too
    const bossNew = !!m && (m.bossKills || 0) > this.lastBoss;
    if (m) this.lastBoss = m.bossKills || 0;
    const now = performance.now();
    for (const b of this.bots) {
      if (b.burst > 0) b.burst -= dt;
      else if (Math.random() < dt * 0.06) b.burst = 2 + Math.random() * 3;
      if (b.slump > 0) b.slump -= dt;
      else if (Math.random() < dt * 0.025) b.slump = 1.5 + Math.random() * 2.5;
      b.k += this.pace * b.skill * (b.burst > 0 ? 1.7 : 1) * (b.slump > 0 ? 0.35 : 1) * dt;
      if (bossNew && Math.random() < 0.55 * b.skill) b.boss++;
      // a wander round the middle of the arena, turned back in near its edge
      b.ang += (Math.random() - 0.5) * dt * 6;
      const r = Math.hypot(b.x, b.z);
      if (r > 11) b.ang = Math.atan2(-b.z, -b.x) + (Math.random() - 0.5) * 0.8;
      const sp = b.slump > 0 ? 3 : 6.5;
      const vx = Math.cos(b.ang) * sp, vz = Math.sin(b.ang) * sp;
      b.x += vx * dt;
      b.z += vz * dt;
      const lv = 1 + Math.floor(Math.sqrt(b.k) * 0.55);
      const st = { id: b.id, hero: b.hero, x: +b.x.toFixed(2), z: +b.z.toFixed(2), vx: +vx.toFixed(2), vz: +vz.toFixed(2), yaw: +Math.atan2(vx, vz).toFixed(2), mv: sp > 4 ? 1 : 0.5, ln: 0, hp: 1, sc: dailyScore(b.k, t, b.boss), k: Math.floor(b.k), lv, dead: false };
      this.peers.set(b.id, { ...st, got: now });
      b.st = st;
    }
    // (a friends' room: the host's phone sends each bot's state to the others, five times a second)
    if (!this.room.local && (this.botTick = (this.botTick || 0) + 1) % (realDt ? 1 : 2) === 0) {
      for (const b of this.bots) {
        const { hero, ...st } = b.st;
        this.send({ t: 'bst', ...st });
      }
    }
  }

  // the bots of a friends' room, run by the host's phone (the room only relays them: rooms server v1.1)
  roomBots(R) {
    const list = R.players.filter((p) => p.bot);
    if (!list.length) return (this.bots = null);
    this.bots = list.map((p, i) => {
      const a = (i / list.length) * Math.PI * 2 + 0.6;
      return { id: p.id, hero: p.hero || 'lyra', skill: BOT_SKILL[i % BOT_SKILL.length] * (0.95 + Math.random() * 0.1), k: 0, boss: 0, x: Math.cos(a) * 5, z: Math.sin(a) * 5, ang: a + Math.PI / 2, burst: 0, slump: 0 };
    });
    this.pace = 1.4;
    this.lastK = 0;
    this.lastBoss = 0;
    this.lastT = undefined;
    this.botTick = 0;
  }

  // the bots of a host who left, taken over by this phone (now the host): each goes on from where it
  // was last seen here (its place, its kills, its score), at the pace the players have kept so far
  takeBots() {
    const R = this.room, m = this.app.mission;
    this.roomBots(R);
    if (!this.bots) return;
    const t = Math.min(RACE_S, Math.max(0, (this.now() - R.startAt) / 1000));
    for (const b of this.bots) {
      const q = this.peers.get(b.id);
      if (!q) continue;
      b.x = q.x;
      b.z = q.z;
      b.k = q.k || 0;
      b.ang = Math.atan2(q.vz || 0, q.vx || 1);
      // (the bosses it had beaten: what its score holds beyond its kills and the time)
      b.boss = Math.max(0, Math.round(((q.sc || 0) - Math.floor(b.k) - Math.floor(t) * 3) / 250));
    }
    let kills = m && m.room ? m.kills || 0 : (this.myRun && this.myRun.kills) || 0, n = 1;
    for (const p of R.players) {
      if (p.bot || p.id === this.myId) continue;
      const q = this.peers.get(p.id);
      if (q) {
        kills += q.k || 0;
        n++;
      }
    }
    kills /= n;
    this.pace = Math.max(1.4, kills / Math.max(15, t));
    this.lastK = kills;
    this.lastT = m && m.room ? m.t : undefined;
    this.app.ui.toast('The host left: the bots race on, run from your phone now', 2.5);
    if (this.ended) this.botsOn();
  }

  // the host's own run is over: its bots run on to the race's end (by the clock), then send their
  // final scores; a room that finishes first ranks them on their last state
  botsOn() {
    clearInterval(this.botTimer);
    if (!this.bots || !this.room || this.room.local) return;
    this.botTimer = setInterval(() => {
      if (!this.room || this.room.phase === 'done' || !this.bots) return clearInterval(this.botTimer);
      this.botStep(null, 0.2);
      if (this.now() >= this.room.endAt) {
        clearInterval(this.botTimer);
        for (const b of this.bots) this.send({ t: 'bend', id: b.id, sc: b.st.sc, k: b.st.k, lv: b.st.lv, b: b.boss, dead: false });
      }
    }, 200);
  }

  // the player's race is over: the bots finish theirs at the pace they had (a fall before the clock
  // ends it, the bots run on to the end), and the podium
  arenaEnd(r) {
    clearInterval(this.stTimer);
    this.app.paused = true;
    this.app.resultsShown = true;
    const m = this.app.mission, t = m ? m.t : RACE_S, left = Math.max(0, RACE_S - t);
    const rows = [{ id: this.myId, name: this.myName(), hero: this.myHero(), col: 0, sc: r.score || (m ? m.score() : 0), k: r.kills || 0, lv: r.level || 1, dead: !r.won }];
    for (const b of this.bots || []) {
      b.k += this.pace * b.skill * left;
      const P = this.room.players.find((p) => p.id === b.id);
      rows.push({ id: b.id, name: P.name, hero: b.hero, col: P.col, sc: dailyScore(b.k, t + left, b.boss), k: Math.floor(b.k), lv: 1 + Math.floor(Math.sqrt(b.k) * 0.55), dead: false });
    }
    rows.sort((a, b) => b.sc - a.sc).forEach((x, i) => (x.place = i + 1));
    const res = { t: 'result', mode: 'race', rows };
    this.result = res;
    this.room.phase = 'done';
    this.keepHistory(res);
    this.showPodium(res);
  }

  // what a room would be sent, answered here: Race again, and an emote (a bot may answer one)
  arenaSend(o) {
    if (o.t === 'again') {
      const stage = this.room.stage;
      $('roomPod')?.classList.add('hidden');
      this.racing = false;
      this.clearHud();
      if (this.app.mode === 'mission') this.app.goOverworld();
      setTimeout(() => this.arena(stage), 400);
    } else if (o.t === 'emote' && this.bots && Math.random() < 0.7) {
      const b = this.bots[Math.floor(Math.random() * this.bots.length)];
      setTimeout(() => this.emoteShow(b.id, [1, 2, 3, 5][Math.floor(Math.random() * 4)]), 700 + Math.random() * 900);
    }
  }

  // what this race paid this player: once, when its podium comes (the Arena's, or the room's result)
  payRun(res) {
    if (this.paid !== null && this.paid !== undefined) return this.paid;
    const r = this.myRun, mine = res.rows.find((x) => x.id === this.myId);
    if (!r || !mine) return false; // (not kept: the run may still come in, and pay then)
    const S = this.app.save, raid = res.mode === 'raid', teams = res.mode === 'teams';
    // (a team race pays by the side's result: every phone works it out from the same rows)
    const T = teams ? teamTotals(res.rows) : null, team = T ? { win: T.win, mine: mine.tm } : null;
    const bonus = raid ? (res.raid && res.raid.won ? RAID_WIN_PAY : PLACE_ELSE)
      : team ? (team.win === '' ? TEAM_DRAW_PAY : team.win === team.mine ? TEAM_WIN_PAY : PLACE_ELSE)
        : res.rows.length < 2 ? PLACE_ELSE : PLACE_PAY[mine.place - 1] || PLACE_ELSE;
    const cry = (r.found || 0) + bonus;
    S.crystals += cry;
    // (the quests count what the run did; a race is no stage win)
    let q = { done: [], rubies: 0, all: false };
    try {
      q = Quests.addRun(S, { ...r, won: false }, { ...(MISSIONS[this.room ? this.room.stage : ''] || {}), mode: raid ? 'raid' : 'race' });
      S.rubies += q.rubies;
    } catch (e) { /* a quest list that cannot count it: the crystals still stand */ }
    // (an Arena race: rank points for the place, and a new rank's pay)
    const rank = this.room && this.room.local && !raid ? this.arenaPoints(mine.place) : null;
    if (this.app.saveNow) this.app.saveNow();
    return (this.paid = { cry, bonus, place: mine.place, raid, team, q, rank });
  }

  // the Arena's rank points for a race's place (never taken away); each new rank pays once, and past
  // Crystal every 20 points more is a Crystal star
  arenaPoints(place) {
    const S = this.app.save;
    const A = (S.arena = { pts: 0, top: 0, stars: 0, races: 0, wins: 0, ...(S.arena || {}) });
    const before = arenaRank(A.pts), got = ARENA_PTS[place - 1] || 0;
    A.pts += got;
    A.races++;
    if (place === 1) A.wins++;
    const now = arenaRank(A.pts), ups = [];
    let cry = 0, rub = 0, look = '';
    for (let i = A.top + 1; i <= now.i; i++) {
      const p = ARENA_RANKS[i].pay || {};
      cry += p.cry || 0;
      rub += p.rub || 0;
      ups.push(ARENA_RANKS[i].name);
      // (a rank that unlocks a look: worn from now on, on every hero)
      for (const [id, L] of Object.entries(RANK_LOOKS)) if (L.rank === i) look = id;
    }
    if (look) S.rankLook = look;
    A.top = Math.max(A.top, now.i);
    if (now.stars > A.stars) {
      rub += (now.stars - A.stars) * ARENA_STAR.rub;
      ups.push('Crystal ★' + now.stars);
      A.stars = now.stars;
    }
    S.crystals += cry;
    S.rubies += rub;
    return { got, before, now, ups, cry, rub, look, cup: this.arenaCup(place) };
  }

  // the weekly cup: first places this week; a new cup pays once, and stands on the shelf (save.cups)
  arenaCup(place) {
    const S = this.app.save, W = arenaWeek();
    let C = S.cup && S.cup.week === W.key ? { ...S.cup } : { week: W.key, wins: 0, tier: 0 };
    if (place === 1) C.wins++;
    const t = cupTier(C.wins);
    let up = null, cry = 0, rub = 0;
    for (let i = C.tier + 1; i <= t; i++) {
      const p = ARENA_CUPS[i - 1].pay;
      cry += p.cry || 0;
      rub += p.rub || 0;
      up = ARENA_CUPS[i - 1].name;
    }
    if (t > C.tier) {
      C.tier = t;
      S.cups = [...(S.cups || []).filter((c) => c.week !== W.key), { week: W.key, tier: t, mod: W.mod }].slice(-24);
    }
    S.cup = C;
    S.crystals += cry;
    S.rubies += rub;
    return { mod: W.mod, wins: C.wins, tier: C.tier, up, cry, rub, next: ARENA_CUPS[C.tier] || null };
  }

  // this week's cup, as one line (the podium; the lobby says the twist too)
  cupHTML(c) {
    if (!c) return '';
    const T = DAILY_MODS[c.mod] || { name: '', icon: '' }, C = ARENA_CUPS[c.tier - 1];
    const next = c.next ? `${c.next.wins - c.wins} more win${c.next.wins - c.wins === 1 ? '' : 's'} for the ${c.next.name}` : 'the Gold cup is yours';
    const pay = c.up ? ` · <em>NEW: ${esc(c.up)}</em> ${c.cry ? '+' + c.cry + ' <b class="ic-cry">◆</b>' : ''}${c.rub ? '+' + c.rub + ' <b class="ic-rub">♦</b>' : ''}` : '';
    return `<p class="ar-cup ${c.up ? 'up' : ''}">${cupBadge(C ? C.col : '#5a6478', 20)}<span>Weekly cup · ${esc(T.icon + ' ' + T.name)}: <b>${c.wins} win${c.wins === 1 ? '' : 's'}</b>${pay} · ${next}</span></p>`;
  }

  // the rank on the podium: the badge, the points this race gave, the bar to the next rank (it fills
  // from where it was), and a rank up with what it paid
  rankHTML(rk) {
    if (!rk) return '';
    const { now, before, got, ups } = rk, R = now.R;
    const next = now.N ? `${now.left} more for ${now.N.name}` : `${now.left} more for Crystal ★${now.stars + 1}`;
    const from = ups.length ? 0 : before.frac;
    return `<div class="ar-rank ${ups.length ? 'up' : ''}" style="--c:${R.col}">${arenaBadge(now.i, R.col, 46, now.stars)}<div class="ar-info">${ups.length ? '<em>RANK UP</em>' : ''}<b>${R.name}${now.stars ? ' ★' + now.stars : ''} rank</b><small>${got ? '+' + got + ' rank point' + (got === 1 ? '' : 's') : 'No rank points (4th)'} · ${next}</small><div class="ar-bar"><i data-to="${Math.round(now.frac * 100)}" style="width:${Math.round(from * 100)}%"></i></div>${ups.length && (rk.cry || rk.rub) ? `<p class="ar-pay">${esc(ups.join(', '))}: ${rk.cry ? '+' + rk.cry + ' <b class="ic-cry">◆</b> ' : ''}${rk.rub ? '+' + rk.rub + ' <b class="ic-rub">♦</b>' : ''}</p>` : ''}${rk.look ? `<p class="ar-look">New look: <b>${esc(RANK_LOOKS[rk.look].name)}</b>, worn now by every hero</p>` : ''}</div></div>${this.cupHTML(rk.cup)}`;
  }

  // ---------------------------------------------------------------- the podium
  showPodium(res) {
    const pay = this.payRun(res);
    // (the battle's ranking, tags and emotes step aside for the podium)
    this.clearHud();
    let el = $('roomPod');
    if (!el) {
      el = document.createElement('div');
      el.id = 'roomPod';
      el.className = 'layer modal';
      ($('ui') || document.body).appendChild(el);
    }
    const raid = res.mode === 'raid', teams = res.mode === 'teams';
    const medal = ['🥇', '🥈', '🥉'];
    // (a team race: each row marked with its side, the side's sign where a medal would be)
    const rows = res.rows.map((r, i) => `<div class="pd-row ${r.id === this.myId ? 'me' : ''}" ${teams && TEAM[r.tm] ? `style="box-shadow:inset 3px 0 0 ${TEAM[r.tm].col}"` : ''}><em ${teams && TEAM[r.tm] ? `style="color:${TEAM[r.tm].col}"` : ''}>${raid ? '' : teams ? (TEAM[r.tm] || { icon: '' }).icon : medal[i] || i + 1}</em><i style="background:${ROOM_COLS[r.col || 0]}"></i><b>${esc(r.name)}</b><small>${esc((HEROES[r.hero] || {}).name || '')} · Lv ${r.lv || 1} · ${r.k || 0} foes${r.dead ? ' · fell' : ''}</small><span>${r.sc}</span></div>`).join('');
    const mine = res.rows.find((r) => r.id === this.myId);
    const T = teams ? teamTotals(res.rows) : null;
    const title = raid ? (res.raid && res.raid.won ? 'THE RAID IS WON' : 'THE RAID HAS FALLEN')
      : T ? (T.win === '' ? 'A DRAW' : mine && mine.tm === T.win ? 'YOUR TEAM WINS' : `THE ${TEAM[T.win].name.toUpperCase()} TEAM WINS`)
        : mine && mine.place === 1 ? 'YOU WIN THE RACE' : 'THE RACE IS OVER';
    el.innerHTML = `<div class="panel podium"><h2>${title}</h2><p class="muted">${esc((MISSIONS[this.room ? this.room.stage : ''] || {}).name || '')} · ${words(res.mode).sub} · ${this.room && this.room.local ? 'Arena, against bots' : 'room ' + showCode(this.code)}</p>
      ${T ? this.teamPodHTML(T, mine && mine.tm) : ''}
      <div class="pd-rows">${rows}</div>
      ${pay ? this.rankHTML(pay.rank) : ''}
      ${pay ? `<p class="pd-pay">+${pay.cry} <b class="ic-cry">◆</b> <small>(${pay.raid ? (pay.bonus === RAID_WIN_PAY ? 'raid won +' : '+') + pay.bonus : pay.team ? (pay.team.win === '' ? 'draw +' : pay.team.win === pay.team.mine ? 'team won +' : '+') + pay.bonus : (['1st', '2nd', '3rd'][pay.place - 1] || pay.place + 'th') + ' place +' + pay.bonus}${pay.cry > pay.bonus ? ' · picked up +' + (pay.cry - pay.bonus) : ''})</small>${pay.q.done.length ? ` · quest done +${pay.q.rubies} <b class="ic-rub">♦</b>` : ''}</p>` : ''}
      <div class="sheet-btns stack">${this.isHost() ? `<button class="btn primary big" id="pdAgain">${raid ? 'Raid again' : 'Race again'}</button>` : '<p class="muted small">The host can start a rematch.</p>'}<button class="btn ghost" id="pdLeave">Leave the room</button></div></div>`;
    el.classList.remove('hidden');
    // (the rank bar fills to where the race left it)
    const bar = el.querySelector('.ar-bar i');
    if (bar) setTimeout(() => (bar.style.width = bar.dataset.to + '%'), 350);
    tap($('pdAgain'), () => this.send({ t: 'again' }));
    tap($('pdLeave'), () => {
      el.classList.add('hidden');
      this.leave();
      this.racing = false;
      if (this.app.mode === 'mission') this.app.goOverworld();
    });
  }

  // the podium's two team totals, the winner lit; an uneven race says how the smaller side was counted
  teamPodHTML(T, mine) {
    const side = (k) => `<div class="pd-team ${T.win === k ? 'win' : ''} ${mine === k ? 'mine' : ''}" style="--c:${TEAM[k].col}"><small>${TEAM[k].icon} ${TEAM[k].name}${mine === k ? ' · your team' : ''}</small><b>${T[k].score}</b><small>${T[k].n} player${T[k].n === 1 ? '' : 's'}</small></div>`;
    const few = T.uneven ? (T.s.n < T.m.n ? 's' : 'm') : '';
    return `<div class="pd-teams">${side('s')}${side('m')}</div>${few ? `<p class="muted small pd-note">${TEAM[few].name} had fewer players: its total counts as if the side were full.</p>` : ''}`;
  }

  // the host called a rematch: off the battlefield, back to the lobby
  backToLobby() {
    $('roomPod')?.classList.add('hidden');
    this.racing = false;
    this.clearHud();
    if (this.app.mode === 'mission') this.app.goOverworld();
    this.view = 'room';
    setTimeout(() => this.app.ui.show('roomP'), 300);
  }

  // this device's own record of its rooms (the last 20)
  keepHistory(res) {
    try {
      const mine = res.rows.find((r) => r.id === this.myId);
      const list = JSON.parse(localStorage.getItem(HIST_KEY) || '[]');
      const T = res.mode === 'teams' ? teamTotals(res.rows) : null;
      list.unshift({ at: Date.now(), code: this.code, arena: !!(this.room && this.room.local), mode: res.mode, stage: this.room ? this.room.stage : '', place: mine ? mine.place : 0, n: res.rows.length, sc: mine ? mine.sc : 0,
        won: T ? !!(mine && T.win === mine.tm) : !!(res.raid && res.raid.won), draw: !!(T && T.win === ''), with: res.rows.filter((r) => r.id !== this.myId).map((r) => r.name).slice(0, 5) });
      localStorage.setItem(HIST_KEY, JSON.stringify(list.slice(0, 20)));
    } catch (e) { /* storage blocked */ }
  }

  // the lobby's four stat cards: Arena rank (and its bar), this week's twist, this week's cup (and the trophy
  // shelf), and the rooms played on this device (a tap opens Your rooms)
  statsHTML() {
    const S = this.app.save, k = arenaRank((S.arena || {}).pts), W = arenaWeek(), T = DAILY_MODS[W.mod];
    const C = S.cup && S.cup.week === W.key ? S.cup : { wins: 0, tier: 0 }, next = ARENA_CUPS[C.tier];
    const days = Math.max(1, Math.ceil((W.ends - Date.now()) / 864e5));
    const shelf = (S.cups || []).slice(-5).reverse();
    let hist = [];
    try {
      hist = JSON.parse(localStorage.getItem(HIST_KEY) || '[]');
    } catch (e) { /* storage blocked */ }
    const won = hist.filter((h) => (h.mode === 'raid' || h.mode === 'teams' ? h.won : h.place === 1)).length;
    const bar = (f, col) => `<i class="rm-bar"><u style="width:${Math.round(Math.max(0, Math.min(1, f)) * 100)}%;${col ? 'background:' + col : ''}"></u></i>`;
    const cupCol = (C.tier ? ARENA_CUPS[C.tier - 1] : ARENA_CUPS[0]).col;
    return `<div class="rm-stats">
      <div class="rm-stat" style="--c:${k.R.col}"><small>Arena rank</small><b>${arenaBadge(k.i, k.R.col, 18, 0)}${k.R.name}${k.stars ? ' ★' + k.stars : ''}</b>${bar(k.frac, k.R.col)}<em>${k.left} pts to ${k.N ? k.N.name : 'Crystal ★' + (k.stars + 1)}</em></div>
      <div class="rm-stat" title="${esc(T.desc)}"><small>This week · ${days} day${days === 1 ? '' : 's'} left</small><b>${esc(T.icon + ' ' + T.name)}</b><em class="two">${esc(T.desc)}</em></div>
      <div class="rm-stat" style="--c:${cupCol}"><small>Weekly cup</small><b>${cupBadge(C.tier ? cupCol : 'rgba(255,255,255,0.35)', 16)}${C.wins} win${C.wins === 1 ? '' : 's'}</b>${next ? bar(C.wins / next.wins, cupCol) : ''}<em>${next ? (next.wins - C.wins) + ' more for ' + next.name.replace(' cup', '') : 'Gold cup won'}${shelf.length ? `<span class="rm-shelf">${shelf.map((c) => `<i title="${esc(c.week + ' · ' + ((DAILY_MODS[c.mod] || {}).name || '') + ' · ' + ARENA_CUPS[c.tier - 1].name)}">${cupBadge(ARENA_CUPS[c.tier - 1].col, 12)}</i>`).join('')}</span>` : ''}</em></div>
      <div class="rm-stat go" id="rmHist" role="button" tabindex="0"><small>Your rooms</small><b>🏆 ${won} won</b><em>${hist.length ? hist.length + ' played on this device' : 'None played yet'}</em></div>
    </div>`;
  }

  // ---------------------------------------------------------------- the lobby panel
  openLobby(code) {
    this.ensurePanel();
    this.msg = '';
    if (code) {
      this.view = 'room';
      this.connect(code);
    } else this.view = this.room ? 'room' : 'home';
    this.renderLobby();
    this.app.ui.show('roomP');
    if (this.view === 'home') this.loadFriends();
  }

  ensurePanel() {
    if ($('roomP')) return;
    const el = document.createElement('div');
    el.id = 'roomP';
    el.className = 'layer modal hidden';
    el.innerHTML = '<div class="panel roomp" id="roomBody"></div>';
    ($('ui') || document.body).appendChild(el);
  }

  stagesOpen() {
    const S = this.app.save;
    // the stages this player has opened (a won stage, or the next one on its road)
    return Object.keys(MISSIONS).filter((id) => {
      const M = MISSIONS[id];
      if (M.mode || M.hidden || M.inStar || M.special || M.trial) return false;
      return !M.requires || (S.stars[M.requires] || 0) > 0;
    });
  }

  renderLobby() {
    const body = $('roomBody');
    if (!body) return;
    const R = this.room;
    const head = (t) => `<div class="sheet-head"><div><h3>${t}</h3></div><button class="icon-btn x" id="rmClose">✕</button></div>`;
    body.classList.toggle('home', !R && this.view !== 'history');
    if (this.view === 'history') {
      let list = [];
      try {
        list = JSON.parse(localStorage.getItem(HIST_KEY) || '[]');
      } catch (e) { /* none */ }
      body.innerHTML = head('Your rooms') + (list.length ? `<div class="rm-hist">${list.map((h) => `<div class="rm-again" data-again="${esc(h.code || '')}" ${h.arena ? `data-arena="${esc(h.stage || '')}"` : ''} role="button"><b>${h.mode === 'raid' ? (h.won ? '✦ Raid won' : '✧ Raid lost') : h.mode === 'teams' ? (h.draw ? '☀☾ Team draw' : h.won ? '🏆 Team won' : '☀☾ Team lost') : h.place === 1 ? '🥇 1st' : h.place + (['', 'st', 'nd', 'rd'][h.place] || 'th') + ' of ' + h.n}</b><span>${esc((MISSIONS[h.stage] || {}).name || h.stage)} · ${h.sc} points${h.with.length ? ' · with ' + esc(h.with.join(', ')) : ''}</span><small>${new Date(h.at).toLocaleDateString()}${h.arena ? ' · Arena · tap to race again' : h.code ? ' · tap to play again' : ''}</small></div>`).join('')}</div>` : '<p class="muted">No rooms played on this device yet.</p>') +
        `<p class="muted small">Rooms close by themselves 30 minutes after their last game. This list is a record of your results on this device.</p><div class="sheet-btns stack"><button class="btn ghost" id="rmBack">‹ Back</button>${list.length ? '<button class="btn ghost small" id="rmClear">Clear the list</button>' : ''}</div>`;
    } else if (!R) {
      const stages = this.stagesOpen();
      const sel = this.pickStage && stages.includes(this.pickStage) ? this.pickStage : stages[0];
      this.pickStage = sel;
      this.pickMode = this.pickMode || 'race';
      this.pickPower = this.pickPower || 'fair';
      this.pickOpen = this.pickOpen || 'open';
      // (two small toggles side by side, and one line saying what the pair means)
      const seg = (k, opts) => `<div class="rm-seg" data-k="${k}">${opts.map(([v, label]) => `<button class="${this[k] === v ? 'sel' : ''}" data-v="${v}">${label}</button>`).join('')}</div>`;
      const sum = words(this.pickMode).what + ' · ' + (this.pickPower === 'fair' ? 'everyone starts equal' : 'your upgrades count') + ' · ' + (this.pickOpen === 'open' ? 'anyone can find it' : 'friends join by code');
      // (compact: the stat cards, then play now, join, open rooms; making a room in its own card, then friends;
      // two columns on a wide screen, one on a phone)
      body.innerHTML = head('⚔ Play with friends') + `
        ${this.msg ? `<p class="small bad">${esc(this.msg)}</p>` : ''}
        <div class="rm-home"><div class="rm-col">
          ${this.statsHTML()}
          <button class="btn primary rm-arena" id="rmArena">⚡ Race 3 bots now</button>
          <p class="rm-sum">No friends online? A 3-minute Arena race against bots, on the stage you pick.</p>
          <div class="label">Join by code</div>
          <div class="rm-join"><input id="rmCode" maxlength="7" placeholder="ABC-123" autocomplete="off" spellcheck="false" value=""><button class="btn primary" id="rmJoin">Join</button></div>
          <div class="label">Open rooms</div>
          <div class="rm-open" id="rmOpen">${this.openHTML()}</div>
        </div><div class="rm-col">
          <div class="rm-card">
            <div class="label">Make a room</div>
            <div class="rm-segs">${seg('pickMode', ['race', 'teams', 'raid'].map((k) => [k, words(k).seg]))}</div>
            <div class="rm-segs">${seg('pickPower', [['fair', '◇ Fair'], ['open', '⬆ Open']])}${seg('pickOpen', [['open', '🌐 Anyone'], ['friends', '🔒 Friends']])}</div>
            <p class="rm-sum">${sum}</p>
            <label class="rm-stage"><small>Stage</small><select id="rmStage">${stages.map((id) => `<option value="${id}" ${id === sel ? 'selected' : ''}>${esc((WORLDS.find((w) => w.id === MISSIONS[id].world) || { name: '' }).name)} · ${esc(MISSIONS[id].name)}</option>`).join('')}</select></label>
            <button class="btn primary rm-make" id="rmMake">Make a room</button>
          </div>
          <div class="label">Friends</div><div class="rm-friends" id="rmFriends">${this.friendsHTML()}</div>
        </div></div>`;
    } else {
      const me = R.players.find((p) => p.id === this.myId);
      const host = this.isHost();
      const raid = R.mode === 'raid', teams = R.mode === 'teams';
      // (a team race cannot start with a side empty: the host is told why by the Start button)
      const empty = teams ? ['s', 'm'].filter((k) => !R.players.some((p) => p.tm === k)) : [];
      body.innerHTML = head(words(R.mode).title) + `
        <p class="muted small">${esc((MISSIONS[R.stage] || {}).name || R.stage)} · ${R.power === 'fair' ? 'Fair: equal power' : 'Open: your upgrades count'} · ${words(R.mode).line || words(R.mode).what}${this.roomOpen === true ? ' · 🌐 listed for anyone to join' : this.roomOpen === false ? ' · 🔒 friends join by code' : ''}</p>
        <div class="rm-code"><small>Room code</small><b>${showCode(this.code)}</b>
          <div class="rm-code-btns"><button id="rmCopy"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h10"/></svg>Copy code</button><button id="rmShare"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12M7 8l5-5 5 5"/><path d="M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6"/></svg>Share link</button></div></div>
        ${teams ? this.teamsHTML(R, host) : `<div class="rm-players">${R.players.map((p) => this.playerRowHTML(R, p)).join('')}</div>`}
        ${host && !raid && R.phase === 'lobby' ? this.botsHTML(R) : ''}
        ${R.phase !== 'lobby' ? '<p class="small">This room is playing. You will join the next round.</p>' : ''}
        <div class="label">Invite friends</div><div class="rm-friends" id="rmFriends">${this.friendsHTML(true)}</div>
        ${host && empty.length && R.phase === 'lobby' ? `<p class="small rm-why">The ${empty.map((k) => TEAM[k].name).join(' and ')} team needs a player or a bot before the race can start.</p>` : ''}
        <div class="sheet-btns stack">${host ? `<button class="btn primary big" id="rmStart" ${R.phase !== 'lobby' || empty.length ? 'disabled' : ''}>Start${R.players.length < 2 && !teams ? ' (alone)' : ''}</button>` : `<button class="btn primary big" id="rmReady">${me && me.ready ? 'Not ready' : 'Ready'}</button>`}<button class="btn ghost" id="rmLeave">Leave the room</button></div>`;
    }
    this.wireLobby();
  }

  // one player in the lobby: colour, name (★ the host), hero, ready; in a team race the host can send a bot across (⇄)
  playerRowHTML(R, p, move) {
    return `<div class="${p.id === this.myId ? 'me' : ''} ${p.bot ? 'bot' : ''}"><i style="background:${ROOM_COLS[p.col || 0]}"></i><b>${esc(p.name)}${p.id === R.host ? ' ★' : ''}</b><small>${esc((HEROES[p.hero] || {}).name || '')}</small><em>${p.bot ? 'bot' : p.ready || p.id === R.host ? '✓ ready' : '…'}</em>${move && p.bot ? `<button class="rm-mv" data-mv="${esc(p.id)}" data-to="${p.tm === 's' ? 'm' : 's'}" aria-label="Move to the other team">⇄</button>` : ''}</div>`;
  }

  // a team race's lobby: the two sides one above the other (wide enough on a phone), each with Join if I am not on it
  teamsHTML(R, host) {
    const mine = this.teamOf(this.myId), lobby = R.phase === 'lobby';
    return `<div class="rm-teams">${['s', 'm'].map((k) => {
      const list = R.players.filter((p) => p.tm === k);
      return `<div class="rm-team ${mine === k ? 'mine' : ''}" style="--c:${TEAM[k].col}"><div class="rm-team-head"><b>${TEAM[k].icon} ${TEAM[k].name}</b><small>${list.length} player${list.length === 1 ? '' : 's'}</small>${lobby && mine !== k ? `<button class="btn ghost small" data-tm="${k}">Join ${TEAM[k].name}</button>` : mine === k ? '<em>your team</em>' : ''}</div>
        <div class="rm-players">${list.map((p) => this.playerRowHTML(R, p, host && lobby)).join('') || '<p class="muted small">Nobody yet</p>'}</div></div>`;
    }).join('')}</div>`;
  }

  // the open rooms of Domeworlds waiting for players (protocol v1.4): a row each, fullest first, with Join
  openHTML() {
    const L = this.openList;
    if (!L) return '<p class="muted small">Looking for open rooms…</p>';
    if (!L.length) return '<p class="muted small">No open rooms right now. Make one below with 🌐 Anyone, and other players can find it here.</p>';
    return L.map((o) => {
      const M = MISSIONS[o.stage], W = M && WORLDS.find((w) => w.id === M.world);
      return `<div class="rm-orow"><div><b>${words(o.mode).seg} · ${esc(M ? M.name : o.stage)}</b><small>${W ? esc(W.name) + ' · ' : ''}${o.host ? esc(o.host) + '’s room · ' : ''}${o.players}/${o.max} players</small></div><button class="btn primary small" data-open="${esc(o.code)}">Join</button></div>`;
    }).join('');
  }
  async loadOpen() {
    clearTimeout(this.openT);
    try {
      const r = await this.http('/lobbies?game=dw');
      this.openList = Array.isArray(r.list) ? r.list.filter((o) => MISSIONS[o.stage] && o.players < o.max).slice(0, 8) : [];
    } catch (e) {
      this.openList = this.openList || [];
    }
    const panel = $('roomP'), box = $('rmOpen');
    if (!panel || panel.classList.contains('hidden') || this.room || !box) return;
    this.openT = setTimeout(() => this.loadOpen(), 8000);
    // (drawn again only when the list changed: a Join being tapped is not swapped out under the finger)
    const key = JSON.stringify(this.openList);
    if (key === box.dataset.key) return;
    box.dataset.key = key;
    box.innerHTML = this.openHTML();
    box.querySelectorAll('[data-open]').forEach((btn) => tap(btn, () => {
      this.roomOpen = true;
      this.view = 'room';
      this.connect(btn.dataset.open);
    }));
  }

  // the host fills the empty seats of a race with bots (none to as many as there are free seats)
  botsHTML(R) {
    const humans = R.players.filter((p) => !p.bot).length, have = R.players.filter((p) => p.bot).length;
    const max = Math.min(5, 6 - humans);
    if (max <= 0) return '';
    const opts = Array.from({ length: Math.min(max, 4) + 1 }, (_, i) => i);
    return `<div class="label">Fill empty seats with bots</div><div class="rm-seg" id="rmBots">${opts.map((n) => `<button class="${n === have ? 'sel' : ''}" data-bots="${n}">${n ? n + ' bot' + (n > 1 ? 's' : '') : 'None'}</button>`).join('')}</div>`;
  }

  wireLobby() {
    const ui = this.app.ui;
    // (a team race: my own side, and the host sending a bot across)
    document.querySelectorAll('#roomBody [data-tm]').forEach((btn) => tap(btn, () => this.send({ t: 'team', tm: btn.dataset.tm })));
    document.querySelectorAll('#roomBody [data-mv]').forEach((btn) => tap(btn, () => this.send({ t: 'team', tm: btn.dataset.to, id: btn.dataset.mv })));
    document.querySelectorAll('#rmBots [data-bots]').forEach((btn) => tap(btn, () => {
      const ids = Object.keys(HEROES), heroes = Array.from({ length: 5 }, () => ids[Math.floor(Math.random() * ids.length)]);
      this.send({ t: 'bots', n: +btn.dataset.bots, heroes });
    }));
    tap($('rmClose'), () => ui.hide('roomP'));
    tap($('rmBack'), () => {
      this.view = 'home';
      this.renderLobby();
    });
    // (Clear: a second tap to be sure)
    tap($('rmClear'), () => {
      const b = $('rmClear');
      if (!b.dataset.sure) {
        b.dataset.sure = '1';
        b.textContent = 'Tap again to clear';
        return;
      }
      try {
        localStorage.removeItem(HIST_KEY);
      } catch (e) { /* storage blocked */ }
      this.renderLobby();
    });
    tap($('rmHist'), () => {
      this.view = 'history';
      this.renderLobby();
    });
    document.querySelectorAll('#roomBody .rm-seg[data-k] button').forEach((btn) => tap(btn, () => {
      this[btn.parentElement.dataset.k] = btn.dataset.v;
      this.renderLobby();
    }));
    if ($('rmStage')) $('rmStage').onchange = (e) => (this.pickStage = e.target.value);
    if ($('rmCode')) $('rmCode').onkeydown = (e) => {
      e.stopPropagation();
      if (e.key === 'Enter') $('rmJoin').click();
    };
    tap($('rmJoin'), () => {
      const c = cleanCode($('rmCode').value);
      if (c.length !== 6) return ui.toast('A room code has 6 letters and digits', 2.5);
      this.roomOpen = undefined;
      this.view = 'room';
      this.connect(c);
    });
    tap($('rmArena'), () => this.arena(this.pickStage));
    tap($('rmMake'), () => {
      this.view = 'room';
      this.create(this.pickMode, this.pickStage, this.pickPower, this.pickOpen === 'open');
    });
    document.querySelectorAll('#rmOpen [data-open]').forEach((btn) => tap(btn, () => {
      this.roomOpen = true;
      this.view = 'room';
      this.connect(btn.dataset.open);
    }));
    // the open rooms: asked now, and again every few seconds while this view is up
    if (!this.room && this.view !== 'history') this.loadOpen();
    tap($('rmShare'), () => this.share());
    tap($('rmCopy'), () => {
      const done = () => {
        $('rmCopy').lastChild.textContent = 'Copied ✓';
        setTimeout(() => $('rmCopy') && ($('rmCopy').lastChild.textContent = 'Copy code'), 1600);
      };
      if (navigator.clipboard) navigator.clipboard.writeText(showCode(this.code)).then(done, () => {});
    });
    tap($('rmStart'), () => this.send({ t: 'start' }));
    tap($('rmReady'), () => {
      const me = this.room && this.room.players.find((p) => p.id === this.myId);
      this.send({ t: 'ready', on: !(me && me.ready) });
    });
    tap($('rmLeave'), () => {
      this.view = 'home';
      this.leave();
      this.loadFriends();
    });
    document.querySelectorAll('#rmFriends [data-join]').forEach((btn) => tap(btn, () => {
      this.view = 'room';
      this.connect(btn.dataset.join);
    }));
    document.querySelectorAll('#rmFriends [data-inv]').forEach((btn) => tap(btn, () => this.invite(btn.dataset.inv, btn)));
    // a room in Your rooms: back into it, if it is still open
    document.querySelectorAll('#roomBody [data-again]').forEach((row) => tap(row, () => (row.dataset.arena !== undefined ? this.arena(row.dataset.arena) : this.rejoin(row.dataset.again))));
    // a tap on the dark round the panel closes it, as everywhere in the game
    const P = $('roomP');
    if (P && !P._backdrop) {
      P._backdrop = true;
      tap(P, (e) => e.target === P && ui.hide('roomP'));
    }
  }

  // a room from Your rooms, joined again if it still exists (rooms close 30 minutes after their last
  // activity); else a word on how to play again
  async rejoin(code) {
    if (!code) return this.app.ui.toast('That room has closed. Make a new one and send your friends its code', 3.5);
    try {
      const r = await this.http('/room/' + code);
      if (!r.exists) throw new Error('gone');
      this.view = 'room';
      this.connect(code);
    } catch (e) {
      this.app.ui.toast('That room has closed. Make a new one and send your friends its code', 3.5);
    }
  }

  share() {
    const url = `${location.origin}${location.pathname}?room=${this.code}`;
    const text = `Play Domeworlds with me: room ${showCode(this.code)}`;
    if (navigator.share) navigator.share({ title: 'Domeworlds room', text, url }).catch(() => {});
    else if (navigator.clipboard) navigator.clipboard.writeText(text + ' ' + url).then(() => this.app.ui.toast('Link copied: send it to your friends', 2.5), () => {});
  }

  // ---------------------------------------------------------------- friends (the players you follow)
  async loadFriends() {
    if (this.app.cloud && this.app.cloud.state === 'signed') {
      try {
        const r = await fetch(STATS + '/friends', { credentials: 'include' });
        const j = await r.json();
        this.friends = (j.list || []).filter((f) => f.p);
      } catch (e) {
        this.friends = [];
      }
      if (this.friends.length) {
        try {
          this.presence = await this.http('/presence?ps=' + this.friends.map((f) => f.p).slice(0, 100).join(','));
        } catch (e) {
          this.presence = {};
        }
      }
    } else this.friends = null;
    this.renderLobby();
  }

  friendsHTML(invite) {
    if (this.friends === null || this.friends === undefined) return '<p class="muted small">Sign in (Settings → Account) and follow players on thelightworkers.co.uk to see your friends here. Anyone can still join with the room code.</p>';
    if (!this.friends.length) return '<p class="muted small">You follow nobody yet: follow players from their profiles on thelightworkers.co.uk.</p>';
    return this.friends.slice(0, 30).map((f) => {
      const pr = (this.presence || {})[f.p];
      const act = pr && (!this.room || pr.code !== this.code) ? `<button class="btn ghost small" data-join="${esc(pr.code)}">${pr.phase === 'lobby' ? 'In a room · Join' : words(pr.mode).busy}</button>`
        : invite && this.room && this.handle() ? `<button class="btn ghost small" data-inv="${esc(f.p)}">Invite</button>` : '';
      return `<div><b>${esc(f.name)}</b><small>${f.playing ? 'playing now' : f.week ? f.week + ' points this week' : ''}</small>${act}</div>`;
    }).join('');
  }

  async invite(p, btn) {
    try {
      await this.http('/invite', { from: { p: this.handle(), name: this.myName() }, to: p, code: this.code });
      if (btn) {
        btn.textContent = 'Invited ✓';
        btn.disabled = true;
      }
    } catch (e) {
      this.app.ui.toast('The invite could not be sent', 2.5);
    }
  }

  // invites from friends: a note on the map with Join
  async pollInvites() {
    const p = this.handle();
    if (!p || this.app.mode !== 'overworld' || this.room) return;
    let list = [];
    try {
      list = (await this.http('/invites?p=' + encodeURIComponent(p))).list || [];
    } catch (e) {
      return;
    }
    for (const iv of list) {
      const key = iv.code + ':' + iv.at;
      if (this.invSeen.has(key)) continue;
      this.invSeen.add(key);
      this.inviteNote(iv);
      break;
    }
  }

  inviteNote(iv) {
    let el = $('roomInv');
    if (!el) {
      el = document.createElement('div');
      el.id = 'roomInv';
      document.body.appendChild(el);
    }
    el.innerHTML = `<b>${esc(iv.from && iv.from.name)}</b> invites you to ${words(iv.mode).invite}: ${esc((MISSIONS[iv.stage] || {}).name || '')}<div><button class="btn primary small" id="rinJoin">Join</button><button class="btn ghost small" id="rinNo">Not now</button></div>`;
    el.classList.add('on');
    tap($('rinJoin'), () => {
      el.classList.remove('on');
      this.openLobby(iv.code);
    });
    tap($('rinNo'), () => el.classList.remove('on'));
    setTimeout(() => el.classList.remove('on'), 20000);
  }
}
