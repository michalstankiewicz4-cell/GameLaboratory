// Laboratorium powierzchni ciała (labs/skin.html): SkinKit (js/render/skin/skinkit.js) — skóra, sierść, pióra, łuski —
// na bryłach podglądu wielkości części ciała (kula jak głowa, kapsuła jak kończyna) w scenie bazowej
// (js/scene/stage.js: niebo, grunt, słońce z cieniem, odbicia z nieba). Okna: Powierzchnia (rodzaj, barwy,
// ziarno, wybory i pola rodzaju, kafelek), Mapy (podglądy, PNG), JSON, Światło (słońce, wiatr dla sierści), Wydajność.
// Dla AI: SkinApi.
import * as THREE from '../../../vendor/three/three.module.js';
import { createStage, LIGHTS } from '../../scene/stage.js';
import { LookPipeline, LOOK_DEFAULTS } from '../../render/sea/look.js';
import { KINDS, FIELDS, CHOICES, PRESETS, normalize, makeSurface, canvases } from '../../render/skin/skinkit.js';
import { createOrbit } from '../shared/orbit.js';
import { pick } from '../shared/saved.js';
import { fitTo } from '../shared/view.js';   // widok w wolnym środku (js/labs/shared/view.js)
import { onGestureEnd } from '../../core/gesture.js';
import { savePNG } from '../shared/png.js';
import { createRenderer } from '../../render/renderer.js';

const $ = (id) => document.getElementById(id);
const el = (tag, props = {}, ...kids) => { const e = document.createElement(tag); Object.assign(e, props); kids.forEach((k) => e.append(k)); return e; };

const KEY = 'gameLab.skin.v1';
let saved = null; try { saved = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch { saved = null; }
// zapis: tylko znane pola w dobrych typach (js/labs/shared/saved.js); opis powierzchni sprawdza SkinKit (zły — gotowy wzór)
const SHAPES = ['sphere', 'capsule', 'knot', 'plate', 'all'];
const L_DEF = { src: 'skin-fair', def: null, shape: 'sphere', light: 'afternoon', res: 512, sunEl: 35, sunAz: 140, spin: true, wind: 3 };
const L = { ...L_DEF };
pick(L, L_DEF, saved && typeof saved === 'object' ? saved : {}, { shape: SHAPES, light: Object.keys(LIGHTS), res: [256, 512, 1024], sunEl: (v) => v >= 2 && v <= 88, sunAz: (v) => v >= 0 && v <= 360, wind: (v) => v >= 0 && v <= 20, src: (v) => v === '' || Object.hasOwn(PRESETS, v) });
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(L)); } catch { /* prywatny tryb */ } };
const status = (s) => { $('status').textContent = s || ''; };
const presetDef = (id) => { const { label, ...d } = PRESETS[id]; return normalize(d); };
let def; try { def = normalize(L.def && typeof L.def === 'object' ? L.def : PRESETS[L.src || 'skin-fair']); } catch { def = presetDef('skin-fair'); L.src = 'skin-fair'; }

