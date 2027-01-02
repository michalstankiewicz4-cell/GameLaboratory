// Stan środowiska (właściciel, 2027-01-01): temperatura powietrza, wilgotność gruntu, grubość śniegu, wiatr i pora
// roku — wspólne liczby sceny. Pogoda (liczby SkyKit: coverage, rain, wind, vis) je zmienia, a teren, woda, rośliny
// i pojazdy tylko odczytują, więc laboratoria nie muszą wiedzieć o sobie. Same dane: bez Three.js, bez rysowania,
// działa w node. Skąd liczby i co jest założeniem: docs/scene/conditions.md.
//
// Śnieg i wilgotność liczą się osobno na kilku wysokościach (BANDS, m nad poziomem morza sceny) — wyżej jest zimniej,
// więc w górach pada śnieg, gdy w dolinie deszcz, i leży dłużej. Stan nie zależy od miejsca na mapie (jedna pogoda sceny).
//
// CONDITIONS_DEFAULTS — { on, day 1…365, dT °C (o ile cieplej albo zimniej niż zwykle), wet 0…1, snow cm, pace, clock, leap }
//   clock — zegar: godzina i dzień roku płyną w tym samym tempie co stan, a słońce sceny idzie za nimi (js/scene/stage.js);
//   leap — ile dni kalendarza mija na jedną dobę (1 — zwyczajnie; 7 — rok ma 52 doby)
//   wet i snow — stan na początku; pace — ile razy szybciej niż zegar sceny biegnie stan (240: minuta to 4 godziny)
// cleanConditions(o) → ustawienia sprawdzone (zła wartość — domyślna)
// createConditions(opts, { hour }) → {
//   step(dt, pogoda) — dt w sekundach sceny; now → { day, season, leaf, hour, temp, humidity, wet, pool, snow, wind, rain, snowing }
//     (na poziomie morza), at(y) → { temp, wet, pool (woda w zagłębieniach, mm), snow } na wysokości y [m], grip(y) → mnożnik przyczepności kół 0…1,
//   bands → na każdej wysokości BANDS { wet, pool, snow [cm], albedo (jasność śniegu) } — dla obrazu (js/envs/land/cover.js),
//   clock — czy zegar chodzi, sun() → { sunEl, sunAz } — słońce w tej chwili (szerokość Polski), set(opts), setHour(h) — godzina teraz i na początku, weather(liczby pogody), reset(), save() / load(zapis) → true | false, opts }
// airTemp(day, hour, cloud, y, dT) °C · seasonOf(day) · leafOf(day) 0 lato … 1 jesień · gripOf({ wet, snow })
import { sunAt } from './sky/sun.js';

const TAU = Math.PI * 2, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };

export const BANDS = [0, 250, 500, 1000, 1500, 2000, 3000];
export const CONDITIONS_DEFAULTS = { on: false, day: 196, dT: 0, wet: 0.3, snow: 0, pace: 240, clock: false, leap: 1 };
export const CONDITIONS_RANGE = { day: [1, 365], dT: [-25, 25], wet: [0, 1], snow: [0, 200], pace: [0, 3600], leap: [1, 30] };
// liczby modelu — źródła i założenia w docs/scene/conditions.md
export const CLIMATE = {
  mean: 8.7, swing: 10, warmest: 200,     // °C, °C, dzień roku — Polska, normy 1991–2020 (IMGW-PIB)
  daily: 4.5, dailyYear: 2, hottest: 15,  // °C, °C, godzina — dobowa połowa wahania: lato 6,5, zima 2,5 (założenie)
  lat: 52,                                // ° — szerokość geograficzna tych norm (środek Polski); z niej droga słońca
  lapse: 6.5,                             // °C na km — atmosfera wzorcowa
  snowBelow: 0, rainAbove: 2,             // °C — sam śnieg / sam deszcz, między nimi śnieg z deszczem
  melt: 4,                                // mm wody na °C i dobę (3–5)
  fresh: 100, settled: 300, settle: 0.01, // kg/m³ śniegu świeżego i osiadłego, osiadanie na godzinę (Verseghy 1991)
  rain: 20,                               // mm/h przy rain = 1; rośnie z kwadratem: „Rain” 6 mm/h, „Storm” 16 mm/h (założenie)
  soil: 15,                               // mm wody w wierzchniej warstwie gruntu: wet 0 → 1 (założenie)
};
// woda, która zostaje w zagłębieniach gruntu, zanim reszta odpłynie [mm]: łąka, 0,2 cala (ASCE 1992) — z niej są kałuże
export const POND = 5.1;
const POOLS = 0.9;   // od tej wilgotności na początku stoją już kałuże (założenie)
// jasność śniegu (Verseghy 1991, model CLASS): świeży, przeleżany suchy, topniejący
export const SNOW_ALBEDO = { fresh: 0.84, old: 0.7, melting: 0.5 };
// szczytowa przyczepność opony: grunt suchy, mokry, ubity śnieg (Wong, Theory of Ground Vehicles)
export const GRIP = { dry: 0.68, wet: 0.55, snow: 0.2, cover: 3 };   // cover — od tylu cm śniegu koło nie sięga gruntu (założenie)

