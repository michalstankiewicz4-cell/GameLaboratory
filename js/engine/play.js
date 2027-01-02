// Silnik GameLaboratory · gra na scenie („Graj” / „Stop” w edytorze, strona gry play.html): zachowania z js/scene/behaviors.js
// ruszają modele sceny, gracz steruje jednym z nich klawiaturą (js/engine/input.js), kamera jedzie za nim (orbita zostaje: można się obracać wokół;
// zachowanie z firstPerson — kamera w oczach gracza, mysz obraca głowę). Dane sceny się nie
// zmieniają — zachowania ustawiają tylko modele w świecie 3D; po „Stop” modele wracają na miejsca z danych.
import * as THREE from '../../vendor/three/three.module.js';
import { BEHAVIORS, behaviorOf, bodyRank, JUNK_KIT } from '../scene/behaviors.js';
import { createItems } from '../behaviors/land/items.js';
import { LIQUID_TIME } from '../render/fluid/block-liquid.js';
import { createInput } from './input.js';
import { createPlayUI } from './play-ui.js';
import { t, lang } from './i18n.js';
import { createSettings } from '../core/settings.js';
import { mixer } from '../audio/mixer.js';
import { createSceneSounds } from '../scene/sounds.js';
import { createSceneMusic } from '../scene/music.js';
import { createSceneWeather } from '../scene/weather.js';
import { createSceneDestruct } from '../scene/destruct.js';
import { applyGraphics, refresh } from '../render/game-graphics.js';
import { createAutoGraphics } from '../render/auto-graphics.js';   // rozdzielczość automatyczna i preset AUTO
import { createRuleRun, fmtTime } from '../scene/rules.js';
import { createSceneApi } from '../scene/api.js';
import { allSoundNames } from '../scene/sounds.js';
import { musicNames } from '../scene/music.js';
import { listAssets, getAsset } from '../scene/assets.js';
import { FX_KINDS } from '../render/effects/effects.js';
import { createEndScreen } from './end-screen.js';
import { collectSave, applySave } from './game-save.js';
import { SLOT, createSaveStore, normalizeSave, oldKeysOf, saveSettingsOf, sceneKey } from '../scene/save.js';
import { grabPointer, jumpFilter, samples } from '../core/mouse-look.js';
import { onGestureEnd } from '../core/gesture.js';

