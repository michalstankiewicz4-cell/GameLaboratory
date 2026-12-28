// Waterside Structures Lab: StructKit structures at real scale on the WaterKit sea under the SkyKit sky — the Super 300
// jack-up (jack the legs down and the hull up, or float it for tow; skid the cantilever; work the cranes), quays in
// three constructions (with ORP Błyskawica moored alongside if wanted) and breakwaters in three types. Each structure's
// own settings come from its PARAMS; its height function is baked into a texture so the sea shows shallows and surf
// along slopes and walls (the shared stage's setShore). Info panel with specifications, sources and parts.
// Sky, light with weather, fog and sea: the labs' shared base stage (js/labs/shared/stage.js).
// On land: the junkyard's machines and surroundings (JunkKit, js/models/junkyard/ — from the junkyard game, with history):
// the sea goes away and the base stage's flat ground stands at the water line. The machines work (junk-work.js: the game's
// machine behaviours, js/behaviors/land/machines/, on the item world js/behaviors/land/items.js).
import * as THREE from '../../../vendor/three/three.module.js';
import { STRUCTURE_IDS, buildStructure, structureInfo, structureParams } from '../../models/structures/index.js';
import { transformShip } from '../../models/ships-sea/transform.js';
import { WEATHER } from '../../envs/sky/skykit.js';
import { LOOKS } from '../../envs/water/waterkit.js';
import { createStage } from '../shared/stage.js';
import { LookPipeline, LOOK_PRESETS } from '../../render/sea/look.js';
import { MODELS as JUNK, junkEntry } from '../../models/junkyard/registry.js';
import { applyTextures as junkTextures, setAnisotropy as junkAniso } from '../../models/junkyard/textures.js';
import { createJunkWork } from './junk-work.js';
import { attachWeatherCycle } from '../shared/weather-cycle-ui.js';
import { createOrbit } from '../shared/orbit.js';
import { viewSize as VS, fitTo } from '../shared/view.js';   // widok w wolnym środku (js/labs/shared/view.js)
import { onGestureEnd } from '../../core/gesture.js';
import { disposeObject } from '../../render/dispose.js';
// the 3D view's box (ui/shell/windows.js, LabView): the free middle between the panels, or the whole window

const $ = (id) => document.getElementById(id);
const el = (tag, props = {}, ...kids) => { const e = document.createElement(tag); Object.assign(e, props); kids.forEach((k) => e.append(k)); return e; };
const KEY = 'gameLab.structures.v1';
let saved = null; try { saved = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch { saved = null; }
const S = { id: STRUCTURE_IDS[0], depth: 60, air: 18, jspeed: 400, canti: 0, cranes: false, weather: 'fair', time: 'Day', params: {}, moor: true, ...(saved || {}) };
if (!S.params || typeof S.params !== 'object') S.params = {};
const known = (id) => STRUCTURE_IDS.includes(id) || (typeof id === 'string' && id.startsWith('junk:') && JUNK.some((m) => m.id === id.slice(5) && (m.group === 'machines' || m.group === 'world')));
if (!known(S.id)) S.id = STRUCTURE_IDS[0];   // a structure removed from the program or a damaged save
{ const q = new URLSearchParams(location.search).get('structure'); if (q && known(q)) S.id = q; else if (q && window.LabLog) window.LabLog.add('warn', `No structure "${q}"`); }   // „Open in the lab” from the scene editor
S.depths = { super300: 60, quay: 11, breakwater: 11, ...(S.depths || {}) };     // each structure keeps its own water depth
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* private mode */ } };

