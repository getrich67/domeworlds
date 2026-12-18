import { weaponBars, LOGIN_GIFTS, arenaRank, LAB_TRIALS, RANK_LOOKS, rankLookOpen, ARENA_RANKS, arenaWeek } from './data.js';
import { RUBY, RUBY_WAYS, COSTUMES, GOALS, DAILY_MODS, dailyDef, utcDay, CURSES, curseBonus, NEWS, QUEST_ALL, ASCENSION, ASC_MAX, ascRuby, STAR, starGift, worldStagesWon, COSMOS, DENSITY, giftLine, EVENTS, eventOf, eventState, eventShown, leftText } from './data.js';
import { FIRE_STYLES, FIRE_ORDER, fireStyleOf } from './firefx.js';
import * as Quests from './quests.js';
import * as Tel from './telemetry.js';
import * as Goals from './goals.js';
import * as Store from './store.js';
import { HeroView } from './heroview.js';
import { WEAPONS, PASSIVES, HEROES, MISSIONS, WORLDS, ARK, ASTRAL, RARITY, DIFFS, FACTIONS, LIBERATED_BY, COUNCIL, POWERUPS, AFFIXES, PLACE_INFO, HIDDEN, SKIES, SYNERGIES, ARMS, ENEMIES, BOSSES, stageOpen, lumInfo, ENDINGS, endingOf, partnerWeapon } from './data.js';
import { gridStats } from './worldmap.js';
import * as Save from './save.js';
import { lastingPower, masteryOf, masteryLook, MASTERY } from './power.js';
import { MUSIC } from './audio.js';
import * as THREE from 'three';
import { fmtNum, fmtInt, fmtTime, clamp, wbarsMarkup, arenaBadge } from './util.js';

const $ = (id) => document.getElementById(id);
// a star's world as its name reads: "the Star of Mars", but "the Star of the Moon"
const starOfName = (w) => (w.id === 'moon' ? 'the Moon' : w.id === 'pleiades' ? 'the Pleiades' : w.name);
// a hero's rarity: its class on the cards and its label (data.js HEROES tier). Epic: the heroes of the
// worlds; legendary and mythic: the heroes of the endgame, truly stronger
const tierOf = (h) => ({ epic: ['epic', 'EPIC'], legend: ['legend', 'LEGENDARY'], mythic: ['legend mythic', 'MYTHIC'] })[h.tier] || ['', ''];

