// EditKit — montaż filmu jako dane: projekt (JSON) z ujęciami po kolei, przejściami, korekcją barwną ujęcia, napisami
// i ścieżkami dźwięku. Czas filmu (T) idzie po ujęciach; każde ujęcie ma swój czas świata (akcji): domyślnie ciągły —
// zaczyna się tam, gdzie skończyło poprzednie — albo ustawiony (powtórka tej samej chwili z innej kamery).
// Przejście na początku ujęcia: cięcie, przenikanie (koniec poprzedniego ujęcia nakłada się na początek tego —
// poprzednie gra dalej przez czas przenikania) albo wyłonienie z czerni; na końcu: cięcie albo wyciemnienie.
// Animacja: klatki kluczowe ujęcia (shot.anim: { 'lens.focal': ścieżka, 'params.height': …, 'grade.exposure': … } — czas
// od początku ujęcia) i akcji (world.speedKeys — prędkość auta w km/h, world.tornadoKeys — siła trąby; czas świata),
// trasa auta (world.route: droga prosto, zawracanie albo własne punkty world.points), ścieżka kamery (shot.path).
// Plan zdjęciowy (world.set): 'road' — droga z Polonezem i trąbą, 'studio' — studio filmowe z prowadzącymi przy stole
// (world.studio: hostA, hostB — postacie w fotelach, slides — obrazy na ekranie w czasie akcji); kwestia w studiu ma gest
// (gesture) i spojrzenie (look). say — zapis do wymowy, gdy różni się od napisu (np. „Klod” — „Claude”).
// normalizeProject(p) → projekt tylko z poprawnymi polami; layout(p) → ujęcia z czasem filmu i świata;
// at(p, T) → { a, b, mix, fade, k } — co widać w chwili T; drawTitles(ctx2d, rect, p, T) — napisy na płótnie.
import { RIGS, rigDefaults, rigsOf } from './rigs.js';
import { CHARACTER_LIST, GESTURES } from '../../models/characters/list.js';
import { ASPECTS, SENSORS } from './lens.js';
import { normalizeTrack, sample } from './anim.js';
import { CAMERA_TEST } from './films/camera-test.js';
import { PIGEON } from './films/pigeon.js';

