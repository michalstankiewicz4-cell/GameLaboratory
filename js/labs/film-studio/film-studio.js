// Studio filmowe: montaż na osi czasu z ujęć kamery filmowej — ujęcia po kolei (każde z własnym urządzeniem,
// obiektywem i korekcją barwną), przejścia (cięcie, przenikanie, z czerni, do czerni), napisy (tytuł, dialog, podpis
// miejsca, napisy końcowe), ścieżki dźwięku (silnik, wiatr, trąba) i zapis całego filmu do MP4. Projekt to dane
// (EditKit js/render/film/edit.js) — zapisany w przeglądarce, do pobrania i wczytania jako JSON.
// Animacja: klatki kluczowe parametrów ujęcia (◆ przy suwaku) i akcji (prędkość auta, trąba), trasa auta (kierowca),
// ścieżka kamery (AnimKit, PathKit). Plan zdjęciowy: droga, wspólna z kamerą filmową (js/labs/film-camera/set.js), albo studio z prowadzącymi (set-studio.js). Dla AI: FilmStudioApi.
// Części: state.js stan, view.js klatka, timeline.js oś czasu, project.js zmiany, controls.js suwaki, okna shot- / action- / cast- /
// film-window.js i script-windows.js, record.js nagranie. Tutaj: odtwarzanie, pętla, FilmStudioApi i start.
import { SIZES, subjectsOf } from '../../render/film/script.js';
import { autoFrame } from './tools.js';
import { pick } from '../shared/saved.js';
import { at, animPaths } from '../../render/film/edit.js';
import { setKey, EASES } from '../../render/film/anim.js';
import { T as tx } from '../film-camera/lang.js';
import { $, DEFAULTS, CHOICES, S, saveUI, F } from './state.js';
import { E, stage, scene, camera, shootA, shootB, comp, applyWorld, inStudio, renderAt } from './view.js';
import { buildTimeline, snap } from './timeline.js';
import { changedProject, notRecording, load } from './project.js';
import { showShot } from './shot-window.js';
import { showAction } from './action-window.js';
import { showCast, showLines } from './cast-window.js';
import { showTitles, showFilm } from './film-window.js';
import { record, recInfo } from './record.js';
import { buildScript, runDoctor, showBoard, logCmd } from './script-windows.js';

/* ---------------- pasek: odtwarzanie i ujęcia ---------------- */
function setPlay(on) { F.playing = on; if (F.playing && F.T >= F.total - 1e-3) F.T = 0; $('play').textContent = F.playing ? tx('Pauza', 'Pause') : tx('Graj', 'Play'); F.dirty = true; }
$('play').onclick = () => setPlay(!F.playing);
$('home').onclick = () => { F.T = 0; F.dirty = true; };
$('addShot').onclick = () => { const c = JSON.parse(JSON.stringify(F.P.shots[F.sel])); c.name = `${c.name} (2)`; c.world = null; c.in = { type: 'cut', dur: 1 }; c.out = { type: 'cut', dur: 1 }; F.P.shots.splice(F.sel + 1, 0, c); F.sel++; changedProject(); F.T = F.L[F.sel].start + 0.001; };
$('delShot').onclick = () => { if (F.P.shots.length < 2) return; F.P.shots.splice(F.sel, 1); F.sel = Math.max(0, F.sel - 1); changedProject(); };
$('left').onclick = () => { if (F.sel < 1) return; [F.P.shots[F.sel - 1], F.P.shots[F.sel]] = [F.P.shots[F.sel], F.P.shots[F.sel - 1]]; F.sel--; changedProject(); };
$('right').onclick = () => { if (F.sel >= F.P.shots.length - 1) return; [F.P.shots[F.sel + 1], F.P.shots[F.sel]] = [F.P.shots[F.sel], F.P.shots[F.sel + 1]]; F.sel++; changedProject(); };
addEventListener('keydown', (e) => {
  if (e.target.closest && e.target.closest('input,select,textarea')) return;
  if (e.code === 'Space') { e.preventDefault(); setPlay(!F.playing); }
  else if (e.code === 'ArrowRight' || e.code === 'ArrowLeft') { e.preventDefault(); setPlay(false); F.T = Math.max(0, Math.min(F.total - 1e-3, snap(F.T) + (e.code === 'ArrowRight' ? 1 : -1) / F.P.fps)); }
  else if (e.code === 'Home') { F.T = 0; F.dirty = true; }
});
addEventListener('resize', () => { F.dirty = true; buildTimeline(); });
if (window.LabView && window.LabView.onChange) window.LabView.onChange(() => { F.dirty = true; buildTimeline(); });

