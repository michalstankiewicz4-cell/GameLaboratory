// Chemia roztworów (chem.js) — krok reakcji w jednej strefie roztworu — każda reguła osobno. M — naczynie (Mixture), z — strefa, St — krok: h (s), T
// (°C), TK (K), V (L), c(jon) (mol/L), stir, bubbling, ev, react(klucz, mol), Qr (J).
import { ENV } from './env.js';
import { dGat, K as Kdb } from './substances.js';
import { RG, SPECIES, SOLIDS, PPT, SOLUB, solubility, kspAt } from './species.js';
import { ETOH, nEt, solV, H2SO4L } from './solvents.js';
import { CATALYSTS, awH2SO4, DEHYDRATE, OXACID, GASES, QH, COUPLES, KIN, SKIP, REDOX_EQ } from './reactions.js';
import { addN, solveH, ethoxide, inventory, complexes } from './equilibrium.js';

// kompleksy i pH zależą od siebie (ligand NH₃ wiąże protony) — kilka przybliżeń z tłumieniem
export function speciate(_, z, St) {
  const { T, V } = St;
  solveH(z, T); for (let it = 0; it < 4; it++) { St.Qr += complexes(z, T, 0.5); solveH(z, T); }
  if (z.n.EtOH || z.n['EtO-']) { ethoxide(z); solveH(z, T); }
  // jod z jodkiem: I₂ + I⁻ ⇌ I₃⁻ (stała z bazy w temperaturze T): x = K·(a − x)(b − x)/V
  if (z.n.I2 || z.n['I3-']) {
    const Kt = Kdb('I2(aq) + I-(aq) -> I3-(aq)', T), a = (z.n.I2 || 0) + (z.n['I3-'] || 0), b = (z.n['I-'] || 0) + (z.n['I3-'] || 0);
    const B = Kt * (a + b) + V, x = Math.min(a, b, (B - Math.sqrt(Math.max(0, B * B - 4 * Kt * Kt * a * b))) / (2 * Kt));
    z.n['I3-'] = x; z.n.I2 = a - x; z.n['I-'] = b - x; for (const k of ['I3-', 'I2', 'I-']) if (z.n[k] < 1e-15) delete z.n[k];
  }
}

// redoks w roztworze: utleniacz pary o wyższym potencjale (przy tym pH) z reduktorem pary o niższym
export function redox(M, z, St) {
  const { h, T, TK, ev, react, V, c } = St;
  const pH = z.pH, avail = (o) => { let a = Infinity; for (const k in o) a = Math.min(a, (k === 'EtOH' ? (z.n.EtOH || 0) : (z.n[k] || 0)) / o[k]); return a === Infinity ? 0 : a; };
  for (const A of COUPLES) {
    if (A.gas) continue; const aOx = avail(A.ox); if (aOx <= 1e-13) continue;
    const EA = A.E - 0.0592 * A.m / A.n * pH;
    for (const B of COUPLES) {
      if (B === A || SKIP.has(`${A.id}|${B.id}`)) continue; const bRed = avail(B.red); if (bRed <= 1e-13) continue;
      const dE = EA - (B.E - 0.0592 * B.m / B.n * pH); if (dE < 0.05) continue;
      const kin = KIN[`${A.id}|${B.id}`];
      let e;
      if (kin) e = Math.min(aOx * A.n, bRed * B.n * 0.999, kin(z, c, TK) * V * h * A.n);   // prawo szybkości z literatury
      else {
        const k = 10 ** ((A.L + B.L) / 2) * (A.acid || B.acid ? z.h / (z.h + 0.01) : 1) * Math.exp(-50000 / RG * (1 / TK - 1 / 298.15)) * Math.min(1, dE / 0.15);
        // całkowanie wykładnicze: szybkie pary (jod z tiosiarczanem) zużywają się do końca w jednym kroku, wolne — liniowo
        e = Math.min(aOx * A.n * -Math.expm1(-k * (bRed / V) * h), bRed * B.n * -Math.expm1(-k * (aOx / V) * h * A.n / B.n));
      }
      if (e <= 1e-15) continue;
      for (const kk in A.ox) addN(z.n, kk, -e / A.n * A.ox[kk]); for (const kk in A.red) addN(z.n, kk, e / A.n * A.red[kk]);
      for (const kk in B.red) addN(z.n, kk, -e / B.n * B.red[kk]); for (const kk in B.ox) addN(z.n, kk, e / B.n * B.ox[kk]);
      if (B.gas === 'O2') { const o2 = e / B.n; ev.gasMol.O2 += o2; ev.gas += o2; M.total.O2 += o2; }
      St.Qr -= e * (A.dH / A.n - B.dH / B.n); react(`rx:${A.id}|${B.id}`, e / A.n); solveH(z, T);
      if (!REDOX_EQ[`rx:${A.id}|${B.id}`]) { const f = (o) => Object.keys(o).map((x) => (SPECIES[x] ? SPECIES[x].f : x)).join(' + '); REDOX_EQ[`rx:${A.id}|${B.id}`] = { eq: `${f(A.ox)} + ${B.gas ? '' : f(B.red)} → ${f(A.red) || 'H₂O'} + ${B.gas ? 'O₂↑' : f(B.ox)}`, name: `redoks: ΔE = ${dE.toFixed(2)} V`, nameEn: `redox: ΔE = ${dE.toFixed(2)} V`, dH: +(-(A.dH / A.n - B.dH / B.n) * -1 / 1000 * A.n).toFixed(1) }; }
    }
  }
}

