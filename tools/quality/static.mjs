// Reguły statyczne narzędzia kontroli jakości (tools/quality.mjs): szukają w kodzie wzorców błędów, które już raz
// znaleźliśmy (przegląd GPT z 2026-12-02 i jego analiza w AI_COLLABORATION.md). Każda reguła ma stały identyfikator,
// poziom (error — przebieg czerwony, warning — tylko w raporcie) i próbki: złą (reguła musi ją zgłosić) i dobrą (nie
// może) — samosprawdzenie przy każdym uruchomieniu; reguła, która nie przechodzi własnych próbek, psuje przebieg (kod 2).
//   RULES — [{ id, level, what, applies(path), check(src, path, ctx) → [{ line, msg }], samples: { bad, good } }]
//   jsFiles(root), htmlPages(root) — pliki do sprawdzenia (bez vendor/, node_modules/, tools/out/)
// Składnia (js/syntax) jest osobno — liczy ją proces z vm (tools/quality/syntax-worker.mjs).
import { readdirSync, statSync, existsSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';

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
  return src.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' ')).replace(/(^|[^:\\'"`])\/\/[^\n]*/g, (m, a) => a + ' '.repeat(m.length - a.length));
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
    what: 'the result of saveAsset() decides the message and the state — a call whose result is dropped reports nothing when the browser refuses to save',
    applies: (p) => /\.m?js$/.test(p) && p !== 'js/scene/assets.js',
    check(src) {
      const c = code(src), out = [], rx = /\bsaveAsset\(/g;
      let m;
      while ((m = rx.exec(c))) {
        // tekst wiersza przed wywołaniem (bez „obiekt.”): pozycja instrukcji — początek wiersza, ; { } ) else do — znaczy,
        // że wynik przepada; po = ( ! return => , && ? : wynik jest użyty; function — to definicja
        const before = c.slice(c.lastIndexOf('\n', m.index) + 1, m.index).replace(/[\w$]+\.$/, '').trimEnd();
        if (before === '' || /[;{})]$/.test(before) || /\b(else|do)$/.test(before)) out.push({ line: lineOf(c, m.index), msg: 'saveAsset() result ignored: check it (false — the browser did not save) before saying "saved"' });
      }
      return out;
    },
    samples: {
      bad: ["if (!getAsset(k, n)) saveAsset(k, n, d);", "function f() { saveAsset('sea', n, v); status('Saved'); }"],
      good: ["if (!saveAsset('sea', n, v)) throw new Error('not saved');", "const ok = saveAsset('sea', n, v);", "save: (n) => saveAsset('voice', n, v),", "export function saveAsset(kind, name, data) {}"],
    },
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
    what: 'ui/shell/log.js is the first script of every page (the console log catches errors from the start)',
    applies: (p) => p.endsWith('.html') && p !== 'play.html',
    check(src) {
      // pierwszy skrypt z kodem (dane strukturalne ld+json się nie liczą)
      const first = /<script\b(?![^>]*type="application\/ld\+json")[^>]*>/i.exec(src.replace(/<!--[\s\S]*?-->/g, ''));
      if (!first) return [];
      return /src="[^"]*ui\/shell\/log\.js"/.test(first[0]) ? [] : [{ line: lineOf(src, src.indexOf(first[0])), msg: `first script is ${first[0]} — ui/shell/log.js must come first` }];
    },
    samples: { bad: ['<script src="ui/data/' + 'versions.js"></script><script src="ui/shell/' + 'log.js"></script>'], good: ['<script src="../ui/shell/' + 'log.js"></script><script src="../ui/data/' + 'catalog.js"></script>'] },
  },
];

// zakres: każda strona laboratorium jest w katalogu, a każdy plik katalogu istnieje (kontrola w przeglądarce otwiera
// strony z katalogu — strona spoza niego byłaby niesprawdzona po cichu)
export function catalogFindings(root, catalog) {
  const out = [], listed = new Set([...catalog.labs, ...catalog.tools].map((l) => l.file.split('?')[0]));
  for (const f of listed) if (!existsSync(join(root, f))) out.push({ rule: 'catalog/coverage', level: 'error', file: 'ui/data/catalog.js', line: 0, msg: `catalog lists ${f}, which does not exist` });
  for (const f of walk(root, 'labs', (p) => p.endsWith('.html'))) if (!listed.has(f)) out.push({ rule: 'catalog/coverage', level: 'error', file: f, line: 0, msg: 'lab page missing from ui/data/catalog.js (it would not be opened by the browser check)' });
  return out;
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
