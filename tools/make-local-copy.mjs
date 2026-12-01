#!/usr/bin/env node
// Make a local copy of the class screen that works with no internet:
//
//   node tools/make-local-copy.mjs                 every published version (the whole timeline)
//   node tools/make-local-copy.mjs --latest        only each group's newest version (much smaller)
//   node tools/make-local-copy.mjs --out <folder>  where to put it (default: local-copy)
//   node tools/make-local-copy.mjs --site <url>    which deployment to copy (default: SERVER_URL below)
//
// It downloads the page as the site serves it, the libraries it loads from jsDelivr (three.js,
// rhino3dm with its .wasm, fflate, jsPDF, html2canvas), the Archivo font from Google Fonts, the
// logos, the list of groups (/api/state) and every published .3dm, and points the page at the
// downloaded copies. Run it again to bring a copy up to date: files already there are skipped.
//
// The copy also gets everything in tools/local-copy/: "Open Tainan Squeeze (Windows).bat" and
// "Open Tainan Squeeze (Mac).command", which start a small local server and open the page in the
// default browser when double-clicked, and the servers they run (server/serve.mjs with Node, or
// the .bat's own PowerShell server / serve.pl with what Windows and macOS already have). Opening index.html straight from
// the disk doesn't work: browsers don't load modules or .wasm from file:// pages. The copy is
// read-only: Publish, Remove and Manage need the live site.
//
// Needs Node 20 or later and nothing else. Behind a proxy, Node 22.21+ picks it up with
// NODE_USE_ENV_PROXY=1.

import { mkdir, writeFile, readFile, stat, cp, chmod, rm } from 'node:fs/promises';
import { dirname, join, resolve, posix } from 'node:path';
import { fileURLToPath } from 'node:url';

const SERVER_URL = 'https://tainanrocks.vercel.app';
const CDN = 'https://cdn.jsdelivr.net/npm/';
// Google Fonts sends woff2 only to browsers it recognises.
const BROWSER_UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36';

const args = process.argv.slice(2);
const opt = (name, fallback) => { const i = args.indexOf(name); return i >= 0 && args[i + 1] ? args[i + 1] : fallback; };
if (args.includes('--help') || args.includes('-h')) {
  console.log('Usage: node tools/make-local-copy.mjs [--latest] [--out <folder>] [--site <url>]');
  process.exit(0);
}
const LATEST_ONLY = args.includes('--latest');
const SITE = opt('--site', SERVER_URL).replace(/\/+$/, '');
const OUT = resolve(opt('--out', 'local-copy'));
const HERE = dirname(fileURLToPath(import.meta.url));

// ---- helpers
async function get(url, { as = 'bytes', headers = {}, tries = 4 } = {}) {
  for (let attempt = 1; ; attempt++) {
    try {
      const res = await fetch(url, { headers });
      if (!res.ok) throw Object.assign(new Error(`${res.status} ${res.statusText} for ${url}`), { status: res.status });
      return as === 'text' ? await res.text() : as === 'json' ? await res.json() : new Uint8Array(await res.arrayBuffer());
    } catch (err) {
      if (attempt >= tries || (err.status && err.status < 500 && err.status !== 429)) throw err;
      await new Promise((r) => setTimeout(r, 500 * 2 ** attempt));
    }
  }
}
async function save(rel, data) {
  const file = join(OUT, rel);
  await mkdir(dirname(file), { recursive: true });
  await writeFile(file, data);
}
async function sizeOf(rel) {
  try { return (await stat(join(OUT, rel))).size; } catch { return -1; }
}
async function pool(items, n, fn) {
  let next = 0;
  await Promise.all(Array.from({ length: Math.min(n, items.length) }, async () => {
    while (next < items.length) { const i = next++; await fn(items[i], i); }
  }));
}
const mb = (bytes) => `${(bytes / 1e6).toFixed(1)} MB`;

