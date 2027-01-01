// Zachowania w scenie: podpięcie zachowań z js/behaviors/ do obiektów sceny (prefabrykatów). Silnik, wspólny dla edytora
// i gier. Obiekt sceny wybiera zachowanie polem `behavior` (id stąd); bez niego stoi w miejscu.
// Adapter: create(obj, built, world) → { step(dt, input, t), state, hud(), reset(), actions?(), act?(), sound?(), save?(), load?(stan) };
// save() → zwykły JSON stanu (zapis gry, js/scene/save.js), load(stan) — odtworzenie; bez nich gra zapisuje `state`;
// sound() → { loops: [{ key, sound, params, level }], shots: [{ sound, params }] } — dźwięk zachowania (js/scene/sounds.js); built — model w scenie ({ root, kit }:
// root — grupa obiektu, kit — to, co zwrócił kit), world — { surface, waves } ze sceny bazowej, t — czas fal. Adapter ustawia root (położenie, obrót)
// i ruchome części modelu; dane sceny (pos, rot) zostają nietknięte — po „Stop” obiekt wraca na swoje miejsce.
// Sterowanie (input): { throttle, rudder, elevator, aileron, flaps, gear, brake } z klawiatury gracza; obiekty, którymi
// gracz nie steruje, dostają {} (silnik bez mocy, stery na środku).
import * as THREE from '../../vendor/three/three.module.js';
import { createShip, shipDef } from '../behaviors/water/ship.js';
import { createFlight } from '../behaviors/air/flight.js';
import { createThrust } from '../behaviors/space/thrust.js';
import { createDrive, driveDef } from '../behaviors/land/drive.js';
import { createCraft, craftDef } from '../behaviors/water/craft.js';
import { createOrbit, orbitMu, circularVelocity } from '../behaviors/space/orbit.js';
import { createLander, landerDef } from '../behaviors/land/lander.js';
import { createGrapple } from '../behaviors/land/grapple.js';
import { createWalk } from '../behaviors/land/walk.js';
import { halfExtents, shapeOf, propsOf } from '../models/junkyard/properties.js';
import { itemKit } from '../behaviors/land/junk-items.js';
import { createMachine, connect, MACHINE_IDS } from '../behaviors/land/machines/machines.js';
import { addModelStatics } from '../behaviors/land/machines/statics.js';
import { destructBehavior } from './destruct.js';
import { mechanicsBehavior } from './mechanics.js';
import { workshopBehavior } from './workshop.js';
import { strandbeestBehavior } from './strandbeest.js';
import { pascalineBehavior } from './pascaline.js';
import { stoneCutBehavior } from './stone-cut.js';
import { dnaGrowBehavior } from './genetics.js';
import { tornadoBehavior } from './tornado.js';
import { tipperBehavior, dumpsiteBehavior } from './dumpsite.js';
import { createItemDeform } from '../behaviors/land/deform/item-deform.js';
import { buildingBehavior } from './building.js';
import { G, AIR } from '../core/units.js';   // stałe fizyczne i skala silnika
import { plain, put } from '../core/plain.js';

// złomowisko: przedmioty, maszyny i przeładowarka dzielą jeden świat przedmiotów gry (world.items — land/items.js;
// liczy go gra raz na klatkę po zachowaniach); moduły przedmiotów (do zgniatania i odlewania sztabek) ładowane raz
const JUNK_KIT = await itemKit();
export { JUNK_KIT };
const isJunk = (prefabId, group) => prefabId.startsWith('junkyard/') && (!group || JUNK_GROUP[prefabId.slice(9)] === group);
const JUNK_GROUP = { 'grapple-truck': 'vehicle', platform: 'world', fence: 'world', buyback: 'world' };
for (const id of MACHINE_IDS) JUNK_GROUP[id] = 'machines';
for (const id of Object.keys(JUNK_KIT.mods)) JUNK_GROUP[id] = 'items';
// model JunkKit w obiekcie sceny: obiekt (grupa) w zerze, model w świecie (zachowanie ustawia go samo)
function junkModel(built) {
  const k = built.kit || {}, root = built.root;
  root.position.set(0, 0, 0); root.quaternion.identity(); root.scale.set(1, 1, 1); root.updateMatrixWorld(true);
  return k.model;
}

const D2R = Math.PI / 180;
// część robocza modelu (info.work: drzwi kierowcy, właz, owiewka, rampa…): akcja „work” — przełącznik; model rusza
// nią w update(opts.work) i zgłasza jej dźwięk (onSound)
function workPart(k) {
  const label = ((k && (k.def || k.info)) || {}).work; let on = false;
  return {
    get on() { return on; },
    actions: () => (label ? [{ id: 'work', label, kind: 'toggle', on }] : []),
    act(id, v) { if (id === 'work' && label) on = v == null ? !on : !!v; },
  };
}
// zapis gry (js/scene/save.js): stan symulacji `s` i liczby zachowania spoza niego (dźwignia, czas animacji, część robocza)
const saveOf = (s, extra = {}, work = null) => ({ s: plain(s), ...extra, ...(work && work.on ? { work: true } : {}) });
function loadInto(s, d, work = null) { if (d && d.s) put(s, d.s); if (work && d && d.work != null) work.act('work', !!d.work); }
const quatOf = (q, o = new THREE.Quaternion()) => o.set(q[1], q[2], q[3], q[0]);   // [w, x, y, z] → THREE

