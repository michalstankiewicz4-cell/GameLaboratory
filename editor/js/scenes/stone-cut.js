// Gotowa scena „Cięcie kamienia” (z Tornado.io, decyzja właściciela 2026-12-18: scena edytora, gracz stoi przy pile):
// kąt warsztatu z piłą do kamienia na mokro, imadłem i agatem (prefabrykat workshop/stone-cut, zachowanie „stoneCut”,
// js/scene/stone-cut.js). Podziemie bez jaskini (env.cave 'none') i bez poświaty: światło daje lampa warsztatu.
// ▶ Graj: kamera w oczach stojącego przy pile; przebieg sam (włączenie, chwyt, pchanie przez tarczę, wyłączenie, połówki
// do oczu) albo samemu — czynności 1…8, W / S, spacja. Wygląd kamery — zasób „look” (jak na poligonie: bez tonemappingu
// filmowego, lekka poświata, winieta i ziarno).
import { emptyScene, makeObject } from '../../../js/scene/scene-data.js';
import { LOOK_DEFAULTS } from '../../../js/render/sea/look.js';

export const STONE_CUT_LOOK = 'Stone-cutting workshop';
export const stoneCutAssets = [{ kind: 'look', name: STONE_CUT_LOOK, data: { ...LOOK_DEFAULTS, tone: 1, exposure: 1.0, bloom: 0.2, vignette: 0.4, grain: 0.04 } }];

export function stoneCut(name) {
  const s = emptyScene(name);
  Object.assign(s.env, { surface: 'underground', cave: 'none', caveGlow: false, look: STONE_CUT_LOOK });
  const o = makeObject('workshop/stone-cut', 'Stone saw', [0, 0, 0]); o.behavior = 'stoneCut'; s.objects.push(o);
  return s;
}
