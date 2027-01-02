// Silnik GameLaboratory · świat 3D sceny (edytor sceny i strona gry play.html): renderer, scena bazowa (niebo, morze, grunt — js/scene/stage.js), potok obrazu z laboratoriów
// wodnych (js/render/sea/look.js) i modele sceny zbudowane z prefabrykatów. Odbija dane ze store: buduje brakujące
// i zmienione modele, usuwa nieobecne, ustawia położenie, środowisko i wygląd kamery.
// store: { scene } (dane sceny); onWarn(id) — brak zasobu albo prefabrykatu ('sea:<nazwa>', 'land:…', 'light:…', prefabrykat).
import { createConditions } from '../envs/conditions.js';
import { worldBox } from '../scene/doctor.js';
import * as THREE from '../../vendor/three/three.module.js';
import { LookPipeline, LOOK_DEFAULTS } from '../render/sea/look.js';
import { lookParams, CONTACT } from '../render/game-graphics.js';
import { QUALITY } from '../render/quality.js';
import { createStage, LIGHTS } from '../scene/stage.js';
import { prefab } from '../scene/prefabs.js';
import { getAsset, listAssets } from '../scene/assets.js';
import { applyMaterials, materialsKey, materialSlots } from '../scene/materials.js';
import { planetAirless } from '../envs/land/planet.js';
import { spaceReady, loadSpace, SKY_PRESET, SKY_DAY } from '../scene/space.js';
import { needReady, loadNeed } from '../scene/needs.js';
import { createEffectLibrary, STEP as FX_STEP } from '../render/effects/effects.js';
import { DamageFx, shipDamage } from '../render/effects/damage.js';
import { buildCave } from '../models/caves/cavekit.js';
import { setNight } from '../models/city/citykit.js';
import { disposeObject } from '../render/dispose.js';
import { colliderBoxes } from '../behaviors/land/machines/statics.js';
import { createInstancing } from './instancing.js';
import { createMerging } from './merging.js';
import { simplified } from '../render/simplify.js';
import { createRenderer } from '../render/renderer.js';

export { LIGHTS };
const D2R = Math.PI / 180;
// wygląd kamery: zasoby „look” z laboratorium filtrów (js/scene/assets.js)
export const CAVE_NONE = 'none';   // podziemie bez jaskini (env.cave)
export function readProfiles() { return Object.fromEntries(listAssets('look').map((n) => [n, getAsset('look', n)])); }

