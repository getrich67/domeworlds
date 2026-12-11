// Safari on Apple devices dithers the gradients a 2D canvas paints (a faint ±1 per colour channel, at
// random). The game paints its glows, light pools and soft shadows that way, and a texture is sent to
// the graphics chip with its colour divided by its alpha: where a glow fades out (alpha 5 of 255, say)
// that ±1 became ±50, a different error in red, green and blue, so the lit ground round the hero, the
// Frost Field and the light pools were speckled with magenta and green blotches (one texel stretched
// over a few pixels each). Seen on the iPhone; Chrome on a computer paints no dither.
// So on Apple's WebKit, every small canvas sent to the chip as a texture has the colour of its see-
// through pixels smoothed first (averaged with its neighbours, weighted by their alpha, so a faint
// pixel takes the colour around it). Opaque pixels and the alpha itself are left exactly as painted:
// shapes, glyphs and fine lines are unchanged.
const APPLE = typeof navigator !== 'undefined' && /AppleWebKit/.test(navigator.userAgent) && !/Chrome|Chromium|Edg|Android|Firefox/.test(navigator.userAgent) ||
  (typeof navigator !== 'undefined' && /iPhone|iPad|iPod/.test(navigator.userAgent));
const MAX = 512 * 512; // (a big canvas, the ground's detail or a map, is opaque or painted pixel by pixel: left alone)
// A canvas sent more than 3 times, each within a second of the one before, is drawn live: left alone from then on.
// (It was any canvas sent more than 3 times ever: a picture kept for the visit is sent anew at each battle, so from
// the fourth battle on the hero's light pool, and a duel ring's wall, went up speckled.)
const seen = new WeakMap(); // canvas -> { n: sends close together, t: when the last was, live }
// A canvas painted once and never again (a ground's detail, the arena's sigil, the light pool), sent anew at every
// battle: its cleaned picture (or that it needs none) is kept and sent as it is. Read back and cleaned at every
// battle (the sigil was painted afresh each time), they took about 45 ms of a battle's first frame on an iPhone.
const stills = new WeakSet(), stillDone = new WeakMap();
export function stillCanvas(cv) {
  stills.add(cv);
  return cv;
}

function clean(cv) {
  if (stillDone.has(cv)) return stillDone.get(cv);
  const r = cleanNow(cv);
  if (stills.has(cv)) stillDone.set(cv, r);
  return r;
}

function cleanNow(cv) {
  const w = cv.width, h = cv.height;
  if (!w || !h || w * h > MAX) return null;
  let s = seen.get(cv);
  if (!s) seen.set(cv, (s = { n: 0, t: -1e9, live: false }));
  if (s.live) return null;
  const now = performance.now();
  s.n = now - s.t < 1000 ? s.n + 1 : 1;
  s.t = now;
  if (s.n > 3) {
    s.live = true;
    return null;
  }
  let ctx;
  try {
    ctx = cv.getContext('2d');
  } catch (e) {
    return null;
  }
  if (!ctx) return null;
  const img = ctx.getImageData(0, 0, w, h), d = img.data;
  let faint = false;
  for (let i = 3; i < d.length; i += 4) if (d[i] > 0 && d[i] < 250) { faint = true; break; }
  if (!faint) return null;
  // (the usual case, a glow of one colour, white most often: if every fairly solid pixel has the same
  // colour, each faint pixel simply takes it: exact, and one quick pass)
  let n0 = 0, mr = 0, mg = 0, mb = 0, lo = [255, 255, 255], hi = [0, 0, 0];
  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3] < 160) continue;
    n0++;
    mr += d[i]; mg += d[i + 1]; mb += d[i + 2];
    for (let k = 0; k < 3; k++) {
      if (d[i + k] < lo[k]) lo[k] = d[i + k];
      if (d[i + k] > hi[k]) hi[k] = d[i + k];
    }
  }
  if (n0 && hi[0] - lo[0] <= 8 && hi[1] - lo[1] <= 8 && hi[2] - lo[2] <= 8) {
    const r = Math.round(mr / n0), g = Math.round(mg / n0), b = Math.round(mb / n0);
    for (let i = 0; i < d.length; i += 4) {
      const al = d[i + 3];
      if (al === 0 || al >= 250) continue;
      d[i] = r;
      d[i + 1] = g;
      d[i + 2] = b;
    }
    return img;
  }
  // a 5x5 box round each faint pixel, in two passes: across each row (running sums of the colour
  // times the alpha, and of the alpha), then down the column at the faint pixels only
  const N = w * h, hr = new Float32Array(N), hg = new Float32Array(N), hb = new Float32Array(N), ha = new Float32Array(N);
  for (let y = 0; y < h; y++) {
    const row = y * w;
    let r = 0, g = 0, b = 0, a = 0;
    // (the window starts as the first three pixels: x-2..x+2 for x = 0)
    for (let x = 0; x < Math.min(w, 3); x++) {
      const j = (row + x) * 4, al = d[j + 3];
      r += d[j] * al; g += d[j + 1] * al; b += d[j + 2] * al; a += al;
    }
    for (let x = 0; x < w; x++) {
      const i = row + x;
      hr[i] = r; hg[i] = g; hb[i] = b; ha[i] = a;
      const xin = x + 3, xout = x - 2;
      if (xin < w) {
        const j = (row + xin) * 4, al = d[j + 3];
        r += d[j] * al; g += d[j + 1] * al; b += d[j + 2] * al; a += al;
      }
      if (xout >= 0) {
        const j = (row + xout) * 4, al = d[j + 3];
        r -= d[j] * al; g -= d[j + 1] * al; b -= d[j + 2] * al; a -= al;
      }
    }
  }
  for (let y = 0; y < h; y++) {
    const y0 = Math.max(0, y - 2), y1 = Math.min(h - 1, y + 2);
    for (let x = 0; x < w; x++) {
      const p = (y * w + x) * 4, al = d[p + 3];
      if (al === 0 || al >= 250) continue;
      let r = 0, g = 0, b = 0, a = 0;
      for (let yy = y0; yy <= y1; yy++) {
        const i = yy * w + x;
        r += hr[i]; g += hg[i]; b += hb[i]; a += ha[i];
      }
      if (a <= 0) continue;
      d[p] = Math.round(r / a);
      d[p + 1] = Math.round(g / a);
      d[p + 2] = Math.round(b / a);
    }
  }
  return img;
}

export function installTexFix() {
  if (!APPLE) return false;
  const isCanvas = (s) => (typeof HTMLCanvasElement !== 'undefined' && s instanceof HTMLCanvasElement) || (typeof OffscreenCanvas !== 'undefined' && s instanceof OffscreenCanvas);
  for (const P of [typeof WebGL2RenderingContext !== 'undefined' && WebGL2RenderingContext.prototype, typeof WebGLRenderingContext !== 'undefined' && WebGLRenderingContext.prototype]) {
    if (!P || P.__texfix) continue;
    P.__texfix = true;
    const tex = P.texImage2D, sub = P.texSubImage2D;
    P.texImage2D = function (...args) {
      const s = args[args.length - 1];
      if (isCanvas(s)) {
        const img = clean(s);
        if (img) args[args.length - 1] = img;
      }
      return tex.apply(this, args);
    };
    P.texSubImage2D = function (...args) {
      const s = args[args.length - 1];
      if (isCanvas(s)) {
        const img = clean(s);
        if (img) args[args.length - 1] = img;
      }
      return sub.apply(this, args);
    };
  }
  return true;
}
