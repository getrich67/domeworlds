// The challenge's picture: shared with the link (Send it back, Challenge a friend, the Daily's Share), so the
// message shows the hero in battle, the stage, and the time or score to beat. Drawn in a canvas from the hero's
// battle shot (media/heroes/<id>.jpg): 1080 x 1080, a JPEG. Nothing is sent anywhere to make it.
import { MISSIONS, HEROES, WORLDS, DAILY_MODS } from './data.js';
import { cleanName, dawnOf, dawnPrize } from './challenge.js';

const S = 1080, PIC = 560, PAD = 56, BG = '#0a0f22';
const fmtInt = (n) => Math.floor(+n || 0).toLocaleString('en-US');
const fmtTime = (s) => { s = Math.max(0, Math.ceil(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
const DIFF = ['', 'Hard', 'Nightmare'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const SANS = 'system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif', SERIF = 'Georgia, "Times New Roman", serif';
const hex = (n) => '#' + n.toString(16).padStart(6, '0');
const loadImg = (src) => new Promise((res) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = src; });

// text as large as it may be up to `px`, but no wider than `w`
function fit(g, text, px, w, font) {
  for (; px > 12; px -= 2) { g.font = font(px); if (g.measureText(text).width <= w) break; }
  return px;
}
// spaced capitals (canvas letter-spacing is not in every Safari yet)
function spaced(g, text, x, y, gap) {
  for (const ch of text) { g.fillText(ch, x, y); x += g.measureText(ch).width + gap; }
  return x;
}
function pill(g, x, y, w, h) {
  const r = h / 2;
  g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
}

// c: { id, diff, time, hero, by } for a stage, { daily, day, score, hero, by } for a Daily (with r.mods as mods).
// An event's stage (dawnOf) is the dawn brought back: gold, a sunrise at the card's foot, the event's days and prize.
export async function drawChallengeCard(c, clipV = 0) {
  const H = HEROES[c.hero] || null, M = c.daily ? null : MISSIONS[c.id], E = c.daily ? null : dawnOf(c.id);
  const W = M ? WORLDS.find((w) => w.missions.includes(c.id) || (E && w.id === M.world)) : null;
  const accent = E ? '#ffc96e' : (H && H.color) || '#ffd27a';
  const cv = document.createElement('canvas');
  cv.width = cv.height = S;
  const g = cv.getContext('2d');
  g.fillStyle = BG; g.fillRect(0, 0, S, S);
  // the hero in battle (the shot's own caption, at its foot, is left out)
  const img = H ? await loadImg(`media/heroes/${c.hero}.jpg${clipV ? '?v=' + clipV : ''}`) : null;
  if (img) {
    const sh = img.height * 0.815, sw = Math.min(img.width, (sh * S) / PIC), sx = Math.max(0, (img.width - sw) / 2);
    g.drawImage(img, sx, 0, sw, sh, 0, 0, S, PIC);
  } else {
    const gr = g.createLinearGradient(0, 0, S, PIC); gr.addColorStop(0, W ? hex(W.color) : '#243a7a'); gr.addColorStop(1, BG);
    g.fillStyle = gr; g.fillRect(0, 0, S, PIC);
  }
  let gr = g.createLinearGradient(0, 0, 0, 190); gr.addColorStop(0, 'rgba(5, 8, 20, 0.8)'); gr.addColorStop(1, 'rgba(5, 8, 20, 0)');
  g.fillStyle = gr; g.fillRect(0, 0, S, 190);
  gr = g.createLinearGradient(0, PIC - 230, 0, PIC); gr.addColorStop(0, 'rgba(10, 15, 34, 0)'); gr.addColorStop(1, BG);
  g.fillStyle = gr; g.fillRect(0, PIC - 230, S, 230);
  if (E) {
    // the dawn: the sky lightening from night to amber toward the card's foot, and the sun's light rising under it
    const sky = g.createLinearGradient(0, PIC, 0, S);
    sky.addColorStop(0, BG); sky.addColorStop(0.35, '#271a3a'); sky.addColorStop(0.68, '#5c2c44'); sky.addColorStop(1, '#a8522f');
    g.fillStyle = sky; g.fillRect(0, PIC, S, S - PIC);
    const rg = g.createRadialGradient(S * 0.5, S + 240, 40, S * 0.5, S + 240, 700);
    rg.addColorStop(0, 'rgba(255, 214, 130, 0.95)'); rg.addColorStop(0.4, 'rgba(255, 160, 90, 0.45)'); rg.addColorStop(1, 'rgba(255, 120, 80, 0)');
    g.fillStyle = rg; g.fillRect(0, PIC, S, S - PIC);
  }
  g.textBaseline = 'alphabetic';
  // the name, and the challenge's mark
  g.fillStyle = '#ecd096'; g.font = `700 34px ${SANS}`;
  g.shadowColor = 'rgba(0, 0, 0, 0.6)'; g.shadowBlur = 10;
  spaced(g, 'DOMEWORLDS', PAD, 86, 7);
  g.shadowBlur = 0;
  g.font = `800 30px ${SANS}`;
  const tag = E ? '☀ THE SOLSTICE' : '⚔ CHALLENGE', tw = g.measureText(tag).width + 44;
  pill(g, S - PAD - tw, 50, tw, 50); g.fillStyle = accent; g.fill();
  g.fillStyle = '#0a0f22'; g.fillText(tag, S - PAD - tw + 22, 86);
  // the stage (or the Daily), and where it is
  const title = c.daily ? 'The Daily' : M ? M.name : 'A stage';
  const tpx = fit(g, title, 76, S - 2 * PAD, (px) => `italic 400 ${px}px ${SERIF}`);
  gr = g.createLinearGradient(0, 600, 0, 650); gr.addColorStop(0, '#fff8e6'); gr.addColorStop(0.55, '#ecd096'); gr.addColorStop(1, '#b89150');
  g.fillStyle = gr; g.shadowColor = 'rgba(233, 201, 131, 0.35)'; g.shadowBlur = 18;
  const up = E ? 16 : 0; // (the dawn's card has a line more: its prize)
  g.fillText(title, PAD, 640 - up + (76 - tpx) / 3);
  g.shadowBlur = 0;
  let sub;
  if (c.daily) {
    const [y, m, d] = String(c.day || '').split('-');
    sub = [`${+d} ${MONTHS[+m - 1] || ''} ${y}`, ...(c.mods || []).map((k) => (DAILY_MODS[k] ? DAILY_MODS[k].name : '')).filter(Boolean)].join(' · ');
  } else if (E) {
    const [, m, d1] = E.from.split('-');
    sub = `${E.name} · ${+d1} to ${+E.to.split('-')[2]} ${MONTHS[+m - 1]}${W ? ' · ' + W.name : ''}`;
  } else sub = [W ? `${W.name} · ${W.tag.split(' · ')[0]}` : '', DIFF[c.diff || 0]].filter(Boolean).join(' · ');
  g.fillStyle = '#aab6d6';
  fit(g, sub, 32, S - 2 * PAD, (px) => `500 ${px}px ${SANS}`);
  g.fillText(sub, PAD, 696 - up);
  // (the event's prize, while it can be won)
  const prize = E ? dawnPrize(E) : '';
  if (prize) { g.fillStyle = accent; fit(g, prize, 27, S - 2 * PAD, (px) => `600 ${px}px ${SANS}`); g.fillText(prize, PAD, 724); }
  // the time or score to beat, with who set it and as whom
  g.fillStyle = accent; g.font = `800 26px ${SANS}`;
  spaced(g, c.daily ? 'SCORED' : E ? 'BROUGHT BACK THE DAWN IN' : 'CLEARED IN', PAD, 774, 5);
  const big = c.daily ? fmtInt(c.score) : fmtTime(c.time);
  const by = cleanName(c.by) || 'A friend', as = H ? 'as ' + H.name : '';
  g.font = `700 40px ${SANS}`;
  const colW = Math.max(g.measureText(by).width, (g.font = `600 34px ${SANS}`, g.measureText(as).width));
  const bpx = fit(g, big, 184, S - 2 * PAD - colW - 44, (px) => `800 ${px}px ${SANS}`);
  g.fillStyle = '#ffffff'; g.shadowColor = accent; g.shadowBlur = 34;
  g.fillText(big, PAD - 4, 920);
  g.shadowBlur = 0;
  const cx = PAD + g.measureText(big).width + 40;
  g.fillStyle = '#ffffff'; g.font = `700 40px ${SANS}`; g.fillText(by, cx, 920 - Math.round(bpx * 0.38));
  g.fillStyle = accent; g.font = `600 34px ${SANS}`; g.fillText(as, cx, 920);
  // the ask, and where to play
  g.fillStyle = 'rgba(255, 255, 255, 0.05)'; g.fillRect(0, 968, S, S - 968);
  g.fillStyle = accent; g.globalAlpha = 0.6; g.fillRect(0, 968, S, 3); g.globalAlpha = 1;
  g.fillStyle = '#ffffff'; g.font = `800 46px ${SANS}`; g.fillText('Can you beat it?', PAD, 1040);
  g.fillStyle = '#9fb0d0'; g.font = `500 28px ${SANS}`; g.textAlign = 'right'; g.fillText('play.thelightworkers.co.uk', S - PAD, 1038); g.textAlign = 'left';
  return new Promise((res) => cv.toBlob((b) => res(b), 'image/jpeg', 0.9));
}
