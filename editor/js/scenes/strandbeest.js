// Gotowa scena „Strandbeest” (z Tornado.io): maszyna krocząca Theo Jansena (12 nóg, wał korbowy, dwa wirniki Savoniusa)
// na płaskim gruncie, wiatr 8 m/s z pogody sceny. W ▶ Graj wiatr kręci wirniki, wał pcha nogi przez sworznie, stopy
// trzymają się gruntu tarciem — maszyna idzie z wiatrem ok. 1,1 m/s (js/scene/strandbeest.js). Maszyna idzie wzdłuż swojej
// osi +x; obrót obiektu ustawia ją z wiatrem (wiatr pogody wieje tak jak dryf chmur: w stronę (−0,89; −0,45)).
import { emptyScene, makeObject } from '../../../js/scene/scene-data.js';

export const STRANDBEEST_LIGHT = 'Strandbeest wind';
export const strandbeestAssets = [{ kind: 'weather', name: STRANDBEEST_LIGHT, data: { weather: 'broken', wind: 8, sunEl: 30, sunAz: 225 } }];
const DOWNWIND = 153.43;   // [°] oś +x maszyny w stronę, w którą wieje wiatr pogody

export function strandbeest(name) {
  const s = emptyScene(name);
  Object.assign(s.env, { surface: 'land', light: STRANDBEEST_LIGHT });
  const o = makeObject('mech/strandbeest', 'Strandbeest', [0, 0, 0]); o.rot = [0, DOWNWIND, 0];
  s.objects.push(o);
  return s;
}
