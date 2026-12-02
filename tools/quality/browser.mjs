// Kontrola w przeglądarce (tools/quality.mjs): każda strona z katalogu (laboratoria, narzędzia, gotowe sceny w edytorze,
// strona startowa) otwarta w Chromium przez Playwright, kilka razy — z czystą pamięcią przeglądarki i z zepsutym zapisem
// (śmieciowe wartości albo uszkodzony JSON pod kluczami, które strona zapisuje). Zbiera wyjątki strony, błędy konsoli
// i nieudane żądania do własnych plików. Serwer plików — własny (node:http), bez zależności.
//   pagesFromCatalog(catalog) → [{ url, lab }]
//   runBrowser({ root, pages, modes, jobs, settle, log }) → { findings, runs, skipped }
//     modes: 'clean' — pusta pamięć; 'values' — pod każdym kluczem obiekt złych typów i zakresów; 'json' — uszkodzony JSON
import http from 'node:http';
import { readFileSync, existsSync, statSync, readdirSync } from 'node:fs';
import { join, extname } from 'node:path';
import { createRequire } from 'node:module';

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.wasm': 'application/wasm', '.xml': 'application/xml', '.txt': 'text/plain', '.ico': 'image/x-icon', '.webp': 'image/webp' };
// strony celowo pominięte (z powodem — trafia do raportu)
export const SKIP_PAGES = { 'tools/kitcheck.html': 'opens every lab itself in frames — the labs are opened here directly' };
// strony, które na programowej karcie graficznej ładują się dłużej niż zwykłe 30 s (z powodem — trafia do raportu)
export const SLOW_PAGES = { 'editor/index.html?scene=tornadoWarsaw': [120000, 'the biggest scene: 9 skyscrapers from OpenStreetMap and the village, ~30–70 s on a software GPU'] };
// zły zapis: obiekt z polami, których strony używają, w złych typach i poza zakresami
const JUNK = { w: 1e9, h: 'x', mode: 'zzz', kind: 'zzz', scale: -1e9, size: 'x', seed: 'x', name: 5, values: { a: null }, body: null, v: [null, 5],
  items: 'x', layers: [null, 5], list: {}, els: 'x', screens: 5, hud: 'x', map: null, water: 7, sky: [], weather: 5, look: 'x', version: 1e9,
  objects: [null], camera: { pos: 'x' }, env: 7, rules: 'x', settings: [], audio: { music: 'x' }, keys: null, saved: 'x', cycle: 3, power: 'x' };