// liczby ruchu okrętów (gdy model ich nie podaje): masa [kg], moc na śrubach [W], prędkość maksymalna [m/s]
const SHIP_NUMBERS = {
  'sea/blyskawica': { mass: 2.14e6, power: 40.3e6, vmax: 20.3 },   // 2144 t, 54 000 shp, 39,5 w
  'sea/orzel': { mass: 1.1e6, power: 3.5e6, vmax: 10.2 },          // 1100 t na powierzchni, 2 × 2370 KM, 19,8 w
};

// liczby statków kosmicznych — ZAŁOŻONE (statki są wymyślone, nie mają danych): masa [kg], ciąg główny i wsteczny [N],
// moment silniczków manewrowych [N·m], moment bezwładności [kg·m²]; Codewing ok. 2 g, dron zwinniejszy, rojowiec lżejszy
export const SPACE_NUMBERS = {
  'space/codewing': { mass: 2.0e4, thrust: 4.0e5, reverse: 1.0e5, torque: 1.2e5, inertia: 4.0e5 },
  'space/scribe': { mass: 2.0e3, thrust: 3.0e4, reverse: 1.5e4, torque: 1.0e4, inertia: 1.5e4 },
  'space/swarmer': { mass: 6.0e3, thrust: 1.5e5, reverse: 4.0e4, torque: 4.0e4, inertia: 8.0e4 },
};

