// Laboratorium materiałów budowlanych. Dwa tryby:
//   Budowanie — katalog (cegły sześciu rodzajów w czterech formatach, deski czterech gatunków, posadzki), element na
//     kursorze przyciąga się do siatki (js/models/building/builder.js), R — obrót o 90°, F — deska na sztorc, klik — postaw, prawy klik / Del —
//     usuń; cegły leżą na zaprawie (spoiny wsporne i czołowe), zestawienie materiałów w oknie Opis;
//   Wykończenie — narzędzia na licu muru (BuildKit finish.js): paca (nakładanie tynku gipsowego do zadanej grubości),
//     paca do wygładzania (tylko póki gips nie związał), papier ścierny (tylko suchy tynk), wałek z farbą (nie na mokrym);
//     schnięcie w czasie (behaviors/building/curing.js), upływ czasu na pasku.
// Zapis elementów w przeglądarce (tynk i farba — nie). Dla AI i testów: BuildingApi.
import { toNum, num as argNum, int, oneOf, vec, isObj } from '../shared/args.js';
import * as THREE from '../../../vendor/three/three.module.js';
import { createLabStage as createStage, WEATHER } from '../shared/lab-stage.js';   // wspólna scena bazowa (js/labs/shared/)
import * as BK from '../../models/building/index.js';
import { GYPSUM, PAINT } from '../../behaviors/land/building/curing.js';
import { createSite } from '../../behaviors/land/building/site.js';
const { createBuilder, encodeElements, placeElements, elementOk, exampleWall } = BK;   // układanie i mur z listy (js/models/building/builder.js)
import { BONDS, slots as bondSlots } from './bonds.js';
import { loadState, pick as pickOpts } from '../shared/saved.js';
import { listAssets, getAsset, saveAsset, removeAsset } from '../../scene/assets.js';
import { T, num, translateDom, weatherName } from './lang.js';
import { onGestureEnd, onFocusLoss } from '../../core/gesture.js';

const $ = (id) => document.getElementById(id);
const el = (tag, props = {}, ...kids) => { const e = document.createElement(tag); Object.assign(e, props); kids.forEach((k) => e.append(k)); return e; };
const KEY = 'gameLab.building.v1';
const S_DEF = { mode: 'build', speed: 600, weather: 'fair', sunEl: 38, sunAz: 215, cat: 'brick', type: 'full', fmt: 1, species: 'pine', bt: 0.025, bw: 0.15, bL: 2, floor: 'gres60', tool: 'apply', thick: 0.01, color: '#efe9dc', bond: 'none', wallN: 20, wallK: 10, wallDir: 0, anchor: null };
const S_CHOICES = { mode: ['build', 'finish'], speed: [1, 60, 600, 3600, 86400], weather: Object.keys(WEATHER), sunEl: (v) => v >= -6 && v <= 70, sunAz: (v) => v >= 0 && v <= 360, cat: ['brick', 'board', 'floor'], type: Object.keys(BK.BRICKS), fmt: [1, 0.75, 0.5, 0.25], species: Object.keys(BK.WOODS), bt: BK.BOARD.t, bw: BK.BOARD.w, bL: BK.BOARD.L, floor: Object.keys(BK.FLOORS), tool: ['apply', 'smooth', 'sand', 'paint'], thick: (v) => v >= 0.003 && v <= 0.02, color: (v) => /^#[0-9a-f]{6}$/i.test(v), bond: Object.keys(BONDS), wallN: (v) => Number.isInteger(v) && v >= 4 && v <= 80, wallK: (v) => Number.isInteger(v) && v >= 1 && v <= 30, wallDir: [0, 1], anchor: (v) => v === null || (Array.isArray(v) && v.length === 3 && v.every(Number.isInteger)) };
const S = loadState(KEY, S_DEF, S_CHOICES);
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* prywatny tryb */ } };
const status = (t) => { $('status').textContent = t || ''; };
translateDom();

const stage = createStage($('view'), { groundY: -0.15 });   // grunt pod spodem płyty (płyta wystaje 15 cm)
const { scene, camera, renderer } = stage;
// płyta fundamentowa 8 × 8 m (beton, wierzch na y = 0) — na niej murujemy i układamy posadzki
const SLAB = 8, slab = new THREE.Mesh(BK.boxesGeometry([[0, -0.075, 0, SLAB, 0.15, SLAB]]), BK.slabMat()); slab.receiveShadow = slab.castShadow = true; slab.userData.slab = true; scene.add(slab);
const world = new THREE.Group(); scene.add(world);
const B = createBuilder({ group: world }), site = createSite({ group: world, slab, builder: B });   // plac budowy: wskazywanie, duch, lica i narzędzia
let rot = 0, edge = false, placing = true, cand = null, hover = null;

/* ---------------- duch elementu na kursorze (plac budowy: js/behaviors/land/building/site.js) ---------------- */
const makeGhost = () => site.ghost(S.mode === 'build' && placing ? sel() : null);
const sel = () => (S.cat === 'brick' ? { kind: 'brick', type: S.type, fmt: S.fmt, rot } : S.cat === 'board' ? { kind: 'board', species: S.species, t: S.bt, w: S.bw, L: S.bL, rot, edge } : { kind: 'floor', type: S.floor, rot });
const showGhost = (c) => site.showGhost(c);

