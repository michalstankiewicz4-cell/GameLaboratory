// Kuźnia — z widoku pierwszej osoby: piec gazowy, kowadło, hartowanie (olej, woda), stół (szlif, piekarnik, trawienie).
// Stal z pierwiastków (js/behaviors/land/forge/steel.js), kęs z warstw (js/behaviors/land/forge/billet.js), obraz kęsa z żarem,
// zgorzeliną, wzorem damastu i barwami nalotowymi (js/render/forge/billet-mesh.js), narzędzia
// (js/models/workshop/forge-tools.js), ręce z przegubami (js/models/human/fps-hands.js).
// Sterowanie (właściciel, 2026-12-21): myszka prowadzi młot i pokazuje miejsce uderzenia, A / D — obrót między piecem,
// kowadłem, hartowaniem i stołem; przy kowadle W / S — przesuw kęsa po kowadle, Q / E — słabiej / mocniej (zamach);
// w piecu i przy zbiorniku W / S — góra / dół (głębiej / płycej, wynurz / zanurz). Kucie na rogu kowadła (gięcie,
// wyciąganie), szlifierka taśmowa ze skosem ostrza pod zadanym kątem i ocena wyrobu (właściciel, 2026-12-21).
// Jednostki: metry, kilogramy, sekundy, °C. Światła sceny w luksach × 0,01; żar w cd/m² × 0,01 (te same jednostki).
// Części obok: billet-place.js — kęs w pracowni, tools.js — młot, kleszcze i ręce, strike.js — celowanie i uderzenie,
// particles.js — iskry i para, controls.js — mysz i klawisze, panel.js — okna.
// Dla AI: ForgeApi.
import * as THREE from '../../../vendor/three/three.module.js';
import { LookPipeline, LOOK_PRESETS } from '../../render/sea/look.js';
import { PRESETS, makeMaterial } from '../../render/materials/matkit.js';
import { worldUV } from '../../models/workshop/stone-saw.js';
import { makeAnvil, makeGasForge, makeQuench, makeBench, HAMMERS } from '../../models/workshop/forge-tools.js';
import { STEELS, ALLOY, LIMITS } from '../../behaviors/land/forge/steel.js';
import { glow } from '../../render/forge/optics.js';
import { mixer } from '../../audio/mixer.js';
import { start as sfxStart } from '../../audio/sfx/sfxkit.js';
import { loadState } from '../shared/saved.js';
import { num as argNum, int as argInt, oneOf, bool as argBool, fields as setFields, isObj } from '../shared/args.js';
import { T, translateDom } from '../building-materials/lang.js';
import { substeps } from '../shared/steps.js';
import { envOnlyReflections } from '../../render/env-reflections.js';
import { forgeBilletPlace } from './billet-place.js';
import { forgeTools } from './tools.js';
import { forgeStrike } from './strike.js';
import { forgeParticles } from './particles.js';
import { forgeControls } from './controls.js';
import { forgePanel } from './panel.js';
import { pmremFor } from '../../render/pmrem.js';
import { createRenderer } from '../../render/renderer.js';

// stan wspólny z częściami (forge/)
const shop = {
  billet: undefined, view: undefined, lastBlow: undefined, cutMsg: undefined, inspection: undefined, hammer: undefined, hammerUp: undefined,
  swing: undefined, SIM: undefined, ui: undefined, cam: undefined, aim: undefined,
};
envOnlyReflections();   // światło nieba odbija się raz — w mapie otoczenia

