// Cave Lab: CaveKit's caves (js/models/caves/cavekit.js) from a seed — the shape (passages, chambers, drip stones,
// rubble, lakes) on the left, the rock (limestone, granite, sandstone, basalt; wet or dry; relief) and the light on the right:
// a flashlight in the hand and a lantern, so you can see how each rock answers a narrow beam and a warm glow.
// Inside: a free camera (js/labkit/freecam.js); Overview: the whole cave from outside, turned on an orbit.
import * as THREE from '../../../vendor/three/three.module.js';
import { OrbitControls } from '../../../vendor/three/addons/controls/OrbitControls.js';
import { buildCave, setRock, ROCKS, CAVE_DEFAULTS } from '../../models/caves/cavekit.js';
import { FreeCam } from '../../labkit/freecam.js';
import { LookPipeline, LOOK_PRESETS } from '../../render/sea/look.js';
import { listAssets, getAsset, saveAsset, removeAsset, onAssetsChange } from '../../scene/assets.js';
import { fitTo } from '../shared/view.js';   // widok w wolnym środku (js/labs/shared/view.js)
import { loadState, rangeChoices, pick, wholeOf } from '../shared/saved.js';
import { createRenderer } from '../../render/renderer.js';
// the 3D view's box (ui/shell/windows.js, LabView): the free middle between the panels, or the whole window

const $ = (id) => document.getElementById(id);
const el = (tag, props = {}) => Object.assign(document.createElement(tag), props);
const KEY = 'gameLab.caves.v1';
// zapisane ustawienia: tylko znane klucze, swojego typu i w zakresach suwaków (js/labs/shared/saved.js)
const DEF = { ...CAVE_DEFAULTS, view: 'inside', torch: true, torchPow: 1.4, torchAng: 26, lamp: false, lampPow: 1, ambient: 0.06, exposure: 1.2, savedAs: '' };
const CHOICES = { ...rangeChoices(Object.keys(DEF)), rock: Object.keys(ROCKS), seed: (v) => Number.isInteger(v) && v >= 1, view: ['inside', 'overview'] };
const S = loadState(KEY, DEF, CHOICES);
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* private mode */ } };

