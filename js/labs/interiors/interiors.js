// Laboratorium wnętrz (labs/interiors.html): pokój z kafelkami (js/models/interiors/tiled-room.js) na scenie bazowej
// laboratorium (js/labs/shared/lab-stage.js) bez gruntu, nieba i słońca — jak podziemie bez jaskini w scenie: światło
// dają tylko panele pokoju. Okna: Opis, Pokój (wymiary, głębokość wody, panele — PARAMS modelu), Kamera (z zewnątrz,
// w środku), Wydajność. Wygląd kamery — ten sam co w gotowej scenie (js/labs/interiors/look.js). Dla AI: InteriorsApi.
import * as THREE from '../../../vendor/three/three.module.js';
import { createLabStage } from '../shared/lab-stage.js';
import { createOrbit } from '../shared/orbit.js';
import { loadState } from '../shared/saved.js';
import { LOOK_DEFAULTS } from '../../render/sea/look.js';
import { buildTiledRoom, DEFAULTS, PARAMS } from '../../models/interiors/tiled-room.js';
import { ROOM_LOOK } from './look.js';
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
}
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const num = (v, d) => v.toLocaleString(PL ? 'pl-PL' : 'en-US', { minimumFractionDigits: d, maximumFractionDigits: d });

const KEY = 'gameLab.interiors.v1';
const range = (k) => (v) => { const p = PARAMS.find((q) => q[0] === k); return !!p && v >= p[3] && v <= p[4]; };   // brak reguły — nie przechodzi
const S = loadState(KEY, { ...DEFAULTS }, Object.fromEntries(PARAMS.map((p) => [p[0], range(p[0])])));
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* tryb prywatny */ } };

/* ---------------- scena: bez gruntu, nieba i słońca (wnętrze) ---------------- */
if (window.LabLoad) window.LabLoad.step(T('Scene', 'Scena'), 0.3);
const stage = createLabStage($('view'), { far: 200, near: 0.03, surface: 'none' });
const { scene, camera, base, look } = stage;
base.setSkyMode('space'); base.sun.intensity = 0; base.hemi.intensity = 0;
look.set({ ...LOOK_DEFAULTS, ...ROOM_LOOK.data }, 'A'); look.set({ ...LOOK_DEFAULTS, exposure: ROOM_LOOK.data.exposure }, 'B');

/* ---------------- pokój ---------------- */
let room = null;
function build() {
  if (room) { scene.remove(room.group); room.dispose(); }
  room = buildTiledRoom(S); scene.add(room.group);
  const tiles = Math.round((S.w * S.d + 2 * (S.w + S.d) * S.h) / 0.0225);
  $('status').textContent = `${num(S.w, 2)} × ${num(S.d, 2)} × ${num(S.h, 2)} m · ${T('water', 'woda')} ${Math.round(S.water * 100)} cm`;
  if (window.LabPerf) window.LabPerf.modelRows([[T('Floor', 'Podłoga'), `${num(S.w * S.d, 1)} m²`], [T('Tiles', 'Kafle'), num(tiles, 0)], [T('Water', 'Woda'), `${num(S.w * S.d * S.water * 1000, 0)} l`], [T('Light panels', 'Panele świetlne'), String(S.panels * S.panels)]]);
}
// przebudowa najwyżej co 150 ms (przeciąganie suwaka nie odtwarza pokoju i odbicia wody w każdej klatce); ostatnia
// wartość zawsze trafia do pokoju — zaplanowana przebudowa czyta stan w chwili budowy
const REBUILD_MS = 150;
let pending = false, lastBuild = -Infinity;
const rebuild = () => {
  if (pending) return; pending = true;
  setTimeout(() => requestAnimationFrame(() => { pending = false; lastBuild = performance.now(); build(); }), Math.max(0, REBUILD_MS - (performance.now() - lastBuild)));
};