/* ---------------- pętla ---------------- */
let last = performance.now(), running = true;
function loop(now) {
  const dt = Math.max(0, Math.min(0.1, (now - last) / 1000)); last = now;   // znacznik pierwszej klatki bywa wcześniejszy niż start (ujemny krok cofał czas)
  if (running && !F.rec) {
    if (F.playing) { F.T += dt; if (F.T >= F.total) { F.T = F.total - 1e-3; setPlay(false); } }
    E.stepTornado(F.playing ? dt : 0);
    if (F.playing || F.dirty) { renderAt(F.T); F.dirty = false; }
    else if (S.refine && shootA.count < 256) renderAt(F.T, { add: true });
  }
  requestAnimationFrame(loop);
}

// FilmStudioApi: project() — kopia projektu (JSON, format EditKit), load(p) — wczytanie (tylko poprawne pola), seek(T),
// play(on), pause(on) — pętla, frame() — jedna klatka, select(k), layout() — ujęcia w czasie filmu i świata, record()
window.FilmStudioApi = {
  project: () => JSON.parse(JSON.stringify(F.P)),
  load(p) { if (!p || typeof p !== 'object') throw new Error('FilmStudioApi.load: a project is an object (format: docs/labs/film-studio.md)'); load(p); return this.project(); },
  seek(t) { if (!(Number.isFinite(t) && t >= 0)) throw new Error('FilmStudioApi.seek: film time in seconds ≥ 0'); F.T = Math.min(t, F.total - 1e-3); F.dirty = true; return { T: F.T, ...at(F.P, F.T, F.L) }; },
  play(on = true) { setPlay(!!on); }, pause(on = true) { running = !on; },
  frame(add = false) { notRecording(); renderAt(F.T, { add }); return { T: F.T, samples: shootA.count }; },
  select(k) { if (!(Number.isInteger(k) && k >= 0 && k < F.P.shots.length)) throw new Error(`FilmStudioApi.select: shot 0…${F.P.shots.length - 1}`); F.sel = k; changedProject(); return F.P.shots[k]; },
  layout: () => F.L.map((x) => ({ k: x.k, name: x.shot.name, start: x.start, end: x.end, world: x.world })),
  set(o = {}) { const bad = pick(S, DEFAULTS, o, CHOICES); F.dirty = true; saveUI(); recInfo(); return { ...S, rejected: bad }; },
  // key(k, path, t, v) — klatka kluczowa ujęcia k (path: 'lens.focal', 'params.height', 'grade.exposure'…; t — s od początku ujęcia);
  // worldKey('speed' | 'tornado', t, v) — klucz akcji (t — czas świata); ease(k, path, rodzaj)
  key(k, path, t, v) {
    if (!(Number.isInteger(k) && k >= 0 && k < F.P.shots.length)) throw new Error('FilmStudioApi.key: wrong shot number');
    const d = animPaths(F.P.shots[k]).find((x) => x[0] === path); if (!d) throw new Error(`FilmStudioApi.key: "${path}" has no keys in this shot (there are: ${animPaths(F.P.shots[k]).map((x) => x[0]).join(', ')})`);
    if (!(Number.isFinite(t) && t >= 0 && t <= F.P.shots[k].dur && Number.isFinite(v))) throw new Error('FilmStudioApi.key: t in 0…the shot length, v a number');
    F.P.shots[k].anim[path] = setKey(F.P.shots[k].anim[path] || null, t, v); changedProject(); return F.P.shots[k].anim[path];
  },
  worldKey(which, t, v) {
    if (inStudio()) throw new Error('FilmStudioApi.worldKey: the studio set has no car or tornado');
    const WK = { speed: 'speedKeys', tornado: 'tornadoKeys', tornadoX: 'tornadoXKeys', tornadoZ: 'tornadoZKeys' }, f = typeof which === 'string' && Object.hasOwn(WK, which) ? WK[which] : null; if (!f) throw new Error("FilmStudioApi.worldKey: 'speed', 'tornado', 'tornadoX' or 'tornadoZ'");
    if (!(Number.isFinite(t) && t >= 0 && Number.isFinite(v))) throw new Error('FilmStudioApi.worldKey: t ≥ 0, v a number');
    F.P.world[f] = setKey(F.P.world[f], t, v); applyWorld(); changedProject(); return F.P.world[f];
  },
  ease(k, path, kind) { const tr = Number.isInteger(k) && F.P.shots[k] && typeof path === 'string' && Object.hasOwn(F.P.shots[k].anim, path) ? F.P.shots[k].anim[path] : null; if (!tr || !Object.hasOwn(EASES, kind)) throw new Error(`FilmStudioApi.ease: a shot track and a kind (${Object.keys(EASES).join(', ')})`); tr.ease = kind; changedProject(); return tr; },
  // script(json) — scenariusz ze słowami filmowymi → projekt (z samokadrowaniem) → { notes, project }; doctor() — lekarz
  // filmu; frame(k, plan, temat) — samokadrowanie ujęcia; storyboard() — klatki ze środka ujęć; journal() — dziennik
  script: (json) => buildScript(json),
  doctor: () => runDoctor().map(({ level, k, T, msg }) => ({ level, shot: k, T, msg })),
  autoframe(k, size, on = Object.keys(subjectsOf(F.P.world.set))[0]) { if (!(Number.isInteger(k) && k >= 0 && k < F.P.shots.length) || !Object.hasOwn(SIZES, size) || !Object.hasOwn(subjectsOf(F.P.world.set), on)) throw new Error(`FilmStudioApi.autoframe(k, size: ${Object.keys(SIZES).join('|')}, subject: ${Object.keys(subjectsOf(F.P.world.set)).join('|')})`); notRecording(); const r = autoFrame(E, F.P, k, size, on); changedProject(); return r; },
  storyboard: () => showBoard().then((b) => b.map(({ img, ...x }) => ({ ...x, img: img.length }))),
  journal: () => F.journal.slice(),
  record: () => record(), stopRecording() { if (F.rec) F.rec.abort(); return !!F.rec; },
  objects: () => ({ scene, stage, set: E.set, shootA, shootB, comp, engine: E }),
};

