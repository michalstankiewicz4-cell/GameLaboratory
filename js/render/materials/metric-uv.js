// UV w metrach dla materiałów MatKit (js/render/materials/matkit.js): kafelek MatKit ma `tile` metrów, więc model musi
// mieć współrzędne tekstury w metrach. Modele budowane z prymitywów (pudła, walce, scalone części) mają UV 0…1 na
// ścianę — metricUV przelicza je rzutem pudełkowym: każdy wierzchołek dostaje dwie współrzędne położenia (w metrach,
// ze skalą siatki w świecie) prostopadłe do najbardziej pionowej / poziomej osi swojej normalnej, podzielone przez
// `tile` materiału. Tylko siatki z materiałem MatKit (material.userData.matDef); geometria wspólna dla kilku siatek
// zostaje wspólna, gdy pasują im te same UV — inny kafelek, inna skala albo siatka z własnym mapowaniem dostaje kopię.
// Siatka z kilkoma materiałami (grupy geometrii): każda grupa ma swój kafelek, wierzchołki grup bez MatKit zachowują swoje UV (np. wierzch
// lądowiska z oznakowaniem na teksturze 0…1, boki z blachy MatKit). Wołane po zbudowaniu modelu (przed dodaniem do sceny albo po — liczy z matrixWorld korzenia).
// Słoje drewna biegną w MatKit wzdłuż u (poziomo); listwa albo deska stojąca: geometry.userData.grain = 'y' — pionowo.
// Gładkie bryły (poduszka, zaokrąglone pudło, toczone części): trójkąt z wierzchołkami rzutowanymi na różne ściany
// rozciągałby wzór, więc takie wierzchołki są rozdzielane (splitByAxis) i każdy trójkąt ma jeden rzut. Trójkąty, normalne
// i kształt bez zmian. geometry.userData.splitUV = false — bez rozdzielania (geometria, której wierzchołki ktoś zmienia).
import * as THREE from '../../../vendor/three/three.module.js';

const isMatKit = (m) => !!(m && m.userData && m.userData.matDef);

// oś rzutu z normalnej: 0 — x, 1 — y, 2 — z (kolejność jak w metricUV: przy remisie poziome, potem ±X)
const axisOf = (x, y, z) => { const a = Math.abs(x), b = Math.abs(y), c = Math.abs(z); return b >= a && b >= c ? 1 : a >= c ? 0 : 2; };
// Osobne kopie wierzchołków dla każdego kierunku rzutu trójkątów (kierunek z samej ściany, nie z wygładzonych normalnych: na ostrej
// krawędzi bryły toczonej normalna jest pośrednia i rzut wypadałby wzdłuż ściany; trójkąt bez pola — suma normalnych); zwraca oś rzutu
// każdego wierzchołka. Dla każdego rzutu pudełkowego (też fitUV wagonów, uvMeters złomowiska, jaskinie). Ponowne wywołanie
// niczego nie zmienia. Geometria z celami morfu albo bez rozdzielania — osie z normalnych wierzchołków.
export function splitByAxis(g) {
  const ix = g.index, n = g.attributes.normal, ps = g.attributes.position, N = ix ? ix.count : g.attributes.position.count, at = (k) => (ix ? ix.getX(k) : k), src = [], axes = [], ids = new Map(), out = [];
  if (g.userData.splitUV === false || Object.keys(g.morphAttributes).length || Object.values(g.attributes).some((b) => b.isInterleavedBufferAttribute)) return Array.from({ length: n.count }, (_, i) => axisOf(n.getX(i), n.getY(i), n.getZ(i)));
  for (let k = 0; k < N; k += 3) {
    const t = [at(k), at(k + 1), at(k + 2)]; const ax = ps.getX(t[0]), ay = ps.getY(t[0]), az = ps.getZ(t[0]), ux = ps.getX(t[1]) - ax, uy = ps.getY(t[1]) - ay, uz = ps.getZ(t[1]) - az, vx = ps.getX(t[2]) - ax, vy = ps.getY(t[2]) - ay, vz = ps.getZ(t[2]) - az;
    let x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx;
    if (Math.hypot(x, y, z) < 1e-12) { x = y = z = 0; for (const i of t) { x += n.getX(i); y += n.getY(i); z += n.getZ(i); } }
    const a = axisOf(x, y, z); for (const i of t) { const key = i * 3 + a; let j = ids.get(key); if (j === undefined) { ids.set(key, j = src.length); src.push(i); axes.push(a); } out.push(j); }
  }
  // nic do rozdzielenia: wierzchołki zostają na swoich miejscach
  if (src.length <= g.attributes.position.count) { const r = new Uint8Array(g.attributes.position.count).fill(1); src.forEach((i, j) => { r[i] = axes[j]; }); if (new Set(src).size === src.length) return r; }
  for (const [name, b] of Object.entries(g.attributes)) { const s = b.itemSize, A = new b.array.constructor(src.length * s); src.forEach((i, j) => { for (let c = 0; c < s; c++) A[j * s + c] = b.array[i * s + c]; }); g.setAttribute(name, new THREE.BufferAttribute(A, s, b.normalized)); }
  g.setIndex(out); return axes;
}

