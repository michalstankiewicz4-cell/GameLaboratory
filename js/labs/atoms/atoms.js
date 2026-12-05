// Laboratorium atomowe (labs/atoms.html): tablica Mendelejewa (AtomKit js/models/atoms/elements.js), model atomu
// (atom.js), nuklidy NUBASE2020 i reakcje w akceleratorze (js/behaviors/nuclear/), model akceleratora (AccelKit
// js/models/accelerator/). Okna: Opis, Tablica Mendelejewa, Pierwiastek (karta i izotopy), Akcelerator (tarcza, wiązka,
// energia, prąd, czas → strzał: oczekiwane i wylosowane liczby jąder; jedno zderzenie krok po kroku), Nuklidy (mapa N × Z
// z trybami rozpadu, łańcuch rozpadów), Kamera, Wydajność. Widok: atom wybranego izotopu albo linia wiązki / jej część.
// Dla AI: AtomsApi.
import * as THREE from '../../../vendor/three/three.module.js';
import { createLabStage } from '../shared/lab-stage.js';
import { createOrbit } from '../shared/orbit.js';
import { loadState, pick, ownKey } from '../shared/saved.js';
import { LOOK_DEFAULTS } from '../../render/sea/look.js';
import { onGestureEnd } from '../../core/gesture.js';
import { ELEMENTS, CATS, element, nuclideLabel, PARTICLES } from '../../models/atoms/elements.js';
import { buildAtom } from '../../models/atoms/atom.js';
import { buildAccelerator, buildPart, PARTS, disposeModel } from '../../models/accelerator/index.js';
import { loadNuclides, DECAY } from '../../behaviors/nuclear/nuclides.js';
import { bombard, collide, mainChain } from '../../behaviors/nuclear/reaction.js';
import { drawNuclideChart, DECAY_COLORS, decayClass } from '../../render/atoms/table.js';
import { makeMaterial, PRESETS } from '../../render/materials/matkit.js';
import { metricUV } from '../../render/materials/metric-uv.js';

const $ = (id) => document.getElementById(id);
const PL = ((window.LabMenu && window.LabMenu.LANG) || 'en') === 'pl';
const T = (en, pl) => (PL ? pl : en);
if (PL) {
  document.documentElement.lang = 'pl';
  for (const e of document.querySelectorAll('[data-pl]')) if (e.tagName !== 'TITLE') e.textContent = e.dataset.pl;
  for (const e of document.querySelectorAll('[data-tip-pl]')) e.title = e.dataset.tipPl;
  const tp = document.querySelector('title[data-pl]'); if (tp) document.title = tp.dataset.pl;
} else for (const e of document.querySelectorAll('[data-tip]')) e.title = e.dataset.tip;
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const num = (v, d = 2) => v.toLocaleString(PL ? 'pl-PL' : 'en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
const sci = (v) => { if (!Number.isFinite(v)) return '—'; if (v === 0) return '0'; const e = Math.floor(Math.log10(Math.abs(v))); if (e >= -2 && e < 5) return num(v, v < 10 ? 2 : 0); return `${num(v / 10 ** e, 2)}·10${String(e).split('').map((d) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[d] || '⁻').join('')}`; };
const ename = (Z) => { const e = element(Z); return e ? (PL ? e.namePl : e.name) : ''; };
function halfLife(t) {
  if (t === Infinity) return T('stable', 'trwały');
  if (t === 0) return T('unbound', 'niezwiązany');
  if (t == null) return '?';
  const Y = 31556926, u = [[Y * 1e9, T('Gy', 'mld lat')], [Y * 1e6, T('My', 'mln lat')], [Y * 1e3, T('ky', 'tys. lat')], [Y, T('y', 'lat')], [86400, 'd'], [3600, 'h'], [60, 'min'], [1, 's'], [1e-3, 'ms'], [1e-6, 'µs'], [1e-9, 'ns'], [1e-12, 'ps'], [1e-15, 'fs'], [1e-18, 'as'], [1e-21, 'zs'], [1e-24, 'ys']];
  for (const [s, n] of u) if (t >= s) return `${num(t / s, t / s < 10 ? 2 : t / s < 100 ? 1 : 0)} ${n}`;
  return `${sci(t)} s`;
}

/* ---------------- stan ---------------- */
const KEY = 'gameLab.atoms.v1';
const ENERGY = (i) => 0.1 * Math.pow(10, i / 1000 * 4.7);   // 0,1 MeV … 5 GeV (skala logarytmiczna)
const CURRENT = [1e9, 1e10, 1e11, 1e12, 6.24e12, 1e13, 1e14];
const TIME = [[1, '1 s'], [60, '1 min'], [3600, '1 h'], [86400, T('1 day', '1 doba')], [604800, T('1 week', '1 tydzień')], [2592000, T('30 days', '30 dni')], [31556926, T('1 year', '1 rok')]];
const DEF = { Z: 2, A: 4, mode: 'atom', style: 'bohr', part: 'line', tZ: 2, tA: 4, beam: 'ion', bZ: 2, bA: 4, energy: 600, current: 4, time: 2 };
const zOk = (v) => Number.isInteger(v) && v >= 1 && v <= 118, aOk = (v) => Number.isInteger(v) && v >= 1 && v <= 400;
const CHOICES = { Z: zOk, A: aOk, tZ: zOk, tA: aOk, bZ: zOk, bA: aOk, mode: ['atom', 'accel'], style: ['bohr', 'cloud'], part: (v) => v === 'line' || ownKey(PARTS)(v), beam: ['p', 'n', 'e', 'ion'],
  energy: (v) => v >= 0 && v <= 1000, current: (v) => Number.isInteger(v) && v >= 0 && v < CURRENT.length, time: (v) => Number.isInteger(v) && v >= 0 && v < TIME.length };
const S = loadState(KEY, DEF, CHOICES);
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* tryb prywatny */ } };