/* ---------------- renderer, camera, light ---------------- */
const renderer = createRenderer({ antialias: false, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
$('view').append(renderer.domElement);
const scene = new THREE.Scene(); scene.background = new THREE.Color(0x020203);
const camera = new THREE.PerspectiveCamera(70, 1, 0.05, 2000); scene.add(camera);
const look = new LookPipeline(renderer); look.set({ ...LOOK_PRESETS.clean, vignette: 0.35, grain: 0.2 });
const free = new FreeCam(camera, renderer.domElement, { speed: 4 });
const orbit = new OrbitControls(camera, renderer.domElement); orbit.enableDamping = true; orbit.enabled = false;

// the flashlight: held a little right of and below the eye, so its shadows show; its beam follows the view
const torch = new THREE.SpotLight(0xfff1dc, 1, 60, 0.4, 0.45, 2); torch.castShadow = true;
torch.shadow.mapSize.set(1024, 1024); torch.shadow.bias = -0.0005; torch.shadow.camera.near = 0.1;
torch.position.set(0.25, -0.22, 0); camera.add(torch); torch.target.position.set(0, 0, -5); camera.add(torch.target);
// the lantern: warm, all around, hanging a little ahead of the eye
const lamp = new THREE.PointLight(0xffb066, 1, 25, 2); lamp.position.set(-0.3, -0.35, -0.6); camera.add(lamp);
const ambient = new THREE.HemisphereLight(0xb8c4d8, 0x2a2420, 0.1); scene.add(ambient);
const sunOver = new THREE.DirectionalLight(0xffffff, 1.1); sunOver.position.set(60, 120, 40); scene.add(sunOver);   // overview only

let cave = null;
// keep — the camera stays (a loaded cave), unless it would end up inside the rock
function build(keep = false, o = S) {
  const next = buildCave(o);   // the new one first: a failed build leaves the previous cave in place
  if (cave) { scene.remove(cave.group); cave.dispose(); }
  cave = next; scene.add(cave.group);
  const st = cave.stats;
  $('caveSub').textContent = `seed ${o.seed} · ${ROCKS[o.rock].name}`;
  window.LabPerf.model(cave.group, st.ms);   // the Performance window's Model (ui/shell/labwin.js)
  $('caveStats').replaceChildren(...[['Drip stones and rocks', st.formations], ['Lakes', st.lakes], ['Grid', `${st.grid} · ${st.cell.toFixed(2)} m`]]
    .flatMap(([a, b]) => [el('span', { textContent: a }), el('b', { textContent: String(b) })]));
  const stay = keep && (S.view !== 'inside' || inOpen(camera.position));
  applyView(!stay, stay);
}
// is the point in the open part of the cave: the walls face inwards, so the nearest one seen from inside shows its front
const probe = new THREE.Raycaster();
function inOpen(p) {
  const m = cave.wall.material, side = m.side; m.side = THREE.DoubleSide; cave.wall.updateMatrixWorld();
  try { return [[0, 1, 0], [0, -1, 0], [1, 0, 0]].every((d) => { probe.set(p, new THREE.Vector3(...d)); const h = probe.intersectObject(cave.wall, false)[0]; return !!h && h.face.normal.dot(probe.ray.direction) < 0; }); } finally { m.side = side; }
}
// a new cave takes a second or two: the loading card meanwhile (ui/shell/loader.js), once the sliders have stopped
let waitT = 0, order = 0;
// next — the description to build (a loaded cave); it replaces the state only when its cave stands. → a promise: true — the cave is in place, false — a newer request took over
const buildNow = (keep = false, next = null) => { clearTimeout(waitT); const no = ++order; return window.LabLoad.run('Generating the cave…', async (step) => { await step('Carving the passages and chambers', 0.3); if (no !== order) return false; build(keep, next ? { ...S, ...next } : S); $('status').textContent = ''; return true; }); };
const rebuild = () => { clearTimeout(waitT); $('status').textContent = 'generating…'; waitT = setTimeout(() => buildNow().catch((e) => { $('status').textContent = e.message; }), 250); };

function applyLight() {
  const inside = S.view === 'inside';
  torch.visible = inside && S.torch; torch.intensity = S.torchPow * 40 * Math.PI; torch.angle = S.torchAng * Math.PI / 180;
  lamp.visible = inside && S.lamp; lamp.intensity = S.lampPow * 6 * Math.PI;
  ambient.intensity = (inside ? S.ambient : 0.25) * Math.PI;
  sunOver.visible = !inside;
  look.set({ exposure: S.exposure });
}
function applyView(fresh, stay = false) {   // stay — nothing moves the camera
  const inside = S.view === 'inside';
  [...$('views').children].forEach((b) => b.classList.toggle('on', b.dataset.v === S.view));
  if (cave) for (const m of [cave.wall, cave.extra]) if (m) { m.material.side = inside ? THREE.FrontSide : THREE.DoubleSide; m.material.needsUpdate = true; }
  free.enabled = inside; orbit.enabled = !inside;
  if (inside && cave && !stay && (fresh || !free.placed)) {
    free.place(cave.spawn, 0, 0); free.lookAt(cave.nodes[Math.min(2, cave.nodes.length - 1)]); free.placed = true;
  }
  if (!inside && cave && !stay) {
    const c = cave.bounds.getCenter(new THREE.Vector3()), r = cave.bounds.getSize(new THREE.Vector3()).length();
    orbit.target.copy(c); camera.position.copy(c).add(new THREE.Vector3(0.6, 0.7, 0.8).multiplyScalar(r * 0.8)); orbit.update();
  }
  applyLight();
}
$('views').replaceChildren(...[['inside', 'Inside'], ['overview', 'Overview']].map(([v, t]) => { const b = el('button', { type: 'button', textContent: t }); b.dataset.v = v; b.onclick = () => { S.view = v; save(); applyView(false); }; return b; }));

/* ---------------- the controls ---------------- */
const fix = (d) => (v) => (+v).toFixed(d);
const SHAPE = { length: [(v) => `${v} m`], branches: [fix(0)], width: [(v) => `${v} m`], winding: [fix(2)], chambers: [fix(0)], rough: [fix(2)],
  cell: [(v) => `${(+v).toFixed(2)} m`], drips: [fix(1)], rubble: [fix(1)], lakes: [fix(2)], lava: [fix(2)] };
for (const [k, [fmt]] of Object.entries(SHAPE)) {
  const r = $(k), o = $(k + 'V'); r.value = S[k]; o.textContent = fmt(r.value);
  r.addEventListener('input', () => { S[k] = +r.value; o.textContent = fmt(r.value); save(); rebuild(); });
}
const LIGHT = { wet: [fix(2), true], relief: [fix(1), true], torchPow: [fix(2)], torchAng: [(v) => `${v}°`], lampPow: [fix(2)], ambient: [fix(2)], exposure: [fix(2)] };
for (const [k, [fmt, rock]] of Object.entries(LIGHT)) {
  const r = $(k), o = $(k + 'V'); r.value = S[k]; o.textContent = fmt(r.value);
  r.addEventListener('input', () => { S[k] = +r.value; o.textContent = fmt(r.value); save(); if (rock) repaint(); else applyLight(); });
}
const repaint = (() => { let t = 0; return () => { clearTimeout(t); t = setTimeout(() => { if (cave) { setRock(cave, S.rock, S); applyView(false); } }, 120); }; })();
$('rock').replaceChildren(...Object.entries(ROCKS).map(([id, r]) => el('option', { value: id, textContent: r.name })));
$('rock').value = S.rock; $('rockNote').textContent = ROCKS[S.rock].note;
$('rock').onchange = () => { S.rock = $('rock').value; $('rockNote').textContent = ROCKS[S.rock].note; $('caveSub').textContent = `seed ${S.seed} · ${ROCKS[S.rock].name}`; save(); repaint(); };
for (const k of ['torch', 'lamp']) { $(k).checked = S[k]; $(k).onchange = () => { S[k] = $(k).checked; save(); applyLight(); }; }
$('seed').value = S.seed; $('seed').onchange = () => { S.seed = wholeOf($('seed'), S.seed); save(); rebuild(); };
$('another').onclick = () => { S.seed = 1 + Math.floor(Math.random() * 99998); $('seed').value = S.seed; save(); rebuild(); };

/* ---------------- save under a name: the "cave" asset (js/scene/assets.js) for the scene editor ---------------- */
const CAVE_KEYS = Object.keys(CAVE_DEFAULTS);
function fillSaved() {
  const names = listAssets('cave'), s = $('savedSel');
  s.replaceChildren(new Option(names.length ? '—' : 'none yet', ''), ...names.map((n) => new Option(n, n)));
  s.value = names.includes(S.savedAs || '') ? S.savedAs : '';
}
function saveCave(n) {
  if (n != null && typeof n !== 'string') throw new Error('the name is a text'); n = String(n || '').trim(); if (!n) throw new Error('give the cave a name');
  if (!saveAsset('cave', n, Object.fromEntries(CAVE_KEYS.map((k) => [k, S[k]])))) throw new Error('the browser did not let me save'); S.savedAs = n; save(); fillSaved(); return n;
}
// the controls from the state (after loading a saved cave): sliders, the rock, the seed, the lights
function showControls() {
  for (const [k, [fmt]] of Object.entries({ ...SHAPE, ...LIGHT })) { $(k).value = S[k]; $(k + 'V').textContent = fmt($(k).value); }
  $('rock').value = S.rock; $('rockNote').textContent = ROCKS[S.rock].note; $('seed').value = S.seed;
  $('caveSub').textContent = `seed ${S.seed} · ${ROCKS[S.rock].name}`;
  for (const k of ['torch', 'lamp']) $(k).checked = S[k];
}
// a saved cave in place: the controls, the cave and the light from the loaded values (the camera stays)
function loadCave(n) {
  if (typeof n !== 'string') throw new Error('load: the name is a text'); const a = getAsset('cave', n); if (!a || typeof a !== 'object') throw new Error(`no saved cave "${n}"`);
  // tylko poprawne pola (typ, zakres suwaka, znana skała) — zły zapis nie zmienia jaskini ani stanu; brak pola — domyślne
  const next = { ...CAVE_DEFAULTS }, only = Object.fromEntries(CAVE_KEYS.filter((k) => Object.hasOwn(a, k)).map((k) => [k, a[k]]));
  const bad = pick(next, CAVE_DEFAULTS, only, CHOICES);
  if (bad.length) throw new Error(`saved cave "${n}" has bad fields: ${bad.join(', ')}`);
  return buildNow(true, next).then((ok) => {
    if (!ok) throw new Error('load: replaced by a newer cave before it was built');
    Object.assign(S, next); S.savedAs = n; save(); showControls(); fillSaved(); $('saveName').value = n; applyLight();
  });
}
$('saveName').value = S.savedAs || '';
$('saveCave').onclick = () => { try { $('status').textContent = `Saved: ${saveCave($('saveName').value)} (asset "cave").`; } catch (e) { $('status').textContent = e.message; } };
$('delCave').onclick = () => { const n = $('savedSel').value; if (!n) { $('status').textContent = 'Pick a saved cave first.'; return; } if (!removeAsset('cave', n)) { $('status').textContent = 'Not deleted: the browser did not let me save (storage full or blocked).'; return; } if (S.savedAs === n) S.savedAs = ''; save(); fillSaved(); $('status').textContent = `Deleted: ${n}.`; };
$('savedSel').onchange = () => { const n = $('savedSel').value; if (n) try { loadCave(n).catch((e) => { $('status').textContent = e.message; }); } catch (e) { $('status').textContent = e.message; } };
onAssetsChange(fillSaved); fillSaved();
// for AI: CaveApi.save(name) — the "cave" asset; load(name) → a promise (the cave is in place), saved(), get()
window.CaveApi = { save: (n) => ({ saved: saveCave(n) }), load: (n) => loadCave(n).then(() => ({ loaded: n })), saved: () => listAssets('cave'), get: () => Object.fromEntries(CAVE_KEYS.map((k) => [k, S[k]])) };

/* ---------------- loop ---------------- */
function resize() { fitTo(renderer, camera, look); }
addEventListener('resize', resize);
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, Math.max(0, now - last) / 1000); last = now;
  if (S.view === 'inside') free.update(dt); else orbit.update();
  window.LabPerf.begin(renderer);
  look.render(scene, camera);
  window.LabPerf.end(renderer);   // the Performance window and the bottom bar (ui/shell/labwin.js)
  requestAnimationFrame(frame);
}
resize();
requestAnimationFrame(() => setTimeout(async () => {   // the cave takes a moment: the loading card shows it (ui/shell/loader.js)
  await window.LabLoad.step('Carving the passages and chambers', 0.6);
  build();
  window.LabLoad.done();
  window.__caves = { S, get cave() { return cave; }, build, free, camera, scene };
  requestAnimationFrame(frame);
}, 30));
