// Zderzacze nieruchome modeli złomowiska (colliders() modeli JunkKit — jak zderzacze statyczne w grze) jako
// prostopadłościany świata przedmiotów (land/items.js). Rodzaje z gry: box (półwymiary, środek, obrót), cyl (walec —
// prostopadłościan opisany), hull (bryła wypukła — prostopadłościan wokół jej punktów, obrócony wokół pionu w stronę
// środka bryły: wycinek ścianki tygla zostaje wycinkiem, nie wchodzi do wnętrza).
import { obbFrom } from '../items.js';
import { colliderBoxes } from '../../../models/shared/colliders.js';

// opis zderzaczy → prostopadłościany: wspólny dla modeli (js/models/shared/colliders.js)
export { colliderBoxes };

/** Zderzacze modelu (jego colliders()) w świecie W jako bryły nieruchome; zwraca odpięcie. */
export function addModelStatics(W, colliders, root) {
  root.updateMatrixWorld(true);
  const boxes = colliderBoxes(colliders).map((b) => obbFrom(root.matrixWorld, b.at, b.half, b.rot));
  return W.addStatics(boxes);
}