const $ = (id) => document.getElementById(id);
const el = (tag, props = {}, ...kids) => { const e = document.createElement(tag); Object.assign(e, props); kids.forEach((k) => e.append(k)); return e; };
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const ease = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));
const num = (v, d = 0) => (v == null || !Number.isFinite(v) ? '—' : v.toFixed(d).replace('.', T(',', '.')));
const KEY = 'gameLab.forge.v1';
const BEVELS = [10, 12.5, 15, 17.5, 20, 22.5, 25, 30];   // kąty przyrządu do szlifu skosu (na stronę), stopnie
const compOk = (v) => v && typeof v === 'object' && ALLOY.every((k) => v[k] === undefined || (typeof v[k] === 'number' && v[k] >= LIMITS[k][0] && v[k] <= LIMITS[k][1]));
const DEF = {
  compA: { ...STEELS['1084'].comp }, compB: { ...STEELS['15N20'].comp }, nameA: '1084', nameB: '15N20', layers: 15, tA: 2.5, tB: 1.2, width: 38, length: 100, single: false,
  hammer: 'cross', face: 'flat', valve: 0.85, medium: 'oil', speed: 1, sound: true, grindT: 0, etchMin: 10, ovenT: 200, ovenMin: 60, twist: 3,
  hornD: 30, gSide: 'top', gd: 0.5, bevelSide: 1, bevelAngle: 20, bevelTe: 0.5, bevelFaces: 'both',
}, CH = { compA: compOk, compB: compOk, layers: (v) => Number.isInteger(v) && v >= 3 && v <= 41, tA: (v) => v >= 0.5 && v <= 6, tB: (v) => v >= 0.3 && v <= 6, width: (v) => v >= 15 && v <= 60, length: (v) => v >= 50 && v <= 200,
  hammer: Object.keys(HAMMERS), face: ['flat', 'peen', 'peenAlong'], valve: (v) => v >= 0 && v <= 1, medium: ['oil', 'water'], speed: [1, 5, 20], sound: (v) => typeof v === 'boolean',
  grindT: (v) => v >= 0 && v <= 30, etchMin: (v) => v >= 1 && v <= 60, ovenT: (v) => v >= 100 && v <= 650, ovenMin: (v) => v >= 5 && v <= 240, twist: (v) => v >= 0.5 && v <= 10,
  hornD: (v) => v >= 16 && v <= 52, gSide: ['top', 'bottom', 'near', 'far', 'tip', 'tang'], gd: (v) => v >= 0.1 && v <= 5, bevelSide: [1, -1],
  bevelAngle: (v) => BEVELS.includes(v), bevelTe: (v) => v >= 0.1 && v <= 1.5, bevelFaces: ['both', 'top', 'bottom'] };
const S = loadState(KEY, DEF, CH);
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* prywatny tryb */ } };
translateDom();

/* ---------------- renderer, warsztat ---------------- */
const LUX = 0.01;   // jednostka sceny na 1 lx (światła) i na 1 cd/m² (żar, wnętrze pieca)
const VS = () => (window.LabView && window.LabView.size ? window.LabView.size() : { w: innerWidth, h: innerHeight });
const renderer = createRenderer({ antialias: false, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5)); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
$('view').append(renderer.domElement);
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(60, 1, 0.02, 30);
const look = new LookPipeline(renderer);   // ACES (tone 0): jasny żar zostaje pomarańczowo-żółty (AgX przesuwa nasycone czerwienie w róż)
 look.set({ ...LOOK_PRESETS.clean, tone: 0, exposure: 1.1, bloom: 0.35, vignette: 0.45, grain: 0.05 });
