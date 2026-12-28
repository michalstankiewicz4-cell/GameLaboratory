// Silnik GameLaboratory · sklejanie nieruchomych części modeli (mniej wywołań rysowania; właściciel, 2026-12-04).
// Model maszyny to często setki małych siatek, a każda to osobne wywołanie rysowania — w obrazie i jeszcze raz w każdej
// kaskadzie cienia. Świat skleja części jednego modelu (wersji bliskiej albo dalekiej), które mają ten sam materiał,
// w jedną siatkę (geometria przeniesiona do układu modelu) i rysuje ją zamiast nich.
// Model zostaje sobą, jak przy instancjach (js/engine/instancing.js): oryginalne siatki są w drzewie sceny, tylko
// przeniesione na warstwę, której kamera i cienie nie rysują (LAYER) — zachowania ruszają nimi jak zwykle, a sklejona
// siatka przy wskazywaniu promieniem oddaje trafienia oryginałów (wskazywanie myszą, chodzenie po powierzchni,
// kliknięcia w maszynach — `h.object` to oryginalna część, jak dotąd).
// Część wypada ze sklejenia sama, gdy: rusza się względem modelu (drzwi, koło, wskazówka), znika albo pojawia się
// (`visible`, także rodzica), dostaje inny materiał lub geometrię, zmienia dane geometrii (deformacja), cień, warstwę. Ruchoma część
// wraca po 3 s bezruchu. Grupa, z której część wypadła, skleja się od nowa w następnych klatkach (najwyżej ~150 tys.
// wierzchołków na klatkę) — do tego czasu jej części rysują się same, więc obraz się nie zmienia.
// Nie skleja: siatek przezroczystych, z wieloma materiałami, instancji, siatek ze szkieletem lub morfami, z własnym
// shaderem (ShaderMaterial, onBeforeCompile — poza przeświecaniem, które czyta tylko światło), z kolejnością rysowania
// albo bez odrzucania poza widokiem, z częściowym zakresem rysowania, dużych (ponad 20 tys. wierzchołków — i tak jedno
// wywołanie) i oznaczonych `userData.noMerge` (sama siatka albo jej rodzic).
//   createMerging(scene) → { add(group), remove(group), update(), stats(), enabled, dispose() }
//     add(group) — części modelu do sklejania (bez instancji modelu); remove(group) — z powrotem
//     update(dt) — raz na klatkę przed rysowaniem, po policzeniu macierzy świata; dt — prawdziwy czas od poprzedniej klatki [s]
//     enabled — false: wszystko rysuje się osobno (pomiary)
import * as THREE from '../../vendor/three/three.module.js';

export const LAYER = 31;   // warstwa sklejonych oryginałów: nie rysuje jej kamera ani cień, promień — przez sklejoną siatkę
const MAX_VERTS = 20000, BUDGET = 150000, STILL = 3, EPS = 1e-5;
const baseCompile = THREE.Material.prototype.onBeforeCompile;
const OK_MAT = new Set(['MeshStandardMaterial', 'MeshPhysicalMaterial', 'MeshLambertMaterial', 'MeshPhongMaterial', 'MeshBasicMaterial', 'MeshToonMaterial', 'MeshMatcapMaterial']);