/* ---------------- renderer, base stage (sky, light, sea), seabed ---------------- */
const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
$('view').append(renderer.domElement);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(45, 1, 0.3, 30000);
const look = new LookPipeline(renderer); look.set(LOOK_PRESETS.clean);
// the labs' shared base stage: SkyKit sky, light with weather (cascaded sun shadows), fog thinning with height, the
// WaterKit sea seen from below too, the flat ground on land; the waves stand still (no current), as before
const stage = createStage(renderer, scene, { skyRadius: 12000, seaRadius: 16000, fogHeight: true, seaBothSides: true, shiftSpeed: 0 });
stage.setSurface('sea');
const { WU } = stage;
WU.uWetOn.value = 0; WU.uAlpha.value = 0.9;
const seabed = new THREE.Mesh(new THREE.PlaneGeometry(6000, 6000, 1, 1).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x8a7d62, roughness: 1 }));
junkAniso(renderer.capabilities.getMaxAnisotropy());
const JUNK_STRUCT = JUNK.filter((m) => m.group === 'machines' || m.group === 'world');   // on land (the junkyard)
const isJunk = (id) => String(id).startsWith('junk:');
const work = createJunkWork(scene);   // junkyard machines at work
let onLand = false;   // a junkyard structure is shown: no sea, the stage's flat ground at y = 0
seabed.receiveShadow = true; scene.add(seabed);
// the sea from the wind (fully developed sea): waves from 210°, North Atlantic look (the stage's setSea)
function seaFor(wind) {
  const U = Math.max(2, wind), Hs = Math.min(5, 0.0246 * U * U), Lp = Math.min(160, Math.max(12, 0.83 * U * U));
  stage.setSea({ Hs, Lp, chop: 0.5, spread: 35, n: 12, dir: 30, crest: Math.min(1, LOOKS.atlantic.crest + U * 0.012) });
}

/* ---------------- light ---------------- */
const TIMES = { Day: 32, 'Low sun': 8, Dusk: -3, Night: -16 };
let dayNow = 1;
let wxNow = null;   // liczby zmiennej pogody (js/labs/shared/weather-cycle-ui.js); null — pogoda z listy
function updateSky() {
  const w = wxNow || WEATHER[S.weather] || WEATHER.fair;
  const L = stage.setLight({ ...w, weather: S.weather, sunEl: TIMES[S.time] ?? 32, sunAz: 225, moon: 0.7 });
  dayNow = L.day; murk = false;   // the stage set the haze's colour again
  look.sunVisible = Math.max(0, 1 - w.coverage * (0.4 + w.density * 0.6)) * L.sunSeen;
  look.set({ exposure: LOOK_PRESETS.clean.exposure * (1 + 2.6 * (1 - L.day)) });
  seaFor(w.wind);
}

