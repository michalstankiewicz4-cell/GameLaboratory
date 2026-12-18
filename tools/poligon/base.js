// Baza do łączenia trzystronnego: wersja pliku, od której obie strony się rozeszły (chwila kopiowania).
// Kolejność: zapisana w copies.json → najnowsza wspólna treść w historii obu repozytoriów → wersja poligonu w domyślnej
// bazie (defaultBase: stan, z którego kopiowało przeniesienie z 30.11; historia poligonu zaczyna się dopiero tam, a część
// plików GL skopiowało wcześniej, więc zgadywanie dawałoby kierunek odwrotny) → zgadnięta (najbliższa).
import { blobAt, cat } from './git.js';

const KEEP = 25;   // ile wersji sprawdzać przy zgadywaniu

/** Odległość dwóch tekstów: liczba linii, których nie ma po drugiej stronie (zbiory z powtórzeniami). */
export function distance(a, b) {
  const n = new Map();
  for (const l of a.split('\n')) n.set(l, (n.get(l) || 0) + 1);
  let d = 0;
  for (const l of b.split('\n')) { const k = n.get(l); if (k) n.set(l, k - 1); else d++; }
  for (const k of n.values()) d += k;
  return d;
}

const versions = (hist, path) => (hist.get(path) || []).filter((v) => v.blob);

/** → { repo: 'poligon' | 'gl', commit, blob, how } albo null (nie da się ustalić). */
export function findBase(ctx, p, gl) {
  const { m, tn, lab } = ctx;
  const saved = m.bases[gl];
  if (saved && saved.from === p) {
    const blob = blobAt(saved.repo === 'gl' ? lab.repo : tn.repo, saved.commit, saved.repo === 'gl' ? gl : p);
    if (blob) return { repo: saved.repo, commit: saved.commit, blob, how: saved.how || 'zapisana' };
  }
  const T = versions(tn.hist, p), G = versions(lab.hist, gl);
  if (!T.length || !G.length) return null;
  // 1. ta sama treść po obu stronach — najpóźniejsza chwila, w której obie ją miały
  const inG = new Map();
  for (const v of G) if (!inG.has(v.blob) || inG.get(v.blob).t > v.t) inG.set(v.blob, v);   // najwcześniejsza wersja GL z tą treścią
  let best = null;
  for (const v of T) {
    const g = inG.get(v.blob);
    if (!g) continue;
    const both = Math.max(v.t, g.t);
    if (!best || both > best.both) best = { both, v, g };
  }
  if (best) {
    const fromTn = best.v.t <= best.g.t;   // kto miał tę treść pierwszy, od tego kopiowano
    return fromTn ? { repo: 'poligon', commit: best.v.c, blob: best.v.blob, how: 'wspólna' }
      : { repo: 'gl', commit: best.g.c, blob: best.g.blob, how: 'wspólna' };
  }
  // 2. domyślna baza poligonu, jeśli plik w niej był
  const def = blobAt(tn.repo, m.defaultBase, p);
  if (def) return { repo: 'poligon', commit: m.defaultBase, blob: def, how: 'domyślna' };
  // 3. zgadnięta: kopia zmieniona w tym samym commicie — najbliższa wersja źródła sprzed pierwszej wersji kopii
  const t0 = T[T.length - 1], g0 = G[G.length - 1];
  const glFirst = g0.t < t0.t;   // plik był najpierw w GL — poligon kopiował od nas
  const [src, srcRepo, copy, copyRepo, side] = glFirst ? [G, lab.repo, t0, tn.repo, 'gl'] : [T, tn.repo, g0, lab.repo, 'poligon'];
  const copyText = cat(copyRepo, copy.blob);
  let near = null;
  for (const v of src.filter((x) => x.t <= copy.t).slice(0, KEEP)) {
    const d = distance(cat(srcRepo, v.blob), copyText);
    if (!near || d < near.d) near = { d, v };
  }
  return near ? { repo: side, commit: near.v.c, blob: near.v.blob, how: 'zgadnięta' } : null;
}

/** Baza pliku przerobionego (adapted): zapisana albo wersja poligonu w domyślnej bazie. */
export function adaptedBase(ctx, p, gl) {
  const saved = ctx.m.bases[gl];
  const commit = saved && saved.from === p ? saved.commit : ctx.m.defaultBase;
  const blob = blobAt(ctx.tn.repo, commit, p);
  return blob ? { repo: 'poligon', commit, blob, how: saved && saved.from === p ? saved.how || 'zapisana' : 'domyślna' } : null;
}
