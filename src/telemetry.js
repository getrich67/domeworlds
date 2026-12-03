// Anonymous play statistics, sent to the Lightworkers stats worker (stats.thelightworkers.co.uk):
// how many are playing right now, and a few steps of the play funnel (opened the game, started a
// run, played a full minute, won, came back), each counted once per player per day. Also the game's
// health, counted the same way: errors (their message and place in the code), freezes, the frame
// rate a run settles at, and signs a player is lost on the maps. Read at stats.../health.
// The only id is a random one made in this browser. No cookies, no names, nothing personal.
// Off when the browser asks not to be tracked (Do Not Track / Global Privacy Control), when storage
// is blocked (every visit would look new), and away from the game's own sites.
// Local testing: add ?stats=1 to send to a worker running on 127.0.0.1:8787.
// The Daily Challenge board is a game feature, not tracking: it works whenever the worker is reachable.
import { utcDay } from './data.js';
import { PORTAL } from './portal.js';

const host = location.hostname;
const params = new URLSearchParams(location.search);
// the game's own two addresses only: preview copies (branch.domeworlds.pages.dev) and other
// pages of the site never count as players or post to the boards (nor does a portal's copy)
const LIVE = !PORTAL && (host === 'play.thelightworkers.co.uk' || host === 'domeworlds.pages.dev');
const LOCAL = /^(localhost|127\.0\.0\.1)$/.test(host) && params.has('stats');
export const API = LIVE ? 'https://stats.thelightworkers.co.uk' : LOCAL ? 'http://127.0.0.1:8787' : '';
const DNT = navigator.doNotTrack === '1' || window.doNotTrack === '1' || navigator.globalPrivacyControl === true;

const get = (k) => {
  try {
    return localStorage.getItem(k);
  } catch (e) {
    return null;
  }
};
const put = (k, v) => {
  try {
    localStorage.setItem(k, v);
  } catch (e) { /* storage blocked */ }
};
const newId = () => (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 12));

let id = get('lw.vid');
if (!id) {
  id = newId();
  put('lw.vid', id);
}
const stored = get('lw.vid') === id;
// The owner's own devices: open the game once with ?me and this browser sends no play statistics
// from then on, so the owner's own play never counts as a player's (?me=0 counts it again). Nothing
// is recorded to tell it apart: it simply stays quiet. The boards and the Daily still work.
export const ME_SET = params.has('me') ? (params.get('me') === '0' ? 'off' : 'on') : null;
if (ME_SET) {
  put('dw.me', ME_SET === 'on' ? '1' : '0');
  // (the mark leaves the address at once: a shared or bookmarked link never carries it)
  try {
    params.delete('me');
    history.replaceState(null, '', location.pathname + (params.toString() ? '?' + params : '') + location.hash);
  } catch (e) { /* no history API */ }
}
export const ME = get('dw.me') === '1';
const ON = !!API && !DNT && stored && !ME;

function post(path, x, beacon) {
  const body = JSON.stringify({ id, ...x });
  // the live beat carries the shared sign-in (on the game's own site), so the website's live panel
  // can show a signed-in player's account name (the name comes from the account, never from the
  // beat; players can turn it off on their dashboard). A beacon sends the cookie by itself.
  // (only from play.thelightworkers.co.uk: the other copies are not among the sign-in origins)
  const cred = path === '/beat' && host === 'play.thelightworkers.co.uk' ? 'include' : 'same-origin';
  try {
    if (beacon && navigator.sendBeacon) navigator.sendBeacon(API + path, new Blob([body], { type: 'text/plain' }));
    else fetch(API + path, { method: 'POST', body, headers: { 'Content-Type': 'text/plain' }, keepalive: true, credentials: cred }).catch(() => {});
  } catch (e) { /* offline */ }
}

// one step of the funnel (the worker also counts each one only once per player per day), with the
// kind of device: a phone or tablet (a coarse pointer, a finger) or a computer. beacon: the page is
// closing (sent so it still arrives).
const sent = new Set();
let KIND = 'c';
try {
  KIND = matchMedia('(pointer: coarse)').matches ? 'm' : 'c';
} catch (e) { /* old browser */ }
export function ev(e, beacon = false) {
  if (!ON) return;
  const k = e + ':' + utcDay();
  if (sent.has(k)) return;
  sent.add(k);
  post('/event', { e, d: KIND }, beacon);
}

// a battle was started in this visit (see "nobattle" above)
let playedVisit = false;
export function played() {
  playedVisit = true;
}

// An error in the game: its message and where in the game's code it happened (nothing else: no
// names, no save). Each different error is sent once a visit, ten at most; the health page lists them.
const errSent = new Set();
export function err(msg, at) {
  if (!ON || !msg) return;
  const k = msg + '|' + at;
  if (errSent.has(k) || errSent.size >= 10) return;
  errSent.add(k);
  ev('err');
  post('/err', { msg: String(msg).slice(0, 160), at: String(at || '').slice(0, 48), d: KIND });
}

