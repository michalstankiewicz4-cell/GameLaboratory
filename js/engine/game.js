// Silnik GameLaboratory · gra bez edytora: scena (dane, js/scene/scene-data.js) → świat 3D (js/engine/world.js) →
// gra (js/engine/play.js) w jednym wejściu. Strona gry play.html, a później każda gra na silniku. Opis API:
// docs/guides/engine-api.md.
//
//   const game = createGame(container, { status, onPlay })
//   await game.load(scene)       — scena: obiekt gamelab-scene (sprawdzony przez normalize) albo tekst JSON
//   game.start() / game.stop()   — zachowania w ruchu, gracz steruje obiektem z game.control(id) albo pierwszym
//   game.act(id, akcja, on)      — akcja modelu (statki: ogień, skan…), jak polecenie API „act”
//   game.save(slot, napis), game.restore(slot | zapis), game.saves() — zapis gry (docs/scene/save.md; F5 / F9 w grze)
//   game.scene, game.world, game.play, game.orbit, game.playing
//   game.dispose()               — koniec gry na stronie: pętla klatek, słuchacze (klawiatura, mysz, rozmiar okna),
//                                  dźwięk, UI gry i zasoby karty graficznej zwolnione, płótno zdjęte; potem load()
//                                  i start() rzucają błąd (nowa gra — nowe createGame)
// status(tekst) — linia stanu gry (sterowanie, prędkość…); onPlay(gra) — zmiana gra / stop; onNext({ scene, keep }) —
// reguły gry prowadzą do następnej sceny (id gotowej sceny, liczby gry do przeniesienia); onFrame(dt, czas) — co klatkę po
// grze, przed obrazem (strona gry może tu ustawić kamerę: przybliżenie ekranu).
//   game.hold(on) — gra wstrzymana przez stronę (zachowania stoją, wskaźnik zwolniony); game.kit(id) — dane zbudowanego
//   modelu obiektu (kit prefabrykatu: monitory laboratorium, linia wiązki…)
import * as THREE from '../../vendor/three/three.module.js';
import { OrbitControls } from '../../vendor/three/addons/controls/OrbitControls.js';
import { normalize, emptyScene } from '../scene/scene-data.js';
import { prefab } from '../scene/prefabs.js';
import { loadSpace, spaceReady } from '../scene/space.js';
import { missingNeeds, loadNeed } from '../scene/needs.js';
import { createEvents } from '../core/events.js';
import { createWorld } from './world.js';
import { createPlay } from './play.js';

const D2R = Math.PI / 180;