/* ---------------- podpowiedź: wzór wiązania ---------------- */
// gniazda wzoru w polach świata (kierunek ściany x albo z, początek S.anchor = [i, j, k]); stan: puste, zajęte zgodnie, zajęte inaczej
const hintG = new THREE.Group(); world.add(hintG);
const hintMat = [new THREE.LineBasicMaterial({ color: 0xffc04a, transparent: true, opacity: 0.95, depthTest: true }), new THREE.LineBasicMaterial({ color: 0xffc04a, transparent: true, opacity: 0.3 }), new THREE.LineBasicMaterial({ color: 0xff5040, transparent: true, opacity: 0.9 })];
const hintOn = () => S.mode === 'build' && S.cat === 'brick' && S.bond !== 'none' && S.anchor;
function hintSlots() {
  if (!hintOn()) return [];
  const [ai, aj, ak] = S.anchor;
  return bondSlots(S.bond, S.wallN, S.wallK).map((q) => {
    const x = S.wallDir ? { i: ai + q.b, j: aj + q.a, nx: q.wid, nz: q.len, rot: q.head ? 0 : 1 } : { i: ai + q.a, j: aj + q.b, nx: q.len, nz: q.wid, rot: q.head ? 1 : 0 };
    const c = { kind: 'brick', type: S.type, fmt: q.fmt, k: ak + q.k, ...x };
    const e = B.cells.get(`${c.i},${c.j},${c.k}`), st = !e ? 0 : e.i === c.i && e.j === c.j && e.nx === c.nx && e.nz === c.nz ? 1 : 2;
    return { ...c, st };
  });
}
function drawHint() {
  for (const l of hintG.children) l.geometry.dispose(); hintG.clear();   // materiały podpowiedzi są wspólne
  const L = hintSlots(); if (!L.length) return;
  const open = L.filter((q) => q.st !== 1), k0 = open.length ? Math.min(...open.map((q) => q.k)) : -1;
  const pos = [[], [], []];
  for (const q of L) {
    if (q.st === 1 || q.k > k0 + 1) continue;
    const b = B.brickBox(q), m = q.st === 2 ? 2 : q.k === k0 ? 0 : 1, P = pos[m], x0 = b.min.x, x1 = b.max.x, y0 = b.min.y, y1 = b.max.y, z0 = b.min.z, z1 = b.max.z;
    for (const [a, c] of [[[x0, y0, z0], [x1, y0, z0]], [[x1, y0, z0], [x1, y0, z1]], [[x1, y0, z1], [x0, y0, z1]], [[x0, y0, z1], [x0, y0, z0]], [[x0, y1, z0], [x1, y1, z0]], [[x1, y1, z0], [x1, y1, z1]], [[x1, y1, z1], [x0, y1, z1]], [[x0, y1, z1], [x0, y1, z0]], [[x0, y0, z0], [x0, y1, z0]], [[x1, y0, z0], [x1, y1, z0]], [[x1, y0, z1], [x1, y1, z1]], [[x0, y0, z1], [x0, y1, z1]]]) P.push(...a, ...c);
  }
  pos.forEach((P, m) => { if (!P.length) return; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); const l = new THREE.LineSegments(g, hintMat[m]); l.raycast = () => {}; hintG.add(l); });
}
// kandydat z podpowiedzią: jeśli punkt (środek zwykłego kandydata) wpada w puste gniazdo tej warstwy — gniazdo (format i obrót z wzoru)
function hinted(c) {
  if (!c || c.kind !== 'brick' || !c.box || !hintOn()) return c;
  const P = c.box.getCenter(new THREE.Vector3()), M = BK.MODULE;
  const q = hintSlots().find((s) => s.st === 0 && s.k === c.k && P.x >= s.i * M && P.x <= (s.i + s.nx) * M && P.z >= s.j * M && P.z <= (s.j + s.nz) * M);
  if (!q) return c;
  const v = B.validate({ ...q }); v.hint = true; return v;
}

/* ---------------- wskazywanie ---------------- */
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), cv = renderer.domElement;
function pointer(e) { const r = cv.getBoundingClientRect(); ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); ray.setFromCamera(ndc, camera); }
// trafienie: element (cegła, deska, posadzka), lico z tynkiem albo płyta (plac budowy — site.pick; grupa placu w zerze sceny)
const pick = (withFinish = false) => site.pick(ray.ray, withFinish);

/* ---------------- wykończenie: lica muru (site.surfaces, site.tool) ---------------- */
const SURF = site.surfaces;
let lastMsg = '';
function toolAt(h, dt) {
  const hex = parseInt(S.color.slice(1), 16), r = site.tool(h, dt, S.tool, { thick: S.thick, rgb: [hex >> 16 & 255, hex >> 8 & 255, hex & 255] });
  const msg = r.why ? T(r.why, WHY_EN[r.why] || r.why) : ''; if (msg !== lastMsg) { lastMsg = msg; status(msg); }
}
const WHY_EN = { 'Narzędzia działają na licu muru z cegieł.': 'The tools work on the face of a brick wall.', 'gips już związał — wygładzi go tylko papier ścierny': 'the plaster has set — only sandpaper will smooth it now', 'tynk jeszcze mokry — papier się zatyka': 'the plaster is still wet — the sandpaper clogs', 'tynk jeszcze mokry — farba nie zwiąże, poczekaj aż wyschnie': 'the plaster is still wet — the paint will not bond, wait until it dries' };

/* ---------------- początek ściany wzoru ---------------- */
let anchoring = false;
function setAnchor(h) {
  anchoring = false;
  if (!h) { status(''); return; }
  const M = BK.MODULE, k = h.el && h.el.kind === 'brick' && h.normal.y > 0.5 ? h.el.k + 1 : 0;
  if (h.el && !(h.el.kind === 'brick' && h.normal.y > 0.5)) { status(T('Początek ściany wskazuje się na płycie albo na wierzchu cegły.', 'The start of the wall is picked on the slab or on top of a brick.')); return; }
  S.anchor = [Math.round(h.point.x / M), Math.round(h.point.z / M), k]; save(); drawHint(); catUI(); status(T('Podpowiedź ustawiona — kliknij w złote obrysy, cegła sama dobierze format i obrót.', 'Hint set — click into the gold outlines, the brick picks its size and rotation itself.'));
}

