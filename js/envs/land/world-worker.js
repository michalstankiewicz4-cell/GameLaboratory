// Ląd liczony w osobnym wątku (world-later.js): { map, water } → { T } (świat RegionKit bez funkcji — drobną rzeźbę odtwarza strona) albo { error }.
import { generateWorld } from './regionkit.js';

self.onmessage = (e) => {
  try { const T = generateWorld(e.data.map, e.data.water); delete T.grain; self.postMessage({ T }); }
  catch (err) { self.postMessage({ error: String(err && err.message || err) }); }
};
