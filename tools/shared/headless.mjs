// Wspólne dla narzędzi w przeglądarce bez okna (kontrola jakości, doktor modeli, sprawdzenia laboratoriów i Pixel
// Studio): serwer plików repozytorium (node:http, bez zależności), Playwright z katalogu projektu albo z globalnych
// modułów i Chromium z programową kartą graficzną (SwiftShader — jak w CI).
//   ROOT — główny folder repozytorium
//   serve(root = ROOT) → Promise<{ srv, base }> — base: 'http://127.0.0.1:<port>/'
//   loadPlaywright() → moduł playwright | null
//   launch() → Promise<Browser> — Chromium z SwiftShader (błąd z poleceniem instalacji, gdy brak Playwright)
//   openContext(browser, opcje, { rest }) → kontekst strony z lekką kartą (dla prób, które nie patrzą na obraz)
//   closeNow(browser) — zamyka od razu, także gdy karta jeszcze rysuje
//   hold(fn, ms, step) — czekanie na warunek po stronie Node (zwraca true, gdy spełniony przed czasem)
import http from 'node:http';
import { readFileSync, existsSync, statSync } from 'node:fs';
import { join, extname, dirname, resolve, sep } from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

export const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.wasm': 'application/wasm', '.xml': 'application/xml', '.txt': 'text/plain', '.ico': 'image/x-icon', '.webp': 'image/webp', '.bin': 'application/octet-stream' };
export const GL_ARGS = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];

// plik pod adresem żądania albo null: zły zapis „%” (URIError) i ścieżka poza katalogiem (także katalog-siostra
// o nazwie zaczynającej się jak root, np. GameLaboratory-private) — null; 400 / 404 daje serwer
export function fileFor(root, url) {
  let p;
  try { p = decodeURIComponent(new URL(url, 'http://x').pathname).replace(/^\/+/, ''); } catch { return null; }
  if (!p || p.endsWith('/')) p += 'index.html';
  const r = resolve(root), f = resolve(r, p);
  return f === r || f.startsWith(r + sep) ? f : undefined;
}

export function serve(root = ROOT) {
  const srv = http.createServer((req, res) => {
    const f = fileFor(root, req.url);
    if (f === null) { res.writeHead(400); res.end('bad request'); return; }
    if (!f || !existsSync(f) || statSync(f).isDirectory()) { res.writeHead(404); res.end('not found'); return; }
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
// Lekka karta — dla prób, które nie patrzą na obraz (zepsute zapisy, API, wyciek). Pełny obraz sprawdza przebieg „clean”.
//  - W jednej klatce karta dostaje najwyżej `max` trójkątów, dalsze wywołania rysowania przepadają. Bufory, tekstury
//    i shadery powstają tak samo, a programowa karta nie rysuje dębu z 7 mln trójkątów (Chromium z CI: 15 s na klatkę).
//  - Klatka czeka, aż karta skończy poprzednią. Chromium bez okna zgłasza kolejne klatki także wtedy, gdy karta nie nadąża,
//    a zaległości rosły do minut. gl.finish() tylko wysyła polecenia; naprawdę czeka dopiero odczyt piksela.
//  - `rest`: po ciężkiej klatce (ponad 0,1 s) przerwa tyle razy dłuższa od niej, żeby strona miała czas na wywołania z zewnątrz.
const MAX_TRIANGLES = 300000;
function lightCard({ max, rest }) {
  const all = [], px = new Uint8Array(4), get = HTMLCanvasElement.prototype.getContext;
  let left = max, t0 = 0, busy = false, until = 0, last = 0;
  HTMLCanvasElement.prototype.getContext = function (kind, ...a) {
    const c = get.call(this, kind, ...a);
    if (c && kind === 'webgl2' && !all.some((r) => r.deref() === c)) all.push(new WeakRef(c));
    return c;
  };
  const count = { drawArrays: (a) => a[2], drawElements: (a) => a[1], drawArraysInstanced: (a) => a[2] * a[3], drawElementsInstanced: (a) => a[1] * a[4], drawRangeElements: (a) => a[3] };
  for (const C of [window.WebGLRenderingContext, window.WebGL2RenderingContext]) for (const k of Object.keys(count)) {
    const f = C && C.prototype[k]; if (!f) continue;
    C.prototype[k] = function (...a) { const n = count[k](a) / 3; if (n > left) return; left -= n; f.apply(this, a); };
  }
  function wait(c) {
    if (c.isContextLost()) return;
    const fb = c.getParameter(c.READ_FRAMEBUFFER_BINDING), pb = c.getParameter(c.PIXEL_PACK_BUFFER_BINDING);
    c.bindFramebuffer(c.READ_FRAMEBUFFER, null); c.bindBuffer(c.PIXEL_PACK_BUFFER, null);
    c.readPixels(0, 0, 1, 1, c.RGBA, c.UNSIGNED_BYTE, px);
    c.bindFramebuffer(c.READ_FRAMEBUFFER, fb); c.bindBuffer(c.PIXEL_PACK_BUFFER, pb);
  }
  const raf = window.requestAnimationFrame.bind(window), gone = new Set();
  const end = () => {
    busy = false; left = max; for (const r of all) { const c = r.deref(); if (c) wait(c); }
    const ms = performance.now() - t0; until = rest && ms > 100 ? performance.now() + Math.min(4000, ms * rest) : 0;
  };
  const run = (id, fn) => raf((t) => {
    if (gone.delete(id)) return;
    if (performance.now() < until) { setTimeout(run, until - performance.now(), id, fn); return; }
    if (!busy) { busy = true; t0 = performance.now(); queueMicrotask(end); }
    fn(t);
  });
  window.requestAnimationFrame = (fn) => { run(++last, fn); return last; };
  window.cancelAnimationFrame = (id) => { if (id > 0 && id <= last) gone.add(id); };
}
export async function openContext(browser, opts = {}, { rest = 0 } = {}) {
  const ctx = await browser.newContext(opts);
  await ctx.addInitScript(lightCard, { max: MAX_TRIANGLES, rest });
  return ctx;
}
/** zamknięcie bez czekania na kartę: zwykłe trwa do 30 s, gdy programowa karta dorysowuje zaległe klatki */
export async function closeNow(browser) {
  try { const s = await browser.newBrowserCDPSession(); await Promise.race([s.send('Browser.crashGpuProcess'), sleep(2000)]); } catch { /* przeglądarka już nie działa */ }
  await browser.close().catch(() => {});
}
export const sleep = (ms) => new Promise((ok) => setTimeout(ok, ms));
export async function hold(fn, ms = 60000, step = 500) {
  const end = Date.now() + ms;
  while (Date.now() < end) { if (await fn()) return true; await sleep(step); }
  return false;
}