/* ---------------- mysz i klawisze ---------------- */
let drag = null;
cv.addEventListener('contextmenu', (e) => e.preventDefault());
cv.addEventListener('pointerdown', (e) => {
  cv.setPointerCapture(e.pointerId);
  pointer(e);
  if (S.mode === 'finish' && e.button === 0) { const h = pick(true); if (h && (h.fin || (h.el && h.el.kind === 'brick' && Math.abs(h.normal.y) < 0.5))) { site.endStroke(); drag = { tool: true, t: performance.now() }; toolAt(h, 0.05); return; } }
  drag = { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, button: e.button };
});
cv.addEventListener('pointermove', (e) => {
  pointer(e);
  if (drag && drag.tool) { const now = performance.now(), dt = Math.min(0.1, (now - drag.t) / 1000); drag.t = now; toolAt(pick(true), dt); return; }
  if (drag) {
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY;
    if (Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) > 4) drag.moved = true;
    if (drag.moved) { orbit.yaw -= dx * 0.005; orbit.pitch = Math.max(0.02, Math.min(1.52, orbit.pitch + dy * 0.004)); }
    return;
  }
  if (S.mode === 'build') { hover = pick(); cand = placing && hover ? hinted(B.candidate(hover, sel())) : null; showGhost(cand); if (cand && !cand.ok) status(T(cand.why, WHYB_EN[cand.why] || cand.why)); else status(''); }
});
// gest przerwany: bez stawiania; praca narzędziem kończy się jak po puszczeniu
onGestureEnd(cv, () => { const d = drag; drag = null; site.endStroke(); if (d && d.tool) { save(); qty(); } }, { up: false });
cv.addEventListener('pointerup', (e) => {
  const d = drag; drag = null; site.endStroke(); if (!d || d.tool) { if (d && d.tool) { save(); qty(); } return; }
  if (d.moved) return;
  pointer(e);
  if (S.mode !== 'build') return;
  const h = pick();
  if (e.button === 2) { if (h && h.el) { site.remove(h.el); qty(); persist(); drawHint(); } return; }
  if (e.button === 0 && anchoring) { setAnchor(h); return; }
  if (e.button === 0 && placing) { const c = h ? hinted(B.candidate(h, sel())) : null; if (c && c.ok) { B.place(c); qty(); persist(); drawHint(); hover = pick(); cand = hover ? hinted(B.candidate(hover, sel())) : null; showGhost(cand); } else if (c) status(T(c.why, WHYB_EN[c.why] || c.why)); }
});
const WHYB_EN = { 'Cegły układa się na płycie fundamentowej albo na cegłach.': 'Bricks are laid on the foundation slab or on bricks.', 'Pod płytą nie da się murować.': 'You cannot lay bricks below the slab.', 'Tu już leży cegła.': 'There is a brick here already.', 'Cegła nie ma podparcia — pod nią musi być cegła niższej warstwy.': 'The brick has no support — a brick of the course below must be under it.', 'Koliduje z innym elementem.': 'Collides with another element.', 'Deskę kładzie się na poziomej powierzchni (wierzch płyty, cegły, deski).': 'A board is laid on a horizontal surface (the top of the slab, a brick, a board).', 'Posadzkę układa się na płycie.': 'Floors are laid on the slab.', 'Koliduje z innym elementem (z fugą).': 'Collides with another element (with the joint).' };
const held = new Set();
addEventListener('keyup', (e) => held.delete(e.code));
onFocusLoss(() => held.clear());
addEventListener('keydown', (e) => {
  if (e.target.closest('input,select,textarea')) return;
  if (['KeyW', 'KeyA', 'KeyS', 'KeyD'].includes(e.code)) held.add(e.code);
  if (e.code === 'KeyR') { rot = (rot + 1) % 4; refreshCand(); }
  if (e.code === 'KeyF') { edge = !edge; makeGhost(); refreshCand(); }
  if (e.code === 'Escape') { placing = !placing; makeGhost(); refreshCand(); status(placing ? '' : T('Układanie przerwane — Esc wznawia.', 'Placing paused — Esc resumes.')); }
  if ((e.code === 'Delete' || e.code === 'Backspace') && hover && hover.el) { site.remove(hover.el); qty(); persist(); drawHint(); hover = null; refreshCand(); }
  if (e.code === 'KeyH') document.querySelectorAll('[data-window]').forEach((p) => p.classList.toggle('hidden-panel'));
});
function refreshCand() { cand = placing && hover ? hinted(B.candidate(hover, sel())) : null; showGhost(cand); }
cv.addEventListener('wheel', (e) => { e.preventDefault(); orbit.dist = Math.min(40, Math.max(0.4, orbit.dist * Math.exp(e.deltaY * 0.0011))); }, { passive: false });

/* ---------------- kamera ---------------- */
const orbit = { target: new THREE.Vector3(0, 0.5, 0), dist: 4.5, yaw: 0.6, pitch: 0.4 };
const CAMS = { [T('Plac', 'Site')]: { yaw: 0.6, pitch: 0.42, dist: 6, t: [0, 0.4, 0] }, [T('Ściana', 'Wall')]: { yaw: 0.25, pitch: 0.15, dist: 2.4, t: [0.6, 0.55, 0] }, [T('Z bliska', 'Close up')]: { yaw: 0.3, pitch: 0.2, dist: 0.9, t: [0.4, 0.45, 0] }, [T('Z góry', 'From above')]: { yaw: 0, pitch: 1.4, dist: 6, t: [0, 0, 0] } };
const setCam = (v) => { Object.assign(orbit, { yaw: v.yaw, pitch: v.pitch, dist: v.dist }); orbit.target.set(...v.t); };
$('cams').replaceChildren(...Object.entries(CAMS).map(([k, v]) => { const b = el('button', { type: 'button', textContent: k }); b.onclick = () => setCam(v); return b; }));
const fwd = new THREE.Vector3(), side = new THREE.Vector3();
function moveKeys(dt) {
  const f = (held.has('KeyW') ? 1 : 0) - (held.has('KeyS') ? 1 : 0), s = (held.has('KeyD') ? 1 : 0) - (held.has('KeyA') ? 1 : 0); if (!f && !s) return;
  fwd.set(-Math.sin(orbit.yaw), 0, -Math.cos(orbit.yaw)); side.set(-fwd.z, 0, fwd.x); const v = Math.max(0.6, orbit.dist) * 0.8 * dt;
  orbit.target.addScaledVector(fwd, f * v).addScaledVector(side, s * v);
}