const WF = [0, 0, 0], ZERO3 = [0, 0, 0];   // wiatr w punkcie (lot), bez alokacji
// sygnały zachowań dla reguł gry (js/scene/rules.js, docs/scene/rules.md): każde zachowanie deklaruje listę `signals`,
// a jego przebieg w grze zwraca signals() → { nazwa: tak / nie }; gra (js/engine/play.js) wysyła zdarzenie „signal”,
// gdy któryś się zmienia. moving — powyżej MOVING m/s.
const MOVING = 0.5;
export const BEHAVIORS = {
  ship: {
    label: 'Ship on water', labelPl: 'Okręt na wodzie', env: 'water', throttle: [-0.4, 1], signals: ['moving', 'aground'],
    fits: (prefabId) => prefabId.startsWith('sea/'),
    keys: 'W / S: throttle · A / D: rudder',
    keysPl: 'W / S: maszyny · A / D: ster',
    create(obj, built, world) {
      const k = built.kit || {}, def = shipDef(k, SHIP_NUMBERS[obj.prefab] || {});
      const sim = createShip(def, { x: obj.pos[0], z: obj.pos[2], th: obj.rot[1] * D2R });
      const s = sim.state, root = built.root;
      return {
        state: s,
        step(dt, c, t) {
          sim.step(dt, { throttle: c.throttle || 0, rudder: c.rudder || 0 }, world.waterAt ? (x, z) => world.waterAt(x, z) ?? 0 : world.waves, t, (x, z) => (world.isWater ? world.isWater(x, z) : world.surface === 'sea'), world.windAt || null);   // teren z laboratorium lądu: mielizny i brzeg; wiatr trąby wodnej
          root.position.set(s.x, s.heave + obj.pos[1], s.z);
          root.rotation.set(-s.pitch, s.th, s.roll, 'YXZ');
        },
        hud: () => ({ speed: (s.vf < 0 ? -1 : 1) * Math.hypot(s.vf, s.vs) * 1.94384, unit: 'kn', throttle: s.throttle, aground: s.aground }),   // prędkość po wodzie, także w dryfie (ujemna — wstecz)
        signals: () => ({ moving: Math.hypot(s.vf, s.vs) > MOVING, aground: !!s.aground }),
        reset() {},
      };
    },
  },
  flight: {
    label: 'Flight in the atmosphere', labelPl: 'Lot w atmosferze', env: 'land', throttle: [0, 1], signals: ['moving', 'airborne', 'stall', 'crashed'],
    fits: (prefabId) => prefabId.startsWith('air/'),
    keys: 'W / S: throttle · ↑ ↓: elevator (take-off: hold ↓ on the roll) · ← →: ailerons · Q / E: rudder · B: brakes · G: gear · F: flaps',
    keysPl: 'W / S: gaz · ↑ ↓: ster wysokości (start: na rozbiegu trzymaj ↓) · ← →: lotki · Q / E: ster kierunku · B: hamulce · G: podwozie · F: klapy',
    create(obj, built, world) {
      const k = built.kit || {}, info = k.def || k.info || {};
      const F = info.flight, mass = info.mass || 2700;
      if (!F) return null;
      // na ziemi stoi ten, kto stoi nisko nad gruntem pod sobą (nie nad zerem sceny: lotnisko bywa na płaskowyżu)
      const g0 = (world.groundAt ? world.groundAt(obj.pos[0], obj.pos[2]) : 0) || 0;
      const rest = info.rest || { y: 2, pitch: 0 }, onGround = obj.pos[1] - g0 < 3;
      const sim = createFlight(F, mass, { p: [obj.pos[0], onGround ? g0 + rest.y : obj.pos[1], obj.pos[2]], yaw: obj.rot[1] * D2R, pitch: onGround ? -rest.pitch : 0 });
      const s = sim.state, root = built.root;
      if (!onGround) { const fwd = sim.qRot(s.q, [0, 0, 1]), v0 = (info.maxSpeed || 120) * 0.6; s.v = fwd.map((x) => x * v0); }   // w powietrzu: start w locie
      let thr = onGround ? 0 : 0.7, tAcc = 0, gear = true, flaps = false; const work = workPart(k);
      return {
        state: s,
        step(dt, c) {
          if (c.throttle != null) thr = Math.max(0, Math.min(1, c.throttle));
          if (c.gear != null) gear = c.gear !== false; if (c.flaps != null) flaps = !!c.flaps;   // przełączniki zostają, gdy sterowanie o nich nie mówi
          const ctrl = { throttle: thr, elevator: c.elevator || 0, aileron: -(c.aileron || 0), rudder: -(c.rudder || 0),   // fizyka: dodatnie w lewo; klawisze: → i E w prawo
            flaps: flaps ? 1 : 0, gear: gear ? 1 : 0, brake: c.brake || 0 };
          const n = Math.max(1, Math.ceil(dt / (1 / 240))), h = dt / n;   // stały mały krok fizyki
          const gh = world.groundAt || (() => 0);   // teren z laboratorium lądu albo poziom 0
          const env = { g: world.gravity ?? G, rho: world.airDensity ?? AIR };   // planeta
          for (let i = 0; i < n; i++) sim.step(h, ctrl, gh, world.windAt ? world.windAt(s.p[0], s.p[1], s.p[2], WF) : ZERO3, env);   // wiatr: tornado, trąba
          root.position.fromArray(s.p); quatOf(s.q, root.quaternion);
          tAcc += dt; if (k.update) k.update(tAcc, dt, { ...ctrl, gear: ctrl.gear === 1, speed: s.V, work: work.on ? 1 : 0 });   // śmigło, stery, podwozie, owiewka
        },
        // po „Stop”: części modelu jak na postoju (podwozie wypuszczone, klapy schowane, śmigło stoi)
        actions: work.actions, act: work.act,
        reset() { if (k.update) for (let i = 0; i < 200; i++) k.update(0, 0.05, { throttle: 0, gear: true, flaps: 0 }); },
        hud: () => ({ speed: s.ias * 3.6, unit: 'km/h', alt: s.p[1], throttle: thr, stall: s.stall, crashed: s.crashed, onGround: s.onGround }),
        signals: () => ({ moving: s.V > MOVING, airborne: !s.onGround && !s.crashed, stall: !!s.stall, crashed: !!s.crashed }),
        save: () => saveOf(s, { thr, t: tAcc, gear, flaps }, work), switches: () => ({ gear, flaps }),
        load(d) { loadInto(s, d, work); if (d.thr != null) thr = +d.thr; if (d.t != null) tAcc = +d.t; gear = d.gear !== false; flaps = d.flaps === true; },
      };
    },
  },
  // chodzenie w pierwszej osobie (js/behaviors/land/walk.js): kamera w oczach gracza (firstPerson — gra wyłącza orbitę
  // i woła camera()), mysz obraca głowę (look — gra łapie wskaźnik po kliknięciu widoku); model gracza w grze niewidoczny
  walk: {
    label: 'Walking (first person)', labelPl: 'Chodzenie (pierwsza osoba)', env: 'land', throttle: [-1, 1], lever: false, firstPerson: true, signals: ['moving'],
    fits: (prefabId) => prefabId === 'humans/player',
    keys: 'W / S: forward / back · A / D: sideways · mouse: look around (click the view; Esc frees the mouse)',
    keysPl: 'W / S: naprzód / wstecz · A / D: w bok · mysz: rozglądanie (kliknij widok; Esc zwalnia mysz)',
    create(obj, built, world) {
      const root = built.root;
      const sim = createWalk({ x: obj.pos[0], y: obj.pos[1], z: obj.pos[2], yaw: obj.rot[1] * D2R }, {
        scene: world.scene, ignore: root, gravity: () => world.gravity || G,
        ground: (x, z) => (world.terrainAt ? world.terrainAt(x, z) ?? 0 : 0),   // pod tym, co stoi w scenie: teren albo grunt w zerze
      });
      const s = sim.state; root.visible = false;
      return {
        state: s,
        step(dt, c) { sim.step(dt, { forward: c.throttle || 0, side: c.rudder || 0, lookX: c.lookX || 0, lookY: c.lookY || 0 }); root.position.set(s.x, s.y, s.z); root.rotation.set(0, s.yaw, 0); },
        camera: (cam, target) => sim.camera(cam, target),
        hud: () => ({ speed: s.speed * 3.6, unit: 'km/h' }),
        signals: () => ({ moving: s.speed > 0.3 }),
        reset() { root.visible = true; },
      };
    },
  },
  tipper: tipperBehavior,   // przed „drive”: śmieciarka wywrotna domyślnie z wywrotem (js/scene/dumpsite.js)
  dumpsite: dumpsiteBehavior,
  drive: {
    label: 'Driving on land', labelPl: 'Jazda po lądzie', env: 'land', throttle: [-1, 1], lever: false, signals: ['moving', 'inWater'],
    fits: (prefabId) => prefabId.startsWith('road/') || prefabId.startsWith('rovers/'),
    keys: 'W / S: accelerate / brake and reverse · A / D: steer',
    keysPl: 'W / S: gaz / hamulec i wsteczny · A / D: skręt',
    create(obj, built, world) {
      const k = built.kit || {}, sim = createDrive(driveDef(k.def || {}), { x: obj.pos[0], z: obj.pos[2], yaw: obj.rot[1] * D2R });
      const s = sim.state, root = built.root;
      // grunt i woda ze sceny bazowej: teren z laboratorium lądu, płaski grunt; na morzu dno głęboko — auto tonie i staje
      const ground = { height: (x, z) => { const h = world.terrainAt ? world.terrainAt(x, z) : 0; return h == null ? 0 : h; }, water: (x, z) => (world.waterLevel ? world.waterLevel(x, z) : null), wind: world.windAt || null, grip: world.gripAt || null };
      let tAcc = 0, pedal = 0; const work = workPart(k);
      return {
        state: s,
        step(dt, c) {
          const yaw0 = s.yaw, input = { throttle: c.throttle || 0, steer: -(c.rudder || 0) };   // D — w prawo
          pedal = input.throttle;
          sim.step(dt, input, ground);
          const gy = ground.height(s.x, s.z);
          root.position.set(s.x, gy, s.z); root.rotation.set(0, s.yaw, 0, 'YXZ');
          const cy = Math.cos(s.yaw), sy = Math.sin(s.yaw);
          tAcc += dt;
          if (k.update) k.update(tAcc, dt, { speed: s.speed, steer: input.steer, turn: (s.yaw - yaw0) / Math.max(1e-4, dt), work: work.on ? 1 : 0,
            contact: (x, z) => ground.height(s.x + x * cy + z * sy, s.z - x * sy + z * cy) - gy });   // koła, zawieszenie, światła hamowania
        },
        hud: () => ({ speed: s.speed * 3.6, unit: 'km/h', throttle: pedal, aground: s.depth > 0.5 }),   // aground: w wodzie
        signals: () => ({ moving: Math.abs(s.speed) > MOVING, inWater: s.depth > 0.5 }),
        save: () => saveOf(s, { pedal, t: tAcc }, work),
        load(d) { loadInto(s, d, work); if (d.pedal != null) pedal = +d.pedal; if (d.t != null) tAcc = +d.t; },
        actions: work.actions, act: work.act,   // drzwi kierowcy, właz
        reset() { if (k.update) for (let i = 0; i < 100; i++) k.update(0, 0.05, { speed: 0, steer: 0, turn: 0 }); },
      };
    },
  },
  craft: {
    label: 'Small craft on water', labelPl: 'Mała jednostka na wodzie', env: 'water', throttle: [-1, 1], signals: ['moving', 'aground', 'submerged'],
    fits: (prefabId) => prefabId.startsWith('marine/'),
    keys: 'W / S: throttle (lever) · A / D: rudder · ↓ ↑: dive deeper / shallower (the diver)',
    keysPl: 'W / S: maszyny (dźwignia) · A / D: ster · ↓ ↑: głębiej / płycej (nurek)',
    create(obj, built, world) {
      const k = built.kit || {}, def = k.def || {};
      const sim = createCraft(craftDef(def), { x: obj.pos[0], z: obj.pos[2], yaw: obj.rot[1] * D2R, y: obj.pos[1] });
      const s = sim.state, root = built.root;
      // woda (z falami) i grunt / dno ze sceny bazowej; bez wody — sam grunt (amfibia jedzie, reszta leży)
      const env = { surface: (x, z) => { return world.waterAt ? world.waterAt(x, z) : 0; },   // null — tu nie ma wody
       
        floor: (x, z) => { const g = world.terrainAt ? world.terrainAt(x, z) : -30; return g == null ? -1e9 : g; }, wind: world.windAt || null };
      let tAcc = 0, dive = 0, lever = 0; const work = workPart(k);
      return {
        state: s,
        step(dt, c) {
          if (def.maxDepth) dive = Math.max(0, Math.min(def.maxDepth, dive + (c.elevator || 0) * 4 * dt));
          const input = { throttle: c.throttle || 0, steer: -(c.rudder || 0), dive }; lever = input.throttle;
          sim.step(dt, input, env);
          root.position.set(s.x, 0, s.z); root.rotation.set(0, s.yaw, 0);
          tAcc += dt;
          if (k.update) k.update(tAcc, dt, { pose: { y: s.y, pitch: s.pitch, roll: s.roll, lift: s.lift, depth: s.depth, onLand: s.onLand, vd: -s.vy },
            speed: s.speed, steer: input.steer, dive, work: work.on ? 1 : 0 });
        },
        hud: () => ({ speed: s.speed * 1.94384, unit: 'kn', throttle: lever, alt: def.maxDepth ? -s.depth : undefined, aground: s.onLand > 0.5 }),   // nurek: wysokość = −głębokość
        signals: () => ({ moving: Math.abs(s.speed) > MOVING, aground: s.onLand > 0.5, submerged: !!def.maxDepth && s.depth > 0.5 }),   // submerged: nurek pod wodą
        save: () => saveOf(s, { dive, lever, t: tAcc }, work),
        load(d) { loadInto(s, d, work); if (d.dive != null) dive = +d.dive; if (d.lever != null) lever = +d.lever; if (d.t != null) tAcc = +d.t; },
        actions: work.actions, act: work.act,   // rampa, próbnik
        reset() { if (k.update) for (let i = 0; i < 100; i++) k.update(0, 0.05, {}); },
      };
    },
  },
  thrust: {
    label: 'Thrust in vacuum', labelPl: 'Ciąg w próżni', env: 'space', throttle: [-1, 1], signals: ['moving', 'thrusting'],
    fits: (prefabId) => Object.hasOwn(SPACE_NUMBERS, prefabId),
    keys: 'W / S: main engine / reverse (lever) · ↑ ↓: pitch · ← →: yaw · Q / E: roll · nothing pressed: thrusters stop the rotation',
    keysPl: 'W / S: silnik główny / wsteczny (dźwignia) · ↑ ↓: pochylenie · ← →: kurs · Q / E: przechył · bez klawiszy: silniczki zatrzymują obrót',
    create(obj, built) {
      const k = built.kit || {}, sim = createThrust(SPACE_NUMBERS[obj.prefab], { p: [...obj.pos], yaw: obj.rot[1] * D2R, pitch: -obj.rot[0] * D2R });
      const s = sim.state, root = built.root, toggles = {};
      let tAcc = 0;
      return {
        state: s,
        step(dt, c) {
          const thr = c.throttle || 0;
          sim.step(dt, { throttle: thr, pitch: c.elevator || 0, yaw: -(c.aileron || 0), roll: c.rudder || 0 });   // ↓ — nos w górę (jak w samolocie), → — kurs w prawo
          root.position.fromArray(s.p); quatOf(s.q, root.quaternion);
          tAcc += dt; if (k.update) k.update(tAcc, dt, { power: Math.max(0, thr) });   // płomienie silników
        },
        hud: () => ({ speed: s.speed, unit: 'm/s', throttle: s.thrust >= 0 ? s.thrust / sim.def.thrust : s.thrust / sim.def.reverse }),
        signals: () => ({ moving: s.speed > MOVING, thrusting: Math.abs(s.thrust) > 1 }),
        // zapis: przełączane akcje modelu (np. wyłączenie) wracają przez k.act — model pokazuje je jak w chwili zapisu
        save: () => saveOf(s, { t: tAcc, toggles: { ...toggles } }),
        load(d) { loadInto(s, d); if (d.t != null) tAcc = +d.t; for (const [id, on] of Object.entries(d.toggles || {})) if (!!toggles[id] !== !!on && k.act) { toggles[id] = !!on; k.act(id, !!on); } },
        // akcje modelu ShipKit (ogień, skan, druk, wyłączenie, zniszczenie i własne statku): zdarzenie „action” → k.act
        actions: () => (k.actions || []).filter((a) => a.enabled).map((a) => ({ id: a.id, label: a.label, kind: a.kind, on: !!toggles[a.id] })),
        act(id, on) { if (!k.act) return; const a = (k.actions || []).find((x) => x.id === id); if (!a) return; if (a.kind === 'toggle') { toggles[id] = on != null ? !!on : !toggles[id]; k.act(id, toggles[id]); } else k.act(id); },
        reset() { for (const id of Object.keys(toggles)) if (toggles[id] && k.act) k.act(id, false); if (k.update) k.update(0, 0.05, { power: 0 }); },
      };
    },
  },
  lander: {
    label: 'Landing', labelPl: 'Lądowanie', env: 'land', throttle: [-1, 1], signals: ['moving', 'landed', 'crashed'],
    fits: (prefabId) => Object.hasOwn(SPACE_NUMBERS, prefabId),
    keys: 'Space: lift thrusters (hold) · W / S: main engine / reverse (lever) · ↑ ↓: pitch · ← →: yaw · Q / E: roll · touch down under 5 m/s',
    keysPl: 'spacja: silniki podnośne (trzymaj) · W / S: silnik główny / wsteczny (dźwignia) · ↑ ↓: pochylenie · ← →: kurs · Q / E: przechył · przyziemienie poniżej 5 m/s',
    create(obj, built, world) {
      const k = built.kit || {}, root = built.root, def = landerDef(SPACE_NUMBERS[obj.prefab], localBox(root));
      const sim = createLander(def, { p: [...obj.pos], yaw: obj.rot[1] * D2R, pitch: -obj.rot[0] * D2R }), s = sim.state;
      const env = { get g() { return world.gravity ?? G; }, get rho() { return world.airDensity ?? AIR; }, ground: (x, z) => (world.terrainAt ? world.terrainAt(x, z) ?? 0 : 0) };
      let tAcc = 0, lever = 0;
      return {
        state: s,
        step(dt, c) {
          const thr = c.throttle || 0; lever = thr;
          sim.step(dt, { throttle: thr, lift: c.lift || 0, pitch: c.elevator || 0, yaw: -(c.aileron || 0), roll: c.rudder || 0 }, env);
          root.position.fromArray(s.p); quatOf(s.q, root.quaternion);
          tAcc += dt; if (k.update) k.update(tAcc, dt, { power: s.crashed ? 0 : Math.max(0, thr, c.lift || 0) });
        },
        hud: () => ({ speed: s.speed, unit: 'm/s', throttle: lever, alt: s.alt, vs: s.vs, crashed: s.crashed, landed: s.onGround && !s.crashed }),
        signals: () => ({ moving: s.speed > MOVING, landed: !!s.onGround && !s.crashed, crashed: !!s.crashed }),
        save: () => saveOf(s, { lever, t: tAcc }),
        load(d) { loadInto(s, d); if (d.lever != null) lever = +d.lever; if (d.t != null) tAcc = +d.t; },
        reset() { if (k.update) k.update(0, 0.05, { power: 0 }); },
      };
    },
  },
  construct: {
    label: 'Construction', labelPl: 'Budowa', env: 'land', throttle: [0, 0], signals: ['built'],
    fits: (prefabId) => prefabId.startsWith('base/'),
    keys: 'the module builds itself (BaseKit build time)', keysPl: 'moduł buduje się sam (czas budowy z BaseKit)',
    // moduł bazy rośnie od gruntu przez czas budowy (BaseKit MODULES[].build, s): bryła odcięta płaszczyzną, hologram
    // reszty, świecący pierścień na froncie prac; po zatrzymaniu gry — gotowy
    create(obj, built) {
      const m = built.kit, BK = window.BaseKit; if (!m || !m.setProgress || !BK) return null;
      const T = (BK.MODULES.find((d) => 'base/' + d.id === obj.prefab) || {}).build || 60;
      let p = 0, tAcc = 0; m.setProgress(0);
      return {
        state: {},
        step(dt) { p = Math.min(1, p + dt / T); m.setProgress(p); tAcc += dt; m.update(tAcc, dt); },
        hud: () => ({ speed: 0, unit: '', throttle: 0, progress: p }),
        signals: () => ({ built: p >= 1 }),
        save: () => ({ p, t: tAcc }),
        load(d) { p = Math.max(0, Math.min(1, +d.p || 0)); tAcc = +d.t || 0; m.setProgress(p); },
        reset() { m.setProgress(1); },
      };
    },
  },
  orbit: {
    label: 'Orbit', labelPl: 'Orbita', env: 'space', throttle: [0, 0], signals: ['moving'],
    fits: (prefabId) => prefabId.startsWith('bodies/'),
    keys: 'the body orbits by itself (gravity); the camera follows it',
    keysPl: 'ciało krąży samo (grawitacja); kamera za nim',
    // środek: obj.orbit.around (id obiektu) albo najbliższe ciało wyższej rangi (czarna dziura > słońce, pulsar > olbrzym
    // > planeta > księżyc, planetoida, kometa); bez środka — stoi. Okres: obj.orbit.period (s), domyślnie 60
    create(obj, built, world) {
      const others = (world.objects || []).filter((o) => o.id !== obj.id);
      const want = obj.orbit && obj.orbit.around, my = bodyRank(obj.prefab);
      let ctr = want ? others.find((o) => o.id === want) : null;
      if (!ctr) {
        let best = Infinity;
        for (const o of others) { if (bodyRank(o.prefab) <= my) continue; const d = dist(o.pos, obj.pos); if (d < best) { best = d; ctr = o; } }
      }
      if (!ctr) return null;
      const rel = obj.pos.map((v, i) => v - ctr.pos[i]), r = Math.hypot(...rel); if (r < 1e-3) return null;
      const T = (obj.orbit && obj.orbit.period > 0 ? obj.orbit.period : ORBIT_PERIOD), mu = orbitMu(r, T);
      const sim = createOrbit({ mu }, { rel, vel: circularVelocity(rel, mu) }), s = sim.state, root = built.root;
      const at = () => (world.objectPos ? world.objectPos(ctr.id) : null) || ctr.pos;
      let tAcc = 0;
      return {
        state: s, center: ctr.id,
        step(dt) {
          sim.step(dt); const c = at();
          root.position.set(c[0] + s.rel[0], c[1] + s.rel[1], c[2] + s.rel[2]);
          tAcc += dt; if (built.tick) built.tick(tAcc, dt, { sunDir: world.sunDir, center: world.cameraPos });   // obrót i światło ciała
        },
        hud: () => ({ speed: s.speed, unit: 'm/s', throttle: 0 }),
        signals: () => ({ moving: s.speed > 0 }),
        reset() {},
      };
    },
  },
  grapple: {
    label: 'Grapple loader', labelPl: 'Przeładowarka z chwytakiem', env: 'land', throttle: [-1, 1], lever: false, signals: ['moving', 'closed', 'holding'],
    fits: (prefabId) => prefabId === 'junkyard/grapple-truck',
    keys: 'W / S: drive · A / D: steer · ← / →: slew · ↑ / ↓: boom · R / F: stick · Space: grapple',
    keysPl: 'W / S: jazda · A / D: skręt · ← / →: obrót · ↑ / ↓: wysięgnik · R / F: ramię · Spacja: chwytak',
    // land/grapple.js (jazda siłami, hydraulika, wahadło chwytaka, szczęki z kontaktem, zawieszenie) na świecie
    // przedmiotów gry — chwyta przedmioty złomowiska ze sceny
    create(obj, built, world) {
      const k = built.kit || {}; if (!k.model || !world.items) return null;
      const yaw = obj.rot[1] * D2R, place = { x: obj.pos[0], z: obj.pos[2], yaw };
      const model = junkModel(built), ground = { height: (x, z) => { const h = world.terrainAt ? world.terrainAt(x, z) : 0; return h == null ? 0 : h; }, grip: world.gripAt || null };
      const g = createGrapple(model, { ...place, ground, scene: world.scene || built.root.parent, items: world.items });
      let space = false, pedal = 0, hyd = 0, jaws = null, load = 0;
      return {
        state: g.drive.state,
        step(dt, c) {
          if (c.lift && !space) g.toggleJaws(); space = !!c.lift;   // spacja: zamknij / otwórz
          pedal = c.throttle || 0;
          g.step(dt, { throttle: pedal, steer: -(c.rudder || 0), brake: c.brake || 0, slew: -(c.aileron || 0), boom: -(c.elevator || 0), stick: c.stick || 0 });
          hyd = Math.max(Math.abs(c.aileron || 0), Math.abs(c.elevator || 0), Math.abs(c.stick || 0));   // hydraulika: obrót, wysięgnik, ramię
          g.sync();
        },
        actions: () => [{ id: 'grab', label: 'Grapple', kind: 'toggle', on: g.closed }],
        // dźwięk: hydraulika ramienia z wychyleniem drążków; szczęki — stuk łańcucha i stali; złapany ładunek — dobicie
        sound() {
          const shots = [];
          if (jaws != null && g.closed !== jaws) shots.push({ sound: 'impact', params: { material: 3, strength: 0.7 } }, { sound: 'hydraulic', params: { time: 0.6, pitch: 1.3, lock: 0.5 } });
          if (g.payload > load + 1) shots.push({ sound: 'impact', params: { material: 2, strength: Math.min(1, 0.4 + g.payload / 400) } });
          jaws = g.closed; load = g.payload;
          return { loops: [{ key: 'hydraulics', sound: 'pump', params: { load: 0.3 + hyd * 0.7 }, level: hyd > 0.05 ? 0.4 + hyd * 0.6 : 0 }], shots };
        },
        act(id, on) { if (id === 'grab') g.setJaws(on == null ? !g.closed : on); },
        hud: () => ({ speed: g.drive.state.u * 3.6, unit: 'km/h', throttle: pedal, load: g.payload }),
        signals: () => ({ moving: Math.abs(g.drive.state.u) > MOVING, closed: !!g.closed, holding: g.payload > 0 }),
        // zapis: jazda, hydraulika, wahadło, szczęki, zawieszenie i trzymane przedmioty (indeksy świata przedmiotów — ctx)
        save: (ctx) => ({ ...g.save(ctx), space, pedal }),
        load(d, ctx) { g.load(d, ctx); space = !!d.space; pedal = +d.pedal || 0; jaws = g.closed; load = g.payload; },
        reset() { g.dispose(); },
      };
    },
  },
  item: {
    label: 'Loose item (physics)', labelPl: 'Luźny przedmiot (fizyka)', env: 'land', throttle: [0, 0], lodFree: true, signals: ['moving', 'gone'],   // rusza całym modelem, nie jego częściami
    settles: true,   // leży tam, gdzie położy go fizyka — lekarz sceny nie zgłasza sterty (js/scene/doctor.js, ctx.settles)
    fits: (prefabId) => isJunk(prefabId, 'items'),
    keys: 'falls, rolls over, stacks; machines and the grapple loader work it', keysPl: 'spada, przewraca się, układa; obrabiają go maszyny i przeładowarka',
    // bryła sztywna w świecie przedmiotów (land/items.js): półwymiary zderzacza gry, masa z modelu (× skala³)
    create(obj, built, world) {
      const k = built.kit || {}; if (!k.info || !world.items) return null;
      const s = obj.scale || 1, half = halfExtents(k.info, [s, s, s]), root = built.root;
      root.updateMatrixWorld(true);
      const q = root.quaternion.clone(), at = root.position.clone().add(new THREE.Vector3(0, half[1], 0).applyQuaternion(q));
      let gone = false;   // zabrany ze świata (przetopiony, sprzedany, zgnieciony na nowy przedmiot)
      const it = world.items.add({ mesh: root, mass: k.info.mass * s * s * s, half, shape: shapeOf(k.info), kind: k.id, name: obj.name, at: at.toArray(), q, rubber: !!propsOf(k.id).rubber,
        anchor: [0, -1, 0], meshScale: s, onRemove: () => { root.visible = false; gone = true; if (D) D.dispose(); } });   // zabrany — wątek powłoki i jej geometrie od razu zwolnione
      // zgniecenia jak blacha (DeformKit): przedmiot z opisem powłoki (info.shell — beczka) gniecie się w fałdy pod prasą
      const D = k.info.shell && built.near ? createItemDeform({ it, near: built.near, info: k.info, meshScale: s }) : null;
      if (D) it.deform = (sc) => D.scale(sc);
      return {
        state: it,
        step(dt) { if (D && !gone) D.step(dt); },
        hud: () => ({ speed: it.v.length(), unit: 'm/s', throttle: 0 }),
        signals: () => ({ moving: !gone && it.v.length() > 0.2, gone }),
        save: () => null,   // położenie, prędkość, zgniecenie, ciepło — w zapisie świata przedmiotów (play.js)
        reset() { root.visible = true; if (D) D.dispose(); if (it.glowMats) for (const m of it.glowMats) { m.m.emissive.copy(m.e); m.m.color.copy(m.c); } },
      };
    },
  },
  machine: {
    label: 'Junkyard machine at work', labelPl: 'Maszyna złomowiska w działaniu', env: 'land', throttle: [0, 0], signals: ['working'],
    fits: (prefabId) => isJunk(prefabId, 'machines'),
    keys: 'actions 1…9: start / stop, power, tilt to pour, diverter', keysPl: 'akcje 1…9: start / stop, zasilanie, przechył do wylewu, rozdzielacz',
    // zachowania maszyn z gry Złomowisko (land/machines/): zgniatarki, piece, linia odlewnicza; piec indukcyjny wylewa
    // do linii odlewniczej ze sceny (gdy stoi przy wylewie)
    create(obj, built, world) {
      const k = built.kit || {}; if (!k.mod || !world.items) return null;
      built.root.updateMatrixWorld(true);
      const m = createMachine(k.id, k.model, { W: world.items, kit: JUNK_KIT, scene: world.scene || built.root.parent, mod: k.mod }); if (!m) return null;
      const list = world.machines || [];
      const ind = m.id === 'induction-furnace' ? m : list.find((x) => x.id === 'induction-furnace'), cast = m.id === 'casting-line' ? m : list.find((x) => x.id === 'casting-line');
      if (ind && cast) connect(ind, cast);
      list.push(m);
      return {
        state: {},
        step(dt) { m.frame(dt); },
        actions: () => m.actions().map((a) => ({ ...a, label: a.label })),
        act(id, on) { m.act(id, on); },
        sound: () => (m.sound ? m.sound() : null),   // dźwięk maszyny (js/scene/sounds.js)
        hud: () => ({ speed: 0, unit: '', throttle: 0, machine: m.hud(false) }),
        signals: () => ({ working: m.actions().some((a) => a.kind === 'toggle' && a.on) }),   // włączona któraś z przełączanych czynności (start, zasilanie)
        save: () => m.save(), load: (d) => m.load(d),
        reset() { m.dispose(); const i = list.indexOf(m); if (i >= 0) list.splice(i, 1); },
      };
    },
  },
  solid: {
    label: 'Solid (items collide)', labelPl: 'Bryła (przedmioty się zderzają)', env: 'land', throttle: [0, 0], lodFree: true, signals: [],   // stoi: nie ma stanu, który by się zmieniał
    fits: (prefabId) => isJunk(prefabId, 'world'),
    keys: 'items lie on it and bump into it', keysPl: 'przedmioty na nim leżą i się o nie zderzają',
    // zderzacze nieruchome modelu (colliders() — jak w grze): platforma, ogrodzenie, punkt skupu
    create(obj, built, world) {
      const k = built.kit || {}; if (!k.mod || !k.mod.colliders || !world.items) return null;
      built.root.updateMatrixWorld(true);
      const off = addModelStatics(world.items, k.mod.colliders(), k.model);
      return { state: {}, step() {}, hud: () => ({ speed: 0, unit: '', throttle: 0 }), reset() { off(); } };
    },
  },  // budynki z części: świat zniszczeń sceny (js/scene/destruct.js)
  destruct: destructBehavior,
  // układ silnika: fizyka i obwód z laboratorium mechaniki, obsługa myszą (js/scene/mechanics.js)
  mechanics: mechanicsBehavior,
  // maszyna z Warsztatu: napęd, obwód, płyn i światło jak w Warsztacie laboratorium mechaniki (js/scene/workshop.js)
  workshop: workshopBehavior,
  // Strandbeest: marsz z wiatru pogody sceny — bryły sztywne XPBD, sworznie, tarcie stóp (js/scene/strandbeest.js)
  strandbeest: strandbeestBehavior,
  // Pascaline: rysik myszą, koła z styku kapsuł, zerowanie ręką skryptową (js/scene/pascaline.js)
  pascaline: pascalineBehavior,
  // cięcie kamienia: stoi przy pile, przebieg albo samemu, woda i szlam (js/scene/stone-cut.js)
  stoneCut: stoneCutBehavior,
  dnaGrow: dnaGrowBehavior,
  // trąba gracza z gry Tornado.io: rośnie od zjadania, nosi i rzuca, wiatr kruszy budynki (js/scene/tornado.js)
  tornado: tornadoBehavior,
  // plac budowy z laboratorium materiałów budowlanych: cegły, deski, posadzki, tynk, farba, schnięcie (js/scene/building.js)
  build: buildingBehavior,
};
export const ORBIT_PERIOD = 60;
// obrys modelu w jego układzie (bez położenia i obrotu, ze skalą) — podpory i przekrój lądującego statku
function localBox(root) {
  const p = root.position.clone(), q = root.quaternion.clone();
  root.position.set(0, 0, 0); root.quaternion.identity(); root.updateMatrixWorld(true);
  const b = new THREE.Box3().setFromObject(root);
  root.position.copy(p); root.quaternion.copy(q); root.updateMatrixWorld(true);
  return { min: b.min.toArray(), max: b.max.toArray() };
}
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
// ranga ciała niebieskiego (do wyboru środka orbity); inne modele — −1 (nie są środkiem)
const RANKS = { blackholes: 4, suns: 3, pulsars: 3, giants: 2, rings: 2 };
const BODY_GROUP = { cinder: 'lava', magma: 'lava', terra: 'p', pelagia: 'p', rime: 'p', glacies: 'p', mars: 'p', venus: 'p', mercury: 'p',
  jupiter: 'giants', saturn: 'giants', uranus: 'giants', neptune: 'giants', halo: 'rings', filament: 'rings', gossamer: 'rings', shards: 'rings',
  metronome: 'pulsars', sol: 'suns', abyss: 'blackholes', luna: 'm', comet: 'm', ferrum: 'm' };
