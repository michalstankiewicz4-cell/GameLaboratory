// Fizyka jądrowa — reakcje w akceleratorze: wiązka (proton, neutron, elektron albo jon — jądro pierwiastka) uderza
// w tarczę. Prawdziwe tam, gdzie się da; uproszczone tam, gdzie pełny rachunek niewiele zmienia:
//  - kinematyka: energia w układzie środka masy E_cm = E_lab · A_t / (A_p + A_t);
//  - bariera Coulomba (Bass: R = 1,07 (A_p^⅓ + A_t^⅓) + 2,72 fm) i przekrój czynny na fuzję (wzór Wonga: pod barierą
//    tunelowanie, nad nią σ → πR² (1 − V/E)); neutrony bez bariery: π(R + ƛ)², połowa to rozpraszanie;
//  - quasi-rozszczepienie: przy ciężkich parach (Z_p·Z_t > 1000) układ zwykle rozpada się na dwa fragmenty, zanim
//    stanie się jądrem złożonym — P_CN = exp(−(Z_p·Z_t − 1000) / 140) (rząd wielkości z syntez superciężkich:
//    ⁴⁸Ca + ²⁴⁹Cf ok. 10⁻³, ⁷⁰Zn + ²⁰⁸Pb ok. 3·10⁻⁵);
//  - jądro złożone: Z i A sumą, energia wzbudzenia E* = E_cm + Q (Q z nadwyżek mas NUBASE2020 / AME2020);
//  - stygnięcie modelem statystycznym (Weisskopf; Bohr–Wheeler dla rozszczepienia): odparowanie n, p, d, t, ³He, α
//    z wagami g·μ·A^⅔·U·exp(2√(aU)) (gęstość poziomów, a = A/8 MeV⁻¹; U — energia ponad oderwanie i barierę emisji),
//    rozszczepienie z barierą kroplową (Cohen–Świątecki) podniesioną poprawką powłokową (z mas; dla Z ≥ 90 co najmniej
//    7 MeV jak w obliczeniach dla aktynowców i superciężkich), która gaśnie z wzbudzeniem (18,5 MeV); promieniowanie γ
//    ze stałą szerokością promienistą (eV) — wygrywa tuż nad progami, gdy szerokości cząstek są małe; szerokości
//    w MeV (Weisskopf) z ilorazu gęstości poziomów ρ(U)/ρ(E*);
//  - wzbudzenie ponad 4 MeV na nukleon unoszą cząstki przedrównowagowe (jądro złożone więcej nie utrzyma);
//  - energia unoszona przez cząstkę: rozkład Maxwella (temperatura √(U/a)), liczony w kilku równych kwantylach;
//  - elektrony: promieniowanie hamowania w tarczy (widmo f/k na elektron, f — grubość tarczy w długościach
//    radiacyjnych) wzbudza jądro tarczy przez gigantyczny rezonans dipolowy (Lorentz, reguła sum TRK 60·NZ/A mb·MeV);
//  - rozszczepienie: dwa fragmenty (aktynowce niesymetrycznie — ciężki wokół A = 139), ładunek w proporcji do masy,
//    neutrony natychmiastowe; fragmenty są bogate w neutrony i rozpadają się dalej β⁻;
//  - produkt w stanie podstawowym rozpada się dalej według NUBASE (czasy połowicznego rozpadu i udziały trybów).
// Bez momentu pędu, bez reakcji bezpośrednich i fragmentacji pocisku.
//
//   yields(table, { target: [Z, A], beam: 'p' | 'n' | 'e' | [Z, A], energy (MeV) }) — prawdopodobieństwa na jedno
//     trafienie jądra: { ecm, barrier, q, sigma (mb, fuzja / wzbudzenie), cn: { Z, A, ex }, pFission,
//     residues: [{ Z, A, p, via }] (p — na jedną fuzję; suma z rozszczepieniem = 1) }
//   bombard(table, { …, current (cząstek/s), time (s), thickness (atomów/cm²), rng }) — strzał wiązką: oczekiwane
//     liczby zdarzeń (λ) i wylosowane (Poisson): { …yields, beam: N cząstek, reactions, products: [{ Z, A, lambda,
//     count, via }], fissions: { lambda, count } }
//   collide(table, { target, beam, energy, rng }) — jedno zderzenie krok po kroku (do pokazania): { kind, ecm, cn, steps,
//     products }; decayChain(table, Z, A, rng) / mainChain(table, Z, A) — rozpady do jądra trwałego
//   barrier(Zp, Ap, Zt, At), fusionSigma(…) (mb), fissionBarrier(table, Z, A, ex), beamNuclide(beam) → [Z, A]
import { NUCLEAR } from '../../core/units.js';
import { LIGHT, DECAY, decayBranches } from './nuclides.js';