function mergeable(m) {
  if (!m.isMesh || m.isInstancedMesh || m.isBatchedMesh || m.isSkinnedMesh || Array.isArray(m.material)) return false;
  const mat = m.material, g = m.geometry;
  if (!mat || !OK_MAT.has(mat.type) || mat.transparent || (mat.onBeforeCompile !== baseCompile && !mat.userData.translucency)) return false;
  if (!g || !g.attributes.position || g.morphAttributes.position || m.renderOrder || !m.frustumCulled || m.userData.noMerge) return false;
  if (g.attributes.position.count > MAX_VERTS || g.drawRange.start || (g.drawRange.count !== Infinity && g.drawRange.count < (g.index ? g.index.count : g.attributes.position.count))) return false;
  for (const a of Object.values(g.attributes)) if (a.isInterleavedBufferAttribute || a.isInstancedBufferAttribute) return false;
  return true;
}
// jednakowe materiały: zwykły MeshStandardMaterial (bez własnego shadera; dane userData — w podpisie) — ten sam wygląd (barwy, liczby, tekstury) daje
// ten sam podpis, więc części z osobnymi, a takimi samymi materiałami sklejają się razem (sklejona siatka rysuje się
// materiałem pierwszej). Podpis liczony co klatkę (raz na materiał): zmiana barwy jednej części (lampka) — wypada.
const TEX = ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap', 'emissiveMap', 'bumpMap', 'alphaMap', 'envMap', 'lightMap', 'displacementMap'];
const NUM = ['depthFunc', 'blending', 'blendSrc', 'blendDst', 'blendEquation', 'shadowSide', 'roughness', 'metalness', 'emissiveIntensity', 'opacity', 'alphaTest', 'side', 'bumpScale', 'aoMapIntensity', 'envMapIntensity', 'lightMapIntensity', 'displacementScale', 'displacementBias', 'polygonOffsetFactor', 'polygonOffsetUnits'];
const FLAG = ['transparent', 'alphaHash', 'alphaToCoverage', 'premultipliedAlpha', 'dithering', 'forceSinglePass', 'stencilWrite', 'flatShading', 'vertexColors', 'wireframe', 'fog', 'depthTest', 'depthWrite', 'colorWrite', 'polygonOffset', 'toneMapped', 'visible'];
let sigMemo = new Map();
function sigOf(mat) {
  let s = sigMemo.get(mat);
  if (s !== undefined) return s;
  let ud = ''; try { ud = JSON.stringify(mat.userData); } catch { ud = null; }
  const defs = mat.defines ? Object.keys(mat.defines).filter((k) => k !== 'STANDARD') : [];
  if (mat.type !== 'MeshStandardMaterial' || mat.onBeforeCompile !== baseCompile || ud === null || defs.length || mat.clippingPlanes || mat.stencilWrite) s = mat.uuid + (mat.transparent ? 't' : '');   // przezroczysty przestaje się nadawać (mergeable)
  else {
    s = 'S' + ud + mat.color.getHexString() + mat.emissive.getHexString() + (mat.normalScale ? mat.normalScale.x + ',' + mat.normalScale.y : '');
    for (const k of TEX) s += '|' + (mat[k] ? mat[k].uuid : '');
    for (const k of NUM) s += '|' + mat[k];
    for (const k of FLAG) s += mat[k] ? '1' : '0';
  }
  sigMemo.set(mat, s); return s;
}
// klucz grupy: materiał (podpis), zestaw atrybutów, indeks, cienie — tylko takie części dadzą się skleić w jedną siatkę
const keyOf = (m) => sigOf(m.material) + '|' + Object.keys(m.geometry.attributes).sort().map((k) => k + m.geometry.attributes[k].itemSize).join(',') + '|' + (m.geometry.index ? 'i' : 'n') + (m.castShadow ? 'c' : '') + (m.receiveShadow ? 'r' : '');

// sklejona geometria: części przeniesione macierzami (układ modelu), lustrzane — z odwróconym obiegiem trójkątów
function mergeGeo(list) {
  const g0 = list[0].m.geometry, names = Object.keys(g0.attributes), indexed = !!g0.index;
  let nv = 0, ni = 0; for (const x of list) { nv += x.m.geometry.attributes.position.count; if (indexed) ni += x.m.geometry.index.count; }
  const out = new THREE.BufferGeometry(), arrs = {};
  for (const n of names) arrs[n] = new Float32Array(nv * g0.attributes[n].itemSize);
  const idx = indexed ? (nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni)) : null;
  const v = new THREE.Vector3(), nm = new THREE.Matrix3();
  let vo = 0, io = 0;
  for (const x of list) {
    const g = x.m.geometry, M = x.rel, cnt = g.attributes.position.count, flip = M.determinant() < 0;
    nm.getNormalMatrix(M);
    for (const n of names) {
      const a = g.attributes[n], s = a.itemSize, dst = arrs[n];
      for (let i = 0; i < cnt; i++) {
        const o = (vo + i) * s;
        if (n === 'position') { v.fromBufferAttribute(a, i).applyMatrix4(M); dst[o] = v.x; dst[o + 1] = v.y; dst[o + 2] = v.z; }
        else if (n === 'normal' || n === 'tangent') { v.set(a.getX(i), a.getY(i), a.getZ(i)).applyMatrix3(nm).normalize(); dst[o] = v.x; dst[o + 1] = v.y; dst[o + 2] = v.z; if (s === 4) dst[o + 3] = a.getW(i) * (flip ? -1 : 1); }
        else for (let c = 0; c < s; c++) dst[o + c] = c === 0 ? a.getX(i) : c === 1 ? a.getY(i) : c === 2 ? a.getZ(i) : a.getW(i);
      }
    }
    if (indexed) {
      const ix = g.index;
      for (let i = 0; i < ix.count; i += 3) {
        const a = ix.getX(i) + vo, b = ix.getX(i + 1) + vo, c = ix.getX(i + 2) + vo;
        idx[io++] = a; idx[io++] = flip ? c : b; idx[io++] = flip ? b : c;
      }
    } else if (flip) {   // bez indeksu: zamiana drugiego i trzeciego wierzchołka trójkąta we wszystkich atrybutach
      for (const n of names) {
        const s = g0.attributes[n].itemSize, dst = arrs[n];
        for (let i = 0; i + 2 < cnt; i += 3) for (let c = 0; c < s; c++) { const p = (vo + i + 1) * s + c, q = (vo + i + 2) * s + c, t = dst[p]; dst[p] = dst[q]; dst[q] = t; }
      }
    }
    vo += cnt;
  }
  for (const n of names) out.setAttribute(n, new THREE.BufferAttribute(arrs[n], g0.attributes[n].itemSize));
  if (idx) out.setIndex(new THREE.BufferAttribute(idx, 1));
  out.computeBoundingSphere(); out.computeBoundingBox();
  return out;
}