export function createGame(container, { status = () => {}, onPlay = () => {}, onWarn = null, onNext = null, onFrame = null } = {}) {
  const store = { scene: emptyScene('Scene'), selectedId: null };   // to, co play.js i world.js czytają ze stanu edytora
  const warn = onWarn || ((id) => { if (window.LabLog) window.LabLog.add('warn', 'Scene: missing ' + id); else console.warn('Scene: missing', id); });
  const world = createWorld(container, store, warn);
  const orbit = new OrbitControls(world.camera, world.renderer.domElement);
  orbit.enableDamping = true; orbit.maxPolarAngle = Math.PI * 0.495; orbit.target.set(0, 3, 0);
  const controls = { orbit, setPlaying() {}, attach() {} };   // bez uchwytu i wyboru kliknięciem (to ma edytor)
  const events = createEvents();
  const play = createPlay(store, world, controls, { status, ...(onNext ? { next: onNext } : {}) }, events);   // onNext({ scene, keep }) — następna scena z reguł
  play.onChange((on) => onPlay(on));
  // efekty (polecenie „effect” reguł gry i API) — narysowane w świecie, z dźwiękiem, jak w edytorze
  events.on('effect', (e) => { try { world.effect(e); } catch (err) { if (window.LabLog) window.LabLog.add('warn', 'Effect: ' + err.message); } play.sounds.effect(e); });

  // kadr w obu osiach: na wąskim ekranie (telefon w pionie) o odległości decyduje kąt poziomy
  const halfFov = () => { const v = world.camera.fov * D2R / 2; return Math.min(v, Math.atan(Math.tan(v) * (world.camera.aspect || 1))); };
  // kadr: cała scena (jak „Pokaż wszystko” w edytorze) albo jeden obiekt
  function frame(id = null) {
    const box = world.bounds(id);
    if (box.isEmpty()) box.setFromCenterAndSize(new THREE.Vector3(), new THREE.Vector3(60, 10, 60));
    const c = box.getCenter(new THREE.Vector3()), rad = Math.max(4, box.getSize(new THREE.Vector3()).length() * 0.6);
    const dir = world.camera.position.clone().sub(orbit.target).normalize();
    orbit.target.copy(c); world.camera.position.copy(c).addScaledVector(dir, rad / Math.tan(halfFov()) * 0.9);
    world.camera.position.y = Math.max(world.camera.position.y, c.y + 2);
  }
  // wczytanie sceny: kity ze Space i dane modeli z plików (js/scene/needs.js) ładowane najpierw, gdy scena ich potrzebuje. Wczytania
  // mają numery: gdy w trakcie czekania na kity przyjdzie następne (upuszczony plik) albo gra zostanie zwolniona
  // (dispose), starsze kończy się błędem „superseded” / „disposed” i nie dotyka świata — świat i tytuł są zawsze
  // z najnowszej sceny
  let disposed = false, loadNo = 0, opening = 0, startAfter = false;   // startAfter — start() w trakcie wczytywania: gra rusza na nowej scenie
  const alive = () => { if (disposed) throw new Error('this game was disposed — create a new one with createGame()'); };
  async function load(data) {
    alive();
    const s = normalize(typeof data === 'string' ? JSON.parse(data) : data);   // rzuca błąd, gdy to nie scena
    const no = ++loadNo;
    play.stop(); startAfter = false;
    const needs = missingNeeds(s.objects); if (!spaceReady() && !needs.includes('space') && world.needsSpace(s.env)) needs.push('space');
    if (needs.length) { opening = no; try { await Promise.all(needs.map(loadNeed)); } finally { if (opening === no) opening = 0; } }
    alive();
    if (no !== loadNo) throw Object.assign(new Error('superseded by a newer load()'), { superseded: true });
    const was = { scene: store.scene, selectedId: store.selectedId };
    store.scene = s; store.selectedId = null;
    try { world.syncObjects(); world.syncEnv(); frame(); }
    catch (e) {   // budowa się nie udała: wraca poprzednia scena (dane i świat), gra zostaje zatrzymana
      Object.assign(store, was); startAfter = false;
      try { world.syncObjects(); world.syncEnv(); } catch (e2) { if (window.LabLog) window.LabLog.add('error', 'Scene: ' + e2.message); }
      throw e;
    }
    if (startAfter) { startAfter = false; play.start(); }
    return JSON.parse(JSON.stringify(s));   // kopia, jak scene
  }
  // w trakcie wczytywania świat ma jeszcze poprzednią scenę — start czeka na nową
  const waiting = () => opening > 0 && opening === loadNo;   // czeka najnowsze wczytanie, nie porzucone
  const start = () => { alive(); if (waiting()) startAfter = true; else play.start(); };
  world.afterAsync = () => frame();
  world.start((dt, time) => { play.frame(dt, time); orbit.update(); if (onFrame) onFrame(dt, time); });   // onFrame — strona gry po klatce gry, przed obrazem (np. własna kamera)

  return {
    load, frame,
    start, stop: () => { startAfter = false; play.stop(); }, toggle: () => { alive(); if (waiting()) startAfter = !startAfter; else play.toggle(); },
    dispose() {
      if (disposed) return; disposed = true; loadNo++;
      play.dispose(); orbit.dispose(); world.dispose(); events.clear();
    },
    get disposed() { return disposed; },
    act: (id, action, on) => play.act(id, action, on),
    save: (slot, label, data) => play.save(slot, label, data), restore: (src) => (waiting() ? { ok: false, error: 'the scene is still loading' } : play.restore(src)),   // w trakcie wczytywania świat ma jeszcze poprzednią scenę
     saves: () => play.saves(),
    control(id) { store.selectedId = id && store.scene.objects.some((o) => o.id === id) ? id : null; },   // kim gra gracz (przed start)
    takesEscape: () => play.takesEscape(),
    hold: (on) => play.hold(on), get held() { return play.held; },
    kit: (id) => world.kitOf(id),
    get playing() { return play.playing; },
    get scene() { return JSON.parse(JSON.stringify(store.scene)); },   // kopia: zmiana nie omija load() (normalizacji i świata 3D)
    world, play, orbit, events,
  };
}
