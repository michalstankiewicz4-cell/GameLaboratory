// SkinKit: sierść — powłoki i prawdziwe włosy (materiały, nasady)
import * as THREE from '../../../../vendor/three/three.module.js';
import { mulberry32nz as rng } from '../../../core/rng.js';

// sierść: powłoka materiału standardowego z włosami — przesunięcie wzdłuż normalnej o długość × wysokość warstwy,
// opadanie (grawitacja w układzie bryły) i wiatr rosną z kwadratem wysokości (włos gnie się u końca); piksel bez włosa
// dość długiego dla tej warstwy znika; u nasady ciemniej (podszerstek, zacienienie między włosami)
function furMaterial(map, strandTex, U) {
  const m = new THREE.MeshStandardMaterial({ map, roughness: 1, metalness: 0 });
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float aShell; uniform float uLen, uTime, uWet; uniform vec2 uStrandRep; uniform vec3 uGrav, uWind, uSpin, uLag; varying float vH; varying vec2 vSUv;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vH = aShell;
        float hh = aShell * aShell;
        float gust = 0.65 + 0.35 * sin(uTime * 2.1 + position.x * 9.0 + position.y * 6.0 + position.z * 7.0);
        float wl = uLen * (1.0 - 0.35 * uWet);
        vec3 inert = cross(position, uLag) * 2.5 - cross(uSpin, cross(uSpin, position)) * 0.6;   // bezwładność: włosy zostają w tyle przy obrocie, dobijają przy zatrzymaniu; odśrodkowo na zewnątrz
        transformed += normalize(objectNormal) * wl * aShell + (uGrav * (1.0 + 1.5 * uWet) + uWind * gust * (1.0 - 0.7 * uWet) + inert) * wl * hh;
        vSUv = uv * uStrandRep;`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform sampler2D tStrand; uniform float uRoot, uWet; varying float vH; varying vec2 vSUv;')
      .replace('#include <map_fragment>', `#include <map_fragment>
        vec4 hs = texture2D(tStrand, vSUv);
        if (hs.r < vH + 0.015 || hs.b > mix(1.0, 1.0 - vH, uWet) || texture2D(tInjN, vInjUv).a < 0.5) discard;   // rana: bez włosów   // mokre: tylko środek kępki wysoko — sklejone pasma
        diffuseColor.rgb *= mix(uRoot, 1.0, vH) * (0.82 + 0.36 * hs.g);`);
  };
  m.customProgramCacheKey = () => 'skinkit-fur';
  return m;
}

// prawdziwe włosy: każdy włos to wstęga z odcinków (geometria wspólna, y = 0…1 wzdłuż włosa, x = −½…½ w poprzek),
// instancja na włos: nasada, normalna, UV nasady (barwa z mapy sierści w tym miejscu), losowe (długość, faza, odcień),
// przesunięcie do środka kępki (mokre końce sklejają się). Krzywa w shaderze: od nasady wzdłuż normalnej, zgięta
// ciężarem i wiatrem (∝ t²); wstęga zwrócona do kamery, zwęża się ku końcowi; światło miękkie jak w futrze
function strandMaterial(map, U) {
  const m = new THREE.MeshStandardMaterial({ map, roughness: 0.75, metalness: 0, side: THREE.DoubleSide });
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>
        attribute vec3 aRoot, aNorm, aClump; attribute vec2 aRootUv; attribute vec4 aRand;
        uniform float uLen, uTime, uWet, uWidth; uniform vec3 uGrav, uWind, uSpin, uLag; uniform sampler2D tInjN; varying float vT, vRnd;`)
      .replace('#include <beginnormal_vertex>', `
        float t = position.y; vT = t; vRnd = aRand.w;
        float bald = textureLod(tInjN, aRootUv, 0.0).a;   // rana: bez włosów
        float L = uLen * aRand.x * (1.0 - 0.35 * uWet) * step(0.5, bald);
        vec3 n = normalize(aNorm);
        float gust = 0.65 + 0.35 * sin(uTime * 2.1 + aRand.y * 6.283 + aRoot.x * 9.0 + aRoot.z * 7.0);
        vec3 inert = cross(aRoot, uLag) * 2.5 - cross(uSpin, cross(uSpin, aRoot)) * 0.6;   // bezwładność przy obrocie bryły
        vec3 bend = uGrav * (1.0 + 1.5 * uWet) + uWind * gust * (1.0 - 0.7 * uWet) + inert;
        vec3 lean = cross(n, vec3(cos(aRand.y * 6.283), 0.3, sin(aRand.y * 6.283))) * 0.25;   // włosy nie stoją idealnie prosto
        vec3 P = aRoot + (n + lean) * L * t + bend * L * t * t + aClump * uWet * t * t * 0.9;
        vec3 Pd = (n + lean) * L + bend * L * 2.0 * t + aClump * uWet * 1.8 * t;
        vec3 tang = normalize(Pd + n * 1e-5);
        vec3 camObj = (inverse(modelMatrix) * vec4(cameraPosition, 1.0)).xyz, toCam = normalize(camObj - P);
        vec3 side = normalize(cross(tang, toCam) + n * 1e-5);
        float wid = uWidth * (1.0 - 0.85 * t) * (0.8 + 0.4 * aRand.z);
        vec3 objectNormal = normalize(mix(n, toCam, 0.35));`)
      .replace('#include <begin_vertex>', 'vec3 transformed = P + side * position.x * wid;')
      .replace('#include <uv_vertex>', '#include <uv_vertex>\n#ifdef USE_MAP\n  vMapUv = ( mapTransform * vec3( aRootUv, 1.0 ) ).xy;\n#endif');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uRoot; varying float vT, vRnd;')
      .replace('#include <map_fragment>', '#include <map_fragment>\n  diffuseColor.rgb *= mix(uRoot, 1.0, smoothstep(0.0, 0.35, vT)) * (0.84 + 0.32 * vRnd);');   // ciemno tylko przy samej nasadzie
  };
  m.customProgramCacheKey = () => 'skinkit-strands';
  return m;
}
const MAX_STRANDS = 220000;
// nasady włosów na powierzchni geometrii (losowo według pola trójkątów): pozycja, normalna, UV; kępki — co kilkanaście
// włosów środek kępki, każdy włos zna przesunięcie do najbliższego środka (siatka przestrzenna)
function strandRoots(geometry, d, seed) {
  const pos = geometry.attributes.position, nor = geometry.attributes.normal, uv = geometry.attributes.uv, idx = geometry.index;
  const tri = idx ? idx.count / 3 : pos.count / 3, at = (k) => (idx ? idx.getX(k) : k);
  const cum = new Float64Array(tri), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  let area = 0;
  for (let t = 0; t < tri; t++) { a.fromBufferAttribute(pos, at(t * 3)); b.fromBufferAttribute(pos, at(t * 3 + 1)); c.fromBufferAttribute(pos, at(t * 3 + 2)); area += b.sub(a).cross(c.sub(a)).length() / 2; cum[t] = area; }
  const perCm2 = (d.density / 4) ** 2, n = area > 0 ? Math.max(100, Math.min(MAX_STRANDS, Math.round(area * 1e4 * perCm2))) : 0;   // bez powierzchni — bez włosów
  const r = rng(seed), R = new Float32Array(n * 3), Nn = new Float32Array(n * 3), U = new Float32Array(n * 2), Rd = new Float32Array(n * 4), Cl = new Float32Array(n * 3);
  const p = new THREE.Vector3(), q = new THREE.Vector3();
  for (let i = 0; i < n; i++) {
    const x = r() * area; let lo = 0, hi = tri - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (cum[m] < x) lo = m + 1; else hi = m; }
    let u1 = r(), u2 = r(); if (u1 + u2 > 1) { u1 = 1 - u1; u2 = 1 - u2; } const w0 = 1 - u1 - u2;
    const i0 = at(lo * 3), i1 = at(lo * 3 + 1), i2 = at(lo * 3 + 2);
    for (let k = 0; k < 3; k++) {
      R[i * 3 + k] = pos.getComponent(i0, k) * w0 + pos.getComponent(i1, k) * u1 + pos.getComponent(i2, k) * u2;
      Nn[i * 3 + k] = nor.getComponent(i0, k) * w0 + nor.getComponent(i1, k) * u1 + nor.getComponent(i2, k) * u2;
    }
    U[i * 2] = uv.getX(i0) * w0 + uv.getX(i1) * u1 + uv.getX(i2) * u2; U[i * 2 + 1] = uv.getY(i0) * w0 + uv.getY(i1) * u1 + uv.getY(i2) * u2;
    Rd[i * 4] = 0.55 + 0.45 * r(); Rd[i * 4 + 1] = r(); Rd[i * 4 + 2] = r(); Rd[i * 4 + 3] = r();
  }
  // kępki: środkiem co 14. włos; siatka o boku długości włosa
  const cell = Math.max(0.002, d.length * 0.6), grid = new Map(), key = (x, y, z) => `${Math.floor(x / cell)},${Math.floor(y / cell)},${Math.floor(z / cell)}`;
  for (let i = 0; i < n; i += 14) { const k = key(R[i * 3], R[i * 3 + 1], R[i * 3 + 2]); if (!grid.has(k)) grid.set(k, []); grid.get(k).push(i); }
  for (let i = 0; i < n; i++) {
    p.set(R[i * 3], R[i * 3 + 1], R[i * 3 + 2]);
    const cx = Math.floor(p.x / cell), cy = Math.floor(p.y / cell), cz = Math.floor(p.z / cell);
    let best = -1, bd = Infinity;
    for (let dz = -1; dz <= 1; dz++) for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const l = grid.get(`${cx + dx},${cy + dy},${cz + dz}`); if (!l) continue;
      for (const j of l) { const e = (R[j * 3] - p.x) ** 2 + (R[j * 3 + 1] - p.y) ** 2 + (R[j * 3 + 2] - p.z) ** 2; if (e < bd) { bd = e; best = j; } }
    }
    if (best >= 0) { q.set(R[best * 3], R[best * 3 + 1], R[best * 3 + 2]).sub(p); Cl[i * 3] = q.x; Cl[i * 3 + 1] = q.y; Cl[i * 3 + 2] = q.z; }
  }
  return { n, area, R, Nn, U, Rd, Cl };
}

export { furMaterial, strandMaterial, strandRoots };