/* ---------------- katalog i narzędzia ---------------- */
const opt = (v, t) => el('option', { value: String(v), textContent: t });
const row = (label, ctl, out) => el('div', { className: 'row' }, el('span', { textContent: label }), ctl, ...(out ? [out] : []));
const mmTxt = (v) => `${Math.round(v * 1000)} mm`;
function catUI() {
  const kids = [];
  if (S.mode === 'build') {
    const cats = [['brick', T('Cegły', 'Bricks')], ['board', T('Deski', 'Boards')], ['floor', T('Posadzki', 'Floors')]];
    kids.push(el('div', { className: 'grid' }, ...cats.map(([k, t]) => { const b = el('button', { type: 'button', textContent: t, className: S.cat === k ? 'on' : '' }); b.onclick = () => { S.cat = k; save(); catUI(); makeGhost(); drawHint(); }; return b; })));
    if (S.cat === 'brick') {
      kids.push(el('div', { className: 'grid' }, ...Object.entries(BK.BRICKS).map(([k, b]) => { const x = el('button', { type: 'button', textContent: T(b.name, b.nameEn), className: S.type === k ? 'on' : '' }); x.onclick = () => { S.type = k; save(); catUI(); makeGhost(); }; return x; })));
      const f = el('select', {}); f.append(...Object.entries(BK.FORMATS).sort((a, b) => b[0] - a[0]).map(([k, v]) => opt(k, `${T(v.name, v.nameEn)} — ${Math.round(v.L * 1000)} mm`))); f.value = String(S.fmt); f.onchange = () => { S.fmt = +f.value; save(); makeGhost(); refreshCand(); };
      kids.push(row(T('Format', 'Size'), f));
      // wzór wiązania — podpowiedź
      const bd = el('select', {}); bd.append(...Object.entries(BONDS).map(([k, v]) => opt(k, T(v.name, v.nameEn)))); bd.value = S.bond; bd.onchange = () => { S.bond = bd.value; save(); drawHint(); catUI(); };
      kids.push(row(T('Wzór wiązania', 'Bond pattern'), bd));
      if (S.bond !== 'none') {
        const ln = el('input', { type: 'range', min: 4, max: 80, step: 1, value: S.wallN }), lo = el('output', { textContent: `${num(S.wallN * BK.MODULE - BK.JOINT, 2)} m` });
        ln.oninput = () => { S.wallN = +ln.value; lo.textContent = `${num(S.wallN * BK.MODULE - BK.JOINT, 2)} m`; save(); drawHint(); };
        const hk = el('input', { type: 'range', min: 1, max: 30, step: 1, value: S.wallK }), ho = el('output', { textContent: `${S.wallK} (${num(S.wallK * BK.COURSE, 2)} m)` });
        hk.oninput = () => { S.wallK = +hk.value; ho.textContent = `${S.wallK} (${num(S.wallK * BK.COURSE, 2)} m)`; save(); drawHint(); };
        const dr = el('select', {}); dr.append(opt(0, T('wzdłuż osi x', 'along the x axis')), opt(1, T('wzdłuż osi z', 'along the z axis'))); dr.value = String(S.wallDir); dr.onchange = () => { S.wallDir = +dr.value; save(); drawHint(); };
        kids.push(row(T('Długość ściany', 'Wall length'), ln, lo), row(T('Warstwy', 'Courses'), hk, ho), row(T('Kierunek', 'Direction'), dr));
        const ab = el('button', { type: 'button', textContent: S.anchor ? T('Przestaw początek ściany', 'Move the wall start') : T('Wskaż początek ściany', 'Pick the wall start') }); ab.onclick = () => { anchoring = true; status(T('Kliknij na płycie (albo na wierzchu cegły), gdzie ma się zaczynać ściana.', 'Click on the slab (or on top of a brick) where the wall should start.')); };
        const cb = el('button', { type: 'button', textContent: T('Usuń podpowiedź', 'Remove the hint') }); cb.onclick = () => { S.anchor = null; save(); drawHint(); catUI(); };
        kids.push(el('div', { className: 'btns' }, ab, ...(S.anchor ? [cb] : [])));
        const B0 = BONDS[S.bond];
        kids.push(el('p', { className: 'note', textContent: T(`Grubość muru: ${B0.thick === 2 ? '½ cegły (12 cm)' : '1 cegła (25 cm)'}. Złote obrysy — bieżąca warstwa, blade — następna, czerwone — gniazdo zajęte inną cegłą. W obrysie cegła sama dobiera format (cała, ¾, ½, ¼) i obrót (główka / wozówka).`, `Wall thickness: ${B0.thick === 2 ? '½ brick (12 cm)' : '1 brick (25 cm)'}. Gold outlines — the current course, faint — the next one, red — a slot taken by another brick. Inside an outline the brick picks its size (whole, ¾, ½, ¼) and rotation (header / stretcher) itself.`) }));
      }
      const b = BK.BRICKS[S.type], L = BK.FORMATS[S.fmt].L, m = b.rho * L * 0.12 * 0.065;
      kids.push(el('div', { className: 'stats' }, ...[[T('Wymiary', 'Size'), `${Math.round(L * 1000)} × 120 × 65 mm (NF)`], [T('Masa', 'Mass'), `${num(m, 2)} kg`], [T('Gęstość', 'Density'), `${b.rho} kg/m³`], [T('Wytrzymałość na ściskanie', 'Compressive strength'), `${b.fb} MPa`], [T('Przewodność cieplna λ', 'Thermal conductivity λ'), `${num(b.lam, 2)} W/(m·K)`], [T('Nasiąkliwość', 'Water absorption'), `${b.abs} %`], [T('Zaprawa', 'Mortar'), T(BK.MORTAR.name, BK.MORTAR.nameEn) + T(', spoiny 10 mm', ', 10 mm joints')]].flatMap(([a, v]) => [el('span', { textContent: a }), el('b', { textContent: v })])));
    } else if (S.cat === 'board') {
      const sp = el('select', {}); sp.append(...Object.entries(BK.WOODS).map(([k, w]) => opt(k, T(w.name, w.nameEn)))); sp.value = S.species; sp.onchange = () => { S.species = sp.value; save(); makeGhost(); };
      const mk = (key, list, label) => { const s = el('select', {}); s.append(...list.map((v) => opt(v, key === 'bL' ? `${num(v, 1)} m` : mmTxt(v)))); s.value = String(S[key]); s.onchange = () => { S[key] = +s.value; save(); makeGhost(); refreshCand(); catUI(); }; return row(label, s); };
      kids.push(row(T('Gatunek', 'Species'), sp), mk('bt', BK.BOARD.t, T('Grubość', 'Thickness')), mk('bw', BK.BOARD.w, T('Szerokość', 'Width')), mk('bL', BK.BOARD.L, T('Długość', 'Length')));
      const W = BK.WOODS[S.species];
      kids.push(el('div', { className: 'stats' }, ...[[T('Masa', 'Mass'), `${num(W.rho * S.bt * S.bw * S.bL, 2)} kg`], [T('Gęstość (wilgotność 12 %)', 'Density (12 % moisture)'), `${W.rho} kg/m³`], [T('Objętość', 'Volume'), `${num(S.bt * S.bw * S.bL * 1000, 1)} l`]].flatMap(([a, v]) => [el('span', { textContent: a }), el('b', { textContent: v })])));
    } else {
      kids.push(el('div', { className: 'grid' }, ...Object.entries(BK.FLOORS).map(([k, f]) => { const x = el('button', { type: 'button', textContent: T(f.name, f.nameEn), className: S.floor === k ? 'on' : '' }); x.onclick = () => { S.floor = k; save(); catUI(); makeGhost(); }; return x; })));
      const F = BK.FLOORS[S.floor];
      kids.push(el('div', { className: 'stats' }, ...[[T('Wymiary', 'Size'), `${Math.round(F.L * 1000)} × ${Math.round(F.W * 1000)} × ${num(F.t * 1000, 0)} mm`], [T('Fuga', 'Joint'), F.joint ? mmTxt(F.joint) : T('bez fugi (pióro-wpust / zatrzask)', 'none (tongue and groove / click)')], [T('Masa', 'Mass'), `${num(F.rho * F.L * F.W * F.t, 2)} kg`], [T('Układanie', 'Laying'), F.stagger ? T('rzędy przesunięte o ⅓ długości', 'rows offset by ⅓ of the length') : T('w siatce z fugą', 'in a grid with joints')]].flatMap(([a, v]) => [el('span', { textContent: a }), el('b', { textContent: v })])));
    }
    kids.push(el('p', { className: 'note', textContent: T('Klik — postaw, R — obrót o 90°, F — deska na sztorc, prawy klik / Del — usuń, Esc — przerwij. Zielony duch — można postawić, czerwony — nie (powód na pasku).', 'Click — place, R — rotate 90°, F — board on edge, right click / Del — remove, Esc — pause. Green ghost — can be placed, red — cannot (reason on the bar).') }));
  } else {
    const tools = [['apply', T('Paca — nakładanie tynku', 'Trowel — apply plaster')], ['smooth', T('Paca — wygładzanie', 'Trowel — smooth')], ['sand', T('Papier ścierny P120', 'Sandpaper P120')], ['paint', T('Wałek z farbą', 'Paint roller')]];
    kids.push(el('div', { className: 'grid' }, ...tools.map(([k, t]) => { const b = el('button', { type: 'button', textContent: t, className: S.tool === k ? 'on' : '' }); b.onclick = () => { S.tool = k; save(); catUI(); }; return b; })));
    if (S.tool === 'apply') { const r = el('input', { type: 'range', min: 0.003, max: 0.02, step: 0.001, value: S.thick }), o = el('output', { textContent: mmTxt(S.thick) }); r.oninput = () => { S.thick = +r.value; o.textContent = mmTxt(S.thick); save(); }; kids.push(row(T('Grubość tynku', 'Plaster thickness'), r, o)); }
    if (S.tool === 'paint') { const c = el('input', { type: 'color', value: S.color }); c.oninput = () => { S.color = c.value; save(); }; kids.push(row(T('Kolor farby', 'Paint colour'), c)); }
    const info = { apply: T(`${GYPSUM.name}: nakłada się warstwę do zadanej grubości; czas obróbki ok. 40 min, potem gips wiąże. Schnie ok. 19 h na każdy milimetr.`, `${GYPSUM.nameEn}: applied up to the set thickness; workable for about 40 min, then the gypsum sets. Dries about 19 h per millimetre.`), smooth: T('Wyrównuje grubość i zaciera ślady pacy — tylko póki gips jest plastyczny (do ok. 40 min).', 'Evens the thickness and wipes out trowel marks — only while the gypsum is workable (up to about 40 min).'), sand: T('Szlifuje suchy tynk: zbiera ślady i nierówności (na mokrym papier się zatyka).', 'Sands dry plaster: takes off marks and bumps (on wet plaster the paper clogs).'), paint: T(`${PAINT.name}: jedna warstwa kryje ok. 55 %, druga po 2 h; schnie w dotyku po 1 h. Nie na mokry tynk.`, `${PAINT.nameEn}: one coat covers about 55 %, the second after 2 h; touch-dry after 1 h. Not on wet plaster.`) }[S.tool];
    kids.push(el('p', { className: 'note', textContent: info }));
    kids.push(el('p', { className: 'note', textContent: T('Przeciągnij po licu muru, żeby pracować narzędziem. Prawy przycisk — obrót kamery.', 'Drag over the face of a wall to work with the tool. Right button — orbit the camera.') }));
  }
  $('cat').replaceChildren(...kids);
}
function setMode(m) {
  S.mode = m; save();
  for (const b of document.querySelectorAll('#modes button')) b.classList.toggle('on', b.dataset.mode === m);
  cv.classList.toggle('tool', m === 'finish'); placing = true; makeGhost(); catUI(); drawHint(); if (window.LabWindows) window.LabWindows.show('catalog', true);
}
for (const b of document.querySelectorAll('#modes button')) b.onclick = () => setMode(b.dataset.mode);
$('speed').value = String(S.speed); $('speed').onchange = () => { S.speed = +$('speed').value; save(); };
$('clear').onclick = () => { B.clear(); site.clearFinish(); qty(); persist(); drawHint(); };
$('example').onclick = () => example();

