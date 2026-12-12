// Challenge links: a stage won, or a Daily score, sent to a friend as a link. The link holds all of it, so
// nothing is stored anywhere:
//   ?ch=E1.0.192.merope&by=Alin            a stage: its id, the difficulty (0-2), the time in whole seconds, the hero
//   ?ch=DAILY.20261206.12340.merope&by=Alin  a Daily: its day (UTC), the score, the hero
//   &sp=31.58..92.120.141.170               a stage's pace (seconds; mission.js trackPace): the stage's quarters,
//                                          meeting its last guardian, and that guardian's health quarters (blank: not there)
// Opening one plays it at once (main.js startChallenge), with the time or score to beat on screen.
import { MISSIONS, HEROES, COSTUMES, eventOf, eventState } from './data.js';

// (util.js's two formatters, kept here so this file needs only data.js and can be checked in node)
const fmtInt = (n) => Math.floor(+n || 0).toLocaleString('en-US');
const fmtTime = (s) => { s = Math.max(0, Math.ceil(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };

// only the journey's own stages and an event's stage (its dawn, shared: see dawnOf): no other modes, no stars,
// special or hidden stages, no suns' or moons' trials, and no Watch stages (those open with the Sealwatch link)
export const challengeable = (id) => {
  const M = MISSIONS[id];
  return !!M && !!M.obj && (!M.mode || M.mode === 'event') && !M.inStar && !M.special && !M.trial && !M.hidden && !M.lum && !M.watch;
};
// an event's stage (the Longest Night): its event, so its link is shared as a dawn brought back, not a plain challenge
export const dawnOf = (id) => (MISSIONS[id] && MISSIONS[id].mode === 'event' ? eventOf(id) : null);
// the event's reward while it can still be won: "Sunel’s Midwinter Sun" (dawnGift), "Win Sunel’s Midwinter Sun by
// Wed 23 Dec" (dawnPrize); '' before and after the event's days
export function dawnGift(E) {
  const C = E && COSTUMES[E.costume];
  return C && eventState(E).on ? `${heroName(C.hero)}’s ${C.name}` : '';
}
export const dawnPrize = (E) => (dawnGift(E) ? `Win ${dawnGift(E)} by ${E.toText}` : '');

// a name as it may show in a link and on screen: letters, digits, spaces and . _ ' - (16 at most)
export const cleanName = (s) => String(s || '').replace(/[^\p{L}\p{N} ._'-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 16);
const heroName = (id) => (HEROES[id] ? HEROES[id].name : 'a hero');
const DIFF = ['', 'Hard', 'Nightmare'];

// the challenge in this address, or null (anything that does not check out is ignored)
export function readChallenge(params) {
  const raw = params.get('ch');
  if (!raw) return null;
  const [id, a, b, hero] = String(raw).split('.');
  const by = cleanName(params.get('by')) || 'A friend';
  const h = HEROES[hero] ? hero : '';
  if (id === 'DAILY') {
    if (!/^\d{8}$/.test(a || '')) return null;
    const score = Math.floor(Number(b));
    if (!(score > 0 && score < 1e8)) return null;
    return { daily: true, id: 'DAILY', day: `${a.slice(0, 4)}-${a.slice(4, 6)}-${a.slice(6)}`, score, hero: h, by };
  }
  if (!challengeable(id)) return null;
  const diff = Math.floor(Number(a)), time = Math.floor(Number(b));
  if (!(diff >= 0 && diff <= 2) || !(time > 0 && time < 36000)) return null;
  const pace = readPace(params.get('sp'), time);
  return pace ? { id, diff, time, hero: h, by, pace } : { id, diff, time, hero: h, by };
}

// a pace from a link: up to 7 seconds (or blanks), none past the run's own time; anything else is no pace at all
function readPace(raw, time) {
  if (!raw || raw.length > 60) return null;
  const out = [];
  const parts = String(raw).split('.').slice(0, 7);
  for (let k = 0; k < parts.length; k++) {
    if (parts[k] === '') continue;
    const v = Number(parts[k]);
    if (!/^\d+$/.test(parts[k]) || v > time) return null;
    out[k] = v;
  }
  return out.some((v) => v != null) ? out : null;
}
const paceParam = (p, time) => {
  if (!Array.isArray(p) || !p.some((v) => v != null)) return '';
  const a = Array.from({ length: Math.min(7, p.length) }, (_, k) => (p[k] == null ? '' : String(Math.min(time, Math.max(0, Math.floor(p[k]))))));
  while (a.length && a[a.length - 1] === '') a.pop();
  return a.length ? '&sp=' + a.join('.') : '';
};

// the address that plays it, and the line sent with it
export function challengeLink(c) {
  const ch = c.daily ? `DAILY.${String(c.day).replace(/-/g, '')}.${Math.floor(c.score)}.${c.hero || ''}` : `${c.id}.${c.diff || 0}.${Math.floor(c.time)}.${c.hero || ''}`;
  return `https://play.thelightworkers.co.uk/?ch=${ch}&by=${encodeURIComponent(cleanName(c.by) || 'A friend')}${c.daily ? '' : paceParam(c.pace, Math.floor(c.time))}`;
}
export function challengeText(c) {
  if (c.daily) return `I scored ${fmtInt(c.score)} on today's Domeworlds Daily as ${heroName(c.hero)}. Can you beat it? ⚔`;
  const M = MISSIONS[c.id], d = DIFF[c.diff || 0], E = dawnOf(c.id);
  if (E) { const p = dawnPrize(E); return `I brought back the dawn in ${M.name} in ${fmtTime(c.time)} as ${heroName(c.hero)}. Can you beat it? ☀${p ? ' ' + p + '.' : ''}`; }
  return `I cleared ${M ? M.name : 'a stage'}${d ? ' on ' + d : ''} in ${fmtTime(c.time)} as ${heroName(c.hero)}. Can you beat it? ⚔`;
}

// how the run went against the challenge: {beat, badge}, or null for a Daily that has ended (nothing to beat).
// A tie does not beat it. (Names are cleaned to plain letters, so the badge is safe to show as it is.)
export function challengeOutcome(C, r) {
  if (!C || C.stale) return null;
  const who = C.by.toUpperCase();
  if (C.daily) {
    const d = Math.floor(r.score || 0) - C.score;
    if (d > 0) return { beat: true, badge: `⚔ YOU BEAT ${who} BY ${fmtInt(d)} POINTS` };
    return { beat: false, badge: d === 0 ? `⚔ A TIE WITH ${who}` : `⚔ ${who} WINS BY ${fmtInt(-d)} POINTS` };
  }
  if (!r.won) return { beat: false, badge: `⚔ ${who}'S ${fmtTime(C.time)} STANDS` };
  const d = C.time - Math.floor(r.time || 0);
  if (d > 0) return { beat: true, badge: `⚔ YOU BEAT ${who} BY ${fmtTime(d)}` };
  return { beat: false, badge: d === 0 ? `⚔ A TIE WITH ${who} AT ${fmtTime(C.time)}` : `⚔ ${who} WINS BY ${fmtTime(-d)}` };
}
