// Chemia roztworów (chem.js) — rozpuszczalniki i warstwy organiczne: etanol, kwas siarkowy, heksan i inne ciecze, paliwa, prężności par, wrzenie.
import { ENV } from './env.js';
import { RG, P0, SPECIES } from './species.js';

/* ---------------- rozpuszczalniki: woda i etanol ---------------- */
// etanol: 0,789 kg/L → 17,13 mol/L, cp 2440 J/(kg·K), parowanie 38,6 kJ/mol; woda: 40,7 kJ/mol (prężność par wody liczona
// jak dotąd wzorem dopasowanym do tego laboratorium, etanolu — z Clausiusa–Clapeyrona od wrzenia 351,4 K)
export const ETOH = { molL: 17.13, M: 0.04607, cp: 2440, Lv: 38600, Tb: 351.44 };
// etanolan w roztworze z wodą: C₂H₅OH + OH⁻ ⇄ C₂H₅O⁻ + H₂O, K = [EtO⁻][H₂O]/([OH⁻][EtOH]) = 10^(15,74 − 15,93) ≈ 0,65
// (25 °C, stężenia molowe; Ballinger i Long, J. Am. Chem. Soc. 82, 795, 1960) — w etanolu 96 % większość zasady to
// etanolan, po dolaniu wody przechodzi w wodorotlenek i etanol
export const ETO = { K: 0.65 };
export const nEt = (o) => (o.EtOH || 0) + (o['EtO-'] || 0);   // etanol razem z etanolanem (objętość)
// objętość substancji rozpuszczonych o znanej objętości molowej (mydło, glicerol) — nie jest wodą
export const solV = (o) => { let v = 0; for (const k in o) { const sp = SPECIES[k]; if (sp && sp.vol) v += o[k] * sp.vol; } return v; };
// kwas siarkowy(VI) stężony: 1,84 kg/L → 0,0533 L/mol, cp 138,9 J/(mol·K)
export const H2SO4L = { molV: 0.0533, cp: 138.9 };
// heksan — druga, niemieszająca się z wodą ciecz (warstwa organiczna na wodzie): gęstość 655 kg/m³, M = 86,18 g/mol,
// ΔvapH = 28,85 kJ/mol w Tb = 341,9 K; jod przechodzi do niego ze współczynnikiem podziału K_D = [I₂]heksan/[I₂]woda = 26
// (25 °C, J. Chem. Educ. 55, 795, 1978); jod w heksanie fioletowy (ε ≈ 950 dm³·mol⁻¹·cm⁻¹ przy 520 nm)
export const HEX = { M: 0.08618, rho: 0.655, molL: 7.60, cp: 195.6, Lv: 28850, Tb: 341.9, KD: 26, epsI2: [180, 950, 380] };
// ciecze niemieszające się z wodą (warstwy): między sobą mieszają się dowolnie, więc w naczyniu są co najwyżej dwie
// warstwy organiczne — nad wodą i pod nią (gęstość warstwy ze składu); stykające się warstwy organiczne zlewają się.
// M (kg/mol), rho (kg/L), cp (J/(mol·K)), Tb (K), Lv — ciepło parowania (J/mol), ps25 — prężność w 25 °C (Pa; razem z Tb
// wyznacza nachylenie Clausiusa–Clapeyrona; bez niej — z Lv), nonvol — nielotna, D — dyfuzja par w powietrzu (cm²/s:
// strumień parowania ∝ D^(2/3), jak dla wody), kd — współczynnik podziału jodu [I₂]org/[I₂]woda (heksan zmierzony;
// pozostałe z rozpuszczalności jodu: S_org·ρ / S_woda, S_woda = 0,34 g/kg — CRC; dla heksanu daje 25, zgodnie z pomiarem),
// fuel — klucz w FUELS, air — klucz w powietrzu pracowni, A — pochłanianie własne (na cm, R, G, B)
export const ORG = {
  C6H14: { name: 'heksan', nameEn: 'hexane', f: 'C₆H₁₄', M: 0.08618, rho: 0.655, cp: 195.6, Tb: 341.9, Lv: 28850, D: 0.0732, kd: 26, fuel: 'C6H14', air: 'C6H14' },
  // nafta — mieszanina węglowodorów C9–C16; model: n-dodekan (CRC: ΔvapH 61,5 kJ/mol w 25 °C, prężność 18 Pa,
  // wrzenie 216 °C); jod — rozpuszczalność jak w n-heptanie (17,3 g/kg, najdłuższy n-alkan w tablicy CRC)
  C12H26: { name: 'nafta (n-dodekan)', nameEn: 'kerosene (n-dodecane)', f: 'C₁₂H₂₆', M: 0.17034, rho: 0.750, cp: 375.8, Tb: 489.5, Lv: 61500, ps25: 18, D: 0.053, kd: 17.3 * 0.750 / 0.34, fuel: 'C12H26', air: 'kero' },
  // olej parafinowy (ciekła parafina, alkany C16–C20, gęstość 0,83–0,86): nielotny; jod jak w n-heptanie
  PAR: { name: 'olej parafinowy', nameEn: 'paraffin oil', f: 'CₙH₂ₙ₊₂ (C₁₆–C₂₀)', M: 0.24, rho: 0.850, cp: 0.24 * 2200, nonvol: true, kd: 17.3 * 0.850 / 0.34 },
  // olej roślinny — model: trioleinian glicerolu (C₅₇H₁₀₄O₆), gęstość 0,915, cp ≈ 1,97 kJ/(kg·K); nielotny; brak danych
  // o rozpuszczalności jodu (jod przyłącza się do wiązań podwójnych) — bez podziału jodu; barwa jasnożółta (szacunek)
  TG: { name: 'olej roślinny (trioleinian glicerolu)', nameEn: 'vegetable oil (glyceryl trioleate)', f: 'C₅₇H₁₀₄O₆', M: 0.8854, rho: 0.915, cp: 0.8854 * 1970, nonvol: true, kd: 0, A: [0.002, 0.012, 0.09], fuel: 'TG' },
  // dichlorometan: cięższy od wody (warstwa pod wodą), wrze w 39,6 °C; jod 58,6 g/L
  // dichlorometan rozpuszcza się w wodzie: 13 g/L (sw — mol/L; temperatura pominięta), rozpuszczony — gatunek DCM
  CH2Cl2: { name: 'dichlorometan', nameEn: 'dichloromethane', f: 'CH₂Cl₂', M: 0.08493, rho: 1.326, cp: 101.2, Tb: 312.8, Lv: 28060, D: 0.101, kd: 58.6 / 0.34, air: 'DCM', sw: 13 / 84.93, aq: 'DCM' },
  // kwas oleinowy (z mydła i kwasu): gęstość 0,89, topnieje w 13–14 °C, w wodzie praktycznie nierozpuszczalny; nielotny
  HOle: { name: 'kwas oleinowy', nameEn: 'oleic acid', f: 'C₁₇H₃₃COOH', M: 0.28246, rho: 0.89, cp: 577, nonvol: true, kd: 0 },
};
for (const k in ORG) { const o = ORG[k]; o.molL = o.rho / o.M; o.Lp = o.nonvol ? 0 : o.ps25 ? RG * Math.log(P0 / o.ps25) / (1 / 298.15 - 1 / o.Tb) : o.Lv; }
// prężność par czystej cieczy (atm)
export const psOrg = (k, T) => { const o = ORG[k]; return o.nonvol ? 0 : Math.exp(o.Lp / RG * (1 / o.Tb - 1 / (T + 273.15))); };
export const orgMolV = (b) => { let V = 0; for (const k in b.n) if (ORG[k]) V += b.n[k] / ORG[k].molL; return V; };
export const orgRho = (b) => { let m = 0; for (const k in b.n) if (ORG[k]) m += b.n[k] * ORG[k].M; return b.V > 0 ? m / b.V : 1; };
// współczynnik podziału jodu warstwy: średnia ważona udziałami objętościowymi rozpuszczalników
export const orgKD = (b) => { let s = 0; for (const k in b.n) if (ORG[k]) s += b.n[k] / ORG[k].molL * ORG[k].kd; return b.V > 0 ? s / b.V : 0; };
export const orgCap = (b) => { let c = 0; for (const k in b.n) if (ORG[k]) c += b.n[k] * ORG[k].cp; return c; };
export const orgX = (b) => { let n = 0; for (const k in b.n) if (ORG[k]) n += b.n[k]; return n; };
// prężności składników warstwy (Raoult: x_i·p_i°)
export const orgP = (b, T) => { const n = orgX(b), o = {}; for (const k in b.n) if (ORG[k] && !ORG[k].nonvol && n > 0) o[k] = b.n[k] / n * psOrg(k, T); return o; };
// ciecze palne: dolna granica wybuchowości par (% obj.), szybkość spalania z powierzchni m'' = m∞·(1 − e^(−kβ·D))
// (Babrauskas, SFPE Handbook: etanol 0,015 kg/(m²·s), heksan 0,074 kg/(m²·s), kβ = 1,9 m⁻¹), ciepło spalania z bazy
export const FUELS = {
  EtOH: { name: 'etanol', nameEn: 'ethanol', lfl: 0.033, m: 0.015, kb: Infinity, M: 0.04607, Lv: 38600, rx: 'C2H5OH(l) + 3 O2(g) -> 2 CO2(g) + 3 H2O(l)', o2: 3, co2: 2, flame: [0.35, 0.5, 1.0] },
  C6H14: { name: 'heksan', nameEn: 'hexane', lfl: 0.011, m: 0.074, kb: 1.9, M: 0.08618, Lv: 28850, rx: 'C6H14(l) + 9.5 O2(g) -> 6 CO2(g) + 7 H2O(l)', o2: 9.5, co2: 6, flame: [1.0, 0.62, 0.22] },
  // olej roślinny: pary palne dopiero od temperatury zapłonu (olej sojowy 282 °C), sam zapala się w 445 °C (samozapłon;
  // NOAA CAMEO, USCG 1999); pali się 0,014 kg/(m²·s) (NIST: 39 g oleju kukurydzianego w patelni 20 cm w 87 s);
  // ciepło spalania trioleinianu 35 100 kJ/mol (NIST). Pary oleju to w dużej części produkty rozkładu — prężności
  // nie liczymy: poniżej temperatury zapłonu par palnych nie ma, powyżej — wystarcza do palenia (lfl umowne)
  TG: { name: 'olej roślinny', nameEn: 'vegetable oil', lfl: 0.01, fp: 282, ait: 445, Lg: 1.5e6, m: 0.014, kb: Infinity, M: 0.8854, dHc: 35099.6e3, rx: 'C57H104O6(l) + 80 O2(g) -> 57 CO2(g) + 52 H2O(l)', o2: 80, co2: 57, flame: [1.0, 0.55, 0.18] },
  // nafta: 0,039 kg/(m²·s), kβ = 3,5 m⁻¹ (Babrauskas), granica wybuchowości n-dodekanu 0,6 %
  C12H26: { name: 'nafta', nameEn: 'kerosene', lfl: 0.006, m: 0.039, kb: 3.5, M: 0.17034, Lv: 61500, rx: 'C12H26(l) + 18.5 O2(g) -> 12 CO2(g) + 13 H2O(l)', o2: 18.5, co2: 12, flame: [1.0, 0.58, 0.2] },
};
export const psHex = (T) => Math.exp(HEX.Lv / RG * (1 / HEX.Tb - 1 / (T + 273.15)));   // atm
// pojemność cieplna cieczy (J/K): woda + etanol + niezdysocjowany kwas siarkowy (V w L, n w molach)
export function capOf(V, n) { const nE = nEt(n), nS = n.H2SO4 || 0, Vw = Math.max(0, V - Math.min(V, nE / ETOH.molL) - nS * H2SO4L.molV - solV(n)); return Vw * 4180 + nE * ETOH.M * ETOH.cp + nS * H2SO4L.cp; }
export const LV_W = 40700;
export const psW = (T) => Math.exp(LV_W / RG * (1 / 373.15 - 1 / (T + 273.15)));   // atm
// prężność pary wodnej nasyconej (atm) — równanie Antoine'a (NIST: log₁₀(p/bar) = 4,6543 − 1435,264/(T − 64,848),
// 256–373 K; Bridgeman i Aldrich 1964): 0,023 atm w 20 °C, 1 atm w 100 °C
export const psAnt = (T) => 10 ** (4.6543 - 1435.264 / (T + 273.15 - 64.848)) / 1.01325;
export const psE = (T) => Math.exp(ETOH.Lv / RG * (1 / ETOH.Tb - 1 / (T + 273.15)));   // atm
// współczynniki aktywności (van Laar, woda–etanol: A₁₂ = 1,6798 dla etanolu, A₂₁ = 0,9227 dla wody)
export function gammas(xe) {
  const xw = 1 - xe, A = 1.6798, B = 0.9227, d = A * xe + B * xw;
  return d > 0 ? { e: Math.exp(A * (B * xw / d) ** 2), w: Math.exp(B * (A * xe / d) ** 2) } : { e: Math.exp(A), w: 1 };
}
// temperatura wrzenia (pęcherzyka) mieszaniny o ułamku molowym etanolu xe i skład pary yE (ułamek molowy etanolu)
// xs — ułamek molowy substancji rozpuszczonych (jony, cząsteczki, kwas siarkowy) w cieczy: obniżają prężność par
// rozpuszczalników (prawo Raoulta), więc podnoszą temperaturę wrzenia (sól — o ułamki stopnia, stężony kwas siarkowy —
// o setki stopni; woda z reakcji ją obniża)
export function bubble(xe, xs = 0) {
  const k = 1 - Math.min(0.999, Math.max(0, xs));
  const g = gammas(xe); let lo = -60, hi = 400;   // ciśnienie pracowni ENV.P (atm)
  for (let i = 0; i < 46; i++) { const m = (lo + hi) / 2, P = k * ((1 - xe) * g.w * psW(m) + xe * g.e * psE(m)); if (P > ENV.P) hi = m; else lo = m; }
  const T = (lo + hi) / 2; return { T, ye: Math.min(1, k * xe * g.e * psE(T) / ENV.P) };
}
