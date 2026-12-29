// Chemia roztworów (chem.js) — odczynniki z półki, sole barwiące płomień i kategorie odczynników.

// odczynniki z półki: skład w mol/L (roztwory) albo ciało stałe (g); gęstość kg/L; barwa butelki; krople (wkraplacz)
export const REAGENTS = {
  water: { name: 'Woda destylowana', nameEn: 'Distilled water', f: 'H₂O', comp: {}, rho: 1.0 },
  // 96 % (18 mol/dm³): woda na 4 % objętości dysocjuje tylko część kwasu (ok. 3 cząsteczki wody na jedną cząsteczkę)
  H2SO4c: { name: 'Kwas siarkowy(VI) 96 %', nameEn: 'Sulfuric acid 96 %', f: 'H₂SO₄', comp: { H2SO4: 17.243, 'SO42-': 0.757 }, rho: 1.84, hazard: 'corr' },
  NH3: { name: 'Woda amoniakalna 2 mol/dm³', nameEn: 'Aqueous ammonia 2 mol/dm³', f: 'NH₃', comp: { N: 2 }, rho: 0.98, hazard: 'corr' },
  KMnO4: { name: 'Manganian(VII) potasu 0,02 mol/dm³', nameEn: 'Potassium permanganate 0.02 mol/dm³', f: 'KMnO₄', comp: { 'K+': 0.02, 'MnO4-': 0.02 }, rho: 1.0, hazard: 'ox' },
  K2Cr2O7: { name: 'Dichromian(VI) potasu 0,05 mol/dm³ (zakwaszony H₂SO₄)', nameEn: 'Potassium dichromate 0.05 mol/dm³ (acidified with H₂SO₄)', f: 'K₂Cr₂O₇', comp: { 'K+': 0.1, 'Cr2O72-': 0.05, 'SO42-': 0.5 }, rho: 1.03, hazard: 'tox' },
  FeSO4: { name: 'Siarczan(VI) żelaza(II) 0,1 mol/dm³ (zakwaszony)', nameEn: 'Iron(II) sulfate 0.1 mol/dm³ (acidified)', f: 'FeSO₄', comp: { 'Fe2+': 0.1, 'SO42-': 0.15 }, rho: 1.01 },
  ZnSO4: { name: 'Siarczan(VI) cynku 0,5 mol/dm³', nameEn: 'Zinc sulfate 0.5 mol/dm³', f: 'ZnSO₄', comp: { 'Zn2+': 0.5, 'SO42-': 0.5003 }, rho: 1.08 },
  Na2SO4: { name: 'Siarczan(VI) sodu 0,5 mol/dm³ (elektrolit)', nameEn: 'Sodium sulfate 0.5 mol/dm³ (electrolyte)', f: 'Na₂SO₄', comp: { 'Na+': 1, 'SO42-': 0.5 }, rho: 1.06 },
  Na2S2O3: { name: 'Tiosiarczan sodu 0,01 mol/dm³', nameEn: 'Sodium thiosulfate 0.01 mol/dm³', f: 'Na₂S₂O₃', comp: { 'Na+': 0.02, 'S2O32-': 0.01 }, rho: 1.0 },
  starch: { name: 'Skrobia 1 % (wskaźnik)', nameEn: 'Starch 1 % (indicator)', f: '(C₆H₁₀O₅)ₙ', comp: { starch: 1 }, rho: 1.0, drops: true },
  ethanol: { name: 'Etanol 96 %', nameEn: 'Ethanol 96 %', f: 'C₂H₅OH', comp: { EtOH: 16.44 }, rho: 0.807, hazard: 'flam' },
  HCl: { name: 'Kwas solny 1 mol/dm³', nameEn: 'Hydrochloric acid 1 mol/dm³', f: 'HCl', comp: { 'Cl-': 1 }, rho: 1.016, hazard: 'corr' },
  NaOH: { name: 'Wodorotlenek sodu 1 mol/dm³', nameEn: 'Sodium hydroxide 1 mol/dm³', f: 'NaOH', comp: { 'Na+': 1 }, rho: 1.04, hazard: 'corr' },
  vinegar: { name: 'Ocet 10 %', nameEn: 'Vinegar 10 %', f: 'CH₃COOH', comp: { Ac: 1.7 }, rho: 1.013 },
  H2O2: { name: 'Nadtlenek wodoru 30 % (perhydrol)', nameEn: 'Hydrogen peroxide 30 % (perhydrol)', f: 'H₂O₂', comp: { H2O2: 9.8 }, rho: 1.11, hazard: 'ox', amber: true },
  KIsat: { name: 'Jodek potasu, roztwór nasycony', nameEn: 'Potassium iodide, saturated solution', f: 'KI', comp: { 'K+': 6, 'I-': 6 }, rho: 1.7, amber: true },
  KI: { name: 'Jodek potasu 0,1 mol/dm³', nameEn: 'Potassium iodide 0.1 mol/dm³', f: 'KI', comp: { 'K+': 0.1, 'I-': 0.1 }, rho: 1.01, amber: true },
  PbNO3: { name: 'Azotan(V) ołowiu(II) 0,1 mol/dm³', nameEn: 'Lead(II) nitrate 0.1 mol/dm³', f: 'Pb(NO₃)₂', comp: { 'Pb2+': 0.1, 'NO3-': 0.2005 }, rho: 1.03, hazard: 'tox' },
  AgNO3: { name: 'Azotan(V) srebra 0,1 mol/dm³', nameEn: 'Silver nitrate 0.1 mol/dm³', f: 'AgNO₃', comp: { 'Ag+': 0.1, 'NO3-': 0.1 }, rho: 1.015, amber: true, hazard: 'corr' },
  NaCl: { name: 'Chlorek sodu 1 mol/dm³', nameEn: 'Sodium chloride 1 mol/dm³', f: 'NaCl', comp: { 'Na+': 1, 'Cl-': 1 }, rho: 1.04 },
  CuSO4: { name: 'Siarczan(VI) miedzi(II) 0,5 mol/dm³', nameEn: 'Copper(II) sulfate 0.5 mol/dm³', f: 'CuSO₄', comp: { 'Cu2+': 0.5, 'SO42-': 0.5003 }, rho: 1.08, hazard: 'env' },
  FeCl3: { name: 'Chlorek żelaza(III) 0,1 mol/dm³ (zakwaszony HCl)', nameEn: 'Iron(III) chloride 0.1 mol/dm³ (acidified with HCl)', f: 'FeCl₃', comp: { 'Fe3+': 0.1, 'Cl-': 0.4 }, rho: 1.02, hazard: 'corr' },
  KSCN: { name: 'Tiocyjanian potasu 0,1 mol/dm³', nameEn: 'Potassium thiocyanate 0.1 mol/dm³', f: 'KSCN', comp: { 'K+': 0.1, 'SCN-': 0.1 }, rho: 1.01 },
  MgCl2: { name: 'Chlorek magnezu 0,5 mol/dm³', nameEn: 'Magnesium chloride 0.5 mol/dm³', f: 'MgCl₂', comp: { 'Mg2+': 0.5, 'Cl-': 1 }, rho: 1.04 },
  // rozjaśniacz optyczny 0,1 g/L — szacunek (nie każdy płyn go zawiera)
  soap: { name: 'Płyn do mycia naczyń', nameEn: 'Washing-up liquid', f: '—', comp: { surf: 0.6, OBA: 1.8e-4 }, rho: 1.03, plastic: true },
  waterD: { name: 'Woda destylowana — zakraplacz', nameEn: 'Distilled water — dropper', f: 'H₂O', comp: {}, rho: 1.0, drops: true },
  ethanolD: { name: 'Etanol 96 % — zakraplacz', nameEn: 'Ethanol 96 % — dropper', f: 'C₂H₅OH', comp: { EtOH: 16.44 }, rho: 0.807, drops: true },
  dyeR: { name: 'Barwnik spożywczy czerwony', nameEn: 'Red food colouring', f: 'E129', comp: { dyeR: 0.004 }, rho: 1.0, drops: true },
  dyeB: { name: 'Barwnik spożywczy niebieski', nameEn: 'Blue food colouring', f: 'E133', comp: { dyeB: 0.0015 }, rho: 1.0, drops: true },
  dyeG: { name: 'Barwnik spożywczy zielony', nameEn: 'Green food colouring', f: 'E143', comp: { dyeG: 0.002 }, rho: 1.0, drops: true },
  php: { name: 'Fenoloftaleina 1 % (w etanolu)', nameEn: 'Phenolphthalein 1 % (in ethanol)', f: 'C₂₀H₁₄O₄', comp: { php: 0.031 }, rho: 0.8, drops: true },
  // fluorescencyjne (świecą pod lampą UV): po 1 g/dm³ w wodzie (siarczan chininy — blisko nasycenia, ok. 1,2 g/L)
  fluor: { name: 'Fluoresceina sodowa (uranina) 1 g/dm³', nameEn: 'Sodium fluorescein (uranine) 1 g/dm³', f: 'C₂₀H₁₀Na₂O₅', comp: { Flu: 1 / 376.27 }, rho: 1.0, drops: true },
  quinine: { name: 'Siarczan chininy 1 g/dm³', nameEn: 'Quinine sulfate 1 g/dm³', f: '(C₂₀H₂₄N₂O₂)₂·H₂SO₄', comp: { Qn: 2 / 782.9 }, rho: 1.0, drops: true },
  rhodB: { name: 'Rodamina B 1 g/dm³', nameEn: 'Rhodamine B 1 g/dm³', f: 'C₂₈H₃₁ClN₂O₃', comp: { RhB: 1 / 479.0 }, rho: 1.0, drops: true },
  univ: { name: 'Wskaźnik uniwersalny', nameEn: 'Universal indicator', f: '—', comp: { univ: 0.002 }, rho: 0.85, drops: true },
  H2O2l: { name: 'Woda utleniona 3 %', nameEn: 'Hydrogen peroxide 3 %', f: 'H₂O₂', comp: { H2O2: 0.88 }, rho: 1.0, amber: true },
  limewater: { name: 'Woda wapienna (nasycony Ca(OH)₂)', nameEn: 'Limewater (saturated Ca(OH)₂)', f: 'Ca(OH)₂', comp: { 'Ca2+': 0.02 }, rho: 1.0, hazard: 'corr' },
  MnO2: { name: 'Tlenek manganu(IV) (braunsztyn)', nameEn: 'Manganese(IV) oxide', f: 'MnO₂', solid: 'MnO2' },
  yeast: { name: 'Drożdże suszone', nameEn: 'Dried yeast', f: '—', solid: 'yeast' },
  soda: { name: 'Soda oczyszczona (NaHCO₃)', nameEn: 'Baking soda (NaHCO₃)', f: 'NaHCO₃', solid: 'NaHCO3' },
  Mg: { name: 'Magnez — wstążka', nameEn: 'Magnesium — ribbon', f: 'Mg', solid: 'Mg' },
  cuso4s: { name: 'Siarczan(VI) miedzi(II) pięciowodny (kryształy)', nameEn: 'Copper(II) sulfate pentahydrate (crystals)', f: 'CuSO₄·5H₂O', solid: 'CuSO4·5H2O', max: 60, hazard: 'env' },
  kno3: { name: 'Azotan(V) potasu (saletra potasowa)', nameEn: 'Potassium nitrate (saltpetre)', f: 'KNO₃', solid: 'KNO3', max: 60, hazard: 'ox' },
  hexane: { name: 'Heksan', nameEn: 'Hexane', f: 'C₆H₁₄', comp: {}, org: { C6H14: 7.60 }, rho: 0.655, hazard: 'flam' },
  oil: { name: 'Olej roślinny', nameEn: 'Vegetable oil', f: 'trójglicerydy', comp: {}, org: { TG: 0.915 / 0.8854 }, rho: 0.915 },
  paraffin: { name: 'Olej parafinowy', nameEn: 'Paraffin oil', f: 'CₙH₂ₙ₊₂', comp: {}, org: { PAR: 0.850 / 0.24 }, rho: 0.850 },
  kerosene: { name: 'Nafta', nameEn: 'Kerosene', f: 'C₉–C₁₆', comp: {}, org: { C12H26: 0.750 / 0.17034 }, rho: 0.750, hazard: 'flam' },
  dcm: { name: 'Dichlorometan', nameEn: 'Dichloromethane', f: 'CH₂Cl₂', comp: {}, org: { CH2Cl2: 1.326 / 0.08493 }, rho: 1.326, hazard: 'tox' },
  iodwater: { name: 'Woda jodowa (nasycony roztwór jodu)', nameEn: 'Iodine water (saturated iodine solution)', f: 'I₂ (aq)', comp: { I2: 0.0012 }, rho: 1.0, amber: true },
  iodine: { name: 'Jod (kryształy)', nameEn: 'Iodine (crystals)', f: 'I₂', solid: 'I2', max: 5, hazard: 'tox' },
  sugar: { name: 'Cukier (sacharoza)', nameEn: 'Sugar (sucrose)', f: 'C₁₂H₂₂O₁₁', solid: 'C12H22O11', max: 60 },
};

