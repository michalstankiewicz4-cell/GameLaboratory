// Laboratorium wnętrz (labs/interiors.html): wnętrza z js/models/interiors/ na scenie bazowej laboratorium
// (js/labs/shared/lab-stage.js) bez gruntu, nieba i słońca — jak podziemie bez jaskini w scenie: światło dają lampy
// wnętrza. Modele: pokój z kafelkami (tiled-room.js) i podziemne laboratorium akceleratora (accelerator-lab.js: sala
// z monitorami CRT, tunel z linią wiązki, korytarz w skale). Okna: Opis, Ustawienia (PARAMS modelu), Kamera (widoki
// modelu), Wydajność. Monitory: klik w ekran — przybliżenie (js/render/video/screen-focus.js), klik w wyłącznik —
// zasilanie (włączenie rozmagnesowuje kineskop; dźwięk — zdarzenie modelu, js/audio/model-sounds.js).
// Okno Obraz: cienie lamp (brak, ostre, miękkie — js/render/lamp-shadows.js) i przyciemnienie zakamarków (look.setAO).
// Wygląd kamery pokoju — ten sam co w gotowej scenie (js/scene/ready/tiled-room-look.js). Dla AI: InteriorsApi.
import * as THREE from '../../../vendor/three/three.module.js';
import { createLabStage } from '../shared/lab-stage.js';
import { createOrbit } from '../shared/orbit.js';
import { loadState } from '../shared/saved.js';
import { LOOK_DEFAULTS } from '../../render/sea/look.js';
import { buildTiledRoom, DEFAULTS, PARAMS } from '../../models/interiors/tiled-room.js';
import { buildAcceleratorLab, DEFAULTS as ACC_DEFAULTS, PARAMS as ACC_PARAMS } from '../../models/interiors/accelerator-lab.js';
import { buildFilmStudio, DEFAULTS as FILM_DEFAULTS, PARAMS as FILM_PARAMS, HOSTS } from '../../models/interiors/film-studio.js';
import { STUDIO_LOOK } from '../../render/film/studio-look.js';
import { character } from '../../models/characters/index.js';
import { STUDIO_CATS, STUDIO_MODELS } from '../../models/studio/index.js';
import { dispose as disposeStudio } from '../../models/studio/common.js';
import { SENSORS, ASPECTS, frameOnSensor, fov, apertureDiameter } from '../../render/film/lens.js';
import { monitorOf, createFocus } from '../../render/video/screen-focus.js';
import { hearModel } from '../../audio/model-sounds.js';
import { ROOM_LOOK } from '../../scene/ready/tiled-room-look.js';
import { createLampShadows } from '../../render/lamp-shadows.js';
import { onGestureEnd } from '../../core/gesture.js';

const $ = (id) => document.getElementById(id);
const PL = ((window.LabMenu && window.LabMenu.LANG) || 'en') === 'pl';
const T = (en, pl) => (PL ? pl : en);
// teksty strony po polsku (strona po angielsku z data-pl, data-tip-pl)
if (PL) {
  document.documentElement.lang = 'pl';
  for (const e of document.querySelectorAll('[data-pl]')) if (e.tagName !== 'TITLE') e.textContent = e.dataset.pl;
  for (const e of document.querySelectorAll('[data-tip-pl]')) e.title = e.dataset.tipPl;
  const tp = document.querySelector('title[data-pl]'); if (tp) document.title = tp.dataset.pl;
} else for (const e of document.querySelectorAll('[data-tip]')) e.title = e.dataset.tip;
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const num = (v, d) => v.toLocaleString(PL ? 'pl-PL' : 'en-US', { minimumFractionDigits: d, maximumFractionDigits: d });

