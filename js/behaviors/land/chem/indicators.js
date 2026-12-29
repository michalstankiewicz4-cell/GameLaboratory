// Chemia roztworów (chem.js) — barwy wskaźników i fluoresceiny zależne od pH.

// wskaźniki: fenoloftaleina (pKa 9,4 — malinowa forma) i uniwersalny (barwa z pH)
// fluoresceina: kation (437 nm, ε 53 000), obojętna (434, 11 000), anion (453/472, 29 000), dianion (490, 76 900) —
// Sjöback i in. 1995; pochłanianie w kanałach R, G, B — przybliżenie z położenia pasm
export function fluEps(pH) {
  const h = 10 ** -pH, w = [1, 10 ** -2.08 / h]; w.push(w[1] * 10 ** -4.31 / h); w.push(w[2] * 10 ** -6.43 / h); const s = w[0] + w[1] + w[2] + w[3];
  const E = [[0, 3000, 40000], [0, 800, 9000], [0, 6000, 24000], [0, 14000, 42000]];
  return [0, 1, 2].map((i) => E.reduce((a, e, j) => a + e[i] * w[j] / s, 0));
}
export function phpEps(pH) { const f = 1 / (1 + 10 ** (9.4 - pH)); return [250 * f, 30000 * f, 1500 * f]; }
// wskaźnik uniwersalny (typu Yamady) to mieszanina zwykłych wskaźników — każdy ma swoje pKa i barwy form kwasowej
// i zasadowej; barwa mieszaniny to suma ich absorbancji przy danym pH (udziały molowe w „molu” wskaźnika). Pochłanianie
// form w kanałach R, G, B oszacowane z położenia maksimum absorpcji (ε rzędu 10⁴ dm³·mol⁻¹·cm⁻¹)
export const UNIV_MIX = [
  // błękit tymolowy: czerwony (λ 544 nm) ⇄ żółty (430) przy pKa 1,65 i żółty ⇄ niebieski (596) przy pKa 8,9
  { x: 0.1, pKa: [1.65, 8.9], eps: [[800, 18000, 5000], [0, 1500, 14000], [16000, 8000, 1500]] },
  // czerwień metylowa: czerwona (520) ⇄ żółta (430), pKa 5,0
  { x: 0.25, pKa: [5.0], eps: [[1500, 22000, 7000], [0, 1800, 16000]] },
  // błękit bromotymolowy: żółty (430) ⇄ niebieski (617), pKa 7,1
  { x: 0.4, pKa: [7.1], eps: [[0, 2000, 15000], [22000, 7000, 1000]] },
  // fenoloftaleina: bezbarwna ⇄ malinowa (553), pKa 9,4
  { x: 0.25, pKa: [9.4], eps: [[0, 0, 0], [1000, 30000, 6000]] },
];
export function univEps(pH) {
  const A = [0, 0, 0], h = 10 ** -pH;
  for (const ind of UNIV_MIX) {
    // udziały form: kolejne odszczepienia protonu (f₀ ∝ hⁿ, f₁ ∝ hⁿ⁻¹·K₁, …)
    const Ks = ind.pKa.map((p) => 10 ** -p), w = [1]; for (let k = 0; k < Ks.length; k++) w.push(w[k] * Ks[k] / h);
    const sum = w.reduce((a, b) => a + b, 0);
    w.forEach((f, k) => { for (let c = 0; c < 3; c++) A[c] += ind.x * f / sum * ind.eps[k][c]; });
  }
  return A;
}
