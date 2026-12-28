// Plants Lab: PlantKit species one at a time (Specimen: orbit a single plant, compare it with its impostor, change
// the season and the wind) and ForestKit at landscape scale (Landscape: a RegionKit/LandKit world of one biome or zones,
// forests, copses, oases and scrub placed by biome, height, slope and water, full models near the camera and
// impostors beyond, grass blades around the camera, all moving in the same wind).
// Sky, light with weather, fog, flat ground, terrain with its waters and the landscape's vegetation: the labs' shared
// base stage (js/labs/shared/stage.js — the same terrain and vegetation as a scene's land, setWorld and setVegetation).
import * as THREE from '../../../vendor/three/three.module.js';
import { WEATHER } from '../../envs/sky/skykit.js';
import { LOOKS } from '../../envs/water/waterkit.js';
import { sampleHeight } from '../../envs/land/landkit.js';
import { generateWorld, BIOMES } from '../../envs/land/regionkit.js';
import { SPECIES, SPECIES_IDS, growPlant, plantMaterials, windUniforms } from '../../models/plants/plantkit.js';
import { bakeImpostors, impostorMaterial, plantLight } from '../../models/plants/forestkit.js';
import { createStage } from '../shared/stage.js';
import { LookPipeline, LOOK_PRESETS } from '../../render/sea/look.js';
import { listAssets, getAsset, saveAsset, removeAsset, onAssetsChange } from '../../scene/assets.js';
import { attachWeatherCycle } from '../shared/weather-cycle-ui.js';
import { createOrbit } from '../shared/orbit.js';
import { viewSize as VS, fitTo } from '../shared/view.js';   // widok w wolnym środku (js/labs/shared/view.js)
import { onGestureEnd, onFocusLoss } from '../../core/gesture.js';
import { loadState, pick, rangeChoices, ownKey } from '../shared/saved.js';
import { barkSwitch } from '../shared/bark-switch.js';   // kora: dawna / nowa (porównanie)
barkSwitch();
// the 3D view's box (ui/shell/windows.js, LabView): the free middle between the panels, or the whole window

const $ = (id) => document.getElementById(id);
const el = (tag, props = {}, ...kids) => { const e = document.createElement(tag); Object.assign(e, props); kids.forEach((k) => e.append(k)); return e; };
const KEY = 'gameLab.plants.v1';
// zapisane ustawienia i zapisana roślina: tylko znane pola, liczby w granicach pól strony, wybory z list
// (js/labs/shared/saved.js) — zła wartość zostaje domyślna
const S_DEF = { mode: 'specimen', species: 'oak', seed: 1, size: 1, detail: 1, compare: true, season: 0, biome: 'temperate', mapSeed: 7, density: 1, grass: 0.8, grassR: 45, lod: 110, impostors: true,
  wind: 0.5, windDir: 225, weather: 'fair', sunEl: 32, sunAz: 200, savedAs: '', vegAs: '' };
const CHOICES = { ...rangeChoices(['seed', 'size', 'detail', 'season', 'mapSeed', 'density', 'grass', 'grassR', 'lod', 'wind', 'windDir', 'sunEl', 'sunAz']),
  mode: ['specimen', 'landscape'], species: ownKey(SPECIES), biome: ownKey(BIOMES), weather: ownKey(WEATHER) };
const S = loadState(KEY, S_DEF, CHOICES);
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* private mode */ } };

/* ---------------- renderer, sky, light ---------------- */
const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
$('view').append(renderer.domElement);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 30000);
const look = new LookPipeline(renderer); look.set(LOOK_PRESETS.clean);
// the labs' shared base stage: SkyKit sky, light with weather (cascaded sun shadows), fog thinning with height, flat
// ground (Specimen) or terrain with lakes, forests and grass (Landscape); the lake's waves stand still (no current)
const stage = createStage(renderer, scene, { skyRadius: 15000, seaRadius: 12000, fogHeight: true, shiftSpeed: 0 });
stage.setSurface('ground', 0);
const { WU } = stage;
// the specimen's own wind and the light of its impostor (the landscape's plants get theirs from the stage)
const wind = windUniforms(), light = plantLight();