// An ES module from jsDelivr and every module it imports by relative path, kept at the same paths
// under vendor/ (so their relative imports still work). Bare imports ('three') go through the
// page's import map.
const RELATIVE_IMPORT = /(?:\bfrom\s*|\bimport\s*\(\s*|\bimport\s+)['"](\.{1,2}\/[^'"]+)['"]/g;
async function vendorModule(pkgPath, seen = new Set()) {
  if (seen.has(pkgPath)) return;
  seen.add(pkgPath);
  const rel = `vendor/${pkgPath}`;
  let code;
  if (await sizeOf(rel) > 0) code = await readFile(join(OUT, rel), 'utf8');
  else { code = await get(CDN + pkgPath, { as: 'text' }); await save(rel, code); }
  for (const [, spec] of code.matchAll(RELATIVE_IMPORT)) {
    await vendorModule(posix.normalize(posix.join(posix.dirname(pkgPath), spec)), seen);
  }
}
async function vendorFile(pkgPath) {
  const rel = `vendor/${pkgPath}`;
  if (await sizeOf(rel) <= 0) await save(rel, await get(CDN + pkgPath));
  return rel;
}

// ---- 1. the page
console.log(`Copying ${SITE} into ${OUT}${LATEST_ONLY ? ' (newest versions only)' : ''}`);
await mkdir(OUT, { recursive: true });
let html = await get(`${SITE}/`, { as: 'text' });

// ---- 2. the libraries
const importMap = JSON.parse(html.match(/<script type="importmap">([\s\S]*?)<\/script>/)[1]).imports;
const cdnPath = (url) => { if (!url.startsWith(CDN)) throw new Error(`Not on jsDelivr: ${url}`); return url.slice(CDN.length); };
const localMap = {};
for (const [name, url] of Object.entries(importMap)) {
  const path = cdnPath(url);
  localMap[name] = `./vendor/${path}`;
  if (!url.endsWith('/')) await vendorModule(path);
}
// The addons the page imports through the 'three/addons/' prefix.
for (const [, name, file] of html.matchAll(/from\s*'([\w-]+\/addons\/)([^']+)'/g)) {
  await vendorModule(cdnPath(importMap[name]) + file);
}
// rhino3dm loads its .wasm from next to the module.
const rhinoPath = cdnPath(importMap.rhino3dm);
await vendorFile(posix.join(posix.dirname(rhinoPath), 'rhino3dm.wasm'));
// Scripts the page adds when they're first needed (jsPDF for the report, html2canvas for images
// with the interface).
for (const [url] of html.matchAll(/https:\/\/cdn\.jsdelivr\.net\/npm\/[^'"`\s]+\.js/g)) {
  if (Object.values(importMap).includes(url)) continue;
  const rel = await vendorFile(cdnPath(url));
  html = html.split(url).join(rel);
}
html = html.replace(/(<script type="importmap">)[\s\S]*?(<\/script>)/,
  `$1\n${JSON.stringify({ imports: localMap }, null, 2)}\n$2`);
console.log('  libraries: three.js, rhino3dm, fflate, jsPDF, html2canvas');

// ---- 3. the font
const fontLink = html.match(/<link href="(https:\/\/fonts\.googleapis\.com\/css2[^"]+)" rel="stylesheet">/);
if (fontLink) {
  let css = await get(fontLink[1].replace(/&amp;/g, '&'), { as: 'text', headers: { 'user-agent': BROWSER_UA } });
  const fontUrls = [...new Set([...css.matchAll(/url\((https:\/\/fonts\.gstatic\.com\/[^)]+)\)/g)].map((m) => m[1]))];
  await pool(fontUrls, 4, async (url, i) => {
    const file = `font-${i + 1}${posix.extname(new URL(url).pathname) || '.woff2'}`;
    if (await sizeOf(`vendor/fonts/${file}`) <= 0) await save(`vendor/fonts/${file}`, await get(url));
    css = css.split(url).join(file);
  });
  await save('vendor/fonts/fonts.css', css);
  html = html.replace(fontLink[0], '<link href="vendor/fonts/fonts.css" rel="stylesheet">')
    .replace(/<link rel="preconnect"[^>]*>\n?/g, '');
  console.log(`  font: Archivo (${fontUrls.length} files)`);
}

