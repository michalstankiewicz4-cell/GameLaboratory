// SkinKit — powierzchnia ciała istot: skóra, sierść, pióra, łuski. Jak MatKit dla modeli: powierzchnia to krótki opis
// (rodzaj, barwy, wzór, wielkość elementów w metrach, ziarno), a mapy (barwa, normalne, szorstkość i metaliczność)
// generują się z niego — bez szwów, za każdym razem takie same. Laboratorium: labs/skin.html (docs/labs/skin.md).
//
// Rodzaje (KINDS):
//   skin     — skóra: odcień, pory, piegi, zmarszczki, rumieniec, połysk sebum; światło przechodzi przez cienkie
//              miejsca (js/render/translucency.js — czerwonawe przeświecanie, uszy i palce pod światło)
//   fur      — sierść, do wyboru: prawdziwe włosy (strands — każdy włos osobno: zwężająca się wstęga po krzywej od
//              nasady, zgięta pod ciężarem i na wietrze, zwrócona do kamery) albo warstwy (layers, shell fur — powłoki
//              odsunięte wzdłuż normalnej, każda rysuje tylko włosy dłuższe niż jej wysokość, szybsze); wzór sierści (pręgi,
//              cętki, rozety, łaty), ciemniejszy podszerstek u nasady; z daleka mniej włosów albo warstw (wersja daleka)
//   feathers — pióra: pióra pokrywowe w rzędach dachówkowo (koniuszek wyższego leży na nasadzie niższego), stosina, chorągiewki
//              z promieniami, wzór (gładkie, prążki, obrzeżenie, kropki, oko jak u pawia), połysk tęczujący (iridescence)
//   scales   — łuski: gada (wielokątne, prawie bez zachodzenia, z kilem), ryby (okrągłe, zachodzące, srebrzyste), smoka (duże,
//              spiczaste, z wyraźnym kilem); wzór liczony w środku łuski, więc każda łuska ma jedną barwę (pasy, plamy, romby)
// Relief (skóra, pióra, łuski; relief: 'relief' albo 'flat' — płaska tekstura z samym cieniowaniem, jak mur z cegieł):
// parallax occlusion mapping — mapa wysokości przesuwa próbkowanie wzdłuż promienia
// patrzenia, więc łuski i pióra wyglądają wypukło (zachodzą na siebie, zasłaniają się pod kątem), nie tylko cieniowanie
// z mapy normalnych; głębokość w metrach z wielkości elementów razy „Bumps”.
// Rany i krew (każdy rodzaj, jak zużycie w MatKit): rany — cięcia z głębokim, mokrym, ciemnoczerwonym wnętrzem
// i obrzękniętym zaczerwienionym brzegiem, przy większej sile także ślady pazurów (trzy równoległe rysy); na łuskach
// i piórach odsłaniają ciało, w sierści wygalają (bez włosów — alfa mapy barwy). Krew — rozbryzgi, krople i zacieki
// w dół (malejące v), także z ran; świeża — ciemnoczerwona i błyszcząca, zaschnięta — brunatna, matowa, z ciemniejszym
// brzegiem; sklejona sierść zabarwiona.
// Mokra / sucha (wet 0…1, każdy rodzaj): ciemniej, gładziej, błyszcząca warstwa wody; sierść skleja się w pasma
// (końce włosów ciągną do środka kępki), przylega i opada.
//
// API:
//   KINDS, FIELDS, PRESETS, normalize(def) → opis sprawdzony (zły rodzaj, barwa albo liczba spoza zakresu — błąd z opisem)
//   generate(def, res) → { res, def, albedo (RGBA), height, rough, metal, strand? } — mapy w liczbach
//   makeSurface(def, { res }) → { def, maps, textures, dress(geometry) → { object, update(dt, camera, { wind }),
//     setRepeat(u, v), dispose() }, dispose() } — tekstury i materiały; dress ubiera geometrię (sierść: powłoki)
//   canvases(maps) → { albedo, normal, rough, metal[, strand] } — podglądy map (canvas 2D)
import * as THREE from '../../../vendor/three/three.module.js';
import { translucent } from '../translucency.js';
import { textureRes } from '../quality.js';
import { clamp } from './skinkit/defs.js';
import { MAX_RES, generate } from './skinkit/generate.js';
import { addInjuries, injuries } from './skinkit/injuries.js';
import { addRelief, dataTex, normalData, reliefDepth, rmData, wetten } from './skinkit/maps.js';
import { furMaterial, strandMaterial, strandRoots } from './skinkit/hair.js';
export { CHOICES, FIELDS, KINDS, PRESETS, normalize } from './skinkit/defs.js';
export { MAX_RES, generate } from './skinkit/generate.js';
export { injuries } from './skinkit/injuries.js';