// dane geometrii skopiowane do sklejonej siatki: wszystkie atrybuty i indeks (tablica obiektów i suma ich wersji)
function track(x) {   // (geometria bez wierzchołków — np. pusta zaprawa placu budowy — też tu wchodzi)
  const g = x.m.geometry, r = x.refs; let n = 0, v = 0, same = true;
  for (const k in g.attributes) { const a = g.attributes[k]; if (r[n] !== a) { r[n] = a; same = false; } n++; v += a.version; }
  if (r[n] !== g.index) { r[n] = g.index; same = false; } n++; if (g.index) v += g.index.version;
  if (r.length !== n) { r.length = n; same = false; }
  const changed = !same || v !== x.ver; x.ver = v; return changed;
}
const HIDDEN = (1 << LAYER) >>> 0, maskOf = (m) => m.layers.mask >>> 0;

export function createMerging(scene) {
  const groups = new Map();   // grupa modelu → { members: [x], buckets: Map(klucz → b), inv }
  const tmp = new THREE.Matrix4();
  let enabled = true;

  function hide(x, on) {   // oryginał poza rysowaniem (na warstwie LAYER) albo z powrotem
    if (on === x.hidden) return;
    x.hidden = on;
    if (on) x.m.layers.set(LAYER); else x.m.layers.mask = x.layers0 | 0;   // layers0 — warstwy, które chce model
  }
  function snap(x) {
    const m = x.m; x.mat = m.material; x.geo = m.geometry; track(x);
    x.cast = m.castShadow; x.recv = m.receiveShadow; x.ok = mergeable(m); x.sig = x.ok ? sigOf(m.material) : null; x.key = x.ok ? keyOf(m) + '|' + x.layers0 : null;
  }
  // widoczna w modelu: ona i rodzice aż do grupy modelu (grupę ukrywa LOD — wtedy znika też sklejona siatka)
  function shown(m, root) { for (let p = m; p && p !== root; p = p.parent) if (!p.visible) return false; return true; }

  function add(root) {
    if (!root || groups.has(root)) return;
    const G = { root, members: [], buckets: new Map(), inv: new THREE.Matrix4() };
    root.traverse((m) => {
      if (!m.isMesh || m.userData.mergedProxy) return;
      for (let p = m; p && p !== root.parent; p = p.parent) if (p.userData.noMerge) return;
      const x = { m, rel: new THREE.Matrix4(), hidden: false, layers0: maskOf(m), refs: [], ver: 0, out: false, still: 0, bucket: null, vis: true, fresh: true };
      snap(x); G.members.push(x);
    });
    groups.set(root, G);
  }
  function freeBucket(b) {
    if (b.proxy) { b.proxy.removeFromParent(); b.proxy.geometry.dispose(); b.proxy = null; }
    for (const x of b.list) { hide(x, false); x.bucket = null; }
    b.list.length = 0;
  }
  function remove(root) {
    const G = groups.get(root); if (!G) return;
    G.buckets.forEach(freeBucket); G.members.forEach((x) => hide(x, false));
    groups.delete(root);
  }
  function dirty(G, key) { const b = G.buckets.get(key); if (b) b.dirty = true; }

  // wspólna siatka grupy: promień trafia w oryginały (te, które są w niej sklejone)
  function makeProxy(G, b) {
    const proxy = new THREE.Mesh(mergeGeo(b.list), b.list[0].m.material);
    proxy.name = 'merged ' + (b.list[0].m.material.name || b.list[0].m.material.type) + ' ×' + b.list.length;
    proxy.castShadow = b.list[0].m.castShadow; proxy.receiveShadow = b.list[0].m.receiveShadow;
    proxy.userData.mergedProxy = true; proxy.userData.gfxCast = 'merged';   // js/render/game-graphics.js: nie przestawia cienia
    proxy.matrixAutoUpdate = false; proxy.layers.mask = b.list[0].layers0 | 0;
    proxy.raycast = (rc, hits) => { if (b.proxy === proxy && proxy.visible) for (const x of b.list) if (x.hidden) x.m.raycast(rc, hits); };
    G.root.add(proxy); proxy.updateMatrixWorld(true);
    return proxy;
  }

  function update(dt = 1 / 60) {
    if (!enabled) return;
    let budget = BUDGET; sigMemo = new Map();
    for (const G of groups.values()) {
      if (!G.root.parent) continue;
      G.inv.copy(G.root.matrixWorld).invert();
      // zmiany części: ruch względem modelu, widoczność, materiał, geometria, wierzchołki, cienie
      for (const x of G.members) {
        const m = x.m;
        // warstwy zmienione przez model — także wtedy, gdy oryginał stoi na warstwie LAYER (enable / disable: zmienione bity)
        const mask = maskOf(m), base = x.hidden ? HIDDEN : x.layers0;
        if (mask !== base) {
          x.layers0 = (x.hidden && (mask & HIDDEN) ? x.layers0 ^ (mask ^ HIDDEN) : mask) >>> 0;
          if (x.hidden) m.layers.set(LAYER);
          const k0 = x.key; snap(x); if (k0) dirty(G, k0); if (x.key) dirty(G, x.key); x.fresh = true;
        }
        if (m.material !== x.mat || m.geometry !== x.geo || m.castShadow !== x.cast || m.receiveShadow !== x.recv || (x.ok && sigOf(m.material) !== x.sig)) {
          const k0 = x.key; snap(x); if (k0) dirty(G, k0); if (x.key) dirty(G, x.key); x.fresh = true;
        }
        if (!x.ok) continue;
        if (track(x)) { x.out = true; x.still = 0; dirty(G, x.key); continue; }   // dane się zmieniają: rysuje się sama
        const vis = shown(m, G.root);
        if (vis !== x.vis) { x.vis = vis; dirty(G, x.key); }
        tmp.multiplyMatrices(G.inv, m.matrixWorld);
        const moved = !x.fresh && !tmp.equals(x.rel) && maxDiff(tmp, x.rel) > EPS * Math.max(1, maxAbs(x.rel));
        x.rel.copy(tmp);
        if (x.fresh) { x.fresh = false; if (!x.bucket && !x.out) dirty(G, x.key); continue; }
        if (moved) { x.still = 0; if (!x.out) { x.out = true; dirty(G, x.key); } }
        else if (x.out && (x.still += dt) > STILL) { x.out = false; dirty(G, x.key); }
      }
      // grupy do sklejenia od nowa (w ramach budżetu wierzchołków na klatkę)
      for (const [key, b] of [...G.buckets, ...newKeys(G)]) {
        if (!b.dirty) continue;
        freeBucket(b);
        const list = G.members.filter((x) => x.ok && x.key === key && !x.out && x.vis);
        if (list.length < 2) { b.dirty = false; continue; }   // jedna część — i tak jedno wywołanie
        const nv = list.reduce((s, x) => s + x.m.geometry.attributes.position.count, 0);
        if (nv > budget && budget < BUDGET) continue;            // w następnej klatce (części do tego czasu rysują się same)
        budget -= nv;
        b.list.push(...list); b.proxy = makeProxy(G, b); b.dirty = false;
        for (const x of list) { x.bucket = b; hide(x, true); }
      }
    }
  }
  // klucze części bez grupy (nowe po zmianie materiału / pierwsze sklejenie)
  function newKeys(G) {
    const out = [];
    for (const x of G.members) if (x.ok && !x.out && !x.bucket && x.key && !G.buckets.has(x.key)) { const b = { list: [], proxy: null, dirty: true }; G.buckets.set(x.key, b); out.push([x.key, b]); }
    return out;
  }
  const maxAbs = (M) => { let s = 0; for (const e of M.elements) s = Math.max(s, Math.abs(e)); return s; };
  const maxDiff = (A, B) => { let s = 0; for (let i = 0; i < 16; i++) s = Math.max(s, Math.abs(A.elements[i] - B.elements[i])); return s; };

  return {
    add, remove, update,
    get enabled() { return enabled; },
    set enabled(on) { on = !!on; if (on === enabled) return; enabled = on; if (!on) for (const G of groups.values()) G.buckets.forEach((b) => { freeBucket(b); b.dirty = true; }); },
    stats() {
      let parts = 0, draws = 0, alone = 0;
      for (const G of groups.values()) { for (const b of G.buckets.values()) if (b.proxy) { draws++; parts += b.list.length; } alone += G.members.filter((x) => !x.hidden).length; }
      return { models: groups.size, merged: parts, draws, alone };
    },
    dispose() { for (const r of [...groups.keys()]) remove(r); },
  };
}