/* ---------------- scena ---------------- */
if (window.LabLoad) window.LabLoad.step(T('Scene', 'Scena'), 0.2);
const stage = createLabStage($('view'), { far: 300, near: 0.01, surface: 'none' });
const { scene, camera, base, look } = stage;
base.setSkyMode('space'); base.sun.intensity = 0; base.hemi.intensity = 0;
look.set({ ...LOOK_DEFAULTS, exposure: 1.0, bloom: 0.6, vignette: 0.25 }, 'A');
const key = new THREE.DirectionalLight(0xfff1e0, 2.4); key.position.set(4, 7, 5); key.castShadow = true; key.shadow.mapSize.set(2048, 2048);
Object.assign(key.shadow.camera, { left: -10, right: 10, top: 10, bottom: -10, near: 0.5, far: 40 }); scene.add(key, key.target);
const fill = new THREE.HemisphereLight(0xcfe0ff, 0x2a2622, 0.9); scene.add(fill);
const floorMat = makeMaterial({ ...(({ label, ...d }) => d)(PRESETS.concrete), color: '#8d8a83', color2: '#6c6963', tile: 2, dirt: 0.25 }, { res: 512 }).material;
const floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 60).rotateX(-Math.PI / 2), floorMat); floor.receiveShadow = true; metricUV(floor); scene.add(floor);
const holder = new THREE.Group(); scene.add(holder);
let atom = null, accel = null, part = null;
function clearView() {
  if (atom) { holder.remove(atom.group); atom.dispose(); atom = null; }
  if (accel) { holder.remove(accel.group); disposeModel(accel.group); accel = null; }
  if (part) { holder.remove(part); disposeModel(part); part = null; }
}
function buildView() {
  clearView();
  const accelMode = S.mode === 'accel';
  floor.visible = accelMode; $('style').hidden = accelMode; $('part').hidden = !accelMode;
  if (!accelMode) {
    atom = buildAtom({ Z: S.Z, A: S.A, style: S.style, scale: 1 }); atom.group.position.y = 1.4; holder.add(atom.group);
    $('status').textContent = `${nuclideLabel(S.Z, S.A)} — ${ename(S.Z)} · ${atom.info.shells}`;
    if (window.LabPerf) window.LabPerf.modelRows([[T('Protons', 'Protony'), String(S.Z)], [T('Neutrons', 'Neutrony'), String(S.A - S.Z)], [T('Electrons', 'Elektrony'), String(S.Z)], [T('Shells', 'Powłoki'), atom.info.shells]]);
  } else if (S.part === 'line') {
    accel = buildAccelerator(); accel.group.position.x = -accel.length / 2; holder.add(accel.group);
    $('status').textContent = T(`Beam line ${num(accel.length, 1)} m · ${accel.info.elements} elements`, `Linia wiązki ${num(accel.length, 1)} m · ${accel.info.elements} elementów`);
    if (window.LabPerf) window.LabPerf.modelRows([[T('Length', 'Długość'), `${num(accel.length, 1)} m`], [T('Elements', 'Elementy'), String(accel.info.elements)]]);
  } else {
    part = buildPart(S.part); part.position.y = part.userData && part.userData.bottom != null ? -part.userData.bottom : 0.9; holder.add(part);
    $('status').textContent = PL ? PARTS[S.part].namePl : PARTS[S.part].name;
  }
  frame();
}

