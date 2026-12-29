// Laboratorium filtrów: potok kamery z Battle (js/render/sea/look.js — LookPipeline) na wybranej scenie. Każdy
// filtr ma suwak, gotowe ustawienia, porównanie z czystym obrazem po lewej i pomiar kosztu każdego efektu.
// Grafika z laboratoriów wodnych (CLAUDE.md: preferowana).
import '../../core/three-window.js';                      // pierwszy: TrainKit czyta window.THREE przy załadowaniu
import * as THREE from '../../../vendor/three/three.module.js';
import { LookPipeline, AutoResolution, LOOK_PRESETS, LOOK_DEFAULTS } from '../../render/sea/look.js';
import { listAssets, getAsset, saveAsset, removeAsset, onAssetsChange } from '../../scene/assets.js';
import { createStage, LIGHTS } from '../../scene/stage.js';
import { shipScene } from './scenes/ship.js';
import { rigScene } from './scenes/rig.js';
import { trainScene } from './scenes/train.js';
import { createOrbit } from '../shared/orbit.js';
import { viewSize as VS, fitTo } from '../shared/view.js';   // widok w wolnym środku (js/labs/shared/view.js)
import { mergeKnown } from '../shared/saved.js';
import { disposeObject } from '../../render/dispose.js';
import { onGestureEnd } from '../../core/gesture.js';
import { runMeasure } from '../shared/measure.js';
// the 3D view's box (ui/shell/windows.js, LabView): the free middle between the panels, or the whole window

const SCENES = [shipScene('blyskawica'), shipScene('orzel'), rigScene, trainScene];
const SLIDERS = [['exposure', 'Exposure', 0.3, 2.5, 0.05], ['autoTarget', 'Auto exposure target', 0.08, 0.5, 0.01], ['contrast', 'Contrast', 0.7, 1.5, 0.01],
  ['saturation', 'Saturation', 0, 1.6, 0.01], ['vibrance', 'Vibrance', -1, 1, 0.01], ['temperature', 'Temperature', -0.5, 0.5, 0.01], ['tint', 'Tint', -0.3, 0.3, 0.01],
  ['bloom', 'Glow', 0, 2, 0.05], ['vignette', 'Vignette', 0, 1, 0.01], ['grain', 'Grain', 0, 1, 0.01], ['ca', 'Chromatic aberration', 0, 1, 0.01],
  ['distortion', 'Lens distortion', 0, 1, 0.01], ['droplets', 'Water on the lens', 0, 1, 0.01], ['dirt', 'Lens dirt', 0, 1, 0.01], ['glare', 'Sun glare', 0, 1.5, 0.01], ['sharpen', 'Sharpen', 0, 1, 0.01]];
// koszt: każdy efekt wyłączany po kolei
const COSTS = [['Glow + lens dirt', { bloom: 0, dirt: 0 }], ['Grain + vignette', { grain: 0, vignette: 0 }], ['Water on the lens', { droplets: 0 }],
  ['Distortion + aberration', { distortion: 0, ca: 0 }], ['Sun glare', { glare: 0 }], ['Sharpen', { sharpen: 0 }], ['Automatic exposure', { autoExposure: 0 }]];

const $ = (id) => document.getElementById(id);
const el = (tag, props = {}, ...kids) => { const e = document.createElement(tag); Object.assign(e, props); kids.forEach((k) => e.append(k)); return e; };
const pick = (o) => { const r = { ...o }; delete r.label; return r; };
const KEY = 'gameLab.filters.v1';
let saved = null; try { saved = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch { saved = null; }
// zapis: typy z wartości domyślnych, liczby w granicach suwaków, wybory z tabel; złe pole — domyślne
const LIM = { fov: [20, 95], 'perf.scale': [0.4, 1], 'look.tone': [0, 2], 'look.autoExposure': [0, 1], ...Object.fromEntries(SLIDERS.map(([k, , lo, hi]) => ['look.' + k, [lo, hi]])) };
const S = mergeKnown({ scene: SCENES[0].id, light: 'afternoon', look: { ...LOOK_DEFAULTS, ...pick(LOOK_PRESETS.cinematic) }, preset: 'cinematic', profile: '', fov: 40, perf: { scale: 1, autoRes: false, aa: true, shadows: true } }, saved,
  (p, v) => (LIM[p] ? v >= LIM[p][0] && v <= LIM[p][1] : p === 'scene' ? SCENES.some((s) => s.id === v) : p === 'light' ? Object.hasOwn(LIGHTS, v) : true));
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* prywatny tryb */ } };
// profiles: named looks — "look" assets (js/scene/assets.js), chosen in the bar here, in the scene editor and the skins lab
let profiles = {};
const readLooks = () => { profiles = Object.fromEntries(listAssets('look').map((n) => [n, getAsset('look', n)])); };
readLooks();