export const TRANSITIONS_IN = { cut: 'Cięcie', dissolve: 'Przenikanie', fade: 'Z czerni' };
export const TRANSITIONS_OUT = { cut: 'Cięcie', fade: 'Do czerni' };
export const TITLE_KINDS = { title: 'Tytuł (środek, duży)', subtitle: 'Napis dialogowy (na dole)', caption: 'Podpis miejsca (w rogu)', credits: 'Napisy (środek, małe)' };
export const GRADE = { exposure: 0, temperature: 0, tint: 0, contrast: 1, saturation: 1 };
export const SHOTS_MAX = 200, SHOT_DUR = [0.25, 600];   // najwięcej ujęć w filmie, długość ujęcia (s)
// zakresy kluczy akcji (world.…Keys)
export const WORLD_RANGE = { speedKeys: [-40, 160], tornadoKeys: [0, 1], tornadoXKeys: [-1100, 1100], tornadoZKeys: [-1100, 1100] };
export const GRADE_RANGE = { exposure: [-3, 3], temperature: [-1, 1], tint: [-1, 1], contrast: [0.5, 1.6], saturation: [0, 2] };
export const TRACKS = { voice: 'Dialog', engine: 'Silnik Poloneza', wind: 'Wiatr', tornado: 'Trąba' };
// obsada (LifeKit, js/labs/film-camera/cast.js) i kwestie: who — driver | passenger, at — czas akcji (świata), mood, sub — napis
export const ROLES = { driver: 'Kierowca', passenger: 'Pasażer' };
export const SETS = { road: 'Droga (Polonez, trąba)', studio: 'Studio filmowe (stół, ekran)' };
export const HOST_ROLES = { hostA: 'Prowadzący A', hostB: 'Prowadzący B' };
export const rolesOf = (set) => (set === 'studio' ? HOST_ROLES : ROLES);
export const tracksOf = (set) => (set === 'studio' ? { voice: TRACKS.voice } : TRACKS);   // w studiu cisza poza głosem
export const GAZES = { camera: 'W kamerę', partner: 'Na rozmówcę', screen: 'Na ekran', table: 'Na stół', pigeon: 'Na gołębia', sheet: 'Na kartkę' };
export const PLACES = { chair: 'W fotelu', screen: 'Przy ekranie', side: 'Obok stołu', front: 'Przed stołem' };
export const BIRD_DO = { stand: 'Stoi', peck: 'Dziobie', walk: 'Idzie do', fly: 'Leci do', gone: 'Nie ma go' };
export const BIRD_SPOTS = { table: 'Stół, środek', tableLeft: 'Stół, z lewej', tableRight: 'Stół, z prawej', screen: 'Na ekranie', chair: 'Na oparciu fotela B', head: 'Na głowie prowadzącego A', shoulder: 'Na ramieniu prowadzącego A', away: 'Poza kadrem' };
export const MOODS = { none: 'Spokojnie', smile: 'Uśmiech', surprised: 'Zaskoczenie', afraid: 'Strach', angry: 'Złość', sad: 'Smutek' };
const ACTOR = { on: true, height: 1.78, build: 0.4, tone: 1, hairColor: 1, suit: 0, seed: 3, hz: 118, size: 1 };
export function normalizeActor(a, d) {
  a = a && typeof a === 'object' ? a : {};
  const int = (v, n, dv) => (Number.isInteger(v) && v >= 0 && v < n ? v : dv);
  return { on: typeof a.on === 'boolean' ? a.on : d.on, height: num(a.height, 1.5, 2.05, d.height), build: num(a.build, 0, 1, d.build), tone: int(a.tone, 6, d.tone), hairColor: int(a.hairColor, 6, d.hairColor),
    suit: int(a.suit, 6, d.suit), seed: int(a.seed, 1000, d.seed), hz: num(a.hz, 60, 320, d.hz), size: num(a.size, 0.7, 1.4, d.size) };
}
export const ACTORS_DEFAULT = { driver: { ...ACTOR }, passenger: { ...ACTOR, on: false, height: 1.68, build: 0.3, hairColor: 4, suit: 3, seed: 8, hz: 205, size: 0.86 } };
const SWAP = { driver: 'hostA', passenger: 'hostB', hostA: 'driver', hostB: 'passenger' };
export function normalizeLine(l = {}, set = 'road') {
  l = l && typeof l === 'object' ? l : {};
  const roles = rolesOf(set), who = typeof l.who === 'string' && Object.hasOwn(roles, l.who) ? l.who : typeof l.who === 'string' && Object.hasOwn(SWAP, l.who) ? SWAP[l.who] : Object.keys(roles)[0];
  return { who, say: str(l.say, 300, ''), ...(set === 'studio' ? { gesture: oneOf(l.gesture, GESTURES, 'explain'), look: oneOf(l.look, GAZES, 'camera') } : {}), at: num(l.at, 0, 36000, 0), text: str(l.text, 300, '…'), mood: oneOf(l.mood, MOODS, 'none'), sub: typeof l.sub === 'boolean' ? l.sub : true };
}
// studio: kto siedzi ('' — pusty fotel), nagrany głos odcinka (voice — folder w assets/voices/), gdzie prowadzący jest (places),
// na co patrzy poza kwestiami (looks), co robi gołąb (pigeon), czy na stole leży kartka z rysunkiem (sheet) i co jest na ekranie ({ at — czas akcji, title, text (wiersze), image — obrazek z assets/ })
const HOST = (v, d) => (v === '' || CHARACTER_LIST.some((c) => c.id === v) ? v : d);
const IMAGE = /^assets\/(?:[\w-]+\/)*[\w-]+(?:\.[\w-]+)*\.(?:jpg|jpeg|png|webp)$/;
export const normalizeSlide = (s) => { s = s && typeof s === 'object' ? s : {}; return { at: num(s.at, 0, 36000, 0), title: str(s.title, 80, ''), text: str(s.text, 400, ''), image: typeof s.image === 'string' && s.image.length < 200 && IMAGE.test(s.image) ? s.image : '' }; };
export function normalizeStudio(s) {
  s = s && typeof s === 'object' ? s : {};
  const time = (l, f) => (Array.isArray(l) ? l : []).slice(0, 200).map((x) => f(x && typeof x === 'object' ? x : {})).sort((a, b) => a.at - b.at), who = (v) => oneOf(v, HOST_ROLES, 'hostA');
  return { hostA: HOST(s.hostA, 'robot-watchmaker'), hostB: HOST(s.hostB, ''), voice: typeof s.voice === 'string' && s.voice.length <= 60 && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(s.voice) ? s.voice : '', sheet: s.sheet !== false,
    places: time(s.places, (x) => ({ at: num(x.at, 0, 36000, 0), who: who(x.who), to: oneOf(x.to, PLACES, 'chair') })),
    looks: time(s.looks, (x) => ({ at: num(x.at, 0, 36000, 0), who: who(x.who), look: oneOf(x.look, GAZES, 'camera') })),
    pigeon: time(s.pigeon, (x) => ({ at: num(x.at, 0, 36000, 0), do: oneOf(x.do, BIRD_DO, 'stand'), to: oneOf(x.to, BIRD_SPOTS, ''), coo: x.coo === true })),
    slides: (Array.isArray(s.slides) ? s.slides : []).slice(0, 100).map(normalizeSlide).sort((a, b) => a.at - b.at) };
}
// trasy auta: punkty [x, z] (m) toru środka auta; droga — prosto prawym pasem w kółko (bez punktów)
export const ROUTES = {
  road: { label: 'Prosto drogą (w kółko)', points: null },
  uturn: { label: 'Zawracanie na drodze', points: [[-1.45, -60], [-1.45, 16], [-2.8, 30], [-4.6, 40], [-5.0, 46.0], [-3.82, 49.64], [-0.72, 51.9], [3.12, 51.9], [6.22, 49.64], [7.4, 46.0], [7.0, 37], [3.6, 26], [1.6, 14], [1.45, 2], [1.45, -60]] },
  custom: { label: 'Własna trasa (punkty)', points: null },
};
// parametry ujęcia, które mogą mieć klatki kluczowe: [ścieżka, opis, min, max, krok, jednostka]
export function animPaths(shot) {
  return [['lens.focal', 'Ogniskowa', 8, 600, 1, 'mm'], ['lens.focus', 'Ostrość', 0.3, 1000, 0.1, 'm'], ['lens.stop', 'Przysłona', 0.95, 32, 0.1, 'f/'],
    ...RIGS[shot.rig].params.filter(([, , lo, hi, step, , , names]) => !names && !(lo === 0 && hi === 1 && step === 1)).map(([k, l, lo, hi, step, , u]) => ['params.' + k, l, lo, hi, step, u]),
    ...Object.keys(GRADE).map((k) => ['grade.' + k, { exposure: 'Ekspozycja', temperature: 'Temperatura', tint: 'Odcień', contrast: 'Kontrast', saturation: 'Nasycenie' }[k], GRADE_RANGE[k][0], GRADE_RANGE[k][1], 0.01, ''])];
}
// kolejne punkty w tym samym miejscu to jeden punkt (ścieżka bez długości nie ma kierunku)
const distinct = (l) => l.filter((p, i) => !i || p.some((v, j) => v !== l[i - 1][j]));
const pt3 = (p) => Array.isArray(p) && p.length === 3 && p.every((x) => Number.isFinite(x) && Math.abs(x) <= 5000);
const pt2 = (p) => Array.isArray(p) && p.length === 2 && p.every((x) => Number.isFinite(x) && Math.abs(x) <= 5000);
const FPS = [24, 25, 30, 48, 60];

