// Próby złymi danymi (tools/quality.mjs, przeglądarka) — rodziny błędów, które przegląd GPT znajdował wiele razy
// (docs/history/audits/reviews-1-449.md, 2026-12-02 i 2026-12-04): pętla bez końca albo zadanie, które się nie kończy, po złym argumencie
// API (Infinity, 0, 1e300), klucze prototypu ('__proto__', 'constructor') przechodzące walidację, zły zapis zasobu albo
// ustawień, który psuje laboratorium przy wczytaniu. Jednorazowe błędy nie mają tu reguł — tylko te rodziny.
//   mutate(value, i0) → kopia z polami popsutymi po kolei: null, '__proto__', 1e300, 0, -1, typ obiektu zamiast liczby…
//   probePage({ browser, base, url, timeout, settle }) → findings — każde okno …Api strony: każda metoda złymi
//     argumentami (ogólnymi i z przykładów w docs/ z popsutymi liczbami), potem zasób: save('…') → popsuty zapis → load
//   Zgłasza: api/hang (wywołanie nie wróciło w 20 s ani w dogrywce do 2 min — pętla bez końca), api/slow (ostrzeżenie:
//   wróciło dopiero w dogrywce — ciężka praca na wolnej maszynie, np. GitHub Actions z programową kartą, nie pętla;
//   2026-12-20: wszystkie „zawieszenia” z CI wracały lokalnie w sekundach; wynik takiego wywołania jest oceniany jak każdy
//   inny, a po drugim wolnym metoda jest porzucana), api/context-lost (niepełne: strona zamknięta albo przerwana), api/no-settle (obietnica bez wyniku w 12 s),
//   api/pageerror (wyjątek strony po wywołaniu — stan zatruty, np. NaN w pętli klatki),
//   api/not-finite (na kartę poszła macierz z NaN albo nieskończonością, a przed wywołaniem nie szła), api/fraction
//   (ostrzeżenie: ustawienie, którego suwak ma całkowity krok, przyjęło ułamek). Rzucony błąd to dobra odpowiedź.
//   probeSelfTest(browser, base, root) → [niepowodzenia]
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { openContext } from '../shared/headless.mjs';
import { SAMPLE, withSample } from './sample.mjs';

// metody pominięte z powodu: długie z założenia albo otwierają okna przeglądarki
// say / ask / prompt / confirm — czekają na gracza (okno dialogowe), obietnica z założenia bez wyniku
export const SKIP_METHODS = /^(measure|bench|benchmark|download|export|screenshot|record|print|share|open|say|ask|prompt|confirm)$|^(measure|bench)/i;
const SYNC_MS = 8000, ASYNC_MS = 12000, EXTRA_MS = 100000;   // dogrywka: czy „zawieszone” wywołanie jednak wraca

// zepsucie wartości (kopia): pole i dostaje rodzaj (i0 + i) mod 6, zagnieżdżone — dalej, do głębokości 4
export function mutate(v, i0 = 0, depth = 0) {
  const kinds = [null, '__proto__', 1e300, 0, -1, 'type'];
  if (depth > 4) return v;
  if (Array.isArray(v)) return v.map((x, i) => mutOne(x, i0 + i, depth));
  if (v && typeof v === 'object') { const o = {}; Object.keys(v).forEach((k, i) => { o[k] = mutOne(v[k], i0 + i, depth); }); return o; }
  return mutOne(v, i0, depth);
  function mutOne(x, i, d) {
    if (x && typeof x === 'object' && d < 3) return mutate(x, i + 1, d + 1);
    const k = kinds[((i % kinds.length) + kinds.length) % kinds.length];
    if (k === 'type') return typeof x === 'number' ? {} : typeof x === 'string' ? 7 : 'x';
    if (typeof k === 'number' && typeof x !== 'number' && x !== null) return k === 0 ? '' : 'x';
    return k;
  }
}

