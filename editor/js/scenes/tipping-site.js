// Gotowa scena „Wysypisko na skarpie”: nasyp ziemny z rampą i skarpą 3 m (StructKit, structures/embankment) z zachowaniem
// „wysypisko” i pięć śmieciarek wywrotnych (RoadKit, road/garbage) na postoju z boku osi nasypu, każda pełna śmieci —
// opony, kartony, makulatura, garnki, puszki, beczki (przedmioty złomowiska z zachowaniem „przedmiot”, ułożone kolumnami
// w skrzyni). W ▶ Graj śmieciarki jadą po kolei: wjazd na oś, cofanie po rampie do krawędzi, klapa, wywrót, płyta
// dopycha resztę, odjazd; następna rusza, gdy poprzednia stanie. Kamera z boku skarpy: widać śmieciarkę i miejsce,
// w które spadają śmieci (reguła na starcie gry).
import { emptyScene, makeObject } from '../../../js/scene/scene-data.js';
import { MODELS } from '../../../js/models/junkyard/registry.js';   // nazwy przedmiotów
import { lcg } from '../../../js/core/rng.js';

const NAMES = Object.fromEntries(MODELS.map((m) => [m.id, m.name]));
// ładunek jednej śmieciarki: rodzaj, liczba, wysokość leżącego przedmiotu [m] (z półwymiarów zderzacza gry)
const LOAD = [['tire-car', 8, 0.204], ['box', 22, 0.3], ['newspapers', 18, 0.226], ['pot', 10, 0.152], ['can', 12, 0.116], ['can-crushed', 8, 0.042], ['barrel', 6, 0.88], ['tire-bike', 4, 0.036]];
// skrzynia (układ śmieciarki): zawias na z = −4,55, y = 1,15; podłoga 0,13 nad zawiasem; strop wnętrza 2,24
const PIV = [1.15, -4.55], FLOOR = 0.14, ROOF = 2.18, COLS_X = [-0.72, 0, 0.72], COLS_Z = [0.38, 1.08, 1.78, 2.48, 3.18, 3.88, 4.58, 5.28];

export function tippingSite(name) {
  const s = emptyScene(name);
  Object.assign(s.env, { surface: 'land', light: 'afternoon' });
  const put = (prefab, label, at, rot = [0, 0, 0]) => { const o = makeObject(prefab, label, at); o.rot = rot; s.objects.push(o); return o; };
  // nasyp pierwszy: jego zachowanie prowadzi kolejkę, a kamera gry stoi przy nim
  const bank = put('structures/embankment', 'Tipping site', [0, 0, 0]); bank.behavior = 'dumpsite';
  const rnd = lcg(2026), n = {};
  for (let i = 0; i < 5; i++) {
    // postój z lewej strony osi (x −18), przodem do osi; skrzynia pełna
    const x0 = -18, z0 = 46 + 13 * i, yaw = 90, c = Math.cos(yaw * Math.PI / 180), sn = Math.sin(yaw * Math.PI / 180);
    const tr = put('road/garbage', `Refuse truck ${i + 1}`, [x0, 0, z0], [0, yaw, 0]); tr.behavior = '';   // bez zachowania — prowadzi je „wysypisko”
    const list = []; for (const [kind, count, h] of LOAD) for (let k = 0; k < count; k++) list.push([kind, h]);
    for (let k = list.length - 1; k > 0; k--) { const j = Math.floor(rnd() * (k + 1)); [list[k], list[j]] = [list[j], list[k]]; }
    const cols = []; for (const bx of COLS_X) for (const bz of COLS_Z) cols.push({ bx, bz, h: FLOOR });
    for (const [kind, h] of list) {
      const col = cols.filter((q) => q.h + h <= ROOF).sort((a, b) => a.h - b.h)[0]; if (!col) continue;
      const lx = col.bx + (rnd() - 0.5) * 0.04, lz = PIV[1] + col.bz + (rnd() - 0.5) * 0.04, ly = PIV[0] + col.h + 0.01;
      col.h += h + 0.015;
      n[kind] = (n[kind] || 0) + 1;
      put('junkyard/' + kind, `${NAMES[kind]} ${n[kind]}`, [+(x0 + lx * c + lz * sn).toFixed(3), +ly.toFixed(3), +(z0 - lx * sn + lz * c).toFixed(3)], [0, Math.round(yaw + rnd() * 360) % 360, 0]);
    }
  }
  // kamera z boku skarpy: śmieciarka przy krawędzi i stok, po którym staczają się śmieci
  s.rules = { vars: {}, hud: [], end: 'live', list: [{ name: 'Camera on the bank', when: { start: true }, once: true, then: [{ cmd: 'camera', pos: [22, 8, -13], target: [0, 1.4, 0.5] }] }] };
  return s;
}