// dziennik: każde wywołanie zmieniające film zapisane (polecenie, argumenty, wynik albo błąd)
for (const name of ['load', 'seek', 'select', 'set', 'key', 'worldKey', 'ease', 'script', 'autoframe', 'record']) {
  const f = window.FilmStudioApi[name];
  window.FilmStudioApi[name] = function (...args) {
    try { const r = f.apply(this, args); if (r && typeof r.then === 'function') return r.then((v) => { logCmd(name, args, !(v && v.error), v && v.error); return v; }, (e) => { logCmd(name, args, false, e.message); throw e; }); logCmd(name, args, true); return r; }
    catch (e) { logCmd(name, args, false, e.message); throw e; }
  };
}
applyWorld(); F.set.setWorld(F.L[0].world);
for (let i = 0; i < 40; i++) F.set.stepTornado(0.25, camera);   // trąba od razu widoczna
showShot(); showTitles(); showFilm(); showAction(); showCast(); showLines(); recInfo();
requestAnimationFrame(() => { F.ready0 = true; buildTimeline(); F.dirty = true; });
if (window.LabLoad) window.LabLoad.step(tx('Gotowe', 'Ready'), 1);
(function defaultWindows() {
  const W = window.LabWindows; if (!W || !W.list().length) { setTimeout(defaultWindows, 50); return; }
  const K = 'gameLab.filmStudio.windows.v1'; let done = false; try { done = !!localStorage.getItem(K); } catch { /* prywatny tryb */ }
  if (done) return;
  W.show('shot', true); W.show('film', true); W.show('action', true);
  try { localStorage.setItem(K, '1'); } catch { /* prywatny tryb */ }
})();
requestAnimationFrame(loop);