// dwa modele: stan każdego osobno (pokój — dawny klucz v1, bez zmian; laboratorium akceleratora — własny)
const KEY = 'gameLab.interiors.v1', KEY_ACC = 'gameLab.interiors.accel.v1', KEY_FILM = 'gameLab.interiors.film.v1', KEY_MODEL = 'gameLab.interiors.model';
const rangeIn = (P) => (k) => (v) => { const p = P.find((q) => q[0] === k); return !!p && v >= p[3] && v <= p[4]; };   // brak reguły — nie przechodzi
const MODELS = {
  tiled: { params: PARAMS, defaults: DEFAULTS, state: null, key: KEY },
  accel: { params: ACC_PARAMS, defaults: Object.fromEntries(ACC_PARAMS.map((p) => [p[0], ACC_DEFAULTS[p[0]]])), state: null, key: KEY_ACC },
  film: { params: FILM_PARAMS, defaults: FILM_DEFAULTS, state: null, key: KEY_FILM },
};
const HOST_KEYS = ['hostA', 'hostB'];   // kto siedzi w fotelach studia filmowego
// pojedyncze modele studia (StudioKit), każdy na gładkiej podłodze — bez ustawień, w kategoriach na liście
for (const m of STUDIO_MODELS) MODELS['studio:' + m.id] = { params: [], defaults: {}, state: null, key: 'gameLab.interiors.single', single: m };
for (const m of Object.values(MODELS)) m.state = m.single ? {} : loadState(m.key, { ...m.defaults }, { ...Object.fromEntries(m.params.map((p) => [p[0], rangeIn(m.params)(p[0])])), ...Object.fromEntries(HOST_KEYS.map((k) => [k, HOSTS])) });
let model = 'tiled'; try { const v = localStorage.getItem(KEY_MODEL); if (typeof v === 'string' && Object.hasOwn(MODELS, v)) model = v; } catch { /* tryb prywatny */ }
const cur = () => MODELS[model], S = () => cur().state;
const save = () => { try { if (!cur().single) localStorage.setItem(cur().key, JSON.stringify(S())); localStorage.setItem(KEY_MODEL, model); } catch { /* tryb prywatny */ } };

/* ---------------- scena: bez gruntu, nieba i słońca (wnętrze) ---------------- */
if (window.LabLoad) window.LabLoad.step(T('Scene', 'Scena'), 0.3);
const stage = createLabStage($('view'), { far: 200, near: 0.03, surface: 'none' });
const { scene, camera, base, look } = stage;
base.setSkyMode('space'); base.sun.intensity = 0; base.sun.castShadow = false; base.hemi.intensity = 0;
const ACC_LOOK = { exposure: 1.0, autoExposure: 0, tone: 1, contrast: 1.06, saturation: 1.0, vibrance: 0.05, temperature: -0.04, tint: 0, bloom: 0.55, vignette: 0.3, grain: 0.06, ca: 0, distortion: 0, droplets: 0, dirt: 0, glare: 0.15, sharpen: 0.1 };
function applyLook() {
  if (model === 'film' || cur().single) { look.set({ ...LOOK_DEFAULTS, ...STUDIO_LOOK }, 'A'); look.set({ ...LOOK_DEFAULTS, exposure: STUDIO_LOOK.exposure }, 'B'); }
  else if (model === 'tiled') { look.set({ ...LOOK_DEFAULTS, ...ROOM_LOOK.data }, 'A'); look.set({ ...LOOK_DEFAULTS, exposure: ROOM_LOOK.data.exposure }, 'B'); }
  else { look.set({ ...LOOK_DEFAULTS, ...ACC_LOOK }, 'A'); look.set({ ...LOOK_DEFAULTS, exposure: ACC_LOOK.exposure }, 'B'); }
}