const num = (v, lo, hi, d) => (Number.isFinite(v) && v >= lo && v <= hi ? v : d);
const str = (v, max, d) => (typeof v === 'string' ? v.slice(0, max) : d);
const oneOf = (v, obj, d) => (typeof v === 'string' && Object.hasOwn(obj, v) ? v : d);

export function normalizeShot(s = {}, i = 0, set = 'road') {
  s = s && typeof s === 'object' ? s : {};
  const rig = typeof s.rig === 'string' && rigsOf(set).includes(s.rig) ? s.rig : set === 'studio' ? 'wide' : 'tracking', own = RIGS[rig].lens || { focal: 35, stop: 2.8 };
  const d = rigDefaults(rig), P = s.params && typeof s.params === 'object' ? s.params : {};
  const params = Object.fromEntries(RIGS[rig].params.map(([k, , lo, hi]) => [k, num(P[k], lo, hi, d[k])]));
  const L = s.lens && typeof s.lens === 'object' ? s.lens : {}, G = s.grade && typeof s.grade === 'object' ? s.grade : {};
  const tin = s.in && typeof s.in === 'object' ? s.in : {}, tout = s.out && typeof s.out === 'object' ? s.out : {};
  const o = {
    name: str(s.name, 60, `Ujęcie ${i + 1}`), dur: num(s.dur, ...SHOT_DUR, 4), world: s.world === null || s.world === undefined ? null : num(s.world, 0, 36000, null),
    rig, params,
    lens: { focal: num(L.focal, 8, 600, own.focal), stop: num(L.stop, 0.95, 32, own.stop), focus: L.focus === 'auto' || L.focus === undefined ? 'auto' : num(L.focus, 0.3, 1000, 'auto') },
    grade: Object.fromEntries(Object.entries(GRADE).map(([k, dv]) => [k, num(G[k], GRADE_RANGE[k][0], GRADE_RANGE[k][1], dv)])),
    in: { type: oneOf(tin.type, TRANSITIONS_IN, 'cut'), dur: num(tin.dur, 0.04, 10, 1) },
    out: { type: oneOf(tout.type, TRANSITIONS_OUT, 'cut'), dur: num(tout.dur, 0.04, 10, 1) },
    path: Array.isArray(s.path) ? distinct(s.path.filter(pt3)).slice(0, 64) : null,
    anim: {},
  };
  if (o.path && o.path.length < 2) o.path = null;
  const A = s.anim && typeof s.anim === 'object' ? s.anim : {};
  for (const [k, , lo, hi] of animPaths(o)) if (Object.hasOwn(A, k)) { const tr = normalizeTrack(A[k], lo, hi); if (tr) o.anim[k] = tr; }
  return o;
}
// ujęcie w chwili local (s od początku ujęcia): wartości z klatek kluczowych; postęp na ścieżce bez kluczy — od 0 do 1
// przez całe ujęcie; krzywa między kluczami nie wychodzi poza zakres parametru
const ranges = {};
const rangesOf = (s) => ranges[s.rig] || (ranges[s.rig] = Object.fromEntries(animPaths(s).map(([k, , lo, hi]) => [k, [lo, hi]])));
export function shotAt(s, local) {
  const o = { ...s, lens: { ...s.lens }, params: { ...s.params }, grade: { ...s.grade } };
  for (const [k, tr] of Object.entries(s.anim)) { const [g, f] = k.split('.'); o[g][f] = sample(tr, local, ...(rangesOf(s)[k] || [])); }
  if (s.rig === 'path') { if (!s.anim['params.progress']) o.params.progress = Math.max(0, Math.min(1, local / s.dur)); o.params.points = s.path; }
  return o;
}
export function normalizeTitle(t = {}) {
  t = t && typeof t === 'object' ? t : {};
  return { text: str(t.text, 400, 'Napis'), at: num(t.at, 0, 36000, 0), dur: num(t.dur, 0.25, 600, 3), kind: oneOf(t.kind, TITLE_KINDS, 'title') };
}
// czy to w ogóle projekt filmu (plik z dysku): obiekt z listą ujęć
export const isProject = (p) => !!p && typeof p === 'object' && Array.isArray(p.shots);
export function normalizeProject(p = {}) {
  p = p && typeof p === 'object' ? p : {};
  const W = p.world && typeof p.world === 'object' ? p.world : {}, set = oneOf(W.set, SETS, 'road');
  const shots = (Array.isArray(p.shots) ? p.shots : []).slice(0, SHOTS_MAX).map((s, i) => normalizeShot(s, i, set));
  if (!shots.length) shots.push(normalizeShot({}, 0, set));
  const A = p.audio && typeof p.audio === 'object' ? p.audio : {};
  return {
    title: str(p.title, 120, 'Bez tytułu'), fps: FPS.includes(p.fps) ? p.fps : 24, aspect: oneOf(p.aspect, ASPECTS, '2.39'), sensor: oneOf(p.sensor, SENSORS, 's35'),
    angle: num(p.angle, 0, 360, 180),
    world: { set, studio: normalizeStudio(W.studio), speed: num(W.speed, 0, 160, 60), paint: Number.isInteger(W.paint) && W.paint >= 0 && W.paint < 7 ? W.paint : 0, lights: typeof W.lights === 'boolean' ? W.lights : true,
      tornado: num(W.tornado, 0, 1, 0.6), weather: typeof W.weather === 'string' ? W.weather.slice(0, 20) : 'overcast', sunEl: num(W.sunEl, -6, 70, 18), sunAz: num(W.sunAz, 0, 360, 230),
      route: oneOf(W.route, ROUTES, 'road'), points: Array.isArray(W.points) ? distinct(W.points.filter(pt2)).slice(0, 200) : [], start: W.start === undefined || W.start === null ? null : num(W.start, -800, 5000, null),
      speedKeys: normalizeTrack(W.speedKeys, ...WORLD_RANGE.speedKeys), tornadoKeys: normalizeTrack(W.tornadoKeys, ...WORLD_RANGE.tornadoKeys),
      tornadoX: num(W.tornadoX, -1100, 1100, -520), tornadoZ: num(W.tornadoZ, -1100, 1100, 760), tornadoXKeys: normalizeTrack(W.tornadoXKeys, ...WORLD_RANGE.tornadoXKeys), tornadoZKeys: normalizeTrack(W.tornadoZKeys, ...WORLD_RANGE.tornadoZKeys),
      actors: { driver: normalizeActor(W.actors && W.actors.driver, ACTORS_DEFAULT.driver), passenger: normalizeActor(W.actors && W.actors.passenger, ACTORS_DEFAULT.passenger) },
      enter: W.enter === undefined || W.enter === null ? null : num(W.enter, 0, 36000, null) },
    shots, titles: (Array.isArray(p.titles) ? p.titles : []).slice(0, 200).map(normalizeTitle),
    lines: (Array.isArray(p.lines) ? p.lines : []).slice(0, 200).map((l) => normalizeLine(l, set)).sort((a, b) => a.at - b.at),
    audio: Object.fromEntries(Object.keys(TRACKS).map((k) => [k, num(A[k], 0, 2, 1)])),
  };
}

