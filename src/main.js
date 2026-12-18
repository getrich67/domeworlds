import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { Mission, preFoes, ARENA_R } from './mission.js';
import { setGroundAniso, preArena, prepareHero, heroPrepSteps, lookBuilt } from './models.js';
import { warmGlyphs } from './fx.js';
import { Overworld } from './overworld.js';
import { UI, CLIP_V } from './ui.js';
import { Input } from './input.js';
import { Sfx } from './audio.js';
import * as Save from './save.js';
import { Link } from './link.js';
import { masteryOf, masteryLook, runXp, MASTERY } from './power.js';
import { Cloud } from './cloud.js';
import { Account, accountsAvailable } from './account.js';
import { Keep } from './keep.js';
import * as Goals from './goals.js';
import * as Quests from './quests.js';
import { labDef } from './lab.js';
import * as Tel from './telemetry.js';
import { PORTAL } from './portal.js';
import { LOGIN_GIFTS } from './data.js';
import { MISSIONS, HEROES, DIFFS, ARK, ASTRAL, THEMES, WORLDS, LIBERATED_BY, RUBY, openWorlds, WEAPONS, COSTUMES, DAILY_MODS, dailyDef, utcDay, CURSES, curseBonus, endlessDef, stageOpen, NEWS, QUEST_ALL, ASC_MAX, ascRuby, STAR, starGift, giftLine, ENDINGS, endingOf, eventOf, eventState, leftText } from './data.js';
import * as Store from './store.js';
import { playEnding } from './ending.js';
import { Rooms } from './rooms.js';
import { fmtNum, fmtInt, fmtTime } from './util.js';
import { installTexFix } from './texfix.js';
import { readChallenge, challengeLink, challengeText, challengeOutcome, challengeable, dawnOf, dawnGift } from './challenge.js';
import { drawChallengeCard } from './chcard.js';
// (on Apple's WebKit: canvas textures lose the colour speckle of Safari's gradient dither: texfix.js)
installTexFix();

const params = new URLSearchParams(location.search);
// a branch preview (<branch>.domeworlds.pages.dev) starts with an empty save: ?play=<stage> opens that stage at
// load, in place of the first battle, so a new one can be tried (like the hidden panic stage on the Moon); with
// &strike the world's landmark fills 4 s in, so its strike or move comes once the battle is up. (It first opened
// the stage 2.5 s after load, so a new save began the first battle and then jumped, Dec 2026.)
const PREVIEW_PLAY = location.hostname.endsWith('.domeworlds.pages.dev') && /^[A-Za-z0-9_]+$/.test(params.get('play') || '') ? params.get('play') : null;
// a link from the website to a world (?world=pleiades) or one of its stages (&stage=P2): read once, then
// taken off the address, so a reload or a copied address does not open it again
const LINK = params.has('world') || params.has('stage') ? { world: params.get('world'), stage: params.get('stage') } : null;
if (LINK) {
  try {
    const u = new URL(location.href);
    u.searchParams.delete('world');
    u.searchParams.delete('stage');
    history.replaceState(history.state, '', u.pathname + u.search + u.hash);
  } catch (e) { /* (an address that cannot be changed: the link still opens) */ }
}
// a friend's challenge (?ch=...&by=..., see challenge.js): read once and taken off the address the same way;
// it plays at once (startChallenge). (A portal's game opens no links of ours.)
const CH = PORTAL ? null : readChallenge(params);
if (params.has('ch') || params.has('by') || params.has('sp')) {
  try {
    const u = new URL(location.href);
    u.searchParams.delete('ch');
    u.searchParams.delete('by');
    u.searchParams.delete('sp');
    history.replaceState(history.state, '', u.pathname + u.search + u.hash);
  } catch (e) { /* (the challenge still opens) */ }
}
// on a game portal (see portal.js) the page hides what leads out of the game (style.css: body.portal)
if (PORTAL) document.body.classList.add('portal', 'portal-' + PORTAL);
// the local date as YYYY-MM-DD (daily things turn over at the player's midnight)
const today = () => new Date().toLocaleDateString('en-CA');
// A phone on Auto earns High: a minute of battle held at 60 fps on Medium, at full sharpness, and it
// steps up at the next quiet moment (on the map, never mid-fight). If High then slows, it drops back
// to Medium at once. This device remembers both: a phone that held High through a battle starts on
// it next time; one that was too slow for it twice never climbs again.
// the most compiled shaders kept for the visit (main.js keepPrograms): about 130 cover the map and a battle
const PROGRAM_KEEP = 320;
const PH = 'dw.qhigh';
const phoneGet = (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } };
const phoneSet = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* storage blocked: this visit only */ } };
const phoneSlow = () => +(phoneGet(PH + '.slow') || 0);
const phoneStart = () => (phoneGet(PH) === 'ok' && phoneSlow() < 2 ? 'high' : 'medium');
// (once: a visit to the Astral Vault used to count as slow frames, its wormhole and its board drawn
// over a battle still being drawn, and could mark a good phone as too slow for High for good; those
// marks are cleared, and the vault no longer counts, see perf)
if (!phoneGet('dw.qfix1')) {
  try {
    localStorage.removeItem(PH + '.slow');
    if (phoneGet(PH) === 'no') localStorage.removeItem(PH);
  } catch (e) { /* storage blocked */ }
  phoneSet('dw.qfix1', '1');
}

const QUALITY = {
  high: { bloom: true, dpr: 2, label: 'High' },
  medium: { bloom: true, dpr: 1.5, label: 'Medium' },
  low: { bloom: false, dpr: 1.25, label: 'Low' },
};