/* ---------------- kamera ---------------- */
const orbit = createOrbit({ target: new THREE.Vector3(0, 1.4, 0), dist: 4, yaw: 0.6, pitch: 0.3, distMin: 0.2, distMax: 60, pitchMin: -1.3 }).watchKeys();
function frame() {
  const b = new THREE.Box3().setFromObject(holder), c = b.getCenter(new THREE.Vector3()), r = b.getSize(new THREE.Vector3()).length() / 2 || 1;
  orbit.target.copy(c); orbit.dist = Math.max(0.6, r * (S.mode === 'accel' && S.part === 'line' ? 0.9 : 2.2));
}
const CAMS = {
  front: [T('Front', 'Z przodu'), () => { orbit.yaw = 0; orbit.pitch = 0.15; }],
  side: [T('Side', 'Z boku'), () => { orbit.yaw = 0.9; orbit.pitch = 0.3; }],
  top: [T('Top', 'Z góry'), () => { orbit.yaw = 0.3; orbit.pitch = 1.2; }],
  fit: [T('Fit', 'Dopasuj'), () => frame()],
};
$('cams').replaceChildren(...Object.entries(CAMS).map(([id, [label, f]]) => { const b = el('button', { type: 'button', textContent: label }); b.onclick = f; return b; }));
const cv = stage.renderer.domElement;
let drag = null;
cv.addEventListener('pointerdown', (e) => { drag = [e.clientX, e.clientY]; cv.setPointerCapture(e.pointerId); });
cv.addEventListener('pointermove', (e) => { if (!drag) return; orbit.rotate(e.clientX - drag[0], e.clientY - drag[1]); drag = [e.clientX, e.clientY]; });
onGestureEnd(cv, () => { drag = null; });
cv.addEventListener('wheel', (e) => { e.preventDefault(); orbit.zoomBy(e.deltaY); }, { passive: false });

/* ---------------- tablica Mendelejewa ---------------- */
const cells = new Map();
function tableUI() {
  const grid = $('ptable'); grid.replaceChildren();
  const at = new Map(ELEMENTS.map((e) => [`${e.col},${e.row}`, e]));
  for (let r = 1; r <= 10; r++) {
    if (r === 8) { grid.append(el('div', { className: 'gapRow' })); continue; }
    for (let c = 1; c <= 18; c++) {
      const e = at.get(`${c},${r}`);
      if (!e) { grid.append(el('div', { className: 'empty' })); continue; }
      const b = el('button', { type: 'button', title: `${e.Z} ${ename(e.Z)} — ${PL ? CATS[e.cat].namePl : CATS[e.cat].name}` }, el('small', { textContent: String(e.Z) }), e.symbol);
      b.style.background = CATS[e.cat].color;
      b.onclick = () => selectElement(e.Z);
      cells.set(e.Z, b); grid.append(b);
    }
  }
  $('legend').replaceChildren(...Object.values(CATS).map((c) => { const i = el('i'); i.style.background = c.color; return el('span', {}, i, PL ? c.namePl : c.name); }));
}
function markTable() { for (const [Z, b] of cells) b.classList.toggle('on', Z === S.Z); }

