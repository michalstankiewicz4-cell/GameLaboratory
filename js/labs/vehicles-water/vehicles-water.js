// Vehicle lab, water (vehicles-water.html): builds a ShipKit warship at real scale and shows it with studio-quality lighting
// (sky dome, image-based reflections, sun with soft shadows, the game's post-process), an optional sea,
// dimension labels, part toggles, turret training/elevation and statistics. Uses only ShipKit's public API.
// The robot vessels (MarineKit: skimmer, barge, diver; moved here from the sea lab) are on the same list: they drive
// (auto or W/A/S/D, the diver dives with Q/E), with lamps, a wake and their work; the camera rides along.
// The amphibian is on the land page (vehicles-land.html).
import * as THREE from '../../../vendor/three/three.module.js';
import { PostPipeline } from '../../render/sea/post.js';
import { SHIP_IDS, buildShip, shipInfo, shipView } from '../../models/ships-sea/index.js';
import { signalLamp } from '../../models/ships-sea/lights.js';
import { SEAS, LOOKS } from '../../envs/water/waterkit.js';
import { createStage } from '../shared/stage.js';
import { createCraft, craftDef } from '../../behaviors/water/craft.js';
import { createOrbit } from '../shared/orbit.js';
import { viewSize as VS, fitTo } from '../shared/view.js';   // widok w wolnym środku (js/labs/shared/view.js)
import { seaVariant, readSave } from '../shared/lab-saves.js';
import { disposeObject } from '../../render/dispose.js';
import { onGestureEnd, onFocusLoss } from '../../core/gesture.js';
// the 3D view's box (ui/shell/windows.js, LabView): the free middle between the panels, or the whole window

const $ = (id) => document.getElementById(id);
const el = (tag, props = {}, ...kids) => { const e = document.createElement(tag); Object.assign(e, props); kids.forEach((k) => e.append(k)); return e; };

/* ---------------- renderer, scene ---------------- */
const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
$('view').append(renderer.domElement);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(38, 1, 0.2, 9000);
const post = new PostPipeline(renderer);

// the shared base stage (js/labs/shared/stage.js): the same sky (SkyKit), light, fog, sea and sky environment as the
// scene editor; the plain glossy water below is the lab's own
const stage = createStage(renderer, scene);
const { sun } = stage;
stage.setSurface('none');   // plain water first (applySea)
Object.assign(sun.shadow.camera, { left: -70, right: 70, top: 40, bottom: -40, near: 1, far: 400 });
sun.shadow.normalBias = 0.04;

