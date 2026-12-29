// Studio filmowe: montaż na osi czasu z ujęć kamery filmowej — ujęcia po kolei (każde z własnym urządzeniem,
// obiektywem i korekcją barwną), przejścia (cięcie, przenikanie, z czerni, do czerni), napisy (tytuł, dialog, podpis
// miejsca, napisy końcowe), ścieżki dźwięku (silnik, wiatr, trąba) i zapis całego filmu do MP4. Projekt to dane
// (EditKit js/render/film/edit.js) — zapisany w przeglądarce, do pobrania i wczytania jako JSON.
// Animacja: klatki kluczowe parametrów ujęcia (◆ przy suwaku) i akcji (prędkość auta, trąba), trasa auta (kierowca),
// ścieżka kamery (AnimKit, PathKit). Plan zdjęciowy: droga, wspólna z kamerą filmową (js/labs/film-camera/set.js), albo studio z prowadzącymi (set-studio.js). Dla AI: FilmStudioApi.
import * as THREE from '../../../vendor/three/three.module.js';
import { WEATHER } from '../shared/lab-stage.js';
import { createFilmEngine } from './engine.js';
import { saveFilm } from '../../render/film/library.js';
import { compileScript, SCRIPT_SAMPLE, SCRIPT_SAMPLE_STUDIO, SIZES, SUBJECTS, HOST_SUBJECTS, subjectsOf } from '../../render/film/script.js';
import { autoFrame, aimTornado, doctorFilm, storyboard } from './tools.js';
import { loadState, pick } from '../shared/saved.js';
import { POLONEZ } from '../film-camera/set.js';
import { SENSORS, ASPECTS, STOPS, frameOnSensor, apertureDiameter, exposureTime, shutterText } from '../../render/film/lens.js';
import { RIGS, rigsOf, rigDefaults, PATH_DEFAULT } from '../../render/film/rigs.js';
import { normalizeProject, normalizeShot, normalizeTitle, layout, at, duration, drawTitles, SAMPLE, SAMPLES, TRANSITIONS_IN, TRANSITIONS_OUT, TITLE_KINDS, GRADE, GRADE_RANGE, TRACKS, ROUTES, routeOf, animPaths, shotAt, ROLES, MOODS, normalizeLine, normalizeSlide, SETS, rolesOf, tracksOf, GAZES, PLACES, BIRD_DO, BIRD_SPOTS, normalizeStudio, isProject, inDur, SHOT_DUR, WORLD_RANGE } from '../../render/film/edit.js';
import { onGestureEnd } from '../../core/gesture.js';
import { CHARACTER_LIST, GESTURES, listed } from '../../models/characters/list.js';
import { loadPack, packNow, packName, retryPack, lineOf } from '../../audio/voice/voice-pack.js';
import { speak } from '../../audio/speech/speechkit.js';
import { TONES, HAIR, SUITS } from '../film-camera/cast.js';
import { sample, setKey, keyAt, normalizeTrack, EASES } from '../../render/film/anim.js';
import { canRecord, frameSize, RESOLUTIONS, BITRATES } from '../../render/film/record.js';
import { T as tx, tk, kitMsg, translateDom, weatherName } from '../film-camera/lang.js';   // tx(pl, en) — T to tu czas filmu

translateDom();
const $ = (id) => document.getElementById(id);
const el = (tag, props = {}, ...kids) => { const e = document.createElement(tag); Object.assign(e, props); kids.forEach((k) => e.append(k)); return e; };
const KEY = 'gameLab.filmStudio.v1', PKEY = 'gameLab.filmStudio.project.v1';
const FPS = [24, 25, 30, 48, 60];
const DEFAULTS = { samples: 4, res: 0.6, refine: true, guides: false, recW: 1920, recRate: 16, recSamples: 16, recAudio: true, frameSize: 'MS', frameOn: 'car' };
const CHOICES = { samples: (v) => Number.isInteger(v) && v >= 1 && v <= 64, res: (v) => v >= 0.25 && v <= 1, refine: (v) => typeof v === 'boolean', guides: (v) => typeof v === 'boolean',
  recW: (v) => Object.hasOwn(RESOLUTIONS, String(v)), recRate: (v) => Object.hasOwn(BITRATES, String(v)), recSamples: (v) => Number.isInteger(v) && v >= 1 && v <= 256, recAudio: (v) => typeof v === 'boolean',
  frameSize: ['ECU', 'CU', 'MCU', 'MS', 'MLS', 'WS', 'EWS'], frameOn: [...Object.keys(SUBJECTS), ...Object.keys(HOST_SUBJECTS)] };
const S = loadState(KEY, DEFAULTS, CHOICES);
const saveUI = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* prywatny tryb */ } };
let building = 0;   // numer ostatniego otwarcia filmu albo składania scenariusza
let P = (() => { try { const raw = localStorage.getItem(PKEY); return normalizeProject(raw ? JSON.parse(raw) : SAMPLE); } catch { return normalizeProject(SAMPLE); } })();
const saveP = () => { try { localStorage.setItem(PKEY, JSON.stringify(P)); } catch { /* prywatny tryb */ } };
let selLine = -1, selSlide = -1, sel = 0, selTitle = -1, T = 0, playing = false, dirty = true, L = layout(P), total = duration(P);

/* ---------------- świat i klatka (silnik filmu, wspólny z playerem) ---------------- */
if (window.LabLoad) window.LabLoad.step(tx('Plan zdjęciowy', 'Film set'), 0.3);
const TLH = () => ($('timeline') ? $('timeline').offsetHeight : 0);
const E = createFilmEngine($('view'), { project: () => P, inset: TLH });
const { stage, scene, camera, renderer, shootA, shootB, comp } = E;
let set = null;   // plan zdjęciowy projektu (droga albo studio)
const applyWorld = () => { tidy(); E.load(); set = E.set; E.ready().then(() => { set = E.set; dirty = true; if (ready0) buildTimeline(); }); };
// projekt w poprawnej postaci — zanim trafi do świata i do zapisu, więc oba mają to samo; zaznaczona kwestia i slajd zostają te
// same, gdy lista porządkuje się po czasie
function tidy() {
  const follow = (list, i, norm) => (i < 0 ? i : list.map((x, k) => ({ k, at: norm(x).at })).sort((a, b) => a.at - b.at).findIndex((x) => x.k === i));
  selLine = follow(P.lines, selLine, (l) => normalizeLine(l, P.world.set)); selSlide = follow(P.world.studio.slides, selSlide, normalizeSlide);
  P = normalizeProject(P);
}
let ready0 = false;   // okna i oś czasu zbudowane
const inStudio = () => P.world.set === 'studio';
const filmOf = (w) => E.filmOf(w);
let lastInfo = null;
function renderAt(Tf, { add = false } = {}) {
  lastInfo = E.renderAt(Tf, { add, samples: S.samples, res: S.res });
  hud();
  return lastInfo;
}

/* ---------------- nakładka: pasy, dane, oś czasu ---------------- */
const ui = el('div', { id: 'studioUI' });
const bars = [0, 1, 2, 3].map(() => el('div', { className: 'fcBar' }));
const box = el('div', { className: 'fcFrame' }, ...[0, 1, 2, 3].map((i) => el('i', { className: 'fcLine l' + i })));
const tag = el('div', { className: 'fcTag' });
const prog = el('div', { className: 'fcProgress', hidden: true }, el('b', { textContent: tx('Nagrywanie filmu', 'Recording the film') }), el('progress', { max: 1, value: 0 }), el('span'));
box.append(tag); ui.append(...bars, box, prog); $('view').append(ui);
const tl = $('timeline'); $('view').append(tl);
function hud() {
  if (!lastInfo) return;
  const { R, r, A } = lastInfo, H = R.vh - TLH();
  const rects = [[0, 0, R.vw, R.y], [0, R.y + R.h, R.vw, H - R.y - R.h], [0, R.y, R.x, R.h], [R.x + R.w, R.y, R.vw - R.x - R.w, R.h]];
  bars.forEach((b, i) => { const [x, y, w, h] = rects[i]; Object.assign(b.style, { insetInlineStart: x + 'px', insetBlockStart: y + 'px', inlineSize: Math.max(0, w) + 'px', blockSize: Math.max(0, h) + 'px' }); });
  Object.assign(box.style, { insetInlineStart: R.x + 'px', insetBlockStart: R.y + 'px', inlineSize: R.w + 'px', blockSize: R.h + 'px' });
  box.classList.toggle('guides', S.guides);
  const s = A.shot;
  tag.textContent = `${r.k + 1}. ${s.name} · ${tk(RIGS[s.rig].label)} · ${Math.round(s.lens.focal)} mm · f/${+s.lens.stop.toFixed(1)} · ${tx('ostrość', 'focus')} ${A.focus.toFixed(1)} m${r.b ? ' · ' + tx('przenikanie', 'dissolve') : ''}${r.fade > 0.001 ? ' · ' + tx('czerń', 'black') + ' ' + Math.round(r.fade * 100) + ' %' : ''}`;
  $('tc').textContent = `${tc(T)} / ${tc(total)}`;
  $('status').textContent = `${shootA.count} ${tx('podkl.', 'sub-fr.')} · ${Math.round(S.res * 100)} %`;
  playhead(); refreshAnimated();
}
const tc = (s) => { const f = Math.floor(s * P.fps + 1e-6), fr = f % P.fps, sec = Math.floor(f / P.fps); return [Math.floor(sec / 60), sec % 60, fr].map((x) => String(x).padStart(2, '0')).join(':'); };

