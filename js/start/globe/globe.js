// Strona startowa — widok „Glob” (js/start/globe/globe.js): niebieska planeta, a na niej każde laboratorium, pokaz i gotowa scena jako
// model 3D (właściciel, 2026-12-30: jak na poligonie). Dwa stopnie wczytywania: planeta z modelami i wejście (strona w ramce).
// Części: planeta ./planet.js, modele ./models/, kamera ./camera.js, znaczniki ./marks.js, kolumna i karta ./side.js, ramka ./frame.js,
// dane ./places.js. Pierwowzór: Tornado.io (docs/globe.md). Opis: docs/guides/start-page.md. Dla AI: GlobeApi.
import * as THREE from '../../../vendor/three/three.module.js';
import { RE, vec, latLon, angle } from '../../envs/space/earth/site.js';
import { onGestureEnd } from '../../core/gesture.js';
import { placesFor } from './places.js';
import { createCamera, wrap } from './camera.js';
import { createMarks } from './marks.js';
import { createSide } from './side.js';
import { createFrame } from './frame.js';
import { createPlanet } from './planet.js';

const { LANG, t, CATALOG } = window.LabMenu, PL = LANG === 'pl';
const NEAR = 5.2e6;   // najbliżej, jak podchodzi orbita (m); bliżej jest już tylko podlot do modelu
const PUSHES = 3, YAW = 0.35, PITCH = 0.5;   // YAW, PITCH — z której strony kamera patrzy na model
// MARGIN — ok. 1 cm od dołu okna i od paska wyszukiwania u góry (właściciel, 2026-12-23 i 24); TOP — dolna krawędź paska
// (.topSearch w ui/pages/start.css); SIDE_W — boczna kolumna
const MARGIN = 38, TOP = 56, SIDE_W = 260;
const HOME = { lat: -19, lon: 2, d: 1.7e7, yaw: 0, pitch: 1.5707 };
let FAR = HOME.d;   // orbita: cała Ziemia w oknie, liczone z jego wielkości (fit)

/* ---------------- miejsca: katalog + js/start/globe/places.js ---------------- */
const fold = (x) => x.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ł/g, 'l');
const labs = CATALOG.labs.map((l) => ({ ...l, scene: false }));
const scenes = (CATALOG.scenes || []).map((s) => ({ ...s, file: `editor/index.html?scene=${s.id}`, cat: 'scenes', scene: true, phrases: [] }));
const items = [...labs, ...scenes], where = placesFor(items.map((q) => q.file));
const places = items.map((c, i) => {
  const p = where[i];
  return {
    ...p, i, cat: c.cat, cats: [c.cat, ...(c.also || [])], scene: c.scene, blank: !!c.blank, art: c.art, img: c.img || (c.art && c.art.img), kit: c.kit, phrases: c.phrases || [],
    name: PL ? c.namePl : c.name, desc: PL ? c.descPl : c.desc, v: vec(p.lat, p.lon), radius: p.size * 1000, high: 0, shown: null,   // shown, high — model i jego wysokość, gdy się wczyta
    text: fold([c.name, c.namePl, c.desc, c.descPl, c.file, ...(c.phrases || [])].join(' ')),
  };
});
const categoryName = (id) => { const c = CATALOG.cats[id]; return c ? t(c.name, c.namePl) : t('Scenes', 'Sceny'); };

/* ---------------- obraz ---------------- */
const host = document.getElementById('globe');
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.55;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.shadowMap.autoUpdate = false;   // cienie: po ruchu kamery, a przy samych animacjach rzadziej (SHADOWS)
const canvas = renderer.domElement; canvas.tabIndex = -1; host.prepend(canvas);
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(42, 1, 1, 1e8);
const planet = createPlanet(renderer, scene, camera, places, { changed: () => cam.touch() }), U = planet.U;

let W = 1, H = 1;
const cam = createCamera(camera, { size: () => [W, H], uniforms: U, home: HOME, drop: TOP / 2 }), { V, goal } = cam;
function fit() {
  W = Math.max(1, host.clientWidth); H = Math.max(1, host.clientHeight);
  renderer.setSize(W, H, false); camera.aspect = W / H; camera.updateProjectionMatrix(); cam.touch();
  // na wysokość okna z marginesem; w wąskim oknie ogranicza szerokość (na telefonie brzegi globu wychodzą za ekran)
  const was = FAR, r = Math.max(60, Math.min((H - TOP) / 2 - MARGIN, W > 900 ? (W - SIDE_W) / 2 - 10 : W * 0.6));
  FAR = cam.distanceFor(r); HOME.d = FAR;
  if (Math.abs(goal.d / was - 1) < 1e-3) { goal.d = FAR; if (!cam.flying()) V.d = FAR; }
}
new ResizeObserver(fit).observe(host);