// sea: glossy water with a scrolling normal map (fine ripples) — slightly translucent near the hull
function rippleTexture() {
  const N = 256, c = document.createElement('canvas'); c.width = c.height = N;
  const g = c.getContext('2d'), img = g.createImageData(N, N);
  const h = new Float32Array(N * N);
  for (let k = 0; k < 40; k++) {
    const fx = (1 + Math.floor(Math.random() * 6)) * (Math.random() < 0.5 ? 1 : -1), fy = 1 + Math.floor(Math.random() * 6), ph = Math.random() * 6.28, a = 1 / (Math.abs(fx) + fy);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) h[y * N + x] += a * Math.sin(((fx * x + fy * y) / N) * 6.2832 + ph);
  }
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const dx = h[y * N + (x + 1) % N] - h[y * N + (x + N - 1) % N], dy = h[((y + 1) % N) * N + x] - h[((y + N - 1) % N) * N + x];
    const i = (y * N + x) * 4;
    img.data[i] = 128 + dx * 160; img.data[i + 1] = 128 + dy * 160; img.data[i + 2] = 255; img.data[i + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(240, 240);
  return t;
}
const seaNormal = rippleTexture();
const sea = new THREE.Mesh(new THREE.PlaneGeometry(12000, 12000), new THREE.MeshStandardMaterial({
  color: 0x0e3a52, roughness: 0.12, metalness: 0.05, normalMap: seaNormal, normalScale: new THREE.Vector2(0.35, 0.35), transparent: true, opacity: 0.93,
}));
sea.rotation.x = -Math.PI / 2; sea.receiveShadow = true;
scene.add(sea);
// the water: plain (the glossy sheet above), or the water lab's (WaterKit, its variant A as saved in this browser:
// waves, look, current, oil, lava, ice; open water, no shore) as the stage's sea. Robot vessels ride its waves.
const pick = (o) => { const r = { ...o }; delete r.label; return r; };
let waterSrc = 'plain';
function waterLabSettings() {
  const saved = readSave('gameLab.water.v1');
  return seaVariant(saved && saved.A, { sea: 'moderate', ...pick(SEAS.moderate), dir: 30, look: 'atlantic', ...pick(LOOKS.atlantic), reflect: 1, clear: false,
    current: 0, oil: 0, lava: 0, iceCover: 0, floe: 18, freeboard: 0.35 });   // sprawdzanie wspólne z laboratorium wody
}
function setWater(src) {
  waterSrc = src;
  if (src === 'lab') {   // read again each time: the water lab may have changed it
    const p = waterLabSettings(), u = stage.WU;
    stage.setSea(p);
    u.uAlpha.value = p.clear ? 0.78 : 1; u.uCurrent.value = p.current || 0; u.uOil.value = p.oil || 0; u.uLava.value = p.lava || 0;
    u.uIce.value.set(p.iceCover || 0, p.floe || 18, p.freeboard ?? 0.35, 1);
  }
  applySea();
}
function applySea() {
  const on = $('sea').checked;
  sea.visible = on && waterSrc === 'plain'; stage.setSurface(on && waterSrc === 'lab' ? 'sea' : 'none');
  dock.visible = blocks.visible = !on;
  // a submarine in the dry dock stands on its blocks, surfaced: there is nothing to dive in
  for (const b of $('dives').children) b.disabled = !on; $('fastDive').disabled = !on;
  if (!on) setDive(0, true);
}
// the water's height where a robot floats (world x, z): the stage's sea with its waves, or the plain water at 0
const DOCK = -6.5, inDock = () => !$('sea').checked;
const waterAt = (x, z) => stage.waterAt(x, z) ?? 0;
// what a robot floats in: the sea, or in the dry dock no water and the dock's floor
const medium = () => (inDock() ? { surface: () => null, floor: () => DOCK } : { surface: waterAt });
// dry dock floor (when the sea is off)
const dock = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), new THREE.MeshStandardMaterial({ color: 0x6f7377, roughness: 0.95 }));
dock.rotation.x = -Math.PI / 2; dock.position.y = DOCK; dock.receiveShadow = true; dock.visible = false;
scene.add(dock);
const blocks = new THREE.Group();
for (let z = -40; z <= 40; z += 8) { const b = new THREE.Mesh(new THREE.BoxGeometry(1.4, 3.1, 1.4), new THREE.MeshStandardMaterial({ color: 0x8a6a44, roughness: 0.9 })); b.position.set(0, -4.95, z); b.castShadow = b.receiveShadow = true; blocks.add(b); }
blocks.visible = false; scene.add(blocks);
const grid = new THREE.GridHelper(300, 30, 0xf2b84b, 0x6a7a88); grid.position.y = 0.03; grid.visible = false;
grid.material.transparent = true; grid.material.opacity = 0.45; scene.add(grid);

/* ---------------- orbit camera ---------------- */
const orbit = createOrbit({ target: new THREE.Vector3(0, 4, 0), dist: 125, yaw: 0.85, pitch: 0.22, want: null , pitchMin: -0.6, pitchMax: 1.5, distMin: 3, distMax: 900, rot: 0.005, tilt: 0.004, zoom: 0.0011 });
function applyCamera() {
  orbit.position(camera);
  camera.lookAt(orbit.target);
}
let drag = null;
renderer.domElement.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, y: e.clientY, b: e.button, shift: e.shiftKey }; renderer.domElement.setPointerCapture(e.pointerId); orbit.want = null; });
onGestureEnd(renderer.domElement, () => { drag = null; });   // koniec gestu także przy anulowaniu
renderer.domElement.addEventListener('pointermove', (e) => {
  if (!drag) return;
  const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY;
  if (drag.b === 2 || drag.b === 1 || drag.shift) {
    const k = orbit.dist * 0.0012, r = new THREE.Vector3().setFromMatrixColumn(camera.matrix, 0), u = new THREE.Vector3().setFromMatrixColumn(camera.matrix, 1);
    orbit.target.addScaledVector(r, -dx * k).addScaledVector(u, dy * k);
  } else { orbit.rotate(dx, dy); }
});
renderer.domElement.addEventListener('contextmenu', (e) => e.preventDefault());
renderer.domElement.addEventListener('wheel', (e) => { e.preventDefault(); orbit.zoomBy(e.deltaY); orbit.want = null; }, { passive: false });
renderer.domElement.addEventListener('dblclick', (e) => {
  const r = new THREE.Raycaster(); r.setFromCamera(new THREE.Vector2((e.clientX - VS().x) / VS().w * 2 - 1, -((e.clientY - VS().y) / VS().h) * 2 + 1), camera);
  const hit = cur() && r.intersectObject(cur(), true)[0];
  if (hit) orbit.want = { target: hit.point.clone(), dist: Math.max(6, orbit.dist * 0.5) };
});
// camera presets per ship (the ship module's view.cams): [label, target, dist, yaw, pitch]
function setCams() {
  $('cams').replaceChildren(...(shipView(shipId).cams || []).map(([label, t, dist, yaw, pitch]) =>
    el('button', { type: 'button', textContent: label, onclick: () => { orbit.want = { target: new THREE.Vector3(...t), dist, yaw, pitch }; } })));
}

