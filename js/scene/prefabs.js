// Prefabrykaty sceny: każdy model z kitów, który da się postawić w scenie, z jedną funkcją budowania.
// Scena (js/scene/scene-data.js) zapisuje tylko id prefabrykatu; budowa i nazwa są tutaj.
// build() → { root, kit, dispose }; kit — obiekt zwrócony przez kit (wymiary, linie kadłuba, update części), z niego
// korzystają zachowania (js/scene/behaviors.js).
// Pole lab: laboratorium, w którym model się robi i ogląda dokładnie („Otwórz w laboratorium” w edytorze sceny).
// Kosmos (rodzina space): ShipKit ze Space, ładowany dopiero, gdy scena go potrzebuje (js/scene/space.js) — wpis ma
// needs: 'space', a build() działa po loadSpace(). Jednostka ShipKit = 1 m (Codewing 12 m); dziób obrócony na +Z.
// tick(t, dt) — ruch części na postoju (światła, płomienie silników); w grze zamiast niego zachowanie.
// Rośliny (PlantKit) i jaskinia (CaveKit) — modele z laboratoriów roślin i jaskiń; moduły bazy (BaseKit) — przez space.js.
import '../core/three-window.js';                         // TrainKit czyta window.THREE przy załadowaniu
import { SHIPS, buildShip } from '../models/ships-sea/index.js';
import { VEHICLE_IDS, vehicleInfo, buildVehicle as buildRoad } from '../models/road/roadkit.js';
import { ROAD_FAR } from '../models/road/transform.js';   // kopia daleka pojazdów (Transformator)
import { farCopy } from '../models/shared/transform.js';
import { TRAM_IDS, tramInfo, buildTram } from '../models/train/trams/tramkit.js';
import { AIRCRAFT_IDS, aircraftInfo, buildAircraft } from '../models/air/airkit.js';
import { WEAPON_IDS, weaponInfo, buildWeapon } from '../models/weapons/weaponkit.js';
import { STRUCTURE_IDS, structureInfo, buildStructure } from '../models/structures/index.js';
import { BODIES, DEFAULT_TRAIN, buildVehicle as buildRail } from '../models/train/trainkit.js';
import * as THREE from '../../vendor/three/three.module.js';
import { SPECIES, SPECIES_IDS, growPlant, plantMaterials, windUniforms } from '../models/plants/plantkit.js';
import { ROCK_KINDS, ROCK_DEFAULTS, rockGeometry, rockMaterial } from '../models/rocks/rockkit.js';
import { buildCave } from '../models/caves/cavekit.js';
import { ITEMS as GEAR, makeItem } from '../models/gear/gearkit.js';
import { buildBody as buildBlocks, SHAPES as BLOCK_SHAPES } from '../models/blocks/blockkit.js';
import { MODELS as JUNK } from '../models/junkyard/registry.js';
import { TYPES as CITY_TYPES, TYPE_IDS as CITY_IDS, build as buildCity } from '../models/city/citykit.js';
import { addHousePrefabs } from './prefabs-houses.js';
import { addStreetPrefabs } from './prefabs-streets.js';
import { buildEngineLayout } from './mechanics.js';
import { buildStrandbeestPrefab } from './strandbeest.js';
import { buildPascalinePrefab } from './pascaline.js';
import { buildStoneCutPrefab } from './stone-cut.js';
import { buildDnaPlant } from './genetics.js';
import { buildMasonry } from '../models/building/builder.js';
import { buildChemSetup } from './chemistry.js';
import { buildWorkshopScene } from './workshop.js';
import { buildTiledRoom } from '../models/interiors/tiled-room.js';
import { buildAcceleratorLab } from '../models/interiors/accelerator-lab.js';
import { buildFilmStudio } from '../models/interiors/film-studio.js';
import { CHARACTERS } from '../models/characters/index.js';
import { STUDIO_MODELS } from '../models/studio/index.js';
import { buildAccelerator } from '../models/accelerator/index.js';
import { crtMonitor } from '../models/mech/video/crt.js';
import { PARTS as VEHICLE_PARTS, partParams } from '../models/mech/vehicle-parts.js';
import { buildPlayer } from '../models/human/player.js';
import { buildTornadoMarker } from './tornado.js';
import { buildSite } from './building.js';
import { SPACE as SPACE_UNITS } from '../core/units.js';   // stałe fizyczne i skala silnika