export function createWorld(container, store, onWarn) {
  const renderer = createRenderer({ antialias: false, powerPreference: 'high-performance' });
  renderer.localClippingEnabled = true;   // budowa modułów bazy (BaseKit setProgress: płaszczyzna odcięcia)
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  container.append(renderer.domElement);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(45, 1, 0.3, 9000); camera.position.set(140, 60, 160);
  const look = new LookPipeline(renderer); look.setAA(true); look.setContact(CONTACT);
  const stage = createStage(renderer, scene);
  const root = new THREE.Group(); root.name = 'scene objects'; scene.add(root);
  const built = new Map();                                   // id obiektu → { prefab, root, kit, dispose, size }
  const inst = createInstancing(scene);                      // prefabrykaty z instanced: jednakowe modele instancjami
  const merge = createMerging(scene);                        // nieruchome części modeli sklejone według materiału (js/engine/merging.js)

  // kity ze Space ładują się dopiero, gdy są potrzebne: model czeka, a po załadowaniu świat dobudowuje brakujące
  const later = (need = 'space') => loadNeed(need).then(() => { if (!alive) return; syncObjects(); syncEnv(); if (world.afterAsync) world.afterAsync(); })   // świat zwolniony w trakcie — nic
    .catch((e) => { if (window.LabLog) window.LabLog.add('error', `Scene (${need}): ` + e.message); });
  // części bryły modelu z jego zderzaczy (colliders() — modele złomowiska): prostopadłościany zderzaczy przeniesione do
  // układu obiektu (model w prefabrykacie bywa przesunięty: spód na gruncie) i ujęte w obrysy osiowe; bez opisu — null.
  // Ogrodzenie wokół placu albo platforma z masztami mają obrys całości obejmujący wszystko obok — części nie.
  function solidParts(kit, g) {
    if (!kit || !kit.mod || typeof kit.mod.colliders !== 'function' || !kit.model) return null;
    let list; try { list = colliderBoxes(kit.mod.colliders()); } catch { return null; }
    if (!list.length) return null;
    g.updateMatrixWorld(true);
    const M = kit.model.matrixWorld, q = new THREE.Quaternion(), v = new THREE.Vector3();
    return list.map((c) => {
      if (c.rot) q.setFromEuler(new THREE.Euler(...c.rot)); else q.identity();
      const bx = new THREE.Box3();
      for (let i = 0; i < 8; i++) {
        v.set(i & 1 ? c.half[0] : -c.half[0], i & 2 ? c.half[1] : -c.half[1], i & 4 ? c.half[2] : -c.half[2]).applyQuaternion(q).add(new THREE.Vector3(...c.at)).applyMatrix4(M);
        bx.expandByPoint(v);
      }
      return { min: bx.min.toArray(), max: bx.max.toArray() };
    });
  }
  // modele w świecie rzucają i przyjmują cień; części z userData.ownShadow mają to ustawione same (pasma włosów)
  const castShadows = (g) => g.traverse((m) => { if (m.isMesh && !m.userData.ownShadow && !(m.material && m.material.isMeshBasicMaterial)) { m.castShadow = true; m.receiveShadow = true; } });
  function build(o) {
    const p = prefab(o.prefab);
    if (!p) { onWarn && onWarn(o.prefab); return; }
    if (!needReady(p.needs)) { later(p.needs); return; }
    const b = p.build({ asset: assetData(o), ...(p.dna ? { dna: o.dna || '' } : {}) }), g = new THREE.Group(), slots = materialSlots(b.kit, b.root); applyMaterials(b.root, b.kit, o.materials); g.userData.sceneId = o.id; g.add(b.root);
    const lb = new THREE.Box3().setFromObject(g);   // obrys w układzie obiektu (g jeszcze bez położenia) — lekarz sceny
    const parts = solidParts(b.kit, g);              // części bryły z zderzaczy modelu (ogrodzenie, platforma…) — lekarz sceny
    const cargo = b.kit && Array.isArray(b.kit.cargo) ? b.kit.cargo.map((c) => ({ min: c.at.map((v, k) => v - c.half[k]), max: c.at.map((v, k) => v + c.half[k]) })) : null;   // przestrzeń ładunkowa (skrzynia) — lekarz sceny
    castShadows(g);
    built.set(o.id, { prefab: o.prefab, asset: o.asset || '', key: keyOf(o), slots, root: g, kit: b.kit || null, tick: b.tick || null, driven: false, dispose: b.dispose, size: new THREE.Box3().setFromObject(b.root).getSize(new THREE.Vector3()).length(),
      near: b.root, far: null, farB: null, lod: !!p.lod, lodMin: p.lodMin || 40, inst: !!p.instanced, showFar: false, follows: typeof p.far === 'function',
      local: lb.isEmpty() ? null : { min: lb.min.toArray(), max: lb.max.toArray() }, parts, cargo, cost: costOf(g) });
    if (p.instanced) inst.add(b.root); else merge.add(b.root);
    root.add(g);
    wireShots(o, b.kit);
    if (b.kit && 'onSound' in b.kit) b.kit.onSound = (e) => { if (world.onSound) world.onSound(o, e); };   // dźwięki modelu (drzwi, podwozie…)
  }
  // koszt modelu: trójkąty (instancje razem) i wywołania rysowania (siatka × grupy materiałów)
  function costOf(g) {
    let tris = 0, draws = 0;
    g.traverse((m) => {
      if (!(m.isMesh || m.isLine || m.isPoints) || !m.geometry) return;
      const geo = m.geometry, n = geo.index ? geo.index.count : (geo.attributes.position ? geo.attributes.position.count : 0), inst = m.isInstancedMesh ? m.count : geo.isInstancedBufferGeometry ? geo.instanceCount : 1;
      if (m.isMesh) tris += (n / 3) * inst;
      draws += Array.isArray(m.material) ? Math.max(1, geo.groups.length) : 1;
    });
    return { tris: Math.round(tris), draws };
  }
  // poziom szczegółów (LOD): model z wersją daleką (prefab.lod) przełącza się z odległości od kamery — próg z wielkości
  // modelu × QUALITY.lodBias (ustawienia gracza w grze, js/render/quality.js), z zapasem (bez migotania); wersja daleka
  // budowana przy pierwszej potrzebie (najwyżej jedna na klatkę); model, który rusza zachowanie (gra), zostaje bliski —
  // chyba że prefabrykat robi kopię daleką z modelu (prefab.far): ona co klatkę przejmuje ustawienie jego części (follow)
  const camP = new THREE.Vector3();
  function updateLod() {
    let builds = 1; camP.copy(camera.position);
    built.forEach((r, id) => {
      if (!r.lod) return;
      if (r.showFar && r.farB && r.farB.follow) r.farB.follow();   // kopia daleka w ustawieniu modelu (jazda, wywrót, koła)
      const T = Math.max(r.lodMin, r.size * 6) * QUALITY.lodBias, d = camP.distanceTo(r.root.position) / Math.max(1e-3, r.root.scale.x);
      const want = !(r.driven && !r.lodFree && !r.follows) && (r.showFar ? d > T * 0.9 : d > T * 1.1);   // lodFree: zachowanie nie rusza części modelu
      // instancje: trzeci poziom — bardzo daleko (3 × próg) wersja daleka uproszczona (js/render/simplify.js), wspólna dla kopii
      const tiny = r.inst && want && (r.showTiny ? d > T * 2.7 : d > T * 3.3);
      if (r.far && tiny !== !!r.showTiny) {
        if (tiny && !r.tiny) {
          r.tiny = tinyOf(r.far); r.root.add(r.tiny); inst.add(r.tiny);
          // światła wersji dalekiej przechodzą do własnej grupy: świecą także wtedy, gdy rysuje się „tiny”, a daleka jest ukryta
          const lights = []; r.far.traverse((m) => { if (m.isLight) lights.push(m); });
          if (lights.length) { r.farLights = new THREE.Group(); r.farLights.name = 'far lights'; r.root.add(r.farLights); r.root.updateMatrixWorld(true); lights.forEach((l) => r.farLights.attach(l)); }
        }
        r.showTiny = tiny; r.far.visible = r.showFar && !tiny; if (r.tiny) r.tiny.visible = tiny;
      }
      if (want === r.showFar) return;
      if (want && !r.far) {
        if (!builds && !r.inst) return; if (!r.inst) builds--;   // kopia wspólnego modelu (instancje) nic nie kosztuje
        const o = store.scene.objects.find((x) => x.id === id), p = o && prefab(o.prefab); if (!p) { r.lod = false; return; }
        try {
          if (r.follows) {   // klon modelu bliskiego (materiały wspólne): bez jego sklejonych siatek — na chwilę poza sklejaniem
            merge.remove(r.near);
            try { const f = p.far(r.near); r.farB = { root: f.root, kit: null, tick: null, follow: f.follow }; f.follow(); } finally { merge.add(r.near); }
          }
          else { r.farB = p.build({ asset: assetData(o), detail: 0.5 }); applyMaterials(r.farB.root, r.farB.kit, o.materials); }
        } catch { r.lod = false; return; }
        r.far = r.farB.root; castShadows(r.far);
        r.root.add(r.far);
        if (r.inst) inst.add(r.far); else merge.add(r.far);
      }
      r.showFar = want; r.near.visible = !want; if (r.far) r.far.visible = want && !r.showTiny;
      if (!want && r.tiny) { r.showTiny = false; r.tiny.visible = false; }
      if (r.farLights) r.farLights.visible = want;
    });
  }
  // wersja bardzo daleka: kopia wersji dalekiej (te same materiały i układ) z uproszczoną geometrią
  function tinyOf(far) {
    const t = far.clone(true), src = [], dst = [], lights = []; t.name = (far.name || 'far') + ' (tiny)';
    far.traverse((m) => src.push(m)); t.traverse((m) => dst.push(m));
    dst.forEach((m, i) => {
      if (m.isLight || m.name === 'instances pick') { lights.push(m); return; }   // światła modelu są jedne (bez podwójnych, updateLod)
      if (!m.isMesh || m.isInstancedMesh || !m.geometry) return;
      const layers = inst.layersOf(far, src[i]); if (layers != null) m.layers.mask = layers | 0;   // rysowana instancją — kopia dostaje warstwy modelu (instancje przejmą ją same)
      m.geometry = simplified(m.geometry);
    });
    lights.forEach((l) => l.removeFromParent());
    return t;
  }
  function drop(id) {
    const r = built.get(id); if (!r) return;
    if (r.dmg) r.dmg.dispose();
    if (r.inst) { inst.remove(r.near); if (r.far) inst.remove(r.far); if (r.tiny) inst.remove(r.tiny); } else { merge.remove(r.near); if (r.far) merge.remove(r.far); }
    if (r.farB && r.farB.dispose) { try { r.farB.dispose(); } catch { /* bez zwalniania */ } }
    if (r.tiny) disposeObject(r.tiny, { materials: false });   // geometrie poziomu „tiny” (uproszczone kopie dalekiego)
    // prefabrykat bez własnego sprzątania (dispose: null): geometrie obiektu zwolnione ogólnie — wspólna geometria,
    // jeśli jeszcze gdzieś rysowana, wraca na kartę przy następnym użyciu; materiały zostają (wspólne, kompilacja)
    root.remove(r.root); if (r.dispose) { try { r.dispose(); } catch { /* bez zwalniania */ } } else disposeObject(r.root, { materials: false });
    built.delete(id);
  }
  function place(o) {
    const r = built.get(o.id); if (!r) return;
    r.root.position.fromArray(o.pos); r.root.rotation.set(o.rot[0] * D2R, o.rot[1] * D2R, o.rot[2] * D2R, 'YXZ');
    r.root.scale.setScalar(o.scale); r.root.name = o.name;
  }
  // zasób obiektu (pole „asset”, rodzaj z prefabrykatu, np. bryła z bloków): dane albo null — model domyślny
  function assetData(o) { const p = prefab(o.prefab); return p && p.assetKind && o.asset ? getAsset(p.assetKind, o.asset) : null; }
  // co wyznacza zbudowany model: prefabrykat, dane zasobu i materiały gniazd (zapis zasobu w laboratorium przebudowuje model)
  const keyOf = (o) => o.prefab + (o.dna ? '|dna:' + o.dna : '') + (o.asset ? '|' + o.asset + '|' + JSON.stringify(assetData(o)) : '') + (o.materials ? '|m:' + materialsKey(o.materials) : '');
  const current = (o) => { const r = built.get(o.id); return r && r.key === keyOf(o) ? r : null; };   // model zbudowany z tych danych
  // modele, które trzeba zbudować (nowe, z innym prefabrykatem albo zasobem)
  const pending = () => store.scene.objects.filter((o) => { const r = built.get(o.id); return !r || r.key !== keyOf(o); });
  function syncObjects() {
    const ids = new Set(store.scene.objects.map((o) => o.id));
    [...built.keys()].forEach((id) => { if (!ids.has(id)) drop(id); });
    store.scene.objects.forEach((o) => { const r = built.get(o.id); if (r && r.key !== keyOf(o)) drop(o.id); if (!built.has(o.id)) build(o); place(o); });
    fitShadow();
  }
  function syncPlaces() { store.scene.objects.forEach(place); fitShadow(); }
  let lastSea = 'null', lastLand = 'null';
  // kosmos: niebo BodyKit (gotowe tło z SystemKit albo zasób „sky” z laboratorium ciał niebieskich) i odbicia ShipKit
  let skyBody = null, skyKey = '', spaceEnvSet = false;
  function skyValues(name) {
    const SK = window.SystemKit.SKIES;
    if (!name) return SK.find((x) => x.id === 'deep').values || {};
    if (name.startsWith(SKY_PRESET)) { const d = SK.find((x) => x.id === name.slice(SKY_PRESET.length)); if (d) return d.none ? null : d.values || {}; }
    else { const a = getAsset('sky', name); if (a) return a; }
    if (onWarn) onWarn('sky:' + name);
    return SK.find((x) => x.id === 'deep').values || {};
  }
  // niebo niezależne od powierzchni: env.sky '' — domyślne dla powierzchni (morze, ląd — dzienne; kosmos — Deep field),
  // 'day' — dzienne (pora dnia i pogoda), 'preset:<id>' albo nazwa zasobu — niebo kosmosu (także nad morzem i lądem)
  // niebo kosmosu: wybrane, kosmos albo ląd z planety bez atmosfery (Luna, Mercury)
  const airlessLand = (env) => { const d = env.surface === 'land' && env.land ? getAsset('land', env.land) : null; return !!(d && d.map && d.map.planet && planetAirless(d.map.planet)); };
  const skyIsSpace = (env) => (env.sky ? env.sky !== SKY_DAY : env.surface === 'space' || airlessLand(env));
  // podziemie: jaskinia z laboratorium jaskiń (zasób „cave”, env.cave; '' — domyślna) jako teren całej planszy — bez
  // nieba, morza i gruntu; światło: bez słońca, tylko słaba poświata (widać jaskinię w edytorze), lawa świeci sama
  // env.cave 'none' (CAVE_NONE) — podziemie bez jaskini: wnętrze (pomieszczenie stawia scena, np. pokój z kafelkami)
  let caveTerrain = null, lastCave = 'null';
  function syncCave(env) {
    const on = env.surface === 'underground' && env.cave !== CAVE_NONE, def = on && env.cave ? getAsset('cave', env.cave) : null;
    if (on && env.cave && !def && onWarn) onWarn('cave:' + env.cave);
    const key = on ? JSON.stringify(def || {}) : 'null';
    if (key === lastCave) return;
    const next = on ? buildCave(def || {}) : null;   // najpierw nowa: nieudana budowa zostawia poprzednią i ponawia się przy następnej zmianie
    if (caveTerrain) { scene.remove(caveTerrain.group); caveTerrain.dispose(); }
    caveTerrain = next; lastCave = key;
    if (next) { next.group.name = 'cave terrain'; scene.add(next.group); }
  }
  // środowisko, które potrzebuje kitów kosmosu (niebo kosmosu, ląd z globu planety) — wejście gry wczytuje je razem z modelami
  const planetLand = (env) => { const d = env.surface === 'land' && env.land ? getAsset('land', env.land) : null; return !!(d && d.map && d.map.planet); };
  const needsSpace = (env) => env.surface !== 'underground' && (skyIsSpace(env) || planetLand(env));
  function syncSpace(env) {
    if (env.surface === 'underground') { stage.setSkyMode('space'); if (skyBody) skyBody.group.visible = false; return; }   // w jaskini: bez nieba
    const on = skyIsSpace(env);
    stage.setSkyMode(on ? 'space' : 'day');
    if (!on) { if (skyBody) skyBody.group.visible = false; return; }
    if (!spaceReady()) { later(); return; }
    if (!spaceEnvSet) { stage.setSpaceEnvironment(window.ShipKit.makeEnvironment(renderer)); spaceEnvSet = true; }
    const v = skyValues(env.sky || ''), key = JSON.stringify(v);
    if (key !== skyKey) {   // najpierw nowe niebo: nieudana budowa zostawia poprzednie i ponawia się przy następnej zmianie
      let next = null;
      if (v) {
        const ref = window.BodyKit.GAME_KINDS.sky;
        next = window.BodyKit.buildBody(ref.groupId, ref.bodyId, { detail: 1, values: v });
        next.setRadius(4000); next.setOctaves(window.BodyKit.QUALITY_OCTAVES[2]);
      }
      if (skyBody) { scene.remove(skyBody.group); window.BodyKit.disposeBody(skyBody); }
      skyBody = next; skyKey = key; if (next) scene.add(next.group);
    }
    if (skyBody) skyBody.group.visible = true;
  }
  // światło i pogoda; weatherNow — liczby zmiennej pogody w grze (▶ Graj, js/scene/weather.js) na zasobie „weather”
  let weatherNow = null, lastCond = '';
  function applyLight(light) {
    if (weatherNow && light && typeof light === 'object') light = { ...light, ...weatherNow };
    const Lt = stage.setLight(light);
    setNight(Math.min(1, Math.max(0, (1 - Lt.day) * 1.25)));   // okna budynków (CityKit) świecą po zmroku
    return Lt;
  }
  function syncEnv() {
    const env = store.scene.env;
    // ląd: teren z laboratorium lądu (zasób „land”) albo płaski grunt; generowanie tylko po zmianie zasobu
    const landDef = env.surface === 'land' && env.land ? getAsset('land', env.land) : null, landKey = JSON.stringify(landDef);
    if (env.surface === 'land' && env.land && !landDef && onWarn) onWarn('land:' + env.land);
    if (landKey !== lastLand) {
      if (landDef && landDef.map && landDef.map.planet && !spaceReady()) { later(); return; }   // ląd z planety: najpierw BodyKit
      stage.setLand(landDef); lastLand = landKey;   // klucz dopiero po udanej budowie
    }
    stage.setSurface(env.surface === 'land' || env.surface === 'space' || env.surface === 'underground' ? env.surface : 'sea');
    // roślinność: zasób „vegetation” z laboratorium roślin na terenie lądu (bez terenu — nic); brak zasobu — ostrzeżenie
    const vegDef = env.surface === 'land' && env.vegetation ? getAsset('vegetation', env.vegetation) : null;
    if (env.surface === 'land' && env.vegetation && !vegDef && onWarn) onWarn('vegetation:' + env.vegetation);
    stage.setVegetation(vegDef && landDef ? vegDef : null);
    // skały: zasób „rocks” z laboratorium skał na terenie lądu (bez terenu — nic); brak zasobu — ostrzeżenie
    const rocksDef = env.surface === 'land' && env.rocks ? getAsset('rocks', env.rocks) : null;
    if (env.surface === 'land' && env.rocks && !rocksDef && onWarn) onWarn('rocks:' + env.rocks);
    stage.setRocks(rocksDef && landDef ? rocksDef : null);
    syncCave(env);
    syncSpace(env);   // przed światłem: tryb nieba decyduje o słońcu, mgle i odbiciach
    // światło: gotowe (LIGHTS) albo zasób „weather” z laboratorium wyglądu; brak zasobu — popołudnie i ostrzeżenie
    let light = LIGHTS[env.light] ? env.light : env.light ? getAsset('weather', env.light) : null;
    if (!light) { if (env.light && onWarn) onWarn('light:' + env.light); light = 'afternoon'; }
    // stan środowiska (pole conditions zasobu „weather”, js/envs/conditions.js): nowy tylko po zmianie ustawień
    const condDef = light && typeof light === 'object' && light.conditions && light.conditions.on === true ? light.conditions : null, condKey = condDef ? JSON.stringify([condDef, light.time]) : '';
    if (condKey !== lastCond) { lastCond = condKey; stage.setConditions(condDef ? createConditions(condDef, { hour: light.time }) : null); }
    applyLight(light);
    if (env.surface === 'underground') { stage.sun.intensity = 0; stage.hemi.intensity = env.caveGlow === false ? 0 : 0.35;   // poświata (env.caveGlow) albo ciemność
      stage.hemi.color.setRGB(0.75, 0.78, 0.85); stage.hemi.groundColor.setRGB(0.12, 0.1, 0.09); }
    // morze: zasób z laboratorium wody (po nazwie) albo domyślne; brak zasobu w tej przeglądarce — domyślne i ostrzeżenie
    const sea = env.sea ? getAsset('sea', env.sea) : null, seaKey = JSON.stringify(sea);
    if (env.sea && !sea && onWarn) onWarn('sea:' + env.sea);
    if (seaKey !== lastSea) { stage.setSea(sea || {}); lastSea = seaKey; }
    look.sunVisible = stage.sunSeen;
    const L = { ...LOOK_DEFAULTS, ...((env.look && readProfiles()[env.look]) || {}) };
    look.set(lookParams(L, world.gameGfx), 'A'); look.set({ ...LOOK_DEFAULTS, exposure: L.exposure }, 'B');   // w grze: ustawienia grafiki gracza (poświata, jasność, nasycenie)
    fitShadow();
  }
  function bounds(id) {
    const box = new THREE.Box3();
    if (id) { const r = built.get(id); if (r) box.setFromObject(r.root); } else { built.forEach((r) => box.expandByObject(r.root)); if (caveTerrain) box.union(caveTerrain.bounds); }   // całość: także jaskinia planszy
    return box;
  }
  function fitShadow() {
    const box = bounds(null);
    if (box.isEmpty()) { stage.fitShadow(new THREE.Vector3(), 60); return; }
    stage.fitShadow(box.getCenter(new THREE.Vector3()), Math.min(600 * QUALITY.view, box.getSize(new THREE.Vector3()).length() * 0.6 + 10));   // zasięg cieni: jakość silnika
  }
  // the view's own size: with Panels (ui/shell/windows.js) it is the free middle between the panels and the console
  function resize() {
    const w = Math.max(1, container.clientWidth || innerWidth), h = Math.max(1, container.clientHeight || innerHeight);
    renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); look.resize(w, h);
  }
  // kamera sceny (env.camera: 'perspective' | 'iso' | 'top'): orbita prowadzi kamerę perspektywiczną jak zawsze (kąt
  // nachylenia ustawia gra — js/engine/play.js), a rysuje kamera ortograficzna z jej położenia i kierunku; wysokość kadru
  // z odległości od celu (kółko przybliża jak zwykle). Bliska płaszczyzna ujemna: nic przed celem nie jest ucinane.
  let viewMode = 'perspective', viewTarget = null, ortho = null, view = camera;
  const tmpT = new THREE.Vector3();
  function syncView() {
    if (viewMode === 'perspective') { view = camera; return; }
    if (!ortho) ortho = new THREE.OrthographicCamera(-1, 1, 1, -1, -1500, 6000);
    ortho.far = 6000 * QUALITY.view;   // zasięg widzenia z ustawień, jak w kamerze perspektywicznej
    const t = viewTarget ? viewTarget() : tmpT.set(0, 0, 0), d = Math.max(2, camera.position.distanceTo(t)), half = d * Math.tan(camera.fov * D2R / 2);
    ortho.position.copy(camera.position); ortho.quaternion.copy(camera.quaternion);
    ortho.top = half; ortho.bottom = -half; ortho.left = -half * camera.aspect; ortho.right = half * camera.aspect;
    ortho.updateProjectionMatrix(); ortho.updateMatrixWorld();
    view = ortho;
  }
  addEventListener('resize', resize); resize();
  const ro = window.ResizeObserver ? new ResizeObserver(resize) : null; if (ro) ro.observe(container);

  let last = performance.now(), before = null, raf = 0, alive = true;
  // efekty sceny: jeden EffectKit na zapisany efekt (zasób „effect”: rodzaj, skala, liczby) albo na gotowy rodzaj
  const fxLib = createEffectLibrary(scene, getAsset), dmgFx = new DamageFx(scene); let fxAcc = 0;
  const effect = (e) => fxLib.play(e.asset || e.kind, e);
  // strzały statków (ShipKit model.onShot): efekt wybrany dla obiektu (pole „shot”: rodzaj albo zapisany efekt; brak — strzał)
  function wireShots(o, kit) {
    if (!kit || !('onShot' in kit)) return;
    const r = built.get(o.id); if (r && kit.damageView) r.dmg = shipDamage(kit, dmgFx);   // uszkodzenia: laboratorium efektów
    const dmg0 = kit.onDamage; if (dmg0) kit.onDamage = (e) => { dmg0(e); if (world.onDamage) world.onDamage(o, e); };   // world.onDamage — dźwięk wybuchu
    kit.onScan = (s) => { try { fxLib.play('scan', { at: s.at.toArray(), radius: s.radius, color: s.color }); } catch { /* bez fali */ } };   // fala skanu: laboratorium efektów
    kit.onShot = (s) => { const cur = store.scene.objects.find((q) => q.id === o.id); try { fxLib.shot((cur && cur.shot) || 'shot', s); } catch (err) { if (window.LabLog) window.LabLog.add('warn', 'Shot effect: ' + err.message); } if (world.onShot) world.onShot(cur || o, s); };   // world.onShot — dźwięk strzału
  }
  // błąd w grze (zachowanie, reguła, UI) nie zatrzymuje rysowania: klatka gry odpada, świat rysuje się dalej; ten sam
  // błąd w konsoli raz (nie co klatkę)
  const failed = new Set();
  const once = (what, e) => { const k = String(e && e.stack || e); if (!failed.has(k) && failed.size < 50) { failed.add(k); console.error(what, e); } };
  // rysowanie: błąd przemijający gubi jedną klatkę; gdy obraz nie udaje się DRAW_FAILS razy pod rząd, świat staje
  // i mówi o tym w dzienniku (world.start() rusza go od nowa)
  const DRAW_FAILS = 120;
  let due = 0, bad = 0;
  function frame(now) {
    if (!alive) return;
    raf = requestAnimationFrame(frame);
    // limit klatek gracza (Opcje → Grafika, gfx.fpsCap): terminy co 1/limit s, więc niedopasowanie do odświeżania ekranu
    // przechodzi na następną klatkę i średnio wychodzi tyle, ile ustawiono; po dłuższej przerwie — od nowa, bez nadrabiania
    const cap = world.gameGfx && world.gameGfx.fpsCap;
    if (cap) {
      const every = 1000 / cap; if (due - now > every || now - due > every) due = now;
      if (now < due - 1) return;
      due += every;
    }
    try { draw(now); bad = 0; }
    catch (e) {
      once('frame failed', e);
      if (++bad >= DRAW_FAILS) { cancelAnimationFrame(raf); raf = 0; const t = `The picture stopped: ${bad} frames in a row failed (${e && e.message})`; if (window.LabLog) window.LabLog.add('error', t); else console.error(t); }
    }
  }
  function draw(now) {
    const real = Math.min(1, Math.max(0, now - last) / 1000), dt = Math.min(0.05, real); last = now;   // real — prawdziwy odstęp, dt — krok gry
    const t = stage.update(dt, camera);
    if (before) try { before(dt, t); } catch (e) { once('game frame failed', e); }
    if (!alive) return;   // gra zamknęła świat w swojej klatce
    // kosmos: słońce w scenie (ciało „Sol”) jest źródłem światła — ciała niebieskie oświetla jego położenie, statki
    // światło sceny z jego kierunku (od środka kadru); czarna dziura w scenie — soczewkowanie, słońce — flara i promienie
    // (efekty kosmosu potoku kamery, js/render/space-fx.js)
    let sunB = null, holeB = null, sysB = null;
    if (stage.space) built.forEach((r) => { if (!sunB && r.prefab === 'bodies/sol') sunB = r; if (!holeB && r.prefab === 'bodies/abyss') holeB = r; if (!sysB && r.prefab === 'systems/system' && r.kit && r.kit.lightPosition) sysB = r; });
    // bez słońca w scenie: światło od gwiazdy układu planetarnego (prefabrykat „Star system”)
    const sunPos = sunB ? sunB.root.position : sysB ? sysB.kit.lightPosition : null;
    if (sunPos) stage.aimSun(sunPos.clone().sub(camera.position).normalize());   // światło od słońca w scenie
    const at = { sunDir: stage.sunDir, sunPos, center: camera.position };   // dla ciał niebieskich: światło, kamera
    updateLod();
    // części na postoju (statki kosmiczne, ciała niebieskie); wersja daleka ma swój tick (np. światło ciała niebieskiego)
    built.forEach((r) => { if (r.driven) return; const tk = r.showFar && r.farB && !r.farB.follow ? r.farB.tick : r.tick; if (tk) tk(t, dt, at); });
    if (skyBody && skyBody.group.visible) skyBody.update(t, dt, { center: camera.position, renderer });
    const rad = (r) => (r.kit && r.kit.radius ? r.kit.radius : 50) * r.root.scale.x;
    const G = world.gameGfx || {};   // gracz może wyłączyć soczewkowanie i flarę (Opcje → Grafika)
    const lensOn = holeB && G.spaceLens !== false, flareOn = sunB && G.spaceFlare !== false;
    look.space = stage.space && (lensOn || flareOn) ? {
      lens: lensOn ? { object: holeB.root, position: holeB.root.position, radius: rad(holeB) } : null,
      flare: flareOn ? { position: sunB.root.position, radius: rad(sunB), strength: 1, rays: 1 } : null,
    } : null;
    look.sun(camera, stage.sunDir);
    // efekty (EffectKit, zdarzenie „effect”): stałym krokiem 1/60 s; czarna dziura i kula cieczy — obraz przez soczewki
    fxAcc += dt; let fxN = 0;
    while (fxAcc >= FX_STEP && fxN < 6) { fxLib.step(camera); built.forEach((r) => r.dmg && r.dmg.step()); dmgFx.step(); fxAcc -= FX_STEP; fxN++; }
    if (fxN === 6) fxAcc = 0;
    inst.update();   // macierze świata i instancje (po zachowaniach i LOD, przed rysowaniem)
    merge.update(real);  // sklejone części: co się ruszyło, wypada; reszta jedną siatką na materiał
    if (window.LabPerf) window.LabPerf.begin(renderer);   // okno Wydajność i dolny pasek (edytor)
    syncView();   // kamera rysująca: perspektywa albo rzut ortograficzny (iso, z góry)
    // macierze świata policzyło już inst.update() — renderer nie przechodzi drzewa sceny drugi raz
    scene.matrixWorldAutoUpdate = false;
    try { if (fxLib.lensing) fxLib.render(renderer, scene, view, (target) => look.render(scene, view, target)); else look.render(scene, view); } finally { scene.matrixWorldAutoUpdate = true; }
    if (window.LabPerf) window.LabPerf.end(renderer);
  }
  let drawOwner = null;   // para (geometria, materiał…) instancji → obiekt, któremu liczy się jej wywołanie; na czas jednego badania
  const world = {
    renderer, scene, camera, root, built, stage, look, merge, pending, syncObjects, syncPlaces, syncEnv, needsSpace, bounds, effect,
    get weatherNow() { return weatherNow; },
    // kamera sceny w grze: 'perspective' | 'iso' | 'top'; target() — punkt, na który patrzy orbita (wysokość kadru)
    setView(mode, target = null) { viewMode = ['iso', 'top'].includes(mode) ? mode : 'perspective'; viewTarget = target; syncView(); },
    get viewMode() { return viewMode; },
    get viewCamera() { return view; },   // kamera, którą rysuje świat (wskazywanie myszą w grze)
    // zmienna pogoda w grze: same światło i niebo z liczbami pogody (bez przebudowy reszty otoczenia); null — z zasobu
    setWeather(p) {
      weatherNow = p || null;
      const env = store.scene.env, a = env.light && !LIGHTS[env.light] ? getAsset('weather', env.light) : null;
      if (!a || env.surface === 'underground') return;
      applyLight(a); look.sunVisible = stage.sunSeen;
    },
    onShot: null, onDamage: null, onSound: null,   // (obiekt, strzał | uszkodzenie statku | dźwięk modelu) → dźwięk (js/engine/play.js)
    gameGfx: null,   // ▶ Graj: settings.gfx gracza (js/core/settings.js) — potok kamery z nimi; null — wygląd edytora
    clearEffects: () => fxLib.dispose(), forgetEffect: (n) => fxLib.forget(n),
    objectRoot: (id) => (built.get(id) || {}).root || null,
    kitOf: (id) => (built.get(id) || {}).kit || null,   // dane zbudowanego modelu (to, co zwrócił prefabrykat jako kit)
    rootOf: (id) => (built.get(id) || {}).near || null,   // model bliski obiektu (drzewo części — panel Części edytora)
    materialSlots: (id) => (built.get(id) || {}).slots || [],   // gniazda materiałów zbudowanego modelu (pole „materials”)
    slotsOf: (o) => { const r = built.get(o.id); return r && r.prefab === o.prefab && r.asset === (o.asset || '') ? r.slots || [] : null; },   // null — tego modelu jeszcze nie zbudowano: gniazd nie zna nikt
    // lekarz sceny (js/scene/doctor.js): obrys w świecie z danych obiektu i koszt zbudowanego modelu; null — niezbudowany
    // albo zbudowany z innych danych (zasób, materiały, DNA zmienione od budowy — próba na sucho nic nie buduje)
    boxOf: (o) => { const r = current(o); return r && r.local ? worldBox(r.local, o) : null; },
    // obrysy części bryły (model z opisem zderzaczy) w świecie | null — model bez opisu porównuje się całym obrysem
    partsOf: (o) => { const r = current(o); return r && r.parts ? r.parts.map((l) => worldBox(l, o)) : null; },
    // przestrzeń ładunkowa modelu (kit.cargo, np. skrzynia śmieciarki) w świecie: luźna bryła w niej to ładunek, nie zderzenie
    cargoOf: (o) => { const r = current(o); return r && r.cargo ? r.cargo.map((l) => worldBox(l, o)) : null; },
    // model rysowany instancjami: trójkąty jak zawsze, wywołania rysowania — raz na parę geometria i materiał
    // (liczy je pierwszy obiekt, który ją ma) i osobno części, które przestały być wspólne
    costOf: (o) => {
      const r = current(o); if (!r) return null;
      if (!r.inst) return r.cost;
      if (!drawOwner) { drawOwner = new Map(); for (const x of built.values()) if (x.inst) for (const k of inst.keys(x.near)) if (!drawOwner.has(k)) drawOwner.set(k, x); queueMicrotask(() => { drawOwner = null; }); }
      let draws = inst.alone(r.near); for (const k of inst.keys(r.near)) if (drawOwner.get(k) === r) draws++;
      return { tris: r.cost.tris, draws };
    },
    instances: () => inst.stats(),   // { objects, draws, instances } — rysowanie instancjami (okno Wydajność, testy)
    size: (id) => (built.get(id) || {}).size || 10,
    // ponowne wywołanie zmienia tylko beforeFrame — pętla klatek jest jedna
    start(beforeFrame) { before = beforeFrame; if (raf || !alive) return; bad = 0; raf = requestAnimationFrame((t) => { last = t; frame(t); }); },
    // koniec świata na stronie (game.dispose()): pętla klatek staje, słuchacze rozmiaru odpięte, modele, otoczenie
    // i efekty zwolnione z karty graficznej, kontekst WebGL oddany, płótno zdjęte ze strony
    dispose() {
      if (!alive) return; alive = false;
      cancelAnimationFrame(raf); before = null;
      removeEventListener('resize', resize); if (ro) ro.disconnect();
      for (const id of [...built.keys()]) drop(id);
      if (caveTerrain) { scene.remove(caveTerrain.group); caveTerrain.dispose(); caveTerrain = null; }
      if (skyBody) { scene.remove(skyBody.group); window.BodyKit.disposeBody(skyBody); skyBody = null; }
      fxLib.dispose(); inst.dispose();
      disposeObject(scene, { textures: true });   // otoczenie sceny bazowej: niebo, morze, teren, roślinność
      renderer.dispose(); renderer.forceContextLoss(); renderer.domElement.remove();
    },
    afterAsync: null,   // po dobudowaniu modeli, które czekały na kity (edytor: uchwyt, okna)
  };
  return world;
}
