// The ending at the Heart of Sol: once the heart is broken open, the roads chosen at the eight stars
// come home to it, and the story ends one of three ways (ENDINGS, endingOf in data.js):
// - The Rekindling (mostly light): Sol burns white again, and the dome opens to the Source.
// - The Black Throne (mostly shadow): the black sun bows, and its throne is yours.
// - The Eclipse Kept (balanced, or no star walked): a black sun with a white heart; Duality holds.
// A short scene drawn in code on a 2D canvas (about 24 s, skippable), then the end card: the ending,
// the roads at each star, the endings seen, and how to see another. Then the run's results.
import { ENDINGS, STAR, WORLDS } from './data.js';

const SHADOW = [255, 42, 72], LIGHT = [255, 242, 200], NONE = [70, 62, 96], VIOLET = [180, 140, 255];
const rgba = (c, a) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
const mix = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
const clamp01 = (x) => Math.max(0, Math.min(1, x));
const ease = (x) => { x = clamp01(x); return x * x * (3 - 2 * x); };
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

const LINES = {
  common: [[0.8, 'The Shroud of Sol breaks.'], [3.8, 'Under it, the dome’s own heart still beats, dim with the shadow of every war.'], [7.4, 'The roads you walked at the stars come home to it.']],
  light: [[11, 'Every light you kept returns to it.'], [15, 'Sol burns white again.'], [19, 'And the dome opens. Every world sees the Source.']],
  shadow: [[11, 'You took the shadow at the stars, and it knows you.'], [15, 'The black sun bows to you.'], [19, 'Its throne is yours. The dome stays dark, unless someone walks the other road.']],
  balance: [[11, 'Light and shadow, carried in equal measure.'], [15, 'Sol stays as it is: a black sun with a white heart.'], [19, 'The worlds keep their free will. Duality holds.']],
};
const END_T = 23.5; // when the end card comes up

const starName = (w) => (w === 'moon' ? 'The Moon' : (WORLDS.find((x) => x.id === w) || { name: w }).name);

const CSS = `
#ending{position:fixed;inset:0;z-index:9000;background:#000;color:#fff;font-family:system-ui,-apple-system,"Segoe UI",Roboto,Arial,"DW Symbols","DW Emoji","DW Math",sans-serif;overflow:hidden;user-select:none}
#ending canvas{position:absolute;inset:0;width:100%;height:100%;display:block}
#ending .en-line{position:absolute;left:6%;right:6%;bottom:13%;text-align:center;font-size:clamp(17px,2.6vw,27px);line-height:1.4;font-weight:600;letter-spacing:.01em;text-shadow:0 2px 14px #000,0 0 30px rgba(0,0,0,.8);opacity:0;transition:opacity .9s}
#ending .en-skip{position:absolute;top:max(14px,env(safe-area-inset-top));right:16px;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.22);color:#fff;border-radius:999px;padding:8px 16px;font:700 13px/1 inherit;letter-spacing:.12em;cursor:pointer}
#ending .en-card{position:absolute;left:50%;top:50%;transform:translate(-50%,-46%);width:min(560px,92vw);max-height:92vh;overflow:auto;text-align:center;padding:26px 22px 22px;border-radius:22px;background:rgba(6,4,14,.78);border:1px solid rgba(255,255,255,.16);box-shadow:0 0 60px -10px var(--ec);backdrop-filter:blur(6px);opacity:0;transition:opacity 1.2s,transform 1.2s}
#ending .en-card.on{opacity:1;transform:translate(-50%,-50%)}
#ending .en-k{font-size:12px;font-weight:800;letter-spacing:.34em;color:#cfc4e8}
#ending .en-t{margin:8px 0 2px;font-size:clamp(28px,5vw,40px);font-weight:900;letter-spacing:.04em;color:var(--ec);text-shadow:0 0 22px var(--ec)}
#ending .en-s{font-size:15px;color:#d8d0ee;margin-bottom:16px}
#ending .en-roads{display:flex;justify-content:center;gap:6px;flex-wrap:wrap;margin:6px 0 14px}
#ending .en-road{display:flex;flex-direction:column;align-items:center;gap:5px;width:64px;font-size:10.5px;font-weight:700;color:#b9b0d4;letter-spacing:.04em}
#ending .en-road i{width:16px;height:16px;border-radius:50%;background:var(--rc);box-shadow:0 0 12px var(--rc)}
#ending .en-road.none i{box-shadow:none;opacity:.6}
#ending .en-n{font-size:13.5px;color:#cfc4e8;margin:4px 0 6px}
#ending .en-n b{color:#fff}
#ending .en-hint{font-size:13.5px;line-height:1.5;color:#a9a0c4;margin:0 0 16px}
#ending .en-go{background:linear-gradient(135deg,#fff6dc,#ffd27a);color:#2a1a02;border:0;border-radius:999px;padding:13px 34px;font:800 15px/1 inherit;letter-spacing:.1em;cursor:pointer;box-shadow:0 0 24px rgba(255,220,140,.5)}
`;