/* ---------------- structure ---------------- */
let st = null, buildMs = 0;
const jack = { legs: 1, air: S.air, target: 'up', phase: '' };
function setLandMode(on) {
  onLand = on; stage.setSurface(on ? 'land' : 'sea', 0); seabed.visible = !on;
  for (const id of ['depth']) $(id).closest('.row').hidden = on;
}
// a junkyard machine or surrounding (JunkKit): built at real scale, standing on dry ground
let junkSeq = 0, murk = false;   // murk: the fog has the underwater colour
async function rebuildJunk() {
  const seq = ++junkSeq, e = junkEntry(S.id.slice(5)); if (!e) return;
  const t0 = performance.now(), mod = await e.load(); if (seq !== junkSeq) return;
  if (st) { scene.remove(st.group); disposeObject(st.group, { materials: !st.junk }); }   // structures build their own materials; JunkKit's are shared
  const g = mod.build(0); junkTextures();
  const b0 = new THREE.Box3().setFromObject(g); g.position.y -= b0.min.y;
  const parts = {}; g.children.forEach((c, i) => { parts[c.name || `part ${i + 1}`] = c; });
  st = { group: g, parts, junk: true };
  buildMs = Math.round(performance.now() - t0);
  scene.add(g);
  g.traverse((o) => { if (o.isMesh && !o.material.isMeshBasicMaterial) { o.castShadow = true; o.receiveShadow = true; } });
  window.LabPerf.model(g, buildMs);
  const b = new THREE.Box3().setFromObject(g), sz = b.getSize(new THREE.Vector3()), I = mod.info || {};
  $('sName').textContent = e.name; $('sSub').textContent = `Junkyard · ${e.group === 'machines' ? 'machine' : 'surroundings'} · model ${I.version || ''}`;
  $('sNote').textContent = `${I.name || e.namePl} — from the junkyard game (JunkKit, js/models/junkyard/), built from code at real scale.`;
  const specs = [['Size', `${sz.x.toFixed(2)} × ${sz.y.toFixed(2)} × ${sz.z.toFixed(2)} m`]];
  if (I.mass) specs.push(['Mass', `${I.mass.toLocaleString('en')} kg`]);
  let tris = 0; g.traverse((o) => { if (o.isMesh) tris += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; });
  specs.push(['Triangles', Math.round(tris).toLocaleString('en')]);
  $('specs').replaceChildren(...specs.map(([k, v]) => el('tr', {}, el('td', { textContent: k }), el('td', { textContent: v }))));
  $('sources').replaceChildren();
  $('parts').replaceChildren(...Object.entries(parts).map(([k, o]) => {
    const c = el('input', { type: 'checkbox', checked: true }); c.onchange = () => { o.visible = c.checked; };
    return el('label', { className: 'chk' }, c, k);
  }));
  $('rigPanel').hidden = true; $('paramPanel').hidden = true; $('moorRow').hidden = true;
  setLandMode(true); seabed.position.y = 0; bakeShore(); placeShip();
  work.start(e.id, g, mod);
  const r = Math.max(sz.x, sz.y, sz.z), c = b.getCenter(new THREE.Vector3()), cy = sz.y * 0.4;
  junkCams = [['Overview', [c.x, cy, c.z], r * 1.9, 0.8, 0.3], ['Front', [c.x, cy, c.z], r * 1.6, 0, 0.1], ['Side', [c.x, cy, c.z], r * 1.6, Math.PI / 2, 0.1], ['High', [c.x, 0, c.z], r * 2.6, 0.6, 1.1]];
  setCams();
}
let junkCams = null;
function rebuild() {
  if (isJunk(S.id)) { rebuildJunk(); return; }
  junkSeq++;   // a junkyard machine still loading must not replace this structure when it arrives
  junkCams = null; work.stop();
  if (st) { scene.remove(st.group); disposeObject(st.group, { materials: !st.junk }); }   // structures build their own materials; JunkKit's are shared
  const t0 = performance.now();
  S.depth = S.depths[S.id] ?? S.depth; $('depth').value = S.depth; $('depthV').textContent = S.depth + ' m';
  const P = structureParams(S.id), own = S.params[S.id] || (S.params[S.id] = Object.fromEntries(P.map((q) => [q.key, q.def])));
  st = buildStructure(S.id, { detail: 1, depth: S.depth, ...own });
  buildMs = Math.round(performance.now() - t0);
  setLandMode(!!st.ground);   // a structure that gives a ground (the embankment) stands on dry land
  scene.add(st.group);
  st.group.traverse((o) => { if (o.isMesh && !o.material.isMeshBasicMaterial) { o.castShadow = true; o.receiveShadow = true; } });
  window.LabPerf.model(st.group, buildMs);   // the Performance window's Model (ui/shell/labwin.js)
  const inf = structureInfo(S.id);
  $('sName').textContent = inf.name; $('sSub').textContent = `${inf.type} · ${inf.year}`;
  $('sNote').textContent = inf.note || '';
  $('specs').replaceChildren(...inf.specs.map(([k, v]) => el('tr', {}, el('td', { textContent: k }), el('td', { textContent: v }))));
  $('sources').replaceChildren(...inf.sources.map(([t, u]) => el('li', {}, el('a', { href: u, textContent: t, target: '_blank', rel: 'noopener' }))));
  $('parts').replaceChildren(...Object.entries(st.parts).map(([k, o]) => {
    const c = el('input', { type: 'checkbox', checked: true }); c.onchange = () => { o.visible = c.checked; };
    return el('label', { className: 'chk' }, c, k);
  }));
  const rig = !!st.pose;
  $('rigPanel').hidden = !rig; $('paramPanel').hidden = !P.length; $('moorRow').hidden = S.id !== 'quay';
  $('depth').max = rig ? Math.floor(st.dim.maxDepth) : 30;
  if (+S.depth > +$('depth').max) { S.depth = +$('depth').max; $('depth').value = S.depth; $('depthV').textContent = S.depth + ' m'; }
  fillParams(P, own);
  bakeShore(); placeShip(); setCams();
  applyPose();
}
function applyPose() {
  if (!st) return;
  seabed.position.y = onLand ? 0 : -S.depth;
  if (!st.pose) return;
  st.pose({ depth: S.depth, air: jack.air, legsDown: jack.legs });
  st.cantilever.position.z = -S.canti;
}
// the structure's heights → shallows of the stage's sea (outside them: open water at the lab's depth)
function bakeShore() {
  if (onLand || !st.heightAt) { stage.setShore(null); return; }
  stage.setShore({ heightAt: st.heightAt, bounds: st.bounds, depth: S.depth });
}
// ORP Błyskawica moored alongside the quay (starboard side to, on fenders), with bow, stern and spring lines
let moored = null, lines = null;
function placeShip() {
  if (lines) { scene.remove(lines); lines.geometry.dispose(); lines.material.dispose(); lines = null; }
  const want = S.id === 'quay' && S.moor;
  if (!want) { if (moored) moored.visible = false; return; }
  if (!moored) { moored = transformShip('blyskawica').lod; moored.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); scene.add(moored); }
  moored.visible = true;
  const x = 1.4 + 11.26 / 2 + 0.1;                                   // fender diameter + half the beam
  moored.position.set(x, 0, 0); moored.rotation.set(0, 0, 0);
  const b = st.anchors.bollards, near = (z) => b.reduce((best, p) => (Math.abs(p[2] - z) < Math.abs(best[2] - z) ? p : best), b[0]);
  const pts = [];
  for (const [sz, bz, sy] of [[50, 72, 5.5], [40, 15, 5.5], [-40, -15, 3.8], [-52, -72, 3.8]]) {   // bow line, forward spring, after spring, stern line
    const q = near(bz); pts.push(x - 4.5, sy, sz, q[0], q[1], q[2]);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
  lines = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0x2a2a28 })); scene.add(lines);
}
// the structure's own settings (PARAMS): selects and sliders, rebuilt after a short pause
let paramTimer = 0;
function fillParams(P, own) {
  $('params').replaceChildren(...P.map((q) => {
    let input, out = el('output', {});
    if (q.options) { input = el('select', {}); q.options.forEach(([v, t]) => input.append(el('option', { value: v, textContent: t }))); input.value = own[q.key]; }
    else { input = el('input', { type: 'range', min: q.min, max: q.max, step: q.step }); input.value = own[q.key]; out.textContent = q.fmt(+own[q.key]); }
    input.addEventListener(q.options ? 'change' : 'input', () => {
      own[q.key] = q.options ? input.value : +input.value; if (!q.options) out.textContent = q.fmt(own[q.key]);
      clearTimeout(paramTimer); paramTimer = setTimeout(() => { rebuild(); save(); }, q.options ? 0 : 250);
    });
    return el('div', { className: 'row' }, el('span', { textContent: q.label }), input, out);
  }));
}