// where this player is right now, for the website's live "In the dome right now": the stage (a
// mission id such as E1, or 'map'), the hero and the difficulty (0 normal, 1 hard, 2 nightmare).
// Nothing else: no names, no ids beyond the random one above. Sent with every beat, and at once
// when it changes.
let at = null;
export function where(m, h, d = 0) {
  if (at && at.m === m && at.h === h && at.d === d) return;
  at = { m, h, d };
  if (ON && !document.hidden) post('/beat', { w: 'game', ...here() });
}

// in a stage, the run as it stands: the hero's level (lv) and the foes defeated (k). Asked of
// the stage at each beat; nothing on the map.
let run = null;
export function runInfo(fn) {
  run = fn;
}
function here() {
  const r = run && run();
  if (!r) return { ...at };
  const int = (v, max) => Math.max(0, Math.min(max, Math.floor(v || 0)));
  return { ...at, lv: Math.max(1, int(r.lv, 999)), k: int(r.k, 1e7) };
}

// the game is open: the live "playing now" beat, and where this visit sits in the funnel
export function start(save) {
  if (!ON) return;
  let t = 0, first = true;
  const on = () => {
    post('/beat', first ? { w: 'game', start: true, ...here() } : { w: 'game', ...here() });
    first = false;
    clearInterval(t);
    t = setInterval(() => post('/beat', { w: 'game', ...here() }), 25000);
  };
  const off = () => {
    clearInterval(t);
    post('/beat', { w: 'game', leave: true }, true);
  };
  document.addEventListener('visibilitychange', () => (document.hidden ? off() : on()));
  addEventListener('pagehide', () => {
    post('/beat', { w: 'game', leave: true }, true);
    // the game closed inside a run's first minute: a player who quit early
    const r = run && run();
    if (r && !r.done && r.t < 60) ev('quit1', true);
    // a visit of twenty seconds or more that ended without a battle (a player who may have been lost)
    if (!playedVisit && performance.now() > 20000) ev('nobattle', true);
  });
  if (!document.hidden) on();

  ev('open');
  const today = utcDay();
  let firstDay = get('lw.first');
  if (!firstDay) {
    // players from before these statistics: their first day is unknown, so they never count as new
    firstDay = save.runs > 0 || save.seenIntro ? 'old' : today;
    put('lw.first', firstDay);
    if (firstDay === today) ev('new');
  }
  if (firstDay === 'old') ev('back');
  else if (firstDay < today) {
    ev('back');
    const days = Math.round((Date.parse(today) - Date.parse(firstDay)) / 86400000);
    if (days === 1) ev('ret1');
    if (days === 7) ev('ret7');
  }
}

const timeout = (ms) => (typeof AbortSignal !== 'undefined' && AbortSignal.timeout ? AbortSignal.timeout(ms) : undefined);

// the Daily Challenge board: send a result (the worker keeps each player's best of the day)
export async function sendDaily(r) {
  if (!API) return null;
  try {
    const res = await fetch(API + '/daily', { method: 'POST', body: JSON.stringify({ id, ...r }), headers: { 'Content-Type': 'text/plain' }, signal: timeout(8000) });
    return res.ok ? await res.json() : null;
  } catch (e) {
    return null;
  }
}

// the stage boards: a stage won (each player's fastest is kept), and the boards themselves
export async function sendClear(r) {
  if (!API) return null;
  try {
    const res = await fetch(API + '/clear', { method: 'POST', body: JSON.stringify({ id, ...r }), headers: { 'Content-Type': 'text/plain' }, signal: timeout(8000) });
    return res.ok ? await res.json() : null;
  } catch (e) {
    return null;
  }
}
// a player names themself: their places on every board take the name (token: a signed-in account)
export async function sendName(r) {
  if (!API) return null;
  try {
    const res = await fetch(API + '/name', { method: 'POST', body: JSON.stringify({ id, ...r }), headers: { 'Content-Type': 'text/plain' }, signal: timeout(8000) });
    return res.ok ? await res.json() : null;
  } catch (e) {
    return null;
  }
}
// the name a player with no name of their own has on the boards: "Lightworker" and their own number
// (the stats worker works it out the same way, from the same id)
export function unnamed() {
  let h = 2166136261;
  for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 16777619);
  return `Lightworker ${100 + ((h >>> 0) % 900)}`;
}
async function getJSON(path) {
  if (!API) return null;
  try {
    const res = await fetch(API + path, { signal: timeout(8000) });
    return res.ok ? await res.json() : null;
  } catch (e) {
    return null;
  }
}
export const clears = (stage) => getJSON('/clears?stage=' + encodeURIComponent(stage));
export const weekly = () => getJSON('/weekly');

export async function board(day) {
  if (!API) return null;
  try {
    const res = await fetch(API + '/daily?day=' + encodeURIComponent(day), { signal: timeout(8000) });
    return res.ok ? await res.json() : null;
  } catch (e) {
    return null;
  }
}
