// Wypiekanie modeli na planetę — część w przeglądarce (tools/globe/bake-page.js), uruchamia ją ./bake.mjs.
//   triangles(root, { skip, only, puff }) → { P: trójkąty tak, jak stoją na ekranie (kopie, kości), parts: [[nazwa, ile trójkątów]] }
//   paint(renderer, root, punkty, normalne, { skip, tol }) → { C: barwy RGBA (sRGB), miss, picture }
// Barwa: obraz modelu w równym, białym świetle z 26 stron, bez odbić; punkt bierze ją z najlepszej strony, z której go widać.
// Dzięki temu działa każdy materiał, także liczony w shaderze. skip(o) — czego nie ma w modelu, only(o) — z czego brać siatkę
// (barwy zawsze z całości: pióra, sierść), puff(o) — o ile metrów pogrubić skórę. Pierwowzór: Tornado.io (tools/globe/bake.js).
import * as THREE from '../../vendor/three/three.module.js';

const PX = 1400;
const shown = (o) => { for (let p = o; p; p = p.parent) if (!p.visible) return false; return true; };
const meshes = (root, skip) => { const L = []; root.updateMatrixWorld(true); root.traverse((o) => { if (o.isMesh && shown(o) && o.geometry && !(skip && skip(o))) L.push(o); }); return L; };
const range = (o) => { const g = o.geometry, c = g.index ? g.index.count : g.attributes.position.count, a = Math.max(0, g.drawRange.start); return [a, Math.min(c, a + g.drawRange.count)]; };

// pogrubienie skóry wzdłuż normalnych, bez rozrywania szwów
function thicken(base, o, [a, b], amount) {
  const ix = o.geometry.index, key = (i) => [0, 1, 2].map((c) => Math.round(base[i * 3 + c] * 1e5)).join(), N = new Map(), A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), n = base.length / 3, keys = Array.from({ length: n }, (_, i) => key(i));
  for (let i = a; i < b; i += 3) {
    const t = [0, 1, 2].map((c) => (ix ? ix.getX(i + c) : i + c)); A.fromArray(base, t[0] * 3); B.fromArray(base, t[1] * 3).sub(A); C.fromArray(base, t[2] * 3).sub(A); B.cross(C);
    for (const e of t) { if (!N.has(keys[e])) N.set(keys[e], new THREE.Vector3()); N.get(keys[e]).add(B); }
  }
  for (const v of N.values()) v.normalize();
  for (let i = 0; i < n; i++) { const v = N.get(keys[i]); if (!v) continue; const h = typeof amount === 'function' ? amount(A.fromArray(base, i * 3), i) : amount; base[i * 3] += v.x * h; base[i * 3 + 1] += v.y * h; base[i * 3 + 2] += v.z * h; }
}

export function triangles(root, { skip, only, puff } = {}) {
  const L = meshes(root, (o) => (skip && skip(o)) || (only && !only(o))), copies = (o) => (o.isInstancedMesh ? o.count : 1), count = (o) => { const [a, b] = range(o); return (b - a) * copies(o); };
  const P = new Float32Array(L.reduce((s, o) => s + count(o), 0) * 3), parts = L.map((o) => [o.name || o.parent?.name || o.type, count(o) / 3, copies(o)]), v = new THREE.Vector3(), M = new THREE.Matrix4(), I = new THREE.Matrix4(); let k = 0;
  for (const o of L) {
    const p = o.geometry.attributes.position, ix = o.geometry.index, r = range(o), base = new Float32Array(p.count * 3); if (o.isSkinnedMesh) o.skeleton.update();
    for (let i = 0; i < p.count; i++) { if (o.getVertexPosition) o.getVertexPosition(i, v); else v.fromBufferAttribute(p, i); base.set([v.x, v.y, v.z], i * 3); }
    const h = puff ? puff(o) : 0; if (h) thicken(base, o, r, h);
    for (let c = 0; c < copies(o); c++) {
      M.copy(o.matrixWorld); if (o.isInstancedMesh) { o.getMatrixAt(c, I); M.multiply(I); } const flip = M.determinant() < 0;
      for (let i = r[0]; i < r[1]; i += 3) for (let q = 0; q < 3; q++) { const j = i + (flip ? 2 - q : q), e = ix ? ix.getX(j) : j; v.fromArray(base, e * 3).applyMatrix4(M); P[k++] = v.x; P[k++] = v.y; P[k++] = v.z; }
    }
  }
  return { P: P.subarray(0, k), parts };
}

const DEPTH = new THREE.ShaderMaterial({ side: THREE.DoubleSide, vertexShader: '#include <common>\n#include <skinning_pars_vertex>\n#include <morphtarget_pars_vertex>\nvarying float vZ; void main() {\n#include <skinbase_vertex>\n#include <begin_vertex>\n#include <morphtarget_vertex>\n#include <skinning_vertex>\n#include <project_vertex>\nvZ = -mvPosition.z; }', fragmentShader: 'varying float vZ; void main() { gl_FragColor = vec4(vZ, 0.0, 0.0, 1.0); }' });
const linear = (x) => { x /= 255; return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }, encode = (l) => Math.round(255 * (l <= 0.0031308 ? l * 12.92 : 1.055 * l ** (1 / 2.4) - 0.055));
const TAPS = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]];