// family: grupa na liście; surface: gdzie stoi ('sea' — na wodzie, 'land' — na gruncie, 'air' — w powietrzu)
export const FAMILIES = {
  sea: { label: 'Ships', labelPl: 'Okręty' },
  road: { label: 'Road vehicles', labelPl: 'Pojazdy drogowe' },
  rail: { label: 'Rail vehicles', labelPl: 'Pojazdy szynowe' },
  air: { label: 'Aircraft', labelPl: 'Samoloty' },
  structures: { label: 'Structures', labelPl: 'Budowle' },
  weapons: { label: 'Weapons', labelPl: 'Broń' },
  space: { label: 'Spacecraft', labelPl: 'Statki kosmiczne' },
  marine: { label: 'Sea robots', labelPl: 'Roboty morskie' },
  rovers: { label: 'Rovers', labelPl: 'Łaziki' },
  plants: { label: 'Plants', labelPl: 'Rośliny' },
  rocks: { label: 'Rocks', labelPl: 'Skały' },
  caves: { label: 'Caves', labelPl: 'Jaskinie' },
  base: { label: 'Base modules', labelPl: 'Moduły bazy' },
  bodies: { label: 'Celestial bodies', labelPl: 'Ciała niebieskie' },
  humans: { label: 'Humans', labelPl: 'Ludzie' },
  characters: { label: 'Characters', labelPl: 'Postacie' },
  creatures: { label: 'Creatures', labelPl: 'Stwory' },
  blocks: { label: 'Blocks', labelPl: 'Bloki' },
  junkyard: { label: 'Junkyard', labelPl: 'Złomowisko' },
  city: { label: 'City buildings', labelPl: 'Budynki miasta' },
  houses: { label: 'Buildings of parts (destruction)', labelPl: 'Budynki z części (zniszczenie)' },
  streets: { label: 'Streets', labelPl: 'Ulice' },
  mech: { label: 'Machines', labelPl: 'Maszyny' },
  building: { label: 'Building materials', labelPl: 'Materiały budowlane' },
  chem: { label: 'Chemistry', labelPl: 'Chemia' },
  gear: { label: 'Hero items (light)', labelPl: 'Przedmioty bohatera (światło)' },
  interiors: { label: 'Interiors', labelPl: 'Wnętrza' },
  studio: { label: 'Film studio', labelPl: 'Studio filmowe' },
  workshop: { label: 'Workshop', labelPl: 'Warsztat' },
  weather: { label: 'Weather', labelPl: 'Pogoda' },
};

const P = [];
// extra: needs (co wczytać przed budową, js/scene/needs.js: 'space' — kity ze Space, 'human' — dane Człowieka III), shoots (strzela: efekt strzału w polu „shot” obiektu), assetKind (rodzaj zasobu, który obiekt może wskazać polem „asset”; build({ asset })),
//   lod (model ma wersję daleką: build({ detail: 0,5 }) — mniej odcinków, LOD 1 kitu; świat przełącza z odległości),
//   lodMin (najmniejsza odległość przełączania [m], domyślnie 40), instanced (obiekty to kopie jednego modelu ze wspólną
//   geometrią — świat rysuje je instancjami, js/engine/instancing.js),
//   far (kopia daleka zrobiona z modelu bliskiego: far(root) → { root, follow() } — co klatkę przejmuje ustawienie jego
//   części, więc działa też, gdy zachowanie rusza modelem: pojazdy RoadKit, js/models/road/transform.js)
const add = (id, label, family, surface, lab, build, extra) => P.push({ id, label, family, surface, lab, build, ...extra });
const det = (o) => (o && o.detail) || 1;   // szczegółowość: 1 — blisko, 0,5 — wersja daleka (LOD)
const LOD = { lod: true };
const g = (v) => ({ root: v.group, kit: v, dispose: v.dispose ? () => v.dispose() : null });   // kit: to, co zwrócił kit (dane do zachowań)

Object.keys(SHIPS).forEach((id) => add('sea/' + id, SHIPS[id].info.name, 'sea', 'sea', 'labs/vehicles-water.html?ship=' + id, (o) => g(buildShip(id, { detail: det(o) })), LOD));
VEHICLE_IDS.forEach((id) => add('road/' + id, vehicleInfo(id).name, 'road', 'land', 'labs/vehicles-land.html', () => g(buildRoad(id, {})), { lod: true, far: (root) => farCopy(root, ROAD_FAR) }));
TRAM_IDS.forEach((id) => add('tram/' + id, tramInfo(id).name, 'rail', 'land', 'labs/vehicles-land.html', () => g(buildTram(id, {}))));
DEFAULT_TRAIN.forEach((c) => add('train/' + c.body, BODIES[c.body].name, 'rail', 'land', 'labs/vehicles-land.html', () => ({ root: buildRail(c.body, { ...c, lights: false }), dispose: null })));
AIRCRAFT_IDS.forEach((id) => add('air/' + id, aircraftInfo(id).name, 'air', 'air', 'labs/vehicles-land.html', () => g(buildAircraft(id, {}))));
STRUCTURE_IDS.forEach((id) => add('structures/' + id, structureInfo(id).name, 'structures', id === 'super300' ? 'sea' : 'land', 'labs/structures.html', (o) => g(buildStructure(id, { detail: det(o) })), LOD));
WEAPON_IDS.forEach((id) => add('weapons/' + id, weaponInfo(id).name, 'weapons', 'land', 'labs/human.html', () => g(buildWeapon(id, {}))));