/* ---------------- UI ---------------- */
for (const id of STRUCTURE_IDS) $('structure').append(el('option', { value: id, textContent: structureInfo(id).name }));
for (const t of ['Piers and jetties (soon)', 'Harbours (soon)', 'Lighthouses (soon)']) $('structure').append(el('option', { textContent: t, disabled: true }));
{ const og = el('optgroup', { label: 'Junkyard (on land)' }); JUNK_STRUCT.forEach((m) => og.append(el('option', { value: 'junk:' + m.id, textContent: m.name }))); $('structure').append(og); }
$('structure').value = S.id; $('structure').onchange = () => { clearTimeout(paramTimer); S.id = $('structure').value; rebuild(); save(); };   // czekająca przebudowa po suwaku odpada
for (const [k, w] of Object.entries(WEATHER)) $('weather').append(el('option', { value: k, textContent: w.label }));
$('weather').value = S.weather; $('weather').onchange = () => { wxNow = null; S.weather = $('weather').value; updateSky(); save(); };
attachWeatherCycle({ select: $('weather'), apply: (p) => { wxNow = p; updateSky(); }, every: 0.5 });
for (const t of Object.keys(TIMES)) $('times').append(el('button', { type: 'button', textContent: t, onclick: () => { S.time = t; markTimes(); updateSky(); save(); } }));
const markTimes = () => [...$('times').children].forEach((b) => b.classList.toggle('on', b.textContent === S.time));
const bind = (id, fmt, fn) => { const r = $(id), o = $(id + 'V'); r.value = S[id]; o.textContent = fmt(+r.value); r.addEventListener('input', () => { S[id] = +r.value; o.textContent = fmt(S[id]); if (fn) fn(); save(); }); };
let depthTimer = 0;
bind('depth', (v) => v + ' m', () => { if (onLand) return; S.depths[S.id] = S.depth; applyPose(); if (st && !st.pose) { clearTimeout(depthTimer); depthTimer = setTimeout(rebuild, 250); } });
$('moor').checked = S.moor; $('moor').onchange = () => { S.moor = $('moor').checked; placeShip(); save(); };
bind('air', (v) => v + ' m', () => { if (jack.target === 'up' && !jack.phase) jack.air = S.air; applyPose(); });
bind('jspeed', (v) => '×' + v);
bind('canti', (v) => v.toFixed(1) + ' m', applyPose);
$('cranesWork').checked = S.cranes; $('cranesWork').onchange = () => { S.cranes = $('cranesWork').checked; save(); };
// jacking: going up = legs down to the seabed, then the hull climbs out of the water; going down = the reverse
$('jackup').onclick = () => { jack.target = 'up'; jack.phase = 'legs down'; };
$('afloat').onclick = () => { jack.target = 'float'; jack.phase = 'hull down'; };
const REAL = 90 * 0.3048 / 3600;          // LeTourneau electric rack and pinion: about 90 ft per hour (≈ 0.0076 m/s)
function stepJack(dt) {
  if (!jack.phase || !st || !st.pose) return;   // another structure is shown: the jacking waits for the rig
  const rate = REAL * S.jspeed * dt, towAir = -st.dim.draught, travel = Math.max(5, S.depth - towAir);   // metres this frame; leg travel to the seabed
  if (jack.target === 'up') {
    if (jack.phase === 'legs down') { jack.legs = Math.min(1, jack.legs + rate / travel); if (jack.legs >= 1) jack.phase = 'hull up'; }
    else if (jack.phase === 'hull up') { jack.air = Math.min(S.air, jack.air + rate); if (jack.air >= S.air) jack.phase = ''; }
  } else {
    if (jack.phase === 'hull down') { jack.air = Math.max(towAir, jack.air - rate); if (jack.air <= towAir) jack.phase = 'legs up'; }
    else if (jack.phase === 'legs up') { jack.legs = Math.max(0, jack.legs - rate / travel); if (jack.legs <= 0) jack.phase = ''; }
  }
  applyPose();
}

