// Materiał z klocków — laboratorium testowe (labs/material-stack.html): jeden materiał, który zaczyna jako zwykły kolor,
// a każdy checkbox dokłada klocek StackKit (js/render/materials/stack/). Okno „Klocki” buduje się z BLOCKS i GROUPS, więc
// nowy klocek nie wymaga zmian tutaj (tylko słowa w ui/i18n/pl/labs/material-stack.js). Dla AI: StackApi.
import * as THREE from '../../../vendor/three/three.module.js';
import { createStage, LIGHTS } from '../../scene/stage.js';
import { LookPipeline, LOOK_DEFAULTS } from '../../render/sea/look.js';
import { BLOCKS, GROUPS, BASE, normalize, active, createStack, fieldsOf, needsOf } from '../../render/materials/stack/stack.js';
import { MATERIALS, material, differences } from '../../render/materials/stack/materials.js';
import { createOrbit } from '../shared/orbit.js';
import { pick } from '../shared/saved.js';
import { fitTo } from '../shared/view.js';
import { onGestureEnd } from '../../core/gesture.js';

const $ = (id) => document.getElementById(id), el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const status = (s) => { $('status').textContent = s || ''; };

/* ---------------- zapis ---------------- */
const KEY = 'gameLab.materialStack.v1', SHAPES = ['sphere', 'wall', 'box', 'cylinder', 'knot', 'sheet'];
const L_DEF = { material: 'template', shape: 'sphere', light: 'afternoon', res: 512, sunEl: 40, sunAz: 65, spin: false }, L = { ...L_DEF };
const CH = { material: ['template', ...Object.keys(MATERIALS)], shape: SHAPES, light: Object.keys(LIGHTS), res: [256, 512, 1024, 2048], sunEl: (v) => v >= 2 && v <= 88, sunAz: (v) => v >= 0 && v <= 360 };
let saved = null; try { saved = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch { saved = null; }
if (!saved || typeof saved !== 'object') saved = {};
pick(L, L_DEF, saved.view, CH);
let def = normalize(saved.def);
const save = () => { try { localStorage.setItem(KEY, JSON.stringify({ view: L, def })); } catch { /* prywatny tryb */ } };

/* ---------------- scena ---------------- */
const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5)); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
$('view').append(renderer.domElement);
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(35, 1, 0.05, 9000);
const look = new LookPipeline(renderer); look.set({ ...LOOK_DEFAULTS }, 'A');
const stage = createStage(renderer, scene); stage.setSurface('land', 0);
stage.fitShadow(new THREE.Vector3(0, 1, 0), 3);

