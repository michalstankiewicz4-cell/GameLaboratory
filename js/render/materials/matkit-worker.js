// Wątek MatKit: generuje mapy materiału (js/render/materials/matkit.js — generate) i oddaje je spakowane jak tekstury:
// barwa RGBA, normalne RGBA, ORM (zacienienie, szorstkość, metaliczność) RGBA. Wiadomość: { def, res }.
import { generate, normalData, ormData } from './matkit.js';

self.onmessage = (e) => {
  const { def, res } = e.data, m = generate(def, res);
  const albedo = new Uint8Array(m.albedo.buffer.slice(0)), normal = normalData(m), orm = ormData(m);
  self.postMessage({ albedo, normal, orm }, [albedo.buffer, normal.buffer, orm.buffer]);
};
