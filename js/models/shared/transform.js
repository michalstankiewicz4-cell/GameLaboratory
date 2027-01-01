// Transformator — część ogólna (dla każdego modelu; okręty: js/models/ships-sea/transform.js, pojazdy drogowe:
// js/models/road/transform.js). Bez wiedzy o rodzinie modelu: działa na drzewie części, nazwach i materiałach.
//   - hitboxy z części: kawałki modelu przycięte do kratki (jeden prostopadłościan na część i komórkę), w układzie ruchomej
//     części, do której należą (skrzynia, klapa — hitbox jedzie z nią); id, objętość, punkty życia, sąsiedzi;
//   - szukanie hitboxu punktu, promień na hitboxach w bieżącym ustawieniu części;
//   - sklejanie kawałków po materiale (z id hitboxu w każdym wierzchołku — aHit), zastępowanie kawałka pudełkiem;
//   - uszkodzenia w shaderze: tekstura z jednym tekselem na hitbox, wgniecenia, zapadanie, żar;
//   - kopia daleka modelu z ruchomymi częściami: klon drzewa (geometria i materiały wspólne — lampy i lakier działają) bez
//     drobiazgów, z uproszczoną geometrią, która co klatkę przejmuje ustawienie części modelu bliskiego (follow).
import * as THREE from '../../../vendor/three/three.module.js';
import { simplified } from '../../render/simplify.js';
import { HASH_GLSL } from '../../core/hash.js';

export const inTree = (o, root) => { for (; o; o = o.parent) if (o === root) return true; return false; };
// cienki kawałek (lina, pręt, poręcz): walec cieńszy niż 9 cm albo drugi wymiar poniżej 12 cm
export function thinPiece(mesh) {
  const g = mesh.geometry, p = g.parameters;
  if (g.type === 'CylinderGeometry' && p && Math.max(p.radiusTop, p.radiusBottom) < 0.09) return true;
  g.computeBoundingBox(); const s = g.boundingBox.getSize(new THREE.Vector3()).toArray().sort((a, b) => a - b);
  return s[1] < 0.12;
}
// obrys kawałka (z dziećmi, jak Box3.setFromObject) w układzie `frame`
const _m = new THREE.Matrix4(), _inv = new THREE.Matrix4(), _b = new THREE.Box3();
export function pieceBox(o, frame) {
  const out = new THREE.Box3();
  _inv.copy(frame.matrixWorld).invert();
  o.traverse((d) => {
    if (!d.geometry) return;
    if (!d.geometry.boundingBox) d.geometry.computeBoundingBox();
    out.union(_b.copy(d.geometry.boundingBox).applyMatrix4(_m.multiplyMatrices(_inv, d.matrixWorld)));
  });
  return out;
}

