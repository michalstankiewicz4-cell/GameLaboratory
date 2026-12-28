// Czynności zmieniające pliki GameLaboratory: kopia, łączenie, zapis bazy w copies.json. Poligonu nie zmieniają.
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { catBuf, head } from './git.js';
import { compareFile, merge, KINDS } from './compare.js';
import { saveManifest } from './paths.js';

/** Zapisz bazę pliku: obecny stan poligonu jest od teraz wspólnym punktem (po kopii albo łączeniu). */
export function mark(ctx, row) {
  ctx.m.bases[row.gl] = { from: row.p, repo: 'poligon', commit: head(ctx.tn.repo), how: 'kopia' };
}

/** Skopiuj plik poligonu do GL (tylko rodzaje new i poligon — nic z GL nie ginie) i zapisz bazę. */
export function copy(ctx, p) {
  const row = compareFile(ctx, p);
  if (row.kind !== 'new' && row.kind !== 'poligon') throw new Error(`${p}: ${KINDS[row.kind]} — kopia nadpisałaby zmiany GameLaboratory${row.kind === 'both' ? '; użyj --merge' : ''}`);
  const dst = join(ctx.lab.repo, row.gl);
  mkdirSync(dirname(dst), { recursive: true });
  writeFileSync(dst, catBuf(ctx.tn.repo, ctx.tn.tree.get(p)));
  mark(ctx, row);
  return row;
}

/** Połącz trzystronnie plik zmieniony po obu stronach; wynik (ze znacznikami konfliktów, jeśli są) do pliku GL.
 *  Bazę zapisuje dopiero --mark, po rozwiązaniu konfliktów i sprawdzeniu. */
export function mergeInto(ctx, p) {
  const row = compareFile(ctx, p);
  if (row.kind !== 'both') throw new Error(`${p}: ${KINDS[row.kind]} — łączenie tylko dla plików zmienionych po obu stronach`);
  const r = merge(ctx, row.base, p, row.gl);
  if (r.conflicts < 0) throw new Error(`${p}: git merge-file — ${r.why}; plik bez zmian`);
  writeFileSync(join(ctx.lab.repo, row.gl), r.text);
  return { ...row, conflicts: r.conflicts };
}

/** Zapisz w copies.json bazy wszystkich plików, które ją mają, a nie mają zapisanej (zapis pochodzenia kopii). */
export function record(ctx, rows) {
  let n = 0;
  for (const r of rows) {
    if (!r.base || ctx.m.bases[r.gl]?.from === r.p) continue;
    ctx.m.bases[r.gl] = { from: r.p, repo: r.base.repo, commit: r.base.commit, how: r.base.how };
    n++;
  }
  return n;
}

export const save = (ctx) => saveManifest(ctx.m);
