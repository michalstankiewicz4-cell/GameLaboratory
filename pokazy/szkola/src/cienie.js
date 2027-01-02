// Cienie lamp: 16 najbliższych lamp ma własną mapę głębi w jednym atlasie. W każdej klatce odświeża się jedna, więc drzwi też rzucają cień.
import { THREE } from './rdzen.js';
import { U, sun } from './swiatlo.js';
import { ROOMS, LX } from './plan.js';
const N = 16, BOK = 768, cam = new THREE.PerspectiveCamera(THREE.MathUtils.radToDeg(1.32 * 2), 1, .25, 12), mat = new THREE.MeshBasicMaterial({ colorWrite: false, side: THREE.DoubleSide }), BIAS = new THREE.Matrix4().set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1);
cam.layers.set(1); const sloty = Array.from({ length: N }, () => ({ l: null, gotowy: false })); let rt = null, kol = 0; const rooms = () => U.uRooms.value;
/** miejsce lampy w siatce pokoju, tak jak liczy to shader */
function wpis(l) { const r = l[3], kor = r.kind === 'kor', g = kor ? [4, 99] : [3, 2.6], c = kor ? [r.x0 + 2, 8.25] : [(r.x0 + r.x1) / 2, (r.z0 + r.z1) / 2]; return [Math.round((l[0] - c[0]) / g[0]), kor ? 0 : Math.round((l[2] - c[1]) / g[1])]; }
const ustaw = (l, v) => { const [i, k] = wpis(l); if (i < -8 || i > 11 || k < -1 || k > 1) return; const t = rooms().image; t.data[((l[3].q + 1) * t.width + 16 + (k + 1) * 20 + i + 8) * 4] = v; rooms().needsUpdate = true; };
export function init(scene, lampy) { rt = new THREE.WebGLRenderTarget(BOK * 4, BOK * 4, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }); rt.depthTexture = new THREE.DepthTexture(BOK * 4, BOK * 4, THREE.UnsignedIntType); U.uLS.value = rt.depthTexture; L = lampy.filter((l) => l[3] && l[3].x1 > 0); zbierz(scene); }
const wlasne = [];
/** warstwa 1 rzuca cień od lamp; osoby mają kształt liczony w shaderze, więc rysują się osobno, swoim materiałem głębi */
export function zbierz(scene) { wlasne.length = 0; scene.traverse((o) => { if (!o.isMesh || !o.castShadow) return; if (o.customDepthMaterial) { wlasne.push(o); o.layers.enable(3); } else if (!o.material.transparent) o.layers.enable(1); }); }
let L = [], T0 = -1;
function rysuj(R, scene, i) { const s = sloty[i], [x, y, z] = s.l; cam.position.set(x, y, z); cam.up.set(0, 0, -1); cam.lookAt(x, y - 1, z); cam.updateMatrixWorld(); U.uLM.value[i].copy(BIAS).multiply(cam.projectionMatrix).multiply(cam.matrixWorldInverse); const o = scene.overrideMaterial, ac = R.autoClear; scene.overrideMaterial = mat; R.autoClear = false; const a = i % 4 * BOK, b = (i >> 2) * BOK; rt.viewport.set(a, b, BOK, BOK); rt.scissor.set(a, b, BOK, BOK); rt.scissorTest = true; R.setRenderTarget(rt); R.clear(true, true, false); R.render(scene, cam); scene.overrideMaterial = null; if (wlasne.length) { const M = wlasne.map((m) => m.material); for (const m of wlasne) m.material = m.customDepthMaterial; cam.layers.set(3); R.render(scene, cam); cam.layers.set(1); wlasne.forEach((m, j) => { m.material = M[j]; }); } scene.overrideMaterial = o; R.autoClear = ac; if (!s.gotowy) { s.gotowy = true; ustaw(s.l, i + 1); } }
/** wybiera lampy i odświeża cienie; on(pokój) — czy świecą; nowy — czy potrzebny jest cały atlas */
/** ruch(x, z) — czy w pobliżu lampy ktoś albo coś się porusza; słońce odświeża się co drugą klatkę, lampy w pozostałych */
export function krok(R, scene, e, fr, on, nowy, ruch = () => true) {
  if (fr - T0 > 12 || T0 < 0) { T0 = fr; const B = L.filter((l) => Math.abs(l[1] - e.y - 1.2) < 3 && on(l[3], l)).map((l) => [Math.hypot(l[0] - e.x, l[2] - e.z), l]).sort((a, b) => a[0] - b[0]).slice(0, N).map((x) => x[1]); for (const s of sloty) if (s.l && !B.includes(s.l)) { if (s.gotowy) ustaw(s.l, 0); s.l = null; s.gotowy = false; } for (const l of B) if (!sloty.some((s) => s.l === l)) { const s = sloty.find((q) => !q.l); if (s) s.l = l; } const K = U.uKey.value; for (let i = 0; i < 2; i++) { const l = B[i], j = l ? sloty.findIndex((s) => s.l === l) : -1; if (l) { K[i].set(l[0], l[1], l[2], sloty[j].gotowy ? 1 : 0); U.uKT.value.setComponent(i, j); } else K[i].set(0, -99, 0, 0); } }
  const braki = sloty.map((s, i) => s.l && !s.gotowy ? i : -1).filter((i) => i >= 0); let ile = nowy ? 2 : 1; for (const i of braki) { if (ile-- <= 0) break; rysuj(R, scene, i); }
  if (!braki.length && fr % 2) for (let k = 0; k < N; k++) { kol = (kol + 1) % N; if (sloty[kol].l && Math.hypot(sloty[kol].l[0] - e.x, sloty[kol].l[2] - e.z) < 9 && ruch(sloty[kol].l[0], sloty[kol].l[2], sloty[kol].l[1])) { rysuj(R, scene, kol); break; } }
  for (let i = 0; i < 2; i++) { const k = U.uKey.value[i]; if (k.y > -50 && sloty[U.uKT.value.getComponent(i)].gotowy) k.w = 1; }
  sun.shadow.needsUpdate = fr % 2 === 0 || fr < 8;
}
export const wszystkie = () => sloty.every((s) => !s.l || s.gotowy);