const HW = 4.0;          // MeV — ħω krzywizny bariery (wzór Wonga)
const K0 = 10;           // MeV — Γ_f / Γ_n (Vandenbosch–Huizenga)
const SHELL_DAMP = 18.5; // MeV — gaśnięcie poprawki powłokowej z energią wzbudzenia
const SH_BARRIER = 7.0;  // MeV — bariera rozszczepienia aktynowców i superciężkich od powłok (Z ≥ 90)
const QF_Z1Z2 = 1000, QF_W = 140;   // quasi-rozszczepienie: od Z_p·Z_t ≈ 1000 jądro złożone powstaje coraz rzadziej
const EMIT_BARRIER = 0.8;// bariera emisji naładowanej cząstki względem fuzji (tunelowanie, odkształcenie jądra)
const GAMMA0 = 3e-8;     // MeV — szerokość promienista Γ_γ jądra ciężkiego przy energii oderwania neutronu (ok. 0,03 eV)
const WIDTH = 0.011;     // MeV — stała szerokości Weisskopfa: Γ = (g m R² T² / πħ²) ρ(U)/ρ(E*) przy R = 1,2 A^⅓ fm
const BIN = 0.5;         // MeV — krok energii wzbudzenia w rachunku prawdopodobieństw (rośnie z energią: binOf)
const EX_PER_A = 4;      // MeV na nukleon — więcej jądro złożone nie utrzyma: nadmiar unoszą cząstki przedrównowagowe
const P_MIN = 1e-10;     // gałęzie rzadsze niż to pomijane (pamięć i czas; najrzadsze prawdziwe kanały — ok. 10⁻⁹)
const QUANT = [0.18, 0.5, 0.85, 1.3, 1.9, 3.0];   // kwantyle rozkładu ε·exp(−ε/T) w jednostkach T (równe szanse)

const cbrt = Math.cbrt;
export const radius = (A1, A2) => 1.07 * (cbrt(A1) + cbrt(A2)) + 2.72;   // fm (Bass)
export function barrier(Zp, Ap, Zt, At) { return Zp <= 0 || Zt <= 0 ? 0 : (NUCLEAR.e2 * Zp * Zt) / radius(Ap, At); }
export function fusionSigma(Zp, Ap, Zt, At, ecm) {
  if (!(ecm > 0)) return 0;
  const R = radius(Ap, At), mu = (Ap * At / (Ap + At)) * NUCLEAR.mN;
  if (Zp === 0) { const lam = NUCLEAR.hbarc / Math.sqrt(2 * mu * ecm); return 0.5 * Math.PI * (R + lam) ** 2 * 10; }
  const V = barrier(Zp, Ap, Zt, At), x = (2 * Math.PI * (ecm - V)) / HW;
  return ((HW * R * R) / (2 * ecm)) * (x > 40 ? x : Math.log1p(Math.exp(x))) * 10;   // 1 fm² = 10 mb
}
const geo = (Ap, At) => Math.PI * radius(Ap, At) ** 2 * 10;   // mb — przekrój geometryczny (trafienie jądra)
export function beamNuclide(beam) {
  if (beam === 'p') return [1, 1];
  if (beam === 'n') return [0, 1];
  if (beam === 'e') return [-1, 0];
  if (Array.isArray(beam) && beam.length === 2 && Number.isInteger(beam[0]) && Number.isInteger(beam[1]) && beam[0] >= 0 && beam[1] >= 1 && beam[0] <= beam[1] && beam[1] <= 400) return [beam[0], beam[1]];
  throw new Error('beam: expected "p", "n", "e" or [Z, A] with 0 ≤ Z ≤ A ≤ 400, A ≥ 1');
}
function checkTarget(t) {
  if (!Array.isArray(t) || t.length !== 2 || !Number.isInteger(t[0]) || !Number.isInteger(t[1]) || t[0] < 1 || t[1] < t[0] || t[1] > 400) throw new Error('target: expected [Z, A] with 1 ≤ Z ≤ A ≤ 400');
  return t;
}
function checkEnergy(e) { if (!(Number.isFinite(e) && e >= 0 && e <= 1e6)) throw new Error('energy: expected MeV in 0…1000000'); return e; }

