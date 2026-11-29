#!/usr/bin/env node
// Serves a local copy of the class screen (made by make-local-copy.mjs, which puts this file in
// the copy as serve.mjs). Run it inside the copy's folder:
//
//   node serve.mjs          then open http://localhost:8080
//   node serve.mjs 3000     on another port
//
// Plain static files, plus /api/state answered from the copied list of groups. The copy is
// read-only: publishing and managing answer with an error.

import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { dirname, extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.argv[2]) || Number(process.env.PORT) || 8080;
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.wasm': 'application/wasm',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.woff': 'font/woff',
  '.ttf': 'font/ttf', '.txt': 'text/plain; charset=utf-8', '.3dm': 'application/octet-stream',
};

createServer(async (req, res) => {
  const path = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
  const send = (status, body, type = 'text/plain; charset=utf-8') => {
    res.writeHead(status, { 'content-type': type, 'cache-control': 'no-store' });
    res.end(body);
  };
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
}).listen(PORT, () => {
  console.log(`Tainan Squeeze (local copy): http://localhost:${PORT}   (Ctrl+C to stop)`);
});
