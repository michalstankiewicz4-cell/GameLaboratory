// The vehicle lab's space page (labs/vehicles-space.html): its scene and panels, wired to the kits'
// public APIs. Moved out of the page (2026-10-03) so the page is markup and styles.
/* =======================================================================
   THE LAB — the page's own script.
   Uses ShipKit's public API exclusively.
   ======================================================================= */
import { createStage } from "../../scene/stage.js";
import { loadSpace } from "../../scene/space.js";
import { createEffectLibrary, FX_KINDS, FX_BADGES, STEP as FX_STEP } from "../../render/effects/effects.js";
import { DamageFx, shipDamage } from "../../render/effects/damage.js";
import { listAssets, getAsset, onAssetsChange } from "../../scene/assets.js";
import { viewSize as VS } from '../shared/view.js';   // widok w wolnym środku (js/labs/shared/view.js)
import { onGestureEnd } from '../../core/gesture.js';
import { createRenderer } from '../../render/renderer.js';
// the 3D view's box (ui/shell/windows.js, LabView): the free middle between the panels, or the whole window

(() => {
"use strict";

// =====================================================================
// Renderer, scene, camera, controls
// =====================================================================
const view = document.getElementById("viewCanvas");
const renderer = createRenderer({ canvas: view, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(VS().w, VS().h, false);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.1;                 // the game's (scene/setup.js)
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(38, VS().w / VS().h, 0.1, 9000);
camera.position.set(9.5, 4.2, 11.5);

const controls = new THREE.OrbitControls(camera, view);
controls.target.set(0, 0.2, 0);
controls.enableDamping = true;
controls.dampingFactor = 0.06;
controls.minDistance = 5;
controls.maxDistance = 40;
controls.autoRotate = true;
controls.autoRotateSpeed = 0.6;

// the shared base stage (js/scene/stage.js), as the scene editor's space: no surface, the space sky — BodyKit's
// sky body (Deep field, SystemKit.SKIES, loaded with js/scene/space.js), reflections from ShipKit's environment map
// (the game's), the sun of the stage's light (no atmosphere) and its faint fill
const stage = createStage(renderer, scene);
stage.setSurface("space"); stage.setSkyMode("space");
stage.setSpaceEnvironment(ShipKit.makeEnvironment(renderer));
stage.setLight({ weather: "fair", sunEl: 45, sunAz: 307 });   // the sun from where the studio key light was (−8, 10, 6)
const key = stage.sun, hemi = stage.hemi;
key.position.copy(stage.sunDir).multiplyScalar(20); key.target.position.set(0, 0, 0);   // close: the shadow box is small
key.shadow.mapSize.set(2048, 2048);
Object.assign(key.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, near: 1, far: 60 });
key.shadow.bias = -0.0004;
key.shadow.normalBias = 0.02;
loadSpace().then(() => {
  const ref = BodyKit.GAME_KINDS.sky, deep = SystemKit.SKIES.find((x) => x.id === "deep");
  const sky = BodyKit.buildBody(ref.groupId, ref.bodyId, { detail: 1, values: (deep && deep.values) || {} });
  sky.setRadius(4000); sky.setOctaves(BodyKit.QUALITY_OCTAVES[2]); scene.add(sky.group);
});
// GAME LIGHTING: the game's own scene lights instead of the studio's
// (scene/setup.js: an ambient, a cool light from above, a warm rim; no
// shadows — the Sun body's light doesn't reach past the inner orbits). The
// game turns their colours sRGB -> linear (scene/colorManagement.js), so
// they're converted here too.
const gameSun = new THREE.DirectionalLight(0xbfe9ff, 1.3), gameRim = new THREE.DirectionalLight(0xff7a45, 0.5);
gameSun.position.set(40, 60, 30); gameRim.position.set(-60, -30, -40);
const gameLights = [new THREE.AmbientLight(0x8892b0, 0.55), gameSun, gameRim];
const BATTLE = window.GameLabGraphics === "battle";
// grafika Battle (js/core/three-global.js): kolory już przeliczane z sRGB, a światła fizyczne — te same światła
// świecą ×π słabiej niż w trybie legacy r128, więc ich moc ×π
gameLights.forEach((l) => { if (!BATTLE) l.color.convertSRGBToLinear(); l.visible = false; scene.add(l); });
gameLights.forEach((l) => { l.intensity *= THREE.LIGHT_SCALE; });   // moce pod r128: ×π w trybie Battle
const studioLights = [key, hemi];   // the stage's lights

// =====================================================================
// Viewer: current ship, rebuild on detail change, disposal
// =====================================================================
const state = { rotate: true, freeze: false, engines: true, lights: true, wire: false, merge: false, gameLight: false, quality: 3, detail: 1, round: 0, seal: 0, sealStyle: "fillet", shipIndex: 0,
                toggles: {}, damage: 0 };
let current = null;      // ShipKit model handle
let partTipClear = () => {};   // PART NAMES (below) puts its own here
const holder = new THREE.Group();
scene.add(holder);

function applyWire() {
  holder.traverse((o) => {
    const m = o.material;
    if (m && (m.isMeshStandardMaterial || m.isMeshBasicMaterial) && !o.isSprite) m.wireframe = state.wire;
  });
}
function loadShip(index, keepCamera) {
  partTipClear();
  if (current) ShipKit.disposeShipModel(current);
  const def = ShipKit.SHIP_DEFS[index];
  const tb = performance.now();
  // GAME BUILD: merged, and at the game's detail for this model (ShipKit.GAME_DETAIL)
  const detail = state.merge ? state.detail * (ShipKit.GAME_DETAIL[def.id] || 1) : state.detail;
  current = ShipKit.buildShipModel(def.id, { detail, merge: state.merge, round: state.round, seal: state.seal, sealStyle: state.sealStyle,
    labels: shipLabels(def.id) });   // the hull's lettering follows the renamed name / caption
  const buildMs = performance.now() - tb;
  holder.add(current.group);
  current.setLights(state.lights);
  if (!keepCamera) state.toggles = {};            // a different ship starts online
  for (const id in state.toggles) if (state.toggles[id]) current.act(id, true);
  current.setDamage(state.damage);
  document.getElementById("dmgSlider").disabled = !current.damageEnabled;
  renderActions();
  if (dmgBind) dmgBind.dispose();
  dmgBind = shipDamage(current, dmgFx);   // damage: scorch, embers, smoke, sparks, blast — the effects lab
  current.onScan = (s) => { try { shotFx.play("scan", { at: s.at.toArray(), radius: s.radius, color: s.color }); } catch (e) { if (window.LabLog) window.LabLog.add("warn", "Scan effect: " + e.message); } };   // the scan wave: the effects lab
  current.onShot = (s) => { try { shotFx.shot(shotChoice(def.id), s); } catch (e) { if (window.LabLog) window.LabLog.add("warn", "Shot effect: " + e.message); } };
  fillShotFx();
  applyWire();
  renderModelStats({ ...ShipKit.modelStats(current.group), buildMs });
  if (!keepCamera) camera.position.set(...def.camera);
  // HUD
  showLabels();
  shipSelect.value = String(index);
}

// Shots: the ship only reports them (model.onShot); what they look like is an effect from the effects lab
// (js/render/effects/) — a ready one or one saved under a name, chosen per ship, kept in this browser
let shotFx = null, shotAcc = 0, dmgFx = null, dmgBind = null;
const shotChoice = (id) => store.get("shotFx", {})[id] || "shot";
function fillShotFx() {
  const sel = document.getElementById("shotFx"), row = document.getElementById("shotRow");
  const fires = current.actions.some((a) => a.id === "fire" && a.enabled); row.hidden = !fires;
  if (!fires) return;
  const saved = listAssets("effect"), cur = shotChoice(current.id);
  const opt = (v, t) => Object.assign(document.createElement("option"), { value: v, textContent: t });
  // two groups by the effects' badges: Flight (from the gun to the target) first, then In place (plays at the target);
  // each option names its size badges (Point, Area)
  const size = (k) => k.badges.filter((b) => b === "point" || b === "area").map((b) => FX_BADGES[b].label).join(", ");
  const group = (b, label) => { const g = document.createElement("optgroup"); g.label = label;
    g.append(...Object.entries(FX_KINDS).filter(([, k]) => k.badges.includes(b) && (b === "flight" || !k.badges.includes("flight"))).map(([id, k]) => opt(id, `${k.label} · ${size(k)}`))); return g; };
  sel.replaceChildren(group("flight", "Flight — from the gun to the target"), group("spot", "In place — at the target"));
  if (saved.length) { const g = document.createElement("optgroup"); g.label = "Saved in the effects lab"; g.append(...saved.map((n) => opt(n, n))); sel.append(g); }
  if (![...sel.options].some((o) => o.value === cur)) sel.append(opt(cur, cur + " (not in this browser)"));
  sel.value = cur;
}
document.getElementById("shotFx").addEventListener("change", (e) => { const all = store.get("shotFx", {}); all[current.id] = e.target.value; store.set("shotFx", all); });
onAssetsChange(() => { if (shotFx) shotFx.dispose(); fillShotFx(); });

// One button per model action: triggers flash, toggles stay lit.
function renderActions() {
  const box = document.getElementById("actBtns");
  box.textContent = "";
  for (const a of current.actions) {
    const b = document.createElement("button");
    b.className = "tBtn " + (a.kind === "toggle" ? "tgl" : "trig") + (a.id === "offline" || a.id === "destroy" ? " off" : "");
    b.textContent = a.label;
    b.disabled = !a.enabled;
    if (!a.enabled) b.title = "This ship has no animation for this action";
    b.classList.toggle("on", !!state.toggles[a.id]);
    b.addEventListener("click", () => {
      if (a.kind === "toggle") {
        state.toggles[a.id] = !state.toggles[a.id];
        b.classList.toggle("on", state.toggles[a.id]);
        current.act(a.id, state.toggles[a.id]);
      } else if (a.id === "destroy" && current.destroyed) {
        state.damage = 0; dmgSlider.value = 0; paintSlider(dmgSlider);    // REBUILD: a fresh model
        document.getElementById("dmgVal").textContent = "0%";
        state.toggles = {};
        loadShip(state.shipIndex, true);
      } else {
        current.act(a.id);
        if (a.id === "destroy") { b.textContent = "REBUILD"; b.classList.add("on"); }
        else { b.classList.add("pulse"); setTimeout(() => b.classList.remove("pulse"), 250); }
      }
    });
    box.appendChild(b);
  }
}

function renderModelStats(st) {
  const fmt = (n) => Math.round(n).toLocaleString("en-US");
  const rows = [
    ["3D objects", fmt(st.objects)],
    ["Solid meshes", fmt(st.meshes)],
    ["Instanced groups", `${st.instanced} (${fmt(st.copies)} copies)`],
    ["Glow sprites", fmt(st.sprites)],
    ["Wire / particle systems", `${st.lines} / ${st.points} (${fmt(st.particles)} pts)`],
    ["Triangles", fmt(st.triangles)],
    ["Vertices", fmt(st.vertices)],
    ["Figure types", fmt(Object.keys(st.figures).length)],
    ["Materials / custom shaders", `${st.materials.size} / ${st.shaders}`],
    ["Textures", `${st.texCount} (≈${st.texMB.toFixed(0)} MB GPU)`],
    ["Build time", st.buildMs.toFixed(0) + " ms"],
  ];
  window.LabPerf.modelRows(rows);   // the Performance window's Model section (ui/shell/labwin.js)
  const list = document.getElementById("figList");
  list.textContent = "";
  for (const [name, n] of Object.entries(st.figures).sort((x, y) => y[1] - x[1])) {
    const li = document.createElement("li");
    const a = document.createElement("span"); a.textContent = name;
    const b = document.createElement("b"); b.textContent = n;
    li.append(a, b); list.appendChild(li);
  }
}

// =====================================================================
// Quality presets (render cost) — the geometry slider is separate.
// =====================================================================
const dpr = window.devicePixelRatio || 1;
const maxAniso = renderer.capabilities.getMaxAnisotropy();
const QUALITY = [
  { name: "LOW",    pr: 0.5,                          shadow: 0,    aniso: 1,  particles: false },
  { name: "MEDIUM", pr: 0.75,                         shadow: 1024, aniso: 1,  particles: true },
  { name: "HIGH",   pr: 1,                            shadow: 2048, aniso: 4,  particles: true },
  { name: "ULTRA",  pr: Math.max(1, Math.min(dpr, 2)), shadow: 2048, aniso: 4,  particles: true },
  { name: "MAX",    pr: Math.min(Math.max(1, dpr) * 1.5, 3), shadow: 4096, aniso: 16, particles: true },
];
function applyQuality(level) {
  const q = QUALITY[level];
  renderer.setPixelRatio(q.pr);
  renderer.setSize(VS().w, VS().h, false);
  const shadowsOn = q.shadow > 0 && !state.gameLight;          // the game has no shadows
  if (renderer.shadowMap.enabled !== shadowsOn) {
    renderer.shadowMap.enabled = shadowsOn;
    scene.traverse((o) => { if (o.material) o.material.needsUpdate = true; }); // recompile with/without shadows
  }
  key.castShadow = shadowsOn;
  if (shadowsOn && key.shadow.mapSize.x !== q.shadow) {
    key.shadow.mapSize.set(q.shadow, q.shadow);
    if (key.shadow.map) { key.shadow.map.dispose(); key.shadow.map = null; }
  }
  for (const t of ShipKit.allTextures) { t.anisotropy = Math.min(q.aniso, maxAniso); t.needsUpdate = true; }
  document.getElementById("qVal").textContent = q.name;
}

// =====================================================================
// HUD wiring
// =====================================================================
const toggle = (id, key, apply) => LabKit.toggle(id, state, key, apply);
toggle("btnRotate", "rotate", (on) => { controls.autoRotate = on; });
toggle("btnEngines", "engines", () => {});
toggle("btnLights", "lights", (on) => current && current.setLights(on));
toggle("btnWire", "wire", applyWire);
toggle("btnFreeze", "freeze", () => {});   // the frame loop gives the model no time to move (see current.update)
toggle("btnMerge", "merge", () => loadShip(state.shipIndex, true));
toggle("btnGameLight", "gameLight", (on) => {
  studioLights.forEach((l) => { l.visible = !on; });
  gameLights.forEach((l) => { l.visible = on; });
  applyQuality(state.quality);                                  // shadows off / back on
});

const qSlider = document.getElementById("qSlider"), dSlider = document.getElementById("dSlider");
const paintSlider = LabKit.paintSlider;
qSlider.addEventListener("input", () => { state.quality = +qSlider.value; paintSlider(qSlider); applyQuality(state.quality); fx.markCustom(); });
let rebuildQueued = false;
function queueRebuild() {
  if (!rebuildQueued) { // coalesce rebuilds to at most one per frame while dragging
    rebuildQueued = true;
    requestAnimationFrame(() => { rebuildQueued = false; loadShip(state.shipIndex, true); });
  }
}
dSlider.addEventListener("input", () => {
  state.detail = +dSlider.value;
  document.getElementById("dVal").textContent = Math.round(state.detail * 100) + "%";
  paintSlider(dSlider);
  queueRebuild();
});
// SHAPING: rounded edges and sealed joints (ShipKit's SHAPING; the game builds with 0 for now)
for (const [id, style] of [["btnFillet", "fillet"], ["btnBead", "bead"]]) document.getElementById(id).addEventListener("click", () => {
  state.sealStyle = style;
  document.getElementById("btnFillet").classList.toggle("on", style === "fillet");
  document.getElementById("btnBead").classList.toggle("on", style === "bead");
  if (state.seal > 0) queueRebuild();
});
for (const [id, key, val] of [["rSlider", "round", "rVal"], ["sSlider", "seal", "sVal"]]) {
  const el = document.getElementById(id);
  paintSlider(el);
  el.addEventListener("input", () => {
    state[key] = +el.value;
    document.getElementById(val).textContent = Math.round(state[key] * 100) + "%";
    paintSlider(el);
    queueRebuild();
  });
}
const dmgSlider = document.getElementById("dmgSlider");
dmgSlider.addEventListener("input", () => {
  state.damage = +dmgSlider.value;
  document.getElementById("dmgVal").textContent = Math.round(state.damage * 100) + "%";
  paintSlider(dmgSlider);
  current.setDamage(state.damage);
});

// =====================================================================
// IMAGE EFFECTS (LabKit: the camera look with the space effects): the camera's
// picture, not part of the model; a preset also sets the render quality.
// =====================================================================
const fx = LabKit.imageEffects({ renderer, scene, camera, panel: document.getElementById("fxPanel"),
  effects: ["bloom", "fxaa", "sharpen", "filter", "dof"],
  setQuality: (level) => { state.quality = level; qSlider.value = level; paintSlider(qSlider); applyQuality(level); },
});
shotFx = createEffectLibrary(scene, getAsset);
dmgFx = new DamageFx(scene);
window.__shipFx = { get damage() { return dmgFx && dmgFx.counts; }, get view() { return current && current.damageView && current.damageView(); } };   // (tests)
fx.through = (paint) => (shotFx.lensing ? shotFx.render(renderer, scene, camera, paint) : paint(null));   // black hole, liquid bubble: lenses

// the ship: a drop-down in the lab's top bar, as on the water page (labs/vehicles-water.html); a renamed ship shows its new name
const shipSelect = document.getElementById("ship");
function fillShipSelect() {
  shipSelect.replaceChildren(...ShipKit.SHIP_DEFS.map((d, i) => Object.assign(document.createElement("option"), { value: String(i), textContent: shipLabels(d.id).name || d.name })));
  shipSelect.value = String(state.shipIndex);
}
shipSelect.addEventListener("change", () => { state.shipIndex = +shipSelect.value; loadShip(state.shipIndex, false); });

// PART NAMES: the ship's named part under the pointer (ShipKit partsOf) lights
// up and its name shows by the pointer, with how many pieces and triangles it
// has. Not in GAME BUILD: the parts are merged there, so they have no names.
{
  const tip = document.getElementById("partTip"), ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  const glow = new Map();                 // original material → its lit copy (made once)
  let lit = null, down = null;            // the lit part: { part, swaps: [[mesh, original]] }
  state.inspect = true;
  const lightUp = (m) => {
    if (!glow.has(m)) {
      const c = m.clone();
      if (c.emissive) { c.emissive = new THREE.Color(0x2a8c7c); c.emissiveIntensity = 1; c.emissiveMap = null; }
      else if (c.color) c.color = c.color.clone().lerp(new THREE.Color(0x4fe3c6), 0.5);
      glow.set(m, c);
    }
    return glow.get(m);
  };
  const clear = () => {
    if (lit) for (const [mesh, orig] of lit.swaps) mesh.material = orig;
    lit = null; tip.classList.add("hidden");
  };
  const partOf = (o) => { while (o && !o.userData.part) o = o.parent; return o; };
  const solid = (o) => o.isMesh && o.visible && !(o.material && (o.material.blending === THREE.AdditiveBlending || Array.isArray(o.material)));
  const label = (name) => name.charAt(0).toUpperCase() + name.slice(1);
  view.addEventListener("pointerdown", (e) => { down = [e.clientX, e.clientY]; });
  onGestureEnd(window, () => { down = null; });   // koniec gestu także przy anulowaniu
  view.addEventListener("pointerleave", clear);
  view.addEventListener("pointermove", (e) => {
    if (!state.inspect || state.merge || down || !current) { clear(); return; }   // not while dragging the view
    ndc.set((e.clientX - VS().x) / VS().w * 2 - 1, -((e.clientY - VS().y) / VS().h) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const hit = ray.intersectObject(current.group, true).find((h) => solid(h.object) && partOf(h.object) && partOf(h.object).name !== "effects");
    const part = hit && partOf(hit.object);
    if (!part) { clear(); return; }
    if (!lit || lit.part !== part) {
      clear();
      const swaps = []; let pieces = 0, tris = 0;
      part.traverse((o) => {
        if (!solid(o)) return;
        pieces += o.isInstancedMesh ? o.count : 1;
        const g = o.geometry, t = (g.index ? g.index.count : g.attributes.position.count) / 3;
        tris += t * (o.isInstancedMesh ? o.count : 1);
        swaps.push([o, o.material]); o.material = lightUp(o.material);
      });
      lit = { part, swaps };
      tip.textContent = "";
      const b = document.createElement("b"); b.textContent = label(part.name);
      const s = document.createElement("span"); s.textContent = pieces + " pieces · " + Math.round(tris).toLocaleString("en-US") + " triangles";
      tip.append(b, s);
      tip.classList.remove("hidden");
    }
    tip.style.left = (e.clientX + 16) + "px"; tip.style.top = (e.clientY + 14) + "px";
  });
  toggle("btnInspect", "inspect", (on) => { if (!on) clear(); });
  // loadShip calls it: a rebuilt model's meshes and materials are new — the lit copies of the old ones are freed
  partTipClear = () => { clear(); for (const c of glow.values()) c.dispose(); glow.clear(); };
}
// Per-viewer conveniences, in this browser only (storage may be unavailable)
const store = {
  get(k, d) { try { const v = localStorage.getItem("shipLab." + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem("shipLab." + k, JSON.stringify(v)); } catch (e) { /* not kept */ } },
};
// Rename: double-click the ship's name or the caption; Enter keeps it, Esc
// cancels, empty brings the original back. Kept per ship, in the lab only.
const DEFAULT_SUB = "GAMELABORATORY // SHIP LAB";
function shipLabels(id) { return store.get("names", {})[id] || {}; }
function showLabels() {
  const def = ShipKit.SHIP_DEFS[state.shipIndex], L = shipLabels(def.id);
  document.getElementById("hudTitle").textContent = L.name || def.name;
  document.getElementById("hudSub").textContent = L.sub || DEFAULT_SUB;
}
for (const [elId, key] of [["hudTitle", "name"], ["hudSub", "sub"]]) {
  const el = document.getElementById(elId);
  let before = "";
  const finish = (keepIt) => {
    if (el.getAttribute("contenteditable") !== "true") return;
    el.removeAttribute("contenteditable");
    const def = ShipKit.SHIP_DEFS[state.shipIndex], all = store.get("names", {}), mine = Object.assign({}, all[def.id]);
    const text = el.textContent.replace(/\s+/g, " ").trim().slice(0, 40);
    const changed = keepIt && text !== (all[def.id] || {})[key] && !(text === "" && !(all[def.id] || {})[key]);
    if (keepIt) { if (text) mine[key] = text; else delete mine[key]; all[def.id] = mine; store.set("names", all); }
    else el.textContent = before;
    showLabels(); fillShipSelect();
    if (changed) loadShip(state.shipIndex, true);          // repaint the hull's lettering
  };
  el.addEventListener("dblclick", () => {
    before = el.textContent;
    el.setAttribute("contenteditable", "true"); el.focus();
    const r = document.createRange(); r.selectNodeContents(el); const sel = window.getSelection(); sel.removeAllRanges(); sel.addRange(r);
  });
  el.addEventListener("keydown", (e) => {
    e.stopPropagation();                                   // C and the other keys type, not switch views
    if (e.key === "Enter") { e.preventDefault(); finish(true); }
    if (e.key === "Escape") { e.preventDefault(); finish(false); }
  });
  el.addEventListener("blur", () => finish(true));
}

// =====================================================================
// Animation
// =====================================================================
const clock = new THREE.Timer();
let power = 1;
let bob = 1;
function frame() {
  const t0 = performance.now();
  const dt = Math.min(clock.update().getDelta(), 0.05), t = clock.getElapsed();
  stage.tick(dt);
  power += ((state.engines ? 1 : 0) - power) * Math.min(1, dt * 3);

  // idle drift of the whole ship (the lab only): STOP ANIMATIONS eases it
  // to rest instead of snapping it, and back again
  bob += ((state.freeze ? 0 : 1) - bob) * Math.min(1, dt * 2);
  holder.position.y = Math.sin(t * 0.7) * 0.12 * bob;
  holder.rotation.x = Math.sin(t * 0.5) * 0.035 * bob;
  holder.rotation.z = Math.sin(t * 0.37) * 0.02 * bob;
  // STOP ANIMATIONS: the model gets no frame time (dt 0), so whatever moves
  // by dt — spinners, rings, turrets, particles — stands still, while what
  // runs on the clock (t) — blinking lights, engine flames — goes on
  current.update(t, state.freeze ? 0 : dt, { power, particles: QUALITY[state.quality].particles });

  // shot effects: a fixed step of 1/60 s (the numbers of the effects are per frame of the game)
  shotAcc += state.freeze ? 0 : dt; let sn = 0;
  while (shotAcc >= FX_STEP && sn < 6) { shotFx.step(camera); if (dmgBind) dmgBind.step(); dmgFx.step(); shotAcc -= FX_STEP; sn++; }
  if (sn === 6) shotAcc = 0;
  controls.update();
  stage.follow(camera);
  renderer.info.reset();
  fx.render(controls.target, 3.2);
  LabPerf.end(renderer, performance.now() - t0);   // the Performance window (ui/shell/perf.js)
  requestAnimationFrame(frame);
}

window.addEventListener("resize", () => {
  camera.aspect = VS().w / VS().h;
  camera.updateProjectionMatrix();
  applyQuality(state.quality);
});

fillShipSelect();
loadShip(0, false);
paintSlider(qSlider); paintSlider(dSlider); paintSlider(dmgSlider);
applyQuality(state.quality);
frame();
window.LabLoad.done();   // the loading card (ui/shell/loader.js)
// for scripts (tests, screenshots)
window.shipLab = { camera, controls, state, loadShip, get model() { return current; } };
})();