/* ---------------- wybór miejsca ---------------- */
let at = -1;
const marks = createMarks(document.getElementById('marks'), { pick, categoryName });
const side = createSide(places, { visit, enter, orbit, changed: () => cam.touch(), categoryName });
const frame = createFrame(places, {
  opened(i) { marks.hideTip(); if (at !== i) visit(i, { quiet: true }); },
  closed() { last = performance.now(); cam.touch(); side.update(at); canvas.focus({ preventScroll: true }); },   // klawisze z powrotem do globu
});
// odległość, z której widać cały model (wysoki — dalej)
const distance = (p) => p.radius * 3.9 * (1 + 0.3 * Math.max(0, p.high / p.radius - 0.7)) * (W < 700 ? 1.3 : 1);
planet.onModel((p) => { if (p.i === at) { goal.up = p.high * 0.4; goal.d = distance(p); } });   // kamera już stoi, a model dopiero się wczytał

function visit(i, { quiet = false, seconds } = {}) {
  const p = places[i];
  at = i; side.update(i);
  cam.flyTo({ lat: p.lat, lon: p.lon, d: distance(p), up: p.high * 0.4, yaw: YAW, pitch: PITCH }, seconds);
  if (!quiet) history.replaceState(null, '', '#' + p.file);
}
function orbit({ home = false, d = FAR } = {}) {
  const p = !home && at >= 0 ? places[at] : HOME;
  at = -1; side.update(-1);
  cam.flyTo({ lat: p.lat, lon: p.lon, d, up: 0, yaw: 0, pitch: HOME.pitch });
  history.replaceState(null, '', location.pathname + location.search);
}
function enter(i) { frame.enter(i); }
// znacznik z wieloma miejscami: podlatuje tak, żeby się rozdzieliły
function pick(list) {
  if (list.length === 1) { visit(list[0].i); return; }
  const m = list.reduce((s, p) => s.map((x, k) => x + p.v[k]), [0, 0, 0]), n = Math.hypot(...m), c = m.map((x) => x / n), [lat, lon] = latLon(c);
  at = -1; side.update(-1);
  cam.flyTo({ lat, lon, d: Math.max(NEAR * 1.5, Math.min(V.d * 0.45, Math.max(...list.map((p) => angle(p.v, c))) * RE * 4.2)), yaw: 0, pitch: HOME.pitch }, 1.1);
}

/* ---------------- sterowanie ---------------- */
const pointers = new Map();
const CLICK = 6;   // tyle pikseli ruchu to jeszcze kliknięcie
let pinch = 0, push = 0, dragged = 0;
function zoom(f) {
  if (cam.flying()) return;
  cam.touch();
  if (at >= 0) {   // przy modelu: dalej w przód — wejście, w tył — orbita
    const d = distance(places[at]);
    if (f < 1 && goal.d <= d * 0.62) { if (places[at].blank) return; if (++push > PUSHES) { push = 0; enter(at); } return; }   // pokaz otwiera nowe okno, więc tylko przyciskiem
    push = 0; goal.d *= f; if (goal.d > d * 1.7) orbit({ d: Math.min(FAR, NEAR * 1.8) });
    return;
  }
  goal.d = Math.max(NEAR, Math.min(FAR * 1.5, goal.d * f));
  if (f >= 1 || goal.d > NEAR * 1.35) return;
  // blisko modelu przybliżanie samo do niego podlatuje
  const c = vec(goal.lat, goal.lon); let best = null, m = 0.4;
  for (const p of side.list()) { const a = angle(p.v, c); if (a < m) { m = a; best = p; } }
  if (best) visit(best.i);
}
function drag(dx, dy) {
  if (cam.landing()) return;
  cam.stop();
  if (at < 0) cam.pan(dx, dy); else cam.look(dx, dy);
}
canvas.addEventListener('pointerdown', (e) => { canvas.setPointerCapture(e.pointerId); pointers.set(e.pointerId, [e.clientX, e.clientY]); pinch = 0; dragged = 0; marks.hideTip(); });
canvas.addEventListener('pointermove', (e) => {
  const p = pointers.get(e.pointerId);
  if (!p) { canvas.classList.toggle('onModel', !!planet.hit(e.clientX, e.clientY, W, H)); return; }
  dragged += Math.abs(e.clientX - p[0]) + Math.abs(e.clientY - p[1]);
  if (pointers.size === 2) {
    const o = [...pointers].find(([id]) => id !== e.pointerId)[1], d = Math.hypot(e.clientX - o[0], e.clientY - o[1]);
    if (pinch) zoom(pinch / d); pinch = d;
  } else drag(e.clientX - p[0], e.clientY - p[1]);
  p[0] = e.clientX; p[1] = e.clientY;
});
onGestureEnd(canvas, (e) => {
  pointers.delete(e.pointerId); pinch = 0;
  if (e.type !== 'pointerup' || dragged >= CLICK) return;   // kliknięcie modelu, nie przeciągnięcie
  const p = planet.hit(e.clientX, e.clientY, W, H); if (p && p.i !== at) visit(p.i);
});
for (const o of [canvas, document.getElementById('marks')]) o.addEventListener('wheel', (e) => {
  e.preventDefault(); zoom(Math.exp(Math.max(-0.35, Math.min(0.35, e.deltaY * (e.deltaMode ? 0.05 : 0.0016)))));
}, { passive: false });
const shown = () => document.body.dataset.view === 'globe';
addEventListener('keydown', (e) => {
  if (!shown() || frame.open() >= 0 || at < 0 || /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) return;
  if (e.key === 'Escape') orbit(); else if (e.key === 'Enter' && !/^(A|BUTTON)$/.test(document.activeElement.tagName)) enter(at);
});
document.querySelector('.side .brand').addEventListener('click', (e) => { if (!shown()) return; e.preventDefault(); side.reset(); orbit({ home: true }); });