function serve(root) {
  const srv = http.createServer((req, res) => {
    let p = decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/^\/+/, '');
    if (!p || p.endsWith('/')) p += 'index.html';
    const f = join(root, p);
    if (!f.startsWith(root) || !existsSync(f) || statSync(f).isDirectory()) { res.writeHead(404); res.end('not found'); return; }
    res.writeHead(200, { 'Content-Type': TYPES[extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
    res.end(readFileSync(f));
  });
  return new Promise((ok) => srv.listen(0, '127.0.0.1', () => ok(srv)));
}

// Playwright: z katalogu projektu albo z globalnych modułów (NODE_PATH) — require z createRequire widzi oba
export function loadPlaywright() {
  const req = createRequire(join(process.cwd(), 'noop.js'));
  try { return req('playwright'); } catch { /* dalej */ }
  try { return createRequire(import.meta.url)('playwright'); } catch { return null; }
}

export function pagesFromCatalog(catalog) {
  const out = [{ url: 'index.html', lab: null }];
  for (const l of catalog.labs) out.push({ url: l.file, lab: (/^labs\/([^/?]+)\.html/.exec(l.file) || [])[1] || null });
  for (const t of catalog.tools) out.push({ url: t.file, lab: null });
  for (const s of catalog.scenes || []) out.push({ url: `editor/index.html?scene=${s.id}`, lab: null });
  const seen = new Set();
  return out.filter((p) => (seen.has(p.url) ? false : seen.add(p.url)));
}

// klucze zapisu strony: literały gameLab.… w skryptach jej folderu (js/labs/<lab>/) i wspólny magazyn zasobów
function keysOf(root, lab) {
  const keys = new Set(['gameLab.assets.v1']), dir = lab && join(root, 'js/labs', lab);
  if (dir && existsSync(dir)) {
    for (const n of readdirSync(dir)) if (/\.m?js$/.test(n)) for (const m of readFileSync(join(dir, n), 'utf8').matchAll(/['"`](gameLab\.[\w.-]+)['"`]/g)) keys.add(m[1]);
  }
  return [...keys];
}

export async function runBrowser({ root, pages, modes = ['clean', 'values', 'json'], jobs = 4, settle = 2500, timeout = 60000, log = () => {} }) {
  const pw = loadPlaywright();
  if (!pw) return { error: 'playwright not found — npm i --no-save playwright (and npx playwright install chromium)', findings: [], runs: [], skipped: [] };
  const srv = await serve(root), base = `http://127.0.0.1:${srv.address().port}/`;
  const browser = await pw.chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const findings = [], runs = [], skipped = [];
  const queue = [];
  for (const p of pages) {
    const why = SKIP_PAGES[p.url] || null;
    if (why) { skipped.push({ page: p.url, why }); continue; }
    for (const mode of modes) queue.push({ ...p, mode });
  }
  const seenKeys = new Map();   // strona → klucze, które zapisała w czystym przebiegu
  async function one(job) {
    const limit = SLOW_PAGES[job.url] ? Math.max(SLOW_PAGES[job.url][0], timeout * 2) : timeout;
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const keys = job.mode === 'clean' ? [] : [...new Set([...keysOf(root, job.lab), ...(seenKeys.get(job.url) || [])])];
    if (keys.length) {
      const value = job.mode === 'json' ? '{"broken":' : JSON.stringify(JUNK);
      await ctx.addInitScript(({ keys, value }) => {
        try { if (sessionStorage.getItem('qualityInit')) return; sessionStorage.setItem('qualityInit', '1'); for (const k of keys) localStorage.setItem(k, value); } catch { /* bez pamięci */ }
      }, { keys, value });
    }
    const page = await ctx.newPage(), got = [];
    const add = (rule, msg) => got.push({ rule, level: 'error', page: job.url, mode: job.mode, msg: String(msg).slice(0, 400) });
    page.on('pageerror', (e) => add('browser/pageerror', e.message));
    page.on('console', (m) => { if (m.type() === 'error') add('browser/console-error', m.text()); });
    page.on('response', (r) => { if (r.url().startsWith(base) && r.status() >= 400) add('browser/http', `${r.status()} ${r.url().slice(base.length)}`); });
    page.on('requestfailed', (r) => { if (r.url().startsWith(base)) add('browser/http', `failed ${r.url().slice(base.length)}: ${r.failure() && r.failure().errorText}`); });
    const t0 = Date.now(); let status = 'ok';
    try {
      await page.goto(base + job.url, { waitUntil: 'domcontentloaded', timeout: limit });   // dalej czeka karta ładowania
      // karta ładowania laboratorium znika po starcie (ui/shell/loader.js); bez niej — chwila na pierwsze klatki
      await page.waitForFunction(() => !document.querySelector('.labLoad'), null, { timeout: limit }).catch(() => { status = 'load-timeout'; });
      await page.waitForTimeout(settle);
      if (job.mode === 'clean') seenKeys.set(job.url, await page.evaluate(() => { try { return Object.keys(localStorage).filter((k) => k.startsWith('gameLab.')); } catch { return []; } }));
    } catch (e) { status = 'goto-failed'; add('browser/goto-failed', e.message.split('\n')[0]); }
    if (status === 'load-timeout') got.push({ rule: 'browser/load-timeout', level: 'incomplete', page: job.url, mode: job.mode, msg: `the loading card did not go away in ${limit / 1000} s` });
    if (status === 'goto-failed') got[got.length - 1].level = 'incomplete';
    runs.push({ page: job.url, mode: job.mode, status, ms: Date.now() - t0, keys: keys.length, errors: got.length });
    findings.push(...got);
    log(`${status === 'ok' && !got.length ? 'ok  ' : 'FAIL'} ${job.mode.padEnd(6)} ${job.url}${got.length ? ` (${got.length})` : ''}`);
    await ctx.close();
  }
  // czyste przebiegi najpierw (zbierają klucze dla zepsutych), potem reszta. Strony zwykłe — jobs naraz; ciężkie
  // (gotowe sceny w edytorze, SLOW_PAGES) — pojedynczo: kilka dużych scen naraz na programowej karcie graficznej gubi
  // kontekst WebGL (błędy shaderów „VALIDATE_STATUS false”) i przekracza czasy — to byłby błąd środowiska, nie strony
  const heavy = (j) => j.url.startsWith('editor/index.html?scene=') || !!SLOW_PAGES[j.url];
  const runAll = async (list, n) => { let i = 0; await Promise.all(Array.from({ length: n }, async () => { while (i < list.length) await one(list[i++]); })); };
  for (const clean of [true, false]) {
    const part = queue.filter((j) => (j.mode === 'clean') === clean);
    await runAll(part.filter((j) => !heavy(j)), jobs);
    await runAll(part.filter(heavy), 1);
  }
  await browser.close(); srv.close();
  return { findings, runs, skipped, slow: Object.entries(SLOW_PAGES).filter(([u]) => pages.some((p) => p.url === u)).map(([page, [ms, why]]) => ({ page, ms, why })) };
}