/* ---------------- renderer, scena ---------------- */
const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
$('view').append(renderer.domElement);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(S.fov, 1, 0.3, 9000);
const look = new LookPipeline(renderer);
const stage = createStage(renderer, scene);
let current = null, model = null;

function loadScene(id) {
  const sc = SCENES.find((s) => s.id === id) || SCENES[0];
  if (model) { scene.remove(model.root); if (model.dispose) model.dispose(); disposeObject(model.root, { textures: true }); }   // geometrie, materiały i tekstury modelu sceny (część tekstur budują modele przy każdej budowie; wspólna po zwolnieniu wraca na kartę przy następnym rysowaniu)
  stage.setSurface(sc.surface);
  model = sc.build(stage); current = sc; S.scene = sc.id;
  scene.add(model.root);
  orbit.target.copy(model.target); orbit.dist = model.size * 0.9;
  camera.near = Math.max(0.1, model.size / 400); camera.updateProjectionMatrix();
  stage.fitShadow(model.target, model.size * 0.6);
  $('scene').value = sc.id; save();
}
function applyLight() { stage.setLight(S.light); look.sunVisible = stage.sunSeen; if (model) stage.fitShadow(model.target, model.size * 0.6); }
function applyLook() { look.set(S.look, 'A'); look.set({ ...LOOK_DEFAULTS, exposure: S.look.exposure }, 'B'); }

/* ---------------- kamera (orbita) ---------------- */
const orbit = createOrbit({ target: new THREE.Vector3(), dist: 100, yaw: 0.9, pitch: 0.18 , pitchMin: -0.05, pitchMax: 1.4, distMin: 2, distMax: 4000, rot: 0.005, tilt: 0.004, zoom: 0.0011 });
let drag = null;
const cv = renderer.domElement;
cv.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, y: e.clientY, b: e.button }; cv.setPointerCapture(e.pointerId); });
onGestureEnd(cv, () => { drag = null; });   // koniec gestu także przy anulowaniu
cv.addEventListener('contextmenu', (e) => e.preventDefault());
cv.addEventListener('pointermove', (e) => {
  if (!drag) return;
  const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY;
  if (drag.b) { const k = orbit.dist * 0.0012, r = new THREE.Vector3().setFromMatrixColumn(camera.matrix, 0), u = new THREE.Vector3().setFromMatrixColumn(camera.matrix, 1); orbit.target.addScaledVector(r, -dx * k).addScaledVector(u, dy * k); }
  else { orbit.rotate(dx, dy); }
});
cv.addEventListener('wheel', (e) => { e.preventDefault(); orbit.zoomBy(e.deltaY); }, { passive: false });

/* ---------------- panel ---------------- */
for (const s of SCENES) $('scene').append(el('option', { value: s.id, textContent: s.label }));
$('scene').onchange = () => { loadScene($('scene').value); applyLight(); };
for (const [k, p] of Object.entries(LIGHTS)) $('light').append(el('option', { value: k, textContent: p.label }));
$('light').value = S.light; $('light').onchange = () => { S.light = $('light').value; applyLight(); save(); };