/* ---------------- ship ---------------- */
const MK = window.MarineKit, VK = window.VehicleKit;
const ROBOTS = MK.VESSELS.filter((v) => v.id !== 'amphibian');            // the amphibian drives on the land page
const asked = new URLSearchParams(location.search).get('ship');            // ?ship=orzel (or ?ship=skimmer) opens that one
let model = null, shipId = SHIP_IDS.includes(asked) ? asked : SHIP_IDS[0], buildMs = 0, signal = null;
let robot = null, robotId = ROBOTS.some((v) => v.id === asked) ? asked : null;
const cur = () => (robot ? robot.group : model && model.group);           // what is on show
const partChecks = {};
const optGroup = (label, items) => el('optgroup', { label }, ...items.map(([v, t]) => el('option', { value: v, textContent: t })));
$('ship').append(optGroup('Warships', SHIP_IDS.map((id) => [id, shipInfo(id).name + ' (' + shipInfo(id).year + ')'])),
  optGroup('Robot vessels', ROBOTS.map((v) => ['robot:' + v.id, v.name])));
$('ship').value = robotId ? 'robot:' + robotId : shipId;
$('ship').onchange = () => {
  const v = $('ship').value;
  if (v.startsWith('robot:')) { setRobot(v.slice(6)); return; }
  setRobot(null);
  shipId = v; dive.keel = dive.want = null; rebuild(); fillInfo(); setCams(); buildDimLines(); setSun();
  const c = shipView(shipId).cams; if (c) orbit.want = { target: new THREE.Vector3(...c[0][1]), dist: c[0][2], yaw: c[0][3], pitch: c[0][4] };
};

function fillInfo() {
  const inf = shipInfo(shipId);
  $('shipName').textContent = inf.name; $('shipSub').textContent = `${inf.type} · ${inf.year} · ${inf.builder}`;
  $('specs').replaceChildren(...inf.specs.map(([k, v]) => el('tr', {}, el('td', { textContent: k }), el('td', { textContent: v }))));
  $('sources').replaceChildren(...inf.sources.map(([t, u]) => el('li', {}, el('a', { href: u, textContent: t, target: '_blank', rel: 'noopener' }))));
  document.title = `Vehicle lab · water — ${inf.name} 1:1 3D model | GameLaboratory`;
}

function rebuild() {
  if (robot) return;
  // geometrie, materiały i tekstury okrętu; wspólne tekstury (brud, pokład) — jeśli używane dalej, renderer wgra je znów
  if (model) { scene.remove(model.group); disposeObject(model.group, { textures: true }); }
  const t0 = performance.now();
  model = buildShip(shipId, { detail: +$('detail').value, interior: true });
  buildMs = performance.now() - t0;
  scene.add(model.group);
  SHIP_DIMS[shipId] = { L: model.length, B: model.beam };
  const was = signal && signal.sending ? signal.text : null;
  signal = signalLamp(model); if (was) signal.send(was);
  $('parts').replaceChildren(...Object.keys(model.parts).map((k) => {
    const c = el('input', { type: 'checkbox', checked: partChecks[k] ?? true });
    c.onchange = () => { partChecks[k] = c.checked; if (model && model.parts[k]) model.parts[k].visible = c.checked; };   // robot na liście: okrętu nie ma
    model.parts[k].visible = c.checked;
    return el('label', { className: 'chk' }, c, (shipView(shipId).partNames || {})[k] || k);
  }));
  $('signalPanel').hidden = !(model.anchors && model.anchors.signal);
  $('subPanel').hidden = !model.pose;
  if (model.pose) { if (dive.keel === null) setDive(0, true); else model.pose(dive.pose); }
  applyWire(); applyGuns(); stats();
}