// body — metry ciała na całe UV bryły [u, v] (rany i krew raz na ciało; domyślnie kula jak głowa)
export function makeSurface(def0, { res: res0 = 512, body = [1.9, 0.95] } = {}) {
  const res = Math.min(MAX_RES, textureRes(res0)), maps = generate(def0, res), d = maps.def;
  const map = dataTex(maps.albedo, res, true), normalMap = dataTex(normalData(maps), res), rm = dataTex(rmData(maps), res);
  const textures = { map, normalMap, rm };
  // nakładka ran i krwi (bez ran — pusta 1 × 1: bez barwy, włosy wszędzie)
  const inj = injuries(d, { res: textureRes(1024), body }), one = (a) => { const t = new THREE.DataTexture(new Uint8Array(a), 1, 1); t.needsUpdate = true; return t; };
  const injTex = (data, srgb) => { const t = new THREE.DataTexture(data, inj.res, inj.res, THREE.RGBAFormat, THREE.UnsignedByteType); t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.ClampToEdgeWrapping; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t; };
  textures.inj = inj ? injTex(inj.col, true) : one([0, 0, 0, 0]); textures.injN = inj ? injTex(inj.nrm) : one([128, 128, 255, 255]); textures.injR = inj ? injTex(inj.rgh) : one([128, 0, 0, 255]);
  const injU = { tInj: { value: textures.inj }, tInjN: { value: textures.injN }, tInjR: { value: textures.injR } };
  const repeat = new THREE.Vector2(1, 1), reliefU = { value: 0 }, depth = reliefDepth(d);
  let material = null, furU = null, under = null, furMat = null;
  if (d.kind === 'skin') {
    material = new THREE.MeshPhysicalMaterial({ map, normalMap, normalScale: new THREE.Vector2(1, 1), roughnessMap: rm, roughness: 1, metalness: 0,
      sheen: d.scatter * 0.5, sheenColor: new THREE.Color(1, 0.55, 0.45), sheenRoughness: 0.6, clearcoat: d.oil * 0.25, clearcoatRoughness: 0.35 });
    if (d.relief === 'relief') addRelief(material, reliefU);
  } else if (d.kind === 'fur') {
    const st = maps.strand; textures.strand = dataTex(st.data, st.res, false, { nearest: true });
    furU = { uLen: { value: d.length }, uTime: { value: 0 }, uWet: { value: d.wet }, uStrandRep: { value: new THREE.Vector2(1, 1) }, uWidth: { value: 0.0006 },
      uGrav: { value: new THREE.Vector3() }, uWind: { value: new THREE.Vector3() }, uSpin: { value: new THREE.Vector3() }, uLag: { value: new THREE.Vector3() },
      tStrand: { value: textures.strand }, uRoot: { value: maps.underColor } };
    furMat = (U) => (d.furMode === 'strands' ? strandMaterial(map, U) : furMaterial(map, textures.strand, U)); material = furMat(furU);
    under = new THREE.MeshStandardMaterial({ map, roughness: 1, metalness: 0, color: new THREE.Color().setScalar(maps.underColor) });   // skóra pod sierścią
    wetten(under, d.wet); addInjuries(under, injU);
  } else if (d.kind === 'feathers') {
    material = new THREE.MeshPhysicalMaterial({ map, normalMap, roughnessMap: rm, roughness: 1, metalness: 0, sheen: 0.25, sheenRoughness: 0.5, sheenColor: new THREE.Color(1, 1, 1),
      iridescence: d.iridescence, iridescenceIOR: 1.6, iridescenceThicknessMinimum: 260, iridescenceThicknessMaximum: 720, anisotropy: 0.35 });
    if (d.relief === 'relief') addRelief(material, reliefU);
  } else {
    material = new THREE.MeshPhysicalMaterial({ map, normalMap, roughnessMap: rm, metalnessMap: rm, roughness: 1, metalness: 1,
      clearcoat: d.scaleType === 'fish' ? 0.2 : d.shine * 0.5, clearcoatRoughness: 0.25, iridescence: d.scaleType === 'fish' ? d.shine * 0.6 : 0, iridescenceIOR: 1.5, iridescenceThicknessMinimum: 200, iridescenceThicknessMaximum: 600 });
    if (d.relief === 'relief') addRelief(material, reliefU);
  }
  const finish = (m) => { addInjuries(m, injU, { uvFrom: d.kind === 'fur' && d.furMode === 'strands' ? 'aRootUv' : 'uv' }); return m; }; finish(material);
  if (d.kind === 'skin' && d.scatter > 0) translucent(material, { amount: d.scatter * 0.45, tint: [1.1, 0.55, 0.45] });   // czerwone przeświecanie pod światło
  wetten(material, d.wet);
  const dressed = new Set(); let mainTaken = false;   // materiał powierzchni ma pierwsza bryła; każda następna — swój (własny wiatr, ciężar i czas, te same tekstury)
  // powtórzenia mapy włosów na całe UV bryły: gęstość [na cm] × 100 × kafelek / 256 włosów w mapie, razy powtórzenia kafelka
  const strandRep = (d.density * 100 * d.tile) / 256;
  function setRepeatAll(u, v) {
    if (!Number.isFinite(u) || !Number.isFinite(v) || u <= 0 || v <= 0) throw new Error('SkinKit.setRepeat: two positive numbers');
    repeat.set(u, v);
    for (const t of [map, normalMap, rm]) t.repeat.set(u, v);
    if (furU) furU.uStrandRep.value.set(strandRep * u, strandRep * v);
    reliefU.value = depth / d.tile;   // jednostka UV mapy = jeden kafelek
  }
  function dress(geometry) {
    if (!geometry || !geometry.isBufferGeometry || !geometry.attributes.position || !geometry.attributes.uv || !geometry.attributes.normal) throw new Error('SkinKit.dress: a BufferGeometry with position, normal and uv');
    const main = !mainTaken, own = furU && !main ? { ...furU, uTime: { value: 0 }, uWidth: { value: furU.uWidth.value }, uGrav: { value: new THREE.Vector3() }, uWind: { value: new THREE.Vector3() }, uSpin: { value: new THREE.Vector3() }, uLag: { value: new THREE.Vector3() } } : null;
    const U = own || furU; let mine = material; if (own) { mine = finish(furMat(own)); wetten(mine, d.wet); } if (main && furU) mainTaken = true;
    const group = new THREE.Group(), base = new THREE.Mesh(geometry, under || material);
    base.castShadow = base.receiveShadow = true; group.add(base);
    let hair = null, sg = null, nNow = 0, nFull = 0, roots = null;
    const q = new THREE.Quaternion(), g = new THREE.Vector3(), w = new THREE.Vector3(), wp = new THREE.Vector3();
    // bezwładność: obrót bryły (z różnicy orientacji między klatkami) i ciężar w jej układzie przez tłumioną sprężynę —
    // włosy zostają w tyle, gdy bryła rusza, dobijają, gdy staje, kołyszą się, gdy zmienia się kierunek ciężaru
    const qPrev = new THREE.Quaternion(), qNow = new THREE.Quaternion(), dq = new THREE.Quaternion(), om = new THREE.Vector3();
    const spin = new THREE.Vector3(), spinV = new THREE.Vector3(), gS = new THREE.Vector3(), gV = new THREE.Vector3(), tmp = new THREE.Vector3();
    let first = true;
    const spring = (x, v, target, dt, k = 70, c = 7) => { tmp.copy(target).sub(x).multiplyScalar(k).addScaledVector(v, -c); v.addScaledVector(tmp, dt); x.addScaledVector(v, dt); };
    function setCount(k) {
      if (!hair || k === nNow) return;
      nNow = k;
      if (d.furMode === 'layers') { const a = sg.attributes.aShell; for (let i = 0; i < k; i++) a.array[i] = (i + 1) / k; a.needsUpdate = true; }
      hair.count = k;   // włosy: losowa kolejność — pierwsze k to równy rzadszy zestaw
    }
    if (d.kind === 'fur' && d.furMode === 'layers') {
      // geometria powłok: kopia z warstwą jako atrybutem instancji (oryginał zostaje zwykły — bryła pod sierścią)
      sg = geometry.clone(); sg.setAttribute('aShell', new THREE.InstancedBufferAttribute(new Float32Array(d.shells), 1));
      hair = new THREE.InstancedMesh(sg, mine, d.shells); nFull = d.shells;
    } else if (d.kind === 'fur') {
      roots = strandRoots(geometry, d, d.seed * 7 + 3);
      sg = new THREE.PlaneGeometry(1, 1, 1, 6); sg.translate(0, 0.5, 0);
      sg.setAttribute('aRoot', new THREE.InstancedBufferAttribute(roots.R, 3)); sg.setAttribute('aNorm', new THREE.InstancedBufferAttribute(roots.Nn, 3));
      sg.setAttribute('aRootUv', new THREE.InstancedBufferAttribute(roots.U, 2)); sg.setAttribute('aRand', new THREE.InstancedBufferAttribute(roots.Rd, 4));
      sg.setAttribute('aClump', new THREE.InstancedBufferAttribute(roots.Cl, 3));
      hair = new THREE.InstancedMesh(sg, mine, roots.n); nFull = roots.n;
      // szerokość wstęgi: z odstępu między włosami (gęsto — cienkie), 0,2…1,6 mm
      if (roots.n) U.uWidth.value = clamp(Math.sqrt(roots.area / roots.n) * 0.7, 0.0002, 0.0016);
    }
    if (hair) { hair.frustumCulled = false; hair.receiveShadow = true; hair.castShadow = false; group.add(hair); nNow = -1; setCount(nFull); }
    const item = {
      object: group,
      // krok: czas (wiatr), wersja daleka (mniej warstw albo włosów z odległości), grawitacja i wiatr w układzie bryły
      update(dt = 0, camera = null, { wind = [0, 0, 0] } = {}) {
        if (!hair) return;
        U.uTime.value += dt;
        if (camera) {
          group.getWorldPosition(wp); const dist = camera.position.distanceTo(wp);
          const k = dist < 4 ? 1 : dist < 12 ? 0.5 : 0.25;
          setCount(Math.min(nFull, Math.max(d.furMode === 'layers' ? 3 : 100, Math.round(nFull * k))));
        }
        base.getWorldQuaternion(qNow); q.copy(qNow).invert();
        g.set(0, -d.droop * 1.4, 0).applyQuaternion(q);
        if (first || !(dt > 0)) { if (first) { gS.copy(g); qPrev.copy(qNow); first = false; } }
        else {
          dq.copy(qNow).multiply(qPrev.invert()); qPrev.copy(qNow);
          if (dq.w < 0) { dq.x = -dq.x; dq.y = -dq.y; dq.z = -dq.z; dq.w = -dq.w; }
          const s2 = Math.sqrt(1 - Math.min(1, dq.w * dq.w)), ang = 2 * Math.acos(Math.min(1, dq.w));
          om.set(dq.x, dq.y, dq.z).multiplyScalar(s2 > 1e-6 ? ang / s2 / dt : 0).applyQuaternion(q);   // prędkość kątowa w układzie bryły
          const sdt = Math.min(dt, 1 / 30); spring(spin, spinV, om, sdt); spring(gS, gV, g, sdt);
          U.uLag.value.copy(om).sub(spin).clampLength(0, 6);
          U.uSpin.value.copy(spin).clampLength(0, 6);
        }
        U.uGrav.value.copy(gS);
        w.set(wind[0], wind[1], wind[2]).multiplyScalar(0.06).applyQuaternion(q); U.uWind.value.copy(w);
      },
      get shells() { return d.furMode === 'layers' ? nNow : 0; },
      get strands() { return d.furMode === 'strands' && hair ? nNow : 0; },
      setRepeat: setRepeatAll,
      dispose() { if (!dressed.delete(item)) return; if (own) mine.dispose(); else if (main) mainTaken = false; if (sg) sg.dispose(); if (hair) hair.dispose(); },
    };
    dressed.add(item);
    return item;
  }
  setRepeatAll(1, 1);
  return {
    def: d, maps, textures, material, depth,
    dress, setRepeat: setRepeatAll,
    dispose() { for (const it of [...dressed]) it.dispose(); material.dispose(); if (under) under.dispose(); Object.values(textures).forEach((t) => t.dispose()); },
  };
}