// kataliza heterogeniczna i enzymatyczna (CATALYSTS): substrat rozkłada się na powierzchni ciała stałego
// (r = k·[S]·m, zawieszone ziarna działają mocniej) albo w enzymie (Michaelis–Menten, optimum, denaturacja)
export function catalysis(M, z, St) {
  const { h, T, TK, ev, react, c, C } = St;
  for (const [ck, C] of Object.entries(CATALYSTS)) {
    const s0 = z.n[C.sub]; if (!s0) continue; const m = (z.s[ck] || 0) + (z.sed[ck] || 0); if (m <= 0) continue;
    let r = 0;
    if (C.law === 'surface') { const g = m * SOLIDS[ck].M; r = C.k * Math.exp(-C.Ea / RG * (1 / TK - 1 / 298.15)) * c(C.sub) * g * (1 + 2 * (z.s[ck] || 0) / m); }
    else { const S0 = c(C.sub), act = Math.exp(-C.Ea / RG * (1 / TK - 1 / (C.Topt + 273.15))) * (T > C.Tden ? Math.exp(-(T - C.Tden) / 6) : 1); r = C.vmax * m * S0 / (C.Km + S0) * act; }
    const dn = Math.min(s0, r * h); if (dn <= 0) continue;
    addN(z.n, C.sub, -dn); for (const [p_, f] of Object.entries(C.out)) { if (p_ === 'O2') { ev.gasMol.O2 += dn * f; ev.gas += dn * f; M.total.O2 += dn * f; } }
    St.Qr += dn * -C.dH; react(C.key, dn);
  }
  // denaturacja enzymów w gorącu (nieodwracalna)
  for (const [ck, C] of Object.entries(CATALYSTS)) if (C.dead && T > C.Tden + 5) for (const o of [z.s, z.sed]) if (o[ck]) { const d = o[ck] * Math.min(1, 0.02 * Math.exp((T - C.Tden - 10) / 4) * h); addN(o, ck, -d); addN(o, C.dead, d); }
}

// kwas siarkowy(VI): cząsteczki dysocjują, gdy jest woda (ok. 3 cząsteczki wody na cząsteczkę kwasu); ciepło
// rozcieńczania z bazy (−95,3 kJ/mol) — dolewanie wody do stężonego kwasu grzeje
export function sulfuricAcid(_, z, St) {
  const { h, T, react } = St;
  const zVw = Math.max(0, z.V - nEt(z.n) / ETOH.molL - (z.n.H2SO4 || 0) * H2SO4L.molV - solV(z.n)), zW = zVw / 0.018015;
  if (z.n.H2SO4) {
    // woda poza objętością kwasu (cząsteczek i już zdysocjowanego — objętość roztworu się nie zmienia)
    const tot = z.n.H2SO4 + (z.n['SO42-'] || 0), wA = Math.max(0, z.V - nEt(z.n) / ETOH.molL - tot * H2SO4L.molV - solV(z.n)) / 0.018015;
    const target = tot * (1 - Math.min(1, wA / (3 * tot))), ex = z.n.H2SO4 - target;
    if (ex > 1e-12) { const dn = ex * Math.min(1, h / 0.5); addN(z.n, 'H2SO4', -dn); addN(z.n, 'SO42-', dn); St.Qr += dn * QH.H2SO4; react('H2SO4dil', dn); solveH(z, T); }
  }
  // aktywność wody: w roztworze kwasu siarkowego z tablicy a_w(% masowe H₂SO₄) (Robinson i Stokes), poza nim ≈ ułamek
  // molowy wody; w stężonym kwasie prawie zero — dlatego odbiera wodę hydratom i cukrowi
  const totA = (z.n.H2SO4 || 0) + (z.n.H2SO4 ? (z.n['SO42-'] || 0) : 0), wFree = zW, aW = totA > 0 ? awH2SO4(100 * totA * 98.08 / (totA * 98.08 + zW * 18.015 + 1e-12)) : 1;
  const acidX = z.n.H2SO4 ? z.n.H2SO4 / (z.n.H2SO4 + zW) : 0;
  Object.assign(St, { zVw, zW, wFree, aW, acidX });
}

