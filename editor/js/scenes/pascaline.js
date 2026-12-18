// Gotowa scena „Pascaline” (z Tornado.io): uproszczona maszyna licząca Pascala (trzy kolumny, 0–999) na dębowym blacie.
// W ▶ Graj rysik prowadzi mysz: lewy przycisk na kole przy cyfrze z tarczy, przeciągnięcie zgodnie ze wskazówkami do
// ogranicznika — koła, zapadki i przeniesienia pchają się nawzajem (bryły sztywne, styk kapsuł; js/scene/pascaline.js);
// klawisz 1 — zerowanie, 2 — pasek odejmowania.
import { emptyScene, makeObject } from '../../../js/scene/scene-data.js';

export const PASCALINE_LIGHT = 'Pascaline daylight';
export const pascalineAssets = [{ kind: 'weather', name: PASCALINE_LIGHT, data: { weather: 'fair', sunEl: 42, sunAz: 210 } }];

export function pascaline(name) {
  const s = emptyScene(name);
  Object.assign(s.env, { surface: 'land', light: PASCALINE_LIGHT });
  s.objects.push(makeObject('mech/pascaline', 'Pascaline', [0, 0, 0]));
  return s;
}
