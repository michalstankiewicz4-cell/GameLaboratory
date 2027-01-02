// The vehicle lab's land page (labs/vehicles-land.html): its scene and panels, wired to the kits'
// public APIs. Moved out of the page (2026-10-03) so the page is markup and styles.
// The list: VehicleKit's rovers, MarineKit's amphibian (moved here from the sea lab: on land it drives on its
// wheels; where there is water it floats) and RoadKit's real-world road vehicles (js/models/road, the FSO Polonez…).
// The train is another family (js/labs/vehicles-land/train.js).
import { createDrive, driveDef } from "../../behaviors/land/drive.js";
import { createConditions, gripOf } from "../../envs/conditions.js";
import { coverMaterial } from "../../envs/land/cover.js";
import { onFocusLoss } from "../../core/gesture.js";
import { createCraft, craftDef } from "../../behaviors/water/craft.js";
import { createTramSim, tramPoses, H as RAIL_H } from "../../behaviors/rail/tram.js";
import { pathTrack } from "../../behaviors/rail/path.js";
import { buildPathTrack } from "../../models/structures/railway/path-track.js";
import { createFlight } from "../../behaviors/air/flight.js";
import { createStage } from "../../scene/stage.js";
import { createLander, landerDef } from "../../behaviors/land/lander.js";
import { SPACE_NUMBERS } from "../../scene/behaviors.js";
import { WEATHER } from "../../envs/sky/skykit.js";
import { LOOKS } from "../../envs/water/waterkit.js";
import { sampleHeight } from "../../envs/land/landkit.js";
import { landSave, readSave } from "../shared/lab-saves.js";
import { hearModel } from "../../audio/model-sounds.js";
import { mixer } from "../../audio/mixer.js";
import { createRailSounds } from "../../audio/rail-sounds.js";
import { viewSize as VS } from '../shared/view.js';   // widok w wolnym środku (js/labs/shared/view.js)
import { disposeObject } from '../../render/dispose.js';
import { LIBRARY as SCRIPT_LIBRARY } from "../../scripts/registry.js";
import { partsOf } from "../../models/shared/recipes.js";   // panel Części
import { createRenderer } from '../../render/renderer.js';
// panel Skrypty na dole (ui/shell/scripts.js): skrypty pokazanego pojazdu (kit.scripts) i biblioteka
function showScripts(k, title) {
  if (window.LabScripts) window.LabScripts.show({ title, get: () => (k && k.scripts ? k.scripts.describe() : []), library: SCRIPT_LIBRARY });
  if (window.LabParts) window.LabParts.show({ title, get: () => partsOf(k && (k.group || k.root)) });   // panel Części: przepisy i MatKit modelu
}
const tramSounds = createRailSounds();   // the tram's wheels on rails: the physics' acoustic events (aTrain)
// the 3D view's box (ui/shell/windows.js, LabView): the free middle between the panels, or the whole window

