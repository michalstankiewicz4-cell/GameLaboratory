// Uproszczona geometria do oglądania z bardzo daleka (trzeci poziom szczegółów instancji — js/engine/world.js):
// grupowanie wierzchołków w siatce sześcianów (vertex clustering) — wierzchołki w jednej komórce stają się jednym
// (pierwszym z nich: jego normalna, uv i reszta atrybutów), trójkąty, które zapadły się do odcinka albo punktu, znikają.
// Zarys bryły zostaje (komórka to ~1/16 przekątnej modelu — z tej odległości kilka pikseli), drobiazgi cieńsze niż
// komórka mogą zniknąć. Ogólne dla każdej geometrii, bez wiedzy o modelu; wynik wspólny dla tej samej geometrii
// (pamięć podręczna), więc kopie jednego modelu dalej rysują się jedną instancją.
//   simplified(geometry, cells = 16) → BufferGeometry (indeksowana) albo ta sama, gdy uproszczenie nic nie daje
//   Pamięć jest ważna dla wersji atrybutów: zmiana wierzchołków w miejscu (needsUpdate) liczy od nowa. Geometria z celami morfu
//   zostaje cała (uproszczenie nie zna deformacji).
//   (pamięć podręczna osobno dla każdej liczby komórek — kopia daleka pojazdu, js/models/shared/transform.js, bierze gęstszą kratkę)
import * as THREE from '../../vendor/three/three.module.js';

const cache = new WeakMap();
// numer bufora i jego wersja: nowy bufor też zaczyna od wersji 0, więc sama wersja nie wystarczy; do tego zakres rysowania i grupy
const ids = new WeakMap(); let lastId = 0; const idOf = (b) => { let i = ids.get(b); if (!i) ids.set(b, i = ++lastId); return i; };
const versionOf = (g) => Object.entries(g.attributes).concat(g.index ? [['index', g.index]] : []).map(([k, a]) => { const b = a.isInterleavedBufferAttribute ? a.data : a; return `${k}:${idOf(b)}.${b.version}`; }).join() + `|${g.drawRange.start},${g.drawRange.count}|${g.groups.map((q) => [q.start, q.count, q.materialIndex]).join(';')}`;

export function simplified(geo, cells = 16) {
  let per = cache.get(geo); if (!per) cache.set(geo, per = new Map());
  const ver = versionOf(geo), hit = per.get(cells), keepIt = (out) => { per.set(cells, { ver, out }); return out; }; if (hit && hit.ver === ver) return hit.out;
  if (hit && hit.out !== geo) hit.out.dispose();
  const pos = geo.attributes.position; if (!pos || pos.count < 64 || Object.keys(geo.morphAttributes).length) return keepIt(geo);
  const bb = new THREE.Box3().setFromBufferAttribute(pos), size = bb.getSize(new THREE.Vector3()), cell = Math.max(size.length() / cells, 1e-4);
  const n = pos.count, rep = new Int32Array(n), map = new Map(), keep = [];
  for (let i = 0; i < n; i++) {
    const k = Math.floor((pos.getX(i) - bb.min.x) / cell) + ',' + Math.floor((pos.getY(i) - bb.min.y) / cell) + ',' + Math.floor((pos.getZ(i) - bb.min.z) / cell);
    let r = map.get(k); if (r === undefined) { r = keep.length; keep.push(i); map.set(k, r); }
    rep[i] = r;
  }
  // tylko to, co rysuje się z bliska: trójkąty w zakresie rysowania (drawRange)
  const ix = geo.index, all = (ix ? ix.count : n) / 3, t0 = Math.max(0, Math.ceil(geo.drawRange.start / 3)), t1 = Math.min(all, Math.floor((geo.drawRange.start + geo.drawRange.count) / 3)), tc = Math.max(0, t1 - t0), tris = [], groups = [];
  const tri = (t) => {
    const a = rep[ix ? ix.getX(t * 3) : t * 3], b = rep[ix ? ix.getX(t * 3 + 1) : t * 3 + 1], c = rep[ix ? ix.getX(t * 3 + 2) : t * 3 + 2];
    if (a !== b && b !== c && a !== c) tris.push(a, b, c);
  };
  // grupy materiałów (siatka z tablicą materiałów): trójkąty po grupach, grupy odtworzone w wyniku — bez nich nic by się nie rysowało
  if (geo.groups.length) for (const g of geo.groups) { const s0 = tris.length; for (let t = Math.max(t0, Math.floor(g.start / 3)); t < Math.min(t1, Math.floor((g.start + g.count) / 3)); t++) tri(t); groups.push([s0, tris.length - s0, g.materialIndex]); }
  else for (let t = t0; t < t1; t++) tri(t);
  if (tris.length / 3 > tc * 0.7) return keepIt(geo);   // mało zysku — zostaje jak była
  const out = new THREE.BufferGeometry();
  for (const [name, a] of Object.entries(geo.attributes)) {
    const s = a.itemSize, arr = new Float32Array(keep.length * s);
    keep.forEach((src, j) => { for (let c = 0; c < s; c++) arr[j * s + c] = c === 0 ? a.getX(src) : c === 1 ? a.getY(src) : c === 2 ? a.getZ(src) : a.getW(src); });
    out.setAttribute(name, new THREE.BufferAttribute(arr, s));
  }
  out.setIndex(keep.length > 65535 ? new THREE.Uint32BufferAttribute(tris, 1) : new THREE.Uint16BufferAttribute(tris, 1));
  for (const [s0, c, m] of groups) if (c) out.addGroup(s0, c, m);
  out.computeBoundingSphere(); out.computeBoundingBox();
  return keepIt(out);
}