/* ---------------- specimen: one plant on the stage's flat ground, and its impostor beside it ---------------- */
const spec = new THREE.Group(); scene.add(spec);
let plant = null, plantMeshes = [], impMesh = null, imp = null, specInfo = {};
function buildSpecimen() {
  // poprzedni okaz: geometria, materiały i materiały cienia (plantMaterials tworzy nowe za każdym razem; tekstury gatunku — wspólne)
  for (const m of plantMeshes) { spec.remove(m); m.geometry.dispose(); m.material.dispose(); if (m.customDepthMaterial) m.customDepthMaterial.dispose(); }
  plantMeshes = [];
  if (impMesh) { spec.remove(impMesh); impMesh.material.dispose(); impMesh.geometry.dispose(); impMesh.dispose(); impMesh = null; }
  if (imp) { imp.targets.forEach((t) => t.dispose()); imp.plants.forEach((p) => { if (p.bark) p.bark.dispose(); if (p.leaf) p.leaf.dispose(); }); imp = null; }   // atlas i geometrie wariantów (wypalone — mają bufory na karcie)
  const t0 = performance.now();
  plant = growPlant(S.species, { seed: S.seed, size: S.size, detail: S.detail });
  const mats = plantMaterials(S.species, wind);
  for (const [g, m, dm] of [[plant.bark, mats.bark, mats.barkDepth], [plant.leaf, mats.leaf, mats.leafDepth]]) {
    if (!g) continue;
    const mesh = new THREE.Mesh(g, m); mesh.customDepthMaterial = dm; mesh.castShadow = mesh.receiveShadow = true; spec.add(mesh); plantMeshes.push(mesh);
  }
  const ms = performance.now() - t0;
  // the impostor of the same plant (seed → variant 0 of a one-variant bake), stood to the right
  if (S.compare) {
    imp = bakeImpostors(renderer, S.species, { variants: 1, seed0: S.seed, cell: 512 });
    const q = new THREE.PlaneGeometry(1, 1), im = new THREE.InstancedMesh(q, impostorMaterial(imp, light), 1);
    q.setAttribute('aImp', new THREE.InstancedBufferAttribute(new Float32Array([0, 0, S.size]), 3));
    im.setMatrixAt(0, new THREE.Matrix4().makeTranslation(Math.max(8, plant.radius * 2.6), 0, 0)); im.frustumCulled = false;
    spec.add(im); impMesh = im;
  }
  let tris = 0; for (const m of plantMeshes) tris += m.geometry.index.count / 3;
  specInfo = { tris, ms, H: plant.height, R: plant.radius };
  const sp = SPECIES[S.species];
  $('spName').textContent = `${sp.name} (${sp.latin})`;
  $('spNote').textContent = sp.note;
  window.LabPerf.model(spec, ms);   // the specimen: the Performance window's Model (ui/shell/labwin.js)
  $('spStats').replaceChildren(...[['Height', `${plant.height.toFixed(1)} m`], ['Crown radius', `${plant.radius.toFixed(1)} m`], ['Biomes', sp.biomes.map((b) => BIOMES[b].label.replace(/ \(.*/, '')).join(' · ')]]
    .flatMap(([a, b]) => [el('span', { textContent: a }), el('b', { textContent: String(b) })]));
  orbit.target.set(plant.radius * (S.compare ? 1.3 : 0), plant.height * 0.45, 0); orbit.dist = Math.max(1.6, plant.radius * 2.4, plant.height * (S.compare ? 2.6 : 2.0));   // low shrubs and dwarf shrubs close up too
}

/* ---------------- landscape: the stage's terrain with its lake, forests and grass ---------------- */
let T = null, landMs = 0;
function world() {
  return generateWorld({ seed: S.mapSeed, res: 384, size: 2400, land: 0.86, shape: 'islands', relief: 220, depth: 25, rough: 0.5, erosion: 0.4, wrap: false, barrier: 'wall' },
    { layout: 'single', body: 'lake', biome: S.biome, biomeBlend: 900, blend: 300 });
}
function buildLand() { $('landStats').textContent = 'Growing the landscape…'; window.LabLoad.run('Growing the landscape…', async (step) => { await step('Terrain, trees and grass', 0.2); buildLandNow(); }); }
// a new world (map seed, biome) on the stage, then its vegetation; the plants stand by the landscape's rules
// (js/models/plants/vegetation.js — the same as on a scene's terrain), in 256 m tiles around the camera
function buildLandNow() {
  const t0 = performance.now();
  T = world();
  stage.setWorld(T); WU.uWetOn.value = 0;
  if (S.mode === 'landscape') stage.setSurface('land');
  applyVeg(); waves();
  landMs = Math.round(performance.now() - t0);
  window.__plantsBuilt = (window.__plantsBuilt || 0) + 1;
}
// the landscape's plants (the "vegetation" asset's fields): density and grass rebuild the forests, the season, the
// near-model distance and impostors change in place
function applyVeg() { if (T) stage.setVegetation(vegOf()); }
// the lake: small waves from the wind (the stage's sea on the terrain: shallows and shores), the lake's look
function waves() {
  if (!T) return;
  stage.setSea({ ...LOOKS.lake, Hs: 0.06 + 0.25 * S.wind, Lp: 4 + 8 * S.wind, chop: 0.4, spread: 50, n: 8, dir: S.windDir - 180, crest: 0.05 });
}
// the landscape's numbers: from the stage's vegetation (plants in the tiles around the camera)
function landStats() {
  const c = stage.vegetation; if (!c) return;
  $('landStats').replaceChildren(...[['Built in', `${landMs} ms`], ['Plants', c.plants.toLocaleString('en')], ...Object.entries(c.species || {}).map(([k, n]) => [SPECIES[k] ? SPECIES[k].name : k, n.toLocaleString('en')]), ['Grass tufts', c.grass.toLocaleString('en')]]
    .flatMap(([a, b]) => [el('span', { textContent: a }), el('b', { textContent: String(b) })]));
}

/* ---------------- light and weather ---------------- */
let wxNow = null;   // liczby zmiennej pogody (js/labs/shared/weather-cycle-ui.js); null — pogoda z listy
function updateSky() {
  const w = wxNow || WEATHER[S.weather] || WEATHER.fair;
  const L = stage.setLight({ ...w, weather: S.weather, sunEl: S.sunEl, sunAz: S.sunAz, moon: 0.8 });
  // the specimen's impostor lights itself: the same sun, sky and ground, scaled like three's lights (÷ π)
  const env = scene.environmentIntensity;
  light.uSunDir.value.copy(L.sunDir); light.uSunCol.value.copy(L.sunColor).multiplyScalar(L.sunIntensity / Math.PI);
  light.uSkyCol.value.copy(L.sky).multiplyScalar(L.ambient / Math.PI + env * 0.9); light.uGroundCol.value.copy(L.ground).multiplyScalar(L.ambient / Math.PI + env * 0.45);
  light.uFogCol.value.copy(L.fog);
  look.sunVisible = Math.max(0, 1 - w.coverage * (0.4 + w.density * 0.6)) * L.sunSeen;
  look.set({ exposure: LOOK_PRESETS.clean.exposure * (1 + 2.6 * (1 - L.day)) });
}
// the wind: the specimen's own, the landscape's plants through the stage (PlantKit strength 0…1.5 = 0…24 m/s), the lake's waves
function setWind() {
  wind.uWind.value = S.wind; const a = S.windDir * Math.PI / 180; wind.uWindDir.value.set(Math.sin(a), Math.cos(a));
  stage.setVegetationWind(S.wind * 16, S.windDir);
  waves();
}

/* ---------------- cameras ---------------- */
const orbit = createOrbit({ target: new THREE.Vector3(0, 8, 0), dist: 40, yaw: 0.7, pitch: 0.12 , pitchMin: -0.05, pitchMax: 1.5, distMin: 0.6, distMax: 400, rot: 0.005, tilt: 0.004, zoom: 0.0011 });
const free = { pos: new THREE.Vector3(1200, 60, 1200), yaw: 0.6, pitch: -0.1, walk: false };
let cam = 'Orbit';
const CAMS = { specimen: ['Orbit', 'Under the crown', 'From above'], landscape: ['Walk', 'Treetops', 'Low flight', 'Overview'] };
function setCam(name) {
  cam = name;
  if (S.mode === 'landscape') {
    const c = T ? T.size / 2 : 1200;
    if (name === 'Walk') { free.walk = true; free.pitch = -0.05; }
    else { free.walk = false; const hgt = { Treetops: 45, 'Low flight': 160, Overview: 900 }[name] || 60; if (name === 'Overview') { free.pos.set(c * 0.5, hgt, c * 0.5); free.yaw = 0.78; free.pitch = -0.45; } else { free.pos.y = Math.max(free.pos.y, sampleHeight(T, free.pos.x, free.pos.z) + hgt); free.pos.y = sampleHeight(T, free.pos.x, free.pos.z) + hgt; free.pitch = -0.15; } }
  } else if (plant) {
    if (name === 'Orbit') Object.assign(orbit, { yaw: 0.7, pitch: 0.12 });
    if (name === 'Under the crown') { Object.assign(orbit, { yaw: 1.2, pitch: 0.55, dist: plant.height * 0.5 }); orbit.target.set(0, plant.height * 0.55, 0); }
    if (name === 'From above') Object.assign(orbit, { yaw: 0.3, pitch: 1.3 });
  }
  [...$('cams').children].forEach((b) => b.classList.toggle('on', b.textContent === name));
}
function camButtons() { $('cams').replaceChildren(...CAMS[S.mode].map((n) => el('button', { type: 'button', textContent: n, onclick: () => setCam(n) }))); }
const keys = new Set();
addEventListener('keydown', (e) => { if (e.target.closest && e.target.closest('input,select')) return; keys.add(e.code); if (e.code === 'KeyH') document.querySelectorAll('[data-window]').forEach((p) => p.classList.toggle('hidden-panel')); });
addEventListener('keyup', (e) => keys.delete(e.code));
onFocusLoss(() => keys.clear());   // okno w tle (blur, karta ukryta): klawisze puszczone — keyup mógł nie przyjść
let drag = null; const cv = renderer.domElement;
cv.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, y: e.clientY }; cv.setPointerCapture(e.pointerId); });
onGestureEnd(cv, () => { drag = null; });   // koniec gestu także przy anulowaniu
cv.addEventListener('pointermove', (e) => {
  if (!drag) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY;
  if (S.mode === 'landscape') { free.yaw -= dx * 0.004; free.pitch = Math.max(-1.45, Math.min(1.2, free.pitch - dy * 0.004)); }
  else { orbit.rotate(dx, dy); }
});
cv.addEventListener('wheel', (e) => { e.preventDefault(); orbit.zoomBy(e.deltaY); }, { passive: false });
function placeCamera(dt) {
  if (S.mode === 'specimen') {
    const c = Math.cos(orbit.pitch);
    orbit.position(camera);
    camera.position.y = Math.max(0.15, camera.position.y); camera.lookAt(orbit.target);
    return;
  }
  const f = new THREE.Vector3(Math.sin(free.yaw) * Math.cos(free.pitch), Math.sin(free.pitch), Math.cos(free.yaw) * Math.cos(free.pitch));
  const fl = new THREE.Vector3(Math.sin(free.yaw), 0, Math.cos(free.yaw)), rt = new THREE.Vector3(-Math.cos(free.yaw), 0, Math.sin(free.yaw));
  const sp = (keys.has('ShiftLeft') || keys.has('ShiftRight') ? 6 : 1) * (free.walk ? 3 : 40) * dt, mv = free.walk ? fl : f;
  if (keys.has('KeyW')) free.pos.addScaledVector(mv, sp); if (keys.has('KeyS')) free.pos.addScaledVector(mv, -sp);
  if (keys.has('KeyA')) free.pos.addScaledVector(rt, -sp); if (keys.has('KeyD')) free.pos.addScaledVector(rt, sp);
  if (!free.walk) { if (keys.has('KeyE')) free.pos.y += sp; if (keys.has('KeyQ')) free.pos.y -= sp; }
  const g = Math.max(0, sampleHeight(T, free.pos.x, free.pos.z));
  if (free.walk) free.pos.y = g + 1.7; else free.pos.y = Math.max(free.pos.y, g + 2);
  camera.position.copy(free.pos); camera.lookAt(free.pos.clone().add(f));
}

