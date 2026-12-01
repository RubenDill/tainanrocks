#!/usr/bin/env node
// Serves a local copy of the class screen (made by tools/make-local-copy.mjs, which puts this file
// in the copy's server/ folder). The Open Tainan Squeeze files next to index.html run it; by hand:
//
//   node server/serve.mjs            then open http://localhost:8080
//   node server/serve.mjs --open     and open it in the default browser
//   node server/serve.mjs 3000       on another port
//
// Plain static files, plus /api/state answered from the copied list of groups. The copy is
// read-only: publishing and managing answer with an error. If the port is taken, the next free one
// is used. The .bat (with PowerShell) and serve.pl (Mac) do the same without Node.

import { createServer } from 'node:http';
import { spawn } from 'node:child_process';
import { readFile, stat } from 'node:fs/promises';
import { dirname, extname, join, normalize, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const OPEN = args.includes('--open');
const FIRST_PORT = Number(args.find((a) => /^\d+$/.test(a))) || Number(process.env.PORT) || 8080;
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.wasm': 'application/wasm',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.woff': 'font/woff',
  '.ttf': 'font/ttf', '.txt': 'text/plain; charset=utf-8', '.3dm': 'application/octet-stream',
};

const server = createServer(async (req, res) => {
  const send = (status, body, type = 'text/plain; charset=utf-8') => {
    res.writeHead(status, { 'content-type': type, 'cache-control': 'no-store' });
    res.end(body);
  };
  let path;
  try { path = decodeURIComponent(new URL(req.url, 'http://localhost').pathname); } catch { return send(400, 'Bad request'); }
  if (path.startsWith('/api/') && path !== '/api/state') {
    return send(403, JSON.stringify({ error: 'This is a read-only local copy: publish and manage on the live site.' }), 'application/json');
  }
  if (req.method !== 'GET' && req.method !== 'HEAD') return send(405, 'Read-only copy');
  const file = normalize(join(ROOT, path === '/' ? 'index.html' : path));
  if (file !== ROOT && !file.startsWith(ROOT + sep)) return send(403, 'Forbidden');
  try {
    if (!(await stat(file)).isFile()) return send(404, 'Not found');
    const type = path === '/api/state' ? 'application/json' : TYPES[extname(file).toLowerCase()] || 'application/octet-stream';
    send(200, req.method === 'HEAD' ? undefined : await readFile(file), type);
  } catch {
    send(404, 'Not found');
  }
});

function openBrowser(url) {
  const [cmd, cmdArgs] = process.platform === 'win32' ? ['cmd', ['/c', 'start', '', url]]
    : process.platform === 'darwin' ? ['open', [url]] : ['xdg-open', [url]];
  try {
    const child = spawn(cmd, cmdArgs, { stdio: 'ignore', detached: true, windowsHide: true });
    child.on('error', () => console.log(`Open ${url} in your browser.`));
    child.unref();
  } catch {
    console.log(`Open ${url} in your browser.`);
  }
}

let port = FIRST_PORT;
server.on('error', (err) => {
  if (err.code === 'EADDRINUSE' && port < FIRST_PORT + 20) { port++; server.listen(port, '127.0.0.1'); return; }
  console.error(`Could not start the server: ${err.message}`);
  process.exit(1);
});
server.on('listening', () => {
  const url = `http://localhost:${port}/`;
  console.log(`Tainan Squeeze (local copy) is at ${url}`);
  console.log('Keep this window open while you use it; close it (or press Ctrl+C) to stop.');
  if (OPEN) openBrowser(url);
});
server.listen(port, '127.0.0.1');