/* ---------------- obraz: cienie lamp i zakamarki ---------------- */
const SHADOWS = { off: T('Off', 'Brak'), sharp: T('Sharp', 'Ostre'), soft: T('Soft', 'Miękkie') };
const KEY_IMAGE = 'gameLab.interiors.image.v1', IMAGE_DEF = { shadows: 'soft', ao: 0.7, aoRadius: 0.5 };
const IMAGE_OK = { shadows: (v) => typeof v === 'string' && Object.hasOwn(SHADOWS, v), ao: (v) => v >= 0 && v <= 1, aoRadius: (v) => v >= 0.05 && v <= 2 };
const I = loadState(KEY_IMAGE, { ...IMAGE_DEF }, IMAGE_OK);
let lampShadows = null;
function applyImage() {
  base.setShadows({ soft: I.shadows === 'soft' });
  if (lampShadows) lampShadows.setMax(I.shadows === 'off' ? 0 : 4);
  look.setAO(I.ao, I.aoRadius);
  $('shadows').value = I.shadows; $('ao').value = I.ao; $('aoV').textContent = I.ao > 0 ? `${Math.round(I.ao * 100)} %` : T('off', 'wył.');
  $('aoRadius').value = I.aoRadius; $('aoRadiusV').textContent = `${num(I.aoRadius, 2)} m`;
}
const imageChanged = () => { try { localStorage.setItem(KEY_IMAGE, JSON.stringify(I)); } catch { /* tryb prywatny */ } applyImage(); };
$('shadows').replaceChildren(...Object.entries(SHADOWS).map(([k, l]) => el('option', { value: k, textContent: l })));
$('shadows').addEventListener('change', () => { I.shadows = $('shadows').value; imageChanged(); });
for (const k of ['ao', 'aoRadius']) $(k).addEventListener('input', () => { I[k] = +$(k).value; imageChanged(); });

