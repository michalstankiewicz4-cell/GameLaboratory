// Mapy StackKit z opisu MatKit: barwa (sRGB), normalna z wysokością w kanale A, ORM (zacienienie, szorstkość,
// metaliczność) — po 4 bajty na piksel. Liczone w wątku, wspólnym dla wszystkich materiałów; w kolejce czeka najnowsze
// zlecenie każdego materiału (owner), starsze zlecenie tego samego odpada.
import { generate, ormData } from '../matkit.js';

const byte = (x) => Math.max(0, Math.min(255, Math.round(x * 255)));
// v rośnie z numerem wiersza (tekstura bez odwracania), więc normalna w y to spadek wysokości w stronę większego v
export function pack(m) {
  const { res, height: H } = m, s = res / 64, normal = new Uint8Array(res * res * 4);
  for (let y = 0, i = 0; y < res; y++) for (let x = 0; x < res; x++, i++) {
    const nx = (H[y * res + (x + res - 1) % res] - H[y * res + (x + 1) % res]) * s, ny = (H[((y + res - 1) % res) * res + x] - H[((y + 1) % res) * res + x]) * s, l = Math.hypot(nx, ny, 1);
    normal[i * 4] = byte(nx / l * 0.5 + 0.5); normal[i * 4 + 1] = byte(ny / l * 0.5 + 0.5); normal[i * 4 + 2] = byte(0.5 / l + 0.5); normal[i * 4 + 3] = byte(H[i]);
  }
  return { res, color: new Uint8Array(m.albedo.buffer.slice(0)), normal, orm: ormData(m) };
}
export const bakeNow = (def, res) => pack(generate(def, res));

let worker = null, broken = typeof window === 'undefined' || typeof Worker === 'undefined', running = null; const waiting = new Map();   // właściciel → zlecenie
function next() {
  if (running || !waiting.size) return;
  const [owner, j] = waiting.entries().next().value; waiting.delete(owner); running = j; worker.postMessage({ def: running.def, res: running.res });
}
function start() {
  worker = new Worker(new URL('./bake-worker.js', import.meta.url), { type: 'module' });
  worker.onmessage = (e) => { const j = running; running = null; if (j) j.ok(e.data); next(); };
  worker.onerror = (e) => {   // wątek się nie wczytał albo padł: dalej liczy strona
    broken = true; worker.terminate(); worker = null; if (window.LabLog) window.LabLog.add('warn', 'StackKit worker: ' + (e.message || 'not loaded'));
    const left = [running, ...waiting.values()]; running = null; waiting.clear();
    for (const j of left) if (j) try { j.ok(bakeNow(j.def, j.res)); } catch (x) { j.no(x); }
  };
}
/** Obietnica map; null — zanim ruszyło, zastąpiło je nowsze zlecenie tego samego materiału (owner). */
export function bake(def, res, owner = {}) {
  if (!broken && !worker) try { start(); } catch (e) { broken = true; if (window.LabLog) window.LabLog.add('warn', 'StackKit worker: ' + e.message); }   // bez wątku liczy strona
  if (broken) return Promise.resolve().then(() => bakeNow(def, res));
  return new Promise((ok, no) => { const old = waiting.get(owner); waiting.set(owner, { def, res, ok, no }); if (old) old.ok(null); next(); });
}