// bryły podglądu, UV w metrach (kafelek ma wtedy na każdej ten sam rozmiar)
const scaleUv = (g, f) => { const u = g.attributes.uv, n = g.attributes.normal; for (let i = 0; i < u.count; i++) { const [a, b] = f(n.getX(i), n.getY(i), n.getZ(i)); u.setXY(i, u.getX(i) * a, u.getY(i) * b); } return g; };
const box = (x, y, z) => scaleUv(new THREE.BoxGeometry(x, y, z), (nx, ny) => (Math.abs(nx) > 0.5 ? [z, y] : Math.abs(ny) > 0.5 ? [x, z] : [x, y]));
const KNOT = { R: 0.75, r: 0.26 };
const knotLength = () => { let s = 0, was = null; for (let i = 0; i <= 600; i++) { const u = i / 600 * 4 * Math.PI, q = 1.5 * u, p = new THREE.Vector3(KNOT.R * (2 + Math.cos(q)) * 0.5 * Math.cos(u), KNOT.R * (2 + Math.cos(q)) * Math.sin(u) * 0.5, KNOT.R * Math.sin(q) * 0.5); if (was) s += p.distanceTo(was); was = p; } return s; };
const GEOS = {
  sphere: () => scaleUv(new THREE.SphereGeometry(1, 128, 64), () => [2 * Math.PI, Math.PI]),
  wall: () => box(3.4, 2.2, 0.25), box: () => box(1.6, 1.6, 1.6),
  cylinder: () => scaleUv(new THREE.CylinderGeometry(0.8, 0.8, 2, 96, 1), (nx, ny) => (Math.abs(ny) > 0.5 ? [1.6, 1.6] : [2 * Math.PI * 0.8, 2])),
  knot: () => { const along = knotLength(); return scaleUv(new THREE.TorusKnotGeometry(KNOT.R, KNOT.r, 256, 48), () => [along, 2 * Math.PI * KNOT.r]); },
  sheet: () => scaleUv(new THREE.PlaneGeometry(2.2, 1.6), () => [2.2, 1.6]),
};
const mesh = new THREE.Mesh(GEOS[L.shape]()); scene.add(mesh);
const side = (m) => { const s = L.shape === 'sheet' ? THREE.DoubleSide : THREE.FrontSide; if (m.side !== s) { m.side = s; m.needsUpdate = true; } };
const stack = createStack(def, { res: L.res, onMaterial: (m) => { mesh.material = m; side(m); } });
function setShape() {
  mesh.geometry.dispose(); mesh.geometry = GEOS[L.shape](); mesh.geometry.computeTangents();   // styczne z modelu: gładki kierunkowy połysk (z pochodnych widać trójkąty)
  mesh.position.y = L.shape === 'wall' ? 1.1 : L.shape === 'sheet' ? 1.2 : 1.25; side(stack.material);
}

/* ---------------- materiał ---------------- */
let last = Promise.resolve();
function update() {   // → obietnica: ten opis już widać (false — zastąpił go nowszy)
  const t0 = performance.now();
  last = stack.set(def).then((ok) => { if (ok) { stack.dress(mesh); side(stack.material); showCost(); save(); status(stack.maps ? `${stack.maps.res} px · ${Math.round(performance.now() - t0)} ms` : ''); } return ok; });
  last.catch((e) => { status('Error: ' + e.message); if (window.LabLog) window.LabLog.add('error', e.stack || e.message); });
  writeJson(); showName(); return last;
}
let timer = 0; const soon = () => { clearTimeout(timer); timer = setTimeout(update, 60); };
const writeJson = () => { if (document.activeElement !== $('jsonText')) $('jsonText').value = JSON.stringify(differences(def), null, 1); };

// nazwa materiału na liście: wybrany, dopóki opis się z nim zgadza; po zmianie — „własny”
const showName = () => { $('material').value = JSON.stringify(differences(def)) === JSON.stringify(differences(material(L.material))) ? L.material : 'custom'; };
const choose = (id) => { const d = material(id); L.material = id; return use(d); };

