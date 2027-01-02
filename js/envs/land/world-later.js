// worldLater(map, water) → Promise świata RegionKit (to samo co generateWorld). Duże mapy (siatka od 1024²) liczą się kilkanaście sekund, więc w osobnym
// wątku — strona w tym czasie działa; mniejsze od razu. Ląd z planety — nie tutaj (planet.js worldFor, potrzebuje karty graficznej).
import { generateWorld } from './regionkit.js';
import { fineRelief } from './relief.js';

export const LATER_FROM = 1024;
export function worldLater(map, water) {
  let w = null; if (!map || !(map.res >= LATER_FROM) || typeof Worker === 'undefined') return Promise.resolve().then(() => generateWorld(map, water));
  return new Promise((ok, bad) => {
    const here = () => { if (w) w.terminate(); try { ok(generateWorld(map, water)); } catch (e) { bad(e); } };   // bez wątku — na stronie
    try { w = new Worker(new URL('./world-worker.js', import.meta.url), { type: 'module' }); } catch { here(); return; }
    w.onerror = here;
    w.onmessage = (e) => { w.terminate(); const { T, error } = e.data; if (error) { bad(new Error(error)); return; } if (T.fine) T.grain = fineRelief(T); ok(T); };
    w.postMessage({ map, water });
  });
}
