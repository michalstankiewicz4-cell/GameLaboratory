// Wspólne dla narzędzi w przeglądarce bez okna (kontrola jakości, doktor modeli, sprawdzenia laboratoriów i Pixel
// Studio): serwer plików repozytorium (node:http, bez zależności), Playwright z katalogu projektu albo z globalnych
// modułów i Chromium z programową kartą graficzną (SwiftShader — jak w CI).
//   ROOT — główny folder repozytorium
//   serve(root = ROOT) → Promise<{ srv, base }> — base: 'http://127.0.0.1:<port>/'
//   loadPlaywright() → moduł playwright | null
//   launch() → Promise<Browser> — Chromium z SwiftShader (błąd z poleceniem instalacji, gdy brak Playwright)
//   hold(fn, ms, step) — czekanie na warunek po stronie Node (zwraca true, gdy spełniony przed czasem)
import http from 'node:http';
import { readFileSync, existsSync, statSync } from 'node:fs';
import { join, extname, dirname } from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

export const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.wasm': 'application/wasm', '.xml': 'application/xml', '.txt': 'text/plain', '.ico': 'image/x-icon', '.webp': 'image/webp', '.bin': 'application/octet-stream' };
export const GL_ARGS = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];

export function serve(root = ROOT) {
  const srv = http.createServer((req, res) => {
    let p = decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/^\/+/, '');
    if (!p || p.endsWith('/')) p += 'index.html';
    const f = join(root, p);
    if (!f.startsWith(root) || !existsSync(f) || statSync(f).isDirectory()) { res.writeHead(404); res.end('not found'); return; }
    res.writeHead(200, { 'Content-Type': TYPES[extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
    res.end(readFileSync(f));
  });
  return new Promise((ok) => srv.listen(0, '127.0.0.1', () => ok({ srv, base: `http://127.0.0.1:${srv.address().port}/` })));
}

// Playwright: z katalogu, w którym się uruchamia, albo z globalnych modułów (NODE_PATH, npm root -g)
export function loadPlaywright() {
  for (const from of [join(process.cwd(), 'noop.js'), import.meta.url, join(process.env.NODE_PATH || '', 'noop.js')]) {
    try { return createRequire(from)('playwright'); } catch { /* dalej */ }
  }
  return null;
}
export const PLAYWRIGHT_HINT = 'playwright not found — npm i --no-save playwright (and npx playwright install chromium)';
export async function launch() {
  const pw = loadPlaywright();
  if (!pw) throw new Error(PLAYWRIGHT_HINT);
  return pw.chromium.launch({ args: GL_ARGS });
}
export const sleep = (ms) => new Promise((ok) => setTimeout(ok, ms));
export async function hold(fn, ms = 60000, step = 500) {
  const end = Date.now() + ms;
  while (Date.now() < end) { if (await fn()) return true; await sleep(step); }
  return false;
}