/* ---------------- wnętrze ---------------- */
let room = null, monitors = [], onAir = -1;   // onAir — numer kamery studia, z której patrzymy (−1 — kamera wolna)
// pojedynczy model: tło bezcieniowe (podłoga przechodzi łukiem w ścianę), softbox z przodu i światło z tyłu (model lampy świeci sam)
function buildSingle(m) {
  const group = new THREE.Group(), cove = [[0, 0], [5.5, 0], ...Array.from({ length: 12 }, (_, i) => { const a = (i + 1) / 12 * Math.PI / 2; return [5.5 + 2 * Math.sin(a), 2 - 2 * Math.cos(a)]; }), [7.5, 9]].map(([x, y]) => new THREE.Vector2(x, y)),
    floor = new THREE.Mesh(new THREE.LatheGeometry(cove.reverse(), 96), new THREE.MeshStandardMaterial({ color: 0x8a9096, roughness: 0.85 })); floor.receiveShadow = true; group.add(floor);
  const it = m.build(); it.group.position.y = m.lift || 0; group.add(it.group);
  const lamp = (x, y, z, cd, size) => { const l = new THREE.SpotLight(0xfff4e6, cd, 0, 0.7, 0.7, 2); l.position.set(x, y, z); l.target.position.set(0, m.y, 0); l.userData.lampSize = size; group.add(l, l.target); };
  lamp(-2.4, 3.4, 2.8, 95, 0.35); lamp(2.6, 3, -2.4, 60, 0.2); group.add(new THREE.HemisphereLight(0xdfe6ee, 0x55504a, 1.5));
  return { group, it, tick(t, dt) { if (it.tick) it.tick(t, dt); }, dispose() { disposeStudio(it.group); floor.geometry.dispose(); floor.material.dispose(); } };
}
const focus = createFocus(camera);
let pending = null, kept = null;   // odłożona przebudowa (rebuild); kept — model i ustawienia wnętrza, które stoi
// budowa, która po błędzie wraca do ustawień stojącego wnętrza (i rzuca błąd dalej)
function tryBuild() {
  try { build(); } catch (e) {
    if (kept) { if (kept.model === model) Object.assign(S(), kept.state); else model = kept.model; $('model').value = model; paramsUI(); }
    $('status').textContent = e.message; if (window.LabLog) window.LabLog.add('error', 'Interiors: ' + e.message); throw e;
  }
  save();
}
function build() {
  pending = null;   // ta budowa zastępuje odłożoną (suwak sprzed zmiany wnętrza)
  // nowe wnętrze najpierw: gdy się nie zbuduje, zostaje poprzednie z cieniami i ustawieniami (kept)
  const s = S(), next = model === 'tiled' ? buildTiledRoom(s) : cur().single ? buildSingle(cur().single) : model === 'film' ? buildFilmStudio(s) : buildAcceleratorLab({ ...ACC_DEFAULTS, ...s });
  if (lampShadows) { lampShadows.dispose(); lampShadows = null; }
  if (room) { scene.remove(room.group); room.dispose(); }
  monitors = []; if (focus.active) focus.back();
  room = next; scene.add(room.group); kept = { model, state: { ...s } };
  if (model === 'tiled') {
    if (room.panels < s.panels) { s.panels = room.panels; save(); const p = document.querySelector('#params input[data-key=panels]'); if (p) { p.value = s.panels; p.dispatchEvent(new Event('fit')); } }   // w małym pokoju mieści się mniej paneli
    const tiles = Math.round((s.w * s.d + 2 * (s.w + s.d) * s.h) / 0.0225);
    $('status').textContent = `${num(s.w, 2)} × ${num(s.d, 2)} × ${num(s.h, 2)} m · ${T('water', 'woda')} ${Math.round(s.water * 100)} cm`;
    if (window.LabPerf) window.LabPerf.modelRows([[T('Floor', 'Podłoga'), `${num(s.w * s.d, 1)} m²`], [T('Tiles', 'Kafle'), num(tiles, 0)], [T('Water', 'Woda'), `${num(s.w * s.d * s.water * 1000, 0)} l`], [T('Light panels', 'Panele świetlne'), String(s.panels * s.panels)]]);
  } else if (cur().single) {
    const m = cur().single;
    let tris = 0, parts = 0; room.it.group.traverse((q) => { if (q.isMesh) { parts++; tris += (q.geometry.index ? q.geometry.index.count : q.geometry.attributes.position.count) / 3 * (q.isInstancedMesh ? q.count : 1); } });
    const b = new THREE.Box3().setFromObject(room.it.group), v = b.getSize(new THREE.Vector3());
    $('status').textContent = `${T(STUDIO_CATS[m.cat].label, STUDIO_CATS[m.cat].labelPl)} · ${num(v.x, 2)} × ${num(v.y, 2)} × ${num(v.z, 2)} m`;
    if (window.LabPerf) window.LabPerf.modelRows([[T('Model', 'Model'), T(m.name, m.namePl)], [T('Parts', 'Części'), String(parts)], [T('Triangles', 'Trójkąty'), num(Math.round(tris), 0)]]);
  } else if (model === 'film') {
    room.setLive(onAir); room.hideCameras(onAir >= 0);   // obraz z kamery trwa: jej lampka, bez kamer w kadrze
    $('status').textContent = `${num(s.w, 1)} × ${num(s.d, 1)} × ${num(s.h, 1)} m · ${T('4 cameras', '4 kamery')}`;
    if (window.LabPerf) window.LabPerf.modelRows([[T('Cameras', 'Kamery'), String(room.cameras.length)], [T('Lamps with shadows', 'Lampy z cieniem'), '4']]);
  } else {
    for (const c of room.consoles) { const m = c.monitor; monitors.push(m); hearModel(m); m.userData.setOn(false); m.userData.setOn(true); }   // treść ekranów — domyślna z modelu
    $('status').textContent = T(`Tunnel ${s.tunnel} m · beam line ${num(room.beamline.length, 1)} m · rock corridor ${s.corridor} m`, `Tunel ${s.tunnel} m · linia wiązki ${num(room.beamline.length, 1)} m · korytarz w skale ${s.corridor} m`);
    if (window.LabPerf) window.LabPerf.modelRows([[T('Beam line', 'Linia wiązki'), `${num(room.beamline.length, 1)} m`], [T('Monitors', 'Monitory'), String(monitors.length)], [T('Room', 'Sala'), `${room.info.room[0]} × ${room.info.room[1]} m`]]);
  }
  lampShadows = createLampShadows(room.group, { max: I.shadows === 'off' ? 0 : 4, renderer: stage.renderer, still: !(room.hosts && (room.hosts.A || room.hosts.B)) });   // wnętrze stoi: mapa każdej lampy raz; ruszają się tylko prowadzący
}
const REBUILD_MS = 150;
let lastBuild = -Infinity;
const rebuild = () => {
  if (pending) return; const mine = pending = {};
  setTimeout(() => requestAnimationFrame(() => { if (pending !== mine) return; lastBuild = performance.now(); try { tryBuild(); } catch { /* opisany w pasku i dzienniku */ } }), Math.max(0, REBUILD_MS - (performance.now() - lastBuild)));
};

