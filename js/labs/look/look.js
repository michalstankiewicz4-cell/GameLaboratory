// Look Lab: ORP Błyskawica on the WaterKit sea under the SkyKit sky, with ShipKit's procedural ageing and the
// LookPipeline camera look. Every effect has a switch or slider, the clean look can be compared on the left, and
// "Measure the cost" switches the effects off one by one while timing the frame.
import { toNum, num, int, own, isObj } from '../shared/args.js';
import * as THREE from '../../../vendor/three/three.module.js';
import { buildShip, SHIPS } from '../../models/ships-sea/index.js';
import { bakeWear, ageMaterials, ageUniforms } from '../../models/ships-sea/ageing.js';
import { WEATHER, sunAt } from '../../envs/sky/skykit.js';
import { rainUniforms, rainMesh, lightning } from '../../envs/sky/rainkit.js';
import { navLights, gunFlashes, signalLamp } from '../../models/ships-sea/lights.js';
import { heightAt, LOOKS } from '../../envs/water/waterkit.js';
import { createStage } from '../../scene/stage.js';
import { listAssets, getAsset, saveAsset, removeAsset, onAssetsChange } from '../../scene/assets.js';
import { attachWeatherCycle } from '../shared/weather-cycle-ui.js';
import { weatherWindow } from './weather-window.js';
import { cycloneWindow } from './cyclone-window.js';
import { conditionsWindow } from '../shared/conditions-window.js';
import { CONDITIONS_RANGE } from '../../envs/conditions.js';
import { CATEGORIES } from '../../envs/sky/cyclone.js';
import { LookPipeline, AutoResolution, LOOK_PRESETS, LOOK_DEFAULTS } from '../../render/sea/look.js';
import { createOrbit } from '../shared/orbit.js';
import { fitTo } from '../shared/view.js';   // widok w wolnym środku (js/labs/shared/view.js)
import { onGestureEnd } from '../../core/gesture.js';
import { runMeasure } from '../shared/measure.js';
import { mergeKnown, domLimit } from '../shared/saved.js';
import { createRenderer } from '../../render/renderer.js';
// the 3D view's box (ui/shell/windows.js, LabView): the free middle between the panels, or the whole window

const $ = (id) => document.getElementById(id);
const el = (tag, props = {}, ...kids) => { const e = document.createElement(tag); Object.assign(e, props); kids.forEach((k) => e.append(k)); return e; };
const KEY = 'gameLab.look.v1';
let saved = null; try { saved = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch { saved = null; }
// zapis wczytany według wartości domyślnych (js/labs/shared/saved.js): grupa (sky, age, look, cam, perf), która nie jest
// obiektem, wraca do domyślnej; liczby w granicach suwaków, wybory z list; pola dodatkowe grupy (np. sky.cycle — swoja
// walidacja) zostają, bez kluczy prototypu
const S_DEF = {
  sky: { weather: 'broken', ...pick(WEATHER.broken), sunEl: 12, sunAz: 235, windSea: true, squalls: true, rainLens: true, time: 15.2, moon: 0.8, lightning: 0, thunder: false, navLights: 'auto' },
  age: Object.fromEntries(Object.entries(ageUniforms()).map(([k, v]) => [k, v.value])),
  look: { ...LOOK_DEFAULTS, ...LOOK_PRESETS.cinematic }, preset: 'cinematic',
  cam: { fov: 40, shake: 0 }, perf: { scale: 1, autoRes: false, aa: true, shadows: true },
};
const S = mergeKnown(S_DEF, saved, domLimit);
const BAD_KEY = new Set(['__proto__', 'constructor', 'prototype']);
if (saved && typeof saved === 'object' && !Array.isArray(saved)) for (const g of ['sky', 'look', 'cam', 'perf']) {
  const v = saved[g]; if (v && typeof v === 'object' && !Array.isArray(v)) for (const k of Object.keys(v)) if (!Object.hasOwn(S[g], k) && !BAD_KEY.has(k)) S[g][k] = v[k];
}
function pick(o) { const r = { ...o }; delete r.label; return r; }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* private mode */ } };