// próba płomieniowa: barwa płomienia (liniowe RGB) i długość fali
export const FLAME_SALTS = {
  NaCl: { name: 'NaCl — sód', nameEn: 'NaCl — sodium', col: [1.0, 0.62, 0.08], nm: '589' },
  KCl: { name: 'KCl — potas', nameEn: 'KCl — potassium', col: [0.62, 0.35, 0.95], nm: '404 / 766' },
  LiCl: { name: 'LiCl — lit', nameEn: 'LiCl — lithium', col: [1.0, 0.08, 0.16], nm: '671' },
  SrCl2: { name: 'SrCl₂ — stront', nameEn: 'SrCl₂ — strontium', col: [1.0, 0.12, 0.05], nm: '606 / 650–690' },
  CaCl2: { name: 'CaCl₂ — wapń', nameEn: 'CaCl₂ — calcium', col: [1.0, 0.35, 0.08], nm: '622' },
  CuCl2: { name: 'CuCl₂ — miedź', nameEn: 'CuCl₂ — copper', col: [0.1, 0.9, 0.45], nm: '510–530' },
  BaCl2: { name: 'BaCl₂ — bar', nameEn: 'BaCl₂ — barium', col: [0.55, 0.95, 0.3], nm: '524 / 554' },
};

// kategorie odczynników (listy wyboru i półka pogrupowane): rozpuszczalniki, kwasy, zasady, sole, utleniacze
// i reduktory, wskaźniki i barwniki, ciała stałe, inne
export const REAGENT_CATS = [
  ['solv', 'Rozpuszczalniki', 'Solvents'], ['acid', 'Kwasy', 'Acids'], ['base', 'Zasady', 'Bases'], ['salt', 'Sole', 'Salts'],
  ['redox', 'Utleniacze i reduktory', 'Oxidants and reductants'], ['ind', 'Wskaźniki i barwniki', 'Indicators and dyes'], ['solid', 'Ciała stałe', 'Solids'], ['other', 'Inne', 'Other'],
];
export const CAT_OF = {
  water: 'solv', waterD: 'solv', ethanol: 'solv', ethanolD: 'solv', hexane: 'solv', oil: 'solv', paraffin: 'solv', kerosene: 'solv', dcm: 'solv',
  H2SO4c: 'acid', HCl: 'acid', vinegar: 'acid',
  NaOH: 'base', NH3: 'base', limewater: 'base',
  ZnSO4: 'salt', Na2SO4: 'salt', KI: 'salt', KIsat: 'salt', PbNO3: 'salt', AgNO3: 'salt', NaCl: 'salt', CuSO4: 'salt', FeCl3: 'salt', KSCN: 'salt', MgCl2: 'salt', FeSO4: 'salt',
  KMnO4: 'redox', K2Cr2O7: 'redox', Na2S2O3: 'redox', H2O2: 'redox', H2O2l: 'redox', iodwater: 'redox',
  starch: 'ind', php: 'ind', univ: 'ind', dyeR: 'ind', dyeB: 'ind', dyeG: 'ind', fluor: 'ind', quinine: 'ind', rhodB: 'ind',
  soap: 'other',
};
export const reagentCat = (k) => (REAGENTS[k] && REAGENTS[k].solid ? 'solid' : CAT_OF[k] || 'other');