// rośliny (PlantKit): jedna roślina gatunku (ziarno 1, wielkość 1 — jak w laboratorium roślin na starcie) albo roślina
// zapisana w laboratorium roślin (zasób „plant”, pole „asset”: gatunek, ziarno, wielkość, szczegółowość, pora roku);
// z wiatrem w shaderze (tick przesuwa czas wiatru); podstawa w punkcie obiektu
function buildPlant(id0, a, d = 1) {
  const id = a && SPECIES[a.species] ? a.species : id0;
  const wind = windUniforms(), pl = growPlant(id, { seed: a ? +a.seed || 1 : 1, size: a ? +a.size || 1 : 1, detail: (a ? +a.detail || 1 : 1) * d }), mats = plantMaterials(id, wind);
  wind.uSeason.value = a ? +a.season || 0 : 0;
  const root = new THREE.Group();
  for (const [geo, m, dm] of [[pl.bark, mats.bark, mats.barkDepth], [pl.leaf, mats.leaf, mats.leafDepth]]) {
    if (!geo) continue;
    const mesh = new THREE.Mesh(geo, m); mesh.customDepthMaterial = dm; mesh.castShadow = mesh.receiveShadow = true; root.add(mesh);
  }
  return { root, kit: pl, tick: (t) => { wind.uTime.value = t; },
    dispose: () => { for (const x of [pl.bark, pl.leaf]) if (x) x.dispose(); for (const m of Object.values(mats)) { if (m.map) m.map.dispose(); m.dispose(); } } };
}
SPECIES_IDS.forEach((id) => add('plants/' + id, SPECIES[id].name, 'plants', 'land', 'labs/plants.html', (opts) => buildPlant(id, opts && opts.asset, det(opts)), { assetKind: 'plant', ...LOD }));
// roślina z DNA (GrowKit, genetyka): pole obiektu `dna` — zapis genów literami; rośnie w ▶ Graj (zachowanie dnaGrow, js/scene/genetics.js)
add('plants/dna', 'Plant from DNA (genetics)', 'plants', 'land', 'labs/biology.html', (opts) => buildDnaPlant(opts && opts.dna), { dna: true });

// skały (RockKit): głaz danego rodzaju (jak w laboratorium skał na starcie) albo skała zapisana w laboratorium skał
// (zasób „rock”: rodzaj, kształt, ziarno, wielkość, szczegółowość, mech, porosty); podstawa w punkcie obiektu
function buildRock(kind0, a, d = 1) {
  const s = { ...ROCK_DEFAULTS, kind: kind0, ...(a || {}) }; if (!ROCK_KINDS[s.kind]) s.kind = kind0;
  const geo = rockGeometry({ ...s, detail: (+s.detail || 1) * d }), mesh = new THREE.Mesh(geo, rockMaterial(s.kind));
  mesh.castShadow = mesh.receiveShadow = true;
  const root = new THREE.Group(); root.add(mesh);
  return { root, kit: { spec: s, size: geo.userData.size }, dispose: () => geo.dispose() };   // materiał wspólny dla rodzaju (RockKit)
}
Object.keys(ROCK_KINDS).forEach((id) => add('rocks/' + id, ROCK_KINDS[id].name, 'rocks', 'land', 'labs/rocks.html', (opts) => buildRock(id, opts && opts.asset, det(opts)), { assetKind: 'rock', ...LOD }));
// jaskinia (CaveKit) z ustawień domyślnych laboratorium jaskiń (CAVE_DEFAULTS): korytarze, komory, nacieki, jeziorka;
// budowa trwa (pole odległości, ok. sekundy)
// jaskinia jako obiekt: domyślna albo zapisana w laboratorium jaskiń (zasób „cave”, pole „asset”); jaskinia jako teren
// całej planszy — powierzchnia „podziemie” (env.cave, js/engine/world.js)
add('caves/cave', 'Cave', 'caves', 'land', 'labs/caves.html', (opts) => { const c = buildCave((opts && opts.asset) || {}); return { root: c.group, kit: c, dispose: () => c.dispose() }; }, { assetKind: 'cave' });

