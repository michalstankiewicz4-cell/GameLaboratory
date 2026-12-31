// Dwie szybkie zmiany (tools/quality.mjs, tryb 'race') — rodzina „starszy wynik zastępuje nowszy” (audyt GPT, P-02, P-06,
// P-21, P-53, P-121, P-284): laboratorium zaczyna liczyć pierwszy wybór, zaraz potem drugi, a gdy pierwszy skończy później,
// zostaje na ekranie, choć lista pokazuje drugi. Próba przełącza listy wyboru strony: A, potem od razu B, i patrzy, co zostało.
//   Tak samo pliki (dwa wybrane jeden po drugim, pierwszy czyta się wolniej) i okna …Api (dwa wywołania naraz, argumenty
//   z przykładów w docs/) — N-334, N-343, N-357, N-360, N-413.
//   Podpis stanu: obraz — suma narysowanych wierzchołków w klatce (na prototypach WebGL), tekst — okna laboratorium bez
//   Wydajności. Najpierw spokojnie: B, A, B; podpis liczy się tylko wtedy, gdy B wyszło dwa razy tak samo i inaczej niż A
//   (losowe i ruchome sceny odpadają same). Potem szybko: A i B — naraz i w kilku chwilach liczenia A.
//   Cisza liczy się w klatkach, nie w samym czasie: gdy maszyna liczy klatkę sekundami, na ekranie jest jeszcze poprzedni
//   wybór (fałszywy alarm na maszynie CI: ciała niebieskie, 0.204.7) — bez trzech nowych klatek nie ma wyniku.
//   race/stale — po szybkiej zmianie na B stan jest taki jak po A, powtórzone dwa razy;
//   race/file, race/api — to samo dla dwóch plików i dwóch wywołań (tylko metody oddające obietnicę);
//   race/no-switch — sprawdzenie nie ruszyło (niepełne); strona bez list albo bez porównywalnych podpisów — bez zgłoszenia.
//   probeRace({ browser, base, url, root | calls, timeout, log }) → findings; raceFits(strona z katalogu) → czy ją sprawdzać
//   raceSelfTest(browser) → [niepowodzenia] — strona próbna z tym błędem musi wypaść, taka sama z numerem żądania — przejść
import { openContext } from '../shared/headless.mjs';
import { examples, SKIP_METHODS } from './probe.mjs';

const MAX_SELECTS = 4, PATIENCE = 20000,   // najdłuższe czekanie na spokój po jednej zmianie (ms; ciężka strona na wolnej maszynie liczy klatkę sekundami)
   MAX_FILES = 3, MAX_CALLS = 4, FILE_BUDGET = 45000, API_BUDGET = 60000,   // na jedną stronę: pola plików i metody API, z własnym czasem
   GAPS = [0, 0.35, 0.65, 0.9];   // przerwa przed drugą zmianą: ułamek czasu, jaki zajmuje pierwsza (także tuż przed jej końcem)