/* ---------------- oś czasu ---------------- */
let hold = 0;   // skala osi zatrzymana na czas przeciągania krawędzi ujęcia (px na s)
const pps = () => { if (hold) return hold; const w = $('tlTracks').clientWidth - 8; return w / Math.max(1, total); };
function buildTimeline() {
  const k = pps(), ruler = $('tlRuler'), shots = $('tlShots'), titles = $('tlTitles'), keys = $('tlKeys');
  const step = [0.5, 1, 2, 5, 10, 30, 60].find((s) => s * k >= 48) || 60;
  ruler.replaceChildren(...Array.from({ length: Math.floor(total / step) + 1 }, (_, i) => { const m = el('span', { className: 'tlTick', textContent: `${i * step} s` }); m.style.insetInlineStart = i * step * k + 'px'; return m; }));
  shots.replaceChildren(...L.map((x) => {
    const s = x.shot, b = el('div', { className: 'tlShot' + (x.k === sel ? ' sel' : ''), title: `${s.name} — ${tk(RIGS[s.rig].label)}, ${s.lens.focal} mm, ${s.dur} s` });
    b.style.insetInlineStart = x.start * k + 'px'; b.style.inlineSize = Math.max(4, s.dur * k) + 'px';
    b.append(el('b', { textContent: `${x.k + 1}. ${s.name}` }), el('span', { textContent: `${tk(RIGS[s.rig].label)} · ${s.lens.focal} mm · ${s.dur} s` }));
    if (s.in.type !== 'cut') { const tIn = el('i', { className: 'tlIn ' + s.in.type, title: tk(TRANSITIONS_IN[s.in.type]) }); tIn.style.inlineSize = Math.min(s.dur, s.in.dur) * k + 'px'; b.append(tIn); }
    if (s.out.type !== 'cut') { const tOut = el('i', { className: 'tlOut fade', title: tk(TRANSITIONS_OUT[s.out.type]) }); tOut.style.inlineSize = Math.min(s.dur, s.out.dur) * k + 'px'; b.append(tOut); }
    const edge = el('i', { className: 'tlEdge', title: tx('Przeciągnij — długość ujęcia', 'Drag — the shot length') }); b.append(edge);
    b.onpointerdown = (e) => {
      if (e.target === edge) { dragEdge(e, x); return; }
      sel = x.k; selTitle = -1; T = Math.min(x.end - 1e-3, x.start + (s.in.type === 'dissolve' ? inDur(s) : 0) + 0.001); playing = false; dirty = true; buildTimeline(); showShot(); showTitles();
    };
    return b;
  }));
  // klucze: zaznaczone ujęcie (przeciąganie — inna chwila klucza) i akcja (prędkość, trąba — w czasie filmu, gdzie akcja jest w kadrze)
  const ks = [], x0 = L[sel];
  for (const [path, tr] of Object.entries(x0.shot.anim)) tr.keys.forEach((key, i) => {
    if (key.t > x0.shot.dur) return;   // klucz za końcem skróconego ujęcia: zostaje (okno Klucze), ale nie leży na sąsiednim ujęciu
    const d = el('i', { className: 'tlKey', textContent: '◆', title: `${path}: ${+key.v.toFixed(2)} (${key.t.toFixed(2)} ${tx('s ujęcia', 's into the shot')})` });
    d.style.insetInlineStart = (x0.start + key.t) * k + 'px'; d.onpointerdown = (e) => dragKey(e, path, i); ks.push(d);
  });
  for (const [name, tr] of [[tx('prędkość', 'speed'), P.world.speedKeys], [tx('trąba', 'tornado'), P.world.tornadoKeys], [tx('trąba od drogi', 'tornado from the road'), P.world.tornadoXKeys], [tx('trąba wzdłuż drogi', 'tornado along the road'), P.world.tornadoZKeys]]) if (tr) for (const key of tr.keys) for (const y of L) if (key.t >= y.world && key.t < y.world + y.shot.dur) {
    const d = el('i', { className: 'tlKey world', textContent: '◆', title: `${name}: ${+key.v.toFixed(2)} (${tx('akcja', 'action')} ${key.t.toFixed(2)} s)` });
    d.style.insetInlineStart = (y.start + key.t - y.world) * k + 'px'; d.onpointerdown = () => { T = y.start + key.t - y.world; playing = false; dirty = true; }; ks.push(d);
  }
  keys.replaceChildren(...ks);
  $('tlLines').replaceChildren(...(set ? set.lines : []).flatMap((l, i) => E.spans(l.at, l.at + l.plan.end).map((s) => {   // tam, gdzie film ją pokazuje
    const at0 = s.start;
    const b = el('div', { className: 'tlLine ' + l.who + (i === selLine ? ' sel' : ''), textContent: `${roleMark(l.who)}: ${l.text}`, title: `${roleName(l.who)} (${tx('akcja', 'action')} ${l.at.toFixed(2)} s): ${l.text}` });
    b.style.insetInlineStart = at0 * k + 'px'; b.style.inlineSize = Math.max(4, s.dur * k) + 'px';
    b.onpointerdown = () => { selLine = i; T = at0 + Math.min(0.5, s.dur / 2); playing = false; dirty = true; showLines(); buildTimeline(); };
    return b;
  })));
  titles.replaceChildren(...P.titles.map((t, i) => {
    const b = el('div', { className: 'tlTitle ' + t.kind + (i === selTitle ? ' sel' : ''), textContent: t.text.split('\n')[0], title: `${tk(TITLE_KINDS[t.kind])}: ${t.text}` });
    b.style.insetInlineStart = t.at * k + 'px'; b.style.inlineSize = Math.max(4, t.dur * k) + 'px';
    b.onpointerdown = (e) => dragTitle(e, i);
    return b;
  }));
  playhead();
}
const roleName = (who) => { const h = who === 'hostA' || who === 'hostB' ? listed(P.world.studio[who]) : null; return h ? tx(h.namePl, h.name) : tk(rolesOf(P.world.set)[who]); };
const roleMark = (who) => (who === 'hostA' ? 'A' : who === 'hostB' ? 'B' : roleName(who)[0]);
function playhead() { const k = pps(); $('tlHead').style.insetInlineStart = (4 + T * k) + 'px'; }
const snap = (x) => Math.round(x * P.fps) / P.fps;
// krawędź ujęcia: w czasie przeciągania klocki tylko zmieniają miejsce i szerokość (uchwyt trzyma wskaźnik, więc musi zostać na
// osi), a oś buduje się od nowa po puszczeniu
function dragEdge(e, x) {
  e.stopPropagation(); const k = pps(), x0 = e.clientX, d0 = x.shot.dur, tgt = e.target; tgt.setPointerCapture(e.pointerId); hold = k;
  tgt.onpointermove = (m) => {
    P.shots[x.k].dur = Math.max(SHOT_DUR[0], Math.min(SHOT_DUR[1], snap(d0 + (m.clientX - x0) / k))); L = layout(P); total = duration(P); E.relayout(); T = Math.min(T, total - 1e-3); dirty = true;
    [...$('tlShots').children].forEach((b, i) => { b.style.insetInlineStart = L[i].start * k + 'px'; b.style.inlineSize = Math.max(4, L[i].shot.dur * k) + 'px'; });
  };
  const off = onGestureEnd(tgt, () => { off(); tgt.onpointermove = null; hold = 0; changedProject(); });
}
function dragKey(e, path, i) {
  e.stopPropagation(); const k = pps(), x0 = e.clientX, tgt = e.currentTarget, tr = P.shots[sel].anim[path], key = tr.keys[i], t0 = key.t; tgt.setPointerCapture(e.pointerId); let moved = false;
  tgt.onpointermove = (m) => { if (Math.abs(m.clientX - x0) > 2) moved = true; key.t = Math.max(0, Math.min(P.shots[sel].dur, snap(t0 + (m.clientX - x0) / k))); tgt.style.insetInlineStart = (L[sel].start + key.t) * k + 'px'; dirty = true; };
  tgt.onpointerup = () => { tgt.onpointermove = tgt.onpointerup = null; if (!moved) { T = L[sel].start + key.t; playing = false; } P.shots[sel].anim[path] = normalizeTrack(tr) || undefined; changedProject(false); };
}
function dragTitle(e, i) {
  const k = pps(), x0 = e.clientX, a0 = P.titles[i].at, tgt = e.currentTarget; tgt.setPointerCapture(e.pointerId);
  selTitle = i; showTitles(); let moved = false;
  tgt.onpointermove = (m) => { if (Math.abs(m.clientX - x0) > 2) moved = true; P.titles[i].at = Math.max(0, snap(a0 + (m.clientX - x0) / k)); tgt.style.insetInlineStart = P.titles[i].at * k + 'px'; dirty = true; };
  tgt.onpointerup = () => { tgt.onpointermove = tgt.onpointerup = null; if (!moved) { T = P.titles[i].at + Math.min(1, P.titles[i].dur / 2); playing = false; } changedProject(); };
}
// przewijanie: kliknięcie i przeciąganie po linijce
$('tlRuler').onpointerdown = (e) => {
  const r = $('tlRuler'), go = (ev) => { T = Math.max(0, Math.min(total - 1e-3, (ev.clientX - r.getBoundingClientRect().left - 4) / pps())); playing = false; dirty = true; };
  r.setPointerCapture(e.pointerId); go(e); r.onpointermove = go;
  r.onpointerup = () => { r.onpointermove = r.onpointerup = null; const k = at(P, T, L).k; if (k !== sel) { sel = k; buildTimeline(); showShot(); } };   // zaznaczone — ujęcie pod głowicą
};

