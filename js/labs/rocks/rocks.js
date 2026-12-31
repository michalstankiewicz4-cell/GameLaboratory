// Rocks Lab: RockKit's rocks (js/models/rocks/rockkit.js) on a patch of ground under the SkyKit sky — one rock
// (kind, shape, seed, size, detail, moss, lichen; its size, volume and mass) or a boulder field with scree (many small
// stones, few large ones). A rock saved under a name is the "rock" asset for the scene editor. For an AI: RocksApi.
import * as THREE from '../../../vendor/three/three.module.js';
import { WEATHER } from '../../envs/sky/skykit.js';
import { createStage } from '../../scene/stage.js';
import { LookPipeline, LOOK_PRESETS } from '../../render/sea/look.js';
import { ROCK_KINDS, ROCK_SHAPES, ROCK_DEFAULTS, rockGeometry, rockMaterial, rockInfo } from '../../models/rocks/rockkit.js';
import { listAssets, getAsset, saveAsset, removeAsset } from '../../scene/assets.js';
import { attachWeatherCycle } from '../shared/weather-cycle-ui.js';
import { createOrbit } from '../shared/orbit.js';
import { viewSize as VS, fitTo } from '../shared/view.js';   // widok w wolnym środku (js/labs/shared/view.js)
import { onGestureEnd } from '../../core/gesture.js';
import { disposeObject } from '../../render/dispose.js';
import { loadState, pick, rangeChoices, ownKey, wholeOf } from '../shared/saved.js';
// the 3D view's box (ui/shell/windows.js, LabView): the free middle between the panels, or the whole window

const $ = (id) => document.getElementById(id);
const el = (tag, props = {}, ...kids) => { const e = document.createElement(tag); Object.assign(e, props); kids.forEach((k) => e.append(k)); return e; };
const KEY = 'gameLab.rocks.v1';
const ROCK_KEYS = Object.keys(ROCK_DEFAULTS);
// zapisane ustawienia i zapisana skała: tylko znane pola, liczby w granicach pól strony, wybory z list
// (js/labs/shared/saved.js) — zła wartość zostaje domyślna (zła liczba dawała bryłę z NaN)
const S_DEF = { mode: 'specimen', ...ROCK_DEFAULTS, wire: false, fDensity: 1, fMax: 3, fScree: 1, fSeed: 5, weather: 'fair', sunEl: 32, sunAz: 210 };
const CHOICES = { ...rangeChoices(['seed', 'size', 'detail', 'moss', 'lichen', 'fDensity', 'fMax', 'fScree', 'fSeed', 'sunEl', 'sunAz']),
  mode: ['specimen', 'field'], kind: ownKey(ROCK_KINDS), shape: ownKey(ROCK_SHAPES), weather: ownKey(WEATHER) };
const S = loadState(KEY, S_DEF, CHOICES);
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* private mode */ } };
const status = (t) => { $('status').textContent = t || ''; };
const spec = () => Object.fromEntries(ROCK_KEYS.map((k) => [k, S[k]]));

/* ---------------- renderer, sky, light ---------------- */
const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
$('view').append(renderer.domElement);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(40, 1, 0.02, 8000);
const look = new LookPipeline(renderer); look.set(LOOK_PRESETS.clean);
// wspólna scena bazowa laboratoriów (js/scene/stage.js): niebo SkyKit, światło z pogodą, mgła, płaski grunt
const stage = createStage(renderer, scene, { skyRadius: 4000 });
stage.setSurface('land', 0);
const sun = stage.sun; sun.shadow.normalBias = 0.006;   // kaskady sceny bazowej; zasięg — shadow.camera.far
let wxNow = null;
function updateSky() {
  const w = wxNow || WEATHER[S.weather] || WEATHER.fair;
  const L = stage.setLight({ ...w, weather: S.weather, sunEl: S.sunEl, sunAz: S.sunAz, moon: 0.8 });
  sun.userData.dir = L.sunDir.clone();
  look.sunVisible = Math.max(0, 1 - w.coverage * (0.4 + w.density * 0.6)) * L.sunSeen;
  look.set({ exposure: LOOK_PRESETS.clean.exposure * (1 + 2.6 * (1 - L.day)) });
}

