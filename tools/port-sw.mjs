// Brings heroes made in Sealwatch (the second game) into Domeworlds, the way Sealwatch's tools/port-dw.mjs brings
// Domeworlds' heroes the other way. A trial (2026-12-05, the user: "let's try one single hero and test it"): Lyra with
// a skeleton (Sealwatch src/lyraSkin.js) and the two helpers it is drawn with. The files are copied, not linked, so
// each game ships on its own; run this again after Sealwatch changes them. Never edit the copies by hand: change
// Sealwatch's file, or a patch here.
//   node tools/port-sw.mjs
// Changes made on the way in:
// - imports point at the copies (flat in src/, so tools/stamp.mjs versions them);
// - her own movement is made by lyraAnim(H, bones), so each copy of her moves on its own bones;
// - Lyra takes a Domeworlds costume: its palette (armor, gold, suit, hair, cape, glow, gglow) recolours her as she is
//   built (her colours are painted into the mesh), the darker tones derived from each; no costume, her own colours.
import { readFileSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const SW = join(root, '..', 'COUNTER STRIKE DOME', 'sealwatch', 'src');
const head = (from) => `// COPIED from Sealwatch src/${from} by tools/port-sw.mjs: do not edit here (edit Sealwatch's, or the patch in port-sw.mjs).\n`;
const rep = (s, a, b, file) => {
  if (s.split(a).length !== 2) throw new Error(`${file}: expected exactly one of: ${a.slice(0, 80)}`);
  return s.replace(a, () => b);
};
const nl = (s) => s.replace(/\r\n/g, '\n');

// the two helpers, as they are
writeFileSync(join(root, 'src', 'skinart.js'), head('art.js') + nl(readFileSync(join(SW, 'art.js'), 'utf8')));
writeFileSync(join(root, 'src', 'skinsculpt.js'), head('sculpt.js') + nl(readFileSync(join(SW, 'sculpt.js'), 'utf8')));

// Lyra
let s = nl(readFileSync(join(SW, 'lyraSkin.js'), 'utf8'));
const F = 'lyraSkin.js';
s = rep(s, "from './art.js';", "from './skinart.js';", F);
s = rep(s, "from './sculpt.js';", "from './skinsculpt.js';", F);
const k0 = s.match(/const K = (\{[^\n]*\});/);
if (!k0) throw new Error(F + ': the colours (const K) not found');
s = rep(s, k0[0], `const K0 = ${k0[1].replace(/ \};?$/, '').replace(/\}$/, '')}, wing: 0x2aa8e8 };
let K = K0;
// a Domeworlds costume's palette over her own colours (the darker tones derived from each)
const _pa = new THREE.Color();
const dk = (hex, k) => _pa.set(hex).multiplyScalar(k).getHex();
function palette(cos) {
  const p = cos && cos.pal;
  if (!p) return K0;
  const o = { ...K0 };
  if (p.armor != null) { o.armor = p.armor; o.armor2 = dk(p.armor, 0.62); }
  if (p.gold != null) { o.gold = p.gold; o.gold2 = dk(p.gold, 0.62); }
  if (p.suit != null) { o.suit = p.suit; o.suit2 = dk(p.suit, 0.55); }
  if (p.hair != null) { o.hair = p.hair; o.hair2 = dk(p.hair, 0.72); }
  if (p.cape != null) { o.cape = p.cape; o.cape2 = dk(p.cape, 0.5); }
  if (p.glow != null) { o.glow = p.glow; o.wing = dk(p.glow, 0.6); }
  if (p.gglow != null) o.halo = p.gglow;
  return o;
}`, F);
s = rep(s, 'export function lyraSkin() {\n', 'export function lyraSkin(cos = null) {\n  K = palette(cos);\n', F);
s = rep(s, 'c.copy(lit(0x2aa8e8, 0.75))', 'c.copy(lit(K.wing, 0.75))', F);
// her own movement made by a function of its own (lyraAnim), so a copy of her (models.js makeLyraSkin hands out
// copies of one built Lyra) moves on its own bones
s = rep(s, '  HR2.parts.anim = (t, run, dt, dead) => {\n', '  HR2.parts.anim = lyraAnim(HR2, B);\n  return HR2;\n}\nexport function lyraAnim(HR2, B) {\n  return (t, run, dt, dead) => {\n', F);
s = rep(s, '  };\n  return HR2;\n}\n', '  };\n}\n', F);
writeFileSync(join(root, 'src', 'skinlyra.js'), head('lyraSkin.js') + s);
console.log('ported: skinart.js, skinsculpt.js, skinlyra.js');