const markPreset = () => {
  [...$('presets').children].forEach((b) => b.classList.toggle('on', b.dataset.k === S.preset));
  $('profile').value = S.profile && profiles[S.profile] && S.preset === 'profile' ? S.profile : '';
};
// a look saved in another tab (or the scene editor's list) — the bar's list follows
onAssetsChange(() => { readLooks(); fillProfiles(); });
function fillProfiles() {
  const names = Object.keys(profiles).sort((a, b) => a.localeCompare(b));
  $('profile').replaceChildren(el('option', { value: '', textContent: names.length ? 'Profile…' : 'No profiles yet' }), ...names.map((n) => el('option', { value: n, textContent: n })));
  $('profile').disabled = !names.length;
}
function useProfile(name) {
  if (!profiles[name]) return;
  S.look = { ...LOOK_DEFAULTS, ...profiles[name] }; S.preset = 'profile'; S.profile = name; $('profName').value = name;
  fillLook(); markPreset(); applyLook(); save();
}
$('profile').onchange = () => { if ($('profile').value) useProfile($('profile').value); };
$('profSave').onclick = () => {
  const name = $('profName').value.trim();
  if (!name) { $('profNote').textContent = 'Give the profile a name first.'; $('profName').focus(); return; }
  const had = !!profiles[name];
  if (!saveAsset('look', name, S.look)) { $('profNote').textContent = 'Not saved: the browser did not let me save (storage full or blocked).'; return; }
  readLooks();
  S.preset = 'profile'; S.profile = name; save(); fillProfiles(); markPreset();
  $('profNote').textContent = had ? `Profile “${name}” updated.` : `Profile “${name}” saved — pick it in the bar.`;
};
$('profDel').onclick = () => {
  const name = $('profName').value.trim() || S.profile;
  if (!name || !profiles[name]) { $('profNote').textContent = 'No profile of that name.'; return; }
  if (!removeAsset('look', name)) { $('profNote').textContent = 'Not deleted: the browser did not let me save (storage full or blocked).'; return; } readLooks(); if (S.profile === name) S.profile = ''; save(); fillProfiles(); markPreset();
  $('profNote').textContent = `Profile “${name}” deleted.`;
};
for (const [k, p] of Object.entries(LOOK_PRESETS)) {
  const b = el('button', { type: 'button', textContent: p.label, onclick: () => { S.look = { ...LOOK_DEFAULTS, ...pick(p) }; S.preset = k; fillLook(); markPreset(); applyLook(); save(); } });
  b.dataset.k = k; $('presets').append(b);
}
for (const [k, label, mn, mx, st] of SLIDERS) {
  const r = el('input', { type: 'range', id: 'L_' + k, min: mn, max: mx, step: st }), o = el('output', { id: 'L_' + k + 'V' });
  $('sliders').append(el('div', { className: 'row' }, el('span', { textContent: label }), r, o));
  r.addEventListener('input', () => { S.look[k] = +r.value; o.textContent = (+r.value).toFixed(2); S.preset = 'custom'; markPreset(); applyLook(); save(); });
}
function fillLook() {
  for (const [k] of SLIDERS) { $('L_' + k).value = S.look[k]; $('L_' + k + 'V').textContent = (+S.look[k]).toFixed(2); }
  $('tone').value = String(S.look.tone); $('autoExposure').checked = !!S.look.autoExposure;
}
$('tone').onchange = () => { S.look.tone = +$('tone').value; S.preset = 'custom'; markPreset(); applyLook(); save(); };
$('autoExposure').onchange = () => { S.look.autoExposure = $('autoExposure').checked ? 1 : 0; S.preset = 'custom'; markPreset(); applyLook(); save(); };
const bindRange = (id, obj, key, fmt, after) => {
  const r = $(id), o = $(id + 'V'); r.value = obj[key]; if (o) o.textContent = fmt(+r.value);
  r.addEventListener('input', () => { obj[key] = +r.value; if (o) o.textContent = fmt(+r.value); if (after) after(); save(); });
};
bindRange('splitX', { v: 0.5 }, 'v', (v) => Math.round(v * 100) + '%');
bindRange('fov', S, 'fov', (v) => v + '°', () => { camera.fov = S.fov; camera.updateProjectionMatrix(); });
bindRange('scale', S.perf, 'scale', (v) => Math.round(v * 100) + '%', () => look.setScale(S.perf.scale));
$('autoRes').checked = S.perf.autoRes; $('autoRes').onchange = () => { S.perf.autoRes = $('autoRes').checked; if (!S.perf.autoRes) look.setScale(S.perf.scale); save(); };
$('aa').checked = S.perf.aa; $('aa').onchange = () => { S.perf.aa = $('aa').checked; look.setAA(S.perf.aa); save(); };
$('shadows').checked = S.perf.shadows; $('shadows').onchange = () => { S.perf.shadows = $('shadows').checked; stage.sun.castShadow = S.perf.shadows; save(); };
$('copy').onclick = async () => {
  const txt = JSON.stringify({ look: S.look, preset: S.preset }, null, 1);
  try { await navigator.clipboard.writeText(txt); $('copied').textContent = 'Copied.'; } catch { $('copied').textContent = 'Clipboard blocked.'; }
};