scene.background = new THREE.Color(0x0d0d0e);
const mat = (key, over = {}) => makeMaterial({ ...PRESETS[key], ...over }).material;
const MATS = {
  floor: mat('concrete', { color: '#77746c', color2: '#4f4d48', dirt: 0.6 }), brick: mat('brick', { color: '#7a3e2c', dirt: 0.5 }),
  iron: mat('plate', { kind: 'metal', color: '#45494c', color2: '#2a2c2e', roughness: 0.5, metalness: 0.9, wear: 0.3, dirt: 0.3, rivets: 0 }),
  face: mat('brushed', { color: '#a9adb1', roughness: 0.25 }), steel: mat('brushed'),
  wood: mat('planks', { color: '#6e5136', color2: '#3d2b1a', planks: 1, grain: 0.9, tile: 0.6 }), hickory: mat('planks', { color: '#c29a68', color2: '#8a6640', planks: 1, grain: 0.8, tile: 0.4 }),
  plank: mat('planks', { tile: 1.2 }), paint: mat('hull', { color: '#2e3134', color2: '#1d1f21', wear: 0.4, dirt: 0.5, rust: 0.15 }),
  galv: mat('aluminium', { color: '#a7abad', roughness: 0.45, dirt: 0.3 }), refractory: mat('plaster', { color: '#d6ccbb', color2: '#b8ab95' }),
};
const plane = (w, h, m, tile) => { const g = worldUV(new THREE.PlaneGeometry(w, h), tile); const o = new THREE.Mesh(g, m); o.receiveShadow = true; return o; };
{
  const floor = plane(8, 8, MATS.floor, 3); floor.rotation.x = -Math.PI / 2; scene.add(floor);
  for (const [x, z, ry] of [[0, -1.6, 0], [-2.2, 0.4, Math.PI / 2], [2.2, 0.4, -Math.PI / 2], [0, 2.6, Math.PI]]) { const w = plane(6, 3.4, MATS.brick, 1.5); w.position.set(x, 1.7, z); w.rotation.y = ry; scene.add(w); }
}
// światło: okno po lewej z tyłu (dzień pochmurny, w kuźni przyciemnionej ok. 150 lx), żarówka nad kowadłem
const hemi = new THREE.HemisphereLight(0xd9dde2, 0x3a3027, 120 * LUX); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xe8ecf2, 250 * LUX); sun.position.set(-1.8, 2.6, 1.5); sun.target.position.set(0, 0.8, 0);
sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -1.6, right: 1.6, top: 1.6, bottom: -1.6, near: 0.5, far: 6 }); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.01;
scene.add(sun, sun.target);
const bulb = new THREE.PointLight(0xffd9a8, 60 * LUX * 10, 0, 2); bulb.position.set(0.1, 2.4, 0.1); scene.add(bulb);   // żarówka ok. 60 W: ok. 70 cd
{ // mapa otoczenia: ceglany pokój z oknem (odbicia na stali)
  const pm = pmremFor(renderer), room = new THREE.Scene();
  room.add(new THREE.Mesh(new THREE.BoxGeometry(6, 3, 6), new THREE.MeshBasicMaterial({ color: 0x3a2a24, side: THREE.BackSide })));
  const w = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.2), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xdfe6f0).multiplyScalar(2.5) })); w.position.set(-2.9, 1.2, 0.5); w.rotation.y = Math.PI / 2; room.add(w);
  scene.environment = pm.fromScene(room, 0.02).texture;
  scene.environmentIntensity = 0.5;
}