/* ---------------- pierwiastek ---------------- */
let NUC = null;
function defaultA(Z) {
  if (!NUC) return Math.max(Z, Math.round(element(Z).mass));
  const st = NUC.stable(Z); if (st.length) return st.reduce((a, b) => ((b.abundance || 0) > (a.abundance || 0) ? b : a)).A;
  const l = NUC.longest(Z); return l ? l.A : Math.max(Z, Math.round(element(Z).mass));
}
function selectElement(Z, A = null) {
  S.Z = Z; S.A = A && aOk(A) && A >= Z ? A : defaultA(Z); save(); markTable(); elementUI(); if (S.mode === 'atom') buildView();
}
function elementUI() {
  const e = element(S.Z), cat = CATS[e.cat];
  const sym = el('div', { className: 'elSym' }, el('small', { textContent: String(e.Z) }), e.symbol, el('small', { textContent: e.mass != null ? num(e.mass, e.mass > 200 ? 0 : 3) : '' }));
  sym.style.background = cat.color;
  const kv = [[T('Category', 'Kategoria'), PL ? cat.namePl : cat.name], [T('Group · period · block', 'Grupa · okres · blok'), `${e.group} · ${e.period} · ${e.block}`], [T('Electron configuration', 'Konfiguracja elektronowa'), e.config],
    [T('Shells', 'Powłoki'), e.shells.join(' · ')], [T('State at 20 °C', 'Stan w 20 °C'), e.phase ? T(e.phase, { gas: 'gaz', liquid: 'ciecz', solid: 'ciało stałe' }[e.phase] || e.phase) : '—'],
    [T('Density', 'Gęstość'), e.density != null ? `${num(e.density, 3)} ${e.phase === 'gas' ? 'g/l' : 'g/cm³'}` : '—'], [T('Melting · boiling', 'Topnienie · wrzenie'), `${e.melt != null ? num(e.melt - 273.15, 1) + ' °C' : '—'} · ${e.boil != null ? num(e.boil - 273.15, 1) + ' °C' : '—'}`],
    [T('Electronegativity', 'Elektroujemność'), e.en != null ? num(e.en, 2) : '—']];
  if (e.predicted) kv.push([T('Note', 'Uwaga'), T('properties predicted, not measured', 'właściwości przewidywane, nie zmierzone')]);
  $('elCard').replaceChildren(el('div', { className: 'elHead' }, sym, el('div', { className: 'elName', textContent: PL ? e.namePl : e.name }, el('small', { textContent: PL ? e.name : e.namePl }))),
    el('div', { className: 'kv' }, ...kv.flatMap(([a, b]) => [el('span', { textContent: a }), el('span', { textContent: b })])));
  if (!NUC) { $('isoList').textContent = T('Loading nuclides…', 'Wczytywanie nuklidów…'); return; }
  const iso = NUC.isotopes(S.Z).filter((n) => n.half === Infinity || (n.half != null && n.half >= 1e-6));
  $('isoList').replaceChildren(...iso.map((n) => {
    const b = el('button', { type: 'button', className: (n.half === Infinity ? 'stable ' : '') + (n.A === S.A ? 'on' : ''), textContent: nuclideLabel(n.Z, n.A), title: `${halfLife(n.half)}${n.abundance ? ' · ' + num(n.abundance, 2) + ' %' : ''}${n.year ? ' · ' + T('discovered', 'odkryty') + ' ' + n.year : ''}` });
    b.onclick = () => { S.A = n.A; S.tZ = n.Z; S.tA = n.A; save(); elementUI(); accelUI(); if (S.mode === 'atom') buildView(); };
    return b;
  }));
}