// statki kosmiczne, dron i stacja (ShipKit); nazwy jak w ShipKit (SHIP_DEFS), żeby lista była bez ładowania kitu
const SPACE = [['codewing', 'SP-01 Codewing'], ['scribe', 'DR-01 Scribe (drone)'], ['swarmer', 'SW-01 Swarmer'], ['haven', 'ST-04 Haven (station)']];
function buildSpace(id, d = 1) {
  const SK = window.ShipKit; if (!SK) throw new Error('ShipKit is not loaded (js/scene/space.js loadSpace())');
  const m = SK.buildShipModel(id, { detail: d }), holder = SK.makeGameHolder(m, m.size.x);   // +X dziób → +Z, skala 1
  return { root: holder, kit: m, dispose: () => SK.disposeShipModel(m), tick: (t, dt) => m.update(t, dt, { power: 0 }) };
}
// shoots: statek strzela (akcja „fire”) — wygląd strzału to efekt z laboratorium efektów, pole „shot” obiektu
const SHOOTS = new Set(['codewing', 'scribe', 'swarmer']);
SPACE.forEach(([id, name]) => add('space/' + id, name, 'space', 'space', 'labs/vehicles-space.html', (o) => buildSpace(id, det(o)), { needs: 'space', ...LOD, ...(SHOOTS.has(id) ? { shoots: true } : {}) }));
// roboty morskie (MarineKit ze Space, ładowany jak ShipKit): ślizgacz, barka, nurek, amfibia; na postoju unoszą się
// na płaskiej wodzie (sprężyny modelu), w grze — zachowanie „mała jednostka na wodzie” (pozę daje zachowanie)
const MARINE = [['skimmer', 'Skimmer'], ['barge', 'Barge'], ['diver', 'Diver'], ['amphibian', 'Amphibian']];
function buildMarine(id, d = 1) {
  const MK = window.MarineKit; if (!MK) throw new Error('MarineKit is not loaded (js/scene/space.js loadSpace())');
  const v = MK.buildVessel(id, { detail: d });
  return { root: v.group, kit: v, dispose: () => MK.disposeVessel(v), tick: (t, dt) => v.update(t, dt, {}) };
}
MARINE.forEach(([id, name]) => add('marine/' + id, name, 'marine', 'sea', 'labs/vehicles-water.html?ship=' + id, (o) => buildMarine(id, det(o)), { needs: 'space', ...LOD }));
// łaziki (VehicleKit ze Space): zwiadowca, transporter, gąsienicowy, budowniczy; w grze — jazda po lądzie (siłami)
const ROVERS = [['scout', 'Scout'], ['hauler', 'Hauler'], ['crawler', 'Crawler'], ['constructor', 'Constructor']];
function buildRover(id, d = 1) {
  const VK = window.VehicleKit; if (!VK) throw new Error('VehicleKit is not loaded (js/scene/space.js loadSpace())');
  const v = VK.buildVehicle(id, { detail: d });
  return { root: v.group, kit: v, dispose: () => VK.disposeVehicle(v) };
}
ROVERS.forEach(([id, name]) => add('rovers/' + id, name, 'rovers', 'land', 'labs/vehicles-land.html', (o) => buildRover(id, det(o)), { needs: 'space', ...LOD }));
// moduły bazy planetarnej (BaseKit ze Space, ładowany jak ShipKit): gotowe (budowa 1), bez hologramu; tick — światła,
// wiertło i obracające się części; nazwy jak w BaseKit.MODULES
const BASE = [['pad', 'Landing pad'], ['hab', 'Habitat'], ['solar', 'Solar array'], ['drill', 'Mine'], ['refinery', 'Refinery'], ['depot', 'Depot']];
function buildBase(id, d = 1) {
  const BK = window.BaseKit; if (!BK) throw new Error('BaseKit is not loaded (js/scene/space.js loadSpace())');
  const m = BK.buildModule(id, { detail: d }); m.setProgress(1);
  return { root: m.group, kit: m, dispose: () => BK.disposeModule(m), tick: (t, dt) => m.update(t, dt) };
}
BASE.forEach(([id, name]) => add('base/' + id, name, 'base', 'land', 'labs/buildings.html', (o) => buildBase(id, det(o)), { needs: 'space', ...LOD }));
// ciała niebieskie (BodyKit ze Space, ładowany jak ShipKit): każde ciało z grup laboratorium ciał niebieskich (bez nieba).
// Model, nie prawdziwa skala: promień 50 m (wielkość — skalą obiektu); tick(t, dt, { sunDir, center }) — oświetlenie od
// słońca sceny, obrót, błyski pulsara w stronę kamery. Lista jak BodyKit.GROUPS (bez ładowania kitu).
const BODY_LIST = [['lava', 'cinder', 'Cinder'], ['lava', 'magma', 'Magma'], ['earthlike', 'terra', 'Terra-1'], ['earthlike', 'pelagia', 'Pelagia'],
  ['icy', 'rime', 'Rime'], ['icy', 'glacies', 'Glacies'], ['desert', 'mars', 'Mars'], ['clouded', 'venus', 'Venus'], ['moons', 'luna', 'Luna'],
  ['airless', 'mercury', 'Mercury'], ['giants', 'jupiter', 'Jupiter'], ['giants', 'saturn', 'Saturn'], ['giants', 'uranus', 'Uranus'],
  ['giants', 'neptune', 'Neptune'], ['rings', 'halo', 'Halo (rings)'], ['rings', 'filament', 'Filament (rings)'], ['rings', 'gossamer', 'Gossamer (rings)'],
  ['rings', 'shards', 'Shard belt'], ['pulsars', 'metronome', 'Metronome (pulsar)'], ['suns', 'sol', 'Sol (sun)'], ['comets', 'comet', 'Comet'],
  ['rocks', 'ferrum', 'Ferrum (asteroid)'], ['blackholes', 'abyss', 'Abyss (black hole)']];
