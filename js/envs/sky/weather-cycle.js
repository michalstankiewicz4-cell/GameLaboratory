// Zmienna pogoda: pogoda sama przechodzi między pogodami SkyKit (WEATHER) — tabela przejść (z każdej pogody własne
// szanse przejścia do innych), czas trwania pogody i przejścia, fronty jak w naturze (przy pogarszaniu najpierw
// chmury i wiatr, deszcz i pioruny później; przy rozpogadzaniu deszcz ustaje pierwszy, chmury odchodzą na końcu;
// mgła gęstnieje, gdy wiatr już osłabł), ziarno — ta sama kolejność pogód przy tym samym ziarnie. Bez rysowania:
// zwraca liczby pogody (jak WEATHER: coverage, density, haze, wind, scale, rain, vis, lightning), które laboratorium
// podaje niebu (applySky / stage.setLight). Wzorem były „zmienne warunki” aTrain (co 70–150 s do sąsiedniej pogody,
// przez 35–60 s) — tu napisane od nowa.
//
// CYCLE_DEFAULTS — { on, seed, start, hold: [min, max] s, change: [min, max] s, fronts,
//   table: { pogoda: { pogoda: waga } }, holdScale: { pogoda: mnożnik czasu trwania }, tornado: { chance, strength: [od, do], kind } }
// createWeatherCycle(opts) → {
//   step(dt) → liczby pogody (i weather — bliższa z dwóch pogód; tornado — { strength, kind } w burzy, gdy wypadło), params, time,
//   now → { from, to, u } (u 0…1 — postęp przejścia; 0 — trwa pogoda from),
//   upcoming(n) → [{ weather, at, until }] (s od teraz: początek i koniec przejścia do tej pogody; samo patrzenie nic nie zmienia),
//   force(id, change?) — przejście do pogody teraz (przez change s), dalej po tabeli,
//   save() / load(stan) → true | false — zapis gry: czas, kolejka pogód i miejsce w losowaniu (dalszy ciąg bez zmian),
//   set(opts) — nowe ustawienia (od tej samej chwili; po force() wymuszone przejście zostaje), reset(), opts }
import { WEATHER } from './skykit.js';

export const PARAMS = ['coverage', 'density', 'haze', 'wind', 'scale', 'rain', 'vis', 'lightning'];
export const CYCLE_DEFAULTS = {
  on: false, seed: 1, start: 'fair', hold: [70, 150], change: [35, 60], fronts: true,
  // wagi przejść: z burzy najczęściej w deszcz, mgła tylko z pogód spokojnych (słaby wiatr), deszcz z chmur
  table: {
    clear: { fair: 12, broken: 4, fog: 2 },
    fair: { clear: 6, broken: 10, fog: 1 },
    broken: { fair: 8, overcast: 10, clear: 2, fog: 1 },
    overcast: { broken: 8, rain: 10, fog: 1 },
    rain: { overcast: 10, storm: 6, broken: 4 },
    fog: { fair: 10, broken: 6, overcast: 4 },
    storm: { rain: 14, overcast: 6 },
  },
  holdScale: { storm: 0.5, fog: 0.8 },   // burza krótka, mgła krótsza
  // trąba powietrzna / tornado w burzy: szansa na burzę, siła (od…do), rodzaj ('auto' — nad wodą trąba wodna, nad lądem tornado)
  tornado: { chance: 0.35, strength: [0.3, 0.9], kind: 'auto' },
};
const clone = (o) => JSON.parse(JSON.stringify(o));

// powtarzalny los (mulberry32)
import { mulberry32 as rng } from '../../core/rng.js';   // generator z ziarnem (js/core/rng.js)
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const between = (r, [a, b]) => a + (b - a) * r();
// zakresy liczb pogody w zapisie (udziały 0–1, wiatr m/s, skala chmur, widzialność km)
const PARAM_RANGE = { coverage: [0, 1], density: [0, 1], haze: [0, 1], wind: [0, 100], scale: [0.05, 20], rain: [0, 1], vis: [0.01, 200], lightning: [0, 1] };
const inRange = (k, v) => typeof v === 'number' && v >= PARAM_RANGE[k][0] && v <= PARAM_RANGE[k][1];
const only = (w) => { const r = {}; for (const k of PARAMS) r[k] = w[k] ?? 0; return r; };