export function paint(renderer, root, P, N, { skip, tol = 0.008 } = {}) {
  const n = P.length / 3, box = new THREE.Box3(), v = new THREE.Vector3(), D = new THREE.Vector3(); for (let i = 0; i < n; i++) box.expandByPoint(v.fromArray(P, i * 3));
  const C = box.getCenter(new THREE.Vector3()), R = box.getSize(new THREE.Vector3()).length() / 2 * 1.02, L = new Set(meshes(root, skip)), old = root.parent, scene = new THREE.Scene(), room = new THREE.Scene(), hidden = [];
  root.traverse((o) => { if ((o.isMesh || o.isPoints || o.isLine || o.isSprite || o.isLight) && !L.has(o)) { hidden.push([o, o.visible, o.material]); if (o.isMesh && o.children.length) o.material = new THREE.MeshBasicMaterial({ visible: false }); else o.visible = false; } });
  scene.add(root); room.add(new THREE.Mesh(new THREE.SphereGeometry(5, 16, 12), new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.BackSide }))); scene.environment = new THREE.PMREMGenerator(renderer).fromScene(room).texture;
  for (const o of L) for (const m of [o.material].flat()) if (m.isMeshStandardMaterial) { m.roughness = 1; m.metalness = 0; if (m.clearcoat) m.clearcoat = 1e-4; if (m.transmission) m.transmission = 0; m.needsUpdate = true; }   // sama barwa
  const cam = new THREE.OrthographicCamera(-R, R, R, -R, 0, R * 4), target = new THREE.WebGLRenderTarget(PX, PX), depth = new THREE.WebGLRenderTarget(PX, PX, { type: THREE.FloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }); target.texture.colorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NoToneMapping; renderer.shadowMap.enabled = false; renderer.setClearColor(0xff00ff, 0);
  const acc = new Float32Array(n * 4), a = new Uint8Array(PX * PX * 4), z = new Float32Array(PX * PX * 4); let shot = null;
  for (let s = 0; s < 27; s++) {
    if (s === 13) continue; D.set(s % 3 - 1, Math.floor(s / 3) % 3 - 1, Math.floor(s / 9) - 1).normalize();
    cam.position.copy(C).addScaledVector(D, R * 2); cam.up.set(0, Math.abs(D.y) > 0.9 ? 0 : 1, Math.abs(D.y) > 0.9 ? 1 : 0); cam.lookAt(C); cam.updateMatrixWorld();
    scene.overrideMaterial = null; renderer.setRenderTarget(target); renderer.render(scene, cam); renderer.readRenderTargetPixels(target, 0, 0, PX, PX, a); if (s === 23) shot = a.slice();
    scene.overrideMaterial = DEPTH; renderer.setRenderTarget(depth); renderer.render(scene, cam); renderer.readRenderTargetPixels(depth, 0, 0, PX, PX, z);
    for (let i = 0; i < n; i++) {
      const w = Math.abs(N[i * 3] * D.x + N[i * 3 + 1] * D.y + N[i * 3 + 2] * D.z); if (w < 0.15) continue;
      v.fromArray(P, i * 3).project(cam); const x = Math.round((v.x * 0.5 + 0.5) * PX - 0.5), y = Math.round((v.y * 0.5 + 0.5) * PX - 0.5), at = (v.z * 0.5 + 0.5) * R * 4; if (x < 1 || y < 1 || x >= PX - 1 || y >= PX - 1) continue;
      for (const [ox, oy] of TAPS) {
        const k = ((y + oy) * PX + x + ox) * 4; if (z[k + 3] < 0.5 || a[k + 3] < 200) continue; const e = Math.abs(z[k] - at) / R; if (e > Math.max(0.06, tol * 2.5)) continue;
        const q = (0.3 + w) * Math.exp(-((e / tol) ** 2) / 2) * (ox || oy ? 0.8 : 1) + 1e-4 * (1 - e * 10); if (q <= acc[i * 4 + 3]) continue;
        acc[i * 4] = linear(a[k]); acc[i * 4 + 1] = linear(a[k + 1]); acc[i * 4 + 2] = linear(a[k + 2]); acc[i * 4 + 3] = q;
      }
    }
  }
  const out = new Uint8Array(n * 4); let miss = 0;
  for (let i = 0; i < n; i++) { if (acc[i * 4 + 3] <= 0) { miss++; continue; } for (let c = 0; c < 3; c++) out[i * 4 + c] = encode(Math.min(1, acc[i * 4 + c])); out[i * 4 + 3] = acc[i * 4 + 3] > 0.1 ? 255 : 128; }   // 128 — zasłonięty, barwa z przybliżenia
  const c = document.createElement('canvas'), x = c.getContext('2d'), im = x.createImageData(PX, PX); c.width = c.height = PX; for (let y = 0; y < PX; y++) im.data.set(shot.subarray((PX - 1 - y) * PX * 4, (PX - y) * PX * 4), y * PX * 4); x.putImageData(im, 0, 0);
  renderer.setRenderTarget(null); for (const [o, on, m] of hidden) { o.visible = on; o.material = m; } if (old) old.add(root); else root.removeFromParent();
  return { C: out, miss, picture: c.toDataURL('image/png').split(',')[1] };
}