/* ---------------- zmiany projektu ---------------- */
function changedProject(rebuild = true) {
  tidy(); L = layout(P); total = duration(P); E.relayout();
  sel = Math.min(sel, P.shots.length - 1); if (selTitle >= P.titles.length) selTitle = -1;
  T = Math.min(T, total - 1e-3); dirty = true; saveP();
  buildTimeline(); if (rebuild) { showShot(); showTitles(); showFilm(); showAction(); showCast(); showLines(); } else showKeys();
  recInfo();
}
const opt = (sel0, entries) => sel0.replaceChildren(...entries.map(([k, l]) => el('option', { value: k, textContent: tk(l) })));   // nazwy z kitów — po angielsku przez tk
const LOGF = [8, 600];
const fToS = (f) => Math.log(f / LOGF[0]) / Math.log(LOGF[1] / LOGF[0]) * 1000, sToF = (x) => Math.round(LOGF[0] * Math.pow(LOGF[1] / LOGF[0], x / 1000));
function row(label, input, out) { return el('div', { className: 'row' }, el('span', { textContent: tk(label) }), input, out || el('output')); }
function slider(lo, hi, step, val, fmt, on) { const o = el('output', { textContent: fmt(val) }), r = el('input', { type: 'range', min: lo, max: hi, step, value: val }); r.oninput = () => { o.textContent = fmt(+r.value); on(+r.value); }; return [r, o]; }
// czas lokalny zaznaczonego ujęcia w chwili głowicy (klucze ◆ trafiają w tę chwilę)
const localNow = () => { const x = L[sel]; return Math.max(0, Math.min(x.shot.dur, snap(T - x.start))); };
const worldNow = () => at(P, T, L).a.world;
// suwaki z kluczami: odświeżane przy przewijaniu (pokazują wartość z klatek kluczowych w chwili głowicy)
let animated = [];
function refreshAnimated() { for (const f of animated) f(); }
// ◆ przy suwaku: track() — ścieżka (albo null), put(tr) — zapis, now() — chwila, base() / setBase(v) — wartość bez kluczy
function keyed({ label, lo, hi, step, fmt, now, track, put, base, setBase, range = [] }) {
  const o = el('output'), r = el('input', { type: 'range', min: lo, max: hi, step }), d = el('button', { type: 'button', className: 'key', title: tx('Klatka kluczowa w tej chwili (jeszcze raz — usuwa)', 'A keyframe at this moment (again — removes it)') });
  const val = () => { const tr = track(); return tr ? sample(tr, now(), ...range) : base(); };
  const show = () => { const v = val(); if (document.activeElement !== r) r.value = v; o.textContent = fmt(v); const tr = track(); d.classList.toggle('has', !!tr); d.classList.toggle('on', keyAt(tr, now()) >= 0); d.textContent = keyAt(tr, now()) >= 0 ? '◆' : '◇'; };
  r.oninput = () => { const v = +r.value, tr = track(); if (tr) put(setKey(tr, now(), v)); else setBase(v); o.textContent = fmt(v); };
  r.onchange = () => changedProject(false);
  d.onclick = () => { const tr = track(), k = keyAt(tr, now()); if (k >= 0) { tr.keys.splice(k, 1); put(tr.keys.length ? tr : null); } else put(setKey(tr, now(), val())); changedProject(false); show(); };
  animated.push(show); show();
  return el('div', { className: 'row keyed' }, el('span', { textContent: tk(label) }), r, o, d);
}
function shotKeyed(path, label, lo, hi, step, fmt, base, setBase) {
  const d = animPaths(P.shots[sel]).find((x) => x[0] === path);
  return keyed({ label, lo, hi, step, fmt, now: localNow, base, setBase, range: d ? [d[2], d[3]] : [],
    track: () => P.shots[sel].anim[path] || null, put: (tr) => { if (tr) P.shots[sel].anim[path] = tr; else delete P.shots[sel].anim[path]; dirty = true; } });
}
// okno Ujęcie: wszystko o zaznaczonym ujęciu
function showShot() {
  animated = animated.filter((f) => f.world);
  const s = P.shots[sel], cur = () => P.shots[sel], set1 = (fn) => { fn(cur()); changedProject(false); };   // zawsze bieżące ujęcie (projekt po zmianie jest czyszczony od nowa)
  const name = el('input', { type: 'text', value: s.name, maxLength: 60 }); name.onchange = () => set1((x) => { x.name = name.value; });
  const rig = el('select'); opt(rig, rigsOf(P.world.set).map((k) => [k, RIGS[k].label])); rig.value = s.rig;
  // klucze parametrów należą do urządzenia; korekcja i obiektyw — do ujęcia (kamera z własnym obiektywem bierze swój)
  rig.onchange = () => { const own = !!RIGS[rig.value].lens; cur().anim = Object.fromEntries(Object.entries(cur().anim).filter(([k]) => k.startsWith('grade.') || (k.startsWith('lens.') && !own))); cur().rig = rig.value; cur().params = rigDefaults(rig.value); if (RIGS[rig.value].lens) cur().lens = { ...RIGS[rig.value].lens, focus: 'auto' }; changedProject(); };
  const dur = el('input', { type: 'number', min: 0.25, max: 600, step: 0.25, value: s.dur }); dur.onchange = () => set1((x) => { x.dur = +dur.value; });
  const cont = el('input', { type: 'checkbox', checked: s.world === null }), wt = el('input', { type: 'number', min: 0, max: 36000, step: 0.5, value: s.world ?? L[sel].world, disabled: s.world === null });
  cont.onchange = () => { cur().world = cont.checked ? null : L[sel].world; changedProject(); };
  wt.onchange = () => set1((x) => { x.world = +wt.value; });
  const params = RIGS[s.rig].params.map(([k, label, lo, hi, step, , unit, names]) => {
    if (names) { const c = el('select'); opt(c, names.map((n, i) => [String(i), n])); c.value = String(Math.round(s.params[k])); c.onchange = () => set1((x) => { x.params[k] = +c.value; }); return row(label, c); }
    if (lo === 0 && hi === 1 && step === 1) { const c = el('input', { type: 'checkbox', checked: !!s.params[k] }); c.onchange = () => set1((x) => { x.params[k] = c.checked ? 1 : 0; }); return el('label', { className: 'chk' }, c, document.createTextNode(' ' + tk(label))); }
    return shotKeyed('params.' + k, label, lo, hi, step, (v) => `${+(+v).toFixed(2)} ${unit}`, () => (s.rig === 'path' && k === 'progress' && !cur().anim['params.progress'] ? localNow() / cur().dur : cur().params[k]), (v) => { cur().params[k] = v; dirty = true; });
  });
  let pathBox = [];
  if (s.rig === 'path') {   // punkty ścieżki: wiersz „x y z” na punkt
    const ta = el('textarea', { rows: 5, value: (s.path || PATH_DEFAULT).map((p) => p.join(' ')).join('\n'), title: tx('Punkt w wierszu: x y z (m)', 'A point per line: x y z (m)') });
    ta.onchange = () => { const pts = ta.value.split('\n').map((l) => l.trim().split(/[\s,;]+/).map(Number)).filter((p) => p.length === 3 && p.every(Number.isFinite)); set1((x) => { x.path = pts.length >= 2 ? pts : null; }); };
    pathBox = [el('h3', { textContent: tx('Ścieżka kamery', 'Camera path') }), ta, el('p', { className: 'note', textContent: tx('Punkt w wierszu: x y z w metrach — względem auta (x w lewo, y w górę, z do przodu) albo w świecie (oś drogi to x = 0, jazda w +z). Postęp bez kluczy idzie od 0 do 1 przez całe ujęcie.', 'A point per line: x y z in metres — relative to the car (x left, y up, z forward) or in the world (the road axis is x = 0, driving towards +z). Progress without keys goes from 0 to 1 over the whole shot.') })];
  }
  const lf = (v) => `${Math.round(v)} mm`;
  const focal = shotKeyed('lens.focal', tx('Ogniskowa', 'Focal length'), 8, 300, 1, lf, () => cur().lens.focal, (v) => { cur().lens.focal = Math.round(v); dirty = true; });
  const stop = el('select'); opt(stop, STOPS.map((n) => [String(n), 'f/' + n])); stop.value = String(STOPS.reduce((a, b) => (Math.abs(b - s.lens.stop) < Math.abs(a - s.lens.stop) ? b : a)));
  stop.onchange = () => set1((x) => { x.lens.stop = +stop.value; });
  const af = el('input', { type: 'checkbox', checked: s.lens.focus === 'auto' && !s.anim['lens.focus'] });
  af.onchange = () => set1((x) => { if (af.checked) { x.lens.focus = 'auto'; delete x.anim['lens.focus']; } else x.lens.focus = lastInfo ? +lastInfo.A.focus.toFixed(1) : 10; });
  const focus = shotKeyed('lens.focus', tx('Ostrość', 'Focus'), 0.3, 100, 0.1, (v) => `${(+v).toFixed(1)} m`, () => (cur().lens.focus === 'auto' ? (lastInfo ? lastInfo.A.focus : 10) : cur().lens.focus), (v) => { cur().lens.focus = v; af.checked = false; dirty = true; });
  const tin = el('select'); opt(tin, Object.entries(TRANSITIONS_IN)); tin.value = s.in.type; tin.onchange = () => { cur().in.type = tin.value; changedProject(); };
  const tinD = el('input', { type: 'number', min: 0.04, max: 10, step: 0.25, value: s.in.dur }); tinD.onchange = () => set1((x) => { x.in.dur = +tinD.value; });
  const tout = el('select'); opt(tout, Object.entries(TRANSITIONS_OUT)); tout.value = s.out.type; tout.onchange = () => { cur().out.type = tout.value; changedProject(); };
  const toutD = el('input', { type: 'number', min: 0.04, max: 10, step: 0.25, value: s.out.dur }); toutD.onchange = () => set1((x) => { x.out.dur = +toutD.value; });
  const GL = { exposure: [tx('Ekspozycja', 'Exposure'), (v) => `${v > 0 ? '+' : ''}${(+v).toFixed(2)} EV`], temperature: [tx('Temperatura', 'Temperature'), (v) => (+v).toFixed(2)], tint: [tx('Odcień', 'Tint'), (v) => (+v).toFixed(2)], contrast: [tx('Kontrast', 'Contrast'), (v) => (+v).toFixed(2)], saturation: [tx('Nasycenie', 'Saturation'), (v) => (+v).toFixed(2)] };
  const grade = Object.keys(GRADE).map((k) => shotKeyed('grade.' + k, GL[k][0], GRADE_RANGE[k][0], GRADE_RANGE[k][1], 0.01, GL[k][1], () => cur().grade[k], (v) => { cur().grade[k] = v; dirty = true; }));
  const gReset = el('button', { type: 'button', textContent: tx('Bez korekcji', 'No grading') }); gReset.onclick = () => { cur().grade = { ...GRADE }; for (const k of Object.keys(GRADE)) delete cur().anim['grade.' + k]; changedProject(); };
  $('shotBox').replaceChildren(
    el('h3', { textContent: tx(`Ujęcie ${sel + 1} z ${P.shots.length}`, `Shot ${sel + 1} of ${P.shots.length}`) }), row(tx('Nazwa', 'Name'), name), row(tx('Urządzenie', 'Rig'), rig), el('p', { className: 'note', textContent: tk(RIGS[s.rig].note) }), ...params, ...pathBox,
    row(tx('Długość', 'Length'), dur, el('output', { textContent: 's' })), el('label', { className: 'chk' }, cont, document.createTextNode(' ' + tx('Akcja ciągła (od końca poprzedniego)', 'Continuous action (from the end of the previous one)'))), row(tx('Czas akcji', 'Action time'), wt, el('output', { textContent: 's' })),
    el('h3', { textContent: tx('Obiektyw', 'Lens') }), focal, row(tx('Przysłona', 'Aperture'), stop), el('label', { className: 'chk' }, af, document.createTextNode(' ' + (inStudio() ? tx('Ostrość na prowadzącego', 'Focus on the host') : tx('Ostrość za autem (śledzenie)', 'Focus follows the car')))), focus, frameRow(),
    el('h3', { textContent: tx('Przejścia', 'Transitions') }), row(tx('Na początku', 'At the start'), tin), row(tx('Czas', 'Time'), tinD, el('output', { textContent: 's' })), row(tx('Na końcu', 'At the end'), tout), row(tx('Czas', 'Time'), toutD, el('output', { textContent: 's' })),
    el('h3', { textContent: tx('Korekcja barwna', 'Colour grading') }), ...grade, el('div', { className: 'btns' }, gReset),
    el('p', { className: 'note', textContent: tx('◇ przy suwaku — klatka kluczowa w chwili głowicy (◆ — jest; kliknięcie usuwa). Gdy parametr ma klucze, suwak pokazuje wartość z nich, a przesunięcie zmienia klucz w tej chwili.', '◇ by a slider — a keyframe at the playhead (◆ — there is one; a click removes it). When a parameter has keys, the slider shows their value, and moving it changes the key at this moment.') }));
  showKeys();
}
// samokadrowanie zaznaczonego ujęcia: plan i temat → ogniskowa z odległości kamery w połowie ujęcia
function frameRow() {
  const size = el('select'); opt(size, Object.entries(SIZES).map(([k, v]) => [k, v.label])); size.value = S.frameSize || 'MS';
  const on = el('select'); const subs = subjectsOf(P.world.set); opt(on, Object.entries(subs)); on.value = Object.hasOwn(subs, S.frameOn) ? S.frameOn : Object.keys(subs)[0];
  const go = el('button', { type: 'button', textContent: tx('Kadruj', 'Frame'), title: tx('Ogniskowa, przy której temat wypełnia kadr w tym planie (odległość kamery w połowie ujęcia)', 'The focal length at which the subject fills the frame in this shot size (camera distance halfway through the shot)') });
  const note = el('p', { className: 'note' });
  go.onclick = () => {
    S.frameSize = size.value; S.frameOn = on.value; saveUI();
    try { notRecording(); } catch (e) { note.textContent = e.message; return; }
    const r = on.value === 'tornado' && P.shots[sel].rig === 'pov' ? aimTornado(E, P, sel) : null;
    const f = autoFrame(E, P, sel, size.value, on.value);
    changedProject(); note.textContent = `${tk(SIZES[f.size].label)}: ${f.focal} mm ${tx('z', 'from')} ${f.distance.toFixed(1)} m${r ? `, ${tx('spojrzenie', 'look')} ${r.look}°${r.clipped ? tx(' (trąba dalej w bok niż 60°)', ' (the tornado is more than 60° to the side)') : ''}` : ''}.`;
  };
  return el('div', { className: 'frameBox' }, el('div', { className: 'row' }, el('span', { textContent: tx('Samokadrowanie', 'Self-framing') }), size, el('output')), el('div', { className: 'row' }, el('span', { textContent: tx('Na kogo', 'Subject') }), on, go), note);
}
// okno Akcja: trasa auta, prędkość i trąba (klucze w czasie świata), lakier, światła
function showAction() {
  animated = animated.filter((f) => !f.world);
  const W = () => P.world, plan = el('select'); opt(plan, Object.entries(SETS)); plan.value = P.world.set; plan.onchange = () => changeSet(plan.value);
  const planRow = row(tx('Plan', 'Set'), plan); for (const id of ['weather', 'sunEl', 'sunAz']) $(id).disabled = inStudio();
  if (inStudio()) { $('actionBox').replaceChildren(planRow, ...slidesUI()); return; }
  const route = el('select'); opt(route, Object.entries(ROUTES).map(([k, r]) => [k, r.label])); route.value = P.world.route;
  route.onchange = () => { W().route = route.value; W().start = null; applyWorld(); changedProject(); showAction(); };
  const kids = [planRow, row(tx('Trasa', 'Route'), route)];
  if (P.world.route === 'custom') {
    const ta = el('textarea', { rows: 5, value: P.world.points.map((p) => p.join(' ')).join('\n'), title: tx('Punkt w wierszu: x z (m)', 'A point per line: x z (m)') });
    ta.onchange = () => { W().points = ta.value.split('\n').map((l) => l.trim().split(/[\s,;]+/).map(Number)).filter((p) => p.length === 2 && p.every(Number.isFinite)); applyWorld(); changedProject(false); };
    kids.push(ta, el('p', { className: 'note', textContent: tx('Punkt w wierszu: x z w metrach (tor środka auta). Oś drogi to x = 0, prawy pas przy jeździe w +z: x = −1,45. Najciaśniejszy łuk Poloneza ok. 5 m.', 'A point per line: x z in metres (the path of the car centre). The road axis is x = 0, the right lane when driving towards +z: x = −1.45. The tightest turn of the Polonez is about 5 m.') }));
  }
  const start = el('input', { type: 'number', min: -800, max: 5000, step: 1, value: P.world.start ?? '', placeholder: tx('domyślnie', 'default') }); start.onchange = () => { W().start = start.value === '' ? null : +start.value; applyWorld(); changedProject(false); };
  kids.push(row(tx('Start (m trasy)', 'Start (m of the route)'), start));
  const sp = keyed({ label: tx('Prędkość', 'Speed'), lo: -40, hi: 150, step: 1, fmt: (v) => `${Math.round(v)} km/h`, now: () => snap(worldNow()), base: () => W().speed, setBase: (v) => { W().speed = v; dirty = true; },
    range: WORLD_RANGE.speedKeys, track: () => W().speedKeys, put: (tr) => { W().speedKeys = tr; set.drive({ route: routeOf(W()), speedKeys: tr, start: W().start }); dirty = true; } });
  const tw = keyed({ label: tx('Trąba', 'Tornado'), lo: 0, hi: 1, step: 0.05, fmt: (v) => (v > 0 ? `${Math.round(v * 100)} %` : tx('brak', 'none')), now: () => snap(worldNow()), base: () => W().tornado, setBase: (v) => { W().tornado = v; dirty = true; },
    range: WORLD_RANGE.tornadoKeys, track: () => W().tornadoKeys, put: (tr) => { W().tornadoKeys = tr; dirty = true; } });
  // położenie trąby: od osi drogi (x, ujemne — po lewej przy jeździe w +z) i wzdłuż drogi (z)
  const twPath = () => set.tornadoPath({ x: W().tornadoX, z: W().tornadoZ, xKeys: W().tornadoXKeys, zKeys: W().tornadoZKeys });
  const twX = keyed({ label: tx('Trąba od drogi', 'Tornado from the road'), lo: -1100, hi: 1100, step: 5, fmt: (v) => `${Math.round(v)} m`, now: () => snap(worldNow()), base: () => W().tornadoX, setBase: (v) => { W().tornadoX = v; twPath(); dirty = true; },
    range: WORLD_RANGE.tornadoXKeys, track: () => W().tornadoXKeys, put: (tr) => { W().tornadoXKeys = tr; twPath(); dirty = true; } });
  const twZ = keyed({ label: tx('Trąba wzdłuż drogi', 'Tornado along the road'), lo: -1100, hi: 1100, step: 5, fmt: (v) => `${Math.round(v)} m`, now: () => snap(worldNow()), base: () => W().tornadoZ, setBase: (v) => { W().tornadoZ = v; twPath(); dirty = true; },
    range: WORLD_RANGE.tornadoZKeys, track: () => W().tornadoZKeys, put: (tr) => { W().tornadoZKeys = tr; twPath(); dirty = true; } });
  animated.slice(-4).forEach((f) => { f.world = true; });
  const paint = el('select'); opt(paint, POLONEZ.paints.map(([n], i) => [String(i), n])); paint.value = String(P.world.paint); paint.onchange = () => { W().paint = +paint.value; if (rec) applyWorld(); else set.setPaint(W().paint); changedProject(false); };
  const lights = el('input', { type: 'checkbox', checked: P.world.lights }); lights.onchange = () => { W().lights = lights.checked; changedProject(false); };
  kids.push(sp, tw, twX, twZ, row(tx('Lakier', 'Paint'), paint), el('label', { className: 'chk' }, lights, document.createTextNode(' ' + tx('Światła mijania', 'Dipped headlights'))),
    el('p', { className: 'note', textContent: tx('Prędkość, trąba i jej miejsce (od osi drogi: ujemne — po lewej przy jeździe w +z; wzdłuż drogi: z w metrach): ◇ — klatka kluczowa w czasie akcji pod głowicą. Kierowca jedzie po trasie z prędkością z kluczy (ujemna — cofanie); skręt kół z krzywizny trasy, światła stopu przy hamowaniu.', 'Speed, the tornado and its place (from the road axis: negative — on the left when driving towards +z; along the road: z in metres): ◇ — a keyframe in action time under the playhead. The driver drives along the route at the speed from the keys (negative — reversing); the wheels steer from the curvature of the route, brake lights when braking.') }));
  $('actionBox').replaceChildren(...kids);
}
// zmiana planu: film z drugiego planu wraca taki, jaki był (do zamknięcia strony), a bez niego — te same ujęcia w nowym planie
const parked = {};
function changeSet(id) {
  if (id === P.world.set) return;
  parked[P.world.set] = P; load(parked[id] || { ...P, world: { ...P.world, set: id } });
}
// slajdy na ekranie studia: kiedy (czas akcji), tytuł, tekst, obrazek z assets/
function slidesUI() {
  const W = P.world.studio, list = W.slides; if (selSlide >= list.length) selSlide = -1;
  const up = () => { applyWorld(); changedProject(false); showAction(); };
  const add = el('button', { type: 'button', textContent: tx('+ Slajd', '+ Slide') }); add.onclick = () => { const s = normalizeSlide({ at: snap(worldNow()), title: tx('Nowy slajd', 'New slide') }), l = P.world.studio.slides; l.push(s); l.sort((a, b) => a.at - b.at); selSlide = l.indexOf(s); up(); };
  const kids = [el('h3', { textContent: tx('Ekran na ścianie', 'The screen on the wall') }), el('div', { className: 'tlList' }, ...list.map((s, i) => { const b = el('button', { type: 'button', className: i === selSlide ? 'on' : '', textContent: `${s.at.toFixed(1)} s · ${(s.title || s.text || s.image || '—').split('\n')[0].slice(0, 28)}` });
    b.onclick = () => { selSlide = i; const f = filmOf(s.at); if (f != null) { T = f + 0.5; playing = false; dirty = true; } showAction(); }; return b; })), el('div', { className: 'btns' }, add)];
  if (selSlide >= 0) {
    const s = list[selSlide], cur = () => P.world.studio.slides[selSlide];
    const at0 = el('input', { type: 'number', min: 0, max: 36000, step: 0.1, value: s.at }); at0.onchange = () => { const x = cur(), l = P.world.studio.slides; x.at = normalizeSlide({ ...x, at: +at0.value }).at; l.sort((a, b) => a.at - b.at); selSlide = l.indexOf(x); up(); };   // ekran szuka slajdu po kolei czasów
    const title = el('input', { type: 'text', value: s.title, maxLength: 80 }); title.onchange = () => { cur().title = title.value; up(); };
    const text = el('textarea', { rows: 3, value: s.text, maxLength: 400 }); text.onchange = () => { cur().text = text.value; up(); };
    const image = el('input', { type: 'text', value: s.image, maxLength: 200, placeholder: 'assets/…' }); image.onchange = () => { cur().image = image.value.trim(); up(); };
    const del = el('button', { type: 'button', textContent: tx('Usuń slajd', 'Remove the slide') }); del.onclick = () => { P.world.studio.slides.splice(selSlide, 1); selSlide = -1; up(); };
    kids.push(row(tx('Akcja (s)', 'Action (s)'), at0), row(tx('Tytuł', 'Title'), title), text, row(tx('Obrazek', 'Picture'), image), el('div', { className: 'btns' }, del));
  }
  // co się dzieje w studiu: chwila akcji i wybór; lista porządkuje się sama
  const events = (title, key, fresh, fields) => {
    const put = (l) => { P.world.studio = normalizeStudio({ ...P.world.studio, [key]: l }); up(); }, all = P.world.studio[key], b = el('button', { type: 'button', textContent: tx('+ Dodaj w tej chwili', '+ Add at this moment') }); b.onclick = () => put([...all, { at: snap(worldNow()), ...fresh }]);
    kids.push(el('h3', { textContent: title }), ...all.map((e, i) => {
      const at0 = el('input', { type: 'number', min: 0, max: 36000, step: 0.1, value: e.at }); at0.onchange = () => put(all.map((q, j) => (j === i ? { ...q, at: +at0.value } : q)));
      const sels = fields.map(([f, names]) => { const s0 = el('select'); opt(s0, Object.entries(names)); s0.value = e[f]; s0.onchange = () => put(all.map((q, j) => (j === i ? { ...q, [f]: s0.value } : q))); return s0; }), x = el('button', { type: 'button', className: 'x', textContent: '×', title: tx('Usuń', 'Remove') }); x.onclick = () => put(all.filter((_, j) => j !== i));
      return el('div', { className: 'event' }, at0, ...sels, x);
    }), el('div', { className: 'btns' }, b));
  };
  events(tx('Gdzie jest prowadzący', 'Where the host is'), 'places', { who: 'hostA', to: 'front' }, [['who', HOST_SUBJECTS], ['to', PLACES]]);
  events(tx('Gołąb', 'The pigeon'), 'pigeon', { do: 'fly', to: 'table' }, [['do', BIRD_DO], ['to', { '': '—', ...BIRD_SPOTS }]]);
  const sh = el('input', { type: 'checkbox', checked: W.sheet }); sh.onchange = () => { P.world.studio.sheet = sh.checked; up(); };
  const vo = el('input', { type: 'text', value: W.voice, maxLength: 60, placeholder: tx('głos liczony', 'computed voice') }); vo.onchange = () => { P.world.studio.voice = vo.value.trim(); up(); };
  kids.push(el('h3', { textContent: tx('Rekwizyty i głos', 'Props and voice') }), el('label', { className: 'chk' }, sh, document.createTextNode(' ' + tx('Kartka z rysunkiem na stole', 'The sheet with a drawing on the table'))), row(tx('Nagrany głos', 'Recorded voice'), vo),
    el('p', { className: 'note', textContent: tx('Prowadzący przechodzi pieszo między miejscami stojącymi; z fotela i na fotel przenosi go cięcie. Kartkę bierze do ręki gest „Pokazuje kartkę”. Nagrany głos: folder w assets/voices/ (robi go tools/voice/build.mjs); kwestie bez nagrania mówi głos liczony w przeglądarce.', 'The host walks between standing places; a cut takes him from the chair and back. The “Showing a sheet” gesture picks up the sheet. Recorded voice: a folder in assets/voices/ (made by tools/voice/build.mjs); lines without a recording use the voice computed in the browser.') }));
  kids.push(el('p', { className: 'note', textContent: tx('Slajd jest na ekranie od swojej chwili akcji do następnego; przed pierwszym — tytuł filmu. Obrazek: ścieżka pliku z GameLaboratory (assets/…).', 'A slide stays on the screen from its action time to the next one; before the first — the film title. Picture: the path of a GameLaboratory file (assets/…).') }));
  return kids;
}
// okno Klucze: ścieżki zaznaczonego ujęcia i akcji — krzywa, klucze (kliknięcie — przewinięcie, × — usunięcie; klucz za
// końcem skróconego ujęcia jest opisany i nie przewija do sąsiedniego)
function showKeys() {
  const s = P.shots[sel], labels = Object.fromEntries(animPaths(s).map(([k, l, , , , u]) => [k, [l, u]]));
  const block = (title, tr, toFilm, put, fmt) => {
    const ease = el('select'); opt(ease, Object.entries(EASES)); ease.value = tr.ease; ease.onchange = () => { tr.ease = ease.value; put(tr); changedProject(false); };
    const chips = tr.keys.map((k, i) => {
      const go = el('button', { type: 'button', textContent: `${k.t.toFixed(2)} s: ${fmt(k.v)}${toFilm(k.t) == null ? tx(' (poza ujęciem)', ' (outside the shot)') : ''}` }); go.onclick = () => { const f = toFilm(k.t); if (f != null) { T = f; playing = false; dirty = true; } };
      const x = el('button', { type: 'button', className: 'x', textContent: '×', title: tx('Usuń klucz', 'Remove the key') }); x.onclick = () => { tr.keys.splice(i, 1); put(tr.keys.length ? tr : null); changedProject(); };
      return el('span', { className: 'chip' }, go, x);
    });
    const del = el('button', { type: 'button', className: 'x', textContent: tx('Usuń ścieżkę', 'Remove the track') }); del.onclick = () => { put(null); changedProject(); };
    return el('div', { className: 'kTrack' }, el('div', { className: 'row' }, el('b', { textContent: tk(title) }), ease, del), el('div', { className: 'chips' }, ...chips));
  };
  const out = [el('h3', { textContent: `${tx('Ujęcie', 'Shot')} ${sel + 1}: ${s.name}` })];
  const ent = Object.entries(s.anim);
  if (!ent.length) out.push(el('p', { className: 'note', textContent: tx('Bez kluczy — ◇ przy suwaku w oknie Ujęcie.', 'No keys — ◇ by a slider in the Shot window.') }));
  for (const [k, tr] of ent) out.push(block(labels[k] ? labels[k][0] : k, tr, (t) => (t <= s.dur ? L[sel].start + t : null), (x) => { if (x) P.shots[sel].anim[k] = x; else delete P.shots[sel].anim[k]; dirty = true; }, (v) => `${+v.toFixed(2)} ${labels[k] ? labels[k][1] : ''}`));
  out.push(el('h3', { textContent: tx('Akcja (czas świata)', 'Action (world time)') }));
  const W = P.world, toFilmW = (w) => { const x = L.find((y) => w >= y.world && w < y.world + y.shot.dur); return x ? x.start + (w - x.world) : null; };
  if (inStudio()) { $('keysBox').replaceChildren(...out.slice(0, -1)); return; }
  if (W.speedKeys) out.push(block(tx('Prędkość auta', 'Car speed'), W.speedKeys, toFilmW, (x) => { W.speedKeys = x; applyWorld(); }, (v) => `${Math.round(v)} km/h`));
  if (W.tornadoKeys) out.push(block(tx('Trąba', 'Tornado'), W.tornadoKeys, toFilmW, (x) => { W.tornadoKeys = x; }, (v) => `${Math.round(v * 100)} %`));
  const twPath = () => set.tornadoPath({ x: W.tornadoX, z: W.tornadoZ, xKeys: W.tornadoXKeys, zKeys: W.tornadoZKeys });
  if (W.tornadoXKeys) out.push(block(tx('Trąba od drogi', 'Tornado from the road'), W.tornadoXKeys, toFilmW, (x) => { W.tornadoXKeys = x; twPath(); }, (v) => `${Math.round(v)} m`));
  if (W.tornadoZKeys) out.push(block(tx('Trąba wzdłuż drogi', 'Tornado along the road'), W.tornadoZKeys, toFilmW, (x) => { W.tornadoZKeys = x; twPath(); }, (v) => `${Math.round(v)} m`));
  if (!W.speedKeys && !W.tornadoKeys && !W.tornadoXKeys && !W.tornadoZKeys) out.push(el('p', { className: 'note', textContent: tx('Bez kluczy — ◇ przy prędkości i trąbie w oknie Akcja.', 'No keys — ◇ by the speed and the tornado in the Action window.') }));
  $('keysBox').replaceChildren(...out);
}
// okno Obsada: kierowca i pasażer (LifeKit — Człowiek II), głos, wsiadanie
function showCast() {
  const kids = [];
  if (inStudio()) {   // kto siedzi w fotelach
    for (const [who, label] of Object.entries(HOST_SUBJECTS)) { const s0 = el('select'); opt(s0, [['', tx('Pusty fotel', 'Empty chair')], ...CHARACTER_LIST.map((c) => [c.id, tx(c.namePl, c.name)])]); s0.value = P.world.studio[who]; s0.onchange = () => { P.world.studio[who] = s0.value; applyWorld(); changedProject(false); buildTimeline(); }; kids.push(row(label, s0)); }
    kids.push(el('p', { className: 'note', textContent: tx('A — lewy fotel, B — prawy. Głos należy do postaci. Postacie: laboratorium stworów, opis docs/models/characters.md.', 'A — the left chair, B — the right. The voice belongs to the character. Characters: the creature lab, described in docs/models/characters.md.') }));
    $('castBox').replaceChildren(...kids); return;
  }
  for (const role of Object.keys(ROLES)) {
    const A = () => P.world.actors[role], a = A(), up = () => { applyWorld(); changedProject(false); };
    const on = el('input', { type: 'checkbox', checked: a.on }); on.onchange = () => { A().on = on.checked; up(); showCast(); };
    kids.push(el('h3', { textContent: tk(ROLES[role]) }), el('label', { className: 'chk' }, on, document.createTextNode(' ' + tx('W aucie', 'In the car'))));
    if (!a.on) continue;
    const sl = (label, k, lo, hi, step, fmt) => row(label, ...slider(lo, hi, step, a[k], fmt, (v) => { A()[k] = v; }));
    const sel3 = (label, k, list) => { const s0 = el('select'); opt(s0, list.map((n, i) => [String(i), n])); s0.value = String(a[k]); s0.onchange = () => { A()[k] = +s0.value; up(); }; return row(label, s0); };
    const seed = el('input', { type: 'number', min: 0, max: 999, step: 1, value: a.seed }); seed.onchange = () => { A().seed = Math.round(+seed.value) || 0; up(); };
    const rows = [sl(tx('Wzrost', 'Height'), 'height', 1.5, 2.05, 0.01, (v) => `${(+v).toFixed(2)} m`), sl(tx('Budowa', 'Build'), 'build', 0, 1, 0.05, (v) => `${Math.round(v * 100)} %`),
      sel3(tx('Skóra', 'Skin'), 'tone', TONES), sel3(tx('Włosy', 'Hair'), 'hairColor', HAIR), sel3(tx('Kombinezon', 'Overalls'), 'suit', SUITS), row(tx('Twarz (ziarno)', 'Face (seed)'), seed),
      sl(tx('Głos', 'Voice'), 'hz', 60, 320, 1, (v) => `${Math.round(v)} Hz`), sl(tx('Krtań', 'Larynx'), 'size', 0.7, 1.4, 0.01, (v) => `${(+v).toFixed(2)}×`)];
    rows.forEach((r) => r.querySelector('input[type=range]') && r.querySelector('input[type=range]').addEventListener('change', up));
    kids.push(...rows);
  }
  const enter = el('input', { type: 'number', min: 0, max: 36000, step: 0.1, value: P.world.enter ?? '', placeholder: tx('siedzi od początku', 'seated from the start') });
  enter.onchange = () => { P.world.enter = enter.value === '' ? null : +enter.value; applyWorld(); changedProject(false); };
  kids.push(el('h3', { textContent: tx('Wsiadanie kierowcy', 'The driver gets in') }), row(tx('W chwili akcji', 'At action time'), enter, el('output', { textContent: 's' })),
    el('p', { className: 'note', textContent: tx('Wsiadanie trwa 3,2 s: drzwi, tyłem do fotela, schylenie, obrót i nogi do środka, drzwi, ręce na kierownicę. Auto powinno wtedy stać (prędkość 0 w oknie Akcja). Ludzie z LifeKit (Człowiek II) w kombinezonach — innych ubrań LifeKit jeszcze nie ma.', 'Getting in takes 3.2 s: the door, back to the seat, bending, turning and legs inside, the door, hands on the wheel. The car should stand still then (speed 0 in the Action window). People from LifeKit (Human II) in overalls — LifeKit has no other clothes yet.') }));
  $('castBox').replaceChildren(...kids);
}
// okno Dialog: kwestie w czasie akcji — kto, kiedy, tekst, nastrój, napis
function showLines() {
  if (selLine >= P.lines.length) selLine = -1;
  const list = () => P.lines.map((l, i) => { const b = el('button', { type: 'button', className: i === selLine ? 'on' : '', textContent: `${l.at.toFixed(1)} s · ${inStudio() ? roleMark(l.who) : roleName(l.who)}: ${l.text.slice(0, 26)}` });
    b.onclick = () => { selLine = i; const f = filmOf(l.at); if (f != null) { T = f; playing = false; dirty = true; } showLines(); buildTimeline(); }; return b; }), listBox = el('div', { className: 'tlList' }, ...list());
  const add = el('button', { type: 'button', textContent: tx('+ Kwestia', '+ Line') });
  add.onclick = () => { const l = normalizeLine({ who: Object.keys(rolesOf(P.world.set))[0], at: snap(worldNow()), text: 'Nowa kwestia.', mood: 'none', sub: true }, P.world.set); P.lines.push(l); P.lines.sort((a, b) => a.at - b.at); selLine = P.lines.indexOf(l); applyWorld(); changedProject(false); showLines(); };
  const kids = [listBox, el('div', { className: 'btns' }, add)];
  if (selLine >= 0) {
    const cur = () => P.lines[selLine], l = cur(), up = () => { applyWorld(); changedProject(false); buildTimeline(); listBox.replaceChildren(...list()); if (cur()) { atI.value = cur().at; info.textContent = said(); } };
    const said = () => { const ln = set.lines[selLine]; return ln ? tx(`Wypowiedź: ${ln.plan.end.toFixed(2)} s, ${ln.plan.ev.filter((e) => e.k === 'v').length} sylab.`, `Utterance: ${ln.plan.end.toFixed(2)} s, ${ln.plan.ev.filter((e) => e.k === 'v').length} syllables.`) : ''; };
    const info = el('p', { className: 'note', textContent: said() });
    const who = el('select'); opt(who, Object.entries(rolesOf(P.world.set))); who.value = l.who; who.onchange = () => { cur().who = who.value; up(); };
    const atI = el('input', { type: 'number', min: 0, max: 36000, step: 0.1, value: l.at }); atI.onchange = () => { cur().at = +atI.value; up(); };
    const text = el('input', { type: 'text', value: l.text, maxLength: 300 }); text.onchange = () => { cur().text = text.value; up(); };
    const say = el('input', { type: 'text', value: l.say, maxLength: 300, placeholder: tx('jak w napisie', 'as in the subtitle') }); say.onchange = () => { cur().say = say.value; up(); };
    const mood = el('select'); opt(mood, Object.entries(MOODS)); mood.value = l.mood; mood.onchange = () => { cur().mood = mood.value; up(); };
    let manner = [row(tx('Nastrój', 'Mood'), mood)];
    if (inStudio()) {
      const ges = el('select'); opt(ges, Object.entries(GESTURES).map(([k, [en, pl]]) => [k, tx(pl, en)])); ges.value = l.gesture; ges.onchange = () => { cur().gesture = ges.value; up(); };
      const eyes = el('select'); opt(eyes, Object.entries(GAZES)); eyes.value = l.look; eyes.onchange = () => { cur().look = eyes.value; up(); };
      manner = [row(tx('Gest', 'Gesture'), ges), row(tx('Patrzy', 'Looks'), eyes)];
    }
    const sub = el('input', { type: 'checkbox', checked: l.sub }); sub.onchange = () => { cur().sub = sub.checked; up(); };
    const del = el('button', { type: 'button', textContent: tx('Usuń kwestię', 'Remove the line') }); del.onclick = () => { P.lines.splice(selLine, 1); selLine = -1; up(); showLines(); };
    kids.push(el('h3', { textContent: tx('Kwestia', 'Line') }), row(tx('Kto', 'Who'), who), row(tx('Akcja (s)', 'Action (s)'), atI), text, row(tx('Wymowa', 'Pronunciation'), say), ...manner, el('label', { className: 'chk' }, sub, document.createTextNode(' ' + tx('Napis na dole', 'Subtitle at the bottom'))),
      info, el('div', { className: 'btns' }, del));
  }
  $('linesBox').replaceChildren(...kids);
}
// okno Napisy
function showTitles() {
  const list = P.titles.map((t, i) => { const b = el('button', { type: 'button', className: i === selTitle ? 'on' : '', textContent: `${t.at.toFixed(1)} s · ${t.text.split('\n')[0].slice(0, 28)}` }); b.onclick = () => { selTitle = i; T = t.at + Math.min(1, t.dur / 2); playing = false; dirty = true; showTitles(); buildTimeline(); }; return b; });
  const add = el('button', { type: 'button', textContent: tx('+ Napis', '+ Title') }); add.onclick = () => { P.titles.push(normalizeTitle({ text: tx('Nowy napis', 'New title'), at: snap(T), dur: 3, kind: 'subtitle' })); selTitle = P.titles.length - 1; changedProject(); };
  const kids = [el('div', { className: 'tlList' }, ...list), el('div', { className: 'btns' }, add)];
  if (selTitle >= 0) {
    const t = P.titles[selTitle], cur = () => P.titles[selTitle], up = () => changedProject(false);
    const text = el('textarea', { value: t.text, rows: 2, maxLength: 400 }); text.oninput = () => { cur().text = text.value; dirty = true; }; text.onchange = up;
    const kind = el('select'); opt(kind, Object.entries(TITLE_KINDS)); kind.value = t.kind; kind.onchange = () => { cur().kind = kind.value; up(); };
    const atI = el('input', { type: 'number', min: 0, max: 36000, step: 0.25, value: t.at }); atI.onchange = () => { cur().at = +atI.value; up(); };
    const durI = el('input', { type: 'number', min: 0.25, max: 600, step: 0.25, value: t.dur }); durI.onchange = () => { cur().dur = +durI.value; up(); };
    const del = el('button', { type: 'button', textContent: tx('Usuń napis', 'Remove the title') }); del.onclick = () => { P.titles.splice(selTitle, 1); selTitle = -1; changedProject(); };
    kids.push(el('h3', { textContent: tx('Napis', 'Title') }), text, row(tx('Rodzaj', 'Kind'), kind), row(tx('Od', 'From'), atI, el('output', { textContent: 's' })), row(tx('Przez', 'For'), durI, el('output', { textContent: 's' })), el('div', { className: 'btns' }, del));
  }
  $('titleBox').replaceChildren(...kids);
}
// okno Film: projekt, kadr, migawka, świat
function showFilm() {
  $('pTitle').value = P.title; $('pFps').value = String(P.fps); $('pAspect').value = P.aspect; $('pSensor').value = P.sensor;
  $('pAngle').value = P.angle; $('pAngleV').textContent = `${P.angle}° (${shutterText(exposureTime(P.angle, P.fps))})`;
  $('weather').value = P.world.weather; for (const k of ['sunEl', 'sunAz']) { $(k).value = P.world[k]; $(k + 'V').textContent = P.world[k] + '°'; }
  $('pLen').textContent = tx(`${P.shots.length} ujęć · ${total.toFixed(2)} s · ${Math.round(total * P.fps)} klatek`, `${P.shots.length} shots · ${total.toFixed(2)} s · ${Math.round(total * P.fps)} frames`);
  $('audioBox').replaceChildren(...Object.entries(tracksOf(P.world.set)).map(([k, label]) => row(label, ...slider(0, 2, 0.05, P.audio[k], (v) => (v > 0 ? `${Math.round(v * 100)} %` : tx('wył.', 'off')), (v) => { P.audio[k] = v; saveP(); }))));
}
opt($('pFps'), FPS.map((f) => [String(f), `${f} ${tx('kl./s', 'fps')}`])); opt($('pAspect'), Object.entries(ASPECTS).map(([k, a]) => [k, a.label])); opt($('pSensor'), Object.entries(SENSORS).map(([k, s]) => [k, s.label]));
opt($('pSample'), Object.entries(SAMPLES).map(([k, [l]]) => [k, l])); opt($('weather'), Object.entries(WEATHER).map(([k, w]) => [k, weatherName(k, w)]));
$('pTitle').onchange = () => { P.title = $('pTitle').value; changedProject(false); };
$('pFps').onchange = () => { P.fps = +$('pFps').value; changedProject(); };
$('pAspect').onchange = () => { P.aspect = $('pAspect').value; changedProject(); };
$('pSensor').onchange = () => { P.sensor = $('pSensor').value; changedProject(); };
$('pAngle').oninput = () => { P.angle = +$('pAngle').value; changedProject(); };
$('weather').onchange = () => { P.world.weather = $('weather').value; applyWorld(); changedProject(); };
for (const k of ['sunEl', 'sunAz']) $(k).oninput = () => { P.world[k] = +$(k).value; applyWorld(); changedProject(); };
// projekt jako plik JSON
$('pSave').onclick = () => { const b = new Blob([JSON.stringify(P, null, 2)], { type: 'application/json' }), a = el('a', { href: URL.createObjectURL(b), download: (P.title || 'film').replace(/[^\p{L}\p{N} _.-]/gu, '').trim().replace(/\s+/g, '-') + '.json' }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); };
$('pLoad').onclick = () => $('pFile').click();
$('pFile').onchange = async () => { const f = $('pFile').files[0]; if (!f) return; try { const p = JSON.parse(await f.text()); if (!isProject(p)) throw new Error(tx('brak listy ujęć (shots)', 'no list of shots')); load(p); $('pMsg').textContent = tx(`Wczytano „${P.title}”.`, `Loaded “${P.title}”.`); } catch (e) { $('pMsg').textContent = tx('To nie jest projekt filmu (JSON): ', 'This is not a film project (JSON): ') + e.message; } $('pFile').value = ''; };
$('pSampleGo').onclick = () => { const [l, p] = SAMPLES[$('pSample').value]; load(p); $('pMsg').textContent = tx(`Wczytano przykład „${l}”.`, `Loaded the example “${tk(l)}”.`); };
// w czasie nagrania: bez podmiany projektu i bez narzędzi, które rysują tym samym silnikiem
function notRecording() { if (rec) throw new Error(tx('Trwa nagrywanie — przerwij je albo poczekaj do końca.', 'Recording is in progress — stop it or wait until it ends.')); }
function load(p) { notRecording(); building++; P = normalizeProject(p); retryPack(P.world.studio.voice); sel = 0; selTitle = -1; selLine = -1; selSlide = -1; T = 0; applyWorld(); changedProject(); }
// okno Podgląd
for (const [k, f] of [['samples', (v) => String(v)], ['res', (v) => Math.round(v * 100) + ' %']]) { $(k).value = S[k]; $(k + 'V').textContent = f(S[k]); $(k).oninput = () => { S[k] = +$(k).value; $(k + 'V').textContent = f(S[k]); dirty = true; saveUI(); }; }
for (const k of ['refine', 'guides']) { $(k).checked = S[k]; $(k).onchange = () => { S[k] = $(k).checked; dirty = true; saveUI(); }; }

