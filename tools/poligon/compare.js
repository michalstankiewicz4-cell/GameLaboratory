// Porównanie poligonu z GameLaboratory: każdy plik poligonu dostaje rodzaj i, przy zmianach po obu stronach,
// próbę łączenia trzystronnego (git merge-file na bazie z base.js).
import { spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { cat, workBlob, workText } from './git.js';
import { mapPath, skipped } from './paths.js';
import { findBase, adaptedBase, distance } from './base.js';

// rodzaje (kolejność w raporcie)
export const KINDS = {
  new: 'nowe na poligonie (u nas brak)',
  poligon: 'zmienione tylko na poligonie (kopia bez łączenia)',
  both: 'zmienione po obu stronach (łączenie trzystronne)',
  adapted: 'przerobione u nas — poligon się zmienił (przenieść ręcznie)',
  unknown: 'różne, bez wspólnej bazy',
  gl: 'nowsze u nas (nic do zrobienia)',
  same: 'takie same',
  'adapted-same': 'przerobione u nas — poligon bez zmian',
};

/** Wynik git merge-file: { text, conflicts } — conflicts: liczba miejsc ze znacznikami; −1 — git się nie uruchomił albo
 *  przerwał (wtedy text null i why). */
export function mergeResult(r) {
  const ok = !r.error && !r.signal && Number.isInteger(r.status) && r.status >= 0 && r.status <= 127 && typeof r.stdout === 'string';
  return ok ? { text: r.stdout, conflicts: r.status } : { text: null, conflicts: -1, why: r.error ? r.error.message : r.signal ? `przerwany (${r.signal})` : String(r.stderr || '').trim().split('\n')[0] || `kod ${r.status}` };
}
/** Łączenie trzystronne: jak mergeResult. */
export function merge(ctx, base, p, gl) {
  const dir = mkdtempSync(join(tmpdir(), 'poligon-'));
  try {
    const f = (n, s) => { const x = join(dir, n); writeFileSync(x, s); return x; };
    const ours = f('gl', workText(ctx.lab.repo, gl));
    const b = f('base', cat(base.repo === 'gl' ? ctx.lab.repo : ctx.tn.repo, base.blob));
    const theirs = f('tn', cat(ctx.tn.repo, ctx.tn.tree.get(p)));
    const r = spawnSync('git', ['merge-file', '-p', '-L', 'GameLaboratory', '-L', `baza ${base.repo} ${base.commit}`, '-L', 'poligon', ours, b, theirs], { encoding: 'utf8', maxBuffer: 1 << 30 });
    return mergeResult(r);
  } finally { rmSync(dir, { recursive: true, force: true }); }
}

/** Jeden plik poligonu → wpis raportu. */
export function compareFile(ctx, p) {
  const { gl, kind } = mapPath(ctx.m, p, (x) => ctx.lab.exists(x));
  const tBlob = ctx.tn.tree.get(p), gBlob = workBlob(ctx.lab.repo, gl);
  const row = { p, gl, kind: null };
  if (kind === 'adapted') {
    const base = adaptedBase(ctx, p, gl);
    row.base = base;
    row.kind = !base || base.blob !== tBlob ? 'adapted' : 'adapted-same';
    if (base && row.kind === 'adapted') row.lines = distance(cat(ctx.tn.repo, base.blob), cat(ctx.tn.repo, tBlob));
    return row;
  }
  if (!gBlob) { row.kind = 'new'; return row; }
  if (gBlob === tBlob) { row.kind = 'same'; return row; }
  const base = findBase(ctx, p, gl);
  row.base = base;
  if (!base) { row.kind = 'unknown'; return row; }
  const tChanged = base.blob !== tBlob, gChanged = base.blob !== gBlob;
  row.kind = tChanged && gChanged ? 'both' : tChanged ? 'poligon' : 'gl';
  if (row.kind === 'both') row.conflicts = merge(ctx, base, p, gl).conflicts;
  return row;
}

/** Wszystkie pliki poligonu (bez pominiętych). */
export function compareAll(ctx) {
  const rows = [];
  for (const p of [...ctx.tn.tree.keys()].sort()) if (!skipped(ctx.m, p)) rows.push(compareFile(ctx, p));
  return rows;
}