/* ---------------- okno klocków ---------------- */
const shown = (f, v) => (f.type === 'range' ? (f.step < 1 ? v.toFixed(f.step < 0.01 ? 3 : f.step < 0.1 ? 2 : 1) : String(v)) + (f.unit || '') : '');
function control(f, value, set) {
  const out = el('output', { textContent: shown(f, value) }); let c;
  if (f.type === 'choice') { c = el('select'); for (const [v, label] of f.options) c.append(new Option(label, v)); c.value = value; c.onchange = () => set(c.value, true); }
  else if (f.type === 'color') { c = el('input', { type: 'color', value }); c.oninput = () => set(c.value); }
  else { c = el('input', { type: 'range', min: f.min, max: f.max, step: f.step }); c.value = value; c.oninput = () => { out.textContent = shown(f, +c.value); set(+c.value); }; }
  c.setAttribute('aria-label', f.label); return el('div', { className: 'row' }, el('span', { textContent: f.label }), c, out);
}
const rows = {};
function buildWindow() {
  $('base').replaceChildren(control({ label: 'Colour', type: 'color' }, def.color, (v) => { def.color = v; soon(); }), ...Object.entries(BASE).map(([k, f]) => control(f, def[k], (v) => { def[k] = v; soon(); })),
    control({ label: 'Seed', type: 'range', min: 1, max: 99, step: 1 }, Math.min(99, def.seed), (v) => { def.seed = v; soon(); }));
  const box = $('blocks'); box.replaceChildren();
  for (const [g, title] of Object.entries(GROUPS)) {
    box.append(el('h3', { textContent: title }));
    for (const b of Object.values(BLOCKS).filter((x) => x.group === g)) {
      const cb = el('input', { type: 'checkbox', checked: def.blocks[b.id].on }), fields = el('div', { className: 'skFields' }), need = el('p', { className: 'skNeed', textContent: 'Needs a pattern or ageing.' });
      cb.dataset.block = b.id; cb.onchange = () => { def.blocks[b.id].on = cb.checked; showBlock(b); showNeeds(); update(); };
      rows[b.id] = { row: el('div', { className: 'skBlock' }, el('label', { className: 'chk', title: b.note }, cb, el('span', { textContent: b.label })), need, fields), cb, fields, need };
      box.append(rows[b.id].row); showBlock(b);
    }
  }
  showNeeds();
}
function showBlock(b) {
  const { fields } = rows[b.id], v = def.blocks[b.id]; fields.hidden = !v.on || !Object.keys(b.fields).length; fields.replaceChildren(); if (fields.hidden) return;
  for (const [k, f] of Object.entries(fieldsOf(b, v))) fields.append(control(f, v[k], (x, rebuild) => { v[k] = x; if (rebuild && b.more) showBlock(b); soon(); }));
}
function showNeeds() { const run = new Set(active(def).map((b) => b.id)); for (const [id, r] of Object.entries(rows)) { const idle = def.blocks[id].on && !run.has(id); r.need.hidden = !idle; r.row.classList.toggle('idle', idle); } }
function showCost() {
  const c = stack.cost(), T = [['Blocks working', c.blocks], ['Shader', c.physical ? 'Physical' : 'Standard'], ['Texture reads', c.reads], ['Map memory', c.bytes ? (c.bytes / 1048576).toFixed(1) + ' MB' : '0'], ['Scene drawn again', c.extraPass ? 'yes' : 'no']];
  $('cost').replaceChildren(...T.map(([a, b]) => el('tr', {}, el('td', { textContent: a }), el('td', { textContent: b }))));
}
function use(d) { clearTimeout(timer); def = normalize(d); buildWindow(); return update(); }
$('plain').onclick = () => { for (const [id, b] of Object.entries(BLOCKS)) def.blocks[id].on = !!b.on; use(def); };

/* ---------------- pozostałe kontrolki ---------------- */
$('material').append(new Option('Template (plain colour)', 'template'), ...Object.entries(MATERIALS).map(([id, m]) => new Option(m.label, id)), Object.assign(new Option('Own (changed)', 'custom'), { disabled: true }));
$('material').onchange = () => choose($('material').value);
Object.entries(LIGHTS).forEach(([id, l]) => $('light').append(new Option(l.label, id)));
$('shape').onchange = () => { L.shape = $('shape').value; save(); setShape(); };
$('light').onchange = () => { L.light = $('light').value; save(); stage.setLight(L.light); aim(); };
$('spin').onchange = () => { L.spin = $('spin').checked; save(); };
$('res').onchange = () => { L.res = +$('res').value; save(); stack.setRes(L.res).then(showCost); };
for (const f of ['sunEl', 'sunAz']) $(f).oninput = () => { L[f] = +$(f).value; $(f + 'V').textContent = L[f] + '°'; save(); aim(); };
function aim() { const e = L.sunEl * Math.PI / 180, a = L.sunAz * Math.PI / 180; stage.aimSun(new THREE.Vector3(Math.cos(e) * Math.sin(a), Math.sin(e), Math.cos(e) * Math.cos(a))); }
$('jsonApply').onclick = async () => { try { const d = JSON.parse($('jsonText').value); check(d); $('jsonText').blur(); $('jsonMsg').textContent = 'Working…'; $('jsonMsg').textContent = await use(d) ? 'Applied.' : 'Replaced by a newer change.'; } catch (e) { $('jsonMsg').textContent = 'Not applied: ' + e.message; } };
$('jsonCopy').onclick = async () => { try { await navigator.clipboard.writeText($('jsonText').value); $('jsonMsg').textContent = 'Copied.'; } catch { $('jsonMsg').textContent = 'Copy it from the box.'; } };