/* ---------------- pasek: odtwarzanie i ujęcia ---------------- */
function setPlay(on) { playing = on; if (playing && T >= total - 1e-3) T = 0; $('play').textContent = playing ? tx('Pauza', 'Pause') : tx('Graj', 'Play'); dirty = true; }
$('play').onclick = () => setPlay(!playing);
$('home').onclick = () => { T = 0; dirty = true; };
$('addShot').onclick = () => { const c = JSON.parse(JSON.stringify(P.shots[sel])); c.name = `${c.name} (2)`; c.world = null; c.in = { type: 'cut', dur: 1 }; c.out = { type: 'cut', dur: 1 }; P.shots.splice(sel + 1, 0, c); sel++; changedProject(); T = L[sel].start + 0.001; };
$('delShot').onclick = () => { if (P.shots.length < 2) return; P.shots.splice(sel, 1); sel = Math.max(0, sel - 1); changedProject(); };
$('left').onclick = () => { if (sel < 1) return; [P.shots[sel - 1], P.shots[sel]] = [P.shots[sel], P.shots[sel - 1]]; sel--; changedProject(); };
$('right').onclick = () => { if (sel >= P.shots.length - 1) return; [P.shots[sel + 1], P.shots[sel]] = [P.shots[sel], P.shots[sel + 1]]; sel++; changedProject(); };
addEventListener('keydown', (e) => {
  if (e.target.closest && e.target.closest('input,select,textarea')) return;
  if (e.code === 'Space') { e.preventDefault(); setPlay(!playing); }
  else if (e.code === 'ArrowRight' || e.code === 'ArrowLeft') { e.preventDefault(); setPlay(false); T = Math.max(0, Math.min(total - 1e-3, snap(T) + (e.code === 'ArrowRight' ? 1 : -1) / P.fps)); }
  else if (e.code === 'Home') { T = 0; dirty = true; }
});
addEventListener('resize', () => { dirty = true; buildTimeline(); });
if (window.LabView && window.LabView.onChange) window.LabView.onChange(() => { dirty = true; buildTimeline(); });