/* ---------------- renderer, sky, light ---------------- */
const renderer = createRenderer({ antialias: false, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
$('view').append(renderer.domElement);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(S.cam.fov, 1, 0.3, 9000);
const look = new LookPipeline(renderer);
// the shared base stage (js/scene/stage.js): the same sky, light, fog and sea as the scene editor
const stage = createStage(renderer, scene, { envEvery: 0.4 });
const { skyU, WU, sun } = stage;
Object.assign(sun.shadow.camera, { left: -65, right: 65, top: 35, bottom: -35, near: 1, far: 420 });

/* ---------------- ship with ageing ---------------- */
const model = buildShip('blyskawica', { detail: 1 });
const shipRoot = new THREE.Group(); shipRoot.add(model.group); scene.add(shipRoot);
const lamps = [], lampOff = new THREE.MeshStandardMaterial({ color: 0xbfc4c0, roughness: 0.12, metalness: 0.6 });
model.group.traverse((o) => { if (o.isMesh && o.material.isMeshBasicMaterial && o.material.color.r > 1) { lamps.push([o, o.material]); o.material = lampOff; } });   // searchlights: off by day, on at night
const bake = bakeWear(model.group);                     // before the lights and shutters are added: they do not age
const nav = navLights(model); model.group.add(nav);
const flashes = gunFlashes(model, scene);
const signal = signalLamp(model);
const fwdLamp = lamps.find(([o]) => { o.geometry.computeBoundingBox(); return o.geometry.boundingBox.max.z > 0; });   // the searchlight that signals
const AU = ageUniforms(); for (const k of Object.keys(AU)) AU[k].value = S.age[k] ?? AU[k].value;
ageMaterials(model.materials, AU);
$('bake').textContent = `Baked occlusion and edges for ${bake.vertices.toLocaleString('en')} vertices in ${bake.ms} ms (voxel grid ${(bake.voxels / 1e6).toFixed(1)} M cells).`;

/* ---------------- sea ---------------- */
stage.setShip(SHIPS.blyskawica.lines, model.beam);   // the hull cut out of the water
// the sea from the wind (fully developed sea), as a "sea" setting of the stage; a cyclone gives the wind that raised the
// sea (seaWind: high seas in the eye) and the spread of wave directions (seaSpread: a confused sea in the eye)
function seaFromWind() {
  const U = Math.max(1.5, S.sky.seaWind ?? S.sky.wind), Hs = Math.min(6.5, 0.0246 * U * U), Lp = Math.min(200, Math.max(10, 0.83 * U * U));
  const look = S.sky.coverage > 0.93 ? LOOKS.storm : S.sky.coverage > 0.75 ? LOOKS.baltic : LOOKS.atlantic;
  stage.setSea({ Hs: S.sky.windSea ? Hs : 1.2, Lp: S.sky.windSea ? Lp : 34, chop: Math.min(0.9, 0.35 + U * 0.025), spread: S.sky.seaSpread ?? 35, n: 12, dir: 30,
    deep: look.deep, scatter: look.scatter, shine: look.shine, ripples: look.ripples, crest: Math.min(1, look.crest + U * 0.015) });
}

/* ---------------- rain ---------------- */
const RU = rainUniforms(), rain = rainMesh(RU); scene.add(rain);
const bolts = lightning(scene);
let rainNow = 0;                                                      // current rain amount (squalls make it come and go)

/* ---------------- weather → light ---------------- */
function updateSky() {
  const K = stage.conditions;
  if (K && K.clock) { const n = K.now.hour, s = K.sun(); Object.assign(S.sky, { time: +n.toFixed(2), sunEl: Math.round(s.sunEl * 10) / 10, sunAz: Math.round(s.sunAz) }); showTime(); } else if (K) K.setHour(S.sky.time);   // zegar stanu środowiska prowadzi godzinę i słońce
  const L = stage.setLight(S.sky);   // sky, sun, ambient, fog, sea light, glitter and the sky environment
  RU.uRainCol.value.copy(L.fog).lerp(new THREE.Color(1, 1, 1), 0.25);
  visKm = L.visKm; dayNow = L.day;
  WU.uLight.value = 0.03 + 0.97 * L.day + 0.04 * S.sky.moon * L.night;
  for (const [o, m] of lamps) o.material = L.night > 0.5 || (signal.sending && fwdLamp && o === fwdLamp[0]) ? m : lampOff;
  nav.setOn(S.sky.navLights === 'on' ? 1 : S.sky.navLights === 'off' ? 0 : 1 - Math.min(1, Math.max(0, (S.sky.sunEl + 1) / 3)));   // auto: from sunset to sunrise
  bolts.S.rate = S.sky.lightning; bolts.S.sound = S.sky.thunder; bolts.S.fogK = L.fogDensity;
  applyLook();
  look.sunVisible = stage.sunSeen;
  seaFromWind();
  WU.uShine.value *= 1 - S.sky.rain * 0.6;                                    // rain roughens the surface: a duller, wider glitter
}
let visKm = 10, dayNow = 1;
function rainFrame(t) {
  const r = S.sky.rain;
  rainNow = r <= 0 ? 0 : S.sky.squalls ? r * Math.min(1, 0.35 + 0.65 * Math.max(0, Math.sin(t * 0.11) * 0.7 + Math.sin(t * 0.047 + 1.3) * 0.5 + 0.35)) : r;
  rain.setRain(rainNow); RU.uRain.value = rainNow; WU.uRain.value = rainNow;
  AU.uRainWet.value = r > 0 ? Math.min(1, 0.45 + r * 0.7) : 0; AU.uRainT.value = t;
  RU.uTimeR.value = t; const w = S.sky.wind * 0.55; RU.uWindR.value.set(w * 0.894, w * 0.447);
  const wetLens = S.sky.rainLens && rainNow > 0;
  if (wetLens) look.set({ droplets: Math.max(S.look.droplets, rainNow * 0.5) }); else if (lensWas) look.set({ droplets: S.look.droplets });
  lensWas = wetLens;
}
let lensWas = false;

/* ---------------- UI ---------------- */
const bindRange = (id, obj, key, fmt, after) => {
  const r = $(id), o = $(id + 'V'); r.value = obj[key];
  const f = () => { obj[key] = +r.value; if (o) o.textContent = fmt(+r.value); if (after) after(); save(); };
  r.addEventListener('input', f); if (o) o.textContent = fmt(+r.value);
  return r;
};
for (const [k, w] of Object.entries(WEATHER)) $('weather').append(el('option', { value: k, textContent: w.label }));
$('weather').append(el('option', { value: 'custom', textContent: 'Custom' }));
$('weather').value = S.sky.weather;
$('weather').onchange = () => { const w = WEATHER[$('weather').value]; if (!w) return; Object.assign(S.sky, pick(w), { weather: $('weather').value }); ['coverage', 'density', 'wind', 'haze', 'rain', 'vis', 'lightning'].forEach((k) => { $(k).value = S.sky[k]; $(k + 'V').textContent = fmtSky[k](S.sky[k]); }); updateSky(); save(); };
const fmtSky = { coverage: (v) => Math.round(v * 100) + '%', density: (v) => Math.round(v * 100) + '%', wind: (v) => v + ' m/s', haze: (v) => Math.round(v * 100) + '%',
  rain: (v) => (v ? Math.round(v * 100) + '%' : 'none'), lightning: (v) => (v ? Math.round(v * 100) + '%' : 'none'), moon: (v) => (v ? Math.round(v * 100) + '%' : 'new moon'), vis: (v) => (v < 1 ? Math.round(v * 1000) + ' m' : v.toFixed(1) + ' km'), sunEl: (v) => v + '°', sunAz: (v) => v + '°' };
for (const k of Object.keys(fmtSky)) if (k !== 'lightning') bindRange(k, S.sky, k, fmtSky[k], () => { if (['coverage', 'density', 'wind', 'haze', 'rain', 'vis'].includes(k)) { S.sky.weather = 'custom'; $('weather').value = 'custom'; } updateSky(); });
// time of day (local solar time, 55° N in late October — the North Atlantic convoy season) sets the sun's height and bearing
const fmtTime = (v) => `${String(Math.floor(v)).padStart(2, '0')}:${String(Math.round((v % 1) * 60) % 60).padStart(2, '0')}`;
function setTime(v) {
  S.sky.time = v; Object.assign(S.sky, sunAt(v)); S.sky.sunEl = Math.round(S.sky.sunEl * 10) / 10; S.sky.sunAz = Math.round(S.sky.sunAz);
  if (stage.conditions) stage.conditions.setHour(v);
  showTime(); updateSky(); save();
}
function showTime() {
  $('time').value = S.sky.time; $('timeV').textContent = fmtTime(S.sky.time);
  for (const k of ['sunEl', 'sunAz']) { $(k).value = S.sky[k]; $(k + 'V').textContent = fmtSky[k](S.sky[k]); }
}
$('time').value = S.sky.time; $('timeV').textContent = fmtTime(S.sky.time);
$('time').addEventListener('input', () => setTime(+$('time').value));
for (const [label, v] of [['Dawn', 6.75], ['Morning', 9], ['Noon', 12], ['Afternoon', 15.2], ['Dusk', 17.25], ['Night', 21.5]]) $('times').append(el('button', { type: 'button', textContent: label, onclick: () => setTime(v) }));
$('lightning').value = S.sky.lightning; $('lightningV').textContent = fmtSky.lightning(S.sky.lightning);
$('lightning').addEventListener('input', () => { S.sky.lightning = +$('lightning').value; $('lightningV').textContent = fmtSky.lightning(S.sky.lightning); bolts.S.rate = S.sky.lightning; save(); });
$('strike').onclick = () => bolts.strikeNow(camera);
$('thunder').addEventListener('change', () => { if ($('thunder').checked) bolts.unlock(); });
// zmienna pogoda (js/envs/sky/weather-cycle.js): przełącznik pod listą pogód, okno „Variable weather”; ustawienia
// w S.sky.cycle (zapisywane z pogodą dla sceny). Liczby pogody idą do suwaków i nieba
const SKY_SLIDERS = ['coverage', 'density', 'wind', 'haze', 'rain', 'vis', 'lightning'];
const showSky = () => SKY_SLIDERS.forEach((k) => { $(k).value = S.sky[k]; const o = $(k + 'V'); if (o) o.textContent = fmtSky[k](S.sky[k]); });
const { on: cycleOn0, ...cycleOpts0 } = S.sky.cycle || {};
const wc = attachWeatherCycle({ select: $('weather'), every: 0.25, opts: cycleOpts0,
  apply: (p) => { const { weather, ...num } = p; Object.assign(S.sky, num, { weather }); bolts.S.rate = S.sky.lightning; showSky(); if (typeof showTw === 'function') showTw(); updateSky(); } });
wc.cycle.set(cycleOpts0);
wc.setOn(!!cycleOn0);
const keepOn = () => { S.sky.cycle = { ...(S.sky.cycle || {}), on: wc.on }; save(); };
// tornado zmiennej pogody (bez pola on) gaśnie z nią; tornado ustawione ręcznie zostaje
$('weather').addEventListener('change', () => { if (S.sky.tornado && S.sky.tornado.on == null) { S.sky.tornado = null; showTw(); updateSky(); } keepOn(); });
wc.onChange(() => { if (!(S.sky.cycle && S.sky.cycle.on)) keepOn(); });
const wcWin = weatherWindow({ wc, get: () => S.sky.cycle, set: (c) => { S.sky.cycle = { ...c, on: wc.on }; save(); } });
// ruszenie suwaka pogody wyłącza zmienną pogodę (zostaje to, co ustawione ręcznie)
SKY_SLIDERS.forEach((k) => $(k).addEventListener('input', () => { if (wc.on) { wc.setOn(false, true); keepOn(); } if (cyWin.on) cyWin.setOn(false); }));
// cyklon (js/envs/sky/cyclone.js, okno Cyclone): liczby pogody z położenia sceny względem środka; włączony wyłącza
// zmienną pogodę, a wybór pogody z listy, ruszenie suwaka pogody albo włączenie zmiennej pogody — wyłącza cyklon
const cyWin = cycloneWindow({
  get: () => S.sky.cyclone, set: (c) => { S.sky.cyclone = c; save(); },
  apply: (p) => {
    // trąba z pogody (bez pola on) gaśnie razem z trąbami cyklonu; ustawiona ręcznie zostaje
    const drop = () => { if (S.sky.tornado && S.sky.tornado.on == null) S.sky.tornado = null; };
    if (!p) { S.sky.windDir = S.sky.seaWind = S.sky.seaSpread = null; drop(); showTw(); updateSky(); return; }
    const { weather, windDir, cyclone, tornado, ...num } = p;
    Object.assign(S.sky, num, { weather, windDir, cyclone: { ...cyclone, on: true } }); $('weather').value = weather;   // lista: najbliższa pogoda
    if (cyclone.spouts) S.sky.tornado = tornado; else drop();
    bolts.S.rate = S.sky.lightning; showSky(); showTw(); updateSky();
  },
  stopOthers: () => { if (wc.on) { wc.setOn(false, true); keepOn(); } },
});
$('weather').addEventListener('change', (e) => { if (e.isTrusted && cyWin.on) cyWin.setOn(false); });
wc.onChange(() => { if (wc.on && cyWin.on) cyWin.setOn(false); });
// dla AI: LookApi.weatherCycle — włącz / wyłącz, ustawienia, pogoda teraz, nadchodzące
window.LookApi = {
  weatherCycle: {
    on: (b = true) => { wc.setOn(b); keepOn(); return wc.on; },
    set: (o) => { if (o != null && !isObj(o)) throw new Error('weatherCycle.set: an object of settings'); const { on, ...opts } = o || {}; S.sky.cycle = { ...wc.cycle.opts, ...opts, on: wc.on }; wc.cycle.set(S.sky.cycle); if (on != null) wc.setOn(on); keepOn(); wcWin.fill(); return wc.cycle.opts; },
    force: (id, seconds) => { own(WEATHER, id, 'weatherCycle.force: weather'); if (seconds != null) seconds = num(seconds, 'weatherCycle.force: seconds', 1, 36000); if (!wc.on) wc.setOn(true); const n = wc.cycle.force(id, seconds); wc.push(); keepOn(); return n; },
    speed: (k) => { if (k != null) { k = toNum(k); if (!(Number.isFinite(k) && k >= 0 && k <= 1000)) throw new Error('speed: 0–1000'); wc.speed = k; } return wc.speed; },
    get now() { return wc.cycle.now; }, get params() { return wc.cycle.params; }, upcoming: (n = 6) => wc.cycle.upcoming(int(n, 'upcoming: count', 1, 100)),
    weathers: Object.keys(WEATHER),
  },
};
// dla AI: LookApi.cyclone — włącz / wyłącz, ustawienia (siła, oko, gdzie jest scena, wędrówka, półkula, trąby), stan teraz
window.LookApi.cyclone = {
  on: (b = true) => { cyWin.setOn(b); return cyWin.on; },
  set: (o) => { if (!isObj(o)) throw new Error('cyclone.set: an object of settings'); return cyWin.set(o); },
  speed: (k) => { if (k != null) { k = toNum(k); if (!(Number.isFinite(k) && k >= 0 && k <= 1000)) throw new Error('speed: 0–1000'); cyWin.speed = k; } return cyWin.speed; },
  get at() { const { r, x, zone, vmax, wind, dir, rain, band } = cyWin.cyclone.at; return { zone, r, x, vmax, wind, dir, rain, band }; },
  get params() { return cyWin.cyclone.params; }, get opts() { return { ...cyWin.cyclone.opts, on: cyWin.on }; },
  categories: CATEGORIES,
};
// stan środowiska (js/envs/conditions.js, okno Ground and season): temperatura, wilgotność, śnieg i pora roku z pogody
const cnWin = conditionsWindow({ stage, get: () => S.sky.conditions, set: (c) => { S.sky.conditions = c; save(); }, hour: () => S.sky.time, light: () => updateSky(), note: 'This lab has only the sea: wet ground, puddles and snow are seen in the land lab and in scenes with land. Saved with the weather for the scene editor.' });
// dla AI: LookApi.conditions — włącz / wyłącz, ustawienia, stan teraz i na wysokości y [m], od nowa
window.LookApi.conditions = {
  on: (b = true) => cnWin.change({ on: !!b }).on,
  set: (o) => {
    if (!isObj(o)) throw new Error('conditions.set: an object of settings');
    const r = {};
    for (const k of Object.keys(o)) {
      if (k === 'on' || k === 'clock') r[k] = !!o[k];
      else if (Object.hasOwn(CONDITIONS_RANGE, k)) r[k] = num(o[k], `conditions.set: ${k}`, ...CONDITIONS_RANGE[k]);
      else throw new Error(`conditions.set: on, clock, ${Object.keys(CONDITIONS_RANGE).join(', ')}`);
    }
    return cnWin.change(r);
  },
  at: (y = 0) => { const h = num(y, 'conditions.at: height', -500, 9000); return cnWin.state ? cnWin.state.at(h) : null; },
  reset: () => cnWin.reset(), get now() { return cnWin.state ? cnWin.state.now : null; }, get opts() { return cnWin.opts; },
};
// pogoda i światło jako zasób dla edytora sceny (js/scene/assets.js, rodzaj „weather”)
const WX_KEYS = ['weather', 'coverage', 'density', 'scale', 'haze', 'wind', 'rain', 'vis', 'lightning', 'time', 'sunEl', 'sunAz', 'moon'];
function fillWx(sel) {
  const names = listAssets('weather');
  $('wxList').replaceChildren(...(names.length ? names.map((n) => el('option', { value: n, textContent: n })) : [el('option', { value: '', textContent: '(none yet)' })]));
  if (sel && names.includes(sel)) $('wxList').value = sel;
  $('wxLoad').disabled = $('wxDel').disabled = !names.length;
}
$('wxSave').onclick = () => {
  const n = $('wxName').value.trim(); if (!n) { $('wxNote').textContent = 'Give the weather a name first.'; return; }
  const ok = saveAsset('weather', n, { ...S.sky, cycle: { ...wc.cycle.opts, on: wc.on } });
  $('wxNote').textContent = ok ? `Saved "${n}". The scene editor offers it in Environment → Light.` : 'The browser did not let me save.';
  fillWx(n);
};
$('wxLoad').onclick = () => {
  const n = $('wxList').value, a = n && getAsset('weather', n); if (!a) return;
  Object.assign(S.sky, a); $('weather').value = WEATHER[S.sky.weather] ? S.sky.weather : 'custom';
  for (const k of WX_KEYS) if ($(k) && k !== 'weather') { $(k).value = S.sky[k]; const o = $(k + 'V'); if (o) o.textContent = k === 'time' ? fmtTime(S.sky[k]) : fmtSky[k] ? fmtSky[k](S.sky[k]) : S.sky[k]; }
  // przełączniki i lista świateł nawigacyjnych z zapisu (S.sky); brak cyklu albo cyklonu w zapisie — tryb wyłączony
  for (const k of ['squalls', 'rainLens', 'thunder', 'windSea']) if (k in a) $(k).checked = !!S.sky[k];
  if ('navLights' in a) $('navLights').value = S.sky.navLights;
  if (a.cycle) { const { on, ...o } = a.cycle; wc.cycle.set(o); wc.setOn(!!on); wcWin.fill(); } else if (wc.on) { wc.setOn(false); wcWin.fill(); }
  if (a.cyclone) { cyWin.cyclone.set(a.cyclone); cyWin.setOn(!!a.cyclone.on); cyWin.fill(); }
  else { if (S.sky.cyclone) S.sky.cyclone = { ...S.sky.cyclone, on: false }; if (cyWin.on) cyWin.setOn(false); cyWin.fill(); }
  S.sky.conditions = a.conditions || { ...(S.sky.conditions || {}), on: false }; cnWin.fill();
  if ('windSea' in a) seaFromWind(); applyLook();
  bolts.S.rate = S.sky.lightning; $('wxName').value = n; showTw(); updateSky(); save();
  $('wxNote').textContent = `Loaded "${n}".`;
};
$('wxDel').onclick = () => { const n = $('wxList').value; if (!n) return; if (!removeAsset('weather', n)) { $('wxNote').textContent = 'Not deleted: the browser did not let me save (storage full or blocked).'; return; } fillWx(); $('wxNote').textContent = `Deleted "${n}".`; };
fillWx(); onAssetsChange(() => fillWx($('wxList').value));
$('navLights').value = S.sky.navLights; $('navLights').onchange = () => { S.sky.navLights = $('navLights').value; updateSky(); save(); };
// broadside: main guns trained to one side within their arcs, a little elevation, then all fire together
function trainTo(side) {
  for (const m of model.mounts) {
    if (m.aa || m.torp) continue;
    const want = side * Math.PI / 2 - m.yaw0, d = Math.atan2(Math.sin(want), Math.cos(want)), lim = (m.arc || 150) * Math.PI / 180;
    m.train.rotation.y = Math.max(-lim, Math.min(lim, d));
    for (const g of m.guns) g.rotation.x = -0.1;
  }
}
const salvo = () => { trainTo(S.salvoSide || 1); flashes.fire(); window.__lookSalvos = (window.__lookSalvos || 0) + 1; };
$('salvo').onclick = salvo;
$('signal').onclick = () => {
  if (signal.sending) { signal.stop(); $('signal').classList.remove('on'); } else { signal.send('SOS'); $('signal').classList.add('on'); }
  updateSky();
};
$('side').onchange = () => { S.salvoSide = +$('side').value; trainTo(S.salvoSide); };
addEventListener('keydown', (e) => { if (e.code === 'KeyF' && !e.target.closest('input,select')) salvo(); });
for (const k of ['squalls', 'rainLens', 'thunder']) { $(k).checked = !!S.sky[k]; $(k).onchange = () => { S.sky[k] = $(k).checked; applyLook(); save(); }; }
$('windSea').checked = S.sky.windSea; $('windSea').onchange = () => { S.sky.windSea = $('windSea').checked; seaFromWind(); save(); };
// trąba powietrzna / tornado (js/envs/sky/tornado.js): pole tornado pogody — { on, strength, kind }; scena bazowa je stawia
const twFmt = (v) => { const V = 18 + 82 * v; return `${Math.round(V)} m/s${v < 0.3 ? ' · weak' : v < 0.65 ? ' · strong' : ' · violent'}`; };
function showTw() {
  const t = S.sky.tornado || { on: false, strength: 0.5, kind: 'auto' };
  $('twOn').checked = !!t.on || (t.on == null && t.strength > 0); $('twStrength').value = t.strength ?? 0.5; $('twStrengthV').textContent = twFmt(+$('twStrength').value); $('twKind').value = t.kind || 'auto';
}
function setTw() { S.sky.tornado = { on: $('twOn').checked, strength: +$('twStrength').value, kind: $('twKind').value }; $('twStrengthV').textContent = twFmt(S.sky.tornado.strength); updateSky(); save(); }
['twOn', 'twKind'].forEach((k) => { $(k).onchange = setTw; }); $('twStrength').addEventListener('input', setTw);
showTw();
for (const k of Object.keys(AU)) if ($(k)) bindRange(k, S.age, k, (v) => v.toFixed(2), () => { AU[k].value = S.age[k]; });

const LOOK_SLIDERS = [['exposure', 'Exposure', 0.3, 2.5, 0.05], ['autoTarget', 'Auto exposure target', 0.08, 0.5, 0.01], ['contrast', 'Contrast', 0.7, 1.5, 0.01], ['saturation', 'Saturation', 0, 1.6, 0.01], ['vibrance', 'Vibrance', -1, 1, 0.01],
  ['temperature', 'Temperature', -0.5, 0.5, 0.01], ['tint', 'Tint', -0.3, 0.3, 0.01], ['bloom', 'Glow', 0, 2, 0.05], ['vignette', 'Vignette', 0, 1, 0.01], ['grain', 'Grain', 0, 1, 0.01],
  ['ca', 'Chromatic aberration', 0, 1, 0.01], ['distortion', 'Lens distortion', 0, 1, 0.01], ['droplets', 'Water on the lens', 0, 1, 0.01], ['dirt', 'Lens dirt', 0, 1, 0.01], ['glare', 'Sun glare', 0, 1.5, 0.01], ['sharpen', 'Sharpen', 0, 1, 0.01]];
for (const [k, label, mn, mx, st] of LOOK_SLIDERS) {
  const r = el('input', { type: 'range', id: 'L_' + k, min: mn, max: mx, step: st }), o = el('output', { id: 'L_' + k + 'V' });
  $('sliders').append(el('div', { className: 'row' }, el('span', { textContent: label }), r, o));
  r.addEventListener('input', () => { S.look[k] = +r.value; o.textContent = (+r.value).toFixed(2); S.preset = 'custom'; markPreset(); applyLook(); save(); });
}
function fillLook() {
  for (const [k] of LOOK_SLIDERS) { $('L_' + k).value = S.look[k]; $('L_' + k + 'V').textContent = (+S.look[k]).toFixed(2); }
  $('tone').value = String(S.look.tone); $('autoExposure').checked = !!S.look.autoExposure;
}
$('tone').onchange = () => { S.look.tone = +$('tone').value; S.preset = 'custom'; markPreset(); applyLook(); save(); };
$('autoExposure').onchange = () => { S.look.autoExposure = $('autoExposure').checked ? 1 : 0; S.preset = 'custom'; markPreset(); applyLook(); save(); };
for (const [k, p] of Object.entries(LOOK_PRESETS)) $('presets').append(el('button', { type: 'button', textContent: p.label, onclick: () => { S.look = pick(p); S.preset = k; fillLook(); markPreset(); applyLook(); save(); } }));
function markPreset() { [...$('presets').children].forEach((b, i) => b.classList.toggle('on', Object.keys(LOOK_PRESETS)[i] === S.preset)); }
// eye adaptation: with manual exposure, dusk and night are brightened as the eye would (auto exposure does it by itself)
function applyLook() {
  const adapt = S.look.autoExposure ? 1 : 1 + 2.6 * (1 - dayNow);
  look.set({ ...S.look, exposure: S.look.exposure * adapt }, 'A'); look.set({ ...LOOK_DEFAULTS, exposure: S.look.exposure * adapt }, 'B');
}
const splitR = $('splitX');
$('splitOn').onchange = () => { $('split').hidden = !$('splitOn').checked; };
splitR.addEventListener('input', () => { $('splitXV').textContent = Math.round(+splitR.value * 100) + '%'; }); $('splitXV').textContent = '50%';

bindRange('fov', S.cam, 'fov', (v) => v + '°', () => { camera.fov = S.cam.fov; camera.updateProjectionMatrix(); });
bindRange('shake', S.cam, 'shake', (v) => v.toFixed(2));
bindRange('scale', S.perf, 'scale', (v) => Math.round(v * 100) + '%', () => look.setScale(S.perf.scale));
$('autoRes').checked = S.perf.autoRes; $('autoRes').onchange = () => { S.perf.autoRes = $('autoRes').checked; save(); };
$('aa').checked = S.perf.aa; $('aa').onchange = () => { S.perf.aa = $('aa').checked; look.setAA(S.perf.aa); save(); };
$('shadows').checked = S.perf.shadows; $('shadows').onchange = () => { S.perf.shadows = $('shadows').checked; sun.castShadow = S.perf.shadows; save(); };
$('copy').onclick = async () => { try { await navigator.clipboard.writeText(JSON.stringify(S, null, 1)); $('copied').textContent = 'Copied. Paste it into the chat to keep this look.'; } catch { $('copied').textContent = 'Clipboard blocked by the browser.'; } };
addEventListener('keydown', (e) => { if (e.code === 'KeyH' && !e.target.closest('input,select')) document.querySelectorAll('[data-window]').forEach((p) => p.classList.toggle('hidden-panel')); });

/* ---------------- camera ---------------- */
const orbit = createOrbit({ target: new THREE.Vector3(0, 5, 4), dist: 135, yaw: 0.72, pitch: 0.05, want: null , pitchMin: -0.05, pitchMax: 1.45, distMin: 4, distMax: 2500, rot: 0.005, tilt: 0.004, zoom: 0.0011 });
const CAMS = [['From the escort', [0, 5, 4], 135, 0.72, 0.04, 40], ['Bow wave', [5, 2, 42], 32, 1.15, 0.08, 45], ['Rusty side', [0, 3, -10], 34, 1.45, 0.1, 42],
  ['Deck aft', [0, 6, -40], 22, 2.7, 0.35, 55], ['High', [0, 3, 0], 210, 0.9, 0.5, 38], ['Bodycam', [0, 4, 8], 95, 0.6, 0.02, 78]];
for (const [label, t, d, yaw, pitch, fov] of CAMS) $('cams').append(el('button', { type: 'button', textContent: label, onclick: () => {
  orbit.want = { target: new THREE.Vector3(...t), dist: d, yaw, pitch }; S.cam.fov = fov; $('fov').value = fov; $('fovV').textContent = fov + '°'; camera.fov = fov; camera.updateProjectionMatrix();
  if (label === 'Bodycam') { S.look = pick(LOOK_PRESETS.bodycam); S.preset = 'bodycam'; S.cam.shake = 0.5; $('shake').value = 0.5; $('shakeV').textContent = '0.50'; fillLook(); markPreset(); applyLook(); }
} }));
let drag = null;
const cv = renderer.domElement;
cv.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, y: e.clientY, b: e.button }; cv.setPointerCapture(e.pointerId); orbit.want = null; });
onGestureEnd(cv, () => { drag = null; });   // koniec gestu także przy anulowaniu
cv.addEventListener('contextmenu', (e) => e.preventDefault());
cv.addEventListener('pointermove', (e) => {
  if (!drag) return;
  const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY;
  if (drag.b) { const k = orbit.dist * 0.0012, r = new THREE.Vector3().setFromMatrixColumn(camera.matrix, 0), u = new THREE.Vector3().setFromMatrixColumn(camera.matrix, 1); orbit.target.addScaledVector(r, -dx * k).addScaledVector(u, dy * k); }
  else { orbit.rotate(dx, dy); }
});
cv.addEventListener('wheel', (e) => { e.preventDefault(); orbit.zoomBy(e.deltaY); orbit.want = null; }, { passive: false });

