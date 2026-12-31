// Kontrola w przeglądarce (tools/quality.mjs): każda strona z katalogu (laboratoria, narzędzia, gotowe sceny w edytorze,
// strona startowa) otwarta w Chromium przez Playwright, kilka razy — z czystą pamięcią przeglądarki i z zepsutym zapisem
// (śmieciowe wartości albo uszkodzony JSON pod kluczami, które strona zapisuje). Zbiera wyjątki strony, błędy konsoli
// i nieudane żądania do własnych plików. Serwer plików — własny (node:http), bez zależności.
//   pagesFromCatalog(catalog) → [{ url, lab }]
//   runBrowser({ root, pages, modes, jobs, settle, log }) → { findings, runs, skipped }
//     modes: 'clean' — pusta pamięć; 'values' — pod każdym kluczem obiekt złych typów i zakresów; 'json' — uszkodzony JSON;
//       'mutate' — zapis strony z czystego przebiegu z polami popsutymi po kolei (null, '__proto__', 1e300, 0, -1, zły typ;
//       tools/quality/probe.mjs) — strona, która wtedy nie wstaje w limicie, to browser/hang; 'api' — próby złymi
//       danymi okien …Api i ich zasobów (probe.mjs); 'saves' — gotowe sceny na stronie gry: wczytanie zapisów gry
//       z popsutymi częściami (saves.mjs); 'leak' — laboratoria: wyciek obiektów WebGL przy przełączaniu list (leak.mjs)
// Każdy przebieg ma własną przeglądarkę: proces karty graficznej jest w Chromium wspólny dla wszystkich stron, więc
// niedokończona praca ciężkiej strony wstrzymywała następne.
// Serwer plików i Chromium: tools/shared/headless.mjs.
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { serve, loadPlaywright, openContext, closeNow, GL_ARGS, PLAYWRIGHT_HINT } from '../shared/headless.mjs';
import { mutate, probePage, probeSelfTest } from './probe.mjs';
import { probeSaves } from './saves.mjs';
import { probeLeak, leakSelfTest } from './leak.mjs';
import { probeRace, raceFits, raceSelfTest } from './race.mjs';
import { probeTests, PAGE_TESTS } from './tests/pages.mjs';

export { loadPlaywright };
// strony celowo pominięte (z powodem — trafia do raportu)
export const SKIP_PAGES = { 'tools/kitcheck.html': 'opens every lab itself in frames — the labs are opened here directly' };
// strony, które na programowej karcie graficznej ładują się dłużej niż zwykłe 30 s (z powodem — trafia do raportu)
export const SLOW_PAGES = { 'editor/index.html?scene=tornadoWarsaw': [120000, 'the biggest scene: 9 skyscrapers from OpenStreetMap and the village, ~30–70 s on a software GPU'] };
// jeden limit dla wszystkich trybów: dłuższy z zadanego (--timeout; dla wolnej strony — podwojonego) i własnego strony
export const limitOf = (url, timeout) => (SLOW_PAGES[url] ? Math.max(SLOW_PAGES[url][0], timeout * 2) : timeout);
// zły zapis: obiekt z polami, których strony używają, w złych typach i poza zakresami
const JUNK = { w: 1e9, h: 'x', mode: 'zzz', kind: 'zzz', scale: -1e9, size: 'x', seed: 'x', name: 5, values: { a: null }, body: null, v: [null, 5],
  items: 'x', layers: [null, 5], list: {}, els: 'x', screens: 5, hud: 'x', map: null, water: 7, sky: [], weather: 5, look: 'x', version: 1e9,
  objects: [null], camera: { pos: 'x' }, env: 7, rules: 'x', settings: [], audio: { music: 'x' }, keys: null, saved: 'x', cycle: 3, power: 'x' };

