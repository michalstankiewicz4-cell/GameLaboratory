// Chemia roztworów (chem.js) — jony i cząsteczki w roztworze (SPECIES), ciała stałe i osady (SOLIDS), rozpuszczalność — dane dla chem.js.
import { rxn, kAt, dGat, K as Kdb } from './substances.js';

export const RG = 8.314, P0 = 101325;   // J/(mol·K), Pa

// ε w L/(mol·cm) w trzech pasmach (czerwone ~620 nm, zielone ~540 nm, niebieskie ~450 nm)
export const SPECIES = {
  'Na+': { z: 1, M: 22.99, f: 'Na⁺', name: 'kation sodu', nameEn: 'sodium ion' },
  'K+': { z: 1, M: 39.1, f: 'K⁺', name: 'kation potasu', nameEn: 'potassium ion' },
  'Zn2+': { z: 2, M: 65.38, f: 'Zn²⁺', name: 'kation cynku', nameEn: 'zinc ion' },
  'Fe2+': { z: 2, M: 55.85, f: 'Fe²⁺', name: 'kation żelaza(II)', nameEn: 'iron(II) ion', eps: [1.2, 0.15, 0.4] },
  'Al3+': { z: 3, M: 26.98, f: 'Al³⁺', name: 'kation glinu', nameEn: 'aluminium ion' },
  'Li+': { z: 1, M: 6.94, f: 'Li⁺', name: 'kation litu', nameEn: 'lithium ion' },
  'Ag+': { z: 1, M: 107.87, f: 'Ag⁺', name: 'kation srebra', nameEn: 'silver ion' },
  'Pb2+': { z: 2, M: 207.2, f: 'Pb²⁺', name: 'kation ołowiu(II)', nameEn: 'lead(II) ion' },
  'Cu2+': { z: 2, M: 63.55, f: 'Cu²⁺', name: 'kation miedzi(II)', nameEn: 'copper(II) ion', eps: [8, 2, 0.25] },
  'Fe3+': { z: 3, M: 55.85, f: 'Fe³⁺', name: 'kation żelaza(III)', nameEn: 'iron(III) ion', eps: [1, 15, 120] },
  'Ca2+': { z: 2, M: 40.08, f: 'Ca²⁺', name: 'kation wapnia', nameEn: 'calcium ion' },
  'Mg2+': { z: 2, M: 24.31, f: 'Mg²⁺', name: 'kation magnezu', nameEn: 'magnesium ion' },
  'Cl-': { z: -1, M: 35.45, f: 'Cl⁻', name: 'anion chlorkowy', nameEn: 'chloride ion' },
  'I-': { z: -1, M: 126.9, f: 'I⁻', name: 'anion jodkowy', nameEn: 'iodide ion' },
  'NO3-': { z: -1, M: 62.0, f: 'NO₃⁻', name: 'anion azotanowy', nameEn: 'nitrate ion' },
  'SO42-': { z: -2, M: 96.06, f: 'SO₄²⁻', name: 'anion siarczanowy', nameEn: 'sulfate ion' },
  'SCN-': { z: -1, M: 58.08, f: 'SCN⁻', name: 'anion tiocyjanianowy', nameEn: 'thiocyanate ion' },
  'FeSCN2+': { z: 2, M: 113.9, f: '[Fe(SCN)]²⁺', name: 'kompleks tiocyjanianożelazowy', nameEn: 'thiocyanatoiron complex', eps: [40, 2000, 4500] },
  'I3-': { z: -1, M: 380.7, f: 'I₃⁻', name: 'jod (trójjodek)', nameEn: 'iodine (triiodide)', eps: [50, 1800, 9000] },
  // jod cząsteczkowy w wodzie (żółtobrunatny, ε ≈ 750 przy 460 nm); z jodkiem tworzy I₃⁻ (stała z bazy, ok. 700)
  'I2': { z: 0, M: 253.8, f: 'I₂', name: 'jod cząsteczkowy', nameEn: 'molecular iodine', eps: [20, 150, 740] },
  'EtOH': { z: 0, M: 46.07, f: 'C₂H₅OH', name: 'etanol', nameEn: 'ethanol', solvent: true },
  // etanolan: zapisany osobno (bilans masy — z etanolu, a nie z wody), ale w bilansie ładunków liczony z równowagi
  // z etanolem i jonami OH⁻ (eq — poza sumą mocnych jonów, patrz ETO)
  'EtO-': { z: -1, eq: true, M: 45.06, f: 'C₂H₅O⁻', name: 'anion etanolanowy', nameEn: 'ethoxide ion' },
  'H2O2': { z: 0, M: 34.01, f: 'H₂O₂', name: 'nadtlenek wodoru', nameEn: 'hydrogen peroxide' },
  'Ac': { z: 0, M: 60.05, f: 'CH₃COOH / CH₃COO⁻', name: 'kwas octowy i octany', nameEn: 'acetic acid and acetate', weak: true },
  'C': { z: 0, M: 61.02, f: 'CO₂ / HCO₃⁻ / CO₃²⁻', name: 'CO₂ i węglany', nameEn: 'CO₂ and carbonates', weak: true },
  'N': { z: 0, M: 17.03, f: 'NH₃ / NH₄⁺', name: 'amoniak i jony amonowe', nameEn: 'ammonia and ammonium', weak: true },
  'CuNH3': { z: 2, M: 131.7, f: '[Cu(NH₃)₄]²⁺', name: 'kation tetraaminamiedzi(II) (ciemnoniebieski)', nameEn: 'tetraamminecopper(II) (deep blue)', eps: [55, 14, 1.2] },
  'AgNH3': { z: 1, M: 141.9, f: '[Ag(NH₃)₂]⁺', name: 'kation diaminasrebra(I)', nameEn: 'diamminesilver(I) ion' },
  'MnO4-': { z: -1, M: 118.9, f: 'MnO₄⁻', name: 'anion manganianowy(VII) (fioletowy)', nameEn: 'permanganate (purple)', eps: [300, 2400, 700] },
  'Mn2+': { z: 2, M: 54.94, f: 'Mn²⁺', name: 'kation manganu(II) (prawie bezbarwny)', nameEn: 'manganese(II) ion (almost colourless)' },
  'Cr2O72-': { z: -2, M: 216.0, f: 'Cr₂O₇²⁻', name: 'anion dichromianowy(VI) (pomarańczowy)', nameEn: 'dichromate (orange)', eps: [3, 80, 420] },
  'Cr3+': { z: 3, M: 52.0, f: 'Cr³⁺', name: 'kation chromu(III) (zielony)', nameEn: 'chromium(III) ion (green)', eps: [17, 5, 14] },
  'S2O32-': { z: -2, M: 112.1, f: 'S₂O₃²⁻', name: 'anion tiosiarczanowy', nameEn: 'thiosulfate ion' },
  'S4O62-': { z: -2, M: 224.3, f: 'S₄O₆²⁻', name: 'anion tetrationianowy', nameEn: 'tetrathionate ion' },
  'AcH': { z: 0, M: 44.05, f: 'CH₃CHO', name: 'aldehyd octowy', nameEn: 'acetaldehyde' },
  'starch': { z: 0, M: 1, f: '(C₆H₁₀O₅)ₙ', name: 'skrobia (z jodem — granatowa)', nameEn: 'starch (navy blue with iodine)', ind: true },
  'H2SO4': { z: 0, M: 98.08, f: 'H₂SO₄', name: 'kwas siarkowy(VI) — niezdysocjowany (stężony)', nameEn: 'sulfuric acid — undissociated (concentrated)', solvent: true },
  'Suc': { z: 0, M: 342.3, f: 'C₁₂H₂₂O₁₁', name: 'sacharoza (rozpuszczona)', nameEn: 'sucrose (dissolved)' },
  'surf': { z: 0, M: 300, f: 'SDS…', name: 'detergent (płyn do naczyń)', nameEn: 'detergent (washing-up liquid)' },
  // produkty zmydlania oleju: oleinian (mydło — środek powierzchniowo czynny) i glicerol; vol — objętość molowa w roztworze (L/mol)
  // oleinian: zasada sprzężona kwasu oleinowego (eq — w bilansie ładunków z równowagi, KOLE); niezdysocjowany kwas
  // praktycznie nie rozpuszcza się w wodzie i wydziela się jako oleista warstwa (ORG.HOle)
  'Ole-': { z: -1, eq: true, M: 281.45, f: 'C₁₇H₃₃COO⁻', name: 'anion oleinianowy (mydło)', nameEn: 'oleate ion (soap)', surf: true, vol: 0.31 },
  'DCM': { z: 0, M: 84.93, f: 'CH₂Cl₂', name: 'dichlorometan (rozpuszczony)', nameEn: 'dichloromethane (dissolved)', vol: 0.0641 },
  'Gly': { z: 0, M: 92.09, f: 'C₃H₅(OH)₃', name: 'glicerol', nameEn: 'glycerol', vol: 0.0731 },
  'dyeR': { z: 0, M: 496, f: 'E129', name: 'barwnik czerwony (czerwień Allura)', nameEn: 'red dye (Allura red)', eps: [200, 25000, 12000] },
  'dyeB': { z: 0, M: 793, f: 'E133', name: 'barwnik niebieski (błękit brylantowy)', nameEn: 'blue dye (brilliant blue)', eps: [100000, 15000, 2000] },
  'dyeG': { z: 0, M: 808, f: 'E143', name: 'barwnik zielony (zieleń trwała)', nameEn: 'green dye (fast green)', eps: [60000, 3000, 25000] },
  'php': { z: 0, M: 318.3, f: 'C₂₀H₁₄O₄', name: 'fenoloftaleina', nameEn: 'phenolphthalein', ind: true },
  // fluorofory (lampa UV — fluo.js): śladowe ilości jak wskaźniki; fluoresceina — barwa z pH (fluEps), chinina
  // i rozjaśniacz optyczny w świetle dziennym bezbarwne
  'Flu': { z: 0, M: 332.3, f: 'C₂₀H₁₂O₅', name: 'fluoresceina', nameEn: 'fluorescein', ind: true },
  'Qn': { z: 0, M: 324.4, f: 'C₂₀H₂₄N₂O₂', name: 'chinina', nameEn: 'quinine', eps: [0, 0, 0] },
  'RhB': { z: 0, M: 479.0, f: 'C₂₈H₃₁ClN₂O₃', name: 'rodamina B', nameEn: 'rhodamine B', eps: [9000, 75000, 14000] },
  'OBA': { z: 0, M: 562.6, f: 'C₂₈H₂₀Na₂O₆S₂', name: 'rozjaśniacz optyczny', nameEn: 'optical brightener', eps: [0, 0, 0] },
  'univ': { z: 0, M: 300, f: '—', name: 'wskaźnik uniwersalny', nameEn: 'universal indicator', ind: true },
};

