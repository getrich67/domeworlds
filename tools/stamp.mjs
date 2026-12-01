// Gives every game file a version in its address, so a browser always loads one matching set.
// (The Cloudflare cache on thelightworkers.co.uk keeps .js and .css for hours; without this a
// returning player could get new and old files mixed.) Run before each release:
//   node tools/stamp.mjs
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const files = readdirSync(join(root, 'src')).filter((f) => f.endsWith('.js')).sort();

// the version is a hash of the game's own files: it changes only when they do
const h = createHash('sha1');
for (const f of files) h.update(readFileSync(join(root, 'src', f)));
h.update(readFileSync(join(root, 'style.css')));
const v = h.digest('hex').slice(0, 10);

const imports = {
  three: './vendor/three/build/three.module.js',
  'three/addons/': './vendor/three/addons/',
};
for (const f of files) imports['./src/' + f] = `./src/${f}?v=${v}`;
const map = JSON.stringify({ imports }, null, 2).split('\n').map((l) => '    ' + l).join('\n');

const path = join(root, 'index.html');
let html = readFileSync(path, 'utf8');
const before = html;
html = html.replace(/<script type="importmap">[\s\S]*?<\/script>/, `<script type="importmap">\n${map}\n  </script>`);
html = html.replace(/href="\.\/style\.css[^"]*"/, `href="./style.css?v=${v}"`);
html = html.replace(/src="\.\/src\/main\.js[^"]*"/, `src="./src/main.js?v=${v}"`);
if (html !== before) writeFileSync(path, html);
console.log(`stamped ${files.length} files with v=${v}${html === before ? ' (unchanged)' : ''}`);

// and the list of what is live, for the website's roadmap
const { writeFacts } = await import('./facts.mjs');
await writeFacts(root, v);
