// Chemia roztworów (chem.js) — reakcje jako dane: katalizatory, odwadnianie, utlenianie kwasem, zmydlanie, rozkład termiczny, pary redoks, równania
// do panelu.
import { rxn } from './substances.js';
import { RG, SOLIDS } from './species.js';

// katalizatory: substrat, prawo szybkości, produkty (na mol substratu) i ciepło z bazy. Stałe: MnO₂ — szacunek
// (zależy od rozdrobnienia proszku); katalaza w drożdżach — Km ok. 0,1 mol/dm³ (rząd wielkości z literatury), optimum
// ok. 37 °C, denaturacja powyżej ok. 45 °C
export const CATALYSTS = {
  MnO2: { sub: 'H2O2', law: 'surface', k: 0.01, Ea: 50000, out: { O2: 0.5 }, key: 'H2O2cat' },
  yeast: { sub: 'H2O2', law: 'enzyme', vmax: 0.002, Km: 0.1, Ea: 40000, Topt: 37, Tden: 45, dead: 'yeastDead', out: { O2: 0.5 }, key: 'H2O2cat' },
};
for (const C of Object.values(CATALYSTS)) C.dH = rxn('H2O2(aq) -> H2O(l) + 0.5 O2(g)').dH;
// aktywność wody nad roztworami kwasu siarkowego (25 °C) w funkcji % masowych — interpolacja logarytmu
export const AW_H2SO4 = [[0, 1], [10, 0.94], [20, 0.87], [30, 0.75], [40, 0.57], [50, 0.38], [60, 0.18], [70, 0.053], [80, 0.009], [90, 0.0006], [98, 0.00002]];
export function awH2SO4(w) { const t = AW_H2SO4; if (w <= 0) return 1; if (w >= t[t.length - 1][0]) return t[t.length - 1][1]; for (let i = 1; i < t.length; i++) if (w <= t[i][0]) { const f = (w - t[i - 1][0]) / (t[i][0] - t[i - 1][0]); return Math.exp(Math.log(t[i - 1][1]) + (Math.log(t[i][1]) - Math.log(t[i - 1][1])) * f); } return 1; }
// odwadnianie stężonym kwasem siarkowym (związki organiczne): kolejne etapy — produkt, woda oddana na mol, ile moli
// produktu, k i rząd względem ułamka kwasu, Ea (szacunki dopasowane do przebiegu węglowego węża), ciepło z bazy
export const DEHYDRATE = {
  C12H22O11: { to: 'caramel', per: 1, w: 4, k: 0.0015, order: 2, Ea: 80000, cap: 40, sol: 'Suc', key: 'sugarDehyd', first: true },
  caramel: { to: 'C', per: 12, w: 7, k: 0.004, order: 1, Ea: 80000, cap: 40, key: 'sugarDehyd' },
};
// utlenianie przez gorący stężony kwas siarkowy (szybkość — szacunek)
export const OXACID = { C: { rx: 'C(s) + 2 H2SO4(l) -> CO2(g) + 2 SO2(g) + 2 H2O(l)', acid: 2, water: 2, gas: { CO2: 1, SO2: 2 }, k: 0.004, Ea: 100000, Tmin: 80, key: 'Cox' } };
// gazy rozpuszczone: prawo Henry’ego (k_H w mol/(dm³·atm) w 25 °C, d ln k_H / d(1/T) w K — Sander 2015)
export const GASES = { CO2: { kH: 0.034, vH: 2400 } };
// zmydlanie estrów z warstwy organicznej jonami OH⁻ z wody (reakcja na granicy faz): ester + n OH⁻ → produkty w wodzie.
// Szybkość r = k(T)·[ester]·[OH⁻]·(objętość obu cieczy)·kontakt; k — olej spożywczy z NaOH w 60 °C, 0,0125 dm³/(mol·min)
// przy mocnym mieszaniu (Lestari i in., kinetyka zmydlania oleju), zależność od temperatury: Ea ≈ 41 kJ/mol (zmydlanie
// octanu etylu); kontakt — emulsja (wstrząśnięcie, mieszanie) albo spokojna granica faz (pole powierzchni względem
// emulsji o kroplach ok. 0,1 mm — szacunek). Ciepło na grupę estrową — z danych zmydlania octanu etylu (wzorcowy ester)
// kwas oleinowy (pojedyncze cząsteczki): Ka = 1,26·10⁻⁵ — długołańcuchowy kwas tłuszczowy (kwas mirystynowy, Robb 1966)
export const KOLE = 1.26e-5;
export const SAPONIFY = {
  TG: { n: 3, out: { Gly: 1, 'Ole-': 3 }, k60: 0.0125 / 60, Ea: 41000, key: 'sap', dH: 3 * rxn('CH3COOC2H5(l) + OH-(aq) -> CH3COO-(aq) + C2H5OH(l)').dH },
};
// ciepła reakcji z bazy (J/mol)
export const QH = {
  H2O2: -rxn('H2O2(aq) -> H2O(l) + 0.5 O2(g)').dH, Mg: -rxn('Mg(s) + 2 H+(aq) -> Mg2+(aq) + H2(g)').dH, NaHCO3: rxn('NaHCO3(s) -> Na+(aq) + HCO3-(aq)').dH,
  IOX: -rxn('H2O2(aq) + 2 H+(aq) + 3 I-(aq) -> I3-(aq) + 2 H2O(l)').dH, H2SO4: -rxn('H2SO4(l) -> 2 H+(aq) + SO42-(aq)').dH, Suc: rxn('C12H22O11(s) -> C12H22O11(aq)').dH, Dehyd: -rxn('C12H22O11(s) -> 12 C(s) + 11 H2O(l)').dH, Cox: rxn('C(s) + 2 H2SO4(l) -> CO2(g) + 2 SO2(g) + 2 H2O(l)').dH,
  CO2: rxn('HCO3-(aq) + H+(aq) -> CO2(g) + H2O(l)').dH, NEUT: -rxn('H+(aq) + OH-(aq) -> H2O(l)').dH, Na2CO3: rxn('Na2CO3(s) -> 2 Na+(aq) + CO32-(aq)').dH,
};
DEHYDRATE.C12H22O11.dH = QH.Dehyd * 4 / 11; DEHYDRATE.C12H22O11.dHsol = QH.Suc; DEHYDRATE.caramel.dH = QH.Dehyd * 7 / 11;
for (const X of Object.values(OXACID)) X.dH = rxn(X.rx).dH;
// rozkład termiczny ciał stałych: zachodzi, gdy ΔrG(T) < 0, szybkość rośnie z nadwyżką temperatury
export const DECOMP = {
  NaHCO3: { rx: '2 NaHCO3(s) -> Na2CO3(s) + H2O(g) + CO2(g)', per: 2, out: { Na2CO3: 0.5 }, gas: { CO2: 0.5, H2O: 0.5 }, key: 'NaHCO3dec' },
  'CuSO4·5H2O': { rx: 'CuSO4·5H2O(s) -> CuSO4(s) + 5 H2O(g)', per: 1, out: { CuSO4: 1 }, gas: { H2O: 5 }, key: 'CuSO4dehyd' },
};

