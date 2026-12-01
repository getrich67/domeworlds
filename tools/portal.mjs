// Packages the game for a web game portal (CrazyGames): a copy in dist/<portal>/ and a zip beside it.
//   node tools/portal.mjs [crazygames]
// The copy is the released game (run tools/stamp.mjs first) with the portal's rules applied: its
// index.html says which portal it is on (window.DW_PORTAL, read by src/portal.js), and links out of
// the game are taken away (the loading screen's credit becomes plain text, the page's address,
// share card and app manifest go). Only the files the game plays from are copied (relative paths,
// as portals require); the site's own files (tools, sitemap, robots, headers, facts) stay behind.
import { readFileSync, writeFileSync, mkdirSync, rmSync, copyFileSync, statSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const portal = process.argv[2] || 'crazygames';
if (!/^[a-z]+$/.test(portal)) throw new Error('portal name: letters only');
const out = join(root, 'dist', portal);

// the game's own files, as git knows them (new ones not yet committed too; ignored ones never)
const files = execFileSync('git', ['ls-files', '--cached', '--others', '--exclude-standard'], { cwd: root, encoding: 'utf8' }).split('\n').filter(Boolean)
  .filter((f) => /^(src|vendor|audio)\//.test(f) || ['style.css', 'icons/favicon.svg'].includes(f));

rmSync(out, { recursive: true, force: true });
let bytes = 0;
for (const f of files) {
  mkdirSync(dirname(join(out, f)), { recursive: true });
  copyFileSync(join(root, f), join(out, f));
  bytes += statSync(join(root, f)).size;
}

// index.html, with the portal's rules
let html = readFileSync(join(root, 'index.html'), 'utf8');
const before = html;
html = html
  .replace(/\s*<link rel="manifest"[^>]*>/, '')
  .replace(/\s*<link rel="apple-touch-icon"[^>]*>/, '')
  .replace(/\s*<link rel="canonical"[^>]*>/, '')
  .replace(/\s*<meta (property|name)="(og|twitter):[^"]*"[^>]*>/g, '')
  .replace(/\s*<script type="application\/ld\+json">[\s\S]*?<\/script>/, '')
  .replace(/<a class="by" href="[^"]*">([^<]*)<\/a>/, '<span class="by">$1</span>')
  .replace(/<noscript>[\s\S]*?<\/noscript>/, '<noscript><p class="noscript">Domeworlds needs JavaScript to run.</p></noscript>')
  .replace('<script type="importmap">', `<script>window.DW_PORTAL = '${portal}';</script>\n  <script type="importmap">`);
if (html === before || !html.includes('window.DW_PORTAL') || /https?:\/\//.test(html.replace(/<script type="importmap">[\s\S]*?<\/script>/, ''))) {
  // (any address left in the page is a link out of the game: stop and look)
  const left = (html.match(/https?:\/\/[^"'\s<]+/g) || []).join(', ');
  throw new Error('index.html: the portal changes did not all apply' + (left ? ': still links to ' + left : ''));
}
writeFileSync(join(out, 'index.html'), html);
bytes += Buffer.byteLength(html);

// the zip (Windows' own tar writes zips with -a)
const zip = join(root, 'dist', `domeworlds-${portal}.zip`);
rmSync(zip, { force: true });
// (named entries, so index.html sits at the zip's root as plain "index.html", not "./index.html")
const top = [...new Set(['index.html', ...files.map((f) => f.split('/')[0])])];
execFileSync('tar', ['-a', '-c', '-f', zip, '-C', out, ...top], { cwd: root });
console.log(`${portal}: ${files.length + 1} files, ${(bytes / 1048576).toFixed(1)} MB, zip ${(statSync(zip).size / 1048576).toFixed(1)} MB at dist/domeworlds-${portal}.zip`);