/* ---------------- controls ---------------- */
const bindRange = (id, fmt, fn) => { const i = $(id), o = $(id + 'V'); const up = () => { if (o) o.textContent = fmt(+i.value); fn(+i.value); }; i.oninput = up; up(); };
// the sun from the two sliders, the weather of the stage's default light (fair); a robot's NIGHT: the sun below the
// horizon (night sky), its lamps on
const sunDir = new THREE.Vector3(0, 1, 0);
function setSun() {
  const night = robot && rs.night;
  stage.setLight({ weather: 'fair', sunEl: night ? -14 : +$('sun').value, sunAz: +$('sunAz').value });
  sunDir.copy(stage.sunDir); sun.position.copy(sunDir).multiplyScalar(200); sun.target.position.set(0, 0, 0);
}
bindRange('sun', (v) => v + '°', setSun);
bindRange('sunAz', (v) => v + '°', setSun);
bindRange('exp', (v) => v.toFixed(2), (v) => post.setParams({ bright: v }));
bindRange('detail', (v) => v.toFixed(2), () => { if (robot) remakeRobot(); else if (model) rebuild(); });
let train = 0, elev = 0, action = false;
bindRange('train', (v) => v + '°', (v) => { train = v; applyGuns(); });
bindRange('elev', (v) => v + '°', (v) => { elev = v; applyGuns(); });
$('action').onclick = () => { action = !action; $('action').classList.toggle('on', action); };
// signal lamp: the searchlight's shutters key a message in Morse (SOS by default), click again to stop
$('signal').onclick = () => {
  if (!signal) return;
  if (signal.sending) { signal.stop(); $('signal').classList.remove('on'); return; }
  signal.send(($('signalText').value || 'SOS').slice(0, 40)); $('signal').classList.toggle('on', signal.sending); $('signalNote').textContent = signal.sending ? '' : 'Nothing to send: the lamp knows the letters A–Z and the digits 0–9.';
  if (!signal.sending) return;
  const sc = shipView(shipId).signalCam;                                // from ahead, over the bridge
  if (sc) orbit.want = { target: new THREE.Vector3(...sc.target), dist: sc.dist, yaw: sc.yaw, pitch: sc.pitch };
};
$('stow').onclick = () => { action = false; $('action').classList.remove('on'); $('train').value = 0; $('elev').value = 0; $('train').oninput(); $('elev').oninput(); };
function applyGuns(t = 0) {
  if (!model) return;
  for (const m of model.mounts) {
    const tr = action ? Math.sin(t * 0.35 + m.yaw0) * (m.arc || 60) * 0.5 : train;
    const lim = m.torp ? 60 : m.arc || 150;
    m.train.rotation.y = THREE.MathUtils.degToRad(Math.max(-lim, Math.min(lim, m.torp ? tr * 0.5 : tr)));
    const e = action ? 12 + Math.sin(t * 0.5) * 10 : elev;
    for (const g of m.guns) g.rotation.x = -THREE.MathUtils.degToRad(m.aa ? Math.max(e, 0) * 2.5 : e);
  }
}
// submarine: diving (keel depth) with the matching pose — periscopes, radio mast, 40 mm in or out of its well, bow
// hydroplanes folded or rigged out. The boat sinks at about 0.3 m/s (an emergency dive took about 50 s).
// [label, keel depth below the surface (from the boat's draught and casing height), pose]
const DIVES = [
  ['Surfaced', (s) => s.draught, { periscopes: 0, search: 0, mast: 0, aa: 1, planes: 0, flag: 1 }],
  ['Decks awash', (s) => s.draught + s.deck, { periscopes: 0, search: 0, mast: 0, aa: 0, planes: 1, flag: 0 }],
  ['Periscope depth', () => 12, { periscopes: 1, search: 1, mast: 0, aa: 0, planes: 1, flag: 0 }],
  ['Deep (40 m)', () => 40, { periscopes: 0, search: 0, mast: 0, aa: 0, planes: 1, flag: 0 }],
];
const dive = { keel: null, want: null, pose: {}, target: {} };
function setDive(i, now = false) {
  if (!model || !model.pose) return;
  if (inDock()) { i = 0; now = true; }
  const [, keel, p] = DIVES[i];
  dive.want = keel(model.sub);
  dive.target = { ...p };
  if (now || dive.keel === null) { dive.keel = dive.want; dive.pose = { ...p }; model.pose(dive.pose); }
  [...$('dives').children].forEach((b, j) => b.classList.toggle('on', j === i));
}
$('dives').replaceChildren(...DIVES.map(([label], i) => el('button', { type: 'button', textContent: label, onclick: () => setDive(i) })));
$('peri').onchange = () => { dive.target.periscopes = dive.target.search = $('peri').checked ? 1 : 0; };
$('aaUp').onchange = () => { dive.target.aa = $('aaUp').checked ? 1 : 0; };
$('planes').onchange = () => { dive.target.planes = $('planes').checked ? 1 : 0; };
function updateDive(dt) {
  if (!model || !model.pose || dive.keel === null) return;
  const dk = dive.want - dive.keel; dive.keel += Math.sign(dk) * Math.min(Math.abs(dk), 0.3 * dt * ($('fastDive').checked ? 8 : 1));
  let moved = Math.abs(dk) > 1e-4;
  for (const [k, v] of Object.entries(dive.target)) {
    const c = dive.pose[k] ?? v, nv = c + Math.sign(v - c) * Math.min(Math.abs(v - c), dt * 0.35 * ($('fastDive').checked ? 6 : 1));
    if (nv !== c) moved = true; dive.pose[k] = nv;
  }
  if (moved) model.pose(dive.pose);
  model.group.position.y = -(dive.keel - model.sub.draught);
  $('peri').checked = (dive.target.periscopes ?? 0) > 0.5; $('aaUp').checked = (dive.target.aa ?? 0) > 0.5; $('planes').checked = (dive.target.planes ?? 0) > 0.5;
  const head = model.sub.periscopeTop - model.sub.raise * (1 - (dive.pose.search ?? 0)) - (dive.keel - model.sub.draught);
  $('diveStatus').textContent = `Keel ${dive.keel.toFixed(1)} m below the surface · ` + (dive.keel - model.sub.draught < 0.05 ? 'surfaced' : head > 0 ? `periscope head ${head.toFixed(1)} m above the sea` : `periscope head ${(-head).toFixed(1)} m under`);
}

