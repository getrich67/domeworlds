// All sound is synthesised with Web Audio: no audio files to download.

// Background music styles. Each is a little generative piece: chords, a melody and (for some)
// a beat, scheduled a moment ahead on the audio clock. Notes are semitones above the scene's root.
const semi = (root, n) => root * Math.pow(2, n / 12);
export const MUSIC = {
  calm: {
    name: 'Calm Drift', desc: 'Soft warm chords and gentle bells', step: 0.5,
    beat(m, P, t, i) {
      const prog = [[0, 4, 7], [-3, 0, 4], [5, 9, 12], [2, 5, 9]];
      const ch = prog[Math.floor(i / 16) % 4];
      if (i % 16 === 0) for (const n of ch) {
        m.voice(P, t, semi(P.root * 2, n), 8.5, 'sine', 0.032, 1.6, 2.2);
        m.voice(P, t, semi(P.root * 2, n) * 1.003, 8.5, 'triangle', 0.013, 2, 2.2);
      }
      if (i % 8 === 0) m.voice(P, t, semi(P.root, ch[0]), 4, 'sine', 0.045, 0.4, 1.5);
      const mel = [0, 2, 1, 2, 0, 1, 2, 1];
      if (i % 2 === 0 && (i * 7) % 5 !== 0) m.voice(P, t, semi(P.root * 4, ch[mel[(i / 2) % 8]] + (i % 32 < 16 ? 0 : 12)), 1.8, 'sine', 0.016, 0.01, 1.6);
    },
  },
  space: {
    name: 'Deep Space', desc: 'Slow and airy, with high shimmers', step: 1,
    beat(m, P, t, i) {
      const prog = [[0, 7, 12], [-2, 5, 10], [3, 10, 15], [-5, 2, 7]];
      const ch = prog[Math.floor(i / 12) % 4];
      if (i % 12 === 0) for (const n of ch) m.voice(P, t, semi(P.root * 2, n), 13, 'triangle', 0.03, 3, 3);
      const sh = [12, 19, 24, 17, 22, 26];
      if (i % 3 === 1) m.voice(P, t, semi(P.root * 4, ch[0] + sh[(i * 5) % sh.length]), 3.5, 'sine', 0.012, 0.6, 2.5);
    },
  },
  heroic: {
    name: 'Heroic', desc: 'A steady pulse and an epic bass line', step: 0.2,
    beat(m, P, t, i) {
      const prog = [0, -4, -2, -5];
      const r = prog[Math.floor(i / 32) % 4];
      if (i % 8 === 0) m.kick(P, t, 0.11);
      if (i % 8 === 4) m.hiss(P, t, 0.14, 0.02, 2500, 900);
      const bass = [0, 0, 7, 0, 5, 0, 3, 0];
      if (i % 2 === 0) m.voice(P, t, semi(P.root, r + bass[(i / 2) % 8]), 0.18, 'triangle', 0.06, 0.005, 0.15);
      if (i % 32 === 0) for (const n of [0, 3, 7]) m.voice(P, t, semi(P.root * 2, r + n), 6, 'triangle', 0.025, 0.3, 1.5);
      if (i % 16 === 8) m.voice(P, t, semi(P.root * 4, r + [7, 10, 12, 15][Math.floor(i / 16) % 4]), 1.2, 'sine', 0.02, 0.02, 1);
    },
  },
  lofi: {
    name: 'Lo-fi Stars', desc: 'Mellow keys and a light beat', step: 0.3,
    beat(m, P, t, i) {
      const prog = [[0, 4, 7, 11], [-3, 0, 4, 7], [5, 9, 12, 16], [2, 5, 9, 12]];
      const ch = prog[Math.floor(i / 16) % 4];
      const sw = i % 2 ? 0.06 : 0; // a little swing
      if (i % 8 === 0) for (const n of ch) m.voice(P, t, semi(P.root * 2, n), 2.2, 'triangle', 0.042, 0.02, 1.9);
      if (i % 8 === 4) for (const n of ch) m.voice(P, t, semi(P.root * 2, n), 1.4, 'triangle', 0.028, 0.02, 1.2);
      if (i % 8 === 0) m.kick(P, t, 0.07);
      if (i % 8 === 4) m.hiss(P, t + sw, 0.12, 0.018, 2200, 1200);
      if (i % 2 === 1) m.hiss(P, t + sw, 0.03, 0.008, 9000, 7000);
      if (i % 4 === 2) m.voice(P, t + sw, semi(P.root * 4, ch[Math.floor(i / 4) % 4]), 0.9, 'sine', 0.024, 0.01, 0.8);
    },
  },
  off: { name: 'Off', desc: 'No music', step: 1, beat() {} },
  // played only at the Source: open, rising chords and high bells
  source: {
    name: 'The Source', hidden: true, step: 0.6,
    beat(m, P, t, i) {
      const prog = [[0, 4, 7, 11, 14], [2, 6, 9, 14], [-1, 4, 7, 11], [5, 9, 12, 16]];
      const ch = prog[Math.floor(i / 16) % 4];
      if (i % 16 === 0) for (const n of ch) {
        m.voice(P, t, semi(P.root * 2, n), 10, 'sine', 0.024, 2.5, 3);
        m.voice(P, t, semi(P.root * 2, n) * 1.004, 10, 'triangle', 0.009, 3, 3);
      }
      if (i % 2 === 0) m.voice(P, t, semi(P.root * 4, ch[(i / 2) % ch.length] + 12 * ((i / 2) % 2)), 2.4, 'sine', 0.012, 0.02, 2.2);
      if (i % 16 === 8) m.voice(P, t, semi(P.root, ch[0]), 9, 'sine', 0.04, 1, 4);
    },
  },
};