function buildBody(groupId, bodyId, d = 1) {
  const BK = window.BodyKit; if (!BK) throw new Error('BodyKit is not loaded (js/scene/space.js loadSpace())');
  const b = BK.buildBody(groupId, bodyId, { detail: d }); b.setRadius(SPACE_UNITS.bodyRadius);
  return { root: b.group, kit: b, dispose: () => BK.disposeBody(b), tick: (t, dt, at = {}) => b.update(t, dt, at.sunPos ? { sunPosition: at.sunPos, center: at.center } : { sunDir: at.sunDir, center: at.center }) };
}
BODY_LIST.forEach(([g, id, name]) => add('bodies/' + id, name, 'bodies', 'space', 'labs/bodies.html', (o) => buildBody(g, id, det(o)), { needs: 'space', ...LOD }));
// układ planetarny (SystemKit ze Space): cały układ z laboratorium układów — środki, planety, księżyce, pasy i pierścienie
// na orbitach, które krążą same (zegar układu); zasób „system” (pole asset; bez zasobu — układ gotowy z laboratorium).
// Jednostki SystemKit (gwiazda ~4, Ziemia ~1) × SYSTEM_SCALE m: gwiazda jak słońce sceny (ok. 50 m); wielkość — skalą
// obiektu. Światło sceny w kosmosie pada od jego gwiazdy (js/engine/world.js, kit.lightPosition).
export const SYSTEM_SCALE = SPACE_UNITS.systemScale;
function buildSystem(asset, d = 1) {
  const SK = window.SystemKit; if (!SK) throw new Error('SystemKit is not loaded (js/scene/space.js loadSpace())');
  const sys = asset && Array.isArray(asset.centers) ? JSON.parse(JSON.stringify(asset)) : SK.PRESETS[1].make();
  const h = SK.build(sys, { detail: 0.4 * d }), root = new THREE.Group(); root.name = sys.name || 'star system';
  h.root.scale.setScalar(SYSTEM_SCALE); root.add(h.root);
  const cam = { position: new THREE.Vector3() };
  return { root, kit: h, dispose: () => h.dispose(), tick: (t, dt, at = {}) => { if (at.center) cam.position.copy(at.center); h.update(t, dt, { camera: at.center ? cam : null, time: t }); } };
}
add('systems/system', 'Star system', 'bodies', 'space', 'labs/systems.html', (o) => buildSystem(o && o.asset, det(o)), { needs: 'space', assetKind: 'system' });
// przedmioty bohatera dające światło (GearKit): latarka, lampa naftowa, światło chemiczne, zapalniczka, ekran telefonu —
// postawione w scenie (bez ręki: model w miejscu obiektu, latarka świeci wzdłuż −Z), ze swoim światłem i migotaniem
// (tick); w jaskini — jedyne światło obok lawy
function buildGear(id) {
  const it = makeItem(id); it.group.position.set(0, 0, 0); it.group.rotation.set(0, 0, 0);
  return { root: it.group, kit: it, dispose: () => it.dispose(), tick: (t, dt) => it.update(dt) };
}
Object.keys(GEAR).forEach((id) => add('gear/' + id, GEAR[id].name, 'gear', 'land', 'labs/gear.html', () => buildGear(id)));
// ludzie i stwory (LifeKit ze Space, ładowany jak ShipKit): parametry domyślne kreatury (jak na starcie laboratorium);
// na postoju — chód „idle” (oddech, rozglądanie); chodzenie jako zachowanie — później
function buildLife(id, d = 1) {
  const LK = window.LifeKit; if (!LK) throw new Error('LifeKit is not loaded (js/scene/space.js loadSpace())');
  const c = LK.build(id, {}, { detail: d });
  return { root: c.group, kit: c, dispose: () => c.dispose(), tick: (t, dt) => c.animate(t, dt, { gait: 'idle', speed: 0, lively: true, layers: {} }) };
}
[['humanBust', 'Human I'], ['humanHead', 'Human II']].forEach(([id, name]) => add('humans/' + id, name, 'humans', 'land', 'labs/human.html', (o) => buildLife(id, det(o)), { needs: 'space', ...LOD }));
// Człowiek III: dane z plików (needs: 'human'); z 12 m zamiast włosów z pasm i trzech brył — jedna lekka siatka na tych samych kościach
add('humans/humanReal', 'Human III', 'humans', 'land', 'labs/human.html', (o) => buildLife('humanReal', det(o)), { needs: 'human', lod: true, lodMin: 12 });
[['strider', 'Plains strider']].forEach(([id, name]) => add('creatures/' + id, name, 'creatures', 'land', 'labs/life.html', (o) => buildLife(id, det(o)), { needs: 'space', ...LOD }));