$('sea').onchange = applySea;
$('waterSrc').onchange = () => setWater($('waterSrc').value);
$('grid').onchange = () => { grid.visible = $('grid').checked; };
$('spin').onchange = () => {};
function applyWire() { if (cur()) cur().traverse((o) => { if (o.isMesh) [].concat(o.material).forEach((m) => { m.wireframe = $('wire').checked; }); }); }
$('wire').onchange = applyWire;

// H hides the panels
const panels = [...document.querySelectorAll('[data-window]')];   // every window of the page
addEventListener('keydown', (e) => {
  if (e.target.closest && e.target.closest('input,select,textarea')) return;
  if (e.code === 'KeyH') panels.forEach((p) => { p.hidden = !p.hidden; });
  if (e.code === 'KeyF') orbit.want = robot ? { target: orbit.target.clone(), dist: robot.def.length * 2.4 + 6 } : { target: new THREE.Vector3(0, 4, 0), dist: 150 * (model ? model.length / 114 : 1) };
});

/* ---------------- robot vessels (MarineKit) ---------------- */
// the sea lab's drive, moved here: AUTO wanders and turns back toward the middle; W/A/S/D steer; Q/E dive (the diver)
const rs = { auto: true, speed: 0.6, dive: 0, night: false, wake: true, work: false, keys: {} };
const drv = { x: 0, z: 0, yaw: 0, speed: 0 };
// the robots float and move by forces (js/behaviors/water/craft.js): thrust, drag, rudder, buoyancy, foils, thrusters
let craft = null;
const wake = MK.makeWake(); scene.add(wake.points);
const anchor = new THREE.Vector3(), lastAnchor = new THREE.Vector3();
let wander = 0;
const depthText = (v) => v.toFixed(0) + ' m';
function setRobot(id) {
  if (robot) { MK.disposeVessel(robot); robot = null; }
  robotId = id;
  const on = !!id;
  $('robotInfo').hidden = $('robotCtl').hidden = !on;
  $('shipInfo').hidden = $('shipCam').hidden = $('shipCtl').hidden = on;
  if (!on) return;
  if (model) { scene.remove(model.group); disposeObject(model.group, { textures: true }); model = null; }   // jak w rebuild()
  if (signal && signal.sending) signal.stop();
  signal = null; $('signal').classList.remove('on');
  const t0 = performance.now();
  robot = MK.buildVessel(id, { detail: +$('detail').value });
  buildMs = performance.now() - t0;
  scene.add(robot.group);
  Object.assign(drv, { x: 0, z: 0, yaw: 0, speed: 0 });
  const cd = craftDef(robot.def); craft = createCraft(cd, { x: 0, z: 0, yaw: 0, y: inDock() ? DOCK + cd.T0 + 0.1 : 0 });
  const d = robot.def;
  robotRows();
  $('robotName').textContent = d.name; $('robotRole').textContent = d.role;
  $('rWork').textContent = d.work; $('rDive').disabled = !d.maxDepth;
  document.title = `Vehicle lab · water — ${d.name} | GameLaboratory`;
  orbit.want = null; orbit.target.set(0, 1, 0); orbit.dist = d.length * 2.4 + 6; orbit.yaw = 2.4; orbit.pitch = 0.3;
  robot.body.getWorldPosition(lastAnchor);
  applyWire(); stats(); setSun();
}
function robotRows() {
  const d = robot.def, st = MK.modelStats(robot.group);
  $('robotRows').replaceChildren(...[['Length × width × height', `${d.length} × ${d.width} × ${d.height} m`], ['Top speed', Math.round(d.maxSpeed * 1.944) + ' knots'],
    ['Turns', `in ${d.turnRadius} m`], ['Cargo', d.cargo + ' t'], ['Dives to', d.maxDepth ? d.maxDepth + ' m' : '—'], ['Triangles', st.triangles.toLocaleString('en')]]
    .map(([k, v]) => el('tr', {}, el('td', { textContent: k }), el('td', { textContent: v }))));
}
// another detail: only the model is made again — the drive, the place, the pose and the camera stay
function remakeRobot() {
  const old = robot, t0 = performance.now(); robot = MK.buildVessel(robotId, { detail: +$('detail').value }); buildMs = performance.now() - t0;
  for (const k of ['group', 'body']) { robot[k].position.copy(old[k].position); robot[k].quaternion.copy(old[k].quaternion); }
  MK.disposeVessel(old); scene.add(robot.group); robotRows(); applyWire(); stats();
}
function robotNow() {
  const d = robot.def;
  $('robotNow').replaceChildren(...[['Speed', Math.round(Math.abs(drv.speed) * 1.944) + ' knots'], ['Depth', d.maxDepth ? robot.depth.toFixed(1) + ' m' : 'afloat']]
    .map(([k, v]) => el('tr', {}, el('td', { textContent: k }), el('td', { textContent: v }))));
}
function updateRobot(dt, t) {
  const def = robot.def;
  let input;
  if (rs.auto) {
    wander += dt;
    let steer = Math.sin(wander * 0.21) * 0.6 + Math.sin(wander * 0.53) * 0.25;
    if (Math.hypot(drv.x, drv.z) > 140) { const h = Math.atan2(-drv.x, -drv.z), d = Math.atan2(Math.sin(h - drv.yaw), Math.cos(h - drv.yaw)); steer = Math.max(-1, Math.min(1, d * 2)); }
    input = { throttle: rs.speed, steer };
  } else {
    const k = rs.keys;
    input = { throttle: (k.KeyW ? 1 : 0) - (k.KeyS ? 1 : 0), steer: (k.KeyA ? 1 : 0) - (k.KeyD ? 1 : 0) };
    if (def.maxDepth && (k.KeyQ || k.KeyE)) { rs.dive = Math.max(0, Math.min(45, rs.dive + ((k.KeyQ ? 1 : 0) - (k.KeyE ? 1 : 0)) * 4 * dt)); $('rDive').value = rs.dive; $('rDiveV').textContent = depthText(rs.dive); }   // the slider only shows it (its step is 0.5 m)
  }
  const S = craft.step(dt, { ...input, dive: rs.dive }, medium());
  drv.x = S.x; drv.z = S.z; drv.yaw = S.yaw; drv.speed = S.speed;
  robot.group.position.set(drv.x, 0, drv.z); robot.group.rotation.y = drv.yaw;
  const cy = Math.cos(drv.yaw), sy = Math.sin(drv.yaw);
  robot.update(t, dt, {
    pose: { y: S.y, pitch: S.pitch, roll: S.roll, lift: S.lift, depth: S.depth, onLand: S.onLand, vd: -S.vy },
    speed: drv.speed, steer: input.steer, dive: rs.dive, surface: (x, z) => waterAt(drv.x + x * cy + z * sy, drv.z - x * sy + z * cy),
    lights: rs.night ? 1 : (robot.depth > 6 ? 1 : 0), work: rs.work ? 1 : 0, wake: rs.wake && $('sea').checked ? wake : null,
  });
  wake.update(dt, (x, z) => waterAt(x, z));
  wake.material.uniforms.uLight.value = rs.night ? 0.15 : 1;
  // the camera rides along (the diver too, down); the sun's shadows follow
  robot.body.getWorldPosition(anchor);
  orbit.target.add(lastAnchor.sub(anchor).negate()); lastAnchor.copy(anchor);
  sun.position.copy(anchor).addScaledVector(sunDir, 200); sun.target.position.copy(anchor);
}
$('dAuto').onclick = () => { rs.auto = true; $('dAuto').classList.add('on'); $('dKeys').classList.remove('on'); };
$('dKeys').onclick = () => { rs.auto = false; $('dKeys').classList.add('on'); $('dAuto').classList.remove('on'); };
bindRange('rSpeed', (v) => Math.round(v * 100) + '%', (v) => { rs.speed = v; });
bindRange('rDive', depthText, (v) => { rs.dive = v; });
for (const [id, key, after] of [['rNight', 'night', setSun], ['rWake', 'wake'], ['rWork', 'work']])
  $(id).onclick = () => { rs[key] = !rs[key]; $(id).classList.toggle('on', rs[key]); if (after) after(); };