/* ---------------- nagranie całego filmu ---------------- */
let rec = null;
const even = (x) => Math.round(x / 2) * 2;
const BUSY = ['pLoad', 'pSampleGo', 'scriptBuild', 'docRun', 'boardBtn'];   // przyciski zablokowane w czasie nagrania
async function record() {
  if (rec) return null;
  if (!canRecord()) { $('recMsg').textContent = tx('Ta przeglądarka nie ma WebCodecs — nagrywanie działa w Chrome, Edge i Firefox 130+.', 'This browser has no WebCodecs — recording works in Chrome, Edge and Firefox 130+.'); return null; }
  const { w, h } = frameSize(+S.recW, ASPECTS[P.aspect].a), fps = P.fps, n = Math.max(1, Math.round(total * fps));
  const ac = new AbortController(); rec = { abort: () => ac.abort() };
  const was = { T, playing };
  playing = false; $('recGo').disabled = true; $('recBar').disabled = true; $('recStop').disabled = false; for (const b of BUSY) $(b).disabled = true; $('recLink').hidden = true; prog.hidden = false;
  const msg = (x) => { $('recMsg').textContent = x; prog.lastChild.textContent = x; };
  const started = performance.now();
  let poster = null;
  try {
    const r = await E.record({ width: even(w), height: even(h), samples: S.recSamples, bitrate: S.recRate * 1e6, audio: S.recAudio, signal: ac.signal,
      onProgress(i, N) {
        prog.children[1].value = i / N; const e = (performance.now() - started) / 1000; msg(tx(`Klatka ${i} / ${N} · ${tc(i / fps)} · zostało ok. ${Math.round(e / i * (N - i))} s`, `Frame ${i} / ${N} · ${tc(i / fps)} · about ${Math.round(e / i * (N - i))} s left`));
        if (i === Math.max(1, Math.round(N * 0.4)) && !poster) poster = thumb(renderer.domElement, 320);   // okładka do galerii
      },
      onAudio: () => msg(tx('Dźwięk…', 'Sound…')) });
    $('recStop').disabled = true;   // plik gotowy — zostaje tylko zapis
    const d = new Date(), z = (x) => String(x).padStart(2, '0'), base = (P.title || 'film').replace(/[^\p{L}\p{N} _.-]/gu, '').trim().replace(/\s+/g, '-') || 'film';
    const name = `${base}-${d.getFullYear()}${z(d.getMonth() + 1)}${z(d.getDate())}-${z(d.getHours())}${z(d.getMinutes())}.mp4`, url = URL.createObjectURL(r.blob), a = $('recLink');
    if (a.href) URL.revokeObjectURL(a.href);
    a.href = url; a.download = name; a.textContent = `${tx('Pobierz', 'Download')} ${name} (${(r.blob.size / 1048576).toFixed(1)} MB)`; a.hidden = false;
    // do galerii playera (IndexedDB w tej przeglądarce)
    const kept = await saveFilm({ name, title: P.title, blob: r.blob, poster, width: w, height: h, seconds: r.seconds, fps, video: r.video, audio: r.audio }).then(() => true, () => false);
    msg(tx(`Gotowe: ${w} × ${h}, ${r.frames} kl. (${r.seconds.toFixed(1)} s), obraz ${r.video}${r.audio ? ', dźwięk ' + r.audio : ''}, ${((performance.now() - started) / 1000).toFixed(0)} s liczenia.${kept ? ' Film jest też w galerii playera (Narzędzia → Player filmów).' : ''}`,
      `Done: ${w} × ${h}, ${r.frames} frames (${r.seconds.toFixed(1)} s), picture ${r.video}${r.audio ? ', sound ' + r.audio : ''}, ${((performance.now() - started) / 1000).toFixed(0)} s of computing.${kept ? ' The film is also in the player gallery (Tools → Film player).' : ''}`));
    a.click();
    return { size: r.blob.size, video: r.video, audio: r.audio, frames: r.frames, width: w, height: h, url, name, gallery: kept };
  } catch (e) {
    msg(e.name === 'AbortError' ? tx('Przerwano nagrywanie.', 'Recording stopped.') : tx('Błąd: ', 'Error: ') + kitMsg(e.message || String(e)));
    if (e.name !== 'AbortError' && window.LabLog) window.LabLog.add('error', tx('Nagrywanie MP4: ', 'MP4 recording: ') + (e.message || e));
    return { error: e.message || String(e) };
  } finally {
    T = was.T; playing = was.playing; dirty = true; rec = null; prog.hidden = true;
    $('recGo').disabled = false; $('recBar').disabled = false; $('recStop').disabled = true; for (const b of BUSY) $(b).disabled = false;
    set = E.set; buildTimeline(); recInfo();   // zmiany zrobione w czasie nagrania
  }
}
// miniatura płótna (JPEG, szerokość w px) — okładka filmu w galerii
function thumb(canvas, w) { try { const c = document.createElement('canvas'); c.width = w; c.height = Math.round(w * canvas.height / canvas.width); c.getContext('2d').drawImage(canvas, 0, 0, c.width, c.height); return c.toDataURL('image/jpeg', 0.8); } catch { return null; } }
opt($('recW'), Object.entries(RESOLUTIONS)); opt($('recRate'), Object.entries(BITRATES));
function recInfo() {
  $('recW').value = String(S.recW); $('recRate').value = String(S.recRate); $('recAudio').checked = S.recAudio; if (document.activeElement !== $('recSamples')) $('recSamples').value = S.recSamples;
  const { w, h } = frameSize(+S.recW, ASPECTS[P.aspect].a); $('recSize').textContent = `${w} × ${h} · ${Math.round(total * P.fps)} ${tx('kl.', 'frames')} · ${P.fps} ${tx('kl./s', 'fps')} · ${total.toFixed(1)} s`;
}
$('recW').onchange = () => { S.recW = +$('recW').value; recInfo(); saveUI(); };
$('recRate').onchange = () => { S.recRate = +$('recRate').value; saveUI(); };
$('recSamples').oninput = () => { const x = Math.round(+$('recSamples').value); if (CHOICES.recSamples(x)) { S.recSamples = x; recInfo(); saveUI(); } };
$('recAudio').onchange = () => { S.recAudio = $('recAudio').checked; saveUI(); };
$('recGo').onclick = () => record(); $('recStop').onclick = () => rec && rec.abort();
$('recBar').onclick = () => { if (window.LabWindows) window.LabWindows.show('record', true); record(); };

