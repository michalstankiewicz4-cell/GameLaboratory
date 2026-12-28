#!/usr/bin/env node
// Sprawdzenie ścieżek: pliki, które ładują strony, i ścieżki, które wymieniają dokumentacja i komentarze.
//   node tools/paths.mjs            # raport
//   node tools/paths.mjs --strict   # kod 1, gdy strona ładuje plik, którego nie ma
// 1. Ładowania — w stronach skrypty, arkusze, obrazy, filmy i dźwięki (src, srcset, href, poster, data; adres względem
//    <base>, gdy strona go ma), w skryptach import … from i import(), w arkuszach url() i @import: błąd, gdy pliku nie ma
//    (strona się psuje) — każdy format, względem tego pliku, jak przeglądarka (nie od korzenia). Komentarze i zwykłe
//    napisy to nie ładowania.
// 2. Wzmianki — ścieżka w `odwrotnych apostrofach` albo w linku markdown w docs/*.md, CLAUDE.md, plikach README
//    i komentarzach kodu, zaczynająca się od folderu repozytorium (js/, labs/, tools/, docs/, ui/, vendor/, assets/,
//    fonts/): ostrzeżenie, gdy jej nie ma (tekst wskazuje donikąd). Historia (CHANGELOG.md, docs/history/) jest pomijana:
//    opisuje przeszłość celowo; plan kopiowania z poligonu (docs/guides/poligon.md) i opisy laboratoriów poligonu
//    (docs/poligon/) — pliki poligonu i przyszłe.
//    Wyniki narzędzi (tools/out/) nie są sprawdzane.
import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs';
import { join, dirname, relative, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { tags } from './shared/html.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const FOLDERS = ['js/', 'labs/', 'tools/', 'docs/', 'ui/', 'vendor/', 'assets/', 'fonts/'];
const SKIP_DIRS = new Set(['.git', 'node_modules', 'vendor', '__pycache__', 'out']);
// teksty historyczne (zapis stanu z chwili napisania): dzienniki zmian, historia, przeglądy kodu innych AI w
// AI_COLLABORATION.md, opublikowane wpisy bloga; plan kopiowania z poligonu nazywa pliki poligonu i ścieżki, które
// powstaną dopiero po skopiowaniu
const SKIP_TEXT = [join('docs', 'history'), join('docs', 'AUDIT.md'), join('docs', 'guides', 'poligon.md'), join('docs', 'poligon'), 'AI_COLLABORATION.md', 'blog'];
const isHistory = (r) => r === 'CHANGELOG.md' || r.endsWith(`${sep}CHANGELOG.md`) || SKIP_TEXT.some((s) => r === s || r.startsWith(s + sep));   // folder z zawartością albo jeden plik, nie początek nazwy
// identyfikatory reguł kontroli jakości (np. `js/proto-in`) wyglądają jak ścieżki — to nie są wzmianki o plikach
const RULE_IDS = new Set(['tools/quality/static.mjs', 'tools/quality.mjs'].flatMap((f) => {
  try { return [...readFileSync(join(ROOT, f), 'utf8').matchAll(/\b(?:id|rule):\s*'([a-z0-9-]+\/[a-z0-9-]+)'/g)].map((m) => m[1]); } catch { return []; }
}));
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
// ładowania w kodzie JS: import … from '…', import '…', export … from '…', import('…') — poza komentarzami i napisami
function jsLoads(src) {
  const c = jsCode(src), out = [];
  for (const m of c.text.matchAll(/\bimport\s*\(\s*\u0001(\d+)\u0001\s*[,)]|\b(?:import|export)\b(?:[^;\u0001'"`]*?\bfrom)?\s*\u0001(\d+)\u0001/g)) out.push(c.strings[+(m[1] ?? m[2])]);
  return out.filter((u) => /^\.{0,2}\//.test(u));   // względne i od korzenia (nazwy modułów, np. node:fs — nie)
}
// kod bez komentarzy, z napisami zamienionymi na znacznik i numer (szablony i wyrażenia regularne — wycięte)
function jsCode(src) {
  const strings = []; let text = '', i = 0;
  const regexAfter = () => { const p = /([\w$)\]}\u0001]+)\s*$/.exec(text); return !p || /(?:^|[^\w$])(?:return|typeof|case|in|of|do|else|void|delete|throw|new|await|yield)$/.test(p[1]); };
  while (i < src.length) {
    const ch = src[i], two = src.slice(i, i + 2);
    if (two === '//') { const e = src.indexOf('\n', i); i = e < 0 ? src.length : e; continue; }
    if (two === '/*') { const e = src.indexOf('*/', i + 2); i = e < 0 ? src.length : e + 2; text += ' '; continue; }
    if (ch === '"' || ch === "'") {
      let j = i + 1, s = ''; while (j < src.length && src[j] !== ch && src[j] !== '\n') { if (src[j] === '\\') { j++; } s += src[j] ?? ''; j++; }
      text += `\u0001${strings.length}\u0001`; strings.push(s); i = j + 1; continue;
    }
    if (ch === '`') {   // szablon: treść pominięta, wyrażenia ${…} z zagnieżdżeniem przejrzane jak kod
      let j = i + 1, inner = ''; while (j < src.length && src[j] !== '`') {
        if (src[j] === '\\') { j += 2; continue; }
        if (src[j] === '$' && src[j + 1] === '{') { let d = 1, k = j + 2; while (k < src.length && d) { if (src[k] === '{') d++; else if (src[k] === '}') d--; else if (src[k] === '`') { k++; while (k < src.length && src[k] !== '`') k += src[k] === '\\' ? 2 : 1; } k++; } inner += ` ${src.slice(j + 2, k - 1)} `; j = k; continue; }
        j++;
      }
      const c = jsCode(inner), n = strings.length; text += ' (' + c.text.replace(/\u0001(\d+)\u0001/g, (_, k) => `\u0001${+k + n}\u0001`) + ') '; strings.push(...c.strings); i = j + 1; continue;
    }
    if (ch === '/' && regexAfter()) { let j = i + 1, cls = false; while (j < src.length && src[j] !== '\n' && (cls || src[j] !== '/')) { if (src[j] === '\\') j++; else if (src[j] === '[') cls = true; else if (src[j] === ']') cls = false; j++; } text += ' (0) '; i = j + 1; continue; }
    text += ch; i++;
  }
  return { text, strings };
}
const cssLoads = (src) => [...src.replace(/\/\*[\s\S]*?\*\//g, ' ').matchAll(/url\(\s*(?:"([^"]*)"|'([^']*)'|([^)\s]*))\s*\)|@import\s+(?:"([^"]*)"|'([^']*)')/g)].map((m) => m[1] ?? m[2] ?? m[3] ?? m[4] ?? m[5]);
// adresy, które strona ładuje sama (bez linków do klikania): znacznik → atrybuty
const HTML_SRC = { script: ['src'], link: ['href'], img: ['src', 'srcset'], source: ['src', 'srcset'], video: ['src', 'poster'], audio: ['src'], track: ['src'], iframe: ['src'], embed: ['src'], object: ['data'], input: ['src'], image: ['href', 'xlink:href'], use: ['href', 'xlink:href'] };
const NOT_LOADED = /^(canonical|alternate|author|help|license|next|prev|search|me|bookmark)$/i;   // link rel=… — adres, nie plik do wczytania
function htmlLoads(src) {
  const T = tags(src), base = (T.find((t) => t.name === 'base' && t.attrs.href) || { attrs: {} }).attrs.href || '', out = [];
  for (const t of T) {
    if (t.name === 'link' && (t.attrs.rel || '').split(/\s+/).every((r) => NOT_LOADED.test(r))) continue;
    for (const a of HTML_SRC[t.name] || []) if (t.attrs[a]) out.push(...(a === 'srcset' ? t.attrs[a].split(/,\s+/).map((x) => x.trim().split(/\s+/)[0]) : [t.attrs[a]]));
    if (t.attrs.style) out.push(...cssLoads(t.attrs.style));
    if (t.name === 'style') out.push(...cssLoads(t.text));
    if (t.name === 'script' && !t.attrs.src && !/json/i.test(t.attrs.type || '')) out.push(...jsLoads(t.text));
  }
  return { base, urls: out };
}
const MENTION = new RegExp('(?:`|\\]\\()((?:\\.\\./)*(?:' + FOLDERS.map(esc).join('|') + ')[^`)\\s*?#]*)', 'g');

function* files(exts, dir = ROOT) {
  for (const n of readdirSync(dir)) {
    const p = join(dir, n), st = statSync(p);
    if (st.isDirectory()) { if (!SKIP_DIRS.has(n)) yield* files(exts, p); } else if (exts.some((e) => n.endsWith(e))) yield p;
  }
}
const rel = (p) => relative(ROOT, p);
// ładowanie: tylko względem pliku (tak szuka przeglądarka; „/…” — od katalogu repozytorium); wzmianka w tekście —
// także od katalogu repozytorium (dokumentacja pisze ścieżki od korzenia)
function exists(base, u, fromRoot = true) {
  if (u.startsWith('/')) return existsSync(normalize(join(ROOT, u)));
  for (const b of fromRoot ? [base, ROOT] : [base]) {
    const c = normalize(join(b, u));
    if (existsSync(c) || existsSync(c.replace(/\/+$/, ''))) return true;
  }
  return false;
}

const errors = new Set(), warnings = new Set();
for (const f of files(['.html', '.js', '.mjs', '.css'])) {
  if (f.includes(`${sep}vendor${sep}`)) continue;
  const txt = readFileSync(f, 'utf8'), html = f.endsWith('.html') ? htmlLoads(txt) : null;
  let from = dirname(f); if (html && html.base && !/^(\w+:|\/\/)/.test(html.base)) from = html.base.startsWith('/') ? join(ROOT, html.base) : join(from, html.base.endsWith('/') ? html.base : html.base.replace(/[^/]*$/, ''));
  if (html && /^(\w+:|\/\/)/.test(html.base)) continue;   // <base> na innym serwerze
  for (const m of html ? html.urls : f.endsWith('.css') ? cssLoads(txt) : jsLoads(txt)) {
    if (/^(\w+:|\/\/|#|\$)/.test(m) || m.includes('${')) continue;   // inny serwer, data:, blob:, kotwica, szablon
    let u = m.trim().replace(/[?#].*$/, ''); try { u = decodeURIComponent(u); } catch { /* zostaje, jak jest */ }
    if (u && !exists(from, u, false)) errors.add(`${rel(f)}: loads ${m}`);
  }
}
for (const f of files(['.md', '.js', '.mjs', '.html', '.css', '.py'])) {
  const r = rel(f);
  if (isHistory(r) || r.startsWith('vendor')) continue;
  const txt = readFileSync(f, 'utf8');
  for (const m of txt.matchAll(MENTION)) {
    const u = m[1].replace(/[.,:;]+$/, ''), next = txt[m.index + m[0].length];
    // wzorzec (`build-*.mjs`), szablon w kodzie (`${…}`) albo nazwa reguły — nie ścieżka do sprawdzenia
    if (/[<…*|]/.test(u) || u.includes('${') || next === '*' || next === '$' || RULE_IDS.has(u) || u.startsWith('tools/out/')) continue;
    if (!exists(dirname(f), u)) warnings.add(`${r}: mentions ${u}`);
  }
}
for (const e of [...errors].sort()) console.log('ERROR  ', e);
for (const w of [...warnings].sort()) console.log('missing', w);
console.log(`${errors.size} broken loads, ${warnings.size} dead mentions`);
if (process.argv.includes('--strict') && errors.size) process.exit(1);
