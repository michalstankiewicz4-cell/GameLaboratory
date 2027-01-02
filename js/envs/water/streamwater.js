// Woda w potokach, wodospady i rozlewiska (właściciel, 2027-01-01): wstęgi wody po korytach z js/envs/land/streambed.js i lustra
// rozlewisk. Przy kamerze woda leży we wciętym korycie (bedcut.js), dalej — na powierzchni terenu. Światło, niebo, mgła i czas — te
// same co w morzu (WaterKit). Jeden GLSL dla obu rendererów. Opis: docs/labs/land.md, „Water in the streams”.
//
// createStreamWater(scene, { uniforms — morze sceny, sky — GLSL nieba, land — uniformy terenu }) →
//   { set(T, beds | null), update(camera), visible, counts { streams, pieces, falls }, dispose() }
import * as THREE from '../../../vendor/three/three.module.js';
import { GLSL_LAND } from '../land/landkit.js';
import { GLSL_CUT } from '../land/bedcut.js';
import { GLSL_FINE } from '../land/fineground.js';

const LIP = 0.8;   // m — o tyle za ostatnim punktem nad progiem kończy się skała (ściana ma grubość oczka okna koryta), dopiero stąd woda spada
const RANGE = 2600, NEAR = 240, PIECE = 220, G = 9.81;   // m: jak daleko widać wodę, dokąd gęsta wstęga, długość kawałka