/* ---------------- akcelerator ---------------- */
// izotopy, z których da się zrobić tarczę albo wiązkę: trwałe i żyjące co najmniej minutę
const usable = (Z) => (NUC ? NUC.isotopes(Z).filter((n) => n.half === Infinity || (n.half != null && n.half >= 60)) : []);
function fillIso(sel, Z, A) {
  const list = usable(Z); sel.replaceChildren(...list.map((n) => el('option', { value: n.A, textContent: `${nuclideLabel(n.Z, n.A)} (${halfLife(n.half)})` })));
  if (!list.some((n) => n.A === A) && list.length) A = list.reduce((a, b) => ((b.abundance || 0) > (a.abundance || 0) || (a.half !== Infinity && b.half > a.half) ? b : a)).A;
  sel.value = A; return +sel.value;
}
function accelUI() {
  const opts = ELEMENTS.map((e) => el('option', { value: e.Z, textContent: `${e.Z} ${e.symbol} — ${ename(e.Z)}` }));
  $('tgtEl').replaceChildren(...opts.map((o) => o.cloneNode(true))); $('tgtEl').value = S.tZ;
  $('beamEl').replaceChildren(...opts); $('beamEl').value = S.bZ;
  $('beamKind').replaceChildren(...[['p', T('protons', 'protony')], ['n', T('neutrons', 'neutrony')], ['e', T('electrons', 'elektrony')], ['ion', T('ions', 'jony')]].map(([v, t]) => el('option', { value: v, textContent: t })));
  $('beamKind').value = S.beam;
  S.tA = fillIso($('tgtA'), S.tZ, S.tA); S.bA = fillIso($('beamA'), S.bZ, S.bA);
  $('beamEl').hidden = $('beamA').hidden = S.beam !== 'ion';
  $('energy').value = S.energy; $('current').value = S.current; $('time').value = S.time; outs();
}
function outs() {
  const E = ENERGY(S.energy), perU = S.beam === 'ion' ? E / S.bA : null;
  $('energyOut').textContent = `${E >= 1000 ? num(E / 1000, 2) + ' GeV' : num(E, E < 10 ? 2 : 1) + ' MeV'}${perU != null ? ' · ' + num(perU, 2) + '/u' : ''}`;
  $('currentOut').textContent = `${sci(CURRENT[S.current])} /s`; $('timeOut').textContent = TIME[S.time][1];
}
for (const [id, k] of [['tgtEl', 'tZ'], ['beamEl', 'bZ']]) $(id).addEventListener('change', () => { S[k] = +$(id).value; save(); accelUI(); });
for (const [id, k] of [['tgtA', 'tA'], ['beamA', 'bA']]) $(id).addEventListener('change', () => { S[k] = +$(id).value; save(); outs(); });
$('beamKind').addEventListener('change', () => { S.beam = $('beamKind').value; save(); accelUI(); });
for (const k of ['energy', 'current', 'time']) $(k).addEventListener('input', () => { S[k] = +$(k).value; save(); outs(); });
const beamSpec = () => (S.beam === 'ion' ? [S.bZ, S.bA] : S.beam);
let lastProducts = [];
function fire() {
  if (!NUC) return null;
  const r = bombard(NUC, { target: [S.tZ, S.tA], beam: beamSpec(), energy: ENERGY(S.energy), current: CURRENT[S.current], time: TIME[S.time][0] });
  const kv = [];
  if (r.kind === 'fusion') kv.push([T('Energy (centre of mass)', 'Energia (środek masy)'), `${num(r.ecm, 2)} MeV`], [T('Coulomb barrier', 'Bariera Coulomba'), `${num(r.barrier, 2)} MeV`], [T('Q of fusion', 'Q fuzji'), `${num(r.q, 2)} MeV`],
    [T('Compound nucleus', 'Jądro złożone'), `${nuclideLabel(r.cn.Z, r.cn.A)}, E* = ${num(r.cn.ex, 1)} MeV`], [T('Fusion cross-section', 'Przekrój czynny fuzji'), `${sci(r.sigma)} mb`]);
  else kv.push([T('Photonuclear cross-section (GDR)', 'Przekrój fotojądrowy (GDR)'), `${sci(r.sigma)} mb`]);
  if (r.pCN != null && r.pCN < 1) kv.push([T('Compound nucleus forms', 'Jądro złożone powstaje'), `${sci(r.pCN * 100)} %`]);
  kv.push([T('Particles in the beam', 'Cząstek w wiązce'), sci(r.beam)], [T('Reactions', 'Reakcji'), sci(r.reactions)], [T('Fissions', 'Rozszczepień'), `${sci(r.fissions.lambda)} → ${r.fissions.count}`]);
  $('fusion').replaceChildren(...kv.flatMap(([a, b]) => [el('span', { textContent: a }), el('span', { textContent: b })]));
  lastProducts = r.products.filter((p) => p.lambda > 1e-6).slice(0, 14);
  $('results').replaceChildren(...lastProducts.map((p) => {
    const n = NUC.get(p.Z, p.A), tr = el('tr', {}, el('td', { textContent: nuclideLabel(p.Z, p.A) }), el('td', { textContent: p.via === 'fission' ? T('fission', 'rozszczep.') : p.via }), el('td', { textContent: sci(p.lambda) }), el('td', { textContent: p.count >= 1e5 ? sci(p.count) : String(p.count) }), el('td', { textContent: n ? halfLife(n.half) : T('beyond the drip line', 'poza linią oderwania') }));
    tr.onclick = () => showChain(p.Z, p.A); return tr;
  }));
  if (!lastProducts.length) $('results').replaceChildren(el('tr', {}, el('td', { colSpan: 5, textContent: T('Nothing — the beam is below the barrier, or every nucleus formed falls apart.', 'Nic — wiązka poniżej bariery albo każde powstałe jądro się rozpada.') })));
  drawChart();
  if (accel) accel.flash(Math.min(1, Math.log10(1 + r.reactions) / 12), 3);   // widok linii wiązki: błysk w komorze tarczy
  return r;
}
$('fire').onclick = fire;
$('event').onclick = () => {
  if (!NUC) return;
  const c = collide(NUC, { target: [S.tZ, S.tA], beam: beamSpec(), energy: ENERGY(S.energy) });
  const NAME = { n: 'n', p: 'p', d: 'd', t: 't', h: '³He', a: 'α', 'γ': 'γ', fission: T('fission', 'rozszczepienie') };
  const parts = [];
  if (c.kind === 'elastic') parts.push(T('elastic scattering — the nuclei bounced off each other', 'rozpraszanie sprężyste — jądra odbiły się od siebie'));
  else if (c.kind === 'none') parts.push(T('the photon did not excite the nucleus', 'foton nie wzbudził jądra'));
  else {
    parts.push(`${nuclideLabel(c.cn.Z, c.cn.A)}* (E* ${num(c.cn.ex, 1)} MeV)`);
    for (const s of c.steps) parts.push(s.emit === 'fission' ? `→ ${NAME.fission}` : s.emit === 'γ' ? '→ γ' : `→ ${NAME[s.emit]} + ${nuclideLabel(s.Z, s.A)}${s.ex > 0.05 ? '*' : ''}`);
    if (c.products.length) parts.push('⇒ ' + c.products.map(([z, a]) => nuclideLabel(z, a)).join(' + '));
  }
  $('eventOut').textContent = parts.join(' ');
};