class App {
  constructor() {
    this.root = document.getElementById('game');
    this.canvas = document.getElementById('view');
    if (params.has('reset')) {
      Save.reset();
      history.replaceState(null, '', location.pathname);
    }
    this.save = Save.load();
    // goals arrive: what was already done counts, and old players keep every weapon
    this.preGoals = Goals.init(this.save);
    // goals added since the last visit that are already met (a new hero, say) are paid now
    this.preGoals.push(...Goals.check(this.save));
    this.seedCollection();
    if (this.preGoals.length) Save.save();
    // anonymous play statistics (see telemetry.js): before the first run, so a new player counts as new
    Tel.start(this.save);
    this.isMobile = matchMedia('(pointer: coarse)').matches || /Android|iPhone|iPad|Mobi/i.test(navigator.userAgent);

    this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: !this.isMobile, powerPreference: 'high-performance' });
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.0;
    // (PCF: this three.js turns PCFSoft into PCF at the first shadow drawn anyway, and every shader built
    // before that, the battle's warm-up among them, carried the old type and was built again on the
    // battle's first frame: a freeze)
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    setGroundAniso(this.renderer.capabilities.getMaxAnisotropy());
    warmGlyphs(this.renderer); // (the damage numbers' glyphs, sent while the game loads: fx.js)
    this.composer = new EffectComposer(this.renderer);
    this.renderPass = new RenderPass(new THREE.Scene(), new THREE.PerspectiveCamera());
    // tighter, cleaner glow: only truly bright things bloom, and the halo stays small
    this.bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.6, 0.22, 1.05);
    // the glow ignores a broken pixel and caps a blinding one: a NaN (a rounding slip in some
    // shader), or a spot where many glowing layers add up past what the glow's half-precision
    // buffers can hold, was blurred across the whole screen and showed as a one-frame black flash
    const hp = this.bloom.materialHighPassFilter;
    hp.fragmentShader = hp.fragmentShader.replace('vec4 texel = texture2D( tDiffuse, vUv );', 'vec4 texel = texture2D( tDiffuse, vUv ); if ( any( isnan( texel ) ) || any( isinf( texel ) ) ) texel = vec4( 0.0 ); texel = clamp( texel, 0.0, 6.0 );');
    // (6, not 48: where many bright effects pile up, over the hero in a busy fight, the glow stays a
    // glow and no longer swells into a white haze that hides everything under it)
    hp.needsUpdate = true;
    this.composer.addPass(this.renderPass);
    this.composer.addPass(this.bloom);
    // passing through a stargate: rings ripple out over the screen like a disturbed water surface
    this.ripplePass = new ShaderPass({
      uniforms: { tDiffuse: { value: null }, uC: { value: new THREE.Vector2(0.5, 0.5) }, uK: { value: 0 }, uAsp: { value: 1 } },
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `uniform sampler2D tDiffuse; uniform vec2 uC; uniform float uK; uniform float uAsp; varying vec2 vUv;
        void main(){
          vec2 d = vUv - uC;
          d.x *= uAsp;
          float r = length(d);
          float front = 0.05 + uK * 1.25;
          float band = exp(-pow((r - front) * 7.0, 2.0)) + 0.5 * exp(-pow((r - front * 0.6) * 9.0, 2.0));
          float fade = (1.0 - uK) * (1.0 - uK);
          float wave = sin((r - front) * 60.0) * band * fade;
          vec2 dir = r > 0.0001 ? d / r : vec2(0.0);
          dir.x /= uAsp;
          vec4 col = texture2D(tDiffuse, vUv + dir * wave * 0.03);
          col.rgb += vec3(0.35, 0.6, 0.8) * max(0.0, wave) * 0.35;
          gl_FragColor = col;
        }`,
    });
    this.ripplePass.enabled = false;
    this.composer.addPass(this.ripplePass);
    this.composer.addPass(new OutputPass());

    this.sfx = new Sfx();
    this.sfx.muted = this.save.muted;
    this.sfx.style = this.save.musicStyle;
    this.sfx.musicVol = this.save.musicVol;
    this.sfx.sfxVol = this.save.sfxVol;
    this.sfx.voiceVol = this.save.voiceVol;
    this.sfx.voiceOff = this.save.announcer === false;
    this.ui = new UI(this);
    this.input = new Input(this.canvas, this);
    // the owner's ?me link (telemetry.js): say what it did, once the game is on screen
    if (Tel.ME_SET) setTimeout(() => this.ui.toast(Tel.ME_SET === 'on' ? '✓ This device is marked as yours: your play no longer counts in the stats.' : '✓ This device counts in the stats again.', 5), 2500);

    const q = params.get('q') || this.save.quality;
    this.autoQuality = !QUALITY[q];
    this.quality = QUALITY[q] ? q : this.isMobile ? phoneStart() : 'high';
    this.perfT = 0;
    this.perfN = 0;
    this.perfSum = 0;
    this.dprScale = 1; // the adaptive resolution (phones, and computers once Medium is still slow)
    this.slowRuns = 0; // (computers: slow readings in a row)
    this.highWins = this.highGood = 0; // (smooth stretches in battle toward High, and on it: phones)

    this.mode = 'boot';
    this.mission = null;
    this.overworld = null;
    this.paused = false;
    this.selMission = 'E1';
    this.clockLast = performance.now();

    window.addEventListener('resize', () => this.resize());
    // a quiet "Game saved" when real progress was kept (a run, a win, something bought or unlocked,
    // a goal or a star), not for every setting or hero picked
    const mark = (s) => [s.runs, s.crystals, s.rubies, s.blue, (s.heroes || []).length, Object.keys(s.stars || {}).length, (s.rubyClaims || []).length, Object.keys(s.align || {}).length, JSON.stringify(s.ark || {})].join('|');
    Save.onSave((s) => {
      const k = mark(s || this.save);
      if (this.saveMark !== undefined && k !== this.saveMark) this.ui.noteSaved('local');
      this.saveMark = k;
    });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        this.save.lastSeen = Date.now();
        Save.save();
        if (this.mode === 'mission' && this.mission && this.mission.phase === 'play' && !this.paused) this.pause(true);
      }
    });
    const unlock = () => this.sfx.unlock();
    window.addEventListener('pointerdown', unlock);
    window.addEventListener('keydown', unlock);
    // iPhone Safari wakes sound only from some kinds of tap: try on these too
    window.addEventListener('touchend', unlock);
    // (and it shows a button's pressed look, :active, only when the page listens for touchstart)
    document.addEventListener('touchstart', () => {}, { passive: true });
    window.addEventListener('click', unlock);
    // back on the page (another app, the home page, or the Back button's cached page): wake the sound
    document.addEventListener('visibilitychange', () => !document.hidden && this.sfx.ctx && unlock());
    window.addEventListener('pageshow', () => this.sfx.ctx && unlock());
    this.resize();

    // account saves through the WordPress site, when the game is embedded there (off otherwise)
    // passkey accounts on the game's own site (the WordPress path only when the page asks for it)
    this.cloud = !params.has('wp') && accountsAvailable() ? new Account(this) : new Cloud(this);
    this.games = new Link(this); // (the games' link with Sealwatch: off unless the player turns it on)
    this.rooms = new Rooms(this); // (live rooms with friends: rooms.js)
    // keeping the save safe: storage that lasts, installing, a reminder to back up
    this.keep = new Keep(this);
    if (this.save.showFps) this.ui.fpsMeter();

    // first visit: straight into the action, no menus (and nothing is "new" to a new player)
    const skip = params.has('map');
    this.link = LINK; // (opened once the map is ready: afterMap)
    if (!this.save.seenIntro && !this.save.runs) this.save.newsSeen = NEWS[0].n;
    // (a new player from a planet link plays the same first battle, on that planet's own ground)
    const linkTheme = this.linkTheme();
    // (a friend's challenge: its stage or Daily at once, for a new player too; their first map comes after it)
    if (CH) Tel.ev('chopen');
    if (PREVIEW_PLAY && MISSIONS[PREVIEW_PLAY]) {
      this.save.ctlSeen = Math.max(this.save.ctlSeen || 0, 99);
      this.startMission(PREVIEW_PLAY, {});
      // (&strike fills the landmark 4 s into the battle: at once, it woke while the battle was still loading, and
      // the loading's long frames stuttered its opening; by then the swarm has come in, too)
      const M = this.mission;
      const arm = () => {
        if (this.mission !== M || !M.landmark) return;
        if (M.phase === 'play' && M.t >= 4) M.landmark.c = 1;
        else setTimeout(arm, 250);
      };
      if (params.has('strike')) arm();
      this.bootPending = true;
    } else if (CH && !skip && this.startChallenge(CH)) this.bootPending = true;
    else if (!this.save.seenIntro && !skip) this.startMission('E1', linkTheme ? { surge: true, def: { ...MISSIONS.E1, theme: linkTheme } } : { surge: true });
    // (a returning player's planet link: that planet's level, straight away)
    else if (!skip && this.link && this.linkPlay()) this.bootPending = true;
    else this.goOverworld(true);
    // ?source: a preview of the last stage, the return to the Source
    if (params.has('source')) setTimeout(() => this.overworld && this.overworld.enterSource(true), 700);
    this.cloud.init();
    // the hero's look built now, behind the loading screen, if it is slow to build (models.js prepareHero)
    try {
      prepareHero(this.save.hero, this.costumeOf(this.save.hero));
    } catch (e) { /* built at its first battle instead */ }

    const loading = document.getElementById('loading');
    loading.classList.add('gone');
    setTimeout(() => loading.remove(), 800);
    this.loop = this.loop.bind(this);
    requestAnimationFrame(this.loop);
    // if the phone drops the game's graphics (short of memory), save and come back rather than freeze
    this.renderer.domElement.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
      Tel.ev('ctx', true); // counted (the game's health): the page reloads in a moment
      try {
        this.saveNow();
        this.ui.toast('Restoring the graphics…', 3);
      } catch (err) { /* ignore */ }
      setTimeout(() => location.reload(), 1200);
    });
    // errors outside a frame (a button's handler, a promise) are reported too, if they come from the
    // game's own code (a browser add-on's errors are not ours to count)
    addEventListener('error', (ev) => {
      const file = ev.filename || '';
      if (!/\/src\/\w+\.js/.test(file)) return;
      Tel.err(String((ev.error && ev.error.message) || ev.message || 'error').slice(0, 140), (file.match(/(\w+\.js)/) || [])[1] + ':' + (ev.lineno || 0));
    });
    addEventListener('unhandledrejection', (ev) => {
      const r = ev.reason, st = (r && r.stack) || '';
      const at = (st.match(/\/src\/(\w+\.js)(?:\?[^:]*)?:(\d+)/) || []).slice(1, 3).join(':');
      if (at) Tel.err(String((r && r.message) || r).slice(0, 140), at);
    });
  }

  // Signs a player is lost on the maps (each counted once a day, see telemetry): five taps on
  // nothing within twenty seconds, or a world's card shut again within moments, three times in
  // forty seconds with no battle started between
  deadTap() {
    const now = performance.now();
    this._dead = (this._dead || []).filter((t) => now - t < 20000);
    this._dead.push(now);
    if (this._dead.length >= 5) Tel.ev('deadtap');
  }
  quickClose() {
    const now = performance.now();
    this._flips = (this._flips || []).filter((t) => now - t < 40000);
    this._flips.push(now);
    if (this._flips.length >= 3) Tel.ev('flip');
  }

  // ------------------------------------------------------------ sizing & quality
  resize() {
    const w = this.root.clientWidth || window.innerWidth;
    const h = this.root.clientHeight || window.innerHeight;
    // (2x at most, on a 3x phone too: at 2.5x the iPhone fell to 52–56 fps in a busy fight and
    // stepped itself down to Medium, softer than before; measured 2026-12-04)
    const dpr = Math.min(window.devicePixelRatio || 1, QUALITY[this.quality].dpr) * (this.dprScale || 1);
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(w, h, false);
    this.composer.setPixelRatio(dpr);
    // the glow pass draws the scene into a buffer of its own, which the canvas' antialias never
    // reached: every edge and thin line (shells, grids, roads, the dome rim) stair-stepped and broke
    // into dashes. On a computer that buffer now smooths them itself (2x on a sharp screen, where the
    // steps are finer); phones stay as they were, as the canvas does
    const samples = this.isMobile ? 0 : dpr > 1.5 ? 2 : 4;
    for (const rt of [this.composer.renderTarget1, this.composer.renderTarget2]) {
      if (rt.samples === samples) continue;
      rt.samples = samples;
      rt.dispose();
    }
    this.composer.setSize(w, h);
    // (the glow works at half the drawing size on every device: the composer sets that itself)
    this.w = w;
    this.h = h;
    if (this.mission) {
      this.mission.resize(w, h);
      this.ui.ultCue(this.mission); // the "ready" sign picks its size again (a phone turned, a window narrowed)
    }
    if (this.overworld) this.overworld.resize(w, h);
  }
  setQuality(q) {
    this.quality = q;
    this.resize();
    if (this.mission) this.mission.applyShadows(q === 'high' && !this.isMobile);
  }
  cycleQuality() {
    const order = ['auto', 'high', 'medium', 'low'];
    const cur = this.autoQuality ? 'auto' : this.quality;
    const next = order[(order.indexOf(cur) + 1) % order.length];
    this.autoQuality = next === 'auto';
    this.save.quality = next;
    Save.save();
    this.setQuality(next === 'auto' ? (this.isMobile ? phoneStart() : 'high') : next);
  }
  qualityLabel() {
    return this.autoQuality ? 'Auto (' + QUALITY[this.quality].label + ')' : QUALITY[this.quality].label;
  }
  // Automatic quality. On phones the internal resolution adapts first (every 1.5 s: below
  // 50 fps it steps down, down to 60%; with room to spare it climbs back), and only when the
  // lowest resolution is still slow does the glow switch off. Computers (twice running under 50 fps, read
  // every 3 s) step High to Medium, then the resolution to 86%, then the glow off.
  perf(dt) {
    if (!this.autoQuality || (this.mode === 'mission' && this.paused) || document.hidden) return;
    // The Astral Vault (its wormhole in and out, its board) is not the battle: its frames never count,
    // nor the first moments back, or one visit lowered the sharpness for the rest of the stage
    const V = this.mode === 'mission' && this.mission && this.mission.vault;
    if (V && V.frozen) {
      this.perfT = this.perfSum = this.perfN = 0;
      this.perfHold = performance.now() + 2000;
      return;
    }
    if (this.perfHold && performance.now() < this.perfHold) return;
    // (a phone that earned High in battle takes it here, away from the fight)
    if (this.wantHigh && this.mode !== 'mission') {
      this.wantHigh = false;
      this.dprScale = 1;
      this.setQuality('high');
    }
    this.perfSum += dt;
    this.perfN++;
    this.perfT += dt;
    if (this.perfT >= (this.isMobile ? 1.5 : 3)) {
      const fps = this.perfN / this.perfSum;
      if (!this.isMobile && fps >= 50) this.slowRuns = 0; // (computers step down only after two slow readings running)
      if (this.isMobile) {
        if (fps < 50) {
          this.goodWins = 0;
          this.highWins = this.highGood = 0;
          // slow again soon after climbing: that step was too far, so wait longer before the next
          // climb (each bounce doubles the wait), so the sharpness does not keep stepping up and down
          if (performance.now() - (this.climbedAt || -1e9) < 6000) this.bounces = Math.min(4, (this.bounces || 0) + 1);
          if (this.quality === 'high') {
            // High was too much after all (a hot phone, a heavy moment): Medium at once, remembered
            this.setQuality('medium');
            phoneSet(PH, 'no');
            phoneSet(PH + '.slow', String(phoneSlow() + 1));
          } else if (this.dprScale > 0.62) {
            this.dprScale = Math.max(0.6, this.dprScale - 0.12);
            this.resize();
          } else if (this.quality !== 'low') {
            this.setQuality(this.quality === 'high' ? 'medium' : 'low');
            this.dprScale = 0.85;
            this.resize();
          }
        } else if (fps > 57 && this.dprScale < 1) {
          // climb back only after a steady stretch, so it does not see-saw
          this.goodWins = (this.goodWins || 0) + 1;
          if (this.goodWins >= 3 * 2 ** (this.bounces || 0)) {
            this.goodWins = 0;
            this.climbedAt = performance.now();
            this.dprScale = Math.min(1, this.dprScale + 0.08);
            this.resize();
          }
        } else {
          this.goodWins = 0;
          // full sharpness and smooth in battle: a minute of it on Medium earns High (taken on the
          // map); a minute of it on High tells this device to start on High next time
          if (fps > 57 && this.mode === 'mission' && this.dprScale >= 1) {
            if (this.quality === 'medium' && phoneSlow() < 2 && ++this.highWins >= 40) {
              this.highWins = 0;
              this.wantHigh = true;
            }
            if (this.quality === 'high' && ++this.highGood >= 40) {
              this.highGood = 0;
              phoneSet(PH, 'ok');
            }
          }
        }
      } else if (fps < 50 && ++this.slowRuns < 2) {
        // (one slow reading is not enough: a start-up hitch or two can pull 3 s under 50 on a good computer)
        this.fastWins = 0;
      } else if (fps < 50) {
        // (a computer under 50 fps twice running: in Dec 2026 most computers ran their battles at 30 to 50,
        // which the old line at 38 never caught. High to Medium first (no shadows, 1.5x at most), then the
        // resolution to 86%, then the glow off at full sharpness, and only then 86% again: the glow and a
        // sharp picture are most of the look. No step builds a shader: the worst frame of one was 64 ms)
        this.fastWins = 0;
        this.slowRuns = 0;
        this.slowAt = this.slowAt || {};
        this.perfHold = performance.now() + 1500; // (the step's own hitch is not the next reading)
        if (this.quality === 'high') {
          this.slowAt.high = (this.slowAt.high || 0) + 1;
          this.setQuality('medium');
        } else if (this.dprScale > 0.9) {
          this.slowAt.res = (this.slowAt.res || 0) + 1;
          this.dprScale = 0.86;
          this.resize();
        } else if (this.quality === 'medium') {
          this.slowAt.medium = (this.slowAt.medium || 0) + 1;
          this.dprScale = 1;
          this.setQuality('low');
        }
      } else if (fps > 55 && this.dprScale < 1 && this.mode !== 'mission' && ((this.slowAt && this.slowAt.res) || 0) < 2) {
        // (smooth away from battle, a window that was only covered for a while: full sharpness back first)
        this.fastWins = (this.fastWins || 0) + 1;
        if (this.fastWins >= 4) {
          this.fastWins = 0;
          this.dprScale = 1;
          this.resize();
        }
      } else if (fps > 55 && this.quality !== 'high' && this.mode !== 'mission') {
        // a computer that was only busy for a while (a window behind others, another heavy tab)
        // climbs back after a smooth stretch, unless the level above has been slow twice
        // (only between battles: changing level mid-fight would stall a frame)
        const up = this.quality === 'low' ? 'medium' : 'high';
        this.fastWins = (this.fastWins || 0) + 1;
        if (this.fastWins >= 4 && ((this.slowAt && this.slowAt[up]) || 0) < 2) {
          this.fastWins = 0;
          this.setQuality(up);
        }
      } else this.fastWins = 0;
      this.perfT = this.perfSum = this.perfN = 0;
    }
  }

  // ------------------------------------------------------------ loop
  loop(now) {
    requestAnimationFrame(this.loop);
    // a slow frame (a busy phone) is caught up in steps of at most 1/30 s, so the game never
    // drops into slow motion; only a long stall (a tab in the background) is cut short
    const raw = now - this.clockLast;
    const dt = Math.min(raw / 1000, 0.1);
    this.clockLast = now;
    if (dt <= 0) return;
    this.health(raw, now);
    this.keepPrograms();
    // (the automatic quality first: a resize clears the canvas, so it must come before this
    // frame is drawn, never after it, or the screen shows one blank frame: a flicker)
    this.perf(Math.min(dt, 1 / 20));
    this.frame(dt);
    this.heroPrep(dt);
    // the optional frame-rate readout (Settings: Show FPS)
    if (this.save.showFps) {
      this.fpsN = (this.fpsN || 0) + 1;
      this.fpsT = (this.fpsT || 0) + dt;
      if (this.fpsT >= 0.5) {
        const el = document.getElementById('fpsMeter');
        if (el) el.textContent = Math.round(this.fpsN / this.fpsT) + ' fps · ' + QUALITY[this.quality].label + (this.dprScale < 1 ? ' · res ' + Math.round(this.dprScale * 100) + '%' : '');
        this.fpsN = this.fpsT = 0;
      }
    }
  }
  // what the map is built from (overworld.js keepable, goOverworld): the kept map is shown again only while this is
  // the same (the stars on its labels, its light and its stage pins are brought up to date as it comes back)
  mapSig() {
    const S = this.save;
    return [WORLDS.map((w) => (w.open ? 1 : w.next ? 2 : 0)).join(''), Object.keys(LIBERATED_BY).filter((k) => (S.stars[LIBERATED_BY[k]] || 0) > 0).join(','),
      (S.landed || []).length, (S.charted || []).length, (S.signals || []).length, S.rose || 0, this.quality, this.autoQuality ? 1 : 0].join('|');
  }

  // Compiled shaders are kept for the visit: the map and every battle are built afresh each time, and three.js
  // deleted a shader the moment its last material was disposed, so going back to the map rebuilt its 51 shaders
  // (about 0.4 s on a PC, much more on a phone) and every battle its own. Holding one extra use on each program
  // keeps it in three's cache, where the next material with the same key takes it at once. (At most PROGRAM_KEEP:
  // a long visit through every world cannot grow it without end; past that, shaders come and go as before)
  keepPrograms() {
    const P = this.renderer.info.programs;
    if (!P || P.length === this._progN) return;
    this._progN = P.length;
    for (const p of P) {
      if (p.__kept || (this._kept || 0) >= PROGRAM_KEEP) continue;
      p.__kept = true;
      p.usedTimes++;
      this._kept = (this._kept || 0) + 1;
    }
  }

  // The game's health, counted (once a day each, see telemetry): a freeze (a frame over a quarter of
  // a second; not the first seconds of loading, nor the frame after the game was in the background),
  // five of them in one visit, and in battle the frame rate a run settles at, once it has run a minute
  // (under 30, 30 to 50, 50 and up). Only the counts leave the game.
  health(raw, now) {
    if (document.hidden) {
      this._hiddenAt = now;
      return;
    }
    if (raw > 250 && now > 6000 && now - (this._hiddenAt || -1e9) > 1500) {
      this._stalls = (this._stalls || 0) + 1;
      Tel.ev('stall');
      if (this._stalls === 5) Tel.ev('stall5');
    }
    const m = this.mission;
    if (this.mode === 'mission' && m && !this.paused && m.phase === 'play' && raw < 1000) {
      this._runF = (this._runF || 0) + 1;
      this._runT = (this._runT || 0) + raw / 1000;
      if (!m.fpsSent && m.t >= 60 && this._runT > 20) {
        m.fpsSent = true;
        const fps = this._runF / this._runT;
        Tel.ev(fps < 30 ? 'fps1' : fps < 50 ? 'fps2' : 'fps3');
      }
    }
  }
  frame(dt) {
    // (a battle whose shaders are still being built in the background: nothing moves or is drawn yet)
    if (this.warming && this.mode === 'mission') return;
    try {
      let left = dt;
      while (left > 1e-4) {
        const s = Math.min(left, 1 / 30);
        this.update(s);
        left -= s;
      }
    } catch (e) {
      this.reportError(e);
    }
    try {
      this.render();
    } catch (e) {
      this.reportError(e);
    }
  }

  // An error in one frame must not freeze the game (before, it stopped every frame from being
  // drawn: a frozen picture). It is shown once, briefly, so it can be screenshot and sent in.
  reportError(e) {
    const msg = String((e && e.message) || e).slice(0, 140);
    this._errSeen = this._errSeen || new Set();
    if (this._errSeen.has(msg)) return;
    this._errSeen.add(msg);
    console.error(e);
    const at = (((e && e.stack) || '').match(/([a-z]+\.js)(?:\?[^:]*)?:(\d+)/i) || []).slice(1, 3).join(':');
    Tel.err(msg, at); // and reported (counted per error per day, see the health page)
    const esc = (s) => s.replace(/[&<>]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[ch]);
    try {
      this.ui.toast(`Something went wrong (${esc(msg)}${at ? ' · ' + at : ''}). The game carried on; if it happens again, a screenshot of this helps.`, 7);
    } catch (err) { /* ignore */ }
  }
  // a ripple across the screen (x, y from 0 to 1, from the bottom left)
  ripple(x = 0.5, y = 0.5) {
    this.rip = { t: 0, dur: 1.15 };
    const u = this.ripplePass.uniforms;
    u.uC.value.set(x, y);
    u.uAsp.value = this.w && this.h ? this.w / this.h : 1;
    this.ripplePass.enabled = true;
  }

  update(dt) {
    if (this.rip) {
      this.rip.t += dt;
      this.ripplePass.uniforms.uK.value = Math.min(1, this.rip.t / this.rip.dur);
      if (this.rip.t >= this.rip.dur) {
        this.rip = null;
        this.ripplePass.enabled = false;
      }
    }
    if (this.mode === 'overworld' && this.overworld) {
      this.overworld.update(dt);
      // the stage chosen on the map: its ground is painted ahead, a little each frame, so its
      // battle starts without that pause
      if (this.selMission !== this._preSel) {
        this._preSel = this.selMission;
        this.prepStage(this.selMission);
      }
      // two minutes on the maps this visit without starting a battle (counted: a player may be lost)
      if (!this.playedVisit) {
        this.mapTime = (this.mapTime || 0) + dt;
        if (this.mapTime > 120 && !this.map2mSent) {
          this.map2mSent = true;
          Tel.ev('map2m');
        }
      }
    }
    if (this.mode === 'mission' && this.mission) {
      const m = this.mission;
      // (in the Astral Vault the battle, its level-ups and its chests all wait)
      if (!this.paused && !(m.vault && m.vault.frozen)) {
        // Game pace: Quick (×1.25) and Swift (×1.5) run the whole battle faster. A live room runs at
        // Normal for everyone: in a co-op raid a faster player would strike the shared boss more often
        m.update(dt * (m.room ? 1 : this.save.pace || 1));
        // the first minute, step by step (where new players stop is the question): 30 seconds in,
        // then a full minute
        if (!m.s30 && m.t >= 30 && !m.lab) {
          m.s30 = true;
          Tel.ev('s30');
        }
        if (!m.min1 && m.t >= 60 && !m.lab) {
          m.min1 = true;
          Tel.ev('min1');
        }
        this.controlTips(m);
        if (m.chestsPending > 0 && m.phase === 'play') {
          // let the slow-motion pillar play before the reveal (real time)
          m.chestWait = (m.chestWait || 0) + dt;
          if (m.chestWait > 0.6) {
            m.chestWait = 0;
            this.openChest();
          }
        } else if (m.pendingLevels > 0 && m.phase === 'play' && (this.save.autoPick || m.lvlVisit || m.t - (m.lvlAt ?? -99) >= 12 || m.pendingLevels >= 3)) this.openLevelUp();
        if (m.done && !this.resultsShown) this.missionEnd(m.done);
      }
      this.ui.updateHUD(m);
      this.ui.updateFloaters(this.paused ? null : m);
    }
  }
  render() {
    // inside the dome the map has its own scene and camera
    const ow = this.overworld;
    const view = this.mode === 'mission' ? this.mission : ow && ow.inSource ? ow.source : ow && ow.inHeart ? ow.heart : ow && ow.inWorld ? ow.worldMap : ow && ow.inside ? ow.inner : ow;
    if (!view) return;
    // (the vault's board covers the whole screen: the frozen battle under it is not drawn at all)
    if (this.mode === 'mission' && this.mission.vault && this.mission.vault.frozen && this.mission.vault.boardOn) return;
    // The low setting skips the glow. Every setting draws the same way (into the composer, then
    // its output pass): drawing straight to the screen came out less than half as bright on the
    // map (its many glowing layers add up differently there), so every switch to or from Low made
    // the whole screen jump in brightness. And when the automatic quality turns the glow off or
    // on, it fades over a moment rather than switching at once.
    const want = QUALITY[this.quality].bloom ? 1 : 0, now = performance.now();
    const fdt = Math.min(0.1, (now - (this.bloomAt || now)) / 1000);
    this.bloomAt = now;
    this.bloomK = this.bloomK === undefined ? want : want > this.bloomK ? Math.min(want, this.bloomK + fdt * 1.4) : Math.max(want, this.bloomK - fdt * 1.4);
    if (this.mode !== 'mission') {
      // (the map follows the Glow setting too: half on Soft, half again more on Full)
      this.bloom.strength = 0.6 * ({ soft: 0.5, balanced: 1, full: 1.5 }[this.save.glow] ?? 1);
      this.bloom.threshold = 1.05;
      this.bloom.radius = this.save.glow === 'full' ? 0.4 : 0.22;
      this.renderer.toneMappingExposure = 1;
    }
    // (no glow at all, as on Soft in battle: its passes are not drawn either)
    this.bloom.enabled = this.bloomK > 0.001 && this.bloom.strength > 0.001;
    this.renderPass.scene = view.scene;
    this.renderPass.camera = view.camera;
    const s0 = this.bloom.strength;
    this.bloom.strength = s0 * this.bloomK;
    this.composer.render();
    this.bloom.strength = s0;
  }

  // ------------------------------------------------------------ input hooks
  acceptsMove() {
    return this.mode === 'mission' && !this.paused;
  }
  onKey(code) {
    if (this.mode !== 'mission') return;
    // (the controls card in a first battle says "press any key to close", and Esc is the key most computer
    // players press for that: it only closes the card, and no longer opens the pause menu, whose first
    // button is Leave mission (Dec 2026: 14 of 23 new computer players left their first battle from that menu)
    const cc = document.getElementById('ctlCard');
    if (cc && cc.classList.contains('on') && (code === 'Escape' || code === 'KeyP')) return;
    const lv = document.getElementById('lvlup');
    if (!lv.classList.contains('hidden')) {
      const n = { Digit1: 0, Digit2: 1, Digit3: 2, Numpad1: 0, Numpad2: 1, Numpad3: 2 }[code];
      const cards = lv.querySelectorAll('.card');
      if (n !== undefined && cards[n]) cards[n].click();
      if (code === 'KeyR' && !lv.classList.contains('first')) document.getElementById('lvReroll').click();
      return;
    }
    const ch = document.getElementById('chest');
    if (!ch.classList.contains('hidden')) {
      if (code === 'Space' || code === 'Enter') {
        const ok = document.getElementById('chestOk');
        if (!ok.classList.contains('hidden')) ok.click();
      }
      return;
    }
    if (code === 'Space') this.useUlt();
    if ((code === 'ShiftLeft' || code === 'ShiftRight') && this.mission && !this.paused) this.mission.dash();
    if (code === 'KeyE' && this.mission && !this.paused) this.mission.gather();
    if (code === 'Escape' || code === 'KeyP') this.pause(!this.paused);
  }
  // a move the player has not found yet is pointed out once, at the moment it would help
  controlTips(m) {
    if (m.phase !== 'play' || m.cine) return;
    const T = this.save.tipsDone || (this.save.tipsDone = {}), touch = this.isMobile;
    if (m.ult >= 1) {
      if (m.ultFullAt == null) m.ultFullAt = m.t;
    } else m.ultFullAt = null;
    if (m.tipAt != null && m.t - m.tipAt < 15) return; // one at a time
    let msg = '', k = '';
    if (!T.step && m.t > 20) {
      // (its own key: players who knew the old Dash hear once what the Light Step does now)
      k = 'step';
      msg = touch ? 'Tip: tap <b>STEP</b> (or double-tap the screen) to streak through the swarm as light: it burns and slows them' : 'Tip: press <b>Shift</b> to Light Step through the swarm: it burns and slows them';
    } else if (!T.gather && m.t > 40 && !m.gatherMax && m.pickups.length > 25) {
      k = 'gather';
      msg = touch ? 'Tip: tap <b>GATHER</b> to call every gem on screen to you' : 'Tip: press <b>E</b> to Gather every gem on screen to you';
    } else if (!T.ult && !this.save.autoUlt && m.ultFullAt != null && m.t - m.ultFullAt > 8) {
      k = 'ult';
      msg = touch ? 'Tip: your <b>' + (m.heroDef.ultLabel || 'ultimate') + '</b> is ready: tap the big glowing button' : 'Tip: <b>' + (m.heroDef.ultLabel || 'ultimate') + '</b> is ready: press <b>Space</b> (or double right-click)';
    }
    if (!k) return;
    T[k] = 1;
    m.tipAt = m.t;
    Save.save();
    this.ui.tip(msg, 5);
  }

  useUlt() {
    if (this.mission && !this.paused) return this.mission.useUlt();
    return false;
  }
  flash(k) {
    const f = document.getElementById('flash');
    f.style.transition = 'none';
    f.style.opacity = String(Math.min(1, k));
    void f.offsetWidth;
    f.style.transition = 'opacity 0.9s ease-out';
    f.style.opacity = '0';
  }

  // ------------------------------------------------------------ flow
  // a stage's ground (shape and painted detail) and its foes' shapes made ahead, a few milliseconds at
  // a time, so its battle starts without the pause of making them (about 1.5 s on a phone the first
  // time a world is played in a visit)
  prepStage(id) {
    const d = MISSIONS[id], th = d && THEMES[d.theme];
    if (!th) return;
    preArena(th, ARENA_R);
    preFoes(d.world);
  }

  // a new player's welcome gift: rubies, once, the first time they reach the map (three runs or fewer;
  // kept with the other one-time rubies, so another device's copy cannot claim it again)
  welcomeGift() {
    const S = this.save;
    if ((S.runs || 0) > 3 || S.rubyClaims.includes('welcome')) return;
    this.welcomedNow = true; // (the day's gift waits for the next visit to the map)
    S.rubyClaims.push('welcome');
    S.rubies += RUBY.welcome;
    this.saveNow();
    this.ui.rubyCount();
    setTimeout(() => this.mode === 'overworld' && this.ui.toast(`🎁 <b>Welcome gift: ${RUBY.welcome} ♦</b> · rubies buy heroes and looks in the Store`, 6), 1800);
  }

  // the daily gift: the first time on the map each UTC day (once the first stage is won, and not on the
  // visit that paid the welcome gift), its calendar of seven a moment after the map settles
  dailyGift() {
    const S = this.save;
    if (!((S.stars.E1 || 0) > 0) || this.welcomedNow || S.login.day === utcDay()) return;
    clearTimeout(this.giftT);
    const tryShow = () => {
      if (this.mode !== 'overworld' || S.login.day === utcDay()) return;
      // (not over the story film or the Source: it waits until the map is back)
      if (this.overworld && this.overworld.inSource) {
        this.giftT = setTimeout(tryShow, 1500);
        return;
      }
      // (not over another window: it waits for the next visit)
      if (document.querySelector('#ui .layer.modal:not(.hidden)')) return;
      this.ui.showDailyGift();
    };
    this.giftT = setTimeout(tryShow, 2200);
  }
  claimDailyGift() {
    const S = this.save, day = utcDay();
    if (S.login.day === day) return null;
    const n = S.login.n || 0, G = LOGIN_GIFTS[n];
    S.crystals += G.cry || 0;
    S.rubies += G.rub || 0;
    S.login = { day, n: (n + 1) % LOGIN_GIFTS.length };
    this.saveNow();
    this.ui.rubyCount();
    if (this.ui.cryCount) this.ui.cryCount();
    return G;
  }

  // the Weapon Lab, set in a stage's arena (lab.js): no difficulty, no Ascension, nothing counted
  startLab(id) {
    this.startMission(id, { def: labDef(id), lab: true, diff: 0, asc: 0 });
    // (the first time: what the Lab is, in a few lines)
    if (!this.save.tips.lab) setTimeout(() => this.mode === 'mission' && this.mission && this.mission.lab && this.ui.guideCard('lab'), 900);
  }

  // the costume a hero wears (if it is the player's), as the battle reads it (mission.js)
  costumeOf(id) {
    const S = this.save, cid = S.costume && S.costume[id];
    return cid && S.costumes.includes(cid) && COSTUMES[cid] && COSTUMES[cid].hero === id ? COSTUMES[cid] : null;
  }

  // On the map, the look of the hero (and costume) the player has picked is built a little at a time, a few ms a
  // frame, if it is not built yet (models.js heroPrepSteps), so the next battle does not wait half a second for it
  // After it, the heroes of the players in a room (and the Arena's bots), queued by rooms.js (wantLooks): a phone shows
  // a friend remade only once that hero is built (models.js makeRoomHero)
  heroPrep(dt) {
    if (this.mode !== 'overworld') return;
    if (!this.prepGen) {
      this.prepT = (this.prepT || 0) + dt;
      if (this.prepT < 0.8) return;
      this.prepT = 0;
      try {
        this.prepGen = heroPrepSteps(this.save.hero, this.costumeOf(this.save.hero));
        while (!this.prepGen && this.lookQueue && this.lookQueue.length) this.prepGen = heroPrepSteps(this.lookQueue.shift());
      } catch (e) { this.prepGen = null; }
      if (!this.prepGen) return;
    }
    const t0 = performance.now();
    try {
      while (performance.now() - t0 < 5) {
        const r = this.prepGen.next();
        if (r.done) { this.prepGen = null; this.prepT = 0.8; break; } // (the next in the queue on the next frame)
        if (r.value === 'wait') break;
      }
    } catch (e) { this.prepGen = null; }
  }
  // heroes to build on the map ahead of a race (friends' and bots'); at most six kept waiting
  wantLooks(ids) {
    const Q = this.lookQueue || (this.lookQueue = []);
    for (const id of ids) if (id && !Q.includes(id) && !lookBuilt(id)) Q.push(id);
    if (Q.length > 6) Q.splice(0, Q.length - 6);
  }

  startMission(id, opts = {}) {
    this.prepGen = null; // (an unfinished look is dropped: the battle builds its own at once if it needs it)
    document.getElementById('keepNote')?.classList.remove('on');
    this.sfx.preloadVoices();
    if (this.overworld) {
      // (the map is kept for the way back, unless it was in one of its special views: overworld.js keepable)
      if (this.keptMap) this.keptMap.dispose();
      this.keptMap = null;
      if (this.overworld.keepable()) {
        this.overworld.suspend();
        this.keptMap = this.overworld;
        this.keptSig = this.mapSig();
      } else this.overworld.dispose();
      this.overworld = null;
    }
    if (this.mission) this.mission.dispose();
    this.ui.hideOverworld();
    this.selMission = id;
    // (a trial: one free run with a hero not yet unlocked; a challenge on a stage not reached yet: the
    // challenger's hero, lent for the run)
    const hero = opts.trialHero && HEROES[opts.trialHero] ? opts.trialHero : opts.lendHero && HEROES[opts.lendHero] ? opts.lendHero : this.save.heroes.includes(this.save.hero) ? this.save.hero : 'lyra';
    this.mode = 'mission';
    this.paused = false;
    this.resultsShown = false;
    if (MISSIONS[id].mode === 'endless') {
      opts.def = endlessDef(this.curses || []);
      opts.diff = 0;
    }
    if (MISSIONS[id].mode === 'daily') {
      opts.def = dailyDef(utcDay());
      opts.diff = 0; // the same for everyone
      Tel.ev('daily');
    }
    // (a star's trials play one way only: no difficulty, no Ascension)
    if (MISSIONS[id].inStar) {
      opts.diff = 0;
      opts.asc = 0;
    }
    // Ascension: a stage already won, played at the level chosen on its card (always on Normal)
    if (opts.asc === undefined && !MISSIONS[id].mode && !opts.trialHero) opts.asc = Math.min((this.selAsc || {})[id] || 0, this.ascOpen(id));
    // an event's stage: whether the run begins in the event's days (then a win counts for its reward, however late it ends)
    if (MISSIONS[id].mode === 'event') {
      const E = eventOf(id);
      opts.eventOn = !!(E && eventState(E).on);
    }
    if (opts.asc) {
      opts.diff = 0;
      Tel.ev('asc'); // (counted: players who play an Ascension)
    }
    if (opts.diff === undefined) opts.diff = Math.min(this.selDiff || 0, this.maxDiff(id));
    if (!opts.lab) Tel.ev('run');
    if (MISSIONS[id].world === 'venus') Tel.ev('venus'); // (counted: players who reach World IV)
    if (MISSIONS[id].world === 'maldek') Tel.ev('maldek'); // (and World V)
    if (MISSIONS[id].world === 'orion') Tel.ev('orion'); // (and World VI)
    if (MISSIONS[id].world === 'saturn') Tel.ev('saturn'); // (and World VII)
    if (MISSIONS[id].world === 'nibiru') Tel.ev('nibiru'); // (and World VIII)
    if (MISSIONS[id].inStar) Tel.ev('star'); // (and who go inside a star; the worker counts it once deployed)
    if (MISSIONS[id].trial) Tel.ev('lum'); // (and who play a sun's or moon's trial)
    // (a battle started this visit: the "lost on the maps" signs start over, the frame rate is the run's own)
    Tel.played();
    this.playedVisit = true;
    this._flips = [];
    this._runF = this._runT = 0;
    // (the website's live "who is where": the stage, hero and difficulty; the run as it stands is
    // added once this run exists, so a "Try again" never reports the last run's level)
    Tel.runInfo(null);
    Tel.where(id, hero, opts.diff || 0);
    // the Crystal Vault: the first run each day pays triple, later ones double
    if (MISSIONS[id].mode === 'vault') opts.cryMul = this.save.vaultDay === today() ? 2 : 3;
    this.mission = new Mission(this, id, hero, opts);
    this.mission.resize(this.w, this.h);
    const run = this.mission;
    // its shaders are built before its first frame; where the browser builds them in the background,
    // the battle holds still a moment for them (the screen keeps its last picture, at most 3 s)
    // rather than freezing on its first frame
    const warm = this.mission.warmUp();
    this.warming = !!warm;
    if (warm) {
      const done = () => {
        if (this.mission !== run) return;
        if (run.newShaders) run.warmShadows(); // (all built before, this visit: nothing to warm, mission.js warmUp)
        this.warming = false;
      };
      Promise.race([warm, new Promise((r) => setTimeout(r, 3000))]).then(done, done);
    }
    // (t and done stay in the game: they only tell a page closing mid-run whether it was the first minute)
    Tel.runInfo(() => (this.mission === run && this.mode === 'mission' ? { lv: run.level, k: run.kills, t: run.t, done: !!run.done } : null));
    this.ui.showHUD(this.mission);
    // the first three stages open with the controls, once the stage's name has been shown (the first battle opens them
    // itself once the flash's banner has gone: mission.js endSurge; at a fixed 9.8 s the two were on screen together)
    // (and after a challenge's or a trial's banner, which goes up at 1.8 s for about 3 s: one message at a time)
    if ((this.save.ctlSeen || 0) < 3 && !opts.surge) {
      const mm = this.mission;
      this.ui.whenFree(() => this.mission === mm && mm.phase === 'play' && this.ui.controlsCard(false), 2800);
    }
    const th = this.mission.def.theme;
    this.sfx.startPad(THEMES[th].pad || { giza: 55, ice: 49, atlantis: 41 }[th] || 55);
    // the ship waits at the world you fight on
    const w = WORLDS.find((x) => x.id === MISSIONS[id].world);
    // (the Moon rides with Earth and has no gate of its own: after a Moon stage the ship waits at Earth)
    if (w && w.open) this.shipAt = w.onEarth ? 'earth' : w.id;
    if (opts.trialHero) {
      const H = HEROES[opts.trialHero];
      setTimeout(() => this.mission === run && this.ui.banner(`TRIAL · ${H.name.toUpperCase()}`, 'One free run: it counts for crystals only', 3), opts.surge ? 9000 : 1800);
    }
    if (opts.challenge) {
      const C = opts.challenge;
      const sub = C.stale ? 'That Daily has ended: set a score on today’s and send it back'
        : (C.daily ? `Beat ${fmtInt(C.score)} points` : `Beat ${fmtTime(C.time)}`) + (C.early ? ` · ${DIFFS[C.diff].name} is not open to you there yet: crystals only` : C.locked ? ' · a stage further on: crystals only' : '');
      // (after the stage's name; in the first battle after the flash's banner, mission.js endSurge: one message at a time)
      const show = () => this.mission === run && this.ui.banner(`⚔ ${C.by.toUpperCase()}’S CHALLENGE`, sub, 3.2);
      if (opts.surge) run.afterFlash = show;
      else this.ui.whenFree(show, 1800);
    }
  }

  // A friend's challenge (challenge.js): its Daily (today's, if theirs has ended), or its stage at the same
  // difficulty. A stage not reached yet is played once as a challenge: crystals only, with the challenger's
  // hero lent for the run. A stage that is open is a normal run of it (your own hero, everything counts).
  startChallenge(c) {
    const S = this.save;
    // (an event's stage before its days: not yet; the game opens as usual, and says when)
    const EV = c.daily ? null : dawnOf(c.id);
    if (EV && eventState(EV).soon) {
      // (said on the map once it settles, after a new player's welcome gift; a first visit's first battle is left alone)
      const say = () => this.mode === 'overworld' && this.ui.toast(`☀ <b>${MISSIONS[c.id].name}</b> opens ${EV.fromText} · in ${leftText(eventState(EV).left)}`, 5);
      setTimeout(() => (this.welcomedNow ? setTimeout(say, 6500) : say()), 1500);
      return false;
    }
    Tel.ev('chplay');
    if (c.daily) {
      this.startMission('DAILY', { challenge: c.day === utcDay() ? { ...c } : { ...c, stale: true } });
      return true;
    }
    const M = MISSIONS[c.id];
    if (!M) return false;
    openWorlds(S.stars);
    const open = stageOpen(M, S.stars);
    // (a difficulty not opened on that stage yet, Hard before a clear or Nightmare before a Hard one: crystals only too)
    const early = open && (c.diff || 0) > this.maxDiff(c.id);
    const opts = { challenge: { ...c, locked: !open || early, early }, diff: c.diff || 0, asc: 0 };
    if (!open && c.hero) opts.lendHero = c.hero;
    // (a new player's link to the first stage: the journey's own first battle, with the time to beat)
    if (!S.seenIntro && c.id === 'E1' && !early) opts.surge = true;
    this.startMission(c.id, opts);
    return true;
  }
  // a challenge link for a run of this player's (Send it back, Challenge a friend, the Daily's Share)
  sendChallenge(c) {
    Tel.ev('chsend');
    const C = { ...c, by: this.boardName() };
    this.shareText(challengeText(C), challengeLink(C), 'Challenge link copied: send it to a friend', this.prepCard(c).file);
  }
  // the challenge's picture (chcard.js), drawn as soon as its button shows: a phone shares only from the tap
  // itself, and drawing takes a moment. (Kept for the last challenge only; a new name or run draws it again.)
  prepCard(c) {
    const C = { ...c, by: this.boardName() }, key = challengeLink(C) + (c.mods ? '.' + c.mods.join('') : '');
    if (this._card && this._card.key === key) return this._card;
    const card = (this._card = { key, file: null });
    const name = !c.daily && dawnOf(c.id) ? 'domeworlds-dawn.jpg' : 'domeworlds-challenge.jpg';
    drawChallengeCard(C, CLIP_V).then((b) => { if (b) card.file = new File([b], name, { type: 'image/jpeg' }); }, () => {});
    return card;
  }
  // a computer's way to the picture: saved as a file
  saveCard(c) {
    const card = this.prepCard(c), t0 = performance.now();
    const go = () => {
      if (!card.file) return performance.now() - t0 < 4000 ? setTimeout(go, 150) : this.ui.toast('Could not make the picture', 2);
      const a = document.createElement('a');
      a.href = URL.createObjectURL(card.file); a.download = card.file.name; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 5000);
      this.ui.toast('Picture saved: send it with the link', 2.5);
    };
    go();
  }
  // a message to share: the phone's share sheet (with the picture, when there is one and the phone can share it),
  // else copied
  shareText(text, url, copied = 'Copied: paste it anywhere', file = null) {
    if (navigator.share && this.isMobile) {
      // (beside a picture the link goes in the words: some apps keep only the words and the picture)
      if (file && navigator.canShare && navigator.canShare({ files: [file] })) navigator.share({ files: [file], text: url ? text + '\n' + url : text }).catch(() => {});
      else navigator.share(url ? { text, url } : { text }).catch(() => {});
      return;
    }
    const done = () => this.ui.toast(copied, 2.5);
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(url ? text + '\n' + url : text).then(done, () => this.ui.toast('Could not copy', 2));
    else this.ui.toast('Could not copy', 2);
  }

  // from the world map: cinematic dive, then start
  // the highest Ascension open on a stage: the one after the highest won, once the stage is won
  ascOpen(id) {
    const M = MISSIONS[id];
    if (!M || M.mode || M.trial || M.special || M.hidden || M.inStar || !((this.save.stars[id] || 0) > 0)) return 0;
    return Math.min(ASC_MAX, (this.save.asc[id] || 0) + 1);
  }

  launchMission(id) {
    // (an event's stage before its days: not yet, whatever led here)
    const E = MISSIONS[id] && MISSIONS[id].mode === 'event' ? eventOf(id) : null;
    if (E && eventState(E).soon) return this.ui.toast(`<b>${MISSIONS[id].name}</b> opens ${E.fromText}`, 3);
    if (this.overworld && !this.overworld.launching) this.overworld.launch(id, () => this.startMission(id));
    else if (!this.overworld) this.startMission(id);
  }

  // A hero not yet unlocked can be tried: one free run a day for each, on any stage that is open.
  // The run counts for crystals only (no stars, no rubies, no board, no goals).
  trialReady(heroId) {
    return !this.save.heroes.includes(heroId) && this.save.trials[heroId] !== utcDay();
  }
  trialStage() {
    const M = MISSIONS[this.selMission];
    return M && !M.mode && stageOpen(M, this.save.stars) ? this.selMission : null;
  }
  launchTrial(heroId) {
    const id = this.trialStage();
    if (!id || !this.trialReady(heroId)) return false;
    this.save.trials[heroId] = utcDay();
    Save.save();
    Tel.ev('trial'); // (counted: how many players try a hero before they have one)
    const go = () => this.startMission(id, { trialHero: heroId });
    if (this.overworld && !this.overworld.launching) this.overworld.launch(id, go);
    else if (!this.overworld) go();
    return true;
  }
  // a panic stage left by Flee: the crystals carried out are kept, the run counts, no stars and no
  // revive; the mastery of the hero who walked in grows a little
  fleeMission(r) {
    this.resultsShown = true;
    this.paused = true;
    const S = this.save, M = MISSIONS[r.id], hero = this.mission && this.mission.heroDef;
    S.runs++;
    S.crystals += r.crystals;
    S.lastSeen = Date.now();
    if (hero) S.mastery = { ...(S.mastery || {}), [hero.id]: ((S.mastery || {})[hero.id] || 0) + Math.round(runXp({ ...r, won: false }, M) / 2) };
    Save.save();
    r.badges = [`YOU ESCAPED · ${r.crystals} ◆ CARRIED OUT`];
    const actions = [{ label: 'Try again', fn: () => this.launchMission(r.id) }, { label: 'World map', primary: true, fn: () => this.goOverworld() }];
    this.ui.showResults(r, actions, { title: 'YOU ESCAPED', cls: 'lose', sub: `${M.name} · ${r.reason}`, noStars: true });
  }

  // a trial's end: its crystals, and the way to keep the hero
  finishTrial(r) {
    this.resultsShown = true;
    this.paused = true;
    const S = this.save, H = HEROES[this.mission.opts.trialHero];
    S.runs++;
    S.crystals += r.crystals;
    if (r.won) Tel.ev('win');
    S.lastSeen = Date.now();
    Save.save();
    const left = this.ui.unlockLeft(H);
    const actions = [], can = !!H.price && S.rubies >= H.price;
    if (can) {
      actions.push({ label: `Unlock ${H.name} · ♦${H.price}`, primary: true, fn: () => {
        const res = Store.buyWithRubies(this, 'hero', H.id);
        if (res.ok) {
          this.selectHero(H.id);
          this.sfx.play('rare');
          setTimeout(() => this.ui.toast(`<b>${H.name}</b> joins you ✓`, 3.5), 400);
        } else this.ui.toast(res.why, 3);
        this.goOverworld();
      } });
    }
    actions.push({ label: 'World map', primary: !can, fn: () => this.goOverworld() });
    const opts = { title: 'TRIAL RUN', cls: r.won ? 'win' : 'lose', sub: `${H.name} · ${MISSIONS[r.id].name}`, noStars: true,
      tip: `Unlock ${H.name}: ${left}${H.price ? `, or ♦${H.price} (you have ♦${S.rubies})` : ''}` };
    r.badges = ['TRIAL · CRYSTALS ONLY'];
    this.showHaul(() => this.ui.showResults(r, actions, opts));
  }

  saveNow() {
    Save.save();
  }

  // the save was replaced by a merge (save code or account): refresh what is on screen
  onSaveReplaced() {
    this.sfx.setMuted(this.save.muted);
    this.sfx.setVolumes(this.save.musicVol, this.save.sfxVol, this.save.voiceVol);
    if (this.sfx.style !== this.save.musicStyle) this.sfx.setStyle(this.save.musicStyle);
    if (this.mode === 'overworld' && this.overworld && !this.overworld.trip && !this.overworld.flight) {
      const sel = this.overworld.sel;
      this.goOverworld();
      if (sel && sel !== 'earth') this.overworld.select(sel);
    }
  }

  // highest difficulty unlocked for a mission: Hard after a clear, Nightmare after a Hard clear
  maxDiff(id) {
    const S = this.save;
    const cleared = (S.diffs && S.diffs[id]) || ((S.stars[id] || 0) > 0 ? 1 : 0);
    return Math.min(2, cleared);
  }

  openLevelUp() {
    const m = this.mission;
    if (this.save.autoPick) {
      // auto-pick (like Vampire Survivors' option): no pause, just a popup
      const c = m.autoChoose(m.rollChoices());
      m.applyChoice(c);
      const info = this.ui.cardInfo(c, m);
      this.ui.autoGain(`<b>${info.icon}</b> ${info.name} <em>${c.kind === 'evo' ? 'EVOLVED!' : info.tag}</em>`, info.color);
      this.sfx.play(c.kind === 'evo' ? 'evolve' : 'level');
      Tel.ev('lvl1');
      return;
    }
    // one visit can hold several picks in a row ("1 of 2"), then the fight goes on
    if (!m.lvlVisit) {
      m.lvlVisit = true;
      m.lvlAt = m.t;
      m.lvlTotal = m.pendingLevels;
      m.lvlIdx = 0;
    }
    m.lvlIdx++;
    const done = () => {
      if (m.pendingLevels <= 0) m.lvlVisit = false;
    };
    this.paused = true;
    this.input.release();
    this.sfx.play('level');
    this.ui.showLevelUp(m.rollChoices(), {
      count: m.lvlTotal > 1 ? `${m.lvlIdx} of ${m.lvlTotal}` : '',
      pick: (c) => {
        m.applyChoice(c);
        done();
        this.paused = false;
        Tel.ev('lvl1'); // a level-up chosen (counted once a day: the first one is what matters)
      },
      reroll: () => m.reroll(),
      banish: (c) => m.banish(c),
      skip: () => {
        m.skip();
        done();
        this.paused = false;
      },
    }, m);
  }

  // a chest never stops the fight: its upgrades land at once with small popups, and the
  // full chest show plays once at the end of the run with everything found
  openChest() {
    const m = this.mission;
    const res = m.openChest();
    const h = (m.haul = m.haul || { rewards: [], cry: 0, chests: 0 });
    h.rewards.push(...res.rewards);
    h.cry += res.cry;
    h.chests++;
    // one small line per chest: what it gave, as icons
    const icons = res.rewards.map((c) => {
      const info = this.ui.cardInfo(c, m);
      return `<span style="color:${info.color}">${info.icon}</span>`;
    }).join(' ');
    const evo = res.rewards.some((c) => c.kind === 'evo');
    this.ui.autoGain(`<b>✧</b> ${evo ? 'EVOLVED!' : 'Treasure'} ${icons} <em>+${res.cry} ◆</em>`, evo ? '#ffc94d' : '#ffd27a');
    this.sfx.play('burst');
  }

  // the end of a run: the treasure found along the way, opened in one show
  showHaul(then) {
    const m = this.mission, h = m && m.haul;
    if (!h || !h.rewards.length) return then();
    this.ui.cine(false); // the stage's closing letterbox would cover the top and bottom of the show
    // one card per weapon or power, at the highest level it reached; evolutions first
    const best = new Map();
    for (const c of h.rewards) best.set((c.kind === 'evo' ? 'e' : c.kind) + c.id, c);
    const rewards = [...best.values()].sort((a, b) => (b.kind === 'evo') - (a.kind === 'evo')).slice(0, 8);
    const count = h.rewards.length;
    const title = h.chests > 1 ? `${h.chests} TREASURES FOUND!` : null;
    this.input.release();
    this.ui.showChest({ rewards, cry: h.cry, count }, m, then, { title });
    this.sfx.announce('treasure', 5);
  }

  pause(v) {
    if (this.mode !== 'mission' || this.resultsShown) return;
    if (!document.getElementById('lvlup').classList.contains('hidden')) return;
    if (!document.getElementById('chest').classList.contains('hidden')) return;
    this.paused = v;
    this.input.release();
    this.ui.showPause(v);
  }

  quitMission() {
    // left a run before its first minute (the funnel's "quit early")
    const m = this.mission;
    if (m && !m.done && m.t < 60 && !m.lab) Tel.ev('quit1');
    this.ui.showPause(false);
    this.goOverworld();
  }

  missionEnd(r) {
    // (a panic stage fled: its own ending, no revive)
    if (r.fled) return this.fleeMission(r);
    // (a live room: the score goes to the room, and the room's podium follows)
    if (this.mission && this.mission.room) return this.rooms.localEnd(r);
    this.resultsShown = true;
    this.paused = true;
    const m = this.mission;
    if (MISSIONS[r.id].mode !== 'daily' && MISSIONS[r.id].mode !== 'endless') this.sfx.announce(r.won ? (m.hurtCount ? 'win' : 'flawless') : 'lose', 9);
    // one second chance per mission (the natural slot for a rewarded ad later)
    if (!r.won && !m.revived) {
      this.ui.showResults(r, [
        { label: 'Revive ❤', primary: true, fn: () => {
          m.revive();
          this.resultsShown = false;
          this.paused = false;
        } },
        { label: 'Give up', fn: () => this.finishMission(r) },
      ], { title: 'YOUR LIGHT FADES', sub: 'Rise again with 60% health · once per mission' });
      return;
    }
    this.finishMission(r);
  }

  finishMission(r) {
    if (this.mission && this.mission.opts.challenge && this.mission.opts.challenge.locked) return this.finishChallengeRun(r);
    if (this.mission && this.mission.opts.trialHero) return this.finishTrial(r);
    if (this.mission && this.mission.opts.preview) return this.finishPreview(r);
    this.resultsShown = true;
    this.paused = true;
    const S = this.save;
    S.runs++;
    const M = MISSIONS[r.id];
    if (r.won) Tel.ev('win');
    else if ((r.time || 0) < 60) Tel.ev('die1'); // lost inside the first minute
    if (r.won && M.inStar) Tel.ev('starwin');
    if (r.won && M.trial) Tel.ev('lumwin');
    // the Daily Challenge: today's best, the streak, and about one crystal per 40 points
    const daily = M.mode === 'daily' ? this.dailyResult(r) : null;
    // an event's stage won in a run begun in its days: its time goes on the event's board (the stage's own, kept as the event ends)
    const evBoard = r.won && M.mode === 'event' && !!(this.mission && this.mission.opts.eventOn);
    if (daily) r.crystals += Math.floor(r.score / 40);
    // Endless: the curses pay more, and the longest hold-out is kept
    const endless = M.mode === 'endless' ? { bonus: curseBonus(r.curses), prev: (S.best && S.best.endless) || 0 } : null;
    if (endless) {
      r.crystals = Math.round((r.crystals + Math.floor(r.time / 10)) * (1 + endless.bonus));
      S.best.endless = Math.max(endless.prev, Math.floor(r.time));
    }
    S.crystals += r.crystals;
    // a stage lost again and again: each fall in a row makes the next try stronger (mission.js:
    // fallen), up to three; a win ends it. (Not the Daily Challenge, Endless or an Ascension: those
    // are trials a player chooses)
    if (!M.mode && !r.asc) {
      S.fallen = S.fallen || {};
      if (r.won) delete S.fallen[r.id];
      else S.fallen[r.id] = Math.min(3, (S.fallen[r.id] || 0) + 1);
    }
    const firstClear = r.won && !M.mode && !(S.stars[r.id] > 0);
    if (firstClear && r.id === LIBERATED_BY.venus) Tel.ev('free4'); // (counted: players who free Venus)
    if (firstClear && r.id === LIBERATED_BY.maldek) Tel.ev('free5'); // (and who lay Maldek to rest)
    if (firstClear && r.id === LIBERATED_BY.orion) Tel.ev('free6'); // (and who free Orion)
    if (firstClear && r.id === LIBERATED_BY.saturn) Tel.ev('free7'); // (and who win Saturn's vote)
    if (firstClear && r.id === LIBERATED_BY.nibiru) Tel.ev('free8'); // (and who break the Wanderer King)
    if (r.won && !M.mode) S.stars[r.id] = Math.max(S.stars[r.id] || 0, r.stars);
    // the hero's mastery grows from every run they finish (a free trial run of a locked hero never
    // gets here, and a run left early does not finish)
    const hero = this.mission && this.mission.heroDef;
    let mUp = null;
    if (hero) {
      const was = masteryOf(S, hero.id), xp = runXp(r, M);
      S.mastery = { ...(S.mastery || {}), [hero.id]: ((S.mastery || {})[hero.id] || 0) + xp };
      const now = masteryOf(S, hero.id), look = masteryLook(now.lv);
      mUp = { name: hero.name, xp, from: was.lv, to: now.lv, look: look && look[0] > was.lv ? look : null };
    }
    // a star's last trial won: the road chosen there is kept (the latest, if it is played again)
    const starRoad = r.won && M.inStar && (r.align === 'light' || r.align === 'shadow') ? r.align : null;
    if (starRoad) S.align = { ...(S.align || {}), [M.inStar]: { a: starRoad, at: Date.now() } };
    // the Heart of Sol broken: the roads chosen at the stars decide the ending (ending.js shows it)
    if (r.won && M.special === 'heart') {
      const E = endingOf(S.align);
      const first = !(S.endings && S.endings[E.kind]);
      S.endings = { ...(S.endings || {}), [E.kind]: (S.endings && S.endings[E.kind]) || Date.now() };
      r.ending = { ...E, first, seen: Object.keys(S.endings).length, firstEver: Object.keys(S.endings).length === 1 && first };
      Tel.ev('ending');
    }
    if (M.mode === 'vault') S.vaultDay = today();
    // rubies: earned only by playing (see RUBY in data.js): a little for every run, won or lost,
    // more for firsts, the day's first win, and the odd drop in battle
    let rub = r.rubies || 0;
    const claim = (key, n) => {
      if (!S.rubyClaims.includes(key)) {
        S.rubyClaims.push(key);
        rub += n;
      }
    };
    const playRub = Math.min(RUBY.playCap, Math.floor((r.time || 0) / RUBY.playEvery));
    rub += playRub;
    if (r.won && !M.mode) rub += firstClear ? RUBY.firstClear : RUBY.win;
    const dayWin = (r.won && !M.mode) || (daily && (r.time || 0) >= 120);
    const firstToday = dayWin && S.rubyDay !== utcDay();
    if (firstToday) {
      S.rubyDay = utcDay();
      rub += RUBY.daily;
    }
    if (r.won && !M.mode && r.stars === 3) claim('perfect:' + r.id, RUBY.perfect);
    if (r.won && !M.mode && r.diff === 1) claim('hard:' + r.id, RUBY.hard);
    if (r.won && !M.mode && r.diff === 2) claim('night:' + r.id, RUBY.nightmare);
    if (r.won && M.mode === 'rush') claim('rush:RUSH', RUBY.rushFirst);
    // an event's stage: won (its row says so), and won in a run begun in the event's days (its goal pays the reward)
    if (r.won && M.mode === 'event') {
      claim('event:' + r.id, 0);
      const E = eventOf(r.id);
      if (E && this.mission.opts.eventOn) claim(E.claim, 0);
    }
    // Ascension: the highest level won on the stage rises; the first win at each level pays rubies
    let ascUp = 0;
    if (r.won && !M.mode && r.asc) {
      if (r.asc > (S.asc[r.id] || 0)) {
        S.asc[r.id] = r.asc;
        ascUp = r.asc;
      }
      claim('asc:' + r.id + ':' + r.asc, ascRuby(r.asc));
    }
    // seven days in a row on the Daily pays rubies (every seventh day of the streak)
    if (daily && daily.streak % 7 === 0) claim('streak:' + daily.day.slice(2).replace(/-/g, ''), RUBY.streak7);
    // a friend's challenge: beaten or not (the first one beaten each day pays a ruby; goals count them)
    const ch = this.mission && this.mission.opts.challenge;
    const chOut = challengeOutcome(ch, r);
    if (chOut && chOut.beat) {
      S.life.chWins = (S.life.chWins || 0) + 1;
      claim('ch:' + utcDay(), RUBY.chWin);
      Tel.ev('chwin');
    }
    // daily quests: what this run counts toward today's three (each pays rubies, all three a bonus)
    const quests = Quests.addRun(S, r, M);
    rub += quests.rubies;
    if (quests.done.length) Tel.ev('quest'); // (counted: players who finish a daily quest)
    if (quests.all) Tel.ev('quest3');
    S.rubies += rub;
    // goals: add the run to the lifetime tallies, then pay every goal now met
    Goals.addRun(S, r, M, rub);
    const heroesBefore = [...S.heroes]; // goals can bring new heroes too
    const goalsDone = Goals.check(S);
    for (const g of goalsDone) if (g.reward.rubies) rub += g.reward.rubies;
    openWorlds(S.stars);
    S.diffs = S.diffs || {};
    const prevDiff = this.maxDiff(r.id);
    if (r.won && !M.mode) S.diffs[r.id] = Math.max(S.diffs[r.id] || 0, (r.diff || 0) + 1);
    const newDiff = this.maxDiff(r.id) > prevDiff ? ['', 'HARD', 'NIGHTMARE'][this.maxDiff(r.id)] : '';
    if (this.mission.opts.surge) S.seenIntro = true;
    for (const h of Object.values(HEROES)) {
      if (h.unlock && h.unlock.mission && !S.heroes.includes(h.id) && (S.stars[h.unlock.mission] || 0) > 0) S.heroes.push(h.id);
    }
    const unlocked = S.heroes.filter((id) => !heroesBefore.includes(id)).map((id) => HEROES[id]);
    S.lastSeen = Date.now();
    Save.save();
    const order = Object.keys(MISSIONS).filter((k) => !MISSIONS[k].trial && !MISSIONS[k].hidden && !MISSIONS[k].mode && !MISSIONS[k].special && !MISSIONS[k].inStar);
    // (inside a star: its next trial, once this one is won; after the last, back to the star)
    const starNext = M.inStar && STAR[M.inStar] ? STAR[M.inStar].missions[STAR[M.inStar].missions.indexOf(r.id) + 1] : undefined;
    const next = M.inStar ? starNext : MISSIONS[r.id].trial || MISSIONS[r.id].hidden || MISSIONS[r.id].special || M.mode ? undefined : order[order.indexOf(r.id) + 1];
    let actions = [];
    // (a challenge played again keeps its time or score to beat)
    const again = ch && !ch.stale ? () => this.startChallenge(ch) : () => this.startMission(r.id);
    // (the Daily's picture is drawn with the results; a computer gets Save picture)
    const dc = daily && !PORTAL ? this.dailyCard(r) : null;
    if (dc) this.prepCard(dc);
    if (daily) actions = [
      { label: 'Play again', primary: true, fn: again },
      { label: '🏆 Board', keep: true, fn: () => this.ui.openBoard(daily.day) },
      { label: 'Share', keep: true, fn: () => this.shareDaily(r) },
      ...(dc && !this.isMobile ? [{ label: '🖼 Save picture', keep: true, fn: () => this.saveCard(dc) }] : []),
      { label: 'World map', fn: () => this.goOverworld() },
    ];
    else if (endless) actions = [
      { label: 'Again', primary: true, fn: () => this.startMission('ENDLESS') },
      { label: 'World map', fn: () => this.goOverworld() },
    ];
    // (an Ascension won: the next level is the natural next step)
    else if (r.won && r.asc && r.asc < ASC_MAX) {
      actions.push({ label: `Ascension ${r.asc + 1} →`, primary: true, fn: () => {
        this.selAsc = { ...(this.selAsc || {}), [r.id]: r.asc + 1 };
        this.startMission(r.id);
      } });
    } else if (r.won && next) {
      actions.push({ label: 'Next: ' + MISSIONS[next].name, primary: true, fn: () => this.startMission(next) });
      // (made ready while the results are read, so "Next" starts at once)
      this.prepStage(next);
    }
    if (!daily && !endless) {
      if (r.won && (!M.mode || evBoard)) actions.push({ label: evBoard ? '🏆 Fastest dawns' : '🏆 Fastest', keep: true, fn: () => this.ui.openBoard(undefined, 'fast', r.id + ':' + (r.diff || 0)) });
      // (a star's trial goes back into the star)
      const mapLabel = M.inStar ? '✦ The star' : 'World map';
      if (r.won && !next) actions.push({ label: mapLabel, primary: !(r.asc && r.asc < ASC_MAX), fn: () => this.goOverworld() });
      // (a lost stage: the next try is stronger, and the button says so)
      const falls = !r.won && !r.asc ? (S.fallen || {})[r.id] || 0 : 0;
      actions.push({ label: r.won ? 'Replay' : falls ? 'Try again · stronger ✦' : 'Try again', primary: !r.won, fn: again });
      // a win to send to a friend: their link plays this stage, at this difficulty, against this time
      if (r.won && !PORTAL && !r.asc && challengeable(r.id)) {
        const send = { id: r.id, diff: r.diff || 0, time: Math.floor(r.time), hero: r.hero, pace: r.pace };
        // (an event's stage: the dawn brought back, shared)
        actions.splice(1, 0, { label: chOut && chOut.beat ? (dawnOf(r.id) ? '☀' : '⚔') + ' Send it back' : dawnOf(r.id) ? '☀ Share your dawn' : '⚔ Challenge a friend', keep: true, cls: 'ch', fn: () => this.sendChallenge(send) });
        this.prepCard(send);
        if (!this.isMobile) actions.splice(2, 0, { label: '🖼 Save picture', keep: true, fn: () => this.saveCard(send) });
      }
      // (and when the crystals already cover an Ark upgrade, the way to it)
      if (!r.won) {
        const ark = S.ark || {};
        const can = Object.entries(ARK).some(([k, A]) => (ark[k] || 0) < A.costs.length && A.costs[ark[k] || 0] <= S.crystals);
        if (can) actions.push({ label: 'Upgrade at the Ark', fn: () => {
          this.goOverworld();
          setTimeout(() => this.ui.openArk(), 400);
        } });
      }
      if (!(r.won && !next)) actions.push({ label: mapLabel, fn: () => this.goOverworld() });
    }
    const badges = [];
    if (starRoad) {
      const wn = M.inStar === 'moon' ? 'THE MOON' : (WORLDS.find((w) => w.id === M.inStar) || { name: '' }).name.toUpperCase();
      badges.push(`THE STAR OF ${wn} BURNS ${starRoad === 'light' ? 'WHITE' : 'CRIMSON'} · ${starGift(M.inStar, starRoad).short}`);
    }
    if (daily && daily.better) badges.push('NEW BEST TODAY');
    if (endless && Math.floor(r.time) > endless.prev && endless.prev > 0) badges.push('NEW LONGEST HOLD-OUT');
    if (endless && (r.curses || []).length) badges.push(`${r.curses.length} ${r.curses.length === 1 ? 'CURSE' : 'CURSES'} · +${Math.round(endless.bonus * 100)}% ◆`);
    if (daily && daily.streak > 1) badges.push(`🔥 ${daily.streak}-DAY STREAK`);
    // (Ascension opens only on journey stages: not on trials, special stages or hidden ones)
    if (firstClear) badges.push(this.ascOpen(r.id) ? 'FIRST CLEAR · ASCENSION 1 OPENS' : 'FIRST CLEAR');
    // the hero's mastery: a level reached (and a new look at every fifth), or the experience earned
    if (mUp && mUp.to > mUp.from) {
      const n = mUp.to - mUp.from;
      badges.push(`${mUp.name.toUpperCase()} REACHES MASTERY ${mUp.to} · +${(n * MASTERY.dmg * 100).toFixed(1).replace(/\.0$/, '')}% POWER, +${n * MASTERY.hp} HEALTH`);
      if (mUp.look) badges.push(`NEW LOOK FOR ${mUp.name.toUpperCase()}: ${mUp.look[1].toUpperCase()}`);
    } else if (mUp) badges.push(`${mUp.name.toUpperCase()} · MASTERY ${mUp.to} · +${mUp.xp} XP`);
    // a story stage's lasting gift (the suns' and moons' trials tell theirs as a shard)
    if (firstClear && M.gift && !M.trial && !M.lum && !M.inStar && !M.special) badges.push('✦ LASTING GIFT · ' + giftLine(M.gift).toUpperCase());
    if (ascUp) badges.push(`ASCENSION ${ascUp} CLEARED${ascUp < ASC_MAX ? ` · ${ascUp + 1} OPENS` : ' · THE PEAK'}`);
    if (r.won && r.stars === 3 && !M.mode) badges.push('★★★ PERFECT');
    if (r.won && this.mission && !this.mission.hurtCount) badges.push('FLAWLESS');
    if (r.godMode) badges.push('GOD MODE');
    if (rub) badges.push(`+${rub} ♦ ${rub === 1 ? 'RUBY' : 'RUBIES'}`);
    if (firstToday) badges.push("♦ TODAY'S FIRST WIN");
    for (const q of quests.done) badges.push(`✓ QUEST: ${Quests.text(q).toUpperCase()} · +${Quests.def(q).ruby} ♦`);
    if (quests.all) badges.push(`ALL 3 QUESTS DONE · +${QUEST_ALL} ♦`);
    for (const g of goalsDone.slice(0, 3)) badges.push('✓ ' + g.name.toUpperCase());
    if (goalsDone.length > 3) badges.push(`+${goalsDone.length - 3} MORE GOALS`);
    // new weapons: one badge (several in a row pushed the run report out of sight on a phone)
    const newW = goalsDone.filter((g) => g.reward.weapon).map((g) => WEAPONS[g.reward.weapon].name.toUpperCase());
    if (newW.length === 1) badges.push('NEW WEAPON: ' + newW[0]);
    else if (newW.length) badges.push(`${newW.length} NEW WEAPONS: ${newW[0]} +${newW.length - 1}`);
    // (a costume for a hero not yet with the player: kept for them)
    for (const g of goalsDone) if (g.reward.costume) {
      const C = COSTUMES[g.reward.costume];
      badges.push('NEW COSTUME: ' + C.name.toUpperCase() + (S.heroes.includes(C.hero) ? '' : ' · KEPT FOR ' + HEROES[C.hero].name.toUpperCase()));
    }
    S.best = S.best || {};
    if ((r.combo || 0) > (S.best.combo || 0)) {
      if (S.best.combo) badges.push('NEW BEST COMBO');
      S.best.combo = r.combo;
    }
    if (r.evolutions) badges.push('EVOLVED');
    if (r.pods && r.rescued === r.pods) badges.push('ALL RESCUED');
    if (unlocked.length) badges.push('NEW HERO');
    if (newDiff) badges.push(newDiff + ' MODE UNLOCKED');
    if (r.won && r.diff) badges.push(['', 'HARD', 'NIGHTMARE'][r.diff] + ' CLEAR');
    r.badges = badges;
    // the next goals in sight
    r.nudges = Goals.nudges(S, 2);
    Save.save();
    if (r.won) this.keep.persist(); // progress worth keeping: ask the browser to keep it
    const opts = endless ? {
      title: 'ENDLESS',
      cls: 'win',
      sub: `Held out ${fmtTime(Math.floor(r.time))}` + (endless.prev ? ` · your best ${fmtTime(Math.max(endless.prev, Math.floor(r.time)))}` : ''),
      tip: (r.curses || []).length ? r.curses.map((k) => CURSES[k].icon + ' ' + CURSES[k].name).join('   ') : 'No curses: choose some for a bigger reward',
    } : daily ? {
      title: 'DAILY CHALLENGE',
      cls: 'win', // a Daily always ends with a fall: it is a score, not a defeat
      sub: `Score ${fmtInt(r.score)}`,
      tip: (r.mods || []).map((k) => DAILY_MODS[k].icon + ' ' + DAILY_MODS[k].name).join('   ') + (daily.best > r.score ? `   · today's best ${fmtInt(daily.best)}` : ''),
    } : undefined;
    if (r.ending) badges.unshift(`◐ ${ENDINGS[r.ending.kind].name.toUpperCase()}${r.ending.first ? '' : ' · AGAIN'} · ENDINGS ${r.ending.seen}/3`);
    if (chOut) badges.unshift(chOut.badge);
    const results = () => this.showHaul(() => {
      this.afterResults(r, actions, unlocked, firstClear, opts);
      if (daily) this.submitDaily(r);
      else if (r.won && (!M.mode || evBoard)) this.submitClear(r);
    });
    // the end of the road: the ending plays first, then the run's haul and results
    if (r.ending) playEnding(this, r.ending, results);
    else results();
  }

  // the collection, for players from before it: their heroes' weapons, and the bosses of every
  // stage they have won
  seedCollection() {
    const S = this.save, C = S.seen;
    if (C.w.length || C.b.length || !S.runs) return;
    for (const h of S.heroes) for (const w in HEROES[h].start) if (!C.w.includes(w)) C.w.push(w);
    for (const w of S.weaponsOpen) if (!C.w.includes(w)) C.w.push(w);
    for (const [id, st] of Object.entries(S.stars)) {
      const M = MISSIONS[id], o = M && M.obj;
      if (!st || !o) continue;
      const kinds = o.type === 'rush' ? o.bosses : [o.boss || (o.type === 'boss' ? 'mothership' : null)];
      for (const k of kinds) if (k && !C.b.includes(k)) C.b.push(k);
      for (const k of Object.keys((M.waves || []).reduce((a, w) => ({ ...a, ...w.mix }), {}))) if (!C.e.includes(k)) C.e.push(k);
    }
    Save.save();
  }

  // a finished Daily: today's best (UTC day) and the run of days in a row
  dailyResult(r) {
    const S = this.save, day = r.day || utcDay();
    if (S.dailyLast !== day) {
      S.dailyStreak = S.dailyLast === utcDay(Date.parse(day) - 86400000) ? S.dailyStreak + 1 : 1;
      S.dailyLast = day;
    }
    const prev = S.dailyBest.day === day ? S.dailyBest.score : 0;
    if (r.score > prev) S.dailyBest = { day, score: r.score };
    return { day, streak: S.dailyStreak, better: prev > 0 && r.score > prev, best: Math.max(prev, r.score) };
  }

  // a stage won: its time goes on the stage's board of fastest clears (each player's best is kept)
  async submitClear(r) {
    const C = this.cloud, token = C && C.kind === 'pk' && C.state === 'signed' ? C.token : undefined;
    const res = await Tel.sendClear({ stage: r.id + ':' + (r.diff || 0), time: Math.floor(r.time), hero: r.hero, name: token ? C.name : this.save.nick, token });
    if (!res) return;
    this.ui.rankBadge((Math.floor(r.time) > res.best ? 'YOUR BEST: ' : '') + `#${res.rank} OF ${res.n} FASTEST`);
    // a player with no name yet is asked for one, right where they see their place
    if (!this.hasBoardName()) this.ui.nameCall(res.name || Tel.unnamed());
  }

  // the boards' names: a signed-in player's account name, else the name kept in the save
  signedIn() {
    const C = this.cloud;
    return !!(C && C.kind === 'pk' && C.state === 'signed');
  }
  hasBoardName() {
    return this.signedIn() ? !!this.cloud.name && this.cloud.name !== 'Lightworker' : !!this.save.nick;
  }
  boardName() {
    if (this.signedIn() && this.cloud.name && this.cloud.name !== 'Lightworker') return this.cloud.name;
    return this.save.nick || Tel.unnamed();
  }
  // a new name: kept in the save and sent, so the player's places already on the boards take it
  async setBoardName(v) {
    const nm = Save.cleanNick(v);
    if (!nm) return false;
    this.save.nick = nm;
    this.saveNow();
    const r = this.signedIn() ? await this.cloud.rename(nm) : await Tel.sendName({ name: nm });
    return !!r && !r.error;
  }

  // send the result to today's board, then show the place it earned
  async submitDaily(r) {
    const C = this.cloud, token = C && C.kind === 'pk' && C.state === 'signed' ? C.token : undefined;
    const res = await Tel.sendDaily({ day: r.day, name: token ? C.name : this.save.nick, time: Math.floor(r.time), kills: r.kills, bosses: r.bossKills, token });
    if (!res) return;
    r.rank = res.rank;
    r.n = res.n;
    r.best = res.best;
    this.ui.dailyRank(res, r.score);
    if (!this.hasBoardName()) this.ui.nameCall(res.name || Tel.unnamed());
  }

  // the result as a few lines of text, for a message or a post
  shareDaily(r) {
    const mods = (r.mods || []).map((k) => DAILY_MODS[k].name).join(' + ');
    const lines = [`Domeworlds Daily · ${r.day}`, mods, `Score ${fmtInt(r.score)} · ⏱ ${fmtTime(r.time)} · ${fmtInt(r.kills)} foes · ${r.bossKills} ${r.bossKills === 1 ? 'guardian' : 'guardians'}`];
    if (r.rank) lines.push((r.best > r.score ? "Today's best: " : "") + `#${r.rank} of ${r.n} today`);
    if (this.save.dailyStreak > 1) lines.push(`🔥 ${this.save.dailyStreak}-day streak`);
    // the link is a challenge: it opens today's Daily with this score to beat (on a portal, no address of
    // ours in it: a portal's games link nowhere else)
    if (PORTAL) return this.shareText(lines.join('\n'), '');
    Tel.ev('chsend');
    lines.push('Can you beat it? ⚔');
    const dc = this.dailyCard(r);
    this.shareText(lines.join('\n'), challengeLink({ ...dc, by: this.boardName() }), undefined, this.prepCard(dc).file);
  }
  // a Daily run as a challenge (its link and picture)
  dailyCard(r) {
    return { daily: true, day: r.day || utcDay(), score: r.score, hero: r.hero, mods: r.mods || [] };
  }

  afterResults(r, actions, unlocked, firstClear, opts) {
    this.ui.showResults(r, actions, opts);
    // a new hero is told first; a world freed by the same win (Vesper with Venus) comes right after
    const freedNote = {
      E3: 'Earth is free. The seal on <b>Mars</b> is broken', M3: 'Mars is free. On the far side of the <b>Moon</b>, the Greys wake',
      L3: 'The Moon is free. On <b>Venus</b>, the Orion Syndicate holds the cloud cities',
      V3: 'Venus is free: the Sentinel towers burn again. In the <b>Maldek Belt</b>, the dead are stirring',
      B3: 'Maldek is at rest, and the Remnant sits with the Alliance. On <b>Orion</b>, the Syndicate waits at home',
      O3: 'Orion is free: the gates are shut, and the Syndicate has fallen. In the rings of <b>Saturn</b>, the Council is called to vote',
      S3: 'The Council has voted with the Alliance, and the Coalition walked out of the rings. <b>Nibiru</b> has answered',
      N3: 'The Wanderer King has fallen and the rift is shut: Nibiru is free. Only the black sun’s heart is left',
    }[r.id];
    // a world freed for the first time: back on the map, it is celebrated (ui.freed), with this line
    const freedWorld = firstClear && Object.keys(LIBERATED_BY).find((w) => LIBERATED_BY[w] === r.id);
    if (freedWorld) this.freedPending = { world: freedWorld, note: freedNote };
    if (unlocked.length) {
      // (the hero this very stage frees, if several unlock at once)
      const H = unlocked.find((h) => h.unlock && h.unlock.mission === r.id) || unlocked[0];
      setTimeout(() => this.ui.toast(`New hero unlocked: <b>${H.name}, ${H.title}</b>, a ${H.lineage}`, 4), 600);
    } else if (freedWorld) { /* (the map celebrates it, once you are back on it: goOverworld) */ }
    else if (firstClear && MISSIONS[r.id].special && MISSIONS[r.id].special !== 'heart') setTimeout(() => this.ui.toast(`${MISSIONS[r.id].special === 'sun' ? '☀ Photon shard' : '◐ Eclipse shard'} earned: <b>${MISSIONS[r.id].shard}</b>`, 4.5), 600);
    else if (firstClear && MISSIONS[r.id].trial) setTimeout(() => this.ui.toast(`${MISSIONS[r.id].trial === 'sun' ? '☀ Sun' : '☾ Moon'} shard earned: <b>${MISSIONS[r.id].shard}</b>`, 4.5), 600);
    else if (firstClear && MISSIONS[r.id].hidden) setTimeout(() => this.ui.toast(`✦ <b>${MISSIONS[r.id].name}</b> is cleared. The grid grows brighter.`, 4.5), 600);
    else if (firstClear && MISSIONS[r.id].num === 1 && !MISSIONS[r.id].trial && !MISSIONS[r.id].inStar) setTimeout(() => this.ui.toast('The grid lights up: <b>two roads</b> open from here. Choose your way.', 4.5), 600);
  }

  goOverworld(boot = false) {
    // (the first map after a battle a link started at load: the visit's first map, as at load)
    if (this.bootPending) {
      boot = true;
      this.bootPending = false;
    }
    const lastSpecial = this.mission && MISSIONS[this.mission.id] && MISSIONS[this.mission.id].special;
    const lastStar = this.mission && MISSIONS[this.mission.id] && MISSIONS[this.mission.id].inStar;
    const lastM = this.mission && MISSIONS[this.mission.id];
    if (this.mission) {
      this.mission.dispose();
      this.mission = null;
    }
    document.getElementById('labPanel')?.remove(); // (the Weapon Lab's panel)
    // (an Arena race left, or done: its bots and ranking go too; a friends' room stays open)
    if (this.rooms && this.rooms.room && this.rooms.room.local) {
      document.getElementById('roomPod')?.classList.add('hidden');
      this.rooms.leave(true);
    }
    this.paused = false;
    this.mode = 'overworld';
    Tel.runInfo(null);
    Tel.where('map', this.save.heroes.includes(this.save.hero) ? this.save.hero : 'lyra');
    openWorlds(this.save.stars);
    // (a hero whose stage was won before the hero came to the game, or on another device, joins
    // now: the grant at the end of a run would leave them locked until the next run)
    for (const h of Object.values(HEROES)) {
      const S = this.save;
      if (!h.unlock || !h.unlock.mission || S.heroes.includes(h.id) || !((S.stars[h.unlock.mission] || 0) > 0)) continue;
      S.heroes.push(h.id);
      Save.save();
      setTimeout(() => this.ui.toast(`<b>${h.name}, ${h.title.replace(/^The /, 'the ')}</b>, joins you`, 5), 2000);
    }
    // the map kept from before the battle, if nothing it is built from has changed (a world opened or freed, a far
    // dome landed in or charted, the graphics quality); else a new one, as always
    const kept = this.keptMap;
    this.keptMap = null;
    if (kept && !boot && this.keptSig === this.mapSig()) {
      this.overworld = kept;
      kept.resume();
    } else {
      if (kept) kept.dispose();
      this.overworld = new Overworld(this);
    }
    this.overworld.resize(this.w, this.h);
    if (this.awayDome != null) this.overworld.domeHover(this.awayDome, 0, this.overworld.ship.position);
    this.ui.showOverworld();
    this.welcomeGift();
    this.dailyGift();
    this.games?.visit(); // (the games' link: what this game shares, and what the Watch brings, when linked)
    this.sfx.startPad(65);
    // a world freed in the run just won: celebrated once the map has settled and its light has risen
    if (this.freedPending) {
      const F = this.freedPending;
      this.freedPending = null;
      setTimeout(() => this.mode === 'overworld' && this.overworld && this.ui.freed(F), 2300);
    }
    // open Earth straight away: one tap from PLAY (back inside the dome if that is where you were)
    if (this.insideWorld) {
      // back inside the world you played in
      const w = this.insideWorld;
      if (this.insideDome) this.overworld.enterDome(true);
      this.overworld.enterWorld(w, true);
      // (back from a star's trial: inside the star again)
      const WM = this.overworld.worldMap;
      if (lastStar && WM && WM.id === lastStar && WM.enterStar) WM.enterStar(true);
      else if (w !== 'sol' && !String(w).startsWith('outer:')) this.ui.openWorld(w);
    } else if (lastSpecial === 'sun' && this.awayDome == null && !this.insideDome) {
      // back from the central sun: its card again
      this.overworld.inspectCore();
    } else if (this.awayDome != null) {
      // still visiting another dome
      this.overworld.viewDome(this.awayDome);
    } else if (this.insideDome) {
      this.overworld.enterDome(true);
      this.overworld.inner.select('earth');
    } else {
      const ow = this.overworld, home = ow.shipAt;
      // back where the stage was entered: a sun's or moon's trial, on any world, returns to that
      // light with its card open (the ship may wait at another world: it never flew there)
      const back = () => {
        if (lastM && lastM.lum) {
          const pk = (ow.lumPicks || []).find((p) => p.userData.world === lastM.world && p.userData.kind === lastM.lum[0] && p.userData.i === lastM.lum[1]);
          if (pk) return ow.inspectLum(pk.userData);
        } else if (lastM && lastM.trial === 'sun') return ow.inspectSun();
        else if (lastM && lastM.trial === 'moon') return ow.select('moon');
        ow.select(home);
        this.ui.openWorld(home);
      };
      // the first time the worlds are seen (after the first battle): the story's beginning first
      if (!this.save.prologue && !params.has('noprologue')) {
        ow.select(home);
        this.ui.openWorld(home);
        ow.enterPrologue(() => {
          if (this.overworld !== ow) return;
          back();
          this.afterMap(boot);
        });
        return;
      }
      back();
    }
    this.afterMap(boot);
  }

  // back on the map: what was waiting (the gift for time away, goals already done, keeping the save)
  // the ground a link's planet fights on: the linked stage's own, or the world's first stage's (none
  // for a world with no stages yet: the first battle stays on Earth)
  linkTheme() {
    const L = this.link;
    if (!L) return null;
    const M = L.stage && MISSIONS[L.stage];
    if (M && THEMES[M.theme] && (!L.world || M.world === L.world)) return M.theme;
    const w = WORLDS.find((x) => x.id === L.world), first = w && (w.missions || [])[0];
    return first && MISSIONS[first] && THEMES[MISSIONS[first].theme] ? MISSIONS[first].theme : null;
  }
  // A returning player's planet link plays that planet. An open world: the linked stage, if it is one of
  // its stages and open, or else its next stage not yet won (all won: its card only). A sealed world: a
  // preview run on its own ground (the first battle's waves, crystals only), its card after, saying how
  // to open it. A world with no stages yet: its card only.
  linkPlay() {
    const L = this.link, S = this.save;
    openWorlds(S.stars);
    const M = L.stage && MISSIONS[L.stage];
    const w = WORLDS.find((x) => x.id === L.world) || (M && WORLDS.find((x) => x.id === M.world));
    if (!w || !(w.missions || []).length) return false;
    if (w.open) {
      const own = (id) => (w.missions || []).includes(id) || (w.trials || []).includes(id);
      const id = M && M.world === w.id && own(L.stage) && stageOpen(M, S.stars) ? L.stage : w.missions.find((m) => stageOpen(MISSIONS[m], S.stars) && !((S.stars[m] || 0) > 0));
      if (!id) return false;
      this.insideWorld = w.id; // (back inside that world when the battle ends)
      this.startMission(id, {});
      return true;
    }
    const th = this.linkTheme();
    if (!th) return false;
    this.startMission('E1', { preview: w.id, def: { ...MISSIONS.E1, theme: th, name: w.name + ': a first look' } });
    return true;
  }
  // a preview run's end: its crystals, and how to open that world
  // a challenge on a stage not reached yet (startChallenge): crystals only, no stars and no progress, and how
  // it went against the friend's time. A new player's journey starts after it.
  finishChallengeRun(r) {
    this.resultsShown = true;
    this.paused = true;
    const S = this.save, C = this.mission.opts.challenge;
    S.runs++;
    S.crystals += r.crystals;
    if (r.won) Tel.ev('win');
    const out = challengeOutcome(C, r);
    const badges = [out.badge];
    if (out.beat) {
      S.life.chWins = (S.life.chWins || 0) + 1;
      Tel.ev('chwin');
      const key = 'ch:' + utcDay();
      if (!S.rubyClaims.includes(key)) {
        S.rubyClaims.push(key);
        S.rubies += RUBY.chWin;
        S.life.rubies = (S.life.rubies || 0) + RUBY.chWin;
        badges.push(`+${RUBY.chWin} ♦ ${RUBY.chWin === 1 ? 'RUBY' : 'RUBIES'}`);
      }
      for (const g of Goals.check(S).slice(0, 3)) badges.push('✓ ' + g.name.toUpperCase());
    }
    badges.push('CHALLENGE · CRYSTALS ONLY');
    S.lastSeen = Date.now();
    Save.save();
    const actions = [];
    const send = { id: r.id, diff: r.diff || 0, time: Math.floor(r.time), hero: r.hero, pace: r.pace };
    if (out.beat) actions.push({ label: (dawnOf(r.id) ? '☀' : '⚔') + ' Send it back', primary: true, keep: true, cls: 'ch', fn: () => this.sendChallenge(send) });
    if (out.beat) { this.prepCard(send); if (!this.isMobile) actions.push({ label: '🖼 Save picture', keep: true, fn: () => this.saveCard(send) }); }
    actions.push({ label: 'Try again', primary: !out.beat, fn: () => this.startChallenge(C) });
    // (a new player's first battle was this challenge: the journey's own first battle next)
    if (!S.seenIntro) actions.push({ label: 'Start your journey', fn: () => this.startMission('E1', { surge: true }) });
    else actions.push({ label: 'World map', fn: () => this.goOverworld() });
    r.badges = badges;
    // (an event's stage not open yet: the stage before it opens it, and while the event is on, its reward is there to win)
    const EV = dawnOf(r.id), RQ = EV && MISSIONS[MISSIONS[r.id].requires], gift = EV ? dawnGift(EV) : '';
    const opts = { title: out.beat ? 'CHALLENGE WON' : 'CHALLENGE', cls: r.won ? 'win' : 'lose', sub: `${C.by}’s challenge · ${MISSIONS[r.id].name}`, noStars: true,
      tip: RQ && !C.early ? `Win ${RQ.name} to open ${MISSIONS[r.id].name} for yourself${gift ? `, then win it by ${EV.toText} for ${gift}` : ''}.` : C.early ? `You have not opened ${DIFFS[C.diff].name} on this stage yet, so for now it counts for crystals only.` : 'This stage is further along your journey, so for now it counts for crystals only.' };
    this.showHaul(() => this.ui.showResults(r, actions, opts));
  }
  finishPreview(r) {
    this.resultsShown = true;
    this.paused = true;
    const S = this.save, w = WORLDS.find((x) => x.id === this.mission.opts.preview);
    S.runs++;
    S.crystals += r.crystals;
    if (r.won) Tel.ev('win');
    S.lastSeen = Date.now();
    Save.save();
    const M = w && w.opensAfter && MISSIONS[w.opensAfter];
    const tip = M ? `${w.name} opens when you win ${M.name}. Your journey goes on from the map.` : 'Your journey goes on from the map.';
    r.badges = ['PREVIEW · CRYSTALS ONLY'];
    const actions = [{ label: 'World map', primary: true, fn: () => this.goOverworld() }];
    this.showHaul(() => this.ui.showResults(r, actions, { title: 'A FIRST LOOK', cls: r.won ? 'win' : 'lose', sub: `${w ? w.name : ''} · its own ground`, noStars: true, tip }));
  }
  // ?world=<id>: that world's card on the map (a sealed world's too). &stage=<id>, a stage of that
  // world that is open: inside the world, with the stage's card open (never the battle itself).
  // Unknown ids are ignored. (A stage alone finds its world.)
  openLink({ world, stage }) {
    const ow = this.overworld;
    if (this.mode !== 'overworld' || !ow || ow.inSource || this.awayDome != null || this.insideDome) return;
    const M = stage && MISSIONS[stage];
    const find = (id) => WORLDS.find((x) => x.id === id && ow.island(id));
    const w = find(world) || (M && find(M.world));
    if (!w) return;
    const hasStage = !!M && M.world === w.id && w.open && ((w.missions || []).includes(stage) || (w.trials || []).includes(stage)) && stageOpen(M, this.save.stars);
    try {
      if (hasStage) {
        ow.enterWorld(w.id, true);
        this.selMission = stage;
        this.ui.openWorld(w.id);
      } else {
        if (ow.inWorld) ow.exitWorld(true);
        ow.inspect(w.id);
      }
    } catch (e) { /* (a link must never break the map) */ }
  }
  afterMap(boot) {
    if (boot) this.idleReward();
    // a link from the website: its world's card (and its stage's) once the map is up. A new player
    // still plays the first battle and sees the story's beginning first; the link waits for them
    const linked = !!this.link;
    if (linked) {
      const L = this.link;
      this.link = null;
      setTimeout(() => this.openLink(L), 500);
    }
    if (boot && this.preGoals && this.preGoals.length) {
      const n = this.preGoals.length;
      this.preGoals = null;
      setTimeout(() => this.ui.toast(`<b>Goals have arrived.</b> ${n} already done by you: their rewards are yours`, 5), 5400);
    }
    // what changed since this player last played: once, a moment after the map opens
    const onMap = () => this.mode === 'overworld' && !(this.overworld && this.overworld.inSource);
    // (not over a linked world's card: the news waits for the next visit)
    const news = boot && !linked && (this.save.newsSeen || 0) < NEWS[0].n;
    if (news) setTimeout(() => onMap() && this.ui.openNews(), 1500);
    // (the weekly "keep it safe" reminder waits for a visit without news)
    else setTimeout(() => onMap() && this.keep.nudge(), boot ? 6500 : 2200);
  }

  idleReward() {
    const S = this.save;
    if (S.lastSeen > 0) {
      const away = Math.min(Date.now() - S.lastSeen, 8 * 3600e3);
      const gain = Math.floor(away / (6 * 60e3));
      if (gain > 0) {
        S.crystals += gain;
        setTimeout(() => this.ui.toast(`Welcome back! Your Ark gathered <b>${gain} ◆</b> while you were away`, 4.5), 500);
        this.ui.showOverworld();
        this.ui.openWorld('earth');
      }
    }
    S.lastSeen = Date.now();
    Save.save();
  }

  selectHero(id) {
    if (!this.save.heroes.includes(id)) return;
    this.save.hero = id;
    Save.save();
    if (this.mode === 'overworld') Tel.where('map', id);
  }

  buyArk(k) {
    const S = this.save, a = ARK[k], lvl = S.ark[k] || 0;
    if (lvl >= a.costs.length || S.crystals < a.costs[lvl]) return;
    S.crystals -= a.costs[lvl];
    S.ark[k] = lvl + 1;
    Save.save();
    this.sfx.play('level');
  }

  // the Ark's astral upgrades, bought with blue rubies
  buyAstral(k) {
    const S = this.save, a = ASTRAL[k], lvl = (S.astral && S.astral[k]) || 0;
    if (!a || lvl >= a.costs.length || (S.blue || 0) < a.costs[lvl]) return;
    S.blue -= a.costs[lvl];
    S.astral[k] = lvl + 1;
    Save.save();
    this.sfx.play('rare');
  }

  toggleSound() {
    this.save.muted = !this.save.muted;
    this.sfx.setMuted(this.save.muted);
    Save.save();
  }

  debugState() {
    return { mode: this.mode, paused: this.paused, quality: this.quality, mission: this.mission ? this.mission.debugState() : null, save: this.save };
  }
}

const app = new App();
// test hook: step the simulation without relying on animation frames
window.__dw = {
  app,
  state: () => app.debugState(),
  step: (sec = 1, dt = 1 / 60) => {
    const n = Math.round(sec / dt);
    for (let i = 0; i < n; i++) app.update(dt);
    app.render();
    return app.debugState();
  },
};
