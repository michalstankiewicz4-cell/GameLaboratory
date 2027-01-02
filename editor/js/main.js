// Edytor sceny · start: dane (core/store.js) → świat 3D (js/engine/world.js — silnik) → kamera i uchwyt (world/controls.js)
// → gra (js/engine/play.js — silnik) → API (js/scene/api.js, zakładka w konsoli) → okna (ui/panels.js) i pasek narzędzi (ui/toolbar.js). Opis: editor/README.md.
import { createStore } from './core/store.js';
import { createWorld, LIGHTS } from '../../js/engine/world.js';
import { createControls } from './world/controls.js';
import { createPlacer } from './world/placer.js';
import { createPanels } from './ui/panels.js';
import { createToolbar } from './ui/toolbar.js';
import { createPlay } from '../../js/engine/play.js';
import { createEvents } from '../../js/core/events.js';
import { FX_KINDS } from '../../js/render/effects/effects.js';
import { createApiConsole } from './ui/api-console.js';
import { createSceneApi } from '../../js/scene/api.js';
import { behaviorsFor, behaviorOf, bodyRank, BEHAVIORS } from '../../js/scene/behaviors.js';
import { checkScene } from '../../js/scene/doctor.js';
import { allSoundNames, soundProblem } from '../../js/scene/sounds.js';
import { musicNames } from '../../js/scene/music.js';
import { createSoundRange } from './world/sound-range.js';
import { createDoctorPanel } from './ui/doctor-panel.js';
import { createRulesPanel } from './ui/rules-panel.js';
import { onAssetsChange, listAssets, getAsset, ASSET_KINDS } from '../../js/scene/assets.js';
import { materialChoices } from '../../js/scene/materials.js';
import { prefab, PREFABS } from '../../js/scene/prefabs.js';
import { loadSpace, spaceReady, skyPresets } from '../../js/scene/space.js';
import { missingNeeds, loadNeed } from '../../js/scene/needs.js';
import { harbour } from '../../js/scene/ready/harbour.js';
import { SCENES } from '../../js/scene/ready/scenes.js';
import { LIBRARY as SCRIPT_LIBRARY } from '../../js/scripts/registry.js';
import { partsOf } from '../../js/models/shared/recipes.js';   // panel Części

const { t } = window.EditorI18n;
const $ = (id) => document.getElementById(id);
const step = (n, f) => window.LabLoad && window.LabLoad.step(n, f);
const status = (s) => { $('status').textContent = s || ''; };

// pierwsza scena (pusta pamięć przeglądarki): gotowa scena „Port” (js/scene/ready/), żeby było co oglądać
const firstScene = () => harbour(t('scene.startName'));

step(t('load.renderer'), 0.1);
const store = createStore(firstScene);
const world = createWorld($('view'), store, (id) => status(id.startsWith('sea:') ? t('status.noSea', { name: id.slice(4) })
  : id.startsWith('sky:') ? t('status.noSky', { name: id.slice(4) }) : id.startsWith('land:') ? t('status.noLand', { name: id.slice(5) }) : id.startsWith('vegetation:') ? t('status.noVeg', { name: id.slice(11) }) : id.startsWith('rocks:') ? t('status.noRocks', { name: id.slice(6) }) : id.startsWith('cave:') ? t('status.noCave', { name: id.slice(5) }) : id.startsWith('light:') ? t('status.noLight', { name: id.slice(6) })
  : t('status.unknown', { id })));
const controls = createControls(world, store);