/* ---------------- mur pod nazwą: zasób „masonry” (prefabrykat building/masonry w edytorze sceny) ---------------- */
function fillSaved(cur = '') {
  const names = listAssets('masonry');
  $('savedSel').replaceChildren(el('option', { value: '', textContent: names.length ? '—' : T('jeszcze brak', 'none yet') }), ...names.map((n) => el('option', { value: n, textContent: n })));
  $('savedSel').value = names.includes(cur) ? cur : '';
}
function saveMasonry(n) {
  if (n != null && typeof n !== 'string') throw new Error(T('nazwa muru — tekst', 'the masonry name is a text'));
  n = String(n || '').trim(); if (!n) throw new Error(T('podaj nazwę muru', 'give the masonry a name'));
  if (!B.els.length) throw new Error(T('na płycie nic nie ma', 'there is nothing on the slab'));
  if (!saveAsset('masonry', n, { els: encodeElements(B.els) })) throw new Error(T('przeglądarka nie pozwoliła zapisać', 'the browser did not let me save'));
  fillSaved(n); return n;
}
// elementy z zapisu, które się nie zmieściły (kolizja, brak podparcia) — wpis w dzienniku
function told(put, all) { if (put < all && window.LabLog) window.LabLog.add('warn', T(`Mur z zapisu: pominięto ${all - put} z ${all} elementów (kolizja albo brak podparcia).`, `Saved masonry: ${all - put} of ${all} elements left out (collision or no support).`)); }
function loadMasonry(n) {
  if (typeof n !== 'string') throw new Error(T('nazwa muru — tekst', 'the masonry name is a text'));
  const a = getAsset('masonry', n); if (!a) throw new Error(T(`nie ma zapisanego muru „${n}”`, `no saved masonry "${n}"`));
  // zły zapis — błąd przed wyczyszczeniem (bieżący mur zostaje)
  if (!Array.isArray(a.els) || a.els.length > 20000 || !a.els.every(elementOk)) throw new Error(T(`zapis muru „${n}” jest uszkodzony`, `saved masonry "${n}" is damaged`));
  // próba na boku: mur, z którego nic by nie stanęło, nie zastępuje tego na płycie
  if (a.els.length) { const test = createBuilder({ group: new THREE.Group() }), n1 = placeElements(test, a.els); test.clear(); test.mortarMesh.geometry.dispose(); if (!n1) throw new Error(T(`z zapisu muru „${n}” nic nie da się ułożyć (kolizje albo brak podparcia)`, `nothing in the saved masonry "${n}" can be laid (collisions or no support)`)); }
  B.clear(); site.clearFinish();
  told(placeElements(B, a.els), a.els.length); qty(); persist(); drawHint(); $('saveName').value = n; return B.els.length;
}
fillSaved();
$('saveMasonry').onclick = () => { try { const n = saveMasonry($('saveName').value); status(T(`Zapisano „${n}”.`, `Saved "${n}".`)); } catch (e) { status(e.message); } };
$('savedSel').onchange = () => { const n = $('savedSel').value; if (!n) return; try { loadMasonry(n); status(T(`Wczytano „${n}”.`, `Loaded "${n}".`)); } catch (e) { status(e.message); } };
$('delMasonry').onclick = () => { const n = $('savedSel').value || $('saveName').value.trim(); if (!n) return; if (!removeAsset('masonry', n)) { status(T('Nie usunięto: przeglądarka nie pozwoliła zapisać (pamięć pełna albo zablokowana).', 'Not deleted: the browser did not let me save (storage full or blocked).')); return; } fillSaved(); status(T(`Usunięto „${n}”.`, `Deleted "${n}".`)); };
$('weather').replaceChildren(...Object.entries(WEATHER).map(([k, w]) => el('option', { value: k, textContent: weatherName(k, w) })));
$('weather').value = S.weather; $('weather').onchange = () => { S.weather = $('weather').value; sky(); save(); };
for (const k of ['sunEl', 'sunAz']) { $(k).value = S[k]; $(k + 'V').textContent = S[k] + '°'; $(k).oninput = () => { S[k] = +$(k).value; $(k + 'V').textContent = S[k] + '°'; sky(); save(); }; }
function sky() { stage.setSky({ weather: S.weather, sunEl: S.sunEl, sunAz: S.sunAz }); }

