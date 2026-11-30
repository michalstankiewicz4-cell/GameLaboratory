// Gotowa scena „Pokój z kafelkami”: zamknięte pomieszczenie 8,1 × 8,1 × 3 m (prefabrykat interiors/tiled-room) — białe,
// błyszczące kafle na ścianach i podłodze, ciepłe panele świetlne pod sufitem, płytka woda na całej podłodze odbijająca
// pokój. Podziemie bez jaskini (env.cave 'none') i bez poświaty: światło dają tylko panele. Gracz w pierwszej osobie
// (humans/player, zachowanie „chodzenie”): ▶ Graj — W A S D, mysz rozgląda się (kliknięcie widoku łapie wskaźnik).
// Wygląd kamery — zasób „look” dołączony do sceny (ciepły, z poświatą paneli; js/labs/interiors/look.js).
import { emptyScene, makeObject } from '../../../js/scene/scene-data.js';
import { ROOM_LOOK } from '../../../js/labs/interiors/look.js';   // wygląd kamery — ten sam co w laboratorium wnętrz

export const TILED_LOOK = ROOM_LOOK.name;
export const tiledRoomAssets = [{ kind: 'look', name: TILED_LOOK, data: ROOM_LOOK.data }];

export function tiledRoom(name) {
  const s = emptyScene(name);
  Object.assign(s.env, { surface: 'underground', cave: 'none', caveGlow: false, look: TILED_LOOK });
  s.objects.push(makeObject('interiors/tiled-room', 'Tiled room', [0, 0, 0]));
  const p = makeObject('humans/player', 'Player', [0, 0, 2.6]); p.behavior = 'walk'; s.objects.push(p);
  return s;
}