/* ---------------- UI ---------------- */
for (const id of SPECIES_IDS) $('species').append(el('option', { value: id, textContent: `${SPECIES[id].name} — ${SPECIES[id].latin}` }));
for (const [k, b] of Object.entries(BIOMES)) $('biome').append(el('option', { value: k, textContent: b.label }));
for (const [k, w] of Object.entries(WEATHER)) $('weather').append(el('option', { value: k, textContent: w.label }));
let tm = 0; const later = (fn) => { clearTimeout(tm); tm = setTimeout(() => { fn(); save(); }, 250); };
const RANGES = {
  size: [(v) => `${Math.round(v * 100)} %`, () => later(buildSpecimen)], detail: [(v) => v.toFixed(2), () => later(buildSpecimen)],
  season: [(v) => (v < 0.15 ? 'summer' : v < 0.6 ? 'early autumn' : 'autumn'), (v) => { wind.uSeason.value = v; applyVeg(); save(); }],
  density: [(v) => `${Math.round(v * 100)} %`, () => later(applyVeg)], grass: [(v) => `${Math.round(v * 100)} %`, () => later(applyVeg)], grassR: [(v) => `${v} m`, () => later(applyVeg)],
  lod: [(v) => `${v} m`, () => { applyVeg(); save(); }],
  wind: [(v) => (v < 0.05 ? 'calm' : v < 0.4 ? 'light breeze' : v < 0.9 ? 'fresh breeze' : 'strong wind'), () => { setWind(); save(); }],
  windDir: [(v) => `from ${Math.round((v + 180) % 360)}°`, () => { setWind(); save(); }],
  sunEl: [(v) => `${v}°`, () => { updateSky(); save(); }], sunAz: [(v) => `${v}°`, () => { updateSky(); save(); }],
};
for (const [k, [fmt, fn]] of Object.entries(RANGES)) {
  const r = $(k), o = $(k + 'V'); r.value = S[k]; o.textContent = fmt(+r.value);
  r.addEventListener('input', () => { S[k] = +r.value; o.textContent = fmt(+r.value); fn(+r.value); });
}
$('species').value = S.species; $('species').onchange = () => { S.species = $('species').value; buildSpecimen(); save(); };
$('seed').value = S.seed; $('seed').onchange = () => { S.seed = Math.max(1, +$('seed').value | 0); buildSpecimen(); save(); };
$('another').onclick = () => { S.seed = 1 + Math.floor(Math.random() * 9999); $('seed').value = S.seed; buildSpecimen(); save(); };
$('compare').checked = S.compare; $('compare').onchange = () => { S.compare = $('compare').checked; buildSpecimen(); save(); };
$('biome').value = S.biome; $('biome').onchange = () => { S.biome = $('biome').value; buildLand(); save(); };
$('mapSeed').value = S.mapSeed; $('mapSeed').onchange = () => { S.mapSeed = Math.max(0, +$('mapSeed').value | 0); buildLand(); save(); };
$('newMap').onclick = () => { S.mapSeed = Math.floor(Math.random() * 1e5); $('mapSeed').value = S.mapSeed; buildLand(); save(); };
$('impostors').checked = S.impostors; $('impostors').onchange = () => { S.impostors = $('impostors').checked; applyVeg(); save(); };
$('weather').value = S.weather; $('weather').onchange = () => { wxNow = null; S.weather = $('weather').value; updateSky(); save(); };
attachWeatherCycle({ select: $('weather'), apply: (p) => { wxNow = p; updateSky(); }, every: 0.5 });
/* ---------------- save under a name: the "plant" asset (js/scene/assets.js) for the scene editor ---------------- */
const PLANT_KEYS = ['species', 'seed', 'size', 'detail', 'season'];
function fillSaved() {
  const names = listAssets('plant'), s = $('savedSel');
  s.replaceChildren(el('option', { value: '', textContent: names.length ? '—' : 'none yet' }), ...names.map((n) => el('option', { value: n, textContent: n })));
  s.value = names.includes(S.savedAs || '') ? S.savedAs : '';
}
function savePlant(n) {
  if (n != null && typeof n !== 'string') throw new Error('the name is a text'); n = String(n || '').trim(); if (!n) throw new Error('give the plant a name');
  if (!saveAsset('plant', n, Object.fromEntries(PLANT_KEYS.map((k) => [k, S[k]])))) throw new Error('the browser did not let me save'); S.savedAs = n; save(); fillSaved(); return n;
}
function loadPlant(n) {
  if (typeof n !== 'string') throw new Error('load: the name is a text'); const a = getAsset('plant', n); if (!a || typeof a !== 'object') throw new Error(`no saved plant "${n}"`);
  // tylko poprawne pola, w kopii — zły zapis nie miesza się z obecnym okazem
  const next = { ...S }, bad = pick(next, S_DEF, Object.fromEntries(PLANT_KEYS.filter((k) => a[k] != null).map((k) => [k, a[k]])), CHOICES);
  if (typeof a.species !== 'string' || !Object.hasOwn(SPECIES, a.species)) bad.unshift('species');
  if (bad.length) throw new Error(`saved plant "${n}" has bad fields: ${[...new Set(bad)].join(', ')}`);
  Object.assign(S, next);
  S.savedAs = n; $('saveName').value = n; $('species').value = S.species; $('seed').value = S.seed;
  for (const k of ['size', 'detail', 'season']) { $(k).value = S[k]; $(k + 'V').textContent = RANGES[k][0](+S[k]); }
  wind.uSeason.value = S.season; save(); fillSaved(); if (S.mode !== 'specimen') setMode('specimen'); buildSpecimen(); return a;
}
$('saveName').value = S.savedAs || '';
$('savePlant').onclick = () => { try { const n = savePlant($('saveName').value); window.LabLog && window.LabLog.add('info', `Saved: ${n} (asset "plant")`); } catch (e) { if (window.LabLog) window.LabLog.add('warn', e.message); $('saveName').focus(); } };
$('delPlant').onclick = () => { const n = $('savedSel').value; if (!n) return; if (!removeAsset('plant', n)) { (window.LabLog && window.LabLog.add('warn', 'Not deleted: the browser did not let me save (storage full or blocked).')); return; } if (S.savedAs === n) S.savedAs = ''; save(); fillSaved(); };
$('savedSel').onchange = () => { const n = $('savedSel').value; if (n) try { loadPlant(n); } catch (e) { if (window.LabLog) window.LabLog.add('warn', e.message); fillSaved(); } };
onAssetsChange(fillSaved); fillSaved();
/* ---------------- save the landscape's plants: the "vegetation" asset — forests and grass on a scene's land terrain ---------------- */
const vegOf = () => ({ density: S.density, grass: S.grass, grassR: S.grassR, lod: S.lod, impostors: S.impostors, season: S.season, seed: S.mapSeed });
function fillVeg() {
  const names = listAssets('vegetation'), s2 = $('vegSel');
  s2.replaceChildren(el('option', { value: '', textContent: names.length ? '—' : 'none yet' }), ...names.map((n) => el('option', { value: n, textContent: n })));
  s2.value = names.includes(S.vegAs || '') ? S.vegAs : '';
}
function saveVeg(n) {
  if (n != null && typeof n !== 'string') throw new Error('the name is a text'); n = String(n || '').trim(); if (!n) throw new Error('give the vegetation a name');
  if (!saveAsset('vegetation', n, vegOf())) throw new Error('the browser did not let me save'); S.vegAs = n; save(); fillVeg(); return n;
}
function loadVeg(n) {
  if (typeof n !== 'string') throw new Error('load: the name is a text'); const a = getAsset('vegetation', n); if (!a || typeof a !== 'object') throw new Error(`no saved vegetation "${n}"`);
  // tylko poprawne pola (typ i zakres jak w oknie) — zły zapis nie zmienia krajobrazu (gęstość bez końca — pętla bez końca)
  const o = Object.fromEntries(['density', 'grass', 'grassR', 'lod', 'impostors', 'season'].filter((k) => a[k] != null).map((k) => [k, a[k]]));
  if (a.seed != null) o.mapSeed = a.seed;
  const next = { ...S }, bad = pick(next, S_DEF, o, CHOICES);
  if (bad.length) throw new Error(`saved vegetation "${n}" has bad fields: ${bad.join(', ')}`);
  Object.assign(S, next);
  S.vegAs = n; $('vegName').value = n; $('mapSeed').value = S.mapSeed; $('impostors').checked = S.impostors;
  for (const k of ['density', 'grass', 'grassR', 'lod', 'season']) { $(k).value = S[k]; $(k + 'V').textContent = RANGES[k][0](+S[k]); }
  wind.uSeason.value = S.season; save(); fillVeg(); if (S.mode !== 'landscape') setMode('landscape'); else buildLand(); return a;
}
$('vegName').value = S.vegAs || '';
$('saveVeg').onclick = () => { try { const n = saveVeg($('vegName').value); window.LabLog && window.LabLog.add('info', `Saved: ${n} (asset "vegetation")`); } catch (e) { if (window.LabLog) window.LabLog.add('warn', e.message); $('vegName').focus(); } };
$('delVeg').onclick = () => { const n = $('vegSel').value; if (!n) return; if (!removeAsset('vegetation', n)) { (window.LabLog && window.LabLog.add('warn', 'Not deleted: the browser did not let me save (storage full or blocked).')); return; } if (S.vegAs === n) S.vegAs = ''; save(); fillVeg(); };
$('vegSel').onchange = () => { const n = $('vegSel').value; if (n) try { loadVeg(n); } catch (e) { if (window.LabLog) window.LabLog.add('warn', e.message); } };
onAssetsChange(fillVeg); fillVeg();
// for AI: PlantApi.save(name) — the "plant" asset; load(name), saved(), get(); saveVegetation(name), loadVegetation(name) — the "vegetation" asset (forests and grass for the scene editor)
window.PlantApi = { save: (n) => ({ saved: savePlant(n) }), load: (n) => loadPlant(n), saved: () => listAssets('plant'), get: () => Object.fromEntries(PLANT_KEYS.map((k) => [k, S[k]])),
  saveVegetation: (n) => ({ saved: saveVeg(n) }), loadVegetation: (n) => loadVeg(n), vegetation: () => listAssets('vegetation'), getVegetation: vegOf };