// bryły z bloków (BlockKit, z Hive Hunger): kształt z warstwami domyślnymi laboratorium bloków; w kosmosie.
// assetKind: obiekt może wskazać zasób „blocks” (bryła zapisana w laboratorium bloków, pole „asset”) — wtedy
// build({ asset }) dostaje jego dane i buduje tę bryłę (z jej kształtem, warstwami i materiałami)
['sphere', 'cube', 'pair', 'belt', 'balls'].forEach((id) => add('blocks/' + id, BLOCK_SHAPES[id], 'blocks', 'space', 'labs/blocks.html', (opts) => {
  const b = buildBlocks(opts && opts.asset ? opts.asset : { shape: id, radius: id === 'belt' ? 6 : 8 });
  return { root: b.group, kit: b, dispose: () => b.dispose(), tick: (t) => b.update(t) };
}, { assetKind: 'blocks' }));

// złomowisko (JunkKit, z gry Złomowisko): przedmioty, maszyny, otoczenie i przeładowarka z chwytakiem, w prawdziwej
// skali; spód modelu w punkcie obiektu (przedmioty mają środek masy w zerze); tekstury proceduralne tylko w przeglądarce
const JUNK_MODS = await Promise.all(JUNK.map((m) => m.load()));
let junkTex = null;
const JUNK_LAB = { items: 'labs/items.html?item=', machines: 'labs/structures.html?structure=junk:', world: 'labs/structures.html?structure=junk:', vehicle: 'labs/vehicles-land.html' };
// Przedmioty (sterty po kilkaset sztuk): model budowany raz na poziom szczegółów, obiekty dostają kopie ze wspólną
// geometrią i materiałami, a świat rysuje je instancjami (instanced: js/engine/instancing.js); wersja daleka już od 14 m
// (lodMin — jak w grze Złomowisko), geometrii wspólnej obiekt nie zwalnia
const JUNK_TPL = new Map();
function junkModel(i, lod) {
  if (JUNK[i].group !== 'items') return JUNK_MODS[i].build(lod);
  const k = i + '|' + lod; let t = JUNK_TPL.get(k);
  if (!t) JUNK_TPL.set(k, t = JUNK_MODS[i].build(lod));
  return t.clone();
}
const JUNK_ITEM = { ...LOD, instanced: true, lodMin: 14 };
JUNK.forEach((m, i) => add('junkyard/' + m.id, m.name, 'junkyard', 'land', JUNK_LAB[m.group] + (m.group === 'vehicle' ? '' : m.id), (o) => {
  const model = junkModel(i, det(o) < 0.75 ? 1 : 0), root = new THREE.Group();   // wersja daleka — LOD 1 modelu
  if (typeof document !== 'undefined') (junkTex || (junkTex = import('../models/junkyard/textures.js').catch((e) => { junkTex = null; throw e; }))).then((t) => t.applyTextures());
  model.updateMatrixWorld(true); model.position.y -= new THREE.Box3().setFromObject(model).min.y; root.add(model);
  root.traverse((o) => { if (o.isMesh) { o.castShadow = o.userData.castShadow !== false; o.receiveShadow = true; } });   // model może wyłączyć cień części (userData.castShadow: false)
  return { root, kit: { info: JUNK_MODS[i].info, mod: JUNK_MODS[i], model, id: m.id, group: m.group }, dispose: m.group === 'items' ? null : () => model.traverse((o) => { if (o.isMesh) o.geometry.dispose(); }) };
}, m.group === 'items' ? JUNK_ITEM : LOD));

