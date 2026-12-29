#!/usr/bin/env node
// Inwentaryzacja komentarzy: czy to, o czym mówią komentarze w kodzie, naprawdę istnieje.
// Uruchamiane co jakiś czas, razem z przeglądem sensu komentarzy — nie przy każdym wypchnięciu (właściciel,
// 2026-11-30). Opis i lista rzeczy do sprawdzenia ręcznie: docs/tools/comments.md.
//   node tools/comments.mjs            raport (do przejrzenia)
//   node tools/comments.mjs --origin   także notki o pochodzeniu z innych gier (zwykle prawdziwe)
// Czyta komentarze (// … i /* … */ w JS i CSS, <!-- … --> w HTML, # … i docstringi w Pythonie) z plików repozytorium
// poza vendor/, data/, assets/ i pokazami (osobne projekty) i sprawdza w nich:
//   1. ścieżki plików (js/…, ui/…, labs/…, tools/…, docs/…, editor/…) — czy plik albo folder istnieje (od głównego
//      folderu albo od folderu pliku);
//   2. pola obiektów (LabKit.render, Player.updateScoops) — czy nazwa pola występuje w kodzie;
//   3. wywołania (setSoc(…), world.syncObjects(…)) i nazwy w odwrotnych apostrofach — czy występują w kodzie;
//   4. wzmianki o rzeczach usuniętych (REMOVED niżej — dopisać, gdy coś usuwamy).
// „W kodzie” to nazwy z plików bez komentarzy. Ścieżka albo nazwa z innej gry przy słowach o pochodzeniu („z gry
// Złomowisko”, „z Hive Hunger”, „from aTrain”…) idzie osobno — jako pochodzenie, nie błąd.
// Skrypt nie rozumie sensu zdań: to, czy komentarz opisuje kod tak, jak działa, trzeba przeczytać (docs/tools/comments.md).
// (Litery i granice słów jak w Unicode — także polskie znaki w nazwach.)
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join, dirname, relative, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SKIP_DIRS = new Set(['vendor', '.git', 'node_modules', 'data', 'assets', 'pokazy', 'kraina-wulkanu']);
const EXT = ['.js', '.mjs', '.css', '.html', '.py'];
const W = '[\\p{L}\\p{N}\\p{M}_]', NB = `(?<!${W})`, NA = `(?!${W})`;   // litera słowa i granice słowa (Unicode)
const rx = (s, f = 'gu') => new RegExp(s.replaceAll('\\b<', NB).replaceAll('\\b>', NA).replaceAll('\\w', W.slice(1, -1)), f);
// rzeczy usunięte: ich nazwa w komentarzu to zwykle opis sprzed zmiany (dopisywać przy usuwaniu)
const REMOVED = rx('autoHideWindows|labIdle|Middle \\| Full|Środek \\| Całość|vfFull|gamelab\\.viewfit|' +
  'editor/js/play/|editor/js/world/world\\.js|gameui-play\\.js|labs/scene\\.html|labs/building\\.html');
// słowa o pochodzeniu z innej gry (ścieżka obok nich jest ścieżką w tamtym repozytorium)
const ORIGIN = rx('\\b<(?:z gry|ze? (?:Hive Hunger|Space|Battle|aTrain|Złomowisk[\\w]*|Tornado\\.io|artchecker|NeuroLabPA|Trash)|' +
  'from (?:the game |Hive Hunger|Space|Battle|aTrain|Tornado\\.io|the junkyard)|in the Space game|' +
  "the Space game's|w (?:jego|ich) repozytorium|w grze|gry\\)|z aTrain|z Hive|jak w (?:Battle|aTrain|tools/)|dawny|" +
  'in Hive Hunger|Hive Hunger\\b>|aTrain\\b>|Złomowisko|Battle\\b>|artchecker|Badania Space|okna Badania)', 'iu');
// ścieżki, które powstają dopiero przy uruchomieniu albo są przykładem
const ALLOW = /^tools\/out\/|^labs\/[ab]\.html$/;
const PATH = rx('(?<![\\w./-])((?:js|ui|labs|tools|docs|editor|vendor|assets|data)/[\\w./-]*[\\w/])');
const SKIP_OBJ = new Set(['THREE', 'Math', 'Object', 'Array', 'JSON', 'Number', 'String', 'Date', 'Promise', 'Symbol', 'Map', 'Set',
  'URL', 'Intl', 'Reflect', 'Error', 'Infinity']);