// które tryby ma strona: zapisy gry — gotowe sceny; wyciek — laboratoria; szybkie zmiany — laboratoria i strony, które wczytują
// pliki (edytor, strona gry); próby naprawionych błędów — strony, które je mają; pokazy (`blank` w katalogu: osobne projekty,
// bez naszych okien i zapisów) — tylko czyste otwarcie
export const fits = (p, mode) => (mode === 'saves' ? p.url.startsWith('editor/index.html?scene=') : mode === 'leak' ? !!p.lab : mode === 'race' ? raceFits(p) : p.show ? mode === 'clean' : mode === 'tests' ? PAGE_TESTS.some((t) => t.page === p.url) : true);
export function pagesFromCatalog(catalog) {
  const out = [{ url: 'index.html', lab: null }];
  for (const l of catalog.labs) out.push({ url: l.file, lab: (/^labs\/([^/?]+)\.html/.exec(l.file) || [])[1] || null, ...(l.blank ? { show: true } : {}) });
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

export async function runBrowser({ root, pages, modes = ['clean', 'values', 'json', 'mutate', 'api', 'saves', 'leak', 'tests', 'race'], jobs = 4, settle = 2500, timeout = 60000, selfTest = true, log = () => {} }) {
  // psuje się to, co zapisał czysty przebieg — bez niego nie ma czego psuć, więc wchodzi do planu sam
  if (modes.includes('mutate') && !modes.includes('clean')) modes = ['clean', ...modes];
  const pw = loadPlaywright();
  if (!pw) return { error: PLAYWRIGHT_HINT, findings: [], runs: [], skipped: [] };
  // serwer i Chromium: błąd startu — sprawdzenie niepełne (kod 2) z raportem, nie wyjątek narzędzia; zawsze sprzątane
  const launch = () => pw.chromium.launch({ args: GL_ARGS });
  let srv = null, base = '';
  try { ({ srv, base } = await serve(root)); await (await launch()).close(); }
  catch (e) { if (srv) srv.close(); return { error: `could not start the server or Chromium: ${e.message}`, findings: [], runs: [], skipped: [] }; }
  const findings = [], runs = [], skipped = [];
  const queue = [];
  for (const p of pages) {
    const why = SKIP_PAGES[p.url] || null;
    if (why) { skipped.push({ page: p.url, why }); continue; }
    for (const mode of p.modes || modes) {   // p.modes — tryby tej strony w tej części (tools/quality/plan.mjs)
      if (!fits(p, mode)) continue;
      queue.push({ ...p, mode });
    }
  }
  const seenKeys = new Map();   // strona → klucze, które zapisała w czystym przebiegu
  const seenValues = new Map(); // strona → { klucz: wartość } z czystego przebiegu (dla 'mutate')
  const cleanOk = new Set();    // strony, które w czystym przebiegu wstały w limicie
  const cleanGood = new Set();  // z nich te bez żadnego błędu — tylko przy nich zawieszenie można przypisać popsutemu zapisowi
  async function one(job) {
    const browser = await launch();
    try { await check(job, browser); } finally { await closeNow(browser); }
  }
  async function check(job, browser) {
    if (['saves', 'leak', 'tests', 'race'].includes(job.mode)) {
      if (!cleanOk.has(job.url) && modes.includes('clean')) { skipped.push({ page: job.url, mode: job.mode, why: 'the clean run did not start (reported there)' }); return; }
      const t0 = Date.now(), limit = limitOf(job.url, timeout);
      const got = job.mode === 'saves'
        ? await probeSaves({ browser, base, scene: job.url.split('scene=')[1], timeout: limit, log })
        : await { leak: probeLeak, tests: probeTests, race: probeRace }[job.mode]({ browser, base, url: job.url, root, timeout: limit, log });
      if (got.skip) { skipped.push({ page: job.url, mode: job.mode, why: got.skip }); return; }   // nic nie zmierzono — nie „ok”
      runs.push({ page: job.url, mode: job.mode, status: got.some((f) => f.level === 'incomplete') ? 'incomplete' : 'ok', ms: Date.now() - t0, keys: 0, errors: got.length });
      findings.push(...got);
      return;
    }
    if (job.mode === 'api') {
      if (!cleanOk.has(job.url) && modes.includes('clean')) { skipped.push({ page: job.url, mode: 'api', why: 'the clean run did not start (reported there)' }); return; }
      const t0 = Date.now(), got = await probePage({ browser, base, url: job.url, root, timeout: limitOf(job.url, timeout), log });
      const status = got.some((f) => f.rule === 'api/open-failed') ? 'goto-failed' : got.some((f) => f.level === 'incomplete') ? 'incomplete' : 'ok';   // nieotwarta albo niedokończona — nie „ok”: historia nie uzna wtedy dawnych błędów za naprawione
      runs.push({ page: job.url, mode: 'api', status, ms: Date.now() - t0, keys: 0, errors: got.length });
      findings.push(...got);
      const bad = got.filter((f) => f.level !== 'warning').length, warn = got.length - bad;   // ostrzeżenia (api/internal-error) nie są porażką strony
      if (bad) log(`FAIL api    ${job.url} (${bad}${warn ? `, +${warn} warning(s)` : ''})`); else if (warn) log(`warn api    ${job.url} (${warn} warning(s))`); else log(`ok   api    ${job.url}`);
      return;
    }
    const limit = limitOf(job.url, timeout);
    // własny zapis strony z popsutymi polami (bez zapisu — nic do psucia: pominięte jawnie, przed otwarciem kontekstu)
    const put = {};
    if (job.mode === 'mutate') {
      if (!cleanOk.has(job.url)) { skipped.push({ page: job.url, mode: 'mutate', why: 'the clean run did not start (reported there)' }); return; }
      for (const [k, v] of Object.entries(seenValues.get(job.url) || {})) { let o; try { o = JSON.parse(v); } catch { continue; } if (o && typeof o === 'object') put[k] = JSON.stringify(mutate(o)); }
      if (!Object.keys(put).length) { skipped.push({ page: job.url, mode: 'mutate', why: 'the clean run saved nothing to break' }); return; }
    }
    const size = { viewport: { width: 1280, height: 800 } }, ctx = job.mode === 'clean' ? await browser.newContext(size) : await openContext(browser, size);
    const keys = job.mode === 'clean' ? [] : [...new Set([...keysOf(root, job.lab), ...(seenKeys.get(job.url) || [])])];
    if (job.mode === 'mutate') {
      await ctx.addInitScript((put) => {
        try { if (sessionStorage.getItem('qualityInit')) return; sessionStorage.setItem('qualityInit', '1'); for (const k in put) localStorage.setItem(k, put[k]); } catch { /* bez pamięci */ }
      }, put);
    } else if (keys.length) {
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
      // popsuty zapis, czysty przebieg wstał: dogrywka (drugi limit) — strona, która jednak wstaje, jest tylko wolna
      // (ciężkie laboratorium na wolnej maszynie; 2026-12-20 biologia: lokalnie 21 s z zapisem i bez), nie zawieszona
      if (status === 'load-timeout' && job.mode !== 'clean' && cleanGood.has(job.url)) {
        const late = await page.waitForFunction(() => !document.querySelector('.labLoad'), null, { timeout: limit }).then(() => true, () => false);
        if (late) { status = 'ok'; got.push({ rule: 'browser/slow', level: 'warning', page: job.url, mode: job.mode, msg: `with broken saved data the loading card went away only after ${((Date.now() - t0) / 1000).toFixed(0)} s (limit ${limit / 1000} s) — a slow start, not a hang` }); }
      }
      await page.waitForTimeout(settle);
      if (job.mode === 'clean') {
        const saved = await page.evaluate(() => { const o = {}; try { for (const k of Object.keys(localStorage)) if (k.startsWith('gameLab.')) o[k] = localStorage.getItem(k); } catch { /* bez pamięci */ } return o; });
        seenKeys.set(job.url, Object.keys(saved)); seenValues.set(job.url, saved);
      }
    } catch (e) { status = 'goto-failed'; add('browser/goto-failed', e.message.split('\n')[0]); }
    if (job.mode === 'clean' && status === 'ok') { cleanOk.add(job.url); if (!got.length) cleanGood.add(job.url); }
    // popsuty zapis, a czysty przebieg wstał: strona zawieszona (pętla bez końca) albo przerwana przez zły zapis
    if (status === 'load-timeout' && job.mode !== 'clean' && cleanGood.has(job.url)) got.push({ rule: 'browser/hang', level: 'error', page: job.url, mode: job.mode, msg: `with broken saved data the loading card did not go away in ${2 * limit / 1000} s (it does with clean storage)` });
    else if (status === 'load-timeout') got.push({ rule: 'browser/load-timeout', level: 'incomplete', page: job.url, mode: job.mode, msg: `the loading card did not go away in ${limit / 1000} s${job.mode !== 'clean' && cleanOk.has(job.url) ? ' (the clean start had errors of its own, so the saved data is not to blame for sure)' : ''}` });
    if (status === 'goto-failed') got[got.length - 1].level = 'incomplete';
    runs.push({ page: job.url, mode: job.mode, status, ms: Date.now() - t0, keys: keys.length, errors: got.length });
    findings.push(...got);
    const bad = got.filter((f) => f.level !== 'warning').length;
    log(`${status === 'ok' && !bad ? (got.length ? 'warn' : 'ok  ') : 'FAIL'} ${job.mode.padEnd(6)} ${job.url}${got.length ? ` (${got.length})` : ''}`);
  }
  // czyste przebiegi najpierw (zbierają klucze dla zepsutych), potem reszta. Strony zwykłe — jobs naraz; ciężkie
  // (gotowe sceny w edytorze, SLOW_PAGES) — pojedynczo: kilka dużych scen naraz na programowej karcie graficznej gubi
  // kontekst WebGL (błędy shaderów „VALIDATE_STATUS false”) i przekracza czasy — to byłby błąd środowiska, nie strony
  // próby API też pojedynczo: obok innych stron programowa karta graficzna wydłuża budowy ponad limit obietnicy (12 s)
  const heavy = (j) => j.url.startsWith('editor/index.html?scene=') || !!SLOW_PAGES[j.url] || ['api', 'saves', 'leak', 'tests', 'race'].includes(j.mode);
  const runAll = async (list, n) => { let i = 0; await Promise.all(Array.from({ length: n }, async () => { while (i < list.length) await one(list[i++]); })); };
  try {
    // próba, która nie widzi własnej złej próbki, nie może dać zielonego wyniku
    for (const [mode, test] of Object.entries({ race: raceSelfTest, leak: leakSelfTest, api: probeSelfTest })) if (Array.isArray(selfTest) ? selfTest.includes(mode) : selfTest && queue.some((j) => j.mode === mode)) {
      const b = await launch(); try { for (const msg of await test(b, base, root)) findings.push({ level: 'incomplete', rule: 'quality/self-test', page: '', mode, msg }); } finally { await closeNow(b); }
    }
    log('self-test done');
    for (const clean of [true, false]) {
      const part = queue.filter((j) => (j.mode === 'clean') === clean);
      await runAll(part.filter((j) => !heavy(j)), jobs);
      await runAll(part.filter(heavy), 1);
    }
  } catch (e) {
    findings.push({ level: 'incomplete', rule: 'browser/crashed', page: '', msg: `the browser run stopped: ${e.message}` });
  } finally {
    srv.close();
  }
  return { findings, runs, skipped, slow: Object.entries(SLOW_PAGES).filter(([u]) => pages.some((p) => p.url === u)).map(([page, [, why]]) => ({ page, ms: limitOf(page, timeout), why })) };
}
