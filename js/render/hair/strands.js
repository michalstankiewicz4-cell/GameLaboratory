// Włosy z osobnych pasm na ciele z kośćmi: każde pasmo to łamana zapisana w pozie spoczynkowej, przypięta nasadą do dwóch kości,
// rysowana jako wstążka zwrócona do kamery. Pasmo cieńsze niż piksel nie znika ani nie migocze: dostaje szerokość piksela
// i tyle krycia, ile naprawdę zajmuje. Działa na WebGL i WebGPU.
//   makeStrands({ set, arr, unit, scale, bones }) → { mesh(opcje) → Mesh, dispose() }
//     set — { n, points, step, radius, root, normal, bones, weight, steps } z pliku (docs/labs/human.md), arr(wpis, typ) → tablica
//     bones — wspólna tekstura macierzy kości (boneTexture)
//   mesh({ color, solid, soft, width, count, far, sway }) — solid: pasma kryjące (gęste włosy; z daleka mniej pasm, ale grubszych),
//     inaczej półprzezroczyste; soft — końce zanikają; width — mnożnik grubości; count — ułamek pasm; far — dalej niż tyle metrów pasma nie są rysowane; sway — bujanie (uniform vec3)
//   boneTexture(skeleton, root) → { texture, update() } — macierze kości względem postaci (root), raz na klatkę po pozie
import * as THREE from '../../../vendor/three/three.module.js';
import { perLight } from '../per-light.js';

const WIDE = 1024;   // szerokość tekstury z punktami pasm

export function boneTexture(skeleton, root) {
  const n = skeleton.bones.length, data = new Float32Array(n * 16), texture = new THREE.DataTexture(data, 4, n, THREE.RGBAFormat, THREE.FloatType), inv = new THREE.Matrix4(), m = new THREE.Matrix4();
  texture.needsUpdate = true;
  return { texture, update() {
    root.updateWorldMatrix(true, true); inv.copy(root.matrixWorld).invert();
    skeleton.bones.forEach((b, i) => m.multiplyMatrices(inv, b.matrixWorld).multiply(skeleton.boneInverses[i]).toArray(data, i * 16));
    texture.needsUpdate = true;
  }, dispose() { texture.dispose(); } };
}

const VERT_PARS = /* glsl */`
attribute vec3 aRoot, aNorm; attribute vec4 aBone;
uniform sampler2D tStrand, tBone; uniform float uWide, uViewH, uSolid; uniform vec3 uSway;
varying float vHairT, vHairA, vHairRnd; varying vec3 vHairDir;
mat4 hairBone(float i) { int y = int(i + 0.5); return mat4(texelFetch(tBone, ivec2(0, y), 0), texelFetch(tBone, ivec2(1, y), 0), texelFetch(tBone, ivec2(2, y), 0), texelFetch(tBone, ivec2(3, y), 0)); }
float hairBend(vec3 o) { float q = dot(o, o) * 500.0; return q / (1.0 + 0.6 * q); }
vec3 hairAt(int strand, int k) { int i = strand * POINTS + k; return texelFetch(tStrand, ivec2(i % ${WIDE}, i / ${WIDE}), 0).xyz; }
`;
const VERT = /* glsl */`
  int hairId = gl_InstanceID, hairK = int(position.y + 0.5);
  mat4 hairM = hairBone(aBone.x) * aBone.z + hairBone(aBone.y) * (1.0 - aBone.z);
  vec3 o0 = hairAt(hairId, max(hairK - 1, 0)), o1 = hairAt(hairId, min(hairK + 1, POINTS - 1)), oo = hairAt(hairId, hairK);
  vHairT = position.y / float(POINTS - 1); vHairRnd = aBone.w;
  // bujanie rośnie z kwadratem odległości od nasady: długie włosy na górze, krótkie boki prawie wcale
  vec3 P = (hairM * vec4(aRoot + oo, 1.0)).xyz + uSway * hairBend(oo);
  vec3 T = normalize(mat3(hairM) * (o1 - o0) + uSway * (hairBend(o1) - hairBend(o0)) + 1.0e-7);
  vec3 camObj = (inverse(modelMatrix) * vec4(cameraPosition, 1.0)).xyz, toCam = camObj - P; float dist = length(toCam); toCam /= max(dist, 1.0e-5);
  float px = dist * mix(1.3, 1.0, uSolid) / (projectionMatrix[1][1] * uViewH), wid = uWide * (1.0 - 0.6 * vHairT * vHairT) * (0.8 + 0.4 * aBone.w), w = max(wid, px);
  vHairA = mix(min(1.0, wid / w), 1.0, uSolid); vHairDir = normalize(mat3(modelViewMatrix) * T);
  vec3 objectNormal = normalize(mix(normalize(mat3(hairM) * aNorm), toCam, 0.2));
`;
// połysk dwóch warstw włosa (Kajiya–Kay z przesunięciem łusek): biały od powierzchni, zabarwiony z wnętrza; światło sięga trochę za linię cienia
const LIGHT = /* glsl */`
	vec3 T = normalize( vHairDir ); float tl = dot( T, lightDir ), tv = dot( T, V ), nl = dot( N, lightDir );
	float c = sqrt( max( 1.0 - tl * tl, 0.0 ) ) * sqrt( max( 1.0 - tv * tv, 0.0 ) ) - tl * tv, s = ( tl + tv ) * 0.5;
	float one = pow( max( c * 0.995 - 0.100 * s, 0.0 ), 70.0 ), two = pow( max( c * 0.987 + 0.159 * s, 0.0 ), 20.0 ), side = clamp( ( nl + 0.35 ) / 1.35, 0.0, 1.0 );
	directDiffuse += lightColor * side * mix( 0.35, 1.0, vHairT ) * ( vec3( 0.0045 ) * one + diffuse * 0.22 * two ) + lightColor * diffuse * max( side - max( nl, 0.0 ), 0.0 ) * 0.2;`;

