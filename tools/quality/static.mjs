// Reguły statyczne narzędzia kontroli jakości (tools/quality.mjs): szukają w kodzie wzorców błędów, które już raz
// znaleźliśmy (przegląd GPT z 2026-12-02 i jego analiza w docs/history/audits/reviews-1-449.md). Każda reguła ma stały identyfikator,
// poziom (error — przebieg czerwony, warning — tylko w raporcie) i próbki: złą (reguła musi ją zgłosić) i dobrą (nie
// może) — samosprawdzenie przy każdym uruchomieniu; reguła, która nie przechodzi własnych próbek, psuje przebieg (kod 2).
//   RULES — [{ id, level, what, applies(path), check(src, path, ctx) → [{ line, msg }], samples: { bad, good } }]
//   jsFiles(root), htmlPages(root) — pliki do sprawdzenia (bez vendor/, node_modules/, tools/out/)
// Składnia (js/syntax) jest osobno — liczy ją proces z vm (tools/quality/syntax-worker.mjs).
import { readdirSync, statSync, existsSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { scripts } from '../shared/html.mjs';

const SKIP = new Set(['vendor', 'node_modules', '.git', 'out', '__pycache__']);
function walk(root, dir, test, out = []) {
  for (const n of readdirSync(join(root, dir))) {
    if (SKIP.has(n)) continue;
    const p = dir ? `${dir}/${n}` : n, st = statSync(join(root, p));
    if (st.isDirectory()) walk(root, p, test, out); else if (test(p)) out.push(p);
  }
  return out;
}
export const jsFiles = (root) => ['js', 'editor/js', 'ui', 'tools'].filter((d) => existsSync(join(root, d))).flatMap((d) => walk(root, d, (p) => /\.(m?js)$/.test(p)));
export const htmlPages = (root) => ['index.html', 'play.html', 'editor/index.html'].filter((p) => existsSync(join(root, p)))
  .concat(walk(root, 'labs', (p) => p.endsWith('.html')), walk(root, 'tools', (p) => /^tools\/[^/]+\.html$/.test(p)));
export const isModule = (src) => /^\s*(import|export)\s/m.test(src);

const lineOf = (src, i) => src.slice(0, i).split('\n').length;
// tekst bez komentarzy i napisów w komentarzach (żeby słowo w komentarzu nie liczyło się jak kod); długość i wiersze bez zmian
function code(src) {
  // co pierwsze, to komentarz: „/*” w komentarzu do końca wiersza (np. sources/*.js) nie otwiera bloku i nie chowa kodu
  return src.replace(/(^|[^:\\'"`])\/\/[^\n]*|\/\*[\s\S]*?\*\//g, (m, a) => (a === undefined ? m.replace(/[^\n]/g, ' ') : a + ' '.repeat(m.length - a.length)));
}

export const RULES = [
  {
    id: 'input/gesture-cancel', level: 'error',
    what: 'a gesture (pointerdown with pointermove or pointer capture) must also end on pointercancel / lostpointercapture — onGestureEnd() from js/core/gesture.js, or pointercancel in a classic script',
    applies: (p) => /\.m?js$/.test(p) && p !== 'js/core/gesture.js',
    check(src) {
      const c = code(src), down = /addEventListener\(\s*['"]pointerdown['"]/.exec(c);
      if (!down || !/setPointerCapture|addEventListener\(\s*['"]pointermove['"]/.test(c)) return [];
      if (/\bonGestureEnd\(|['"]pointercancel['"]/.test(c)) return [];
      return [{ line: lineOf(c, down.index), msg: 'gesture without a cancel path: use onGestureEnd(el, fn) (js/core/gesture.js)' }];
    },
    samples: {
      bad: ["cv.addEventListener('pointerdown', (e) => { drag = e; }); cv.addEventListener('pointermove', move); cv.addEventListener('pointerup', () => { drag = null; });"],
      good: ["import { onGestureEnd } from '../../core/" + "gesture.js';\ncv.addEventListener('pointerdown', (e) => { drag = e; }); cv.addEventListener('pointermove', move); onGestureEnd(cv, () => { drag = null; });",
        "el.addEventListener('pointerdown', d); el.addEventListener('pointermove', m); el.addEventListener('pointerup', u); el.addEventListener('pointercancel', u);",
        "b.addEventListener('pointerdown', go); // no pointermove: a press, not a drag"],
    },
  },
  {
    id: 'input/focus-keys', level: 'error',
    what: 'held keys (keydown + keyup) must be released when the window loses focus — onFocusLoss() from js/core/gesture.js, or a blur listener in a classic script',
    applies: (p) => /\.m?js$/.test(p) && p !== 'js/core/gesture.js',
    check(src) {
      const c = code(src), kd = /addEventListener\(\s*['"]keydown['"]/.exec(c);
      if (!kd || !/addEventListener\(\s*['"]keyup['"]/.test(c)) return [];
      if (/\bonFocusLoss\(|addEventListener\(\s*['"]blur['"]/.test(c)) return [];
      return [{ line: lineOf(c, kd.index), msg: 'keys held on keydown/keyup are never released on focus loss: onFocusLoss(fn) (js/core/gesture.js)' }];
    },
    samples: {
      bad: ["addEventListener('keydown', (e) => keys.add(e.code)); addEventListener('keyup', (e) => keys.delete(e.code));"],
      good: ["addEventListener('keydown', (e) => keys.add(e.code)); addEventListener('keyup', (e) => keys.delete(e.code)); onFocusLoss(() => keys.clear());",
        "addEventListener('keydown', (e) => { if (e.code === 'KeyR') reset(); });"],
    },
  },
  {
    id: 'assets/save-result', level: 'error',
    what: 'the result of saveAsset() / removeAsset() decides the message and the state — a call whose result is dropped reports nothing when the browser refuses to save',
    applies: (p) => /\.m?js$/.test(p) && p !== 'js/scene/assets.js',
    check(src) {
      const c = code(src), out = [], rx = /\b(saveAsset|removeAsset)\(/g;
      let m;
      while ((m = rx.exec(c))) {
        // tekst wiersza przed wywołaniem (bez „obiekt.”): pozycja instrukcji — początek wiersza, ; { } ) else do — znaczy,
        // że wynik przepada; po = ( ! return => , && ? : wynik jest użyty; function — to definicja
        // „await” przed wywołaniem nie używa wyniku (saveAsset jest synchroniczna): pozycję ocenia się sprzed niego
        const before = c.slice(c.lastIndexOf('\n', m.index) + 1, m.index).replace(/[\w$]+\.$/, '').trimEnd().replace(/\bawait$/, '').trimEnd();
        if (before === '' || /[;{})]$/.test(before) || /\b(else|do)$/.test(before)) out.push({ line: lineOf(c, m.index), msg: `${m[1]}() result ignored: check it (false — the browser did not save) before saying "${m[1] === 'saveAsset' ? 'saved' : 'deleted'}"` });
      }
      return out;
    },
    samples: {
      bad: ["if (!getAsset(k, n)) saveAsset(k, n, d);", "await saveAsset(k, n, d); status('Saved');", "function f() { saveAsset('sea', n, v); status('Saved'); }", "$('del').onclick = () => { removeAsset('sea', n); fill(); };"],
      good: ["if (!saveAsset('sea', n, v)) throw new Error('not saved');", "const ok = await saveAsset(k, n, d);", "const ok = saveAsset('sea', n, v);", "save: (n) => saveAsset('voice', n, v),", "export function saveAsset(kind, name, data) {}", "if (!removeAsset('sea', n)) { status('not deleted'); return; }"],
    },
  },
  {
    // przegląd GPT 2026-12-04: walidacja przez `k in DEFAULTS` / `v in list` przepuszcza „constructor”, „toString”…
    // (klucze prototypu) — trzy laboratoria i dwa kity; Object.hasOwn sprawdza tylko własne klucze
    id: 'js/proto-in', level: 'error',
    what: 'checking a key from outside with `in` against a lookup table lets prototype keys through ("constructor", "toString") — use Object.hasOwn(table, key)',
    applies: (p) => /\.m?js$/.test(p),
    check(src) {
      const c = code(src).replace(/(['"`])(?:\\.|(?!\1)[^\\\n])*\1/g, (m) => (/^['"]/.test(m) && /^['"][\w$-]*['"]$/.test(m) ? m : m.replace(/[^\n]/g, ' '))), out = [];
      // „x in TABELA” (wielkie litery), „x in DEFAULTS / defaults / list” — poza pętlą for-in; dosłowny klucz w cudzysłowie
      // ('on' in o) to sprawdzenie własnego obiektu wywołującego — też przez Object.hasOwn, ale w osobnej regule nie
      for (const m of c.matchAll(/(?<![\w$.'"])([\w$]+(?:\.[\w$]+)*|\[[^\]]*\])\s+in\s+((?:[A-Z][A-Z0-9_]{2,}|DEFAULTS|defaults|list)(?:\[[^\]]*\])?)\b/g)) {
        const before = c.slice(Math.max(0, m.index - 30), m.index);
        if (/\bfor\s*\(\s*(const|let|var)\s*$/.test(before)) continue;
        out.push({ line: lineOf(c, m.index), msg: `\`${m[1]} in ${m[2]}\` — use Object.hasOwn(${m[2]}, ${m[1]})` });
      }
      // warunek wyboru „(v) => !!TABELA[v]” — „__proto__” daje Object.prototype (prawda)
      for (const m of c.matchAll(/=>\s*!!\s*([A-Z][A-Z0-9_]{2,})\[\s*([\w$]+)\s*\]/g)) out.push({ line: lineOf(c, m.index), msg: `\`!!${m[1]}[${m[2]}]\` — use ownKey(${m[1]}) from js/labs/shared/saved.js or Object.hasOwn` });
      return out;
    },
    samples: {
      bad: ['if (!(k in DEFAULTS)) bad.push(k);', 'const pick = (v, list, d) => (v in list ? v : d);', 'return key in TYPES ? TYPES[key] : null;', 'const C = { kind: (v) => !!ROCK_KINDS[v] };'],
      good: ['for (const k in DEFAULTS) out[k] = 1;', 'if (!Object.hasOwn(DEFAULTS, k)) bad.push(k);', "if ('gpu' in navigator) x();", '// k in DEFAULTS in a comment', 'const C = { kind: ownKey(ROCK_KINDS) };'],
    },
  },
  {
    // przegląd GPT 2026-12-04: pomiar kosztu (woda, wygląd, filtry, opcje grafiki) bez sprzątania po wyjątku i bez
    // zamrożenia okien — wspólny pomocnik runMeasure (js/labs/shared/measure.js) albo przynajmniej try/finally
    id: 'labs/measure-cleanup', level: 'error',
    what: 'a lab measurement restores settings and the button even after an error and does not run twice — runMeasure() from js/labs/shared/measure.js (or try/finally)',
    applies: (p) => /^js\/labs\/.*\.m?js$/.test(p) && p !== 'js/labs/shared/measure.js',
    check(src) {
      const c = code(src), out = [];
      for (const m of c.matchAll(/\$\(\s*['"]measure['"]\s*\)\.onclick\s*=|\basync\s+function\s+measure\w*\s*\(/g)) {
        // ciało: do pierwszego wiersza zaczynającego się od „};” albo „}” po starcie (styl laboratoriów)
        const rest = c.slice(m.index), line = rest.slice(0, rest.indexOf('\n') >>> 0), end = /;\s*$/.test(line) ? line.length : rest.search(/\n\}\)?[;.]?/), body = end < 0 ? rest : rest.slice(0, end);   // jednowierszowa obsługa kończy się średnikiem
        if (/\bawait\b/.test(body) && !/\brunMeasure\(|\bfinally\b/.test(body)) out.push({ line: lineOf(c, m.index), msg: 'measurement with await but no runMeasure()/finally — an error leaves the lab half-changed and the button off' });
      }
      return out;
    },
    samples: {
      bad: ["$('measure').onclick = async () => {\n  btn.disabled = true; await measure(); btn.disabled = false;\n};"],
      good: ["$('measure').onclick = () => runMeasure({ button: $('measure') }, async () => {\n  await measure();\n});", "async function measureNow() {\n  try { await x(); } finally { restore(); }\n}"],
    },
  },
  {
    id: 'js/cached-reject', level: 'error',
    what: 'a promise kept for the next calls (if (x) return x; x = …; x ||= import(…)) is forgotten when it fails — otherwise one failed load blocks the feature until the page is reloaded',
    applies: (p) => /\.m?js$/.test(p),
    check(src) {
      const c = code(src), out = [];
      // przypisanie obietnicy: import(), fetch(), new Promise, Promise.all, natychmiast wywołana funkcja async
      for (const m of c.matchAll(/([\w$]+(?:\[[^\]\n]+\])?)\s*(\|\|=|\?\?=|=)\s*(?:import\(|fetch\(|new Promise\(|Promise\.all\(|\(\s*async\b)/g)) {
        const x = m[1].replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), pre = c.slice(Math.max(0, m.index - 900), m.index);
        if (/\b(?:const|let|var)\s+$/.test(pre)) continue;   // świeża zmienna, nie pamięć
        const kept = m[2] !== '=' || new RegExp(`if\\s*\\(\\s*!?${x}\\s*\\)|${x}\\s*(?:\\|\\||\\?\\?)\\s*\\(?\\s*$`).test(pre); if (!kept) continue;
        // po błędzie zapomniana: x = null / undefined albo delete x, w catch, w drugiej funkcji then albo w finally
        if (new RegExp(`(?:\\bcatch\\b|\\bonerror\\b|\\bfinally\\b|\\.then\\([\\s\\S]{0,200}?\\},\\s*(?:async\\s*)?(?:\\([\\w$\\s,]*\\)|[\\w$]+)\\s*=>)[^;]{0,160}(?:;[^;]{0,160}){0,4}(?:\\b${x}\\s*=\\s*(?:null|undefined)|delete\\s+${x})`).test(c.slice(m.index).replace(/\s+/g, ' '))) continue;
        out.push({ line: lineOf(c, m.index), msg: `${m[1]}: a failed promise is kept for good — forget it on failure (.catch((e) => { ${m[1]} = null; throw e; }))` });
      }
      return out;
    },
    samples: {
      bad: ["let ready = null;\nexport function load() {\n  if (ready) return ready;\n  ready = (async () => { await one(); })();\n  return ready;\n}", "loaded[v] ||= import(VIEWS[v]);", "(tex || (tex = import(P))).then((t) => t.go());", "let mod = null; mod ||= import(P);\nconst clear = () => { mod = null; };"],
      good: ["let ready = null;\nexport function load() {\n  if (!ready) ready = (async () => { await one(); })().catch((e) => { ready = null; throw e; });\n  return ready;\n}",
        "loaded[v] ||= import(VIEWS[v]).catch((e) => { delete loaded[v]; throw e; });", "const mod = await import(P);", "if (busy) return; busy = (async () => { await work(); })(); try { await busy; } finally { busy = null; }"],
    },
  },
  {
    // audyt GPT #397, #405 (2026-12-14): 69 miejsc w 21 plikach — GLSL nie określa wyniku, gdy pierwszy próg nie jest mniejszy
    id: 'glsl/smoothstep-order', level: 'error',
    what: 'smoothstep(edge0, edge1, x) in a shader needs edge0 < edge1 — otherwise the result is undefined (it differs between cards); a falling mask is 1.0 - smoothstep(lo, hi, x)',
    applies: (p) => /^(js|editor\/js)\/.*\.m?js$/.test(p),
    check(src) {
      const c = code(src), out = [];
      for (const m of c.matchAll(/(?<![\w.])smoothstep\(\s*(-?(?:\d+\.\d*(?:e[-+]?\d+)?|\.\d+(?:e[-+]?\d+)?|\d+e[-+]?\d+)f?)\s*,\s*(-?(?:\d+\.\d*(?:e[-+]?\d+)?|\.\d+(?:e[-+]?\d+)?|\d+e[-+]?\d+)f?)\s*,/gi)) if (parseFloat(m[1]) >= parseFloat(m[2])) out.push({ line: lineOf(c, m.index), msg: `smoothstep(${m[1]}, ${m[2]}, …) — write 1.0 - smoothstep(${m[2]}, ${m[1]}, …)` });
      return out;
    },
    samples: {
      bad: ['const f = `float a = smoothstep(1.0, 0.25, d);`;', 'x = "c *= smoothstep(0.5, -0.1, r)";', '`smoothstep(0.5, 0.5, x)`', '`smoothstep(1e0, 0.0, a)`'],
      good: ['`smoothstep(1e-3, 2.5e-2, a)`', 'const f = `float a = 1.0 - smoothstep(0.25, 1.0, d);`;', '`smoothstep(-0.4, 0.1, depth)`', '// smoothstep(1.0, 0.0, x) in a comment', '`smoothstep(a, b, x)`'],
    },
  },
  {
    // audyt GPT #415, #436: osiem eksportów PNG bez obsługi nieudanego kodowania (toBlob daje null)
    id: 'js/png-save', level: 'error',
    what: 'canvas.toBlob() gives null when encoding fails — save pictures through pngBlob() / savePNG() from js/labs/shared/png.js, which report it',
    applies: (p) => /^(js|editor\/js|ui)\/.*\.m?js$/.test(p) && p !== 'js/labs/shared/png.js',
    check(src) { const c = code(src); return [...c.matchAll(/\.toBlob\s*\(/g)].map((m) => ({ line: lineOf(c, m.index), msg: 'toBlob() outside js/labs/shared/png.js — use pngBlob() or savePNG()' })); },
    samples: { bad: ['cv.toBlob((b) => { a.href = URL.createObjectURL(b); });'], good: ["await savePNG(cv, 'x.png', say);", 'const b = await pngBlob(cv);', '// cv.toBlob(f) in a comment'] },
  },
  {
    id: 'html/inline-style', level: 'error',
    what: 'no style= attributes and no <style> blocks in pages (CSP style-src \'self\'; styles via CSSOM or the page stylesheet)',
    applies: (p) => p.endsWith('.html'),
    check(src) {
      const c = src.replace(/<!--[\s\S]*?-->/g, (m) => m.replace(/[^\n]/g, ' ')), out = [];
      for (const m of c.matchAll(/<style[\s>]|<[a-z][^>]*\sstyle\s*=/gi)) out.push({ line: lineOf(c, m.index), msg: m[0].startsWith('<style') ? '<style> block' : 'style= attribute' });
      return out;
    },
    samples: { bad: ['<div style="color:red">x</div>', '<style>a{}</style>'], good: ['<link rel="stylesheet" href="ui/' + 'ui.css"><div class="x" data-style="a">x</div>'] },
  },
  {
    id: 'html/log-first', level: 'error',
    what: 'ui/shell/log.js is the first script of every page and runs at once — no defer, async or type="module" (the console log catches errors from the start)',
    applies: (p) => p.endsWith('.html') && p !== 'play.html',
    check(src) {
      // pierwszy skrypt z kodem (dane strukturalne ld+json się nie liczą)
      const first = scripts(src)[0]; if (!first) return [];
      const log = /(^|\/)ui\/shell\/log\.js([?#]|$)/.test(first.src || ''), line = lineOf(src, first.index);
      if (!log) return [{ line, msg: `first script is ${first.tag} — ui/shell/log.js must come first` }];
      return first.type === 'classic' && !first.defer && !first.async && !first.nomodule ? [] : [{ line, msg: `${first.tag} — ui/shell/log.js must run at once, before the other scripts (no defer, async, nomodule or type="module")` }];
    },
    samples: { bad: ['<script src="ui/data/' + 'versions.js"></script><script src="ui/shell/' + 'log.js"></script>', '<script defer src="ui/shell/' + 'log.js"></script><script src="ui/data/' + 'versions.js"></script>', '<script nomodule src="ui/shell/' + 'log.js"></script><script type="module" src="js/' + 'a.js"></script>'],
      good: ['<script src="../ui/shell/' + 'log.js"></script><script src="../ui/data/' + 'catalog.js"></script>', "<script type='application/ld+json'>{}</script><script src='ui/shell/" + "log.js'></script>"] },
  },
];

// zakres: każda strona laboratorium jest w katalogu, a każdy plik katalogu istnieje (kontrola w przeglądarce otwiera
// strony z katalogu — strona spoza niego byłaby niesprawdzona po cichu)
export function catalogFindings(root, catalog, details = null) {
  const out = [], listed = new Set([...catalog.labs, ...catalog.tools].map((l) => l.file.split('?')[0]));
  for (const f of listed) if (!existsSync(join(root, f))) out.push({ rule: 'catalog/coverage', level: 'error', file: 'ui/data/catalog.js', line: 0, msg: `catalog lists ${f}, which does not exist` });
  for (const f of walk(root, 'labs', (p) => p.endsWith('.html'))) if (!listed.has(f)) out.push({ rule: 'catalog/coverage', level: 'error', file: f, line: 0, msg: 'lab page missing from ui/data/catalog.js (it would not be opened by the browser check)' });
  if (details) {   // opisy i obrazki (catalog-details.js): te same strony i sceny co w katalogu
    for (const [L, D, k, kind] of [[[...catalog.labs, ...catalog.tools], details.pages, 'file', 'page'], [catalog.scenes || [], details.scenes, 'id', 'scene']]) {
      const keys = new Set(L.map((x) => x[k])), bad = (msg) => out.push({ rule: 'catalog/coverage', level: 'error', file: 'ui/data/catalog-details.js', line: 0, msg });
      for (const x of keys) if (!Object.hasOwn(D, x)) bad(`no description of the ${kind} ${x}`);
      for (const x of Object.keys(D)) if (!keys.has(x)) bad(`describes the ${kind} ${x}, which is not in ui/data/catalog.js`);
    }
  }
  return out;
}

// cały kod projektu w JavaScript (zasada właściciela; przegląd GPT 2026-12-04 znalazł dwa skrypty Pythona po przeniesieniu
// narzędzi do JS w 0.146.0): plik .py poza vendor/ — błąd
export function jsOnlyFindings(root) {
  return walk(root, '', (p) => p.endsWith('.py')).map((f) => ({ rule: 'repo/js-only', level: 'error', file: f, line: 0, msg: 'Python file — the project is JavaScript only (port it to Node, e.g. tools/*.mjs)' }));
}

export function runRules(root, files) {
  const out = [];
  for (const f of files) {
    if (f.startsWith('tools/quality/')) continue;   // reguły i ich próbki (wzorce błędów jako tekst) — sprawdza je samosprawdzenie
    const rules = RULES.filter((r) => r.applies(f)); if (!rules.length) continue;
    const src = readFileSync(join(root, f), 'utf8');
    for (const r of rules) for (const x of r.check(src, f)) out.push({ rule: r.id, level: r.level, file: f, line: x.line, msg: x.msg });
  }
  return out;
}

// (próbki z kodem stron i importami są sklejane z kawałków — tools/paths.mjs nie bierze ich za prawdziwe ścieżki)
// samosprawdzenie reguł na próbkach → lista niepowodzeń (pusta — reguły działają)
export function selfTest() {
  const fails = [];
  for (const r of RULES) {
    const path = r.applies('x.html') ? 'x.html' : 'x.js';
    for (const s of r.samples.bad) if (!r.check(s, path).length) fails.push(`${r.id}: missed its bad sample: ${s.slice(0, 80)}`);
    for (const s of r.samples.good) if (r.check(s, path).length) fails.push(`${r.id}: flagged its good sample: ${s.slice(0, 80)}`);
  }
  return fails;
}
export const rel = (root, p) => relative(root, p).split('\\').join('/');