/* ---------------- pętla: rysuje tylko wtedy, gdy coś się zmienia; pod otwartą stroną i pod kafelkami stoi ---------------- */
const SHADOWS = 0.2;   // co ile sekund cienie ruchomych modeli
let last = performance.now(), stopped = false, stale = 1;
const calm = matchMedia('(prefers-reduced-motion: reduce)');
function draw() {
  planet.move(V, at >= 0 && V.d < NEAR ? places[at] : null, H); renderer.render(scene, camera);
  marks.draw(side.list(), at, camera, U.uE.value.elements, [W, H], W > 900 ? SIDE_W : 0, V.pitch);
}
function loop(now) {
  requestAnimationFrame(loop);
  const dt = Math.min(0.1, (now - last) / 1000); last = now;
  if (stopped || !shown() || document.hidden || (frame.open() >= 0 && !cam.flying())) return;
  stale += dt; const alive = !calm.matches && planet.step(dt), moved = cam.step(dt, at >= 0);
  if (moved || stale > SHADOWS) { renderer.shadowMap.needsUpdate = true; stale = 0; }
  if (moved || alive) draw();
}
addEventListener('gamelab-theme', () => cam.touch());
fit(); side.filter(); side.update(-1);
{ const h = frame.parse(); if (h) { visit(h.i, { quiet: true, seconds: h.open ? 0.01 : 0 }); if (h.open) { history.replaceState(null, '', '#' + places[h.i].file); enter(h.i); } } }
requestAnimationFrame(loop);

/* ---------------- GlobeApi ---------------- */
const index = (f) => {
  if (typeof f !== 'number' && typeof f !== 'string') throw new Error('GlobeApi: a place is a file, a lab or scene name, or a number (see GlobeApi.places())');
  const i = typeof f === 'number' ? f : places.findIndex((p) => p.file === f || p.file === `labs/${f}.html` || p.file === `editor/index.html?scene=${f}`);
  if (!places[i]) throw new Error(`GlobeApi: no such place: ${JSON.stringify(f)} (see GlobeApi.places())`);
  return i;
};
window.GlobeApi = {
  places: () => places.map((p) => ({ file: p.file, lat: p.lat, lon: p.lon, model: p.model, toDecide: p.parked })),
  visit: (f) => { visit(index(f)); return places[at].file; },
  orbit: () => { orbit(); return true; },
  /** obraca planetę: środek widoku w stopniach, z orbity */
  look(lat, lon) {
    if (![lat, lon].every(Number.isFinite) || Math.abs(lat) > 84) throw new Error('GlobeApi.look: latitude −84…84 and longitude, in degrees');
    if (at >= 0) orbit(); cam.stop(); Object.assign(goal, { lat, lon: wrap(lon), d: FAR, up: 0, yaw: 0, pitch: HOME.pitch }); Object.assign(V, goal); cam.touch(); return true;
  },
  enter: (f = at) => { enter(index(f)); return places[index(f)].file; },
  leave: () => { window.GlobeHome(); return true; },
  state: () => ({ lat: V.lat, lon: V.lon, distance: V.d, at: at < 0 ? null : places[at].file, flying: cam.flying(), models: planet.loaded(), triangles: renderer.info.render.triangles, calls: renderer.info.render.calls, open: frame.open() < 0 ? null : places[frame.open()].file, shown: side.list().length, ready: planet.sky.ready }),
  /** klatka od razu, bez pętli (zrzuty, testy); sekundy lotu 0…30 */
  frame(seconds = 0) {
    if (typeof seconds !== 'number' || !(seconds >= 0 && seconds <= 30)) throw new Error('GlobeApi.frame: seconds must be a number 0…30');
    for (let s = seconds; s > 0; s -= 0.05) cam.step(0.05, at >= 0);
    cam.step(0, at >= 0); planet.step(seconds, true); renderer.shadowMap.needsUpdate = true; draw(); return true;
  },
  pause(on = true) { if (typeof on !== 'boolean') throw new Error('GlobeApi.pause: true or false'); stopped = on; last = performance.now(); return on; },
};

/** powrót z widoku „UI” */
export function show() { fit(); side.filter(); }