// the results emblem: a gilded medallion (an engraved rim of fine ticks, a glass orb, a crisp
// eight-pointed star), gold on a win, rose on a fall
function medallionSVG(won) {
  const p = won
    ? { a: '#fff3c4', b: '#ffd27a', c: '#b8862b', d: '#5a3a0a', glow: '#ffd27a', ink: '#2a1a02' }
    : { a: '#f4e4ea', b: '#c8a2b0', c: '#7a5a68', d: '#2c1c26', glow: '#ff7a8e', ink: '#1a0c14' };
  const star = (n, R, r) => {
    let d = '';
    for (let i = 0; i < n * 2; i++) {
      const a = ((-90 + (i * 180) / n) * Math.PI) / 180, rr = i % 2 ? r : R;
      d += (i ? 'L' : 'M') + (Math.cos(a) * rr).toFixed(2) + ' ' + (Math.sin(a) * rr).toFixed(2);
    }
    return d + 'Z';
  };
  let ticks = '';
  for (let i = 0; i < 48; i++) {
    const a = (i / 48) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
    ticks += `<line x1="${(c * 41).toFixed(2)}" y1="${(s * 41).toFixed(2)}" x2="${(c * 44).toFixed(2)}" y2="${(s * 44).toFixed(2)}"/>`;
  }
  const k = won ? 'w' : 'l';
  return `<svg viewBox="-66 -66 132 132" aria-hidden="true"><defs>
    <radialGradient id="mOrb${k}" cx="40%" cy="32%" r="75%"><stop offset="0" stop-color="${p.a}"/><stop offset="0.55" stop-color="${p.b}"/><stop offset="1" stop-color="${p.d}"/></radialGradient>
    <linearGradient id="mGold${k}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${p.a}"/><stop offset="0.45" stop-color="${p.b}"/><stop offset="0.55" stop-color="${p.c}"/><stop offset="1" stop-color="${p.b}"/></linearGradient>
    <radialGradient id="mHalo${k}"><stop offset="0.55" stop-color="${p.glow}" stop-opacity="0.45"/><stop offset="1" stop-color="${p.glow}" stop-opacity="0"/></radialGradient></defs>
    <circle r="64" fill="url(#mHalo${k})"/><circle r="50" fill="url(#mGold${k})"/><circle r="45" fill="${p.d}"/>
    <g class="mticks" stroke="${p.b}" stroke-width="1.2" stroke-linecap="round" opacity="0.9">${ticks}</g>
    <circle r="37" fill="url(#mOrb${k})"/><path d="${star(8, 22, 8)}" fill="${p.ink}"/><path d="${star(4, 22, 5)}" fill="${p.ink}"/></svg>`;
}
// act on touch-down, not on click: a tap from a second finger (the first one steering)
// often never becomes a click. Keyboard activation still works through click.
const press = (el, fn) => {
  const act = () => {
    if (fn() === false) {
      el.classList.remove('nope');
      void el.offsetWidth;
      el.classList.add('nope');
    }
  };
  el.onpointerdown = (e) => {
    if (e.button !== 0) return;
    e.preventDefault();
    e.stopPropagation();
    act();
  };
  el.onclick = (e) => e.detail === 0 && act();
};
const stars = (n) => '★'.repeat(n) + '☆'.repeat(3 - n);
// a weapon a stage's first win opens (a stage goal pays it), said on the stage while it is still shut: '✦ Opens ♪ Harp Strings'
const stageWeapon = (mid, S) => {
  const g = GOALS.find((x) => x.k === 'mission' && x.m === mid && x.reward && x.reward.weapon);
  const W = g && WEAPONS[g.reward.weapon];
  return W && !S.weaponsOpen.includes(g.reward.weapon) ? W : null;
};
// the heroes' battle clips (media/heroes/<id>.mp4 and .jpg): raise this when they are recorded again
export const CLIP_V = 6; // (6: all fifteen re-recorded in their remade looks, 2026-12-06)
// a text field the player types into: its keys stay in it (the game's own keys, such as P to pause
// or Q and E to turn the map, do not fire while typing) and Enter sends it. (A key handler must not
// return false: that tells the browser to drop the key, and nothing could be typed.)
const typeOnly = (inp, send) => {
  inp.onkeydown = (e) => {
    e.stopPropagation();
    if (e.key === 'Enter') send();
  };
  inp.onkeyup = (e) => e.stopPropagation();
};
const esc = (v) => String(v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
// line icons for the world card's buttons (drawn in code, they take the button's colour)
const ICON = {
  goals: '<svg viewBox="0 0 24 24"><path d="M7 4h10v4.5a5 5 0 0 1-10 0z"/><path d="M7 6H4.2a3 3 0 0 0 3.2 4M17 6h2.8a3 3 0 0 1-3.2 4M12 13.5V17M8.5 20.5h7M9.6 17h4.8"/></svg>',
  guide: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M9.6 9.3a2.5 2.5 0 1 1 3.4 2.3c-.7.3-1 .8-1 1.6v.5"/><circle cx="12" cy="16.9" r=".7" fill="currentColor" stroke="none"/></svg>',
  ark: '<svg viewBox="0 0 24 24"><path d="M12 2.8l6.6 6.6L12 21.2 5.4 9.4z"/><path d="M5.4 9.4h13.2M9 9.4l3 11.8 3-11.8M9.2 5.6 9 9.4M14.8 5.6l.2 3.8"/></svg>',
  inner: '<svg viewBox="0 0 24 24"><ellipse cx="12" cy="8" rx="8.5" ry="3.2"/><path d="M3.5 8v.5c0 6 3.8 11.5 8.5 11.5s8.5-5.5 8.5-11.5V8"/><path d="M12 6.6c1.6 0 2.4.7 2.1 1.4-.4.9-2.3 1-3.2.3-.6-.5-.2-1.2.6-1.5"/><path d="M12 11.5v5.5M9.8 14.8 12 17l2.2-2.2"/></svg>',
  map: '<svg viewBox="0 0 24 24"><path d="M3 6.2 9 4l6 2.2L21 4v13.8L15 20l-6-2.2L3 20z"/><path d="M9 4v13.8M15 6.2V20"/></svg>',
};

export class UI {
  constructor(app) {
    this.app = app;
    this.root = $('ui');
    this.root.innerHTML = `
      <div class="scanfx" id="scanFx"><i class="sweep"></i>
        <div class="sf-tag"><small>LONG-RANGE SCAN</small><b id="sfName"></b><span>signal weak · travel there to land</span></div></div>
      <div class="layer hud hidden" id="hud">
        <div class="hud-top rails">
          <!-- the thin-rail HUD: level and health as two hairlines along the top edge, one row of
               small text, the goal with a little ring that fills as the stage goes -->
          <div class="rail xp"><i id="hXp"></i></div>
          <div class="rail hp"><i id="hHp"></i></div>
          <div class="hud-row tiny">
            <span class="t-lv">LV <b id="hLvl">1</b></span>
            <span class="t-hp">♥ <b id="hHpT"></b></span>
            <span class="t-cr">◆ <b id="hCry">0</b></span>
            <span class="t-sp"></span>
            <button class="icon-btn mini" id="hPause" aria-label="Pause">❚❚</button>
          </div>
          <div class="combo hidden" id="hCombo"><b id="hComboN">0</b><small>COMBO</small></div>
          <div class="objline"><i class="ringtimer hidden" id="hStage"></i><span class="obj" id="hObj"></span></div>
          <div class="chline hidden" id="hCh"></div>
          <div class="bar wide boss hidden" id="hBoss"><i></i><em class="ph p1"></em><em class="ph p2"></em><b class="pace hidden" id="hBossPace"></b><span id="hBossName">BOSS</span></div>
          <div class="bar wide beacon hidden" id="hBeacon"><i></i><span>BEACON</span></div>
          <div class="kit" id="hKit"></div>
          <div class="hpowers" id="hPowers"></div>
        </div>
        <button class="ult" id="hUlt"><span id="hUltT"></span></button>
        <button class="dashbtn" id="hDash"><span id="hDashT">DASH</span></button>
        <button class="jumpbtn" id="hJump"><span id="hJumpT">GATHER</span></button>
        <div class="lowhp" id="hLow"></div>
        <div class="ultglow" id="hUltGlow"></div>
        <div class="ultcue" id="hUltCue"></div>
      </div>
      <div class="layer banner" id="banner"><h1 id="bTitle"></h1><p id="bSub"></p></div>
      <div class="layer streak" id="streak"><i class="stk-rays"></i><i class="stk-ring"></i><b id="stkCall"></b><small id="stkSub"></small></div>
      <div class="layer mkill" id="mkill"><b id="mkCall"></b></div>
      <div class="layer modal hidden" id="lvlup"><div class="panel">
        <h2 id="lvTitle">LEVEL UP</h2><p class="muted" id="lvlHint">Choose a gift of light</p>
        <div id="lvLoadout"></div>
        <div class="cards" id="cards"></div>
        <div class="lvl-tools">
          <button class="btn small" id="lvReroll">↻ Reroll <b id="lvRerollN"></b></button>
          <button class="btn small" id="lvBanish">✕ Banish <b id="lvBanishN"></b></button>
          <button class="btn small ghost" id="lvSkip">Skip <small>+15 ❤ +3 ◆</small></button>
          <button class="btn small ghost" id="lvAuto" title="Pick upgrades automatically from now on, with no more pauses">⚡ Auto</button>
        </div>
      </div></div>
      <div class="layer modal hidden chestfx" id="chest">
        <div class="chest-stage">
          <div class="godrays"></div>
          <div class="chest3d" id="chestBox">
            <div class="lid"><i class="band"></i><i class="band b2"></i></div>
            <div class="body"><i class="band"></i><i class="band b2"></i><i class="lock"></i></div>
            <div class="inner-glow"></div>
          </div>
          <div class="coins" id="chestCoins"></div>
        </div>
        <h2 id="chestTitle">TREASURE!</h2>
        <div class="chest-row" id="chestItems"></div>
        <div class="chest-cry" id="chestCry"></div>
        <div class="btns"><button class="btn primary big hidden" id="chestOk">Collect</button></div>
        <small class="skip" id="chestSkip">tap to skip</small>
      </div>
      <div class="layer modal hidden" id="results"><div class="panel results">
        <div class="remblem" id="rEmblem"></div>
        <h2 id="rTitle"></h2><div class="stars" id="rStars"></div><p class="muted" id="rSub"></p>
        <div class="rprog" id="rProg"><div class="rbar"><i></i></div><small></small></div>
        <div class="badges" id="rBadges"></div>
        <div class="nudges" id="rNudge"></div>
        <div class="namecall hidden" id="rName"></div>
        <div class="rstats" id="rStats"></div>
        <div class="rrecap hidden" id="rRecap"></div>
        <div class="rdmg" id="rDmg"></div>
        <div class="rtip" id="rTip"></div>
        <div class="btns" id="rBtns"></div>
      </div></div>
      <div class="layer hidden" id="ow">
        <div class="ow-top">
          <div class="ow-right">
            <div class="cry"><b>◆</b><span id="owCry">0</span></div>
            <button class="cry ruby" id="owRubyBtn" title="Rubies · the Store" aria-label="Rubies and the Store"><b>♦</b><span id="owRuby">0</span></button>
            <button class="icon-btn" id="owBoards" aria-label="Boards" title="Boards: today, this week, fastest clears">🏆</button>
            <button class="icon-btn" id="owCouncil" aria-label="Galactic Council" title="Galactic Council">⚖</button>
            <button class="icon-btn" id="owSave" aria-label="Save and account" title="Save &amp; account"><span class="cl">☁</span></button>
            <button class="icon-btn" id="owSound" aria-label="Sound"></button>
            <button class="icon-btn" id="owSet" aria-label="Settings" title="Settings">⚙</button>
          </div>
        </div>
        <div class="ow-hint" id="owHint"><span id="owHintText">Tap a world, or your ship to go aboard</span><button class="hintmore" id="owHintMore" aria-expanded="false" aria-controls="owHintPop"><svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="6.4"/><path d="M8 7.3v4.1M8 4.8v.05"/></svg>Tips</button><ul class="hintpop hidden" id="owHintPop"><li>Tap a world</li><li>Drag down to see Sol</li><li>Tap a far dome to travel</li><li>Zoom out for the whole universe</li></ul></div>
        <div class="owtitle" id="owTitle"><span class="lchip none" id="owtLayer"></span><small id="owtTag"></small><h1 id="owtName"></h1><p id="owtLore"></p></div>
        <div class="layerinfo" id="layerInfo" role="dialog" aria-label="Layer of the great map"></div>
        <div class="rise" id="rise" aria-live="polite"><i class="rveil"></i><div class="rbox"><small id="riseKick"></small><h1 id="riseName"></h1><b id="riseTag"></b><p id="riseNote"></p></div></div>
        <div class="camctl hidden" id="camCtl">
          <button class="icon-btn" id="camL" title="Turn left (Q)" aria-label="Turn left">⟲</button>
          <button class="icon-btn" id="camR" title="Turn right (E)" aria-label="Turn right">⟳</button>
          <button class="icon-btn" id="camUp" title="Tilt up (R)" aria-label="Tilt up">▲</button>
          <button class="icon-btn" id="camDn" title="Tilt down (F)" aria-label="Tilt down">▼</button>
          <button class="icon-btn" id="camN" title="Face north" aria-label="Face north"><i id="camNeedle">N</i></button>
          <button class="icon-btn gyrobtn hidden" id="camGyro" title="Look around by tilting your phone" aria-label="Gyroscope"><svg viewBox="0 0 24 24"><rect x="8" y="4" width="8" height="16" rx="2"/><path d="M4.5 9.5a8 8 0 0 0 0 5M19.5 9.5a8 8 0 0 1 0 5"/><path d="M11 17h2"/></svg></button>
        </div>
        <div class="sheet hidden" id="owSheet"></div>
        <div class="dome-row"><button class="btn dome-btn" id="owDome">⤵ Enter the dome</button><button class="btn dome-btn flyout hidden" id="owOut" title="Out of the universe, to the Source and every universe beyond">✧ Fly out</button><i class="rowbreak"></i><button class="btn dome-btn map2d hidden" id="owMap2d">2D map</button></div>
      </div>
      <div class="layer modal hidden" id="pause"><div class="panel">
        <button class="icon-btn x pclose" id="pClose" aria-label="Close">✕</button>
        <h2 id="pTitle">PAUSED</h2>
        <div class="btns col">
          <div class="prow" id="pRow"><button class="btn ghost" id="pQuit">Leave mission</button><button class="btn primary" id="pResume">Resume</button><button class="btn ghost" id="pHome" hidden title="Home: The Lightworkers, more games and guides">⌂ Home</button><button class="btn primary" id="pDone" hidden>Done</button></div>
          <button class="btn set" id="pSound"></button>
          <button class="btn set" id="pQuality"></button>
          <button class="btn set" id="pAuto"></button>
          <button class="btn set" id="pView"></button>
          <button class="btn set" id="pShake"></button>
          <button class="btn set" id="pNums"></button>
          <button class="btn set" id="pGlow"></button>
          <button class="btn set" id="pAutoUlt"></button>
          <button class="btn set" id="pMouse"></button>
          <button class="btn set" id="pVoice"></button>
          <button class="btn set" id="pSpeed"></button>
          <button class="btn set" id="pFps"></button>
          <button class="btn set" id="pArms"></button>
          <button class="btn set" id="pLink"></button>
          <small class="pmore">MORE</small>
          <button class="btn link" id="pNews">What's new</button>
          <button class="btn link web" id="pFb">Feedback ↗</button>
          <button class="btn link" id="pAcct">Account &amp; save</button>
          <button class="btn link" id="pCtl">Controls</button>
          <button class="btn link" id="pGuide">How power works</button>
        </div>
      </div></div>
      <div class="layer modal hidden" id="ark"><div class="panel">
        <h2>THE ARK</h2><p class="muted">Permanent upgrades. Your Ark also gathers crystals while you are away.</p>
        <div id="arkRows"></div>
        <div class="btns"><button class="btn primary" id="arkClose">Done</button></div>
      </div></div>
      <div class="layer modal hidden" id="guide"><div class="panel guide">
        <h2>HOW POWER WORKS</h2>
        <div id="guideBody"></div>
        <div class="btns"><button class="btn primary" id="guideClose">Got it</button></div>
      </div></div>
      <div class="layer modal hidden" id="goalsP"><div class="panel goalsp">
        <h2 id="goalsTitle">GOALS</h2>
        <div id="goalsBody"></div>
        <div class="btns"><button class="btn" id="goalsGuide">How power works</button><button class="btn primary" id="goalsClose">Done</button></div>
      </div></div>
      <div class="layer modal hidden" id="store"><div class="panel store">
        <h2>THE STORE</h2>
        <div id="storeBody"></div>
        <div class="btns"><button class="btn primary" id="storeClose">Done</button></div>
      </div></div>
      <div class="layer modal hidden" id="newsP"><div class="panel news">
        <h2>WHAT'S NEW</h2>
        <div id="newsBody"></div>
        <div class="btns"><button class="btn web" id="newsFb">Feedback ↗</button><button class="btn primary" id="newsClose">Play</button></div>
      </div></div>
      <div class="layer modal hidden" id="acct"><div class="panel acct">
        <h2>YOUR PROGRESS</h2>
        <div id="acctBody"></div>
        <div class="btns"><button class="btn primary" id="acctClose">Done</button></div>
      </div></div>
      <div class="layer modal hidden" id="soundP"><div class="panel sound">
        <h2>SOUND &amp; MUSIC</h2>
        <div id="soundBody"></div>
        <div class="btns"><button class="btn primary" id="soundClose">Done</button></div>
      </div></div>
      <div class="layer modal hidden" id="council"><div class="panel council">
        <h2>THE GALACTIC COUNCIL</h2>
        <div id="councilBody"></div>
        <div class="btns"><button class="btn" id="councilStory">✧ The story</button><button class="btn primary" id="councilClose">Close</button></div>
      </div></div>
      <div class="gatehud hidden" id="gateHud">
        <div class="gh-top"><small>THE GATE WARDEN</small><b>Survive the crossing</b>
          <div class="gh-bar"><i id="ghBar"></i></div>
          <div class="gh-row"><span class="gh-hull" id="ghHull"></span><span class="gh-cry">◆ <b id="ghCry">0</b></span></div></div>
        <div class="gh-hint" id="ghHint"></div>
      </div>
      <div class="gatemsg" id="gateMsg"></div>
      <div class="sourceui hidden" id="sourceUI"><div class="src-white" id="srcWhite"></div><div class="src-line" id="srcLine"></div><div class="src-end hidden" id="srcEnd"></div><button class="btn src-skip" id="srcSkip">Skip ›</button></div>
      <div class="warp" id="warp"></div>
      <div class="cinebars" id="cineBars"><i></i><i></i></div>
      <div class="autogains" id="autoGains"></div>
      <div class="toast" id="toast"></div>
      <div class="layer modal hidden" id="ctl"><div class="panel ctl"><h2>CONTROLS</h2><div id="ctlBody"></div><div class="btns"><button class="btn primary" id="ctlClose">Done</button></div></div></div>
      <div class="layer modal hidden" id="sanctum"><div class="panel sanctum" id="sanctumP"></div></div>
      <div class="layer modal hidden" id="heroP"><div class="panel heropv" id="heroPBody"></div></div>
      <div class="layer modal hidden" id="boardP"><div class="panel goalsp boardp">
        <h2>BOARDS</h2>
        <div id="boardBody"></div>
        <div class="btns"><button class="btn primary" id="boardClose">Done</button></div>
      </div></div>
      <div class="hurt" id="hurt"></div>
    `;
    this.cache = {};
    this.bannerT = 0;
    $('hPause').onclick = () => app.pause(true);
    document.body.classList.toggle('touch', !!app.isMobile);
    press($('hUlt'), () => app.useUlt());
    press($('hDash'), () => app.mission && !app.paused && app.mission.dash());
    press($('hJump'), () => app.mission && !app.paused && app.mission.gather());
    $('pResume').onclick = () => app.pause(false);
    $('pQuit').onclick = () => {
      // (a first battle, until Giza is won: Leave mission asks once. Esc is the key most new computer players
      // press, for the opening shot, a hint or the controls card, and the menu it opens has Leave mission
      // first: in Dec 2026, 14 of 23 new computer players left their first battle from that menu)
      const m = app.mission, b = $('pQuit');
      const first = m && m.id === 'E1' && !((app.save.stars.E1 || 0) > 0) && !m.done;
      if (first && !b.classList.contains('sure')) {
        b.classList.add('sure');
        b.textContent = app.isMobile ? 'Leave? Tap again' : 'Leave? Click again';
        clearTimeout(this.quitT);
        this.quitT = setTimeout(() => { b.classList.remove('sure'); b.textContent = 'Leave mission'; }, 3000);
        return;
      }
      app.quitMission();
    };
    $('owSet').onclick = () => this.openSettings();
    $('pDone').onclick = () => $('pause').classList.add('hidden');
    // the ✕ in the corner: Done from the map, Resume in battle
    $('pClose').onclick = () => (this.pauseSettings ? $('pDone') : $('pResume')).click();
    $('pSound').onclick = () => this.openSound();
    $('pQuality').onclick = () => {
      app.cycleQuality();
      this.refreshPause();
    };
    $('owSound').onclick = () => this.openSound();
    $('srcSkip').onclick = () => app.overworld && app.overworld.source && app.overworld.source.skip();
    // turning and tilting the view inside a world: hold a button to keep going
    // (far out on the globe the same pad turns the view of the universe)
    const wm = () => {
      const ow = app.overworld;
      if (!ow) return null;
      if (ow.inWorld) return ow.worldMap;
      if (ow.inside && ow.inner && !ow.inHeart) return ow.inner;
      return ow.farPadShown ? ow : null;
    };
    for (const [id, y, p] of [['camL', -1, 0], ['camR', 1, 0], ['camUp', 0, 1], ['camDn', 0, -1]]) {
      const b = $(id);
      b.onpointerdown = (e) => {
        e.preventDefault();
        if (wm()) wm().camHold(y, p);
      };
      b.onpointerup = b.onpointerleave = b.onpointercancel = () => wm() && wm().camRelease();
    }
    $('camN').onclick = () => wm() && wm().camReset();
    // the gyroscope: only where there is one (phones and tablets)
    if ('DeviceOrientationEvent' in window && (navigator.maxTouchPoints || 0) > 0) {
      $('camGyro').classList.remove('hidden');
      $('camCtl').classList.add('has-gyro');
    }
    $('camGyro').onclick = () => this.toggleGyro();
    $('soundClose').onclick = () => {
      this.hide('soundP');
      if (this.soundFromPause) {
        if (this.soundFromSettings) this.openSettings();
        else this.showPause(true);
      }
    };
    $('arkClose').onclick = () => this.hide('ark');
    $('owSave').onclick = () => this.openAccount();
    // the cloud turns gold while you are signed in (your save is kept in your account)
    const cloudGold = () => {
      const C = this.app.cloud, on = !!(C && C.state === 'signed'), b = $('owSave');
      if (!b || b.classList.contains('on') === on) return;
      b.classList.toggle('on', on);
      b.title = on ? 'Signed in · save & account' : 'Save & account';
    };
    cloudGold();
    setInterval(cloudGold, 1000);
    $('owRubyBtn').onclick = () => this.openStore();
    $('storeClose').onclick = () => this.hide('store');
    $('boardClose').onclick = () => this.hide('boardP');
    $('goalsClose').onclick = () => this.hide('goalsP');
    $('goalsGuide').onclick = () => {
      this.hide('goalsP');
      this.openGuide();
    };
    // home to The Lightworkers (more games, guides, the dashboard): in Settings, beside Done
    $('pHome').onclick = () => {
      app.saveNow();
      location.href = 'https://thelightworkers.co.uk/';
    };
    $('owDome').onclick = () => {
      const ow = app.overworld;
      if (!ow) return;
      if (ow.inHeart) ow.exitHeart();
      else if (ow.inWorld) ow.exitWorld();
      else if (ow.inside) ow.exitDome();
      else ow.enterDome();
    };
    $('owOut').onclick = () => app.overworld && app.overworld.flyOut();
    // the hint's Tips: a tap opens every tip for this view (a mouse pointing at it too); a tap elsewhere closes them
    $('owHintMore').onclick = (e) => {
      e.stopPropagation();
      this.hintPop();
    };
    $('owHintMore').onmouseenter = () => matchMedia('(hover: hover)').matches && this.hintPop(true);
    $('owHint').onmouseleave = () => matchMedia('(hover: hover)').matches && this.hintPop(false);
    document.addEventListener('pointerdown', (e) => !$('owHint').contains(e.target) && this.hintPop(false));
    $('owMap2d').onclick = () => {
      const ow = app.overworld;
      if (!ow || !ow.inWorld) return;
      $('owMap2d').textContent = ow.worldMap.toggle2D() ? '3D view' : '2D map';
    };
    $('acctClose').onclick = () => this.hide('acct');
    $('owCouncil').onclick = () => this.openCouncil();
    $('owBoards').onclick = () => this.openBoard(undefined, this.boardTab || 'today');
    $('councilClose').onclick = () => this.hide('council');
    // the story's beginning again, from the Council
    $('councilStory').onclick = () => {
      this.hide('council');
      if (app.overworld && app.mode === 'overworld') app.overworld.enterPrologue();
    };
    $('guideClose').onclick = () => this.hide('guide');
    $('pGuide').onclick = () => this.openGuide();
    $('pCtl').onclick = () => this.controlsCard(true);
    $('pAcct').onclick = () => this.openAccount();
    $('pNews').onclick = () => this.openNews(true);
    $('newsClose').onclick = () => this.hide('newsP');
    // feedback goes to the contact page on the website (its Feedback topic), in a new tab
    $('pFb').onclick = $('newsFb').onclick = () => {
      app.saveNow();
      window.open('https://thelightworkers.co.uk/contact/?topic=feedback', '_blank', 'noopener');
    };
    $('ctlClose').onclick = () => this.hide('ctl');
    $('pAuto').onclick = () => {
      app.save.autoPick = !app.save.autoPick;
      app.saveNow();
      this.refreshPause();
    };
    // camera distance: close / normal / wide
    $('pView').onclick = () => {
      const order = ['normal', 'wide', 'close'];
      app.save.view = order[(order.indexOf(app.save.view || 'normal') + 1) % order.length];
      if (app.mission) app.mission.viewScale = { close: 0.86, normal: 1, wide: 1.15 }[app.save.view];
      app.saveNow();
      this.refreshPause();
    };
    $('pLink').onclick = async () => {
      const L = app.games;
      if (!L || !L.signed()) {
        this.toast('Sign in first: the link between your games lives on your account', 3);
        return;
      }
      app.save.linkAsked = true;
      app.saveNow();
      const ok = await L.set(!L.on);
      if (!ok) this.toast('Could not reach your account: try again in a moment', 3);
      else if (!L.on) this.toast('Your games are unlinked: each plays on its own. Nothing earned is taken away', 3.5);
      this.refreshPause();
    };
    $('pFps').onclick = () => {
      app.save.showFps = !app.save.showFps;
      app.saveNow();
      this.fpsMeter();
      this.refreshPause();
    };
    $('pSpeed').onclick = () => {
      const steps = [1, 1.25, 1.5];
      app.save.pace = steps[(steps.indexOf(app.save.pace || 1) + 1) % steps.length];
      app.saveNow();
      this.refreshPause();
    };
    $('pVoice').onclick = () => {
      app.save.announcer = app.save.announcer === false;
      app.sfx.voiceOff = !app.save.announcer;
      app.saveNow();
      this.refreshPause();
      if (app.save.announcer) app.sfx.announce('c50', 9);
    };
    $('pAutoUlt').onclick = () => {
      app.save.autoUlt = !app.save.autoUlt;
      app.saveNow();
      this.refreshPause();
      if (app.mission) this.ultCue(app.mission);
    };
    $('pArms').onclick = () => {
      app.save.armsStyle = FIRE_ORDER[(FIRE_ORDER.indexOf(fireStyleOf(app.save.armsStyle)) + 1) % FIRE_ORDER.length];
      app.saveNow();
      this.refreshPause();
      // at once, in the battle too: its colours and its shapes (the game's own sounds in every style)
      if (app.mission) app.mission.applyFireStyle();
    };
    $('pMouse').onclick = () => {
      app.save.mouseFollow = !app.save.mouseFollow;
      app.saveNow();
      this.refreshPause();
    };
    $('pGlow').onclick = () => {
      const order = ['balanced', 'soft', 'full'];
      app.save.glow = order[(order.indexOf(app.save.glow || 'balanced') + 1) % order.length];
      app.saveNow();
      this.refreshPause();
    };
    $('pShake').onclick = () => {
      app.save.noShake = !app.save.noShake;
      app.saveNow();
      this.refreshPause();
    };
    $('pNums').onclick = () => {
      app.save.noNums = !app.save.noNums;
      app.saveNow();
      this.refreshPause();
    };
    this.floaterEls = []; // (damage numbers are drawn in the battle's picture now: fx.js Numbers)
    this._v = new THREE.Vector3();
    this.root.addEventListener('click', (e) => {
      if (e.target.closest('button')) app.sfx.play('click');
    });
    this.colourGems();
  }

  // Crystals (◆) and rubies (♦) in any text of the game's screens, in their own colours, as on the
  // counters at the top: every card, goal, result and note, wherever its text comes from (they showed
  // in the text's own grey). The whole page is watched: the screens, the floating notes, the labels,
  // anything added later. Text in an option list or a field stays as it is, a ◆ that is only a
  // bullet (class deco) is not a crystal, and text whose colour the game chose itself (an inline
  // colour or --c close above it: the vault's blue ruby, a gain line) keeps it.
  colourGems() {
    const RX = /[◆♦]/;
    const owned = (p) => {
      for (let e = p, k = 0; e && k < 3; e = e.parentElement, k++) if (e.style && (e.style.color || e.style.getPropertyValue('--c'))) return true;
      return false;
    };
    const skip = (p) => !p || !!p.closest('.ic-cry, .ic-rub, .deco, option, select, textarea, input, svg, script, style') || owned(p);
    const wrap = (t) => {
      const p = t.parentElement;
      if (!RX.test(t.nodeValue) || skip(p)) return;
      const f = document.createDocumentFragment();
      for (const part of t.nodeValue.split(/([◆♦])/)) {
        if (!part) continue;
        if (part === '◆' || part === '♦') {
          const b = document.createElement('b');
          b.className = part === '◆' ? 'ic-cry' : 'ic-rub';
          b.textContent = part;
          f.appendChild(b);
        } else f.appendChild(document.createTextNode(part));
      }
      p.replaceChild(f, t);
    };
    const scan = (n) => {
      if (n.nodeType === 3) return wrap(n);
      if (n.nodeType !== 1 || !RX.test(n.textContent)) return;
      const w = document.createTreeWalker(n, NodeFilter.SHOW_TEXT), list = [];
      while (w.nextNode()) list.push(w.currentNode);
      list.forEach(wrap);
    };
    scan(document.body);
    new MutationObserver((ms) => {
      for (const m of ms) {
        if (m.type === 'characterData') wrap(m.target);
        else m.addedNodes.forEach(scan);
      }
    }).observe(document.body, { childList: true, subtree: true, characterData: true });
  }

  show(id) {
    const el = $(id), fresh = el.classList.contains('hidden');
    el.classList.remove('hidden');
    // a panel never sits under the cinematic letterbox (it hid the top and the buttons)
    if (el.classList.contains('modal')) this.cine(false);
    if (id === 'owSheet') {
      this.prepSheet(fresh);
      if (fresh) this.sheetAt = performance.now();
    }
  }
  hide(id) {
    // (a world's card shut again within moments of opening: counted, a sign a player may be lost)
    if (id === 'owSheet' && !$(id).classList.contains('hidden') && performance.now() - (this.sheetAt || 0) < 6000) this.app.quickClose();
    $(id).classList.add('hidden');
    if (id === 'owSheet') {
      document.body.classList.remove('sheet-open', 'sheet-mini');
      $('owSheet').classList.remove('mini');
    }
  }

  // Every card can be minimised: a button beside ✕ folds it down to its title bar, so you can look
  // at the world without losing the card; tap the bar (or the button again) to open it. On a phone
  // its handle does the same: drag it down to fold, up to open.
  prepSheet(fresh) {
    const el = $('owSheet');
    document.body.classList.add('sheet-open');
    // a different card opens fresh. A world picked on the globe opens folded on a phone (the world
    // stays in view, its main button in reach); anything you tapped to read (a place, a signal, the
    // Sun, the Heart) opens in full
    const key = (el.querySelector('.sheet-head h3, .placecard h3') || {}).textContent || '';
    // (once the player has folded or opened a card themself, every card keeps the way they left it,
    // on this device, until they change it again)
    const pref = this.foldPref();
    if (fresh || key !== el.dataset.key) this.sheetMini(pref !== null ? pref : !!this.foldNext && matchMedia('(max-aspect-ratio: 1/1)').matches);
    this.foldNext = false;
    el.dataset.key = key;
    if (fresh) el.scrollTop = 0;
    if (!el.querySelector('.sheet-grab')) {
      const g = document.createElement('button');
      g.className = 'sheet-grab';
      g.setAttribute('aria-label', 'Fold or open the card');
      g.innerHTML = '<i></i>';
      el.prepend(g);
      let y0 = null;
      g.onpointerdown = (e) => {
        y0 = e.clientY;
        try {
          g.setPointerCapture(e.pointerId);
        } catch (err) { /* ignore */ }
      };
      g.onpointerup = (e) => {
        const dy = y0 === null ? 0 : e.clientY - y0;
        y0 = null;
        this.sheetMini(Math.abs(dy) < 10 ? !el.classList.contains('mini') : dy > 0, true);
      };
    }
    // the minimise button, beside ✕ (a world's card has a title bar; a place's or a star's card has
    // its top line)
    const head = el.querySelector('.sheet-head') || el.querySelector('.placecard .pc-top'), x = head && head.querySelector('.x');
    if (x && !head.querySelector('.minbtn')) {
      const grp = document.createElement('div');
      grp.className = 'headbtns';
      const mb = document.createElement('button');
      mb.className = 'icon-btn minbtn';
      mb.setAttribute('aria-label', 'Minimise');
      mb.onclick = (e) => {
        e.stopPropagation();
        this.sheetMini(!el.classList.contains('mini'), true);
      };
      x.replaceWith(grp);
      grp.append(mb, x);
      // folded, the whole title bar opens it again (on a place's or a star's card, its title too)
      const opener = head.classList.contains('pc-top') ? head.closest('.placecard') : head;
      opener.onclick = (e) => {
        if (el.classList.contains('mini') && !e.target.closest('.x') && !e.target.closest('.sheet-btns')) this.sheetMini(false, true);
      };
    }
    this.sheetMini(el.classList.contains('mini'));
  }

  // the way the player last left a card, folded or open (null: they have not chosen yet)
  foldPref() {
    try {
      const v = localStorage.getItem('dw.fold');
      return v === '1' ? true : v === '0' ? false : null;
    } catch (e) {
      return null;
    }
  }

  // user: the player folded or opened it themself (kept for every card after)
  sheetMini(on, user = false) {
    const el = $('owSheet');
    if (on && !el.querySelector('.sheet-head .x, .placecard .pc-top .x')) on = false; // a card with no title bar cannot fold
    if (user) {
      try {
        localStorage.setItem('dw.fold', on ? '1' : '0');
      } catch (e) { /* storage blocked: this visit only */ }
    }
    el.classList.toggle('mini', on);
    document.body.classList.toggle('sheet-mini', on);
    const mb = el.querySelector('.minbtn');
    if (mb) {
      // (a drawn chevron: the ▾ ▴ characters stayed tiny at any size)
      mb.innerHTML = `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="${on ? 'M6 15l6-6 6 6' : 'M6 9l6 6 6-6'}"/></svg>`;
      mb.title = on ? 'Open the card' : 'Minimise: see the world';
    }
  }
  set(id, key, val, fn) {
    if (this.cache[id + key] === val) return;
    this.cache[id + key] = val;
    fn($(id), val);
  }

  // ------------------------------------------------------------ HUD
  showHUD(m) {
    this.cache = {};
    this.cine(false);
    for (const id of ['ow', 'owSheet', 'results', 'lvlup', 'pause', 'ark', 'chest', 'guide', 'hCombo']) this.hide(id);
    for (const el of this.floaterEls) el.style.opacity = 0;
    this.show('hud');
    // (a star's trial without weapons: no weapons, no ultimate and no levels shown, so none are looked for)
    $('hud').classList.toggle('silent', !!m.silent);
    $('hUltT').innerHTML = m.heroDef.ultName + (this.app.isMobile ? '' : '<small>Space</small>');
    $('hUlt').style.setProperty('--c', m.heroDef.color);
    $('hDash').style.setProperty('--c', m.heroDef.color);
    $('hDashT').innerHTML = 'STEP' + (this.app.isMobile ? '<small>or 2× tap</small>' : '<small>Shift</small>');
    $('hJumpT').innerHTML = ((m.special && m.special.jumpLabel) || 'GATHER') + (this.app.isMobile ? '' : '<small>E</small>'); // (on the beam into a star: LEAP)
    $('hJump').style.setProperty('--c', m.heroDef.color);
    $('hUltGlow').style.setProperty('--c', m.heroDef.color);
    $('hUltCue').style.setProperty('--c', m.heroDef.color);
    this.ultCue(m);
    press($('hUltCue'), () => this.app.useUlt());
    $('hBoss').classList.add('hidden');
    $('hBeacon').classList.toggle('hidden', !m.beacon);
    $('hStage').style.setProperty('--c', '#' + m.theme.accent.toString(16).padStart(6, '0'));
    // a friend's challenge: their time or score beside yours, under the goal (updateHUD)
    const C = m.opts && m.opts.challenge;
    $('hCh').classList.toggle('hidden', !C || !!C.stale);
    $('hCh').classList.remove('over', 'ahead');
  }
  hideHUD() {
    this.hide('hud');
  }
  // The HUD is brought up to date ten times a second, not every frame. In a busy fight its numbers
  // change on every frame (the score, the combo, the light bar, the ultimate's ring), and each change
  // made the browser lay out and repaint the page over the game: on the iPhone that was most of the
  // late frames in a heavy fight (17% late with the HUD, 1% without it; measured 2026-12-04).
  updateHUD(m) {
    const now = performance.now();
    if (m === this._hudM && now - (this._hudAt || 0) < 100) return;
    this._hudM = m;
    this._hudAt = now;
    this.set('hLvl', 't', m.level, (el, v) => (el.textContent = v));
    this.set('hLvl', 'pend', m.pendingLevels > 0, (el, v) => el.classList.toggle('pending', v));
    this.set('hXp', 'w', Math.round((m.xp / m.need) * 200) / 200, (el, v) => (el.style.transform = `scaleX(${v})`));
    this.set('hHp', 'w', Math.round((m.hp / m.stats.maxHp) * 200) / 200, (el, v) => (el.style.transform = `scaleX(${v})`));
    this.set('hHpT', 't', Math.ceil(m.hp) + '/' + Math.round(m.stats.maxHp), (el, v) => (el.textContent = v));
    this.set('hCry', 't', m.crystalsGot, (el, v) => (el.textContent = fmtNum(v)));
    this.set('hObj', 't', m.objectiveText(), (el, v) => (el.textContent = v));
    // (a challenge: "⚔ ALIN 3:12 · you 1:05", red once their time has passed; a Daily's points turn gold when ahead)
    const C = m.opts && m.opts.challenge;
    if (C && !C.stale) {
      const mine = C.daily ? m.score() : m.t;
      // (a line from the challenger's pace, for a few seconds of play after each of their marks: see paceMsg)
      const Q = !C.daily && this._paceQ && this._paceQ.m === m ? this._paceQ.items.find((x) => m.t >= x.start && m.t < x.end) : null;
      this.set('hCh', 't', Q ? Q.text : C.daily ? `⚔ ${C.by} ${fmtInt(C.score)} · you ${fmtInt(mine)}` : `⚔ ${C.by} ${fmtTime(C.time)} · you ${fmtTime(Math.floor(mine))}`, (el, v) => (el.textContent = v));
      this.set('hCh', 'c', Q ? Q.cls : C.daily ? (mine > C.score ? 'ahead' : '') : Math.floor(mine) >= C.time ? 'over' : '', (el, v) => {
        el.classList.toggle('over', v === 'over');
        el.classList.toggle('ahead', v === 'ahead');
      });
    }
    // the stage's own progress, under the objective (the hero's level is the bar at the top)
    const sp = m.stageProgress();
    this.set('hStage', 'w', sp === null ? -1 : Math.round(sp * 100) / 100, (el, v) => {
      el.classList.toggle('hidden', v < 0);
      if (v >= 0) el.style.setProperty('--p', v * 360 + 'deg');
    });
    const ultP = Math.round(m.ult * 100);
    this.set('hUlt', 'p', ultP, (el, v) => {
      el.style.setProperty('--p', v + '%');
      el.classList.toggle('ready', v >= 100);
    });
    this.set('hUlt', 'vis', m.phase === 'play', (el, v) => (el.style.visibility = v ? 'visible' : 'hidden'));
    const jumpP = m.gatherMax ? Math.round((1 - (m.gatherCd || 0) / m.gatherMax) * 100) : 100;
    this.set('hJump', 'p', jumpP, (el, v) => {
      el.style.setProperty('--p', v + '%');
      el.classList.toggle('ready', v >= 100);
    });
    this.set('hJump', 'vis', m.phase === 'play', (el, v) => (el.style.visibility = v ? 'visible' : 'hidden'));
    const dashP = m.dashMax ? Math.round((1 - (m.dashCd || 0) / m.dashMax) * 100) : 100;
    this.set('hDash', 'p', dashP, (el, v) => {
      el.style.setProperty('--p', v + '%');
      el.classList.toggle('ready', v >= 100);
    });
    this.set('hDash', 'vis', m.phase === 'play', (el, v) => (el.style.visibility = v ? 'visible' : 'hidden'));
    // health running low: the screen's edge beats red, harder the lower it goes
    const hpR = m.hp / m.stats.maxHp;
    this.set('hLow', 'k', hpR < 0.35 && m.phase === 'play' ? Math.round((1 - hpR / 0.35) * 10) / 10 : -1, (el, v) => {
      el.classList.toggle('on', v >= 0);
      el.style.setProperty('--k', Math.max(0, v));
    });
    const ready = ultP >= 100 && m.phase === 'play' && !m.player.dead;
    this.set('hUltCue', 'on', ready, (el, v) => {
      el.classList.toggle('on', v);
      $('hUltGlow').classList.toggle('on', v);
      if (v) this.app.sfx.play('rare');
    });
    const B = m.boss;
    this.set('hBoss', 'show', !!B && (B.active || B.dead), (el, v) => el.classList.toggle('hidden', !v));
    if (B) {
      this.set('hBoss', 'name', (B.mini ? 'MINI-BOSS · ' : '') + B.name + (B.phaseN >= 3 ? ' · LAST STAND' : B.phaseN === 2 ? ' · PHASE 2' : ''), (el, v) => (el.querySelector('span').textContent = v));
      // a final boss's bar is marked where it changes (two thirds, one third)
      this.set('hBoss', 'phased', !B.mini, (el, v) => el.classList.toggle('phased', v));
      this.set('hBoss', 'ph', B.phaseN || 1, (el, v) => (el.dataset.ph = v));
      this.set('hBoss', 'w', Math.round((B.hp / B.max) * 200) / 200, (el, v) => (el.querySelector('i').style.transform = `scaleX(${v})`));
      // (a challenge: a gold line where the challenger had this guardian's health at the same moment)
      const pf = B === m.paceBoss && m.paceBossAt ? m.paceBossAt() : null;
      this.set('hBossPace', 'x', pf === null ? -1 : Math.round(pf * 200) / 2, (el, v) => { el.classList.toggle('hidden', v < 0); if (v >= 0) el.style.left = v + '%'; });
    }
    if (m.beacon) this.set('hBeacon', 'w', Math.round((m.beacon.hp / m.beacon.max) * 200) / 200, (el, v) => (el.querySelector('i').style.transform = `scaleX(${v})`));
    const kit = Object.entries(m.weapons).map(([id, l]) => `${id}${l}`).join() + '|' + Object.entries(m.passives).map(([id, l]) => `${id}${l}`).join();
    this.set('hCombo', 'n', m.combo >= 5 ? m.combo : 0, (el, v) => {
      el.classList.toggle('hidden', !v);
      if (v) {
        const cn = $('hComboN');
        cn.textContent = v;
        // (the pop is played by the browser's own animation call: restarting a CSS animation meant
        // asking for the element's width, which made the browser lay the whole page out on the spot)
        if (cn.animate) cn.animate([{ transform: 'scale(1.4)' }, { transform: 'scale(1)' }], { duration: 180, easing: 'ease-out' });
        el.style.setProperty('--h', Math.min(1, v / 150));
      }
    });
    // active power-ups: an icon with a draining bar each
    const pk = Object.keys(m.powers || {}).join() + (m.arms ? '|' + m.arms.id : '');
    this.set('hPowers', 'k', pk, (el) => {
      el.innerHTML = (m.arms ? `<span class="armspip" style="--c:${ARMS[m.arms.id].color}" data-a="${m.arms.id}"><b>${ARMS[m.arms.id].icon}</b><i></i></span>` : '')
        + Object.keys(m.powers).map((id) => `<span style="--c:${POWERUPS[id].color}" data-p="${id}"><b>${POWERUPS[id].icon}</b><i></i></span>`).join('');
    });
    if (m.arms) {
      const s = $('hPowers').querySelector('[data-a]');
      if (s) s.querySelector('i').style.transform = `scaleX(${Math.max(0, m.arms.t / ARMS[m.arms.id].dur)})`;
    }
    if (pk) for (const s of $('hPowers').children) {
      const id = s.dataset.p;
      if (m.powers[id] !== undefined) s.querySelector('i').style.transform = `scaleX(${Math.max(0, m.powers[id] / POWERUPS[id].dur)})`;
    }
    this.set('hKit', 'k', kit, (el) => {
      const w = Object.entries(m.weapons).map(([id, l]) => (l >= 6
        ? `<span class="evo" style="--c:#ffc94d">${WEAPONS[id].evo.icon}<sub>★</sub></span>`
        : `<span style="--c:${WEAPONS[id].color}">${WEAPONS[id].icon}<sub>${l}</sub></span>`));
      const p = Object.entries(m.passives).map(([id, l]) => `<span class="pas" style="--c:${PASSIVES[id].color}">${PASSIVES[id].icon}<sub>${l}</sub></span>`);
      el.innerHTML = w.join('') + p.join('');
    });
  }

  // an announcement: a small line near the top, out of the fight's way; big moments (a stage
  // opening, a boss arriving, the end) keep the large title across the screen
  // With a mouse over the maps: the pointer becomes a hand over anything that can be clicked, and a
  // small tip by it says what it is (text null: back to the arrow, no tip). Kept inside the window.
  hoverTip(text, x = 0, y = 0) {
    const cv = this.app.canvas;
    let el = this.tipEl;
    if (!el) {
      el = this.tipEl = document.createElement('div');
      el.className = 'hovertip';
      document.body.appendChild(el);
      cv.addEventListener('pointerleave', () => this.hoverTip(null));
    }
    if (!text || this.app.mode === 'mission') {
      el.classList.remove('on');
      if (cv.style.cursor) cv.style.cursor = '';
      return;
    }
    if (el.textContent !== text) el.textContent = text;
    const w = el.offsetWidth, h = el.offsetHeight;
    const tx = x + 16 + w > innerWidth - 8 ? x - 12 - w : x + 16, ty = y + 18 + h > innerHeight - 8 ? y - 12 - h : y + 18;
    el.style.transform = `translate(${Math.round(tx)}px, ${Math.round(ty)}px)`;
    el.classList.add('on');
    cv.style.cursor = 'pointer';
  }

  // A big name never runs past its box. These titles are filled with a gradient that only shows
  // inside the box, so a long word (Whispering, say) was simply cut off at its edge: it is set
  // smaller until it fits. (Measure before the show starts: the opening letter-spacing is wider.)
  fit(el, min = 18) {
    if (!el) return;
    el.style.fontSize = '';
    const w = el.clientWidth;
    if (!w) return;
    let fs = parseFloat(getComputedStyle(el).fontSize);
    for (let i = 0; i < 10 && el.scrollWidth > w + 1 && fs > min; i++) {
      fs = Math.max(min, Math.floor(fs * (w / el.scrollWidth) * 0.97));
      el.style.fontSize = fs + 'px';
    }
  }

  // the move hint for a newcomer who has not moved yet (mission.js watchStill): a finger (or a mouse)
  // sweeping across, and the words, low on the screen; it stays until the first move
  moveHint(on) {
    let el = $('moveHint');
    if (!on) {
      if (el) el.classList.remove('on');
      return;
    }
    if (!el) {
      el = document.createElement('div');
      el.id = 'moveHint';
      el.setAttribute('aria-live', 'polite');
      document.body.appendChild(el);
    }
    const touch = this.app.isMobile || matchMedia('(pointer: coarse)').matches;
    el.innerHTML = `<div class="mh-track"><i class="mh-dot"></i></div><b>${touch ? 'Drag anywhere to move' : 'Hold the mouse to move, or use WASD'}</b><small>Your light fights on its own: you only steer</small>`;
    void el.offsetWidth;
    el.classList.add('on');
  }

  // a banner or the controls card on screen (the move hint waits for both: one message at a time)
  topBusy() {
    const b = $('banner'), c = $('ctlCard');
    return !!((b && b.classList.contains('on')) || (c && c.classList.contains('on')));
  }
  // a challenge's split at one of the challenger's marks (mission.js trackPace): d seconds behind (or ahead, below 0)
  paceSplit(d, C) {
    const s = Math.round(Math.abs(d));
    if (s < 1) this.paceMsg(`⚔ Level with ${C.by}`, '');
    else this.paceMsg(`⚔ ${fmtTime(s)} ${d < 0 ? 'ahead of' : 'behind'} ${C.by}`, d < 0 ? 'ahead' : 'over');
  }
  // a line in place of the challenge's times for 4 s of play (a pause or a level-up card does not use it up). A
  // split shows at once, over anything waiting; a note waits for the line before it.
  paceMsg(text, cls, note = false) {
    const m = this.app.mission;
    if (!m) return;
    const items = this._paceQ && this._paceQ.m === m ? this._paceQ.items.filter((x) => x.end > m.t) : [];
    const start = note && items.length ? items[items.length - 1].end : m.t;
    if (!note) items.length = 0;
    items.push({ text, cls, start, end: start + 4 });
    this._paceQ = { m, items };
    this._hudAt = 0; // (shown on the next update)
  }
  // fn, from `after` ms on, once no banner or controls card is up (a challenge's banner stays up to 5 s: the
  // controls card and the move hint went up over it). Given up after 12 s.
  whenFree(fn, after = 0) {
    const t0 = performance.now() + after;
    const go = () => (this.topBusy() && performance.now() - t0 < 12000 ? setTimeout(go, 250) : fn());
    setTimeout(go, after);
  }

  // the move hint steps aside for a choice or the pause menu; back in play it comes again
  // (mission.js watchStill shows it once more if the player has still not moved)
  stillHintAside() {
    const m = this.app.mission;
    if (m && m.stillHint) {
      m.stillHint = false;
      this.moveHint(false);
    }
  }

  banner(title, sub = '', dur = 2, big = false) {
    $('bTitle').textContent = title;
    $('bSub').textContent = sub;
    const b = $('banner');
    b.classList.toggle('big', !!big);
    b.classList.remove('on');
    // (a small banner sits where the toast does: the newer message wins, so a tip never shows through a strike's
    // words; Dec 2026)
    if (!big) {
      const t = $('toast');
      if (t && t.classList.contains('on')) clearTimeout(this.toastTimer), t.classList.remove('on');
    }
    this.fit($('bTitle'));
    void b.offsetWidth;
    b.classList.add('on');
    clearTimeout(this.bannerTimer);
    this.bannerTimer = setTimeout(() => b.classList.remove('on'), dur * 1000);
  }

  // a quiet "saved" chip at the top: the game kept your progress (cloud: your account has it too).
  // Never in the middle of a battle, and not more than once in a while.
  noteSaved(kind = 'local') {
    const app = this.app, now = performance.now();
    if (app.mode === 'mission' && app.mission && app.mission.phase === 'play') return;
    if (now - (this.savedAt || -1e9) < (kind === 'cloud' ? 4000 : 12000)) return;
    this.savedAt = now;
    let el = $('saveChip');
    if (!el) {
      el = document.createElement('div');
      el.id = 'saveChip';
      el.className = 'savechip';
      $('ui').appendChild(el);
    }
    el.textContent = kind === 'cloud' ? '✓ Saved to your account' : '✓ Game saved';
    el.classList.remove('on');
    void el.offsetWidth;
    el.classList.add('on');
    clearTimeout(this.saveChipT);
    this.saveChipT = setTimeout(() => el.classList.remove('on'), 1900);
  }

  toast(msg, dur = 3) {
    const t = $('toast');
    t.innerHTML = msg;
    t.classList.add('on');
    clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => t.classList.remove('on'), dur * 1000);
  }

  // (restarted without asking the page for a measurement, which made it lay everything out on the spot,
  // at every hit taken; and when the flash has played the layer is let go, so it is not drawn at all)
  hurt() {
    const h = $('hurt');
    if (h._t) clearTimeout(h._t);
    h.classList.remove('on');
    requestAnimationFrame(() => {
      h.classList.add('on');
      h._t = setTimeout(() => h.classList.remove('on'), 500);
    });
  }

  // ------------------------------------------------------------ cards
  // before → after numbers, like the genre's best level-up screens
  statLines(c) {
    const fmt = (v) => (Number.isInteger(v) ? String(v) : v.toFixed(1));
    const L = {
      bolt: [['dmg', 'Damage'], ['n', 'Bolts'], ['cd', 'Shots/s', (v) => 1 / v], ['pierce', 'Pierce']],
      halo: [['n', 'Orbs'], ['dmg', 'Damage'], ['r', 'Orbit']],
      pulse: [['dmg', 'Damage'], ['r', 'Radius'], ['cd', 'Every', (v) => v, 's']],
      arc: [['chain', 'Jumps'], ['dmg', 'Damage'], ['cd', 'Every', (v) => v, 's'], ['strikes', 'Strikes']],
      spire: [['max', 'Spires'], ['dmg', 'Damage'], ['life', 'Lasts', (v) => v, 's'], ['rate', 'Shots/s', (v) => 1 / v]],
      spear: [['dmg', 'Damage'], ['n', 'Lances'], ['width', 'Width'], ['cd', 'Every', (v) => v, 's']],
      chakram: [['n', 'Discs'], ['dmg', 'Damage'], ['range', 'Reach'], ['cd', 'Every', (v) => v, 's']],
      meteor: [['n', 'Stars'], ['dmg', 'Damage'], ['r', 'Blast'], ['cd', 'Every', (v) => v, 's']],
      frost: [['r', 'Radius'], ['slow', 'Slow', (v) => Math.round(v * 100), '%'], ['dmg', 'Chill dmg'], ['vuln', 'Shatter', (v) => Math.round(v * 100), '%']],
      mine: [['max', 'Mines'], ['dmg', 'Damage'], ['r', 'Blast'], ['cd', 'Every', (v) => v, 's']],
      wisp: [['n', 'Wisps'], ['dmg', 'Damage'], ['cd', 'Every', (v) => v, 's']],
      gravity: [['n', 'Wells'], ['r', 'Radius'], ['dmg', 'Burst'], ['cd', 'Every', (v) => v, 's']],
      harp: [['n', 'Strings'], ['dmg', 'Damage'], ['sing', 'Song'], ['cd', 'Every', (v) => v, 's'], ['len', 'Length']],
      wave: [['n', 'Waves'], ['dmg', 'Damage'], ['arc', 'Width', (v) => v, '°'], ['range', 'Reach'], ['cd', 'Every', (v) => v, 's'], ['brk', 'Crash']],
      prism: [['n', 'Rays'], ['dmg', 'Damage'], ['sweep', 'Sweep', (v) => v, '°'], ['range', 'Reach'], ['cd', 'Every', (v) => v, 's']],
      comet: [['dps', 'Burn', (v) => v, '/s'], ['life', 'Tail', (v) => v, 's'], ['w', 'Width'], ['burn', 'Burns', (v) => v, 's']],
      bloom: [['n', 'Flowers'], ['dps', 'Fever', (v) => v, '/s'], ['r', 'Radius'], ['jumps', 'Jumps'], ['cd', 'Every', (v) => v, 's']],
      crown: [['n', 'Shards'], ['dmg', 'Damage'], ['freeze', 'Freeze', (v) => v, 's'], ['regrow', 'Regrow', (v) => v, 's'], ['range', 'Reach']],
      rings: [['n', 'Rings'], ['dmg', 'Damage'], ['w', 'Width'], ['gap', 'Gap', (v) => Math.round(v * 57.3), '°'], ['spd', 'Turn']],
      rogue: [['n', 'Planets'], ['dmg', 'Damage'], ['pr', 'Size'], ['a', 'Orbit'], ['per', 'Swing', (v) => v, 's']],
      flail: [['n', 'Stars'], ['dmg', 'Damage'], ['hr', 'Size'], ['len', 'Chain'], ['spin', 'Swing']],
      sburst: [['n', 'Shards'], ['seed', 'Shard'], ['dmg', 'Splinter'], ['k', 'Burst'], ['rng', 'Reach']],
      lunar: [['n', 'Moons'], ['dmg', 'Damage'], ['r', 'Shadow'], ['vuln', 'Weakens', (v) => Math.round((v - 1) * 100), '%']],
      devil: [['n', 'Devils'], ['dmg', 'Damage'], ['r', 'Size'], ['cap', 'Holds'], ['life', 'Lasts', (v) => v, 's'], ['spd', 'Speed']],
      warpgate: [['n', 'Gates'], ['dmg', 'Damage'], ['cap', 'Takes'], ['r', 'Size'], ['cd', 'Every', (v) => v, 's'], ['life', 'Open', (v) => v, 's']],
    };
    const P = {
      swift: ['Speed', 8, '%'], vital: ['Max health', 20, ''], magnet: ['Pickup range', 35, '%'], focus: ['Recharge', 8, '%'], might: ['Damage', 12, '%'],
      amplify: ['Area', 12, '%'], aegis: ['Damage taken', 8, '%', '−'], wisdom: ['Light gained', 12, '%'], sustain: ['Lasting', 12, '%'], mass: ['Big foes', 15, '%'],
    };
    if (c.kind === 'p') {
      const lvB = c.level - (c.gain || 1);
      if (c.id === 'echo') {
        return [`Projectiles <s>+${lvB}</s> → <b>+${c.level}</b>`, 'Bolts, lances, discs, stars, flowers'];
      }
      const [name, per, unit, sign = '+'] = P[c.id];
      return [`${name} <s>${sign}${lvB * per}${unit}</s> → <b>${sign}${c.level * per}${unit}</b>`];
    }
    if (c.kind !== 'w' && c.kind !== 'evo') return [];
    const W = WEAPONS[c.id];
    const from = c.kind === 'evo' ? 5 : c.level - (c.gain || 1);
    const a = from ? W.stats(from) : null, b = W.stats(c.level);
    const out = [];
    for (const [k, name, f = (v) => v, unit = ''] of L[c.id]) {
      const vb = f(b[k]);
      if (!a) {
        if (vb) out.push(`${name} <b>${fmt(vb)}${unit}</b>`);
        continue;
      }
      const va = f(a[k]);
      if (Math.abs(va - vb) > 1e-6) out.push(`${name} <s>${fmt(va)}${unit}</s> → <b>${fmt(vb)}${unit}</b>`);
    }
    return out.slice(0, 3);
  }

  // a weapon's three bars on a level-up card: damage, rate and reach, now (dim) and at the level offered
  // (bright), measured (data.js WEAPON_BARS; the reach from its own range)
  wbarsHTML(c) {
    if (c.kind !== 'w' && c.kind !== 'evo') return '';
    const W = WEAPONS[c.id];
    if (!W) return '';
    const next = c.kind === 'evo' ? W.max + 1 : c.level, now = c.kind === 'evo' ? W.max : c.level - (c.gain || 1);
    return wbarsMarkup(weaponBars(c.id, now, next));
  }

  pips(c) {
    if (c.kind !== 'w' && c.kind !== 'p') return '';
    const before = c.level - (c.gain || 1);
    let s = '';
    for (let i = 1; i <= 5; i++) s += `<i class="${i <= before ? 'on' : i <= c.level ? 'new' : ''}"></i>`;
    return `<div class="pips5">${s}</div>`;
  }

  // A card that completes an evolution (the partner of a maxed weapon, or the level that maxes a weapon whose partner is
  // owned): the name of what it unlocks. Most players never found evolutions: the cards only showed a small icon sum
  evoKey(c, m) {
    if (!m) return '';
    if (c.kind === 'p') {
      const w = partnerWeapon(c.id, m.weapons);
      return w && (m.weapons[w] || 0) >= WEAPONS[w].max && !m.passives[c.id] ? WEAPONS[w].evo.name : '';
    }
    if (c.kind === 'w') {
      const W = WEAPONS[c.id];
      return c.level >= W.max && (m.passives[W.evo.with] || 0) > 0 ? W.evo.name : '';
    }
    return '';
  }

  evoChip(c, m) {
    if (c.kind === 'w') {
      const W = WEAPONS[c.id], P = PASSIVES[W.evo.with];
      const has = m && (m.passives[W.evo.with] || 0) > 0;
      return `<div class="evochip" title="Max ${W.name} and own ${P.name}"><span style="--c:${W.color}">${W.icon}</span>+<span class="${has ? '' : 'dim'}" style="--c:${P.color}">${P.icon}</span>→<span class="evo">${W.evo.icon}</span></div>`;
    }
    if (c.kind === 'p') {
      const id = partnerWeapon(c.id, m && m.weapons);
      const W = WEAPONS[id];
      const has = m && m.weapons[id];
      return `<div class="evochip" title="Partner of ${W.name}"><span class="${has ? '' : 'dim'}" style="--c:${W.color}">${W.icon}</span>+<span style="--c:${PASSIVES[c.id].color}">${PASSIVES[c.id].icon}</span>→<span class="evo">${W.evo.icon}</span></div>`;
    }
    if (c.kind === 'evo') {
      const W = WEAPONS[c.id], P = PASSIVES[W.evo.with];
      return `<div class="evochip"><span style="--c:${W.color}">${W.icon}</span>+<span style="--c:${P.color}">${P.icon}</span>→<span class="evo">${W.evo.icon}</span></div>`;
    }
    return '';
  }

  loadout(m) {
    const slot = (icon, color, lvl, evo) => `<span class="slot${evo ? ' evo' : ''}" style="--c:${color}">${icon}${lvl ? `<sub>${evo ? '★' : lvl}</sub>` : ''}</span>`;
    const ws = Object.entries(m.weapons).map(([id, l]) => slot(l >= 6 ? WEAPONS[id].evo.icon : WEAPONS[id].icon, l >= 6 ? '#ffc94d' : WEAPONS[id].color, l, l >= 6));
    const ps = Object.entries(m.passives).map(([id, l]) => slot(PASSIVES[id].icon, PASSIVES[id].color, l));
    while (ws.length < 4) ws.push('<span class="slot empty"></span>');
    while (ps.length < 4) ps.push('<span class="slot empty"></span>');
    return `<div class="loadout"><div>${ws.join('')}</div><div>${ps.join('')}</div></div>`;
  }

  cardInfo(c, m) {
    let icon, name, desc, color, tag, hint = '';
    if (c.kind === 'evo') {
      const W = WEAPONS[c.id];
      icon = W.evo.icon; name = W.evo.name; color = '#ffc94d'; desc = W.evo.desc; tag = 'EVOLUTION';
    } else if (c.kind === 'w') {
      const W = WEAPONS[c.id];
      icon = W.icon; name = W.name; color = W.color;
      desc = c.gain > 1 ? `Jumps to level ${c.level}! ` + W.desc[c.level - 1] : W.desc[c.level - 1];
      tag = (c.level - (c.gain || 1) === 0 ? 'NEW' : 'LV ' + c.level);
      const owns = m && (m.passives[W.evo.with] || 0) > 0;
      // (on a phone the line shows only where it matters: a weapon from LV 3, or whose partner is owned)
      hint = `<span class="hint${owns ? ' ok' : ''}${owns || c.level >= 3 ? ' show' : ''}">Max it + ${PASSIVES[W.evo.with].name}${owns ? ' ✓' : ''} → <b>${esc(W.evo.name)}</b></span>`;
    } else if (c.kind === 'p') {
      const P = PASSIVES[c.id];
      icon = P.icon; name = P.name; color = P.color; desc = P.desc + (c.gain > 1 ? ' (×2)' : '');
      tag = (c.level - (c.gain || 1) === 0 ? 'NEW' : 'LV ' + c.level);
      const w = partnerWeapon(c.id, m && m.weapons);
      const owns = m && m.weapons[w];
      hint = `<span class="hint${owns ? ' ok show' : ''}">${WEAPONS[w].name}${owns ? ' ✓' : ''} at max + this → <b>${esc(WEAPONS[w].evo.name)}</b></span>`;
    } else {
      // (a drawn cross, not the font's ✚: a glyph sits a little high or low in its box, by font; the user saw it off centre)
      icon = '<svg class="plus" viewBox="0 0 24 24" aria-hidden="true"><path d="M9.5 3h5v6.5H21v5h-6.5V21h-5v-6.5H3v-5h6.5z"/></svg>'; name = 'Restore'; color = '#ff7a9a'; desc = 'Heal 40 health.'; tag = '';
    }
    const r = c.rarity || RARITY[0];
    const bonus = c.kind !== 'evo' && (r.cry || r.heal) ? `<span class="bonus">${r.heal ? 'Full heal · ' : ''}+${r.cry} ◆</span>` : '';
    return { icon, name, desc, color, tag, hint, r, bonus };
  }

  // a weapon card names the weapon it works with: lit when you already own it
  synChip(c, m) {
    if (c.kind !== 'w' || !m) return '';
    const S = SYNERGIES.find((x) => (x.a === c.id || x.b === c.id) && !(m.syn && m.syn.has(x.id)));
    if (!S) return '';
    const other = S.a === c.id ? S.b : S.a, W = WEAPONS[other], owned = !!m.weapons[other];
    return owned
      ? `<span class="synchip on">✦ Synergy: ${S.name} · with ${W.icon} ${W.name}</span>`
      : `<span class="synchip">Pairs with ${W.icon} ${W.name}</span>`;
  }

  // ------------------------------------------------------------ level up
  showLevelUp(choices, h, m) {
    this.banishMode = false;
    // (a first battle, before Giza has ever been won: plain cards, a name, what it does and its numbers;
    // the bars, evolution recipes and tips, and the Reroll, Banish, Skip and Auto row come once it is won)
    const first = m.id === 'E1' && !((this.app.save.stars.E1 || 0) > 0);
    $('lvlup').classList.toggle('first', first);
    this.stillHintAside();
    const draw = (list) => {
      const wrap = $('cards');
      wrap.innerHTML = '';
      list.forEach((c, i) => {
        const info = this.cardInfo(c, m);
        const btn = document.createElement('button');
        const key = this.evoKey(c, m);
        btn.className = `card r-${info.r.id}${c.kind === 'evo' ? ' evo' : ''}${key ? ' keyevo' : ''}`;
        btn.style.setProperty('--c', info.color);
        btn.style.setProperty('--r', info.r.color);
        btn.style.animationDelay = i * 0.09 + 's';
        const isNew = info.tag === 'NEW';
        const type = c.kind === 'w' ? 'WEAPON' : c.kind === 'p' ? 'PASSIVE' : '';
        const stats = this.statLines(c).map((s) => `<span>${s}</span>`).join('');
        const tag = c.kind === 'evo' ? '<span class="rtag">★ EVOLUTION</span>' : key ? `<span class="rtag">★ UNLOCKS ${esc(key.toUpperCase())}</span>` : info.r.id !== 'common' ? `<span class="rtag">${info.r.name}</span>` : '';
        btn.innerHTML = `${tag}<span class="key">${i + 1}</span>
          <div class="cicon">${info.icon}</div>
          <div class="ctext">
            <b>${info.name}</b>
            <div class="cmeta">${isNew ? '<em class="newtag">NEW</em>' : ''}<em class="ctype">${type}</em>${this.pips(c)}</div>
            ${isNew || c.kind === 'evo' ? `<small>${info.desc}</small>` : ''}
            <div class="cstats">${stats}</div>
            ${first ? '' : this.wbarsHTML(c)}
            ${first ? '' : this.evoChip(c, m) + info.hint + this.synChip(c, m)}${info.bonus}
          </div>`;
        btn.onclick = () => {
          if (this.banishMode) {
            const next = h.banish(c);
            if (next) {
              this.banishMode = false;
              draw(next);
            }
            return;
          }
          this.hide('lvlup');
          h.pick(c);
        };
        wrap.appendChild(btn);
        setTimeout(() => this.app.sfx.play(info.r.id === 'common' ? 'tick' : 'rare'), i * 90);
      });
      $('lvLoadout').innerHTML = this.loadout(m);
      this.lvlCards = list;
      $('lvRerollN').textContent = m.rerolls;
      $('lvBanishN').textContent = m.banishes;
      $('lvReroll').disabled = m.rerolls <= 0;
      $('lvBanish').disabled = m.banishes <= 0;
      $('lvBanish').classList.remove('on');
      $('lvlHint').textContent = 'Choose a gift of light';
      $('lvTitle').textContent = h.count ? 'LEVEL UP · ' + h.count : 'LEVEL UP';
    };
    $('lvReroll').onclick = () => {
      const next = h.reroll();
      if (next) draw(next);
    };
    $('lvBanish').onclick = () => {
      this.banishMode = !this.banishMode;
      $('lvBanish').classList.toggle('on', this.banishMode);
      $('lvlHint').textContent = this.banishMode ? 'Tap a card to remove it for the rest of this run' : 'Choose a gift of light';
    };
    $('lvSkip').onclick = () => {
      this.hide('lvlup');
      h.skip();
    };
    $('lvAuto').onclick = () => {
      this.app.save.autoPick = true;
      this.app.saveNow();
      this.hide('lvlup');
      const c = m.autoChoose(m.choices || choices);
      h.pick(c);
      this.toast('Auto-pick is on · change it in the pause menu', 2.5);
    };
    draw(choices);
    this.show('lvlup');
  }

  // ------------------------------------------------------------ treasure chest
  // Treasure chest: build-up shake, burst of coins, rewards dealt out on light beams.
  showChest(res, m, onDone, opts = {}) {
    const root = $('chest'), box = $('chestBox'), items = $('chestItems'), ok = $('chestOk'), coins = $('chestCoins');
    const tier = res.count >= 5 ? 'gold' : res.count >= 3 ? 'silver' : 'bronze';
    const title = opts.title || (tier === 'gold' ? 'LEGENDARY TREASURE!' : tier === 'silver' ? 'GREAT TREASURE!' : 'TREASURE!');
    root.className = `layer modal chestfx ${tier}`;
    box.className = 'chest3d shake';
    items.innerHTML = '';
    coins.innerHTML = '';
    $('chestCry').textContent = '';
    $('chestTitle').textContent = '';
    ok.classList.add('hidden');
    $('chestSkip').classList.remove('hidden');
    const sfx = this.app.sfx;
    const timers = [];
    const later = (ms, fn) => timers.push(setTimeout(fn, ms));
    let finished = false;
    const icons = [...Object.values(WEAPONS).map((w) => w.icon), ...Object.values(PASSIVES).map((p) => p.icon)];

    const cards = res.rewards.map((c, i) => {
      const info = this.cardInfo(c, m);
      const el = document.createElement('div');
      el.className = `rcard r-${info.r.id}${c.kind === 'evo' ? ' evo' : ''}`;
      el.style.setProperty('--c', info.color);
      el.style.setProperty('--r', c.kind === 'evo' ? '#ffc94d' : info.r.color);
      el.style.setProperty('--i', i);
      const tag = c.kind === 'evo' ? '★ EVOLUTION' : info.r.id !== 'common' ? info.r.name : info.tag;
      el.innerHTML = `<div class="beam"></div><div class="cicon">?</div><b>${info.name}</b><em>${tag}</em><small>${info.desc}</small>`;
      return { el, info, c };
    });

    const reveal = (s, i) => {
      if (s.shown) return;
      s.shown = true;
      clearInterval(s.spin);
      s.el.querySelector('.cicon').textContent = s.info.icon;
      s.el.classList.add('done');
      sfx.play(s.c.kind === 'evo' ? 'evolve' : 'reveal', i);
    };
    const finish = () => {
      if (finished) return;
      finished = true;
      timers.forEach(clearTimeout);
      box.className = 'chest3d open';
      if (!items.children.length) cards.forEach((s) => items.appendChild(s.el));
      cards.forEach((s, i) => {
        s.el.classList.add('in');
        reveal(s, i);
      });
      $('chestTitle').textContent = title;
      $('chestCry').textContent = `+${res.cry} ◆`;
      $('chestSkip').classList.add('hidden');
      ok.classList.remove('hidden');
    };

    this.show('chest');
    sfx.play('drum');
    // 1) build-up: the chest shakes harder and glows through the seams
    later(1000, () => {
      // 2) burst
      box.className = 'chest3d open';
      this.app.flash(0.45);
      sfx.play('burst');
      $('chestTitle').textContent = title;
      const n = tier === 'gold' ? 46 : tier === 'silver' ? 34 : 24;
      for (let i = 0; i < n; i++) {
        const s = document.createElement('i');
        const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.4;
        const d = 120 + Math.random() * 220;
        s.style.setProperty('--dx', Math.cos(a) * d + 'px');
        s.style.setProperty('--dy', Math.sin(a) * d * 0.9 + 'px');
        s.style.setProperty('--rot', (Math.random() * 720 - 360) + 'deg');
        s.style.animationDelay = Math.random() * 0.15 + 's';
        s.className = Math.random() < 0.35 ? 'gem' : 'coin';
        coins.appendChild(s);
      }
      // 3) rewards fly out one by one, each reel spinning before it lands
      cards.forEach((s, i) => {
        later(250 + i * 430, () => {
          items.appendChild(s.el);
          void s.el.offsetWidth;
          s.el.classList.add('in');
          const icon = s.el.querySelector('.cicon');
          s.spin = setInterval(() => {
            icon.textContent = icons[Math.floor(Math.random() * icons.length)];
          }, 60);
          later(380, () => reveal(s, i));
        });
      });
      later(250 + cards.length * 430 + 300, finish);
    });
    let shownAt = 0;
    const collect = () => {
      if (!finished) finish();
      timers.forEach(clearTimeout);
      root.onclick = null;
      ok.onclick = null;
      this.hide('chest');
      onDone();
    };
    // first tap skips the show; once the rewards are out, a tap anywhere collects
    // (a short guard so the skipping tap does not collect too)
    root.onclick = (e) => {
      if (e.target === ok) return;
      if (!finished) {
        finish();
        shownAt = performance.now();
      } else if (performance.now() - shownAt > 350) collect();
    };
    ok.onclick = (e) => {
      e.stopPropagation();
      collect();
    };
  }

  // auto-pick mode: a small popup instead of a pausing screen
  autoGain(text, color = '#ffd27a') {
    const el = document.createElement('div');
    el.className = 'autogain';
    el.style.setProperty('--c', color);
    el.innerHTML = text;
    $('autoGains').appendChild(el);
    setTimeout(() => el.remove(), 2600);
  }

  // big words: each letter slams in, light rays and a ring burst behind, colour by how big the call is
  letters(el, text) {
    el.innerHTML = '';
    [...text].forEach((ch, i) => {
      const s = document.createElement('span');
      s.textContent = ch === ' ' ? '\u00a0' : ch;
      s.style.setProperty('--i', i);
      el.appendChild(s);
    });
  }
  streak(call, n, bonus, tier = 1) {
    this.letters($('stkCall'), call + '!');
    $('stkCall').style.setProperty('--len', call.length + 1);
    $('stkSub').textContent = `${n} kill combo · +${bonus} light`;
    $('streak').className = 'layer streak t' + tier;
    const s = $('streak');
    s.classList.remove('on');
    void s.offsetWidth;
    s.classList.add('on');
  }

  // a burst of kills at once: a quick slash of words lower on the screen
  multikill(call, n, tier = 1) {
    const el = $('mkill');
    this.letters($('mkCall'), n ? `${call}! ×${n}` : call + '!');
    el.className = 'layer mkill t' + tier;
    void el.offsetWidth;
    el.classList.add('on');
  }

  comboBurst(n, bonus) {
    this.toast(`<b>${n} COMBO!</b> +${bonus} light`, 1.4);
  }

  // ------------------------------------------------------------ damage numbers
  // (drawn in the battle's own picture, not as web elements over it: see fx.js Numbers)
  updateFloaters(m) {
    if (m && m.nums) m.nums.set(m.floaters, this.app.w, this.app.h);
  }

  // ------------------------------------------------------------ guide
  openGuide() {
    const evo = Object.values(WEAPONS).map((W) => `<div class="grow"><span style="color:${W.color}">${W.icon} ${W.name}</span><i>LV 5 +</i><span style="color:${PASSIVES[W.evo.with].color}">${PASSIVES[W.evo.with].icon} ${PASSIVES[W.evo.with].name}</span><i>=</i><b>${W.evo.icon} ${W.evo.name}</b></div>`).join('');
    const rar = RARITY.map((r) => `<span class="rchip" style="--r:${r.color}">${r.name}</span>`).join(' ');
    $('guideBody').innerHTML = `
      <div class="gsec"><h4>In a mission</h4>
        <p>Defeated foes drop <b class="t-gold">light gems</b>. Fill the bar to level up and pick 1 of 3 gifts. Up to 4 weapons and 4 passives.</p>
        <p>Cards come in ${rar}. Rarer cards give extra levels, crystals or a full heal.</p>
        <p><b>↻ Reroll</b> new cards · <b>✕ Banish</b> a card for the run · <b>Skip</b> for a small heal.</p></div>
      <div class="gsec"><h4>Evolutions</h4><p>Max a weapon (LV 5) and own its partner passive. The evolution appears in level-ups and chests.</p>${evo}</div>
      <div class="gsec"><h4>Bonuses</h4>
        <p><b class="t-gold">Golden elites</b> drop a treasure chest: 1, 3 or 5 upgrades.</p>
        <p><b>Combos</b>: chain kills; 25 / 50 / 100+ kills give bonus light.</p>
        <p><b>Light Vortex</b> (rare drop) pulls every gem to you. <b>Hearts</b> heal.</p>
        <p><b>8%</b> of hits are critical (×2.2). Your ultimate charges with kills.</p></div>
      <div class="gsec"><h4>Know your foes</h4>
        <p><b>Draco Guards</b> block shots from the front until the shield cracks: hit them with area weapons. <b>Volatiles</b> swell red and explode: step away. <b>Acid Spitters</b> lob acid: leave the green stain. <b>Splitters</b> break into three. <b>Brutes</b> flash red, then charge.</p>
        <p><b>Frost Field</b> slows foes; at LV 5 frozen foes take extra damage.</p>
        <p><b>Draco Flamers</b> stop, glow, then breathe fire in a cone: step out of the red wedge on the ground.</p></div>
      <div class="gsec"><h4>Power-ups</h4>
        <p>Every 16-24 s a power-up drops near you: the one the moment calls for (surrounded, hurt, boss fight, beacon in danger). Walk to it before it fades. Elites drop one too.</p>
        ${Object.values(POWERUPS).map((p) => `<p><b style="color:${p.color}">${p.icon} ${p.name}</b> · ${p.desc}${p.dur ? ` (${p.dur} s)` : ''}</p>`).join('')}</div>
      <div class="gsec"><h4>Harder stage by stage</h4>
        <p>Each stage is tougher than the last, and each new world a bigger step. From stage 2, golden elites carry traits:</p>
        ${Object.values(AFFIXES).map((a) => `<p><b>${a.name}</b> · ${a.tip}</p>`).join('')}</div>
      <div class="gsec"><h4>Between missions</h4>
        <p>Crystals ◆ buy permanent <b>Ark</b> upgrades. Stars unlock the next mission and new heroes. Your Ark gathers crystals while you are away.</p></div>`;
    this.show('guide');
  }

  // ------------------------------------------------------------ results
  showResults(r, actions, opts = {}) {
    this.moveHint(false);
    const cls = opts.cls || (r.won ? 'win' : 'lose');
    $('rEmblem').innerHTML = medallionSVG(cls !== 'lose');
    $('rEmblem').className = 'remblem medal ' + cls;
    $('rTitle').textContent = opts.title || (r.won ? 'MISSION COMPLETE' : 'MISSION FAILED');
    $('rTitle').className = opts.cls || (r.won ? 'win' : 'lose');
    // stars pop in one by one
    const st = $('rStars');
    const showStars = r.won && !opts.noStars; // (a trial run earns no stars)
    st.innerHTML = showStars ? [0, 1, 2].map((i) => `<span class="${i < r.stars ? 'on' : ''}" style="animation-delay:${0.35 + i * 0.28}s">★</span>`).join('') : '';
    if (showStars) for (let i = 0; i < r.stars; i++) setTimeout(() => this.app.sfx.play('rare'), 350 + i * 280);
    $('rSub').textContent = opts.sub || (r.won ? MISSIONS[r.id].name : r.reason);
    const pr = $('rProg');
    pr.classList.toggle('hidden', !r.progress || r.won);
    if (r.progress && !r.won) {
      pr.querySelector('small').textContent = r.progress.label;
      pr.querySelector('i').style.transform = `scaleX(${Math.max(0.02, r.progress.v)})`;
    }
    $('rBadges').innerHTML = (opts.badges || r.badges || []).map((b, i) => `<span style="animation-delay:${0.9 + i * 0.15}s">${b}</span>`).join('');
    // the next goals in sight (one on a phone)
    $('rNudge').innerHTML = (r.nudges || []).map((g) => `<span>✦ Next: ${g.text}${g.reward ? ` <em>${g.reward}</em>` : ''}</span>`).join('');
    $('rName').classList.add('hidden');
    const t = Math.floor(r.time);
    const cell = (v, label, cls = '', fmt = '') => `<div class="${cls}"><b data-to="${v}" data-fmt="${fmt}">0</b><small>${label}</small></div>`;
    $('rStats').innerHTML =
      cell(r.kills, 'defeated') + cell(r.level, 'level') + cell(t, 'time', '', 'time') +
      cell(r.combo || 0, 'best combo') + cell(r.evolutions || 0, 'evolutions') + cell(r.crystals, 'crystals', 'c', 'cry');
    // numbers count up
    const els = [...$('rStats').querySelectorAll('b')];
    const t0 = performance.now();
    const tick = () => {
      const k = Math.min(1, (performance.now() - t0) / 900);
      const e = 1 - Math.pow(1 - k, 3);
      for (const el of els) {
        const v = Math.round(+el.dataset.to * e);
        el.textContent = el.dataset.fmt === 'time' ? `${Math.floor(v / 60)}:${String(v % 60).padStart(2, '0')}` : el.dataset.fmt === 'cry' ? `+${v} ◆` : String(v);
      }
      if (k < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
    $('rTip').textContent = opts.tip !== undefined ? opts.tip : !r.won && r.tip ? 'Tip: ' + r.tip : r.pods ? `${(r.podWho || 'explorers').replace(/^./, (c) => c.toUpperCase())} rescued: ${r.rescued}/${r.pods}` : '';
    // what took you down, plainly
    const rc = $('rRecap');
    rc.classList.toggle('hidden', !r.recap);
    if (r.recap && r.recap.text) rc.innerHTML = `<small>WHAT TOOK YOU DOWN</small><span>${r.recap.text}</span>`;
    else if (r.recap) {
      const most = r.recap.most;
      rc.innerHTML = `<small>WHAT TOOK YOU DOWN</small><span>Last hit: <b>${r.recap.last.by}</b> (−${r.recap.last.dmg})</span>${most && most[0] !== r.recap.last.by ? `<span>Most damage: <b>${most[0]}</b> (−${Math.round(most[1])})</span>` : ''}`;
    }
    // the run report: damage by weapon
    const H2 = HEROES[r.hero] || HEROES.lyra;
    const names = { ult: [H2.ultLabel || 'Ultimate', '★', H2.color], trait: [H2.trait ? H2.trait.name : 'Gift', '✦', H2.color], power: ['Power-ups', '◈', '#9fd8ff'], beacon: ['The beacon', '✧', '#8ff0ff'], step: ['Light Step', '⟿', '#bff3ff'], fling: ['Knock-ons', '➹', '#ffd27a'], other: ['Other', '·', '#9fb3d4'] };
    const list = (r.dmgBy || []).map(([id, v]) => {
      const AR = id.startsWith('arms_') ? ARMS[id.slice(5)] : null;
      const W = WEAPONS[id] || AR, n = names[id] || [id, '·', '#9fb3d4'];
      return { name: W ? W.name : n[0], icon: W ? W.icon : n[1], color: W ? W.color : n[2], v };
    });
    const top = list.length ? list[0].v : 1;
    $('rDmg').innerHTML = list.length ? `<small>DAMAGE BY WEAPON${(r.syn || []).length ? ' · synergies: ' + r.syn.length : ''}</small>` + list.map((x) => `<div class="drow"><i style="color:${x.color}">${x.icon}</i><span>${x.name}</span><em><b style="width:${Math.max(3, (x.v / top) * 100)}%;background:${x.color}"></b></em><strong>${x.v >= 10000 ? (x.v / 1000).toFixed(1) + 'k' : Math.round(x.v)}</strong></div>`).join('') : '';
    const btns = $('rBtns');
    btns.innerHTML = '';
    for (const a of actions) {
      const b = document.createElement('button');
      b.className = 'btn ' + (a.primary ? 'primary' : 'ghost') + (a.cls ? ' ' + a.cls : '');
      b.textContent = a.label;
      b.onclick = () => {
        if (!a.keep) this.hide('results');
        a.fn();
      };
      btns.appendChild(b);
    }
    this.show('results');
  }

  // ------------------------------------------------------------ pause
  showPause(v) {
    {
      const b = $('pQuit');
      clearTimeout(this.quitT);
      b.classList.remove('sure');
      b.textContent = 'Leave mission';
    }
    if (v) {
      this.stillHintAside();
      this.settingsMode(false);
      this.refreshPause();
    }
    $('pause').classList.toggle('hidden', !v);
  }
  // the same list from the map: every setting, ready before a run
  openSettings() {
    this.settingsMode(true);
    this.refreshPause();
    this.show('pause');
  }
  // (from the map the list is SETTINGS, with Done; in battle it is PAUSED, with Leave and Resume)
  settingsMode(on) {
    this.pauseSettings = on;
    $('pTitle').textContent = on ? 'SETTINGS' : 'PAUSED';
    $('pResume').hidden = on;
    $('pQuit').hidden = on;
    $('pDone').hidden = !on;
    $('pHome').hidden = !on; // (home to The Lightworkers, beside Done: from the map only, never mid-battle)
  }

  // each setting a tile: what it is, small, over its value (greyed when it is off); the longer word
  // for each value rides in its title
  refreshPause() {
    const S = this.app.save;
    const set = (id, label, value, title, off = false) => {
      const b = $(id);
      b.innerHTML = `<small>${label}</small><b>${value}</b>`;
      b.title = title;
      b.classList.toggle('off', off);
    };
    set('pSound', 'Sound & music', this.app.sfx.muted ? 'Muted' : 'On', 'Music, effects and the announcer\'s volume', this.app.sfx.muted);
    set('pQuality', 'Graphics', this.app.qualityLabel().replace(/\s*\((.+)\)/, ' · $1'), 'Graphics quality (Auto picks for your device)');
    set('pAuto', 'Upgrades', S.autoPick ? 'Auto-pick' : 'You choose', S.autoPick ? 'Upgrades are picked for you: no pause' : 'You choose each upgrade: the battle pauses');
    set('pView', 'Camera', { normal: 'Normal', wide: 'Wide', close: 'Close' }[S.view || 'normal'], 'How far the camera sits');
    set('pShake', 'Screen shake', S.noShake ? 'Off' : 'On', 'The screen shakes on big hits', !!S.noShake);
    set('pNums', 'Damage numbers', S.noNums ? 'Off' : 'On', 'Numbers float up from every hit', !!S.noNums);
    set('pGlow', 'Glow', { full: 'Full', balanced: 'Balanced', soft: 'Soft' }[S.glow || 'balanced'], 'Soft: no glow, the sharpest picture · Balanced: a light glow · Full: a rich glow with wide halos');
    set('pAutoUlt', 'Ultimate', S.autoUlt ? 'Auto' : 'Manual', S.autoUlt ? 'Your ultimate fires by itself, when it counts' : 'You fire your ultimate');
    set('pMouse', 'Mouse', S.mouseFollow ? 'Follow' : 'Hold to move', S.mouseFollow ? 'The hero follows the mouse, no click' : 'Hold the mouse to move');
    set('pVoice', 'Announcer', S.announcer === false ? 'Off' : 'On', 'The voice that calls out combos and feats', S.announcer === false);
    set('pSpeed', 'Game pace', { 1: 'Normal', 1.25: 'Quick ×1.25', 1.5: 'Swift ×1.5' }[S.pace || 1] || 'Normal', 'How fast the battle runs: the hero, the foes, the clock, everything (live rooms always run at Normal)');
    set('pFps', 'Show FPS', S.showFps ? 'On' : 'Off', 'Show the frame rate in a corner', !S.showFps);
    { const F = FIRE_STYLES[fireStyleOf(S.armsStyle)]; set('pArms', 'Fire style', F.name, F.tip); }
    {
      // the games' link with Sealwatch: the player's choice, for a signed-in account
      const L = this.app.games, signed = L && L.signed();
      set('pLink', 'Link with Sealwatch', !signed ? 'Sign in first' : L.on ? 'Linked' : 'Off', signed ? 'Linked, the heroes the story frees join you in both games, and the Watch’s chapters in Sealwatch leave their marks here. Off, each game plays on its own.' : 'Sign in to link Domeworlds with Sealwatch', !(signed && L.on));
    }
  }
  refreshSound() {
    $('owSound').textContent = this.app.sfx.muted ? '🔇' : '🔊';
  }

  // ------------------------------------------------------------ overworld
  showOverworld() {
    this.hideHUD();
    this.cine(false);
    for (const id of ['lvlup', 'results', 'pause', 'chest', 'guide']) this.hide(id);
    this.updateFloaters(null);
    this.show('ow');
    this.refreshSound();
    $('owCry').textContent = fmtNum(this.app.save.crystals);
    this.rubyCount();
  }
  hideOverworld() {
    this.hide('ow');
    this.scanFx(false);
    this.gateHud(false);
  }

  warp() {
    const w = $('warp');
    w.classList.remove('on');
    void w.offsetWidth;
    w.classList.add('on');
    // (once played, it lets go: left in its last frame it stood far wider than the screen, and a tap
    // could scroll the whole game sideways to it)
    w.onanimationend = () => w.classList.remove('on');
    this.app.flash(0.5);
    this.app.ripple();
  }

  closeSheet() {
    this.hide('owSheet');
    $('owHint').classList.remove('hidden'); // the hint comes back however the card was closed
  }

  // the hero on a world's card (and a special place's): one row, your hero and "Change ›"; the full
  // grid of heroes opens under it on Change and folds away again once one is picked (or on Done).
  // (the grid of eight took a whole screen of the card on a phone, every time)
  heroPickHTML() {
    const S = this.app.save, h = HEROES[S.hero] || Object.values(HEROES)[0], cos = COSTUMES[S.costume[h.id]];
    if (this.heroGrid) return `<div class="label hlabel">Choose a hero <button class="hchange" id="heroDone">Done ✓</button></div><div class="heroes">${this.heroCardsHTML()}</div>`;
    const more = Object.keys(HEROES).length - 1, m = masteryOf(S, h.id);
    return `<div class="label">Hero</div>
      <div class="heropick ${tierOf(h)[0]}" style="--c:${(cos || h).color}"><i></i>
        <span><b>${h.name} <em class="mlv" title="Mastery ${m.lv}${m.need ? `: ${m.into} of ${m.need} experience to the next level` : ', the highest'}">Lv ${m.lv}</em></b><small>${cos ? '✦ ' + cos.name : h.trait ? '✦ ' + h.trait.name : h.title}</small><span class="mbar"><span style="width:${m.need ? Math.round((m.into / m.need) * 100) : 100}%"></span></span></span>
        <button class="btn ghost hchange" id="heroChange" title="${more} other heroes">Change ›</button></div>`;
  }

  // its buttons: rerender draws the card again (the world's, or the special place's)
  bindHeroPick(sheet, rerender) {
    const app = this.app;
    if ($('heroChange')) $('heroChange').onclick = () => {
      this.heroGrid = true;
      rerender();
    };
    if ($('heroDone')) $('heroDone').onclick = () => {
      this.heroGrid = false;
      rerender();
    };
    sheet.querySelectorAll('.hcard').forEach((b) => (b.onclick = () => {
      if (!app.save.heroes.includes(b.dataset.h)) return this.openHeroPreview(b.dataset.h, rerender);
      app.selectHero(b.dataset.h);
      this.heroGrid = false;
      rerender();
    }));
  }

  // the hero cards (the grid under "Change")
  heroCardsHTML() {
    const S = this.app.save;
    return Object.values(HEROES).map((h) => {
      const have = S.heroes.includes(h.id);
      const [tcls, tlab] = tierOf(h), leg = !!tlab;
      // (a locked hero opens its preview: its gameplay, and a free trial run a day)
      return `<button class="hcard ${have ? '' : 'locked'} ${S.hero === h.id ? 'sel' : ''} ${tcls}" data-h="${h.id}" style="--c:${(COSTUMES[S.costume[h.id]] || h).color}" title="${h.name}, ${h.title}: a ${h.lineage}${h.trait ? `. ${h.trait.name}: ${h.trait.text}` : ''}">
        ${tlab ? `<em class="legtag">${tlab}</em>` : ''}<i></i><b>${h.name}${have ? ` <em class="mlv">Lv ${masteryOf(S, h.id).lv}</em>` : ''}</b><small>${have ? (COSTUMES[S.costume[h.id]] ? '✦ ' + COSTUMES[S.costume[h.id]].name : leg && h.trait ? '✦ ' + h.trait.name : h.title) : '🔒 ' + h.unlock.text + (h.price ? ` · or ♦${h.price}` : '')}</small><span class="lin">${h.lineage}</span>${have ? '' : `<span class="hctry">${this.app.trialReady(h.id) ? '▶ Try free' : '▶ Preview'}</span>`}</button>`;
    }).join('');
  }

  // a special place's card (the central sun, Sol): its stage, played by a rule found nowhere
  // else, the ascended form the hero takes there, the gift its first win leaves, and its own board
  openSpecial(mid) {
    const app = this.app, S = app.save, M = MISSIONS[mid], sun = M.special === 'sun', heart = M.special === 'heart';
    // (a branch preview, <branch>.domeworlds.pages.dev, starts with an empty save: it opens them
    // straight away so they can be tried there; the live site keeps the real way to open them)
    const preview = location.hostname.endsWith('.domeworlds.pages.dev');
    const open = !M.requires || (S.stars[M.requires] || 0) > 0 || preview, st = S.stars[mid] || 0;
    if (open) app.selMission = mid;
    // its own difficulty, as on any stage (Hard opens on a win, Nightmare on a Hard win)
    const md = app.maxDiff(mid);
    if ((app.selDiff || 0) > md) app.selDiff = md;
    const diffs = DIFFS.map((d, i) => `<button class="dpill ${i === (app.selDiff || 0) ? 'sel' : ''} ${i > md ? 'locked' : ''}" data-d="${i}" ${i > md ? 'disabled' : ''} style="--c:${d.color}">${i > md ? '🔒 ' : ''}${d.name}${d.cry > 1 ? ` <small>×${d.cry} <b class="ic-cry">◆</b></small>` : ''}</button>`).join('');
    const sheet = $('owSheet');
    $('owHint').classList.add('hidden');
    const place = sun
      ? { name: 'The Central Sun', lore: 'The heart of every light in the dome. Every world\'s sun drinks from it, and inside it light is born.', form: '☀ Solar form', go: '☀ Enter the storm' }
      : { name: 'Sol', lore: 'The black sun at the bottom of the world. It drinks the light, and something beats at its heart.', form: '◐ Eclipse form', go: heart ? '◐ Break the Shroud of Sol' : '◐ Face the black sun' };
    // the Heart of Sol: the ending the roads chosen at the stars would bring, as they stand now
    const E = heart ? endingOf(S.align) : null, seen = Object.keys(S.endings || {}).length;
    // (Sol holds two stages: the Event Horizon, and once Nibiru is free, the Heart of Sol)
    const other = M.world === 'sol' && MISSIONS.SOL ? (heart ? 'SH' : 'SOL') : null;
    const req = M.requires ? MISSIONS[M.requires] : null;
    sheet.innerHTML = `
      <div class="sheet-head"><div><h3>${place.name}</h3><p>${place.lore}</p></div><button class="icon-btn x" id="owClose">✕</button></div>
      <div class="spec ${sun ? 'sun' : 'sol'} ${open ? '' : 'locked'}">
        <small>${heart ? 'THE LAST STAGE' : 'SPECIAL STAGE'}</small>
        <b>${M.name}</b>
        <span class="specbrief">${M.brief}</span>
        <div class="specgoal">${M.goal}</div>
        <div class="specrows">
          <div><em>${place.form}</em><i>Your hero ascends here, in a form seen nowhere else: +10% power</i></div>
          ${heart ? `<div><em>✦ Your roads</em><i>${E.L} light, ${E.D} shadow: as they stand, <b>${ENDINGS[E.kind].name}</b></i></div>
          <div><em>◐ Endings</em><i>${seen} of 3 seen. Walk a star’s Bargain again on another road to change yours</i></div>` : `<div><em>✦ Gift</em><i>${st ? 'Yours: ' : 'First win: '}${M.shard}</i></div>
          <div><em>🏆 Board</em><i>A fastest-win board of its own</i></div>`}
        </div>
        <div class="specstars">${open ? stars(st) : `🔒 Win <b>${req.name}</b> to open it`}</div>
      </div>
      ${open ? `<div class="label">Difficulty</div><div class="dpills">${diffs}</div>${this.heroPickHTML()}` : ''}
      <div class="sheet-btns stack">${open ? `<button class="btn primary big" id="owSpec">${place.go}</button>` : ''}${open && st ? '<button class="btn ghost" id="owSpecBoard">🏆 Fastest</button>' : ''}${sun && app.overworld && !app.overworld.inHeart ? '<button class="btn ghost" id="owCore">⤵ Inside the sun</button>' : ''}${other ? `<button class="btn ghost" id="owSolOther">${heart ? '◐ The Event Horizon ›' : '◐ The Heart of Sol ›'}</button>` : ''}</div>`;
    if ($('owSpec')) $('owSpec').onclick = () => {
      this.keepNick && this.keepNick();
      app.launchMission(mid);
    };
    if ($('owSpecBoard')) $('owSpecBoard').onclick = () => this.openBoard(undefined, 'fast', mid + ':' + (app.selDiff || 0));
    sheet.querySelectorAll('.dpill').forEach((b) => (b.onclick = () => {
      app.selDiff = +b.dataset.d;
      this.openSpecial(mid);
    }));
    if ($('owCore')) $('owCore').onclick = () => app.overworld?.enterCore();
    if ($('owSolOther')) $('owSolOther').onclick = () => this.openSpecial(other);
    this.bindHeroPick(sheet, () => this.openSpecial(mid));
    $('owClose').onclick = () => {
      this.hide('owSheet');
      this.hideWorldTitle();
      $('owHint').classList.remove('hidden');
    };
    this.show('owSheet');
  }

  // a luminary's card (Earth's Sun or the Moon): what it is, and the way into its trial
  lumRowHTML(mid) {
    const S = this.app.save, M = MISSIONS[mid], open = stageOpen(M, S.stars), st = S.stars[mid] || 0;
    return `<div class="label">Luminary trial</div><div class="missions trials"><button class="mrow trial ${M.trial} ${open ? 'sel' : 'locked'}" data-m="${mid}" ${open ? '' : 'disabled'}>
      <span class="mnum">${M.trial === 'sun' ? '☀' : '☾'}</span>
      <span class="minfo"><b>${M.name}</b><small>${open ? (st ? 'Shard earned: ' : 'Shard: ') + M.shard : 'Win ' + MISSIONS[M.requires].name + ' on ' + ((WORLDS.find((w) => w.id === MISSIONS[M.requires].world) || {}).name || 'Earth') + ' to open it'}</small></span>
      <span class="mstars">${open ? stars(st) : '🔒'}</span></button></div>`;
  }

  openLuminary(mid) {
    const app = this.app, S = app.save, M = MISSIONS[mid], sun = M.trial === 'sun';
    const open = !M.requires || (S.stars[M.requires] || 0) > 0;
    app.selMission = mid;
    const sheet = $('owSheet');
    $('owHint').classList.add('hidden');
    sheet.innerHTML = `
      <div class="sheet-head"><div><h3>${sun ? 'Sun' : 'Moon'}</h3><p>${sun ? "Earth's lamp of the day. It dances with the Moon over the land, and rings of fire burn at its heart." : 'The lamp of the night: cold plasma that mirrors the Earth.'}</p></div><button class="icon-btn x" id="owClose">✕</button></div>
      <div class="fact"><small>REAL FACT</small><span>${sun ? 'Sunlight takes about 8 minutes and 20 seconds to reach Earth.' : 'The Moon always shows Earth the same face.'}</span></div>
      <div class="fact dome"><small>✦ IN THE DOME</small><span>${lumInfo('earth', sun ? 'Sun' : 'Moon', M.trial).dome}</span></div>
      ${this.lumRowHTML(mid)}
      <div class="sheet-btns">${open ? `<button class="btn primary big" id="owLum">${sun ? '☀ Enter the Sun' : '☾ Enter the Mirror'}</button>` : ''}</div>`;
    if ($('owLum')) $('owLum').onclick = () => app.launchMission(mid);
    $('owClose').onclick = () => {
      this.hide('owSheet');
      this.hideWorldTitle();
      $('owHint').classList.remove('hidden');
      app.overworld?.select(null);
    };
    this.show('owSheet');
  }

  // a sun or moon over another world: what it is (a real fact, and what it is in this story), and its
  // trial: open once the world is free, or one to come in a later chapter
  openLuminaryOf({ world, kind, name, mid }) {
    const app = this.app, S = app.save, W = WORLDS.find((w) => w.id === world) || { name: world }, sun = kind === 'sun';
    const M = mid && MISSIONS[mid], open = !!M && stageOpen(M, S.stars);
    if (M) app.selMission = mid;
    const I = lumInfo(world, name, kind);
    const sheet = $('owSheet');
    $('owHint').classList.add('hidden');
    sheet.innerHTML = `
      <div class="sheet-head"><div><h3></h3><p>${sun ? 'A sun' : 'A moon'} over ${W.name}</p></div><button class="icon-btn x" id="owClose">✕</button></div>
      ${I.fact ? `<div class="fact"><small>REAL FACT</small><span>${I.fact}</span></div>` : ''}
      <div class="fact dome"><small>✦ IN THE DOME</small><span>${I.dome}</span></div>
      ${M ? this.lumRowHTML(mid) : `<div class="fact"><small>${sun ? '☀' : '☾'} ITS TRIAL</small><span>Its trial opens in a later chapter, once ${W.name} is free.</span></div>`}
      <div class="sheet-btns">${open ? `<button class="btn primary big" id="owLum">${sun ? '☀ Enter ' + (name === 'Sun' ? 'the Sun' : name) : '☾ Enter ' + name}</button>` : ''}</div>`;
    sheet.querySelector('h3').textContent = name === 'Sun' ? `${W.name}’s Sun` : name;
    if ($('owLum')) $('owLum').onclick = () => app.launchMission(mid);
    $('owClose').onclick = () => {
      this.hide('owSheet');
      this.hideWorldTitle();
      $('owHint').classList.remove('hidden');
      app.overworld?.select(null);
    };
    this.show('owSheet');
  }

  // the camera pad in the far views (universe, Source, every universe)
  // Look around by moving the phone: turn it to turn the view, tilt it to tilt the view. An iPhone
  // asks first (the request must come from the tap itself); tap the button again to stop.
  async toggleGyro() {
    if (this.gyroOn) {
      this.gyroOff();
      this.toast('Gyroscope off', 1.6);
      return;
    }
    const D = window.DeviceOrientationEvent;
    try {
      if (D && typeof D.requestPermission === 'function') {
        const r = await D.requestPermission();
        if (r !== 'granted') {
          this.toast('Motion access was not allowed. You can allow it in Settings › Apps › Safari › Motion & Orientation Access.', 5);
          return;
        }
      }
    } catch (err) {
      this.toast('This browser does not allow motion access here.', 3.5);
      return;
    }
    this.gyroOn = true;
    this.gyroSeen = false;
    this.gyroLast = null;
    this._gyroH = this._gyroH || ((e) => this.onGyro(e));
    window.addEventListener('deviceorientation', this._gyroH);
    $('camGyro').classList.add('on');
    this.toast('Turn and tilt your phone to look around · tap the button again to stop', 3.5);
    // nothing comes in: this device has no gyroscope
    setTimeout(() => {
      if (this.gyroOn && !this.gyroSeen) {
        this.gyroOff();
        this.toast('No gyroscope found on this device.', 3);
      }
    }, 1800);
  }

  gyroOff() {
    if (this._gyroH) window.removeEventListener('deviceorientation', this._gyroH);
    this.gyroOn = false;
    $('camGyro').classList.remove('on');
  }

  // each reading moves the view by how much the phone moved since the last one, so it adds to
  // dragging rather than fighting it
  onGyro(e) {
    if (e.alpha == null && e.beta == null) return;
    this.gyroSeen = true;
    const now = { a: e.alpha || 0, b: e.beta || 0 }, L = this.gyroLast;
    this.gyroLast = now;
    if (!L || this.app.mode !== 'overworld' || !this.app.overworld) return;
    let da = now.a - L.a;
    if (da > 180) da -= 360;
    if (da < -180) da += 360;
    const db = now.b - L.b;
    if (Math.abs(da) > 40 || Math.abs(db) > 40) return; // a jump in the reading, not a turn
    const r = Math.PI / 180;
    this.app.overworld.gyro(da * r, -db * r * 0.8);
  }

  // (the way home to the platform lives in Settings now, so the map has nothing to toggle)
  homeBtn() {}

  farCam(on) {
    if (this.app.overworld && (this.app.overworld.inWorld || this.app.overworld.inside)) return;
    $('camCtl').classList.toggle('hidden', !on);
    $('camN').title = on ? 'Back to the centre' : 'Face north';
  }

  // zoomed out to the edge of a world's map (or the dome's): the way out is the Leave button. A note
  // says so (not more than once in a few seconds), and the button gives a small pulse
  nudgeLeave() {
    const b = $('owDome'), now = performance.now();
    if (!b || b.classList.contains('hidden') || now - (this._nudgeAt || 0) < 3500) return;
    this._nudgeAt = now;
    this.toast(`To go back out, tap <b>${b.textContent.replace(/^[⤴⤵]\s*/, '')}</b>`, 2.6);
    b.classList.remove('nudge');
    void b.offsetWidth; // (so the pulse plays again)
    b.classList.add('nudge');
  }

  // the Enter / Leave the dome button and the hint under it
  domeButton(inside, world, heart) {
    const awayNow = this.app.overworld && this.app.overworld.atDome !== null && this.app.overworld.atDome !== undefined;
    $('owOut').classList.toggle('hidden', !(inside || world || heart) || awayNow || world === 'the Sun' || world === 'the ship' || world === 'the run');
    if (heart) {
      $('owMap2d').classList.add('hidden');
      $('camCtl').classList.add('hidden');
      $('owDome').classList.remove('hidden');
      $('owDome').textContent = '⤴ Leave ' + (world || 'the Heart');
      this.hint('Drag to look round · pinch or scroll to zoom', 'Drag to look · pinch to zoom');
      return;
    }
    $('owMap2d').classList.toggle('hidden', !world);
    $('camCtl').classList.toggle('hidden', !(world || inside));
    if (world || inside) $('camN').title = 'Face north';
    // away in another dome there is no dome of ours to enter
    const away = this.app.overworld && this.app.overworld.atDome !== null && this.app.overworld.atDome !== undefined;
    $('owDome').classList.toggle('hidden', !world && away);
    $('owMap2d').textContent = '2D map';
    if (world) {
      $('owDome').textContent = '⤴ Leave ' + world;
      this.hint('Drag to explore · right-drag, two fingers or the buttons to turn and tilt · Leave to go back out', 'Drag to explore · pinch to zoom');
      return;
    }
    $('owDome').textContent = inside ? '⤴ Leave the dome' : '⤵ Enter the dome';
    if (inside) this.hint('Drag to explore · pinch or scroll to zoom · tap a land', 'Tap a land · pinch to zoom');
    else this.hint('Tap a world · tap your light-ship to go aboard · drag down to see Sol · tap a far dome to travel · zoom out for the whole universe', 'Tap a world, or your ship to go aboard');
  }

  // the hint under the view: one short line, and Tips for every tip of this view. On a phone held
  // upright the line folds away once read, leaving the Tips button
  hint(long, short) {
    const el = $('owHint'), phone = matchMedia('(max-aspect-ratio: 1/1)').matches;
    if (el.dataset.key === long) return;
    el.dataset.key = long;
    $('owHintText').textContent = short;
    $('owHintPop').innerHTML = long.split(' · ').map((t) => `<li>${t.charAt(0).toUpperCase() + t.slice(1)}</li>`).join('');
    this.hintPop(false);
    el.classList.remove('read');
    clearTimeout(this.hintT);
    if (phone) this.hintT = setTimeout(() => el.classList.add('read'), 7000);
  }
  hintPop(on) {
    const pop = $('owHintPop');
    on = on === undefined ? pop.classList.contains('hidden') : on;
    pop.classList.toggle('hidden', !on);
    $('owHintMore').setAttribute('aria-expanded', String(on));
    clearTimeout(this.hintPopT);
    if (on) this.hintPopT = setTimeout(() => this.hintPop(false), 9000);
  }

  cine(on) {
    $('cineBars').classList.toggle('on', !!on);
    // the HUD steps aside while the letterbox is down (it only covered the bars)
    $('hud').classList.toggle('cine', !!on);
  }

  // which layer of the great map a place is in: 3 (the lower dome), 4 (the astral sea), 5 (beyond
  // the barrier). w.layer when a caller names it (far domes, the suns), else the world's own
  layerOf(w) {
    return w.layer || (COSMOS[w.id] || {}).d || 0;
  }

  // the layer as a pill on a world's card: tap it to read what the layer is
  layerHTML(w) {
    const d = this.layerOf(w);
    // (the info mark is drawn, not a font character: sharp at any size, on every phone)
    const info = '<svg class="lchip-i" viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="6.6"/><circle class="dot" cx="8" cy="4.9" r="1.15"/><path d="M8 7.5v4.1"/></svg>';
    return d ? `<button class="lchip l${d}" data-layer="${d}" title="${DENSITY[d].tag}">${d}D · ${DENSITY[d].name}${info}</button>` : '';
  }

  bindLayer(root) {
    root.querySelectorAll('[data-layer]').forEach((b) => (b.onclick = (e) => {
      e.stopPropagation();
      this.layerInfo(+b.dataset.layer, b);
    }));
  }

  // what a layer is, as a small card: its number large in the layer's colour, its name, what it
  // holds, and the ladder of all three (this world's layer marked, the ones you have risen into lit)
  layerInfo(d, anchor = null) {
    const L = DENSITY[d], el = $('layerInfo'), rose = this.app.save.rose || 3;
    if (!L) return;
    const rung = (k) => {
      const R = DENSITY[k], here = k === d, reached = k <= rose;
      return `<li class="l${k} ${here ? 'here' : ''} ${reached ? 'reached' : ''}"><i></i><span><b>${k}D · ${R.name}</b> ${R.tag.split(' · ')[1]}</span><em>${here ? 'this world' : reached ? 'reached' : 'not yet'}</em></li>`;
    };
    el.innerHTML = `<div class="li-card l${d}">
      <button class="li-x" aria-label="Close">✕</button>
      <div class="li-head"><b class="li-d">${d}D</b><div><strong>${L.name}</strong><small>${L.tag.split(' · ')[1]}</small></div></div>
      <p>${L.note}</p>
      <ol class="li-ladder">${[5, 4, 3].map(rung).join('')}</ol></div>`;
    el.classList.add('on');
    // on a wide screen it opens beside the pill that was tapped: left of the world's card, level with
    // the pill, pointing at it (on a phone it keeps its place at the top)
    const card = el.querySelector('.li-card');
    if (anchor && matchMedia('(min-aspect-ratio: 1001/1000)').matches) {
      const r = anchor.getBoundingClientRect(), side = ($('owSheet').getBoundingClientRect().left || r.left) - 14;
      const W = card.offsetWidth, H = card.offsetHeight;
      const top = clamp(r.top + r.height / 2 - 34, 12, innerHeight - H - 12);
      card.classList.add('beside');
      card.style.left = Math.max(12, side - W) + 'px';
      card.style.top = top + 'px';
      card.style.setProperty('--ay', clamp(r.top + r.height / 2 - top, 18, H - 18) + 'px');
    }
    clearTimeout(this.layerTimer);
    const close = () => { clearTimeout(this.layerTimer); el.classList.remove('on'); };
    this.layerTimer = setTimeout(close, 15000);
    // the ✕, or a tap outside the card, closes it (a tap on the card itself leaves it, to read)
    el.onclick = (e) => {
      if (e.target.closest('.li-x') || !e.target.closest('.li-card')) close();
    };
  }

  // the first time the player rises into a higher layer (4D, then 5D): a veil of light sweeps up and
  // names it. Once per layer, kept in the save. Returns whether it showed.
  rise(d) {
    const S = this.app.save, L = DENSITY[d];
    if (!L || d <= (S.rose || 3)) return false;
    S.rose = d;
    this.app.saveNow();
    const el = $('rise');
    $('riseKick').textContent = `You rise into ${d}D`;
    $('riseName').textContent = L.name;
    $('riseTag').textContent = L.tag.split(' · ')[1];
    $('riseNote').textContent = L.note;
    el.className = 'rise l' + d;
    this.fit($('riseName'), 26);
    void el.offsetWidth;
    el.classList.add('on');
    this.app.sfx.play('rise');
    clearTimeout(this.riseTimer);
    const close = () => { clearTimeout(this.riseTimer); el.classList.remove('on'); };
    this.riseTimer = setTimeout(close, 7000);
    el.onclick = close;
    return true;
  }

  // a world freed for the first time, back on the map: the veil of light sweeps up in gold, the
  // world is named free, the next chapter is told, the fanfare plays and a second flash crosses the dome
  freed({ world, note }) {
    const w = WORLDS.find((x) => x.id === world);
    if (!w) return;
    const el = $('rise');
    $('riseKick').textContent = w.tag || w.name;
    $('riseName').textContent = world === 'maldek' ? 'Maldek is at rest' : (world === 'moon' ? 'The Moon' : w.name) + ' is free';
    $('riseTag').textContent = 'The dome burns brighter';
    // (the game's own line, with the next world in bold, less its opening "Mars is free": the title says that)
    const rest = (note || '').replace(/^(The )?[A-Z][a-z]+ is (free|at rest)(, and | — |: |\. )/, '');
    $('riseNote').innerHTML = rest.charAt(0).toUpperCase() + rest.slice(1);
    el.className = 'rise freed';
    this.fit($('riseName'), 26);
    void el.offsetWidth;
    el.classList.add('on');
    this.app.sfx.play('freed');
    if (this.app.overworld && this.app.overworld.celebrate) this.app.overworld.celebrate(world);
    clearTimeout(this.riseTimer);
    const close = () => { clearTimeout(this.riseTimer); el.classList.remove('on'); };
    this.riseTimer = setTimeout(close, 8000);
    el.onclick = close;
  }

  worldTitle(w) {
    const d = this.layerOf(w), chip = $('owtLayer');
    chip.className = 'lchip ' + (d ? 'l' + d : 'none');
    chip.textContent = d ? `${d}D · ${DENSITY[d].name}` : '';
    $('owtTag').textContent = w.tag || (w.open ? 'Open world' : w.next ? 'Next chapter' : 'Sealed world');
    $('owtName').textContent = w.name;
    $('owtLore').textContent = w.lore;
    const el = $('owTitle');
    el.className = 'owtitle ' + (w.open ? 'open' : w.next ? 'next' : 'sealed') + (w.small ? ' small' : '');
    this.fit($('owtName'), 26);
    void el.offsetWidth;
    el.classList.add('on');
    this.titleShown = true;
  }

  // the compass needle on the Face-north button
  camNeedle(yaw) {
    const n = $('camNeedle');
    if (n) n.style.transform = `rotate(${(-yaw * 180) / Math.PI}deg)`;
  }

  hideWorldTitle() {
    $('owTitle').classList.remove('on');
    this.titleShown = false;
  }

  openWorld(id) {
    const app = this.app, S = app.save;
    this.foldNext = !(app.overworld && app.overworld.inWorld); // a stage tapped inside a map opens in full
    const w = WORLDS.find((x) => x.id === id);
    const sheet = $('owSheet');
    $('owHint').classList.add('hidden');
    $('owCry').textContent = fmtNum(S.crystals);
    this.rubyCount();
    if (!w.open) {
      let req = '';
      if (w.opensAfter) {
        const M = MISSIONS[w.opensAfter], src = WORLDS.find((x) => x.id === M.world);
        // (a world opened from Sol's heart, the black sun, which is no world of the map)
        req = `<div class="req"><span>Break the seal</span><small>Win <b>${M.name}</b> ${src ? 'on ' + src.name : 'at the black sun'} to open ${w.name}.</small></div>`;
      } else if (w.need) {
        const src = WORLDS.find((x) => x.id === w.need.world);
        const have = src.missions.reduce((s, m) => s + (S.stars[m] || 0), 0);
        const pct = Math.min(100, Math.round((have / w.need.stars) * 100));
        req = `<div class="req"><span>Break the seal</span><div class="rbar"><i style="width:${pct}%"></i></div>
          <small>★ ${have} / ${w.need.stars} on ${src.name}${have >= w.need.stars ? ' · the seal is weakening. Opens in the next update.' : ''}</small></div>`;
      } else req = `<div class="req"><span>A future chapter</span><small>Free the worlds before it to reach ${w.name}.</small></div>`;
      sheet.innerHTML = `
        <div class="sheet-head"><div><h3>${w.name}</h3>${this.layerHTML(w)}</div><button class="icon-btn x" id="owClose">✕</button></div>
        ${this.rulerHTML(w)}${this.factHTML(w)}
        <div class="seal ${w.next ? 'next' : ''}">
          <div class="sealicon">⟁</div>
          <b>${w.next ? 'NEXT CHAPTER' : 'SEALED'}</b>
          ${req}
          ${w.teaser ? `<div class="teaser"><small>WHAT AWAITS</small><span>${w.teaser}</span></div>` : ''}
          <div class="teaser"><small>✦ ITS STAR</small><span>${STAR[w.id] ? `Free ${w.name} and win every stage, and the way into its star opens: three trials inside, and a choice` : `Over every world shines a star. ${w.name}'s holds three trials, and opens in a later chapter, once ${w.name} is free`}</span></div>
        </div>
        ${w.id === 'moon' ? this.lumRowHTML('EM') : ''}
        <div class="sheet-btns stack">${w.id === 'moon' && (S.stars[MISSIONS.EM.requires] || 0) > 0 ? '<button class="btn primary big" id="owLum">☾ Enter the Mirror</button>' : ''}${w.id === 'inner' ? '<button class="btn primary" id="owBelow">◐ Look beneath</button>' : ''}${app.overworld?.inWorld ? '' : `<button class="btn ${w.id === 'moon' ? '' : 'primary'} big" id="owInside">⤵ Go inside ${w.name}</button>`}</div>`;
      this.bindLayer(sheet);
      if ($('owLum')) $('owLum').onclick = () => {
        app.selMission = 'EM';
        app.launchMission('EM');
      };
      if (w.id === 'inner') $('owBelow').onclick = () => app.overworld?.lookBelow();
      if ($('owInside')) $('owInside').onclick = () => app.overworld?.enterWorld(id);
    } else {
      const SM = MISSIONS[app.selMission];
      const foundHere = SM && SM.hidden && SM.world === w.id && S.found.includes(w.id + ':' + app.selMission);
      const modeHere = SM && SM.mode && SM.world === w.id && (S.stars[SM.requires] || 0) > 0;
      // (a world's card opens on what its Next line names, so PLAY plays it)
      if (!w.missions.includes(app.selMission) && !(w.trials || []).includes(app.selMission) && !foundHere && !modeHere) app.selMission = this.nextStage(w) || this.firstOpenMission(w);
      const rows = w.missions.map((mid) => {
        const M = MISSIONS[mid];
        const open = stageOpen(M, S.stars);
        const st = S.stars[mid] || 0;
        return `<button class="mrow ${open ? '' : 'locked'} ${mid === app.selMission ? 'sel' : ''}" data-m="${mid}" ${open ? '' : 'disabled'}>
          <span class="mnum">${M.num}</span>
          <span class="minfo"><b>${M.name}</b><small>${open ? M.goal : 'Clear ' + MISSIONS[M.requires].name + ' first'}${(() => { const W = stageWeapon(mid, S); return W ? ` <i style="color:${W.color};font-style:normal">✦ Opens ${W.icon} ${W.name}</i>` : ''; })()}</small></span>
          <span class="mstars">${open ? stars(st) : '🔒'}${S.asc[mid] ? `<i class="ascb" title="Ascension ${S.asc[mid]} won">A${S.asc[mid]}</i>` : ''}</span></button>`;
      }).join('');
      // (another world's card starts with the hero row folded)
      if (this.heroGridFor !== id) this.heroGrid = false;
      this.heroGridFor = id;
      const heroes = this.heroPickHTML();
      // Ascension: once the stage is won, its levels (the next one open), the chosen level's twists
      const ao = app.ascOpen(app.selMission), aBest = S.asc[app.selMission] || 0;
      const selA = Math.min((app.selAsc || {})[app.selMission] || 0, ao);
      const ascHTML = !ao ? '' : `<div class="label">Ascension <small>${aBest ? `best ${aBest} of ${ASC_MAX}` : 'the stage is won: climb higher'}</small></div>
        <div class="apills"><button class="apill ${selA ? '' : 'sel'}" data-a="0">Off</button>${Array.from({ length: ao }, (_, i) => `<button class="apill ${selA === i + 1 ? 'sel' : ''} ${i + 1 <= aBest ? 'won' : ''}" data-a="${i + 1}">${i + 1}</button>`).join('')}${ao < ASC_MAX ? `<span class="apill lock">🔒 ${ao + 1}${ao + 1 < ASC_MAX ? '–' + ASC_MAX : ''}</span>` : ''}</div>
        ${selA ? `<div class="atwists">${ASCENSION.slice(0, selA).map((A) => `<span title="${A.desc}"><i>${A.icon}</i>${A.name}</span>`).join('')}
          <small>Adds: ${ASCENSION[selA - 1].desc} · plays on Normal · <b class="ic-cry">◆</b> ×${(1 + 0.2 * selA).toFixed(1)}${aBest < selA ? ` · first win +${ascRuby(selA)} <b class="ic-rub">♦</b>` : ''}</small></div>` : ''}`;
      const md = app.maxDiff(app.selMission);
      if ((app.selDiff || 0) > md) app.selDiff = md;
      const diffs = DIFFS.map((d, i) => `<button class="dpill ${i === (app.selDiff || 0) ? 'sel' : ''} ${i > md ? 'locked' : ''}" data-d="${i}" ${i > md ? 'disabled' : ''} style="--c:${d.color}" title="${i > md ? (i === 1 ? 'Clear this mission to unlock' : 'Clear it on Hard to unlock') : ''}">${i > md ? '🔒 ' : ''}${d.name}${d.cry > 1 ? ` <small>×${d.cry} <b class="ic-cry">◆</b></small>` : ''}</button>`).join('');
      sheet.innerHTML = `
        <div class="sheet-head"><div><h3>${w.name}</h3>${this.layerHTML(w)}<p class="wlore">${w.lore}</p></div><button class="icon-btn x" id="owClose">✕</button></div>
        ${this.todayHTML()}
        <div class="aboutTop">${this.rulerHTML(w)}${this.factHTML(w)}</div>
        ${this.nextHTML(w)}
        <div class="missions">${rows}</div>
        ${(w.trials || []).length ? `<div class="label">Luminaries</div><div class="missions trials">${w.trials.map((mid) => {
          const M = MISSIONS[mid], open = stageOpen(M, S.stars), st = S.stars[mid] || 0;
          const icon = M.trial === 'sun' ? '☀' : '☾';
          return `<button class="mrow trial ${M.trial} ${open ? '' : 'locked'} ${mid === app.selMission ? 'sel' : ''}" data-m="${mid}" ${open ? '' : 'disabled'}>
            <span class="mnum">${icon}</span>
            <span class="minfo"><b>${M.name}</b><small>${open ? (st ? 'Shard earned: ' : 'Shard: ') + M.shard : (MISSIONS[M.requires] || {}).lum ? 'Win ' + MISSIONS[M.requires].name + ' first' : 'Free ' + w.name + ' to open its ' + (M.trial === 'sun' ? 'sun' : 'moon')}</small></span>
            <span class="mstars">${open ? stars(st) : '🔒'}</span></button>`;
        }).join('')}</div>` : ''}
        ${this.starHTML(w)}
        ${this.watchHTML(w)}
        ${this.aboutHTML(w)}
        ${this.modesHTML(w)}
        ${this.gridHTML(w)}
        <div class="label">Difficulty${selA ? ' <small>(Ascension plays on Normal)</small>' : ''}</div>
        <div class="dpills ${selA ? 'dimmed' : ''}">${diffs}</div>
        ${ascHTML}
        ${heroes}
        <div class="sheet-btns"><button class="btn ghost ico" id="owGoals" title="Goals and today's quests">${ICON.goals}<i>Goals</i>${this.questsNew() ? '<b class="qdot"></b>' : ''}</button><button class="btn ghost ico" id="owArk" title="The Ark: spend crystals on lasting power">${ICON.ark}<i>Ark</i></button>${w.id === 'earth' && !app.overworld?.inWorld ? `<button class="btn ghost ico" id="owInner" title="Inner Earth: the opening at the North Pole">${ICON.inner}<i>Inner</i></button>` : ''}${app.overworld?.inWorld ? '' : `<button class="btn ghost ico" id="owInside" title="Go inside: the world's map">${ICON.map}<i>Map</i></button>`}<button class="btn primary big playbtn" id="owPlay" aria-label="Play"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l10.5-6.5z"/></svg><span>PLAY</span></button></div>`;
      this.bindLayer(sheet);
      this.bindToday(sheet);
      // a Watch mission (the games' link): beside the Watch, on this world
      sheet.querySelectorAll('[data-watchgo]').forEach((b) => (b.onclick = (ev) => {
        ev.stopPropagation();
        this.app.launchMission(b.dataset.watchgo);
      }));
      if ($('owInside')) $('owInside').onclick = () => app.overworld?.enterWorld(id);
      if ($('owInner')) $('owInner').onclick = () => app.overworld?.goTo('inner');
      // into the world's star (from the planet: into the world first)
      if ($('owStar')) $('owStar').onclick = () => {
        const ow = app.overworld;
        if (!ow) return;
        if (ow.inWorld && ow.worldMap && ow.worldMap.id === id) ow.worldMap.enterStar();
        else {
          ow.enterWorld(id);
          setTimeout(() => app.overworld?.worldMap?.id === id && app.overworld.worldMap.enterStar(), 1800);
        }
      };
      sheet.querySelectorAll('.mrow[data-m]').forEach((b) => (b.onclick = () => {
        app.selMission = b.dataset.m;
        this.openWorld(id);
      }));
      // a sanctum row: go to it on the map
      sheet.querySelectorAll('.mrow[data-s]').forEach((b) => (b.onclick = () => {
        const sid = b.dataset.s, ow = app.overworld;
        if (!ow) return;
        if (ow.worldMap && ow.worldMap.id === id) ow.worldMap.openHidden(sid);
        else {
          ow.enterWorld(id);
          setTimeout(() => app.overworld?.worldMap?.openHidden(sid), 1800);
        }
      }));
      sheet.querySelectorAll('.dpill').forEach((b) => (b.onclick = () => {
        app.selDiff = +b.dataset.d;
        // (choosing a difficulty turns Ascension off: they don't stack)
        app.selAsc = { ...(app.selAsc || {}), [app.selMission]: 0 };
        this.openWorld(id);
      }));
      sheet.querySelectorAll('.apill[data-a]').forEach((b) => (b.onclick = () => {
        app.selAsc = { ...(app.selAsc || {}), [app.selMission]: +b.dataset.a };
        this.openWorld(id);
      }));
      this.bindHeroPick(sheet, () => this.openWorld(id));
      // the Next line: the stage it names is chosen (PLAY then plays it); or into the Star; or on to
      // the world it opened
      const nx = sheet.querySelector('.nextline[data-next]');
      if (nx) nx.onclick = () => {
        const [k, v] = nx.dataset.next.split(':');
        if (k === 'm') {
          app.selMission = v;
          this.openWorld(id);
          const r = $('owSheet').querySelector('.mrow.sel');
          if (r) r.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
        } else if (k === 'star' && $('owStar')) $('owStar').click();
        else if (k === 'world') app.overworld?.goTo(v);
      };
      const ab = sheet.querySelector('details.about');
      if (ab) ab.ontoggle = () => {
        try {
          localStorage.setItem('dw.about', ab.open ? '1' : '0');
        } catch (e) { /* storage blocked */ }
      };
      $('owPlay').onclick = () => {
        this.keepNick();
        app.launchMission(app.selMission);
      };
      if ($('owNick')) {
        const n = $('owNick');
        // typing a name must not steer the game (WASD, Space)
        n.onkeydown = n.onkeyup = (e) => e.stopPropagation();
        n.onchange = n.onblur = () => this.keepNick();
      }
      sheet.querySelectorAll('[data-curse]').forEach((b) => (b.onclick = () => {
        const k = b.dataset.curse, cs = (app.curses = app.curses || []);
        if (cs.includes(k)) cs.splice(cs.indexOf(k), 1);
        else cs.push(k);
        this.openWorld(id);
      }));
      if ($('owEvBoard')) {
        const key = app.selMission + ':0';
        $('owEvBoard').onclick = () => this.openBoard(undefined, 'fast', key);
        this.fillEvTop(key);
      }
      if ($('owBoard')) $('owBoard').onclick = () => {
        this.keepNick();
        this.openBoard();
      };
      $('owArk').onclick = () => this.openArk();
      if ($('owRooms')) $('owRooms').onclick = () => app.rooms && app.rooms.openLobby();
      if ($('owLab')) $('owLab').onclick = () => app.startLab((w.missions || []).find((mid) => MISSIONS[mid] && !MISSIONS[mid].mode && !MISSIONS[mid].hidden) || 'E1');
      if ($('owArena')) $('owArena').onclick = () => app.rooms && app.rooms.arena((w.missions || []).filter((mid) => MISSIONS[mid] && !MISSIONS[mid].mode && !MISSIONS[mid].hidden && stageOpen(MISSIONS[mid], S.stars)).pop());
      $('owGoals').onclick = () => this.openGoals();
    }
    $('owClose').onclick = () => {
      this.hide('owSheet');
      this.hideWorldTitle();
      $('owHint').classList.remove('hidden');
      app.overworld?.select(null);
    };
    this.show('owSheet');
  }

  // the frame-rate readout, top left (Settings: Show FPS)
  fpsMeter() {
    let el = $('fpsMeter');
    if (!el) {
      el = document.createElement('div');
      el.id = 'fpsMeter';
      el.className = 'fpsmeter';
      document.body.appendChild(el);
    }
    el.textContent = '… fps';
    el.style.display = this.app.save.showFps ? 'block' : 'none';
  }

  // a control tip: its own line low on the screen, so pickup messages never cover it
  tip(msg, dur = 5) {
    let el = $('tipBar');
    if (!el) {
      el = document.createElement('div');
      el.id = 'tipBar';
      el.className = 'tipbar';
      $('ui').appendChild(el);
    }
    el.innerHTML = msg;
    el.classList.add('on');
    clearTimeout(this.tipT);
    this.tipT = setTimeout(() => el.classList.remove('on'), dur * 1000);
  }

  // the controls, for this device: a card that passes (first stages), or a panel (pause menu)
  controlsHTML() {
    const m = this.app.mission, ult = (m && m.heroDef.ultLabel) || 'Ultimate';
    // (a touch screen that may have a keyboard too, a tablet or a touch laptop: its keys as well)
    let kb = false;
    try {
      kb = matchMedia('(any-pointer: fine)').matches || innerWidth >= 700;
    } catch (e) {
      /* (no media queries: touch only) */
    }
    const key = (k) => (kb ? `, or <kbd>${k}</kbd>` : '');
    const rows = this.app.isMobile
      ? [['Move', 'Drag anywhere on the screen' + (kb ? ', or <kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd>' : '')], ['Light Step', `Tap <b>STEP</b>, or double-tap the screen${key('Shift')}: streak through the swarm, burning and slowing it`], ['Gather', `Tap <b>GATHER</b>${key('E')}: every gem on screen flies to you`], [ult, `Tap the big round button when it glows${key('Space')}`], ['Pause', `The <b>❚❚</b> button, top right${key('Esc')}`]]
      : [['Move', 'Hold the <kbd>left mouse</kbd> button, or <kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd>'], ['Light Step', '<kbd>Shift</kbd>'], ['Gather', '<kbd>E</kbd>'], [ult, '<kbd>Space</kbd>, or double right-click'], ['Pause', '<kbd>Esc</kbd>']];
    return '<div class="ctlrows">' + rows.map(([a, b]) => `<div><span>${a}</span><em>${b}</em></div>`).join('') + '</div>';
  }
  controlsCard(panel) {
    if (panel) {
      $('ctlBody').innerHTML = this.controlsHTML();
      this.show('ctl');
      return;
    }
    const S = this.app.save;
    S.ctlSeen = (S.ctlSeen || 0) + 1;
    this.app.saveNow();
    let el = $('ctlCard');
    if (!el) {
      el = document.createElement('div');
      el.id = 'ctlCard';
      el.className = 'ctlcard';
      $('ui').appendChild(el);
    }
    el.innerHTML = '<b>Controls</b>' + this.controlsHTML() + '<small>Also in the pause menu · tap or press any key to close</small>';
    el.classList.add('on');
    const close = () => {
      el.classList.remove('on');
      clearTimeout(this.ctlT);
      window.removeEventListener('keydown', close);
      el.onpointerdown = null;
    };
    clearTimeout(this.ctlT);
    this.ctlT = setTimeout(close, 7000);
    window.addEventListener('keydown', close, { once: true });
    el.onpointerdown = close;
  }

  // the ruby counter on the map's top bar
  rubyCount() {
    if ($('owRuby')) $('owRuby').textContent = fmtNum(this.app.save.rubies || 0);
  }

  // a window of this file's own, made the first time it is needed (in the UI layer, like the others)
  ownModal(id) {
    let el = $(id);
    if (!el) {
      el = document.createElement('div');
      el.id = id;
      el.className = 'layer modal hidden';
      ($('ui') || document.body).appendChild(el);
    }
    return el;
  }

  // the daily gifts: the seven days, those claimed ticked, today's lit with Claim
  showDailyGift() {
    const app = this.app, S = app.save, n = S.login.n || 0;
    const el = this.ownModal('giftP');
    const what = (G) => [G.cry ? `<b class="ic-cry">◆</b> ${G.cry}` : '', G.rub ? `<b class="ic-rub">♦</b> ${G.rub}` : ''].filter(Boolean).join('<br>');
    const tiles = LOGIN_GIFTS.map((G, i) => `<div class="gday ${i < n ? 'got' : i === n ? 'now' : ''} ${G.big ? 'big' : ''}"><small>Day ${i + 1}</small><i>${i < n ? '✓' : G.big ? '🎁' : '✦'}</i><span>${what(G)}</span></div>`).join('');
    el.innerHTML = `<div class="panel giftp"><h2>DAILY GIFTS</h2><p class="muted">A gift every day you come back: seven in a row, the best on day 7.</p>
      <div class="gdays">${tiles}</div>
      <div class="sheet-btns stack"><button class="btn primary big" id="giftClaim">Claim day ${n + 1}</button></div></div>`;
    this.show('giftP');
    $('giftClaim').onclick = () => {
      const G = app.claimDailyGift();
      this.hide('giftP');
      if (!G) return;
      if ($('owCry')) $('owCry').textContent = fmtNum(S.crystals);
      this.rubyCount();
      app.sfx.play('chest');
      this.toast(`🎁 <b>Day ${n + 1}:</b> ${[G.cry ? G.cry + ' ◆' : '', G.rub ? G.rub + ' ♦' : ''].filter(Boolean).join(' and ')}${(S.login.n || 0) === 0 ? ' · the week is complete!' : ' · come back tomorrow for day ' + ((S.login.n || 0) + 1)}`, 4);
    };
  }

  // a first-time guide: what a new mode is, in a few lines (then: the way into it, if any)
  guideCard(kind, then) {
    const app = this.app, S = app.save;
    const G = {
      arena: { title: '⚡ THE ARENA', lines: ['A 3-minute race against 3 bots, on this stage.', 'Score: foes defeated, +3 for every second you last, +250 for a boss.', 'The live ranking is at the top right of the screen.', 'Finish 1st, 2nd or 3rd for bonus crystals (+30, +20, +12). Every race counts toward your daily quests.', 'Places give rank points (+3, +2, +1): climb from Bronze to Silver, Gold and Crystal. Each new rank pays rubies, and the bots get sharper. Gold and Crystal each unlock a look for every hero.', 'Every week the Arena has a twist for everyone. Win races that week for its cup: Bronze at 1 win, Silver at 3, Gold at 6.'], go: 'Start the race' },
      lab: { title: '⚗ THE WEAPON LAB', lines: ['Training dummies that never hurt you. Nothing here counts: try anything.', 'Weapons and Passives: + and − set any level, up to a weapon’s evolution.', 'Hero: switch to any hero you have. Fire style changes how your shots look.', 'The meter shows the damage you do each second, and which weapon does most.', 'Trials: one challenge for each weapon. Pass it once for rubies.'], go: 'Got it' },
    }[kind];
    if (!G) return then && then();
    const el = this.ownModal('guideP');
    // (a way out too: the corner ✕, and Not now when a mode would start; the card comes again until it is used,
    // except a card that only tells, which the ✕ also puts away)
    el.innerHTML = `<div class="panel guidep"><button class="icon-btn x guide-x" id="guideX" aria-label="Close">✕</button><h2>${G.title}</h2><ul>${G.lines.map((l) => `<li>${esc(l)}</li>`).join('')}</ul>
      <div class="sheet-btns stack"><button class="btn primary big" id="guideGo">${G.go}</button>${then ? '<button class="btn ghost" id="guideNo">Not now</button>' : ''}</div></div>`;
    this.show('guideP');
    const close = () => {
      if (!then) {
        S.tips = { ...(S.tips || {}), [kind]: true };
        app.saveNow();
      }
      this.hide('guideP');
    };
    $('guideX').onclick = close;
    if ($('guideNo')) $('guideNo').onclick = close;
    $('guideGo').onclick = () => {
      S.tips = { ...(S.tips || {}), [kind]: true };
      app.saveNow();
      this.hide('guideP');
      if (then) then();
    };
  }

  // a world's challenges: ways to earn outside the journey
  modesHTML(w) {
    const app = this.app, S = app.save;
    const ids = Object.keys(MISSIONS).filter((k) => MISSIONS[k].mode && MISSIONS[k].world === w.id);
    if (!ids.length) return '';
    ids.sort((a, b) => (MISSIONS[b].mode === 'daily') - (MISSIONS[a].mode === 'daily'));
    const day = new Date().toLocaleDateString('en-CA');
    const D = dailyDef(utcDay()), dBest = S.dailyBest.day === D.day ? S.dailyBest.score : 0;
    let card = '';
    const rows = ids.map((mid) => {
      const M = MISSIONS[mid], open = (S.stars[M.requires] || 0) > 0;
      if (M.mode === 'daily') {
        const note = !open ? 'Clear ' + MISSIONS[M.requires].name + ' first'
          : D.mods.map((k) => DAILY_MODS[k].name).join(' + ') + (dBest ? ` · today's best ${fmtInt(dBest)}` : ' · new today');
        if (open && mid === app.selMission) card = this.dailyCardHTML(D);
        return `<button class="mrow mode daily ${open ? '' : 'locked'} ${mid === app.selMission ? 'sel' : ''}" data-m="${mid}" ${open ? '' : 'disabled'}>
          <span class="mnum">✶</span>
          <span class="minfo"><b>${M.name}</b><small>${note}</small></span>
          <span class="mstars">${!open ? '🔒' : dBest ? '✓' : 'NEW'}</span></button>`;
      }
      if (M.mode === 'endless') {
        const best = (S.best && S.best.endless) || 0, cs = app.curses || [];
        const note = !open ? 'Clear ' + MISSIONS[M.requires].name + ' first'
          : (cs.length ? `${cs.length} ${cs.length === 1 ? 'curse' : 'curses'} · +${Math.round(curseBonus(cs) * 100)}% crystals` : 'Choose your curses for a bigger reward') + (best ? ` · best ${fmtTime(best)}` : '');
        if (open && mid === app.selMission) card = this.curseCardHTML();
        return `<button class="mrow mode endless ${open ? '' : 'locked'} ${mid === app.selMission ? 'sel' : ''}" data-m="${mid}" ${open ? '' : 'disabled'}>
          <span class="mnum">∞</span>
          <span class="minfo"><b>${M.name}</b><small>${note}</small></span>
          <span class="mstars">${!open ? '🔒' : best ? fmtTime(best) : '∞'}</span></button>`;
      }
      // an event's stage (data.js EVENTS): shut before its days, its reward and a countdown during them, and after them
      // a stage like the others (won: 'event:<id>' in the claims; won in the days: the event's own claim)
      if (M.mode === 'event') {
        const E = eventOf(mid), st = E && eventState(E), won = S.rubyClaims.includes('event:' + mid), got = E && S.rubyClaims.includes(E.claim);
        const C = E && COSTUMES[E.costume], can = open && !(st && st.soon);
        if (can && E && mid === app.selMission) card = this.eventCardHTML(E, st);
        const note = !open ? 'Clear ' + MISSIONS[M.requires].name + ' first'
          : st && st.soon ? `${E.name}: opens ${E.fromText} · in ${leftText(st.left)}`
          : st && st.on ? (got ? `Won ✓ ${C.name} is yours · ends in ${leftText(st.left)}` : `Win by ${E.toText} for ${HEROES[C.hero].name}’s ${C.name} · ends in ${leftText(st.left)}`)
          : won ? 'Won · the dawn came' : 'Light the five sun-fires and bring back the dawn';
        return `<button class="mrow mode event ${can ? '' : 'locked'} ${st && st.on && !got ? 'hot' : ''} ${mid === app.selMission ? 'sel' : ''}" data-m="${mid}" ${can ? '' : 'disabled'}>
          <span class="mnum">☀</span>
          <span class="minfo"><b>${M.name}</b><small>${note}</small></span>
          <span class="mstars">${!can ? '🔒' : won ? '✓' : 'NEW'}</span></button>`;
      }
      const vault = M.mode === 'vault', won = S.rubyClaims.includes('rush:RUSH');
      const note = !open ? 'Clear ' + MISSIONS[M.requires].name + ' first'
        : vault ? (S.vaultDay === day ? 'Today’s ×3 is used · it still pays ×2' : 'Your first run today pays ×3 crystals')
          : won ? 'Won · bosses may still drop rubies' : 'First win: +' + RUBY.rushFirst + ' ♦';
      const tag = !open ? '🔒' : vault ? (S.vaultDay === day ? '×2' : '×3') : won ? '✓' : '♦';
      return `<button class="mrow mode ${M.mode} ${open ? '' : 'locked'} ${mid === app.selMission ? 'sel' : ''}" data-m="${mid}" ${open ? '' : 'disabled'}>
        <span class="mnum">${vault ? '◆' : '☠'}</span>
        <span class="minfo"><b>${M.name}</b><small>${note}</small></span>
        <span class="mstars">${tag}</span></button>`;
    }).join('');
    // (live rooms with friends: a race or a co-op raid, rooms.js)
    const room = `<button class="mrow mode room" id="owRooms"><span class="mnum">⚔</span><span class="minfo"><b>Play with friends</b><small>A live race, a team race or a co-op raid, by room code</small></span><span class="mstars">NEW</span></button>`;
    // (the Arena: a 3-minute race against bots, on this world's furthest open stage: rooms.js arena)
    const ark = arenaRank((S.arena || {}).pts);
    const arena = `<button class="mrow mode arena" id="owArena"><span class="mnum">⚡</span><span class="minfo"><b>Arena</b><small>A 3-minute race against 3 bots · this week: ${(DAILY_MODS[arenaWeek().mod] || {}).name || ''}</small></span><span class="mstars arank" style="--c:${ark.R.col}">${arenaBadge(ark.i, ark.R.col, 16, 0)}${ark.R.name}${ark.stars ? ' ★' + ark.stars : ''}</span></button>`;
    // (the Weapon Lab: training dummies and every weapon to try, in this world's arena: lab.js)
    const lab = `<button class="mrow mode lab" id="owLab"><span class="mnum">⚗</span><span class="minfo"><b>Weapon Lab</b><small>Try every weapon on training dummies · weapon trials</small></span><span class="mstars">${(S.labWins || []).length}/${Object.keys(LAB_TRIALS).length} trials</span></button>`;
    return `<div class="label">Challenges</div><div class="missions modes">${arena}${room}${lab}${rows}</div>${card}`;
  }

  // an event's stage, chosen: its board of fastest dawns (the top three, filled in once the board answers)
  eventCardHTML(E, st) {
    return `<div class="dailycard evcard">
      <p class="dinfo">☀ <b>Fastest dawns</b> · ${st.on ? `the quickest wins in runs begun ${E.fromText} to ${E.toText} · closes in ${leftText(st.left)}` : `${esc(E.name)}’s final times`}</p>
      <div class="blist evtop" id="evTop">${this.evTopCache ? this.evTopCache.html : ''}</div>
      <div class="drow2"><button class="btn ghost" id="owEvBoard">🏆 Fastest dawns</button></div>
    </div>`;
  }
  // (the board answers at most once a minute here: the sheet is drawn again at every tap)
  async fillEvTop(key) {
    const C = this.evTopCache;
    if (!Tel.API || (C && C.key === key && Date.now() - C.at < 60000) || this.evTopBusy === key) return;
    this.evTopBusy = key;
    const data = await Tel.clears(key);
    this.evTopBusy = null;
    if (!data || data.error) return;
    const html = data.top.length ? data.top.slice(0, 3).map((x, i) => `<div class="brow"><em>${i + 1}</em><b>${esc(x.name)}</b><span>${HEROES[x.hero] ? HEROES[x.hero].name : ''}</span><strong>${fmtTime(x.time)}</strong></div>`).join('')
      + (data.n > 3 ? `<small class="evn">${data.n} players brought back the dawn</small>` : '') : '<small class="evn">Nobody yet: be the first to bring back the dawn</small>';
    this.evTopCache = { key, at: Date.now(), html };
    if ($('evTop')) $('evTop').innerHTML = html;
  }
  // an event's stage has a board once its days have begun
  evBoardOpen(mid) {
    const M = MISSIONS[mid], E = M && M.mode === 'event' && eventOf(mid);
    return !!E && !eventState(E).soon;
  }

  // Endless: the curses to choose (each makes it harder and pays more)
  curseCardHTML() {
    const cs = this.app.curses || [];
    return `<div class="cursecard"><p class="dinfo">Curses: each makes the run harder and adds to the crystals it pays</p>
      <div class="curses">${Object.entries(CURSES).map(([k, c]) => `<button class="curse ${cs.includes(k) ? 'on' : ''}" data-curse="${k}"><i>${c.icon}</i><span><b>${c.name}</b><small>${c.desc}</small></span><em>+${Math.round(c.bonus * 100)}%</em></button>`).join('')}</div>
      <p class="dinfo">${cs.length ? `Reward: +${Math.round(curseBonus(cs) * 100)}% crystals` : 'No curses: the plain reward'}</p></div>`;
  }

  // today's Daily Challenge: its two twists, the reset, the streak, the name on the board
  dailyCardHTML(D) {
    const S = this.app.save;
    const left = Date.parse(D.day) + 86400000 - Date.now();
    const h = Math.max(0, Math.floor(left / 3600000)), m = Math.max(0, Math.floor((left % 3600000) / 60000));
    const streak = S.dailyStreak > 0 && S.dailyLast >= utcDay(Date.now() - 86400000) ? S.dailyStreak : 0;
    return `<div class="dailycard">
      <div class="dmods">${D.mods.map((k) => `<div><i>${DAILY_MODS[k].icon}</i><span><b>${DAILY_MODS[k].name}</b><small>${DAILY_MODS[k].desc}</small></span></div>`).join('')}</div>
      <p class="dinfo">${D.place} · the same run for everyone · new in ${h}h ${m}m${streak ? ` · 🔥 ${streak}-day streak` : ''}</p>
      <div class="drow2"><label><small>Your name on the board</small><input id="owNick" maxlength="16" autocomplete="off" spellcheck="false" placeholder="Lightworker" value="${esc(S.nick)}"></label>
      <button class="btn ghost" id="owBoard">🏆 Board</button></div>
    </div>`;
  }

  // the name typed on the Daily card (kept as it is typed, and before a run starts)
  keepNick() {
    const n = $('owNick');
    if (!n) return;
    const v = Save.cleanNick(n.value);
    if (v !== this.app.save.nick) {
      // (a new name reaches the player's places already on the boards too)
      if (v && !this.app.signedIn()) this.app.setBoardName(v);
      else {
        this.app.save.nick = v;
        this.app.saveNow();
      }
    }
  }

  // today's top 20
  // the boards: today's Daily, this week's Daily bests added up, and the fastest clear of each stage
  async openBoard(day = utcDay(), tab = 'today', stage = null) {
    const app = this.app, S = app.save;
    this.boardTab = tab;
    if (stage) this.boardStage = stage;
    if (!this.boardStage) {
      const sm = MISSIONS[app.selMission];
      this.boardStage = (sm && (!sm.mode || this.evBoardOpen(app.selMission)) ? app.selMission : 'E1') + ':' + (app.selDiff || 0);
    }
    const body = $('boardBody');
    // (the name bar sits over every tab: the boards show players by the names they choose)
    const tabs = (Tel.API ? this.nameBarHTML() : '') + `<div class="btabs">${[['today', 'Today'], ['week', 'This week'], ['fast', 'Fastest']].map(([k, l]) => `<button class="btab ${k === tab ? 'on' : ''}" data-t="${k}">${l}</button>`).join('')}</div>`;
    const wire = () => {
      body.querySelectorAll('.btab').forEach((b) => (b.onclick = () => this.openBoard(day, b.dataset.t)));
      this.wireNameBar(() => this.openBoard(day, this.boardTab));
    };
    const myName = app.boardName();
    const offline = `<p class="muted">${Tel.API ? 'The board could not be reached. Try again in a moment.' : 'The boards are only on the game’s own site.'}</p>`;
    this.show('boardP');
    if (tab === 'week') {
      body.innerHTML = tabs + '<p class="muted">This week’s Daily Challenge: each player’s best of every day, added up.</p><p class="muted">Loading…</p>';
      wire();
      const data = await Tel.weekly();
      if ($('boardP').classList.contains('hidden') || this.boardTab !== 'week') return;
      if (!data) {
        body.innerHTML = tabs + offline;
        return wire();
      }
      const rows = data.top.map((x, i) => `<div class="brow ${x.name === myName ? 'me' : ''}"><em>${i + 1}</em><b>${esc(x.name)}</b><span>${x.days} ${x.days === 1 ? 'day' : 'days'}</span><strong>${fmtInt(x.total)}</strong></div>`).join('');
      body.innerHTML = tabs + `<p class="muted">${data.from.slice(5).replace('-', '/')} to ${data.to.slice(5).replace('-', '/')} · play every day to climb</p>` + (data.top.length ? `<div class="blist">${rows}</div><p class="muted">${data.n} ${data.n === 1 ? 'player' : 'players'} this week</p>` : this.emptyNote('Nobody yet this week.', 'Play today’s Daily to start it'));
      return wire();
    }
    if (tab === 'fast') {
      const [mid, dv] = this.boardStage.split(':');
      // (an event's stage has a board of its own once its days begin: the wins in runs begun in them, on Normal)
      const stages = Object.keys(MISSIONS).filter((k) => (!MISSIONS[k].mode || this.evBoardOpen(k)) && (!MISSIONS[k].requires || (S.stars[MISSIONS[k].requires] || 0) > 0 || S.stars[k] > 0));
      const EV = MISSIONS[mid] && MISSIONS[mid].mode === 'event' ? eventOf(mid) : null, evSt = EV && eventState(EV);
      if (EV && evSt.soon) return this.openBoard(day, 'fast', 'E1:0'); // (no board before its days)
      const pick = `<div class="bpick"><select id="bStage">${stages.map((k) => `<option value="${k}" ${k === mid ? 'selected' : ''}>${MISSIONS[k].mode === 'event' ? '☀ ' : ''}${esc(MISSIONS[k].name)}</option>`).join('')}</select>
        ${EV ? '' : `<div class="bdiff">${DIFFS.map((d, i) => `<button class="btab ${String(i) === dv ? 'on' : ''}" data-d="${i}">${d.name}</button>`).join('')}</div>`}</div>`
        + (EV ? `<p class="muted">☀ ${esc(EV.name)} · wins in runs begun ${EV.fromText} to ${EV.toText} · ${evSt.on ? 'closes in ' + leftText(evSt.left) : 'its final times'}</p>` : '');
      const wireFast = () => {
        wire();
        $('bStage').onchange = (e) => this.openBoard(day, 'fast', e.target.value + ':' + (MISSIONS[e.target.value].mode === 'event' ? 0 : dv));
        body.querySelectorAll('[data-d]').forEach((b) => (b.onclick = () => this.openBoard(day, 'fast', mid + ':' + b.dataset.d)));
      };
      body.innerHTML = tabs + pick + '<p class="muted">Loading…</p>';
      wireFast();
      const data = await Tel.clears(this.boardStage);
      if ($('boardP').classList.contains('hidden') || this.boardTab !== 'fast') return;
      if (!data || data.error) {
        body.innerHTML = tabs + pick + offline;
        return wireFast();
      }
      const rows = data.top.map((x, i) => {
        const H = HEROES[x.hero];
        return `<div class="brow ${x.name === myName ? 'me' : ''}"><em>${i + 1}</em><b>${esc(x.name)}</b><span>${H ? `<i class="hdot" style="background:${H.color}"></i>${H.name}` : ''}</span><strong>${fmtTime(x.time)}</strong></div>`;
      }).join('');
      const foot = EV ? `${data.n} ${data.n === 1 ? 'player' : 'players'} brought back the dawn${evSt.on ? ' · win it faster to climb' : ''}` : `${data.n} ${data.n === 1 ? 'player has' : 'players have'} won it · win it faster to climb`;
      body.innerHTML = tabs + pick + (data.top.length ? `<div class="blist">${rows}</div><p class="muted">${foot}</p>` : EV ? (evSt.on ? this.emptyNote('Nobody has brought back the dawn yet.', 'Be the first') : '<p class="muted">Nobody brought back the dawn in those days.</p>') : this.emptyNote('Nobody has won it on this difficulty yet.', 'Win it first'));
      return wireFast();
    }
    const D = dailyDef(day);
    const head = tabs + `<p class="muted">${D.place} · ${D.mods.map((k) => DAILY_MODS[k].name).join(' + ')}</p>`;
    body.innerHTML = head + '<p class="muted">Loading…</p>';
    wire();
    const data = await Tel.board(day);
    if ($('boardP').classList.contains('hidden') || this.boardTab !== 'today') return;
    if (!data) {
      body.innerHTML = head + offline;
      return wire();
    }
    const mine = S.dailyBest.day === day ? S.dailyBest.score : -1;
    let marked = false;
    const rows = data.top.map((x, i) => {
      const me = !marked && x.score === mine && x.name === myName;
      if (me) marked = true;
      return `<div class="brow ${me ? 'me' : ''}"><em>${i + 1}</em><b>${esc(x.name)}</b><span>${fmtTime(x.time)}</span><strong>${fmtInt(x.score)}</strong></div>`;
    }).join('');
    body.innerHTML = head + (data.top.length ? `<div class="blist">${rows}</div><p class="muted">${data.n} ${data.n === 1 ? 'player' : 'players'} today · score = foes + 3 a second + 250 a guardian</p>`
      : this.emptyNote('Nobody is on the board yet today.', 'Play today’s Daily first'));
    wire();
  }

  // a player with no name of their own, just placed on a board: they are asked for one there
  nameCall(shownAs) {
    const el = $('rName');
    if (!el || $('results').classList.contains('hidden')) return;
    el.innerHTML = `<small>On the boards you are <b>${esc(shownAs)}</b>. Put your own name there:</small>
      <div class="nrow"><input id="rNameIn" maxlength="16" autocomplete="nickname" spellcheck="false" placeholder="Your name"><button class="btn primary" id="rNameOk">Save</button></div>`;
    el.classList.remove('hidden');
    const inp = $('rNameIn'), ok = $('rNameOk');
    const go = async () => {
      if (!Save.cleanNick(inp.value)) return inp.focus();
      ok.disabled = true;
      const done = await this.app.setBoardName(inp.value);
      el.innerHTML = done ? `<small>✓ You are <b>${esc(this.app.boardName())}</b> on every board</small>` : '<small>Saved here. The boards could not be reached: it goes up with your next win.</small>';
    };
    ok.onclick = go;
    typeOnly(inp, go);
  }

  // the name bar over the boards: who you are on them, and where to change it
  nameBarHTML() {
    const app = this.app, named = app.hasBoardName(), name = esc(app.boardName());
    // just saved: say so plainly, and say where the name now shows (it stays a few seconds)
    const S = this.nameSaved && Date.now() - this.nameSaved.at < 9000 ? this.nameSaved : null;
    const note = !S ? ''
      : S.same ? `<small class="nsaved">✓ <b>${name}</b> is already your name on the boards.</small>`
      : S.ok ? `<small class="nsaved">✓ Saved. You are <b>${name}</b> on every board: your times there now, and every win to come.</small>`
      : `<small class="nsaved warn">Saved on this device. The boards could not be reached just now: <b>${name}</b> goes up with your next win.</small>`;
    return `<div class="bname ${S && !S.same && S.ok ? 'saved' : ''}"><small>${named ? 'Your name on the boards' : `You show as <b>${name}</b>. Your name:`}</small>
      <div class="nrow"><input id="bNameIn" maxlength="16" autocomplete="nickname" spellcheck="false" placeholder="Your name" value="${named ? name : ''}"><button class="btn ${S && S.ok ? 'ok' : 'ghost'}" id="bNameOk">${S && S.ok ? '✓ Saved' : 'Save'}</button></div>${note}</div>`;
  }
  wireNameBar(reload) {
    const inp = $('bNameIn'), ok = $('bNameOk');
    if (!inp || !ok) return;
    const go = async () => {
      const v = Save.cleanNick(inp.value);
      if (!v) return inp.focus();
      if (this.app.hasBoardName() && v === this.app.boardName()) {
        this.nameSaved = { ok: true, same: true, at: Date.now() };
        return reload();
      }
      ok.disabled = true;
      ok.textContent = 'Saving…';
      const done = await this.app.setBoardName(v);
      this.nameSaved = { ok: done, at: Date.now() };
      reload();
    };
    ok.onclick = go;
    typeOnly(inp, go);
    // a change after saving: the button asks to save again
    inp.oninput = () => {
      this.nameSaved = null;
      ok.className = 'btn ghost';
      ok.textContent = 'Save';
    };
  }
  // the board is empty: where the player's name will show
  emptyNote(text, how) {
    const app = this.app;
    return `<p class="muted">${text} ${how}${app.hasBoardName() ? `, and <b>${esc(app.boardName())}</b> shows here` : ''}.</p>`;
  }

  // a place on a board, added to the results as they show
  rankBadge(text) {
    if ($('results').classList.contains('hidden')) return;
    const span = document.createElement('span');
    span.className = 'rank';
    span.textContent = text;
    $('rBadges').prepend(span);
  }

  // the place the run earned on today's board, added to the results
  dailyRank(res, score) {
    if ($('results').classList.contains('hidden')) return;
    const span = document.createElement('span');
    span.className = 'rank';
    span.textContent = (score < res.best ? "YOUR BEST: " : "") + `#${res.rank} OF ${res.n} TODAY`;
    $('rBadges').prepend(span);
    if (res.rank <= 3) this.app.sfx.play('rare');
  }

  // Goals: the nearest ones first, each with its progress and what it pays
  // today's quests are new (not yet seen today)
  questsNew() {
    const S = this.app.save;
    Quests.refresh(S);
    return S.quests.seen !== S.quests.day && S.quests.list.length > 0;
  }

  // the Goals panel opens on today's quests while some are left to do
  // focus: goals to show first, marked new (a What's new line's Show me)
  openGoals(tab, focus = null) {
    const S = this.app.save;
    Quests.refresh(S);
    if (!tab) tab = S.quests.list.some((q) => !q.done) ? 'today' : 'goals';
    if (tab === 'today') return this.openQuests();
    if (tab === 'coll') return this.openCollection();
    $('goalsTitle').textContent = 'GOALS';
    const shownGoals = GOALS.filter((g) => eventShown(g, S.goals.includes(g.id)));
    const rows = shownGoals.map((g) => {
      const v = Goals.value(g, S), n = g.n || 1, done = S.goals.includes(g.id);
      return { g, v: Math.min(v, n), n, done, k: done ? 2 : v / n };
    });
    const fset = new Set(focus || []), first = rows.filter((r) => fset.has(r.g.id));
    const open = rows.filter((r) => !r.done && !fset.has(r.g.id)).sort((a, b) => b.k - a.k);
    const done = rows.filter((r) => r.done && !fset.has(r.g.id));
    const row = (r) => `<div class="goalrow ${r.done ? 'done' : ''}${fset.has(r.g.id) ? ' gnew' : ''}">
        <div class="gtop"><b>${r.done ? '✓ ' : ''}${r.g.name}</b><span class="grew ${r.g.reward.weapon ? 'wpn' : r.g.reward.rubies ? 'rub' : ''}">${Goals.rewardText(r.g.reward, WEAPONS)}</span></div>
        <small>${r.g.desc}</small>
        ${r.done ? '' : `<div class="gbar"><i style="width:${Math.round((r.v / r.n) * 100)}%"></i></div><small class="gnum">${fmtNum(Math.floor(r.v))} / ${fmtNum(r.n)}</small>`}
      </div>`;
    $('goalsBody').innerHTML = `${this.goalTabs('goals')}<p class="muted">${done.length} of ${shownGoals.length} done · goals pay crystals and rubies, and open new weapons</p>
      ${first.length ? `<div class="label">New</div><div class="glist">${first.map(row).join('')}</div><div class="label">All goals</div>` : ''}
      <div class="glist">${open.map(row).join('')}</div>
      ${done.length ? `<div class="label">Done</div><div class="glist">${done.map(row).join('')}</div>` : ''}`;
    this.wireGoalTabs();
    this.show('goalsP');
    $('goalsBody').scrollTop = 0;
  }

  goalTabs(on) {
    return `<div class="btabs">${[['today', 'Today'], ['goals', 'Goals'], ['coll', 'Collection']].map(([k, l]) => `<button class="btab ${k === on ? 'on' : ''}" data-g="${k}">${l}</button>`).join('')}</div>`;
  }

  // today's three quests: what each asks, how far along, what it pays; one can be swapped a day
  openQuests() {
    const app = this.app, S = app.save, Q = S.quests;
    Quests.refresh(S);
    Q.seen = Q.day;
    app.saveNow();
    const canSwap = Q.swap !== Q.day;
    const row = (q, i) => {
      const D = Quests.def(q), k = Math.min(1, q.p / D.n);
      const num = D.k === 'time' ? `${Math.floor(q.p / 60)} / ${D.n / 60} min` : `${fmtNum(q.p)} / ${fmtNum(D.n)}`;
      return `<div class="goalrow qrow ${q.done ? 'done' : ''}">
        <div class="gtop"><b><i class="qic">${D.icon}</i>${q.done ? '✓ ' : ''}${esc(Quests.text(q))}</b><span class="grew rub">+${D.ruby} ♦</span></div>
        ${q.done ? '<small>Done: its rubies are yours</small>' : `<div class="gbar"><i style="width:${Math.round(k * 100)}%"></i></div><small class="gnum">${num}</small>
        ${canSwap ? `<button class="btn ghost small qswap" data-swap="${i}">↻ Swap</button>` : ''}`}
      </div>`;
    };
    const left = Q.list.filter((q) => !q.done).length;
    $('goalsTitle').textContent = 'TODAY';
    $('goalsBody').innerHTML = `${this.goalTabs('today')}
      <p class="muted">Three quests a day, each paying rubies. ${left ? 'An unfinished one waits for you tomorrow too.' : 'All done for today!'}</p>
      <div class="glist">${Q.list.map(row).join('')}</div>
      <div class="goalrow qall ${Q.all ? 'done' : ''}"><div class="gtop"><b>${Q.all ? '✓ ' : ''}All three today</b><span class="grew rub">+${QUEST_ALL} ♦</span></div>
        <small>${Q.all ? 'Paid. See you tomorrow.' : `${3 - left} of 3 done`}</small></div>
      <p class="muted small">New quests in ${Quests.untilNext()}${canSwap ? ' · you can swap one quest a day' : ' · swapped one today'}.</p>`;
    $('goalsBody').querySelectorAll('[data-swap]').forEach((b) => (b.onclick = () => {
      if (Quests.swap(S, +b.dataset.swap)) app.saveNow();
      this.openQuests();
    }));
    this.wireGoalTabs();
    this.show('goalsP');
  }

  // the collection: every weapon, evolution, foe, boss and hero, and which of them this player
  // has met (the rest show as ???)
  openCollection() {
    const S = this.app.save, C = S.seen;
    const card = (have, color, icon, name, small) => `<div class="ccard ${have ? '' : 'unseen'}" style="--c:${have ? color : '#55607a'}"><i>${have ? icon : '?'}</i><b>${have ? esc(name) : '???'}</b><small>${have ? small : 'Not met yet'}</small></div>`;
    const W = Object.entries(WEAPONS);
    const weapons = W.map(([id, w]) => card(C.w.includes(id), w.color, w.icon, w.name, C.x.includes(id) && w.evo ? 'Evolved: ' + esc(w.evo.name) : esc(w.desc || ''))).join('');
    // (every evolution shows how it is made, made or not: max the weapon and own its partner)
    const recipe = (id, w) => `${esc(w.name)} at max + ${esc(PASSIVES[w.evo.with].name)}`;
    const evos = W.filter(([, w]) => w.evo).map(([id, w]) => (C.x.includes(id) ? card(true, '#ffc94d', w.evo.icon || '✦', w.evo.name, recipe(id, w))
      : `<div class="ccard unseen evorec" style="--c:#8a7a4a"><i>${w.evo.icon || '✦'}</i><b>${esc(w.evo.name)}</b><small>${recipe(id, w)}</small></div>`)).join('');
    const foes = Object.entries(ENEMIES).filter(([k]) => k !== 'vent' && k !== 'relay' && k !== 'anchor' && k !== 'cradle' && k !== 'keystone' && k !== 'facet' && k !== 'pylon' && k !== 'spire' && k !== 'stake' && k !== 'crucible' && k !== 'wyrmegg' && k !== 'umbra').map(([id, e]) => card(C.e.includes(id), '#9dff6a', '✕', e.name, e.boss ? '' : `${e.hp} health`)).join('');
    const bosses = Object.entries(BOSSES).map(([id, b]) => card(C.b.includes(id), '#ff9a5a', '☠', b.name.charAt(0) + b.name.slice(1).toLowerCase(), esc(b.sub))).join('');
    const heroes = Object.values(HEROES).map((h) => card(S.heroes.includes(h.id), h.color, '★', h.name, esc(h.title))).join('');
    const n = (a, t) => `${a.filter((x) => t[x]).length}/${Object.keys(t).length}`;
    const evoTotal = W.filter(([, w]) => w.evo).length;
    const foeTable = Object.fromEntries(Object.entries(ENEMIES).filter(([k]) => k !== 'vent' && k !== 'relay' && k !== 'anchor' && k !== 'cradle' && k !== 'keystone' && k !== 'facet' && k !== 'pylon' && k !== 'spire' && k !== 'stake' && k !== 'crucible' && k !== 'wyrmegg' && k !== 'umbra'));
    $('goalsBody').innerHTML = `${this.goalTabs('coll')}
      <p class="muted">Everything you have met on your journey. The rest waits out there.</p>
      <div class="label">Heroes · ${S.heroes.length}/${Object.keys(HEROES).length}</div><div class="cgrid">${heroes}</div>
      <div class="label">Weapons · ${n(C.w, WEAPONS)}</div><div class="cgrid">${weapons}</div>
      <div class="label">Evolutions · ${C.x.filter((x) => WEAPONS[x] && WEAPONS[x].evo).length}/${evoTotal}</div>
      <p class="muted small">A weapon at its highest level (LV 5) plus its partner item evolves at your next level-up into something far stronger.</p>
      <div class="cgrid">${evos}</div>
      <div class="label">Foes · ${n(C.e, foeTable)}</div><div class="cgrid">${foes}</div>
      <div class="label">Bosses · ${n(C.b, BOSSES)}</div><div class="cgrid">${bosses}</div>`;
    $('goalsTitle').textContent = 'COLLECTION';
    this.wireGoalTabs();
    this.show('goalsP');
  }
  wireGoalTabs() {
    $('goalsBody').querySelectorAll('[data-g]').forEach((b) => (b.onclick = () => this.openGoals(b.dataset.g)));
  }

  // what a locked hero still asks: its own goal as it stands (or the stage to win)
  unlockLeft(H) {
    const S = this.app.save, u = H.unlock;
    if (!u) return '';
    if (u.mission) return `win "${MISSIONS[u.mission].name}"`;
    const g = GOALS.find((x) => x.id === u.goal);
    if (!g) return u.text.toLowerCase();
    return `${u.text.toLowerCase()} (${Math.min(g.n || 1, Goals.value(g, S))}/${g.n || 1})`;
  }

  // ------------------------------------------------------------ what's new
  // Every update the player has not seen yet (at most three; from Settings: the last three). Each line
  // can open what it names.
  openNews(all) {
    const app = this.app, S = app.save;
    const web = !document.body.classList.contains('portal');
    const when = (d) => new Date(d + 'T12:00:00Z').toLocaleDateString(undefined, { day: 'numeric', month: 'long' });
    const unseen = NEWS.filter((e) => e.n > (S.newsSeen || 0)).length;
    $('newsBody').innerHTML = NEWS.slice(0, all ? 3 : Math.min(3, Math.max(1, unseen))).map((e) => `<div class="wnwhen">${esc(when(e.day))}</div>`
      + e.items.filter((it) => web || !it.web).map((it) => `<div class="wnrow"><i>${it.icon}</i><p>${it.text}</p>${it.go ? `<button class="btn small" data-go="${esc(it.go)}">Show me</button>` : ''}</div>`).join('')).join('');
    $('newsBody').querySelectorAll('[data-go]').forEach((b) => (b.onclick = () => this.newsGo(b.dataset.go)));
    S.newsSeen = Math.max(S.newsSeen || 0, NEWS[0].n);
    app.saveNow();
    this.show('newsP');
  }

  newsGo(go) {
    const app = this.app, S = app.save, ow = app.overworld;
    const [k, v] = go.split(':');
    this.hide('newsP');
    this.hide('pause');
    if (k === 'world') {
      // (from inside a dome or a world's map, the way back is the player's: say where to look)
      if (app.mode !== 'overworld' || !ow || ow.inWorld || ow.inside || ow.inHeart) return this.toast(`On the star map, tap <b>${esc(WORLDS.find((w) => w.id === v)?.name || v)}</b>`, 3.5);
      ow.select(v);
      this.openWorld(v);
    } else if (k === 'hero') {
      const id = v || Object.keys(HEROES).find((h) => !S.heroes.includes(h));
      if (id) this.openHeroPreview(id);
    } else if (k === 'boards') this.openBoard(undefined, 'today');
    else if (k === 'acct') this.openAccount();
    else if (k === 'quests') this.openGoals('today');
    // (the goals and costumes a line names, first and marked: these lines opened the day's quests, or one hero's card)
    else if (k === 'goals') this.openGoals('goals', (v || '').split(','));
    else if (k === 'costumes') this.openStore((v || '').split(',').filter((c) => COSTUMES[c]));
    // (Play with friends, with the kind of room the line names picked: 'rooms:teams')
    else if (k === 'rooms' && app.rooms) {
      if (v && !app.rooms.room) app.rooms.pickMode = v;
      app.rooms.openLobby();
    }
  }

  // A locked hero's preview: a clip of them in battle, what they bring, how far the player is from
  // unlocking them, and a free trial run (one a day for each hero, on the stage picked on the card).
  // then: redraws the card it was opened from, once the hero has been unlocked. cos: the costume to show first.
  // Since 2026-12-06 the hero stands in 3D on the card (heroview.js), in the look picked under it; the battle clip is
  // the other tab
  openHeroPreview(id, then, cos = null) {
    const app = this.app, S = app.save, H = HEROES[id];
    if (!H) return;
    const have = S.heroes.includes(id), tlab = tierOf(H)[1], leg = !!tlab, u = H.unlock || {};
    const g = u.goal ? GOALS.find((x) => x.id === u.goal) : null;
    let prog = 0, progText = esc(u.text || '');
    if (u.mission) {
      prog = (S.stars[u.mission] || 0) > 0 ? 1 : 0;
      progText = `Win <b>${esc(MISSIONS[u.mission].name)}</b>`;
    } else if (g) {
      const v = Math.min(g.n || 1, Goals.value(g, S));
      prog = v / (g.n || 1);
      progText = `${esc(u.text)} · <b>${v}/${g.n || 1}</b>`;
    }
    const can = !!H.price && S.rubies >= H.price;
    const stage = app.trialStage(), ready = app.trialReady(id);
    const all = Object.values(HEROES), maxHp = Math.max(...all.map((h) => h.hp)), maxSp = Math.max(...all.map((h) => h.speed));
    const bar = (label, v, max, txt) => `<div class="hpstat"><small>${label}</small><em><b style="width:${Math.round((v / max) * 100)}%"></b></em><span>${txt}</span></div>`;
    const W = Object.keys(H.start).map((w) => WEAPONS[w]).filter(Boolean);
    const tryBtn = have ? ''
      : !ready ? '<button class="btn ghost" disabled>Tried today · again tomorrow</button>'
      : stage ? `<button class="btn primary" id="hpTry">▶ Try ${esc(H.name)} · ${esc(MISSIONS[stage].name)}</button>`
      : `<button class="btn ghost" disabled>Pick a stage on a world to try ${esc(H.name)}</button>`;
    // the looks: the first, then each costume
    const looks = [['', { name: 'First look', color: H.color }], ...Object.entries(COSTUMES).filter(([k, c]) => c.hero === id && eventShown(c, S.costumes.includes(k)))];
    const buyBtn = have || !H.price ? '' : `<button class="btn ${can ? 'primary' : 'ghost'}" id="hpBuy" ${can ? '' : 'disabled'}>${can ? `Unlock now · ♦${H.price}` : `♦${H.price} to unlock · you have ♦${fmtNum(S.rubies)}`}</button>`;
    $('heroPBody').innerHTML = `
      <button class="icon-btn x" id="hpClose" aria-label="Close">✕</button>
      <div class="hphead ${tierOf(H)[0]}" style="--c:${H.color}">${tlab ? `<em class="legtag">${tlab}</em>` : ''}<h3>${esc(H.name)}</h3><small>${esc(H.title)} · ${esc(H.lineage)}</small></div>
      <div class="hpview" id="hpView" style="--c:${H.color}"><canvas></canvas><span class="hpbusy hidden" id="hpBusy">Building the look…</span><small class="hphelp">Drag to turn · tap to run</small></div>
      <div class="hpclip hidden" id="hpClip" style="--c:${H.color}"><video id="hpVideo" muted autoplay loop playsinline preload="none"></video></div>
      <div class="hptabs"><button class="on" data-hv="3d">3D look</button><button data-hv="clip">In battle</button></div>
      ${looks.length > 1 ? `<div class="hplooks" id="hpLooks">${looks.map(([k, L]) => `<button data-look="${k}" style="--c:${L.color}"><i></i>${esc(L.name)}</button>`).join('')}</div><div class="hplookinfo" id="hpLookInfo"></div>` : ''}
      <p class="hpdesc">${esc(H.desc)}</p>
      <div class="hpstats">${bar('Health', H.hp, maxHp, H.hp)}${bar('Speed', H.speed, maxSp, H.speed.toFixed(1))}</div>
      <div class="hprows">
        <div><em>Starts with</em><i>${W.map((w) => `<span style="color:${w.color}">${w.icon}</span> ${esc(w.name)}`).join(' · ')}</i></div>
        <div><em>Ultimate</em><i>${esc(H.ultLabel || '')}</i></div>
        ${H.trait ? `<div><em>✦ ${esc(H.trait.name)}</em><i>${esc(H.trait.text)}</i></div>` : ''}
      </div>
      ${have ? '<p class="hpok">✓ Yours: pick them on any world card</p>'
        : `<div class="hpunlock"><small>🔒 TO UNLOCK</small><span>${progText}${H.price ? ` · or ♦${H.price}` : ''}</span><em><b style="width:${Math.round(prog * 100)}%"></b></em></div>`}
      <div class="btns stack">${tryBtn}${buyBtn}</div>
      ${have ? '' : '<p class="muted small hpnote">A trial is one free run a day with each hero, on any open stage of any world. It counts for crystals only: no stars, rubies or board time.</p>'}`;
    const v = $('hpVideo');
    v.onerror = () => $('hpClip').classList.add('noclip');
    // the hero in 3D, in the look picked; the clip only loads when its tab is opened
    const hv = new HeroView($('hpView'), parseInt(H.color.slice(1), 16));
    const busy = (on) => $('hpBusy') && $('hpBusy').classList.toggle('hidden', !on);
    const pick = (k) => {
      const c = k ? COSTUMES[k] : null;
      hv.show(id, c, busy);
      $('heroPBody').querySelectorAll('[data-look]').forEach((b) => b.classList.toggle('on', b.dataset.look === k));
      const info = $('hpLookInfo');
      if (!info) return;
      if (!c) { info.innerHTML = `<span>The look ${esc(H.name)} first comes in</span>`; return; }
      const own = S.costumes.includes(k), worn = S.costume[id] === k, g = c.goal ? GOALS.find((x) => x.id === c.goal) : null;
      const act = own ? (have ? `<button class="btn small ${worn ? 'primary' : 'ghost'}" id="hpWear">${worn ? 'Wearing ✓' : 'Wear'}</button>` : '<em>Yours</em>')
        : g ? `<em>Won by the goal “${esc(g.name)}”</em>`
        : `<button class="btn small ${S.rubies >= c.price ? 'primary' : 'ghost'}" id="hpCosBuy" ${S.rubies >= c.price ? '' : 'disabled'}>♦ ${c.price}</button>`;
      info.innerHTML = `<span><b style="color:${c.color}">${esc(c.name)}</b> · ${esc(c.power)}</span>${act}`;
      if ($('hpWear')) $('hpWear').onclick = () => {
        if (S.costume[id] === k) delete S.costume[id];
        else S.costume[id] = k;
        app.saveNow();
        app.sfx.play('click');
        pick(k);
        if (then) then();
      };
      if ($('hpCosBuy')) $('hpCosBuy').onclick = () => {
        const r = Store.buyWithRubies(app, 'costume', k);
        if (!r.ok) return this.toast(r.why, 3);
        app.sfx.play('rare');
        this.rubyCount();
        this.toast(`<b>${esc(c.name)}</b> is yours ✓`, 3);
        pick(k);
        if (then) then();
      };
    };
    $('heroPBody').querySelectorAll('[data-look]').forEach((b) => (b.onclick = () => pick(b.dataset.look)));
    $('heroPBody').querySelectorAll('[data-hv]').forEach((b) => (b.onclick = () => {
      const clip = b.dataset.hv === 'clip';
      $('heroPBody').querySelectorAll('[data-hv]').forEach((x) => x.classList.toggle('on', x === b));
      $('hpView').classList.toggle('hidden', clip);
      $('hpClip').classList.toggle('hidden', !clip);
      if (clip && !v.getAttribute('src')) { v.poster = `media/heroes/${id}.jpg?v=${CLIP_V}`; v.src = `media/heroes/${id}.mp4?v=${CLIP_V}`; v.play().catch(() => {}); }
    }));
    pick(cos && COSTUMES[cos] && COSTUMES[cos].hero === id ? cos : S.costume[id] && S.costumes.includes(S.costume[id]) ? S.costume[id] : '');
    const close = () => {
      // (the clip and the 3D view let go of their memory)
      hv.dispose();
      v.pause();
      v.removeAttribute('src');
      v.load();
      this.hide('heroP');
    };
    $('hpClose').onclick = close;
    if ($('hpTry')) $('hpTry').onclick = () => {
      this.keepNick && this.keepNick();
      close();
      this.hide('owSheet');
      if (!app.launchTrial(id)) this.toast('That trial cannot start just now', 2.5);
    };
    if ($('hpBuy')) $('hpBuy').onclick = () => {
      const r = Store.buyWithRubies(app, 'hero', id);
      if (!r.ok) return this.toast(r.why, 3);
      app.selectHero(id);
      app.sfx.play('rare');
      this.rubyCount();
      this.toast(`<b>${esc(H.name)}</b> joins you ✓`, 3);
      close();
      if (then) then();
    };
    this.show('heroP');
  }

  // the Store: heroes and costumes for rubies, and how rubies are earned (only by playing)
  // focus: costumes to show first, under New costumes (a What's new line's Show me)
  openStore(focus = null) {
    this.storeFocus = focus && focus.length ? focus : null;
    this.renderStore();
    this.show('store');
    $('storeBody').scrollTop = 0;
  }
  renderStore(msg = null) {
    const app = this.app, S = app.save;
    const heroes = Object.values(HEROES).filter((h) => h.price).map((h) => {
      const have = S.heroes.includes(h.id), can = S.rubies >= h.price;
      return `<div class="srow ${tierOf(h)[0]}" style="--c:${h.color}"><i class="sdot"></i><div><b>${h.name}${tierOf(h)[1] ? ` <em class="legtag">${tierOf(h)[1]}</em>` : ''}</b><small>${h.title} · ${h.lineage}${h.trait ? ' · ✦ ' + h.trait.name + ': ' + h.trait.text.toLowerCase() : ''}${have ? '' : h.unlock ? ' · or ' + h.unlock.text.toLowerCase() : ''}</small></div>
        <button class="btn ghost small sview" data-view="${h.id}" aria-label="See ${esc(h.name)} in 3D">View</button><button class="btn ${!have && can ? 'primary' : 'ghost'}" data-buy="hero:${h.id}" ${have ? 'disabled' : ''}>${have ? 'Yours ✓' : '♦ ' + h.price}</button></div>`;
    }).join('');
    const focus = new Set(this.storeFocus || []);
    const cosRow = ([id, c]) => {
      const have = S.costumes.includes(id), can = c.price && S.rubies >= c.price, worn = S.costume[c.hero] === id;
      const heroHave = S.heroes.includes(c.hero);
      const btn = have ? `<button class="btn ${worn ? 'primary' : 'ghost'}" data-wear="${id}" ${heroHave ? '' : 'disabled'}>${worn ? 'Wearing ✓' : 'Wear'}</button>`
        : c.goal ? `<button class="btn ghost" disabled>Goal</button>`
          : `<button class="btn ${can ? 'primary' : 'ghost'}" data-buy="costume:${id}">♦ ${c.price}</button>`;
      const how = !have && c.goal ? ' · won by the goal "' + (GOALS.find((g) => g.id === c.goal) || {}).name + '"' : '';
      return `<div class="srow costume" style="--c:${c.color}"><i class="sdot"></i><div><b>${c.name}</b><small>${HEROES[c.hero].name} · ${c.power}${how}</small></div><button class="btn ghost small sview" data-view="${c.hero}:${id}" aria-label="See ${esc(c.name)} in 3D">View</button>${btn}</div>`;
    };
    const cosShown = Object.entries(COSTUMES).filter(([id, c]) => eventShown(c, S.costumes.includes(id)));
    const newCos = cosShown.filter(([id]) => focus.has(id)).map(cosRow).join('');
    const costumes = cosShown.filter(([id]) => !focus.has(id)).map(cosRow).join('');
    // the looks the Arena's ranks unlock, for every hero (data.js RANK_LOOKS)
    const looks = Object.entries(RANK_LOOKS).map(([id, L]) => {
      const open = rankLookOpen(S, id), worn = S.rankLook === id, need = L.marks ? 'Watch' : ARENA_RANKS[L.rank].name;
      const btn = open ? `<button class="btn ${worn ? 'primary' : 'ghost'}" data-look="${id}">${worn ? 'Wearing ✓' : 'Wear'}</button>` : `<button class="btn ghost" disabled>🔒 ${need}</button>`;
      return `<div class="srow costume" style="--c:${L.color}"><i class="sdot"></i><div><b>${L.name}</b><small>Every hero · ${L.text}${open ? '' : L.marks ? ' · link your games and earn the Watch’s three marks in Sealwatch' : ' · reach ' + need + ' rank in the Arena'}</small></div>${btn}</div>`;
    }).join('');
    const ways = RUBY_WAYS.map(([v, how]) => `<li><b class="t-ruby">${v}</b><span>${how}</span></li>`).join('');
    $('storeBody').innerHTML = `
      <p class="muted">You have <b class="t-ruby">♦ ${fmtNum(S.rubies)}</b> rubies${S.blue ? ` and <b class="t-blue">♦ ${S.blue}</b> blue ${S.blue === 1 ? 'ruby' : 'rubies'} (for the Ark's astral upgrades)` : ''}. Rubies are earned only by playing, never bought: every battle brings some.</p>
      ${msg ? `<p class="small ${msg.ok ? '' : 'bad'}">${msg.text}</p>` : ''}
      ${newCos ? `<div class="asec snew"><h4>New costumes</h4><p class="muted small">Tap View to see each one in 3D.</p>${newCos}</div>` : ''}
      <div class="asec"><h4>Heroes</h4>${heroes || '<p class="muted small">More heroes are coming.</p>'}</div>
      <div class="asec"><h4>Costumes</h4>${costumes}</div>
      <div class="asec"><h4>Looks for every hero</h4>${looks}</div>
      <div class="asec"><h4>How to earn rubies</h4><ul class="rubyways">${ways}</ul><p class="muted small">About 30 rubies for an hour of play: a legendary hero in a week or so of evenings. Nothing in Domeworlds is sold for money.</p></div>`;
    $('storeBody').querySelectorAll('[data-buy]').forEach((b) => (b.onclick = () => {
      const [kind, id] = b.dataset.buy.split(':');
      const r = Store.buyWithRubies(app, kind, id);
      if (r.ok) app.sfx.play('rare');
      this.renderStore({ ok: r.ok, text: r.ok ? (kind === 'hero' ? HEROES[id].name + ' joins you ✓' : 'Costume unlocked ✓') : r.why });
      this.rubyCount();
    }));
    $('storeBody').querySelectorAll('[data-view]').forEach((b) => (b.onclick = () => {
      const [hero, cos] = b.dataset.view.split(':');
      this.openHeroPreview(hero, () => this.renderStore(), cos || null);
    }));
    $('storeBody').querySelectorAll('[data-look]').forEach((b) => (b.onclick = () => {
      const id = b.dataset.look;
      S.rankLook = S.rankLook === id ? '' : id;
      app.saveNow();
      app.sfx.play('click');
      this.renderStore({ ok: true, text: S.rankLook ? 'Every hero wears the ' + RANK_LOOKS[id].name + ' ✓' : 'The rank look is off' });
    }));
    $('storeBody').querySelectorAll('[data-wear]').forEach((b) => (b.onclick = () => {
      const id = b.dataset.wear, c = COSTUMES[id];
      if (S.costume[c.hero] === id) delete S.costume[c.hero];
      else S.costume[c.hero] = id;
      app.saveNow();
      app.sfx.play('click');
      this.renderStore({ ok: true, text: S.costume[c.hero] ? HEROES[c.hero].name + ' wears ' + c.name + ' ✓' : HEROES[c.hero].name + ' is back in the first look' });
    }));
  }

  // the "ultimate ready" cue: how to fire it (or that it fires itself)
  ultCue(m) {
    // on a phone it is only a small tag over the button itself
    const el = $('hUltCue'), compact = this.app.isMobile || matchMedia('(max-width: 700px)').matches;
    el.classList.toggle('compact', compact);
    if (compact) {
      el.innerHTML = `<b>${this.app.save.autoUlt ? 'Ready · auto' : 'Ready'} ${document.body.classList.contains('touch') ? '→' : '↓'}</b>`;
      return;
    }
    const how = this.app.save.autoUlt ? 'auto: fires when foes close in · or now' : 'double right-click · or Space';
    el.innerHTML = `<b>${m.heroDef.ultLabel || 'Ultimate'} ready</b><small>${how}</small>`;
  }

  // the world's grid: how much of it is lit, and the hidden places found under its fog
  gridHTML(w) {
    const app = this.app, S = app.save, G = gridStats(w.id, S);
    if (!G) return '';
    const ICONS = { rescue: '✚', lair: '⚔', sanctum: '✧', well: '☾', panic: '◉' };
    const rows = (HIDDEN[w.id] || []).filter((H) => S.found.includes(w.id + ':' + H.id)).map((H) => {
      const M = MISSIONS[H.id];
      if (M) {
        return `<button class="mrow secret ${H.id === app.selMission ? 'sel' : ''}" data-m="${H.id}"><span class="mnum">${ICONS[H.kind]}</span>
          <span class="minfo"><b>${M.name}</b><small>${M.goal}</small></span><span class="mstars">${stars(S.stars[H.id] || 0)}</span></button>`;
      }
      const done = S.solved.includes(w.id + ':' + H.id);
      const what = done ? 'Solved · ' + H.gift : (H.night ? 'Wakes only under the Moon · ' : '') + 'A ring puzzle · ' + H.reward + ' ◆ and a gift';
      return `<button class="mrow secret" data-s="${H.id}"><span class="mnum">${ICONS[H.kind]}</span>
        <span class="minfo"><b>${H.name}</b><small>${what}</small></span><span class="mstars">${done ? '✦' : '›'}</span></button>`;
    }).join('');
    const left = G.hidden - G.found;
    const more = left ? `<div class="mrow ghostrow"><span class="mnum">?</span><span class="minfo"><b>${left} more hidden</b><small>Fly low over the map to find ${left === 1 ? 'it' : 'them'}</small></span></div>` : '';
    return `<div class="gridstat"><div class="label">The grid · ${G.pct}% lit</div><div class="gbar"><i style="width:${G.pct}%"></i></div>
      <small>${G.lit.size} of ${G.regions} regions lit · ${Math.round(G.explored * 100)}% explored · ${G.found}/${G.hidden} hidden places found</small></div>
      ${rows || more ? `<div class="label">Discovered</div><div class="missions secret">${rows}${more}</div>` : ''}`;
  }

  // A sanctum's ring puzzle: turn the rings until every light points up to the gate. A tap turns
  // a ring one step, and the ring(s) outside it with it, so the order you solve them in matters.
  openSanctum(o) {
    const app = this.app, S = app.save, H = o.H;
    const n = H.rings || 3, steps = H.steps || 6, couple = H.couple || 1;
    const P = $('sanctumP');
    P.style.setProperty('--c', H.color || '#b08aff');
    const close = () => this.hide('sanctum');
    const head = `<h2>${H.name}</h2><p class="lore">${H.lore}</p>`;
    const R0 = 30, dR = 24, c = R0 + dR * (n - 1) + 30, size = c * 2;
    const solved = S.solved.includes(o.key);
    const pos = new Array(n).fill(0);
    if (!solved && !o.asleep) {
      // scramble with real moves, so it can always be solved
      for (let k = 0; k < n * 3 + 2; k++) this.sanctumTurn(pos, Math.floor(Math.random() * n), steps, couple);
      if (pos.every((p) => p % steps === 0)) this.sanctumTurn(pos, 0, steps, couple);
    }
    const ringSvg = (i) => {
      const r = R0 + dR * i;
      let dots = '';
      for (let k = 0; k < steps; k++) {
        const a = (k / steps) * Math.PI * 2;
        dots += `<circle class="dot" cx="${(c + Math.sin(a) * r).toFixed(1)}" cy="${(c - Math.cos(a) * r).toFixed(1)}" r="1.8"/>`;
      }
      return `<g class="ring" data-i="${i}" style="transform-origin:${c}px ${c}px;transform:rotate(${(pos[i] * 360) / steps}deg)">
        <circle class="track" cx="${c}" cy="${c}" r="${r}"/>${dots}<circle class="key" cx="${c}" cy="${c - r}" r="5.5"/>
        <circle class="hit" cx="${c}" cy="${c}" r="${r}" stroke-width="${dR}"/></g>`;
    };
    let seed = '';
    for (let k = 0; k < 7; k++) {
      const a = (k / 6) * Math.PI * 2, rr = k === 6 ? 0 : 9;
      seed += `<circle cx="${(c + Math.sin(a) * rr).toFixed(1)}" cy="${(c - Math.cos(a) * rr).toFixed(1)}" r="9"/>`;
    }
    const svg = `<svg class="rings ${solved ? 'solved' : ''} ${o.asleep ? 'asleep' : ''}" viewBox="0 0 ${size} ${size}">
      <line class="gate" x1="${c}" y1="${c}" x2="${c}" y2="6"/><g class="seed">${seed}</g>${Array.from({ length: n }, (_, i) => ringSvg(i)).join('')}</svg>`;
    let foot;
    if (solved) foot = `<div class="gift">✦ Solved · ${H.gift}</div>`;
    else if (o.asleep) {
      const t = o.wait ? `in about ${Math.floor(o.wait / 60)}:${String(o.wait % 60).padStart(2, '0')}` : 'when the Moon comes round again';
      foot = `<div class="gift sleep">☾ The well sleeps. It wakes when the Moon stands over it: ${t}.</div>`;
    } else foot = `<p class="moves" id="snMoves">Tap a ring to turn it. Each ring turns the one outside it too.</p>`;
    P.innerHTML = `${head}${svg}${foot}<div class="sheet-btns"><button class="btn ${solved || o.asleep ? 'primary' : 'ghost'}" id="snClose">${solved || o.asleep ? 'Close' : 'Leave it for now'}</button></div>`;
    $('snClose').onclick = close;
    if (!solved && !o.asleep) {
      let moves = 0, done = false;
      P.querySelectorAll('.ring .hit').forEach((h) => (h.onclick = () => {
        if (done) return;
        const i = +h.parentNode.dataset.i;
        const from = pos.slice();
        this.sanctumTurn(pos, i, steps, couple);
        moves++;
        // turn forward only (the cumulative angle never runs back)
        P.querySelectorAll('.ring').forEach((g) => {
          const j = +g.dataset.i;
          if (pos[j] !== from[j]) g.style.transform = `rotate(${(pos[j] * 360) / steps}deg)`;
        });
        app.sfx.play('click');
        $('snMoves').textContent = `Moves: ${moves}`;
        if (pos.every((p) => p % steps === 0)) {
          done = true;
          setTimeout(() => {
            P.querySelector('svg').classList.add('solved');
            S.solved.push(o.key);
            S.crystals += H.reward;
            app.saveNow();
            app.sfx.play('win');
            if ($('owCry')) $('owCry').textContent = fmtNum(S.crystals);
            this.rubyCount();
            $('snMoves').outerHTML = `<div class="gift">✦ The ${H.kind === 'well' ? 'well wakes' : 'sanctum opens'}. +${H.reward} ◆ · Gift: ${H.gift}</div>`;
            $('snClose').textContent = 'Take the gift';
            $('snClose').className = 'btn primary';
          }, 450);
        }
      }));
    }
    this.show('sanctum');
  }

  sanctumTurn(pos, i, steps, couple) {
    for (let j = i; j <= Math.min(pos.length - 1, i + couple); j++) pos[j]++;
  }

  // ------------------------------------------------------------ sound & music
  openSound() {
    // from the pause menu: the pause panel steps aside and comes back on Done, as it was (the map's
    // SETTINGS, or the battle's PAUSED)
    this.soundFromPause = !$('pause').classList.contains('hidden');
    this.soundFromSettings = this.soundFromPause && !!this.pauseSettings;
    if (this.soundFromPause) $('pause').classList.add('hidden');
    this.renderSound();
    this.show('soundP');
  }

  renderSound() {
    const app = this.app, S = app.save;
    const styles = Object.entries(MUSIC).filter(([, M]) => !M.hidden).map(([id, M]) => `<button class="mstyle ${S.musicStyle === id ? 'sel' : ''}" data-m="${id}"><b>${M.name}</b><small>${M.desc}</small></button>`).join('');
    $('soundBody').innerHTML = `
      <div class="asec"><h4>Music</h4><div class="mstyles">${styles}</div></div>
      <div class="asec"><h4>Volume</h4>
        <label class="vol"><span>Music</span><input type="range" min="0" max="100" value="${Math.round(S.musicVol * 100)}" id="volMusic"><em id="volMusicV">${Math.round(S.musicVol * 100)}</em></label>
        <label class="vol"><span>Effects</span><input type="range" min="0" max="100" value="${Math.round(S.sfxVol * 100)}" id="volSfx"><em id="volSfxV">${Math.round(S.sfxVol * 100)}</em></label>
        <label class="vol"><span>Voice</span><input type="range" min="0" max="100" value="${Math.round(S.voiceVol * 100)}" id="volVoice"><em id="volVoiceV">${Math.round(S.voiceVol * 100)}</em></label>
      </div>
      <div class="btns"><button class="btn" id="muteAll">${S.muted ? '🔈 Unmute all' : '🔇 Mute all'}</button></div>`;
    $('soundBody').querySelectorAll('.mstyle').forEach((b) => (b.onclick = () => {
      S.musicStyle = b.dataset.m;
      app.sfx.unlock();
      app.sfx.setStyle(S.musicStyle);
      app.saveNow();
      this.renderSound();
    }));
    const slider = (id, key) => {
      $(id).oninput = (e) => {
        S[key] = +e.target.value / 100;
        $(id + 'V').textContent = e.target.value;
        app.sfx.setVolumes(S.musicVol, S.sfxVol, S.voiceVol);
      };
      $(id).onchange = () => {
        app.saveNow();
        if (key === 'sfxVol') app.sfx.play('pickup');
        if (key === 'voiceVol') app.sfx.announce('c50', 9);
      };
    };
    slider('volMusic', 'musicVol');
    slider('volSfx', 'sfxVol');
    slider('volVoice', 'voiceVol');
    $('muteAll').onclick = () => {
      app.toggleSound();
      this.refreshSound();
      this.renderSound();
    };
  }

  // ------------------------------------------------------------ save & account
  openAccount() {
    this.renderAccount();
    this.show('acct');
  }

  // a reminder on the map: progress worth keeping, nothing keeping it yet
  saveNudge() {
    let el = $('keepNote');
    if (!el) {
      el = document.createElement('div');
      el.id = 'keepNote';
      el.className = 'keepnote';
      $('ui').appendChild(el);
    }
    const K = this.app.keep;
    const how = K.ios ? 'Add the game to your Home Screen, or copy your save code.' : K.canInstall ? 'Install the game, or copy your save code.' : 'Browsers can clear saved games: copy your save code.';
    el.innerHTML = `<b>Keep your progress safe</b><span>${how}</span><div class="btns"><button class="btn primary" id="keepGo">Keep it safe</button><button class="btn" id="keepLater">Later</button></div>`;
    el.classList.add('on');
    $('keepGo').onclick = () => {
      el.classList.remove('on');
      this.openAccount();
    };
    $('keepLater').onclick = () => el.classList.remove('on');
  }

  refreshAccount() {
    if (!$('acct').classList.contains('hidden')) this.renderAccount();
  }

  renderAccount() {
    const app = this.app, S = app.save, C = app.cloud;
    const stars = Object.values(S.stars).reduce((a, b) => a + b, 0);
    const ago = (t) => {
      const s = Math.round((Date.now() - t) / 1000);
      return s < 60 ? 'just now' : s < 3600 ? Math.round(s / 60) + ' min ago' : Math.round(s / 3600) + ' h ago';
    };
    let acct = '';
    if (C && C.kind === 'pk') acct = this.passkeyHTML(C);
    else if (!C || C.state === 'off') acct = '<p>Accounts work on <b>play.thelightworkers.co.uk</b>: sign in there and your progress follows you to every device.</p>';
    else if (C.state === 'checking') acct = '<p>Checking your account…</p>';
    else if (C.state === 'error') acct = '<p>Your account could not be reached. Your progress is safe on this device.</p>';
    else if (C.state === 'guest') {
      acct = `<p>Sign in to keep your progress on every device.</p>
        <div class="btns"><button class="btn primary" id="acctIn">Sign in</button>${C.registerUrl ? '<button class="btn" id="acctReg">Create account</button>' : ''}</div>
        <p class="muted small" id="acctLeave"></p>`;
    } else {
      acct = `<div class="pacts"><button class="btn small" id="acctSync">${C.busy ? 'Syncing…' : '⟳ Sync now'}</button></div>`;
    }
    const K = app.keep;
    const days = S.codeAt ? Math.floor((Date.now() - S.codeAt) / 864e5) : -1;
    let keep = '';
    // signed in: the save lives in the account too, so clearing this browser loses nothing
    const inAcct = C && C.state === 'signed';
    if (inAcct) keep = '';
    else if (K.standalone) keep = '<p>✓ Installed as an app: it keeps your save.</p>';
    else if (K.canInstall) keep = '<p>Install Domeworlds as an app: it opens full screen, and your save is kept.</p><div class="btns"><button class="btn primary" id="keepInstall">Install the game</button></div>';
    else if (K.ios) keep = '<p>Safari clears the save of a site you have not opened for 7 days. Tap <b>Share</b>, then <b>Add to Home Screen</b>: the app keeps it.</p>';
    else if (K.safari) keep = '<p>Safari clears the save of a site you have not opened for 7 days. Copy your save code below now and then.</p>';
    else keep = '<p>Your save lives in this browser. Clearing its data would clear the save too: keep a save code.</p>';
    // not signed in, where accounts work: the account is the safest keeper
    if (!inAcct && C && (C.kind === 'pk' || C.state === 'guest')) keep += '<p class="small"><b>Safest:</b> sign in (Account) and your progress is kept in your account, on every device.</p>';
    if (K.persisted && !K.standalone) keep += '<p class="muted small">✓ This browser has agreed to keep the save.</p>';
    const codeAge = days < 0 ? 'No save code copied yet.' : days === 0 ? 'Save code copied today ✓' : `Save code last copied ${days} day${days > 1 ? 's' : ''} ago.`;
    // the journey in numbers: the profile card's grid
    const won = (m) => (S.stars[m] || 0) > 0, L = S.life || {};
    const freed = Object.values(LIBERATED_BY).filter(won).length, worlds = Object.keys(LIBERATED_BY).length;
    const perfect = Object.values(S.stars).filter((v) => v >= 3).length;
    const today = utcDay(), alive = S.dailyLast === today || S.dailyLast === utcDay(Date.now() - 86400000), streak = alive ? S.dailyStreak || 0 : 0;
    const hrs = Math.floor((L.time || 0) / 3600), mins = Math.floor(((L.time || 0) % 3600) / 60);
    const rank = arenaRank((S.arena && S.arena.pts) || 0);
    const tile = (v, label, sub = '') => `<div class="pstat"><b>${v}${sub ? ` <em>${sub}</em>` : ''}</b><small>${label}</small></div>`;
    const grid = [
      tile('★ ' + stars, perfect ? 'Stars · ' + perfect + ' perfect' : 'Stars'),
      tile(freed, 'Worlds freed', '/ ' + worlds),
      tile(S.heroes.length, 'Heroes', '/ ' + Object.keys(HEROES).length),
      tile(S.goals.length, 'Goals', '/ ' + GOALS.filter((g) => eventShown(g, S.goals.includes(g.id))).length),
      tile(fmtNum(L.kills || 0), 'Foes defeated'),
      tile(fmtNum(L.bosses || 0), 'Bosses broken'),
      tile(hrs ? `${hrs}h ${mins}m` : `${mins}m`, 'Time played'),
      tile(streak ? streak + (streak > 1 ? ' days' : ' day') : '–', 'Daily streak'),
      tile(`<span style="color:${rank.R.col}">${rank.R.name}</span>`, 'Arena rank'),
    ].join('');
    const hero = HEROES[S.hero] || HEROES.lyra, ago2 = C && C.lastSync ? ago(C.lastSync) : '';
    const where = inAcct ? `<span class="psave" title="Saved to your account: it follows you to every device">Synced${ago2 ? ' · ' + ago2 : ''}</span>` : '<span class="psave local" title="Your save lives in this browser only: sign in to keep it safe">This device only</span>';
    // what the player was typing survives a redraw (a sync, a message, "Sending…")
    const typed = {};
    for (const id of ['pkNameIn', 'mailIn', 'mailCode']) if ($(id)) typed[id] = $(id).value;
    const keepSec = keep ? `<div class="asec"><h4>Keep this save safe</h4>${keep}</div>` : '';
    const acctSec = `<div class="asec"><h4>Account</h4>${acct}</div>`;
    $('acctBody').innerHTML = `
      <div class="pcard" style="--c:${hero.color}">
        <div class="pava" id="pAva"></div>
        <div class="pwho"><b id="pWho"></b>${where}</div>
        <a class="pdash" href="https://thelightworkers.co.uk/dashboard/" target="_blank" rel="noopener" title="Your saves, Daily results, weekly place and fastest clears, on thelightworkers.co.uk">Dashboard ↗</a>
      </div>
      <div class="pcur">
        <span class="t-blue2"><b>◆ ${fmtNum(S.crystals)}</b><small>Crystals</small></span>
        <span class="t-ruby"><b>♦ ${fmtNum(S.rubies || 0)}</b><small>Rubies</small></span>
        <span class="t-blue"><b>♦ ${fmtNum(S.blue || 0)}</b><small>Blue rubies</small></span>
      </div>
      <div class="pstats">${grid}</div>
      ${inAcct || (C && C.kind === 'pk') ? acctSec + keepSec : keepSec + acctSec}
      <details class="asec pfold"><summary>Move to another device</summary>
        <p class="small">Copy this code, then paste it on the other device under “Load a save code”.</p>
        <textarea id="codeOut" readonly rows="3"></textarea>
        <div class="btns"><button class="btn small" id="codeCopy">Copy code</button></div>
        <p class="muted small">${codeAge}</p></details>
      <details class="asec pfold"><summary>Load a save code</summary>
        <textarea id="codeIn" rows="3" placeholder="Paste a DW1… code here"></textarea>
        <div class="btns" id="codeBtns"><button class="btn small" id="codeLoad">Load</button></div>
        <p class="small" id="codeMsg"></p></details>`;
    // (the name comes from the account or the player: never as HTML)
    const who = (inAcct && C.name) || S.nick || 'Lightworker';
    $('pWho').textContent = who;
    $('pAva').textContent = (Array.from(who.trim())[0] || '?').toUpperCase();
    // the profile photo from the website (an approved one, by the account's public handle): shown once it
    // has loaded, else the initial stays
    const pic = inAcct && C.handle && Tel.API ? `${Tel.API}/pic?p=${encodeURIComponent(C.handle)}` : '';
    if (pic) {
      const put = () => {
        const av = $('pAva');
        if (!av) return;
        const im = document.createElement('img');
        im.alt = '';
        im.src = pic;
        av.textContent = '';
        av.appendChild(im);
        av.classList.add('photo');
      };
      if (this.picSeen === pic) put();
      else {
        const im = new Image();
        im.onload = () => {
          this.picSeen = pic;
          put();
        };
        im.src = pic;
      }
    }
    for (const id in typed) if ($(id)) $(id).value = typed[id];
    if ($('keepInstall')) {
      $('keepInstall').onclick = async () => {
        await K.install();
        this.renderAccount();
      };
    }
    if ($('acctName')) $('acctName').textContent = C.name; // the name comes from the site: never as HTML
    $('codeOut').value = Save.exportCode(S);
    $('codeCopy').onclick = async () => {
      const t = $('codeOut');
      t.focus();
      t.select();
      let ok = false;
      try {
        await navigator.clipboard.writeText(t.value);
        ok = true;
      } catch (e) {
        try {
          ok = document.execCommand('copy');
        } catch (e2) { /* no clipboard in this frame */ }
      }
      $('codeCopy').textContent = ok ? 'Copied ✓' : 'Selected · press Ctrl+C';
      if (ok) {
        S.codeAt = Date.now();
        Save.save();
      }
    };
    $('codeLoad').onclick = () => {
      const r = Save.parseCode($('codeIn').value);
      const msg = $('codeMsg');
      if (!r.ok) {
        msg.textContent = r.error;
        msg.className = 'small bad';
        return;
      }
      const theirs = Object.values(r.save.stars).reduce((a, b) => a + b, 0);
      msg.textContent = `This code has ★ ${theirs} stars and ◆ ${r.save.crystals} crystals. It will be merged with this device (nothing is lost, and your current save is backed up).`;
      msg.className = 'small';
      $('codeBtns').innerHTML = '<button class="btn primary" id="codeYes">Merge it</button><button class="btn" id="codeNo">Cancel</button>';
      $('codeNo').onclick = () => this.renderAccount();
      $('codeYes').onclick = () => {
        Save.backup();
        Save.adopt(Save.merge(app.save, r.save));
        app.onSaveReplaced();
        this.renderAccount();
        $('codeMsg').textContent = 'Save code loaded ✓';
      };
    };
    const leave = (reg) => {
      $('acctLeave').textContent = 'You will leave the game for the sign-in page. Your progress is saved and will be merged after you sign in.';
      $(reg ? 'acctReg' : 'acctIn').textContent = 'Continue →';
      $(reg ? 'acctReg' : 'acctIn').onclick = () => C.signIn(reg);
    };
    if ($('acctIn')) $('acctIn').onclick = () => leave(false);
    if ($('acctReg')) $('acctReg').onclick = () => leave(true);
    if ($('acctSync')) $('acctSync').onclick = () => C.sync().then(() => this.renderAccount());
    if (C && C.kind === 'pk') this.passkeyWire(C);
  }

  // sign-in codes by email: the address (or, once a code was sent, the code) and its button. The same
  // form signs in when signed out and adds the email to the account when signed in.
  mailHTML(C) {
    const wait = C.mailSending ? ' disabled' : '';
    if (C.mailTo) {
      return `<div class="pkmail"><p class="small">We sent a 6-digit code to <b id="mailTo"></b>. It works for 10 minutes (check spam too).</p>
        <label class="pkname"><small>Code</small><input id="mailCode" inputmode="numeric" autocomplete="one-time-code" maxlength="6" spellcheck="false" placeholder="123456"></label>
        <div class="btns"><button class="btn primary" id="mailGo"${wait}>${C.mailSending ? 'Checking…' : C.mailLink ? 'Add email' : 'Sign in'}</button><button class="btn ghost" id="mailBack">Use another email</button></div></div>`;
    }
    return `<div class="pkmail"><label class="pkname"><small>Your email</small><input id="mailIn" type="email" inputmode="email" autocomplete="email" spellcheck="false" maxlength="120" placeholder="you@example.com"></label>
      <div class="btns"><button class="btn primary" id="mailSend"${wait}>${C.mailSending ? 'Sending…' : 'Send me a code'}</button>${C.pk || C.state === 'signed' ? '<button class="btn ghost" id="mailX">Cancel</button>' : ''}</div>
      <p class="muted small">We keep only a scrambled fingerprint of your address, never the address itself, and send nothing but sign-in codes.</p></div>`;
  }

  // the account section: passkeys (no password), or a code sent to your email
  passkeyHTML(C) {
    const S = this.app.save;
    const msg = `<p class="small pkmsg">${esc(C.msg || '')}</p>`;
    if (C.choice) {
      const st = (s) => Object.values(s.stars).reduce((a, b) => a + b, 0);
      return `<p>This device and your account both have progress (here ★ ${st(S)}, in your account ★ ${st(C.choice)}).</p>
        <p><b>Combine</b> keeps everything from both. <b>Use the account's</b> plays your account's progress here instead.</p>
        <div class="btns"><button class="btn primary" id="pkCombine">Combine</button><button class="btn" id="pkTheirs">Use the account's</button></div>`;
    }
    if (C.state === 'checking') return '<p>Checking your account…</p>';
    if (C.state === 'signed') {
      const ago = C.lastSync ? Math.round((Date.now() - C.lastSync) / 60000) : -1;
      const addPk = C.pk && !C.here;
      // the email for sign-in codes: on, or a form to add one
      const mail = C.mailOpen || C.mailTo ? this.mailHTML(C)
        : C.mail ? '<p class="muted small">✓ You can also sign in with a code sent to your email. <button class="linkbtn" id="mailOpen">Use another email</button></p>'
        : '<p class="muted small">Add your email and you can sign in with a code on any device, even without your passkey. <button class="linkbtn" id="mailOpen">Add email</button></p>';
      return `<p class="muted small">Your progress follows you to every device you sign in on${ago < 0 ? ' · saving…' : ''}.</p>
        <div class="pacts"><button class="btn small" id="pkSync">⟳ Sync now</button>${addPk ? '<button class="btn small" id="pkAdd">+ Passkey</button>' : ''}<button class="btn small ghost" id="pkOut">Sign out</button></div>
        ${addPk ? '<p class="muted small">A passkey lets this device sign in on its own, with Face ID, Touch ID or its PIN.</p>' : ''}
        ${mail}${msg}<div class="pdanger"><button class="linkbtn" id="pkDel">Delete my account</button></div>`;
    }
    const nameRow = `<label class="pkname"><small>Your name (on the boards)</small><input id="pkNameIn" maxlength="16" autocomplete="nickname" spellcheck="false" placeholder="Lightworker" value="${esc(S.nick || '')}"></label>`;
    const err = C.state === 'error' ? '<p class="small">Your account could not be reached. Your progress is safe on this device.</p>' : '';
    // no passkeys in this browser: email codes are the way in
    if (!C.pk) {
      return `<p>Keep your progress safe and play it on every device. We email you a code to sign in: no password.</p>
        ${C.mailTo ? '' : nameRow}${this.mailHTML(C)}${err}${msg}`;
    }
    if (C.mailOpen || C.mailTo) {
      return `<p>Sign in with a code sent to your email. New here? The code makes your account.</p>
        ${C.mailTo ? '' : nameRow}${this.mailHTML(C)}${err}${msg}`;
    }
    return `<p>Keep your progress safe and play it on every device. You sign in with Face ID, Touch ID or your device's PIN: no password.</p>
      ${nameRow}
      <div class="btns"><button class="btn primary" id="pkNew">Create my account</button><button class="btn" id="pkIn">I have an account</button></div>
      ${err}
      <p class="muted small">On a computer without your passkey? Choose "I have an account", then your phone (it shows a QR code to scan). Or <button class="linkbtn" id="mailOpen">sign in with email</button>.</p>${msg}`;
  }

  passkeyWire(C) {
    // the passkey sheet has to open straight from the tap: plain clicks, challenges fetched now
    if (C.state !== 'signed' && !C.choice && C.stale()) C.prepare();
    if (C.state === 'signed' && !C.here && !C.opts.add) C.prepare();
    if ($('pkName')) $('pkName').textContent = C.name;
    const nameIn = $('pkNameIn');
    if (nameIn) nameIn.onkeydown = nameIn.onkeyup = (e) => e.stopPropagation();
    if ($('pkNew')) $('pkNew').onclick = () => {
      const nm = Save.cleanNick(nameIn ? nameIn.value : '');
      if (nm) this.app.save.nick = nm;
      C.create(nm);
    };
    if ($('pkIn')) $('pkIn').onclick = () => C.signIn();
    if ($('pkAdd')) $('pkAdd').onclick = () => C.addPasskey();
    // email codes
    if ($('mailOpen')) $('mailOpen').onclick = () => {
      C.mailOpen = true;
      C.msg = '';
      this.renderAccount();
      $('mailIn')?.focus();
    };
    if ($('mailX')) $('mailX').onclick = () => {
      C.mailReset();
      C.msg = '';
      this.renderAccount();
    };
    if ($('mailBack')) $('mailBack').onclick = () => {
      C.mailTo = '';
      C.mailOpen = true;
      C.msg = '';
      this.renderAccount();
    };
    if ($('mailTo')) $('mailTo').textContent = C.mailTo; // typed by the player: never as HTML
    const mailIn = $('mailIn');
    if (mailIn) {
      const send = () => {
        if (C.mailSending) return;
        const email = mailIn.value.trim();
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
          C.msg = 'That email address does not look right.';
          return this.renderAccount();
        }
        const nm = Save.cleanNick(nameIn ? nameIn.value : '');
        if (nm) this.app.save.nick = nm;
        C.mailCode(email, nm || this.app.save.nick || '').then(() => $('mailCode')?.focus());
      };
      typeOnly(mailIn, send);
      $('mailSend').onclick = send;
    }
    const codeIn = $('mailCode');
    if (codeIn) {
      const go = () => {
        const code = codeIn.value.replace(/\D/g, '');
        if (C.mailSending) return;
        if (code.length !== 6) {
          C.msg = 'The code has 6 digits.';
          return this.renderAccount();
        }
        C.mailIn(code);
      };
      typeOnly(codeIn, go);
      // a code pasted or filled in by the phone goes straight in
      codeIn.oninput = () => {
        if (codeIn.value.replace(/\D/g, '').length === 6) go();
      };
      $('mailGo').onclick = go;
    }
    if ($('pkSync')) {
      // a sync that changes nothing looks the same, so it says what it did
      $('pkSync').onclick = () => {
        const btn = $('pkSync');
        btn.textContent = 'Syncing…';
        btn.disabled = true;
        C.sync().then((ok) => {
          const t = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
          C.msg = ok ? `Synced ✓ ${t}: this device and your account match.` : 'Your account could not be reached. Your progress is safe on this device; try again in a moment.';
          this.renderAccount();
        });
      };
    }
    if ($('pkOut')) $('pkOut').onclick = () => C.signOut();
    if ($('pkCombine')) $('pkCombine').onclick = () => C.resolve(true);
    if ($('pkTheirs')) $('pkTheirs').onclick = () => C.resolve(false);
    if ($('pkDel')) {
      $('pkDel').onclick = () => {
        const b = $('pkDel');
        if (b.dataset.sure) return C.deleteAccount();
        b.dataset.sure = '1';
        b.textContent = 'Tap again to delete your account for good';
        b.classList.add('danger');
      };
    }
  }

  // ------------------------------------------------------------ the Galactic Council
  // A chamber in Saturn's rings: friendly powers on the left benches, hostile on the right,
  // undecided in the centre. Earth's seats change sides when it is freed, and the stars you
  // earn sway undecided seats toward the Alliance.
  openCouncil() {
    const S = this.app.save;
    const stars = Object.values(S.stars).reduce((a, b) => a + b, 0);
    const freed = (S.stars[LIBERATED_BY.earth] || 0) > 0;
    // (a power whose world you set free joins the Alliance: the Remnant, once Maldek is at rest)
    const joined = (id) => FACTIONS[id].joins && (S.stars[LIBERATED_BY[FACTIONS[id].joins]] || 0) > 0;
    const side = (id) => (joined(id) ? 'left' : { ally: 'left', enemy: 'right' }[FACTIONS[id].stance] || 'centre');
    const groups = { left: [], centre: [], right: [] };
    for (const id in COUNCIL.seats) groups[side(id)].push({ id, n: COUNCIL.seats[id], color: FACTIONS[id].color, name: FACTIONS[id].name, note: FACTIONS[id].note });
    const earth = { id: 'earth', n: COUNCIL.earthSeats, color: '#4fa8ff', name: freed ? 'Earth (free)' : 'Earth (held by the Draco)', note: freed ? 'Your home world speaks for itself again.' : 'While the Draco hold Earth, its seats vote with them.' };
    groups[freed ? 'left' : 'right'][freed ? 'unshift' : 'push'](earth);
    const centreTotal = groups.centre.reduce((a, g) => a + g.n, 0);
    const sway = Math.min(centreTotal, Math.floor(stars / COUNCIL.starsPerSway));
    // seats in chamber order: left benches, centre, right benches
    const order = [...groups.left, ...groups.centre, ...groups.right];
    const seats = [];
    for (const g of order) for (let i = 0; i < g.n; i++) seats.push(g);
    // hemicycle layout: rows of seats on arcs, filled from the left end round to the right
    const N = seats.length, ROWS = 6, r0 = 0.42;
    const radii = Array.from({ length: ROWS }, (_, i) => r0 + ((1 - r0) * i) / (ROWS - 1));
    const sum = radii.reduce((a, b) => a + b, 0);
    let per = radii.map((r) => Math.round((N * r) / sum));
    per[ROWS - 1] += N - per.reduce((a, b) => a + b, 0);
    const pos = [];
    radii.forEach((r, i) => {
      for (let j = 0; j < per[i]; j++) {
        const th = Math.PI * (1 - (per[i] > 1 ? j / (per[i] - 1) : 0.5));
        pos.push({ x: Math.cos(th) * r, y: Math.sin(th) * r, th });
      }
    });
    pos.sort((a, b) => b.th - a.th || a.y - b.y);
    const W = 320, H = 170, cx = W / 2, cy = H - 8, R = 150;
    let leanLeft = sway; // centre seats nearest the left benches lean to the Alliance first
    let dots = '';
    pos.forEach((p, i) => {
      const g = seats[i];
      const isCentre = groups.centre.includes(g);
      const lean = isCentre && leanLeft > 0;
      if (lean) leanLeft--;
      dots += `<circle cx="${(cx + p.x * R).toFixed(1)}" cy="${(cy - p.y * R).toFixed(1)}" r="5.2" fill="${g.color}"${lean ? ` stroke="${COUNCIL.left.color}" stroke-width="2"` : ''}><title>${g.name}</title></circle>`;
    });
    const total = (k) => groups[k].reduce((a, g) => a + g.n, 0);
    const L = total('left') + sway, C = total('centre') - sway, Rt = total('right');
    const col = (k, title) => `<div class="cbench ${k}"><h4 style="color:${COUNCIL[k].color}">${title}</h4>${groups[k]
      .map((g) => `<div class="cchip" title=""><i class="rpip" style="--c:${g.color}"></i><b>${g.name}</b><span>${g.n}</span><small>${g.note}</small></div>`)
      .join('')}</div>`;
    $('councilBody').innerHTML = `
      <p class="muted small">Every power keeps a seat in the rings of Saturn, the one place where rivals meet in peace.</p>
      <svg class="chamber" viewBox="0 0 ${W} ${H}" role="img" aria-label="Seats of the Galactic Council">${dots}
        <text x="${cx}" y="${cy - 14}" text-anchor="middle" class="ctxt">SATURN</text></svg>
      <div class="cbar"><i style="flex:${L};background:${COUNCIL.left.color}"></i><i style="flex:${C};background:#5a6480"></i><i style="flex:${Rt};background:${COUNCIL.right.color}"></i></div>
      <div class="ccount"><span style="color:${COUNCIL.left.color}">Alliance ${L}</span><span>Undecided ${C}</span><span style="color:${COUNCIL.right.color}">Coalition ${Rt}</span></div>
      <p class="small">${freed ? 'Earth is free and sits with the Alliance.' : 'Free Earth to bring its seats over to the Alliance.'} Every ${COUNCIL.starsPerSway} ★ you earn sways one undecided seat your way (${sway} so far).</p>
      <div class="cbenches">${col('left', 'Left benches · ' + COUNCIL.left.name)}${col('centre', 'Centre · ' + COUNCIL.centre.name)}${col('right', 'Right benches · ' + COUNCIL.right.name)}</div>`;
    this.show('council');
  }

  // who holds this world (and whether you have freed it)
  // a real fact about the world, under who holds it
  factHTML(w) {
    // the real fact, then what the world is in this story (never mixed: one is science, one is lore)
    return (w.fact ? `<div class="fact"><small>REAL FACT</small><span>${w.fact}</span></div>` : '')
      + (w.dome ? `<div class="fact dome"><small>✦ IN THE DOME</small><span>${w.dome}</span></div>` : '') + this.skyHTML(w);
  }

  // the world's own sky: how many suns and moons, in a line
  skyHTML(w) {
    const SK = SKIES[w.id];
    if (!SK || !SK.note || w.under || w.onEarth) return '';
    const icons = '☀'.repeat(SK.suns.length) + (SK.suns.length && SK.moons.length ? ' ' : '') + '☾'.repeat(SK.moons.length);
    return `<div class="fact sky"><small>THE SKY <i>${icons}</i></small><span>${SK.note}</span></div>`;
  }

  rulerHTML(w) {
    const F = FACTIONS[w.ruler];
    if (!F) return '';
    const by = LIBERATED_BY[w.id];
    const freed = by && (this.app.save.stars[by] || 0) > 0;
    const stance = { enemy: 'Hostile', ally: 'Friendly', neutral: 'Neutral', unknown: 'Unknown' }[F.stance];
    // (a world's own dead are not driven out: they are laid to rest)
    const R = freed && F.rest;
    return `<div class="ruler ${freed ? 'freed' : F.stance}" style="--c:${F.color}">
      <i class="rpip"></i>
      <div><small>${R ? R.label : freed ? 'FREED FROM' : 'HELD BY'}</small><b>${F.name}</b><em>${R ? R.em : freed ? 'Liberated' : stance}</em>
      <p>${R ? R.note : freed ? 'You drove them out. They will want it back.' : F.note}</p></div></div>`;
  }

  // one of the worlds inside another dome
  openOuterWorld(O, T, { away, known, locked, charted, label, onInside, onTravel }) {
    const sheet = $('owSheet');
    this.foldNext = true;
    $('owHint').classList.add('hidden');
    sheet.innerHTML = `
      <div class="sheet-head"><div><h3></h3><p></p></div><button class="icon-btn x" id="owClose">✕</button></div>
      <div class="seal next ${away ? '' : 'scan'}">
        <div class="sealicon">${away ? '◉' : '⌖'}</div>
        <b>A WORLD OF ${T.dome.toUpperCase()}</b>
        <div class="req"><span>${away ? 'You are in this dome' : 'Seen from afar'}</span><small>${away ? 'Go inside to explore it. Its battles come in a later chapter.' : 'From here you can only scan it. Travel there to land and learn its secrets.'}</small></div>
        ${this.outerRulerHTML(T, known)}
        <div class="teaser"><small>ITS PLACES</small><span>${known ? T.regions.join(' · ') : 'Unknown'}</span></div>
      </div>
      <div class="sheet-btns stack">${away ? '<button class="btn primary big" id="owInside">⤵ Go inside</button>' : `<button class="btn big" id="owInside">⌖ Scan it from afar</button>${this.travelHTML(locked, charted, label)}`}</div>`;
    sheet.querySelector('h3').textContent = O.name;
    sheet.querySelector('.sheet-head p').textContent = O.teaser;
    $('owInside').onclick = () => onInside();
    const tb = $('owTravel');
    if (tb) {
      tb.onclick = () => {
        this.hide('owSheet');
        this.hideWorldTitle();
        onTravel();
      };
    }
    $('owClose').onclick = () => {
      this.hide('owSheet');
      this.hideWorldTitle();
      $('owHint').classList.remove('hidden');
    };
    this.show('owSheet');
  }

  // another dome of the universe: a teaser of a future chapter, reachable through Sol (or the rift)
  openDome(info, { away, viaRift, T, known, locked, charted, onTravel, onHome, signals = 0 }) {
    const sheet = $('owSheet');
    this.foldNext = true;
    $('owHint').classList.add('hidden');
    $('owCry').textContent = fmtNum(this.app.save.crystals);
    this.rubyCount();
    const label = away ? '⟲ Return home' : viaRift ? '⟿ Through the rift' : '◐ Through Sol';
    sheet.innerHTML = `
      <div class="sheet-head"><div><h3>${info.name}</h3></div><button class="icon-btn x" id="owClose">✕</button></div>
      <div class="seal next">
        <div class="sealicon">◐</div>
        <b>${away ? 'YOU CROSSED THE VOID' : 'ANOTHER DOME'}</b>
        <div class="req"><span>A future chapter</span><small>${info.sub}</small></div>
        ${this.outerRulerHTML(T, known)}
        <div class="teaser"><small>WHAT AWAITS</small><span>${info.teaser}</span></div>
        <div class="teaser sigline"><small>SIGNALS FOUND</small><span>${signals} / 5 · one is hidden on each of its worlds</span></div>
        <div class="teaser"><small>ITS FIVE WORLDS</small><span>${away ? 'Each glowing isle in this dome is a world of its own. Tap one, or zoom in on it, to go inside.' : 'Each glowing isle is a world of its own. From here you can only scan them: zoom in on one to look. To land, travel there.'}</span></div>
        <div class="teaser"><small>HOW TO GET THERE</small><span>${viaRift ? 'Nibiru’s rift gate opens straight into this dome: the same road the invaders use.' : 'Dive through the Inner Earth vortex to Sol, the black sun under your dome. Sol is a stargate to every other dome.'}</span></div>
      </div>
      <div class="sheet-btns stack">${away ? `<button class="btn primary big" id="owTravel">${label}</button>` : this.travelHTML(locked, charted, label)}</div>`;
    const tb = $('owTravel');
    if (tb) {
      tb.onclick = () => {
        this.hide('owSheet');
        this.hideWorldTitle();
        (away ? onHome : onTravel)();
      };
    }
    $('owClose').onclick = () => {
      this.hide('owSheet');
      this.hideWorldTitle();
      $('owHint').classList.remove('hidden');
      this.app.overworld?.select(null);
    };
    this.show('owSheet');
  }

  // who holds a world of another dome: unknown until you have landed in that dome
  outerRulerHTML(T, known) {
    if (!known) {
      return `<div class="ruler unknown" style="--c:#8ff0e0"><i class="rpip"></i>
        <div><small>HELD BY</small><b>Unknown</b><em>No signal</em><p>Land in this dome to learn who rules it.</p></div></div>`;
    }
    const F = T.ruler, stance = { enemy: 'Hostile', ally: 'Friendly', neutral: 'Neutral' }[F.stance];
    return `<div class="ruler ${F.stance}" style="--c:${F.color}"><i class="rpip"></i>
      <div><small>HELD BY</small><b>${F.name}</b><em>${stance}</em><p>${F.note}</p></div></div>`;
  }

  // inside Sol
  openHeart(J) {
    const sheet = $('owSheet');
    $('owHint').classList.add('hidden');
    sheet.innerHTML = `
      <div class="sheet-head"><div><h3>The Heart of Sol</h3><p>Inside the black sun</p></div><button class="icon-btn x" id="owClose">✕</button></div>
      <div class="seal next heartseal">
        <div class="sealicon">✺</div>
        <b>THE LIFE FORCE</b>
        <div class="req"><span>How it flows</span><small>It rises through the centre, pours out over the top, falls round the outside and is drawn back in, again and again, round a heart that beats.</small></div>
        <div class="teaser"><small>THE STREAMS</small><span>Six streams carry it out: one to each of the five far domes, and one home to yours.</span></div>
      </div>
      <div class="seal sourceseal ${J && J.done ? 'open' : ''}">
        <div class="sealicon">✧</div>
        <b>THE SOURCE</b>
        <div class="req"><span>${J && J.done ? 'The way home is open' : 'Sealed'}</span><small>${J && J.done ? 'Tap the point of light above the heart. Your journey ends where every world began.' : 'Above the heart shines the Source, where every world comes from, outside this universe. It opens when your journey is complete.'}</small></div>
        ${J ? `<div class="pc-stats"><div><small>STAGES WON</small><b>${J.won} / ${J.stages}</b></div><div><small>FAR DOMES LANDED</small><b>${J.landed} / ${J.domes}</b></div></div>` : ''}
      </div>
      <div class="fact"><small>REAL FACT</small><span>The core of our own Sun is about 15 million °C. Every second it turns some 4 million tonnes of matter into light.</span></div>`;
    $('owClose').onclick = () => {
      this.hide('owSheet');
      $('owHint').classList.remove('hidden');
    };
    this.show('owSheet');
  }

  // ------------------------------------------------------------ the return to the Source
  sourceUI(on, hard) {
    $('sourceUI').classList.toggle('hidden', !on);
    $('srcEnd').classList.add('hidden');
    $('srcLine').className = 'src-line';
    $('srcWhite').style.opacity = '0';
    $('srcSkip').classList.toggle('hidden', !on);
    if (hard) $('srcEnd').innerHTML = '';
  }

  sourceLine(text) {
    const el = $('srcLine');
    el.textContent = text;
    el.className = 'src-line';
    void el.offsetWidth;
    el.className = 'src-line on';
  }

  sourceWhite(k) {
    $('srcWhite').style.opacity = String(Math.max(0, Math.min(1, k)));
  }

  sourceEnd(st, { again, back }) {
    $('srcSkip').classList.add('hidden');
    $('srcLine').className = 'src-line';
    const el = $('srcEnd');
    el.innerHTML = `
      <small>${st.preview ? 'A GLIMPSE OF THE END' : 'THE JOURNEY HOME'}</small>
      <h2>${st.preview ? 'Not yet.' : 'You are home.'}</h2>
      <p>${st.preview ? 'This is where the journey ends: back at the Source, where every world began. Win every stage and land in every far dome to make this journey for real.' : 'Every world you freed and every crossing you survived was part of the way back. You came from the Source, and to the Source you return.'}</p>
      <div class="src-stats">
        <div><b>★ ${st.stars}</b><span>STARS</span></div>
        <div><b>◆ ${st.crystals}</b><span>CRYSTALS</span></div>
        <div><b>${st.domes} / 5</b><span>DOMES</span></div>
        <div><b>${st.runs}</b><span>BATTLES</span></div>
      </div>
      <div class="btns"><button class="btn" id="srcAgain">Watch again</button><button class="btn primary" id="srcBack">Return to the worlds</button></div>`;
    el.classList.remove('hidden');
    $('srcAgain').onclick = again;
    $('srcBack').onclick = back;
  }

  // a signal found on a far world: what it is and the piece of the story it holds
  openSignal(c) {
    const sheet = $('owSheet');
    $('owHint').classList.add('hidden');
    $('owCry').textContent = fmtNum(this.app.save.crystals);
    this.rubyCount();
    sheet.innerHTML = `
      <div class="placecard signal">
        <div class="pc-top"><small>${c.fresh ? 'SIGNAL FOUND' : 'A SIGNAL YOU FOUND'}</small><button class="icon-btn x" id="owClose">✕</button></div>
        <h3></h3>
        <div class="pc-stats">
          <div><small>WORLD</small><b>${c.world}</b></div>
          <div><small>DOME</small><b>${c.dome}</b></div>
          <div><small>REWARD</small><b>${c.fresh ? '+30 ◆' : 'Claimed'}</b></div>
          <div><small>FOUND IN THIS DOME</small><b>${c.found} / 5</b></div>
        </div>
        <p class="sig-lore"></p>
        ${c.bonus ? `<div class="fact"><small>THE WHOLE STORY</small><span>All five signals of ${c.dome} found. +${c.bonus} ◆</span></div>` : ''}
      </div>`;
    sheet.querySelector('h3').textContent = c.name;
    sheet.querySelector('.sig-lore').textContent = '“' + c.lore + '”';
    $('owClose').onclick = () => {
      this.hide('owSheet');
      $('owHint').classList.remove('hidden');
    };
    this.show('owSheet');
  }

  // a place on a world's map: what it is, a real fact, and the stages there
  openPlace({ world, name, hid, stages, ruler, status, note }) {
    const S = this.app.save, info = PLACE_INFO[name];
    const sheet = $('owSheet');
    $('owHint').classList.add('hidden');
    const desc = hid ? 'Something is down there, but from this far away the scan cannot make it out. Travel there to land and see.' : info ? info[0] : `A region of ${world.name}.`;
    const rows = stages.map((mid) => {
      const M = MISSIONS[mid], st = S.stars[mid] || 0, open = !M.requires || (S.stars[M.requires] || 0) > 0;
      return `<button class="pstage ${open ? '' : 'locked'}" data-m="${mid}"><i>${M.num}</i><div><b>${M.name}</b><small>${open ? (st ? '★'.repeat(st) + '☆'.repeat(3 - st) : 'Not played yet') : 'Locked: win the stage before it'}</small></div><em>${open ? 'Open ›' : '🔒'}</em></button>`;
    }).join('');
    sheet.innerHTML = `
      <div class="placecard ${hid ? 'hid' : ''}">
        <div class="pc-top"><small>${hid ? 'LONG-RANGE SCAN' : 'A PLACE ON ' + world.name.toUpperCase()}</small><button class="icon-btn x" id="owClose">✕</button></div>
        <h3></h3>
        <div class="pc-stats">
          <div><small>WORLD</small><b>${world.name}</b></div>
          <div><small>HELD BY</small><b>${ruler || 'Unknown'}</b></div>
          <div><small>STAGES</small><b>${hid ? '?' : stages.length || 'None yet'}</b></div>
          <div><small>STATUS</small><b>${status || ''}</b></div>
        </div>
        <p>${desc}</p>
        ${note ? `<div class="fact relicnote"><small>✧ THE RELIC</small><span></span></div>` : ''}
        ${!hid && info && info[1] ? `<div class="fact"><small>REAL FACT</small><span>${info[1]}</span></div>` : ''}
        <div class="pc-sec"><small>STAGES HERE</small>${rows || `<span class="none">${hid ? 'Unknown' : 'No stages here yet. They come in a later chapter.'}</span>`}</div>
      </div>`;
    sheet.querySelector('h3').textContent = hid ? 'Unknown place' : name;
    if (note) sheet.querySelector('.relicnote span').textContent = note;
    sheet.querySelectorAll('.pstage:not(.locked)').forEach((b) => {
      b.onclick = () => {
        this.app.selMission = b.dataset.m;
        this.openWorld(world.id);
      };
    });
    $('owClose').onclick = () => {
      this.hide('owSheet');
      $('owHint').classList.remove('hidden');
    };
    this.show('owSheet');
  }

  // A world's star: every relic of the world and its state, how many of its stages are won, and
  // the star's gift (once a world, when every stage is won). A relic in the list flies you to it.
  openStar({ world, rows, won, total, complete, claimed, gift, onPick, onClaim, inside, onEnter }) {
    const sheet = $('owSheet');
    // inside the star: its three trials (open once every stage is won), and the road chosen there
    const IN = inside;
    const road = IN && IN.road ? `<div class="fact ${IN.road}"><small>✦ THE ROAD CHOSEN</small><span>${IN.road === 'light' ? 'You refused its shadow: the star burns white' : 'You took its shadow: the star burns crimson'} · ${starGift(world.id, IN.road).text}.</span></div>` : '';
    const insideHTML = !IN
      ? `<div class="fact"><small>✦ INSIDE THE STAR</small><span>${total ? 'The way into this star opens in a later chapter: three trials, unlike any stage.' : `Its way in is sealed. When ${world.name}'s chapter comes, its stages come first, then three trials inside this star.`}</span></div>`
      : IN.open
        ? `<div class="pc-sec"><small>INSIDE THE STAR</small><div class="trigrid">${IN.trials.map((T, i) => `<div class="pstage trialrow star-${T.state === 'won' ? 'won' : T.state === 'open' ? 'awake' : 'asleep'}"><i>${['I', 'II', 'III'][i]}</i><div><b>${T.name}</b><small>${T.state === 'won' ? '★'.repeat(T.stars) : T.state === 'open' ? 'Open' : 'Later'}</small></div></div>`).join('')}</div></div>
          ${road}<button class="btn primary big starin" id="starIn">✦ Enter the Star</button>`
        : `<div class="fact"><small>✦ INSIDE THE STAR</small><span>Win every stage of ${world.name} and the way into its star opens: three trials, unlike any stage, and a choice at the end.</span></div>`;
    $('owHint').classList.add('hidden');
    const STATE = { asleep: 'Asleep', waiting: 'Waiting', awake: 'Awake', won: 'Won' };
    // its relics, in groups (the stages of the story, the secret stages found, the sacred places, a
    // sealed world's sleepers), two to a row
    const GROUPS = [['STAGES', ''], ['SECRET STAGES', 'a secret stage'], ['SACRED PLACES', 'a sacred place'], ['ASLEEP', 'its world is sealed']];
    const relicGroups = GROUPS.map(([label, sub]) => {
      const tiles = rows.map((r, i) => [r, i]).filter(([r]) => (r.sub || '') === sub).map(([r, i]) => `<button class="pstage star-${r.state}" data-i="${i}"><i>${r.icon}</i><div><b></b><small>${STATE[r.state]}</small></div></button>`).join('');
      return tiles ? `<div class="pc-sec"><small>${label}</small><div class="relgrid">${tiles}</div></div>` : '';
    }).join('');
    const giftTxt = `♦ ${gift.rubies} and ${gift.blue} blue rub${gift.blue === 1 ? 'y' : 'ies'}`;
    const giftHTML = !total
      ? `<div class="fact"><small>✧ ITS RELICS</small><span>No stages here yet. Its relics wake when ${world.name}'s chapter opens.</span></div>`
      : claimed
        ? `<div class="fact gold"><small>✦ THE STAR'S GIFT</small><span>Received: ${giftTxt}.</span></div>`
        : complete
          ? `<button class="btn primary stargift" id="starGift"><b>✦ Receive the gift</b><span>♦ ${gift.rubies} · ${gift.blue} blue</span></button>`
          : `<div class="fact"><small>✦ THE STAR'S GIFT</small><span>Win every stage of ${world.name} and its star turns gold and gives ${giftTxt}, once.</span></div>`;
    sheet.innerHTML = `
      <div class="placecard starcard ${complete ? 'gold' : ''}">
        <div class="pc-top"><small>THE STAR OVER ${world.name.toUpperCase()}</small><button class="icon-btn x" id="owClose">✕</button></div>
        <h3></h3>
        <p>Every sacred place of ${world.name} sends its light up to this star. It shines as bright as its relics are awake.</p>
        <div class="pc-stats">
          <div><small>RELICS</small><b>${rows.length}</b></div>
          <div><small>STAGES WON</small><b>${total ? `${won} of ${total}` : 'None yet'}</b></div>
        </div>
        ${total ? `<div class="starbar"><i style="width:${Math.round((won / total) * 100)}%"></i></div>` : ''}
        ${IN && IN.open ? insideHTML : ''}
        ${relicGroups}
        ${giftHTML}
        ${IN && IN.open ? '' : insideHTML}
      </div>`;
    sheet.querySelector('h3').textContent = 'The Star of ' + starOfName(world);
    sheet.querySelectorAll('.pstage[data-i]:not(.trialrow)').forEach((b) => {
      b.querySelector('b').textContent = rows[+b.dataset.i].name;
      b.onclick = () => onPick(+b.dataset.i);
    });
    if ($('starGift')) $('starGift').onclick = onClaim;
    if ($('starIn')) $('starIn').onclick = () => onEnter && onEnter();
    $('owClose').onclick = () => {
      this.hide('owSheet');
      $('owHint').classList.remove('hidden');
    };
    this.show('owSheet');
  }

  // the world card's line about its star: open (and how far in), shut until its stages are won, or
  // for a later chapter
  // one line at the top of a world's card: what to do next here
  // the first stage here not yet won (then a sun or moon trial), if one is open
  nextStage(w) {
    const S = this.app.save, open = (m) => stageOpen(MISSIONS[m], S.stars) && !((S.stars[m] || 0) > 0);
    return (w.missions || []).find(open) || (w.trials || []).find(open) || null;
  }

  // the Today card, on a world's sheet (hidden while it is folded): why come back today, at a glance. The Daily
  // Challenge streak (a tap: today's Daily), the first quest not yet done with its bar (a tap: the
  // quests), and the rubies toward the cheapest hero not yet had (a tap: that hero). Shown once the
  // first stage is won (a newcomer's first screen stays plain).
  todayHTML() {
    const S = this.app.save;
    if (!((S.stars.E1 || 0) > 0)) return '';
    Quests.refresh(S);
    const today = utcDay(), alive = S.dailyLast === today || S.dailyLast === utcDay(Date.now() - 86400000);
    const n = alive ? S.dailyStreak || 0 : 0, played = S.dailyLast === today;
    // (each card: a short title on one line, a bar, one small line; the three the same height)
    const card = (cls, data, title, bar, sub, tip, style = '') => `<button class="tday ${cls}" data-today="${data}" title="${tip}"${style}><b class="th">${title}</b>${bar}<small>${sub}</small></button>`;
    const fill = (k) => `<span class="tbar"><em style="width:${Math.round(Math.min(1, k) * 100)}%"></em></span>`;
    // the streak: a dot for each day of the week it has run
    const dots = `<span class="tdots">${[0, 1, 2, 3, 4, 5, 6].map((i) => `<em class="${i < Math.min(n, 7) ? 'on' : ''}"></em>`).join('')}</span>`;
    const streak = card(`tstreak ${played ? 'done' : 'hot'}`, 'daily', n ? `${n}-day streak` : 'Start a streak', dots, played ? 'Daily played ✓' : n ? 'Play the Daily to keep it' : 'One Daily a day', 'The Daily Challenge: play it every day to grow your streak');
    const q = S.quests.list.find((x) => !x.done), D = q && Quests.def(q);
    const soon = Quests.untilNext().replace(' h ', 'h ').replace(' min', 'm');
    const quest = D
      ? card('tquest', 'quests', esc(Quests.short(q)), fill(q.p / D.n), `${D.k === 'time' ? `${Math.floor(q.p / 60)}/${D.n / 60} min` : `${fmtNum(q.p)}/${fmtNum(D.n)}`} · +${D.ruby} ♦`, esc(Quests.text(q)))
      : card('tquest done', 'quests', 'Quests done ✓', fill(1), `New in ${soon}`, "Today's quests are done: new ones in " + Quests.untilNext());
    const H = Object.values(HEROES).filter((h) => h.price && !S.heroes.includes(h.id)).sort((a, b) => a.price - b.price)[0];
    const r = S.rubies || 0;
    const hero = H
      ? card('thero', 'hero:' + H.id, 'Next: ' + esc(H.name), fill(r / H.price), r >= H.price ? 'Ready to take' : `<b class="ic-rub">♦</b> ${fmtNum(r)} / ${H.price}`, 'The next hero your rubies can bring: ' + esc(H.name), ` style="--c:${H.color}"`)
      : '';
    // an event to come or on (data.js EVENTS): one line across the card, with its countdown (a tap: its stage)
    const ev = Object.values(EVENTS).map((E) => ({ E, st: eventState(E) })).find((x) => !x.st.over);
    let evLine = '';
    if (ev) {
      const { E, st } = ev, got = S.rubyClaims.includes(E.claim), C = COSTUMES[E.costume], name = MISSIONS[E.mission].name;
      // (short, for a phone's width: the stage's name is on its row)
      const what = st.soon ? `Opens ${E.fromText} on ${WORLDS.find((w) => w.id === MISSIONS[E.mission].world).name}` : got ? `${C.name} is yours ✓` : `Win ${HEROES[C.hero].name}’s ${C.name}`;
      evLine = `<button class="tevent ${st.on ? (got ? 'done' : 'on') : 'soon'}" data-today="event:${E.mission}" title="${esc(E.name)}: ${esc(name)}, ${E.fromText} to ${E.toText}"><b>☀ ${esc(E.name)}</b><span>${what}</span><em>${st.soon ? 'in' : 'ends in'} ${leftText(st.left)}</em></button>`;
    }
    return `<div class="today">${evLine}${streak}${quest}${hero}</div>`;
  }

  bindToday(sheet) {
    const app = this.app;
    sheet.querySelectorAll('[data-today]').forEach((b) => (b.onclick = (ev) => {
      ev.stopPropagation();
      const k = b.dataset.today;
      if (k === 'quests') this.openGoals('today');
      else if (k === 'daily') {
        app.selMission = 'DAILY';
        this.openWorld('earth');
        this.sheetMini(false, true);
      } else if (k.startsWith('hero:')) this.openHeroPreview(k.slice(5));
      else if (k.startsWith('event:')) {
        // (its stage picked on its world's card; before its days the card shows when it opens)
        const mid = k.slice(6), E = eventOf(mid);
        if (E && !eventState(E).soon && (app.save.stars[MISSIONS[mid].requires] || 0) > 0) app.selMission = mid;
        this.openWorld(MISSIONS[mid].world);
        this.sheetMini(false, true);
      }
    }));
  }

  nextHTML(w) {
    const S = this.app.save, won = (m) => (S.stars[m] || 0) > 0;
    // (two small badges on top, NEXT and the first win's gift; under them the title and a short line)
    const line = (next, name, sub, gift) => `<button class="nextline" data-next="${next}"><span class="ntop"><small class="nbadge">NEXT</small>${gift ? `<i class="ngift" title="A lasting gift for the first win">✦ ${gift}</i>` : ''}</span><b>${name}</b><span class="nsub">${sub}</span><em>›</em></button>`;
    const m = this.nextStage(w);
    if (m) return MISSIONS[m].lum || MISSIONS[m].trial ? line('m:' + m, MISSIONS[m].name, 'Shard: ' + MISSIONS[m].shard) : line('m:' + m, MISSIONS[m].name, MISSIONS[m].goal, stageWeapon(m, S) ? `${stageWeapon(m, S).icon} ${stageWeapon(m, S).name}` : MISSIONS[m].gift && giftLine(MISSIONS[m].gift));
    const ST = STAR[w.id];
    if (ST && ST.missions.some((m) => !won(m)) && (worldStagesWon(w.id, S.stars) || stageOpen(MISSIONS[ST.missions[0]], S.stars))) {
      return line('star', `Enter the Star of ${starOfName(w)}`, 'Three trials inside, and a choice');
    }
    const after = WORLDS.find((x) => x.opensAfter && (w.missions || []).includes(x.opensAfter) && x.open);
    if (after) return line('world:' + after.id, `On to ${after.name}`, after.teaser || after.lore);
    return '';
  }

  // who holds the world, its real fact, what it is in the dome and its sky, folded into one line on a
  // phone (open it with a tap; it stays the way you left it). On a wide screen they stand at the top.
  aboutHTML(w) {
    const inner = this.rulerHTML(w) + this.factHTML(w);
    if (!inner) return '';
    const F = FACTIONS[w.ruler], by = LIBERATED_BY[w.id], freed = by && (this.app.save.stars[by] || 0) > 0;
    // (small tags rather than a sentence: who holds it, then what is inside)
    // (a world of allies is their home, freed or not: "Freed from Arcturian Healers" read as if they were the enemy)
    const ally = F && F.stance === 'ally';
    const hint = [F ? `<i class="${freed ? 'free' : 'held'}">${ally ? 'Home of ' : freed ? 'Freed from ' : 'Held by '}${F.name}</i>` : '', w.fact ? '<i>Real fact</i>' : '', SKIES[w.id] && SKIES[w.id].note ? '<i>Its sky</i>' : ''].join('');
    let open = false;
    try {
      open = localStorage.getItem('dw.about') === '1';
    } catch (e) { /* storage blocked */ }
    return `<details class="about" ${open ? 'open' : ''}><summary><span>About ${w.name}</span><small>${hint}</small></summary><p class="alore">${w.lore}</p>${inner}</details>`;
  }

  // the games' link, on a world the Watch fights on (linked only): its mark, and the way to its chapter
  watchHTML(w) {
    const W = this.app.games && this.app.games.watchOf(w.id);
    if (!W) return '';
    const M = MISSIONS[W.mission], won = M && (this.app.save.stars[W.mission] || 0) > 0;
    return `<div class="watchrow">
      <span class="wmark ${W.marked ? 'on' : ''}">✦✦✦</span>
      <span><b>The Watch · ${W.chapter}</b><small>${!W.marked ? 'Win its trial in Sealwatch: the Watch’s mark (+' + W.rubies + ' ♦) and a mission' : M ? (won ? '✓ ' + esc(M.name) : 'Mission: ' + esc(M.name)) : 'The Watch’s mark is on this world ✓'}</small></span>
      ${W.marked && M ? `<button class="btn small ${won ? 'ghost' : 'primary'}" data-watchgo="${W.mission}" title="${esc(M.goal)} · first win: ${esc(M.shard)}">${won ? 'Again' : 'Play'}</button>` : ''}
      <a class="wsw" href="${W.url}" target="_top" title="Open ${W.chapter} in Sealwatch">Sealwatch ↗</a></div>`;
  }
  // the invitation to link the games, once (signed in, Sealwatch played, never answered)
  linkInvite(tries = 0) {
    const app = this.app, L = app.games;
    if (!L || !L.wantsInvite() || this.linkShown || app.mode !== 'overworld' || app.mission) return;
    // (not over another card: the day's gift, the news, a sheet; it waits for the map to be clear)
    if (document.querySelector('.layer.modal:not(.hidden)')) {
      if (tries < 40) setTimeout(() => this.linkInvite(tries + 1), 3000);
      return;
    }
    this.linkShown = true;
    const el = document.createElement('div');
    el.className = 'linkcard';
    el.innerHTML = `<b>Link Domeworlds and Sealwatch?</b>
      <p>You play both. Linked, the heroes the story frees join you in both games, and each Sealwatch chapter you win leaves the Watch’s mark on its world here. Off, each game plays on its own. You can change it in Settings.</p>
      <div><button class="btn primary" data-k="yes">Link them</button><button class="btn ghost" data-k="no">No thanks</button></div>`;
    document.getElementById('ui').appendChild(el);
    const close = () => el.remove();
    el.querySelector('[data-k="yes"]').onclick = async () => {
      app.save.linkAsked = true;
      app.saveNow();
      close();
      if (!(await L.set(true))) this.toast('Could not reach your account: try Settings later', 3);
    };
    el.querySelector('[data-k="no"]').onclick = () => {
      app.save.linkAsked = true;
      app.saveNow();
      close();
      this.toast('Each game plays on its own. You can link them any time in Settings', 3);
    };
  }
  starHTML(w) {
    if (!(w.missions || []).length) return '';
    const ST = STAR[w.id], S = this.app.save;
    if (!ST) return `<div class="starline"><i>✦</i><div><b>The Star of ${starOfName(w)}</b><small>Its way in opens in a later chapter</small></div></div>`;
    const won = ST.missions.filter((m) => (S.stars[m] || 0) > 0).length;
    const road = S.align && S.align[w.id] && S.align[w.id].a;
    if (!worldStagesWon(w.id, S.stars) && !stageOpen(MISSIONS[ST.missions[0]], S.stars)) {
      return `<div class="starline"><i>✦</i><div><b>The Star of ${starOfName(w)}</b><small>Win every stage here and its star opens: three trials inside</small></div></div>`;
    }
    return `<button class="starline open ${road || ''}" id="owStar"><i>✦</i><div><b>Enter the Star of ${starOfName(w)}</b><small>${won === ST.missions.length ? (road === 'light' ? 'Burns white · ' : road === 'shadow' ? 'Burns crimson · ' : '') + 'all three trials won' : `${won} of 3 trials won · next: ${MISSIONS[ST.missions.find((m) => !((S.stars[m] || 0) > 0))].name}`}</small></div><em>›</em></button>`;
  }

  starGiftText(world) {
    return { light: starGift(world, 'light').text, shadow: starGift(world, 'shadow').text };
  }

  // inside a star: its three trials, the one chosen told in full, and its Play
  openStarInside({ world, star, info, sel, onPick, onPlay, onLeave }) {
    const sheet = $('owSheet');
    $('owHint').classList.add('hidden');
    const T = info.trials[sel] || info.trials[0];
    const N = ['I', 'II', 'III'];
    const last = sel === info.trials.length - 1;
    sheet.innerHTML = `
      <div class="placecard starcard inside">
        <div class="pc-top"><small>INSIDE THE STAR OF ${starOfName(world).toUpperCase()}</small><button class="icon-btn x" id="owClose" title="Leave the star">✕</button></div>
        <h3></h3>
        <p class="sbrief"></p>
        <div class="pc-sec">${info.trials.map((x, i) => `<button class="pstage trialrow ${i === sel ? 'sel' : ''} star-${x.state === 'won' ? 'won' : x.state === 'open' ? 'awake' : 'asleep'}" data-i="${i}" ${x.state === 'locked' && i !== sel ? '' : ''}><i>${N[i]}</i><div><b></b><small>${x.state === 'won' ? 'Won ' + '★'.repeat(x.stars) : x.state === 'open' ? 'Open' : 'Win the one before first'}</small></div><em>›</em></button>`).join('')}</div>
        ${last ? `<div class="fact"><small>✦ THE CHOICE</small><span>Refuse the shadow: ${starGift(world.id, 'light').text}. Take it: ${starGift(world.id, 'shadow').text}. Either way you must win the fight that follows. You can come back and choose again.</span></div>` : ''}
        ${info.road ? `<div class="fact ${info.road}"><small>✦ THE ROAD CHOSEN</small><span>${info.road === 'light' ? 'You refused its shadow: the star burns white' : 'You took its shadow: the star burns crimson'}.</span></div>` : ''}
        <div class="sheet-btns stack">
          <button class="btn primary big" id="starPlay" ${T.state === 'locked' ? 'disabled' : ''}>${T.state === 'locked' ? '🔒 ' : '✦ '}${T.state === 'won' ? 'Play again' : 'Play'}: ${T.name.replace(/^The /, '')}</button>
          <button class="btn ghost" id="starLeave">Leave the star</button>
        </div>
      </div>`;
    sheet.querySelector('h3').textContent = `${N[sel]} · ${T.name}`;
    sheet.querySelector('.sbrief').textContent = T.state === 'locked' ? `${T.goal}. Win ${info.trials[sel - 1].name} first.` : T.brief;
    sheet.querySelectorAll('.trialrow[data-i]').forEach((b) => {
      b.querySelector('b').textContent = info.trials[+b.dataset.i].name;
      b.onclick = () => onPick(+b.dataset.i);
    });
    $('starPlay').onclick = () => T.state !== 'locked' && onPlay(T.mid);
    $('starLeave').onclick = $('owClose').onclick = () => onLeave();
    this.show('owSheet');
  }

  // the shadow speaks (mid-battle, the game held): refuse it, or take its power
  starOffer({ name, sub, offer, gifts, onRefuse, onTake }) {
    let el = $('starOffer');
    if (!el) {
      el = document.createElement('div');
      el.id = 'starOffer';
      el.className = 'staroffer';
      $('ui').appendChild(el);
    }
    el.innerHTML = `<div class="so-card">
      <small class="so-sub"></small>
      <h2 class="so-name"></h2>
      <p class="so-offer"></p>
      <div class="so-btns">
        <button class="so-btn light" id="soRefuse"><b>Refuse it</b><small></small></button>
        <button class="so-btn shadow" id="soTake"><b>Take its power</b><small></small></button>
      </div>
      <p class="so-note">Either way, a fight follows. Win it, and the road you chose is kept.</p>
    </div>`;
    el.querySelector('.so-sub').textContent = sub;
    el.querySelector('.so-name').textContent = name;
    el.querySelector('.so-offer').textContent = '“' + offer + '”';
    el.querySelector('#soRefuse small').textContent = 'Break it in the light · ' + gifts.light;
    el.querySelector('#soTake small').textContent = 'Face the light of this world in the dark · ' + gifts.shadow;
    el.classList.add('on');
    const done = (fn) => () => {
      el.classList.remove('on');
      fn();
    };
    $('soRefuse').onclick = done(onRefuse);
    $('soTake').onclick = done(onTake);
  }

  // the travel button: shut until Earth's chapter is won; the first crossing is guarded
  travelHTML(locked, charted, label) {
    if (locked) {
      return `<div class="travel"><button class="btn big locked" disabled>🔒 ${label}</button>
        <small class="lockwhy">Win <b>${MISSIONS[LIBERATED_BY.earth].name}</b> on Earth to open the way between domes.</small></div>`;
    }
    return `<div class="travel"><button class="btn primary big" id="owTravel">${label}</button>
      <small class="lockwhy">${charted ? 'Route charted · a quick trip' : 'First crossing: the Gate Warden guards the road. Survive it to chart the route.'}</small></div>`;
  }

  // inside a world of another dome: a long-range scan, or the world you landed on
  openOuterInside(O, { scan, known, locked, charted, landed, label, onTravel, signal }) {
    const T = O.T, sheet = $('owSheet');
    $('owHint').classList.add('hidden');
    $('owCry').textContent = fmtNum(this.app.save.crystals);
    this.rubyCount();
    const first = landed && landed.first;
    const head = scan ? 'LONG-RANGE SCAN' : first ? 'FIRST LANDING' : 'YOU HAVE LANDED';
    const note = scan
      ? known ? 'You have landed here before, but from this far away it is only a scan.' : 'Too far away to see clearly. Who rules here, its places and its secrets are unknown.'
      : first ? `The first ship from Earth ever to land here. <b class="gain">+${landed.reward} ◆</b>` : 'You crossed the void and landed.';
    sheet.innerHTML = `
      <div class="sheet-head"><div><h3></h3><p></p></div><button class="icon-btn x" id="owClose">✕</button></div>
      <div class="seal next ${scan ? 'scan' : 'landed'}">
        <div class="sealicon">${scan ? '⌖' : '◉'}</div>
        <b>${head}</b>
        <div class="req"><span>${T.dome}</span><small>${note}</small></div>
        ${this.outerRulerHTML(T, known)}
        <div class="teaser"><small>ITS PLACES</small><span>${known ? T.regions.join(' · ') : 'Unknown'}</span></div>
        <div class="teaser"><small>A SECRET</small><span>${known ? T.secret : 'Unknown'}</span></div>
        ${signal ? `<div class="teaser sigline ${signal.found ? 'found' : ''}"><small>SIGNAL</small><span>${signal.found ? '✓ Found: ' + signal.name : scan ? 'A faint signal pings somewhere on this world. Land in this dome to find what it is.' : 'A beacon marks a signal on this world. Fly low over it to find what it is.'}</span></div>` : ''}
        <div class="teaser"><small>MISSIONS</small><span>${known ? 'None yet. The battles of this dome come in a later chapter.' : 'Unknown'}</span></div>
      </div>
      ${scan ? `<div class="sheet-btns stack">${this.travelHTML(locked, charted, label)}</div>` : ''}`;
    sheet.querySelector('h3').textContent = O.name;
    sheet.querySelector('.sheet-head p').textContent = O.teaser;
    const tb = $('owTravel');
    if (tb) {
      tb.onclick = () => {
        this.hide('owSheet');
        this.hideWorldTitle();
        onTravel();
      };
    }
    $('owClose').onclick = () => {
      this.hide('owSheet');
      $('owHint').classList.remove('hidden');
    };
    this.show('owSheet');
  }

  // ------------------------------------------------------------ the Gate Warden crossing
  gateHud(on) {
    $('gateHud').classList.toggle('hidden', !on);
    if (on) {
      $('gateHud').classList.remove('hitfx');
      this._gate = '';
      $('ghHint').textContent = matchMedia('(pointer: coarse)').matches
        ? 'Drag to steer · fly through the gaps in the fire · dodge the shards'
        : 'Steer with the mouse or the arrow keys · fly through the gaps in the fire · dodge the shards';
    }
  }

  gateUpdate(k, hull, orbs) {
    $('ghBar').style.width = (k * 100).toFixed(1) + '%';
    const key = hull + ':' + orbs;
    if (key === this._gate) return;
    this._gate = key;
    $('ghHull').innerHTML = [0, 1, 2].map((i) => `<i class="${i < hull ? '' : 'off'}"></i>`).join('');
    $('ghCry').textContent = orbs * 2;
  }

  gateHit() {
    const el = $('gateHud');
    el.classList.remove('hitfx');
    void el.offsetWidth;
    el.classList.add('hitfx');
  }

  gateMsg(title, sub, cls = '', dur = 2.4) {
    const el = $('gateMsg');
    el.innerHTML = '<b></b><span></span>';
    el.querySelector('b').textContent = title;
    el.querySelector('span').textContent = sub;
    el.className = 'gatemsg on ' + cls;
    clearTimeout(this._gm);
    this._gm = setTimeout(() => el.classList.remove('on'), dur * 1000);
  }

  // a far world seen through the long-range scanner: tinted, grainy, framed
  scanFx(on, name) {
    document.body.classList.toggle('scan', !!on);
    if (on) $('sfName').textContent = name || '';
  }

  firstOpenMission(w) {
    const S = this.app.save;
    let pick = w.missions[0];
    for (const mid of w.missions) {
      const M = MISSIONS[mid];
      const open = stageOpen(M, S.stars);
      if (open) pick = mid;
      if (open && !(S.stars[mid] > 0)) return mid;
    }
    return pick;
  }

  // Your power: every lasting gift the chosen hero carries into battle, added up, and where each
  // comes from (power.js works it out, the same way the battle does)
  powerHTML() {
    const S = this.app.save, P = lastingPower(S, S.hero), H = P.hero, b = P.base, m = P.mastery;
    const pc = (x) => { const v = (x - 1) * 100; return (v >= 0 ? '+' : '') + (Math.abs(v) < 10 ? v.toFixed(1).replace(/\.0$/, '') : Math.round(v)) + '%'; };
    // each change as [figure, what]: "+12%" "power"
    const pairs = (d) => [d.dmg !== 1 && [pc(d.dmg), 'power'], d.hp && [`+${Math.round(d.hp)}`, 'health'], d.speed !== 1 && [pc(d.speed), 'speed'], d.magnet !== 1 && [pc(d.magnet), 'magnet reach'], d.step !== 1 && [`−${Math.round((1 - d.step) * 100)}%`, 'Light Step recharge'], d.crit > 0.0001 && [`+${Math.round(d.crit * 100)}%`, 'critical hit chance'], d.xp && Math.abs(d.xp - 1) > 0.0001 && [pc(d.xp), 'experience']].filter(Boolean);
    const bits = (d) => pairs(d).map(([v, w]) => v + ' ' + w);
    const total = { dmg: b.dmg, hp: b.maxHp - H.hp, speed: b.speed / H.speed, magnet: b.pickR / 3, step: b.stepCd, crit: (b.crit ?? 0.08) - 0.08, xp: b.xp ?? 1 };
    const tot = pairs(total).map(([v, w]) => `<span><b>${v}</b> ${w}</span>`).join('');
    const rows = P.parts.map((d) => `<div class="prow"><b>${d.label}</b><span>${bits(d).join(' · ')}</span></div>`).join('');
    const look = masteryLook(m.lv), nextLook = MASTERY.looks.find(([at]) => at > m.lv);
    return `<div class="power"><h4>Your power · ${H.name}</h4>
      <div class="ptot">${tot || '<span>Nothing yet: win stages, trials and Stars, and fill the Ark</span>'}</div>${rows}
      <p class="muted small">Mastery ${m.lv}${m.need ? ` · ${m.into} of ${m.need} experience to level ${m.lv + 1}` : ' · the highest'}. Every level adds +${MASTERY.dmg * 100}% power and +${MASTERY.hp} health${look ? `; ${H.name} wears the ${look[1].toLowerCase()}` : ''}${nextLook ? `; at level ${nextLook[0]}, the ${nextLook[1].toLowerCase()}` : ''}.</p></div>`;
  }

  openArk() {
    const S = this.app.save;
    const rows = Object.entries(ARK).map(([k, a]) => {
      const lvl = S.ark[k] || 0;
      const max = lvl >= a.costs.length;
      const cost = max ? 0 : a.costs[lvl];
      const pips = a.costs.map((_, i) => `<i class="${i < lvl ? 'on' : ''}"></i>`).join('');
      return `<div class="arow"><div><b>${a.name}</b><small>${a.desc}</small><div class="pips">${pips}</div></div>
        <button class="btn ${!max && S.crystals >= cost ? 'primary' : 'ghost'}" data-k="${k}" ${max || S.crystals < cost ? 'disabled' : ''}>${max ? 'MAX' : cost + ' ◆'}</button></div>`;
    }).join('');
    // the astral upgrades, for blue rubies (shown once the Astral Vault has been found)
    const A = S.astral || {};
    const astral = A.seen || S.blue ? Object.entries(ASTRAL).map(([k, a]) => {
      const lvl = A[k] || 0, max = lvl >= a.costs.length, cost = max ? 0 : a.costs[lvl];
      const pips = a.costs.map((_, i) => `<i class="${i < lvl ? 'on' : ''}"></i>`).join('');
      return `<div class="arow astral"><div><b>${a.name}</b><small>${a.desc}</small><div class="pips">${pips}</div></div>
        <button class="btn ${!max && S.blue >= cost ? 'primary' : 'ghost'}" data-a="${k}" ${max || S.blue < cost ? 'disabled' : ''}>${max ? 'MAX' : cost + ' <b class="t-blue">♦</b>'}</button></div>`;
    }).join('') : '';
    $('arkRows').innerHTML = this.powerHTML() + `<div class="arkcry">◆ ${fmtNum(S.crystals)}</div>` + rows
      + (astral ? `<div class="arkastral"><h4>Astral upgrades</h4><p class="muted small">For blue rubies, found only in the Astral Vault. You have <b class="t-blue">♦ ${S.blue || 0}</b>.</p>${astral}</div>` : '');
    $('arkRows').querySelectorAll('button[data-k]').forEach((b) => (b.onclick = () => {
      this.app.buyArk(b.dataset.k);
      this.openArk();
      $('owCry').textContent = fmtNum(S.crystals);
      this.rubyCount();
    }));
    $('arkRows').querySelectorAll('button[data-a]').forEach((b) => (b.onclick = () => {
      this.app.buyAstral(b.dataset.a);
      this.openArk();
    }));
    this.show('ark');
  }
}