// przykładowy projekt: próba „Łowców burz” — przelot drona z tytułem, auto z boku, oczy kierowcy, statyw z przenikaniem,
// kran z wyciemnieniem i napisami końcowymi
export const SAMPLE = {
  title: 'Łowcy burz — próba', fps: 24, aspect: '2.39', sensor: 's35', angle: 180,
  world: { speed: 60, paint: 0, lights: true, tornado: 0.6, weather: 'overcast', sunEl: 18, sunAz: 230 },
  shots: [
    { name: 'Przelot nad polami', dur: 5, rig: 'drone', params: { height: 30, dist: 40, orbit: 6, angle: -150 }, lens: { focal: 24, stop: 5.6 }, in: { type: 'fade', dur: 1.5 }, grade: { saturation: 0.85, temperature: -0.2 } },
    { name: 'Polonez z boku', dur: 4, rig: 'tracking', lens: { focal: 35, stop: 2.8 }, grade: { saturation: 0.9 } },
    { name: 'Droga przez szybę', dur: 3.5, rig: 'pov', params: { look: -12, down: 4 }, lens: { focal: 24, stop: 4 } },
    { name: 'Przejazd obok statywu', dur: 4, rig: 'tripod', params: { side: -8, height: 1.3, at: -40, pan: 1 }, lens: { focal: 85, stop: 2 }, in: { type: 'dissolve', dur: 1 } },
    { name: 'Kran w górę', dur: 5, rig: 'crane', params: { side: -9, at: 30, arm: 8, column: 1.6 }, lens: { focal: 28, stop: 5.6 }, out: { type: 'fade', dur: 2 }, grade: { exposure: -0.2, contrast: 1.1, saturation: 0.8 } },
  ],
  titles: [
    { text: 'ŁOWCY BURZ', at: 1, dur: 3.5, kind: 'title' },
    { text: 'Gdzieś na Mazowszu, sierpień', at: 5.3, dur: 3, kind: 'caption' },
    { text: 'Tornado.io · GameLaboratory', at: 19, dur: 2.5, kind: 'credits' },
  ],
  audio: { engine: 1, wind: 1, tornado: 1 },
};