// pary redoks w roztworze (zapis redukcji, E° w V; m — H⁺ w półreakcji, L — szybkość: log k w M⁻¹·s⁻¹ dla pary to średnia L)
// Utleniacz z pary o wyższym potencjale (przy danym pH: E = E° − 0,0592·m/n·pH) utlenia reduktor pary o niższym.
// Protony nie są liczone osobno — wynikają z bilansu ładunków (MnO₄⁻ → Mn²⁺ sam zakwasza albo zużywa kwas).
export const COUPLES = [
  { id: 'MnO4', ox: { 'MnO4-': 1 }, red: { 'Mn2+': 1 }, n: 5, E: 1.51, m: 8, L: 2, acid: true, db: 'MnO4-(aq) + 8 H+(aq) -> Mn2+(aq) + 4 H2O(l)' },
  { id: 'Cr2O7', ox: { 'Cr2O72-': 1 }, red: { 'Cr3+': 2 }, n: 6, E: 1.33, m: 14, L: -1.5, acid: true, db: 'Cr2O72-(aq) + 14 H+(aq) -> 2 Cr3+(aq) + 7 H2O(l)' },
  { id: 'H2O2ox', ox: { H2O2: 1 }, red: {}, n: 2, E: 1.78, m: 2, L: 0, db: 'H2O2(aq) + 2 H+(aq) -> 2 H2O(l)' },
  { id: 'Fe3', ox: { 'Fe3+': 1 }, red: { 'Fe2+': 1 }, n: 1, E: 0.77, m: 0, L: 2, db: 'Fe3+(aq) -> Fe2+(aq)' },
  { id: 'O2H2O2', ox: {}, gas: 'O2', red: { H2O2: 1 }, n: 2, E: 0.695, m: 2, L: 1, db: 'O2(g) + 2 H+(aq) -> H2O2(aq)' },
  { id: 'I3', ox: { 'I3-': 1 }, red: { 'I-': 3 }, n: 2, E: 0.536, m: 0, L: 3, db: 'I3-(aq) -> 3 I-(aq)' },
  { id: 'AcH', ox: { AcH: 1 }, red: { EtOH: 1 }, n: 2, E: 0.19, m: 2, L: -2, db: 'CH3CHO(aq) + 2 H+(aq) -> C2H5OH(l)' },
  // tiosiarczan z jodem reaguje praktycznie natychmiast (stąd duże L) — na tym opiera się miareczkowanie jodometryczne i reakcja zegarowa
  { id: 'S4O6', ox: { 'S4O62-': 1 }, red: { 'S2O32-': 2 }, n: 2, E: 0.08, m: 0, L: 9, db: 'S4O62-(aq) -> 2 S2O32-(aq)' },
];
// kinetyka z literatury dla par, dla których jest zmierzona (zamiast szacunku z ruchliwości L): szybkość utleniacza
// w mol/(dm³·s) z prawa szybkości; z — strefa, c(k) — stężenie, h — [H⁺]
//  • H₂O₂ + I⁻ (Harcourt–Esson, Liebhafsky): r = (k₁ + k₂[H⁺])·[H₂O₂][I⁻], k₁ = 0,0115 M⁻¹·s⁻¹, k₂ = 0,173 M⁻²·s⁻¹,
//    Ea ≈ 56 kJ/mol — w obojętnym jod powstaje wolno, w kwasie szybciej; w zasadowym H₂O₂ od razu redukuje go z powrotem
//    do jodku z wydzieleniem tlenu (para I₃⁻ | O₂/H₂O₂) — tak jodek katalizuje rozkład nadtlenku (pasta dla słonia);
//  • H₂O₂ + S₂O₃²⁻: pomijalnie wolna w czasie pokazów (na tym opiera się reakcja zegarowa).
export const KIN = {
  'H2O2ox|I3': (z, c, TK) => (0.0115 + 0.173 * z.h) * Math.exp(-56000 / RG * (1 / TK - 1 / 298.15)) * c('H2O2') * c('I-'),
  'H2O2ox|S4O6': () => 0,
};
// para z samą sobą (H₂O₂ jako utleniacz i reduktor — dysproporcjonowanie) zachodzi tylko z katalizatorem (CATALYSTS)
export const SKIP = new Set(['H2O2ox|O2H2O2']);
for (const C of COUPLES) C.dH = rxn(C.db).dH;
export const REDOX_EQ = {};

