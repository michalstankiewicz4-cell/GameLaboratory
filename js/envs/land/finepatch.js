// prostokąt poziomu: w × d punktów od (i, j) siatki o oczku s → wysokość i pochodne (po 4 liczby na punkt). Bez Three.js — liczy go strona (fineground.js) i wątek (fine-worker.js)
import { mapHeight } from './relief.js';

export function patch(T, fine, s, i, j, w, d) {
  const W = w + 2, H = new Float64Array(W * (d + 2)), out = new Float32Array(w * d * 4);
  for (let b = 0; b < d + 2; b++) for (let a = 0; a < W; a++) { const x = (i + a - 1) * s, z = (j + b - 1) * s; H[b * W + a] = mapHeight(T, x, z) + fine(x, z, s); }
  for (let b = 0; b < d; b++) for (let a = 0; a < w; a++) { const k = (b + 1) * W + a + 1, o = (b * w + a) * 4; out[o] = H[k]; out[o + 1] = (H[k + 1] - H[k - 1]) / (2 * s); out[o + 2] = (H[k + W] - H[k - W]) / (2 * s); }
  return out;
}