// budynki miasta (CityKit, laboratorium miasta): rodzaj z gotowym opisem albo budynek zapisany w laboratorium (zasób
// „building”, pole „asset”); z bliska siatka, z daleka (detail 0,5) płaskie ściany z wypaloną fasadą i paralaksą;
// obrys wyśrodkowany w punkcie obiektu, front na −z, podstawa w y = 0
CITY_IDS.forEach((id) => add('city/' + id, CITY_TYPES[id].label, 'city', 'land', 'labs/city.html?type=' + id, (o) => {
  const b = buildCity((o && o.asset) || { type: id }, { detail: det(o) });   // zasób z budynkiem z mapy (landmark) też
  return { root: b.group, kit: b, dispose: () => b.dispose() };
}, { assetKind: 'building', ...LOD }));

// budynki z części (zniszczenie) i ulice — z Tornado.io, w osobnych plikach
addHousePrefabs(add);
addStreetPrefabs(add);
// układ silnika z laboratorium mechaniki (maszyna, instalacja, regulator; zachowanie „mechanics”)
add('mech/machine', 'Engine layout (mechanics lab)', 'mech', 'land', 'labs/mechanics.html', () => buildEngineLayout());
// Strandbeest z Tornado.io: maszyna krocząca napędzana wiatrem (bryły sztywne i sworznie; zachowanie „strandbeest”, js/scene/strandbeest.js)
add('mech/strandbeest', 'Strandbeest (walking machine)', 'mech', 'land', 'labs/mechanics.html', () => buildStrandbeestPrefab());
// Pascaline z Tornado.io: maszyna licząca Pascala na blacie (styk brył; zachowanie „pascaline”, js/scene/pascaline.js)
add('mech/pascaline', 'Pascaline (adding machine)', 'mech', 'land', 'labs/mechanics.html', () => buildPascalinePrefab());
// cięcie kamienia z Tornado.io: kąt warsztatu z piłą do kamienia na mokro, imadłem i agatem (zachowanie „stoneCut”, js/scene/stone-cut.js)
add('workshop/stone-cut', 'Wet stone saw corner (stone cutting)', 'workshop', 'land', 'labs/minerals.html', () => buildStoneCutPrefab());
// maszyna z Warsztatu laboratorium mechaniki: stół z częściami i połączeniami — zasób „machine” (pole „asset”); bez zasobu —
// pusty stół; w ▶ Graj działa (zachowanie „workshop”, js/scene/workshop.js)
add('mech/workshop', 'Workshop machine (mechanics lab)', 'mech', 'land', 'labs/mechanics.html', (o) => {
  const m = buildWorkshopScene(o && o.asset);
  const root = new THREE.Group(); root.add(m.group);
  return { root, kit: m, dispose: null };
}, { assetKind: 'machine' });
// mur z laboratorium materiałów budowlanych (BuildKit): cegły na zaprawie, deski, posadzki — zasób „masonry” (pole „asset”);
// bez zasobu — ściana przykładowa; stoi na gruncie (wierzch płyty laboratorium = punkt obiektu), jako model (bez schnięcia)
add('building/masonry', 'Masonry (building materials lab)', 'building', 'land', 'labs/building-materials.html', (o) => {
  const m = buildMasonry(o && o.asset && o.asset.els);
  return { root: m.group, kit: m, dispose: null };
}, { assetKind: 'masonry' });
// plac budowy (zachowanie „budowanie”, js/scene/building.js): płyta fundamentowa 8 × 8 m, na niej mur z zasobu „masonry”
// (bez zasobu — pusta płyta); w ▶ Graj gracz buduje dalej tymi samymi narzędziami co w laboratorium
add('building/site', 'Building site (foundation slab, building materials lab)', 'building', 'land', 'labs/building-materials.html', (o) => {
  const m = buildSite(o && o.asset);
  return { root: m.root, kit: m.kit, dispose: null };
}, { assetKind: 'masonry' });
// stanowisko z laboratorium chemicznego (ChemKit): stół z półkami odczynników, palnik i zapisane szkło z zawartością,
// statywy, termometry, korki, chłodnice, mieszadła — zasób „chemistry” (pole „asset”); bez zasobu — sam stół; model (stoi)
add('chem/setup', 'Chemistry bench (chemistry lab)', 'chem', 'land', 'labs/chemistry.html', (o) => {
  const m = buildChemSetup(o && o.asset);
  return { root: m.group, kit: m, dispose: null };
}, { assetKind: 'chemistry' });

