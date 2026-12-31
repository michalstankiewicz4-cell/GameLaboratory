// Gotowe sceny edytora (lista „Sceny” na pasku narzędzi, editor/js/ui/toolbar.js): każda to funkcja, która buduje dane
// sceny (format gamelab-scene, js/scene/scene-data.js) — wczytana jak plik JSON. Nazwa w i18n: scenes.<id>.
// assets — zasoby, których scena potrzebuje (np. pogoda z tornadem): zapisane przy wczytaniu, gdy ich nie ma.
// Nowa scena = plik w tym folderze + wpis tutaj + tekst scenes.<id> w editor/js/i18n/en.js i pl.js. Opis: editor/README.md.
import { harbour } from './harbour.js';
import { tornadoWarsaw, tornadoWarsawAssets } from './tornado-warsaw.js';
import { engine } from './engine.js';
import { tiledRoom, tiledRoomAssets } from './tiled-room.js';
import { accelerator, acceleratorAssets } from './accelerator.js';
import { workshop, workshopAssets } from './workshop.js';
import { junkyard } from './junkyard.js';
import { tippingSite } from './tipping-site.js';
import { strandbeest, strandbeestAssets } from './strandbeest.js';
import { pascaline, pascalineAssets } from './pascaline.js';
import { stoneCut, stoneCutAssets } from './stone-cut.js';
import { genetics } from './genetics.js';

// uid i id obiektów gotowej sceny są stałe: ta sama scena otwarta drugi raz albo w innym języku ma te same zapisy gry
// (js/scene/save.js), a obiekty z zapisu trafiają na swoje miejsca. Id nadane przy budowie zamienione wszędzie w danych sceny.
function fixed({ id, build, ...rest }) {
  const uid = id.toLowerCase();
  return { id, ...rest, build(name) {
    const s = build(name), ids = new Map(s.objects.map((o, i) => [o.id, `${uid}-${i + 1}`]));
    const text = JSON.stringify(s).replace(/\bo[0-9a-z]{8,}\b/g, (x) => ids.get(x) ?? x);
    return { ...JSON.parse(text), uid };
  } };
}
export const SCENES = [
  { id: 'harbour', build: harbour },
  { id: 'tornadoWarsaw', build: tornadoWarsaw, assets: tornadoWarsawAssets },
  { id: 'engine', build: engine },
  { id: 'workshop', build: workshop, assets: workshopAssets },
  { id: 'strandbeest', build: strandbeest, assets: strandbeestAssets },
  { id: 'pascaline', build: pascaline, assets: pascalineAssets },
  { id: 'stoneCut', build: stoneCut, assets: stoneCutAssets },
  { id: 'genetics', build: genetics },
  { id: 'tiledRoom', build: tiledRoom, assets: tiledRoomAssets },
  { id: 'accelerator', build: accelerator, assets: acceleratorAssets },
  { id: 'junkyard', build: junkyard },
  { id: 'tippingSite', build: tippingSite },
].map(fixed);
