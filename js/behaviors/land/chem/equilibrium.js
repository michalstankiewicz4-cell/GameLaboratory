// Chemia roztworów (chem.js) — równowagi w strefie roztworu: pH z bilansu ładunków, etanolan, kompleksy, prężność substancji lotnych.
import { rxn, K as Kdb } from './substances.js';
import { SPECIES } from './species.js';
import { ETOH, ETO, nEt, solV, H2SO4L, ORG, psOrg } from './solvents.js';
import { KOLE } from './reactions.js';

/* ---------------- strefa (porcja roztworu) ---------------- */
export const zone = () => ({ V: 0, n: {}, s: {}, sed: {}, h: 1e-7, oh: 1e-7, pH: 7, a0: 0, a2: 0, hac: 0 });   // s — zawiesina, sed — osad na dnie (mol)
export const addN = (o, k, v) => { o[k] = (o[k] || 0) + v; if (o[k] < 1e-15) delete o[k]; };
export function mergeInto(a, b, f = 1) {   // przenosi ułamek f strefy b do a
  a.V += b.V * f; for (const k in b.n) addN(a.n, k, b.n[k] * f); for (const k in b.s) addN(a.s, k, b.s[k] * f);
  if (f >= 1) { for (const k in b.sed) addN(a.sed, k, b.sed[k]); b.V = 0; b.n = {}; b.s = {}; b.sed = {}; }
  else { b.V *= 1 - f; for (const k in b.n) b.n[k] *= 1 - f; for (const k in b.s) b.s[k] *= 1 - f; }
}

/* ---------------- równowagi ---------------- */
export const KA = 1.75e-5, K1 = 4.45e-7, K2 = 4.7e-11, KN = 5.6e-10;
export const kw = (T) => 10 ** -(14.94 - 0.0425 * T + 1.7e-4 * T * T);
// pH z bilansu ładunków strefy: h + Δ = Kw/h + Ac·Ka/(Ka+h) + C·(K1·h + 2K1K2)/(h² + K1·h + K1·K2)
export function solveH(z, T) {
  const V = Math.max(z.V, 1e-9), c = (k) => (z.n[k] || 0) / V;
  let D = 0; for (const k in z.n) { const s = SPECIES[k]; if (s && s.z && !s.eq) D += s.z * z.n[k] / V; }
  const Ac = c('Ac'), C = c('C'), Kw = kw(T);
  // etanol jako bardzo słaby kwas: [EtO⁻] = E·K·[OH⁻]/([H₂O] + K·[OH⁻]) (ETO), E — etanol z etanolanem
  const E = nEt(z.n) / V, cW = Math.max(0.01, Math.max(0, z.V - nEt(z.n) / ETOH.molL - (z.n.H2SO4 || 0) * H2SO4L.molV - solV(z.n)) / 0.018015 / V), eto = (oh) => (E > 0 ? E * ETO.K * oh / (cW + ETO.K * oh) : 0);
  let lo = -16, hi = 1.5;
  for (let i = 0; i < 46; i++) {
    const m = (lo + hi) / 2, h = 10 ** m;
    const f = h + D + c('N') * h / (h + KN) - Kw / h - eto(Kw / h) - c('Ole-') * KOLE / (KOLE + h) - Ac * KA / (KA + h) - C * (K1 * h + 2 * K1 * K2) / (h * h + K1 * h + K1 * K2);
    if (f > 0) hi = m; else lo = m;
  }
  const h = 10 ** ((lo + hi) / 2);
  z.h = h; z.oh = Kw / h; z.pH = -Math.log10(h); z.eto = eto(Kw / h);
  z.a0 = h * h / (h * h + K1 * h + K1 * K2);   // udział CO₂(aq) w węglanach
  z.hac = Ac * h / (KA + h);                   // niezdysocjowany kwas octowy
  z.hole = c('Ole-') * h / (KOLE + h);         // niezdysocjowany kwas oleinowy (wydziela się z wody)
  z.a2 = K1 * K2 / (h * h + K1 * h + K1 * K2);   // udział CO₃²⁻
  return h;
}
// etanolan ⇄ etanol: zapisany podział dochodzi do równowagi z bilansu ładunków (z.eto); OH⁻ + EtOH → EtO⁻ + H₂O —
// woda przybywa, gdy etanolanu przybywa z wodorotlenku (i ubywa, gdy etanolan przechodzi w wodorotlenek po dolaniu wody)
export function ethoxide(z) {
  const V = z.V; if (V <= 1e-8) return;
  let d = (z.eto || 0) * V - (z.n['EtO-'] || 0); if (d > 0) d = Math.min(d, z.n.EtOH || 0); else d = Math.max(d, -z.V / 0.018015 * 0.5);
  if (Math.abs(d) < 1e-15) return;
  addN(z.n, 'EtO-', d); addN(z.n, 'EtOH', -d); z.V = Math.max(0, z.V + d * 0.018015);
}
// zapas protonów (wolnych i związanych przez słabe kwasy) i OH⁻ — z ich ubytku przy mieszaniu liczy się ciepło zobojętniania
export function inventory(z) { const V = z.V, C = (z.n.C || 0) / Math.max(V, 1e-9), a1 = z.a0 !== undefined ? (1 - z.a0) * z.h / (z.h + K2) : 0; return { A: V * (z.h + z.hac + C * (2 * z.a0 + a1)), B: V * (z.oh + (z.eto || 0)) }; }