// koszt każdego efektu: czas klatki z efektem i bez niego (średnia z ~40 klatek)
const frameLog = [];
const avgMs = async (n = 40) => { const a = frameLog.length; await new Promise((r) => { const w = () => (frameLog.length - a >= n ? r() : requestAnimationFrame(w)); w(); }); return frameLog.slice(-n).reduce((s, x) => s + x, 0) / n; };
$('measure').onclick = () => runMeasure({ button: $('measure'), undo: () => applyLook() }, async () => {
  $('costs').replaceChildren(el('p', { className: 'note', textContent: 'Measuring…' }));
  const base = await avgMs(), rows = [];
  for (const [label, off] of COSTS) {
    look.set(off, 'A'); const ms = await avgMs(); applyLook();
    rows.push(el('div', { className: 'row' }, el('span', { textContent: label }), el('b', { textContent: (base - ms >= 0 ? '+' : '') + (base - ms).toFixed(2) + ' ms' })));
  }
  $('costs').replaceChildren(el('p', { className: 'note', textContent: `All effects: ${base.toFixed(1)} ms a frame. Each row: what that effect adds.` }), ...rows);
}).catch((e) => { if (window.LabLog) window.LabLog.add('error', 'measure: ' + e.message); });

/* ---------------- pętla ---------------- */
const autoRes = new AutoResolution();
function resize() { fitTo(renderer, camera, look); }
addEventListener('resize', resize);
let last = performance.now(), frames = 0, fpsT = last;
function frame(now) {
  const dtMs = Math.max(0, now - last), dt = Math.min(0.05, dtMs / 1000); last = now; frameLog.push(dtMs); if (frameLog.length > 2000) frameLog.splice(0, 1000);
  stage.update(dt, camera);
  if (model && model.update) model.update(dt);
  const c = Math.cos(orbit.pitch);
  orbit.position(camera);
  const minY = stage.heightAt(camera.position.x, camera.position.z) + 1.2; if (camera.position.y < minY) camera.position.y = minY;
  camera.lookAt(orbit.target);
  if (S.perf.autoRes) { const s = autoRes.update(dtMs); if (s !== look.scale) { look.setScale(s); $('scale').value = s; $('scaleV').textContent = Math.round(s * 100) + '%'; } }
  look.split = $('splitOn').checked ? +$('splitX').value : 0;
  $('split').hidden = !look.split; if (look.split) $('split').style.left = (look.split * 100) + '%';
  look.sun(camera, stage.sunDir);
  window.LabPerf.begin(renderer);
  look.render(scene, camera);
  window.LabPerf.end(renderer);   // the Performance window and the bottom bar (ui/shell/labwin.js)
  requestAnimationFrame(frame);
}
fillProfiles(); if (S.profile) $('profName').value = S.profile;
fillLook(); markPreset(); applyLook();
look.setScale(S.perf.scale); look.setAA(S.perf.aa); stage.sun.castShadow = S.perf.shadows; camera.fov = S.fov;
resize(); loadScene(S.scene); applyLight();
window.__filters = { S, stage, look, orbit, camera, scene, loadScene, applyLight, SCENES };
requestAnimationFrame(frame);