/* ---------------- scena ---------------- */
const renderer = createRenderer({ antialias: false, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
$('view').append(renderer.domElement);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(35, 1, 0.01, 9000);
const look = new LookPipeline(renderer); look.set({ ...LOOK_DEFAULTS }, 'A');
const stage = createStage(renderer, scene);
stage.setSurface('land', 0);

// bryły podglądu wielkości części ciała; uv — metry na całe UV [u, v] (powtórzenia tekstury z wielkości kafelka)
const GEOS = {
  sphere: { geo: () => new THREE.SphereGeometry(0.3, 128, 64), uv: [2 * Math.PI * 0.3, Math.PI * 0.3] },
  capsule: { geo: () => new THREE.CapsuleGeometry(0.12, 0.42, 24, 64), uv: [2 * Math.PI * 0.12, 0.42 + Math.PI * 0.12] },
  knot: { geo: () => new THREE.TorusKnotGeometry(0.22, 0.075, 256, 48), uv: [3.3, 2 * Math.PI * 0.075] },
  plate: { geo: () => new THREE.BoxGeometry(0.6, 0.03, 0.6), uv: [0.6, 0.6] },
};
const holder = new THREE.Group(); scene.add(holder);
let surface = null, items = [];
function clearItems() { for (const it of items) { holder.remove(it.object); it.object.children[0].geometry.dispose(); it.dispose(); } items = []; }
function dressShapes() {
  clearItems();
  if (!surface) return;
  const list = L.shape === 'all' ? Object.keys(GEOS) : [L.shape];
  list.forEach((k, i) => {
    const g = GEOS[k], it = surface.dress(g.geo());
    it.object.position.set(list.length > 1 ? (i - (list.length - 1) / 2) * 0.85 : 0, k === 'plate' ? 0.75 : 1, 0);
    if (k === 'plate') it.object.rotation.x = -0.5;
    if (k === 'capsule') it.object.rotation.z = 0.35;
    it.uvSize = g.uv; holder.add(it.object); items.push(it);
  });
  applyRepeat();
}
// powtórzenia tekstur na bryle: tyle kafelków, ile razy kafelek mieści się na bryle (każda bryła swoje — wspólne mapy,
// więc przy kilku bryłach powtórzenia z kuli)
function applyRepeat() {
  if (!surface || !items.length) return;
  const [u, v] = items.length > 1 ? GEOS.sphere.uv : items[0].uvSize;
  surface.setRepeat(Math.max(1, Math.round(u / def.tile)), Math.max(1, Math.round(v / def.tile)));
}
// metry na całe UV bryły (przy kilku bryłach — kuli)
const bodyUv = () => (L.shape === 'all' ? GEOS.sphere.uv : GEOS[L.shape].uv);
function frameCamera() {
  const all = L.shape === 'all';
  orbit.dist = all ? 3.6 : 1.6; orbit.target.set(0, 0.95, 0);
  stage.fitShadow(new THREE.Vector3(0, 1, 0), all ? 4 : 1.5);
}

/* ---------------- powierzchnia ---------------- */
// jedna budowa naraz; wywołanie w trakcie czeka na następną budowę (z najnowszym opisem) i dostaje jej wynik.
// build() — dla API: obietnica odrzucona przy błędzie; rebuild() — dla okna: błąd tylko w statusie i dzienniku
let busy = false, again = false, waiters = [];
const rebuild = () => build().catch(() => {});
function build() {
  if (busy) { again = true; return new Promise((ok, no) => waiters.push([ok, no])); }
  busy = true;
  return (async () => {
    let err = null;
    try {
      const t0 = performance.now(), res = +L.res;
      // długie budowy (prawdziwe włosy — rozsiewanie nasad, duża rozdzielczość) — karta ładowania z etapami
      const work = async (step) => {
        if (step) await step('Maps', 0.1);
        const s = makeSurface(def, { res, body: bodyUv() });   // rany i krew raz na całą bryłę
        if (step) await step(def.kind === 'fur' && def.furMode === 'strands' ? 'Growing the hairs' : 'Dressing the shapes', 0.6);
        clearItems(); if (surface) surface.dispose();
        surface = s; dressShapes();
        if (step) await step('Map previews', 0.9);
        drawMaps();
      };
      const long = res >= 1024 || def.kind === 'fur';
      if (long && window.LabLoad) await window.LabLoad.run('Generating the surface…', work); else await work();
      status(`${KINDS[surface.def.kind].label} · ${res} px · ${Math.round(performance.now() - t0)} ms`);
      $('jsonText').value = JSON.stringify(def, null, 1);
      L.def = def; save();
      window.LabPerf.model(holder, Math.round(performance.now() - t0));
    } catch (e) { err = e; status('Error: ' + e.message); if (window.LabLog) window.LabLog.add('error', e.stack || e.message); }
    busy = false;
    if (again) { again = false; const w = waiters.splice(0); build().then(() => w.forEach(([ok]) => ok()), (e) => w.forEach(([, no]) => no(e))); }
    if (err) throw err;
  })();
}
let timer = 0; const soon = (ms = 250) => { clearTimeout(timer); timer = setTimeout(rebuild, ms); };

/* ---------------- okna ---------------- */
const KIND_GROUP = { skin: 'Skin', fur: 'Fur', feathers: 'Feathers', scales: 'Scales' };
function fillPresets() {
  const s = $('preset'); s.replaceChildren();
  for (const [kind, label] of Object.entries(KIND_GROUP)) {
    const g = document.createElement('optgroup'); g.label = label;
    for (const [id, p] of Object.entries(PRESETS)) if (p.kind === kind) g.append(new Option(p.label, id));
    s.append(g);
  }
  s.append(new Option('— own —', ''));
  s.value = L.src;
}
Object.entries(KINDS).forEach(([id, k]) => $('kind').append(new Option(k.label, id)));
Object.entries(LIGHTS).forEach(([id, l]) => $('light').append(new Option(l.label, id)));
const CHOICE_LABEL = { bloodAge: 'Blood', relief: 'Look', furMode: 'Hair', furPattern: 'Pattern', featherPattern: 'Pattern', scaleType: 'Scales of', scalePattern: 'Pattern' };
const CHOICE_TEXT = { fresh: 'fresh', dried: 'dried', relief: 'relief (3D)', flat: 'flat (like bricks)', strands: 'real hairs', layers: 'layers (faster)', none: 'none', stripes: 'stripes (tiger)', spots: 'spots (cheetah)', rosettes: 'rosettes (leopard)', patches: 'patches', plain: 'plain', bars: 'bars', edged: 'edged', eye: 'eye (peacock)',
  reptile: 'a reptile', fish: 'a fish', dragon: 'a dragon', bands: 'bands', blotches: 'blotches (python)', diamonds: 'diamonds' };
const fmt = (f, v) => (f === 'wet' ? (v < 0.15 ? 'dry' : v < 0.6 ? 'damp' : 'wet') : f === 'tile' || f === 'length' || f === 'size' || f === 'patternScale' ? (v < 0.1 ? `${(v * 1000).toFixed(v < 0.01 ? 1 : 0)} mm` : `${(v * 100).toFixed(1)} cm`) : f === 'density' ? `${v} / cm` : f === 'shells' ? String(v) : (+v).toFixed(2));
function rangeRow(f) {
  const [label, lo, hi, step] = FIELDS[f], out = el('output', { textContent: fmt(f, def[f]) });
  const inp = el('input', { type: 'range', min: lo, max: hi, step, value: def[f] });
  inp.oninput = () => { def[f] = +inp.value; out.textContent = fmt(f, def[f]); custom(); soon(); };
  return el('div', { className: 'row' }, el('span', { textContent: label }), inp, out);
}
function show() {
  $('kind').value = def.kind; $('color').value = def.color; $('color2').value = def.color2; $('seed').value = def.seed;
  $('colorV').textContent = def.color; $('color2V').textContent = def.color2;
  $('choiceFields').replaceChildren(...KINDS[def.kind].choices.map((c) => {
    const s = el('select', {}); CHOICES[c].forEach((v) => s.append(new Option(CHOICE_TEXT[v] || v, v))); s.value = def[c];
    s.onchange = () => { def[c] = s.value; custom(); if (c === 'furMode') show(); rebuild(); };
    return el('div', { className: 'row' }, el('span', { textContent: CHOICE_LABEL[c] }), s, el('output'));
  }));
  // warstwy sierści — tylko w trybie warstw; prawdziwe włosy liczą się z gęstości
  $('kindFields').replaceChildren(...KINDS[def.kind].fields.filter((f) => !(f === 'shells' && def.furMode === 'strands')).map(rangeRow));
  $('commonFields').replaceChildren(...['tile', 'roughness', 'bump', 'wet', 'wounds', 'blood'].map(rangeRow));
}
$('preset').onchange = () => { const v = $('preset').value; if (!v) return; L.src = v; def = presetDef(v); show(); rebuild(); };
const custom = () => { if (L.src) { L.src = ''; $('preset').value = ''; } };
// inny rodzaj: pola rodzaju z jego pierwszego gotowego wzoru, barwy zostają
$('kind').onchange = () => { const k = $('kind').value, first = Object.keys(PRESETS).find((id) => PRESETS[id].kind === k); def = normalize({ ...presetDef(first), color: def.color, color2: def.color2, seed: def.seed }); custom(); show(); rebuild(); };
for (const f of ['color', 'color2']) $(f).oninput = () => { def[f] = $(f).value; $(f + 'V').textContent = def[f]; custom(); soon(); };
$('seed').onchange = () => { const v = Math.round(+$('seed').value); if (!(v >= 1 && v <= 99999)) { $('seed').value = def.seed; return; } def.seed = v; custom(); rebuild(); };
$('shape').onchange = () => { L.shape = $('shape').value; save(); if (def.wounds > 0 || def.blood > 0) rebuild(); else dressShapes(); frameCamera(); };   // rany rozłożone na nową bryłę
$('light').onchange = () => { L.light = $('light').value; save(); stage.setLight(L.light); aim(); };
$('spin').onchange = () => { L.spin = $('spin').checked; save(); };
$('res').onchange = () => { L.res = +$('res').value; save(); rebuild(); };
for (const f of ['sunEl', 'sunAz']) $(f).oninput = () => { L[f] = +$(f).value; $(f + 'V').textContent = L[f] + '°'; save(); aim(); };
$('wind').oninput = () => { L.wind = +$('wind').value; $('windV').textContent = L.wind + ' m/s'; save(); };
function aim() {
  const e = L.sunEl * Math.PI / 180, a = L.sunAz * Math.PI / 180;
  stage.aimSun(new THREE.Vector3(Math.cos(e) * Math.sin(a), Math.sin(e), Math.cos(e) * Math.cos(a)));
}

// mapy: miniatury (klik — PNG)
const MAP_NAMES = { albedo: 'Colour', normal: 'Normal', rough: 'Roughness', metal: 'Metalness', strand: 'Hairs' };
let lastCanvases = null;
function drawMaps() {
  lastCanvases = canvases(surface.maps);
  $('maps').replaceChildren(...Object.entries(lastCanvases).map(([k, c]) => {
    const fig = el('figure', { className: 'mapTile', title: 'Save as PNG' }), cap = el('figcaption', { textContent: MAP_NAMES[k] });
    c.className = 'mapImg'; fig.append(c, cap);
    const file = `skin-${surface.def.kind}-${k}-${surface.def.seed}.png`; fig.onclick = () => savePNG(c, file, status);   // nazwa z tej budowy, nie z ustawień, które dopiero czekają
    return fig;
  }));
}

// opis (JSON)
$('jsonApply').onclick = () => { try { def = normalize(JSON.parse($('jsonText').value)); custom(); show(); rebuild(); $('jsonMsg').textContent = 'Applied.'; } catch (e) { $('jsonMsg').textContent = 'Not applied: ' + e.message; } };
$('jsonCopy').onclick = async () => { try { await navigator.clipboard.writeText(JSON.stringify(def, null, 1)); $('jsonMsg').textContent = 'Copied.'; } catch { $('jsonMsg').textContent = 'Copy it from the box.'; } };

/* ---------------- kamera: orbita ---------------- */
const orbit = createOrbit({ yaw: 0.7, pitch: 0.18, dist: 1.6, target: new THREE.Vector3(0, 0.95, 0), pitchMin: -0.3, pitchMax: 1.4, distMin: 0.06, distMax: 20, rot: 0.006, tilt: 0.005, zoom: 0.0012 });
// przeciąganie — kamera; prawym przyciskiem albo z Shift — kręci bryłą (z rozpędem: sierść zostaje w tyle i dobija)
let drag = null, spinV = 0;
renderer.domElement.addEventListener('pointerdown', (e) => { drag = [e.clientX, e.clientY, e.button === 2 || e.shiftKey, performance.now()]; renderer.domElement.setPointerCapture(e.pointerId); });
renderer.domElement.addEventListener('contextmenu', (e) => e.preventDefault());
renderer.domElement.addEventListener('pointermove', (e) => {
  if (!drag) return;
  const dx = e.clientX - drag[0], dy = e.clientY - drag[1], now = performance.now();
  if (drag[2]) { const a = dx * 0.01; holder.rotation.y += a; spinV = Math.max(-14, Math.min(14, a / Math.max(0.008, (now - drag[3]) / 1000))); }
  else orbit.rotate(dx, dy);
  drag = [e.clientX, e.clientY, drag[2], now];
});
onGestureEnd(renderer.domElement, () => { drag = null; });   // koniec gestu także przy anulowaniu
renderer.domElement.addEventListener('wheel', (e) => { e.preventDefault(); orbit.zoomBy(e.deltaY); }, { passive: false });

/* ---------------- dla AI ---------------- */
// SkinApi: make(opis) — zastosuj (zwraca opis po sprawdzeniu; zły opis — błąd z opisem); preset(id); presets — gotowe;
// kinds — rodzaje, pola i wybory; def — obecny opis; maps() — mapy jako PNG (data URL); shells — warstwy sierści teraz
window.SkinApi = {
  make: async (d) => { if (!d || typeof d !== 'object' || Array.isArray(d)) throw new Error('make: a surface description { kind, … }'); const n = normalize(d); def = n; custom(); show(); await build(); return { ...def }; },
  preset: async (id) => { if (typeof id !== 'string' || !Object.hasOwn(PRESETS, id)) throw new Error(`SkinApi.preset: unknown preset "${typeof id === 'string' ? id : typeof id}" (${Object.keys(PRESETS).join(', ')})`); L.src = id; $('preset').value = id; def = presetDef(id); show(); await build(); return { ...def }; },
  get def() { return { ...def }; },
  presets: Object.fromEntries(Object.entries(PRESETS).map(([k, p]) => [k, p.label])),
  kinds: Object.fromEntries(Object.entries(KINDS).map(([k, x]) => [k, { label: x.label, fields: x.fields, choices: Object.fromEntries(x.choices.map((c) => [c, CHOICES[c]])) }])),
  maps: () => Object.fromEntries(Object.entries(lastCanvases || {}).map(([k, c]) => [k, c.toDataURL('image/png')])),
  get shells() { return items.map((it) => it.shells); },
  get strands() { return items.map((it) => it.strands); },
};
function apiTab() {
  if (!window.LabConsole) return;
  const box = el('div', { className: 'skinApi' });
  const ta = el('textarea', { className: 'mono', rows: 5, spellcheck: false, value: JSON.stringify({ kind: 'fur', color: '#d9832e', color2: '#1d140e', furPattern: 'stripes', length: 0.02, density: 34 }) });
  const go = el('button', { type: 'button', textContent: 'Make (SkinApi.make)' }), out = el('p', { className: 'note', textContent: 'A description as JSON; missing fields take the kind\'s defaults. Kinds: ' + Object.keys(KINDS).join(', ') + '.' });
  go.onclick = async () => { try { const r = await window.SkinApi.make(JSON.parse(ta.value)); out.textContent = 'Made: ' + JSON.stringify(r).slice(0, 200); } catch (e) { out.textContent = 'Error: ' + e.message; } };
  box.append(ta, go, out);
  window.LabConsole.addTab({ id: 'skinapi', title: 'API', titlePl: 'API', el: box });
}
if (window.LabConsole) apiTab(); else addEventListener('load', apiTab);

/* ---------------- pętla ---------------- */
function resize() { fitTo(renderer, camera, look); }
addEventListener('resize', resize);
let last = performance.now();
const windVec = [0, 0, 0];
function frame(now) {
  const dt = Math.min(0.05, Math.max(0, now - last) / 1000); last = now;
  if (L.spin) holder.rotation.y += dt * 0.25;
  if (!(drag && drag[2])) { holder.rotation.y += spinV * dt; spinV *= Math.exp(-dt * 0.9); }   // rozpęd gaśnie
  orbit.position(camera); camera.lookAt(orbit.target);
  windVec[0] = L.wind * 0.8; windVec[2] = L.wind * 0.6;   // wiatr z zachodu-południowego zachodu
  holder.updateMatrixWorld(true);
  for (const it of items) it.update(dt, camera, { wind: windVec });
  stage.update(dt, camera);
  look.sun(camera, stage.sunDir);
  window.LabPerf.begin(renderer); look.render(scene, camera); window.LabPerf.end(renderer);
  requestAnimationFrame(frame);
}
fillPresets(); show();
$('shape').value = L.shape; $('light').value = L.light; $('spin').checked = L.spin; $('res').value = String(L.res);
for (const f of ['sunEl', 'sunAz']) { $(f).value = L[f]; $(f + 'V').textContent = L[f] + '°'; }
$('wind').value = L.wind; $('windV').textContent = L.wind + ' m/s';
stage.setLight(L.light); aim();
resize(); frameCamera(); rebuild();
window.__skin = { stage, scene, camera, orbit, holder, get def() { return def; }, get surface() { return surface; }, get items() { return items; } };
requestAnimationFrame(frame);