function setMode(m) {
  S.mode = m; save();
  [...$('modes').children].forEach((b) => b.classList.toggle('on', b.dataset.m === m));
  $('specPanel').hidden = m !== 'specimen'; $('landPanel').hidden = m !== 'landscape';
  spec.visible = m === 'specimen';
  stage.setSurface(m === 'specimen' ? 'ground' : 'land', 0);   // Specimen: flat ground (the terrain waits, hidden)
  if (m === 'specimen' && !plant) buildSpecimen();
  if (m === 'landscape' && !T) { buildLandNow(); free.pos.set(T.size * 0.45, 0, T.size * 0.45); setCam('Treetops'); }
  camButtons();
}
$('modes').replaceChildren(...[['specimen', 'Specimen'], ['landscape', 'Landscape']].map(([m, t]) => { const b = el('button', { type: 'button', textContent: t, onclick: () => setMode(m) }); b.dataset.m = m; return b; }));

/* ---------------- loop ---------------- */
function resize() { fitTo(renderer, camera, look); }
addEventListener('resize', resize);
let last = performance.now(), simT = 0, frames = 0, fpsT = last;
const tmpV = new THREE.Vector3();
function frame(now) {
  const dt = Math.min(0.05, Math.max(0, now - last) / 1000); last = now; simT += dt;
  wind.uTime.value = simT;
  placeCamera(dt);
  // shadows around the specimen or the camera (cascade range 120 m / 400 m), then the base stage: clouds, the sky and
  // lake following the camera, terrain detail, the vegetation's tiles, fog thinning with height, the sky's reflections
  const land = S.mode === 'landscape' && T;
  stage.fitShadow(land ? tmpV.copy(camera.position).setY(Math.max(0, sampleHeight(T, camera.position.x, camera.position.z))) : tmpV.set(0, 0, 0), land ? 100 : 30);
  stage.update(dt, camera);
  light.uFogDen.value = scene.fog.density;
  look.sun(camera, stage.sunDir);
  window.LabPerf.begin(renderer);
  look.render(scene, camera);
  window.LabPerf.end(renderer);   // the Performance window and the bottom bar (ui/shell/labwin.js)
  frames++;
  if (now - fpsT > 500) {
    frames = 0; fpsT = now;
    const rows = [], c = stage.vegetation;
    if (S.mode === 'landscape' && c) { rows.push(['Full models', c.near.toLocaleString('en')], ['Impostors', c.far.toLocaleString('en')]); landStats(); }
    $('stats').replaceChildren(...rows.flatMap(([a, b]) => [el('span', { textContent: a }), el('b', { textContent: String(b) })]));
  }
  requestAnimationFrame(frame);
}

updateSky(); setWind(); wind.uSeason.value = S.season; resize();
setMode(S.mode);
// vegetation() — the landscape's plants placed around the camera now (the stage's vegetation: plants, near, far, tiles, grass, species)
window.__plants = { S, stage, get T() { return T; }, get plant() { return plant; }, get specInfo() { return specInfo; }, setMode, setCam, buildSpecimen, buildLand: buildLandNow, orbit, free, camera, wind,
  vegetation: () => { stage.update(0, camera); return stage.vegetation; } };
requestAnimationFrame(frame);