function* files(dir = ROOT, top = true) {
  for (const n of readdirSync(dir)) {
    const p = join(dir, n), st = statSync(p);
    if (st.isDirectory()) { if (!(top && SKIP_DIRS.has(n)) && n !== '.git') yield* files(p, false); } else if (EXT.some((e) => n.endsWith(e))) yield relative(ROOT, p);
  }
}
// [[wiersz, tekst komentarza]]
function comments(path, text) {
  const r = path.endsWith('.py') ? /#[^\n]*|"""[\s\S]*?"""/g
    : path.endsWith('.css') ? /\/\*[\s\S]*?\*\//g
      : /\/\*[\s\S]*?\*\/|(?<![:'"\\])\/\/[^\n]*(?:\n[ \t]*\/\/[^\n]*)*|<!--[\s\S]*?-->/g;   // // w kolejnych liniach — jeden komentarz
  return [...text.matchAll(r)].map((m) => [text.slice(0, m.index).split('\n').length, m[0]]);
}
const lines = (s, i) => s.slice(0, i).split('\n').length - 1;

const showOrigin = process.argv.includes('--origin');
const src = {}; for (const f of files()) src[f] = readFileSync(join(ROOT, f), 'utf8');
const com = {}; for (const [f, t] of Object.entries(src)) com[f] = comments(f, t);
const ident = new Map();
for (const [f, t] of Object.entries(src)) {
  let bare = t;
  for (const [, c] of com[f]) bare = bare.split(c).join(' ');
  for (const m of bare.matchAll(rx('[A-Za-z_$][\\w$]*'))) ident.set(m[0], (ident.get(m[0]) || 0) + 1);
}
const has = (n) => !!ident.get(n);

const found = {};
function note(kind, f, line, what, c, at) {
  const origin = ORIGIN.test(c.slice(Math.max(0, at - 140), at + 60));
  const k = origin && kind !== 'removed' ? 'origin' : kind;
  (found[k] || (found[k] = new Set())).add(`${f}:${line}  ${what}`);
}
for (const [f, cs] of Object.entries(com)) {
  if (f === join('tools', 'comments.mjs')) continue;   // jego własny opis wymienia przykłady
  for (const [line, c] of cs) {
    for (const m of c.matchAll(PATH)) {
      const p = m[1].replace(/[.,;:)]+$/, '');
      if (ALLOW.test(p)) continue;
      if (![ROOT, join(ROOT, dirname(f))].some((b) => existsSync(normalize(join(b, p))))) note('path', f, line + lines(c, m.index), p, c, m.index);
    }
    for (const m of c.matchAll(REMOVED)) note('removed', f, line + lines(c, m.index), m[0], c, m.index);
    for (const m of c.matchAll(rx('\\b<([A-Z][A-Za-z]+)\\.([a-z][A-Za-z0-9]+)\\b>'))) {
      const [, o, mem] = m;
      if (!SKIP_OBJ.has(o) && has(o) && !has(mem)) note('member', f, line + lines(c, m.index), `${o}.${mem}`, c, m.index);
    }
    if (f.endsWith('.py')) continue;
    for (const m of c.matchAll(rx('\\b<([A-Za-z_$][\\w$]{3,})\\('))) {
      if (!has(m[1]) && m[1] !== 'function') note('call', f, line + lines(c, m.index), m[1] + '(…)', c, m.index);
    }
    for (const m of c.matchAll(rx('`([A-Za-z_$][\\w$]*(?:\\.[A-Za-z_$][\\w$]*)*)(?:\\(\\))?`'))) {
      if (m[1].split('.').some((p) => !has(p))) note('name', f, line + lines(c, m.index), m[1], c, m.index);
    }
  }
}

const TITLES = {
  path: 'Ścieżki, których nie ma',
  member: 'Pola obiektów, których nie ma w kodzie',
  call: 'Wywołania funkcji, których nie ma w kodzie',
  name: 'Nazwy w `…`, których nie ma w kodzie',
  removed: 'Wzmianki o rzeczach usuniętych',
  origin: 'Pochodzenie z innych gier (ścieżki i nazwy w tamtych repozytoriach — zwykle prawdziwe)',
};
let total = 0;
for (const [k, title] of Object.entries(TITLES)) {
  const items = [...(found[k] || [])].sort();
  if (k === 'origin') {
    console.log(`\n${title}: ${items.length}` + (showOrigin ? '' : ' (lista: --origin)'));
    if (!showOrigin) continue;
  } else {
    total += items.length;
    console.log(`\n${title}: ${items.length}`);
  }
  for (const x of items) console.log('  ' + x);
}
console.log(`\n${Object.keys(src).length} plików; do przejrzenia: ${total}`);