/* ---------------- one rock, or a field ---------------- */
const holder = new THREE.Group(); scene.add(holder);
let shown = { tris: 0, size: [1, 1, 1], info: null, ms: 0, count: 0 };
// geometrie i bufory instancji pola (materiały RockKit — wspólne, zostają)
function clearHolder() { holder.traverse((o) => { if (o.isMesh && o.geometry) o.geometry.dispose(); if (o.isInstancedMesh) o.dispose(); }); holder.clear(); }
function wire(m) { m.wireframe = S.wire; return m; }
// the builders fill a new group `to`; it takes the place of the old one only when it is whole
function buildSpecimen(to) {
  const t0 = performance.now(), g = rockGeometry(spec()), mesh = new THREE.Mesh(g, wire(rockMaterial(S.kind)));
  mesh.castShadow = mesh.receiveShadow = true; to.add(mesh);
  return { tris: g.index.count / 3, size: g.userData.size, info: rockInfo(spec(), g), ms: performance.now() - t0, count: 1 };
}
// a boulder field: sizes from a power law (many small, few large), scree in drifts around the boulders; 8 variants of
// each shape drawn instanced, and no two stones alike: each is stretched along its own axes, leans a little and gets
// its own shade (instance colour)
function buildField(to) {
  const t0 = performance.now();
  let s = (S.fSeed | 0) * 7 + 1; const r = () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
  const R = 40, shapes = ['boulder', 'block', 'slab'], V = 8;
  const variants = shapes.flatMap((shape) => Array.from({ length: V }, (_, i) => ({ shape, g: rockGeometry({ ...spec(), shape, size: 1, seed: S.seed * 31 + i * 7 + shape.length }) })));
  const pebbles = Array.from({ length: V }, (_, i) => rockGeometry({ ...spec(), shape: i % 3 ? 'pebble' : 'block', size: 1, detail: 0.75, seed: S.seed * 17 + i }));
  const place = []; // [geometry index, x, z, size, yaw]
  const nBig = Math.round(70 * S.fDensity);
  for (let i = 0; i < nBig; i++) {
    const a = r() * 6.283, d = Math.sqrt(r()) * R, sz = Math.max(0.25, S.fMax * Math.pow(r(), 2.6));   // power law: few large
    place.push([Math.floor(r() * variants.length), Math.cos(a) * d, Math.sin(a) * d, sz, r() * 6.283, false]);
  }
  const nScree = Math.round(900 * S.fScree);
  for (let i = 0; i < nScree; i++) {
    const host = place[Math.floor(r() * Math.max(1, nBig))];   // scree gathers around and below the boulders
    const a = r() * 6.283, d = (host ? host[3] * (0.6 + r() * 1.8) : Math.sqrt(r()) * R) ;
    const x = (host ? host[1] : 0) + Math.cos(a) * d, z = (host ? host[2] : 0) + Math.sin(a) * d;
    place.push([Math.floor(r() * pebbles.length), x, z, 0.05 + 0.3 * Math.pow(r(), 2), r() * 6.283, true]);
  }
  const groups = new Map(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Qt = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), A = new THREE.Vector3(), P = new THREE.Vector3(), Sc = new THREE.Vector3(), C = new THREE.Color();
  for (const p of place) { const key = (p[5] ? 'p' : 'v') + p[0]; if (!groups.has(key)) groups.set(key, []); groups.get(key).push(p); }
  let tris = 0;
  for (const [key, list] of groups) {
    const g = key[0] === 'p' ? pebbles[+key.slice(1)] : variants[+key.slice(1)].g;
    const im = new THREE.InstancedMesh(g, wire(rockMaterial(S.kind)), list.length);
    list.forEach((p, i) => {
      // its own proportions (±25 %), a lean (up to ~10°, pebbles more), its own shade (±12 %, slightly warmer or cooler)
      const lean = (p[5] ? 0.5 : 0.18) * r();
      Q.setFromAxisAngle(Y, p[4]); Qt.setFromAxisAngle(A.set(Math.cos(p[4] * 3.1), 0, Math.sin(p[4] * 3.1)), lean); Q.premultiply(Qt);
      Sc.set(p[3] * (0.78 + r() * 0.44), p[3] * (0.72 + r() * 0.5), p[3] * (0.78 + r() * 0.44));
      M.compose(P.set(p[1], -lean * p[3] * 0.15, p[2]), Q, Sc); im.setMatrixAt(i, M);
      const v = 0.88 + r() * 0.24, w = (r() - 0.5) * 0.08; im.setColorAt(i, C.setRGB(v * (1 + w), v, v * (1 - w)));
    });
    im.castShadow = im.receiveShadow = true; to.add(im);
    tris += g.index.count / 3 * list.length;
  }
  return { tris, size: [2 * R, S.fMax, 2 * R], info: null, ms: performance.now() - t0, count: place.length };
}
// → true, or false when the build failed: then the rock on the stage, its numbers and the saved settings stay as they were
const BUILT = ['mode', 'wire', ...ROCK_KEYS, ...Object.keys(S_DEF).filter((k) => /^f[A-Z]/.test(k))];   // settings the build uses
let built = null, failed = null;
function rebuild(reframe) {
  const next = new THREE.Group(); let made; failed = null;
  try { made = S.mode === 'field' ? buildField(next) : buildSpecimen(next); } catch (e) { disposeObject(next, { materials: false }); failed = e; status(e.message); console.error(e); if (built) { Object.assign(S, built); showControls(); } return false; }
  clearHolder(); holder.add(...next.children); shown = made; built = Object.fromEntries(BUILT.map((k) => [k, S[k]])); status('');
  window.LabPerf.model(holder, shown.ms);
  info();
  if (reframe) frameCam();
  save(); return true;
}
function info() {
  const K = ROCK_KINDS[S.kind], SH = ROCK_SHAPES[S.shape];
  $('rkName').textContent = S.mode === 'field' ? `${K.name} boulder field` : `${K.name} · ${SH.name.toLowerCase()}`;
  $('rkNote').textContent = K.note;
  const m = (v) => (v < 1 ? `${Math.round(v * 100)} cm` : `${v.toFixed(2)} m`), kg = (v) => (v < 1000 ? `${Math.round(v)} kg` : `${(v / 1000).toFixed(1)} t`);
  const rows = S.mode === 'field'
    ? [['Stones', shown.count.toLocaleString('en')], ['Triangles', Math.round(shown.tris).toLocaleString('en')], ['Built in', `${Math.round(shown.ms)} ms`]]
    : [['Size', shown.size.map(m).join(' × ')], ['Volume', `${shown.info.volume.toFixed(shown.info.volume < 1 ? 3 : 2)} m³`], ['Mass', kg(shown.info.mass)],
      ['Density', `${shown.info.density} kg/m³`], ['Buried', m(shown.info.buried)], ['Triangles', shown.tris.toLocaleString('en')], ['Built in', `${Math.round(shown.ms)} ms`]];
  $('rkStats').replaceChildren(...rows.flatMap(([a, b]) => [el('span', { textContent: a }), el('b', { textContent: String(b) })]));
}