// UV bryły toczonej (LatheGeometry): v według długości profilu, nie numeru punktu — bez tego krótkie fazy i zaokrąglenia
// dostają tyle samo wzoru co długie odcinki. Zakres 0…1 bez zmian; wołać przed innymi przekształceniami UV.
export function evenLathe(g) {
  const pts = g.parameters && g.parameters.points, uv = g.attributes.uv; if (!pts || pts.length < 3 || !uv) return g;
  const cum = [0]; for (let j = 1; j < pts.length; j++) cum.push(cum[j - 1] + pts[j].distanceTo(pts[j - 1]));
  const total = cum[cum.length - 1]; if (!(total > 0)) return g;
  for (let i = 0; i < uv.count; i++) uv.setY(i, cum[i % pts.length] / total);
  return g;
}

// Grupy materiałów z różnym kafelkiem (albo bez MatKit) na wspólnym wierzchołku: osobne kopie wierzchołka dla każdego kafelka.
// Zwraca kafelek każdego wierzchołka (0 — grupa bez MatKit: UV bez zmian).
function splitByTile(g, mats) {
  const ix = g.index, N = ix ? ix.count : g.attributes.position.count, at = (k) => (ix ? ix.getX(k) : k), tiles = new Float32Array(g.attributes.position.count).fill(-1), of = new Float32Array(N).fill(-1); let clash = false;
  for (const gr of g.groups) { const m = mats[gr.materialIndex], tile = isMatKit(m) ? m.userData.tile || 1 : 0; for (let k = gr.start; k < Math.min(N, gr.start + gr.count); k++) { of[k] = tile; const i = at(k); if (tiles[i] >= 0 && tiles[i] !== tile) clash = true; tiles[i] = Math.max(tiles[i], tile); } }
  if (!clash || !ix || g.userData.splitUV === false || Object.keys(g.morphAttributes).length || Object.values(g.attributes).some((b) => b.isInterleavedBufferAttribute)) return tiles;
  const ids = new Map(), src = [], own = [], out = []; for (let k = 0; k < N; k++) { const i = at(k), key = i + '|' + of[k]; let j = ids.get(key); if (j === undefined) { ids.set(key, j = src.length); src.push(i); own.push(of[k]); } out.push(j); }
  for (const [name, b] of Object.entries(g.attributes)) { const s = b.itemSize, A = new b.array.constructor(src.length * s); src.forEach((i, j) => { for (let c = 0; c < s; c++) A[j * s + c] = b.array[i * s + c]; }); g.setAttribute(name, new THREE.BufferAttribute(A, s, b.normalized)); }
  g.setIndex(out); return own;
}