/* ---------------- przykład, zapis ---------------- */
// ściana 1,3 m z cegły pełnej w wiązaniu wozówkowym (pół cegły grubości), co druga warstwa przesunięta o połowę — połówki na końcach
function example() {
  B.clear(); site.clearFinish();
  placeElements(B, exampleWall());
  qty(); persist(); drawHint(); setCam(CAMS[Object.keys(CAMS)[1]]);
}
function persist() { try { localStorage.setItem(KEY + '.els', JSON.stringify(encodeElements(B.els))); } catch { /* bez zapisu */ } }
function restore() {
  let L = null; try { L = JSON.parse(localStorage.getItem(KEY + '.els') || 'null'); } catch { L = null; }
  if (!Array.isArray(L)) return false;
  told(placeElements(B, L), L.length);
  return true;
}

/* ---------------- zestawienie, zegar, pętla ---------------- */
function qty() {
  const q = B.quantities(), rows = [];
  for (const [t, n] of Object.entries(q.bricks)) rows.push([T(BK.BRICKS[t].name, BK.BRICKS[t].nameEn), `${num(n, n % 1 ? 2 : 0)} ${T('szt. (w całych)', 'pcs (as whole bricks)')}`]);
  if (q.brickMass) rows.push([T('Masa cegieł', 'Brick mass'), `${num(q.brickMass, 1)} kg`], [T('Zaprawa w spoinach', 'Mortar in the joints'), `${num(q.mortarL, 1)} l · ${num(q.mortarKg, 1)} kg ${T('suchej mieszanki', 'dry mix')} (${num(Math.ceil(q.mortarKg / 25), 0)} × 25 kg)`]);
  if (q.boards) rows.push([T('Deski', 'Boards'), `${q.boards} ${T('szt.', 'pcs')} · ${num(q.boardM3, 3)} m³ · ${num(q.boardMass, 1)} kg`]);
  for (const [t, n] of Object.entries(q.floors)) rows.push([T(BK.FLOORS[t].name, BK.FLOORS[t].nameEn), `${n} ${T('szt.', 'pcs')}`]);
  if (q.floorM2) rows.push([T('Posadzka', 'Flooring'), `${num(q.floorM2, 2)} m² · ${num(q.floorMass, 1)} kg`]);
  const fa = site.finishArea(), pl = fa.plaster, pa = fa.paint, wet = fa.wet, kg = fa.kg, l = fa.l;
  if (pl || pa) rows.push([T('Tynk gipsowy', 'Gypsum plaster'), `${num(pl, 2)} m² · ${num(kg, 1)} kg ${T('suchej mieszanki', 'dry mix')}${wet > 0.001 ? T(` · mokre ${num(wet, 2)} m²`, ` · wet ${num(wet, 2)} m²`) : ''}`], [T('Farba', 'Paint'), `${num(pa, 2)} m² ${T('kryte', 'covered')} · ${num(l, 2)} l`]);
  if (!rows.length) rows.push([T('Na płycie', 'On the slab'), T('pusto — wybierz element w Katalogu albo „Przykładowa ściana”', 'empty — choose an element in the Catalogue or “Example wall”')]);
  $('qty').replaceChildren(...rows.flatMap(([a, b]) => [el('span', { textContent: a }), el('b', { textContent: b })]));
}
let simT = 0, last = performance.now(), statT = 0;
const clockTxt = (t) => { const d = Math.floor(t / 86400), h = Math.floor(t % 86400 / 3600), m = Math.floor(t % 3600 / 60); return d ? `${d} ${T('d', 'd')} ${h} h ${m} min` : `${h} h ${String(m).padStart(2, '0')} min`; };
function loop(now) {
  // pierwsza klatka: znacznik czasu klatki bywa wcześniejszy niż performance.now() z ładowania strony — bez ujemnego
  // kroku (przy przyspieszeniu czasu cofałby zegar schnięcia)
  const dt = Math.min(0.1, Math.max(0, (now - last) / 1000)); last = now;
  const sdt = dt * S.speed; simT += sdt;
  site.tick(sdt);
  if ((statT += dt) > 0.5) { statT = 0; $('clock').textContent = clockTxt(simT); if ([...SURF.values()].some((s) => s.f.wet)) qty(); if (window.LabPerf) window.LabPerf.modelRows([[T('Elementy', 'Elements'), String(B.els.length)], [T('Lica z tynkiem', 'Plastered faces'), String(SURF.size)]]); }
  moveKeys(dt);
  const c = Math.cos(orbit.pitch);
  camera.position.set(orbit.target.x + Math.sin(orbit.yaw) * c * orbit.dist, orbit.target.y + Math.sin(orbit.pitch) * orbit.dist, orbit.target.z + Math.cos(orbit.yaw) * c * orbit.dist);
  camera.lookAt(orbit.target);
  stage.follow(orbit.target, 8);
  stage.render();
  requestAnimationFrame(loop);
}

