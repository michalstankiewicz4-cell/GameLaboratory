// Wiki — miniatury: zrzuty z silnika na scenie bazowej laboratoriów (js/labs/shared/stage.js) w potoku kamery gry
// (LookPipeline). shot(przepis) → data URL WebP 320 × 200. Przepisy (pole shot wpisu, tools/wiki/collect.js):
//   prefab   — model sceny na swojej powierzchni (morze, ląd, kosmos), kamera dobrana do bryły
//   material — kula z materiałem MatKit; skin — kula w powierzchni SkinKit (sierść z włosami)
//   look     — ten sam widok (morze, okręt, słońce) przez gotowy wygląd albo jeden filtr kamery mocno
//   weather, light — niebo i morze w danej pogodzie albo porze dnia; water — morze w danym wyglądzie
//   biome    — teren świata z danym biomem i jego roślinnością
// Strony laboratoriów (page) i obrazy scen (image) robi tools/wiki/build.mjs bez tego modułu.
import * as THREE from '../../vendor/three/three.module.js';
import { createStage } from '../../js/labs/shared/stage.js';
import { LookPipeline, LOOK_DEFAULTS, LOOK_PRESETS } from '../../js/render/sea/look.js';
import { prefab } from '../../js/scene/prefabs.js';
import { makeMaterial, PRESETS as MAT } from '../../js/render/materials/matkit.js';
import { makeSurface, PRESETS as SKIN } from '../../js/render/skin/skinkit.js';
import { LOOKS } from '../../js/envs/water/waterkit.js';
import { generateWorld } from '../../js/envs/land/regionkit.js';
import { sampleHeight } from '../../js/envs/land/landkit.js';
import { loadSpace } from '../../js/scene/space.js';

await loadSpace();   // kity ze Space (statki, łaziki, ciała niebieskie, ludzie i stwory) — dla ich prefabrykatów

const W = 640, H = 400, OW = 320, OH = 200;
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H, false);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
document.body.append(renderer.domElement);
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(35, W / H, 0.05, 30000);
const look = new LookPipeline(renderer); look.resize(W, H); look.set({ ...LOOK_PRESETS.clean });
const stage = createStage(renderer, scene, { fogHeight: true, shiftSpeed: 0 });
stage.setSurface('land', 0); stage.setLight('afternoon');
const holder = new THREE.Group(); scene.add(holder);
const out = document.createElement('canvas'); out.width = OW; out.height = OH;
let RAW = false;   // diagnostyka: bez potoku kamery
export const setRaw = (v) => { RAW = !!v; };
const tick = () => new Promise((ok) => requestAnimationFrame(ok));

// klatki: scena bazowa nadąża (mapa nieba, cienie, chmury), potem obraz przez potok kamery
async function render(n = 4) {
  for (let i = 0; i < n; i++) { stage.update(1 / 30, camera); look.sun(camera, stage.sunDir); if (RAW) { renderer.setRenderTarget(null); renderer.render(scene, camera); } else look.render(scene, camera); await tick(); }
  const g = out.getContext('2d'); g.drawImage(renderer.domElement, 0, 0, OW, OH);
  return out.toDataURL('image/webp', 0.82);
}
function clear() {
  for (const o of [...holder.children]) { holder.remove(o); o.traverse((m) => { if (m.isMesh && m.geometry && !m.geometry.userData.shared) m.geometry.dispose(); }); }
  look.set({ ...LOOK_PRESETS.clean }); stage.setSkyMode('day'); stage.sky.visible = true; scene.background = null; stage.setWorld(null); stage.setVegetation(null); stage.setSurface('land', 0); stage.setLight('afternoon');
}
// kamera z ukosa, tak żeby bryła wypełniła kadr: po stronie słońca (bryła oświetlona, słońce za plecami, trochę z boku);
// yaw — kąt od kierunku słońca, pitch w stopniach
function frameOn(box, { yaw = 40, pitch = 16, fill = 1.15 } = {}) {
  const c = box.getCenter(new THREE.Vector3()), r = Math.max(0.05, box.getSize(new THREE.Vector3()).length() / 2);
  const half = (camera.fov * Math.PI / 180) / 2, sz = box.getSize(new THREE.Vector3());
  // promień bryły w kadrze, a wysokie (wieżowce, ludzie) — całe w pionie
  const d = Math.max((r * fill) / Math.sin(half), (sz.y * 0.56) / Math.tan(half) + Math.max(sz.x, sz.z) * 0.5);
  const sa = Math.atan2(stage.sunDir.x, stage.sunDir.z), y = sa + yaw * Math.PI / 180, p = pitch * Math.PI / 180;
  camera.position.set(c.x + Math.sin(y) * Math.cos(p) * d, c.y + Math.sin(p) * d, c.z + Math.cos(y) * Math.cos(p) * d);
  camera.near = Math.max(0.01, d / 200); camera.far = Math.max(20000, d * 40); camera.updateProjectionMatrix();   // niebo (kopuła kilka km) w zasięgu
  camera.lookAt(c); stage.fitShadow(c, r * 2.5);
}
// bryła z samych widocznych siatek (bez punktów, linii i sprite'ów poświaty, które bywają duże)
function meshBox(root) {
  const box = new THREE.Box3(), b = new THREE.Box3();
  const ok = (x) => [x.min.x, x.min.y, x.min.z, x.max.x, x.max.y, x.max.z].every(Number.isFinite);   // bez NaN (zła macierz, pusta siatka)
  root.updateMatrixWorld(true);
  root.traverse((o) => {
    if (!o.visible || !(o.isMesh) || o.isSprite || !o.geometry) return;
    if (o.isInstancedMesh) { const g = o.geometry; if (!g.boundingBox) g.computeBoundingBox(); for (let i = 0; i < Math.min(o.count, 64); i++) { const m = new THREE.Matrix4(); o.getMatrixAt(i, m); b.copy(g.boundingBox).applyMatrix4(m).applyMatrix4(o.matrixWorld); if (ok(b)) box.union(b); } return; }
    if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
    b.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld); if (ok(b)) box.union(b);
  });
  if (box.isEmpty() || !ok(box)) box.set(new THREE.Vector3(-1, 0, -1), new THREE.Vector3(1, 2, 1));
  return box;
}
const sunAim = () => { const e = 32 * Math.PI / 180, a = 200 * Math.PI / 180; stage.aimSun(new THREE.Vector3(Math.cos(e) * Math.sin(a), Math.sin(e), Math.cos(e) * Math.cos(a))); };