// laboratoria, a z pozostałych stron te, które wczytują pliki (na nich tylko pliki i API — listy edytora to nie laboratorium)
const FILE_PAGES = ['editor/index.html', 'play.html'];
export const raceFits = (p) => !!p.lab || FILE_PAGES.includes(p.url);
// dwa poprawne pliki .json strony; strona spoza listy z polem .json — pole bez próby (wymienione w dzienniku)
const scene = (name, n) => ({ format: 'gamelab-scene', version: 1, name, env: {}, objects: Array.from({ length: n }, (_, i) => ({ id: 'o' + i, prefab: 'primitives/box', name: `${name} ${i}`, pos: [i * 2, 0, 0] })) });
const tree = (name, n) => ({ format: 'gamelab-tree', version: 1, name, nodes: [{ id: 'core', kind: 'core' }, ...Array.from({ length: n }, (_, i) => ({ id: `${name}-${i}`, name: `${name} ${i}`, parents: ['core'], cost: 1 }))] });
const JSON_FILES = { 'editor/index.html': scene, 'play.html': scene, 'labs/trees.html': tree };
// argumenty dwóch wywołań: przykłady z dokumentacji; z jednego — drugi z inną liczbą
export function callPairs(list) {
  const l = [...new Set(list)].filter((x) => x.trim() && !x.includes('…'));
  if (l.length >= 2) return l.slice(0, 2);
  const other = l.length ? l[0].replace(/(?<![\w.'"#-])\d+(?![\w.'"])/, (n) => String(+n + 1)) : ''; return other && other !== l[0] ? [l[0], other] : null;
}

// licznik wierzchołków w klatce: przed skryptami strony, na prototypach obu kontekstów
function hookDraws() {
  const s = (window.__draws = { now: 0, last: 0, ticks: 0 });
  for (const C of [window.WebGLRenderingContext, window.WebGL2RenderingContext]) {
    if (!C) continue;
    for (const [name, i, n] of [['drawArrays', 2, -1], ['drawElements', 1, -1], ['drawArraysInstanced', 2, 3], ['drawElementsInstanced', 1, 4]]) {
      const f = C.prototype[name]; if (!f) continue;
      C.prototype[name] = function (...a) { s.now += a[i] * (n < 0 ? 1 : a[n]); return f.apply(this, a); };
    }
  }
  const tick = () => { s.ticks++; if (s.now) { s.last = s.now; s.now = 0; } requestAnimationFrame(tick); }; requestAnimationFrame(tick);
}

// narzędzia próby w stronie (przed jej skryptami): podpis stanu, czekanie na spokój, porównanie i wolne pliki
function raceKit({ PATIENCE }) {
  const wait = (ms) => new Promise((ok) => setTimeout(ok, ms)), vis = (el) => !!(el.offsetWidth || el.offsetHeight || el.getClientRects().length);
  // płótna 2D (obraz z pliku): miniatura 16 × 16 z każdego widocznego
  const flat = new Set(), get = HTMLCanvasElement.prototype.getContext, thumb = () => { const c = document.createElement('canvas'); c.width = c.height = 16; return get.call(c, '2d', { willReadFrequently: true }); }; let small = null;
  HTMLCanvasElement.prototype.getContext = function (kind, ...a) { const c = get.call(this, kind, ...a); if (c && kind === '2d') flat.add(this); return c; };
  const canvas = () => { small ||= thumb(); return [...flat].filter((c) => c.isConnected && vis(c) && c.width && c.height).map((c) => { try { small.clearRect(0, 0, 16, 16); small.drawImage(c, 0, 0, 16, 16); return `${c.width}x${c.height}:${[...small.getImageData(0, 0, 16, 16).data].map((v) => v >> 4).join('')}`; } catch { return ''; } }).join('|'); };
  const clean = (t) => t.replace(/\d+([.,]\d+)?\s*(ms|s|fps|kl\.\/s)\b/g, '');
  const text = () => clean([...document.querySelectorAll('[data-window], .panel, #status')].filter((e) => vis(e) && !e.closest('[data-std="perf"]') && !e.querySelector('[data-std="perf"]')).map((e) => e.innerText).join('\n'));
  const SIGN = { draw: () => window.__draws.last, text, title: () => document.title, canvas };
  const sign = (keys) => Object.fromEntries(keys.map((k) => [k, SIGN[k]()]));
  // stan spokojny: bez karty ładowania i podpis bez zmian przez 1,25 s (strona może liczyć po cichu) albo koniec cierpliwości
  const settle = async (keys) => {
    const t = performance.now(), n0 = window.__draws.ticks, fresh = () => window.__draws.ticks - n0 >= 3; await wait(250); let a = sign(keys), took = 0, quiet = 0, n = n0;
    for (let i = 0; i < 80 && performance.now() - t < PATIENCE; i++) { await wait(250); if (document.querySelector('.labLoad')) { took = performance.now() - t; quiet = 0; continue; }
      const b = sign(keys), same = keys.every((k) => a[k] === b[k]), moved = window.__draws.ticks !== n; a = b; n = window.__draws.ticks; if (same) { if (moved && fresh() && ++quiet >= 5) break; } else { quiet = 0; took = performance.now() - t; } }
    return { at: a, took: Math.max(took, 120), fresh: fresh() };   // took — do ostatniej zmiany na stronie
  };
  // spokojnie B, A, B — podpis liczy się, gdy B wyszło dwa razy tak samo i inaczej niż A; potem szybko A i B: ma zostać B
  // a, b → false: tej pary nie da się porównać; still() — strona nadal mówi, że wybrane jest B; → null | { stale: null | { gap, by } }
  const duel = async ({ a, b, slowA = a, gaps, keys, late, still = () => true }) => {
    const calm = async (f) => ((await f()) === false ? null : settle(keys));
    const b1 = await calm(b); if (!b1 || late()) return null; const a1 = await calm(a); if (!a1 || late()) return null; const b2 = await calm(b); if (!b2) return null;
    const use = keys.filter((k) => b1.at[k] && b1.at[k] === b2.at[k] && a1.at[k] !== b1.at[k]); if (!use.length) return null;
    for (const gap of gaps) {
      if (late()) break;
      const quick = async () => { slowA(); if (gap) await wait(gap * a1.took); b(); const x = await settle(keys); return x.fresh ? use.filter((k) => x.at[k] === a1.at[k]) : []; };
      if (!(await quick()).length || !still()) continue;
      const again = await quick(); if (again.length && still()) return { stale: { gap: Math.round(gap * a1.took), by: again } };
    }
    return { stale: null };
  };
  // plik, którego nazwa jest w slow, czyta się o 0,9 s dłużej — każdą drogą: tekst, bufor, FileReader, bitmapa, adres blob
  const slow = new Set(), LAG = 900, lag = (f) => !!f && slow.has(f.name), urls = new Set();
  for (const k of ['text', 'arrayBuffer']) { const f = Blob.prototype[k]; Blob.prototype[k] = function () { return lag(this) ? wait(LAG).then(() => f.call(this)) : f.call(this); }; }
  for (const k of ['readAsText', 'readAsDataURL', 'readAsArrayBuffer']) { const f = FileReader.prototype[k]; FileReader.prototype[k] = function (x, ...r) { if (lag(x)) setTimeout(() => f.call(this, x, ...r), LAG); else f.call(this, x, ...r); }; }
  if (window.createImageBitmap) { const f = window.createImageBitmap; window.createImageBitmap = (x, ...r) => (lag(x) ? wait(LAG).then(() => f(x, ...r)) : f(x, ...r)); }
  const mk = URL.createObjectURL; URL.createObjectURL = (x) => { const u = mk.call(URL, x); if (lag(x)) urls.add(u); return u; };
  const src = Object.getOwnPropertyDescriptor(HTMLImageElement.prototype, 'src'), dec = HTMLImageElement.prototype.decode, later = new WeakMap();
  Object.defineProperty(HTMLImageElement.prototype, 'src', { ...src, set(v) { if (urls.has(String(v))) later.set(this, wait(LAG).then(() => src.set.call(this, v))); else src.set.call(this, v); } });
  HTMLImageElement.prototype.decode = function () { const w = later.get(this); return w ? w.then(() => dec.call(this)) : dec.call(this); };
  window.__race = { wait, vis, settle, duel, slow };
}

// strony próbne: pierwszy wybór liczy się dłużej; guard — wynik starszego żądania odrzucany
const later = (guard, slow, show) => `const my = ++no; setTimeout(() => { if (${guard} && my !== no) return; o.textContent = 'result: ' + ${show}; }, ${slow} ? 900 : 100);`;
const sample = {
  list: (g) => `<select id="s"><option>slow</option><option>fast</option></select><p id="o">slow</p><script>let no = 0; s.onchange = () => { const v = s.options[s.selectedIndex].text; ${later(g, "v === 'slow'", 'v')} };</script>`,
  file: (g) => `<input type="file" id="f" accept=".txt"><p id="o">none</p><script>let no = 0; f.onchange = async () => { const x = f.files[0], my = ++no, t = await x.text(); if (${g} && my !== no) return; o.textContent = x.name + ' ' + t.length; };</script>`,
  api: (g) => `<p id="o">none</p><script>let no = 0; window.SampleApi = { make: ({ n }) => new Promise((ok) => { ${later(g, 'n === 1', 'n')} setTimeout(ok, n === 1 ? 950 : 150); }) };</script>`,
};
const RULE = { list: 'race/stale', file: 'race/file', api: 'race/api' };
export async function raceSelfTest(browser) {
  const fails = [];
  for (const [kind, page] of Object.entries(sample)) for (const guard of [false, true]) {
    const f = await probeRace({ browser, base: 'data:text/html,', url: encodeURIComponent(`<!doctype html><div class="panel">${page(guard)}</div>`), calls: kind === 'api' ? new Map([['SampleApi.make', ['{ n: 1 }', '{ n: 2 }']]]) : new Map(), timeout: 30000 });
    if (guard ? f.length : !f.some((x) => x.rule === RULE[kind])) fails.push(`${RULE[kind]}: ${guard ? 'flagged its good sample' : 'missed its bad sample'}${f[0] ? ` (${f[0].msg.slice(0, 120)})` : ''}`);
  }
  return fails;
}

export async function probeRace({ browser, base, url, root = null, calls = root ? examples(root) : new Map(), timeout = 60000, log = () => {} }) {
  const out = [], add = (rule, msg, level = 'error') => out.push({ rule, level, page: url, mode: 'race', msg: String(msg).slice(0, 400) });
  const ctx = await openContext(browser, { viewport: { width: 1280, height: 800 } });
  await ctx.addInitScript(hookDraws); await ctx.addInitScript(raceKit, { PATIENCE });
  const page = await ctx.newPage(); let note = '';
  page.on('dialog', (d) => d.accept().catch(() => {}));
  try {
    await page.goto(base + url, { waitUntil: 'domcontentloaded', timeout });
    await page.waitForFunction(() => !document.querySelector('.labLoad'), null, { timeout }).catch(() => {});
    await page.waitForTimeout(1500);
    const what = (x) => x.by.map((k) => ({ draw: 'picture', canvas: 'picture', text: 'text', title: 'page title' })[k]).filter((k, i, a) => a.indexOf(k) === i).join(' and '), WHY = 'an older result replaced the newer one (keep a request number and drop late results)', notes = [];
    const r = FILE_PAGES.includes(url) ? { none: true } : await page.evaluate(async ({ MAX_SELECTS, GAPS, BUDGET }) => {
      const t0 = performance.now(), { vis, settle, duel } = window.__race, keys = ['draw', 'text'];
      const lists = [...document.querySelectorAll('.bar select, [data-window] select, .panel select, select')]
        .filter((s, i, a) => a.indexOf(s) === i && vis(s) && !s.disabled && [...s.options].filter((o) => !o.disabled).length >= 2 && !/lang|quality|preset|theme/i.test(s.id + ' ' + s.name)).slice(0, MAX_SELECTS);
      if (!lists.length) return { none: true };
      const pick = (s, i) => { s.selectedIndex = i; s.dispatchEvent(new Event('input', { bubbles: true })); s.dispatchEvent(new Event('change', { bubbles: true })); };
      const stale = [], done = [], late = () => performance.now() - t0 > BUDGET;
      for (const s0 of lists) {
        if (late()) break;
        const s = s0.isConnected ? s0 : s0.id ? document.getElementById(s0.id) : null;   // laboratorium przebudowało panel: ta sama lista po id
        if (!s || !s.options || s.options.length < 2) continue;
        const first = s.selectedIndex, usable = [...s.options].map((o, i) => i).filter((i) => !s.options[i].disabled), other = usable.find((i) => i !== first && i > first) ?? usable.find((i) => i !== first);
        if (other == null) continue;
        for (const [A, B] of [[first, other], [other, first]]) {   // wolniejszy może być każdy z dwóch
          if (late()) break;
          const d = await duel({ a: () => pick(s, A), b: () => pick(s, B), gaps: GAPS, keys, late, still: () => s.selectedIndex === B }); if (!d) continue;
          done.push(s.id || s.name || s.options[0].text);
          if (d.stale) stale.push({ list: s.id || s.name || '?', a: s.options[A].text, b: s.options[B].text, ...d.stale });
        }
        if (s.isConnected && s.selectedIndex !== first) { pick(s, first); await settle(keys); }
      }
      return { stale, done: [...new Set(done)], lists: lists.map((s) => s.id || s.name || s.options[0].text) };
    }, { MAX_SELECTS, GAPS, BUDGET: Math.min(90000, Math.max(60000, timeout)) });
    if (!r.none) {
      notes.push(`compared: ${r.done.join(', ') || 'nothing (random or moving views)'} of ${r.lists.join(', ')}`);
      for (const x of r.stale) add('race/stale', `list "${x.list}": "${x.a}", then ${x.gap ? `${x.gap} ms later` : 'at once'} "${x.b}" — the list says "${x.b}", but the ${what(x)} is still that of "${x.a}": ${WHY}`);
    }
    // pliki: A (czyta się wolniej) i zaraz B w tym samym polu
    const json = JSON_FILES[url] ? [JSON.stringify(JSON_FILES[url]('race-a', 2)), JSON.stringify(JSON_FILES[url]('race-b', 5))] : null;
    const f = await page.evaluate(async ({ json, MAX_FILES, BUDGET }) => {
      const t0 = performance.now(), late = () => performance.now() - t0 > BUDGET, { duel, slow } = window.__race, out = { stale: [], done: [], none: [] };
      const image = (name, w, h, color) => new Promise((ok) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.fillStyle = color; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.fillRect(0, 0, w / 3, h / 2); c.toBlob((b) => ok(new File([b], name, { type: 'image/png' }))); });
      const pair = async (accept) => (/image/.test(accept) ? [await image('race-a.png', 64, 96, '#a03020'), await image('race-b.png', 160, 80, '#2050a0')]
        : /\.txt|text\//.test(accept) ? ['kot śpi na płocie\n', 'pies je zupę i patrzy na burzę\n'].map((t, i) => new File([t.repeat(120 + 80 * i)], `race-${'ab'[i]}.txt`, { type: 'text/plain' }))
          : /json/.test(accept) && json ? json.map((t, i) => new File([t], `race-${'ab'[i]}.json`, { type: 'application/json' })) : null);
      const put = (inp, file) => { const d = new DataTransfer(); d.items.add(file); inp.files = d.files; inp.dispatchEvent(new Event('change', { bubbles: true })); };
      for (const inp of [...document.querySelectorAll('input[type=file]')].filter((x) => !x.disabled).slice(0, MAX_FILES)) {
        if (late() || !inp.isConnected) break;
        const name = inp.id || inp.name || inp.accept || '?', files = await pair(inp.accept || ''); if (!files) { out.none.push(name); continue; }
        const [A, B] = files, d = await duel({ a: () => put(inp, A), slowA: () => { slow.add(A.name); put(inp, A); }, b: () => put(inp, B), gaps: [0], keys: ['draw', 'text', 'title', 'canvas'], late }); slow.clear();
        if (!d) { out.none.push(name); continue; }
        out.done.push(name); if (d.stale) out.stale.push({ input: name, a: A.name, b: B.name, ...d.stale });
      }
      return out;
    }, { json, MAX_FILES, BUDGET: FILE_BUDGET });
    if (f.done.length || f.none.length) notes.push(`files: ${f.done.join(', ') || 'none compared'}${f.none.length ? ` (not compared: ${f.none.join(', ')})` : ''}`);
    for (const x of f.stale) add('race/file', `file field "${x.input}": "${x.a}" (slow to read), then at once "${x.b}" — the ${what(x)} is that of "${x.a}": ${WHY}`);
    // okna …Api: metoda oddająca obietnicę, dwa wywołania naraz
    const plan = [...calls].map(([path, l]) => ({ path, args: callPairs([...l]) })).filter((c) => c.args && !SKIP_METHODS.test(c.path.split('.').pop()) && !/^(save|remove|delete|clear|reset)/i.test(c.path.split('.').pop()));
    const c = await page.evaluate(async ({ plan, MAX_CALLS, GAPS, BUDGET }) => {
      const t0 = performance.now(), late = () => performance.now() - t0 > BUDGET, { duel, wait } = window.__race, out = { stale: [], done: [] };
      for (const { path, args } of plan) {
        if (late() || out.done.length >= MAX_CALLS) break;
        const parts = path.split('.'), self = parts.slice(0, -1).reduce((o, k) => o && o[k], window), fn = self && self[parts.at(-1)]; if (typeof fn !== 'function') continue;
        let sets; try { sets = args.map((s) => new Function('return [' + s + ']')()); } catch { continue; }   // przykład z nazwą zamiast wartości
        const call = (i) => { try { return fn.apply(self, structuredClone(sets[i])); } catch { return null; } };
        const calm = async (i) => { const p = call(i); if (!p || typeof p.then !== 'function') return false; return Promise.race([p.then(() => true, () => false), wait(12000).then(() => false)]); };   // bez obietnicy albo z błędem — nie do porównania
        const quick = (i) => { const p = call(i); if (p && p.then) p.then(() => {}, () => {}); };
        let hit = null, seen = false;
        for (const [A, B] of [[0, 1], [1, 0]]) {
          let fast = false, n = 0; const step = (i) => () => (fast ? quick(i) : calm(i));   // trzy pierwsze wywołania — spokojne (B, A, B)
          const d = await duel({ a: step(A), b: () => { const r = step(B)(); if (++n === 2) fast = true; return r; }, slowA: () => quick(A), gaps: GAPS, keys: ['draw', 'text', 'title'], late });
          if (!d) { if (!seen) break; continue; }
          seen = true; if (d.stale) { hit = { path, a: args[A], b: args[B], ...d.stale }; break; }
        }
        if (seen) out.done.push(path); if (hit) out.stale.push(hit);
      }
      return out;
    }, { plan, MAX_CALLS, GAPS: [0, 0.5], BUDGET: API_BUDGET });
    if (c.done.length) notes.push(`API: ${c.done.join(', ')}`);
    for (const x of c.stale) add('race/api', `${x.path}(${x.a}), then ${x.gap ? `${x.gap} ms later` : 'at once'} ${x.path}(${x.b}) — the ${what(x)} is still that of the first call: ${WHY}`);
    note = notes.length ? ` — ${notes.join('; ')}` : ' — no lists, files or API calls to compare';
    if (!out.length && !(r.done && r.done.length) && !f.done.length && !c.done.length) out.skip = 'nothing to compare (no lists, files or API calls, or only random and moving views)';   // nic nie porównano — nie „ok”
  } catch (e) {
    if (/Execution context was destroyed|navigation/i.test(e.message)) { note = ' — a list opens another page: nothing to compare'; if (!out.length) out.skip = 'a list opens another page: the comparison was cut short'; }
    else add('race/no-switch', `the race check did not run: ${String(e.message).split('\n')[0]}`, 'incomplete');
  } finally { await ctx.close(); }
  log(`${out.some((f) => f.level === 'error') ? 'FAIL' : out.skip ? 'skip' : 'ok  '} race   ${url}${note}`);
  return out;
}