(() => {
"use strict";
const $ = (id) => document.getElementById(id);
const VK = window.VehicleKit, MK = window.MarineKit, RK = window.RoadKit, TK = window.TramKit, AK = window.AirKit;
const LIST = VK.VEHICLES.map((def) => ({ def, kit: "vk" })).concat(MK ? MK.VESSELS.filter((d) => d.id === "amphibian").map((def) => ({ def, kit: "mk" })) : [])
  .concat(RK ? RK.list.map((def) => ({ def, kit: "rk" })) : []).concat(TK ? TK.list.map((def) => ({ def, kit: "tram" })) : []).concat(AK ? AK.list.map((def) => ({ def, kit: "air" })) : [])
  // statki kosmiczne ShipKit z liczbami ruchu: zachowanie „lądowanie” (js/behaviors/land/lander.js) — przylatują z kosmosu, siadają
  .concat(window.ShipKit ? window.ShipKit.SHIP_DEFS.filter((d) => SPACE_NUMBERS["space/" + d.id]).map((d) => ({ def: { id: d.id, name: d.name, role: "Spacecraft — landing: lift thrusters (Space), main engine (W / S), turn (A / D); AUTO lands it", work: "Lights", numbers: SPACE_NUMBERS["space/" + d.id] }, kit: "ship" })) : []);
const NO_WATER = () => -1e9;   // the water's height where there is none
const view = $("viewCanvas");
const renderer = createRenderer({ canvas: view, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.1;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
const scene = new THREE.Scene();
// the shared base stage (js/scene/stage.js): the same sky, light, fog, sea and terrain as the scene editor and the
// land lab (its far horizon: sky 20 km, sea 16 km, standing waves, haze thinning with height)
const stage = createStage(renderer, scene, { envEvery: 0.4, skyRadius: 20000, seaRadius: 16000, clouds: [0.008, 0], shiftSpeed: 0, fogHeight: true });
stage.setSurface("none");   // the plain ground below is the lab's own
const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 40000);
camera.position.set(9, 4.5, -10);
const controls = new THREE.OrbitControls(camera, view);
controls.enableDamping = true; controls.maxPolarAngle = 1.45; controls.minDistance = 5; controls.maxDistance = 80;
const { sun } = stage;
Object.assign(sun.shadow.camera, { left: -20, right: 20, top: 20, bottom: -20, near: 1, far: 160 });

// ---------- the ground: hills + bumps, the same function for the mesh and the wheels ----------
function hash(x, z) { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s); }
function vnoise(x, z) {
  const xi = Math.floor(x), zi = Math.floor(z), xf = x - xi, zf = z - zi;
  const u = xf * xf * (3 - 2 * xf), v = zf * zf * (3 - 2 * zf);
  const a = hash(xi, zi), b = hash(xi + 1, zi), c = hash(xi, zi + 1), d = hash(xi + 1, zi + 1);
  return (a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v) * 2 - 1;
}
const G = { hills: 0.4, bumps: 0.4 };
function heightAt(x, z) {
  let h = (vnoise(x / 60, z / 60) * 6 + vnoise(x / 25 + 7, z / 25) * 2.5) * G.hills;
  h += (vnoise(x / 6 + 3, z / 6) * 0.45 + vnoise(x / 2.2, z / 2.2 + 5) * 0.18) * G.bumps;
  // a few rocks: sharp, short bumps
  const rk = vnoise(x / 3.1 + 11, z / 3.1 - 4);
  h += Math.max(0, rk - 0.55) * 1.6 * G.bumps;
  return h;
}
// the ground can come from the land lab instead (OPTIONS: Ground → Land lab): its map and weather as saved in this
// browser, built by the base stage (terrain, sea, regions); the amphibian floats where there is water, the rovers stop at it
let world = null;   // { T, sky } while the land lab's world is on
const groundAt = (x, z) => (world ? (stage.surface === "land" ? stage.terrainAt(x, z) : sampleHeight(world.T, x, z)) : heightAt(x, z));   // with the snow drifts
const home = { x: 0, z: 0 };             // where AUTO turns back to
const groundTex = (() => {
  const S = 512, [c, ctx] = ShipKit.util.canvas(S, S), r = ShipKit.util.rng(5);
  ctx.fillStyle = "#6e5642"; ctx.fillRect(0, 0, S, S);
  for (let i = 0; i < 9000; i++) { ctx.fillStyle = `rgba(${r() < 0.5 ? "255,236,214" : "20,10,0"},${0.04 + r() * 0.07})`; ctx.fillRect(r() * S, r() * S, 1 + r() * 4, 1 + r() * 4); }
  ctx.strokeStyle = "rgba(79,227,198,0.10)"; ctx.lineWidth = 2;
  for (let k = 0; k <= 4; k++) { ctx.beginPath(); ctx.moveTo(k * S / 4, 0); ctx.lineTo(k * S / 4, S); ctx.moveTo(0, k * S / 4); ctx.lineTo(S, k * S / 4); ctx.stroke(); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(40, 40); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
})();
// the plain ground: a fine 400 m grid (hills and bumps) and a coarse 4 km grid around it (hills only, a little lower, to
// the horizon of the stage's sky); both follow the vehicle on a 40 m step (a whole number of texture tiles, 10 m each)
const groundGeo = new THREE.PlaneGeometry(400, 400, 320, 320);
groundGeo.rotateX(-Math.PI / 2);
const ground = new THREE.Group(); scene.add(ground);
const groundMat = coverMaterial(new THREE.MeshStandardMaterial({ map: groundTex, roughness: 0.95 }), stage.coverUniforms);   // wet, puddles and snow on the plain ground too
const nearGround = new THREE.Mesh(groundGeo, groundMat); nearGround.receiveShadow = true; ground.add(nearGround);
const farGeo = new THREE.PlaneGeometry(4000, 4000, 200, 200); farGeo.rotateX(-Math.PI / 2);
const farTex = groundTex.clone(); farTex.repeat.set(400, 400); farTex.needsUpdate = true;
const farGround = new THREE.Mesh(farGeo, coverMaterial(new THREE.MeshStandardMaterial({ map: farTex, roughness: 0.95 }), stage.coverUniforms)); ground.add(farGround);
const hillsAt = (x, z) => (vnoise(x / 60, z / 60) * 6 + vnoise(x / 25 + 7, z / 25) * 2.5) * G.hills;
const groundCentre = { x: 0, z: 0 };
function rebuildGround() {
  const cx = groundCentre.x, cz = groundCentre.z;
  nearGround.position.set(cx, 0, cz); farGround.position.set(cx, 0, cz);
  let p = groundGeo.attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, heightAt(p.getX(i) + cx, p.getZ(i) + cz));
  p.needsUpdate = true; groundGeo.computeVertexNormals();
  p = farGeo.attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, hillsAt(p.getX(i) + cx, p.getZ(i) + cz) - 0.8);
  p.needsUpdate = true; farGeo.computeVertexNormals();
}
function followGround(x, z) {
  const cx = Math.round(x / 40) * 40, cz = Math.round(z / 40) * 40;
  if (Math.abs(cx - groundCentre.x) > 40 || Math.abs(cz - groundCentre.z) > 40) { groundCentre.x = cx; groundCentre.z = cz; rebuildGround(); }
}

// ---------- the vehicle ----------
const state = { index: 0, auto: true, autoSpeed: 0.5, night: false, dust: true, work: false, keys: {} };
const drv = { x: 0, z: 0, yaw: 0, speed: 0 };
let veh = null;
// rovers and road vehicles drive by forces (js/behaviors/land/drive.js), the amphibian floats and drives by forces
// (js/behaviors/water/craft.js), the tram runs on a track loop with the wheel-on-rail physics (js/behaviors/rail/tram.js);
// the aircraft taxis with the flight behaviour (js/behaviors/air/flight.js: wheels, brakes, tail wheel, propeller)
let sim = null;
// the tram's track: a loop (two 160 m straights, two 60 m curves, ~700 m) laid on the ground; built once, shown with the tram.
// Too fast into a curve and it derails (the physics: about 45 km/h on 60 m) — AUTO drives at most 30 km/h
let tramTrack = null, tramRails = null;
// the tram's rails on the ground as it is now (heights along the loop); the physics runs flat (the plan of the loop does
// not change with the ground), the poses take the ground's height — so after a change of the ground only the rails are laid again
function layTramRails() {
  if (tramRails) { scene.remove(tramRails); disposeObject(tramRails); }   // geometrie i materiały toru (buildPathTrack tworzy je za każdym razem)
  tramTrack = pathTrack(TRAM_LOOP.map(([x, z]) => [x, z, groundAt(x, z)]), { step: 2, smooth: 2 });
  tramRails = buildPathTrack(tramTrack, { sleepers: true }); tramRails.visible = !mode; scene.add(tramRails);
}
let railsT = 0;
const relayTramRails = () => { clearTimeout(railsT); railsT = setTimeout(() => { if (veh && veh.kit === "tram") layTramRails(); }, 150); };
const TRAM_LOOP = (() => { const pts = [], R = 60, Lh = 80, n = 32;
  for (let i = 0; i <= 10; i++) pts.push([-R, -Lh + 2 * Lh * i / 10]);
  for (let i = 1; i <= n; i++) { const a = Math.PI * i / n; pts.push([-R * Math.cos(a), Lh + R * Math.sin(a)]); }
  for (let i = 1; i <= 10; i++) pts.push([R, Lh - 2 * Lh * i / 10]);
  for (let i = 1; i <= n; i++) { const a = Math.PI * i / n; pts.push([R * Math.cos(a), -Lh - R * Math.sin(a)]); }
  return pts; })();
const tramPose = [];
let tramAcc = 0;
const dust = VK.makeDust(0xc9a27c); scene.add(dust.points);
// other model families (e.g. the train, js/labs/vehicles-land/train.js) show here instead
// of a VehicleKit vehicle: { name, role, build(scene) → group, rows(), target, camera,
// panel (their own controls, in place of DRIVE / GROUND), update(dt, t) (their behaviour, each frame),
// prepare() (optional, async: loads what build needs, before the first build), leave() (optional: shown no more) }
let mode = null;
const modes = [];
function setMode(m) {
  if (mode && mode.group) mode.group.visible = false;
  if (mode && mode !== m && mode.leave) mode.leave();   // the family stops listening to its keys
  mode = m; if (m) { tramSounds.stop(); if (tramRails) tramRails.visible = false; }   // tor należy do tramwaju (wraca przy jego wyborze — load)
  const on = !!m;
  ground.visible = !on && !world; if (world) stage.setSurface(on ? "none" : "land"); dust.points.visible = !on; if (veh) veh.group.visible = !on;
  $("vkPanel").classList.toggle("hidden", on);
  for (const x of modes) if (x.panel) x.panel.classList.toggle("hidden", x !== m);
  if (!m) return;
  if (!m.group) { m.group = m.build(scene); scene.add(m.group); if (m.panel) $("modePanel").appendChild(m.panel); }
  m.group.visible = true;
  $("hudTitle").textContent = m.name; $("role").textContent = m.role;
  showScripts(m.kit ? m.kit() : null, m.name);   // tryb ze swoim modelem (np. śmieciarka na skarpie): jego skrypty i fizyka
  $("vehicle").value = "m:" + modes.indexOf(m);
  $("vehRows").textContent = ""; m.rows().forEach(([k, v]) => $("vehRows").appendChild(row(k, v)));
  controls.target.fromArray(m.target); camera.position.fromArray(m.camera); controls.update();
}
function addMode(m) {
  modes.push(m);
  $("vehicle").appendChild(new Option(m.tabName || m.name, "m:" + (modes.length - 1)));
}
function load() {
  setMode(null); tramSounds.stop();
  if (veh) { if (veh.kit === "mk") MK.disposeVessel(veh); else if (veh.kit === "rk") RK.disposeVehicle(veh); else if (veh.kit === "tram") TK.disposeTram(veh); else if (veh.kit === "air") AK.disposeAircraft(veh); else if (veh.kit === "ship") { scene.remove(veh.group); ShipKit.disposeShipModel(veh.m); } else VK.disposeVehicle(veh); }
  const { def, kit } = LIST[state.index];
  veh = kit === "ship" ? shipVehicle(def) : kit === "mk" ? MK.buildVessel(def.id, { detail: 1 }) : kit === "rk" ? RK.buildVehicle(def.id, {}) : kit === "tram" ? TK.buildTram(def.id, {}) : kit === "air" ? AK.buildAircraft(def.id, {}) : VK.buildVehicle(def.id, { detail: 1 });
  veh.kit = kit;
  showScripts(veh, def.name);
  hearModel(veh);   // model sounds (doors, hatch, gear, flaps — onSound) through the engine mixer, at the part
  sim = kit === "vk" || kit === "rk" ? createDrive(driveDef(def), { x: drv.x, z: drv.z, yaw: drv.yaw })
    : kit === "mk" ? createCraft(craftDef(def), { x: drv.x, z: drv.z, yaw: drv.yaw, y: groundAt(drv.x, drv.z) + 1.5 }) : null;
  if (kit === "tram") {
    // the track follows the ground as it is now (heights along the loop); the physics runs flat, the poses get the height
    layTramRails();
    sim = createTramSim(tramTrack, def, 40); sim.ctrl.target = 0; tramAcc = 0;
  }
  if (tramRails) tramRails.visible = kit === "tram";
  if (kit === "air" && def.flight) {
    const gy0 = groundAt(drv.x, drv.z);
    sim = createFlight(def.flight, def.mass, { p: [drv.x, gy0 + def.rest.y, drv.z], yaw: drv.yaw, pitch: -def.rest.pitch });
    sim.lever = 0;
  }
  if (kit === "ship") {   // 40 m nad gruntem, silniki podnośne wyłączone — zejście zaczyna się od spadania
    const box = new THREE.Box3().setFromObject(veh.group);
    sim = createLander(landerDef(def.numbers, { min: box.min.toArray(), max: box.max.toArray() }), { p: [drv.x, Math.max(groundAt(drv.x, drv.z), 0) + 40, drv.z], yaw: drv.yaw });
  }
  if (sim) sim.kind = kit;
  scene.add(veh.group);
  $("hudTitle").textContent = def.name;
  $("role").textContent = def.role;
  $("btnWork").textContent = def.work.toUpperCase();
  // road vehicles: their paint colours
  $("paintRow").classList.toggle("hidden", kit !== "rk" && kit !== "tram");
  if (kit === "rk" || kit === "tram") { $("paint").textContent = ""; def.paints.forEach(([n], i) => $("paint").appendChild(new Option(n, i))); }
  $("vehicle").value = "v:" + state.index;
  const rows = [["Length × width × height", def.length + " × " + def.width + " × " + def.height + " m"], ["Top speed", Math.round(def.maxSpeed * 3.6) + " km/h"],
    ["Turns", def.turnRadius ? "in " + def.turnRadius + " m" : "on the spot"], ["Cargo", def.cargo + " t"],
    ["Wheels", !veh.parts ? "—" : veh.parts.tracks ? "2 tracks" : veh.kit === "tram" ? "3 bogies, 6 wheelsets" : veh.kit === "air" ? "2 + tail wheel" : (veh.wheels || veh.parts.wheels).length]];
  if (kit === "ship") { const N = def.numbers, D = sim.def; rows.length = 0; rows.push(["Mass", N.mass + " kg"], ["Main engine", Math.round(N.thrust / 1000) + " kN"], ["Lift thrusters", Math.round(D.lift / 1000) + " kN (1.5 × its weight on Earth)"], ["Gravity · air", stage.gravity.toFixed(2) + " m/s² · " + stage.airDensity.toFixed(2) + " kg/m³"]); }
  if (kit === "air") rows.splice(0, 5, ["Length · span · height", def.length + " · " + def.span + " · " + def.height + " m"], ["Top speed", Math.round(def.maxSpeed * 3.6) + " km/h"], ["Wing area", def.wingArea + " m²"], ["Mass", def.mass + " kg"]);
  if (kit === "tram") rows.splice(3, 2, ["Sections · bogies", def.sections.length + " · " + def.sections.filter((x) => x.bogie != null).length], ["Mass", def.mass + " kg"]);
  if (kit === "rk") rows.splice(3, 1, def.kind === "tracked" ? ["Track contact · gauge", def.wheelbase + " m · " + def.gauge + " m"] : ["Wheelbase · track", def.wheelbase + " m · " + def.trackF + " / " + def.trackR + " m"], ["Mass", def.mass + " kg"]);
  window.LabPerf.model(veh.group);   // the Performance window's Model section (ui/shell/labwin.js)
  $("vehRows").textContent = ""; rows.forEach(([k, v]) => $("vehRows").appendChild(row(k, v)));
}
// statek ShipKit jako „pojazd” strony: model w uchwycie gry (dziób na +Z, skala 1)
function shipVehicle(def) {
  const m = ShipKit.buildShipModel(def.id, { detail: 1 }), holder = ShipKit.makeGameHolder(m, m.size.x);
  return { group: holder, body: holder, m, def: { ...def, rest: null }, update: (t, dt, o) => m.update(t, dt, { power: o.power || 0 }) };
}
function row(k, v) { const r = document.createElement("div"); r.className = "row"; const s = document.createElement("span"); s.textContent = k; const b = document.createElement("b"); b.textContent = v; r.append(s, b); return r; }
// the list in the top bar: the vehicles, then the other families (the train) as they register (addMode)
LIST.forEach(({ def: d }, i) => $("vehicle").appendChild(new Option(d.name, "v:" + i)));
$("vehicle").addEventListener("change", () => {
  const [k, i] = $("vehicle").value.split(":");
  const m = k === "m" ? modes[+i] : null;   // a family built the first time it is shown (the train: a few seconds) gets the loading card
  const pick = $("vehicle").value;
  if (m && !m.group) LabLoad.run(`Building the ${(m.tabName || m.name).toLowerCase()}…`, async (step) => { await step("Model and track", 0.3); if (m.prepare) await m.prepare(); if ($("vehicle").value === pick) setMode(m); });   // chosen something else meanwhile: stay with it
  else if (m) setMode(m); else { state.index = +i; load(); }
});

// ---------- the controls ----------
const toggle = (id, key, after) => $(id).addEventListener("click", () => { state[key] = !state[key]; $(id).classList.toggle("on", state[key]); after && after(); });
$("dAuto").addEventListener("click", () => { state.auto = true; $("dAuto").classList.add("on"); $("dKeys").classList.remove("on"); });
$("dKeys").addEventListener("click", () => { state.auto = false; $("dKeys").classList.add("on"); $("dAuto").classList.remove("on"); });
const slider = (id, valId, set) => { const el = $(id); el.addEventListener("input", () => { set(+el.value); $(valId).textContent = Math.round(el.value * 100) + "%"; LabKit.paintSlider(el); }); LabKit.paintSlider(el); };
slider("sSlider", "sVal", (v) => { state.autoSpeed = v; });
slider("hSlider", "hVal", (v) => { G.hills = v; rebuildGround(); relayTramRails(); });
slider("bSlider", "bVal", (v) => { G.bumps = v; rebuildGround(); relayTramRails(); });
// wet ground and snow (js/envs/conditions.js): the grip of the wheels and the look of the ground; standing still (pace 0)
const soil = { wet: 0, snow: 0 }, soilGrip = () => gripOf(soil), soilState = createConditions({ on: true, pace: 0, ...soil }), showGrip = () => {
  $("gripVal").textContent = Math.round(soilGrip() * 100) + "%"; soilState.set(soil);
  const on = soil.wet > 0 || soil.snow > 0; if (on !== !!stage.conditions) stage.setConditions(on ? soilState : null);
};
slider("mSlider", "mVal", (v) => { soil.wet = v; showGrip(); });
$("snSlider").addEventListener("input", () => { soil.snow = +$("snSlider").value; $("snVal").textContent = soil.snow + " cm"; showGrip(); LabKit.paintSlider($("snSlider")); });
LabKit.paintSlider($("snSlider"));
toggle("btnNight", "night", applyLight);
toggle("btnDust", "dust");
toggle("btnWork", "work");
$("paint").addEventListener("change", () => { if (veh && (veh.kit === "rk" || veh.kit === "tram")) veh.setPaint(veh.def.paints[+$("paint").value][1]); });
window.addEventListener("keydown", (e) => {
  if (e.target.closest && e.target.closest("input, select, textarea")) return;   // typing in a field: not driving
  state.keys[e.code] = true;
  if (["KeyW", "KeyA", "KeyS", "KeyD"].includes(e.code) && state.auto) $("dKeys").click();
});
window.addEventListener("keyup", (e) => { state.keys[e.code] = false; });
const releaseKeys = () => { for (const k in state.keys) state.keys[k] = false; };   // okno w tle (blur, karta ukryta): klawisze puszczone — keyup mógł nie przyjść
onFocusLoss(releaseKeys);
// the stage's light: the land lab's weather with its world, otherwise the stage's default (afternoon); NIGHT — the
// sun below the horizon (night sky), the vehicle's lamps on
function applyLight() {
  const n = state.night, W = world && world.sky;
  if (W) stage.setLight({ ...W, sunEl: n ? -14 : W.sunEl, moon: 0.8 });
  else if (n) stage.setLight({ weather: "fair", sunEl: -14, sunAz: 210 });
  else stage.setLight("afternoon");
  if (W) { const w = WEATHER[W.weather] || WEATHER.fair; scene.environmentIntensity = (0.85 - w.coverage * w.density * 0.45) * (0.1 + 0.9 * (n ? 0 : 1)); }
  dust.material.uniforms.uLight.value = n ? 0.15 : 1;
}

// ---------- the loop ----------
renderer.info.autoReset = false;
function resize() {
  renderer.setSize(VS().w, VS().h, false);
  camera.aspect = VS().w / VS().h; camera.updateProjectionMatrix();
}
window.addEventListener("resize", resize);
const clock = new THREE.Timer(), prev = new THREE.Vector3(), delta = new THREE.Vector3();
let wander = 0;
// the sound listener: the camera (model sounds, the rails)
const listen = () => { if (mixer().started) mixer().listen(camera.position.toArray(), camera.getWorldDirection(new THREE.Vector3()).toArray(), camera.up.toArray()); };
function frame() {
  const t0 = performance.now(), dt = Math.min(clock.update().getDelta(), 0.05), t = clock.getElapsed();
  stage.tick(dt);   // the stage's waves and clouds
  if (mode) {   // another family: its own behaviour, if it has one
    if (mode.update) mode.update(dt, t);
    controls.update(); stage.follow(camera);
    renderer.info.reset(); LabKit.render(renderer, scene, camera);
    LabPerf.end(renderer, performance.now() - t0);   // the Performance window (ui/shell/perf.js)
    listen();
    requestAnimationFrame(frame); return;
  }
  const def = veh.def;
  // the input: the keys, or a wandering drive that turns back toward the middle
  let input;
  if (state.auto) {
    wander += dt;
    const far = Math.hypot(drv.x - home.x, drv.z - home.z) > 110;
    const back = Math.atan2(home.x - drv.x, home.z - drv.z), diff = Math.atan2(Math.sin(back - drv.yaw), Math.cos(back - drv.yaw));
    input = { throttle: state.autoSpeed, steer: far ? Math.sign(diff) : Math.sin(wander * 0.23) * 0.7 + Math.sin(wander * 0.61) * 0.3 };
  } else {
    const k = state.keys;
    input = { throttle: (k.KeyW ? 1 : 0) - (k.KeyS ? 1 : 0), steer: (k.KeyA ? 1 : 0) - (k.KeyD ? 1 : 0) };
  }
  prev.set(drv.x, 0, drv.z);
  const yaw0 = drv.yaw;
  if (sim && sim.kind === "tram") {
    // the tram: the driver's controller sets the wanted speed (the physics' traction controller follows it), S below 0 brakes;
    // the wheels hold the rails by contact forces only (aTrain); steps of 1/2400 s, at most 140 a frame
    const vmax = def.maxSpeed || 19.4;
    sim.ctrl.target = Math.max(0, input.throttle) * (state.auto ? Math.min(vmax, 30 / 3.6) : vmax); sim.ctrl.brake = input.throttle < -0.1;
    tramAcc += Math.min(dt, 1 / 20); let n = 0;
    if (!sim.broken) while (tramAcc >= RAIL_H && n < 140) { sim.step(); tramAcc -= RAIL_H; n++; if (sim.broken) break; }
    if (n >= 140) tramAcc = 0;
    tramSounds.listen(sim, n, groundAt);
    sim.events.length = 0;
    tramPoses(sim, groundAt, tramPose, THREE);
    const P = tramPose[0], fw = new THREE.Vector3(0, 0, 1).applyQuaternion(P.q);
    drv.x = P.x; drv.z = P.z; drv.yaw = Math.atan2(fw.x, fw.z); drv.speed = sim.st.speed;
    if (sim.broken || P.y - groundAt(P.x, P.z) < -0.2) $("role").textContent = "Derailed (too fast into the curve) — choose the tram again to put it back on the track.";
  } else if (sim && sim.kind === "ship") {
    // lądowanie: spacja — silniki podnośne, W / S — silnik główny, A / D — kurs; AUTO: regulator schodzi 1,5 m/s i siada
    const S0 = sim.state, hover = sim.def.mass * stage.gravity / sim.def.lift;
    const c = state.auto ? { lift: S0.onGround ? 0 : Math.max(0, Math.min(1, hover + (-1.5 - S0.vs) * 0.3)) }
      : { lift: state.keys.Space ? 1 : 0, throttle: input.throttle, yaw: input.steer };
    sim.step(dt, c, { g: stage.gravity, rho: stage.airDensity, ground: groundAt });
    const S = sim.state, q = S.q, fx = 2 * (q[1] * q[3] + q[0] * q[2]), fz = 1 - 2 * (q[1] * q[1] + q[2] * q[2]);
    drv.x = S.p[0]; drv.z = S.p[2]; drv.yaw = Math.atan2(fx, fz); drv.speed = S.speed; sim.power = S.crashed ? 0 : Math.max(c.lift || 0, c.throttle || 0);
    $("role").textContent = S.crashed ? "Crashed — touched down faster than 5 m/s. Choose the ship again." : S.onGround ? "Landed." : `Altitude ${S.alt.toFixed(0)} m · vertical ${S.vs.toFixed(1)} m/s`;
  } else if (sim && sim.kind === "air") {
    // the aircraft: W / S move the throttle lever (AUTO: taxiing power), A / D the rudder (it steers the tail wheel too),
    // S at idle brakes; full power and enough speed and it flies — the same forces as in flight
    sim.lever = Math.max(0, Math.min(1, state.auto ? 0.28 * state.autoSpeed / 0.5 : sim.lever + input.throttle * 0.5 * dt));
    const c = { throttle: sim.lever, rudder: input.steer * (state.auto ? 0.4 : 1), elevator: 0,   // steer and rudder: positive = left (the flight physics' convention)
      aileron: 0, flaps: 0, gear: 1, brake: !state.auto && input.throttle < 0 && sim.lever < 0.05 ? 1 : 0 };
    const n = Math.max(1, Math.ceil(dt * 240)), h = dt / n;
    for (let i = 0; i < n; i++) sim.step(h, c, groundAt, undefined, { g: stage.gravity, rho: stage.airDensity });
    const S = sim.state;
    const q = S.q, fx = 2 * (q[1] * q[3] + q[0] * q[2]), fz = 1 - 2 * (q[1] * q[1] + q[2] * q[2]);   // nose (+z) in the world
    drv.x = S.p[0]; drv.z = S.p[2]; drv.yaw = Math.atan2(fx, fz); drv.speed = S.V;
    if (S.crashed) $("role").textContent = "Crashed — choose the aircraft again.";
  } else if (sim) {
    // forces: engine, brakes, tyres or tracks, slopes, and the land lab's water (drag and buoyancy stop a rover in it)
    if (sim.kind === "mk") sim.step(dt, input, { surface: world ? (x, z) => (stage.waterAt(x, z) ?? NO_WATER()) : NO_WATER, floor: groundAt });   // the amphibian
    else sim.step(dt, input, { height: groundAt, water: world ? (x, z) => (stage.waterAt(x, z) ?? NO_WATER()) : null, grip: soilGrip });
    const S = sim.state; drv.x = S.x; drv.z = S.z; drv.yaw = S.yaw; drv.speed = S.speed;
  } else VK.drive(drv, input, def, dt);
  const gy = groundAt(drv.x, drv.z);
  veh.group.position.set(drv.x, gy + (veh.def.rest ? veh.def.rest.y : 0), drv.z);
  veh.group.rotation.set(veh.def.rest ? veh.def.rest.pitch : 0, drv.yaw, 0, 'YXZ');   // samolot na ziemi: oparty na kole ogonowym
  const cy = Math.cos(drv.yaw), sy = Math.sin(drv.yaw);
  if (veh.kit === "ship" && sim) {   // statek: tam, gdzie stawia go fizyka lądowania
    const S = sim.state; veh.group.position.fromArray(S.p); veh.group.quaternion.set(S.q[1], S.q[2], S.q[3], S.q[0]);
    veh.update(t, dt, { power: sim.power });
  } else if (veh.kit === "air" && sim) {   // the aircraft: where the flight physics puts it (on its wheels, or in the air)
    const S = sim.state; veh.group.position.fromArray(S.p); veh.group.quaternion.set(S.q[1], S.q[2], S.q[3], S.q[0]);
    veh.update(t, dt, { throttle: sim.lever, rudder: input.steer, gear: true, flaps: 0, speed: S.V, lights: state.night ? 1 : 0 });
  } else if (veh.kit === "tram" && sim) {   // the tram: its sections where the physics puts them (on the track's rail heads)
    veh.group.position.set(0, 0, 0); veh.group.rotation.set(0, 0, 0);
    veh.update(t, dt, { speed: drv.speed, poses: tramPose, lights: state.night ? 1 : 0, work: state.work ? 1 : 0, brake: sim.ctrl.brake });
  } else if (veh.kit === "mk") {   // the amphibian: on its wheels on the ground (it would float where there is water)
    veh.group.position.y = 0;
    const wx = (x, z) => drv.x + x * cy + z * sy, wz = (x, z) => drv.z - x * sy + z * cy, S = sim.state;
    veh.update(t, dt, { pose: { y: S.y, pitch: S.pitch, roll: S.roll, onLand: S.onLand }, speed: drv.speed, steer: input.steer, surface: world ? (x, z) => (stage.waterAt(wx(x, z), wz(x, z)) ?? NO_WATER()) : NO_WATER,
      floor: (x, z) => groundAt(wx(x, z), wz(x, z)), lights: state.night ? 1 : 0, work: state.work ? 1 : 0 });
  } else veh.update(t, dt, {
    speed: drv.speed, steer: input.steer, turn: Math.atan2(Math.sin(drv.yaw - yaw0), Math.cos(drv.yaw - yaw0)) / Math.max(1e-4, dt),
    contact: (x, z) => groundAt(drv.x + x * cy + z * sy, drv.z - x * sy + z * cy) - gy,
    lights: state.night ? 1 : 0, work: state.work ? 1 : 0, dust: state.dust && soil.wet < 0.5 && soil.snow < 1 ? dust : null,   // damp ground and snow raise no dust
   
  });
  dust.update(dt);
  // the camera rides along (the amphibian afloat: at its hull, not at the sea floor)
  const vy = veh.kit === "mk" ? veh.body.position.y : veh.kit === "ship" && sim ? sim.state.p[1] : veh.kit === "air" && sim ? sim.state.p[1] - veh.def.rest.y : gy;   // samolot także w locie
  delta.set(drv.x, vy, drv.z).sub(prev.set(controls.target.x, controls.target.y - 1.5, controls.target.z));
  camera.position.add(delta); controls.target.add(delta);
  controls.update();
  if (!world && ground.visible) followGround(drv.x, drv.z);
  stage.follow(camera);   // the sky and the sea with the camera, the terrain grids, the haze, the sky environment
  sun.position.set(drv.x, vy, drv.z).addScaledVector(stage.sunDir, 60);
  sun.target.position.set(drv.x, vy, drv.z);
  $("nowSpeed").textContent = Math.round(Math.abs(drv.speed) * 3.6) + " km/h";
  $("nowTilt").textContent = Math.round(-veh.body.rotation.x * 57.3) + "° / " + Math.round(veh.body.rotation.z * 57.3) + "°";
  renderer.info.reset();
  LabKit.render(renderer, scene, camera);
  LabPerf.end(renderer, performance.now() - t0);   // the Performance window (ui/shell/perf.js)
  listen();
  requestAnimationFrame(frame);
}
// the land lab's settings saved in this browser (gameLab.land.v1: map, water, weather; its defaults if nothing is saved)
function landLabSaved() {
  return landSave(readSave("gameLab.land.v1"));   // checked as in the land lab (js/labs/shared/lab-saves.js)
}
// where to start on the land lab's map: land 0.5–6 m above the sea, by the water, nearest the middle (a spiral search)
function startSpot(T) {
  const h = (x, z) => sampleHeight(T, x, z);
  for (let r = 0, st = T.cell * 2; r < T.size * 0.7; r += st) {
    const n = Math.max(1, Math.round((2 * Math.PI * r) / st));
    for (let k = 0; k < n; k++) {
      const a = (k / n) * Math.PI * 2, x = T.size / 2 + Math.cos(a) * r, z = T.size / 2 + Math.sin(a) * r, y = h(x, z);
      if (y > 0.5 && y < 6 && [[25, 0], [-25, 0], [0, 25], [0, -25]].some(([dx, dz]) => h(x + dx, z + dz) < -1)) return [x, z];
    }
  }
  return [T.size / 2, T.size / 2];
}
// numer żądania: po każdym await sprawdzane, czy użytkownik nie wybrał już innego gruntu (starsze żądanie odpada)
let groundSeq = 0;
async function setGround(src, step = async () => {}) {
  const my = ++groundSeq, stale = () => my !== groundSeq;
  if (src === "lab") {
    const S = landLabSaved();
    await step("Heightmap, rivers, water regions and biomes", 0.05); if (stale()) return;
    stage.setLand({ map: S.map, water: S.water });
    await step("The sea and the weather", 0.85); if (stale()) return;
    // the sea from the weather's wind, as in the land lab (land.js seaFor)
    const U = Math.max(2, (WEATHER[S.sky.weather] || WEATHER.fair).wind ?? 6), lk = LOOKS.atlantic;
    stage.setSea({ Hs: Math.min(5, 0.0246 * U * U), Lp: Math.min(160, Math.max(12, 0.83 * U * U)), chop: 0.45, spread: 35, n: 12, dir: 50, ...lk, crest: Math.min(1, lk.crest + U * 0.012) });
    stage.WU.uWetOn.value = 0;
    world = { T: stage.land, sky: S.sky };
    await step("A place to start, by the water", 0.92); if (stale() || !world) return;
    [home.x, home.z] = startSpot(world.T);
  } else {
    world = null; stage.setLand(null); home.x = home.z = 0;
  }
  stage.setSurface(world && !mode ? "land" : "none");
  ground.visible = !world && !mode;
  $("hSlider").disabled = $("bSlider").disabled = !!world;
  Object.assign(drv, { x: home.x, z: home.z, speed: 0 });
  const y = Math.max(groundAt(home.x, home.z), 0) + 1.5;
  if (veh && !mode) load();   // fizyka pojazdu ma własne położenie: zaczyna od nowa na nowym gruncie
  controls.target.set(home.x, y, home.z); camera.position.set(home.x + 9, y + 3, home.z - 10); controls.update();
  applyLight();
}
// the land lab's world takes a few seconds to generate: the loading card meanwhile
$("groundSrc").addEventListener("change", () => {
  const src = $("groundSrc").value;
  if (src === "lab") LabLoad.run("Building the land lab's world…", (step) => setGround(src, step)); else setGround(src);
});
rebuildGround(); applyLight(); resize(); load();
controls.target.set(0, heightAt(0, 0) + 1.5, 0);
frame();
window.vehicleLab = { state, drv, G, heightAt, groundAt, setGround, get world() { return world; }, load, get veh() { return veh; }, get sim() { return sim; }, camera, controls, applyLight, scene, sun, renderer, addMode, setMode, modes, row };
window.dispatchEvent(new Event("vehiclelab:ready"));
})();