// the announcer's lines (audio/voice/<take>.mp3), several takes where a call comes often
const VOICES = {
  c25: ['c25_1', 'c25_2'], c50: ['c50_1', 'c50_2'], c100: ['c100_1'], c200: ['c200_1'], c300: ['c300_1'],
  c400: ['c400_1'], c500: ['c500_1'], c600: ['c600_1'], c700: ['c700_1'], c800: ['c800_1'], c1000: ['c1000_1'],
  m100: ['m100_1'], untouch: ['untouch_1'], flawless: ['flawless_1'], hero: ['hero_1'], god: ['god_1'],
  m12: ['m12_1', 'm12_2'], m25: ['m25_1', 'm25_2'], m50: ['m50_1'],
  ult: ['ult_1', 'ult_2'], evolve: ['evolve_1'], boss: ['boss_1'], elite: ['elite_1'], arms: ['arms_1'],
  treasure: ['treasure_1'], win: ['win_1'], lose: ['lose_1'], revive: ['revive_1'], record: ['record_1'],
};

// The sounds of the four Fire styles drawn by firefx.js (Astral light and Alien tech are in
// Sfx.fireSound itself). Each is one family of sound, so a whole fight sounds of a piece:
//   prism   glass and crystal plinks, a bright toy-like ring, shattering on a kill
//   ribbon  silky glides that slide up the scale, like a ribbon through the air
//   darts   a swish and a sharp high ting, a crack of crystal on a kill
//   star    a music box: soft bell notes that make a tune, twinkles on a kill
// (a sound a style leaves out is Astral light's)
const PENT = [1047, 1175, 1319, 1568, 1760];
const note = (a, k = 1) => PENT[(a.fireNote = ((a.fireNote || 0) + 1 + Math.floor(Math.random() * 2)) % 5)] * k;
const FIRE_SOUNDS = {
  prism: {
    shoot: (a) => { const f = note(a, 1.25); a.tone('triangle', f, f * 1.5, 0.07, 0.028); a.tone('square', f * 2, 0, 0.03, 0.006); },
    hit: (a) => { a.tone('square', 2637, 0, 0.025, 0.011); a.tone('triangle', 3520, 0, 0.04, 0.009); },
    kill: (a) => { a.noise(0.12, 0.05, 9000, 6000); [2093, 2637, 3136].forEach((f, i) => a.tone('triangle', f, 0, 0.09, 0.022, i * 0.03)); },
    crit: (a) => { a.tone('triangle', 3136, 0, 0.12, 0.024); a.tone('triangle', 3951, 0, 0.1, 0.016, 0.03); },
    zap: (a) => a.tone('triangle', 1600, 3200, 0.1, 0.024),
    pulse: (a) => [523, 784, 1047].forEach((f, i) => a.tone('triangle', f, 0, 0.32, 0.05, i * 0.04)),
    tick: (a) => a.tone('square', 3500, 0, 0.02, 0.01),
    flash: (a) => { a.noise(1.2, 0.08, 9000, 4000); a.tone('sine', 90, 40, 0.9, 0.2); for (let i = 0; i < 14; i++) a.tone('triangle', PENT[i % 5] * (1 + (i % 3)), 0, 0.25, 0.03, i * 0.05); },
    whoosh: (a) => { a.noise(0.25, 0.06, 4000, 9000); a.tone('triangle', 1200, 2400, 0.18, 0.025); },
    level: (a) => [1047, 1319, 1568, 2093, 2637].forEach((f, i) => a.tone('triangle', f, 0, 0.3, 0.05, i * 0.04)),
    combo: (a) => [1568, 2093, 2637, 3136].forEach((f, i) => a.tone('triangle', f, 0, 0.14, 0.035, i * 0.035)),
    evolve: (a) => { a.noise(0.9, 0.06, 9000, 3000); [523, 659, 784, 1047, 1319, 1568, 2093, 2637].forEach((f, i) => a.tone('triangle', f, 0, 0.4, 0.05, i * 0.045)); },
    burst: (a) => { a.noise(0.5, 0.12, 9000, 2000); [2093, 2637, 3136, 3951].forEach((f, i) => a.tone('triangle', f, 0, 0.2, 0.035, 0.04 + i * 0.035)); },
  },
  ribbon: {
    shoot: (a) => { const f = note(a, 0.75); a.tone('sine', f, f * 1.6, 0.12, 0.026); },
    hit: (a) => a.tone('sine', 1760, 1320, 0.06, 0.015),
    kill: (a) => { a.tone('sine', 880, 1760, 0.18, 0.03); a.tone('sine', 1320, 2640, 0.18, 0.014, 0.02); },
    crit: (a) => a.tone('sine', 2093, 3136, 0.12, 0.026),
    zap: (a) => a.tone('sine', 600, 2400, 0.16, 0.026),
    pulse: (a) => { a.tone('sine', 330, 660, 0.42, 0.07); a.tone('sine', 495, 990, 0.4, 0.03); },
    tick: (a) => a.tone('sine', 2400, 3200, 0.03, 0.01),
    flash: (a) => { a.noise(1.5, 0.1, 6000, 1500); [262, 330, 392, 523].forEach((f, i) => { a.tone('sine', f, f * 2, 1.3, 0.06, i * 0.04); a.tone('sine', f * 1.5, f * 3, 1.1, 0.02, 0.1 + i * 0.04); }); a.tone('sine', 60, 40, 1.2, 0.18); },
    whoosh: (a) => { a.noise(0.3, 0.05, 1500, 6000); a.tone('sine', 500, 1500, 0.3, 0.035); },
    level: (a) => [523, 659, 784, 1047].forEach((f, i) => a.tone('sine', f, f * 1.5, 0.35, 0.05, i * 0.06)),
    combo: (a) => [784, 1047, 1319, 1568].forEach((f, i) => a.tone('sine', f, f * 1.5, 0.2, 0.035, i * 0.045)),
    evolve: (a) => { a.noise(1, 0.05, 3000, 9000); [392, 523, 659, 784, 1047, 1319].forEach((f, i) => a.tone('sine', f, f * 2, 0.6, 0.05, i * 0.06)); },
    burst: (a) => { a.noise(0.5, 0.08, 3000, 9000); [784, 1047, 1319, 1568].forEach((f, i) => a.tone('sine', f, f * 1.5, 0.3, 0.035, i * 0.04)); },
  },
  darts: {
    shoot: (a) => { a.noise(0.05, 0.03, 9000, 6000); a.tone('sine', 3136, 2637, 0.05, 0.012); },
    hit: (a) => { a.tone('triangle', 4186, 0, 0.03, 0.011); a.noise(0.03, 0.025, 7000, 3000); },
    kill: (a) => { a.noise(0.15, 0.07, 9000, 2500); a.tone('triangle', 2637, 0, 0.12, 0.02); a.tone('triangle', 3951, 0, 0.08, 0.012, 0.02); },
    crit: (a) => { a.tone('sine', 4186, 0, 0.12, 0.02); a.noise(0.06, 0.03, 9000, 5000); },
    zap: (a) => { a.noise(0.12, 0.05, 9000, 3000); a.tone('sine', 2400, 4800, 0.08, 0.014); },
    pulse: (a) => { a.tone('triangle', 659, 0, 0.3, 0.05); a.noise(0.25, 0.04, 6000, 1500); },
    tick: (a) => a.tone('triangle', 4699, 0, 0.02, 0.01),
    flash: (a) => { a.noise(0.7, 0.2, 9000, 1200); a.tone('sine', 80, 35, 0.8, 0.22); for (let i = 0; i < 12; i++) a.tone('triangle', 2093 + Math.random() * 2400, 0, 0.18, 0.025, 0.02 + i * 0.03); },
    whoosh: (a) => { a.noise(0.2, 0.08, 9000, 2000); a.tone('sine', 2000, 4000, 0.12, 0.015); },
    level: (a) => [1319, 1760, 2349, 3136].forEach((f, i) => a.tone('triangle', f, 0, 0.18, 0.045, i * 0.045)),
    combo: (a) => [2637, 3136, 3951].forEach((f, i) => a.tone('triangle', f, 0, 0.1, 0.035, i * 0.035)),
    evolve: (a) => { a.noise(0.8, 0.1, 9000, 2000); [1319, 1760, 2349, 3136, 3951, 4699].forEach((f, i) => a.tone('triangle', f, 0, 0.3, 0.04, i * 0.05)); },
    burst: (a) => { a.noise(0.4, 0.14, 9000, 1500); [2637, 3136, 3951].forEach((f, i) => a.tone('triangle', f, 0, 0.14, 0.035, 0.03 + i * 0.03)); },
  },
  star: {
    shoot: (a) => { const f = note(a); a.tone('sine', f, 0, 0.2, 0.024); a.tone('sine', f * 3, 0, 0.08, 0.005); },
    hit: (a) => a.tone('sine', 2637, 0, 0.05, 0.011),
    kill: (a) => { a.tone('sine', 2093, 0, 0.25, 0.028); a.tone('sine', 3136, 0, 0.2, 0.016, 0.05); },
    crit: (a) => { a.tone('sine', 3520, 0, 0.18, 0.024); a.tone('sine', 4699, 0, 0.12, 0.01, 0.04); },
    zap: (a) => { a.tone('sine', 1500, 3000, 0.14, 0.022); a.noise(0.14, 0.02, 9000, 6000); },
    pulse: (a) => { a.tone('sine', 523, 0, 0.5, 0.06); a.tone('sine', 1047, 0, 0.4, 0.03, 0.03); },
    tick: (a) => a.tone('sine', 3951, 0, 0.04, 0.01),
    flash: (a) => { a.noise(1.4, 0.07, 9000, 3000); [262, 392].forEach((f) => a.tone('sine', f, 0, 1.6, 0.06)); [523, 659, 784, 1047, 1319, 1568, 2093].forEach((f, i) => a.tone('sine', f, 0, 1.0, 0.04, i * 0.06)); },
    whoosh: (a) => { a.noise(0.3, 0.04, 6000, 9000); a.tone('sine', 1047, 2093, 0.25, 0.025); },
    level: (a) => [1047, 1319, 1568, 2093, 2637].forEach((f, i) => a.tone('sine', f, 0, 0.45, 0.05, i * 0.07)),
    combo: (a) => [1568, 2093, 2637].forEach((f, i) => a.tone('sine', f, 0, 0.3, 0.04, i * 0.06)),
    evolve: (a) => { a.noise(1.2, 0.05, 9000, 4000); [523, 659, 784, 1047, 1319, 1568, 2093, 2637].forEach((f, i) => a.tone('sine', f, 0, 0.8, 0.05, i * 0.07)); },
    burst: (a) => { a.noise(0.6, 0.06, 9000, 4000); [2093, 2637, 3136, 3520].forEach((f, i) => a.tone('sine', f, 0, 0.4, 0.035, 0.05 + i * 0.05)); },
  },
};

