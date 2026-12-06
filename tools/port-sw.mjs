// Brings the heroes remade in Sealwatch (the second game) into Domeworlds, the way Sealwatch's tools/port-dw.mjs
// brings Domeworlds' classic heroes the other way. The files are copied, not linked, so each game ships on its own;
// run this again after Sealwatch changes a hero. Never edit the copies by hand: change Sealwatch's file, or a patch here.
//   node tools/port-sw.mjs
// Begun 2026-12-05 as a trial with Lyra (the user: "let's try one single hero and test it"); all fifteen once
// Sealwatch had released them (the user: "wait for their release").
// What is copied: the three helpers (art.js, sculpt.js, herokit.js) as skinart.js, skinsculpt.js and skinherokit.js,
// and each hero as skin<id>.js (flat in src/, so tools/stamp.mjs versions them).
// Changes on the way in:
// - imports point at the copies (and Sealwatch's copy of Domeworlds' util.js at Domeworlds' own);
// - each hero takes a Domeworlds costume: <name>Steps(cos) recolours its colour table (K) with skinpal.js before it
//   builds; which of the hero's colours each palette key stands for (ROLE) is read here from the hero's classic model
//   in models.js (where `role: P.key ?? ...` names it), kept where the remade hero has a colour of that name;
// - Lyra's one fixed colour (her wings' blue) becomes a tone of her glow.
import { readFileSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const SW = join(root, '..', 'COUNTER STRIKE DOME', 'sealwatch', 'src');
const nl = (s) => s.replace(/\r\n/g, '\n');
const head = (from) => `// COPIED from Sealwatch src/${from} by tools/port-sw.mjs: do not edit here (edit Sealwatch's, or the patch in port-sw.mjs).\n`;
const rep = (s, a, b, file) => {
  if (s.split(a).length !== 2) throw new Error(`${file}: expected exactly one of: ${a.slice(0, 90)}`);
  return s.replace(a, () => b);
};
const imports = (s) => s.split("from './art.js'").join("from './skinart.js'").split("from './sculpt.js'").join("from './skinsculpt.js'")
  .split("from './herokit.js'").join("from './skinherokit.js'").split("from './dw/util.js'").join("from './util.js'");

// [Sealwatch file and builder name, Domeworlds hero id, its classic model in models.js]
export const HEROES = [
  ['lyraSkin', 'lyra', 'makeLyra'], ['sera', 'sera', 'makeSera'], ['kael', 'kael', 'makeKael'], ['vesper', 'vesper', 'makeVesper'],
  ['tarn', 'tarn', 'makeTarn'], ['rigel', 'rigel', 'makeRigel'], ['vael', 'vael', 'makeVael'], ['selen', 'selen', 'makeSelen'],
  ['tethys', 'tethys', 'makeTethys'], ['aurel', 'aurel', 'makeAurel'], ['merope', 'merope', 'makeMerope'], ['nereus', 'nereus', 'makeNereus'],
  ['oru', 'oru', 'makeOru'], ['ysra', 'ysra', 'makeYsra'], ['ilen', 'ilen', 'makeIlen'], ['neyla', 'neyla', 'makeNeyla'], ['torin', 'torin', 'makeTorin'],
];

// the helpers
for (const [from, to] of [['art.js', 'skinart.js'], ['sculpt.js', 'skinsculpt.js'], ['herokit.js', 'skinherokit.js']]) {
  writeFileSync(join(root, 'src', to), head(from) + imports(nl(readFileSync(join(SW, from), 'utf8'))));
}

// roles set by hand where the classic model cannot say: Aurel's classic body took only a gold from a costume, and
// Ilen's classic suit2 was her violet hem, which the remade Ilen calls violet (her robe2 is a cream tone of the robe);
// Selen's classic armor was a silver the remade Selen has not: it colours her gold; Merope's suit2 is her violet hem,
// as Sealwatch maps it (so her costumes look the same in both games; the user, 2026-12-06)
const EXTRA_ROLES = { aurel: { suit: 'light', suit2: 'light2', boot: 'boot' }, ilen: { suit2: 'violet' }, selen: { armor: 'gold' }, merope: { suit2: 'violet' } };
// which colour each palette key stands for, from the classic model (`role: P.key ?? default`)
const models = nl(readFileSync(join(root, 'src', 'models.js'), 'utf8'));
function rolesOf(classic, K0keys) {
  const i = models.indexOf(`export function ${classic}(`);
  if (i < 0) throw new Error('models.js: no ' + classic);
  const j = models.indexOf('\nexport function', i + 10), body = models.slice(i, j < 0 ? undefined : j), R = {};
  for (const m of body.matchAll(/(\w+)\s*:\s*[^,\n]*?P\.(\w+)\s*\?\?/g)) if (K0keys.includes(m[1]) && !(m[2] in R)) R[m[2]] = m[1];
  if (K0keys.includes('glow') && !R.glow) R.glow = 'glow';
  if (!R.gglow) { if (K0keys.includes('halo')) R.gglow = 'halo'; else if (K0keys.includes('gglow')) R.gglow = 'gglow'; }
  return R;
}

const out = [];
for (const [name, id, classic] of HEROES) {
  const F = name + '.js';
  let s = imports(nl(readFileSync(join(SW, F), 'utf8')));
  const k = s.match(/^const K = (\{[^\n]*\});$/m);
  if (!k) throw new Error(F + ': its colour table (const K = {...};) not found');
  let table = k[1];
  if (name === 'lyraSkin') table = table.replace(/ \}$/, ', glowDk: 0x2aa8e8 }');
  const K0keys = [...table.matchAll(/(\w+)\s*:/g)].map((m) => m[1]);
  const ROLE = { ...rolesOf(classic, K0keys), ...(EXTRA_ROLES[id] || {}) };
  s = rep(s, k[0], `const K0 = ${table};\nlet K = K0;\n// a Domeworlds costume's colours: which of hers (or his) each palette key stands for (port-sw.mjs, from ${classic})\nconst ROLE = ${JSON.stringify(ROLE).replace(/"/g, "'").replace(/,/g, ', ').replace(/:/g, ': ')};`, F);
  s = rep(s, "import * as THREE from 'three';\n", "import * as THREE from 'three';\nimport { skinPalette } from './skinpal.js';\n", F);
  s = rep(s, `export function* ${name}Steps() {\n`, `export function* ${name}Steps(cos = null) {\n  K = skinPalette(K0, cos, ROLE);\n`, F);
  if (name === 'lyraSkin') s = rep(s, 'c.copy(lit(0x2aa8e8, 0.75))', 'c.copy(lit(K.glowDk, 0.75))', F);
  // a long robe whose hem follows the legs (Ilen, Merope, Neyla, Selen, Tethys): in Domeworlds the legs came out through
  // the front of the robe at a full running stride (the user saw it, 2026-12-06). Here the hem follows the legs nine
  // tenths of the way (Sealwatch's half), from higher up, and the stride is a little shorter. Sealwatch's own files
  // are left as they are
  if (s.includes('gown: (x, y, z) => { const low = ss(-0.15, ')) {
    // (the follow ramps in right below the hips: the upper thigh came through too)
    for (const e of ['-0.62', '-0.64', '-0.66']) s = s.split(`gown: (x, y, z) => { const low = ss(-0.15, ${e}, y)`).join('gown: (x, y, z) => { const low = ss(-0.02, -0.34, y)');
    s = s.split('side = ss(-0.12, 0.12, x), w = 0.5 * low;').join('side = ss(-0.12, 0.12, x), w = 0.9 * low;');
    for (const k of ['0.75', '0.7']) s = s.split(`if (!dead) { B.legL.rotation.x *= ${k}; B.legR.rotation.x *= ${k}; }`).join('if (!dead) { B.legL.rotation.x *= 0.6; B.legR.rotation.x *= 0.6; }');
  }
  writeFileSync(join(root, 'src', `skin${id}.js`), head(F) + s);
  out.push(`${id} (${Object.keys(ROLE).length} costume colours)`);
}
console.log('ported: skinart.js, skinsculpt.js, skinherokit.js; ' + out.join(', '));