// budowa modeli trwa (okręty: kilka sekund): z kartą ładowania, kiedy jest co budować; zwraca obietnicę końca budowy
function build(fn) {
  fn();
  const need = world.pending();
  if (!need.length) return Promise.resolve();
  const needs = missingNeeds(need);
  // w tytule najwyżej trzy nazwy, reszta liczbą (scena z setkami obiektów nie zalewa ekranu)
  const names = need.length <= 3 ? need.map((o) => o.name).join(', ') : need.slice(0, 2).map((o) => o.name).join(', ') + ' ' + t('load.more', { n: need.length - 2 });
  return window.LabLoad.run(t('load.building', { names }), async (st) => {
    for (const n of needs) { await st(t('load.' + n), 0.1); await loadNeed(n); }
    await st(t('load.models'), 0.2); world.syncObjects(); world.syncEnv(); controls.attach(); panels.renderProps(); scriptsOf = undefined; showScripts(); await st(t('load.done'), 1);
  });
}
let scriptsOf = undefined;   // co pokazują panele Skrypty i Części (showScripts)
let placeNo = 0;   // numer wyboru modułu do ustawienia (actions.place)
const actions = {
  status, build,
  groundAt: (x, z) => world.stage.groundAt(x, z),
  materialSlots: (id) => world.materialSlots(id), materialChoices,   // pole „materials” obiektu (js/scene/materials.js)
  // budowa bazy: moduł bazy jako hologram pod kursorem (editor/js/world/placer.js); najpierw kity ze Space
  place(id) {
    const p = prefab(id); if (!p) return;
    const no = ++placeNo;   // czekanie na kity: inna scena, środowisko, ▶ Graj albo następny wybór unieważnia ten (dropPlace)
    if (spaceReady()) placer.start(p);
    else window.LabLoad.run(t('load.space'), async (st) => { await st(t('load.space'), 0.1); await loadSpace(); if (no === placeNo) placer.start(p); });
  },
  add(id) {
    const p = prefab(id); if (!p) return;
    const tg = controls.orbit.target;
    const gy = world.stage.groundAt(tg.x, tg.z);   // na terenie: na gruncie albo na wodzie
    build(() => store.add(p.id, p.label, [+tg.x.toFixed(1), p.surface === 'air' ? gy + 30 : p.surface === 'space' ? +tg.y.toFixed(1) : +gy.toFixed(2), +tg.z.toFixed(1)]));
  },
  duplicate() {
    const o = store.selected; if (!o) return;
    build(() => store.duplicate(o.id, t('obj.copy', { name: o.name }), Math.max(5, world.size(o.id) * 0.35)));
  },
  remove() { if (store.selectedId) store.remove(store.selectedId); },
  // cofnij / ponów: przywrócony stan może potrzebować zbudowania modeli (cofnięte usunięcie)
  undo() { if (store.canUndo) build(() => store.undo()); },
  redo() { if (store.canRedo) build(() => store.redo()); },
};
// szyna zdarzeń (js/core/events.js): akcje statków w grze i z API; każde zdarzenie także do dziennika konsoli
const events = createEvents({ log: (name, d) => window.LabLog && window.LabLog.add('info', `Event ${name}: ${d.name || d.object || ''}${d.action ? ' — ' + d.action + (d.on != null ? (d.on ? ' on' : ' off') : '') : ''}${d.signal ? ' — ' + d.signal + (d.on ? ' on' : ' off') : ''}${d.var ? d.var + ' = ' + d.value : ''}${d.text != null && d.rule ? d.text || d.rule : ''}`) });
const placer = createPlacer(world, store, actions, { t });
actions.play = createPlay(store, world, controls, actions, events);
events.on('effect', (e) => { try { world.effect(e); } catch (err) { if (window.LabLog) window.LabLog.add('warn', 'Effect: ' + err.message); } actions.play.sounds.effect(e); });   // efekty z laboratorium efektów i ich dźwięk
const panels = createPanels(store, actions);
// modele, które czekały na kity ze Space, są już zbudowane: uchwyt, hierarchia i okna od nowa
world.afterAsync = () => { controls.attach(); panels.renderTree(); panels.renderProps(); if (window.sceneEditor) window.sceneEditor.doctor.check(); };
// API dla AI (js/scene/api.js): polecenia JSON na tych samych danych; zakładka API w konsoli i window.sceneApi.run(…)
const api = createSceneApi({
  store, prefabs: PREFABS, behaviorsFor, lights: Object.keys(LIGHTS), assets: { kinds: Object.keys(ASSET_KINDS), list: listAssets, get skyPresets() { return skyPresets().map((p) => p.id); } },
  hooks: { build, group: (fn) => store.group(fn), play: () => actions.play.start(), stop: () => actions.play.stop(), playing: () => actions.play.playing,
    check: ({ budget } = {}) => checkScene(store.scene, {   // lekarz sceny: dane sceny + pomiary świata (obrysy, koszt, grunt)
      prefab, behaviorsFor, behaviorOf, behaviorEnv: (id) => (BEHAVIORS[id] || {}).env, bodyRank,
      assets: { list: listAssets }, soundNames: allSoundNames(), soundProblem, musicNames: musicNames(), lights: Object.keys(LIGHTS), skyPresets: skyPresets().map((p) => p.id),
      probe: world.stage, boxOf: world.boxOf, partsOf: world.partsOf, cargoOf: world.cargoOf, slotsOf: world.slotsOf, costOf: world.costOf, budget, settles: (b) => !!(BEHAVIORS[b] || {}).settles, signals: (b) => (BEHAVIORS[b] || {}).signals || [], scenes: SCENES.map((s) => s.id) }),
    act: (o, action, on) => actions.play.act(o.id, action, on),
    // grunt pod punktem: teren lądu (zasób „land” albo płaski grunt), na morzu linia wody; kosmos i jaskinia — brak
    groundAt: (x, z) => { const s = store.scene.env.surface; if (s !== 'land' && s !== 'sea') return null; world.syncEnv(); return s === 'sea' ? 0 : world.stage.groundAt(x, z); },
    // kamera widoku: położenie, punkt, na który patrzy (środek obrotu), kąt widzenia
    camera: ({ pos, target, fov } = {}) => {
      const cam = world.camera, orbit = controls.orbit;
      if (pos) cam.position.set(...pos);
      if (target) orbit.target.set(...target);
      if (fov) { cam.fov = fov; cam.updateProjectionMatrix(); }
      if (pos || target) orbit.update();
      const r = (v) => v.toArray().map((n) => +n.toFixed(2));
      return { pos: r(cam.position), target: r(orbit.target), fov: cam.fov };
    },
    effectKinds: Object.keys(FX_KINDS), effectNeeds: (n) => { const k = FX_KINDS[n] ? n : (getAsset('effect', n) || {}).kind; return FX_KINDS[k] ? FX_KINDS[k].needs : ''; }, effect: (e) => events.emit('effect', e), objectPos: (o) => { const r = world.objectRoot(o.id); return r ? r.position.toArray() : o.pos; }, materialSlots: (o) => world.slotsOf(o), materialChoices: () => materialChoices().map((c) => c.value), sound: (n, at) => actions.play.sounds.play(n, at), soundNames: () => allSoundNames(), music: { play: (n) => actions.play.music.play(n), action: () => actions.play.music.action() }, musicNames: () => musicNames(), gameUI: () => actions.play.ui, actionsOf: (o) => actions.play.actionsOf(o.id), events: (n) => events.history(n),
    // reguły gry: sygnały zachowania obiektu, ich stan w grze, stan gry z reguł
    signalsOf: (o) => { const b = behaviorOf(o, store.scene.env.surface); return b ? (BEHAVIORS[b].signals || []) : null; }, signalStates: (o) => actions.play.signalsOf(o.id), rulesState: () => actions.play.rules,
    save: (slot, label, data) => actions.play.tell(actions.play.save(slot, label, data)), restore: (src) => actions.play.tell(actions.play.restore(src), 'load'), saves: () => actions.play.saves() },
});
createApiConsole(api);
const doctor = createDoctorPanel(store, api, actions);
const rulesPanel = createRulesPanel(store, api, actions);   // okno Reguły: reguły gry sceny (js/scene/rules.js)
// kafelek „Lekarz sceny” (editor/index.html?doctor): od razu okno lekarza i badanie sceny
if (new URLSearchParams(location.search).has('doctor')) addEventListener('load', () => { if (window.LabWindows) window.LabWindows.show('doctor', true); doctor.check(); });
createToolbar(store, controls, actions);