export function makeStrands({ set, arr, unit, scale = 1, bones }) {
  const { n, points: K, step } = set, D = arr(set.steps, Int8Array), rows = Math.ceil(n * K / WIDE), tx = new Float32Array(WIDE * rows * 4);
  for (let i = 0; i < n; i++) {
    let x = 0, y = 0, z = 0;
    for (let k = 1; k < K; k++) { const d = (i * (K - 1) + k - 1) * 3, t = (i * K + k) * 4; tx[t] = x += D[d] * step * scale; tx[t + 1] = y += D[d + 1] * step * scale; tx[t + 2] = z += D[d + 2] * step * scale; }
  }
  const half = new Uint16Array(tx.length); for (let i = 0; i < tx.length; i++) half[i] = THREE.DataUtils.toHalfFloat(tx[i]);
  const strand = new THREE.DataTexture(half, WIDE, rows, THREE.RGBAFormat, THREE.HalfFloatType); strand.needsUpdate = true;
  const R = arr(set.root, Int16Array), N = arr(set.normal, Int8Array), B = arr(set.bones, Uint8Array), W = arr(set.weight, Uint8Array);
  const root = new Float32Array(n * 3), nor = new Float32Array(n * 3), bone = new Float32Array(n * 4);
  for (let i = 0; i < n * 3; i++) { root[i] = R[i] * unit * scale; nor[i] = N[i] / 127; }
  for (let i = 0; i < n; i++) { bone[i * 4] = B[i * 2]; bone[i * 4 + 1] = B[i * 2 + 1]; bone[i * 4 + 2] = W[i] / 255; bone[i * 4 + 3] = (i * 0.6180339887) % 1; }   // czwarta: odcień i grubość pasma
  const attrs = { aRoot: new THREE.InstancedBufferAttribute(root, 3), aNorm: new THREE.InstancedBufferAttribute(nor, 3), aBone: new THREE.InstancedBufferAttribute(bone, 4) };
  const pos = new Float32Array(K * 2 * 3), idx = []; for (let k = 0; k < K; k++) { pos[k * 6] = -1; pos[k * 6 + 3] = 1; pos[k * 6 + 1] = pos[k * 6 + 4] = k; if (k) { const a = k * 2 - 2; idx.push(a, a + 1, a + 3, a, a + 3, a + 2); } }
  const position = new THREE.BufferAttribute(pos, 3), index = new THREE.BufferAttribute(new Uint16Array(idx), 1), normal = new THREE.BufferAttribute(new Float32Array(K * 6).fill(0.577), 3), made = [], size = new THREE.Vector2();
  return {
    mesh({ color = [0.04, 0.022, 0.013], solid = false, soft = false, width = 1, count = 1, far = Infinity, sway = null } = {}) {
      const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', position); g.setAttribute('normal', normal);   // normalną liczy shader; WebGPU chce, żeby atrybut był
      g.setIndex(index); for (const k in attrs) g.setAttribute(k, attrs[k]);
      const most = Math.max(1, Math.round(n * count)); g.instanceCount = most;
      const U = { tStrand: { value: strand }, tBone: { value: bones }, uWide: { value: set.radius * scale * width }, uViewH: { value: 900 }, uSolid: { value: solid ? 1 : 0 }, uSway: sway || { value: new THREE.Vector3() } };
      const m = new THREE.MeshPhysicalMaterial({ color: new THREE.Color(...color), roughness: 1, metalness: 0, specularIntensity: 0, transparent: !solid, depthWrite: solid, defines: { POINTS: K } });
      m.name = 'hair-strands';
      m.onBeforeCompile = (s) => {
        Object.assign(s.uniforms, U);
        s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + VERT_PARS).replace('#include <beginnormal_vertex>', VERT).replace('#include <begin_vertex>', 'vec3 transformed = P + normalize(cross(T, toCam) + 1.0e-7) * position.x * w;');
        s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vHairT, vHairA, vHairRnd; varying vec3 vHairDir;')
          .replace('#include <color_fragment>', `#include <color_fragment>\n  diffuseColor.rgb *= (0.78 + 0.44 * vHairRnd) * mix(${solid || soft ? '0.45' : '0.75'}, 1.0, smoothstep(0.0, 0.7, vHairT)); diffuseColor.a *= vHairA${soft ? ' * (1.0 - smoothstep(0.7, 1.0, vHairT))' : ''};`);
      };
      m.customProgramCacheKey = () => `gameLabStrands${K}${solid ? 's' : ''}${soft ? 'e' : ''}`;
      perLight(m, { name: 'Hair', body: LIGHT });
      const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = solid ? 0 : 1;
      const wp = new THREE.Vector3(), cp = new THREE.Vector3();
      mesh.onBeforeRender = (renderer, scene, camera) => {
        const t = renderer.getRenderTarget && renderer.getRenderTarget(); U.uViewH.value = t ? t.height : renderer.getDrawingBufferSize(size).y;
        const d = mesh.getWorldPosition(wp).distanceTo(camera.getWorldPosition(cp)); if (!solid) { g.instanceCount = d > far ? 1 : most; return; }
        // z daleka piksel i tak jest grubszy od włosa: wystarczy tyle pasm, żeby zakryć głowę
        const px = Math.max(1e-5, d * 1.3 / (camera.projectionMatrix.elements[5] * U.uViewH.value));
        g.instanceCount = Math.max(1, Math.round(most * Math.min(1, Math.max(0.12, U.uWide.value * 1.4 / px))));
      };
      made.push(g, m); return mesh;
    },
    dispose() { for (const x of made) x.dispose(); strand.dispose(); },
  };
}