// okno Ustawienia: suwaki z PARAMS modelu
const fmt = (k, v) => (k === 'panels' ? `${v} × ${v}` : k === 'water' ? `${num(v * 100, 1)} cm` : k === 'seed' ? String(v) : `${num(v, model === 'accel' ? 0 : 2)} m`);
function paramsUI() {
  $('params').replaceChildren(...cur().params.map(([k, en, pl, min, max, step]) => {
    const inp = el('input', { type: 'range', min, max, step, value: S()[k] }), out = el('output', { textContent: fmt(k, S()[k]) });
    inp.dataset.key = k; inp.addEventListener('fit', () => { out.textContent = fmt(k, S()[k]); });
    inp.addEventListener('input', () => { S()[k] = +inp.value; out.textContent = fmt(k, S()[k]); rebuild(); });
    return el('div', { className: 'row' }, el('span', { textContent: T(en, pl) }), inp, out);
  }));
  if (model === 'film') for (const [k, en, pl] of [['hostA', 'Left chair', 'Lewy fotel'], ['hostB', 'Right chair', 'Prawy fotel']]) {
    const sel = el('select'); sel.append(...HOSTS.map((id) => el('option', { value: id, textContent: id ? T(character(id).name, character(id).namePl) : T('Empty', 'Pusty') }))); sel.value = S()[k];
    sel.addEventListener('change', () => { S()[k] = sel.value; rebuild(); }); $('params').append(el('div', { className: 'row' }, el('span', { textContent: T(en, pl) }), sel, el('output')));
  }
  $('roomNote').hidden = model !== 'tiled'; $('filmNote').hidden = model !== 'film'; $('singleNote').hidden = !cur().single; $('defaults').hidden = !!cur().single; $('flash').hidden = model !== 'accel';
}
$('defaults').addEventListener('click', () => { Object.assign(S(), cur().defaults); save(); paramsUI(); rebuild(); });
// strzał w tarczę: błysk w komorze próżniowej (AccelKit — rozbłysk, poświata przez okna, iskry, światło na sali)
$('flash').addEventListener('click', () => { if (room && room.beamline) room.beamline.flash(1, 3); });
// lista: wnętrza ze strony, a pod nimi modele studia — każda kategoria osobną grupą
$('model').append(...Object.entries(STUDIO_CATS).map(([c, x]) => { const og = el('optgroup', { label: `${T('Studio', 'Studio')}: ${T(x.label, x.labelPl).toLowerCase()}` }); og.append(...STUDIO_MODELS.filter((m) => m.cat === c).map((m) => el('option', { value: 'studio:' + m.id, textContent: T(m.name, m.namePl) }))); return og; }));
$('model').value = model;
$('model').addEventListener('change', () => { model = $('model').value; onAir = -1; save(); applyLook(); paramsUI(); build(); camsUI(); setCam(Object.keys(camList())[0]); });