// BuildingApi — dla AI i testów: mode('build' | 'finish'), select({ cat, type, fmt, … }), rot(n), at(x, y, z, nx, ny, nz) —
// trafienie jak kursorem → kandydat, place(...) — postaw w tym miejscu, brick(i, j, k, …) — cegła w polu siatki, example(),
// tool(nazwa, opcje), stroke([[x, y, z], …], nx, ny, nz, dt) — przeciągnięcie narzędziem po licu, wait(sekundy symulacji),
// state(), view(target, dist, yaw, pitch)
// zły argument — błąd z opisem przed zmianą (js/labs/shared/args.js)
const optsOf = (o, what) => { if (o == null) return {}; if (!isObj(o)) throw new Error(`${what}: options — an object`); const t = { ...S }, bad = pickOpts(t, S_DEF, o, S_CHOICES); if (bad.length) throw new Error(`${what}: unknown or out of range — ${bad.join(', ')}`); return o; };
const pt = (x, y, z, what) => [argNum(x, `${what} x`, -50, 50), argNum(y, `${what} y`, -50, 50), argNum(z, `${what} z`, -50, 50)];
const nrm = (nx, ny, nz, what) => { const n = [argNum(nx, `${what} nx`, -1, 1), argNum(ny, `${what} ny`, -1, 1), argNum(nz, `${what} nz`, -1, 1)]; if (Math.hypot(...n) < 1e-6) throw new Error(`${what}: the normal (nx, ny, nz) is zero`); return n; };
const api = window.BuildingApi = {
  mode: (m) => { oneOf(m, ['build', 'finish'], 'mode'); setMode(m); return S.mode; },
  saved: () => listAssets('masonry'), saveAs: (n) => saveMasonry(n), load: (n) => loadMasonry(n),   // mur pod nazwą (zasób „masonry”)
  select(o = {}) { Object.assign(S, optsOf(o, 'select')); save(); catUI(); makeGhost(); return sel(); },
  rot(n = 1) { n = int(n, 'rot', -1000, 1000); rot = (((rot + n) % 4) + 4) % 4; return rot; },
  edge(v = true) { edge = v; makeGhost(); return edge; },
  at(x, y, z, nx = 0, ny = 1, nz = 0) { [x, y, z] = pt(x, y, z, 'at'); [nx, ny, nz] = nrm(nx, ny, nz, 'at'); const o = new THREE.Vector3(x, y, z).addScaledVector(new THREE.Vector3(nx, ny, nz), 0.3); ray.set(o, new THREE.Vector3(-nx, -ny, -nz).normalize()); const h = pick(true); return h; },
  place(x, y, z, nx, ny, nz) { const h = this.at(x, y, z, nx, ny, nz), c = h ? hinted(B.candidate(h, sel())) : null; if (c && c.ok) { B.place(c); qty(); persist(); drawHint(); return { ok: true, hint: !!c.hint, fmt: c.fmt, rot: c.rot }; } return { ok: false, why: c ? c.why : 'brak trafienia' }; },
  // cegła w polu siatki — ta sama kontrola co myszą (wolne pola, podparcie, kolizje): odmowa → { ok: false, why }
  brick(i, j, k, o = {}) { if (![i, j, k].every(Number.isInteger)) return { ok: false, why: 'i, j, k must be whole numbers' }; const fmt = BK.FORMATS[o.fmt] ? +o.fmt : 1, r = ((o.rot | 0) % 4 + 4) % 4, [nx, nz] = B.footprint(fmt, r), c = B.validate({ kind: 'brick', type: BK.BRICKS[o.type] ? o.type : 'full', fmt, rot: r, i, j, k, nx, nz }); if (!c.ok) return { ok: false, why: c.why }; if (!elementOk({ k: 'b', type: c.type, fmt, rot: r, i, j, c: k })) return { ok: false, why: 'i, j, k: up to 9999' }; B.place(c); qty(); persist(); drawHint(); return B.els.length; },
  example: () => { example(); return B.els.length; },
  bond(name, o = {}) { o = optsOf(o, 'bond'); if (typeof name !== 'string' || !Object.hasOwn(BONDS, name)) throw new Error(`bond: one of ${Object.keys(BONDS).join(', ')}`); S.bond = name; Object.assign(S, o); save(); catUI(); drawHint(); return hintSlots().length; },
  list: () => B.els.filter((e) => e.kind === 'brick').map((e) => ({ i: e.i, j: e.j, k: e.k, nx: e.nx, nz: e.nz, fmt: e.fmt })),
  hint: () => { const L = hintSlots(); return { slots: L.length, open: L.filter((q) => q.st === 0).length, done: L.filter((q) => q.st === 1).length, wrong: L.filter((q) => q.st === 2).length }; },
  fillHint() { let n = 0; for (const q of hintSlots().sort((a, b) => a.k - b.k)) { if (q.st) continue; const v = B.validate({ ...q }); if (v.ok) { B.place(v); n++; } } qty(); persist(); drawHint(); return n; },
  clear: () => { $('clear').onclick(); return 0; },
  tool(name, o = {}) { oneOf(name, ['apply', 'smooth', 'sand', 'paint'], 'tool'); o = optsOf(o, 'tool'); S.tool = name; Object.assign(S, o); catUI(); return S.tool; },
  stroke(pts, nx, ny, nz, dt = 0.05) { if (!Array.isArray(pts) || !pts.length || pts.length > 10000) throw new Error('stroke: a list of points [[x, y, z], …] (up to 10 000)'); pts = pts.map((p, i) => vec(p, 3, `stroke point ${i}`)); nrm(nx, ny, nz, 'stroke'); dt = argNum(dt, 'stroke dt', 0.001, 10); site.endStroke(); let out = null; for (const p of pts) { const h = this.at(p[0], p[1], p[2], nx, ny, nz); toolAt(h, dt); out = h && (h.fin || h.el) ? true : out; } site.endStroke(); qty(); return { msg: $('status').textContent, hit: !!out }; },
  wait(sec) { sec = toNum(sec); if (!(Number.isFinite(sec) && sec >= 0 && sec <= 90 * 86400)) throw new Error('wait: seconds 0–90 days'); const n = Math.ceil(sec / 600); for (let i = 0; i < n; i++) for (const s of SURF.values()) s.f.tick(sec / n); for (const s of SURF.values()) s.f.refresh(); simT += sec; qty(); return clockTxt(simT); },
  sample(x, y, z) { [x, y, z] = pt(x, y, z, 'sample'); for (const s of SURF.values()) { const r = new THREE.Vector3(x, y, z).sub(s.f.origin), u = r.dot(s.U), v = r.dot(s.V), d = r.dot(s.N); if (Math.abs(d) < 0.03 && u >= 0 && v >= 0 && u <= s.f.W && v <= s.f.H) return s.f.sample(u, v); } return null; },
  state: () => ({ els: B.els.length, bricks: B.els.filter((e) => e.kind === 'brick').length, qty: B.quantities(), surfaces: [...SURF.values()].map((s) => ({ key: s.key, ...s.f.area(), kg: +s.used.kg.toFixed(3), l: +s.used.l.toFixed(4) })), status: $('status').textContent, clock: clockTxt(simT) }),
  view(target = [0, 0.5, 0], dist = 4, yaw = 0.6, pitch = 0.4) { target = vec(target, 3, 'view: target'); dist = argNum(dist, 'view: dist', 0.05, 200); yaw = argNum(yaw, 'view: yaw'); pitch = argNum(pitch, 'view: pitch', -1.6, 1.6); orbit.target.set(...target); Object.assign(orbit, { dist, yaw, pitch }); },
};
void api;

sky(); restore(); qty(); setMode(S.mode); drawHint(); setCam(Object.values(CAMS)[0]);
requestAnimationFrame(loop);
