// What is live in the game, for the website: facts.json, read by the roadmap on
// thelightworkers.co.uk (lightworkers-site/public/roadmap.js) so its numbers and its "live today"
// list keep up with the game by themselves. Written from the game's own data on every release
// (tools/stamp.mjs calls it); it can also be run alone:
//   node tools/facts.mjs
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');

// lines the data cannot say by itself (features still being tried, and so on): kept by hand here.
// status 'test' shows as "In testing" on the roadmap, anything else as "Live".
const ITEMS = [
  { text: 'Accounts: sign in with a passkey or a code sent to your email, no password', status: 'live' },
  { text: 'Daily quests: three a day, each paying rubies', status: 'live' },
  { text: 'Ascension: ten harder levels on every stage you have won', status: 'live' },
  { text: 'Inside the Star: the stars of Earth and Mars each hold three trials and a choice between light and shadow', status: 'live' },
];

// how a world's name reads inside a sentence ("the sealed worlds: Saturn, the Maldek Belt…")
const READS = { maldek: 'the Maldek Belt', pleiades: 'the Pleiades' };

// what kind of stage each one is, in the roadmap's words
function kind(m) {
  if (m.inStar) return 'star';
  if (m.special) return 'special';
  if (m.trial) return 'trial';
  if (m.hidden) return 'secret';
  if (m.mode === 'vault') return 'bonus';
  if (m.mode === 'rush') return 'challenge';
  if (m.mode === 'daily') return 'daily';
  if (m.mode === 'endless') return 'endless';
  return 'stage';
}

export async function writeFacts(root = ROOT, version = null) {
  const load = (f) => import(pathToFileURL(join(root, 'src', f)).href);
  const { HEROES, MISSIONS, WORLDS, WEAPONS } = await load('data.js');
  const { OUTER } = await load('outer.js');

  const facts = {
    game: 'Domeworlds',
    url: 'https://play.thelightworkers.co.uk/',
    // the worlds of our dome, in the map's order (the hollow realm's peoples, under the sea, are
    // part of Inner Earth and left out). open: reachable from the start
    worlds: WORLDS.filter((w) => !w.under).map((w) => ({ id: w.id, name: READS[w.id] || w.name, open: !!w.open })),
    stages: Object.values(MISSIONS).map((m) => ({ id: m.id, name: m.name, world: m.world, kind: kind(m) })),
    heroes: Object.values(HEROES).map((h) => ({ id: h.id, name: h.name, title: h.title, lineage: h.lineage || null, legendary: h.tier === 'legend' })),
    weapons: Object.keys(WEAPONS).length,
    domes: OUTER.map((o) => o.dome.replace(/^The /, 'the ')),
    items: ITEMS,
  };

  // "updated" moves only when what the game offers changes (not on every release)
  const path = join(root, 'facts.json');
  let old = null;
  try { old = existsSync(path) ? JSON.parse(readFileSync(path, 'utf8')) : null; } catch { old = null; }
  const same = old && JSON.stringify({ ...old, updated: 0, version: 0 }) === JSON.stringify({ ...facts, updated: 0, version: 0 });
  facts.updated = same && old.updated ? old.updated : new Date().toISOString();
  if (version) facts.version = version;
  const text = JSON.stringify(facts, null, 2) + '\n';
  const changed = !existsSync(path) || readFileSync(path, 'utf8') !== text;
  if (changed) writeFileSync(path, text);
  const n = facts.stages.filter((s) => ['stage', 'trial', 'bonus', 'challenge', 'secret', 'special'].includes(s.kind)).length;
  console.log(`facts.json: ${n} stages, ${facts.heroes.length} heroes, ${facts.weapons} weapons${same ? ' (content unchanged)' : ''}`);
  return facts;
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) await writeFacts();