/* ---------------- camera: orbit ---------------- */
const orbit = createOrbit({ target: new THREE.Vector3(0, 0.5, 0), dist: 5, yaw: 0.75, pitch: 0.3 , pitchMin: -0.02, pitchMax: 1.5, distMin: 0.15, distMax: 300, rot: 0.005, tilt: 0.004, zoom: 0.0011 });
function frameCam() {
  const r = S.mode === 'field' ? 30 : Math.max(...shown.size);
  orbit.target.set(0, S.mode === 'field' ? 0.5 : shown.size[1] * 0.4, 0); orbit.dist = S.mode === 'field' ? 55 : Math.max(0.4, r * 2.4);
  camera.near = Math.max(0.005, r / 400); camera.updateProjectionMatrix();
  const s = Math.max(2, r * 1.6);
  Object.assign(sun.shadow.camera, { left: -s, right: s, top: s, bottom: -s, near: 0.1, far: s * 12 }); sun.shadow.camera.updateProjectionMatrix();
}
const CAMS = { Orbit: { yaw: 0.75, pitch: 0.3 }, Low: { yaw: 0.4, pitch: 0.06 }, Side: { yaw: Math.PI / 2, pitch: 0.12 }, 'From above': { yaw: 0.3, pitch: 1.35 } };
$('cams').replaceChildren(...Object.entries(CAMS).map(([k, v]) => { const b = el('button', { type: 'button', textContent: k }); b.onclick = () => Object.assign(orbit, v); return b; }));
const cv = renderer.domElement; let drag = null;
cv.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, y: e.clientY }; cv.setPointerCapture(e.pointerId); });
cv.addEventListener('pointermove', (e) => { if (!drag) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag = { x: e.clientX, y: e.clientY };
  orbit.rotate(dx, dy); });
