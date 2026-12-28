// Strona startowa — widok „Glob” (js/start/globe/globe.js): prawdziwa Ziemia, a na niej wszystkie laboratoria i gotowe
// sceny. Trzy stopnie wczytywania: orbita (sam glob), podejście (model tego jednego miejsca), wejście (strona w ramce).
// Części: kamera ./camera.js, znaczniki ./marks.js, kolumna i karta ./side.js, modele ./sight.js, ramka ./frame.js,
// dane ./places.js; Ziemia i niebo js/envs/space/earth/. Pierwowzór: Tornado.io (docs/globe.md). Opis:
// docs/guides/start-page.md. Dla AI: GlobeApi.
import * as THREE from '../../../vendor/three/three.module.js';
import { createEarthSky } from '../../envs/space/earth/earth-sky.js';
import { RE, vec, latLon, angle } from '../../envs/space/earth/site.js';
import { onGestureEnd } from '../../core/gesture.js';
import { placesFor } from './places.js';
import { createCamera } from './camera.js';
import { createMarks } from './marks.js';
import { createSide } from './side.js';
import { createFrame } from './frame.js';
import { buildSight } from './sight.js';

const { LANG, t, CATALOG } = window.LabMenu, PL = LANG === 'pl';
const NEAR = 4e4;   // niżej kamera ląduje przy miejscu
const LAND_AT = 6e5, PUSHES = 3, YAW = 0.65;   // YAW — z której strony kamera podchodzi do miejsca
// MARGIN — ok. 1 cm od dołu okna i od paska wyszukiwania u góry (właściciel, 2026-12-23 i 24); TOP — dolna krawędź paska
// (.topSearch w ui/pages/start.css); SIDE_W — boczna kolumna
const MARGIN = 38, TOP = 56, SIDE_W = 260;
const HOME = { lat: 40, lon: 14, d: 1.7e7, yaw: 0, pitch: 1.5707 };
let FAR = HOME.d;   // orbita: cała Ziemia w oknie, liczone z jego wielkości (fit)

/* ---------------- miejsca: katalog + js/start/globe/places.js ---------------- */
const fold = (x) => x.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ł/g, 'l');
const labs = CATALOG.labs.filter((l) => !l.page || l.art).map((l) => ({ ...l, scene: false }));
const scenes = (CATALOG.scenes || []).map((s) => ({ ...s, file: `editor/index.html?scene=${s.id}`, cat: 'scenes', scene: true, phrases: [] }));
const items = [...labs, ...scenes], where = placesFor(items.map((q) => q.file));
const places = items.map((c, i) => {
  const p = where[i];
  return {
    ...p, i, cat: c.cat, cats: [c.cat, ...(c.also || [])], scene: c.scene, blank: !!c.blank, art: c.art, img: c.img || (c.art && c.art.img), kit: c.kit, phrases: c.phrases || [],
    name: PL ? c.namePl : c.name, desc: PL ? c.descPl : c.desc, place: t(p.en, p.pl), why: t(p.whyEn, p.whyPl), v: vec(p.lat, p.lon),
    text: fold([c.name, c.namePl, p.en, p.pl, c.desc, c.descPl, c.file, ...(c.phrases || [])].join(' ')),
  };
});
const categoryName = (id) => { const c = CATALOG.cats[id]; return c ? t(c.name, c.namePl) : t('Scenes', 'Sceny'); };