// podglądy map jako canvas 2D (okno Mapy w laboratorium, eksport PNG); na obrazku pierwszy wiersz jest u góry, więc zielony
// kanał normalnych odwrotnie niż w teksturze
export function canvases(m) {
  const mk = (res, fill) => { const c = document.createElement('canvas'); c.width = c.height = res; const g = c.getContext('2d'), img = g.createImageData(res, res); fill(img.data); g.putImageData(img, 0, 0); return c; };
  const gray = (src) => (dst) => { for (let i = 0; i < src.length; i++) { dst[i * 4] = dst[i * 4 + 1] = dst[i * 4 + 2] = clamp(src[i]) * 255; dst[i * 4 + 3] = 255; } };
  const out = { albedo: mk(m.res, (dst) => { dst.set(m.albedo); for (let i = 3; i < dst.length; i += 4) dst[i] = 255; }), normal: mk(m.res, (dst) => { dst.set(normalData(m)); for (let i = 1; i < dst.length; i += 4) dst[i] = 255 - dst[i]; }), rough: mk(m.res, gray(m.rough)), metal: mk(m.res, gray(m.metal)) };
  if (m.strand) out.strand = mk(m.strand.res, (dst) => { const s = m.strand.data; for (let i = 0; i < s.length; i += 4) { dst[i] = dst[i + 1] = dst[i + 2] = s[i]; dst[i + 3] = 255; } });
  return out;
}