/* ---------------- scenariusz, lekarz filmu, storyboard, dziennik ---------------- */
// scenariusz (JSON ze słowami filmowymi) → projekt; ujęcia bez obiektywu — samokadrowanie, trąba z oczu kierowcy — spojrzenie
// odcinek z nagranym głosem: najpierw nagranie (długości kwestii), potem montaż — wtedy wynik przychodzi przez Promise
// (null — w tym czasie otwarto inny film albo złożono nowszy scenariusz: ten już się nie liczy)
function buildScript(json) {
  const v = json && json.world && json.world.set === 'studio' ? json.world.voice : null, mine = ++building;
  return packName(v) && !packNow(v) ? loadPack(v).then(() => (mine === building ? assemble(json) : null)) : assemble(json);
}
function assemble(json) {
  const heard = json && json.world && json.world.set === 'studio' ? (l) => { const H = json.world.hosts || {}, c = listed(l.who === 'hostB' ? H.B : H.A ?? 'robot-watchmaker'); const rec = lineOf(packNow(json.world.voice), l.who === 'hostB' ? H.B : H.A ?? 'robot-watchmaker', l.say || l.text); if (rec) return rec.dur; return speak(l.say || l.text, c ? c.voice : { hz: 118, size: 1 }).plan.end; } : null;
  notRecording();
  const { project, notes, frame } = compileScript(json, { seconds: heard });
  load(project);
  for (const f of frame) {
    if (f.aimTornado) { const r = aimTornado(E, P, f.k); notes.push(tx(`Ujęcie ${f.k + 1}: spojrzenie na trąbę ${r.look}°${r.clipped ? ' (dalej niż 60° w bok — obcięte)' : ''}`, `Shot ${f.k + 1}: a look at the tornado ${r.look}°${r.clipped ? ' (more than 60° to the side — clipped)' : ''}`)); }
    if (f.size) { const r = autoFrame(E, P, f.k, f.size, f.on); notes.push(tx(`Ujęcie ${f.k + 1}: ${SIZES[f.size].label} na ${SUBJECTS[f.on].toLowerCase()} — ${r.focal} mm z ${r.distance.toFixed(1)} m`, `Shot ${f.k + 1}: ${tk(SIZES[f.size].label)} on the ${tk(SUBJECTS[f.on]).toLowerCase()} — ${r.focal} mm from ${r.distance.toFixed(1)} m`)); }
  }
  changedProject();
  return { notes, project: JSON.parse(JSON.stringify(P)) };
}
$('scriptText').value = JSON.stringify(SCRIPT_SAMPLE, null, 2);
$('scriptSample').onclick = () => { $('scriptText').value = JSON.stringify(SCRIPT_SAMPLE, null, 2); };
$('scriptStudio').onclick = () => { $('scriptText').value = JSON.stringify(SCRIPT_SAMPLE_STUDIO, null, 2); };
$('scriptBuild').onclick = async () => {
  try { const r = await buildScript(JSON.parse($('scriptText').value)); if (r) $('scriptNotes').replaceChildren(...r.notes.map((n) => el('li', { textContent: kitMsg(n) }))); }
  catch (e) { $('scriptNotes').replaceChildren(el('li', { className: 'bad', textContent: tx('Błąd: ', 'Error: ') + kitMsg(e.message) })); }
};
// lekarz filmu
function runDoctor() {
  notRecording();
  const r = doctorFilm(E, P); dirty = true;
  $('docList').replaceChildren(...r.map((d) => { const b = el('button', { type: 'button', className: 'doc ' + (d.level === 'błąd' ? 'err' : d.level === 'ostrzeżenie' ? 'warn' : 'info'), textContent: `${d.k != null ? (d.k + 1) + '. ' : ''}${d.msg}` });
    b.onclick = () => { if (d.k != null) { sel = d.k; showShot(); } T = Math.max(0, Math.min(total - 1e-3, d.T || 0)); playing = false; dirty = true; buildTimeline(); }; return b; }));
  $('docSum').textContent = tx(`${r.filter((d) => d.level === 'błąd').length} błędów, ${r.filter((d) => d.level === 'ostrzeżenie').length} ostrzeżeń`, `${r.filter((d) => d.level === 'błąd').length} errors, ${r.filter((d) => d.level === 'ostrzeżenie').length} warnings`);
  return r;
}
$('docRun').onclick = () => runDoctor();
// storyboard: klatka ze środka każdego ujęcia na arkuszu; pobieranie jako PNG
async function showBoard() {
  notRecording();
  $('board').hidden = false; $('boardGrid').replaceChildren(el('p', { className: 'note', textContent: tx('Liczenie klatek…', 'Computing frames…') }));
  const { title, aspect } = P;   // arkusz opisuje film z chwili liczenia klatek, nie to, co jest w edytorze przy pobieraniu
  const b = await storyboard(E, P); dirty = true;
  $('boardGrid').replaceChildren(...b.map((x) => el('figure', { className: 'sb' }, el('img', { src: x.img, alt: '' }),
    el('figcaption', {}, el('b', { textContent: `${x.k + 1}. ${x.name}` }), el('span', { textContent: `${x.size ? tk(SIZES[x.size].label) + ' · ' : ''}${x.rig} · ${x.focal} mm f/${x.stop} · ${x.dur} s${x.in !== 'cut' ? ' · ' + tx('wejście', 'in') + ': ' + x.in : ''}${x.out !== 'cut' ? ' · ' + tx('wyjście', 'out') + ': ' + x.out : ''}` }),
      ...x.lines.map((l) => el('i', { textContent: l }))))));
  $('boardPng').onclick = () => {
    const cols = 3, cw = 480, ch = Math.round(cw / ASPECTS[aspect].a), rowH = ch + 64, c = document.createElement('canvas'); c.width = cols * (cw + 16) + 16; c.height = Math.ceil(b.length / cols) * (rowH + 16) + 60;
    const g = c.getContext('2d'); g.fillStyle = '#101317'; g.fillRect(0, 0, c.width, c.height); g.fillStyle = '#f4efe6'; g.font = '600 22px "Space Grotesk", sans-serif'; g.fillText(`${title} — storyboard`, 16, 36);
    let left = b.length; const done = () => { if (--left) return; const a = el('a', { href: c.toDataURL('image/png'), download: `${(title || 'film').replace(/[^\p{L}\p{N} _.-]/gu, '').trim().replace(/\s+/g, '-')}-storyboard.png` }); a.click(); };
    b.forEach((x, i) => { const im = new Image(), draw = (ok) => { const X = 16 + (i % cols) * (cw + 16), Y = 56 + Math.floor(i / cols) * (rowH + 16); if (ok) g.drawImage(im, X, Y, cw, ch); else { g.fillStyle = '#23282e'; g.fillRect(X, Y, cw, ch); g.fillStyle = '#9aa3ad'; g.font = '14px "Space Grotesk", sans-serif'; g.fillText(tx('brak klatki', 'no frame'), X + 16, Y + 28); }   // nieczytelna klatka: puste pole, arkusz i tak się zapisze
     
      g.fillStyle = '#f4efe6'; g.font = '600 15px "Space Grotesk", sans-serif'; g.fillText(`${x.k + 1}. ${x.name}`, X, Y + ch + 20);
      g.fillStyle = '#9aa3ad'; g.font = '12px "Space Grotesk", sans-serif'; g.fillText(`${x.size ? x.size + ' · ' : ''}${x.rig} · ${x.focal} mm · ${x.dur} s`, X, Y + ch + 38); if (x.lines[0]) g.fillText(x.lines[0].slice(0, 60), X, Y + ch + 56); done(); }; im.onload = () => draw(true); im.onerror = () => draw(false); im.src = x.img; });
  };
  return b;
}
$('boardBtn').onclick = () => showBoard(); $('boardClose').onclick = () => { $('board').hidden = true; };
// dziennik poleceń FilmStudioApi (tej karty): co, z czym, wynik; kopia JSON, powtórzenie
const JKEY = 'gameLab.filmStudio.journal';
// zapis może być cudzy albo ucięty: zostają tylko pełne wpisy
let journal = (() => { try { const v = JSON.parse(sessionStorage.getItem(JKEY) || '[]'); return Array.isArray(v) ? v.filter((j) => j && typeof j === 'object' && typeof j.t === 'string' && typeof j.cmd === 'string' && Array.isArray(j.args)).slice(-300) : []; } catch { return []; } })();
// argumenty do dziennika; czego JSON nie zapisze (pętla odwołań, BigInt), zostaje opisem — polecenie już się wykonało
const plain = (args) => args.map((a) => { try { return JSON.parse(JSON.stringify(a, (k, v) => (typeof v === 'string' && v.length > 400 ? v.slice(0, 400) + '…' : v)) ?? 'null'); } catch { return `[${typeof a}]`; } });
function logCmd(cmd, args, ok, info) {
  journal.push({ t: new Date().toISOString(), cmd, args: plain(args), ok, info: info == null ? null : String(info).slice(0, 200) });
  if (journal.length > 300) journal = journal.slice(-300);
  try { sessionStorage.setItem(JKEY, JSON.stringify(journal)); } catch { /* pełne */ }
  showJournal();
}
function showJournal() {
  $('jrList').replaceChildren(...journal.slice(-60).reverse().map((j) => el('li', { className: j.ok ? '' : 'bad', textContent: `${j.t.slice(11, 19)} ${j.cmd}(${JSON.stringify(j.args).slice(1, -1).slice(0, 80)})${j.ok ? '' : ' — ' + j.info}` })));
  $('jrCount').textContent = `${journal.length} ${tx('poleceń', 'commands')}`;
}
$('jrCopy').onclick = async () => {
  const n = journal.length, ok = await (async () => { await navigator.clipboard.writeText(JSON.stringify(journal, null, 1)); return true; })().catch(() => false);
  $('jrCount').textContent = `${n} ${ok ? tx('poleceń — skopiowano', 'commands — copied') : tx('poleceń — przeglądarka nie dała dostępu do schowka', 'commands — the browser refused access to the clipboard')}`;
};
$('jrClear').onclick = () => { journal = []; try { sessionStorage.removeItem(JKEY); } catch { /* nic */ } showJournal(); };
showJournal();