/* ---------------- obraz ---------------- */
const host = document.getElementById('globe');
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.55;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
const canvas = renderer.domElement; canvas.tabIndex = -1; host.prepend(canvas);
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(42, 1, 1, 1e8);
const earth = createEarthSky(renderer, new URL('../../../assets/earth/', import.meta.url).href), U = earth.U;
U.uCover.value = 0.36; U.uCirrus.value = 0.35; scene.add(earth.mesh);
const sun = new THREE.DirectionalLight(0xffffff, 9); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
const fill = new THREE.HemisphereLight(0xa9c4ee, 0x5a5648, 0.35);
scene.add(sun, sun.target, fill);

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
let at = -1, sight = null, sightOf = -1, wanted = 0, envOf = -1;
const marks = createMarks(document.getElementById('marks'), { pick, categoryName });
const side = createSide(places, { visit, enter, orbit, changed: () => cam.touch(), categoryName });
const frame = createFrame(places, {
  opened(i) { marks.hideTip(); if (at !== i) visit(i, { quiet: true }); },
  closed() { last = performance.now(); cam.touch(); side.update(at); canvas.focus({ preventScroll: true }); },   // klawisze z powrotem do globu
});

function visit(i, { quiet = false, seconds } = {}) {
  const p = places[i], s = p.sight;
  at = i; side.update(i);
  cam.flyTo({ lat: p.lat, lon: p.lon, d: s.d * (W < 700 ? 1.25 : 1), up: s.up, yaw: YAW, pitch: 0.28 }, seconds);
  if (!quiet) history.replaceState(null, '', '#' + p.file);
  load(i);
}
async function load(i) {
  const n = ++wanted;
  if (sightOf === i && sight) return;
  if (sight) { sight.dispose(); sight = null; } sightOf = -1;
  try {
    const s = await buildSight(places[i].sight, YAW);
    if (n !== wanted) { s.dispose(); return; }
    sight = s; sightOf = i; envOf = -1; s.group.visible = false; scene.add(s.group); cam.touch();
  } catch (e) { console.error(`${places[i].file}: ${e.message}`); }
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

/* ---------------- światło: Słońce świeci na tę stronę, na którą patrzysz ---------------- */
const dir = new THREE.Vector3(), SIDE = 1.5;   // SIDE — azymut Słońca przy miejscu: z boku, od strony kamery
function light() {
  const low = Math.max(0, Math.min(1, (Math.log(3e6) - Math.log(V.d)) / 6)), up = 0.62 + 0.25 * (1 - low), az = SIDE + (V.yaw + 2.6 - SIDE) * (1 - low);
  dir.set(Math.sin(az) * Math.cos(up), Math.sin(up), Math.cos(az) * Math.cos(up)); U.uSun.value.copy(dir);
  const near = sight && sightOf === at && V.d < 30000;
  if (sight) sight.group.visible = !!near;
  if (!near) return;
  const I = earth.sunAt(0.02, Math.sin(up)), m = Math.max(...I, 1e-6), s = places[at].sight, w = Math.max(0.12, s.d * 1.5), c = sun.shadow.camera;
  sun.color.setRGB(I[0] / m, I[1] / m, I[2] / m); sun.intensity = m * 0.95;
  sun.target.position.set(0, s.up, 0); sun.position.copy(dir).multiplyScalar(w * 4);
  if (c.right !== w) {
    c.left = c.bottom = -w; c.right = c.top = w; c.near = w * 0.2; c.far = w * 9; c.updateProjectionMatrix();
    sun.shadow.normalBias = w * 0.0014; sun.shadow.bias = -0.0004;
  }
  if (earth.ready && envOf !== at && V.d < 5000) { envOf = at; scene.environment = earth.env(); }   // odbicia z tego samego nieba
}

/* ---------------- sterowanie ---------------- */
const pointers = new Map();
let pinch = 0, push = 0;
function zoom(f) {
  if (cam.flying()) return;
  cam.touch();
  if (at >= 0 && goal.d < NEAR) {   // przy miejscu: dalej w przód — wejście, w tył — orbita
    const d = places[at].sight.d;
    if (f < 1 && goal.d <= d * 0.62) { if (places[at].blank) return; if (++push > PUSHES) { push = 0; enter(at); } return; }   // pokaz otwiera nowe okno, więc tylko przyciskiem
    push = 0; goal.d *= f; if (goal.d > d * 14) orbit({ d: 2.2e6 });
    return;
  }
  goal.d = Math.max(NEAR, Math.min(FAR * 1.5, goal.d * f));
  if (at >= 0) { at = -1; side.update(-1); }
  if (f >= 1 || goal.d > LAND_AT) return;
  // blisko znacznika przybliżanie samo prowadzi na miejsce
  const c = vec(goal.lat, goal.lon); let best = null, m = goal.d * 0.3 / RE;
  for (const p of side.list()) { const a = angle(p.v, c); if (a < m) { m = a; best = p; } }
  if (best) visit(best.i);
}
function drag(dx, dy) {
  if (cam.landing()) return;
  cam.stop();
  if (goal.d > NEAR * 0.9) cam.pan(dx, dy); else cam.look(dx, dy);
}
canvas.addEventListener('pointerdown', (e) => { canvas.setPointerCapture(e.pointerId); pointers.set(e.pointerId, [e.clientX, e.clientY]); pinch = 0; marks.hideTip(); });
canvas.addEventListener('pointermove', (e) => {
  const p = pointers.get(e.pointerId); if (!p) return;
  if (pointers.size === 2) {
    const o = [...pointers].find(([id]) => id !== e.pointerId)[1], d = Math.hypot(e.clientX - o[0], e.clientY - o[1]);
    if (pinch) zoom(pinch / d); pinch = d;
  } else drag(e.clientX - p[0], e.clientY - p[1]);
  p[0] = e.clientX; p[1] = e.clientY;
});
onGestureEnd(canvas, (e) => { pointers.delete(e.pointerId); pinch = 0; });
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
let last = performance.now(), idle = 0, stopped = false;
function draw() {
  light(); renderer.render(scene, camera);
  marks.draw(V.d > 6000 ? side.list() : [], at, camera, U.uE.value.elements, [W, H], W > 900 ? SIDE_W : 0);
}
function loop(now) {
  requestAnimationFrame(loop);
  const dt = Math.min(0.1, (now - last) / 1000); last = now;
  if (stopped || !shown() || document.hidden || (frame.open() >= 0 && !cam.flying())) return;
  if (sight && sight.group.visible) { sight.step(dt, camera); cam.touch(); }
  idle += dt;
  if (idle > 0.1) { U.uT.value += idle; idle = 0; if (V.d > 1e5) cam.touch(); }   // chmury płyną
  if (cam.step(dt, at >= 0)) draw();
}
earth.onload = () => cam.touch();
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
  places: () => places.map((p) => ({ file: p.file, lat: p.lat, lon: p.lon, place: p.place, toDecide: p.parked })),
  visit: (f) => { visit(index(f)); return places[at].file; },
  orbit: () => { orbit(); return true; },
  enter: (f = at) => { enter(index(f)); return places[index(f)].file; },
  leave: () => { window.GlobeHome(); return true; },
  state: () => ({ lat: V.lat, lon: V.lon, distance: V.d, at: at < 0 ? null : places[at].file, flying: cam.flying(), sight: sightOf >= 0 ? places[sightOf].file : null, open: frame.open() < 0 ? null : places[frame.open()].file, shown: side.list().length, ready: earth.ready }),
  /** klatka od razu, bez pętli (zrzuty, testy); sekundy lotu 0…30 */
  frame(seconds = 0) {
    if (typeof seconds !== 'number' || !(seconds >= 0 && seconds <= 30)) throw new Error('GlobeApi.frame: seconds must be a number 0…30');
    for (let s = seconds; s > 0; s -= 0.05) cam.step(0.05, at >= 0);
    cam.step(0, at >= 0); if (sight) sight.step(0.02, camera); draw(); return true;
  },
  pause(on = true) { if (typeof on !== 'boolean') throw new Error('GlobeApi.pause: true or false'); stopped = on; last = performance.now(); return on; },
};

/** powrót z widoku „UI” */
export function show() { fit(); side.filter(); }
