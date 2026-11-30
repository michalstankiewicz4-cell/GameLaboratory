// Gotowa scena „Pokój z kafelkami”: zamknięte pomieszczenie 8,1 × 8,1 × 3 m (prefabrykat interiors/tiled-room) — białe,
// błyszczące kafle na ścianach i podłodze, ciepłe panele świetlne pod sufitem, płytka woda na całej podłodze odbijająca
// pokój. Podziemie bez jaskini (env.cave 'none') i bez poświaty: światło dają tylko panele. Gracz w pierwszej osobie
// (humans/player, zachowanie „chodzenie”): ▶ Graj — W A S D, mysz rozgląda się (kliknięcie widoku łapie wskaźnik).
// Wygląd kamery — zasób „look” dołączony do sceny (ciepły, z poświatą paneli).
import { emptyScene, makeObject } from '../../../js/scene/scene-data.js';

export const TILED_LOOK = 'Warm tiled room';
export const tiledRoomAssets = [{ kind: 'look', name: TILED_LOOK, data: { exposure: 1.05, autoExposure: 0, autoTarget: 0.22, tone: 1, contrast: 1.05, saturation: 1.0, vibrance: 0.1, temperature: 0.12, tint: 0, bloom: 0.75, vignette: 0.3, grain: 0.08, ca: 0, distortion: 0, droplets: 0, dirt: 0, glare: 0.2, sharpen: 0.1 } }];

export function tiledRoom(name) {
  const s = emptyScene(name);
  Object.assign(s.env, { surface: 'underground', cave: 'none', caveGlow: false, look: TILED_LOOK });
  s.objects.push(makeObject('interiors/tiled-room', 'Tiled room', [0, 0, 0]));
  const p = makeObject('humans/player', 'Player', [0, 0, 2.6]); p.behavior = 'walk'; s.objects.push(p);
  return s;
}