// równania do panelu „Reakcje” (klucz zdarzenia → zapis jonowy i cząsteczkowy)
export const EQUATIONS = {
  H2O2cat: { eq: '2 H₂O₂ → 2 H₂O + O₂↑', name: 'rozkład nadtlenku wodoru (MnO₂ albo katalaza z drożdży)', nameEn: 'decomposition of hydrogen peroxide (MnO₂ or yeast catalase)', dH: -98.2 },
  CaCO3: { eq: 'Ca²⁺ + CO₃²⁻ ⇄ CaCO₃↓', name: 'mętnienie wody wapiennej (z nadmiarem CO₂ osad znika: Ca(HCO₃)₂)', nameEn: 'limewater turns milky (with excess CO₂ it clears: Ca(HCO₃)₂)' },
  H2O2: { eq: '2 H₂O₂ → 2 H₂O + O₂↑', cat: 'I⁻', name: 'rozkład nadtlenku wodoru (katalizator: jodek)', nameEn: 'decomposition of hydrogen peroxide (iodide catalyst)', dH: -98.2 },
  Mg: { eq: 'Mg + 2 H⁺ → Mg²⁺ + H₂↑', name: 'magnez wypiera wodór z kwasu', nameEn: 'magnesium displaces hydrogen from the acid', dH: -467 },
  CO2: { eq: 'HCO₃⁻ + H⁺ → H₂O + CO₂↑', name: 'wodorowęglan z kwasem — wydziela się dwutlenek węgla', nameEn: 'bicarbonate with acid — carbon dioxide is released', dH: 12 },
  CuO: { eq: 'Cu(OH)₂ → CuO + H₂O', name: 'rozkład wodorotlenku miedzi(II) na gorąco', nameEn: 'copper(II) hydroxide decomposes when hot', dH: 9 },
  AgCl: { eq: 'Ag⁺ + Cl⁻ → AgCl↓', name: 'strącanie chlorku srebra', nameEn: 'precipitation of silver chloride' },
  AgI: { eq: 'Ag⁺ + I⁻ → AgI↓', name: 'strącanie jodku srebra', nameEn: 'precipitation of silver iodide' },
  PbI2: { eq: 'Pb²⁺ + 2 I⁻ ⇄ PbI₂↓', name: 'jodek ołowiu(II) — „złoty deszcz”', nameEn: 'lead(II) iodide — “golden rain”' },
  PbCl2: { eq: 'Pb²⁺ + 2 Cl⁻ ⇄ PbCl₂↓', name: 'strącanie chlorku ołowiu(II)', nameEn: 'precipitation of lead(II) chloride' },
  'Cu(OH)2': { eq: 'Cu²⁺ + 2 OH⁻ → Cu(OH)₂↓', name: 'strącanie wodorotlenku miedzi(II)', nameEn: 'precipitation of copper(II) hydroxide' },
  'Mg(OH)2': { eq: 'Mg²⁺ + 2 OH⁻ → Mg(OH)₂↓', name: 'strącanie wodorotlenku magnezu', nameEn: 'precipitation of magnesium hydroxide' },
  'Fe(OH)3': { eq: 'Fe³⁺ + 3 OH⁻ → Fe(OH)₃↓', name: 'strącanie wodorotlenku żelaza(III)', nameEn: 'precipitation of iron(III) hydroxide' },
  'Pb(OH)2': { eq: 'Pb²⁺ + 2 OH⁻ → Pb(OH)₂↓', name: 'strącanie wodorotlenku ołowiu(II)', nameEn: 'precipitation of lead(II) hydroxide' },
  Ag2O: { eq: '2 Ag⁺ + 2 OH⁻ → Ag₂O↓ + H₂O', name: 'strącanie tlenku srebra', nameEn: 'precipitation of silver oxide' },
};
EQUATIONS.sap = { eq: 'C₃H₅(OOCC₁₇H₃₃)₃ + 3 OH⁻ → C₃H₅(OH)₃ + 3 C₁₇H₃₃COO⁻', name: 'zmydlanie oleju (mydło i glicerol)', nameEn: 'saponification of oil (soap and glycerol)', dH: +(SAPONIFY.TG.dH / 1000).toFixed(1) };
EQUATIONS.IOX = { eq: 'H₂O₂ + 2 H⁺ + 3 I⁻ → I₃⁻ + 2 H₂O', name: 'utlenianie jodku w kwasie (Harcourt–Esson)', nameEn: 'iodide oxidised in acid (Harcourt–Esson)', dH: +(rxn('H2O2(aq) + 2 H+(aq) + 3 I-(aq) -> I3-(aq) + 2 H2O(l)').dH / 1000).toFixed(1) };
EQUATIONS['CuSO4·5H2Ocr'] = { eq: 'Cu²⁺ + SO₄²⁻ + 5 H₂O → CuSO₄·5H₂O↓', name: 'krystalizacja (rozpuszczalność z tablic)', nameEn: 'crystallisation (solubility from tables)', dH: +(-SOLIDS['CuSO4·5H2O'].dHdis / 1000).toFixed(1) };
EQUATIONS.KNO3cr = { eq: 'K⁺ + NO₃⁻ → KNO₃↓', name: 'krystalizacja (rozpuszczalność z tablic)', nameEn: 'crystallisation (solubility from tables)', dH: +(-SOLIDS.KNO3.dHdis / 1000).toFixed(1) };
EQUATIONS.CuSO4hyd = { eq: 'CuSO₄ + 5 H₂O → CuSO₄·5H₂O', name: 'hydratacja — biały proszek niebieszczeje', nameEn: 'hydration — white powder turns blue', dH: +(SOLIDS.CuSO4.hyd.dH / 1000).toFixed(1) };
EQUATIONS.CuSO4dehyd = { eq: 'CuSO₄·5H₂O → CuSO₄ + 5 H₂O↑', name: 'prażenie — utrata wody krystalizacyjnej', nameEn: 'roasting — loss of water of crystallisation', dH: +(rxn(DECOMP['CuSO4·5H2O'].rx).dH / 1000).toFixed(1) };
EQUATIONS.H2SO4dil = { eq: 'H₂SO₄ → 2 H⁺ + SO₄²⁻', name: 'rozcieńczanie kwasu siarkowego — silnie grzeje', nameEn: 'diluting sulfuric acid — strongly exothermic' };
EQUATIONS.sugarDehyd = { eq: 'C₁₂H₂₂O₁₁ → 12 C + 11 H₂O', cat: 'H₂SO₄', name: 'odwodnienie cukru stężonym kwasem siarkowym (karmel, potem węgiel)', nameEn: 'sugar dehydrated by concentrated sulfuric acid (caramel, then carbon)' };
EQUATIONS.Cox = { eq: 'C + 2 H₂SO₄ → CO₂↑ + 2 SO₂↑ + 2 H₂O', name: 'gorący węgiel utleniany kwasem — gazy pompują masę', nameEn: 'hot carbon oxidised by the acid — gases puff up the mass' };
EQUATIONS.NaHCO3dec = { eq: '2 NaHCO₃ → Na₂CO₃ + H₂O + CO₂↑', name: 'rozkład termiczny sody oczyszczonej', nameEn: 'thermal decomposition of baking soda' };
// ΔH w panelu — z bazy substancji (kJ na mol substancji z pierwszej pozycji klucza)
{ const DB = { H2O2cat: ['H2O2(aq) -> H2O(l) + 0.5 O2(g)'], H2O2: ['H2O2(aq) -> H2O(l) + 0.5 O2(g)'], Mg: ['Mg(s) + 2 H+(aq) -> Mg2+(aq) + H2(g)'], CO2: ['HCO3-(aq) + H+(aq) -> CO2(g) + H2O(l)'], CuO: ['Cu(OH)2(s) -> CuO(s) + H2O(l)'], NaHCO3dec: ['NaHCO3(s) -> 0.5 Na2CO3(s) + 0.5 H2O(g) + 0.5 CO2(g)'], H2SO4dil: ['H2SO4(l) -> 2 H+(aq) + SO42-(aq)'], sugarDehyd: ['C12H22O11(s) -> 12 C(s) + 11 H2O(l)'], Cox: ['C(s) + 2 H2SO4(l) -> CO2(g) + 2 SO2(g) + 2 H2O(l)'] };
  for (const k in DB) EQUATIONS[k].dH = +(rxn(DB[k][0]).dH / 1000).toFixed(1);
  for (const k in SOLIDS) if (SOLIDS[k].dHdis && EQUATIONS[k]) EQUATIONS[k].dH = +(-SOLIDS[k].dHdis / 1000).toFixed(1); }
export const NEUTRAL = { eq: 'H⁺ + OH⁻ → H₂O', name: 'zobojętnianie', nameEn: 'neutralisation', dH: +(rxn('H+(aq) + OH-(aq) -> H2O(l)').dH / 1000).toFixed(1) };
export const FESCN = { eq: 'Fe³⁺ + SCN⁻ ⇄ [Fe(SCN)]²⁺', name: 'krwistoczerwony kompleks żelaza(III)', nameEn: 'blood-red iron(III) complex' };