export function fissionBarrier(table, Z, A, ex = 0) {
  if (Z < 70) return Infinity;
  const I = (A - 2 * Z) / A, x = (Z * Z / A) / (50.88 * (1 - 1.7826 * I * I));
  const Es = 17.9439 * (1 - 1.7826 * I * I) * A ** (2 / 3);
  const F = x < 2 / 3 ? 0.38 * (0.75 - x) : x < 1 ? 0.83 * (1 - x) ** 3 : 0, damp = Math.exp(-Math.max(0, ex) / SHELL_DAMP);
  let B = Es * F - Math.min(0, table.shell(Z, A)) * damp;
  if (Z >= 90) B = Math.max(B, SH_BARRIER * damp);
  return Math.max(0, B);
}

// kanały stygnięcia jądra (Z, A) o wzbudzeniu ex: szerokości (MeV, jako logarytmy) odparowania, rozszczepienia i γ,
// znormalizowane do prawdopodobieństw. Produkt odparowania musi być cięższy od cząstki (inaczej to ta sama droga
// liczona od drugiej strony) i istnieć w tablicy (poza nią tylko jądra od A = 6 — masy z modelu kroplowego)
function channels(table, Z, A, ex) {
  const out = [], aLev = Math.max(A, 4) / 8, ref = 2 * Math.sqrt(aLev * ex);
  for (const [k, p] of Object.entries(LIGHT)) {
    const Zr = Z - p.Z, Ar = A - p.A;
    if (Zr < 1 || Ar < p.A || Zr > Ar || (!table.get(Zr, Ar) && Ar < 6)) continue;
    const S = table.separation(Z, A, k), B = p.Z ? EMIT_BARRIER * barrier(p.Z, p.A, Zr, Ar) : 0, U = ex - S - B;
    if (U <= 0) continue;
    const mu = (p.A * Ar) / (p.A + Ar), aR = Math.max(Ar, 4) / 8;
    out.push({ k, Zr, Ar, U, aR, w: Math.log(WIDTH * p.g * mu * Ar ** (2 / 3) * U / aR) + 2 * Math.sqrt(aR * U) - ref });
  }
  const Bf = fissionBarrier(table, Z, A, ex);
  if (Bf < ex) { const af = aLev, s = 2 * Math.sqrt(af * (ex - Bf)); out.push({ k: 'fission', w: Math.log(WIDTH * Math.max(1e-9, K0 * (s - 1) / (2 * af))) + s - ref }); }
  if (ex > 0) out.push({ k: 'gamma', w: Math.log(GAMMA0) });
  const m = Math.max(...out.map((c) => c.w)); let s = 0; for (const c of out) { c.p = Math.exp(c.w - m); s += c.p; } for (const c of out) c.p /= s;
  return out;
}

// fragmenty rozszczepienia jądra (Z, A): rozkład [[Z, A, udział]] (dwa fragmenty na rozszczepienie — udziały sumują się do 2)
const NU = 2.5;
export function fissionFragments(Z, A) {
  const AF = A - Math.round(NU), out = new Map(), asym = A >= 225 && A <= 262, mu = asym ? 139 : AF / 2, sig = asym ? 5 : 7;
  const add = (z, a, w) => { const k = z * 1000 + a; out.set(k, (out.get(k) || 0) + w); };
  let tot = 0; const pts = [];
  for (let AH = Math.ceil(AF / 2); AH <= AF - 10; AH++) {
    const w = asym ? Math.exp(-((AH - mu) ** 2) / (2 * sig * sig)) : Math.exp(-((AH - mu) ** 2) / (2 * sig * sig)) * (AH === AF / 2 ? 0.5 : 1);
    if (w < 1e-4) continue; pts.push([AH, w]); tot += w;
  }
  for (const [AH, w] of pts) { const AL = AF - AH, ZH = Math.round(Z * AH / AF); add(ZH, AH, w / tot); add(Z - ZH, AL, w / tot); }
  return [...out.entries()].map(([k, w]) => [Math.floor(k / 1000), k % 1000, w]);
}

