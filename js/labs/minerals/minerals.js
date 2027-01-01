// Laboratorium minerałów: przecięty i wypolerowany agat (AgateKit, js/models/rocks/agate.js) na podstawce w studiu —
// odmiany (Botswana, Brazylia, Jezioro Górne, Urugwaj z warstwami onyksowymi, geoda ametystowa, tygrysie oko), inny
// kamień tej samej odmiany (ziarno), wielkość, jedna połówka albo obie rozłożone jak książka, oświetlenie (studio, okno,
// reflektor). Odbicia na wypolerowanej powierzchni z mapy otoczenia studia (softboksy). Grupa Geologia ze skałami
// (labs/rocks.html). Z Tornado.io (laboratorium skał i minerałów 0.3.1): u nas własny renderer studia (bez nieba sceny
// bazowej — studio fotograficzne), kamera orbitalna laboratoriów, światło w oknie standardowym. Dla AI: MineralsApi.
import * as THREE from '../../../vendor/three/three.module.js';
import { LookPipeline, LOOK_PRESETS } from '../../render/sea/look.js';
import { AGATE_KINDS, AGATE_DEFAULTS, makeAgate } from '../../models/rocks/agate.js';
import { loadState } from '../shared/saved.js';
import { createOrbit } from '../shared/orbit.js';
import { fitTo } from '../shared/view.js';
import { num, int, own, vec, isObj } from '../shared/args.js';
import { onGestureEnd } from '../../core/gesture.js';
import { examine } from '../../../tools/doctor/modeldoctor.js';
import { T, translateDom } from './lang.js';
import { createRenderer, rendererName, finish } from '../../render/renderer.js';
import { pmremFor } from '../../render/pmrem.js';
import { envOnlyReflections } from '../../render/env-reflections.js';

const $ = (id) => document.getElementById(id);
const el = (tag, props = {}, ...kids) => { const e = document.createElement(tag); Object.assign(e, props); kids.forEach((k) => e.append(k)); return e; };
const KEY = document.documentElement.dataset.saved || 'gameLab.minerals.v1';   // strona porównania ma własny zapis
const LIGHTS = { studio: ['Studio', 'Studio'], window: ['Okno, dzień', 'Window, daylight'], spot: ['Reflektor', 'Spotlight'] };
const DETAILS = [[0.6, 'szybka', 'fast'], [1, 'zwykła', 'normal'], [1.4, 'wysoka', 'high']];
const SIZE = [0.06, 0.2];   // wielkość kamienia (m) — suwak 6–20 cm
const S = loadState(KEY, { ...AGATE_DEFAULTS, halves: 1, light: 'studio', spin: false },
  { kind: (v) => Object.hasOwn(AGATE_KINDS, v), seed: (v) => Number.isInteger(v) && v >= 1 && v <= 99999, size: (v) => v >= SIZE[0] && v <= SIZE[1],
    detail: (v) => v >= 0.5 && v <= 1.5, halves: [1, 2], light: (v) => Object.hasOwn(LIGHTS, v), spin: (v) => typeof v === 'boolean' });
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* prywatny tryb */ } };
translateDom();

/* ---------------- scena: studio ---------------- */
envOnlyReflections();   // światło nieba odbija się raz — w mapie otoczenia
const renderer = createRenderer({ antialias: false, powerPreference: 'high-performance' }), look = new LookPipeline(renderer), pmrem = pmremFor(renderer), backend = rendererName(renderer);
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
$('view').append(renderer.domElement);
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(32, 1, 0.005, 50);
look.set({ ...LOOK_PRESETS.clean, tone: 1, exposure: 1.0, bloom: 0.25, vignette: 0.35, grain: 0.05 });

// tło: ciemny gradient (fotograficzne tło bez szwu)
function backdrop(top, bottom) {
  const c = document.createElement('canvas'); c.width = 4; c.height = 256; const g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 256);
  gr.addColorStop(0, top); gr.addColorStop(1, bottom); g.fillStyle = gr; g.fillRect(0, 0, 4, 256);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