// prężność pary nasyconej [hPa] (Magnus)
const satur = (T) => 6.112 * Math.exp(17.62 * T / (243.12 + T));
const yearly = (day) => Math.cos(TAU * (day - CLIMATE.warmest) / 365);
export function airTemp(day, hour = 12, cloud = 0, y = 0, dT = 0) {
  const s = yearly(day);
  return CLIMATE.mean + CLIMATE.swing * s + (CLIMATE.daily + CLIMATE.dailyYear * s) * (1 - 0.6 * clamp(cloud)) * Math.cos(TAU * (hour - CLIMATE.hottest) / 24) - CLIMATE.lapse * y / 1000 + dT;
}
export const seasonOf = (day) => (day < 60 || day >= 335 ? 'winter' : day < 152 ? 'spring' : day < 244 ? 'summer' : 'autumn');   // pory meteorologiczne: od 1 III, 1 VI, 1 IX, 1 XII
// liście: żółkną od połowy września do końca października, nowe od połowy kwietnia do 10 maja (założenie); bezlistnej
// zimy PlantKit jeszcze nie ma, więc od listopada do kwietnia zostaje jesień
export const leafOf = (day) => (day > 200 ? smooth(258, 304, day) : 1 - smooth(105, 130, day));
export const gripOf = ({ wet = 0, snow = 0 }) => lerp(lerp(1, GRIP.wet / GRIP.dry, clamp(wet)), GRIP.snow / GRIP.dry, clamp(snow / GRIP.cover));

export function cleanConditions(o) {
  const src = o && typeof o === 'object' && !Array.isArray(o) ? o : {}, r = { ...CONDITIONS_DEFAULTS, on: src.on === true, clock: src.clock === true };
  for (const [k, [a, b]] of Object.entries(CONDITIONS_RANGE)) { const v = Object.hasOwn(src, k) ? src[k] : null; if (typeof v === 'number' && Number.isFinite(v)) r[k] = clamp(v, a, b); }
  r.day = Math.round(r.day); r.leap = Math.round(r.leap);
  return r;
}