// prawdopodobieństwa stygnięcia od (Z0, A0, ex0): przepływ od najcięższych jąder do lżejszych (każda emisja zmniejsza A),
// stany (Z, A, wzbudzenie w kroku rosnącym z energią) zbierają prawdopodobieństwo; pamięć ~ liczba stanów
// → { prod: Map 'Z-A' → { Z, A, p }, fission }
function cascade(table, Z0, A0, ex0) {
  const stepOf = (ex) => (ex < 20 ? BIN : ex < 60 ? 1 : ex < 150 ? 2.5 : 6);
  const byA = new Map(), prod = new Map(); let fission = 0;
  const push = (Z, A, ex, p) => {
    if (p < P_MIN) return;
    const st = stepOf(ex), q = Math.max(0, Math.round(ex / st)) * st, k = Z * 1048576 + Math.round(q * 4);   // część energii < 2^20 (wzbudzenie do 4·A MeV, A ≤ ~300 — ćwierci MeV mieściłyby się w 4096 tylko do 1024 MeV)
    let m = byA.get(A); if (!m) byA.set(A, (m = new Map()));
    const s0 = m.get(k); if (s0) s0.p += p; else m.set(k, { Z, A, ex: q, p });
  };
  const done = (Z, A, p) => { const k = `${Z}-${A}`, r = prod.get(k); if (r) r.p += p; else prod.set(k, { Z, A, p }); };
  push(Z0, A0, ex0, 1);
  for (let A = A0; A >= 1; A--) {
    const m = byA.get(A); if (!m) continue;
    for (const s of m.values()) {
      if (s.ex <= 0) { done(s.Z, s.A, s.p); continue; }
      const ch = channels(table, s.Z, s.A, s.ex);
      if (!ch.length) { done(s.Z, s.A, s.p); continue; }
      for (const c of ch) {
        const w = s.p * c.p; if (w < P_MIN) continue;
        if (c.k === 'gamma') { done(s.Z, s.A, w); continue; }
        if (c.k === 'fission') { fission += w; continue; }
        const T = Math.sqrt(c.U / c.aR);
        for (const qq of QUANT) push(c.Zr, c.Ar, Math.max(0, c.U - Math.min(c.U, qq * T)), w / QUANT.length);
      }
    }
    byA.delete(A);
  }
  return { prod, fission };
}
// zapis drogi z ubytku ładunku i masy: cząstki α, gdzie się da, reszta protony i neutrony (np. '3n', 'pn', 'α2n')
function viaLabel(dZ, dA) {
  if (dZ === 0 && dA === 0) return 'γ';
  const dN = dA - dZ; if (dZ < 0 || dN < 0) return '';
  const a = Math.min(Math.floor(dZ / 2), Math.floor(dN / 2)), p = dZ - 2 * a, n = dN - 2 * a, f = (k, s) => (k ? (k > 1 ? k : '') + s : '');
  return f(n, 'n') + f(p, 'p') + f(a, 'α');
}

