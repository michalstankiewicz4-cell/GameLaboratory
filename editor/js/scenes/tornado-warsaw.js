// Gotowa scena „Tornado nad Warszawą” (z gry Tornado.io): gracz jest małą trąbą powietrzną (obiekt weather/tornado,
// zachowanie „tornado”, js/scene/tornado.js), która rośnie od tego, co zje. Na zachodzie wioska wzdłuż drogi — domy
// z części HouseKit, sady, śmieci na podwórkach i przy drodze (przedmioty złomowiska); na wschodzie Warszawa — Pałac
// Kultury i wieżowce z laboratorium miasta (budynki z mapy, z części) w układzie jak w Tornado.io (jak na mapie,
// odległości ściśnięte do 70 %). Trąba startuje na zachód od wioski: zjada puszki i gazety, nosi beczki i opony, rzuca
// nimi w domy, wyrywa drzewa, a duża kruszy wieżowce. Pogoda bez tornada z nieba (trąbą steruje gracz).
import { emptyScene, makeObject } from '../../../js/scene/scene-data.js';

export const TORNADO_LIGHT = 'Tornado over Warsaw';
export const tornadoWarsawAssets = [{ kind: 'weather', name: TORNADO_LIGHT, data: { weather: 'fair', sunEl: 36, sunAz: 215 } }];

// generator z ziarnem (ten sam układ przy każdym wczytaniu)
function rng(seed) { let s = seed >>> 0 || 1; return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; }; }

// wioska: [rodzaj, x, strona drogi (1 północ, −1 południe), odsunięcie od drogi] — front zawsze do drogi (HouseKit: front na +z)
const HOUSES = [
  ['cottage', -112, 1, 13], ['garage', -100, 1, 14], ['shed', -120, -1, 18], ['kostka', -78, 1, 16], ['cottage', -60, -1, 13], ['shed', -48, 1, 26],
  ['barn', -30, 1, 32], ['kostka', -18, -1, 16], ['garage', -6, -1, 15], ['cottage', 8, 1, 13], ['shed', 20, 1, 24], ['kostka', 36, -1, 16],
  ['cottage', 52, 1, 13], ['garage', 64, 1, 14], ['barn', 70, -1, 36], ['kostka', 88, 1, 16], ['cottage', 104, -1, 13], ['shed', 116, 1, 22],
  ['block', 146, 1, 24], ['block', 150, -1, 26],
];
const DEPTH = { cottage: 8.2, garage: 6.6, shed: 2.9, kostka: 9.8, barn: 10.4, block: 11.2 };   // głębokość domu [m] (HouseKit, ziarno 1)
// miasto: [budynek z mapy, x, z względem Pałacu, półwymiary obrysu x, z]
const PX = 692;
const CITY = [['defilad-1', 0, 0, 127, 150], ['zlota-44', -178, 43, 31, 27], ['emilii-plater-49', -177, -46, 27, 27], ['chmielna-69', -292, 229, 42, 27], ['jerozolimskie-54', -143, 230, 77, 62],
  ['rondo-onz-1', -300, -88, 52, 55], ['twarda-2-4', -216, -287, 24, 27], ['europejski-1', -420, -32, 22, 31], ['chlodna-51', -440, -283, 32, 29]];
const START = [-175, 0];
const CROWN = { oak: 9, birch: 5.5, pine: 5.2, spruce: 5.9 };   // promień obrysu korony [m] przy skali 1 (PlantKit, ziarno 1; jak go widzi lekarz sceny) — drzewa nie wchodzą w domy i przedmioty
const SMALL = ['can', 'can', 'can-crushed', 'newspapers', 'box', 'box', 'tire-bike', 'pot'];
const MED = ['barrel', 'barrel', 'tire-car', 'tire-car', 'tire-tractor'];

