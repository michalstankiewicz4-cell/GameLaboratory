// The bodies lab's own script (bodies.html): its scene and panels, wired to the kits'
// public APIs. Moved out of the page (2026-10-03) so the page is markup and styles.
/* =======================================================================
   THE LAB — the page's own script.
   Uses BodyKit's public API exclusively.
   ======================================================================= */
// the 3D view's box (ui/shell/windows.js, LabView): the free middle between the panels, or the whole window
import { listAssets, getAsset, saveAsset, removeAsset, onAssetsChange } from "../../scene/assets.js";
import { viewSize as VS } from '../shared/view.js';   // widok w wolnym środku (js/labs/shared/view.js)
import { createRenderer } from '../../render/renderer.js';

(() => {
"use strict";

const makeGlow = LabKit.makeGlow;

// =====================================================================
// Renderer, scene, camera, controls
// =====================================================================
const view = document.getElementById("viewCanvas");
const renderer = createRenderer({ canvas: view, antialias: true });
renderer.setSize(VS().w, VS().h, false);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.1;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(36, VS().w / VS().h, 0.05, 500);
camera.position.set(0.6, 0.9, 4.4);
const controls = new THREE.OrbitControls(camera, view);
controls.enableDamping = true;
controls.dampingFactor = 0.06;
controls.minDistance = 1.4;
controls.maxDistance = 90;
controls.autoRotate = true;
controls.autoRotateSpeed = 0.35;

// The backdrop is the game's own sky (BodyKit's SKY group, kind "sky"):
// what you see behind a body here is what the game shows. Hidden while
// the SKY tab edits a sky of its own.
const gameSky = BodyKit.GAME_KINDS.sky;
const backdrop = BodyKit.buildBody(gameSky.groupId, gameSky.bodyId, { detail: 1 });
backdrop.setRadius(200);
scene.add(backdrop.group);

// The bodies light themselves from sunDir; the sprite just shows where it is.
const sunDir = new THREE.Vector3(-1, 0.28, 0.5).normalize();
const sun = new THREE.Sprite(new THREE.SpriteMaterial({
  map: makeGlow("rgba(255,255,255,1)", "rgba(255,200,120,0.6)"), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
sun.position.copy(sunDir).multiplyScalar(150);
sun.scale.setScalar(30);
scene.add(sun);

// SHIP LIGHT toggle: a teal point light circling the body (BodyKit's
// opts.lights), with a glow dot to show where it is.
const shipLight = { position: new THREE.Vector3(), color: THREE.srgbColor(0x4fe3c6), intensity: 1.5, distance: 4 };
const shipLights = [shipLight];
const shipLightDot = new THREE.Sprite(new THREE.SpriteMaterial({
  map: makeGlow("rgba(220,255,248,1)", "rgba(79,227,198,0.6)"), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
shipLightDot.visible = false;
scene.add(shipLightDot);

// =====================================================================
// State + body loading
// =====================================================================
const state = { groupIndex: 0, bodyIndex: 0, rotate: true, clouds: true, atmosphere: true, wire: false, shipLight: false, gameBuild: false,
                quality: 3, detail: 1, values: null };
let current = null;
const $ = (id) => document.getElementById(id);
const fmtInt = (n) => Math.round(n).toLocaleString("en-US");

function currentGroup() { return BodyKit.GROUPS[state.groupIndex]; }

function loadBody(keepValues) {
  if (current) { BodyKit.disposeBody(current); current = null; }
  const g = currentGroup(), def = g.bodies[state.bodyIndex];
  $("group").value = String(state.groupIndex); fillBodies();
  $("hudTitle").textContent = def ? def.name + (def.slot != null ? ` · ORBIT ${def.slot}` : "") : g.name;
  $("emptyNote").classList.toggle("hidden", !!def);
  $("bodyStats").classList.toggle("hidden", !def);
  // layer toggles: only the layers this group has, named by the group
  const layers = g.layers || {};
  $("btnClouds").classList.toggle("hidden", !def || !layers.clouds); $("btnAtmo").classList.toggle("hidden", !def || !layers.atmosphere);
  $("btnClouds").textContent = layers.clouds || "CLOUDS"; $("btnAtmo").textContent = layers.atmosphere || "ATMOSPHERE";
  if (!def) { state.values = null; buildParamSliders(); return; }
  backdrop.group.visible = g.id !== gameSky.groupId;       // the SKY tab shows its own sky
  $("skyAssetBox").classList.toggle("hidden", g.id !== gameSky.groupId);   // a sky can be saved for the scene editor
  if (!keepValues || !state.values) state.values = BodyKit.defaultValues(g, def);
  // GAME BUILD: the detail the game uses for this body (the sky is built as is)
  const detail = state.gameBuild && g.id !== gameSky.groupId ? state.detail * BodyKit.GAME_DETAIL_SCALE : state.detail;
  current = BodyKit.buildBody(g.id, def.id, { detail, values: state.values });
  scene.add(current.group);
  current.setOctaves(QUALITY[state.quality].octaves);
  current.setLayers({ clouds: state.clouds, atmosphere: state.atmosphere });
  applyWire();
  if (!keepValues) buildParamSliders();
  refreshModelStats();
  queueMeasure();
}

function applyWire() {
  if (current) current.group.traverse((o) => { if (o.material) o.material.wireframe = state.wire; });
}

// ---- statistics
function row(box, k, v) {
  const r = document.createElement("div"); r.className = "row";
  const a = document.createElement("span"); a.textContent = k;
  const b = document.createElement("b"); b.textContent = v;
  r.append(a, b); box.appendChild(r);
}
function refreshModelStats() {
  if (!current) return;
  const st = BodyKit.modelStats(current.group);
  window.LabPerf.modelRows([["Meshes", st.meshes], ["Triangles", fmtInt(st.triangles)], ["Vertices", fmtInt(st.vertices)],   // ui/shell/labwin.js
    ["Custom shaders", st.shaderCount], ["Noise octaves per pixel", QUALITY[state.quality].octaves], ["Textures", "0 (fully procedural)"]]);
}
let measureTimer = 0;
function queueMeasure() { clearTimeout(measureTimer); measureTimer = setTimeout(measure, 120); }
function measure() {
  if (!current) return;
  const v = state.values, g = currentGroup();
  const box = $("physRows"); box.textContent = "";
  if (g.kmPerSize) {                                     // a body (not the sky)
    const R = g.kmPerSize * v.size, area = 4 * Math.PI * R * R;
    row(box, "Radius", fmtInt(R) + " km");
    row(box, "Surface area", area >= 1e6 ? fmtInt(area / 1e6) + " M km²" : fmtInt(area) + " km²");
  }
  for (const [k, text] of current.describe(renderer)) row(box, k, text);   // the group's own statistics
  if (g.kmPerSize) row(box, "Axial tilt", Math.round(v.tilt) + "°");
}
setInterval(() => { if (current && state.values.cloudDrift > 0) measure(); }, 2000); // clouds drift

// ---- parameter sliders, generated from the group's schema
const paintSlider = LabKit.paintSlider;
function slider(container, p, value, onChange) {
  const wrap = document.createElement("div"); wrap.className = "param";
  const lab = document.createElement("label"); lab.className = "sl";
  const name = document.createElement("span"); name.textContent = p.label;
  const val = document.createElement("b"); val.textContent = p.fmt ? p.fmt(value) : value;
  lab.append(name, val);
  const input = document.createElement("input");
  Object.assign(input, { type: "range", min: p.min, max: p.max, step: p.step, value });
  input.addEventListener("input", () => {
    const x = +input.value; val.textContent = p.fmt ? p.fmt(x) : x; paintSlider(input); onChange(x);
  });
  wrap.append(lab, input); container.appendChild(wrap);
  paintSlider(input);
}
function buildParamSliders() {
  const common = $("commonParams"), own = $("groupParams");
  common.textContent = ""; own.textContent = "";
  const g = currentGroup();
  $("groupParamsHd").textContent = g.name + " PARAMETERS";
  const has = !!state.values;
  $("paramsBody").classList.toggle("hidden", !has);
  $("paramsEmpty").classList.toggle("hidden", has);
  if (!has) return;
  const showCommon = g.common !== false;                 // the sky has no spin/tilt/damage sliders
  $("commonHd").classList.toggle("hidden", !showCommon); common.classList.toggle("hidden", !showCommon);
  const set = (key) => (x) => { state.values[key] = x; current.setValues({ [key]: x }); if (key !== "spin" && key !== "damage") queueMeasure(); };
  if (showCommon) for (const p of BodyKit.COMMON_PARAMS) slider(common, p, state.values[p.key], set(p.key));
  if (g.params.length === 0) {
    const n = document.createElement("div"); n.className = "note"; n.textContent = "No group-specific parameters yet.";
    own.appendChild(n);
  }
  for (const p of g.params) slider(own, p, state.values[p.key], set(p.key));
}

// =====================================================================
// Quality presets (render cost); geometry detail is separate.
// =====================================================================
const dpr = window.devicePixelRatio || 1;
const QUALITY = [
  { name: "LOW",    pr: 0.5 },
  { name: "MEDIUM", pr: 0.75 },
  { name: "HIGH",   pr: 1 },
  { name: "ULTRA",  pr: Math.max(1, Math.min(dpr, 2)) },
  { name: "MAX",    pr: Math.min(Math.max(1, dpr) * 1.5, 3) },
];
QUALITY.forEach((q, i) => { q.octaves = BodyKit.QUALITY_OCTAVES[i]; }); // the game uses the same
function applyQuality(level) {
  const q = QUALITY[level];
  renderer.setPixelRatio(q.pr);
  renderer.setSize(VS().w, VS().h, false);
  if (current) current.setOctaves(q.octaves);
  backdrop.setOctaves(q.octaves);
  $("qVal").textContent = q.name;
  refreshModelStats();
  queueMeasure();
}

// =====================================================================
// HUD wiring
// =====================================================================
// the group and the body: two drop-downs in the lab's top bar (a group may hold several bodies)
const opt = (value, text) => Object.assign(document.createElement("option"), { value, textContent: text });
$("group").replaceChildren(...BodyKit.GROUPS.map((g, i) => opt(String(i), g.name)));
function fillBodies() {
  const g = currentGroup();
  $("body").replaceChildren(...(g.bodies.length ? g.bodies.map((b, i) => opt(String(i), b.name)) : [opt("", "—")]));
  $("body").disabled = g.bodies.length < 2;
  $("body").value = g.bodies.length ? String(state.bodyIndex) : "";
}
$("group").addEventListener("change", () => {
  state.groupIndex = +$("group").value; state.bodyIndex = 0;
  const g = currentGroup();
  controls.target.set(0, 0, 0);   // a panned view comes back to the body
  camera.position.setLength((g.bodies[0] && g.bodies[0].view) || g.view || 4.4);    // frame the group's bodies (a comet's tail is long)
  loadBody(false);
});
$("body").addEventListener("change", () => {
  state.bodyIndex = +$("body").value; loadBody(false);
  const g = currentGroup();
  controls.target.set(0, 0, 0);   // a panned view comes back to the body
  camera.position.setLength(g.bodies[state.bodyIndex].view || g.view || 4.4);   // a body may need more room (rings)
});

const toggle = (id, key, apply) => LabKit.toggle(id, state, key, apply);
toggle("btnRotate", "rotate", (on) => { controls.autoRotate = on; });
toggle("btnClouds", "clouds", (on) => current && current.setLayers({ clouds: on }));
toggle("btnAtmo", "atmosphere", (on) => current && current.setLayers({ atmosphere: on }));
toggle("btnWire", "wire", applyWire);
toggle("btnGameBuild", "gameBuild", () => loadBody(true));
toggle("btnShipLight", "shipLight", (on) => { shipLightDot.visible = on; });

$("btnSeed").addEventListener("click", () => {
  if (!current) return;
  state.values.seed = Math.floor(Math.random() * 100000) / 10;
  current.setValues({ seed: state.values.seed }); queueMeasure();
});
$("btnReset").addEventListener("click", () => loadBody(false));

// The current body as a ready-to-paste entry for the group's `bodies` list
// in js/models/bodies/bodykit.js — the sliders only change this preview, the
// game shows what's in that file. Only values that differ from the
// group's defaults are written (plus the seed); damage is a preview, not
// part of a body.
function bodyEntryText() {
  const g = currentGroup(), def = g.bodies[state.bodyIndex], v = state.values;
  const defaults = BodyKit.defaultValues(g, { values: {} });
  const decimals = (step) => Math.max(0, (String(step).split(".")[1] || "").length);
  const parts = [`seed: ${+v.seed.toFixed(1)}`];
  for (const p of [...BodyKit.COMMON_PARAMS, ...g.params]) {
    if (p.key === "damage") continue;
    const x = +v[p.key].toFixed(decimals(p.step));
    if (x !== +defaults[p.key].toFixed(decimals(p.step))) parts.push(`${p.key}: ${x}`);
  }
  // the body's own values for keys its group shows no slider for (kept as they are)
  const shown = new Set([...BodyKit.COMMON_PARAMS, ...g.params].map((p) => p.key));
  for (const k of Object.keys(def.values || {})) if (k !== "seed" && !shown.has(k)) parts.push(`${k}: ${def.values[k]}`);
  const slot = def.slot != null ? ` slot: ${def.slot},` : "";
  return `{ id: "${def.id}", name: "${def.name}",${slot} values: { ${parts.join(", ")} } },`;
}
function copyText(text) {
  if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(text);
  const ta = document.createElement("textarea");   // fallback (older browsers)
  ta.value = text; document.body.appendChild(ta); ta.select();
  let ok = false; try { ok = document.execCommand("copy"); } catch { ok = false; } ta.remove();
  return ok ? Promise.resolve() : Promise.reject(new Error("copy refused"));   // the button shows the failure, not COPIED ✓
}
$("btnCopy").addEventListener("click", () => {
  if (!current) return;
  const text = bodyEntryText(), b = $("btnCopy");
  console.log(text);
  copyText(text).then(() => { b.textContent = "COPIED ✓"; }, () => { b.textContent = "SEE CONSOLE (F12)"; })
    .then(() => setTimeout(() => { b.textContent = "COPY VALUES"; }, 1600));
});

const qSlider = $("qSlider"), dSlider = $("dSlider");
qSlider.addEventListener("input", () => { state.quality = +qSlider.value; paintSlider(qSlider); applyQuality(state.quality); fx.markCustom(); });

// =====================================================================
// IMAGE EFFECTS (LabKit: the camera look with the space effects): the camera's
// picture, not part of the body; a preset also sets the render quality.
// =====================================================================
const fx = LabKit.imageEffects({ renderer, scene, camera, panel: $("fxPanel"),
  effects: ["bloom", "fxaa", "sharpen", "filter", "dof", "flare", "rays", "lens"],
  setQuality: (level) => { state.quality = level; qSlider.value = level; paintSlider(qSlider); applyQuality(level); },
});
// the sun of the SUNS tab, else the lab's light sprite; the black hole of its tab
function bodyFx(o) {
  const gid = currentGroup().id, here = current && current.group.position;
  return {
    flare: o.flare || o.rays ? Object.assign(gid === "suns" && current ? { position: here, radius: current.radius } : { position: sun.position, radius: 6 },
      { strength: o.flare ? 1 : 0, rays: o.rays ? 1 : 0 }) : null,
    lens: o.lens && gid === "blackholes" && current ? { object: current.group, position: here, radius: current.radius } : null,
  };
}
let rebuildQueued = false;
dSlider.addEventListener("input", () => {
  state.detail = +dSlider.value;
  $("dVal").textContent = Math.round(state.detail * 100) + "%";
  paintSlider(dSlider);
  if (!rebuildQueued) {
    rebuildQueued = true;
    requestAnimationFrame(() => { rebuildQueued = false; loadBody(true); });
  }
});


// =====================================================================
// HUD scaling: all panels share one scale factor (--ui) so they follow
// the window and never overlap horizontally. It depends on the WINDOW
// only, not on the content — a panel that doesn't fit vertically scrolls
// (CSS max-height on #hud/#opt), so switching tabs (other sliders) never
// changes the UI size.
// =====================================================================

// =====================================================================
// Animation
// =====================================================================
const clock = new THREE.Timer();
function frame() {
  const t0 = performance.now();
  const dt = Math.min(clock.update().getDelta(), 0.05), t = clock.getElapsed();
  controls.update();
  camera.updateMatrixWorld();
  if (current) {
    // SHIP LIGHT: the game's ship glow (config.js SHIP_LIGHT_*) orbiting at
    // the eating distance, in the body's radius units
    const R = current.radius, a = t * 0.6;
    shipLight.position.set(Math.cos(a) * R * 1.8, R * 0.35, Math.sin(a) * R * 1.8);
    shipLight.distance = R * 4.5;
    shipLightDot.position.copy(shipLight.position);
    shipLightDot.scale.setScalar(R * 0.25);
    current.update(t, dt, { sunDir, lights: state.shipLight ? shipLights : undefined, center: camera.position, renderer });
  }
  backdrop.update(t, dt, { center: camera.position, renderer });
  renderer.info.reset();
  if (current) fx.render(current.group.position, current.radius, bodyFx);
  else renderer.render(scene, camera);
  LabPerf.end(renderer, performance.now() - t0);   // the Performance window (ui/shell/perf.js)
  requestAnimationFrame(frame);
}

window.addEventListener("resize", () => {
  camera.aspect = VS().w / VS().h;
  camera.updateProjectionMatrix();
  applyQuality(state.quality);
});

paintSlider(qSlider); paintSlider(dSlider);
loadBody(false);
applyQuality(state.quality);
frame();
window.LabLoad.done();   // the loading card (ui/shell/loader.js)
// =====================================================================
// The sky as a named asset for the scene editor (js/scene/assets.js, kind "sky"):
// the sky's current values under a name; the editor offers it for a space scene.
// =====================================================================
function fillSkies(sel) {
  const names = listAssets("sky");
  $("skyList").replaceChildren(...(names.length ? names.map((n) => opt(n, n)) : [opt("", "(none yet)")]));
  if (sel && names.includes(sel)) $("skyList").value = sel;
  $("skyLoad").disabled = $("skyDel").disabled = !names.length;
}
$("skySave").addEventListener("click", () => {
  const n = $("skyName").value.trim();
  if (!n) { $("skyNote").textContent = "Give the sky a name first."; return; }
  const ok = saveAsset("sky", n, state.values);
  $("skyNote").textContent = ok ? `Saved "${n}". The scene editor offers it in Environment → Sky (surface Space).` : "The browser did not let me save.";
  fillSkies(n);
});
$("skyLoad").addEventListener("click", () => {
  const n = $("skyList").value, a = n && getAsset("sky", n); if (!a) return;
  Object.assign(state.values, a); current.setValues(a); buildParamSliders(); queueMeasure();
  $("skyName").value = n; $("skyNote").textContent = `Loaded "${n}".`;
});
$("skyDel").addEventListener("click", () => { const n = $("skyList").value; if (!n) return; if (!removeAsset("sky", n)) { $("skyNote").textContent = 'Not deleted: the browser did not let me save (storage full or blocked).'; return; } fillSkies(); $("skyNote").textContent = `Deleted "${n}".`; });
fillSkies(); onAssetsChange(() => fillSkies($("skyList").value));
})();
