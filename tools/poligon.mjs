#!/usr/bin/env node
// Kopiowanie z poligonu (Tornado.io) do GameLaboratory: co jest nowe, co zmieniło się tylko tam, co po obu stronach.
// Poligon zostaje bez zmian (kopiujemy, nie przenosimy). Plan i decyzje: docs/guides/poligon.md, opis: docs/tools/poligon.md.
//   node tools/poligon.mjs ../tornado.io                 # raport (nowe, tylko poligon, obie strony, przerobione)
//   node tools/poligon.mjs ../tornado.io --all           # także takie same i nowsze u nas
//   node tools/poligon.mjs ../tornado.io --json          # raport jako JSON
//   node tools/poligon.mjs ../tornado.io --copy <plik poligonu>…   # kopia (nowy albo zmieniony tylko tam) + zapis bazy
//   node tools/poligon.mjs ../tornado.io --merge <plik poligonu>…  # łączenie trzystronne do pliku GL (znaczniki konfliktów)
//   node tools/poligon.mjs ../tornado.io --mark <plik poligonu>…   # po łączeniu i sprawdzeniu: zapis bazy = obecny poligon
//   node tools/poligon.mjs ../tornado.io --record        # zapis w copies.json baz znalezionych w historii
// Części: tools/poligon/ — git.js (odczyt obu repozytoriów), paths.js (mapa ścieżek, copies.json), base.js (baza
// łączenia), compare.js (rodzaje, git merge-file), report.js (raport), actions.js (kopia, łączenie, zapis bazy).
import { existsSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { tree, history, head } from './poligon/git.js';
import { loadManifest, mapPath } from './poligon/paths.js';
import { compareAll } from './poligon/compare.js';
import { text, json } from './poligon/report.js';
import { copy, mergeInto, mark, record, save } from './poligon/actions.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const flags = new Set(args.filter((a) => a.startsWith('--')));
const repoArg = args.find((a) => !a.startsWith('--'));
const ACT = ['--copy', '--merge', '--mark'];
const act = ACT.find((a) => flags.has(a));
const targets = act ? args.slice(args.indexOf(act) + 1).filter((a) => !a.startsWith('--')) : [];

if (!repoArg) { console.error('Podaj folder poligonu: node tools/poligon.mjs ../tornado.io'); process.exit(2); }
const tnRepo = resolve(repoArg);
if (!existsSync(join(tnRepo, '.git'))) { console.error(`${tnRepo}: to nie repozytorium git`); process.exit(2); }
if (ACT.filter((a) => flags.has(a)).length > 1) { console.error('Jedna czynność naraz: --copy, --merge albo --mark'); process.exit(2); }
if (act && !targets.length) { console.error(`${act}: podaj pliki poligonu`); process.exit(2); }

const labTree = tree(ROOT);
const ctx = {
  m: loadManifest(),
  tn: { repo: tnRepo, tree: tree(tnRepo), hist: history(tnRepo) },
  lab: { repo: ROOT, hist: history(ROOT), exists: (p) => labTree.has(p) || existsSync(join(ROOT, p)) },
};

if (act) {
  let failed = 0;
  for (const p of targets) {   // błąd jednego pliku nie zatrzymuje reszty; bazy zrobionych zapisują się i tak
    try {
      if (!ctx.tn.tree.has(p)) throw new Error(`${p}: nie ma go na poligonie`);
      if (act === '--copy') { const r = copy(ctx, p); console.log(`skopiowano ${p} → ${r.gl}`); }
      if (act === '--merge') { const r = mergeInto(ctx, p); console.log(`${p} → ${r.gl}: ${r.conflicts ? `konflikty: ${r.conflicts} (znaczniki <<<<<<< w pliku), potem --mark` : 'połączone bez konfliktów; po sprawdzeniu --mark'}`); }
      if (act === '--mark') { const { gl } = mapPath(ctx.m, p, ctx.lab.exists); mark(ctx, { p, gl }); console.log(`baza ${gl} = poligon ${head(tnRepo)}`); }
    } catch (e) { failed++; console.error(`✗ ${e.message}`); }
  }
  if (act !== '--merge') save(ctx);
  if (failed) process.exit(1);
} else {
  const rows = compareAll(ctx);
  if (flags.has('--record')) { const n = record(ctx, rows); save(ctx); console.log(`zapisane bazy: ${n}`); }
  else console.log(flags.has('--json') ? json(rows) : text(rows, { all: flags.has('--all'), tn: head(tnRepo), lab: head(ROOT) }));
}