// odwadnianie stężonym kwasem (DEHYDRATE): związki organiczne tracą wodę etapami (cukier → karmel → porowaty
// węgiel); woda z reakcji rozcieńcza kwas, ciepło z bazy — reakcja sama się grzeje (Arrhenius, powyżej ok. 50 °C
// szybkość ogranicza wnikanie kwasu); w wodzie cukier się rozpuszcza
export function dehydrate(_, z, St) {
  const { h, stir, TK, react, zW, acidX } = St;
  for (const o of [z.sed, z.s]) for (const [k, D] of Object.entries(DEHYDRATE)) {
    if (!o[k]) continue;
    if (D.sol && acidX < 0.3 && zW > 1e-3) { const dis = o[k] * Math.min(1, h / (8 / (1 + stir * 3))) * Math.min(1, zW * 0.018 / (o[k] * SOLIDS[k].M / 1000 / 2)); if (dis > 0) { addN(o, k, -dis); addN(z.n, D.sol, dis); St.Qr -= dis * D.dHsol; } }
    const arr = Math.min(D.cap, Math.exp(-D.Ea / RG * (1 / TK - 1 / 293.15))), r = Math.min(o[k] || 0, (o[k] || 0) * D.k * acidX ** D.order * arr * h);
    if (r > 0) { addN(o, k, -r); addN(z.sed, D.to, r * D.per); z.V += r * D.w * 0.018015; St.Qr += r * D.dH; react(D.key, D.first ? r : 0); }
  }
}

// gorący stężony kwas siarkowy utlenia węgiel (OXACID): C + 2 H₂SO₄ → CO₂ + 2 SO₂ + 2 H₂O (gazy pompują masę)
export function oxidizeByAcid(M, z, St) {
  const { h, T, TK, ev, react, acidX } = St;
  for (const [k, X] of Object.entries(OXACID)) {
    const n0 = z.sed[k] || 0; if (n0 <= 0 || !(z.n.H2SO4 > 0) || T < X.Tmin) continue;
    const r3 = Math.min(n0, z.n.H2SO4 / X.acid, n0 * X.k * acidX * Math.exp(-X.Ea / RG * (1 / TK - 1 / 393.15)) * h); if (r3 <= 0) continue;
    addN(z.sed, k, -r3); addN(z.n, 'H2SO4', -X.acid * r3); z.V += r3 * (X.water * 0.018015 - X.acid * H2SO4L.molV);
    for (const [g, f] of Object.entries(X.gas)) { ev.gasMol[g] = (ev.gasMol[g] || 0) + f * r3; ev.gas += f * r3; M.total[g] = (M.total[g] || 0) + f * r3; }
    St.Qr += r3 * -X.dH; react(X.key, r3);
  }
}