/* ---------------- pętla ---------------- */
let last = performance.now(), running = true;
function loop(now) {
  const dt = Math.max(0, Math.min(0.1, (now - last) / 1000)); last = now;   // znacznik pierwszej klatki bywa wcześniejszy niż start (ujemny krok cofał czas)
  if (running && !rec) {
    if (playing) { T += dt; if (T >= total) { T = total - 1e-3; setPlay(false); } }
    E.stepTornado(playing ? dt : 0);
    if (playing || dirty) { renderAt(T); dirty = false; }
    else if (S.refine && shootA.count < 256) renderAt(T, { add: true });
  }
  requestAnimationFrame(loop);
}

// FilmStudioApi: project() — kopia projektu (JSON, format EditKit), load(p) — wczytanie (tylko poprawne pola), seek(T),
// play(on), pause(on) — pętla, frame() — jedna klatka, select(k), layout() — ujęcia w czasie filmu i świata, record()
window.FilmStudioApi = {
  project: () => JSON.parse(JSON.stringify(P)),
  load(p) { if (!p || typeof p !== 'object') throw new Error('FilmStudioApi.load: a project is an object (format: docs/labs/film-studio.md)'); load(p); return this.project(); },
  seek(t) { if (!(Number.isFinite(t) && t >= 0)) throw new Error('FilmStudioApi.seek: film time in seconds ≥ 0'); T = Math.min(t, total - 1e-3); dirty = true; return { T, ...at(P, T, L) }; },
  play(on = true) { setPlay(!!on); }, pause(on = true) { running = !on; },
  frame(add = false) { notRecording(); renderAt(T, { add }); return { T, samples: shootA.count }; },
  select(k) { if (!(Number.isInteger(k) && k >= 0 && k < P.shots.length)) throw new Error(`FilmStudioApi.select: shot 0…${P.shots.length - 1}`); sel = k; changedProject(); return P.shots[k]; },
  layout: () => L.map((x) => ({ k: x.k, name: x.shot.name, start: x.start, end: x.end, world: x.world })),
  set(o = {}) { const bad = pick(S, DEFAULTS, o, CHOICES); dirty = true; saveUI(); recInfo(); return { ...S, rejected: bad }; },
  // key(k, path, t, v) — klatka kluczowa ujęcia k (path: 'lens.focal', 'params.height', 'grade.exposure'…; t — s od początku ujęcia);
  // worldKey('speed' | 'tornado', t, v) — klucz akcji (t — czas świata); ease(k, path, rodzaj)
  key(k, path, t, v) {
    if (!(Number.isInteger(k) && k >= 0 && k < P.shots.length)) throw new Error('FilmStudioApi.key: wrong shot number');
    const d = animPaths(P.shots[k]).find((x) => x[0] === path); if (!d) throw new Error(`FilmStudioApi.key: "${path}" has no keys in this shot (there are: ${animPaths(P.shots[k]).map((x) => x[0]).join(', ')})`);
    if (!(Number.isFinite(t) && t >= 0 && t <= P.shots[k].dur && Number.isFinite(v))) throw new Error('FilmStudioApi.key: t in 0…the shot length, v a number');
    P.shots[k].anim[path] = setKey(P.shots[k].anim[path] || null, t, v); changedProject(); return P.shots[k].anim[path];
  },
  worldKey(which, t, v) {
    if (inStudio()) throw new Error('FilmStudioApi.worldKey: the studio set has no car or tornado');
    const WK = { speed: 'speedKeys', tornado: 'tornadoKeys', tornadoX: 'tornadoXKeys', tornadoZ: 'tornadoZKeys' }, f = typeof which === 'string' && Object.hasOwn(WK, which) ? WK[which] : null; if (!f) throw new Error("FilmStudioApi.worldKey: 'speed', 'tornado', 'tornadoX' or 'tornadoZ'");
    if (!(Number.isFinite(t) && t >= 0 && Number.isFinite(v))) throw new Error('FilmStudioApi.worldKey: t ≥ 0, v a number');
    P.world[f] = setKey(P.world[f], t, v); applyWorld(); changedProject(); return P.world[f];
  },
  ease(k, path, kind) { const tr = Number.isInteger(k) && P.shots[k] && typeof path === 'string' && Object.hasOwn(P.shots[k].anim, path) ? P.shots[k].anim[path] : null; if (!tr || !Object.hasOwn(EASES, kind)) throw new Error(`FilmStudioApi.ease: a shot track and a kind (${Object.keys(EASES).join(', ')})`); tr.ease = kind; changedProject(); return tr; },
  // script(json) — scenariusz ze słowami filmowymi → projekt (z samokadrowaniem) → { notes, project }; doctor() — lekarz
  // filmu; frame(k, plan, temat) — samokadrowanie ujęcia; storyboard() — klatki ze środka ujęć; journal() — dziennik
  script: (json) => buildScript(json),
  doctor: () => runDoctor().map(({ level, k, T, msg }) => ({ level, shot: k, T, msg })),
  autoframe(k, size, on = Object.keys(subjectsOf(P.world.set))[0]) { if (!(Number.isInteger(k) && k >= 0 && k < P.shots.length) || !Object.hasOwn(SIZES, size) || !Object.hasOwn(subjectsOf(P.world.set), on)) throw new Error(`FilmStudioApi.autoframe(k, size: ${Object.keys(SIZES).join('|')}, subject: ${Object.keys(subjectsOf(P.world.set)).join('|')})`); notRecording(); const r = autoFrame(E, P, k, size, on); changedProject(); return r; },
  storyboard: () => showBoard().then((b) => b.map(({ img, ...x }) => ({ ...x, img: img.length }))),
  journal: () => journal.slice(),
  record: () => record(), stopRecording() { if (rec) rec.abort(); return !!rec; },
  objects: () => ({ scene, stage, set: E.set, shootA, shootB, comp, engine: E }),
};