/* ---------------- measuring ---------------- */
const frameLog = [];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function measure(ms = 2200) { await sleep(600); frameLog.length = 0; await sleep(ms); return frameLog.reduce((s, x) => s + x, 0) / Math.max(1, frameLog.length); }
$('measure').onclick = () => { const keep = JSON.parse(JSON.stringify(S)); return runMeasure({ button: $('measure'), undo: () => restore() }, async () => {
  const tests = [
    ['Ageing', () => { AU.uAge.value = 0; AU.uAO.value = 0; }], ['Clouds', () => { S.sky.coverage = 0; updateSky(); }], ['Rain', () => { S.sky.rain = 0; updateSky(); }], ['Lightning', () => { bolts.S.rate = 0; }],
    ['Glow + lens dirt', () => { look.set({ bloom: 0, dirt: 0 }); }], ['Water on the lens', () => { look.set({ droplets: 0 }); }],
    ['Distortion + aberration', () => { look.set({ distortion: 0, ca: 0 }); }], ['Sun glare', () => { look.set({ glare: 0 }); }], ['Sharpen', () => { look.set({ sharpen: 0 }); }],
    ['Automatic exposure', () => { look.set({ autoExposure: 0 }); }], ['Shadows', () => { sun.castShadow = false; }], ['Anti-aliasing', () => { look.setAA(false); }],
  ];
  $('costs').replaceChildren(el('tr', {}, el('td', { textContent: 'measuring…' }), el('td', {})));
  const base = await measure();
  const rows = [el('tr', {}, el('td', { textContent: 'Everything on' }), el('td', { textContent: `${base.toFixed(1)} ms · ${(1000 / base).toFixed(0)} fps` }))];
  for (const [name, off] of tests) { off(); const t = await measure(); restore(); rows.push(el('tr', {}, el('td', { textContent: name + ' off' }), el('td', { textContent: `${t.toFixed(1)} ms · saves ${(base - t).toFixed(1)} ms` }))); $('costs').replaceChildren(...rows); }
  window.__lookCosts = rows.map((r) => [...r.children].map((c) => c.textContent));
}).catch((e) => { if (window.LabLog) window.LabLog.add('error', 'measure: ' + e.message); });
  function restore() { Object.assign(S.look, keep.look); for (const k of Object.keys(AU)) AU[k].value = keep.age[k]; Object.assign(S.sky, keep.sky); updateSky(); applyLook(); sun.castShadow = keep.perf.shadows; look.setAA(keep.perf.aa); }
};