/* ---------------- kamera ---------------- */
const orbit = createOrbit({ target: new THREE.Vector3(0, 1.5, 0), dist: 14, yaw: 0.7, pitch: 0.6, distMin: 0.3, distMax: 80, pitchMin: -1.2 }).watchKeys();
const camList = () => {
  const s = S();
  if (model === 'tiled') return {
    outside: [T('Outside', 'Z zewnątrz'), () => ({ t: [0, s.h / 2, 0], dist: Math.max(s.w, s.d) * 1.5, yaw: 0.7, pitch: 0.6 })],
    inside: [T('Inside', 'W środku'), () => ({ t: [0, 1.65, 0], dist: Math.min(s.w, s.d) * 0.3, yaw: 0.25, pitch: 0.05 })],
  };
  if (cur().single) { const m = cur().single; return {
    front: [T('Front', 'Przód'), () => ({ t: [0, m.y, 0], dist: m.dist, yaw: 0.45, pitch: 0.16 })], side: [T('Side', 'Bok'), () => ({ t: [0, m.y, 0], dist: m.dist, yaw: Math.PI / 2, pitch: 0.1 })],
    back: [T('Back', 'Tył'), () => ({ t: [0, m.y, 0], dist: m.dist, yaw: Math.PI - 0.5, pitch: 0.16 })], top: [T('Top', 'Góra'), () => ({ t: [0, m.y, 0], dist: m.dist, yaw: 0.2, pitch: 1.2 })],
  }; }
  if (model === 'film') return {
    outside: [T('Outside', 'Z zewnątrz'), () => ({ t: [0, 1, 1.2], dist: s.d * 1.35, yaw: 0.6, pitch: 0.62 })], inside: [T('Studio floor', 'Z planu'), () => ({ t: [0, 1.2, 0.2], dist: 4.6, yaw: 0.5, pitch: 0.13 })],
    ...Object.fromEntries(room.cameras.map((c, i) => [c.id, [T(c.name, c.namePl), () => ({ cam: i })]])),
  };
  const Tn = s.tunnel;
  return {
    outside: [T('Overview', 'Całość'), () => ({ t: [Tn / 2 + 2, 0, 0], dist: Tn * 1.6 + 10, yaw: 0.5, pitch: 0.8 })],
    lab: [T('Laboratory', 'Laboratorium'), () => ({ t: [Tn + 4.6, 1.1, 2.9], dist: 3.6, yaw: Math.PI - 0.3, pitch: 0.12 })],
    tunnel: [T('Tunnel', 'Tunel'), () => ({ t: [Tn - 3, 1.6, 0.6], dist: 2.2, yaw: Math.PI / 2 - 0.1, pitch: 0.08 })],
    rock: [T('Rock corridor', 'Korytarz w skale'), () => ({ t: [-1.35, 1.4, -2.5], dist: 3.2, yaw: 0.12, pitch: 0.05 })],
  };
};
// obraz z kamery studia: kadr z obiektywu modelu (Super 35, 16 : 9), głębia ostrości z ogniskowej i przysłony;
// pozostałych kamer w tym obrazie nie widać. Przeciągnięcie albo ruch klawiszami wraca do kamery wolnej.
const FRAME = frameOnSensor(SENSORS.s35, ASPECTS['16:9'].a), FREE_FOV = camera.fov, lp = new THREE.Vector3();
function goLive(i) {
  onAir = model === 'film' && room && room.cameras && room.cameras[i] ? i : -1;
  if (room && room.setLive) { room.setLive(onAir); room.hideCameras(onAir >= 0); }
  if (onAir < 0) { look.setDof(null); if (camera.fov !== FREE_FOV) { camera.fov = FREE_FOV; camera.updateProjectionMatrix(); } if (camera.near !== 0.03) { camera.near = 0.03; camera.updateProjectionMatrix(); } }
}
// z obrazu kamery do kamery wolnej, z tego samego miejsca
// i z tym samym kierunkiem: cel orbity staje przed obiektywem, w odległości dotychczasowego celu (w granicach orbity)
function leaveLive() {
  const p = camera.position.clone(), f = camera.getWorldDirection(new THREE.Vector3()), L = orbit.limits; goLive(-1);
  orbit.dist = Math.min(L.distMax, Math.max(L.distMin, p.distanceTo(orbit.target))); orbit.yaw = Math.atan2(-f.x, -f.z); orbit.pitch = Math.asin(Math.max(-1, Math.min(1, -f.y)));
  orbit.target.copy(p).addScaledVector(f, orbit.dist);
}
function placeLive(time) {
  const c = room.cameras[onAir]; if (c.id === 'dolly') room.dolly(Math.sin(time * 0.35));   // przejazd tam i z powrotem w 18 s
  c.lens.updateWorldMatrix(true, false); camera.matrixWorld.copy(c.lens.matrixWorld).decompose(camera.position, camera.quaternion, camera.scale); camera.scale.set(1, 1, 1);
  // kadr 16 : 9 mieści się w widoku o dowolnych proporcjach (widać trochę więcej u góry albo po bokach)
  const h = 2 * Math.atan(Math.max(Math.tan(fov(c.focal, FRAME.h) / 2), Math.tan(fov(c.focal, FRAME.w) / 2) / camera.aspect)) * 180 / Math.PI;
  if (Math.abs(camera.fov - h) > 1e-4) { camera.fov = h; camera.updateProjectionMatrix(); }
  look.setDof({ aperture: apertureDiameter(c.focal, c.stop), focus: Math.max(0.3, lp.copy(c.target).distanceTo(camera.position)) });
}
const setCam = (id) => { const c = camList()[id]; if (!c) return; const v = c[1](); if (focus.active) focus.back(); goLive(v.cam ?? -1); if (v.cam !== undefined) return; orbit.target.set(...v.t); Object.assign(orbit, { dist: v.dist, yaw: v.yaw, pitch: v.pitch }); };
function camsUI() { $('cams').replaceChildren(...Object.entries(camList()).map(([id, [label]]) => { const b = el('button', { type: 'button', textContent: label }); b.onclick = () => setCam(id); return b; })); }
const cv = stage.renderer.domElement;
let drag = null, moved = 0;
cv.addEventListener('pointerdown', (e) => { drag = [e.clientX, e.clientY]; moved = 0; cv.setPointerCapture(e.pointerId); });
cv.addEventListener('pointermove', (e) => { if (!drag) return; const dx = e.clientX - drag[0], dy = e.clientY - drag[1]; moved += Math.abs(dx) + Math.abs(dy); if (onAir >= 0 && moved > 5) leaveLive();
  if (!focus.active && onAir < 0) orbit.rotate(dx, dy); drag = [e.clientX, e.clientY]; });