export function bodyRank(prefabId) {
  if (!prefabId.startsWith('bodies/')) return -1;
  const g = BODY_GROUP[prefabId.slice(7)];
  return RANKS[g] ?? (g === 'm' ? 0 : 1);
}

// zachowania, które pasują do prefabrykatu (lista w oknie Właściwości)
export const behaviorsFor = (prefabId) => Object.entries(BEHAVIORS).filter(([, b]) => b.fits(prefabId)).map(([id]) => id);
// zachowanie domyślne nowego obiektu: pierwsze pasujące albo żadne
export const defaultBehavior = (prefabId) => behaviorsFor(prefabId)[0] || '';
// zachowanie obiektu w grze: pole behavior albo domyślne; tylko takie, które pasuje do prefabrykatu
// surface (nieobowiązkowe): bez wybranego zachowania — pierwsze pasujące, które działa w tym środowisku (statek nad
// lądem: lądowanie, w kosmosie: ciąg w próżni)
export function behaviorOf(obj, surface) {
  const envOf = { sea: 'water', land: 'land', space: 'space', underground: 'land' }[surface];   // podziemie: prawa lądu
  const fit = envOf && obj.behavior == null ? behaviorsFor(obj.prefab).find((id) => BEHAVIORS[id].env === envOf) : null;
  const id = obj.behavior == null ? fit || defaultBehavior(obj.prefab) : obj.behavior;
  return id && BEHAVIORS[id] && BEHAVIORS[id].fits(obj.prefab) ? id : '';
}