// okno Pokój: suwaki z PARAMS modelu
const outs = {};
const fmt = (k, v) => (k === 'panels' ? `${v} × ${v}` : k === 'water' ? `${num(v * 100, 1)} cm` : `${num(v, 2)} m`);
function paramsUI() {
  $('params').replaceChildren(...PARAMS.map(([k, en, pl, min, max, step]) => {
    const inp = el('input', { type: 'range', min, max, step, value: S[k] }), out = el('output', { textContent: fmt(k, S[k]) });
    inp.addEventListener('input', () => { S[k] = +inp.value; out.textContent = fmt(k, S[k]); save(); rebuild(); });
    outs[k] = [inp, out];
    return el('div', { className: 'row' }, el('span', { textContent: T(en, pl) }), inp, out);
  }));
}
$('defaults').addEventListener('click', () => { Object.assign(S, DEFAULTS); save(); paramsUI(); rebuild(); });

/* ---------------- kamera ---------------- */
const orbit = createOrbit({ target: new THREE.Vector3(0, 1.5, 0), dist: 14, yaw: 0.7, pitch: 0.6, distMin: 0.3, distMax: 60, pitchMin: -1.2 }).watchKeys();
const CAMS = {
  outside: [T('Outside', 'Z zewnątrz'), () => ({ t: [0, S.h / 2, 0], dist: Math.max(S.w, S.d) * 1.5, yaw: 0.7, pitch: 0.6 })],
  inside: [T('Inside', 'W środku'), () => ({ t: [0, 1.65, 0], dist: Math.min(S.w, S.d) * 0.3, yaw: 0.25, pitch: 0.05 })],
};
const setCam = (id) => { const v = CAMS[id][1](); orbit.target.set(...v.t); Object.assign(orbit, { dist: v.dist, yaw: v.yaw, pitch: v.pitch }); };
$('cams').replaceChildren(...Object.entries(CAMS).map(([id, [label]]) => { const b = el('button', { type: 'button', textContent: label }); b.onclick = () => setCam(id); return b; }));
const cv = stage.renderer.domElement;
let drag = null;
cv.addEventListener('pointerdown', (e) => { drag = [e.clientX, e.clientY]; cv.setPointerCapture(e.pointerId); });
cv.addEventListener('pointermove', (e) => { if (!drag) return; orbit.rotate(e.clientX - drag[0], e.clientY - drag[1]); drag = [e.clientX, e.clientY]; });
onGestureEnd(cv, () => { drag = null; });   // koniec gestu także przy anulowaniu
cv.addEventListener('wheel', (e) => { e.preventDefault(); orbit.zoomBy(e.deltaY); }, { passive: false });

/* ---------------- pętla ---------------- */
let last = performance.now(), t = 0;
function loop(now) {
  const dt = Math.min(0.1, Math.max(0, (now - last) / 1000)); last = now; t += dt;   // pierwsza klatka: bez ujemnego kroku
  orbit.moveKeys(dt, 1); orbit.place(camera);
  if (room) room.tick(t);   // zmarszczki wody, mapa odbić przy pierwszym rysowaniu
  stage.render(dt);
  requestAnimationFrame(loop);
}

// InteriorsApi — dla AI i testów: get() — ustawienia pokoju, set({ w, d, h, water, panels }) — tylko poprawne wartości
// (w granicach PARAMS), defaults(), view('outside' | 'inside'), params — opis suwaków
window.InteriorsApi = {
  params: PARAMS.map(([key, label, labelPl, min, max, step]) => ({ key, label, labelPl, min, max, step })),
  get: () => ({ ...S }),
  set(o = {}) {
    // cała zmiana sprawdzona przed zapisem: własny klucz stanu (nie „constructor”), liczba w zakresie suwaka
    const bad = [], ok = {};
    for (const [k, v] of Object.entries(o && typeof o === 'object' ? o : {})) { if (!Object.hasOwn(DEFAULTS, k) || typeof v !== 'number' || !range(k)(v)) bad.push(k); else ok[k] = k === 'panels' ? Math.round(v) : v; }
    Object.assign(S, ok);
    save(); paramsUI(); build(); return bad.length ? { ok: false, bad, state: { ...S } } : { ok: true, state: { ...S } };
  },
  defaults() { Object.assign(S, DEFAULTS); save(); paramsUI(); build(); return { ...S }; },
  view(id = 'outside') { if (!CAMS[id]) return { ok: false, views: Object.keys(CAMS) }; setCam(id); return { ok: true }; },
};

paramsUI(); build(); setCam('outside');
if (window.LabLoad) window.LabLoad.step(T('Room', 'Pokój'), 1);
requestAnimationFrame(loop);
