// The buildings lab's own script (buildings.html): its scene and panels, wired to the kits'
// public APIs. Moved out of the page (2026-10-03) so the page is markup and styles.
import { themeBackdrop } from "../shared/backdrop.js";
import { createRenderer } from '../../render/renderer.js';
// the 3D view's box (ui/shell/windows.js, LabView): the free middle between the panels, or the whole window
const VS = () => (window.LabView && window.LabView.size ? window.LabView.size() : { w: innerWidth, h: innerHeight, x: 0, y: 0 });
(() => {
"use strict";
const $ = (id) => document.getElementById(id);
const view = $("viewCanvas");
const renderer = createRenderer({ canvas: view, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.1;
renderer.localClippingEnabled = true;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
const scene = new THREE.Scene();
scene.environment = ShipKit.makeEnvironment(renderer);
scene.fog = new THREE.Fog(0x05070d, 60, 170);   // beyond the largest module's camera distance; the colour follows the theme (below)
const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 2000);
camera.position.set(22, 14, 26);
const controls = new THREE.OrbitControls(camera, view);
controls.enableDamping = true; controls.target.set(0, 3, 0); controls.autoRotate = true; controls.autoRotateSpeed = 0.5;
const sun = new THREE.DirectionalLight(0xfff1dc, 2.2 * THREE.LIGHT_SCALE);
sun.position.set(30, 40, 20); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -25, right: 25, top: 25, bottom: -25, near: 1, far: 120 });
scene.add(sun, new THREE.HemisphereLight(0x8aa0ff, 0x2a1d14, 0.35 * THREE.LIGHT_SCALE));
// a patch of ground: dusty, with a faint grid
const groundTex = (() => {
  const S = 512, [c, ctx] = ShipKit.util.canvas(S, S), r = ShipKit.util.rng(3);
  ctx.fillStyle = "#4d4134"; ctx.fillRect(0, 0, S, S);
  for (let i = 0; i < 6000; i++) { ctx.fillStyle = `rgba(${r() < 0.5 ? "255,240,220" : "0,0,0"},${0.04 + r() * 0.06})`; ctx.fillRect(r() * S, r() * S, 1 + r() * 4, 1 + r() * 4); }
  ctx.strokeStyle = "rgba(79,227,198,0.12)"; ctx.lineWidth = 2;
  for (let k = 0; k <= 8; k++) { ctx.beginPath(); ctx.moveTo(k * S / 8, 0); ctx.lineTo(k * S / 8, S); ctx.moveTo(0, k * S / 8); ctx.lineTo(S, k * S / 8); ctx.stroke(); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(20, 20); t.colorSpace = THREE.SRGBColorSpace; return t;   // one tile every 20 m
})();
const ground = new THREE.Mesh(new THREE.CircleGeometry(200, 96), new THREE.MeshStandardMaterial({ map: groundTex, roughness: 0.95 }));   // its edge lies in the fog
ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
// the background follows the page theme (Day / Night, the look button on the menu bar): a gradient dome and the fog
// in the page colour (js/labs/shared/backdrop.js; the owner's call, 2026-11-30)
const backdrop = themeBackdrop(THREE, scene, { renderer, radius: 250 });

const state = { index: 0, view: "built", progress: 1, anim: false };
let mod = null;
function load() {
  if (mod) BaseKit.disposeModule(mod);
  const def = BaseKit.MODULES[state.index];
  mod = BaseKit.buildModule(def.id, { detail: 1 });
  scene.add(mod.group);
  $("hudTitle").textContent = def.name;
  [...$("modTabs").children].forEach((b, i) => b.classList.toggle("on", i === state.index));
  applyView();
  const rows = [["Footprint (radius)", def.footprint + " m"], ["Height", def.height + " m"], ["Max slope", Math.round(Math.atan(def.maxSlope) * 180 / Math.PI) + "°"],
    ["Build time", def.build + " s"]];
  window.LabPerf.model(mod.group);   // the Performance window's Model section (ui/shell/labwin.js)
  $("modRows").textContent = ""; rows.forEach(([k, v]) => $("modRows").appendChild(row(k, v)));
  $("costList").textContent = ""; def.cost.forEach(([k, v]) => $("costList").appendChild(row(k, "×" + v)));
  const off = camera.position.clone().sub(controls.target);   // the same direction, the distance by the module's size
  controls.target.set(0, def.height * 0.45, 0);
  camera.position.copy(controls.target).add(off.setLength(Math.max(def.footprint * 2.6, def.height * 2.4, 14)));
}
function row(k, v) { const r = document.createElement("div"); r.className = "row"; const s = document.createElement("span"); s.textContent = k; const b = document.createElement("b"); b.textContent = v; r.append(s, b); return r; }
function applyView() {
  if (state.view === "built") mod.setProgress(state.progress);
  else mod.setGhostState(state.view === "bad" ? "bad" : "ok");
  for (const [id, v] of [["vBuilt", "built"], ["vOk", "ok"], ["vBad", "bad"]]) $(id).classList.toggle("on", state.view === v);
  $("pVal").textContent = Math.round(state.progress * 100) + "%";
  LabKit.paintSlider($("pSlider"));
}
BaseKit.MODULES.forEach((d, i) => {
  const b = document.createElement("button"); b.className = "tBtn"; b.textContent = d.name;
  b.addEventListener("click", () => { state.index = i; load(); });
  $("modTabs").appendChild(b);
});
$("vBuilt").addEventListener("click", () => { state.view = "built"; applyView(); });
$("vOk").addEventListener("click", () => { state.view = "ok"; applyView(); });
$("vBad").addEventListener("click", () => { state.view = "bad"; applyView(); });
$("pSlider").addEventListener("input", () => { state.progress = +$("pSlider").value; state.view = "built"; state.anim = false; $("btnAnim").classList.remove("on"); applyView(); });
$("btnRotate").addEventListener("click", () => { controls.autoRotate = !controls.autoRotate; $("btnRotate").classList.toggle("on", controls.autoRotate); });
$("btnAnim").addEventListener("click", () => { state.anim = true; state.view = "built"; state.progress = 0; $("btnAnim").classList.add("on"); });
renderer.info.autoReset = false;
function resize() {
  renderer.setSize(VS().w, VS().h, false);
  camera.aspect = VS().w / VS().h; camera.updateProjectionMatrix();
}
window.addEventListener("resize", resize);
const clock = new THREE.Timer();
function frame() {
  const t0 = performance.now(), dt = Math.min(clock.update().getDelta(), 0.05), t = clock.getElapsed();
  if (state.anim) {
    state.progress = Math.min(1, state.progress + dt / 6);       // 6 s here; the real build time is the module's
    $("pSlider").value = state.progress; applyView();
    if (state.progress >= 1) { state.anim = false; $("btnAnim").classList.remove("on"); }
  }
  mod.update(t, dt);
  controls.update();
  renderer.info.reset();
  LabKit.render(renderer, scene, camera);
  LabPerf.end(renderer, performance.now() - t0);   // the Performance window (ui/shell/perf.js)
  requestAnimationFrame(frame);
}
resize(); load(); frame();
window.buildingLab = { state, backdrop, load, applyView, get mod() { return mod; }, camera, controls };
})();