// ---- 4. the logos (and anything else the page loads from the site itself)
for (const [, rel] of html.matchAll(/src="((?!https?:|data:|vendor\/)[^"#?]+)"/g)) {
  try { await save(rel, await get(`${SITE}/${rel}`)); } catch { /* the page falls back to the names as text */ }
}

// ---- 5. the published models
const state = await get(`${SITE}/api/state`, { as: 'json' });
const local = { updatedAt: state.updatedAt, copiedAt: new Date().toISOString(), copiedFrom: SITE, fresh: true, blocks: {} };
const downloads = new Map();   // remote URL -> local path
const localPath = (url, block) => `models/${block}/${posix.basename(new URL(url).pathname)}`;
for (const [block, entry] of Object.entries(state.blocks || {})) {
  let versions = entry.versions || (entry.url ? [{ url: entry.url, size: entry.size, publishedAt: entry.publishedAt }] : []);
  if (LATEST_ONLY) {
    const shown = versions.filter((v) => !v.hidden);
    versions = (shown.length ? shown : versions).slice(-1);
  }
  const mapped = versions.map((v) => {
    const rel = localPath(v.url, block);
    downloads.set(v.url, { rel, size: v.size });
    return { ...v, url: rel };
  });
  const shown = mapped.filter((v) => !v.hidden);
  local.blocks[block] = shown.length ? { ...shown[shown.length - 1], versions: mapped } : { hidden: true, versions: mapped };
}
const jobs = [...downloads.entries()];
const total = jobs.reduce((s, [, j]) => s + (j.size || 0), 0);
let done = 0, fetched = 0, skipped = 0;
console.log(`  models: ${jobs.length} versions of ${Object.keys(local.blocks).length} groups, ${mb(total)}`);
await pool(jobs, 6, async ([url, { rel, size }]) => {
  if (size && (await sizeOf(rel)) === size) skipped++;
  else { await save(rel, await get(url)); fetched++; }
  done += size || 0;
  process.stdout.write(`\r    ${mb(done)} of ${mb(total)}   `);
});
process.stdout.write('\n');
if (skipped) console.log(`    ${fetched} downloaded, ${skipped} already there`);
await save('api/state', JSON.stringify(local));

// ---- 6. the page, the server and a note
await save('index.html', html);
// The launchers and the servers they run, kept executable for macOS and Linux.
await cp(join(HERE, 'local-copy'), OUT, { recursive: true });
for (const rel of ['Open Tainan Squeeze (Mac).command', 'server/serve.mjs', 'server/serve.pl']) {
  await chmod(join(OUT, rel), 0o755).catch(() => {});
}
await rm(join(OUT, 'serve.mjs'), { force: true });   // where earlier copies had the server
await save('README.txt', `Tainan Squeeze: a local copy of ${SITE}
Copied ${local.copiedAt}, ${jobs.length} published versions of ${Object.keys(local.blocks).length} groups.

To open it (no internet needed), unzip the folder first, then double-click:
  Windows:  Open Tainan Squeeze (Windows).bat
  Mac:      Open Tainan Squeeze (Mac).command

A window opens with a small local server, and the page opens in your browser. Keep that window
open while you use it; close it to stop. Nothing needs installing: it uses Node.js if the
computer has it, and otherwise PowerShell (Windows) or Perl (Mac), which are built in.

The first time:
  Windows may say "Windows protected your PC": click "More info", then "Run anyway".
  macOS may say it can't check the file for malicious software: click Done, open System Settings
  > Privacy & Security, scroll down and click "Open Anyway" next to the file's name, then
  double-click it again. (On older macOS: right-click the file > Open > Open.)

By hand: run  node server/serve.mjs --open  in this folder, or open http://localhost:8080 after
starting any of the servers in server/. Double-clicking index.html doesn't work: browsers won't
load the 3D libraries from a file on the disk. The copy is read-only: Publish, Remove and Manage
need the live site. To bring it up to date, run tools/make-local-copy.mjs from the repository
again with the same --out folder.
`);
console.log(`Done. Double-click "Open Tainan Squeeze" in ${OUT}, or run: node server/serve.mjs --open`);