/* ---------------- stanowiska ---------------- */
// kowal stoi w jednym miejscu i obraca się: piec z lewej, kowadło przed sobą, zbiorniki z prawej, stół z tyłu
const EYE = new THREE.Vector3(0, 1.62, 0.52);   // x zmienia się przy pracy na rogu (placeCamera)
const anvil = makeAnvil(MATS); anvil.group.position.set(0, 0, -0.05); scene.add(anvil.group);
const FACE_Y = anvil.faceY;
// róg kowadła (oś wzdłuż x świata): miejsce kęsa na rogu wybiera się średnicą rogu w tym miejscu
const HORN = anvil.horn, AZ = anvil.group.position.z;
const hornX = () => HORN.xOfR(S.hornD / 2000);
const hornSurf = (wx, dz) => { const r = HORN.r(wx); return Math.abs(dz) < r ? HORN.axisY(wx) + Math.sqrt(r * r - dz * dz) : -Infinity; };
const forge = makeGasForge(MATS); forge.group.rotation.y = Math.PI / 2; forge.group.position.set(-0.78, 0, 0.5); scene.add(forge.group);
const oil = makeQuench(MATS, 'oil'), water = makeQuench(MATS, 'water');
const stand = new THREE.Mesh(worldUV(new THREE.BoxGeometry(0.75, 0.45, 0.4), 0.4), MATS.paint); stand.position.set(0.82, 0.225, 0.52); stand.castShadow = stand.receiveShadow = true; scene.add(stand);
oil.group.position.set(0.82, 0.45, 0.42); oil.group.rotation.y = -Math.PI / 2; scene.add(oil.group);   // pokrywa na zawiasie od strony ściany, nie od kowala
water.group.position.set(0.82, 0.45, 0.85); scene.add(water.group);
const bench = makeBench(MATS); bench.group.position.set(0, 0, 1.08); bench.group.rotation.y = Math.PI; scene.add(bench.group);
for (const g of [anvil.group, forge.group, oil.group, water.group, bench.group]) g.traverse((o) => { if (o.isMesh && o.name !== 'forgeLining') { o.castShadow = true; o.receiveShadow = true; } });
const STATIONS = ['anvil', 'quench', 'bench', 'forge'];   // w kółko: D — obrót w prawo (o 90°), A — w lewo
const YAW = { forge: Math.PI / 2, anvil: 0, quench: -Math.PI / 2, bench: Math.PI };
const SNAME = { forge: ['Piec', 'Forge'], anvil: ['Kowadło', 'Anvil'], quench: ['Hartowanie', 'Quench'], bench: ['Stół', 'Bench'] };

// wnętrze pieca: świeci w temperaturze ścian (prawo Plancka, emisyjność wyłożenia ok. 0,9 — szacunek)
const FG = { T: 600 + 750 * S.valve, set: 600 + 750 * S.valve };
const forgeLight = new THREE.PointLight(0xff8a40, 0, 0, 2); scene.add(forgeLight);
function forgeLook() {
  const g = glow(FG.T, 0.9), L = g.L * LUX;
  forge.lining.material.emissive.setRGB(g.rgb[0] * L, g.rgb[1] * L, g.rgb[2] * L);
  // światło z otworu: natężenie [cd] ≈ luminancja × pole otworu (Ø 15 cm), barwa z widma
  forgeLight.intensity = g.L * Math.PI * 0.075 ** 2 * LUX; const m = Math.max(...g.rgb) || 1; forgeLight.color.setRGB(g.rgb[0] / m, g.rgb[1] / m, g.rgb[2] / m);
}

/* ---------------- kęs ---------------- */
shop.billet = null; shop.view = null; shop.lastBlow = null; shop.cutMsg = ''; shop.inspection = null;
// komunikat po szlifie: wykonany, częściowy (liczba ominiętych przekrojów) albo żaden — kęs bez zmian
const ground = (r, ok) => (r.done === 'none' ? '!' + (r.kept ? T('Nic nie zeszlifowano: szlif zabrałby cały przekrój.', 'Nothing ground: the cut would take the whole cross-section.') : T('Nic nie zeszlifowano: taśma nie sięga stali.', 'Nothing ground: the belt does not reach the steel.')) : r.kept ? `${ok} ${T(`Ominięte przekroje (za cienkie): ${r.kept} z ${r.kept + r.cut}.`, `Skipped sections (too thin): ${r.kept} of ${r.kept + r.cut}.`)}` : ok);
const BL = { station: 'anvil', place: 'face', hx: 0, from: null, fade: 1, rot: 0, slide: 0.03, depth: 0.12, dip: 0, M: new THREE.Matrix4() };
const { _v, envFn, turnStation, newBillet, AIR, OVEN, placeBillet, goStation } = forgeBilletPlace({ shop, S, LUX, scene, BL, clamp, FACE_Y, HORN, AZ, hornX, hornSurf, forge, oil, water, bench, ease, STATIONS, YAW, FG });