/* ---------------- loop ---------------- */
const autoRes = new AutoResolution();
function resize() { fitTo(renderer, camera, look); }
addEventListener('resize', resize);
let last = performance.now(), simT = 0, shift = 0, statT = last;
const motion = { h: 0, p: 0, r: 0, vh: 0, vp: 0, vr: 0 };
function frame(now) {
  const dtMs = Math.max(0, now - last), dt = Math.min(0.05, dtMs / 1000); last = now; frameLog.push(dtMs); if (frameLog.length > 2000) frameLog.splice(0, 1000);
  cnWin.frame(dt);
  stage.wind = S.sky.wind; simT = stage.tick(dt); shift = stage.shift;   // waves, clouds drifting with the wind
  rainFrame(simT);
  // lightning and gun flashes: light the sky, the sea and the ship for a moment
  bolts.S.sound = S.sky.thunder; const lb = bolts.update(dt, camera);
  if (lb.dir) skyU.uSkyBolt.value.set(lb.dir.x, lb.dir.y, lb.dir.z, lb.I * 1.6); else skyU.uSkyBolt.value.w = 0;
  signal.update(dt, camera, 1 - dayNow * 0.85);
  const fp = flashes.update(dt);
  if (fp > 0) WU.uFlash.value.set(flashes.light.position.x, flashes.light.position.y, flashes.light.position.z, fp * 0.002);
  else if (lb.I > 0 && lb.at) WU.uFlash.value.set(lb.at.x, 600, lb.at.z, lb.I * 4e4); else WU.uFlash.value.w = 0;
  // ship on the waves (heave, pitch, roll as damped springs)
  const hb = heightAt(stage.waves, 0, 40, simT, shift), hs = heightAt(stage.waves, 0, -40, simT, shift), hp = heightAt(stage.waves, -4.5, 0, simT, shift), hst = heightAt(stage.waves, 4.5, 0, simT, shift);
  const sp = (x, v, tg, T, z) => { const w = 2 * Math.PI / T, a = w * w * (tg - x) - 2 * z * w * v; return [x + (v + a * dt) * dt, v + a * dt]; };
  [motion.h, motion.vh] = sp(motion.h, motion.vh, (hb + hs + hp + hst) / 4 - 0.05, 5.5, 0.55);
  [motion.p, motion.vp] = sp(motion.p, motion.vp, Math.atan((hb - hs) / 80), 4.8, 0.5);
  [motion.r, motion.vr] = sp(motion.r, motion.vr, Math.atan((hst - hp) / 9) * 1.3, 8.5, 0.12);
  shipRoot.position.y = motion.h; shipRoot.rotation.set(-motion.p, 0, motion.r);
  if (orbit.want) {
    const k = 1 - Math.exp(-dt * 4), w = orbit.want;
    orbit.target.lerp(w.target, k); orbit.dist += (w.dist - orbit.dist) * k;
    orbit.yaw += Math.atan2(Math.sin(w.yaw - orbit.yaw), Math.cos(w.yaw - orbit.yaw)) * k; orbit.pitch += (w.pitch - orbit.pitch) * k;
    if (orbit.target.distanceTo(w.target) < 0.05 && Math.abs(w.dist - orbit.dist) < 0.05) orbit.want = null;
  }
  orbit.position(camera);
  const minY = heightAt(stage.waves, camera.position.x, camera.position.z, simT, shift) + 1.2; if (camera.position.y < minY) camera.position.y = minY;
  camera.lookAt(orbit.target);
  if (S.cam.shake > 0) {                                     // hand-held: slow sway plus a little jitter, as with a camera held on a rolling deck
    const s = S.cam.shake, t = simT;
    camera.rotateX((Math.sin(t * 0.9) * 0.6 + Math.sin(t * 2.3 + 1.3) * 0.3 + Math.sin(t * 13.0) * 0.04) * 0.012 * s);
    camera.rotateY((Math.sin(t * 0.7 + 0.5) * 0.6 + Math.sin(t * 1.9) * 0.3 + Math.sin(t * 11.0 + 2.0) * 0.04) * 0.012 * s);
    camera.rotateZ(Math.sin(t * 0.5) * 0.02 * s);
  }
  stage.follow(camera);
  if (S.perf.autoRes) { const s = autoRes.update(dtMs); if (s !== look.scale) { look.setScale(s); $('scale').value = s; $('scaleV').textContent = Math.round(s * 100) + '%'; } }
  look.split = $('splitOn').checked ? +splitR.value : 0;
  if (look.split) $('split').style.left = (look.split * 100) + '%';
  look.sun(camera, skyU.uSkySun.value);
  window.LabPerf.begin(renderer);
  look.render(scene, camera);
  window.LabPerf.end(renderer);   // the Performance window and the bottom bar (ui/shell/labwin.js)
  if (now - statT > 500) {
    statT = now;
    $('lookNow').replaceChildren(el('span', { textContent: 'Render scale' }), el('b', { textContent: Math.round(look.scale * 100) + '%' }), el('span', { textContent: 'Visibility' }), el('b', { textContent: visKm < 1 ? Math.round(visKm * 1000) + ' m' : visKm.toFixed(1) + ' km' }), el('span', { textContent: 'Wave height' }), el('b', { textContent: (S.sky.windSea ? Math.min(6.5, 0.0246 * Math.max(1.5, S.sky.seaWind ?? S.sky.wind) ** 2) : 1.2).toFixed(1) + ' m' }));
  }
  requestAnimationFrame(frame);
}

fillLook(); markPreset(); applyLook(); updateSky(); look.setScale(S.perf.scale); look.setAA(S.perf.aa); sun.castShadow = S.perf.shadows; camera.fov = S.cam.fov; resize();
$('status').textContent = 'ORP Błyskawica · procedural ageing · sky, rain and fog · camera look';
window.__look = { S, AU, RU, WU, rain, bolts, flashes, nav, salvo, signal, look, orbit, camera, scene, updateSky, applyLook, fillLook };
requestAnimationFrame(frame);