export function tornadoWarsaw(name) {
  const s = emptyScene(name);
  Object.assign(s.env, { surface: 'land', light: TORNADO_LIGHT });
  const r = rng(42), pick = (a) => a[Math.floor(r() * a.length)], seen = {};
  const put = (prefab, x, z, rot = 0, scale = 1) => {
    const base = prefab.split('/')[1].replace(/^lm-/, ''), n = (seen[base] = (seen[base] || 0) + 1);   // nazwy bez powtórzeń (lekarz sceny)
    const o = makeObject(prefab, n > 1 ? `${base} ${n}` : base, [+x.toFixed(2), 0, +z.toFixed(2)]); o.rot = [0, Math.round(rot), 0]; o.scale = +scale.toFixed(2);
    s.objects.push(o); return o;
  };
  // gracz: trąba na zachód od wioski (pierwsza na liście — ▶ Graj steruje nią, gdy nic nie jest wybrane)
  put('weather/tornado', START[0], START[1]);
  // droga przez wioskę
  for (let x = -240; x <= 240; x += 60) put('streets/village', x, 0);
  // wioska
  const spots = [];   // zajęte miejsca: [x, z, promień]
  HOUSES.forEach(([type, x, side, set]) => {
    const z = side * (set + DEPTH[type] / 2);
    put('houses/' + type, x, z, side > 0 ? 180 : 0);
    spots.push([x, z, type === 'block' ? 17 : type === 'barn' ? 10 : 7, type]);
  });
  // miasto
  const rects = CITY.map(([id, dx, dz, hx, hz]) => { put('houses/lm-' + id, PX + dx, dz); return [PX + dx - hx - 3, dz - hz - 3, PX + dx + hx + 3, dz + hz + 3]; });
  const free = (x, z, rad) => (Math.abs(z) > 4 + rad || Math.abs(x) > 245) && spots.every(([sx, sz, sr]) => Math.hypot(x - sx, z - sz) > sr + rad)
    && rects.every(([a, b, c, d]) => x < a - rad || x > c + rad || z < b - rad || z > d + rad) && Math.hypot(x - START[0], z - START[1]) > 8 + rad;
  // drzewa: sady za domami, dęby przy drodze, zagajnik sosnowo-świerkowy na zachodzie, skwery w mieście
  // obrys korony w lekarzu sceny to prostokąt — z zapasem na obrót drzewa
  const plant = (x, z, sp, sc) => { const cr = CROWN[sp] * sc * 1.6 + 0.3; if (free(x, z, cr)) { put('plants/' + sp, x, z, r() * 360, sc); spots.push([x, z, cr]); } };
  for (const [hx, hz, hr, type] of spots.slice(0, HOUSES.length)) {
    if (type === 'block') continue;
    const away = Math.sign(hz) || 1;
    for (let k = 0; k < 2; k++) plant(hx + (r() - 0.5) * hr * 3, hz + away * (hr + 4 + r() * 12), r() < 0.55 ? 'birch' : 'oak', 0.55 + r() * 0.3);
  }
  for (let k = 0; k < 12; k++) { const x = -150 + r() * 300; plant(x, (r() < 0.5 ? 1 : -1) * (7 + r() * 3), 'oak', 0.6 + r() * 0.3); }
  for (let k = 0; k < 16; k++) plant(-250 + r() * 80, 40 + r() * 110, r() < 0.6 ? 'pine' : 'spruce', 0.6 + r() * 0.3);
  for (let k = 0; k < 16; k++) plant(PX - 460 + r() * 430, -320 + r() * 600, r() < 0.6 ? 'oak' : 'birch', 0.5 + r() * 0.3);
  // śmieci: podwórka (drobiazgi i kilka cięższych rzeczy), przy drodze (najwięcej na zachodzie — tam startuje trąba), plac w mieście
  const drop = (id, x, z) => { const rad = id === 'tire-tractor' ? 1.3 : 0.7; if (free(x, z, rad + 0.8)) { put('junkyard/' + id, x, z, r() * 360); spots.push([x, z, rad]); } };
  for (const [hx, hz, hr, type] of spots.slice(0, HOUSES.length)) {
    for (let k = 0; k < 5; k++) { const a = r() * 6.28, d = hr + 1 + r() * 8; drop(pick(SMALL), hx + Math.cos(a) * d, hz + Math.sin(a) * d); }
    for (let k = 0; k < (type === 'barn' ? 4 : 2); k++) { const a = r() * 6.28, d = hr + 2 + r() * 6; drop(pick(MED), hx + Math.cos(a) * d, hz + Math.sin(a) * d); }
  }
  for (let k = 0; k < 50; k++) { const x = -200 + 380 * r() ** 1.4; drop(pick(SMALL), x, (r() < 0.5 ? 1 : -1) * (7 + r() * 5)); }
  for (let k = 0; k < 40; k++) drop(r() < 0.8 ? pick(SMALL) : pick(MED), PX - 470 + r() * 440, -330 + r() * 620);
  return s;
}