const SHOTS = {
  async prefab({ id, surface }) {
    const p = prefab(id); if (!p) throw new Error('no prefab ' + id);
    const b = await p.build({ detail: 1 });
    const root = b.root; holder.add(root); root.updateMatrixWorld(true);
    // poświaty, płomienie silników, sprite'y (shadery czekające na czas i moc z zachowania) — bez nich na zdjęciu
    root.traverse((o) => { const m = o.material; if (o.isSprite || o.isPoints || (m && (m.isShaderMaterial || m.isRawShaderMaterial) && m.blending === THREE.AdditiveBlending && p.family !== 'bodies')) o.visible = false; });
    const box = meshBox(root);
    const surf = surface || p.surface;
    // kosmos: czarne tło, ale światło i odbicia nieba dziennego (w samym kosmosie bez mapy otoczenia ciemne kadłuby giną)
    if (surf === 'space') { stage.setSurface('space'); stage.sky.visible = false; scene.background = new THREE.Color(0x000000); }
    else if (surf === 'sea') stage.setSurface('sea');
    else { stage.setSurface('land', 0); if (box.min.y > 0.5 && surf !== 'air') root.position.y -= box.min.y; }
    if (b.tick) b.tick(1, 1 / 30, { sunDir: stage.sunDir.clone(), center: new THREE.Vector3() });   // ciała niebieskie: kierunek gwiazdy
    root.updateMatrixWorld(true); box.copy(meshBox(root));
    const sz = box.getSize(new THREE.Vector3()), flat = sz.y < 0.25 * Math.max(sz.x, sz.z);   // płaskie (lądowisko, plac) — z góry
    frameOn(box, { pitch: p.family === 'interiors' || flat ? 34 : 16, fill: flat ? 0.75 : p.family === 'bodies' ? 0.62 : 0.82 });
    const img = await render(5);
    if (b.dispose) try { b.dispose(); } catch { /* model bez sprzątania */ }
    return img;
  },
  async material({ key }) {
    const m = makeMaterial(MAT[key], { res: 256, sync: true });
    const s = new THREE.Mesh(new THREE.SphereGeometry(0.5, 96, 48), m.material); s.position.y = 0.6; s.castShadow = s.receiveShadow = true; holder.add(s);
    const rep = Math.max(1, Math.round(Math.PI / (MAT[key].tile || 1))); for (const t of Object.values(m.textures)) if (t && t.repeat) t.repeat.set(rep, Math.max(1, Math.round(rep / 2)));
    frameOn(new THREE.Box3().setFromObject(s), { pitch: 14, fill: 0.72 }); const img = await render(5); m.dispose(); return img;
  },
  async skin({ key }) {
    const { label, ...d } = SKIN[key], s = makeSurface(d, { res: 256, body: [Math.PI * 0.6, Math.PI * 0.3] }), it = s.dress(new THREE.SphereGeometry(0.3, 96, 48));
    it.object.position.y = 1; holder.add(it.object);
    s.setRepeat(Math.max(1, Math.round(2 * Math.PI * 0.3 / d.tile)), Math.max(1, Math.round(Math.PI * 0.3 / d.tile)));
    frameOn(new THREE.Box3().setFromCenterAndSize(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0.66, 0.66, 0.66)), { pitch: 12, fill: 0.66 });   // kula, nie jej włosy (instancje mają złą bryłę)
    for (let i = 0; i < 3; i++) it.update(1 / 30, camera, { wind: [2, 0, 1] });
    const img = await render(5); it.dispose(); s.dispose(); return img;
  },
  // filtry: morze, niszczyciel w oddali, niskie słońce pod kątem (blask, flary); jeden filtr — mocno, reszta czysto
  async look({ preset, effect }) {
    stage.setSurface('sea'); stage.setLight({ weather: 'fair', sunEl: 9, sunAz: 205 });
    const p = prefab('sea/blyskawica'); let b = null;
    if (p) { b = await p.build({ detail: 1 }); holder.add(b.root); b.root.position.set(0, 0, -60); b.root.rotation.y = 0.9; }
    camera.position.set(-30, 7, 40); camera.near = 0.1; camera.far = 20000; camera.updateProjectionMatrix(); camera.lookAt(0, 6, -60);
    const STRONG = { exposure: 2.2, autoExposure: 1, tone: 1, contrast: 1.6, saturation: 1.8, vibrance: 1, temperature: 0.6, tint: 0.4, bloom: 2.5, vignette: 1.4, grain: 1, ca: 1, distortion: 1, droplets: 1, dirt: 1, glare: 1.5, sharpen: 1 };
    if (preset) look.set({ ...LOOK_PRESETS[preset] });
    else look.set({ ...LOOK_DEFAULTS, bloom: 0.2, vignette: 0, grain: 0, [effect]: STRONG[effect] ?? 1 });
    const img = await render(6); if (b && b.dispose) b.dispose(); return img;
  },
  async weather({ key }) {
    stage.setSurface('sea'); stage.setLight({ weather: key, time: 15.6 });
    const sd = stage.sunDir.clone(); sd.y = 0; sd.normalize();   // chmury pod słońce, trochę z boku; morze na dole kadru
    camera.position.set(0, 14, 0); camera.near = 0.1; camera.far = 20000; camera.updateProjectionMatrix(); camera.lookAt(sd.x * 500 - sd.z * 500, 75, sd.z * 500 + sd.x * 500);
    look.set({ ...LOOK_PRESETS.clean, exposure: 0.8 });   // niebo jasne — mniej naświetlenia, żeby było widać chmury
    return render(8);
  },
  async light({ key }) {
    stage.setSurface('sea'); stage.setLight(key);
    const sd = stage.sunDir.clone(); sd.y = 0; if (sd.lengthSq() < 1e-6) sd.set(0, 0, -1); sd.normalize();
    camera.position.set(0, 12, 0); camera.near = 0.1; camera.far = 20000; camera.updateProjectionMatrix(); camera.lookAt(sd.x * 600 + sd.z * 250, 50, sd.z * 600 - sd.x * 250);
    look.set({ ...LOOK_PRESETS.clean, exposure: 0.85 });
    return render(8);
  },
  async water({ key }) {
    stage.setSurface('sea'); stage.setLight('afternoon');
    stage.setSea({ ...LOOKS[key], Hs: 1.6, Lp: 60, dir: 30 });
    const sd = stage.sunDir.clone(); sd.y = 0; sd.normalize();
    camera.position.set(0, 9, 0); camera.near = 0.1; camera.far = 20000; camera.updateProjectionMatrix(); camera.lookAt(-sd.x * 300 + sd.z * 120, -6, -sd.z * 300 - sd.x * 120);   // słońce z tyłu — widać barwę wody, nie odblask
    return render(8);
  },
  async biome({ key }) {
    const T = generateWorld({ seed: 3, res: 256, size: 2400, land: 0.86, shape: 'islands', relief: 220, depth: 25, rough: 0.5, erosion: 0.4, wrap: false, barrier: 'wall' },
      { layout: 'single', body: 'lake', biome: key, biomeBlend: 900, blend: 300 });
    stage.setWorld(T); stage.setSurface('land');
    stage.setVegetation({ density: 0.8, grass: 0.6, grassR: 40, lod: 50, impostors: true, season: 0, seed: 3 });
    const x = T.size * 0.42, z = T.size * 0.55, y = Math.max(0, sampleHeight(T, x, z)) + 70;
    camera.position.set(x, y, z); camera.near = 0.5; camera.far = 20000; camera.updateProjectionMatrix(); camera.lookAt(T.size * 0.5, y - 60, T.size * 0.35);
    return render(10);
  },
};
export async function shot(spec) {
  clear(); sunAim();
  stage.setLight('afternoon');
  const img = await SHOTS[spec.kind](spec);
  clear();
  return img;
}
export const kinds = Object.keys(SHOTS);
export const debug = { renderer, scene, stage, camera, look, holder };