// drugi przykład: zawracanie — prędkość z klatek kluczowych (hamowanie, łuk, przyspieszenie), dron po ścieżce nad
// zakrętem z najazdem ogniskowej, statyw z przeciąganiem ostrości, ścieżka wokół auta przy odjeździe
export const SAMPLE_UTURN = {
  title: 'Zawracanie', fps: 24, aspect: '2.39', sensor: 's35', angle: 180,
  world: { route: 'uturn', start: 0, paint: 1, lights: true, tornado: 0.7, weather: 'overcast', sunEl: 16, sunAz: 230,
    speedKeys: { ease: 'smooth', keys: [{ t: 0, v: 50 }, { t: 4, v: 50 }, { t: 7, v: 17 }, { t: 17, v: 15 }, { t: 21, v: 60 }, { t: 26, v: 80 }] } },
  shots: [
    { name: 'Podjazd', dur: 6, rig: 'tracking', params: { side: 9, height: 1.2, lead: 0, aim: 0.4 }, lens: { focal: 35, stop: 2.8 }, in: { type: 'fade', dur: 1 } },
    { name: 'Zawracanie z góry', dur: 9, rig: 'path', params: { car: 0, aim: 1 }, path: [[-30, 22, 10], [-12, 28, 40], [12, 26, 62], [30, 20, 80]], lens: { focal: 35, stop: 5.6 },
      in: { type: 'dissolve', dur: 0.8 }, anim: { 'lens.focal': { ease: 'smooth', keys: [{ t: 0, v: 28 }, { t: 9, v: 55 }] } } },
    { name: 'Ostrość na auto', dur: 5, rig: 'tripod', params: { side: 10, height: 1.3, at: 26, pan: 1 }, lens: { focal: 85, stop: 1.4, focus: 2.5 },
      anim: { 'lens.focus': { ease: 'smooth', keys: [{ t: 0.4, v: 2.5 }, { t: 2, v: 12 }] } } },
    { name: 'Odjazd', dur: 5, rig: 'path', params: { car: 1, aim: 1 }, lens: { focal: 24, stop: 4 }, out: { type: 'fade', dur: 1.5 } },
  ],
  titles: [{ text: 'Zawracanie', at: 0.6, dur: 3, kind: 'caption' }],
  audio: { engine: 1, wind: 1, tornado: 1 },
};
// trzeci przykład: wsiadanie i rozmowa — kierowca wsiada (pasażerka już siedzi), rozmowa, ruszają, „Tam… patrz!”
export const SAMPLE_TALK = {
  title: 'Rozmowa w Polonezie', fps: 24, aspect: '2.39', sensor: 's35', angle: 180,
  world: { route: 'road', start: 600, paint: 0, lights: true, tornado: 0.7, weather: 'overcast', sunEl: 16, sunAz: 230, enter: 1,
    speedKeys: { ease: 'smooth', keys: [{ t: 0, v: 0 }, { t: 8.6, v: 0 }, { t: 12, v: 45 }, { t: 22, v: 60 }] },
    actors: { driver: { on: true }, passenger: { on: true } } },
  shots: [
    { name: 'Wsiadanie', dur: 4.6, rig: 'tripod', params: { side: 6.5, height: 1.5, at: -192, pan: 1 }, lens: { focal: 28, stop: 4 }, in: { type: 'fade', dur: 1 } },
    { name: 'Przez szybę', dur: 7, rig: 'hood', params: { back: 1, x: 0, z: 1.55 }, lens: { focal: 28, stop: 2.8 } },
    { name: 'Ruszamy', dur: 3.4, rig: 'tracking', params: { side: 8, height: 1.2, lead: 0, aim: 0.4 }, lens: { focal: 35, stop: 2.8 } },
    { name: 'Tam… patrz!', dur: 4, rig: 'hood', params: { back: 1, x: 0.2, z: 1.55 }, lens: { focal: 50, stop: 2 } },
    { name: 'Lej nad polem', dur: 5, rig: 'pov', params: { look: -38, down: 2 }, lens: { focal: 35, stop: 4 }, out: { type: 'fade', dur: 1.5 } },
  ],
  lines: [
    { who: 'driver', at: 5.2, text: 'No to jedziemy.', mood: 'smile' },
    { who: 'passenger', at: 7, text: 'Radio mówi, że będzie trąba.', mood: 'none' },
    { who: 'driver', at: 15.6, text: 'Tam… patrz! Lej nad polem!', mood: 'surprised' },
    { who: 'passenger', at: 18.4, text: 'Jedź bliżej!', mood: 'afraid' },
  ],
  titles: [],
  audio: { voice: 1, engine: 1, wind: 1, tornado: 1 },
};
// cały film „Łowcy burz” — trzy próby złączone w jedną akcję: pola i tytuł (próba „Łowcy burz”), wsiadanie i rozmowa
// („Rozmowa w Polonezie”), trąba idzie w stronę drogi, zawracanie i ucieczka („Zawracanie”). Jedna trasa (własna:
// prosto, zawrotka jak w „Zawracaniu”, z powrotem drugim pasem), prędkość i miejsce trąby z kluczy w czasie akcji.
const UZ = -186;   // przesunięcie zawrotki z próby „Zawracanie” wzdłuż drogi
export const SAMPLE_FILM = {
  title: 'Łowcy burz', fps: 24, aspect: '2.39', sensor: 's35', angle: 180,
  world: { route: 'custom', start: 0, paint: 0, lights: true, tornado: 0.6, weather: 'overcast', sunEl: 16, sunAz: 230, enter: 6,
    points: [[-1.45, -750], ...ROUTES.uturn.points.slice(1, -1).map(([x, z]) => [x, z + UZ]), [1.45, -890]],
    speedKeys: { ease: 'smooth', keys: [{ t: 0, v: 0 }, { t: 16, v: 0 }, { t: 20, v: 50 }, { t: 24, v: 65 }, { t: 44, v: 70 }, { t: 50, v: 40 }, { t: 53, v: 15 }, { t: 61, v: 15 }, { t: 65, v: 50 }, { t: 71, v: 95 }, { t: 82, v: 100 }] },
    tornadoKeys: { ease: 'smooth', keys: [{ t: 0, v: 0.55 }, { t: 30, v: 0.75 }, { t: 50, v: 0.95 }, { t: 60, v: 1 }] },
    tornadoX: -480, tornadoZ: 200,
    tornadoXKeys: { ease: 'linear', keys: [{ t: 0, v: -480 }, { t: 30, v: -400 }, { t: 40, v: -330 }, { t: 55, v: -170 }, { t: 65, v: -60 }, { t: 75, v: 40 }, { t: 90, v: 150 }] },
    tornadoZKeys: { ease: 'linear', keys: [{ t: 0, v: 200 }, { t: 30, v: 100 }, { t: 40, v: 60 }, { t: 55, v: 0 }, { t: 65, v: -90 }, { t: 75, v: -180 }, { t: 90, v: -260 }] },
    actors: { driver: { on: true }, passenger: { on: true } } },
  shots: [
    { name: 'Pola', dur: 6, world: 0, rig: 'drone', params: { height: 30, dist: 40, orbit: 6, angle: -150 }, lens: { focal: 24, stop: 5.6 }, in: { type: 'fade', dur: 1.5 }, grade: { saturation: 0.85, temperature: -0.2 } },
    { name: 'Wsiadanie', dur: 5, world: 5.5, rig: 'tripod', params: { side: 6.5, height: 1.5, at: -742, pan: 1 }, lens: { focal: 28, stop: 4 }, in: { type: 'dissolve', dur: 1 } },
    { name: 'Przez szybę', dur: 6.5, world: 10.5, rig: 'hood', params: { back: 1, x: 0, z: 1.55 }, lens: { focal: 28, stop: 2.8 } },
    { name: 'Ruszamy', dur: 4, world: 16.5, rig: 'tracking', params: { side: 8, height: 1.2, lead: 0, aim: 0.4 }, lens: { focal: 35, stop: 2.8 } },
    { name: 'Droga przez szybę', dur: 3.5, world: 21, rig: 'pov', params: { look: -12, down: 4 }, lens: { focal: 24, stop: 4 } },
    { name: 'Tam… patrz!', dur: 4, world: 25, rig: 'hood', params: { back: 1, x: 0.2, z: 1.55 }, lens: { focal: 50, stop: 2 } },
    { name: 'Lej nad polem', dur: 4.5, world: 29, rig: 'pov', params: { look: -32, down: -4 }, lens: { focal: 50, stop: 4 } },
    { name: 'Jedź bliżej', dur: 3, world: 33.5, rig: 'hood', params: { back: 1, x: -0.35, z: 1.55 }, lens: { focal: 50, stop: 2 } },
    { name: 'Z tyłu, trąba w tle', dur: 4.5, world: 37, rig: 'tracking', params: { side: 6, height: 1.4, lead: -8, aim: 0.4 }, lens: { focal: 35, stop: 4 } },
    { name: 'Idzie na drogę', dur: 4, world: 42, rig: 'pov', params: { look: -50, down: -2 }, lens: { focal: 28, stop: 4 } },
    { name: 'Prosto na nas', dur: 3, world: 46, rig: 'hood', params: { back: 1, x: -0.35, z: 1.55 }, lens: { focal: 50, stop: 2 } },
    { name: 'Zawracamy', dur: 2.8, world: 49, rig: 'hood', params: { back: 1, x: 0, z: 1.55 }, lens: { focal: 28, stop: 2.8 } },
    { name: 'Zawracanie z góry', dur: 9, world: 52, rig: 'path', params: { car: 0, aim: 1 }, path: [[-30, 22, 10 + UZ], [-12, 28, 40 + UZ], [12, 26, 62 + UZ], [30, 20, 80 + UZ]], lens: { focal: 35, stop: 5.6 },
      anim: { 'lens.focal': { ease: 'smooth', keys: [{ t: 0, v: 28 }, { t: 9, v: 45 }] } } },
    { name: 'Ostrość na auto', dur: 5, world: 60, rig: 'tripod', params: { side: 10, height: 1.3, at: 26 + UZ, pan: 1 }, lens: { focal: 85, stop: 1.4, focus: 2.5 },
      anim: { 'lens.focus': { ease: 'smooth', keys: [{ t: 0.3, v: 2.5 }, { t: 1.2, v: 27.5 }, { t: 2.4, v: 27 }, { t: 3.2, v: 21 }, { t: 3.7, v: 16 }, { t: 4.2, v: 10.5 }, { t: 4.8, v: 6 }] } } },
    { name: 'Odjazd', dur: 5, world: 65, rig: 'path', params: { car: 1, aim: 1 }, lens: { focal: 24, stop: 4 } },
    { name: 'Ucieczka', dur: 4, world: 70, rig: 'tracking', params: { side: 4, height: 1.4, lead: 10, aim: 0 }, lens: { focal: 35, stop: 4 } },
    { name: 'Kran w górę', dur: 7, world: 75, rig: 'crane', params: { side: -9, at: -560, arm: 8, column: 1.6 }, lens: { focal: 28, stop: 5.6 }, out: { type: 'fade', dur: 2.5 }, grade: { exposure: -0.2, contrast: 1.1, saturation: 0.8 } },
  ],
  lines: [
    { who: 'driver', at: 11, text: 'No to jedziemy.', mood: 'smile' },
    { who: 'passenger', at: 12.6, text: 'Radio mówi, że będzie trąba.', mood: 'none' },
    { who: 'driver', at: 25.4, text: 'Tam… patrz! Lej nad polem!', mood: 'surprised' },
    { who: 'passenger', at: 33.8, text: 'Jedź bliżej!', mood: 'smile' },
    { who: 'passenger', at: 46.3, text: 'Ona idzie prosto na drogę!', mood: 'afraid' },
    { who: 'driver', at: 49.2, text: 'Zawracamy! Trzymaj się!', mood: 'afraid' },
  ],
  titles: [
    { text: 'ŁOWCY BURZ', at: 1, dur: 4, kind: 'title' },
    { text: 'Gdzieś na Mazowszu, sierpień', at: 6.3, dur: 3.5, kind: 'caption' },
    { text: 'Tornado.io · GameLaboratory', at: 76, dur: 4, kind: 'credits' },
  ],
  audio: { voice: 1, engine: 1, wind: 1, tornado: 1 },
};
export const SAMPLES = { pigeon: ['Gołąb w studiu (Claude, odcinek 1)', PIGEON], cameraTest: ['Próba kamery (Claude w studiu)', CAMERA_TEST], film: ['Łowcy burz (cały film)', SAMPLE_FILM], storm: ['Łowcy burz — próba', SAMPLE], uturn: ['Zawracanie (animacja)', SAMPLE_UTURN], talk: ['Rozmowa w Polonezie (obsada, dialog)', SAMPLE_TALK] };
// punkty trasy auta z projektu (null — prosto drogą w kółko)
export function routeOf(world) {
  if (world.route === 'custom') return world.points.length >= 2 ? world.points : null;
  return ROUTES[world.route].points;
}

