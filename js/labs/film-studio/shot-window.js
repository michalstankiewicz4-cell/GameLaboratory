// Studio filmowe (film-studio.js) — okno Ujęcie.
import { SIZES, subjectsOf } from '../../render/film/script.js';
import { autoFrame, aimTornado } from './tools.js';
import { STOPS } from '../../render/film/lens.js';
import { RIGS, rigsOf, rigDefaults, PATH_DEFAULT } from '../../render/film/rigs.js';
import { TRANSITIONS_IN, TRANSITIONS_OUT, GRADE, GRADE_RANGE } from '../../render/film/edit.js';
import { T as tx, tk } from '../film-camera/lang.js';
import { $, el, S, saveUI, F } from './state.js';
import { E, inStudio } from './view.js';
import { changedProject, notRecording } from './project.js';
import { opt, row, localNow, shotKeyed } from './controls.js';
import { showKeys } from './action-window.js';

// okno Ujęcie: wszystko o zaznaczonym ujęciu
export function showShot() {
  F.animated = F.animated.filter((f) => f.world);
  const s = F.P.shots[F.sel], cur = () => F.P.shots[F.sel], set1 = (fn) => { fn(cur()); changedProject(false); };   // zawsze bieżące ujęcie (projekt po zmianie jest czyszczony od nowa)
  const name = el('input', { type: 'text', value: s.name, maxLength: 60 }); name.onchange = () => set1((x) => { x.name = name.value; });
  const rig = el('select'); opt(rig, rigsOf(F.P.world.set).map((k) => [k, RIGS[k].label])); rig.value = s.rig;
  // klucze parametrów należą do urządzenia; korekcja i obiektyw — do ujęcia (kamera z własnym obiektywem bierze swój)
  rig.onchange = () => { const own = !!RIGS[rig.value].lens; cur().anim = Object.fromEntries(Object.entries(cur().anim).filter(([k]) => k.startsWith('grade.') || (k.startsWith('lens.') && !own))); cur().rig = rig.value; cur().params = rigDefaults(rig.value); if (RIGS[rig.value].lens) cur().lens = { ...RIGS[rig.value].lens, focus: 'auto' }; changedProject(); };
  const dur = el('input', { type: 'number', min: 0.25, max: 600, step: 0.25, value: s.dur }); dur.onchange = () => set1((x) => { x.dur = +dur.value; });
  const cont = el('input', { type: 'checkbox', checked: s.world === null }), wt = el('input', { type: 'number', min: 0, max: 36000, step: 0.5, value: s.world ?? F.L[F.sel].world, disabled: s.world === null });
  cont.onchange = () => { cur().world = cont.checked ? null : F.L[F.sel].world; changedProject(); };
  wt.onchange = () => set1((x) => { x.world = +wt.value; });
  const params = RIGS[s.rig].params.map(([k, label, lo, hi, step, , unit, names]) => {
    if (names) { const c = el('select'); opt(c, names.map((n, i) => [String(i), n])); c.value = String(Math.round(s.params[k])); c.onchange = () => set1((x) => { x.params[k] = +c.value; }); return row(label, c); }
    if (lo === 0 && hi === 1 && step === 1) { const c = el('input', { type: 'checkbox', checked: !!s.params[k] }); c.onchange = () => set1((x) => { x.params[k] = c.checked ? 1 : 0; }); return el('label', { className: 'chk' }, c, document.createTextNode(' ' + tk(label))); }
    return shotKeyed('params.' + k, label, lo, hi, step, (v) => `${+(+v).toFixed(2)} ${unit}`, () => (s.rig === 'path' && k === 'progress' && !cur().anim['params.progress'] ? localNow() / cur().dur : cur().params[k]), (v) => { cur().params[k] = v; F.dirty = true; });
  });
  let pathBox = [];
  if (s.rig === 'path') {   // punkty ścieżki: wiersz „x y z” na punkt
    const ta = el('textarea', { rows: 5, value: (s.path || PATH_DEFAULT).map((p) => p.join(' ')).join('\n'), title: tx('Punkt w wierszu: x y z (m)', 'A point per line: x y z (m)') });
    ta.onchange = () => { const pts = ta.value.split('\n').map((l) => l.trim().split(/[\s,;]+/).map(Number)).filter((p) => p.length === 3 && p.every(Number.isFinite)); set1((x) => { x.path = pts.length >= 2 ? pts : null; }); };
    pathBox = [el('h3', { textContent: tx('Ścieżka kamery', 'Camera path') }), ta, el('p', { className: 'note', textContent: tx('Punkt w wierszu: x y z w metrach — względem auta (x w lewo, y w górę, z do przodu) albo w świecie (oś drogi to x = 0, jazda w +z). Postęp bez kluczy idzie od 0 do 1 przez całe ujęcie.', 'A point per line: x y z in metres — relative to the car (x left, y up, z forward) or in the world (the road axis is x = 0, driving towards +z). Progress without keys goes from 0 to 1 over the whole shot.') })];
  }
  const lf = (v) => `${Math.round(v)} mm`;
  const focal = shotKeyed('lens.focal', tx('Ogniskowa', 'Focal length'), 8, 300, 1, lf, () => cur().lens.focal, (v) => { cur().lens.focal = Math.round(v); F.dirty = true; });
  const stop = el('select'); opt(stop, STOPS.map((n) => [String(n), 'f/' + n])); stop.value = String(STOPS.reduce((a, b) => (Math.abs(b - s.lens.stop) < Math.abs(a - s.lens.stop) ? b : a)));
  stop.onchange = () => set1((x) => { x.lens.stop = +stop.value; });
  const af = el('input', { type: 'checkbox', checked: s.lens.focus === 'auto' && !s.anim['lens.focus'] });
  af.onchange = () => set1((x) => { if (af.checked) { x.lens.focus = 'auto'; delete x.anim['lens.focus']; } else x.lens.focus = F.lastInfo ? +F.lastInfo.A.focus.toFixed(1) : 10; });
  const focus = shotKeyed('lens.focus', tx('Ostrość', 'Focus'), 0.3, 100, 0.1, (v) => `${(+v).toFixed(1)} m`, () => (cur().lens.focus === 'auto' ? (F.lastInfo ? F.lastInfo.A.focus : 10) : cur().lens.focus), (v) => { cur().lens.focus = v; af.checked = false; F.dirty = true; });
  const tin = el('select'); opt(tin, Object.entries(TRANSITIONS_IN)); tin.value = s.in.type; tin.onchange = () => { cur().in.type = tin.value; changedProject(); };
  const tinD = el('input', { type: 'number', min: 0.04, max: 10, step: 0.25, value: s.in.dur }); tinD.onchange = () => set1((x) => { x.in.dur = +tinD.value; });
  const tout = el('select'); opt(tout, Object.entries(TRANSITIONS_OUT)); tout.value = s.out.type; tout.onchange = () => { cur().out.type = tout.value; changedProject(); };
  const toutD = el('input', { type: 'number', min: 0.04, max: 10, step: 0.25, value: s.out.dur }); toutD.onchange = () => set1((x) => { x.out.dur = +toutD.value; });
  const GL = { exposure: [tx('Ekspozycja', 'Exposure'), (v) => `${v > 0 ? '+' : ''}${(+v).toFixed(2)} EV`], temperature: [tx('Temperatura', 'Temperature'), (v) => (+v).toFixed(2)], tint: [tx('Odcień', 'Tint'), (v) => (+v).toFixed(2)], contrast: [tx('Kontrast', 'Contrast'), (v) => (+v).toFixed(2)], saturation: [tx('Nasycenie', 'Saturation'), (v) => (+v).toFixed(2)] };
  const grade = Object.keys(GRADE).map((k) => shotKeyed('grade.' + k, GL[k][0], GRADE_RANGE[k][0], GRADE_RANGE[k][1], 0.01, GL[k][1], () => cur().grade[k], (v) => { cur().grade[k] = v; F.dirty = true; }));
  const gReset = el('button', { type: 'button', textContent: tx('Bez korekcji', 'No grading') }); gReset.onclick = () => { cur().grade = { ...GRADE }; for (const k of Object.keys(GRADE)) delete cur().anim['grade.' + k]; changedProject(); };
  $('shotBox').replaceChildren(
    el('h3', { textContent: tx(`Ujęcie ${F.sel + 1} z ${F.P.shots.length}`, `Shot ${F.sel + 1} of ${F.P.shots.length}`) }), row(tx('Nazwa', 'Name'), name), row(tx('Urządzenie', 'Rig'), rig), el('p', { className: 'note', textContent: tk(RIGS[s.rig].note) }), ...params, ...pathBox,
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
  const on = el('select'); const subs = subjectsOf(F.P.world.set); opt(on, Object.entries(subs)); on.value = Object.hasOwn(subs, S.frameOn) ? S.frameOn : Object.keys(subs)[0];
  const go = el('button', { type: 'button', textContent: tx('Kadruj', 'Frame'), title: tx('Ogniskowa, przy której temat wypełnia kadr w tym planie (odległość kamery w połowie ujęcia)', 'The focal length at which the subject fills the frame in this shot size (camera distance halfway through the shot)') });
  const note = el('p', { className: 'note' });
  go.onclick = () => {
    S.frameSize = size.value; S.frameOn = on.value; saveUI();
    try { notRecording(); } catch (e) { note.textContent = e.message; return; }
    const r = on.value === 'tornado' && F.P.shots[F.sel].rig === 'pov' ? aimTornado(E, F.P, F.sel) : null;
    const f = autoFrame(E, F.P, F.sel, size.value, on.value);
    changedProject(); note.textContent = `${tk(SIZES[f.size].label)}: ${f.focal} mm ${tx('z', 'from')} ${f.distance.toFixed(1)} m${r ? `, ${tx('spojrzenie', 'look')} ${r.look}°${r.clipped ? tx(' (trąba dalej w bok niż 60°)', ' (the tornado is more than 60° to the side)') : ''}` : ''}.`;
  };
  return el('div', { className: 'frameBox' }, el('div', { className: 'row' }, el('span', { textContent: tx('Samokadrowanie', 'Self-framing') }), size, el('output')), el('div', { className: 'row' }, el('span', { textContent: tx('Na kogo', 'Subject') }), on, go), note);
}