// związki kompleksowe — jedna reguła: M + n L ⇄ MLₙ, stała trwałości β; ligand NH₃ — tylko niesprotonowana część
// amoniaku (zależna od pH). Wolny jon metalu maleje, więc osady (Cu(OH)₂, AgCl) mogą się rozpuścić.
export const COMPLEX = [
  { cx: 'FeSCN2+', M: 'Fe3+', L: 'SCN-', n: 1, beta: 138, db: 'Fe3+(aq) + SCN-(aq) -> Fe3+(aq) + SCN-(aq)' },
  { cx: 'CuNH3', M: 'Cu2+', L: 'N', n: 4, beta: 1.1e13, db: 'Cu2+(aq) + 4 NH3(aq) -> Cu(NH3)42+(aq)' },
  { cx: 'AgNH3', M: 'Ag+', L: 'N', n: 2, beta: 1.7e7, db: 'Ag+(aq) + 2 NH3(aq) -> Ag(NH3)2+(aq)' },
];
export function complexes(z, T, damp = 1) {
  const V = z.V; if (V <= 0) return 0; let Q = 0;
  for (const C of COMPLEX) {
    const MT = (z.n[C.M] || 0) + (z.n[C.cx] || 0), LT = (z.n[C.L] || 0) + C.n * (z.n[C.cx] || 0);
    if (MT <= 1e-15 || LT <= 1e-15) continue;
    const a = C.L === 'N' ? KN / (KN + (z.h || 1e-7)) : 1, x0 = z.n[C.cx] || 0;
    // [MLₙ] = β [M] [L]ⁿ — pierwiastek z równania szukany bisekcją w skali logarytmicznej
    let lo = 0, hi = Math.min(MT, LT / C.n);
    for (let i = 0; i < 60; i++) { const x = (lo + hi) / 2, cM = (MT - x) / V, cL = (LT - C.n * x) / V * a, g = Math.log(Math.max(1e-300, x / V)) - Math.log(C.beta) - Math.log(Math.max(1e-300, cM)) - C.n * Math.log(Math.max(1e-300, cL)); if (g > 0) hi = x; else lo = x; }
    const x = x0 + ((lo + hi) / 2 - x0) * damp; z.n[C.cx] = x; z.n[C.M] = MT - x; z.n[C.L] = LT - C.n * x;
    Q += (x - x0) * (C.dH ? -C.dH : 0);
  }
  void T; return Q;
}
for (const C of COMPLEX) C.dH = C.cx === 'FeSCN2+' ? 0 : rxn(C.db).dH;

