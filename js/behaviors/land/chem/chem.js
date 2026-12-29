// Chemia roztworów wodnych (laboratorium chemiczne). Roztwór to jony i cząsteczki w molach, objętość i temperatura.
// - pH z bilansu ładunków: mocne jony (Na⁺, Cl⁻, …) dają różnicę ładunków, kwas octowy i układ węglanowy są słabe
//   (stałe dysocjacji), iloczyn jonowy wody zależy od temperatury — nie ma osobnych H⁺ i OH⁻, wynikają z bilansu;
// - osady z iloczynu rozpuszczalności (AgCl, AgI, PbI₂ — rozpuszczalność rośnie z temperaturą, PbCl₂, wodorotlenki
//   Cu, Mg, Fe, Pb, Ag): przesycenie strąca, niedosycenie rozpuszcza; zawiesina opada (prędkość opadania), mieszanie
//   i bąble ją podnoszą;
// - kompleks FeSCN²⁺ (stała trwałości), rozkład H₂O₂ katalizowany jodkiem (Arrhenius, ciepło — reakcja sama się
//   przyspiesza), magnez w kwasie (powierzchnia wstążki), CO₂ z wodorowęglanu (przesycenie → bąble), Cu(OH)₂ → CuO
//   na gorąco, CuO w kwasie;
// - ciepło: palnik, straty do otoczenia, ciepło zobojętniania (z ubytku wolnych protonów i OH⁻ przy mieszaniu),
//   ciepła reakcji, wrzenie i parowanie;
// - etanol jako drugi rozpuszczalnik (cząsteczki EtOH w molach, objętość = woda + etanol): pojemność cieplna z obu,
//   parowanie z prężności par (Clausius–Clapeyron) i aktywności (równanie van Laara dla układu woda–etanol), wrzenie
//   w temperaturze pęcherzyka mieszaniny (100 °C dla wody, 78,3 °C dla etanolu, azeotrop ok. 78,2 °C), para bogatsza
//   w etanol niż ciecz;
// - mieszanie: świeżo wlana porcja to osobna strefa, która miesza się z resztą (szybciej przy mieszaniu bagietką
//   i przy bąblach) — reakcje biegną w każdej strefie osobno, więc osad rodzi się tam, gdzie spotkały się roztwory;
// - barwa z prawa Lamberta–Beera: pochłanianie w trzech pasmach (R, G, B), wskaźniki zależne od pH.
// - dane z bazy substancji (substances.js): ciepła reakcji (ΔrH z entalpii tworzenia), iloczyny rozpuszczalności
//   i ich zależność od temperatury (van ’t Hoff z ΔrH rozpuszczania — „złoty deszcz” PbI₂ wynika z danych), ciepło
//   strącania osadu, rozkład termiczny ciał stałych tam, gdzie ΔrG(T) < 0 (np. NaHCO₃ powyżej ok. 127 °C).
// Mixture — zawartość naczynia; Mixture.step(dt, { heatW, stir }) → zdarzenia (gazy, ciepło, reakcje).
//
// Części: species.js, solvents.js, reagents.js, reactions.js — dane; equilibrium.js, indicators.js — równowagi i barwy;
// zone-step.js, vessel-step.js — krok; mixture.js — naczynie. Reszta kodu importuje stąd.
import { ENV } from './env.js';
import { RG, P0 } from './species.js';

export { SPECIES, SOLIDS, PPT, SOLUB, solubility } from './species.js';
export { ETOH, ETO, H2SO4L, HEX, ORG, psOrg, orgRho, FUELS, psHex, psW, psAnt, psE, gammas, bubble } from './solvents.js';
export { REAGENTS, FLAME_SALTS, REAGENT_CATS, reagentCat } from './reagents.js';
export { CATALYSTS, DEHYDRATE, OXACID, GASES, KOLE, SAPONIFY, DECOMP, COUPLES, REDOX_EQ, EQUATIONS, NEUTRAL, FESCN } from './reactions.js';
export { kw, COMPLEX, gammaHCl, VOLATILE } from './equilibrium.js';
export { Mixture } from './mixture.js';

// objętość gazu (m³) z moli w temperaturze T (°C) pod ciśnieniem 1 atm
export const gasVolume = (mol, T = ENV.T) => mol * RG * (T + 273.15) / (P0 * ENV.P);   // objętość przy ciśnieniu pracowni