function material(uniforms, sky) {
  const ground = GLSL_LAND + (uniforms.tFine ? GLSL_FINE + '#define landH gndH\n#define LAND_FINE\n' : '');   // teren z drobną rzeźbą: grunt z jego poziomów szczegółu (fineground.js)
  return new THREE.ShaderMaterial({
    uniforms, transparent: true, depthWrite: true, side: THREE.DoubleSide,
    vertexShader: ground + GLSL_CUT + /* glsl */`
      attribute vec2 aPath, aDir, aFall; attribute vec4 aBed;   // droga z biegiem i w poprzek [m]; kierunek biegu; czas spadania [s] i wysokość progu (−1 — rozlewisko); pół szerokości, głębokość, prędkość, piana
      varying vec3 vW; varying vec2 vPath, vDir, vFall; varying vec4 vBed; varying vec2 vNear;
      // wysokość siatki terenu, po której woda płynie poza gęstym oknem: te same trójkąty co PlaneGeometry w LandKit
      float meshH(vec2 xz) {
        #ifdef LAND_FINE
        return landH(xz);
        #else
        vec2 d = abs(xz + uLandOff - uCut.xy); if (uCut.w > 0.5 && max(d.x, d.y) < uCut.z) return landH(xz);
        float c = uLand.x / uLand.y; vec2 m = (xz + uLandOff) / c, i = floor(m), f = m - i, o = i * c - uLandOff; float b = landH(o + vec2(0.0, c)), e = landH(o + vec2(c, 0.0));
        if (f.x + f.y < 1.0) { float a = landH(o); return a + (e - a) * f.x + (b - a) * f.y; }
        float g = landH(o + vec2(c, c)); return g + (b - g) * (1.0 - f.x) + (e - g) * (1.0 - f.y);
        #endif
      }
      void main() {
        vec3 P = (modelMatrix * vec4(position, 1.0)).xyz; float pond = step(aFall.y, -0.5), k = mix(cutNear(P.xz + uLandOff), 1.0, pond);
        float dist = length(cameraPosition - P), hw = aBed.x, wide = max(hw, dist * 0.0009);   // dalej niż na piksel — szerzej, ale słabiej
        if (pond < 0.5) { P.xz += vec2(-aDir.y, aDir.x) * aPath.y * (wide / hw - 1.0); P.y = mix(max(P.y, meshH(P.xz) + 0.08), P.y, k); }
        vW = P; vPath = aPath; vDir = aDir; vFall = aFall; vBed = aBed; vNear = vec2(k, mix(hw / wide, 1.0, pond));
        vec4 mv = viewMatrix * vec4(P, 1.0);
        mv.xyz *= 1.0 - (1.0 - k) * min(0.02, 0.003 + dist * 1e-5);                    // z daleka siatka terenu jest rzadsza niż koryto: woda minimalnie bliżej oka
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: '#define SKY_NO_STARS\n' + ground + GLSL_CUT + sky + /* glsl */`
      uniform vec3 uSun, uSunCol, uFogCol; uniform float uTime, uLight, uFogDen, uFogFar, uRain; uniform sampler2D tNormal, tFoam;
      varying vec3 vW; varying vec2 vPath, vDir, vFall; varying vec4 vBed; varying vec2 vNear;
      // wzór niesiony z prądem: dwie kopie na zmianę, każda krótko, bo prędkość zmienia się z biegiem
      vec3 flowN(vec2 p, float v, float s) { float a = fract(uTime * 0.45), b = fract(uTime * 0.45 + 0.5), w = abs(1.0 - 2.0 * a);
        return mix(texture2D(tNormal, (p - vec2(0.0, v * a / 0.45)) / s).xyz, texture2D(tNormal, (p - vec2(0.0, v * b / 0.45)) / s + 0.37).xyz, w) * 2.0 - 1.0; }
      float flowF(vec2 p, float v, vec2 s) { float a = fract(uTime * 0.45), b = fract(uTime * 0.45 + 0.5), w = abs(1.0 - 2.0 * a);
        return mix(texture2D(tFoam, (p - vec2(0.0, v * a / 0.45)) / s).r, texture2D(tFoam, (p - vec2(0.0, v * b / 0.45)) / s + 0.37).r, w); }
      void main() {
        float dist = length(cameraPosition - vW), pond = step(vFall.y, -0.5), fall = smoothstep(0.02, 0.12, vFall.x) * (1.0 - pond), u = vPath.y / vBed.x;
        vec3 V = normalize(cameraPosition - vW), L = normalize(uSun), T = vec3(vDir.x, 0.0, vDir.y), B = vec3(-vDir.y, 0.0, vDir.x);
        vec2 p = vec2(vPath.y, vPath.x), q = vW.xz + uLandOff; float v = vBed.z;
        // głębokość: przy kamerze i w rozlewisku — do gruntu, dalej — z kształtu koryta
        float deep = vBed.y * max(0.0, 1.0 - u * u); if (vNear.x > 0.5) deep = vW.y - landH(vW.xz) + cutAt(q).r;
        if (pond > 0.5 && deep < 0.0) discard;
        // fale: w rozlewisku drobne od wiatru, w nurcie tym wyższe, im szybciej i płycej płynie
        float near = exp(-dist / 90.0), amp = mix(0.12 + 0.35 * min(1.0, v) + 0.5 * vBed.w, 0.05, pond) * near;
        vec3 r = flowN(p, v, 1.7) * 0.6 + flowN(p * vec2(1.0, 0.7) + 5.3, v * 0.8, 0.6) * 0.4;
        vec3 N = normalize(vec3(0.0, 1.0, 0.0) + (B * r.x + T * r.y) * amp);
        if (fall > 0.0) { vec3 f = normalize(cross(dFdx(vW), dFdy(vW))); f *= sign(dot(f, V)) + 1e-4; float st = texture2D(tFoam, vec2(vPath.y / 1.3, (vFall.x - uTime) * 0.8)).r - 0.5; N = normalize(mix(N, normalize(f + B * st * 0.9), fall)); }
        float NdV = max(dot(N, V), 0.0), F = 0.02 + 0.98 * pow(1.0 - NdV, 5.0), sunUp = clamp(L.y * 1.6, 0.0, 1.0);
        vec3 R = reflect(-V, N); R.y = abs(R.y); vec3 up = skyColor(vec3(0.0, 1.0, 0.0));
        // woda: przezroczysta, z głębokością brązowozielona
        float path = max(0.0, deep) / max(0.3, V.y), thick = 1.0 - exp(-path * mix(0.9, 0.55, pond));
        vec3 body = (up * 0.5 + uSunCol * 0.35 * sunUp) * vec3(0.075, 0.095, 0.07);
        vec3 col = mix(body, skyColor(R), F); float alpha = max(thick * 0.92, F);
        vec3 H = normalize(L + V); float gl = pow(max(dot(N, H), 0.0), 260.0) * 2.2 * step(0.0, L.y); col += uSunCol * gl; alpha = max(alpha, min(1.0, gl));
        // piana: nitki wyciągnięte z prądem; na progu smugi, które przyspieszają, spadając
        float streak = 1.0, n = flowF(p, v, vec2(0.9, 2.6)) * 0.6 + flowF(p + 3.1, v, vec2(0.35, 0.8)) * 0.4, want = vBed.w * (1.0 - 0.5 * u * u), foam = smoothstep(0.78 - 0.62 * want, 0.98 - 0.5 * want, n) * smoothstep(0.02, 0.12, want);
        foam = mix(foam, want * 0.75, smoothstep(40.0, 160.0, dist));
        if (fall > 0.0) { float k = (vFall.x - uTime); float s = texture2D(tFoam, vec2(vPath.y / 1.1, k * 0.9)).r * 0.55 + texture2D(tFoam, vec2(vPath.y / 0.37 + 0.3, k * 1.7)).r * 0.45, full = clamp(0.35 + 0.45 * vFall.x + 0.2 * vFall.y * vFall.x, 0.0, 0.86);
          foam = mix(foam, mix(smoothstep(0.75 - 0.6 * full, 0.98 - 0.35 * full, s), full * 0.85, smoothstep(40.0, 160.0, dist)), fall); alpha = max(alpha, 0.35 * fall); streak = mix(1.0, 0.62 + 0.55 * s + 0.25 * (texture2D(tFoam, vec2(vPath.y / 0.16, k * 2.3)).r - 0.5), fall); }
        vec3 white = vec3(0.9, 0.93, 0.95) * (up * 0.55 + uSunCol * (0.25 + 0.55 * max(dot(N, L), 0.0)) * sunUp) * streak;
        col = mix(col, white, foam * 0.92); alpha = max(alpha, foam * 0.95);
        // brzeg: woda płytsza niż 2 cm znika; z daleka cała wstęga ma jedną przezroczystość
        alpha *= mix(1.0 - smoothstep(0.85, 1.1, abs(u)), smoothstep(0.0, 0.025, deep), step(0.5, vNear.x) * (1.0 - fall));
        alpha = mix(max(alpha, 0.75 * (1.0 - smoothstep(0.85, 1.1, abs(u)))), alpha, smoothstep(0.0, 0.5, vNear.x)) * vNear.y;
        alpha *= 1.0 - smoothstep(${(RANGE * 0.8).toFixed(1)}, ${RANGE.toFixed(1)}, dist) * (1.0 - pond);
        if (alpha < 0.004) discard;
        float fog = uFogDen > 0.0 ? 1.0 - exp(-pow(dist * uFogDen, 2.0)) : smoothstep(uFogFar * 0.25, uFogFar, dist);
        gl_FragColor = vec4(mix(col, uFogCol, fog), min(1.0, alpha));
      }`,
  });
}

// wstęga jednego kawałka koryta: rzędy punktów w poprzek biegu; dense — co metr, z łukiem spadającej wody na progach
function ribbon(b, j0, j1, dense, cx, cz) {
  const U = dense ? [-1.12, -0.6, 0, 0.6, 1.12] : [-1.1, 0, 1.1], M = U.length, pos = [], path = [], dir = [], fall = [], bed = [], idx = []; let rows = 0;
  const row = (x, y, z, j, s, tau, drop, k = 1) => {
    const hw = b.hw[j]; for (const u of U) { const l = u * hw * k; pos.push(x - b.tz[j] * l - cx, y, z + b.tx[j] * l - cz); path.push(s, l); dir.push(b.tx[j], b.tz[j]); fall.push(tau, drop); bed.push(hw, b.depth[j], b.speed[j], b.foam[j]); }
    if (rows) for (let a = 0; a + 1 < M; a++) { const o = (rows - 1) * M + a; idx.push(o, o + 1, o + M, o + 1, o + M + 1, o + M); } rows++;
  };
  let f = b.falls.findIndex((q) => q.i >= j0), j = j0; if (f < 0) f = b.falls.length;
  while (j <= j1) {
    row(b.x[j], b.y[j], b.z[j], j, b.s[j], 0, 0);
    while (f < b.falls.length && b.falls[f].i < j) f++;
    if (dense && f < b.falls.length && b.falls[f].i === j && j < b.n - 1) {
      const q = b.falls[f++], drop = b.y[j] - b.y[j + 1], T = Math.sqrt(2 * drop / G), K = Math.min(20, Math.max(2, Math.ceil(drop / 0.35))); let e = j;
      for (let k = 0; k <= K; k++) { const t = T * k / K, s = b.s[j] + LIP + q.v0 * t; while (e < b.n - 2 && b.s[e + 1] < s) e++; const w = Math.min(1, (s - b.s[e]) / Math.max(1e-3, b.s[e + 1] - b.s[e])); row(b.x[e] + (b.x[e + 1] - b.x[e]) * w, b.y[j] - 0.5 * G * t * t, b.z[e] + (b.z[e + 1] - b.z[e]) * w, e, s, t, q.drop, 0.94); }
      const land = b.s[j] + LIP + q.v0 * T + 0.05; j++; while (j < b.n && b.s[j] < land) j++; continue;
    }
    if (!dense) { let n = Math.min(j + 5, j1); for (let a = f; a < b.falls.length && b.falls[a].i < n; a++) if (b.falls[a].i >= j) { n = b.falls[a].i === j ? j + 1 : b.falls[a].i; break; } j = j === j1 ? j + 1 : Math.max(j + 1, n); } else j++;
  }
  const g = new THREE.BufferGeometry(), set = (k, a, n) => g.setAttribute(k, new THREE.Float32BufferAttribute(a, n));
    set('position', pos, 3); set('aPath', path, 2); set('aDir', dir, 2); set('aFall', fall, 2); set('aBed', bed, 4); g.setIndex(idx); g.computeBoundingSphere(); g.boundingSphere.radius += 15; return g;
}
// kawałek bez odcinków pod rozlewiskiem (tam jest jego lustro; po jednym punkcie zachodzi pod nie)
function ribbons(b, j0, j1, dense, cx, cz) {
  const out = []; for (let j = j0; j < j1;) { while (j < j1 && b.pond[j] >= 0 && b.pond[j + 1] >= 0) j++; let e = j; while (e < j1 && !(b.pond[e] >= 0 && e > j)) e++; if (e > j) out.push(ribbon(b, j, e, dense, cx, cz)); j = Math.max(e, j + 1); }
  return out;
}

export function createStreamWater(scene, { uniforms, sky, land }) {
  const group = new THREE.Group(); group.name = 'streams'; scene.add(group);
  const mat = material(Object.assign({}, uniforms, land), sky); let T = null, beds = null, at = null, pieces = new Map(), queue = [];
  const wipe = () => { for (const p of pieces.values()) for (const m of p.meshes) { group.remove(m); m.geometry.dispose(); } pieces.clear(); queue = []; at = null; };
  const mesh = (g) => { const m = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = false; m.renderOrder = 2; return m; };
  // rozlewisko: kwadraty siatki terenu pod lustrem i te przy nim, których grunt wystaje — brzeg wycina sam teren
  function pondMesh(p) {
    beds.settle(p); const N = T.res, c = T.cell, cells = new Set(), i0 = p.cells[0] % N, k0 = (p.cells[0] / N) | 0, pos = [], path = [], idx = [], wr = (d) => (T.wrap ? (d > N / 2 ? d - N : d < -N / 2 ? d + N : d) : d), own = new Set(p.cells);
    for (const q of p.cells) for (let a = -1; a <= 1; a++) for (let e = -1; e <= 1; e++) {
      let i = q % N + a, k = ((q / N) | 0) + e; if (T.wrap) { i = (i + N) % N; k = (k + N) % N; } else if (i < 0 || k < 0 || i >= N || k >= N) continue;
      if (own.has(k * N + i) || T.h[k * N + i] >= p.y) cells.add(k * N + i);
    }
    const cx = (i0 + 0.5) * c, cz = (k0 + 0.5) * c, ids = new Map();
    const vert = (i, k) => { const key = i + ',' + k; let v = ids.get(key); if (v === undefined) { ids.set(key, v = pos.length / 3); const x = i * c, z = k * c; pos.push(x - cx, p.y, z - cz); path.push(x, z); } return v; };
    for (const q of cells) { const i = i0 + wr(q % N - i0), k = k0 + wr(((q / N) | 0) - k0), a = vert(i, k), b = vert(i + 1, k), d = vert(i, k + 1), e = vert(i + 1, k + 1); idx.push(a, d, b, b, d, e); }
    const n = pos.length / 3, g = new THREE.BufferGeometry(), set = (k, a, w) => g.setAttribute(k, new THREE.Float32BufferAttribute(a, w)), rep = (v) => Array.from({ length: n * v.length }, (_, i) => v[i % v.length]);
    set('position', pos, 3); set('aPath', path, 2); set('aDir', rep([0, 1]), 2); set('aFall', rep([0, -1]), 2); set('aBed', rep([1e6, p.depth, 0, 0]), 4); g.setIndex(idx); g.computeBoundingSphere();
    return { g, cx, cz };
  }
  const near = (v, c) => (T.wrap ? v - Math.round((v - c) / T.size) * T.size : v);
  // spis kawałków w zasięgu; budowane po kolei, najbliższe najpierw
  function plan(x, z) {
    queue = []; const want = new Set();
    const add = (key, px, pz, r, make) => {
      const d = Math.hypot(near(px, x) - x, near(pz, z) - z) - r; if (d > RANGE) return; want.add(key); let p = pieces.get(key); const dense = d < NEAR ? 1 : 0;
      if (!p) pieces.set(key, p = { meshes: [], dense: -1, px, pz, falls: 0 }); if (p.dense !== dense) queue.push({ d, p, dense, make });
    };
    for (const b of beds.around(x, z, RANGE)) for (let j = 0, k = 0; j < b.n - 1; j += PIECE, k++) {
      const e = Math.min(b.n - 1, j + PIECE), m = (j + e) >> 1, L = Math.hypot(b.x[j] - b.x[m], b.z[j] - b.z[m]) + 10, px = b.x[m], pz = b.z[m];
      add(`${b.id}/${k}`, px, pz, L, (p, dense) => { p.falls = b.falls.filter((f) => f.i >= j && f.i < e && f.drop > 1).length; return ribbons(b, j, e, !!dense, px, pz).map(mesh); });
    }
    beds.ponds.forEach((q, i) => { const c = q.cells[0], px = (c % T.res + 0.5) * T.cell, pz = (((c / T.res) | 0) + 0.5) * T.cell; add(`p${i}`, px, pz, Math.sqrt(q.cells.length) * T.cell * 2, (p) => (p.meshes.length ? p.meshes : [mesh(pondMesh(q).g)])); });
    for (const [k, p] of pieces) if (!want.has(k)) { for (const m of p.meshes) { group.remove(m); m.geometry.dispose(); } pieces.delete(k); }
    queue.sort((a, b) => b.d - a.d);
  }
  return {
    group, get visible() { return group.visible; }, set visible(v) { group.visible = !!v; },
    get counts() { let n = 0, f = 0; for (const p of pieces.values()) { n += p.meshes.length; f += p.falls; } return { streams: beds ? beds.built : 0, pieces: n, falls: f, waiting: queue.length }; },
    set(T2, b) { wipe(); T = T2; beds = b; },
    update(camera) {
      if (!beds || !group.visible) return; const ox = land.uLandOff.value.x, oz = land.uLandOff.value.y, x = camera.position.x + ox, z = camera.position.z + oz;
      if (!at || Math.hypot(at[0] - x, at[1] - z) > 40) { const first = !at; at = [x, z]; plan(x, z); if (first) work(200); }
      work(5);
      for (const p of pieces.values()) for (const m of p.meshes) m.position.set(near(p.px, x) - ox, 0, near(p.pz, z) - oz);
      function work(ms) { const t0 = performance.now(); while (queue.length && performance.now() - t0 < ms) { const { p, dense, make } = queue.pop(), was = p.meshes, now = make(p, dense); for (const m of was) if (!now.includes(m)) { group.remove(m); m.geometry.dispose(); } for (const m of now) if (m.parent !== group) group.add(m); p.meshes = now; p.dense = dense; } }
    },
    dispose() { wipe(); scene.remove(group); mat.dispose(); },
  };
}
