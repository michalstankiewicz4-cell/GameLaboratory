#!/usr/bin/env node
// Laboratorium atomowe · dane nuklidów z NUBASE2020 → data/nuclides/nubase2020.json.
// NUBASE2020 (F.G. Kondev, M. Wang, W.J. Huang, S. Naimi, G. Audi, Chin. Phys. C 45, 030001 (2021), CC BY 3.0): dla
// każdego nuklidu w stanie podstawowym — nadwyżka masy (z oceną AME2020), czas połowicznego rozpadu, rodzaje rozpadu
// z udziałami, rozpowszechnienie w przyrodzie, rok odkrycia. Izomery i stany wzbudzone są pomijane (tylko i = 0).
// Plik wejściowy (kopia w wielu repozytoriach, np. pynucastro, o2scl):
//   curl -o /tmp/nubase_4.mas20.txt https://raw.githubusercontent.com/awsteiner/o2scl/master/data/o2scl/nucmass/ame20/nubase_4.mas20.txt
//   node tools/atoms/build-nuclides.mjs /tmp/nubase_4.mas20.txt
// Zapis: { source, fields, rows: [[Z, A, Δ keV, est, T½ s, rozpady, rozpowszechnienie %, rok], …] }
//   est — 1, gdy nadwyżka masy jest oszacowaniem z systematyki (# w NUBASE), nie pomiarem;
//   T½ — sekundy; -1 — trwały, 0 — niezwiązany (p-unst / n-unst), null — nieznany;
//   rozpady — { 'B-': %, 'B+': %, A, p, n, 2p, 2n, SF, 'B-n', 'B-2n', 'B+p', 'B+A', 'B+SF', … } (null — udział nieznany).
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const src = process.argv[2] || '/tmp/nubase_4.mas20.txt';
const OUT = join(dirname(fileURLToPath(import.meta.url)), '..', '..', 'data', 'nuclides');
const HBAR = 6.582119569e-22;   // MeV·s (szerokość stanu → czas życia)
const UNIT = { ys: 1e-24, zs: 1e-21, as: 1e-18, fs: 1e-15, ps: 1e-12, ns: 1e-9, us: 1e-6, ms: 1e-3, s: 1, m: 60, h: 3600, d: 86400,
  y: 31556926, ky: 31556926e3, My: 31556926e6, Gy: 31556926e9, Ty: 31556926e12, Py: 31556926e15, Ey: 31556926e18, Zy: 31556926e21, Yy: 31556926e24,
  eV: -1e-6, keV: -1e-3, MeV: -1 };   // ujemne: szerokość w MeV (T½ = ħ ln 2 / Γ)
const col = (s, a, b) => s.slice(a - 1, b).trim();
const rows = [];
for (const line of readFileSync(src, 'latin1').split('\n')) {
  if (line.startsWith('#') || line.length < 20) continue;
  if (line[7] !== '0') continue;                         // tylko stan podstawowy
  const A = +col(line, 1, 3), Z = +col(line, 5, 7);
  if (!Number.isFinite(A) || !Number.isFinite(Z)) continue;
  const me = col(line, 19, 31), est = me.includes('#') ? 1 : 0, dm = parseFloat(me.replace('#', ''));
  if (!Number.isFinite(dm)) continue;
  let hl = col(line, 70, 78), unit = col(line, 79, 80), t = null;
  if (hl === 'stbl') t = -1;
  else if (/unst/.test(hl)) t = 0;
  else if (hl) {
    const v = parseFloat(hl.replace(/[#<>~]/g, ''));
    if (Number.isFinite(v) && UNIT[unit] !== undefined) t = UNIT[unit] > 0 ? v * UNIT[unit] : (HBAR * Math.LN2) / (v * -UNIT[unit]);
  }
  const modes = {}; let ab = null;
  for (const part of col(line, 120, 209).split(';')) {
    // udział: liczba także w zapisie wykładniczym (SF=5.44e-5 — U-238); bez wykładnika byłoby 5,44 %
    const m = part.trim().match(/^([A-Za-z0-9+\-]+)\s*([=<>~]*)\s*([0-9.]+(?:[eE][+-]?[0-9]+)?)?/);
    if (!m || !m[1]) continue;
    if (m[1] === 'IS') { ab = m[3] ? +m[3] : null; continue; }
    const k = m[1] === 'EC' || m[1] === 'e+' || m[1] === 'EC+B+' ? 'B+' : m[1];   // wychwyt i pozyton — jeden tryb β+ (NUBASE)
    const v = m[3] !== undefined && m[2] !== '?' ? +m[3] : null;
    modes[k] = modes[k] == null ? v : v == null ? modes[k] : Math.max(modes[k], v);   // EC i β+ w jednym (wychwyt lub pozyton)
  }
  const yr = +col(line, 115, 118) || null;
  rows.push([Z, A, Math.round(dm * 10) / 10, est, t === null || t <= 0 ? t : +t.toPrecision(5), Object.keys(modes).length ? modes : null, ab, yr]);
}
rows.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
mkdirSync(OUT, { recursive: true });
const data = { source: 'NUBASE2020 (Kondev et al., Chin. Phys. C 45, 030001, 2021; masses AME2020) — ground states', fields: ['Z', 'A', 'massExcessKeV', 'estimated', 'halfLifeS', 'decay', 'abundancePct', 'discovered'], rows };
writeFileSync(join(OUT, 'nubase2020.json'), JSON.stringify(data));
console.log(rows.length, 'nuclides →', join(OUT, 'nubase2020.json'));