// hydraty: sól bezwodna przyłącza wodę, gdy aktywność wody przewyższa równowagową (z ΔG bazy), a stężony kwas
// odbiera ją hydratowi (niebieski siarczan miedzi bieleje w kwasie siarkowym)
export function hydrates(_, z, St) {
  const { h, T, react, wFree, aW } = St;
  for (const k in SOLIDS) {
    const H = SOLIDS[k].hyd; if (!H) continue; const aEq = H.aEq(T);
    for (const o of [z.s, z.sed]) {
      if (o[k] && aW > aEq && wFree > 1e-6) { const d = Math.min(o[k] * Math.min(1, h / 1.5), wFree / H.n * 0.5); addN(o, k, -d); addN(o, H.to, d); z.V = Math.max(0, z.V - d * H.n * 0.018015); St.Qr -= d * H.dH; react(k + 'hyd', d); }
      else if (o[H.to] && aW < aEq * 0.5 && z.V > 1e-7) { const d = o[H.to] * Math.min(1, h / 3); addN(o, H.to, -d); addN(o, k, d); z.V += d * H.n * 0.018015; St.Qr += d * H.dH; react(k + 'dehydA', d); }
    }
  }
}

// CO₂ w roztworze: rozpuszczalność z prawa Henry’ego (GASES: k_H i jego zależność od temperatury), nadmiar uchodzi
// bąblami (szybkość odgazowania — szacunek)
export function degasCO2(M, z, St) {
  const { h, T, TK, ev, react, V, c } = St;
  if (z.n.C) {
    const G = GASES.CO2, co2 = c('C') * z.a0, sat = G.kH * Math.exp(G.vH * (1 / TK - 1 / 298.15)), r = V * (3 * Math.max(0, co2 - sat * 1.05 * ENV.P) + 0.004 * co2), dn = Math.min(z.n.C * z.a0, r * h);
    if (dn > 0) { addN(z.n, 'C', -dn); ev.gasMol.CO2 += dn; ev.gas += dn; M.total.CO2 += dn; St.Qr -= dn * QH.CO2; if (co2 > sat) react('CO2', dn); solveH(z, T); }
  }
}

// wodorotlenki → tlenki (dehyd): gdy ΔrG(T) < 0, z szybkością Arrheniusa (Cu(OH)₂ czernieje na gorąco)
export function hydroxidesToOxides(_, z, St) {
  const { h, T, TK, react } = St;
  for (const [k, S] of Object.entries(SOLIDS)) {
    const D = S.dehyd; if (!D) continue; const n0 = (z.s[k] || 0) + (z.sed[k] || 0); if (n0 <= 0) continue;
    const g = dGat(D.rx, T); if (g == null || g >= 0) continue;
    const x = Math.min(1, Math.min(2, D.k80 * Math.exp(-D.Ea / RG * (1 / TK - 1 / 353.15))) * h);
    for (const o of [z.s, z.sed]) if (o[k]) { const d = o[k] * x; addN(o, k, -d); addN(o, D.to, d); react(D.to, d); }
  }
}

// tlenki zasadowe w kwasie (acid): MO + 2 H⁺ → M²⁺ + H₂O
export function oxidesInAcid(_, z, St) {
  const { h, T, V } = St;
  for (const [k, S] of Object.entries(SOLIDS)) {
    const A = S.acid; if (!A || z.h <= 1e-4) continue; const n0 = (z.s[k] || 0) + (z.sed[k] || 0); if (n0 <= 0) continue;
    const x = Math.min(1, A.k * z.h * h); let d = 0; for (const o of [z.s, z.sed]) if (o[k]) { const q = Math.min(o[k] * x, z.h * V * 0.4); addN(o, k, -q); d += q; } addN(z.n, A.ion, d); solveH(z, T);
  }
}

// osady z iloczynu rozpuszczalności
export function precipitates(_, z, St) {
  const { h, T, react, c } = St;
  for (const k of PPT) {
    const S = SOLIDS[k]; let iap = 1, nu = 0, lim = Infinity;
    for (const [ion, v] of Object.entries(S.ions)) { const ci = ion === 'OH-' ? z.oh : ion === 'CO32-' ? c('C') * z.a2 : c(ion); iap *= ci ** v; nu += v; if (ion !== 'OH-') lim = Math.min(lim, (z.n[ion === 'CO32-' ? 'C' : ion] || 0) / v); }
    const Ksp = kspAt(S, T), sat = iap / Ksp, solid = (z.s[k] || 0) + (z.sed[k] || 0);
    if (sat > 1.0001 && lim > 1e-12) {
      // OH⁻ nie jest liczony w molach — wynika z bilansu ładunków, więc wodorotlenek strąca się małymi krokami (pH spada razem z nim)
      const d = lim * (1 - sat ** (-1 / nu)) * Math.min(1, h / 0.15) * (S.ions['OH-'] ? 0.25 : 1);
      if (d > 0) { for (const [ion, v] of Object.entries(S.ions)) if (ion !== 'OH-') addN(z.n, ion === 'CO32-' ? 'C' : ion, -d * v); addN(z.s, k, d); react(k, d); St.Qr += d * (S.dHdis || 0); solveH(z, T); }
    } else if (sat < 0.9999 && solid > 0) {
      const d = Math.min(solid, solid * (1 - sat ** (1 / nu)) * Math.min(1, h / 6) + 1e-9);
      const fs = (z.s[k] || 0) / solid; addN(z.s, k, -d * fs); addN(z.sed, k, -d * (1 - fs));
      for (const [ion, v] of Object.entries(S.ions)) if (ion !== 'OH-') addN(z.n, ion === 'CO32-' ? 'C' : ion, d * v);
      react(k, -d); St.Qr -= d * (S.dHdis || 0); solveH(z, T);
    }
  }
}