onGestureEnd(cv, () => { drag = null; });   // koniec gestu także przy anulowaniu
cv.addEventListener('wheel', (e) => { e.preventDefault(); orbit.zoomBy(e.deltaY); }, { passive: false });

/* ---------------- panels ---------------- */
const MODES = { specimen: 'Specimen', field: 'Field' };
const showMode = () => { [...$('modes').children].forEach((b) => b.classList.toggle('on', b.dataset.m === S.mode)); $('shape').disabled = S.mode === 'field'; };
function setMode(m) { S.mode = Object.hasOwn(MODES, m) ? m : 'specimen'; showMode(); return rebuild(true); }
// the controls from the state
function showControls() {
  showMode(); $('kind').value = S.kind; $('shape').value = S.shape; $('seed').value = S.seed; $('fSeed').value = S.fSeed; $('wire').checked = S.wire;
  for (const [k, f] of Object.entries(fmt)) { $(k).value = S[k]; $(k + 'V').textContent = f(S[k]); }
}
// new values in one step: the state and the controls, then the build; a failed build throws and leaves everything as before
function take(v, mode) { Object.assign(S, v); showControls(); if (!(S.mode !== mode ? setMode(mode) : rebuild(true))) throw failed; }
$('modes').replaceChildren(...Object.entries(MODES).map(([k, v]) => { const b = el('button', { type: 'button', textContent: v }); b.dataset.m = k; b.onclick = () => setMode(k); return b; }));
$('kind').replaceChildren(...Object.entries(ROCK_KINDS).map(([k, v]) => el('option', { value: k, textContent: v.name })));
$('shape').replaceChildren(...Object.entries(ROCK_SHAPES).map(([k, v]) => el('option', { value: k, textContent: v.name })));
$('kind').value = S.kind; $('shape').value = S.shape;
$('kind').onchange = () => { S.kind = $('kind').value; rebuild(false); };
$('shape').onchange = () => { S.shape = $('shape').value; rebuild(true); };
$('seed').value = S.seed; $('seed').onchange = () => { S.seed = wholeOf($('seed'), S.seed); rebuild(false); };
$('another').onclick = () => { S.seed = 1 + Math.floor(Math.random() * 99998); $('seed').value = S.seed; rebuild(false); };
const fmt = { size: (v) => (v < 1 ? `${Math.round(v * 100)} cm` : `${(+v).toFixed(2)} m`), detail: (v) => `× ${(+v).toFixed(2)}`, moss: (v) => `${Math.round(v * 100)} %`, lichen: (v) => `${Math.round(v * 100)} %`,
  fDensity: (v) => `${Math.round(v * 100)} %`, fMax: (v) => `${(+v).toFixed(2)} m`, fScree: (v) => `${Math.round(v * 100)} %` };
for (const [k, f] of Object.entries(fmt)) {
  $(k).value = S[k]; $(k + 'V').textContent = f(S[k]);
  $(k).oninput = () => { S[k] = +$(k).value; $(k + 'V').textContent = f(S[k]); };
  $(k).onchange = () => rebuild(k === 'size' || k === 'fMax');
}
$('fSeed').value = S.fSeed; $('fSeed').onchange = () => { S.fSeed = wholeOf($('fSeed'), S.fSeed); rebuild(false); };
$('wire').checked = S.wire; $('wire').onchange = () => { S.wire = $('wire').checked; rebuild(false); };
$('weather').replaceChildren(...Object.entries(WEATHER).map(([k, w]) => el('option', { value: k, textContent: w.label || k })));
$('weather').value = S.weather; $('weather').onchange = () => { wxNow = null; S.weather = $('weather').value; updateSky(); save(); };
attachWeatherCycle({ select: $('weather'), apply: (p) => { wxNow = p; updateSky(); }, every: 0.5 });
for (const [k, u] of [['sunEl', '°'], ['sunAz', '°']]) {
  $(k).value = S[k]; $(k + 'V').textContent = S[k] + u;
  $(k).oninput = () => { S[k] = +$(k).value; $(k + 'V').textContent = S[k] + u; updateSky(); save(); };
}