export const pCN = (Zp, Zt) => (Zp * Zt <= QF_Z1Z2 ? 1 : Math.exp(-(Zp * Zt - QF_Z1Z2) / QF_W));
export function yields(table, opts) {
  const [Zt, At] = checkTarget(opts.target), [Zp, Ap] = beamNuclide(opts.beam), E = checkEnergy(opts.energy);
  if (Zp === -1) {   // elektron: widmo hamowania, foton wzbudza jądro tarczy
    const Eg = 31.2 * At ** (-1 / 3) + 20.6 * At ** (-1 / 6), G = 5, s0 = (2 / (Math.PI * G)) * 60 * (At - Zt) * Zt / At;   // mb
    const prod = new Map(); let fission = 0, sigma = 0;
    const kMin = 1, steps = 48;
    for (let i = 0; i < steps && E > kMin; i++) {
      const k = kMin * (E / kMin) ** ((i + 0.5) / steps), dlnk = Math.log(E / kMin) / steps;
      const sk = s0 * (G * G / 4) / ((k - Eg) ** 2 + G * G / 4), w = sk * dlnk;   // σ(k)·dk/k (na fotony f/k)
      sigma += w;
      const r = cascade(table, Zt, At, k);
      fission += w * r.fission;
      for (const [key, x] of r.prod) { if (x.Z === Zt && x.A === At) continue; const t = prod.get(key) || { Z: x.Z, A: x.A, p: 0 }; t.p += w * x.p; prod.set(key, t); }
    }
    const n = sigma || 1;
    return { kind: 'photo', ecm: null, barrier: 0, q: 0, sigma, perPhoton: true, cn: { Z: Zt, A: At, ex: Eg }, pFission: fission / n,
      residues: [...prod.values()].map((r) => ({ Z: r.Z, A: r.A, p: r.p / n, via: viaLabel(Zt - r.Z, At - r.A) })).sort((a, b) => b.p - a.p) };
  }
  const ecm = E * At / (Ap + At), Zc = Zp + Zt, Ac = Ap + At, q = table.q([[Zp, Ap], [Zt, At]], [[Zc, Ac]]), ex = ecm + q;
  const sigma = fusionSigma(Zp, Ap, Zt, At, ecm), pcn = pCN(Zp, Zt);
  const r = cascade(table, Zc, Ac, Math.max(0, Math.min(ex, EX_PER_A * Ac)));
  return { kind: 'fusion', ecm, barrier: barrier(Zp, Ap, Zt, At), q, sigma, pHit: Math.min(1, sigma / geo(Ap, At)), pCN: pcn, cn: { Z: Zc, A: Ac, ex },
    pFission: 1 - pcn + pcn * r.fission, pQuasi: 1 - pcn,
    residues: [...r.prod.values()].map((x) => ({ Z: x.Z, A: x.A, p: pcn * x.p, via: viaLabel(Zc - x.Z, Ac - x.A) })).sort((a, b) => b.p - a.p) };
}

// Poisson (λ dowolnie duże: dla dużych — przybliżenie normalne)
export function poisson(lambda, rng = Math.random) {
  if (!(lambda > 0)) return 0;
  if (lambda > 50) { const u = Math.max(1e-12, rng()), v = rng(); return Math.max(0, Math.round(lambda + Math.sqrt(lambda) * Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v))); }
  const L = Math.exp(-lambda); let k = 0, p = 1; do { k++; p *= rng(); } while (p > L); return k - 1;
}
const fin = (v, name, lo, hi) => { if (!(Number.isFinite(v) && v >= lo && v <= hi)) throw new Error(`${name}: expected a number in ${lo}…${hi}`); return v; };
export function bombard(table, opts) {
  const y = yields(table, opts), rng = opts.rng || Math.random;
  const current = fin(opts.current ?? 6.24e12, 'current (particles/s)', 0, 1e20), time = fin(opts.time ?? 3600, 'time (s)', 0, 1e10);
  const thick = fin(opts.thickness ?? 1e18, 'thickness (atoms/cm²)', 0, 1e26), f = fin(opts.radiator ?? 0.02, 'radiator (radiation lengths)', 0, 1);
  const N = current * time, reactions = N * thick * y.sigma * 1e-27 * (y.kind === 'photo' ? f : 1);   // mb → cm²
  const products = y.residues.map((r) => { const lambda = reactions * r.p; return { Z: r.Z, A: r.A, via: r.via, lambda, count: poisson(lambda, rng) }; });
  if (y.pFission > 0) {   // fragmenty rozszczepienia jądra złożonego
    for (const [Z, A, w] of fissionFragments(y.cn.Z, y.cn.A)) { const lambda = reactions * y.pFission * w; if (lambda > 1e-9) products.push({ Z, A, via: 'fission', lambda, count: poisson(lambda, rng) }); }
  }
  const fl = reactions * y.pFission;
  return { ...y, beam: N, reactions, products: products.sort((a, b) => b.lambda - a.lambda), fissions: { lambda: fl, count: poisson(fl, rng) } };
}