// dziennik: każde wywołanie zmieniające film zapisane (polecenie, argumenty, wynik albo błąd)
for (const name of ['load', 'seek', 'select', 'set', 'key', 'worldKey', 'ease', 'script', 'autoframe', 'record']) {
  const f = window.FilmStudioApi[name];
  window.FilmStudioApi[name] = function (...args) {
    try { const r = f.apply(this, args); if (r && typeof r.then === 'function') return r.then((v) => { logCmd(name, args, !(v && v.error), v && v.error); return v; }, (e) => { logCmd(name, args, false, e.message); throw e; }); logCmd(name, args, true); return r; }
    catch (e) { logCmd(name, args, false, e.message); throw e; }
  };
}
applyWorld(); set.setWorld(L[0].world);
for (let i = 0; i < 40; i++) set.stepTornado(0.25, camera);   // trąba od razu widoczna
showShot(); showTitles(); showFilm(); showAction(); showCast(); showLines(); recInfo();
requestAnimationFrame(() => { ready0 = true; buildTimeline(); dirty = true; });
if (window.LabLoad) window.LabLoad.step(tx('Gotowe', 'Ready'), 1);
(function defaultWindows() {
  const W = window.LabWindows; if (!W || !W.list().length) { setTimeout(defaultWindows, 50); return; }
  const K = 'gameLab.filmStudio.windows.v1'; let done = false; try { done = !!localStorage.getItem(K); } catch { /* prywatny tryb */ }
  if (done) return;
  W.show('shot', true); W.show('film', true); W.show('action', true);
  try { localStorage.setItem(K, '1'); } catch { /* prywatny tryb */ }
})();
requestAnimationFrame(loop);
