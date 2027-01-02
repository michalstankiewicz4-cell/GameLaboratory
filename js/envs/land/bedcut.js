// Koryto potoku w terenie wokół kamery: okno 256 × 256 m co 0,5 m, liczone z tych samych koryt co fizyka (streambed.js). Teren
// (LandKit) i trawa (ForestKit) czytają je przez cutAt(q); dalej od kamery koryta są mniejsze niż oczko siatki i się ich nie wcina.
//   cutUniforms()       uniformy okna (wyłączone): tCut — r: o ile obniżyć grunt [m], g: odległość od brzegu wody [m], ujemna — pod wodą
//   GLSL_CUT            vec2 cutAt(vec2 q) — q: miejsce na mapie terenu [m]
//   createCutWindow() → { uniforms, beds, half, set(T, beds | null), place(x, z, half) — środek okna na mapie; true, gdy się zmieniło, off(), dispose() }
import * as THREE from '../../../vendor/three/three.module.js';

const SIZE = 256, N = 512, TEX = SIZE / N, DRY = 8, FADE = [24, 6];   // FADE — na ile metrów przed brzegiem okna koryto zaczyna się wypłycać i gdzie znika
let blank = null;
const BLANK = () => blank || (blank = Object.assign(new THREE.DataTexture(new Uint16Array([0, THREE.DataUtils.toHalfFloat(DRY)]), 1, 1, THREE.RGFormat, THREE.HalfFloatType), { needsUpdate: true }));
export const cutUniforms = () => ({ tCut: { value: BLANK() }, uCut: { value: new THREE.Vector4(0, 0, 1, 0) } });   // uCut: środek na mapie, pół boku siatki [m], włączone
export const GLSL_CUT = /* glsl */`
uniform sampler2D tCut; uniform vec4 uCut;
float cutNear(vec2 q) { vec2 d = abs(q - uCut.xy); return uCut.w > 0.5 ? 1.0 - smoothstep(uCut.z - ${FADE[0].toFixed(1)}, uCut.z - ${FADE[1].toFixed(1)}, max(d.x, d.y)) : 0.0; }
vec2 cutAt(vec2 q) { float k = cutNear(q); if (k <= 0.0) return vec2(0.0, ${DRY.toFixed(1)}); vec2 t = textureLod(tCut, (q - uCut.xy) / ${SIZE.toFixed(1)} + 0.5, 0.0).rg; return vec2(t.r * k, mix(${DRY.toFixed(1)}, t.g, k)); }
`;

export function createCutWindow() {
  const uniforms = cutUniforms(); let T = null, beds = null, tex = null, at = null;
  const data = () => tex.image.data, half = THREE.DataUtils.toHalfFloat, dist = new Float32Array(N * N), who = new Int16Array(N * N), num = new Int32Array(N * N);
  function off() { uniforms.uCut.value.w = 0; at = null; }
  return {
    uniforms, size: SIZE,
    get beds() { return beds; },
    set(T2, b) { T = T2; beds = b; off(); if (!b && tex) { tex.dispose(); tex = null; uniforms.tCut.value = BLANK(); } },
    off,
    place(cx, cz, halfGrid) {
      if (at && at[0] === cx && at[1] === cz) return false;
      if (!tex) { tex = new THREE.DataTexture(new Uint16Array(N * N * 2), N, N, THREE.RGFormat, THREE.HalfFloatType); tex.magFilter = tex.minFilter = THREE.LinearFilter; tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping; tex.generateMipmaps = false; uniforms.tCut.value = tex; }
      at = [cx, cz]; const L = T.size, wrap = T.wrap, x0 = cx - SIZE / 2, z0 = cz - SIZE / 2, D = data(), dry = half(DRY), { height: H, carve, across } = beds;
      for (let k = 0; k < N * N; k++) { D[2 * k] = 0; D[2 * k + 1] = dry; } dist.fill(1e9);
      const list = beds.around(cx, cz, SIZE / 2 + 16), near = (v, c) => (wrap ? v - Math.round((v - c) / L) * L : v), PX = new Array(list.length);
      // każdemu oczku — najbliższy punkt koryta (jak find w streambed.js)
      list.forEach((b, q) => {
        PX[q] = b; for (let j = 0; j < b.n; j++) {
          const px = near(b.x[j], cx) - x0, pz = near(b.z[j], cz) - z0; if (px < -14 || pz < -14 || px > SIZE + 14 || pz > SIZE + 14 || b.pond[j] >= 0) continue;
          const R = b.bank[j] + 0.5 + b.wide[j], i0 = Math.max(0, Math.ceil((px - R) / TEX - 0.5)), i1 = Math.min(N - 1, Math.floor((px + R) / TEX - 0.5)), j0 = Math.max(0, Math.ceil((pz - R) / TEX - 0.5)), j1 = Math.min(N - 1, Math.floor((pz + R) / TEX - 0.5)), R2 = R * R;
          for (let v = j0; v <= j1; v++) { const dz = (v + 0.5) * TEX - pz; for (let u = i0; u <= i1; u++) { const dx = (u + 0.5) * TEX - px, d = dx * dx + dz * dz, k = v * N + u; if (d < R2 && d < dist[k]) { dist[k] = d; who[k] = q; num[k] = j; } } }
        }
      });
      for (let k = 0; k < N * N; k++) {
        if (dist[k] > 1e8) continue;
        const b = PX[who[k]], j = num[k], x = x0 + (k % N + 0.5) * TEX, z = z0 + (((k / N) | 0) + 0.5) * TEX, d = across(b, j, x - near(b.x[j], cx), z - near(b.z[j], cz));
        D[2 * k] = half(carve(b, j, d, H(x, z))); D[2 * k + 1] = half(Math.min(DRY, d - b.hw[j]));
      }
      // rozlewiska: grunt pod lustrem
      const c = T.cell, M = T.res; for (const p of beds.ponds) {
        beds.settle(p); const seen = new Set();
        for (const i of p.cells) for (let a = -1; a <= 1; a++) for (let e = -1; e <= 1; e++) {
          const gx = i % M + a, gz = ((i / M) | 0) + e, key = gz * 65536 + gx; if (seen.has(key)) continue; seen.add(key);
          const bx = near((gx + 0.5) * c, cx) - c / 2 - x0, bz = near((gz + 0.5) * c, cz) - c / 2 - z0; if (bx > SIZE || bz > SIZE || bx + c < 0 || bz + c < 0) continue;
          for (let v = Math.max(0, Math.ceil(bz / TEX - 0.5)); v <= Math.min(N - 1, (bz + c) / TEX - 0.5); v++) for (let u = Math.max(0, Math.ceil(bx / TEX - 0.5)); u <= Math.min(N - 1, (bx + c) / TEX - 0.5); u++) {
            const x = x0 + (u + 0.5) * TEX, z = z0 + (v + 0.5) * TEX, h = H(x, z), e = (h - p.y) * 6, k = 2 * (v * N + u) + 1; if (e < DRY && beds.pondAt(x, z) === p) D[k] = half(Math.min(e, THREE.DataUtils.fromHalfFloat(D[k])));   // brzeg: 15 cm w górę to ok. metr od wody
          }
        }
      }
      tex.needsUpdate = true; uniforms.uCut.value.set(cx, cz, halfGrid, 1); return true;
    },
    dispose() { if (tex) tex.dispose(); tex = null; },
  };
}