/* ---------------- kamera ---------------- */
const orbit = createOrbit({ yaw: 0.5, pitch: 0.16, dist: 5.4, target: new THREE.Vector3(0, 1.15, 0), pitchMin: -0.1, pitchMax: 1.4, distMin: 1.3, distMax: 30, rot: 0.006, tilt: 0.005, zoom: 0.001 });
let drag = null; const cv = renderer.domElement;
cv.addEventListener('pointerdown', (e) => { drag = [e.clientX, e.clientY]; cv.setPointerCapture(e.pointerId); });
cv.addEventListener('pointermove', (e) => { if (!drag) return; orbit.rotate(e.clientX - drag[0], e.clientY - drag[1]); drag = [e.clientX, e.clientY]; });
onGestureEnd(cv, () => { drag = null; });
cv.addEventListener('wheel', (e) => { e.preventDefault(); orbit.zoomBy(e.deltaY); }, { passive: false });

/* ---------------- dla AI ---------------- */
// set(opis) — cały materiał (brak klocka = wyłączony); on(id, pola?) / off(id) — jeden klocek; get() — obecny opis; blocks() —
// klocki i ich pola z zakresami; materials() — materiały ze wzorca (same różnice); use(id) — wybór materiału; plain() — zwykły kolor; cost(). Obietnice kończą się, gdy zmianę widać.
const isObj = (o) => !!o && typeof o === 'object' && !Array.isArray(o);
function checkBlock(id, v) {
  if (typeof id !== 'string' || !Object.hasOwn(BLOCKS, id)) throw new Error(`no such block: ${typeof id === 'string' ? id.slice(0, 40) : typeof id} (blocks: ${Object.keys(BLOCKS).join(', ')})`);
  if (v !== undefined && !isObj(v)) throw new Error(`${id}: an object with fields`);
  const F = fieldsOf(BLOCKS[id]);
  for (const [k, x] of Object.entries(v || {})) {
    if (k === 'on') { if (typeof x !== 'boolean') throw new Error(`${id}.on: true or false`); continue; }
    if (!Object.hasOwn(F, k)) throw new Error(`${id}: no field ${k.slice(0, 40)} (fields: ${Object.keys(F).join(', ')})`);
    const f = F[k], ok = f.type === 'color' ? typeof x === 'string' && /^#[0-9a-f]{6}$/i.test(x) : f.type === 'choice' ? f.options.some(([o]) => o === x) : typeof x === 'number' && x >= f.min && x <= f.max;
    if (!ok) throw new Error(`${id}.${k}: ${f.type === 'color' ? 'a colour #rrggbb' : f.type === 'choice' ? 'one of ' + f.options.map(([o]) => o).join(', ') : `a number ${f.min}…${f.max}`}`);
  }
}
function check(d) {
  if (!isObj(d)) throw new Error('a material: { color, roughness, metalness, seed, blocks }');
  if (d.color !== undefined && !(typeof d.color === 'string' && /^#[0-9a-f]{6}$/i.test(d.color))) throw new Error('color: a colour #rrggbb');
  for (const k of ['roughness', 'metalness']) if (d[k] !== undefined && !(typeof d[k] === 'number' && d[k] >= 0 && d[k] <= 1)) throw new Error(`${k}: a number 0…1`);
  if (d.seed !== undefined && !(Number.isInteger(d.seed) && d.seed >= 1 && d.seed <= 99999)) throw new Error('seed: a whole number 1…99999');
  if (d.blocks !== undefined && !isObj(d.blocks)) throw new Error('blocks: an object { id: { on, … } }');
  for (const [id, v] of Object.entries(d.blocks || {})) { if (v === undefined) throw new Error(`${id}: an object with fields`); checkBlock(id, v); }
}
const with1 = (id, v) => ({ ...def, blocks: { ...def.blocks, [id]: { ...def.blocks[id], ...v } } });
// wynik tego wywołania: opis, który stoi; zastąpione nowszym — błąd, a nie cudzy opis
const mine = async (job) => { if (!await job) throw new Error('replaced by a newer change before it was ready'); return differences(stack.def); };
window.StackApi = {
  async set(d) { check(d); return mine(use(d)); },
  async on(id, fields) { checkBlock(id, fields); return mine(use(with1(id, { ...fields, on: true }))); },
  async off(id) { checkBlock(id); return mine(use(with1(id, { on: false }))); },
  async plain() { $('plain').onclick(); return mine(last); },
  async use(id) { return mine(choose(id)); },
  materials: () => structuredClone({ template: { label: 'Template' }, ...MATERIALS }),
  get: () => differences(def),
  blocks: () => Object.fromEntries(Object.values(BLOCKS).map((b) => [b.id, { label: b.label, note: b.note, needs: needsOf(b, Object.fromEntries(Object.entries(fieldsOf(b)).map(([k, f]) => [k, f.def]))), fields: Object.fromEntries(Object.entries(fieldsOf(b)).map(([k, f]) => [k, f.type === 'range' ? { min: f.min, max: f.max, def: f.def } : f.type === 'choice' ? { options: f.options.map(([o]) => o), def: f.def } : { color: f.def }])) }])),
  cost: () => stack.cost(),
};
function apiTab() {
  if (!window.LabConsole) return;
  const ta = el('textarea', { className: 'mono', rows: 5, spellcheck: false, value: JSON.stringify({ color: '#9a4b35', blocks: { pattern: { on: true, kind: 'brick', tile: 1.2 }, bumps: { on: true }, depth: { on: true, depth: 0.05 } } }) });
  const out = el('p', { className: 'note', textContent: 'A description as JSON; blocks that are not given are off.' }), go = el('button', { type: 'button', textContent: 'Set (StackApi.set)' });
  go.onclick = async () => { try { out.textContent = JSON.stringify(await window.StackApi.set(JSON.parse(ta.value))).slice(0, 300); } catch (e) { out.textContent = 'Error: ' + e.message; } };
  window.LabConsole.addTab({ id: 'stackapi', title: 'API', titlePl: 'API', el: el('div', { className: 'matApi' }, ta, go, out) });
}
if (window.LabConsole) apiTab(); else addEventListener('load', apiTab);

/* ---------------- pętla ---------------- */
const resize = () => fitTo(renderer, camera, look); addEventListener('resize', resize);
let was = performance.now();
function frame(now) {
  const dt = Math.min(0.05, Math.max(0, now - was) / 1000); was = now; if (L.spin) mesh.rotation.y += dt * 0.25;
  orbit.position(camera); camera.lookAt(orbit.target); stage.update(dt, camera); look.sun(camera, stage.sunDir);
  window.LabPerf.begin(renderer); look.render(scene, camera); window.LabPerf.end(renderer); requestAnimationFrame(frame);
}
$('shape').value = L.shape; $('light').value = L.light; $('spin').checked = L.spin; $('res').value = String(L.res);
for (const f of ['sunEl', 'sunAz']) { $(f).value = L[f]; $(f + 'V').textContent = L[f] + '°'; }
stage.setLight(L.light); aim(); resize(); setShape(); buildWindow(); update();
window.__stack = { stage, scene, camera, orbit, mesh, stack, renderer };
requestAnimationFrame(frame);