/* ---------------- camera ---------------- */
const orbit = createOrbit({ target: new THREE.Vector3(0, 20, 0), dist: 210, yaw: 2.4, pitch: 0.18, want: null , pitchMin: -1.2, pitchMax: 1.45, distMin: 5, distMax: 3000, rot: 0.005, tilt: 0.004, zoom: 0.0011 });
// camera presets per structure: [label, target, distance, yaw, pitch] (yaw: 0 looks from +z, π/2 from the sea side +x)
function camsFor() {
  if (onLand && junkCams) return junkCams;
  if (onLand && st.ground) {
    const b = new THREE.Box3().setFromObject(st.group), c = b.getCenter(new THREE.Vector3()), s = b.getSize(new THREE.Vector3()), r = Math.max(s.x, s.y, s.z), at = [c.x, s.y * 0.4, c.z];
    return [['Overview', at, r * 1.3, 0.8, 0.3], ['Front', at, r * 1.1, Math.PI, 0.1], ['Side', at, r * 1.1, Math.PI / 2, 0.1], ['High', [c.x, 0, c.z], r * 1.8, 0.6, 1.1]];
  }
  const own = S.params[S.id] || {}, L = own.length || 200, z1 = L / 2, cope = own.cope || 2.6, crest = own.crest || 4.5;
  if (S.id === 'quay') return [['Overview', [-12, 2, 0], Math.max(160, L * 0.8), 1.1, 0.35], ['From the sea', [0, 3, 0], 95, 1.45, 0.05], ['Along the quay', [0, 4, 0], L * 0.62, 2.9, 0.07],
    ['Bollard and fender', [0, cope, -L / 2 + 15], 10, 1.0, 0.25], ['Underwater', [8, -6, 0], 45, 1.3, -0.1], ['High', [-20, 0, 0], Math.max(380, L * 1.4), 1.2, 0.9]];
  if (S.id === 'breakwater') return [['Overview', [0, 0, 0], Math.max(200, L * 1.05), 0.9, 0.35], ['Seaward slope', [10, 1, 0], 45, 1.35, 0.15], ['Head and light', [0, 6, z1], 55, 0.5, 0.18],
    ['On the crest', [-2, crest + 3, -L / 2 + 15], 30, 3.0, 0.08], ['Underwater', [22, -6, 0], 55, 1.4, -0.1], ['High', [0, 0, 0], Math.max(380, L * 1.6), 1.2, 0.9]];
  return [['Overview', [0, 20, 0], 210, 2.4, 0.18], ['Helideck', [-22, 34, 17], 45, -0.9, 0.35], ['Drill floor', [0, 42, -41], 55, 2.9, 0.12],
    ['Leg and jack house', [25.6, 30, -16], 32, 1.9, 0.1], ['From the sea', [0, 12, 0], 150, 3.4, 0.02], ['Underwater', [0, -25, 0], 70, 2.2, -0.15], ['High', [0, 0, 0], 420, 1.0, 0.75]];
}
function setCams() {
  const cams = camsFor();
  $('cams').replaceChildren(...cams.map(([label, t, d, yaw, pitch]) => el('button', { type: 'button', textContent: label, onclick: () => { orbit.want = { target: new THREE.Vector3(...t), dist: d, yaw, pitch }; } })));
  const [, t, d, yaw, pitch] = cams[0]; orbit.want = { target: new THREE.Vector3(...t), dist: d, yaw, pitch };
}
let drag = null; const cv = renderer.domElement;
cv.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, y: e.clientY, b: e.button }; cv.setPointerCapture(e.pointerId); orbit.want = null; });
onGestureEnd(cv, () => { drag = null; });   // koniec gestu także przy anulowaniu
cv.addEventListener('contextmenu', (e) => e.preventDefault());
cv.addEventListener('pointermove', (e) => {
  if (!drag) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY;
  if (drag.b) { const k = orbit.dist * 0.0012, r = new THREE.Vector3().setFromMatrixColumn(camera.matrix, 0), u = new THREE.Vector3().setFromMatrixColumn(camera.matrix, 1); orbit.target.addScaledVector(r, -dx * k).addScaledVector(u, dy * k); }
  else { orbit.rotate(dx, dy); }
});
cv.addEventListener('wheel', (e) => { e.preventDefault(); orbit.zoomBy(e.deltaY); orbit.want = null; }, { passive: false });
addEventListener('keydown', (e) => { if (e.code === 'KeyH' && !e.target.closest('input,select')) document.querySelectorAll('[data-window]').forEach((p) => p.classList.toggle('hidden-panel')); });