export function metricUV(root) {
  const pos = new THREE.Vector3(), quat = new THREE.Quaternion(), scl = new THREE.Vector3(), M = new THREE.Matrix4();
  root.updateMatrixWorld(true);
  const rootInv = new THREE.Matrix4().copy(root.matrixWorld).invert(), users = new Map();   // geometria → { klucz UV → siatki }
  root.traverse((o) => {
    if (!o.isMesh || !o.geometry || !o.geometry.attributes.position) return;
    const list = Array.isArray(o.material), mats = list ? o.material : [o.material]; let key = 'own';   // bez MatKit: własne UV
    if (mats.some(isMatKit)) {
      // skala siatki względem korzenia modelu (części przeskalowane w modelu: metry z tej skali)
      M.multiplyMatrices(rootInv, o.matrixWorld).decompose(pos, quat, scl);
      key = JSON.stringify([scl.toArray().map((x) => +x.toFixed(4)), list, mats.map((m) => (isMatKit(m) ? m.userData.tile || 1 : 0))]);
    }
    const per = users.get(o.geometry) || new Map(); users.set(o.geometry, per); if (per.has(key)) per.get(key).meshes.push(o); else per.set(key, { meshes: [o], scale: scl.clone() });
  });
  // wspólna geometria zostaje wspólna, dopóki wszystkim pasują te same UV; inny kafelek, inna skala albo siatka z własnym
  // mapowaniem — osobna kopia
  for (const [geo, per] of users) {
    let free = !per.has('own');
    for (const [key, { meshes, scale }] of per) {
      if (key === 'own') continue;
      let g = geo; if (!free) { g = geo.clone(); g.userData = { ...geo.userData }; delete g.userData.shared; meshes.forEach((o) => { o.geometry = g; }); } free = false;   // kopia należy do tego modelu — zwalnia się z nim
      project(g, meshes[0].material, scale);
    }
  }
  return root;
}
function project(g, material, scl) {
  if (!g.attributes.normal) g.computeVertexNormals();
  const list = Array.isArray(material), first = (list ? material : [material]).find(isMatKit);
  // kilka materiałów: najpierw podział według kafelków, potem według osi rzutu — kafelek wierzchołka przechodzi na jego kopie
  let tiles = list && g.groups.length ? splitByTile(g, material) : null;
  if (tiles) g.setAttribute('metricTile', new THREE.BufferAttribute(Float32Array.from(tiles), 1));
  const axes = splitByAxis(g), p = g.attributes.position; if (tiles) { tiles = g.attributes.metricTile.array; g.deleteAttribute('metricTile'); }
  const tile0 = first.userData.tile || 1;
  const upright = g.userData.grain === 'y', old = g.attributes.uv, uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    if (tiles && old && tiles[i] <= 0) { uv[i * 2] = old.getX(i); uv[i * 2 + 1] = old.getY(i); continue; }   // wierzchołek grupy bez MatKit
    const x = p.getX(i) * scl.x, y = p.getY(i) * scl.y, z = p.getZ(i) * scl.z, tile = tiles && tiles[i] > 0 ? tiles[i] : tile0;
    const ax = +(axes[i] === 0), ay = +(axes[i] === 1), az = +(axes[i] === 2);
    let u, v;
    if (ay >= ax && ay >= az) { u = x; v = z; }        // poziome: wierzch i spód
    else if (ax >= az) { u = z; v = y; }               // ściana zwrócona w ±X
    else { u = x; v = y; }                             // ściana zwrócona w ±Z
    if (upright && ay < Math.max(ax, az)) [u, v] = [v, u];
    uv[i * 2] = u / tile; uv[i * 2 + 1] = v / tile;
  }
  // te same UV co były (geometria wspólna kitu przy następnej budowie) — bufor zostaje: podmieniony atrybut nie zwalnia
  // się sam, a dispose() geometrii widzi tylko nowy (wyciek w laboratorium atomowym: 8 buforów na każdą budowę linii)
  if (old && !old.isInterleavedBufferAttribute && old.itemSize === 2 && old.array instanceof Float32Array && old.array.length === uv.length && uv.every((x, i) => x === old.array[i])) return;
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
}