/* ---------------- młot, kleszcze, ręce ---------------- */
shop.hammer = null; shop.hammerUp = 0.12; shop.aim = { hit: false, p: new THREE.Vector3(), n: new THREE.Vector3(0, 1, 0) }; shop.swing = null;
const { buildHammer, placeTools, tongs, arms } = forgeTools({ shop, S, scene, MATS, mat, EYE, FACE_Y, BL, strike: (...a) => strike(...a) });
const { strike, mouse, startSwing, updateAim, ray } = forgeStrike({ scene, shop, S, camera, anvil, AZ, BL, clamp, HORN, hornX, spawn: (...a) => spawn(...a), audioOn: (...a) => audioOn(...a) });
const { spawn, ST, particles } = forgeParticles({ scene, shop });

/* ---------------- symulacja ---------------- */
shop.SIM = { t: 0, playing: true, acc: 0 };
let hotLight = new THREE.PointLight(0xff7a30, 0, 0, 2); scene.add(hotLight);
function physics(dt) {
  // piec dochodzi do temperatury z zaworu: wyłożenie nagrzewa się ze stałą czasową ok. 2 min (szacunek)
  FG.set = 600 + 750 * S.valve; FG.T += (FG.set - FG.T) * (1 - Math.exp(-dt / 120));
  // kroki: przy hartowaniu krótkie (chłodzenie w sekundach), poza tym do 0,5 s
  const quenching = BL.station === 'quench' && BL.dip > 0;
  const hmax = quenching ? 0.05 : 0.5;
  const env = envFn();
  let left = dt; while (left > 1e-6) { const h = Math.min(hmax, left); shop.billet.step(h, env); left -= h; }
  // zdarzenia: iskry z przepalonych kolumn
  for (const e of shop.billet.events.splice(0)) if (e.type === 'spark' && Math.random() < 0.15) {
    const g = shop.billet.geo, c = e.c; _v.set(g.cx[c], g.cy[c], g.zt[c]).applyMatrix4(BL.M);
    spawn(_v, new THREE.Vector3((Math.random() - 0.5) * 1.5, 1 + Math.random() * 2, (Math.random() - 0.5) * 1.5), 1600, 'spark');
  }
  // para i plusk przy hartowaniu (woda wrze na stali powyżej 100 °C; olej dymi)
  if (quenching) {
    const tank = S.medium === 'oil' ? oil : water, top = tank.group.position.y + tank.level;
    let hot = 0; for (let c = 0; c < shop.billet.NC; c += 7) if (shop.billet.col.T[c] > 150) hot++;
    if (hot && Math.random() < dt * 30) { const o = ST.find((q) => q.life < 0); if (o) { o.p.set(tank.group.position.x + (Math.random() - 0.5) * 0.05, top + 0.01, tank.group.position.z + (Math.random() - 0.5) * 0.05); o.v.set((Math.random() - 0.5) * 0.1, 0.3 + Math.random() * 0.3, (Math.random() - 0.5) * 0.1); o.life = 0; } }
  }
}
function lightFromBillet() {
  // światło od żaru: natężenie ≈ Σ luminancja × pole powierzchni górnej (jedna strona), barwa średnia
  const g = shop.billet.geo; let r = 0, gg = 0, b = 0;
  for (let c = 0; c < shop.billet.NC; c++) { const T0 = shop.billet.col.T[c]; if (T0 < 500) continue; const q = shop.view.glowAt(T0); const A = g.A[c]; r += q[0] * A; gg += q[1] * A; b += q[2] * A; }
  const I = r + gg + b; hotLight.intensity = I; if (I > 0) hotLight.color.setRGB(r / I * 3, gg / I * 3, b / I * 3);
  _v.set(0, 0, 0.03).applyMatrix4(BL.M); hotLight.position.copy(_v);
}