/* ---------------- hitboxy ---------------- */
// gridHitboxes(root, { cell: Vector3, frameOf(mesh) → Object3D (układ hitboxu; null — pomiń), kindOf(mesh) → rodzaj (null — pomiń),
//   nodeOf(frame) → nazwa węzła (domyślnie 'ship' dla korzenia, inaczej nazwa części) })
// → [{ kind, part, frame, node, box }] — jeden prostopadłościan na rodzaj, układ i komórkę kratki (kawałki przycięte do komórek)
export function gridHitboxes(root, { cell = new THREE.Vector3(3, 2.5, 3), frameOf = () => root, kindOf, partOf = () => '', nodeOf = (f) => (f === root ? 'ship' : f.name) } = {}) {
  const cells = new Map(), tmp = new THREE.Vector3();
  root.traverse((o) => {
    if (!o.isMesh) return;
    const frame = frameOf(o); if (!frame) return;
    const kind = kindOf(o); if (!kind) return;
    const pb = pieceBox(o, frame);
    if (pb.isEmpty()) return;
    const C = cell, i0 = Math.floor(pb.min.x / C.x), i1 = Math.floor(pb.max.x / C.x), j0 = Math.floor(pb.min.y / C.y), j1 = Math.floor(pb.max.y / C.y), k0 = Math.floor(pb.min.z / C.z), k1 = Math.floor(pb.max.z / C.z);
    const node = nodeOf(frame);
    for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) for (let k = k0; k <= k1; k++) {
      const cb = new THREE.Box3(new THREE.Vector3(i * C.x, j * C.y, k * C.z), new THREE.Vector3((i + 1) * C.x, (j + 1) * C.y, (k + 1) * C.z)).intersect(pb.clone());
      if (cb.isEmpty() || cb.getSize(tmp).toArray().some((v) => v < 0.02)) continue;
      const key = `${node}|${kind}|${i}|${j}|${k}`;
      const c = cells.get(key); if (c) c.box.union(cb); else cells.set(key, { kind, part: partOf(o), frame, node, box: cb });
    }
  });
  return [...cells.values()];
}
// numery, objętość, punkty życia (objętość × współczynnik rodzaju, co najmniej 20), zdejmowalne, sąsiedzi (do 0,3 m;
// linked(a, b) — czy hitboxy mogą sąsiadować, domyślnie ten sam węzeł)
export function finishHitboxes(boxes, { hpPerM3 = {}, removable = new Set(), linked = (a, b) => a.node === b.node } = {}) {
  boxes.forEach((h, i) => {
    h.id = i; const s = h.box.getSize(new THREE.Vector3()); h.volume = s.x * s.y * s.z;
    h.hp = Math.round(Math.max(20, h.volume * (hpPerM3[h.kind] ?? hpPerM3['*'] ?? 30)));
    h.removable = removable.has(h.kind);
  });
  const grow = boxes.map((h) => h.box.clone().expandByScalar(0.3));
  boxes.forEach((h) => { h.neighbours = []; });
  for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) {
    if (!linked(boxes[i], boxes[j])) continue;
    if (grow[i].intersectsBox(grow[j])) { boxes[i].neighbours.push(j); boxes[j].neighbours.push(i); }
  }
  return boxes;
}
// hitbox punktu: najmniejszy (spośród pasujących) zawierający punkt, inaczej najbliższy
export function hitFinder(list) {
  const find = (p, prefer) => {
    let best = -1, bv = Infinity, near = -1, nd = Infinity;
    for (const h of list) {
      if (prefer && !prefer(h)) continue;
      if (h.box.containsPoint(p)) { if (h.volume < bv) { bv = h.volume; best = h.id; } }
      else if (best < 0) { const d = h.box.distanceToPoint(p); if (d < nd) { nd = d; near = h.id; } }
    }
    return best >= 0 ? best : near >= 0 ? near : (prefer ? find(p) : 0);
  };
  return find;
}
// promień (świat) na hitboxach w bieżącym ustawieniu: matrixOf(h) — macierz świata układu hitboxu
const _ray = new THREE.Ray(), _p = new THREE.Vector3(), _mi = new THREE.Matrix4();
export function raycastBoxes(boxes, worldRay, matrixOf) {
  let best = null;
  for (const h of boxes) {
    const M = matrixOf(h); if (!M) continue;
    _mi.copy(M).invert(); _ray.copy(worldRay).applyMatrix4(_mi);
    if (_ray.intersectBox(h.box, _p)) {
      const p = _p.clone().applyMatrix4(M), d = p.distanceTo(worldRay.origin);
      if (!best || d < best.distance - 1e-4 || (Math.abs(d - best.distance) < 0.3 && h.volume < best.box.volume)) best = { box: h, point: p, distance: d };
    }
  }
  return best;
}

