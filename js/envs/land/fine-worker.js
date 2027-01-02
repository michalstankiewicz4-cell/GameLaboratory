// Drobna rzeźba terenu w osobnym wątku (fineground.js): najpierw { T } — mapa, potem { id, step, rects } → { id, parts } (prostokąty poziomu).
import { fineRelief } from './relief.js';
import { patch } from './finepatch.js';

let T = null, fine = null;
self.onmessage = (e) => {
  if (e.data.T) { T = e.data.T; fine = fineRelief(T); return; }
  const { id, step, rects } = e.data, parts = rects.map((r) => patch(T, fine, step, ...r));
  self.postMessage({ id, parts }, parts.map((p) => p.buffer));
};