// dane → świat i okna
actions.play.onChange(() => { placeNo++; });
store.on((what) => {
  if (what === 'scene' || what === 'env') placeNo++;
  if (what === 'scene' || what === 'objects') { if (!world.pending().length) world.syncObjects(); world.syncEnv(); }
  else if (what === 'place') world.syncPlaces();
  else if (what === 'env') world.syncEnv();
  controls.attach(); panels.renderTree(); panels.renderProps();
});
// panele Skrypty i Części na dole (ui/shell/scripts.js, parts.js; przełącznik Konsola | API | Skrypty | Części): skrypty zaznaczonego obiektu
// (kit.scripts modelu — animacje, światła; w grze także fizyka jego zachowania) i biblioteka
function showScripts() {
  // od nowa przy innym obiekcie, nazwie, modelu albo materiałach; samo przesuwanie nic nie zmienia
  const o = store.selected, id = o ? JSON.stringify([o.id, o.name, o.prefab, o.asset || '', o.materials || 0, o.dna || '']) : null; if (id === scriptsOf) return; scriptsOf = id;
  if (!window.LabScripts) return;
  window.LabScripts.show(o ? { title: o.name, get: () => { const k = world.kitOf(o.id); return k && k.scripts ? k.scripts.describe() : []; }, library: SCRIPT_LIBRARY } : { title: t('scripts.none'), get: () => [], empty: t('scripts.pick'), library: SCRIPT_LIBRARY });
  // panel Części (ui/shell/parts.js): części ze wspólnych przepisów i materiały MatKit zaznaczonego obiektu, z ich laboratoriami
  if (window.LabParts) window.LabParts.show(o ? { title: o.name, get: () => partsOf(world.rootOf(o.id)) } : { title: t('scripts.none'), get: () => [], empty: t('parts.pick') });
}
store.on(showScripts); world.afterAsync = ((f) => () => { f(); scriptsOf = undefined; showScripts(); })(world.afterAsync); showScripts();
$('frame').addEventListener('click', controls.frameSelection);
$('frameAll').addEventListener('click', controls.frameAll);
// zasób zapisany w laboratorium (morze, niebo, wygląd kamery…) — od razu na liście i w scenie
onAssetsChange(() => { panels.renderProps(); world.syncEnv(); world.syncObjects(); world.clearEffects(); });   // zasób zapisany w laboratorium: środowisko i modele z zasobem (np. bryła z bloków)

step(t('load.models'), 0.3);
world.syncObjects(); world.syncEnv(); controls.attach(); panels.renderTree(); panels.renderProps(); controls.frameAll();
step(t('load.first'), 0.95);
const soundRange = createSoundRange(world, store);   // kule zasięgu dźwięku zaznaczonego obiektu
world.start((dt, time) => { actions.play.frame(dt, time); placer.frame(dt); controls.update(); soundRange.frame(actions.play.playing); });
requestAnimationFrame(() => window.LabLoad && window.LabLoad.done());
// gotowe tła kosmosu na liście Niebo (też nad morzem i lądem): kity ze Space w tle, chwilę po starcie
setTimeout(() => { if (!spaceReady()) loadSpace().then(() => panels.renderProps()).catch(() => {}); }, 2500);
// do sprawdzania z konsoli i testów
window.sceneEditor = { store, world, controls, play: actions.play, doctor, rules: rulesPanel };
window.sceneApi = api;   // dla AI sterującej przeglądarką: window.sceneApi.run({ cmd: 'help' })
window.__editor = { world, store, play: actions.play };   // (testy)