// Recorded sounds for each Fire style (ElevenLabs sound effects, audio/sfx/fire/<style>_<name>.mp3):
// the shot, a hit, a kill and the ultimate, at these levels. Until a style's files have loaded, and
// for every other sound, the synthesized ones below play.
const FIRE_SAMPLES = { shoot: 0.07, hit: 0.14, kill: 0.12, flash: 0.35 }; // (hits at 0.14: at 0.06 they were barely heard; the ultimate at 0.35, some 11 dB over a kill: at 0.65 it was 17)

export class Sfx {
  constructor() {
    this.voiceOff = false; // the announcer can be switched off in the settings
    this.vLast = {};
    this.vBufs = {};
    this.ctx = null;
    this.muted = false;
    this.last = {};
    this.pad = null;
    this.style = 'calm';
    this.musicVol = 0.6;
    this.sfxVol = 0.8;
    this.voiceVol = 0.45; // the announcer's own volume (recorded lines are far louder than the synth)
  }
  // iPhone: Safari treats a web page's sound as background sound, which the silent switch
  // mutes, so the game was quiet on some days and not others. As a media player (like a video)
  // it plays on silent too; muted, it goes back to the polite kind that never stops your own music
  session() {
    try {
      if (navigator.audioSession) navigator.audioSession.type = this.muted ? 'ambient' : 'playback';
    } catch (e) { /* not this browser */ }
  }