addEventListener('keydown', (e) => {
  if (!robot || (e.target.closest && e.target.closest('input,select,textarea'))) return;
  rs.keys[e.code] = true;
  if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyQ', 'KeyE'].includes(e.code) && rs.auto) $('dKeys').onclick();
});
addEventListener('keyup', (e) => { rs.keys[e.code] = false; });
const releaseKeys = () => { for (const k in rs.keys) rs.keys[k] = false; };   // okno w tle (blur, karta ukryta): klawisze puszczone — keyup mógł nie przyjść
onFocusLoss(releaseKeys);

/* ---------------- dimension labels ---------------- */
const dimEls = [];
function dimLabels() {
  const v = shipView(shipId).dims;
  return model && v ? v.labels : [];
}
const V = new THREE.Vector3();
const dimLines = new THREE.Group(); scene.add(dimLines);
function buildDimLines() {
  disposeObject(dimLines); dimLines.clear();
  const mat = new THREE.LineBasicMaterial({ color: 0xf2b84b, depthTest: false, transparent: true, opacity: 0.85 });
  const seg = (a, b) => { const g = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(...a), new THREE.Vector3(...b)]); const l = new THREE.Line(g, mat); l.renderOrder = 10; dimLines.add(l); };
  const v = shipView(shipId).dims, inf = SHIP_DIMS[shipId];
  if (!v || !inf) return;
  const h = inf.L / 2, y = v.loa, [by, bz] = v.beamAt;
  seg([0, y, -h], [0, y, h]); seg([0, y - 0.5, -h], [0, y + 0.5, -h]); seg([0, y - 0.5, h], [0, y + 0.5, h]);
  seg([-inf.B / 2, by, bz], [inf.B / 2, by, bz]);
}
// overall length and beam per ship (for the dimension lines), from a quick build of each
const SHIP_DIMS = {};
function updateDims() {
  const on = $('dimsChk').checked && model;
  dimLines.visible = !!on;
  const list = on ? dimLabels() : [];
  while (dimEls.length < list.length) { const d = el('div', { className: 'dim' }); $('dims').append(d); dimEls.push(d); }
  dimEls.forEach((d, i) => {
    if (i >= list.length) { d.hidden = true; return; }
    V.set(...list[i][1]); V.y += dimLines.position.y; V.project(camera);
    d.hidden = V.z > 1;
    d.textContent = list[i][0];
    d.style.transform = `translate(${(V.x + 1) / 2 * VS().w}px,${(1 - V.y) / 2 * VS().h}px) translate(-50%,-50%)`;
  });
}