/* ---------------- saved rocks: the "rock" asset ---------------- */
function fillSaved() {
  const names = listAssets('rock');
  $('savedSel').replaceChildren(el('option', { value: '', textContent: names.length ? '—' : 'none yet' }), ...names.map((n) => el('option', { value: n, textContent: n })));
}
function saveRock(n) { if (n != null && typeof n !== 'string') throw new Error('the name is a text'); n = String(n || '').trim(); if (!n) throw new Error('give the rock a name'); if (!saveAsset('rock', n, spec())) throw new Error('the browser did not let me save'); fillSaved(); $('savedSel').value = n; return n; }
function loadRock(n) {
  if (typeof n !== 'string') throw new Error('load: the name is a text'); const a = getAsset('rock', n); if (!a) throw new Error(`no saved rock "${n}"`);
  // na kopii: brak pola — wartość domyślna (nie z oglądanej próbki), złe pole — zapis odrzucony w całości
  const next = { ...ROCK_DEFAULTS }, bad = pick(next, S_DEF, Object.fromEntries(ROCK_KEYS.filter((k) => a[k] != null).map((k) => [k, a[k]])), CHOICES);
  if (bad.length) throw new Error(`saved rock "${n}" has bad fields: ${bad.join(', ')}`);
  take(next, 'specimen');
  return spec();
}
$('saveRock').onclick = () => { try { status(`Saved "${saveRock($('saveName').value)}".`); } catch (e) { status(e.message); } };
$('delRock').onclick = () => { const n = $('savedSel').value; if (!n) return; if (!removeAsset('rock', n)) { status('Not deleted: the browser did not let me save (storage full or blocked).'); return; } fillSaved(); status(`Deleted "${n}".`); };
$('savedSel').onchange = () => { const n = $('savedSel').value; if (n) try { loadRock(n); $('saveName').value = n; } catch (e) { status(e.message); } };
fillSaved();

/* ---------------- rocks for a scene's terrain: the "rocks" asset (js/models/rocks/rockfield.js) ---------------- */
const fieldOf = () => ({ density: S.fDensity, max: S.fMax, scree: S.fScree, moss: S.moss, lichen: S.lichen, seed: S.fSeed, radius: 600 });
function fillFields() {
  const names = listAssets('rocks');
  $('fieldSel').replaceChildren(el('option', { value: '', textContent: names.length ? '—' : 'none yet' }), ...names.map((n) => el('option', { value: n, textContent: n })));
}
function saveField(n) { if (n != null && typeof n !== 'string') throw new Error('the name is a text'); n = String(n || '').trim(); if (!n) throw new Error('give the rocks a name'); if (!saveAsset('rocks', n, fieldOf())) throw new Error('the browser did not let me save'); fillFields(); $('fieldSel').value = n; return n; }
function loadField(n) {
  if (typeof n !== 'string') throw new Error('load: the name is a text'); const a = getAsset('rocks', n); if (!a) throw new Error(`no saved rocks "${n}"`);
  const map = { density: 'fDensity', max: 'fMax', scree: 'fScree', moss: 'moss', lichen: 'lichen', seed: 'fSeed' };
  // jak pojedyncza skała: brak pola — wartość domyślna, złe pole — zapis odrzucony w całości (wynik nie zależy od tego, co było otwarte)
  const next = Object.fromEntries(Object.values(map).map((k) => [k, S_DEF[k]])), bad = pick(next, S_DEF, Object.fromEntries(Object.entries(map).filter(([k]) => a[k] != null).map(([k, sk]) => [sk, a[k]])), CHOICES);
  if (bad.length) throw new Error(`saved rocks "${n}" have bad fields: ${bad.join(', ')}`);
  take(next, 'field');
  return fieldOf();
}
$('saveField').onclick = () => { try { status(`Saved "${saveField($('fieldName').value)}".`); } catch (e) { status(e.message); } };
$('delField').onclick = () => { const n = $('fieldSel').value; if (!n) return; if (!removeAsset('rocks', n)) { status('Not deleted: the browser did not let me save (storage full or blocked).'); return; } fillFields(); status(`Deleted "${n}".`); };
$('fieldSel').onchange = () => { const n = $('fieldSel').value; if (n) try { loadField(n); $('fieldName').value = n; } catch (e) { status(e.message); } };
fillFields();