// jedno zderzenie, krok po kroku (losowo — do pokazania w laboratorium)
export function collide(table, { target, beam, energy, rng = Math.random }) {
  const [Zt, At] = checkTarget(target), [Zp, Ap] = beamNuclide(beam); checkEnergy(energy);
  let Z, A, ex, kind, ecm;
  if (Zp === -1) { ecm = energy > 1 ? (energy) ** rng() : 0; Z = Zt; A = At; ex = ecm; kind = 'photo'; }
  else {
    ecm = energy * At / (Ap + At);
    if (rng() >= Math.min(1, fusionSigma(Zp, Ap, Zt, At, ecm) / geo(Ap, At))) return { kind: 'elastic', ecm, cn: null, steps: [], products: [] };
    Z = Zp + Zt; A = Ap + At; ex = ecm + table.q([[Zp, Ap], [Zt, At]], [[Z, A]]); kind = 'fusion';
    if (rng() >= pCN(Zp, Zt)) {   // quasi-rozszczepienie: dwa fragmenty, zanim powstało jądro złożone
      const ZH = Math.round((Z * (A / 2 + 8)) / A), AH = Math.round(A / 2 + 8);
      return { kind: 'quasifission', ecm, cn: { Z, A, ex }, steps: [{ emit: 'fission', Z, A, ex }], products: [[ZH, AH], [Z - ZH, A - AH]] };
    }
  }
  const cn = { Z, A, ex }, steps = [];
  for (let i = 0; i < 60 && ex > 0; i++) {
    const ch = channels(table, Z, A, ex); let r = rng(), c = ch[ch.length - 1];
    for (const x of ch) { r -= x.p; if (r <= 0) { c = x; break; } }
    if (c.k === 'gamma') { steps.push({ emit: 'γ', Z, A, ex: 0 }); ex = 0; break; }
    if (c.k === 'fission') {
      const fr = fissionFragments(Z, A); let t = rng() * 2, pick = fr[0];
      for (const f of fr) { t -= f[2]; if (t <= 0) { pick = f; break; } }
      const other = [Z - pick[0], A - Math.round(NU) - pick[1]];
      steps.push({ emit: 'fission', Z, A, ex });
      return { kind, ecm, cn, steps, products: [[pick[0], pick[1]], other] };
    }
    const T = Math.sqrt(c.U / c.aR), eps = Math.min(c.U, QUANT[Math.floor(rng() * QUANT.length)] * T);
    Z = c.Zr; A = c.Ar; ex = c.U - eps; steps.push({ emit: c.k, Z, A, ex });
  }
  return { kind, ecm, cn, steps, products: Z >= 1 ? [[Z, A]] : [] };
}

// łańcuch rozpadów od jądra w stanie podstawowym (NUBASE): do trwałego, do rozszczepienia albo max kroków
export function decayChain(table, Z, A, rng = Math.random, { max = 40 } = {}) {
  const chain = [];
  for (let i = 0; i < max; i++) {
    if (Z < 0 || A < 1 || Z > A) break;   // Z = 0: swobodny neutron (z tablicy — rozpad β⁻ na proton)
    const n = table.get(Z, A);
    if (!n) {   // poza tablicą — za linią oderwania: jądro gubi nadmiarowy nukleon od razu
      const mode = 2 * Z > A + 2 ? 'p' : 'n';
      chain.push({ Z, A, half: 0, mode, known: false });
      Z += DECAY[mode].dZ; A += DECAY[mode].dA; continue;
    }
    if (n.half === Infinity) { chain.push({ Z, A, half: Infinity, mode: null, known: true }); break; }
    const modes = decayBranches(n.decay);   // gałęzie rozłączne: β z opóźnioną cząstką jest częścią β
    if (!modes.length) { chain.push({ Z, A, half: n.half, mode: null, known: true }); break; }
    const known = modes.filter(([, v]) => v != null && v > 0), unk = modes.filter(([, v]) => v == null);
    const list = [...known.map(([k, v]) => [k, v]), ...unk.map(([k]) => [k, known.length ? 1e-3 : 100])];
    let s = 0; for (const [, v] of list) s += v; let r = rng() * s, mode = list[0][0];
    if (r === 0) mode = list.reduce((b, x) => (x[1] > b[1] ? x : b))[0];   // rng() = 0 — tryb najczęstszy
    else for (const [k, v] of list) { r -= v; if (r <= 0) { mode = k; break; } }
    chain.push({ Z, A, half: n.half, mode, known: true });
    if (DECAY[mode].fission) break;
    Z += DECAY[mode].dZ; A += DECAY[mode].dA;
  }
  return chain;
}
export const mainChain = (table, Z, A, opts) => decayChain(table, Z, A, () => 0, opts);