/* ---------------- statistics, scale bar ---------------- */
function stats() {
  window.LabPerf.model(cur(), buildMs);   // the Performance window's Model (ui/shell/labwin.js)
}
function scaleBar() {
  // world metres per pixel at the orbit target
  const h = 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.position.distanceTo(orbit.target);
  const mpp = h / VS().h, steps = [1, 2, 5, 10, 20, 50, 100, 200];
  const m = steps.find((s) => s / mpp > 60) || 200;
  $('scaleBar').style.width = `${Math.round(m / mpp)}px`;
  $('scaleTxt').textContent = `${m} m`;
}

/* ---------------- loop ---------------- */
function resize() { fitTo(renderer, camera, post); }
addEventListener('resize', resize);
let last = performance.now(), frames = 0, fpsT = last;
function frame(now) {
  const dt = Math.min(0.05, Math.max(0, now - last) / 1000); last = now;
  stage.tick(dt);   // waves and clouds
  if ($('spin').checked && !drag) orbit.yaw += dt * 0.12;
  if (orbit.want) {
    const k = 1 - Math.exp(-dt * 4), w = orbit.want;
    orbit.target.lerp(w.target, k); orbit.dist += (w.dist - orbit.dist) * k;
    if (w.yaw !== undefined) { orbit.yaw += Math.atan2(Math.sin(w.yaw - orbit.yaw), Math.cos(w.yaw - orbit.yaw)) * k; orbit.pitch += (w.pitch - orbit.pitch) * k; }
    // there: the target, the distance and — where the view gives them — both angles
    const turned = w.yaw === undefined || (Math.abs(Math.atan2(Math.sin(w.yaw - orbit.yaw), Math.cos(w.yaw - orbit.yaw))) < 0.003 && Math.abs(w.pitch - orbit.pitch) < 0.003);
    if (turned && orbit.target.distanceTo(w.target) < 0.05 && Math.abs(w.dist - orbit.dist) < 0.05) { orbit.target.copy(w.target); orbit.dist = w.dist; if (w.yaw !== undefined) { orbit.yaw = w.yaw; orbit.pitch = w.pitch; } orbit.want = null; }
  }
  applyCamera();
  stage.follow(camera);   // the sky and the sea with the camera, the sky environment
  seaNormal.offset.x = (now / 1000) * 0.004; seaNormal.offset.y = (now / 1000) * 0.0025;
  if (action) applyGuns(now / 1000);
  if (robot) updateRobot(dt, now / 1000);
  if (signal) signal.update(dt, camera, 0.1);
  updateDive(dt);
  dimLines.position.y = model ? model.group.position.y : 0;
  updateDims(); scaleBar();
  window.LabPerf.begin(renderer);
  post.render(scene, camera);
  window.LabPerf.end(renderer);   // the Performance window and the bottom bar
  frames++;
  if (now - fpsT > 500) {
    frames = 0; fpsT = now;
    if (robot) robotNow();
  }
  requestAnimationFrame(frame);
}

fillInfo(); setCams(); rebuild(); buildDimLines(); setSun(); resize();   // rebuild() sets SHIP_DIMS
if (robotId) setRobot(robotId);
if (shipId !== SHIP_IDS[0]) { const c = shipView(shipId).cams; if (c) { orbit.target.set(...c[0][1]); orbit.dist = c[0][2]; orbit.yaw = c[0][3]; orbit.pitch = c[0][4]; } }
window.__lab = { scene, camera, orbit, get model() { return model; }, get robot() { return robot; }, get signal() { return signal; }, rebuild, setDive, dive, setRobot, rs, drv };
requestAnimationFrame(frame);
