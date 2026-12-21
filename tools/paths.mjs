#!/usr/bin/env node
// Sprawdzenie ścieżek: pliki, które ładują strony, i ścieżki, które wymieniają dokumentacja i komentarze.
//   node tools/paths.mjs            # raport
//   node tools/paths.mjs --strict   # kod 1, gdy strona ładuje plik, którego nie ma
// 1. Ładowania — <script src>, <link href>, import … from, import(), url(), @import w każdej stronie, skrypcie
//    i arkuszu: błąd, gdy pliku nie ma (strona się psuje) — względem tego pliku, jak przeglądarka (nie od korzenia).
// 2. Wzmianki — ścieżka w `odwrotnych apostrofach` albo w linku markdown w docs/*.md, CLAUDE.md, plikach README
//    i komentarzach kodu, zaczynająca się od folderu repozytorium (js/, labs/, tools/, docs/, ui/, vendor/, assets/,
//    fonts/): ostrzeżenie, gdy jej nie ma (tekst wskazuje donikąd). Historia (CHANGELOG.md, docs/history/) jest pomijana:
//    opisuje przeszłość celowo; plan kopiowania z poligonu (docs/guides/poligon.md) i opisy laboratoriów poligonu
//    (docs/poligon/) — pliki poligonu i przyszłe.
//    Wyniki narzędzi (tools/out/) nie są sprawdzane.
import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs';
import { join, dirname, relative, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const FOLDERS = ['js/', 'labs/', 'tools/', 'docs/', 'ui/', 'vendor/', 'assets/', 'fonts/'];
const SKIP_DIRS = new Set(['.git', 'node_modules', 'vendor', '__pycache__', 'out']);
// teksty historyczne (zapis stanu z chwili napisania): dzienniki zmian, historia, przeglądy kodu innych AI w
// AI_COLLABORATION.md, opublikowane wpisy bloga; plan kopiowania z poligonu nazywa pliki poligonu i ścieżki, które
// powstaną dopiero po skopiowaniu
const SKIP_TEXT = [join('docs', 'history'), join('docs', 'AUDIT.md'), join('docs', 'guides', 'poligon.md'), join('docs', 'poligon'), 'AI_COLLABORATION.md', 'blog'];
const isHistory = (r) => r === 'CHANGELOG.md' || r.endsWith(`${sep}CHANGELOG.md`) || SKIP_TEXT.some((s) => r.startsWith(s) || r === s);
// identyfikatory reguł kontroli jakości (np. `js/proto-in`) wyglądają jak ścieżki — to nie są wzmianki o plikach
const RULE_IDS = new Set(['tools/quality/static.mjs', 'tools/quality.mjs'].flatMap((f) => {
  try { return [...readFileSync(join(ROOT, f), 'utf8').matchAll(/\b(?:id|rule):\s*'([a-z0-9-]+\/[a-z0-9-]+)'/g)].map((m) => m[1]); } catch { return []; }
}));
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const LOAD = /(?:<script[^>]*\bsrc=|<link[^>]*\bhref=|\bimport\s+(?:[^'";]*?\bfrom\s+)?|\bimport\(\s*|@import\s+(?:url\()?|url\(\s*)["']?([^"')\s>]+\.(?:js|mjs|css|json|png|jpg|jpeg|svg|woff2|html))/g;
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
  const txt = readFileSync(f, 'utf8');
  for (const m of txt.matchAll(LOAD)) {
    const u = m[1].split('?')[0];
    if (/^(http|\/\/|data:|blob:|#|\$)/.test(u) || u.includes('${')) continue;
    if (!exists(dirname(f), u, false)) errors.add(`${rel(f)}: loads ${u}`);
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