/* ---------------- nuklidy ---------------- */
let chartHit = null;
function drawChart() {
  if (!NUC) return;
  const c = $('nucChart'), x = c.getContext('2d'), mark = new Set(lastProducts.map((p) => `${p.Z}-${p.A}`));
  x.clearRect(0, 0, c.width, c.height);
  chartHit = drawNuclideChart(x, NUC, { x: 0, y: 0, w: c.width, h: c.height, zMax: 120, nMax: 180, bg: '#f7f4ee', mark: (Z, A) => (Z === S.Z && A === S.A ? '#f47d50' : mark.has(`${Z}-${A}`) ? '#d81b60' : null) });
}
$('nucChart').addEventListener('click', (e) => {
  if (!chartHit || !NUC) return;
  const c = $('nucChart'), r = c.getBoundingClientRect(), hit = chartHit.cellAt((e.clientX - r.left) * c.width / r.width, (e.clientY - r.top) * c.height / r.height);
  if (!hit) return; const n = NUC.get(hit.Z, hit.Z + hit.N); if (!n || hit.Z < 1) return;
  selectElement(hit.Z, n.A); showChain(n.Z, n.A); drawChart();
});
function showChain(Z, A) {
  if (!NUC) return;
  const ch = mainChain(NUC, Z, A), out = [];
  ch.forEach((s, i) => { out.push(el('b', { textContent: nuclideLabel(s.Z, s.A) }), el('i', { textContent: ` (${halfLife(s.half)})` })); if (s.mode) out.push(el('span', { textContent: ` —${DECAY[s.mode] ? (PL ? DECAY[s.mode].namePl : DECAY[s.mode].name) : s.mode}→ ` })); if (i < ch.length - 1 && !s.mode) out.push(' '); });
  $('chain').replaceChildren(el('div', { textContent: T('Decay chain (most likely branch):', 'Łańcuch rozpadów (najczęstsza gałąź):') }), ...out);
}
$('nucLegend').replaceChildren(...[['stable', T('stable', 'trwałe')], ['B-', 'β⁻'], ['B+', T('β⁺ / EC', 'β⁺ / wychwyt')], ['A', 'α'], ['SF', T('fission', 'rozszczepienie')], ['p', 'p'], ['n', 'n']].map(([k, t]) => { const i = el('i'); i.style.background = DECAY_COLORS[k]; return el('span', {}, i, t); }));