/* ---------------- loop ---------------- */
function resize() { fitTo(renderer, camera, look); }
addEventListener('resize', resize);
let lastT = performance.now();
function frame(now = performance.now()) {
  const dt = Math.min(0.1, Math.max(0, now - lastT) / 1000); lastT = now;
  const c = Math.cos(orbit.pitch);
  orbit.position(camera);
  camera.position.y = Math.max(0.03, camera.position.y); camera.lookAt(orbit.target);
  const d = sun.userData.dir || new THREE.Vector3(0.4, 0.8, 0.3), r = Math.max(4, orbit.dist * 2);
  sun.position.copy(orbit.target).addScaledVector(d, r * 2); sun.target.position.copy(orbit.target);
  stage.update(dt, camera);   // niebo za kamerą, mgła, mapa otoczenia z nieba
  window.LabPerf.begin(renderer);
  look.render(scene, camera);
  window.LabPerf.end(renderer);
  requestAnimationFrame(frame);
}

/* ---------------- for an AI ---------------- */
// RocksApi.make(spec) → the rock's data (size, volume, mass…); field({ density, max, scree, seed }); kinds, shapes;
// save(name) → the "rock" asset, load(name), saved(), get(); saveField(name) → the "rocks" asset (rocks on a scene's
// terrain), loadField(name), fields()
// wartość z API w zakresie suwaka strony (ten sam zakres co w oknie); rodzaj i kształt — ze słowników; inaczej błąd
function apiValue(k, v, slider = k) {
  if (k === 'kind') { if (typeof v !== 'string' || !Object.hasOwn(ROCK_KINDS, v)) throw new Error(`kind: one of ${Object.keys(ROCK_KINDS).join(', ')}`); return v; }
  if (k === 'shape') { if (typeof v !== 'string' || !Object.hasOwn(ROCK_SHAPES, v)) throw new Error(`shape: one of ${Object.keys(ROCK_SHAPES).join(', ')}`); return v; }
  const x = typeof v === 'number' || typeof v === 'string' ? +v : NaN; if (!Number.isFinite(x)) throw new Error(`${k}: a number`);
  if (k === 'seed' || k === 'fSeed') return Math.max(1, Math.round(x));
  const e = $(slider); if (e && e.type === 'range' && (x < +e.min || x > +e.max)) throw new Error(`${k}: ${e.min} … ${e.max}`);
  return x;
}
window.RocksApi = {
  kinds: Object.fromEntries(Object.entries(ROCK_KINDS).map(([k, v]) => [k, v.name])),
  shapes: Object.fromEntries(Object.entries(ROCK_SHAPES).map(([k, v]) => [k, v.name])),
  make(o = {}) { if (o == null) o = {}; if (typeof o !== 'object' || Array.isArray(o)) throw new Error('make: an object of settings'); const v = {}; for (const k of ROCK_KEYS) if (o[k] != null) v[k] = typeof ROCK_DEFAULTS[k] === 'boolean' ? !!o[k] : apiValue(k, o[k]); take(v, 'specimen'); return window.RocksApi.info(); },
  field(o = {}) { if (o == null) o = {}; if (typeof o !== 'object' || Array.isArray(o)) throw new Error('field: an object { density, max, scree, seed }'); const map = { density: 'fDensity', max: 'fMax', scree: 'fScree', seed: 'fSeed' }, v = {}; for (const [a, b] of Object.entries(map)) if (o[a] != null) v[b] = apiValue(b, o[a]); take(v, 'field'); return window.RocksApi.info(); },
  info: () => ({ mode: S.mode, spec: spec(), tris: Math.round(shown.tris), stones: shown.count, ...(shown.info ? { size: [...shown.info.size], volume: +shown.info.volume.toFixed(4), mass: Math.round(shown.info.mass) } : {}) }),
  get: spec,
  save: (n) => ({ saved: saveRock(n) }), load: (n) => loadRock(n), saved: () => listAssets('rock'),
  // rocks for a scene's terrain (the "rocks" asset): saveField(name), loadField(name), fields()
  saveField: (n) => ({ saved: saveField(n) }), loadField: (n) => loadField(n), fields: () => listAssets('rocks'),
};

updateSky(); resize();
setMode(S.mode);
requestAnimationFrame(frame);