// przykłady wywołań z dokumentacji: NazwaApi.metoda(argumenty literalne)
const allExamples = new Map();   // katalog projektu → przykłady
export function examples(root) {
  if (allExamples.has(root)) return allExamples.get(root);
  const docExamples = new Map(); allExamples.set(root, docExamples);
  const walk = (d) => { for (const n of readdirSync(d)) { const p = join(d, n); if (statSync(p).isDirectory()) walk(p); else if (n.endsWith('.md')) for (const m of readFileSync(p, 'utf8').matchAll(/\b([A-Z][A-Za-z]+Api(?:\.[a-zA-Z]+)+)\(([^()`]*(?:\[[^\]`]*\][^()`]*)*)\)/g)) { const k = m[1]; if (!docExamples.has(k)) docExamples.set(k, new Set()); docExamples.get(k).add(m[2]); } } };
  walk(join(root, 'docs'));
  return docExamples;
}

// w stronie: lista metod wszystkich okien …Api (do jednego poziomu zagnieżdżenia: CityApi.destruct.simulate)
function listMethods() {
  const out = [];
  for (const name of Object.keys(window).filter((k) => /^[A-Z]\w*Api$/.test(k))) {
    const api = window[name]; if (!api || typeof api !== 'object') continue;
    for (const k of Object.keys(api)) {
      const v = api[k];
      if (typeof v === 'function') out.push(name + '.' + k);
      else if (v && typeof v === 'object' && !Array.isArray(v)) for (const k2 of Object.keys(v)) if (typeof v[k2] === 'function') out.push(name + '.' + k + '.' + k2);
    }
  }
  return out;
}

// licznik macierzy z liczbami, które nie są skończone (kamera, położenia) — przed skryptami strony
function hookMatrices() {
  window.__badMatrix = 0;
  for (const C of [window.WebGLRenderingContext, window.WebGL2RenderingContext]) {
    const f = C && C.prototype.uniformMatrix4fv; if (!f) continue;
    C.prototype.uniformMatrix4fv = function (at, t, v, ...r) { const from = r[0] || 0, to = r[1] ? from + r[1] : v.length; for (let i = from; i < to; i++) if (!Number.isFinite(v[i])) { window.__badMatrix++; break; } return f.call(this, at, t, v, ...r); };
  }
}
const badMatrices = () => window.__badMatrix || 0;
// ustawienia okna …Api: state() / get() albo to, co oddaje set({}); pole, którego suwak ma całkowity krok i tę samą wartość
// (te same jednostki), dostaje w próbie pół więcej: { pole: przyjęta wartość } dla tych, które ułamek zostawiły
async function fractions({ name }) {
  const api = window[name], read = async () => { try { const s = await (typeof api.state === 'function' ? api.state() : typeof api.get === 'function' ? api.get() : api.set({})); return s && typeof s === 'object' ? s : {}; } catch { return {}; } };
  const s0 = await read(), took = {}, whole = (e) => e && e.matches && e.matches('input[type=range], input[type=number]') && Number.isInteger(+(e.step || 1)) && Number.isInteger(+(e.min || 0))
    && !/\d\s*(°|%|[µmck]?m|km\/h|m\/s|m?s|min|h|[kM]?Hz|[kMGT]?eV|m?g|kg|t|[kM]?N|[kM]?Pa|[kM]?W|m?[AV]|K|Nm|N·m)(?![\p{L}\d])/u.test((e.parentElement || e).textContent);   // wielkość z jednostką (30 m, 180°) — ułamek jest dobry; liczba sztuk jednostki nie ma
  for (const k of Object.keys(s0).filter((x) => Number.isInteger(s0[x]) && whole(document.getElementById(x)) && +document.getElementById(x).value === s0[x]).slice(0, 12)) {
    const e = document.getElementById(k); if (!e) continue;
    const v = s0[k] + 0.5 <= +(e.max || Infinity) ? s0[k] + 0.5 : s0[k] - 0.5; try { await api.set({ [k]: v }); } catch { continue; }
    if ((await read())[k] === v) took[k] = v; try { await api.set({ [k]: s0[k] }); } catch { /* zostaje */ }
  }
  return took;
}

// strona próbna: ułamkowa liczba pasów i kamera z luką w tablicy; good — obie sprawdzone
const sample = (good) => `<!doctype html><p><input type="range" id="lanes" min="1" max="6" step="1" value="2"></p><p><input type="range" id="angle" min="0" max="90" step="1" value="30"> 30°</p><canvas id="c"></canvas><script>
const gl = c.getContext('webgl2'), S = { lanes: 2, angle: 30 }, at = [0, 0, 0]; let T = at;
window.SampleApi = { state: () => ({ ...S }), set(o) { if (o === null || typeof o !== 'object') throw new Error('an object'); if (Object.hasOwn(o, 'lanes')) { if (typeof o.lanes !== 'number' || !(o.lanes >= 1 && o.lanes <= 6) || (${good} && !Number.isInteger(o.lanes))) throw new Error('lanes'); S.lanes = o.lanes; } if (Number.isFinite(o.angle)) S.angle = o.angle; },
  view(t) { if (!Array.isArray(t) || t.length !== 3 || !(${good} ? Array.from(t) : t).every(Number.isFinite)) throw new Error('view'); T = [...t]; } };
const draw = () => { gl.uniformMatrix4fv(null, false, new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, T[0], T[1], T[2], 1])); requestAnimationFrame(draw); }; draw();</script>`;
export async function probeSelfTest(browser, base, root) {
  const fails = [];
  for (const good of [false, true]) {
    const f = await probePage({ browser: withSample(browser, sample(good)), base, url: SAMPLE, root, timeout: 30000, settle: 300 });
    for (const rule of ['api/not-finite', 'api/fraction']) if (f.some((x) => x.rule === rule) === good) fails.push(`${rule}: ${good ? 'flagged its good sample' : 'missed its bad sample'}`);
  }
  return fails;
}

// w stronie: jedno wywołanie; obietnica — czeka najwyżej ASYNC_MS
async function callOne({ path, argsSrc, ASYNC }) {
  const parts = path.split('.'); let self = window, fn = window;
  for (const p of parts) { self = fn; fn = fn[p]; }
  let args; try { args = new Function('return [' + argsSrc + ']')(); } catch (e) { return { skip: 'args: ' + e.message }; }
  try {
    const r = fn.apply(self, args);
    if (r && typeof r.then === 'function') {
      let why = null;
      const out = await Promise.race([r.then(() => 'ok', (e) => { why = e; return 'rejected'; }), new Promise((ok) => setTimeout(() => ok('timeout'), ASYNC))]);
      return { async: out, ...(why ? { name: (why && why.name) || '', msg: String(why && why.message || why).slice(0, 120) } : {}) };
    }
    return { ok: true };
  } catch (e) { return { threw: String(e && e.message || e).slice(0, 120), name: (e && e.name) || '' }; }
}

// pamięć przeglądarki strony: odczyt i przywrócenie (metoda nie dostaje zasobów zapisanych przez wcześniejsze)
const storageNow = () => { try { return JSON.stringify(localStorage); } catch { return null; } };
const storageBack = ({ kept }) => { try { const o = JSON.parse(kept); for (const k of Object.keys(localStorage)) if (!Object.hasOwn(o, k)) localStorage.removeItem(k); for (const k of Object.keys(o)) if (localStorage.getItem(k) !== o[k]) localStorage.setItem(k, o[k]); } catch { /* bez pamięci */ } };

export async function probePage({ browser, base, url, root, timeout = 60000, settle = 1500, log = () => {} }) {
  const findings = [], ex = examples(root);
  const add = (rule, msg) => findings.push({ rule, level: 'error', page: url, mode: 'api', msg: String(msg).slice(0, 400) });
  let ctx, page, errors = [], matrix0 = 0, start = null;   // start — pamięć przeglądarki zaraz po otwarciu: z nią zaczyna każda metoda
  async function open() {
    if (ctx) await ctx.close().catch(() => {});
    ctx = await openContext(browser, { viewport: { width: 1280, height: 800 } }, { sync: false });
    await ctx.addInitScript(hookMatrices);
    page = await ctx.newPage(); errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('dialog', (d) => d.dismiss().catch(() => {}));
    await page.goto(base + url, { waitUntil: 'domcontentloaded', timeout });
    // karta ładowania wciąż jest: laboratorium się buduje, API może jeszcze nie być — nie „brak metod”, tylko nieotwarta strona
    await page.waitForFunction(() => !document.querySelector('.labLoad'), null, { timeout }).catch(() => { throw new Error(`the loading card did not go away in ${timeout / 1000} s`); });
    await page.waitForTimeout(settle);
    start = await page.evaluate(storageNow).catch(() => null); matrix0 = +await page.evaluate(badMatrices).catch(() => 0) || 0;
  }
  // wywołanie z limitem po stronie Node: pętla bez końca blokuje stronę, evaluate nie wraca
  // po limicie dogrywka: wywołanie, które jednak wraca, to praca ciężka, nie pętla bez końca ({ slow: ms })
  async function call(path, argsSrc) {
    let timer;
    const limit = (ms) => new Promise((ok) => { timer = setTimeout(() => ok({ hang: true }), ms); });
    const t0 = Date.now();
    const run = page.evaluate(callOne, { path, argsSrc, ASYNC: ASYNC_MS }).catch((e) => ({ dead: e.message.split('\n')[0] }));
    let r = await Promise.race([run, limit(SYNC_MS + ASYNC_MS)]);
    clearTimeout(timer);
    if (r.hang) {
      r = await Promise.race([run, limit(EXTRA_MS)]); clearTimeout(timer);
      if (!r.hang && !r.dead) return { ...r, slow: Date.now() - t0 };
    }
    return r.dead ? { ...r, ms: Date.now() - t0 } : r;   // r.dead: strona zamknięta, nawigacja albo utracony kontekst — wołający to zgłasza
  }
  const slowNote = (what, ms) => findings.push({ rule: 'api/slow', level: 'warning', page: url, mode: 'api', msg: `${what} returned only after ${(ms / 1000).toFixed(0)} s — heavy work on a slow machine, not an endless loop (the limit is ${(SYNC_MS + ASYNC_MS) / 1000} s)` });
  try { await open(); } catch (e) {   // nieotwarta strona: API niesprawdzone — sprawdzenie niepełne, nie czysty wynik
    findings.push({ rule: 'api/open-failed', level: 'incomplete', page: url, mode: 'api', msg: `the page did not open for the API probe: ${String(e.message).split('\n')[0].slice(0, 200)}` });
    if (ctx) await ctx.close().catch(() => {});
    return findings;
  }
  const methods = await page.evaluate(listMethods);
  if (!methods.length) { await ctx.close(); return findings; }
  log(`api  ${url}: ${methods.length} methods`);
  const GENERIC = ['Infinity', '1e300', '-1', '0', 'NaN', "'__proto__'", "'constructor'", 'null', '{}', '{ constructor: 5, toString: 5, valueOf: 5 }', "'x', Infinity", "'x', { n: Infinity, sec: Infinity }", "'x', null", '[0, , 0]', '[0, , 0], 1, 0, 0.3'];   // opcje null i tablica z luką: audyt GPT #349, #364
  const BIG = 'n: Infinity, count: Infinity, sec: Infinity, power: Infinity, density: Infinity, ';   // liczności w obiekcie z przykładu
  let internal = null;
  const INTERNAL = (r) => r.name === 'TypeError' || r.name === 'ReferenceError' || (r.name === 'RangeError' && /call stack|array length/i.test(r.threw ?? r.msg ?? ''));
  try {
  for (const path of methods) {
    const name = path.split('.').pop();
    if (SKIP_METHODS.test(name)) continue;
    if (start) await page.evaluate(storageBack, { kept: start }).catch(() => {});
    const sets = [...GENERIC];
    for (const src of ex.get(path) || []) {
      sets.push(src);
      for (const num of ['Infinity', '1e300', '0', '-1', 'NaN']) { const s = src.replace(/(?<![\w.'"])-?\d+(\.\d+)?(e[+-]?\d+)?(?![\w'"])/g, num); if (s !== src) sets.push(s); }
      const s2 = src.replace(/'[^']*'/g, "'__proto__'"); if (s2 !== src) sets.push(s2);
      if (src.includes('{')) sets.push(src.replace('{', '{ ' + BIG));
      if (src.trim()) sets.push(src + ', null');   // dobry argument i opcje null
      const s3 = src.replace(/(\[\s*-?[\d.]+\s*,)\s*-?[\d.]+(\s*,)/, '$1$2'); if (s3 !== src) sets.push(s3);   // luka w wektorze
    }
    let before = errors.length, slow = 0;
    // błędy strony zebrane od ostatniego otwarcia (przed nowym otwarciem — inaczej przepadają)
    const pageErrors = (what) => { const bad = errors[before]; before = errors.length; if (bad !== undefined) add('api/pageerror', `after ${what}: ${bad.slice(0, 200)}`); return bad !== undefined; };
    const reopen = async () => { await open(); before = 0; };
    // limit przekroczony: to samo wywołanie na świeżej stronie — błąd tylko wtedy, gdy się powtarza; inaczej zależał od
    // tego, co zrobiły wcześniejsze wywołania (osobna uwaga: pomiar nie ustalił przyczyny)
    const again = async (args, bad) => {
      await reopen(); const r = await call(path, args), same = bad(r); await reopen();
      if (!same) findings.push({ rule: 'api/after-history', level: 'warning', page: url, mode: 'api', msg: `${path}(${args}) went over the time limit only after earlier calls; on a fresh page it returned — the cause was not established` });
      return same;
    };
    for (const args of sets) {
      const r = await call(path, args);
      if (r.hang) { if (await again(args, (x) => x.hang)) add('api/hang', `${path}(${args}) did not return in ${(SYNC_MS + ASYNC_MS + EXTRA_MS) / 1000} s, also on a fresh page — an endless loop or unbounded work`); break; }
      if (r.dead) { findings.push({ rule: 'api/context-lost', level: 'incomplete', page: url, mode: 'api', msg: `${path}(${args}): the page context was lost after ${(r.ms / 1000).toFixed(1)} s (closed, navigated or crashed): ${r.dead.slice(0, 160)}` }); await reopen(); break; }
      if (r.async === 'timeout') { pageErrors(`${path}(${args})`); if (await again(args, (x) => x.hang || x.async === 'timeout')) add('api/no-settle', `${path}(${args}) promise not settled in ${ASYNC_MS / 1000} s, also on a fresh page`); break; }
      // błąd argumentu to Error z opisem; TypeError / ReferenceError / przepełniony stos to awaria wnętrza, nie walidacja
      if (!internal && (r.threw != null || r.async === 'rejected') && INTERNAL(r)) internal = `${path}(${args}) → ${r.name}: ${r.threw ?? r.msg}`;
      // wolne: wynik już oceniony; czas — osobna uwaga, dalej na świeżej stronie
      if (r.slow) { slowNote(`${path}(${args})`, r.slow); const left = sets.length - sets.indexOf(args) - 1; pageErrors(`${path}(${args})`); await reopen(); if (++slow > 1 && left) { findings.push({ rule: 'api/slow', level: 'warning', page: url, mode: 'api', msg: `${path}: ${left} more argument set(s) not tried after two slow calls` }); break; } }
    }
    if (internal) findings.push({ rule: 'api/internal-error', level: 'error', page: url, mode: 'api', msg: `${internal.slice(0, 300)} — a bad argument should get an Error with a description` });
    internal = null;
    await page.waitForTimeout(400).catch(() => {});
    if (pageErrors(`${path}(bad arguments)`)) { await reopen(); continue; }
    // stan z NaN nie zawsze rzuca wyjątek: obraz znika, a macierze idą na kartę zepsute (strona, która miała je od startu, bez oceny)
    if (!matrix0 && +await page.evaluate(badMatrices).catch(() => 0) > 0) { add('api/not-finite', `after ${path}(bad arguments) a matrix with NaN or infinity goes to the graphics card — check every number (js/labs/shared/args.js) before changing the state`); await reopen(); }
  }
  // całkowite ustawienia: ułamek przyjęty, choć suwak ma krok 1
  for (const name of [...new Set(methods.map((m) => m.split('.')[0]))].filter((n) => methods.includes(n + '.set'))) {
    if (start) await page.evaluate(storageBack, { kept: start }).catch(() => {});
    let timer; const took = await Promise.race([page.evaluate(fractions, { name }).catch(() => null), new Promise((ok) => { timer = setTimeout(() => ok({ hang: true }), EXTRA_MS); })]); clearTimeout(timer);
    if (took && took.hang === true) { findings.push({ rule: 'api/slow', level: 'warning', page: url, mode: 'api', msg: `${name}.set with fractions did not finish in ${EXTRA_MS / 1000} s — whole-number settings not checked` }); break; }
    for (const [k, v] of Object.entries(took || {})) findings.push({ rule: 'api/fraction', level: 'warning', page: url, mode: 'api', msg: `${name}.set({ ${k}: ${v} }) was accepted, but its slider has whole steps — a count needs Number.isInteger` });
  }
  // zasoby: save → popsuty zapis → load (te same rodzaje zepsucia co ustawienia)
  for (const name of [...new Set(methods.map((m) => m.split('.')[0]))]) {
    const has = await page.evaluate((n) => typeof window[n].save === 'function' && typeof window[n].load === 'function', name).catch(() => false);
    if (!has) continue;
    const own = () => page.evaluate(() => { const a = JSON.parse(localStorage.getItem('gameLab.assets.v1') || '{}'); return Object.keys(a).filter((k) => a[k] && a[k].qualityProbe); }).catch(() => []);
    const had = await own(), sv = await call(name + '.save', "'qualityProbe'");   // z limitem, jak każda metoda
    if (sv.hang || sv.dead || sv.async === 'timeout') { findings.push({ rule: 'api/no-settle', level: 'incomplete', page: url, mode: 'api', msg: `${name}.save('qualityProbe') ${sv.dead ? 'lost the page context' : 'did not finish in time'} — loading of broken assets not checked` }); await open(); continue; }
    if (sv.threw != null || sv.async === 'rejected') continue;
    const kind = (await own()).find((k) => !had.includes(k)); if (!kind) continue;
    const data = await page.evaluate((k) => JSON.parse(localStorage.getItem('gameLab.assets.v1'))[k].qualityProbe, kind);
    for (let v = 0; v < 6; v++) {
      const bad = mutate(data, v), before = errors.length;
      await page.evaluate(({ k, bad }) => { const s = JSON.parse(localStorage.getItem('gameLab.assets.v1')); s[k].qualityProbe = bad; localStorage.setItem('gameLab.assets.v1', JSON.stringify(s)); }, { k: kind, bad });
      const r = await call(name + '.load', "'qualityProbe'");
      const what = `${name}.load(asset '${kind}', fields broken from #${v})`;
      if (r.hang) { add('api/hang', `${what} did not return in ${(SYNC_MS + ASYNC_MS + EXTRA_MS) / 1000} s`); await open(); break; }
      if (r.dead) { findings.push({ rule: 'api/context-lost', level: 'incomplete', page: url, mode: 'api', msg: `${what}: the page context was lost: ${r.dead.slice(0, 160)}` }); await open(); break; }
      if (r.async === 'timeout') { add('api/no-settle', `${what} promise not settled in ${ASYNC_MS / 1000} s`); await open(); break; }
      if ((r.threw != null || r.async === 'rejected') && INTERNAL(r)) add('api/internal-error', `${what} → ${r.name}: ${r.threw ?? r.msg} — a damaged asset should be refused with a description`);
      await page.waitForTimeout(400).catch(() => {});
      if (r.slow) slowNote(what, r.slow);
      if (errors.length > before) { add('api/pageerror', `after ${what}: ${errors[before].slice(0, 200)}`); await open(); break; }
    }
  }
  } catch (e) {   // strona nie otworzyła się ponownie w trakcie prób: reszta metod niesprawdzona
    findings.push({ rule: 'api/open-failed', level: 'incomplete', page: url, mode: 'api', msg: `the page did not open again during the API probe: ${String(e.message).split('\n')[0].slice(0, 200)}` });
  }
  await ctx.close().catch(() => {});
  return findings;
}