/* ---------------- kamera ---------------- */
shop.cam = { yaw: 0, yawTo: 0, lx: 0, ly: 0, fov: 60 };
function placeCamera(dt) {
  shop.cam.yaw += (shop.cam.yawTo - shop.cam.yaw) * (1 - Math.exp(-dt * 5));
  // przy rogu kowal stoi krok w lewo — róg przed nim (oczy, ręce i kleszcze idą razem)
  const ex = BL.station === 'anvil' && BL.place === 'horn' ? hornX() + 0.06 : 0; EYE.x += (ex - EYE.x) * (1 - Math.exp(-dt * 5));
  // przybliżenie kółkiem myszy
  const fov = shop.cam.fov; if (Math.abs(camera.fov - fov) > 0.01) { camera.fov += (fov - camera.fov) * (1 - Math.exp(-dt * 8)); camera.updateProjectionMatrix(); }
  camera.position.copy(EYE);
  const fwd = new THREE.Vector3(-Math.sin(shop.cam.yaw), 0, -Math.cos(shop.cam.yaw));
  const focus = BL.station === 'anvil' ? (BL.place === 'horn' ? new THREE.Vector3(hornX(), HORN.top(hornX()), AZ) : new THREE.Vector3(0.02, FACE_Y, -0.05)) : BL.station === 'forge' ? new THREE.Vector3(forge.group.position.x + 0.1, forge.y - 0.05, forge.group.position.z) : BL.station === 'quench' ? new THREE.Vector3(0.82, 0.95, 0.52) : new THREE.Vector3(0.02, bench.top, 0.86);
  const flat = focus.clone().sub(EYE); flat.y = 0; const dist = flat.length(), pitch = Math.atan2(focus.y - EYE.y, dist);
  const dir = fwd.clone().multiplyScalar(Math.cos(pitch)).add(new THREE.Vector3(0, Math.sin(pitch), 0));
  camera.lookAt(camera.position.clone().add(dir));
  camera.rotateOnWorldAxis(new THREE.Vector3(0, 1, 0), shop.cam.lx); camera.rotateX(shop.cam.ly);
}
const { controls, slideBillet } = forgeControls({ renderer, shop, clamp, mouse, startSwing, BL, turnStation, audioOn: (...a) => audioOn(...a) });

/* ---------------- dźwięk ---------------- */
let forgeSnd = null;
const audioOn = () => S.sound && mixer().started && mixer().running;
addEventListener('pointerdown', () => { if (S.sound) mixer().unlock(); }, true);
addEventListener('keydown', () => { if (S.sound) mixer().unlock(); }, true);
function sound() {
  if (!audioOn()) { if (forgeSnd && !S.sound) { forgeSnd.stop(0.3); forgeSnd = null; } return; }
  const mx = mixer(), at = forge.group.position;
  if (!forgeSnd) forgeSnd = sfxStart({ sound: 'fire', params: { size: 0.5 } }, { at: [at.x, forge.y, at.z], ref: 1.5, bus: 'ambience' });
  forgeSnd.set({ size: 0.2 + 0.6 * S.valve });
  const f = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion), u = new THREE.Vector3(0, 1, 0).applyQuaternion(camera.quaternion);
  mx.listen([camera.position.x, camera.position.y, camera.position.z], [f.x, f.y, f.z], [u.x, u.y, u.z]);
}
const { status, twistBillet, setPlace, temper, bar } = forgePanel({ shop, $, el, num, BEVELS, S, save, SNAME, FG, ground, BL, newBillet, buildHammer, AIR, OVEN, envFn });
function resize() { const v = VS(); renderer.setSize(v.w, v.h, false); camera.aspect = v.w / v.h; camera.updateProjectionMatrix(); look.resize(v.w, v.h); }
addEventListener('resize', resize); resize();