// mapa otoczenia: pokój ze softboksami (świecące prostokąty) — z niej odbicia na polerowanym przekroju i kryształach
function studioEnv(kind) {
  const room = new THREE.Scene(), box = new THREE.Mesh(new THREE.BoxGeometry(10, 6, 10), new THREE.MeshBasicMaterial({ color: kind === 'spot' ? 0x050506 : kind === 'window' ? 0x3a3f46 : 0x1c1d20, side: THREE.BackSide }));
  box.position.y = 2; room.add(box);
  const panel = (w, h, col, I, p, at) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(I), side: THREE.DoubleSide })); m.position.set(...p); m.lookAt(...at); room.add(m); };
  if (kind === 'studio') { panel(3, 1.6, 0xffffff, 6, [0, 4.5, 1], [0, 0, 0]); panel(1, 3.5, 0xfff4e6, 3, [-4.5, 2, 1.5], [0, 0.5, 0]); panel(1, 3.5, 0xe8f0ff, 2.2, [4.5, 2, -1], [0, 0.5, 0]); }
  else if (kind === 'window') { panel(2.5, 3, 0xdfeaff, 9, [-4.9, 2.3, 0.5], [0, 2.3, 0.5]); panel(6, 2, 0xfff2dc, 0.8, [0, 4.9, 0], [0, 0, 0]); }
  else panel(0.8, 0.8, 0xfff0dd, 12, [1.5, 4.5, 2.5], [0, 0, 0]);
  try { return pmrem.fromScene(room, 0.02); } finally { room.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); }); }
}
// podstawka: krążek z czarnego aksamitu na niskim cokole z łupka
const PED = 0.06;
const ped = new THREE.Group(); scene.add(ped);
{
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.115, PED, 64), new THREE.MeshStandardMaterial({ color: 0x15161a, roughness: 0.6, envMapIntensity: 0.4 }));
  base.position.y = PED / 2; base.receiveShadow = base.castShadow = true;
  const velvet = new THREE.Mesh(new THREE.CylinderGeometry(0.104, 0.104, 0.004, 64), new THREE.MeshPhysicalMaterial({ color: 0x030304, roughness: 1, metalness: 0, sheen: 0.6, sheenColor: 0x15151b, sheenRoughness: 0.6, envMapIntensity: 0.15 }));
  velvet.position.y = PED + 0.002; velvet.receiveShadow = true; ped.add(base, velvet);
  const floor = new THREE.Mesh(new THREE.CircleGeometry(3, 64), new THREE.MeshStandardMaterial({ color: 0x0c0d0f, roughness: 0.95 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
}
const TOP = PED + 0.004;
const key = new THREE.DirectionalLight(0xfff3e4, 2.6), fill = new THREE.HemisphereLight(0xdde6f0, 0x16171a, 0.25), rim = new THREE.SpotLight(0xdfe9ff, 18, 3, 0.5, 0.6, 2);
key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.0002; key.shadow.normalBias = 0.002; key.shadow.radius = 5;
Object.assign(key.shadow.camera, { left: -0.3, right: 0.3, top: 0.3, bottom: -0.3, near: 0.1, far: 4 }); key.shadow.camera.updateProjectionMatrix();
key.target.position.set(0, TOP, 0); rim.target.position.set(0, TOP + 0.05, 0);
scene.add(key, key.target, fill, rim, rim.target);
let envRT = null;
function setLight(kind, next = studioEnv(kind)) {   // najpierw nowa mapa odbić: gdy się nie uda, zostaje poprzednie światło i zapis
  if (envRT) envRT.dispose(); envRT = next; scene.environment = envRT.texture; S.light = kind; save();
  if (scene.background && scene.background.isTexture) scene.background.dispose();   // poprzednie tło
  if (kind === 'studio') { scene.background = backdrop('#2b2d31', '#0c0d0f'); key.color.set(0xfff3e4); key.intensity = 2.6; key.position.set(-0.6, 1.1, 0.9); rim.intensity = 18; rim.position.set(0.5, 0.6, -0.8); fill.intensity = 0.25; scene.environmentIntensity = 1; }
  else if (kind === 'window') { scene.background = backdrop('#4a4f57', '#1b1d21'); key.color.set(0xfff0d6); key.intensity = 4.2; key.position.set(-1.4, 0.9, 0.35); rim.intensity = 0; fill.intensity = 0.4; scene.environmentIntensity = 0.9; }
  else { scene.background = backdrop('#0b0b0d', '#030304'); key.color.set(0xfff0dd); key.intensity = 5.5; key.position.set(0.5, 1.4, 0.8); rim.intensity = 10; rim.position.set(-0.5, 0.4, -0.7); fill.intensity = 0.03; scene.environmentIntensity = 0.5; }
  for (const b of document.querySelectorAll('#lightSeg button')) b.classList.toggle('on', b.dataset.l === kind);
}

/* ---------------- kamień ---------------- */
const turn = new THREE.Group(); turn.position.y = TOP; scene.add(turn);
let cur = null;   // { halves: [{ built, holder, pts }], data, tris, note, R }
const TILT = 0.42;   // przekrój zwrócony do kamery, odchylony do tyłu o tyle od pionu
const VELVET = 0.104;   // promień aksamitu przy podstawce domyślnej

// wierzchołki siatki w układzie uchwytu (holder bez obrotu): skorupa (cała zewnętrzna powierzchnia poza przekrojem)
function meshPoints(mesh, holder, every = 1) {
  holder.updateMatrixWorld(true); const M = new THREE.Matrix4().copy(holder.matrixWorld).invert().multiply(mesh.matrixWorld), p = mesh.geometry.attributes.position, out = [];
  for (let i = 0; i < p.count; i += every) out.push(new THREE.Vector3().fromBufferAttribute(p, i).applyMatrix4(M));
  return out;
}
// n — zmiany ustawień: nowy okaz powstaje obok obecnego, a okaz, ustawienia i zapis zmieniają się razem, dopiero po udanej budowie
function build(n = {}) {
  const t0 = performance.now(), W = { ...S, ...n }, halves = [];
  try { cutStone(W, halves); } catch (e) { for (const h of halves) h.built.dispose(); throw e; }
  if (cur) for (const h of cur.halves) { turn.remove(h.holder); h.built.dispose(); }
  turn.rotation.y = 0; for (const h of halves) turn.add(h.holder); turn.updateMatrixWorld(true);
  Object.assign(S, n); save(); place(halves);
  if (window.LabPerf) window.LabPerf.model(turn, performance.now() - t0);
}
// połówki okazu W do tablicy halves (jeszcze poza sceną)
function cutStone(W, halves) {
  const spec = { kind: W.kind, seed: W.seed, size: W.size, detail: W.detail };
  for (let i = 0; i < W.halves; i++) {
    const built = makeAgate(spec, T); halves.push({ built }); const holder = new THREE.Group(), inner = new THREE.Group();
    // druga połówka to lustrzane odbicie pierwszej (piła zabiera tylko ok. 1–2 mm)
    if (i === 1) { built.group.scale.z = -1; inner.rotation.y = Math.PI; }
    inner.add(built.group); holder.add(inner);
    built.group.traverse((o) => { if (o.isMesh && o.name !== 'face' && o.name !== 'quartz') o.castShadow = true; });
    // położenie: przekrój do kamery, odchylony do tyłu; dwie połówki rozłożone jak książka
    holder.rotation.set(-TILT, W.halves > 1 ? (i === 0 ? 0.14 : -0.14) : 0, 0, 'YXZ');
    const pts = meshPoints(built.group.getObjectByName('rind'), holder);
    Object.assign(halves[i], { holder, pts });
  }
}
function place(halves) {
  // na aksamicie: najniższy punkt skorupy na blacie, połówki obok siebie wg rzeczywistego obrysu z odstępem
  const gap = 0.006, boxes = halves.map((h) => { h.holder.position.set(0, 0, 0); h.holder.updateMatrix(); const b = new THREE.Box3(); for (const v of h.pts) b.expandByPoint(v.clone().applyMatrix4(h.holder.matrix)); return b; });
  const total = boxes.reduce((s, b) => s + b.max.x - b.min.x, 0) + gap * (halves.length - 1);
  let x = -total / 2, R = 0;
  halves.forEach((h, i) => {
    const b = boxes[i], w = b.max.x - b.min.x, cz = (b.min.z + b.max.z) / 2;
    h.holder.position.set(x - b.min.x, -b.min.y, -cz); x += w + gap;
    for (const [px, pz] of [[b.min.x, b.min.z], [b.max.x, b.min.z], [b.min.x, b.max.z], [b.max.x, b.max.z]]) R = Math.max(R, Math.hypot(px + h.holder.position.x, pz - cz));
  });
  // podstawka: aksamit większy, gdy kamienie by się nie zmieściły (zapas 1,5 cm)
  const k = Math.max(1, (R + 0.015) / VELVET); ped.scale.set(k, 1, k);
  const B = halves[0].built;
  cur = { halves, data: B.data, tris: halves.reduce((s, h) => s + h.built.tris, 0), note: B.note, R };
  setUI(); info();
  $('status').textContent = T(AGATE_KINDS[S.kind].namePl, AGATE_KINDS[S.kind].name) + (backend === 'WebGL' ? '' : ` · ${backend}`);
}

/* ---------------- okna ---------------- */
function setUI() {
  const kinds = el('div', { className: 'kinds' });
  for (const [id, k] of Object.entries(AGATE_KINDS)) { const b = el('button', { type: 'button', textContent: T(k.namePl, k.name), className: id === S.kind ? 'on' : '' }); b.onclick = () => change({ kind: id }); kinds.append(b); }
  const r = el('input', { type: 'range', min: SIZE[0] * 100, max: SIZE[1] * 100, step: 1, value: Math.round(S.size * 100) }), out = el('output', { textContent: `${Math.round(S.size * 100)} cm` });
  r.oninput = () => { out.textContent = `${r.value} cm`; }; r.onchange = () => change({ size: +r.value / 100 });
  const q = el('select', {}); for (const [v, pl, en] of DETAILS) q.append(el('option', { value: v, textContent: T(pl, en) }));
  if (!DETAILS.some(([v]) => v === S.detail)) q.append(el('option', { value: S.detail, textContent: `${T('własna', 'custom')} (${String(+S.detail.toFixed(2)).replace('.', T(',', '.'))})` }));   // wartość z API spoza listy
  q.value = String(S.detail); q.onchange = () => change({ detail: +q.value });
  const seed = el('input', { type: 'number', min: 1, max: 99999, step: 1, value: S.seed }); seed.onchange = () => { const v = Math.max(1, Math.min(99999, Math.round(+seed.value || 1))); change({ seed: v }); };
  $('rockSet').replaceChildren(el('h3', { textContent: T('Odmiana', 'Kind') }), kinds,
    el('div', { className: 'row' }, el('span', { textContent: T('Wielkość', 'Size') }), r, out),
    el('div', { className: 'row' }, el('span', { textContent: T('Kamień nr', 'Stone no.') }), seed, el('span')),
    el('div', { className: 'row' }, el('span', { textContent: T('Szczegóły', 'Detail') }), q, el('span')));
  for (const b of document.querySelectorAll('#halves button')) b.classList.toggle('on', +b.dataset.h === S.halves);
}
function lightUI() {
  const seg = $('lightSeg'); seg.replaceChildren();
  for (const [id, [pl, en]] of Object.entries(LIGHTS)) { const b = el('button', { type: 'button', textContent: T(pl, en), className: id === S.light ? 'on' : '' }); b.dataset.l = id; b.onclick = () => setLight(id); seg.append(b); }
}
function info() {
  const rows = cur.data.map(([pl, en, v]) => [T(pl, en), v]).concat([[T('Trójkąty', 'Triangles'), cur.tris.toLocaleString()]]);
  const doc = el('button', { type: 'button', textContent: T('Zbadaj doktorem modeli', 'Examine with the model doctor') }); doc.onclick = () => runDoctor();
  $('rockInfo').replaceChildren(el('p', { className: 'note', textContent: cur.note }), el('div', { className: 'stats' }, ...rows.flatMap(([a, b]) => [el('span', { textContent: a }), el('b', { textContent: b })])),
    el('div', { className: 'btns' }, doc), ...(cur.doc ? [cur.doc] : []));
}
// doktor modeli (tools/doctor/modeldoctor.js) na pokazywanej połówce: odwrócone ścianki, ścianki odwrócone do środka,
// prześwity, podwójne powierzchnie, części w powietrzu… (ten sam zestaw co node tools/doctor.mjs rocks/)
function runDoctor() {
  let res; try { res = examine(cur.halves[0].built.group, { planeEps: 0.0002 }); } catch (e) { res = { findings: [{ check: 'error', severity: 'error', parts: [String(e)], detail: '' }] }; }
  const f = res.findings.filter((q) => q.severity !== 'info');
  cur.doc = el('div', {}, el('p', { className: 'note', textContent: f.length ? T(`Uwagi: ${f.length}`, `Findings: ${f.length}`) : T('Czysto — bez uwag.', 'Clean — no findings.') }),
    ...f.slice(0, 12).map((q) => el('p', { className: 'note', textContent: `${q.check} (${q.severity}): ${q.parts.slice(0, 3).join(', ')}${q.detail ? ' — ' + q.detail : ''}` })));
  info(); return { findings: res.findings.map((q) => [q.check, q.severity, q.parts.join(', '), q.detail]) };
}
// refit — kadr do nowego okazu, chyba że w czasie przebudowy ktoś ustawił widok (viewNo) albo inny okaz
let viewNo = 0, order = 0, pend = {};   // order — ostatnia prośba o okaz (okno i API); pend — zmiany z okna, które jeszcze czekają na budowę
// zmiana z okna: gdy budowa się nie uda, kontrolki wracają do okazu, który stoi
const change = (n, refit) => rebuild(refit, n).catch((e) => { setUI(); $('status').textContent = e.message; });
async function rebuild(refit = false, n = {}) {
  Object.assign(pend, n); const L = window.LabLoad, v = viewNo, no = ++order;
  // nowsza prośba zastępuje starszą (zmiany z okna się składają; polecenie API je unieważnia)
  const make = () => { if (no !== order) { setUI(); return; } const m = pend; pend = {}; build(m); if (refit && v === viewNo) fit(); };
  if (L && L.run) await L.run(T('Przecinanie kamienia…', 'Cutting the stone…'), async (step) => { await step(T('Bryła, pasma i kryształy', 'Nodule, bands and crystals'), 0.3); make(); await step(T('Kompilacja shaderów', 'Compiling shaders'), 0.8); await renderer.compileAsync(scene, camera); });
  else make();
}

/* ---------------- kamera (js/labs/shared/orbit.js) ---------------- */
const orbit = createOrbit({ target: new THREE.Vector3(0, TOP + 0.04, 0), dist: 0.42, yaw: 0, pitch: 0.32, pitchMin: -0.1, pitchMax: 1.45, distMin: 0.05, distMax: 2, rot: 0.006, tilt: 0.005, zoom: 0.0011 }).watchKeys();
function fit() { viewNo++; const s = S.size * (S.halves > 1 ? 1.7 : 1); Object.assign(orbit, { dist: Math.max(0.16, s * 3.4), yaw: 0, pitch: 0.3 }); orbit.target.set(0, TOP + S.size * 0.35, 0); }
const cv = renderer.domElement; let drag = null;
cv.addEventListener('contextmenu', (e) => e.preventDefault());
cv.addEventListener('pointerdown', (e) => { viewNo++; cv.setPointerCapture(e.pointerId); drag = { x: e.clientX, y: e.clientY }; });
cv.addEventListener('pointermove', (e) => { if (!drag) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY; orbit.rotate(dx, dy); });
onGestureEnd(cv, () => { drag = null; });   // koniec gestu także przy anulowaniu
cv.addEventListener('wheel', (e) => { e.preventDefault(); viewNo++; orbit.zoomBy(e.deltaY); }, { passive: false });
const resize = () => fitTo(renderer, camera, look);
addEventListener('resize', resize); resize();

/* ---------------- pętla ---------------- */
let last = performance.now(), running = true;
function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000); last = now;
  if (S.spin && !drag) turn.rotation.y += dt * 0.3;
  orbit.moveKeys(dt, 0.1);
  orbit.place(camera);
  if (cur) for (const h of cur.halves) h.built.tick(dt, camera, key.position);   // pas światła tygrysiego oka
  if (window.LabPerf) window.LabPerf.begin(renderer);
  look.render(scene, camera);
  if (window.LabPerf) window.LabPerf.end(renderer);
}
function loop(now) { if (running) frame(now); requestAnimationFrame(loop); }