// osady: jony (OH⁻ z pH), iloczyn rozpuszczalności (25 °C; PbI₂ zależny od temperatury), wygląd, opadanie (m/s)
export const SOLIDS = {
  AgCl: { db: 'AgCl(s) -> Ag+(aq) + Cl-(aq)', ions: { 'Ag+': 1, 'Cl-': 1 }, Ksp: 1.8e-10, M: 143.3, rho: 5560, col: [0.92, 0.92, 0.9], settle: 0.004, f: 'AgCl', name: 'chlorek srebra (biały, serowaty)', nameEn: 'silver chloride (white, curdy)' },
  AgI: { db: 'AgI(s) -> Ag+(aq) + I-(aq)', ions: { 'Ag+': 1, 'I-': 1 }, Ksp: 8.5e-17, M: 234.8, rho: 5680, col: [0.95, 0.9, 0.58], settle: 0.004, f: 'AgI', name: 'jodek srebra (bladożółty)', nameEn: 'silver iodide (pale yellow)' },
  PbI2: { db: 'PbI2(s) -> Pb2+(aq) + 2 I-(aq)', ions: { 'Pb2+': 1, 'I-': 2 }, Ksp: 9.8e-9, M: 461, rho: 6160, col: [1.0, 0.76, 0.12], settle: 0.005, glitter: true, f: 'PbI₂', name: 'jodek ołowiu(II) (złocisty)', nameEn: 'lead(II) iodide (golden)' },
  PbCl2: { db: 'PbCl2(s) -> Pb2+(aq) + 2 Cl-(aq)', ions: { 'Pb2+': 1, 'Cl-': 2 }, Ksp: 1.7e-5, M: 278.1, rho: 5850, col: [0.95, 0.95, 0.94], settle: 0.006, glitter: true, f: 'PbCl₂', name: 'chlorek ołowiu(II) (białe igły)', nameEn: 'lead(II) chloride (white needles)' },
  // dehyd — wodorotlenek przechodzi w tlenek, gdy ΔrG(T) < 0 (z bazy); szybkość: k w 80 °C i Ea — szacunek
  'Cu(OH)2': { dehyd: { to: 'CuO', rx: 'Cu(OH)2(s) -> CuO(s) + H2O(l)', k80: 0.06, Ea: 146000 }, db: 'Cu(OH)2(s) -> Cu2+(aq) + 2 OH-(aq)', ions: { 'Cu2+': 1, 'OH-': 2 }, Ksp: 2.2e-20, M: 97.56, rho: 3370, col: [0.32, 0.6, 0.95], settle: 0.0015, gel: true, f: 'Cu(OH)₂', name: 'wodorotlenek miedzi(II) (niebieski, galaretowaty)', nameEn: 'copper(II) hydroxide (blue, gelatinous)' },
  'Mg(OH)2': { db: 'Mg(OH)2(s) -> Mg2+(aq) + 2 OH-(aq)', ions: { 'Mg2+': 1, 'OH-': 2 }, Ksp: 5.6e-12, M: 58.32, rho: 2340, col: [0.94, 0.94, 0.94], settle: 0.002, gel: true, f: 'Mg(OH)₂', name: 'wodorotlenek magnezu (biały)', nameEn: 'magnesium hydroxide (white)' },
  'Fe(OH)3': { db: 'Fe(OH)3(s) -> Fe3+(aq) + 3 OH-(aq)', ions: { 'Fe3+': 1, 'OH-': 3 }, Ksp: 1e-37, M: 106.9, rho: 3400, col: [0.55, 0.26, 0.08], settle: 0.0015, gel: true, f: 'Fe(OH)₃', name: 'wodorotlenek żelaza(III) (rdzawy)', nameEn: 'iron(III) hydroxide (rust brown)' },
  'Pb(OH)2': { db: 'Pb(OH)2(s) -> Pb2+(aq) + 2 OH-(aq)', ions: { 'Pb2+': 1, 'OH-': 2 }, Ksp: 1.4e-20, M: 241.2, rho: 7590, col: [0.93, 0.93, 0.92], settle: 0.003, f: 'Pb(OH)₂', name: 'wodorotlenek ołowiu(II) (biały)', nameEn: 'lead(II) hydroxide (white)' },
  Ag2O: { db: '0.5 Ag2O(s) + 0.5 H2O(l) -> Ag+(aq) + OH-(aq)', ions: { 'Ag+': 1, 'OH-': 1 }, Ksp: 2e-8, M: 115.9, rho: 7140, col: [0.3, 0.2, 0.12], settle: 0.004, f: 'Ag₂O', name: 'tlenek srebra (brunatny)', nameEn: 'silver oxide (brown)' },
  CaCO3: { db: 'CaCO3(s) -> Ca2+(aq) + CO32-(aq)', ions: { 'Ca2+': 1, 'CO32-': 1 }, Ksp: 3.3e-9, M: 100.1, rho: 2710, col: [0.97, 0.97, 0.96], settle: 0.0025, f: 'CaCO₃', name: 'węglan wapnia (biały, mleczny)', nameEn: 'calcium carbonate (white, milky)' },
  MnO2: { M: 86.94, rho: 5030, col: [0.05, 0.045, 0.04], settle: 0.008, f: 'MnO₂', name: 'tlenek manganu(IV) (katalizator)', nameEn: 'manganese(IV) oxide (catalyst)' },
  yeast: { M: 1, rho: 1100, col: [0.82, 0.7, 0.5], settle: 0.0006, gel: true, f: 'drożdże', name: 'drożdże (katalaza)', nameEn: 'yeast (catalase)' },
  yeastDead: { M: 1, rho: 1100, col: [0.72, 0.6, 0.42], settle: 0.0006, gel: true, f: 'drożdże', name: 'drożdże zdenaturowane (bez katalazy)', nameEn: 'denatured yeast (no catalase)' },
  // tlenki zasadowe w kwasie: MO + 2 H⁺ → M²⁺ + H₂O (acid: jon, k — szacunek szybkości roztwarzania)
  CuO: { acid: { ion: 'Cu2+', k: 0.4 }, M: 79.55, rho: 6310, col: [0.06, 0.06, 0.06], settle: 0.006, f: 'CuO', name: 'tlenek miedzi(II) (czarny)', nameEn: 'copper(II) oxide (black)' },
  // soda: rozpuszczalność z tablic (g/100 g wody), ciepło z bazy; 'C' — węgiel nieorganiczny w roztworze
  NaHCO3: { db: 'NaHCO3(s) -> Na+(aq) + HCO3-(aq)', sol: { ions: { 'Na+': 1, C: 1 }, hyd: 0, Ma: 84.01, tab: [[0, 6.9], [10, 8.15], [20, 9.6], [30, 11.1], [40, 12.7], [50, 14.45], [60, 16.4]] }, M: 84.01, rho: 2200, col: [0.97, 0.97, 0.96], settle: 0.02, f: 'NaHCO₃', name: 'wodorowęglan sodu (soda oczyszczona)', nameEn: 'sodium bicarbonate (baking soda)' },
  'Ca(OH)2': { db: 'Ca(OH)2(s) -> Ca2+(aq) + 2 OH-(aq)', ions: { 'Ca2+': 1, 'OH-': 2 }, Ksp: 3.3e-5,   /* stężeniowy (bez współczynników aktywności): nasycony roztwór ok. 0,02 mol/dm³ */ M: 74.09, rho: 2211, col: [0.96, 0.96, 0.95], settle: 0.002, f: 'Ca(OH)₂', name: 'wodorotlenek wapnia (biały)', nameEn: 'calcium hydroxide (white)' },
  'Zn(OH)2': { db: 'Zn(OH)2(s) -> Zn2+(aq) + 2 OH-(aq)', ions: { 'Zn2+': 1, 'OH-': 2 }, Ksp: 3e-17, M: 99.42, rho: 3050, col: [0.95, 0.95, 0.95], settle: 0.002, gel: true, f: 'Zn(OH)₂', name: 'wodorotlenek cynku (biały, galaretowaty)', nameEn: 'zinc hydroxide (white, gelatinous)' },
  'Fe(OH)2': { db: 'Fe(OH)2(s) -> Fe2+(aq) + 2 OH-(aq)', ions: { 'Fe2+': 1, 'OH-': 2 }, Ksp: 4.87e-17, M: 89.86, rho: 3400, col: [0.5, 0.62, 0.45], settle: 0.0015, gel: true, f: 'Fe(OH)₂', name: 'wodorotlenek żelaza(II) (zielonkawy)', nameEn: 'iron(II) hydroxide (greenish)' },
  'Al(OH)3': { db: 'Al(OH)3(s) -> Al3+(aq) + 3 OH-(aq)', ions: { 'Al3+': 1, 'OH-': 3 }, Ksp: 3e-34, M: 78.0, rho: 2420, col: [0.96, 0.96, 0.97], settle: 0.0012, gel: true, f: 'Al(OH)₃', name: 'wodorotlenek glinu (biały, galaretowaty)', nameEn: 'aluminium hydroxide (white, gelatinous)' },
  // metale wydzielone z roztworu (wypieranie) i tlenki ze spalania metali (bez jonów — nie rozpuszczają się)
  Cu: { M: 63.55, rho: 8960, col: [0.62, 0.27, 0.14], settle: 0.02, f: 'Cu', name: 'miedź (czerwonobrunatny nalot)', nameEn: 'copper (red-brown deposit)' },
  Ag: { M: 107.87, rho: 10490, col: [0.6, 0.6, 0.58], settle: 0.02, glitter: true, f: 'Ag', name: 'srebro (szare kryształki)', nameEn: 'silver (grey crystals)' },
  Pb: { M: 207.2, rho: 11340, col: [0.3, 0.31, 0.34], settle: 0.02, glitter: true, f: 'Pb', name: 'ołów (ciemnoszare blaszki)', nameEn: 'lead (dark grey flakes)' },
  Fe: { M: 55.85, rho: 7870, col: [0.18, 0.18, 0.19], settle: 0.02, f: 'Fe', name: 'żelazo (ciemnoszary proszek)', nameEn: 'iron (dark grey powder)' },
  Zn: { M: 65.38, rho: 7140, col: [0.45, 0.47, 0.5], settle: 0.02, f: 'Zn', name: 'cynk (szary proszek)', nameEn: 'zinc (grey powder)' },
  MgO: { M: 40.3, rho: 3580, col: [0.97, 0.97, 0.96], settle: 0.004, f: 'MgO', name: 'tlenek magnezu (biały)', nameEn: 'magnesium oxide (white)' },
  ZnO: { M: 81.38, rho: 5610, col: [0.97, 0.97, 0.95], settle: 0.005, f: 'ZnO', name: 'tlenek cynku (biały)', nameEn: 'zinc oxide (white)' },
  Fe3O4: { M: 231.5, rho: 5170, col: [0.1, 0.1, 0.11], settle: 0.008, f: 'Fe₃O₄', name: 'tlenek żelaza(II,III) (czarny)', nameEn: 'iron(II,III) oxide (black)' },
  Al2O3: { M: 101.96, rho: 3950, col: [0.96, 0.96, 0.96], settle: 0.005, f: 'Al₂O₃', name: 'tlenek glinu (biały)', nameEn: 'aluminium oxide (white)' },
  Ga2O3: { M: 187.44, rho: 5880, col: [0.95, 0.95, 0.95], settle: 0.005, f: 'Ga₂O₃', name: 'tlenek galu (biały)', nameEn: 'gallium oxide (white)' },
  Na2CO3: { db: 'Na2CO3(s) -> 2 Na+(aq) + CO32-(aq)', sol: { ions: { 'Na+': 2, C: 1 }, hyd: 0, Ma: 105.99, tab: [[0, 7.0], [10, 12.5], [20, 21.5], [30, 39.7], [40, 49.0], [60, 46.0], [80, 43.9], [100, 45.5]] }, M: 105.99, rho: 2540, col: [0.97, 0.97, 0.96], settle: 0.02, f: 'Na₂CO₃', name: 'węglan sodu (soda kalcynowana)', nameEn: 'sodium carbonate (soda ash)' },
  // cukier, karmel (częściowo odwodniony) i węgiel z odwodnienia — porowata „gąbka” (gęstość pozorna szkieletu 100 kg/m³,
  // z porowatością osadu ok. 30 kg/m³ — jak węglowy wąż z cukru)
  C12H22O11: { M: 342.3, rho: 1590, col: [0.97, 0.97, 0.96], settle: 0.03, heap: true, f: 'C₁₂H₂₂O₁₁', name: 'cukier (sacharoza)', nameEn: 'sugar (sucrose)' },
  caramel: { M: 270.2, rho: 1500, col: [0.42, 0.2, 0.05], settle: 0.02, f: 'C₁₂H₁₄O₇…', name: 'karmel — cukier częściowo odwodniony (brunatny)', nameEn: 'caramel — partly dehydrated sugar (brown)' },
  C: { M: 12.01, rho: 100, col: [0.035, 0.033, 0.03], settle: 0, foam: true, f: 'C', name: 'węgiel (porowata czarna masa)', nameEn: 'carbon (porous black mass)' },
  // sole dobrze rozpuszczalne: rozpuszczalność z tablic (g soli bezwodnej na 100 g wody) zależna od temperatury —
  // nadmiar krystalizuje (hydrat zabiera wodę z roztworu), niedobór rozpuszcza kryształy; bez zarodków roztwór może być
  // lekko przesycony. Ciepło rozpuszczania z bazy.
  'CuSO4·5H2O': { db: 'CuSO4·5H2O(s) -> Cu2+(aq) + SO42-(aq) + 5 H2O(l)', sol: { ions: { 'Cu2+': 1, 'SO42-': 1 }, hyd: 5, Ma: 159.61, tab: [[0, 14.3], [10, 17.4], [20, 20.7], [30, 25.0], [40, 28.5], [50, 33.3], [60, 40.0], [80, 55.0], [100, 75.4]] },
    M: 249.69, rho: 2286, col: [0.12, 0.36, 0.86], settle: 0.02, glitter: true, heap: true, f: 'CuSO₄·5H₂O', name: 'siarczan(VI) miedzi(II) pięciowodny (niebieskie kryształy)', nameEn: 'copper(II) sulfate pentahydrate (blue crystals)' },
  // bezwodny (biały, z prażenia hydratu): z wodą od razu przyłącza 5 cząsteczek i niebieszczeje (ciepło hydratacji z bazy)
  CuSO4: { hyd: { to: 'CuSO4·5H2O', n: 5, db: 'CuSO4(s) + 5 H2O(l) -> CuSO4·5H2O(s)' }, M: 159.61, rho: 3600, col: [0.93, 0.94, 0.91], settle: 0.02, heap: true, f: 'CuSO₄', name: 'siarczan(VI) miedzi(II) bezwodny (biały proszek)', nameEn: 'anhydrous copper(II) sulfate (white powder)' },
  KNO3: { db: 'KNO3(s) -> K+(aq) + NO3-(aq)', sol: { ions: { 'K+': 1, 'NO3-': 1 }, hyd: 0, Ma: 101.10, tab: [[0, 13.3], [10, 20.9], [20, 31.6], [30, 45.8], [40, 63.9], [50, 85.5], [60, 110], [70, 138], [80, 169], [90, 202], [100, 246]] },
    M: 101.10, rho: 2109, col: [0.97, 0.97, 0.97], settle: 0.02, glitter: true, heap: true, f: 'KNO₃', name: 'azotan(V) potasu (bezbarwne igły)', nameEn: 'potassium nitrate (colourless needles)' },
  // chlorek sodu: rozpuszczalność prawie niezależna od temperatury (CRC: 35,65 g/100 g w 0 °C, 39,07 g w 100 °C) —
  // krystalizuje przy odparowaniu (sześcienne kryształki)
  NaCl: { db: 'NaCl(s) -> Na+(aq) + Cl-(aq)', sol: { ions: { 'Na+': 1, 'Cl-': 1 }, hyd: 0, Ma: 58.44, tab: [[0, 35.65], [10, 35.72], [20, 35.89], [30, 36.09], [40, 36.37], [50, 36.69], [60, 37.04], [70, 37.46], [80, 37.93], [90, 38.47], [100, 39.07]] },
    M: 58.44, rho: 2165, col: [0.97, 0.97, 0.97], settle: 0.02, glitter: true, heap: true, f: 'NaCl', name: 'chlorek sodu (sześcienne kryształki)', nameEn: 'sodium chloride (cubic crystals)' },
  // jod: rozpuszczalność w wodzie z bazy (I₂(s) → I₂(aq): ok. 1,3·10⁻³ mol/dm³ w 25 °C), sublimuje
  I2: { db: 'I2(s) -> I2(aq)', ions: { I2: 1 }, Ksp: Kdb('I2(s) -> I2(aq)'), M: 253.81, rho: 4933, col: [0.18, 0.12, 0.22], settle: 0.02, glitter: true, heap: true, f: 'I₂', name: 'jod (fioletowoczarne kryształy)', nameEn: 'iodine (violet-black crystals)' },
  Mg: { M: 24.31, rho: 1740, col: [0.78, 0.79, 0.8], settle: 0.05, metal: true, f: 'Mg', name: 'magnez (wstążka)', nameEn: 'magnesium (ribbon)' },
};
export const PPT = Object.keys(SOLIDS).filter((k) => SOLIDS[k].ions);
// ciepło rozpuszczania osadu (J/mol) z bazy i Ksp(T) z van ’t Hoffa
for (const k in SOLIDS) { const S = SOLIDS[k]; if (S.db) S.dHdis = rxn(S.db).dH; if (S.hyd) { const H = S.hyd; H.dH = rxn(H.db).dH; H.aEq = (T) => { const g = dGat(H.db, T); return g == null ? 0 : Math.exp(g / (RG * (T + 273.15)) / H.n); }; } }   // aEq — aktywność wody w równowadze hydrat ⇌ sól bezwodna
export const SOLUB = Object.keys(SOLIDS).filter((k) => SOLIDS[k].sol);
// rozpuszczalność (mol soli na kg wody) w temperaturze T — interpolacja tablicy
export function solubility(S, T) { const t = S.sol.tab; let g = t[t.length - 1][1]; if (T <= t[0][0]) g = t[0][1]; else for (let i = 1; i < t.length; i++) if (T <= t[i][0]) { const [a, ga] = t[i - 1], [b, gb] = t[i]; g = ga + (gb - ga) * (T - a) / (b - a); break; } return g * 10 / S.sol.Ma; }
export const kspAt = (s, T) => (s.dHdis ? kAt(s.Ksp, s.dHdis, T) : s.Ksp);