const SUB = 0.25, SPAN = 24 * 90;   // h — krok liczenia; najdłuższe przejście naraz (90 dób: dalej stan i tak nie zależy od początku)
export function createConditions(opts = {}, { hour = 15.2 } = {}) {
  let O = cleanConditions(opts), B, W = { coverage: 0, rain: 0, wind: 0, vis: 20 };
  let H = 15.2, H0 = H, D = O.day; const turn = (h) => ((h % 24) + 24) % 24, year = (d) => (((d - 1) % 365) + 365) % 365 + 1;   // H — godzina, D — dzień roku (z ułamkiem, gdy chodzi zegar)
  const setHour = (h) => { if (Number.isFinite(h)) H = H0 = turn(h); }; setHour(hour);
  const poolOf = (wet) => POND * clamp((wet - POOLS) / (1 - POOLS));
  const reset = () => { H = H0; D = O.day; B = BANDS.map(() => ({ wet: O.wet, pool: poolOf(O.wet), swe: O.snow * CLIMATE.fresh * 2 / 100, rho: CLIMATE.fresh * 2 })); };   // śnieg na start: przeleżany, 200 kg/m³
  const tempAt = (y) => airTemp(D, H, W.coverage, y, O.dT);
  const humidity = () => (W.vis < 1 ? 1 : clamp(0.55 + 0.3 * W.coverage + 0.2 * W.rain));   // założenie: chmury i deszcz — wilgotniej, mgła — para nasycona
  const iced = (T) => 1 - clamp((T - CLIMATE.snowBelow) / (CLIMATE.rainAbove - CLIMATE.snowBelow));   // jaka część opadu to śnieg
  function hours(h) {
    if (O.clock) { H = turn(H + h); D = year(D + h / 24 * O.leap); }
    const P = CLIMATE.rain * W.rain * W.rain * h, dry = 1 - humidity();
    for (let i = 0; i < B.length; i++) {
      const b = B[i], T = tempAt(BANDS[i]), f = iced(T), fall = P * f;
      if (fall > 0) { b.rho = (b.rho * b.swe + CLIMATE.fresh * fall) / (b.swe + fall); b.swe += fall; }
      const melt = Math.min(b.swe, Math.max(0, T) * CLIMATE.melt * h / 24); b.swe -= melt;
      b.rho = CLIMATE.settled + (b.rho - CLIMATE.settled) * Math.exp(-CLIMATE.settle * h);
      let water = b.wet * CLIMATE.soil + b.pool + P - fall + melt;
      // wysychanie odkrytego gruntu: wzór Penmana na parowanie z wiatru i niedosytu pary, tym wolniej, im mniej wody
      // (najpierw znikają kałuże, a dopiero potem schnie ziemia)
      if (b.swe < 1) {
        const E = 0.26 * (1 + 0.54 * W.wind) * satur(T) * dry / 24 * h, e = Math.min(E, Math.max(0, water - CLIMATE.soil));
        water = (water - e) * Math.exp(-(E - e) / CLIMATE.soil);
      }
      b.wet = clamp(water / CLIMATE.soil); b.pool = clamp(water - CLIMATE.soil, 0, POND);   // reszta odpływa (potoki — osobny punkt planu)
    }
  }
  const cm = (b) => b.swe * 100 / b.rho;
  function at(y = 0) {
    const h = Number.isFinite(y) ? y : 0; let i = 0; while (i < BANDS.length - 2 && h > BANDS[i + 1]) i++;
    const t = clamp((h - BANDS[i]) / (BANDS[i + 1] - BANDS[i]));
    return { temp: tempAt(h), wet: lerp(B[i].wet, B[i + 1].wet, t), pool: lerp(B[i].pool, B[i + 1].pool, t), snow: lerp(cm(B[i]), cm(B[i + 1]), t) };
  }
  reset();
  const num = (v, d, a, b) => (typeof v === 'number' && Number.isFinite(v) ? clamp(v, a, b) : d);
  return {
    get opts() { return { ...O }; },
    weather(w) { if (w && typeof w === 'object') W = { coverage: num(w.coverage, W.coverage, 0, 1), rain: num(w.rain, W.rain, 0, 1), wind: num(w.wind, W.wind, 0, 100), vis: num(w.vis, W.vis, 0.01, 200) }; },
    step(dt, w) {
      if (w) this.weather(w);
      let left = Number.isFinite(dt) && dt > 0 ? Math.min(SPAN, dt * O.pace / 3600) : 0;
      while (left > 1e-9) { const h = Math.min(SUB, left); hours(h); left -= h; }
      return this.now;
    },
    at,
    get bands() {   // śnieg ciemnieje, gdy osiada (gęstość mówi, ile leży), i jeszcze bardziej, gdy topnieje
      const A = SNOW_ALBEDO;
      return B.map((b, i) => ({ wet: b.wet, pool: b.pool, snow: cm(b), albedo: lerp(lerp(A.old, A.fresh, clamp((CLIMATE.settled - b.rho) / (CLIMATE.settled - CLIMATE.fresh))), A.melting, clamp(tempAt(BANDS[i]) / 4)) }));
    },
    grip: (y) => gripOf(at(y)),
    get now() {
      const a = at(0);
      const day = Math.floor(D); return { day, season: seasonOf(day), leaf: leafOf(D), hour: H, ...a, humidity: humidity(), wind: W.wind, rain: W.rain * (1 - iced(a.temp)), snowing: W.rain * iced(a.temp) };
    },
    // nowe ustawienia: początkowa wilgotność i śnieg działają od razu, gdy je podano; reszta stanu zostaje
    set(o) { const src = o && typeof o === 'object' ? o : {}; O = cleanConditions({ ...O, ...src }); if ('day' in src) D = O.day; if ('wet' in src) for (const b of B) { b.wet = O.wet; b.pool = poolOf(O.wet); } if ('snow' in src) for (const b of B) { b.rho = CLIMATE.fresh * 2; b.swe = O.snow * b.rho / 100; } return this.opts; },
    reset, setHour, get clock() { return O.clock; }, sun: () => sunAt(H, CLIMATE.lat, D),
    save: () => ({ day: +D.toFixed(4), hour: +H.toFixed(4), bands: B.map((b) => [+b.wet.toFixed(4), +b.swe.toFixed(3), +b.rho.toFixed(1), +b.pool.toFixed(3)]) }),
    load(s) {
      const ok = s && Array.isArray(s.bands) && s.bands.length === B.length && s.bands.every((b) => Array.isArray(b) && (b.length === 3 || b.length === 4) && b.every((v) => typeof v === 'number' && Number.isFinite(v)) && b[0] >= 0 && b[0] <= 1 && b[1] >= 0 && b[1] <= 1e5 && b[2] >= 50 && b[2] <= 900 && (b[3] === undefined || (b[3] >= 0 && b[3] <= POND + 0.001)));
      if (!ok) return false;
      B = s.bands.map(([wet, swe, rho, pool = 0]) => ({ wet, pool, swe, rho })); if (O.clock) { H = turn(num(s.hour, H, 0, 24)); D = num(s.day, D, 1, 366); } return true;   // starszy zapis nie miał kałuż ani godziny
    },
  };
}