// postęp każdej liczby w przejściu from → to (fronty: kolejność jak w naturze)
function weights(from, to, u, fronts) {
  const all = smooth(0, 1, u);
  if (!fronts) return () => all;
  const bad = (w) => w.rain + w.coverage * w.density + w.lightning;
  const lead = smooth(0, 0.6, u), mid = smooth(0.2, 0.85, u), lag = smooth(0.45, 1, u);
  const W = bad(to) > bad(from)
    ? { coverage: lead, density: lead, scale: lead, wind: lead, haze: mid, vis: mid, rain: lag, lightning: lag }
    : { rain: lead, lightning: smooth(0, 0.35, u), wind: mid, haze: lag, vis: lag, coverage: lag, density: lag, scale: lag };
  if (to.vis < 1 && from.vis >= 1) Object.assign(W, { wind: lead, haze: lag, vis: lag });     // mgła: najpierw cichnie wiatr
  if (from.vis < 1 && to.vis >= 1) Object.assign(W, { wind: lead, haze: lead, vis: lead });   // ustępuje z wiatrem
  return (k) => W[k] ?? all;
}
function blend(from, to, u, fronts) {
  const w = weights(from, to, u, fronts), out = {};
  for (const k of PARAMS) {
    const a = from[k], b = to[k], t = w(k);
    out[k] = k === 'vis' ? Math.exp(Math.log(Math.max(0.05, a)) * (1 - t) + Math.log(Math.max(0.05, b)) * t) : a + (b - a) * t;   // widzialność w skali logarytmicznej
  }
  return out;
}