cv.addEventListener('pointerup', (e) => { if (drag && moved < 5) click(e); });
onGestureEnd(cv, () => { drag = null; });
cv.addEventListener('wheel', (e) => { e.preventDefault(); if (!focus.active && onAir < 0) orbit.zoomBy(e.deltaY); }, { passive: false });
addEventListener('keydown', (e) => { if (e.key === 'Escape' && focus.active) focus.back(); });
// klik: wyłącznik monitora — zasilanie; ekran — przybliżenie (drugi klik w ten sam ekran — z powrotem)
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
function click(e) {
  if (!monitors.length) return;
  const r = cv.getBoundingClientRect(); ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  ray.setFromCamera(ndc, camera);
  const hit = ray.intersectObjects(monitors, true)[0];
  if (!hit) { if (focus.active) focus.back(); return; }
  const m = monitorOf(hit.object); if (!m) return;
  if (hit.object === m.userData.power) { m.userData.setOn(!m.userData.on); return; }
  if (focus.active && focus.monitor === m) focus.back(); else focus.to(m);
}

/* ---------------- pętla ---------------- */
let last = performance.now(), t = 0;
function loop(now) {
  const dt = Math.min(0.1, Math.max(0, (now - last) / 1000)); last = now; t += dt;   // pierwsza klatka: bez ujemnego kroku
  if (onAir >= 0 && orbit.keysMove()) leaveLive();
  if (onAir >= 0) placeLive(t); else if (!focus.update(dt)) { orbit.moveKeys(dt, 1); orbit.place(camera); }
  if (room) room.tick(t, dt);   // zmarszczki wody, monitory, diody
  if (lampShadows) { camera.updateMatrixWorld(); lampShadows.update(camera); }
  stage.render(dt);
  requestAnimationFrame(loop);
}