/* ---------------- sklejanie ---------------- */
// Skleja listę { mesh, geo, toShip, toSpace (Matrix4), hit (fn(wierzchołek w układzie modelu) → id) | id } po materiale.
export function mergeByMaterial(items, matOf) {
  const bins = new Map();
  for (const it of items) { const m = matOf(it.mesh); if (!bins.has(m)) bins.set(m, []); bins.get(m).push(it); }
  const meshes = [];
  const v = new THREE.Vector3(), ws = new THREE.Vector3(), nm = new THREE.Matrix3();
  for (const [mat, list] of bins) {
    let n = 0;
    const geos = list.map((it) => { const g = it.geo.index ? it.geo.toNonIndexed() : it.geo; n += g.attributes.position.count; return g; });
    const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2), hit = new Float32Array(n);
    let o = 0;
    list.forEach((it, li) => {
      const g = geos[li], P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv;
      nm.getNormalMatrix(it.toSpace);
      for (let k = 0; k < P.count; k++, o++) {
        v.fromBufferAttribute(P, k); ws.copy(v).applyMatrix4(it.toShip);
        v.applyMatrix4(it.toSpace); pos[o * 3] = v.x; pos[o * 3 + 1] = v.y; pos[o * 3 + 2] = v.z;
        if (N) { v.fromBufferAttribute(N, k).applyMatrix3(nm).normalize(); nor[o * 3] = v.x; nor[o * 3 + 1] = v.y; nor[o * 3 + 2] = v.z; }
        if (U) { uv[o * 2] = U.getX(k); uv[o * 2 + 1] = U.getY(k); }
        hit[o] = typeof it.hit === 'number' ? it.hit : it.hit(ws);
      }
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setAttribute('aHit', new THREE.BufferAttribute(hit, 1));
    g.computeBoundingSphere();
    const mesh = new THREE.Mesh(g, mat); mesh.castShadow = mesh.receiveShadow = true;
    mesh.name = (mat.name || 'mat') + ' ×' + list.length;
    meshes.push(mesh);
  }
  return meshes;
}
// kawałek zastąpiony pudełkiem jego obrysu (wersja bardzo daleka)
export function boxGeo(geo) {
  geo.computeBoundingBox();
  const bb = geo.boundingBox, s = bb.getSize(new THREE.Vector3()), c = bb.getCenter(new THREE.Vector3());
  return new THREE.BoxGeometry(Math.max(s.x, 0.05), Math.max(s.y, 0.05), Math.max(s.z, 0.05)).translate(c.x, c.y, c.z);
}

/* ---------------- uszkodzenia ---------------- */
// Jeden teksel na hitbox (rząd 0: uszkodzenie, połowa wysokości; rząd 1: środek, rodzaj 0 kadłub / 1 zdejmowalny / 2 ruchomy /
// 3 obojętny) i ostatni obojętny — dla lin i relingów, które tylko jadą z modelem.
export function damageSystem(boxes, kindOf = (h) => (h.kind === 'hull' ? 0 : h.removable ? 1 : 2)) {
  const N = boxes.length + 1, data = new Float32Array(N * 2 * 4);
  data.set([0, 0, 0, 3], (N + N - 1) * 4);
  boxes.forEach((h, i) => {
    const c = h.box.getCenter(new THREE.Vector3()), s = h.box.getSize(new THREE.Vector3());
    data.set([0, s.y / 2, 0, 0], i * 4); data.set([c.x, c.y, c.z, kindOf(h)], (N + i) * 4);
  });
  const tex = new THREE.DataTexture(data, N, 2, THREE.RGBAFormat, THREE.FloatType);
  tex.magFilter = tex.minFilter = THREE.NearestFilter; tex.needsUpdate = true;
  const uniforms = { tDamage: { value: tex }, uDamageN: { value: N }, uDamageT: { value: 0 } };
  const level = new Float32Array(N);
  return {
    tex, uniforms, level,
    set(i, d) { level[i] = Math.max(0, Math.min(1, d)); data[i * 4] = level[i]; tex.needsUpdate = true; },
    add(i, d) { this.set(i, level[i] + d); },
    reset() { level.fill(0); for (let i = 0; i < N; i++) data[i * 4] = 0; tex.needsUpdate = true; },
  };
}
const patched = new WeakSet();
export function patchMaterial(mat, uniforms) {
  if (patched.has(mat)) return; patched.add(mat);
  const prev = mat.onBeforeCompile, prevKey = mat.customProgramCacheKey ? mat.customProgramCacheKey.bind(mat) : () => '';
  mat.onBeforeCompile = (sh, r) => {
    if (prev) prev(sh, r);
    Object.assign(sh.uniforms, uniforms);
    sh.vertexShader = HASH_GLSL + 'attribute float aHit;\nuniform sampler2D tDamage; uniform float uDamageN, uDamageT;\nvarying float vDmg, vFire;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      float hu = (aHit + 0.5) / uDamageN;
      vec4 dm = texture2D(tDamage, vec2(hu, 0.25)), cen = texture2D(tDamage, vec2(hu, 0.75));
      float dmg = dm.r; vDmg = dmg;
      float jit = hash12(vec2(float(gl_VertexID), aHit));
      vFire = (cen.w > 0.5 && cen.w < 1.5) ? smoothstep(0.8, 1.0, dmg) * step(0.55, jit) : 0.0;   // embers in wrecked superstructure only
      if (cen.w < 0.5) transformed -= normal * dmg * dmg * (0.25 + 0.45 * jit);                          // hull: dented plating
      else if (cen.w < 1.5) {                                                                                  // superstructure: buckles, then collapses
        float c = smoothstep(0.45, 1.0, dmg); vec3 rel = transformed - cen.xyz;
        vec3 down = cen.xyz + vec3(rel.x * (1.0 + 0.25 * c) + (jit - 0.5) * 0.6 * c, rel.y * (1.0 - 0.8 * c) - dm.g * 0.75 * c, rel.z * (1.0 + 0.15 * c));
        transformed = mix(transformed, down, c) + normal * (jit - 0.5) * 0.25 * smoothstep(0.2, 0.6, dmg);
      }`);
    sh.fragmentShader = 'uniform float uDamageT;\nvarying float vDmg, vFire;\n' + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      diffuseColor.rgb *= mix(1.0, 0.13, smoothstep(0.08, 0.8, vDmg));`);
    if (sh.fragmentShader.includes('#include <emissivemap_fragment>')) sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      totalEmissiveRadiance += vec3(1.0, 0.3, 0.06) * vFire * vFire * (0.55 + 0.45 * sin(uDamageT * 6.0 + gl_FragCoord.x * 0.07 + gl_FragCoord.y * 0.05)) * 0.6;`);
  };
  mat.customProgramCacheKey = () => 'dmg|' + prevKey();
  mat.needsUpdate = true;
}

/* ---------------- kopia daleka z ruchomymi częściami ---------------- */
// farCopy(root, { minSize, cell }) → { root, follow(), triangles, meshes, dropped }
//   klon drzewa modelu: geometria i materiały wspólne z modelem (lampy, koguty, lakier zmieniają się razem), bez kawałków
//   o przekątnej poniżej minSize [m] (śruby, klamki, nakrętki), reszta uproszczona (grupowanie wierzchołków w kratce
//   o boku `cell` [m] — js/render/simplify.js); światła zostają (cel reflektora — klon celu).
//   follow() — kopia przejmuje ustawienie modelu: położenie, obrót, skala i widoczność każdego węzła, natężenie świateł
//   (zachowania i skrypty ruszają modelem bliskim; daleki tylko je powtarza).
export function farCopy(root, { minSize = 0.25, cell = 0.06 } = {}) {
  root.updateMatrixWorld(true);
  const far = root.clone(true); far.name = (root.name || 'model') + ' (far)';
  const near = [], copy = [];
  root.traverse((o) => near.push(o)); far.traverse((o) => copy.push(o));
  const twin = new Map(near.map((o, i) => [o, copy[i]]));
  const drop = new Set();
  let tris = 0, meshes = 0;
  const sc = new THREE.Vector3(), sz = new THREE.Vector3();
  near.forEach((o, i) => {
    const c = copy[i];
    if (o.isLight && o.target && twin.has(o.target)) c.target = twin.get(o.target);
    if (!o.isMesh || !o.geometry || o.isInstancedMesh) return;
    o.geometry.computeBoundingBox?.();
    const s = o.geometry.boundingBox ? o.geometry.boundingBox.getSize(sz).multiply(sc.setFromMatrixScale(o.matrixWorld)).length() : Infinity;
    if (s < minSize && !o.children.length) { drop.add(c); return; }
    const diag = o.geometry.boundingBox ? o.geometry.boundingBox.getSize(sz).length() : 0;
    c.geometry = simplified(o.geometry, Math.max(4, Math.round(diag / cell)));
    const g = c.geometry; tris += (g.index ? g.index.count : g.attributes.position.count) / 3; meshes++;
  });
  for (const c of drop) c.removeFromParent();
  const pairs = near.map((o, i) => [o, copy[i]]).filter(([, c]) => !drop.has(c));
  return {
    root: far, triangles: Math.round(tris), meshes, dropped: drop.size,
    follow() {
      for (const [o, c] of pairs) {
        c.position.copy(o.position); c.quaternion.copy(o.quaternion); c.scale.copy(o.scale);
        if (o !== root) c.visible = o.visible;
        if (o.isLight) c.intensity = o.intensity;
      }
    },
  };
}