// lotne substancje rozpuszczone: prężność nad roztworem p = a / K(T), K — stała rozpuszczania gazu z bazy (ΔrG, ΔrH:
// van ’t Hoff), a — aktywność postaci lotnej: wolny NH₃ (zależny od pH), niezdysocjowany kwas octowy, jod I₂ (bez I₃⁻),
// chlorowodór z iloczynu [H⁺][Cl⁻]·γ±² (γ± z tablicy HCl — Hamer i Wu 1972, 25 °C; stąd azeotrop kwasu solnego).
// Uchodzą z parą wodną przy parowaniu i wrzeniu (w stosunku p_i do prężności rozpuszczalnika) — do chłodnicy albo do
// powietrza; ciepło odparowania = −ΔrH rozpuszczania. k — klucz w roztworze (usunięcie Cl⁻ zabiera też H⁺ z bilansu ładunków)
export const G_HCL = [[0, 1], [0.1, 0.797], [0.5, 0.759], [1, 0.811], [2, 1.009], [3, 1.316], [4, 1.757], [5, 2.38], [6, 3.23], [7, 4.38], [8, 5.90], [10, 10.40], [12, 17.32], [14, 27.4], [16, 42.3]];
export function gammaHCl(I) {
  const t = G_HCL, x = Math.max(0, I); if (x >= t[t.length - 1][0]) return t[t.length - 1][1];
  for (let i = 1; i < t.length; i++) if (x <= t[i][0]) { const [a, ga] = t[i - 1], [b, gb] = t[i], f = (Math.sqrt(x) - Math.sqrt(a)) / (Math.sqrt(b) - Math.sqrt(a)); return Math.exp(Math.log(ga) + f * (Math.log(gb) - Math.log(ga))); }
  return 1;
}
export const ionicI = (z, V) => { let I = (z.h || 0) + (z.oh || 0); for (const k in z.n) { const s = SPECIES[k]; if (s && s.z) I += s.z * s.z * z.n[k] / V; } return I / 2; };
export const VOLATILE = [
  { k: 'Cl-', air: 'HCl', M: 0.03646, rx: 'HCl(g) -> H+(aq) + Cl-(aq)', act: (z, V) => (z.h || 0) * (z.n['Cl-'] || 0) / V * gammaHCl(ionicI(z, V)) ** 2, avail: (z, V) => Math.min(z.n['Cl-'] || 0, (z.h || 0) * V) },
  { k: 'N', air: 'NH3', M: 0.01703, rx: 'NH3(g) -> NH3(aq)', act: (z, V) => (z.n.N || 0) / V * KN / (KN + (z.h || 1e-7)), avail: (z) => z.n.N || 0 },
  { k: 'Ac', air: 'AcOH', M: 0.06005, rx: 'CH3COOH(g) -> CH3COOH(aq)', act: (z) => z.hac || 0, avail: (z) => z.n.Ac || 0 },
  { k: 'I2', air: 'I2', M: 0.2538, rx: 'I2(g) -> I2(aq)', act: (z, V) => (z.n.I2 || 0) / V, avail: (z) => z.n.I2 || 0 },
  // rozpuszczony dichlorometan: prężność proporcjonalna do nasycenia, p = (c / c_nas)·p°(T) (nasycony roztwór ma prężność
  // czystej cieczy — obie fazy w równowadze)
  { k: 'DCM', air: 'DCM', M: 0.08493, org: 'CH2Cl2', avail: (z) => z.n.DCM || 0 },
];
// prężność lotnej substancji nad strefą (atm; K z bazy jest na 1 bar)
export const volP = (X, z, T) => { const V = z.V; if (V <= 1e-8) return 0; if (X.org) { const o = ORG[X.org]; return (z.n[X.k] || 0) / V / o.sw * psOrg(X.org, T); } const a = X.act(z, V); return a > 0 ? a / Kdb(X.rx, T) / 1.01325 : 0; };
for (const X of VOLATILE) X.dHv = X.org ? ORG[X.org].Lv : -rxn(X.rx).dH;