// sole dobrze rozpuszczalne: krystalizacja i rozpuszczanie do rozpuszczalności z tablic (woda w krysztale hydratu
// zabiera wodę z roztworu albo ją oddaje)
export function salts(_, z, St) {
  const { h, stir, T, react, zVw } = St;
  const wKg = zVw;   // ≈ kg wody
  for (const k of SOLUB) {
    const S = SOLIDS[k], q = S.sol; let nd = Infinity; for (const ion in q.ions) nd = Math.min(nd, (z.n[ion] || 0) / q.ions[ion]);
    const sk = solubility(S, T), w = q.hyd * 0.018015 * sk, solid = (z.s[k] || 0) + (z.sed[k] || 0), ex = (nd - sk * wKg) / Math.max(0.05, 1 - w);
    let d = 0;
    if (ex > 1e-12 && (solid > 1e-9 || nd > 1.08 * sk * wKg)) d = ex * Math.min(1, h / (solid > 1e-9 ? 4 / (1 + stir * 2) : 15));   // bez zarodków — lekkie przesycenie
    else if (ex < 0 && solid > 0) d = -Math.min(solid, -ex * Math.min(1, h / (6 / (1 + stir * 4))));
    if (d > 0) { for (const ion in q.ions) addN(z.n, ion, -d * q.ions[ion]); addN(z.s, k, d); }
    else if (d < 0) { const fs = (z.s[k] || 0) / solid; addN(z.s, k, d * fs); addN(z.sed, k, d * (1 - fs)); for (const ion in q.ions) addN(z.n, ion, -d * q.ions[ion]); }
    if (d) { z.V = Math.max(0, z.V - d * q.hyd * 0.018015); St.Qr += d * S.dHdis; react(k + 'cr', d); solveH(z, T); }
  }
}

// opadanie zawiesiny i podnoszenie osadu przy mieszaniu i bąblach
export function settle(M, z, St) {
  const { h, stir, bubbling, V } = St;
  const Hl = Math.max(0.01, V / 1000 / Math.max(1e-4, M.area0 || 0.003)), agit = Math.min(1, stir + bubbling * 0.6);
  for (const k in z.s) { if (SOLIDS[k].foam) continue; const d = z.s[k] * Math.min(1, SOLIDS[k].settle * (1 - agit * 0.9) / Hl * h); addN(z.s, k, -d); addN(z.sed, k, d); }
  if (agit > 0.05) for (const k in z.sed) { if (k === 'Mg' || SOLIDS[k].foam) continue; const d = z.sed[k] * Math.min(1, agit * 0.25 * h); addN(z.sed, k, -d); addN(z.s, k, d); }
}

// kolejność jest częścią modelu: następna reguła widzi skład po poprzedniej
export const STEPS = [speciate, redox, catalysis, sulfuricAcid, dehydrate, oxidizeByAcid, hydrates, degasCO2, hydroxidesToOxides, oxidesInAcid, precipitates, salts, settle];
// reakcje w jednej strefie w kroku St.h; ciepło reakcji zbiera St.Qr (J)
export function reactZone(M, z, St) {
  const V = z.V; if (V <= 1e-8) return;
  St.V = V; St.c = (k) => (z.n[k] || 0) / V;
  for (const step of STEPS) step(M, z, St);
  z.inv = inventory(z);
}