// ujęcia na osi czasu: start i koniec w czasie filmu, początek w czasie świata
export function layout(p) {
  let T = 0, W = 0;
  return p.shots.map((s, k) => {
    const world = s.world ?? W, o = { k, shot: s, start: T, end: T + s.dur, world };
    T += s.dur; W = world + s.dur; return o;
  });
}
export const duration = (p) => p.shots.reduce((a, s) => a + s.dur, 0);
// przejście trwa najwyżej tyle, ile ujęcie — kończy się przed następnym cięciem
export const inDur = (s) => Math.min(s.in.dur, s.dur), outDur = (s) => Math.min(s.out.dur, s.dur);
// co widać w chwili T: a — ujęcie (czas świata), b — poprzednie przy przenikaniu (mix 0…1 — udział a), fade — czerń 0…1
export function at(p, T, L = layout(p)) {
  const total = L.length ? L[L.length - 1].end : 0;
  T = Math.max(0, Math.min(total - 1e-6, T));
  let k = L.findIndex((x) => T < x.end); if (k < 0) k = L.length - 1;
  const x = L[k], s = x.shot, local = T - x.start;
  const r = { k, a: { shot: s, world: x.world + local, local }, b: null, mix: 1, fade: 0 };
  if (s.in.type === 'dissolve' && k > 0 && local < inDur(s)) {
    const y = L[k - 1]; r.b = { shot: y.shot, world: y.world + y.shot.dur + local, local: y.shot.dur + local }; r.mix = smooth(local / inDur(s));
  }
  if (s.in.type === 'fade' && local < inDur(s)) r.fade = Math.max(r.fade, 1 - local / inDur(s));
  if (s.out.type === 'fade' && s.dur - local < outDur(s)) r.fade = Math.max(r.fade, 1 - (s.dur - local) / outDur(s));
  return r;
}
const smooth = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };

// gdzie w filmie (L — layout) widać akcję od w0 do w1: odcinki { start — chwila filmu, from — s od w0, dur }. Każda chwila akcji
// raz — tam, gdzie jest w kadrze pierwszy raz; ujęcia, które ciągną akcję, dają jeden odcinek. Z tego kwestie: głos i napis
// tylko wtedy, gdy film pokazuje mówiącego w tej chwili (także od środka kwestii)
export function spansOf(L, w0, w1) {
  let left = [[w0, w1]]; const out = [], E = 1e-3;
  for (const x of L) {
    const rest = [];
    for (const [p, q] of left) {
      const a = Math.max(p, x.world), b = Math.min(q, x.world + x.shot.dur); if (b - a < E) { rest.push([p, q]); continue; }
      const start = x.start + a - x.world, from = a - w0, y = out[out.length - 1];
      if (y && Math.abs(y.start + y.dur - start) < E && Math.abs(y.from + y.dur - from) < E) y.dur = from + b - a - y.from; else out.push({ start, from, dur: b - a });
      if (a - p >= E) rest.push([p, a]); if (q - b >= E) rest.push([b, q]);
    }
    left = rest;
  }
  return out;
}
// głos kwestii l dla ścieżki dźwiękowej (SoundtrackKit voices): te same odcinki; from, dur — część nagrania, którą słychać
export const lineVoices = (l, spans, more) => spans(l.at, l.at + l.plan.end).map((s) => ({ start: s.start, text: l.text, plan: l.plan, speech: l.speech,
  ...(s.from > 0 ? { from: s.from } : {}), ...(s.from + s.dur < l.plan.end - 1e-3 ? { dur: s.dur } : {}), ...more }));