/* ---------------- loop ---------------- */
function resize() { fitTo(renderer, camera, look); }
addEventListener('resize', resize);
let last = performance.now(), simT = 0, frames = 0, fpsT = last;
const shadowAt = new THREE.Vector3();
function frame(now) {
  const dt = Math.min(0.05, Math.max(0, now - last) / 1000); last = now; simT += dt;
  stepJack(dt);
  work.frame(dt);
  // afloat: the rig rides the waves (heave only) — the hull with its raised legs
  if (st && st.pose && jack.air < 0 && !jack.phase) st.pose({ depth: S.depth, air: jack.air + (stage.waterAt(0, 0) ?? 0) * 0.8, legsDown: jack.legs });
  if (st && st.cranes && S.cranes) st.cranes.forEach((c, i) => { c.slew.rotation.y = c.yaw0 + Math.sin(simT * 0.08 + i * 2) * 0.9; c.boom.rotation.x = -0.32 - 0.25 * (0.5 + 0.5 * Math.sin(simT * 0.11 + i)); });
  if (orbit.want) {
    const k = 1 - Math.exp(-dt * 4), w = orbit.want;
    orbit.target.lerp(w.target, k); orbit.dist += (w.dist - orbit.dist) * k;
    const turn = () => Math.atan2(Math.sin(w.yaw - orbit.yaw), Math.cos(w.yaw - orbit.yaw));
    orbit.yaw += turn() * k; orbit.pitch += (w.pitch - orbit.pitch) * k;
    if (orbit.target.distanceTo(w.target) < 0.05 && Math.abs(w.dist - orbit.dist) < 0.05 && Math.abs(turn()) < 0.002 && Math.abs(w.pitch - orbit.pitch) < 0.002) {
      orbit.target.copy(w.target); orbit.dist = w.dist; orbit.yaw += turn(); orbit.pitch = w.pitch; orbit.want = null;
    }
  }
  orbit.position(camera);
  camera.position.y = Math.max(camera.position.y, onLand ? 0.3 : -S.depth + 2);
  camera.lookAt(orbit.target);
  // the base stage: waves, clouds, the sky and sea following the camera, fog thinning with height, the sky's reflections
  stage.fitShadow(shadowAt.set(orbit.target.x, 0, orbit.target.z), Math.max(60, orbit.dist * 0.6));
  stage.update(dt, camera);
  // under the surface: blue-green murk instead of the sky's haze
  const wl = stage.waterAt(camera.position.x, camera.position.z), under = !onLand && wl != null && camera.position.y < wl - 0.2;
  stage.sky.visible = !under;
  if (under) { scene.fog.color.setRGB(0.04 * (0.2 + dayNow), 0.16 * (0.2 + dayNow), 0.2 * (0.2 + dayNow)); scene.fog.density = 0.02; scene.background = scene.fog.color; murk = true; }
  else { scene.background = null; if (murk) { scene.fog.color.copy(WU.uFogCol.value); murk = false; } }   // the haze's colour back after the murk
  look.sun(camera, stage.sunDir);
  window.LabPerf.begin(renderer);
  look.render(scene, camera);
  window.LabPerf.end(renderer);   // the Performance window and the bottom bar (ui/shell/labwin.js)
  frames++;
  if (now - fpsT > 500) {
    frames = 0; fpsT = now;
    work.hud();
    const legTop = st && st.legs ? st.legs[0].group.position.y + st.legs[0].len : 0;
    if (st && st.pose) $('jackStatus').textContent = jack.phase ? `Jacking: ${jack.phase}…` : jack.air < 0 ? `Afloat, draught ${(-jack.air).toFixed(1)} m — legs raised for tow` : `Elevated: air gap ${jack.air.toFixed(1)} m, legs ${Math.max(0, legTop - jack.air - st.dim.D).toFixed(0)} m above the deck`;
    $('stats').replaceChildren(...[['Camera height', `${Math.round(camera.position.y)} m`]]
      .flatMap(([a, b]) => [el('span', { textContent: a }), el('b', { textContent: String(b) })]));
  }
  requestAnimationFrame(frame);
}

jack.air = S.air; markTimes(); updateSky(); rebuild(); resize();
$('status').textContent = 'built from code at real scale';
window.__structures = { S, jack, camera, orbit, stage, get st() { return st; }, rebuild, applyPose, work };
requestAnimationFrame(frame);