// InteriorsApi — dla AI i testów: model('tiled' | 'accel' | 'film' | 'studio:<model>') — bez argumentu bieżący, get() — ustawienia bieżącego modelu, set({ … }) — tylko
// poprawne wartości (w granicach PARAMS modelu; w studiu filmowym też hostA, hostB — id postaci albo ''), defaults(), view(id), views(), params — opis suwaków; monitory
// image({ shadows: 'off' | 'sharp' | 'soft', ao: 0…1, aoRadius: 0,05…2 m }) — okno Obraz (bez argumentu — stan);
// (laboratorium akceleratora): monitors() → [{ role, on }], power(i, on), degauss(i), zoom(i | null), flash(siła 0…1) — strzał w tarczę
window.InteriorsApi = {
  get params() { return cur().params.map(([key, label, labelPl, min, max, step]) => ({ key, label, labelPl, min, max, step })); },
  model(id) { if (id === undefined) return model; if (typeof id !== 'string' || !Object.hasOwn(MODELS, id)) return { ok: false, models: Object.keys(MODELS) }; model = id; onAir = -1; $('model').value = id; tryBuild(); applyLook(); paramsUI(); camsUI(); setCam(Object.keys(camList())[0]); return { ok: true }; },
  get: () => ({ model, ...S() }),
  set(o = {}) {
    if (!o || typeof o !== 'object' || Array.isArray(o)) throw new Error('InteriorsApi.set: an object with settings, e.g. { w: 9 }');
    // cała zmiana sprawdzona przed zapisem: własny klucz stanu (nie „constructor”), liczba w zakresie suwaka
    const bad = [], ok = {}, P = cur().params, range = rangeIn(P);
    for (const [k, v] of Object.entries(o && typeof o === 'object' ? o : {})) { if (Object.hasOwn(cur().defaults, k) && HOST_KEYS.includes(k)) { if (HOSTS.includes(v)) ok[k] = v; else bad.push(k); continue; } if (!Object.hasOwn(cur().defaults, k) || typeof v !== 'number' || !range(k)(v)) bad.push(k); else ok[k] = k === 'panels' || k === 'seed' ? Math.round(v) : v; }
    if (Object.keys(ok).length) { Object.assign(S(), ok); tryBuild(); paramsUI(); }
    return bad.length ? { ok: false, bad, state: { ...S() } } : { ok: true, state: { ...S() } };
  },
  defaults() { Object.assign(S(), cur().defaults); tryBuild(); paramsUI(); return { ...S() }; },
  image(o) {
    if (o === undefined) return { ...I, lamps: lampShadows ? lampShadows.active.length : 0 };
    if (!o || typeof o !== 'object' || Array.isArray(o)) throw new Error("InteriorsApi.image: an object, e.g. { shadows: 'soft', ao: 0.7, aoRadius: 0.5 }");
    const bad = Object.entries(o).filter(([k, v]) => !Object.hasOwn(IMAGE_OK, k) || typeof v !== typeof IMAGE_DEF[k] || !IMAGE_OK[k](v)).map(([k]) => k);
    if (bad.length) return { ok: false, bad, state: { ...I } };
    Object.assign(I, o); imageChanged(); return { ok: true, state: { ...I } };
  },
  views: () => Object.keys(camList()),
  view(id = 'outside') { if (typeof id !== 'string' || !Object.hasOwn(camList(), id)) return { ok: false, views: Object.keys(camList()) }; setCam(id); return { ok: true }; },
  monitors: () => (room && room.consoles ? room.consoles.map((c) => ({ role: c.role, on: c.monitor.userData.on })) : []),
  power(i, on = true) { const m = Number.isInteger(i) ? monitors[i] : null; if (!m) return { ok: false, error: 'monitor index 0…' + (monitors.length - 1) }; m.userData.setOn(!!on); return { ok: true }; },
  degauss(i) { const m = Number.isInteger(i) ? monitors[i] : null; if (!m) return { ok: false, error: 'monitor index 0…' + (monitors.length - 1) }; m.userData.degauss(); return { ok: true }; },
  flash(strength = 1) { if (!room || !room.beamline) return { ok: false, error: 'accelerator laboratory only' }; if (!(Number.isFinite(strength) && strength >= 0 && strength <= 1)) return { ok: false, error: 'strength: 0…1' }; room.beamline.flash(strength, 3); return { ok: true }; },
  zoom(i) { if (i == null) { focus.back(); return { ok: true }; } const m = Number.isInteger(i) ? monitors[i] : null; if (!m) return { ok: false, error: 'monitor index 0…' + (monitors.length - 1) }; focus.to(m); return { ok: true }; },
};

applyLook(); paramsUI(); applyImage(); build(); camsUI(); setCam(Object.keys(camList())[0]);
if (window.LabLoad) window.LabLoad.step(T('Room', 'Pokój'), 1);
requestAnimationFrame(loop);