/* ---------------- pętla ---------------- */
let last = performance.now(), running = true, uiT = 0;
function frame(now, fixedDt) {
  const real = fixedDt !== undefined ? fixedDt : Math.min(0.05, (now - last) / 1000); last = now;
  const dt = shop.SIM.playing ? real * S.speed : 0;
  controls(real);
  placeCamera(real); camera.updateMatrixWorld();
  if (dt > 0) { physics(dt); shop.SIM.t += dt; }
  placeBillet(real); shop.view.update(); updateAim(); placeTools(real);
  forgeLook(); lightFromBillet(); particles(real); sound();
  uiT += real; if (uiT > 0.4) { uiT = 0; shop.billet._stats = shop.billet.stats(); shop.billet._H = shop.billet._stats.H; shop.ui.live(); status(); }
  if (window.LabPerf) window.LabPerf.begin(renderer);
  look.render(scene, camera);
  if (window.LabPerf) window.LabPerf.end(renderer);
}
function loop(now) { if (running) frame(now); requestAnimationFrame(loop); }

// ForgeApi: stan i czynności bez myszy (testy, AI)
// Argumenty sprawdzane przed zmianą (błąd z opisem); grubości i promienie w metrach, kąty w stopniach
const API = 'ForgeApi', mm = (v, w, lo, hi) => argNum(v, `${API}.${w} [m]`, lo / 1000, hi / 1000);
window.ForgeApi = {
  state: () => ({ station: BL.station, rot: BL.rot, slide: BL.slide, depth: BL.depth, dip: BL.dip, hammerUp: shop.hammerUp, forgeT: FG.T, t: shop.SIM.t, stats: shop.billet.stats(), ops: shop.billet.ops.map((o) => ({ ...o })) }),
  go: (st) => { goStation(oneOf(st, STATIONS, `${API}.go`)); return BL.station; },
  // advance(s, d) — symulacja bez rysowania (kroki d, domyślnie 1/30 s); s — do 600 s czasu ruchu naraz
  advance(sec, d = 1 / 30) { sec = argNum(sec, `${API}.advance seconds`, 0, 600); d = argNum(d, `${API}.advance step`, 1 / 120, 0.1); substeps(sec, d, (h) => { controls(h); placeCamera(h); physics(h * S.speed); shop.SIM.t += h * S.speed; placeBillet(h); }); shop.view.update(); return window.ForgeApi.state(); },
  // uderzenie w punkt kęsa (x wzdłuż, l w poprzek, w układzie kęsa) z zamachu h [m]
  blowAt(x = 0, l = 0, h = 0.3) {
    x = argNum(x, `${API}.blowAt x`, -1, 1); l = argNum(l, `${API}.blowAt l`, -1, 1); h = argNum(h, `${API}.blowAt height`, 0.01, 1);
    if (BL.station !== 'anvil') return null;
    placeBillet(1); shop.view.update(); shop.view.mesh.updateMatrixWorld(true);
    const from = new THREE.Vector3(x, l, shop.billet.stats().Hmed / 2).applyMatrix4(BL.M); from.y = FACE_Y + 0.3;   // środek grubości (kęs na krawędzi też)
    ray.set(from, new THREE.Vector3(0, -1, 0)); const hit = ray.intersectObject(shop.view.mesh, false)[0]; if (!hit) return null;
    shop.swing = { t: 0, dur: 0, from: h, at: hit.point.clone() }; strike(); shop.swing = null; shop.view.update(); return shop.lastBlow;
  },
  set(o) { const was = S.hammer; setFields(S, DEF, o, CH, `${API}.set`); if (S.hammer !== was) buildHammer(); save(); shop.ui.steel(); shop.ui.billet(); return { ...S }; },
  rotate() { BL.rot = (BL.rot + 1) % 4; return BL.rot; },
  stack: (k) => shop.billet.stackCut(argInt(k, `${API}.stack parts`, 2, 4)), twist: (turns) => twistBillet(argNum(turns, `${API}.twist turns`, 0.1, 10)),
  grind: (t) => shop.billet.grind(mm(t, 'grind thickness', 0.5, 100)), etch: (m) => shop.billet.etch(argNum(m, `${API}.etch minutes`, 0, 240)),
  place: (id = BL.place) => { oneOf(id, ['face', 'horn'], `${API}.place`); if (id !== BL.place) { setPlace(id); BL.fade = 1; } return BL.place; },
  hornD: (d = S.hornD) => { S.hornD = argNum(d, `${API}.hornD [mm]`, 16, 52); return S.hornD; }, slide: (d = 0) => { slideBillet(argNum(d, `${API}.slide [m]`, -0.5, 0.5)); return BL.place === 'horn' ? BL.hx : BL.slide; },
  grindFace: (side, d) => shop.billet.grindFace(oneOf(side, ['top', 'bottom'], `${API}.grindFace side`), mm(d, 'grindFace depth', 0, 20)), grindSide: (side, d) => shop.billet.grindSide(oneOf(side, [1, -1], `${API}.grindSide side`), mm(d, 'grindSide depth', 0, 20)), grindEnd: (end, d) => shop.billet.grindEnd(oneOf(end, [1, -1], `${API}.grindEnd end`), mm(d, 'grindEnd depth', 0, 50)),
  grindBevel(o = {}) { if (!isObj(o)) throw new Error(`${API}.grindBevel: an object { side, angle, te, faces }`); const q = { side: S.bevelSide, angle: S.bevelAngle, te: S.bevelTe / 1000, faces: S.bevelFaces, ...o }; return shop.billet.grindBevel({ side: oneOf(q.side, [1, -1], `${API}.grindBevel side`), angle: argNum(q.angle, `${API}.grindBevel angle`, 5, 45), te: mm(q.te, 'grindBevel edge', 0.05, 3), faces: oneOf(q.faces, ['both', 'top', 'bottom'], `${API}.grindBevel faces`) }); },
  inspect: () => shop.billet.inspect(), flux: () => shop.billet.flux(), temper: (m) => temper(argNum(m, `${API}.temper minutes`, 1, 240)),
  dip: (d) => { BL.dip = argNum(d, `${API}.dip [m]`, 0, 0.3); return BL.dip; }, depth: (d) => { BL.depth = argNum(d, `${API}.depth [m]`, 0, 0.35); return BL.depth; }, newBillet: () => newBillet(),
  pause(on = true) { running = !argBool(on, `${API}.pause`); return on; }, frame: (d = 1 / 30) => frame(performance.now(), argNum(d, `${API}.frame dt`, 0, 1)),
  objects: () => ({ scene, camera, billet: shop.billet, view: shop.view, anvil, forge, hammer: shop.hammer, tongs, arms, renderOnce: (cam) => look.render(scene, cam || camera) }),
};

buildHammer(); newBillet(); bar(); shop.ui.steel();
// pierwsza klatka: kęs na kowadle, zimny
camera.updateMatrixWorld(); placeCamera(0); forge.group.updateMatrixWorld(true);
forgeLight.position.copy(forge.mouth).applyMatrix4(forge.group.matrixWorld).add(new THREE.Vector3(-0.01, 0, 0));   // 1 cm w głąb otworu: światło wychodzi z komory, czoło pieca (w płaszczyźnie otworu) nie jest nim oświetlone
placeBillet(0); shop.view.update(true);
renderer.compileAsync(scene, camera).catch(() => {}).finally(() => { if (window.LabLoad && window.LabLoad.done) window.LabLoad.done(); });
(function defaultWindows() {
  const W = window.LabWindows; if (!W || !W.list().length) { setTimeout(defaultWindows, 50); return; }
  const K = 'gameLab.forge.windows.v1'; let done = false; try { done = !!localStorage.getItem(K); } catch { /* prywatny tryb */ }
  if (done) return;
  for (const w of ['info', 'perf']) W.show(w, false);
  W.show('steel', true); W.show('billet', true);
  try { localStorage.setItem(K, '1'); } catch { /* prywatny tryb */ }
})();
requestAnimationFrame(loop);
