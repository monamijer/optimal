// Tiny static server for the end-to-end tests: serves the production build under /optimal/
// with a single-page-app fallback (like GitHub Pages with the 404.html copy). No dependency.
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, normalize, resolve } from 'node:path';

const root = resolve(process.argv[2] ?? 'dist/optimal/browser');
const port = Number(process.argv[3] ?? 4300);
const BASE = '/optimal/';
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css',
  '.json': 'application/json', '.md': 'text/markdown; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png',
  '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.wasm': 'application/wasm', '.webmanifest': 'application/manifest+json',
};

async function fileFor(pathname) {
  const rel = normalize(decodeURIComponent(pathname.slice(BASE.length))).replace(/^(\.\.[/\\])+/, '');
  const file = join(root, rel);
  if (!file.startsWith(root)) return null;
  try { if ((await stat(file)).isFile()) return file; } catch { /* not a file */ }
  return null;
}

createServer(async (req, res) => {
  const { pathname } = new URL(req.url ?? '/', 'http://localhost');
  if (!pathname.startsWith(BASE)) { res.writeHead(302, { location: BASE }); res.end(); return; }
  let file = await fileFor(pathname);
  // Missing files with an extension are real 404s; anything else is an app route.
  if (!file && extname(pathname)) { res.writeHead(404); res.end('Not found'); return; }
  file ??= join(root, 'index.html');
  res.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream', 'cache-control': 'no-store' });
  res.end(await readFile(file));
}).listen(port, () => console.log(`e2e server on http://localhost:${port}${BASE}`));