export function playEnding(app, ending, onDone) {
  const kind = ENDINGS[ending.kind] ? ending.kind : 'balance', E = ENDINGS[kind];
  const align = (app.save && app.save.align) || {};
  const stars = Object.keys(STAR).map((w) => ({ w, name: starName(w), a: align[w] && align[w].a }));
  if (!document.getElementById('endingCss')) {
    const st = document.createElement('style');
    st.id = 'endingCss';
    st.textContent = CSS;
    document.head.appendChild(st);
  }
  const root = document.createElement('div');
  root.id = 'ending';
  root.innerHTML = `<canvas></canvas><div class="en-line"></div><button class="en-skip">SKIP ›</button><div class="en-card" style="--ec:${E.c}"></div>`;
  document.body.appendChild(root);
  const cv = root.querySelector('canvas'), cx = cv.getContext('2d');
  const lineEl = root.querySelector('.en-line'), card = root.querySelector('.en-card'), skip = root.querySelector('.en-skip');
  const lines = [...LINES.common, ...LINES[kind]];
  const calm = matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  let W = 0, H = 0, dpr = 1;
  const size = () => {
    dpr = Math.min(2, window.devicePixelRatio || 1);
    W = cv.width = Math.round(innerWidth * dpr);
    H = cv.height = Math.round(innerHeight * dpr);
  };
  size();
  addEventListener('resize', size);
  // the dust drawn into the heart, and the cracks of the black throne (fixed, so they grow, not jump)
  const dust = Array.from({ length: 140 }, () => ({ a: Math.random() * Math.PI * 2, r: 0.3 + Math.random() * 1.2, s: 0.04 + Math.random() * 0.08, z: Math.random() }));
  const cracks = Array.from({ length: 11 }, (_, i) => {
    let a = (i / 11) * Math.PI * 2 + Math.random() * 0.4, r = 0;
    const pts = [[0, 0]];
    while (r < 1) { r += 0.12 + Math.random() * 0.14; a += (Math.random() - 0.5) * 0.7; pts.push([Math.cos(a) * r, Math.sin(a) * r]); }
    return pts;
  });
  let t = 0, last = performance.now(), raf = 0, cardOn = false, lineAt = -1, done = false, stepDt = 0.016;

  const showCard = () => {
    if (cardOn) return;
    cardOn = true;
    skip.remove();
    lineEl.style.opacity = 0;
    const roads = stars.map((s) => `<div class="en-road ${s.a ? '' : 'none'}" style="--rc:${s.a === 'light' ? '#fff2c8' : s.a === 'shadow' ? '#ff2a48' : '#463e60'}"><i></i>${esc(s.name)}</div>`).join('');
    const L = ending.L || 0, D = ending.D || 0;
    const tally = L + D ? `Your roads: <b>${L}</b> light, <b>${D}</b> shadow` : 'You walked no star’s Bargain: the balance held on its own';
    const hint = ending.seen >= 3
      ? 'You have walked every road. The dome remembers each of them.'
      : kind === 'balance'
        ? 'Walk the stars’ Bargains on one road, light or shadow, and the Heart of Sol will answer differently.'
        : `Walk some stars’ Bargains again on the ${kind === 'light' ? 'shadow' : 'light'} road, and the Heart of Sol will answer differently.`;
    card.innerHTML = `<div class="en-k">THE END</div><div class="en-t">${esc(E.name)}</div><div class="en-s">${esc(E.short)}</div>
      <div class="en-roads">${roads}</div><div class="en-n">${tally}</div><div class="en-n">Endings seen: <b>${ending.seen} of 3</b>${ending.first ? ' · <b>new</b>' : ''}</div>
      <p class="en-hint">${hint}</p><button class="en-go">CONTINUE</button>`;
    requestAnimationFrame(() => card.classList.add('on'));
    card.querySelector('.en-go').onclick = finish;
  };
  const finish = () => {
    if (done) return;
    done = true;
    cancelAnimationFrame(raf);
    removeEventListener('resize', size);
    root.style.transition = 'opacity .6s';
    root.style.opacity = 0;
    setTimeout(() => root.remove(), 650);
    onDone && onDone();
  };
  skip.onclick = () => { t = Math.max(t, END_T); showCard(); };

  const frame = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    t += dt;
    stepDt = dt;
    draw(t);
    // the words, one line at a time
    let cur = -1;
    for (let i = 0; i < lines.length; i++) if (t >= lines[i][0]) cur = i;
    if (!cardOn && cur !== lineAt) {
      lineAt = cur;
      lineEl.style.opacity = 0;
      if (cur >= 0) setTimeout(() => { if (!cardOn && lineAt === cur) { lineEl.textContent = lines[cur][1]; lineEl.style.opacity = 1; } }, 450);
    }
    if (t >= END_T) showCard();
    raf = requestAnimationFrame(frame);
  };

  function draw(t) {
    const S = Math.min(W, H), R = S * 0.15, X = W / 2, Y = H * 0.44;
    const k = ease((t - 10) / 9); // the ending's own change
    const beatRate = kind === 'shadow' ? 1 + k * 0.3 : 1 - k * 0.3;
    const p = (t * beatRate) % 1.1, beat = calm ? 0 : Math.max(Math.max(0, 1 - Math.abs(p - 0.08) / 0.09), 0.7 * Math.max(0, 1 - Math.abs(p - 0.3) / 0.09));
    // the sky
    const skyTop = kind === 'light' ? mix([6, 3, 14], [40, 52, 110], k) : kind === 'shadow' ? mix([6, 3, 14], [30, 2, 8], k) : mix([6, 3, 14], [22, 12, 40], k);
    const g = cx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, rgba(skyTop, 1));
    g.addColorStop(1, rgba([2, 1, 5], 1));
    cx.globalAlpha = 1;
    cx.fillStyle = g;
    cx.fillRect(0, 0, W, H);
    const fadeIn = ease(t / 2.5);
    cx.globalAlpha = fadeIn;
    // the dome overhead: a great arc of glass; in the Rekindling it opens to the Source
    const open = kind === 'light' ? ease((t - 17) / 4) : 0;
    cx.lineWidth = 2 * dpr;
    cx.strokeStyle = rgba(kind === 'shadow' ? mix(VIOLET, SHADOW, k) : VIOLET, 0.35 + open * 0.3);
    const gap = open * 0.55;
    cx.beginPath();
    cx.ellipse(X, H * 1.05, W * 0.62, H * 0.98, 0, Math.PI * 1.04, Math.PI * (1.5 - gap * 0.5));
    cx.stroke();
    cx.beginPath();
    cx.ellipse(X, H * 1.05, W * 0.62, H * 0.98, 0, Math.PI * (1.5 + gap * 0.5), Math.PI * 1.96);
    cx.stroke();
    if (open > 0) {
      const lg = cx.createLinearGradient(0, 0, 0, Y);
      lg.addColorStop(0, rgba([255, 255, 255], 0.75 * open));
      lg.addColorStop(1, rgba(LIGHT, 0));
      cx.fillStyle = lg;
      cx.beginPath();
      cx.moveTo(X - W * 0.12 * open, 0);
      cx.lineTo(X + W * 0.12 * open, 0);
      cx.lineTo(X + R * 1.1, Y);
      cx.lineTo(X - R * 1.1, Y);
      cx.fill();
    }
    // dust falling into the heart (in the Rekindling it flows out instead)
    for (const d of dust) {
      const dir = kind === 'light' && t > 12 ? -1 : 1;
      d.r -= d.s * stepDt * 0.6 * dir;
      if (d.r < 0.25) d.r = 1.5;
      if (d.r > 1.6) d.r = 0.3;
      d.a += 0.002 * (1 + d.z);
      const rr = R * (1 + d.r * 3);
      const c = kind === 'light' ? mix(SHADOW, LIGHT, k) : kind === 'shadow' ? SHADOW : d.z > 0.5 ? LIGHT : SHADOW;
      cx.fillStyle = rgba(c, 0.25 + d.z * 0.4);
      cx.fillRect(X + Math.cos(d.a) * rr, Y + Math.sin(d.a) * rr * 0.62, (1 + d.z * 1.5) * dpr, (1 + d.z * 1.5) * dpr);
    }
    // the eight stars round the heart, each lit with the road chosen there, a beam to the heart
    const reveal = (i) => ease((t - 4.6 - i * 0.55) / 0.6);
    stars.forEach((s, i) => {
      const a = -Math.PI / 2 + (i / stars.length) * Math.PI * 2 + t * 0.03;
      const sx = X + Math.cos(a) * R * 2.75, sy = Y + Math.sin(a) * R * 2.75 * 0.62;
      const v = reveal(i);
      if (v <= 0) return;
      let c = s.a === 'light' ? LIGHT : s.a === 'shadow' ? SHADOW : NONE;
      if (kind === 'shadow') c = mix(c, SHADOW, ease((t - 14 - i * 0.3) / 1.2) * (s.a === 'light' ? 0.85 : 1));
      if (kind === 'light' && s.a !== 'shadow') c = mix(c, LIGHT, k);
      const lit = s.a ? 1 : 0.4;
      cx.strokeStyle = rgba(c, 0.5 * v * lit * (0.6 + beat * 0.4));
      cx.lineWidth = (s.a ? 2 : 1) * dpr;
      // (the beam grows from the star to the edge of the corona)
      const reach = v * 0.55;
      cx.beginPath();
      cx.moveTo(sx, sy);
      cx.lineTo(sx + (X - sx) * reach, sy + (Y - sy) * reach);
      cx.stroke();
      const rg = cx.createRadialGradient(sx, sy, 0, sx, sy, R * 0.32);
      rg.addColorStop(0, rgba(c, 0.95 * v * lit));
      rg.addColorStop(1, rgba(c, 0));
      cx.fillStyle = rg;
      cx.beginPath();
      cx.arc(sx, sy, R * 0.32, 0, Math.PI * 2);
      cx.fill();
      cx.fillStyle = rgba([255, 255, 255], 0.9 * v * lit);
      cx.beginPath();
      cx.arc(sx, sy, R * 0.05, 0, Math.PI * 2);
      cx.fill();
    });
    // the corona and its rays
    const corona = kind === 'light' ? mix(SHADOW, LIGHT, k) : kind === 'shadow' ? mix(SHADOW, [180, 0, 30], k) : SHADOW;
    const corona2 = kind === 'balance' ? mix(SHADOW, LIGHT, k) : corona;
    const cr = R * (1.25 + beat * 0.06 + (kind === 'light' ? k * 0.35 : 0));
    for (const [c, from, to] of [[corona, Math.PI * 0.5, Math.PI * 1.5], [corona2, -Math.PI * 0.5, Math.PI * 0.5]]) {
      const cg = cx.createRadialGradient(X, Y, R * 0.95, X, Y, cr * 1.6);
      cg.addColorStop(0, rgba(c, 0.95));
      cg.addColorStop(0.35, rgba(c, 0.35));
      cg.addColorStop(1, rgba(c, 0));
      cx.fillStyle = cg;
      cx.beginPath();
      cx.moveTo(X, Y);
      cx.arc(X, Y, cr * 1.6, from, to);
      cx.fill();
    }
    if (kind === 'light' && k > 0) {
      cx.save();
      cx.translate(X, Y);
      cx.rotate(t * 0.05);
      for (let i = 0; i < 16; i++) {
        cx.rotate((Math.PI * 2) / 16);
        const len = R * (2 + k * 5) * (i % 2 ? 0.7 : 1);
        const rg = cx.createLinearGradient(0, 0, len, 0);
        rg.addColorStop(0, rgba(LIGHT, 0.5 * k));
        rg.addColorStop(1, rgba(LIGHT, 0));
        cx.fillStyle = rg;
        cx.beginPath();
        cx.moveTo(R * 0.9, -R * 0.08);
        cx.lineTo(len, 0);
        cx.lineTo(R * 0.9, R * 0.08);
        cx.fill();
      }
      cx.restore();
    }
    // heartbeats: rings going out from the heart
    if (!calm) {
      const rp = ((t * beatRate) % 1.1) / 1.1;
      cx.strokeStyle = rgba(kind === 'light' ? mix(SHADOW, LIGHT, k) : SHADOW, 0.4 * (1 - rp));
      cx.lineWidth = 2 * dpr;
      cx.beginPath();
      cx.ellipse(X, Y, R * (1.1 + rp * 2.2), R * (1.1 + rp * 2.2) * 0.62, 0, 0, Math.PI * 2);
      cx.stroke();
    }
    // the heart itself: a black disc, which the ending changes
    const hr = R * (1 + beat * 0.05);
    if (kind === 'balance') {
      // a black sun with a white heart: the disc stays black, and a core of light opens at its centre
      // and holds there, beating (the corona round it is half crimson, half gold)
      cx.fillStyle = rgba([4, 2, 8], 1);
      cx.beginPath(); cx.arc(X, Y, hr, 0, Math.PI * 2); cx.fill();
      const cr2 = hr * 0.42 * k * (1 + beat * 0.08);
      if (cr2 > 0.5) {
        const wg = cx.createRadialGradient(X, Y, 0, X, Y, cr2 * 1.9);
        wg.addColorStop(0, rgba([255, 255, 255], 1));
        wg.addColorStop(0.5, rgba(LIGHT, 0.95));
        wg.addColorStop(1, rgba(LIGHT, 0));
        cx.fillStyle = wg;
        cx.beginPath(); cx.arc(X, Y, cr2 * 1.9, 0, Math.PI * 2); cx.fill();
        // a thin ring between the light and the dark, where they meet
        cx.strokeStyle = rgba(VIOLET, 0.7 * k);
        cx.lineWidth = 1.5 * dpr;
        cx.beginPath(); cx.arc(X, Y, cr2 * 2.2, 0, Math.PI * 2); cx.stroke();
      }
    } else {
      const fill = kind === 'light' ? mix([4, 2, 8], [255, 252, 240], k) : [4, 2, 8];
      const hg = cx.createRadialGradient(X - hr * 0.3, Y - hr * 0.3, hr * 0.1, X, Y, hr);
      hg.addColorStop(0, rgba(mix(fill, [255, 255, 255], kind === 'light' ? k * 0.5 : 0.04), 1));
      hg.addColorStop(1, rgba(fill, 1));
      cx.fillStyle = hg;
      cx.beginPath();
      cx.arc(X, Y, hr, 0, Math.PI * 2);
      cx.fill();
    }
    // the veins of shadow; in the Black Throne they spread across the whole heart and glow
    // (how far they reach, and how bright: in the other endings they fade as the heart changes)
    const veins = kind === 'shadow' ? 0.45 + k * 0.55 : 1;
    const veinA = kind === 'shadow' ? 1 : 0.55 * (1 - ease((t - 9.5) / 4));
    if (veinA > 0.01) {
      cx.save();
      cx.beginPath();
      cx.arc(X, Y, hr, 0, Math.PI * 2);
      cx.clip();
      cx.strokeStyle = rgba(SHADOW, veinA * Math.min(1, 0.5 + beat * 0.5));
      cx.lineWidth = (1.4 + (kind === 'shadow' ? k * 1.6 : 0)) * dpr;
      cx.shadowColor = rgba(SHADOW, 1);
      cx.shadowBlur = 10 * dpr;
      for (const c of cracks) {
        cx.beginPath();
        const n = Math.max(2, Math.ceil(c.length * veins));
        for (let i = 0; i < n; i++) (i ? cx.lineTo : cx.moveTo).call(cx, X + c[i][0] * hr, Y + c[i][1] * hr);
        cx.stroke();
      }
      cx.restore();
    }
    // the black throne rises before the black sun, and a small figure takes it
    if (kind === 'shadow') {
      const up = ease((t - 16) / 3.5);
      if (up > 0) {
        // (it stops with its back just under the heart's centre: the black sun crowns it)
        const bw = R * 1.1, bh = R * 1.9, by = H - (H - Y - R * 0.95) * up;
        cx.fillStyle = rgba([3, 1, 4], 1);
        cx.shadowColor = rgba(SHADOW, 0.9);
        cx.shadowBlur = 18 * dpr;
        cx.beginPath();
        // a stepped seat with a tall pointed back
        cx.moveTo(X - bw, by + bh);
        cx.lineTo(X - bw, by + bh * 0.55);
        cx.lineTo(X - bw * 0.55, by + bh * 0.55);
        cx.lineTo(X - bw * 0.55, by + bh * 0.1);
        cx.lineTo(X, by - bh * 0.35);
        cx.lineTo(X + bw * 0.55, by + bh * 0.1);
        cx.lineTo(X + bw * 0.55, by + bh * 0.55);
        cx.lineTo(X + bw, by + bh * 0.55);
        cx.lineTo(X + bw, by + bh);
        cx.closePath();
        cx.fill();
        cx.shadowBlur = 0;
        const fig = ease((t - 19.5) / 1.5);
        if (fig > 0) {
          cx.fillStyle = rgba([255, 230, 236], 0.9 * fig);
          cx.beginPath();
          cx.arc(X, by + bh * 0.2, R * 0.09, 0, Math.PI * 2);
          cx.fill();
          cx.beginPath();
          cx.moveTo(X - R * 0.16, by + bh * 0.55);
          cx.lineTo(X, by + bh * 0.27);
          cx.lineTo(X + R * 0.16, by + bh * 0.55);
          cx.fill();
        }
      }
    }
    // the white of the Rekindling washes everything at its height
    if (kind === 'light') {
      const wash = ease((t - 18) / 2.5) * (1 - ease((t - 21) / 2.5));
      if (wash > 0) {
        cx.fillStyle = rgba([255, 252, 240], 0.55 * wash);
        cx.fillRect(0, 0, W, H);
      }
    }
    cx.globalAlpha = 1;
  }

  raf = requestAnimationFrame(frame);
  return { skip: () => skip.onclick(), finish };
}