  unlock() {
    this.session();
    // a context the browser closed is gone for good: build a fresh one (its old music is dead too)
    if (this.ctx && this.ctx.state === 'closed') {
      this.ctx = null;
      this.pad = null;
      this.vNow = null;
    }
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 0.55;
      this.master.connect(this.ctx.destination);
      this.musicBus = this.ctx.createGain();
      this.musicBus.gain.value = this.musicVol;
      this.musicBus.connect(this.master);
      this.sfxBus = this.ctx.createGain();
      this.sfxBus.gain.value = this.sfxVol;
      this.sfxBus.connect(this.master);
      this.voiceBus = this.ctx.createGain();
      this.voiceBus.gain.value = this.voiceGain();
      this.voiceBus.connect(this.master);
      this.noiseBuf = this.ctx.createBuffer(1, this.ctx.sampleRate, this.ctx.sampleRate);
      const d = this.noiseBuf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      if (this.wantPad) this.startPad(this.wantPad, this.wantTheme);
    }
    // wake it from any stop: 'suspended', and Safari's 'interrupted' (after the page was left for
    // another app, the home page or Back), which used to leave the game silent for good
    if (this.ctx.state !== 'running') {
      try {
        const p = this.ctx.resume();
        if (p && p.catch) p.catch(() => {});
      } catch (e) { /* needs a tap first: the next one tries again */ }
    }
    if (this.wantVoices) {
      this.wantVoices = false;
      this.preloadVoices();
    }
  }
  // volumes 0..1, applied smoothly
  // the announcer sits under the battle: its slider runs 0..1 onto a quieter range
  voiceGain() {
    return this.voiceVol * 0.55;
  }
  setVolumes(music, sfx, voice) {
    if (music !== undefined) this.musicVol = music;
    if (sfx !== undefined) this.sfxVol = sfx;
    if (voice !== undefined) this.voiceVol = voice;
    if (!this.ctx) return;
    this.musicBus.gain.setTargetAtTime(this.musicVol, this.ctx.currentTime, 0.08);
    this.sfxBus.gain.setTargetAtTime(this.sfxVol, this.ctx.currentTime, 0.08);
    this.voiceBus.gain.setTargetAtTime(this.voiceGain(), this.ctx.currentTime, 0.08);
  }

  // ---- the announcer: recorded lines, fetched on first use; one voice at a time, the bigger call wins
  announce(id, prio = 1) {
    if (!this.ctx || this.muted || this.voiceOff) return;
    const takes = VOICES[id];
    if (!takes) return;
    const busy = () => this.vNow && this.ctx.currentTime < this.vNow.end && prio <= this.vNow.prio;
    if (busy()) return;
    // a voice is a reward, not a commentary: at most one line every 10 s (bosses, the end of a
    // stage and God Mode always speak)
    if (prio < 8 && this.vLastAt !== undefined && this.ctx.currentTime - this.vLastAt < 10) return;
    let k = Math.floor(Math.random() * takes.length);
    if (takes.length > 1 && takes[k] === this.vLast[id]) k = (k + 1) % takes.length; // never the same take twice running
    const name = takes[k];
    this.vLast[id] = name;
    const asked = this.ctx.currentTime;
    this.loadVoice(name).then((buf) => {
      if (!buf || !this.ctx || this.muted || this.voiceOff) return;
      const t = this.ctx.currentTime;
      if (t - asked > 0.6 || busy()) return; // too late to be about the moment, or something bigger is on
      if (this.vNow && this.vNow.src) {
        try {
          this.vNow.src.stop();
        } catch (e) { /* already ended */ }
      }
      const s = this.ctx.createBufferSource();
      s.buffer = buf;
      s.connect(this.voiceBus);
      s.start();
      this.vNow = { src: s, end: t + buf.duration - 0.3, prio };
      this.vLastAt = t;
      // the music dips under the voice
      const g = this.musicBus.gain;
      g.cancelScheduledValues(t);
      g.setTargetAtTime(this.musicVol * 0.35, t, 0.04);
      g.setTargetAtTime(this.musicVol, t + Math.max(0.2, buf.duration - 0.3), 0.25);
    });
  }
  // a recorded effect: true if it played (else the caller falls back to the synthesized one)
  sample(file, vol = 0.9, rate = 1) {
    const key = 'sfx/' + file;
    const b = this.vBufs[key];
    if (!b) {
      this.loadFile(key);
      return false;
    }
    if (!b.ready) return false;
    const s = this.ctx.createBufferSource(), g = this.ctx.createGain();
    s.buffer = b.ready;
    s.playbackRate.value = rate;
    g.gain.value = vol;
    s.connect(g).connect(this.sfxBus);
    s.start();
    return true;
  }
  loadFile(key) {
    const p = fetch(`./audio/${key}.mp3`)
      .then((r) => (r.ok ? r.arrayBuffer() : null))
      .then((ab) => ab && new Promise((res) => this.ctx.decodeAudioData(ab, res, () => res(null))))
      .catch(() => null);
    p.then((buf) => (p.ready = buf));
    this.vBufs[key] = p;
    return p;
  }
  loadVoice(name) {
    if (!this.vBufs[name]) {
      this.vBufs[name] = fetch(`./audio/voice/${name}.mp3`)
        .then((r) => (r.ok ? r.arrayBuffer() : null))
        .then((ab) => ab && new Promise((res) => this.ctx.decodeAudioData(ab, res, () => res(null))))
        .catch(() => null);
    }
    return this.vBufs[name];
  }
  // fetch the lines a battle is sure to need, so the first call is on time
  preloadVoices() {
    if (!this.ctx) {
      this.wantVoices = true;
      return;
    }
    if (this.voiceOff) return;
    for (const id of ['c25', 'c50', 'm12', 'ult']) for (const n of VOICES[id]) this.loadVoice(n);
    for (const f of ['slam', 'slam_big', 'multikill']) if (!this.vBufs['sfx/' + f]) this.loadFile('sfx/' + f);
  }

  // switch the music style; the current scene's music restarts in the new style
  setStyle(style) {
    this.style = MUSIC[style] ? style : 'calm';
    if (this.wantPad) this.startPad(this.wantPad);
  }

  setMuted(m) {
    this.muted = m;
    this.session();
    if (this.master) this.master.gain.setTargetAtTime(m ? 0 : 0.55, this.ctx.currentTime, 0.05);
  }
  tone(type, f, f2, dur, vol, delay = 0) {
    const c = this.ctx, t = c.currentTime + delay;
    const o = c.createOscillator(), g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f, t);
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(this.sfxBus);
    o.start(t);
    o.stop(t + dur + 0.02);
  }
  noise(dur, vol, f1, f2, delay = 0) {
    const c = this.ctx, t = c.currentTime + delay;
    const s = c.createBufferSource();
    s.buffer = this.noiseBuf;
    const fl = c.createBiquadFilter();
    fl.type = 'lowpass';
    fl.frequency.setValueAtTime(f1, t);
    fl.frequency.exponentialRampToValueAtTime(f2, t + dur);
    const g = c.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(fl).connect(g).connect(this.sfxBus);
    s.start(t);
    s.stop(t + dur + 0.02);
  }
  // Every sound of the hero, by the Fire style chosen in Settings: their fire, its hits and kills,
  // the ultimate, the Light Step, a level, a combo, an evolution. Astral light rings like glass,
  // bells and a choir (notes of a pentatonic scale, so a stream of them makes a tune); Alien tech
  // zaps like a laser (square and saw sweeps, charge and discharge, a crackle of noise). The
  // world's own sounds (foes, bosses, alarms, chests, the map) are the same in both.
  fireSound(name) {
    const st = this.fire || 'astral', sv = FIRE_SAMPLES[name];
    if (sv !== undefined) {
      // (the style's four files load as soon as it is first heard)
      if (this._firePre !== st) {
        this._firePre = st;
        for (const n in FIRE_SAMPLES) if (!this.vBufs[`sfx/fire/${st}_${n}`]) this.loadFile(`sfx/fire/${st}_${n}`);
      }
      // (each shot a touch higher or lower, so a stream of them never sounds like one sound looped)
      if (this.sample(`fire/${st}_${name}`, sv, name === 'shoot' || name === 'hit' ? 0.94 + Math.random() * 0.12 : 1)) return true;
    }
    const FS = FIRE_SOUNDS[this.fire];
    if (FS && FS[name]) {
      FS[name](this);
      return true;
    }
    if (this.fire === 'alien') {
      switch (name) {
        case 'shoot': this.tone('square', 1600, 260, 0.09, 0.02); return true;
        case 'hit': this.tone('square', 190, 90, 0.05, 0.026); this.noise(0.04, 0.025, 3000, 800); return true;
        case 'kill': this.noise(0.12, 0.06, 4000, 300); this.tone('sawtooth', 300, 80, 0.1, 0.03); return true;
        case 'crit': this.tone('sawtooth', 900, 1800, 0.07, 0.025); return true;
        case 'zap': this.tone('sawtooth', 220, 110, 0.18, 0.04); this.tone('square', 880, 440, 0.12, 0.014); return true;
        case 'pulse': this.tone('sawtooth', 110, 55, 0.35, 0.07); this.noise(0.3, 0.06, 1200, 150); return true;
        case 'tick': this.tone('square', 2400, 0, 0.02, 0.014); return true;
        // the ultimate: a rising charge, then the discharge (a crack, a falling square, a low thump)
        case 'flash': this.tone('sawtooth', 80, 1400, 0.45, 0.06); this.tone('square', 160, 2800, 0.45, 0.02); this.noise(1.0, 0.26, 6000, 80, 0.45); this.tone('square', 1800, 60, 0.9, 0.1, 0.45); this.tone('sine', 70, 28, 1.0, 0.3, 0.45); return true;
        case 'whoosh': this.tone('sawtooth', 300, 1800, 0.18, 0.04); this.noise(0.2, 0.06, 2000, 6000); return true;
        case 'level': [440, 554, 659, 880].forEach((f, i) => this.tone('square', f, 0, 0.12, 0.04, i * 0.05)); return true;
        case 'combo': [880, 1175, 1568, 2093].forEach((f, i) => this.tone('square', f, 0, 0.08, 0.03, i * 0.04)); return true;
        case 'evolve': this.tone('sawtooth', 110, 880, 0.6, 0.06); [440, 554, 659, 880, 1109, 1319].forEach((f, i) => this.tone('square', f, 0, 0.14, 0.035, 0.3 + i * 0.05)); this.noise(0.8, 0.06, 4000, 400, 0.3); return true;
        case 'burst': this.noise(0.5, 0.2, 5000, 200); [523, 659, 784, 1047].forEach((f, i) => this.tone('square', f, 0, 0.12, 0.04, 0.05 + i * 0.04)); return true;
        default: return false;
      }
    }
    switch (name) {
      case 'shoot': {
        const f = [1047, 1175, 1319, 1568, 1760][(this.fireNote = ((this.fireNote || 0) + 1 + Math.floor(Math.random() * 2)) % 5)];
        this.tone('sine', f, 0, 0.13, 0.03);
        this.tone('sine', f * 2.01, 0, 0.07, 0.01);
        return true;
      }
      case 'hit': this.tone('triangle', 2093, 1760, 0.05, 0.016); return true;
      case 'kill': this.tone('sine', 1568, 0, 0.16, 0.032); this.tone('sine', 2349, 0, 0.12, 0.018, 0.03); return true;
      case 'crit': this.tone('sine', 2637, 0, 0.14, 0.028); this.tone('triangle', 3136, 0, 0.1, 0.014, 0.02); return true;
      case 'zap': this.tone('sine', 1200, 2400, 0.14, 0.03); this.noise(0.14, 0.025, 9000, 4000); return true;
      case 'pulse': this.tone('sine', 392, 0, 0.5, 0.08); this.tone('sine', 784, 0, 0.35, 0.03); return true;
      case 'tick': this.tone('sine', 3136, 0, 0.04, 0.012); return true;
      // the ultimate: a breath of air, a choir chord swelling, bells falling through it
      case 'flash': this.noise(1.5, 0.12, 9000, 2500); [262, 330, 392, 523].forEach((f) => { this.tone('sine', f, 0, 1.6, 0.06); this.tone('triangle', f * 2, 0, 1.2, 0.015); }); [2637, 2093, 1568, 1319, 1047].forEach((f, i) => this.tone('sine', f, 0, 0.6, 0.035, 0.12 + i * 0.08)); this.tone('sine', 65, 40, 1.2, 0.2); return true;
      case 'whoosh': this.noise(0.35, 0.07, 3000, 9000); this.tone('sine', 880, 1760, 0.25, 0.03); return true;
      case 'level': [523, 659, 784, 1047, 1319].forEach((f, i) => this.tone('sine', f, 0, 0.5, 0.06, i * 0.05)); return true;
      case 'combo': [1047, 1319, 1568, 2093].forEach((f, i) => this.tone('sine', f, 0, 0.3, 0.04, i * 0.04)); return true;
      case 'evolve': [392, 523, 659, 784, 1047, 1319, 1568, 2093].forEach((f, i) => this.tone('sine', f, 0, 0.7, 0.06, i * 0.05)); this.noise(1.2, 0.06, 9000, 3000); return true;
      case 'burst': this.noise(0.6, 0.1, 9000, 3000); [1568, 2093, 2637, 3136].forEach((f, i) => this.tone('sine', f, 0, 0.4, 0.04, 0.05 + i * 0.04)); return true;
      default: return false;
    }
  }
  play(name, n = 0) {
    if (!this.ctx || this.muted) return;
    const now = performance.now();
    const gap = { shoot: 70, hit: 45, kill: 35, pickup: 40, zap: 80, pulse: 120, crystal: 60, crit: 60, tick: 30 }[name] || 0;
    if (gap && now - (this.last[name] || 0) < gap) return;
    const prev = this.last[name] || 0;
    this.last[name] = now;
    if (this.fireSound(name)) return;
    switch (name) {
      case 'shoot': this.tone('sine', 980, 1500, 0.06, 0.035); break;
      case 'hit': this.tone('square', 240, 120, 0.05, 0.025); break;
      case 'kill': this.tone('triangle', 620, 180, 0.09, 0.05); break;
      case 'pickup': {
        // rising chime ladder while gems keep coming in
        this.ladder = now - prev < 400 ? Math.min((this.ladder || 0) + 1, 24) : 0;
        const f = 880 * Math.pow(2, this.ladder / 12);
        this.tone('sine', f, f * 1.25, 0.07, 0.035);
        break;
      }
      case 'crit': this.tone('square', 1500, 700, 0.06, 0.03); break;
      case 'tick': this.tone('square', 1900, 0, 0.025, 0.02); break;
      case 'rare': [880, 1320, 1760].forEach((f, i) => this.tone('triangle', f, 0, 0.14, 0.05, i * 0.05)); break;
      case 'combo': [659, 880, 1175, 1568].forEach((f, i) => this.tone('square', f, 0, 0.1, 0.035, i * 0.05)); break;
      case 'slam': if (this.sample('slam', 0.32)) break; this.noise(0.18, 0.12, 900, 6000); this.tone('sine', 150, 42, 0.55, 0.3, 0.12); this.noise(0.45, 0.16, 3500, 200, 0.12); [1568, 2093, 2637].forEach((f, i) => this.tone('triangle', f, 0, 0.5, 0.025, 0.16 + i * 0.05)); break;
      case 'slamBig': if (this.sample('slam_big', 0.4)) break; this.noise(0.3, 0.14, 600, 7000); this.tone('sine', 120, 30, 1.1, 0.38, 0.22); this.tone('sawtooth', 60, 40, 0.6, 0.05, 0.22); this.noise(0.9, 0.18, 5000, 150, 0.22); [523, 784, 1047, 1568, 2093].forEach((f, i) => this.tone('triangle', f, 0, 0.9, 0.04, 0.26 + i * 0.04)); break;
      case 'mkill': if (this.sample('multikill', 0.28)) break; this.noise(0.1, 0.16, 9000, 2500); this.tone('sawtooth', 2400, 300, 0.22, 0.04); this.tone('sine', 220, 60, 0.3, 0.18, 0.03); break;
      case 'chest': this.tone('sine', 140, 220, 0.5, 0.12); this.noise(0.6, 0.05, 1500, 300); break;
      case 'burst': this.noise(0.5, 0.2, 8000, 400); [523, 784, 1047, 1568].forEach((f, i) => this.tone('triangle', f, 0, 0.4, 0.06, 0.05 + i * 0.04)); break;
      case 'evolve': [392, 523, 659, 784, 1047, 1319, 1568].forEach((f, i) => this.tone('triangle', f, 0, 0.35, 0.07, i * 0.06)); this.noise(1, 0.08, 9000, 500); break;
      case 'vortex': this.tone('sine', 200, 1600, 0.8, 0.1); this.noise(0.8, 0.08, 400, 6000); break;
      case 'crystal': this.tone('sine', 1568, 0, 0.12, 0.06); this.tone('sine', 2093, 0, 0.18, 0.05, 0.06); break;
      case 'heal': this.tone('sine', 660, 990, 0.25, 0.07); break;
      case 'zap': this.noise(0.12, 0.08, 6000, 1200); this.tone('sawtooth', 1800, 400, 0.1, 0.02); break;
      case 'pulse': this.tone('sine', 220, 70, 0.35, 0.12); this.noise(0.3, 0.05, 2400, 200); break;
      case 'level': [523, 659, 784, 1047].forEach((f, i) => this.tone('triangle', f, 0, 0.18, 0.07, i * 0.07)); break;
      case 'hurt': this.tone('sawtooth', 190, 70, 0.18, 0.09); break;
      case 'flash': this.noise(1.3, 0.25, 9000, 120); this.tone('sine', 90, 30, 1.2, 0.3); break;
      case 'alarm': this.tone('square', 440, 330, 0.18, 0.05); this.tone('square', 440, 330, 0.18, 0.05, 0.22); break;
      case 'boss': this.tone('sawtooth', 70, 45, 1.6, 0.18); this.noise(1.5, 0.12, 800, 80); break;
      case 'bossfire': this.tone('square', 300, 90, 0.25, 0.05); break;
      case 'bossdie': this.noise(2.2, 0.35, 5000, 60); this.tone('sine', 120, 25, 2, 0.3); break;
      case 'win': [523, 659, 784, 1047, 1319].forEach((f, i) => this.tone('triangle', f, 0, 0.3, 0.07, i * 0.09)); break;
      case 'lose': [440, 370, 311, 262].forEach((f, i) => this.tone('triangle', f, 0, 0.35, 0.07, i * 0.14)); break;
      case 'click': this.tone('sine', 700, 900, 0.05, 0.04); break;
      case 'freed': [523, 659, 784, 1047].forEach((f, i) => this.tone('triangle', f, 0, 0.22, 0.07, i * 0.11)); [523, 659, 784, 1047, 1319].forEach((f) => this.tone('sine', f, 0, 1.6, 0.035, 0.5)); this.noise(1.6, 0.02, 9000, 3000); break;
      case 'heart': this.tone('sine', 62, 38, 0.13, 0.22); this.tone('sine', 58, 36, 0.12, 0.16, 0.2); break;
      case 'rise': [392, 523, 659, 880, 1175].forEach((f, i) => this.tone('sine', f, f * 1.5, 0.9, 0.045, i * 0.16)); this.noise(1.4, 0.025, 9000, 2500); break;
      case 'portal': this.tone('sine', 300, 1400, 0.35, 0.09); this.noise(0.4, 0.08, 6000, 800); break;
      case 'boom': this.noise(0.6, 0.22, 2500, 60); this.tone('sine', 110, 40, 0.5, 0.18); break;
      case 'warp': this.noise(1.4, 0.16, 200, 9000); this.tone('sawtooth', 60, 900, 1.3, 0.05); break;
      case 'drum': {
        // build-up: a rising roll of soft hits
        for (let i = 0; i < 14; i++) this.noise(0.06, 0.04 + i * 0.006, 900 + i * 80, 200, i * 0.065);
        this.tone('sine', 80, 160, 1.0, 0.08);
        break;
      }
      case 'reveal': {
        const f = 523 * Math.pow(2, (n * 3) / 12);
        this.tone('triangle', f, 0, 0.3, 0.08);
        this.tone('sine', f * 2, 0, 0.25, 0.04, 0.04);
        break;
      }
      case 'seal': this.tone('sine', 220, 110, 0.6, 0.08); this.tone('triangle', 330, 165, 0.6, 0.05, 0.08); this.noise(0.5, 0.04, 3000, 400); break;
      case 'whoosh': this.noise(1.2, 0.12, 300, 3000); this.tone('sine', 180, 420, 1.1, 0.06); break;
      default: break;
    }
  }
  // background music for a scene (the root note changes per scene), in the chosen style
  startPad(root = 55, theme = null) {
    this.wantPad = root;
    this.wantTheme = theme;
    if (!this.ctx) return;
    this.stopPad();
    // a scene's own theme (the Source) plays unless music is turned off
    const style = this.style === 'off' ? 'off' : theme || this.style;
    const S = MUSIC[style] || MUSIC.calm;
    if (style === 'off') return;
    const c = this.ctx;
    const bus = c.createGain();
    bus.gain.value = 0;
    bus.gain.setTargetAtTime(1, c.currentTime, 1.2);
    bus.connect(this.musicBus);
    // a soft echo gives the music some space
    const delay = c.createDelay(1);
    delay.delayTime.value = 0.36;
    const fb = c.createGain(), wet = c.createGain();
    fb.gain.value = 0.3;
    wet.gain.value = 0.3;
    bus.connect(delay);
    delay.connect(fb).connect(delay);
    delay.connect(wet).connect(this.musicBus);
    const P = { bus, delay, wet, root, next: c.currentTime + 0.15, step: 0 };
    this.pad = P;
    const tick = () => {
      if (this.pad !== P) return;
      while (P.next < c.currentTime + 0.6) {
        try {
          S.beat(this, P, P.next, P.step);
        } catch (e) { /* one bad note must never stop the music */ }
        P.next += S.step;
        P.step++;
      }
    };
    P.timer = setInterval(tick, 150);
    tick();
  }

  stopPad() {
    if (!this.pad || !this.ctx) return;
    const P = this.pad;
    clearInterval(P.timer);
    P.bus.gain.setTargetAtTime(0, this.ctx.currentTime, 0.35);
    setTimeout(() => {
      P.bus.disconnect();
      P.wet.disconnect();
    }, 2500);
    this.pad = null;
  }

  // one musical note on the music bus: attack, then a long soft release
  voice(P, t, f, dur, type, vol, attack, release) {
    const c = this.ctx, o = c.createOscillator(), g = c.createGain();
    o.type = type;
    o.frequency.value = f;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + Math.max(0.005, attack));
    g.gain.setValueAtTime(vol, t + Math.max(attack, dur - release));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(P.bus);
    o.start(t);
    o.stop(t + dur + 0.05);
  }

  kick(P, t, vol) {
    const c = this.ctx, o = c.createOscillator(), g = c.createGain();
    o.frequency.setValueAtTime(130, t);
    o.frequency.exponentialRampToValueAtTime(42, t + 0.18);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.3);
    o.connect(g).connect(P.bus);
    o.start(t);
    o.stop(t + 0.32);
  }

  hiss(P, t, dur, vol, f1, f2) {
    const c = this.ctx, s = c.createBufferSource(), fl = c.createBiquadFilter(), g = c.createGain();
    s.buffer = this.noiseBuf;
    fl.type = 'bandpass';
    fl.frequency.setValueAtTime(f1, t);
    fl.frequency.exponentialRampToValueAtTime(f2, t + dur);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(fl).connect(g).connect(P.bus);
    s.start(t, Math.random() * 0.5, dur + 0.05);
  }
}