// napisy kwestii l ({ at, text, plan }) w czasie filmu: karty przycięte do odcinków, w których ją widać (spoken — koniec głosu,
// dalej karta tylko dogasa)
export function lineSubtitles(L, l, max) {
  const cards = subtitles(l.text, 0, l.plan.end, max);
  return spansOf(L, l.at, l.at + l.plan.end).flatMap((s) => cards.map((c, i) => {
    const said = i + 1 < cards.length ? cards[i + 1].at : l.plan.end, a = Math.max(c.at, s.from), b = Math.min(said, s.from + s.dur); if (b - a < 1e-3) return null;
    return { ...c, at: s.start + a - s.from, dur: b - a + (b >= said - 1e-3 ? c.at + c.dur - said : 0), spoken: s.start + b - s.from };
  }).filter(Boolean));
}

// kwestia jako napisy: wiersze do max znaków, najwyżej dwa naraz; czas kwestii (end) dzielony po liczbie znaków
export function subtitles(text, at, end, max = 46) {
  // karty: do dwóch wierszy; gdy karta jest już w połowie pełna, kończy się na znaku przestankowym, a nie w środku zdania
  const words = text.split(/\s+/).filter(Boolean), packs = []; let cur = [];
  const len = (w) => w.join(' ').length, fits = (w) => { let n = 1, r = 0; for (const x of w) { if (r && r + 1 + x.length > max) { n++; r = x.length; } else r += (r ? 1 : 0) + x.length; } return n <= 2; };
  for (const w of words) {
    if (cur.length && !fits([...cur, w])) { let k = cur.length; for (let i = cur.length; i > 0; i--) if (/[.,:;!?…]$/.test(cur[i - 1]) && len(cur.slice(0, i)) > max * 0.7) { k = i; break; } packs.push(cur.slice(0, k)); cur = cur.slice(k); }
    cur.push(w);
  }
  if (cur.length) packs.push(cur);
  // dwa wiersze podobnej długości, najchętniej po znaku przestankowym, bez jednoliterowego słowa na końcu pierwszego
  const even = (s) => { const w = s.split(' '); let best = s, e = Infinity; for (let i = 1; i < w.length; i++) { const a = w.slice(0, i).join(' '), b = w.slice(i).join(' '), q = Math.max(a.length, b.length) + (w[i - 1].length < 2 ? 8 : /[.,:;!?…]$/.test(w[i - 1]) ? -6 : 0); if (Math.max(a.length, b.length) <= max && q < e) { e = q; best = a + '\n' + b; } } return best; };
  const cards = packs.map((w) => (len(w) > max ? even(w.join(' ')) : w.join(' ')));
  const all = cards.reduce((a, c) => a + c.length, 0) || 1; let t = at;
  return cards.map((c, i) => { const d = end * c.length / all, o = { text: c, at: t, dur: d + (i === cards.length - 1 ? 0.7 : 0), kind: 'subtitle' }; t += d; return o; });
}

// napisy na płótnie 2D w prostokącie kadru rect = { x, y, w, h } (piksele płótna); przenikanie 0,35 s na wejściu i wyjściu
export function drawTitles(g, rect, p, T, font = '"Space Grotesk", system-ui, sans-serif') {
  for (const t of p.titles) {
    const local = T - t.at; if (local < 0 || local > t.dur) continue;
    const a = Math.min(1, local / 0.35, (t.dur - local) / 0.35); if (a <= 0) continue;
    const u = rect.h / 100;   // 1 % wysokości kadru
    g.save(); g.globalAlpha = a; g.textAlign = 'center'; g.textBaseline = 'middle';
    const lines = t.text.split('\n');
    if (t.kind === 'title') {
      g.font = `600 ${11 * u}px ${font}`; g.fillStyle = '#f4efe6'; g.shadowColor = 'rgba(0,0,0,0.55)'; g.shadowBlur = 3 * u;
      if ('letterSpacing' in g) g.letterSpacing = `${1.2 * u}px`;
      lines.forEach((ln, i) => g.fillText(ln, rect.x + rect.w / 2, rect.y + rect.h * 0.5 + (i - (lines.length - 1) / 2) * 13 * u));
    } else if (t.kind === 'subtitle') {
      g.font = `500 ${5.2 * u}px ${font}`; g.lineJoin = 'round'; g.lineWidth = 0.9 * u; g.strokeStyle = 'rgba(0,0,0,0.85)'; g.fillStyle = '#fff';
      lines.forEach((ln, i) => { const y = rect.y + rect.h * 0.88 - (lines.length - 1 - i) * 6.5 * u; g.strokeText(ln, rect.x + rect.w / 2, y); g.fillText(ln, rect.x + rect.w / 2, y); });
    } else if (t.kind === 'caption') {
      g.textAlign = 'left'; g.font = `500 ${4.2 * u}px ${font}`; g.fillStyle = '#f4efe6'; g.shadowColor = 'rgba(0,0,0,0.7)'; g.shadowBlur = 2 * u;
      lines.forEach((ln, i) => g.fillText(ln, rect.x + rect.w * 0.05, rect.y + rect.h * 0.86 + (i - lines.length + 1) * 5.5 * u));
    } else {
      g.font = `400 ${4.4 * u}px ${font}`; g.fillStyle = '#e8e2d8';
      lines.forEach((ln, i) => g.fillText(ln, rect.x + rect.w / 2, rect.y + rect.h * 0.5 + (i - (lines.length - 1) / 2) * 6 * u));
    }
    g.restore();
  }
}
