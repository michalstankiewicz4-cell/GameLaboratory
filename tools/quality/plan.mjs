// Plan pełnej kontroli w przeglądarce (tools/quality.mjs): które strony i tryby bada część i/n (--shard) i w jakiej kolejności.
// Zadanie to strona × rodzaj próby; tryby values, json i mutate idą razem (psują to, co zapisał czysty przebieg). Każda część,
// w której jest strona, otwiera ją najpierw czysto. Czasy zadań z poprzedniej pełnej kontroli — tools/quality/times.json
// (odświeża je tools/quality/times.mjs); zadanie bez czasu dostaje medianę swojego trybu.
//   plan(pages, modes, { shards, times, fits }) → [[{ …strona, modes, cost }], …] — najdłuższe zadania pierwsze, każde do części
//     najmniej obciążonej; ten sam wynik na każdej maszynie, więc części nie muszą się porozumiewać
//   inOrder(pages, { near, bad }) → kolejność: strony, które przy ostatniej kontroli miały błąd, potem najbliższe zmianie
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const TIMES = join(fileURLToPath(new URL('.', import.meta.url)), 'times.json');
export function loadTimes(file = TIMES) {
  try { const o = JSON.parse(readFileSync(file, 'utf8')); return Object.fromEntries(Object.entries(o.seconds || {}).filter(([, v]) => Number.isFinite(v) && v >= 0)); } catch { return {}; }
}
const TOGETHER = ['values', 'json', 'mutate'];
const median = (l) => { const s = [...l].sort((a, b) => a - b); return s.length ? s[s.length >> 1] : 20; };

export function plan(pages, modes, { shards = 1, times = {}, fits = () => true } = {}) {
  const wantClean = modes.includes('clean') || modes.includes('mutate'), jobs = [];
  const typical = Object.fromEntries((wantClean ? [...new Set([...modes, 'clean'])] : modes).map((m) => [m, median(Object.entries(times).filter(([k]) => k.startsWith(m + ' ')).map(([, v]) => v))]));
  const cost = (p, m) => times[`${m} ${p.url}`] ?? typical[m];
  pages.forEach((p, i) => {
    const own = modes.filter((m) => m !== 'clean' && fits(p, m)), base = own.filter((m) => TOGETHER.includes(m)), sets = own.filter((m) => !TOGETHER.includes(m)).map((m) => [m]);
    if (base.length || !sets.length) sets.unshift(base);
    for (const l of sets) jobs.push({ i, modes: l, cost: l.reduce((a, m) => a + cost(p, m), 0) });
  });
  const parts = Array.from({ length: shards }, () => ({ load: 0, pages: new Map() })), clean = (i) => (wantClean ? cost(pages[i], 'clean') ?? 0 : 0);
  for (const j of jobs.sort((a, b) => b.cost + clean(b.i) - a.cost - clean(a.i) || a.i - b.i || String(a.modes).localeCompare(String(b.modes)))) {
    const add = (q) => j.cost + (q.pages.has(j.i) ? 0 : clean(j.i)), to = parts.reduce((a, q) => (q.load + add(q) < a.load + add(a) - 1e-9 ? q : a));
    to.load += add(to); to.pages.set(j.i, [...(to.pages.get(j.i) || []), ...j.modes]);
  }
  return parts.map((q) => Object.assign([...q.pages].sort((a, b) => a[0] - b[0]).map(([i, l]) => ({ ...pages[i], modes: [...(wantClean ? ['clean'] : []), ...modes.filter((m) => l.includes(m))] })), { seconds: Math.round(q.load) }));
}

export function inOrder(pages, { near = null, bad = new Set() } = {}) {
  const far = (p) => (near && near.has(p.url) ? near.get(p.url) : 1e9);
  return pages.map((p, i) => ({ p, i })).sort((a, b) => bad.has(b.p.url) - bad.has(a.p.url) || far(a.p) - far(b.p) || a.i - b.i).map((x) => x.p);
}
// strony, które w historii wyników mają nienaprawiony błąd
export function badPages(file) {
  if (!file || !existsSync(file)) return new Set();
  try { return new Set(Object.values(JSON.parse(readFileSync(file, 'utf8')).items || {}).filter((x) => x && x.status === 'present' && typeof x.where === 'string').map((x) => x.where.replace(/ \[\w+\]$/, ''))); } catch { return new Set(); }
}