// store: { scene, selectedId } — scena (dane, js/scene/scene-data.js) i wybrany obiekt (nim steruje gracz; brak — pierwszy
// z zachowaniem); world: js/engine/world.js; controls: { orbit (OrbitControls), setPlaying(on), attach() };
// actions: { status(tekst) } — linia stanu; events: szyna zdarzeń (js/core/events.js) albo null
export function createPlay(store, world, controls, actions, events) {
  // ustawienia gry gracza (js/core/settings.js; te same co w laboratorium UI gry): grafika i mysz w czasie gry,
  // klawisze czynności dla sterowania; menu Opcje UI gry zmienia je w biegu
  const settings = createSettings();
  mixer().bindSettings(settings);   // głośności gracza (Opcje → Dźwięk) na szynach miksera
  const input = createInput(() => settings.data.keys);
  const life = new AbortController(), L = { signal: life.signal };   // dispose(): słuchacze strony i widoku odpinają się razem
  const playUI = createPlayUI(store, world, events, settings);   // UI gry ze sceny (env.ui) jako nakładka w czasie gry
  const orbit0 = { rot: controls.orbit.rotateSpeed, zoom: controls.orbit.zoomSpeed };
  const gfxTarget = () => ({ renderer: world.renderer, look: world.look, scene: world.scene, sun: world.stage.sun, stage: world.stage, camera: world.camera });
  function gameGraphics(on) {
    const d = settings.data;
    world.gameGfx = on ? d.gfx : null;
    const changed = applyGraphics(gfxTarget(), on ? d.gfx : null); world.syncEnv();   // syncEnv: potok kamery i zasięg cieni
    if (changed.includes('fx')) world.clearEffects();   // efekty zbudowane od nowa z nową gęstością
    controls.orbit.rotateSpeed = orbit0.rot * (on ? d.mouse.rotSens : 1); controls.orbit.zoomSpeed = orbit0.zoom * (on ? d.mouse.zoomSens : 1);
  }
  settings.onChange(() => { if (runs.length) gameGraphics(true); });
  // dźwięk w scenie (js/scene/sounds.js): źródła przy obiektach (pole „sound”), silniki zachowań, strzały i efekty;
  // położenie obiektu — model w świecie (zachowania złomowiska ruszają model, nie grupę obiektu)
  const tmpV = world.camera.position.clone();
  const positionOf = (id) => { const b = world.built.get(id); if (!b) return null; const k = b.kit, m = k && k.model && k.model.isObject3D && k.model.parent ? k.model : b.root; return m.getWorldPosition(tmpV).toArray(); };
  const music = createSceneMusic();   // muzyka sceny (env.music) i muzyka akcji po głośnych zdarzeniach (env.musicAction)
  const weather = createSceneWeather((p) => world.setWeather(p), { conditions: () => world.stage.conditions });   // zmienna pogoda z zasobu „weather” (cycle.on)
  const sounds = createSceneSounds({ positionOf, onLoud: () => { if (runs.length) music.action(); } });
  world.onShot = (o, s) => sounds.shot(s, o.shot || 'shot');   // strzał statku (ShipKit onShot) — także poza grą
  world.onDamage = (o, e) => sounds.damage(e);   // wybuch statku (ShipKit onDamage { type: 'blast' })
  world.onSound = (o, e) => sounds.model(e);   // dźwięk modelu (onSound: drzwi, właz, podwozie, klapy)
  let lightT = 0, fpsN = 0, fpsT = 0;
  const autoGfx = createAutoGraphics({ look: world.look, settings });
  playUI.onQuit = () => stop();
  // odłożone na po klatce (zapis, wczytanie, następna scena): po dispose() nie wykonują się — strona gry już zamknięta
  // i tylko w tej samej rozgrywce (session): zatrzymana albo uruchomiona od nowa gra nie dostaje zapisu ani przejścia poprzedniej
  let gone = false, session = 0;
  const later = (f) => { const s = session; setTimeout(() => { if (!gone && s === session) f(); }, 0); };
  playUI.onRestart = () => { stop(); start(); };
  // UI gry: akcje „save:<slot>”, „load:<slot>”, „continue” (najnowszy zapis) — po klatce (UI przebudowuje się przy wczytaniu)
  playUI.onSaveAction = (act, arg) => later(() => {
    if (act === 'save') tell(save(arg || 'quick'));
    else if (act === 'load') tell(restore(arg || 'quick'), 'load');
    else if (act === 'continue') { const l = saveStore().latest(); tell(l ? restore(l.slot) : { ok: false, error: t('save.none', { slot: '—' }), none: true }, 'load'); }
  });
  // akcje modelu (statki kosmiczne: ogień, skan, druk, wyłączenie, zniszczenie) — zdarzenie „action” na szynie; słucha
  // go zachowanie obiektu (run.act), dziennik i później dźwięk, interfejs, sieć
  if (events) events.on('action', (e) => { const r = runs.find((x) => x.obj.id === e.object); if (r && r.run.act) r.run.act(e.action, e.on); });
  function act(id, action, on) {
    const r = runs.find((x) => x.obj.id === id); if (!r || !r.run.actions) return { ok: false, error: 'no actions' };
    const a = r.run.actions().find((x) => x.id === action);
    if (!a) return { ok: false, error: `no action "${action}" (actions: ${r.run.actions().map((x) => x.id).join(', ')})` };
    const st = a.kind === 'toggle' ? (on != null ? !!on : !a.on) : undefined;
    if (events) events.emit('action', { object: id, name: r.obj.name, action, ...(st != null ? { on: st } : {}) });
    return { ok: true, action, ...(st != null ? { on: st } : {}) };
  }
  // klawisze 1…9 i 0: akcje gracza po kolei — 0 to dziesiąta (lista w linii stanu po starcie)
  addEventListener('keydown', (e) => {
    if (!runs.length || !me || !me.run.actions || e.repeat || (e.target.closest && e.target.closest('input, select, textarea'))) return;
    if (playUI.ui && playUI.ui.asking) return;   // cyfra wybiera odpowiedź w dialogu
    const n = e.key === '0' ? 10 : +e.key; if (!(n >= 1 && n <= 10)) return;
    const a = me.run.actions()[n - 1]; if (!a) return;
    e.preventDefault(); act(me.obj.id, a.id);
  }, L);
  let runs = [], me = null, last = null, hudT = 0, items = null, machines = [], destruct = null;
  // reguły gry sceny (js/scene/rules.js): wykonanie w grze, polecenia API w grze (ui, effect, sound, music, act, camera —
  // to samo API co w edytorze, js/scene/api.js), ekran końca; frozen — po końcu z rules.end 'stop' zachowania stoją
  let rules = null, frozen = false;
  // zapis gry (js/scene/save.js, js/engine/game-save.js): sloty sceny w tej przeglądarce; gameT — czas gry (zachowania
  // w ruchu), autoT — do zapisu „co n s”, restoring — start na potrzeby wczytania (bez reguł „start”), lastT — czas fal
  let gameT = 0, autoT = 0, restoring = false, lastT = 0;
  const saveStore = () => createSaveStore(sceneKey(store.scene), undefined, oldKeysOf(store.scene));
  const slotName = (slot) => (slot === 'auto' ? t('save.auto') : slot === 'quick' ? t('save.quick') : t('save.slot', { n: slot }));
  // stan gry: 'menu' (ekran startowy UI gry — gra jeszcze nie ruszyła), 'playing', 'paused' (menu UI gry otwarte w trakcie:
  // pauza pod Esc, opcje), 'ended' (reguły: wygrana / przegrana); zmiana — zdarzenie „phase” na szynie. Zachowania i zegar
  // reguł idą tylko w 'playing' (i w 'ended', gdy scena żyje dalej); reguły startują przy pierwszym wejściu w 'playing'
  let phase = 'off', held = false;   // held — gra wstrzymana przez stronę gry (game.hold: przybliżony ekran, okno gry na stronie)
  function setPhase(p) {
    if (p === phase) return;
    const was = phase; phase = p;
    if (p === 'playing' && !rules && was !== 'ended') startRules(restoring);
    if (events) events.emit('phase', { phase: p, from: was });
    if (p === 'paused' && was === 'playing' && saveSettingsOf(store.scene).auto.includes('pause')) save('auto', t('save.pause'));   // zapis automatyczny przy pauzie
    if (window.LabLog) window.LabLog.add('info', 'Game: ' + p);
  }
  const end = createEndScreen(world.renderer.domElement.parentElement || document.body, { again: () => { stop(); start(); }, stop: () => stop() });
  const playApi = createSceneApi({ store, prefabs: [], assets: { kinds: [], list: listAssets },
    hooks: { playing: () => runs.length > 0, act: (o, action, on) => act(o.id, action, on), actionsOf: (o) => { const r = runs.find((x) => x.obj.id === o.id); return r && r.run.actions ? r.run.actions() : []; },
      gameUI: () => playUI.ui, effectKinds: Object.keys(FX_KINDS), effectNeeds: (n) => { const k = FX_KINDS[n] ? n : (getAsset('effect', n) || {}).kind; return FX_KINDS[k] ? FX_KINDS[k].needs : ''; }, effect: (e) => events && events.emit('effect', e), objectPos: (o) => positionOf(o.id) || o.pos,
      sound: (n, at) => sounds.play(n, at), soundNames: () => allSoundNames(), music: { play: (n) => music.play(n), action: () => music.action() }, musicNames: () => musicNames(),
      camera: ({ pos, target, fov } = {}) => {
        const cam = world.camera, o = controls.orbit;
        if (pos) cam.position.set(...pos); if (target) o.target.set(...target); if (fov) { cam.fov = fov; cam.updateProjectionMatrix(); }
        const r = (v) => v.toArray().map((n) => +n.toFixed(2)); return { pos: r(cam.position), target: r(o.target), fov: cam.fov };
      },
      events: (n) => (events ? events.history(n) : []) } });
  // stan gry dla zapisu (js/engine/game-save.js)
  const gameState = () => ({ scene: store.scene, runs, me, rules, items, destruct, weather, volcano: world.stage, ui: playUI.ui, camera: world.camera, orbit: controls.orbit,
    time: gameT, phase, kit: JUNK_KIT, root: world.root });
  // sygnały zachowań: signals() co klatkę; zmiana — zdarzenie „signal” { object, name, signal, on } (reguły, dziennik, API)
  // silent — tylko zapamiętanie (po wczytaniu zapisu: sygnał, który trwał w chwili zapisu, to nie nowe zdarzenie)
  function readSignals(silent = false) {
    for (const r of runs) {
      if (!r.run.signals) continue;
      const cur = r.run.signals(), was = r.sig || (r.sig = {});
      for (const k of BEHAVIORS[r.id].signals || Object.keys(cur)) {
        const on = !!cur[k]; if (on === !!was[k]) continue;
        was[k] = on; if (events && !silent) events.emit('signal', { object: r.obj.id, name: r.obj.name, signal: k, on });
      }
    }
  }
  const signalOf = (id, k) => { const r = runs.find((x) => x.obj.id === id), sig = (r && r.sig) || {}; return r && (Object.hasOwn(sig, k) || (BEHAVIORS[r.id].signals || []).includes(k)) ? !!sig[k] : null; };   // null — nie ma takiego obiektu albo sygnału
  function startRules(restore = false) {
    const R = store.scene.rules; if (!R) return;
    rules = createRuleRun(R, { events, objects: () => store.scene.objects, positionOf, signal: signalOf, run: (c) => playApi.run(c),
      // skutek „save”: punkt kontrolny — zapis automatyczny z napisem (gdy scena go chce: save.auto 'rule')
      onSave(label) { if (saveSettingsOf(store.scene).auto.includes('rule')) later(() => save('auto', label)); },
      log: (k, m) => window.LabLog && window.LabLog.add(k, m),
      // następna scena (skutek „next”): strona gry ją wczytuje i gra dalej (actions.next), edytor zatrzymuje grę i mówi,
      // dokąd prowadzi — po klatce, nie w środku jej liczenia
      onNext(e) {
        frozen = true;
        later(() => { stop(); if (actions.next) actions.next(e); else actions.status(t('play.next', { scene: e.scene })); });
      },
      onEnd(e) {
        if (R.end === 'stop') frozen = true;
        setPhase('ended'); showEnd(e);
      } });
    rules.start({ restore });
  }
  // ekran końca ze skórki UI gry sceny (ekran win / lose), a bez niego — ekran silnika
  function showEnd(e) {
    const R = store.scene.rules; if (playUI.showEnd(e, rules.vars)) return;
    const rows = R.hud.map((k) => [k === 'time' ? t('end.time') : k, k === 'time' ? fmtTime(rules.time) : String(+(rules.vars[k] ?? 0).toFixed(2))]);
    end.show({ kind: e.kind, text: e.text, rows, live: R.end === 'live' });
  }

  /* ---------------- zapis gry ---------------- */
  // save(slot, napis, dane?) → { ok, slot, label, bytes, data? } | { ok: false, error }
  function save(slot = 'quick', label = '', withData = false) {
    slot = String(slot);
    if (!runs.length) return { ok: false, error: 'not playing' };
    if (phase === 'ended' && store.scene.rules && store.scene.rules.end === 'stop') return { ok: false, error: t('save.ended') };
    const cfg = saveSettingsOf(store.scene);
    if (!SLOT.test(slot)) return { ok: false, error: 'slot: "1"…"9", "quick" or "auto"' };
    if (+slot > cfg.slots) return { ok: false, error: t('save.noSlot', { n: cfg.slots }) };
    let bytes = 0, S;
    try { S = collectSave(gameState(), { slot, label: label || slotName(slot) }); saveStore().write(slot, S); bytes = JSON.stringify(S).length; }
    catch (e) { return { ok: false, error: e && e.name === 'QuotaExceededError' ? t('save.full') : String(e.message || e) }; }
    if (events) events.emit('save', { slot, label: S.label });
    if (window.LabLog) window.LabLog.add('info', `Saved: ${slot} (${Math.round(bytes / 1024)} kB)`);
    savesToUI();
    return { ok: true, slot, label: S.label, bytes, ...(withData ? { data: S } : {}) };
  }
  // restore(slot | zapis) → { ok, slot, warnings } | { ok: false, error } — gra startuje od nowa i dostaje stan z zapisu
  function restore(src) {
    let S = null;
    if (!(src && typeof src === 'object') && !SLOT.test(String(src))) return { ok: false, error: 'slot: "1"…"9", "quick" or "auto"' };
    try { S = src && typeof src === 'object' ? normalizeSave(src) : saveStore().read(String(src)); } catch (e) { return { ok: false, error: e.message }; }
    if (!S) return { ok: false, error: t('save.none', { slot: slotName(String(src)) }), none: true };
    const player = S.player && store.scene.objects.some((o) => o.id === S.player) ? S.player : null;
    if (runs.length) stop();
    restoring = true;
    try {
      start({ player });
      if (!runs.length) return { ok: false, error: t('play.none') };
      if (playUI.ui && playUI.ui.menuOpen) playUI.ui.hide();
      setPhase('playing');
      if (!rules) startRules(true);
    } finally { restoring = false; }
    // wczytanie stanu: gra już ruszyła od nowa — błąd w środku (zapis, którego część nie pasuje) zatrzymuje ją i wraca
    // z komunikatem, zamiast zostawić grę wczytaną w połowie
    let warnings;
    try {
      warnings = applySave(S, gameState());
      // zapisany gracz zniknął ze sceny: gra wybrała innego — ostrzeżenie (nie tylko wtedy, gdy zapis ma też jego stan)
      if (S.player && !player) warnings.unshift(`the saved player (object ${S.player}) is not in the scene any more — now playing ${me ? me.obj.name : 'another object'}`);
      // jedna bardzo krótka klatka: zachowania ustawiają modele ze stanu z zapisu (położenie, części), światy rysują bryły
      runs.forEach((r) => r.run.step(1e-4, {}, lastT));
      if (items) items.sync();
    } catch (e) {
      stop();
      if (window.LabLog) window.LabLog.add('error', 'Load: ' + (e && e.message));
      return { ok: false, error: String((e && e.message) || e) };
    }
    gameT = S.time; autoT = 0;
    input.reset(BEHAVIORS[me.id], me.run.hud().throttle, me.run.switches ? me.run.switches() : null);
    last.copy(me.b.root.position);
    readSignals(true);
    // gra zapisana po końcu: ta sama decyzja co przy zwykłym końcu — „stop” stoi i pokazuje wynik, „live” żyje dalej
    if (S.phase === 'ended' && rules && rules.ended) { const stopped = store.scene.rules.end === 'stop' || rules.ended.kind === 'next'; if (stopped) frozen = true; setPhase('ended'); if (stopped && rules.ended.kind !== 'next') showEnd(rules.ended); }
    for (const w of warnings) if (window.LabLog) window.LabLog.add('warn', 'Load: ' + w);
    if (events) events.emit('load', { slot: S.slot, label: S.label, warnings });
    savesToUI();
    return { ok: true, slot: S.slot, label: S.label, warnings };
  }
  // sloty dla UI gry (stan „saves” — gotowy ekran „saves”): zapis automatyczny, szybki i sloty gracza ze sceny
  function savesToUI() {
    if (!playUI.ui) return;
    const cfg = saveSettingsOf(store.scene), have = new Map(saveStore().list().map((x) => [x.slot, x]));
    const slots = ['auto', 'quick', ...Array.from({ length: cfg.slots }, (_, i) => String(i + 1))];
    const when = (x) => (x ? `${new Date(x.savedAt).toLocaleString(lang === 'pl' ? 'pl-PL' : 'en-GB', { dateStyle: 'short', timeStyle: 'short' })} · ${fmtTime(x.time)}${x.label && x.label !== slotName(x.slot) ? ' · ' + x.label : ''}` : '');
    playUI.ui.set({ saves: slots.map((slot) => ({ slot, name: slotName(slot), info: when(have.get(slot)), has: have.has(slot), canSave: /^\d+$/.test(slot) || slot === 'quick' })) });
  }
  // wynik zapisu / wczytania dla gracza: napis w UI gry (pasek) albo w linii stanu
  function tell(r, what = r.warnings ? 'load' : 'save') {
    const msg = r.ok ? (what === 'load' ? (r.warnings.length ? t('save.changed') : t('save.loaded', { slot: slotName(r.slot) })) : t('save.done', { slot: slotName(r.slot) }))
      : r.none ? r.error : t(what === 'load' ? 'save.loadFail' : 'save.fail', { error: r.error });
    if (playUI.ui) playUI.ui.banner(msg, '', 2.5);
    actions.status(msg); hudT = 2.5;
    return r;
  }
  // F5 — szybki zapis, F9 — szybkie wczytanie (gdy scena ich nie wyłączyła: save.keys)
  addEventListener('keydown', (e) => {
    if (!runs.length || (e.code !== 'F5' && e.code !== 'F9') || !saveSettingsOf(store.scene).keys) return;
    e.preventDefault();
    if (e.repeat) return;
    if (e.code === 'F5') tell(save('quick')); else later(() => tell(restore('quick'), 'load'));
  }, L);
  // mysz w grze: zachowania z pointer() (układ silnika: wyłączniki, przyciski, pokrętła) łapią klik przed kamerą
  const cv = world.renderer.domElement, pray = new THREE.Raycaster(), pndc = new THREE.Vector2();
  let grabbed = null, finger = null, py = 0;   // finger — wskaźnik, który trzyma część (drugi palec jej nie rusza ani nie puszcza)
  const rayOf = (e) => { const r = cv.getBoundingClientRect(); pndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); pray.setFromCamera(pndc, world.viewCamera || world.camera); return pray.ray; };   // kamera rysująca (rzut iso i z góry — ortograficzna)
  cv.addEventListener('pointerdown', (e) => {
    if (!runs.length || e.button !== 0) return;
    if (grabbed) { e.stopImmediatePropagation(); return; }
    const r = rayOf(e), hit = runs.find((x) => x.run.pointer && x.run.pointer('down', r.origin, r.direction, 0));
    if (!hit) return;
    grabbed = hit; finger = e.pointerId; py = e.clientY; controls.orbit.enabled = false; cv.setPointerCapture(e.pointerId); e.stopImmediatePropagation(); e.preventDefault();
  }, { capture: true, ...L });
  cv.addEventListener('pointermove', (e) => {
    if (grabbed && e.pointerId !== finger) { e.stopImmediatePropagation(); return; }
    if (grabbed) { const r = rayOf(e); grabbed.run.pointer('move', r.origin, r.direction, e.clientY - py); py = e.clientY; e.stopImmediatePropagation(); return; }
    if (runs.length) { const r = rayOf(e); cv.classList.toggle('grab', runs.some((x) => x.run.hover && x.run.hover(r.origin, r.direction))); }
  }, { capture: true, ...L });
  // pierwsza osoba (zachowanie z firstPerson, np. chodzenie): kliknięcie widoku łapie wskaźnik (Esc go zwalnia), ruch myszy
  // obraca głowę; bez złapanego wskaźnika — przeciąganie
  let look = null, lookX = 0, lookY = 0;
  cv.addEventListener('pointerdown', (e) => { if (look && e.button === 0 && !grabbed && document.pointerLockElement !== cv) grabPointer(cv); }, L);
  const jumps = jumpFilter(), dropJumps = () => jumps.reset(); document.addEventListener('pointerlockchange', dropJumps, L);
  cv.addEventListener('pointermove', (e) => {
    if (!look || grabbed || (document.pointerLockElement !== cv && !(e.buttons & 1))) return;
    const k = 0.0022 * settings.data.mouse.rotSens, held = document.pointerLockElement === cv;
    for (const q of held ? samples(e) : [e]) {   // fałszywe skoki przeglądarki przy złapanym wskaźniku — nie ruch ręki (js/core/mouse-look.js)
      if (held ? !jumps.real(q.movementX, q.movementY, q.timeStamp) : Math.abs(q.movementX) > 250 || Math.abs(q.movementY) > 250) continue;
      lookX += q.movementX * k; lookY += q.movementY * k;
    }
  }, L);
  const letGo = (e) => { if (!grabbed || (e && e.pointerId !== finger)) return; grabbed.run.pointer('up'); grabbed = finger = null; controls.orbit.enabled = true; if (e) e.stopImmediatePropagation(); };
  const offGesture = onGestureEnd(cv, letGo, { capture: true });

  // opts.player — kim gra gracz (wczytanie zapisu); bez niego — wybrany obiekt albo pierwszy z zachowaniem
  function start({ player = null } = {}) {
    if (runs.length) return;
    session++; gameT = 0; autoT = 0; autoGfx.reset();
    // grunt sceny: teren sceny bazowej i modele, które dają grunt (kit.ground: heightAt w układzie modelu — np. nasyp
    // z rampą, js/models/structures/earthworks/embankment.js); wyżej wygrywa — koła, przedmioty i chodzenie czują nasyp
    const grounds = [];
    for (const o of store.scene.objects) {
      const b = world.built.get(o.id), gd = b && b.kit && b.kit.ground;
      if (!gd || typeof gd.heightAt !== 'function') continue;
      b.root.updateMatrixWorld(true);
      grounds.push({ gd, inv: b.root.matrixWorld.clone().invert(), y: b.root.position.y, sy: b.root.scale.y });
    }
    const gp = new THREE.Vector3();
    const terrainAt = (x, z) => {
      let h = world.stage.terrainAt(x, z);
      for (const q of grounds) {
        gp.set(x, q.y, z).applyMatrix4(q.inv); const v = q.gd.heightAt(gp.x, gp.z);
        if (v != null) { const w = q.y + v * q.sy; if (h == null || w > h) h = w; }
      }
      return h;
    };
    const env = { get surface() { return store.scene.env.surface; }, get waves() { return world.stage.waves; }, isWater: (x, z) => world.stage.isWater(x, z), groundAt: (x, z) => world.stage.groundAt(x, z),
      terrainAt, waterLevel: (x, z) => world.stage.waterLevel(x, z), waterAt: (x, z) => world.stage.waterAt(x, z),   // pojazdy lądowe: grunt i dno, poziom wody
      // orbita: inne obiekty sceny i ich bieżące położenie, kierunek słońca, kamera
      objects: store.scene.objects, objectPos: (id) => { const b = world.built.get(id); return b ? b.root.position.toArray() : null; },
      get gravity() { return world.stage.gravity; }, get airDensity() { return world.stage.airDensity; },   // lądowanie: prawa planety
      get sunDir() { return world.stage.sunDir; }, get cameraPos() { return world.camera.position; },
      windAt: (x, y, z, out) => world.stage.windAt(x, y, z, out),   // wiatr trąby powietrznej / tornada (pogoda sceny)
      get conditions() { return world.stage.conditions; }, gripAt: (x, z) => world.stage.gripAt(x, z),   // stan środowiska (temperatura, śnieg, wilgotność…) albo null; przyczepność kół w miejscu
      get streams() { return world.stage.streams; }, streamAt: (x, z, max) => world.stage.streamAt(x, z, max),   // bieg potoków na lądzie (albo null)
      weatherWind: (out) => world.stage.weatherWind(out),   // wiatr pogody przy gruncie (siła i kierunek), bez trąby i cyklonu
      // trąba gracza (js/scene/tornado.js): trąba sceny bazowej sterowana przez zachowanie; kamera; modele obiektów (drzewa)
      get tornadoControl() { return world.stage.tornadoControl; }, get camera() { return world.camera; }, builtOf: (id) => world.built.get(id),
      // złomowisko: wspólny świat przedmiotów (land/items.js) — przedmioty, maszyny, przeładowarka; liczony w frame()
      get items() { return items || (items = createItems({ ground: { height: (x, z) => { const h = terrainAt(x, z); return h == null ? 0 : h; } }, wind: (x, y, z, out) => world.stage.windAt(x, y, z, out) })); },
      // budynki z części: wspólny świat zniszczeń sceny (js/scene/destruct.js) — tornado z pogody je niszczy; liczony w frame();
      // odłamki są bryłami wspólnego świata brył (items) — zderzają się z przedmiotami i maszynami
      get destruct() { return destruct || (destruct = createSceneDestruct({ scene: world.scene, groundAt: (x, z) => world.stage.groundAt(x, z), windAt: (x, y, z, out) => world.stage.windAt(x, y, z, out), tornado: () => world.stage.tornado, items: this.items })); },
      scene: world.root, machines };
    runs = store.scene.objects.map((o) => {
      const id = behaviorOf(o, store.scene.env.surface), b = world.built.get(o.id); if (!id || !b) return null;
      const run = BEHAVIORS[id].create(o, b, env);
      if (run) { b.driven = true; b.lodFree = !!BEHAVIORS[id].lodFree; }   // ruch i części daje zachowanie (świat nie wywołuje tick); lodFree — wersja daleka może zostać
      return run && { obj: o, id, b, run };
    }).filter(Boolean);
    runs.sort((a, b) => bodyRank(b.obj.prefab) - bodyRank(a.obj.prefab));   // środki orbit przed ciałami, które wokół nich krążą
    // wskazany środek może mieć tę samą albo niższą rangę: zależne ciało liczy się zawsze po nim (koło orbit nie ma
    // początku — zostaje kolejność rang i wpis w dzienniku; wcześniej zgłasza je lekarz sceny)
    if (runs.some((r) => r.run.center)) {
      const done = new Set(), path = new Set(), out = [];
      const visit = (r) => {
        if (done.has(r)) return;
        if (path.has(r)) { if (window.LabLog) window.LabLog.add('warn', `Orbit: ${r.obj.name} is in a circle of orbits`); return; }
        path.add(r); const c = r.run.center && runs.find((x) => x.obj.id === r.run.center); if (c) visit(c);
        path.delete(r); if (!done.has(r)) { done.add(r); out.push(r); }
      };
      runs.forEach(visit); runs = out;
    }
    if (!runs.length) { actions.status(t('play.none')); return; }
    // gracz steruje wybranym (gdy ma zachowanie), inaczej pierwszym
    me = runs.find((r) => r.obj.id === (player || store.selectedId)) || runs[0];
    input.reset(BEHAVIORS[me.id], me.run.hud().throttle);
    gameGraphics(true);
    if (BEHAVIORS[me.id].firstPerson && me.run.camera) {   // kamera w oczach: orbita stoi, jej cel tuż przed oczami
      const o = controls.orbit; look = { pos: world.camera.position.clone(), target: o.target.clone(), maxPolar: o.maxPolarAngle, minDist: o.minDistance, damping: o.enableDamping };
      o.enabled = false; o.enableDamping = false; o.maxPolarAngle = Math.PI; o.minDistance = 0; lookX = lookY = 0;
    }
    const view = BEHAVIORS[me.id].view;   // kamera na starcie: za graczem (zachowanie z view: { dist, height }, np. trąba gracza)
    if (view && !look) {
      const o = controls.orbit, p = me.b.root.position, d = world.camera.position.clone().sub(o.target); d.y = 0;
      if (d.lengthSq() < 1e-6) d.set(0, 0, 1);
      d.normalize().multiplyScalar(view.dist); o.target.copy(p); world.camera.position.copy(p).add(d); world.camera.position.y += view.height;
    }
    sceneCamera();   // kamera sceny: perspektywa, izometria albo z góry (env.camera; wybór gracza, gdy scena pozwala)
    last = me.b.root.position.clone(); hudT = 4;   // przez pierwsze sekundy linia stanu pokazuje klawisze
    controls.setPlaying(true); document.body.classList.add('playing');
    const acts = me.run.actions ? me.run.actions().slice(0, 10).map((a, i) => `${(i + 1) % 10}: ${a.label.toLowerCase()}`).join(' · ') : '';
    actions.status(t('play.on', { name: me.obj.name, keys: (lang === 'pl' ? BEHAVIORS[me.id].keysPl : BEHAVIORS[me.id].keys) + (acts ? ' · ' + acts : '') }));
    playUI.start(me.obj.name);
    sounds.start(store.scene.objects, runs);
    music.start(store.scene.env);
    weather.start(store.scene.env);
    if (world.stage.resetTornado) world.stage.resetTornado();   // tornado z pogody sceny — od miejsca startu
    if (world.stage.resetVolcano) world.stage.resetVolcano();   // lawa — od stanu z ustawień lądu
    if (window.LabLog) window.LabLog.add('info', 'Play: ' + runs.length + ' object(s), controlling ' + me.obj.name);
    // menu startowe UI gry (definicja: „start”) — gra czeka, aż gracz ją zacznie (np. „Nowa gra” → resume)
    savesToUI();
    setPhase(playUI.ui && playUI.ui.menuOpen ? 'menu' : 'playing');
    changed();
  }
  function stop() {
    if (!runs.length) return;
    session++; sounds.stop(); music.stop(); weather.stop();
    if (rules) { rules.stop(); rules = null; } frozen = false; end.hide(); setPhase('off');
    if (world.stage.resetTornado) world.stage.resetTornado();
    runs.forEach((r) => { if (r.run.reset) r.run.reset(); r.b.driven = false; r.b.lodFree = false; });
    // przedmioty powstałe w grze (sztabki, puszki zgniecione) znikają ze świata
    if (items) for (const it of [...items.list]) if (it.spawned) items.remove(it);
    items = null; machines.length = 0;
    if (destruct) { destruct.stop(); destruct = null; }
    letGo(); cv.classList.remove('grab');
    if (look) {   // kamera wraca tam, gdzie była przed grą
      const o = controls.orbit; o.enabled = true; o.enableDamping = look.damping; o.maxPolarAngle = look.maxPolar; o.minDistance = look.minDist;
      world.camera.position.copy(look.pos); o.target.copy(look.target); look = null;
      if (document.pointerLockElement === cv) document.exitPointerLock();
    }
    if (camKeep) { const o = controls.orbit; o.minPolarAngle = camKeep.min; o.maxPolarAngle = camKeep.max; camKeep = null; }
    world.setView('perspective');
    runs = []; me = null; input.release(); playUI.stop();
    gameGraphics(false);   // wygląd edytora
    controls.setPlaying(false); document.body.classList.remove('playing');
    world.syncPlaces(); controls.attach();
    actions.status(t('play.off'));
    changed();
  }
  // kamera sceny w grze: env.camera ('perspective' | 'iso' | 'top'); gdy env.cameraChoice — wybór gracza (Opcje → Grafika →
  // Widok, gfx.camera; '' — jak scena). Izometria: stałe nachylenie 35,26° (obrót wokół pionu i kółko zostają), z góry —
  // pionowo w dół; rysuje rzut ortograficzny (js/engine/world.js setView). Zachowanie z kamerą w oczach — zawsze perspektywa.
  let camKeep = null;
  const ISO = Math.PI / 2 - Math.atan(1 / Math.SQRT2), TOP = 0.0005;
  function cameraMode() {
    const env = store.scene.env, pick = env.cameraChoice && settings.data.gfx.camera;
    return look ? 'perspective' : pick || env.camera || 'perspective';
  }
  function sceneCamera() {
    const mode = cameraMode(), o = controls.orbit;
    if (!camKeep) camKeep = { min: o.minPolarAngle, max: o.maxPolarAngle };
    if (mode === 'perspective') { o.minPolarAngle = camKeep.min; o.maxPolarAngle = camKeep.max; }
    else {
      const a = mode === 'iso' ? ISO : TOP;
      o.minPolarAngle = o.maxPolarAngle = a;
      // ustaw od razu (orbita sama dociągnęłaby kąt dopiero przy ruchu): ta sama odległość i kierunek w poziomie
      const d = world.camera.position.clone().sub(o.target), r = Math.max(8, d.length()), h = Math.atan2(d.x, d.z) + (mode === 'iso' && Math.abs(d.x) + Math.abs(d.z) < 1e-3 ? Math.PI / 4 : 0);
      world.camera.position.copy(o.target).add(new THREE.Vector3(Math.sin(a) * Math.sin(h), Math.cos(a), Math.sin(a) * Math.cos(h)).multiplyScalar(r));
      world.camera.lookAt(o.target); o.update();
    }
    world.setView(mode, () => o.target);
  }
  settings.onChange(() => { if (runs.length && store.scene.env.cameraChoice) sceneCamera(); });
  // klatka: zachowania, kamera za graczem, linia stanu
  function frame(dt, time) {
    if (!runs.length) return;
    lastT = time;
    weather.frame(dt);   // pogoda niezależna od reszty klatki
    // menu UI gry otwarte: na starcie — menu, w trakcie — pauza; zamknięte — gra (po końcu stan się nie zmienia)
    if (phase !== 'ended') { const open = held || !!(playUI.ui && playUI.ui.menuOpen); setPhase(open ? (phase === 'menu' ? 'menu' : 'paused') : 'playing'); }
    const moving = !frozen && (phase === 'playing' || phase === 'ended');   // menu i pauza: zachowania i reguły stoją; po końcu z rules.end 'stop' — też
    input.pause(!moving);
    const c = input.read(moving ? dt : 0);
    if (look) { c.lookX = lookX; c.lookY = lookY; lookX = lookY = 0; }   // obrót głowy od ostatniej klatki
    if (held) { lookX = lookY = 0; c.lookX = c.lookY = 0; }   // wstrzymana: mysz nie obraca głowy
    if (moving) {
      runs.forEach((r) => { r.input = r === me ? c : {}; r.run.step(dt, r.input, time); });
      if (items) { items.step(dt); items.sync(); JUNK_KIT.glow(items); if (machines.length) LIQUID_TIME.value += dt; }
      if (destruct) destruct.frame(dt);   // po kroku świata brył: zderzenia z częściami budynków, statyka
      readSignals();
      if (rules) rules.frame(dt);   // po zachowaniach: fizyka już policzona
      gameT += dt;
      const cfg = saveSettingsOf(store.scene);   // zapis automatyczny co n s gry
      if (phase === 'playing' && cfg.auto.includes('every') && (autoT += dt) >= cfg.every) { autoT = 0; save('auto', t('save.every', { s: cfg.every })); }
    }
    if (look) me.run.camera(world.camera, controls.orbit.target);
    else { const p = me.b.root.position, d = p.clone().sub(last); last.copy(p); controls.orbit.target.add(d); world.camera.position.add(d); }
    if ((hudT -= dt) <= 0) { hudT = 0.2; const rh = rules ? rules.hudText() : ''; actions.status(phase === 'menu' || phase === 'paused' ? t('play.' + phase) : hudText(me.run.hud()) + (rh ? ' · ' + rh : '')); }
    playUI.frame(dt, me, runs, rules ? rules.vars : null, gameT);   // czas gry (stoi w menu i pauzie) — „time” UI gry
    if ((lightT += dt) > 0.5) { lightT = 0; refresh(world.scene, settings.data.gfx, world.renderer.capabilities.getMaxAnisotropy()); }   // to, co pojawiło się w grze (ogień, lampy, wersje dalekie modeli)
    sounds.frame(); music.frame();
    autoGfx.frame();   // rozdzielczość za klatkami (gfx.resMode 'auto'), stopień presetu AUTO
    if (mixer().started) { const c2 = world.camera, f = c2.getWorldDirection(c2.position.clone()), u = c2.up; mixer().listen(c2.position.toArray(), f.toArray(), u.toArray()); }   // słuchacz — kamera
    fpsN++; if ((fpsT += dt) >= 1) { if (playUI.ui) playUI.ui.fps(fpsN / fpsT); fpsN = 0; fpsT = 0; }
  }
  function hudText(h) {
    if (h.machine) return [me.obj.name, ...h.machine.map(([k, v]) => `${k} ${v}`)].join(' · ');
    const parts = h.progress != null ? [me.obj.name, `${t('play.build')} ${Math.round(h.progress * 100)}%`]
      : [me.obj.name, `${t('play.speed')} ${h.speed.toFixed(h.unit === 'kn' ? 1 : 0)} ${h.unit}`, ...(h.throttle != null ? [`${t('play.throttle')} ${Math.round(h.throttle * 100)}%`] : [])];
    if (h.alt != null) parts.push(`${t('play.alt')} ${h.alt.toFixed(0)} m`);
    if (h.vs != null) parts.push(`${t('play.vs')} ${h.vs.toFixed(1)} m/s`);
    if (h.landed) parts.push(t('play.landed'));
    if (h.crashed) parts.push(t('play.crashed')); else if (h.stall) parts.push(t('play.stall'));
    if (h.aground) parts.push(t('play.aground'));
    if (h.load != null) parts.push(`${t('play.load')} ${Math.round(h.load)} kg`);
    return parts.join(' · ');
  }
  const subs = new Set(), changed = () => subs.forEach((f) => f(!!runs.length));
  return {
    start, stop, frame, act, sounds, music, weather,
    actionsOf: (id) => { const r = runs.find((x) => x.obj.id === id); return r && r.run.actions ? r.run.actions() : []; },
    toggle: () => (runs.length ? stop() : start()),
    get playing() { return runs.length > 0; },
    get controlled() { return me ? me.obj.id : null; },
    get ui() { return playUI.ui; }, takesEscape: () => playUI.takesEscape(), settings,
    get rules() { return rules ? rules.state() : null; },
    get phase() { return phase; },   // 'off' | 'menu' | 'playing' | 'paused' | 'ended'
    // wstrzymanie przez stronę gry (jak pauza menu, bez menu): zachowania i reguły stoją, kamera zostaje; false — dalej
    hold(on) { held = !!on; if (held && document.pointerLockElement === world.renderer.domElement) document.exitPointerLock(); },
    get held() { return held; },
    get time() { return gameT; },   // czas gry (s; zachowania w ruchu)
    // zapis gry (docs/scene/save.md): save(slot, napis, dane?), restore(slot | zapis), saves() — sloty tej sceny
    save, restore, saves: () => saveStore().list(), tell,
    get worlds() { return { items, destruct: destruct ? destruct.world : null }; },   // światy brył gry (przedmioty złomowiska, zniszczenia) — testy, AI
    signalsOf: (id) => { const r = runs.find((x) => x.obj.id === id); return r ? { ...(r.sig || {}) } : null; },
    onChange: (f) => subs.add(f),
    // koniec tej gry na stronie (game.dispose()): gra staje, słuchacze klawiatury i myszy odpięte, UI gry i ekran końca
    // zdjęte, dźwięk i muzyka cicho; po dispose nic tu nie działa
    dispose() {
      gone = true; stop(); playUI.stop(); end.hide(); sounds.stop(); music.stop(); weather.stop();
      life.abort(); offGesture(); input.dispose(); subs.clear();
      world.onShot = world.onDamage = world.onSound = null;
    },
  };
}