// ustawienia cyklu sprawdzone: czasy [od, do] skończone, 1–36 000 s, do ≥ od; ziarno — liczba; reszta jak podana
// (zły zapis albo argument API nie da odcinków o czasie NaN — pętla doboru odcinka bez końca)
const span = (v, d) => (Array.isArray(v) && v.length === 2 && v.every((x) => typeof x === 'number' && Number.isFinite(x) && x >= 1 && x <= 36000) && v[1] >= v[0] ? v.slice() : d.slice());
function cleanOpts(O) {
  O.hold = span(O.hold, CYCLE_DEFAULTS.hold); O.change = span(O.change, CYCLE_DEFAULTS.change);
  if (!(typeof O.seed === 'number' && Number.isFinite(O.seed))) O.seed = CYCLE_DEFAULTS.seed;
  if (!O.table || typeof O.table !== 'object') O.table = clone(CYCLE_DEFAULTS.table);
  if (!O.holdScale || typeof O.holdScale !== 'object') O.holdScale = {};
  for (const k of Object.keys(O.holdScale)) { const v = O.holdScale[k]; if (!(typeof v === 'number' && Number.isFinite(v) && v > 0 && v <= 20)) delete O.holdScale[k]; }
  return O;
}
export function createWeatherCycle(opts = {}) {
  let O = cleanOpts({ ...clone(CYCLE_DEFAULTS), ...clone(opts && typeof opts === 'object' ? opts : {}) });
  // los z licznikiem: n-ta liczba mulberry32 zależy tylko od ziarna i n, więc miejsce w ciągu da się zapisać i odtworzyć
  let nr = 0, nt = 0;
  const at = (seed, n) => rng((seed + Math.imul(n, 0x6D2B79F5)) | 0);
  function seedAt(a, b) { const f = at(O.seed, a), g = at((O.seed * 7919 + 13) >>> 0, b); nr = a; nt = b; rand = () => { nr++; return f(); }; trand = () => { nt++; return g(); }; }
  let rand, trand, segs, time = 0, params, forced = false;   // trand: osobny los trąb (ta sama kolejność pogód co bez nich); forced — po force()
  function pickNext(id) {
    const row = (Object.hasOwn(O.table, id) && O.table[id]) || {}, ids = Object.keys(row).filter((k) => Object.hasOwn(WEATHER, k) && Number.isFinite(row[k]) && row[k] > 0);
    if (!ids.length) return id;
    let r = rand() * ids.reduce((s, k) => s + row[k], 0);
    for (const k of ids) { r -= row[k]; if (r <= 0) return k; }
    return ids[ids.length - 1];
  }
  // odcinek: pogoda trwa (start … holdEnd), potem przejście do następnej (… end); from — jej liczby
  function push(weather, start) {
    const holdEnd = start + between(rand, O.hold) * (O.holdScale[weather] ?? 1);
    const tc = O.tornado || {}, tr = trand(), ts = trand();
    const tornado = weather === 'storm' && tr < (tc.chance ?? 0) ? between(() => ts, tc.strength || [0.3, 0.9]) : 0;
    segs.push({ weather, from: only(WEATHER[weather]), start, holdEnd, end: holdEnd + between(rand, O.change), next: pickNext(weather), tornado });
  }
  function ensure(n) { while (segs.length < n) { const s = segs[segs.length - 1]; push(s.next, s.end); } }
  function current() {
    let i = segs.findIndex((x) => time < x.end);
    for (let n = 0; i < 0 && n < 100000; n++) { ensure(segs.length + 1); if (segs.length > 2000) segs.splice(0, segs.length - 2); i = segs.findIndex((x) => time < x.end); }
    if (i < 0) { const keep = time; reset(); time = keep; i = 0; segs[0].end = Math.max(segs[0].end, time + 1); }   // czas poza zasięgiem: cykl od nowa
    if (i > 0) { segs.splice(0, i); i = 0; }   // minione odcinki nie są potrzebne
    return segs[0];
  }
  function reset() { forced = false; seedAt(0, 0); segs = []; time = 0; push(typeof O.start === 'string' && Object.hasOwn(WEATHER, O.start) ? O.start : 'fair', 0); }
  function evaluate() {
    const s = current(), u = time <= s.holdEnd ? 0 : (time - s.holdEnd) / (s.end - s.holdEnd);
    params = u <= 0 ? { ...s.from } : blend(s.from, only(WEATHER[s.next]), u, O.fronts);
    params.weather = u < 0.5 ? s.weather : s.next;
    params.tornado = s.tornado > 0 && u <= 0 ? { strength: s.tornado, kind: (O.tornado && O.tornado.kind) || 'auto' } : null;   // w burzy; z jej końcem gaśnie
    return { s, u };
  }
  reset(); evaluate();
  const api = {
    get opts() { return clone(O); },
    get time() { return time; },
    get params() { return { ...params }; },
    get now() { const { s, u } = evaluate(); return { from: s.weather, to: s.next, u }; },
    step(dt = 0) { dt = +dt; if (Number.isFinite(dt) && dt > 0) time += Math.min(dt, 86400); evaluate(); return { ...params }; },   // krok skończony, najwyżej doba
    upcoming(n = 6) {
      n = Math.round(+n); if (!(n >= 1 && n <= 50)) throw new Error('upcoming: 1–50 weathers');
      current(); const keep = segs.slice(), a = nr, b = nt; ensure(n + 1);   // prognoza na kopii: kolejka i los zostają, jak były
      const out = segs.slice(0, n).map((g) => ({ weather: g.next, at: Math.max(0, g.holdEnd - time), until: g.end - time }));
      segs = keep; seedAt(a, b); return out;
    },
    force(id, change) {
      if (typeof id !== 'string' || !Object.hasOwn(WEATHER, id)) throw new Error(`no weather "${typeof id === 'string' ? id : typeof id}" (${Object.keys(WEATHER).join(', ')})`);
      if (change != null && !(typeof change === 'number' && Number.isFinite(change) && change >= 1 && change <= 36000)) throw new Error('force: change 1–36 000 s');
      const s = current(), name = time <= s.holdEnd ? s.weather : s.next;
      const dur = Math.max(1, change != null ? +change : between(rand, O.change));
      segs = [{ weather: name, from: only(params), start: time, holdEnd: time, end: time + dur, next: id, tornado: 0 }];
      push(id, time + dur); forced = true;
      evaluate(); return api.now;
    },
    save() { current(); return { time, forced, n: [nr, nt], segs: segs.map((g) => ({ ...g, from: { ...g.from } })) }; },
    load(d) {
      const fin = Number.isFinite, own = (id) => typeof id === 'string' && Object.hasOwn(WEATHER, id);
      const ok = d && typeof d === 'object' && fin(d.time) && d.time >= 0 && d.time < 1e12 && Array.isArray(d.n) && d.n.length === 2 && d.n.every((x) => Number.isInteger(x) && x >= 0) && Array.isArray(d.segs) && d.segs.length > 0 && d.segs.length <= 2000
        && d.segs.every((g, i) => g && own(g.weather) && own(g.next) && fin(g.start) && fin(g.holdEnd) && fin(g.end) && g.start <= g.holdEnd && g.holdEnd < g.end && fin(g.tornado) && g.tornado >= 0 && g.tornado <= 1 && g.from && PARAMS.every((k) => inRange(k, g.from[k])) && (!i || g.start === d.segs[i - 1].end));
      if (!ok || d.time < d.segs[0].start || !(d.time < d.segs[d.segs.length - 1].end)) return false;   // chwila zapisu leży w jednym z odcinków
      time = d.time; forced = !!d.forced; seedAt(d.n[0], d.n[1]);
      segs = d.segs.map((g) => ({ weather: g.weather, from: only(g.from), start: g.start, holdEnd: g.holdEnd, end: g.end, next: g.next, tornado: g.tornado }));
      evaluate(); return true;
    },
    // nowe ustawienia od tej samej chwili: przebieg z ziarna odtworzony do obecnego czasu; po force() — wymuszone
    // przejście zostaje (bieżący odcinek), dalsze odcinki już z nowych ustawień
    set(o = {}) {
      const keep = time, cur = forced ? current() : null;
      O = cleanOpts({ ...O, ...clone(o && typeof o === 'object' ? o : {}) });
      if (cur) segs = [cur]; else { reset(); time = keep; }
      evaluate();
    },
    reset() { reset(); evaluate(); },
  };
  return api;
}