for (const b of document.querySelectorAll('#halves button')) b.onclick = () => change({ halves: +b.dataset.h }, true);
$('reroll').onclick = () => change({ seed: 1 + Math.floor(Math.random() * 99999) });
$('spin').checked = S.spin; $('spin').onchange = () => { S.spin = $('spin').checked; save(); if (!S.spin) turn.rotation.y = 0; };
$('fit').onclick = fit;

// MineralsApi: kinds(), set({ kind, seed, size, detail, halves, light, fit }), state(), view(target, dist, yaw, pitch),
// doctor(), pause(true) — zatrzymana pętla, frame() — jedna klatka (zrzuty), renderer — 'WebGL' | 'WebGPU' | 'WebGL2',
// camera — { target, dist, yaw, pitch } do view(…), bench(n) → ms na klatkę: n klatek bez czekania na odświeżanie ekranu, razem z pracą karty (strona porównania tools/webgpu.html). Zły argument — błąd z opisem, nic się nie zmienia.
window.MineralsApi = {
  kinds: () => Object.keys(AGATE_KINDS),
  set(o = {}) {
    if (!isObj(o)) throw new Error('set: an object { kind, seed, size, detail, halves, light, fit }');
    const n = {};
    if (o.kind !== undefined) { own(AGATE_KINDS, o.kind, 'kind'); n.kind = o.kind; }
    if (o.seed !== undefined) n.seed = int(o.seed, 'seed', 1, 99999);
    if (o.size !== undefined) n.size = num(o.size, 'size (m)', SIZE[0], SIZE[1]);
    if (o.detail !== undefined) n.detail = num(o.detail, 'detail', 0.5, 1.5);
    if (o.halves !== undefined) n.halves = int(o.halves, 'halves', 1, 2);
    if (o.light !== undefined) own(LIGHTS, o.light, 'light');
    const env = o.light !== undefined ? studioEnv(o.light) : null;   // oba wyniki gotowe przed zmianą: błąd jednego zostawia i okaz, i światło
    order++; pend = {}; try { build(n); } catch (e) { if (env) env.dispose(); throw e; }
    if (env) setLight(o.light, env); if (o.fit !== false) fit(); else viewNo++;
    return this.state();
  },
  state: () => ({ rest: cur && cur.halves.map((h) => { h.holder.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(h.built.group.getObjectByName('rind'), true); return { minY: +(b.min.y - TOP).toFixed(5), x: [+b.min.x.toFixed(4), +b.max.x.toFixed(4)], z: [+b.min.z.toFixed(4), +b.max.z.toFixed(4)] }; }), pedR: +(VELVET * ped.scale.x).toFixed(3), kind: S.kind, seed: S.seed, size: S.size, detail: S.detail, halves: S.halves, light: S.light, tris: cur && cur.tris, data: cur && cur.data.map(([pl, , v]) => [pl, v]) }),
  view(target, dist = 0.4, yaw = 0, pitch = 0.3) {
    const t = target == null ? null : vec(target, 3, 'target'), d = num(dist, 'dist', 0.05, 2), y = num(yaw, 'yaw', -1e3, 1e3), p = num(pitch, 'pitch', -0.1, 1.45);
    viewNo++; if (t) orbit.target.set(...t); Object.assign(orbit, { dist: d, yaw: y, pitch: p });
  },
  pause(on) { running = !on; }, frame: () => frame(performance.now()), doctor: () => runDoctor(), renderer: backend,
  get camera() { return { target: orbit.target.toArray(), dist: orbit.dist, yaw: orbit.yaw, pitch: orbit.pitch }; },
  async bench(n = 60) {
    const k = int(n, 'bench: frames', 1, 2000), was = running; running = false;
    try { frame(performance.now()); await finish(renderer); const t0 = performance.now(); for (let i = 0; i < k; i++) frame(performance.now()); await finish(renderer); return (performance.now() - t0) / k; } finally { running = was; }
  },
};

setLight(S.light); lightUI(); build(); fit();
renderer.compileAsync(scene, camera).catch(() => {}).finally(() => { if (window.LabLoad && window.LabLoad.done) window.LabLoad.done(); });
requestAnimationFrame(loop);