// pokój z kafelkami (wnętrze): glazura MatKit, panele świetlne, płytka woda z odbiciem (Reflector); tick — zmarszczki wody
// i mapa odbić przy pierwszym rysowaniu; gniazda materiałów: kafle i sufit
add('interiors/tiled-room', 'Tiled room', 'interiors', 'land', 'labs/interiors.html', () => {
  const r = buildTiledRoom();
  return { root: r.group, kit: r, dispose: () => r.dispose(), tick: (t) => r.tick(t) };
});
// podziemne laboratorium akceleratora (wnętrze): sala z monitorami CRT, tunel z linią wiązki, korytarz w skale; tick —
// monitory (obraz, rozmagnesowanie), koło tarcz, diody; kit: consoles (monitory do rysowania treści), beamline, target, spawn
add('interiors/accelerator-lab', 'Accelerator laboratory', 'interiors', 'land', 'labs/interiors.html', () => {
  const r = buildAcceleratorLab();
  for (const c of r.consoles) c.monitor.userData.setOn(true);
  return { root: r.group, kit: r, dispose: () => r.dispose(), tick: (t, dt) => r.tick(t, dt) };
});
// studio filmowe: całe wnętrze (rodzina Wnętrza) i jego modele osobno (rodzina Studio filmowe; js/models/studio/)
add('interiors/film-studio', 'Film studio', 'interiors', 'land', 'labs/interiors.html', () => { const r = buildFilmStudio(); return { root: r.group, kit: r, dispose: () => r.dispose(), tick: (t, dt) => r.tick(t, dt) }; });
// postacie prowadzących (js/models/characters/): stoją i ruszają się spokojnie; kit.animate / kit.pose — gesty i mowa
CHARACTERS.forEach((c) => add('characters/' + c.id, c.name, 'characters', 'land', 'labs/creator.html', () => { const r = c.build(); return { root: r.group, kit: r, dispose: () => r.dispose(), tick: (t) => r.tick(t) }; }));
STUDIO_MODELS.forEach((m) => add('studio/' + m.id, m.name, 'studio', 'land', 'labs/interiors.html', () => { const r = m.build(); return { root: r.group, kit: r, dispose: null, ...(r.tick ? { tick: (t, dt) => r.tick(t, dt) } : {}) }; }));
// linia wiązki akceleratora (AccelKit) — sama, na posadzce; monitor kineskopowy (VideoKit) na blacie
add('mech/accelerator-line', 'Accelerator beam line', 'mech', 'land', 'labs/atoms.html', () => { const b = buildAccelerator(); return { root: b.group, kit: b, dispose: null, tick: (t, dt) => b.update(t, dt) }; });
// części pojazdów z laboratorium mechaniki (Przedmioty → Części pojazdów): ten sam przepis co w pojazdach RoadKit;
// ustawienia z zasobu „mechpart” (pole „asset”; zasób innej części albo brak — domyślne)
[['truck-wheel', 'truckWheel'], ['tele-ram', 'teleRam']].forEach(([pid, part]) => add('mech/' + pid, VEHICLE_PARTS[part].name, 'mech', 'land', 'labs/mechanics.html', (o) => {
  const a = o && o.asset, b = VEHICLE_PARTS[part].build(partParams(part, a && a.part === part ? a.params : null));
  const root = new THREE.Group(); root.add(b.group); b.group.updateMatrixWorld(true);
  const bb = new THREE.Box3().setFromObject(b.group); b.group.position.y = -bb.min.y;   // stoi na gruncie
  return { root, kit: b, dispose: null };
}, { assetKind: 'mechpart' }));
add('mech/crt-monitor', 'CRT monitor', 'mech', 'land', 'labs/mechanics.html', () => {
  const m = crtMonitor({ phosphor: 'green' }); m.userData.setOn(true);
  return { root: m, kit: m.userData, dispose: () => m.userData.dispose(), tick: (t, dt) => m.userData.tick(t, dt) };
});
// gracz w pierwszej osobie: znacznik startu (zachowanie „chodzenie” — kamera w oczach, W A S D i mysz)
add('humans/player', 'Player (first person)', 'humans', 'land', 'labs/human.html', () => g(buildPlayer()));
// trąba gracza (z gry Tornado.io; zachowanie „tornado”, js/scene/tornado.js): w edytorze znacznik miejsca startu, w grze trąba
add('weather/tornado', 'Tornado (player)', 'weather', 'land', 'labs/look.html', () => buildTornadoMarker());

export const PREFABS = P;
export const prefab = (id) => P.find((p) => p.id === id) || null;