/* ---------------- pasek ---------------- */
$('mode').value = S.mode; $('style').value = S.style;
$('part').replaceChildren(el('option', { value: 'line', textContent: T('Whole beam line', 'Cała linia wiązki') }), ...Object.entries(PARTS).map(([id, p]) => el('option', { value: id, textContent: PL ? p.namePl : p.name })));
$('part').value = S.part;
$('mode').addEventListener('change', () => { S.mode = $('mode').value; save(); buildView(); });
$('style').addEventListener('change', () => { S.style = $('style').value; save(); buildView(); });
$('part').addEventListener('change', () => { S.part = $('part').value; save(); buildView(); });

/* ---------------- pętla ---------------- */
let last = performance.now(), t = 0;
function loop(now) {
  const dt = Math.min(0.1, Math.max(0, (now - last) / 1000)); last = now; t += dt;
  orbit.moveKeys(dt, 1); orbit.place(camera);
  if (atom) atom.update(t); if (accel) accel.update(t, dt);
  stage.render(dt);
  requestAnimationFrame(loop);
}

// AtomsApi — dla AI i testów:
//   element(Z | 'Fe') → dane pierwiastka; nuclide(Z, A) → dane NUBASE (null — nieznany); select(Z, A?) — wybór
//   bombard({ target: [Z, A], beam: 'p' | 'n' | 'e' | [Z, A], energy (MeV), current?, time? }) → wynik strzału
//   chain(Z, A) → łańcuch rozpadów; view('atom' | 'accel', part?); get() / set({ …stan }) — tylko poprawne pola
window.AtomsApi = {
  element(z) { const e = typeof z === 'string' ? ELEMENTS.find((x) => x.symbol.toLowerCase() === z.trim().toLowerCase()) : element(z); return e ? { ...e } : null; },
  nuclide(Z, A) { if (!NUC || !Number.isInteger(Z) || !Number.isInteger(A)) return null; const n = NUC.get(Z, A); return n ? { ...n } : null; },
  select(Z, A) { if (!zOk(Z)) return { ok: false, error: 'Z: whole number 1…118' }; selectElement(Z, A); return { ok: true, Z: S.Z, A: S.A }; },
  bombard(o = {}) { if (!NUC) return { ok: false, error: 'nuclide table still loading' }; try { return { ok: true, ...bombard(NUC, o) }; } catch (e) { return { ok: false, error: e.message }; } },
  chain(Z, A) { if (!NUC || !Number.isInteger(Z) || !Number.isInteger(A)) return null; return mainChain(NUC, Z, A); },
  view(mode = 'atom', p) { if (!['atom', 'accel'].includes(mode)) return { ok: false, modes: ['atom', 'accel'] }; if (p != null && !(p === 'line' || ownKey(PARTS)(p))) return { ok: false, parts: ['line', ...Object.keys(PARTS)] }; S.mode = mode; if (p) S.part = p; save(); $('mode').value = S.mode; $('part').value = S.part; buildView(); return { ok: true }; },
  get: () => ({ ...S }),
  set(o = {}) { const bad = pick(S, DEF, o, CHOICES); save(); accelUI(); elementUI(); markTable(); buildView(); return bad.length ? { ok: false, bad, state: { ...S } } : { ok: true, state: { ...S } }; },
  particles: PARTICLES,
};

tableUI(); markTable(); elementUI(); accelUI(); buildView();
requestAnimationFrame(loop);
if (window.LabLoad) window.LabLoad.step(T('Nuclides', 'Nuklidy'), 0.6);
loadNuclides().then((tab) => { NUC = tab; if (!zOk(S.A) && !aOk(S.A)) S.A = defaultA(S.Z); elementUI(); accelUI(); drawChart(); showChain(S.Z, S.A); if (window.LabLoad) window.LabLoad.step(T('Ready', 'Gotowe'), 1); })
  .catch((e) => { if (window.LabLog) window.LabLog.add('error', 'Nuclides: ' + e.message); $('isoList').textContent = T('Nuclide table failed to load.', 'Nie udało się wczytać tablicy nuklidów.'); });
