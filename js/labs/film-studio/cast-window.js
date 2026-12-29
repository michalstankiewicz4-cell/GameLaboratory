// Studio filmowe (film-studio.js) — okna Obsada i Dialog.
import { HOST_SUBJECTS } from '../../render/film/script.js';
import { ROLES, MOODS, normalizeLine, rolesOf, GAZES } from '../../render/film/edit.js';
import { CHARACTER_LIST, GESTURES } from '../../models/characters/list.js';
import { TONES, HAIR, SUITS } from '../film-camera/cast.js';
import { T as tx, tk } from '../film-camera/lang.js';
import { $, el, F } from './state.js';
import { applyWorld, inStudio, filmOf } from './view.js';
import { buildTimeline, roleName, roleMark, snap } from './timeline.js';
import { changedProject } from './project.js';
import { opt, row, slider, worldNow } from './controls.js';

// okno Obsada: kierowca i pasażer (LifeKit — Człowiek II), głos, wsiadanie
export function showCast() {
  const kids = [];
  if (inStudio()) {   // kto siedzi w fotelach
    for (const [who, label] of Object.entries(HOST_SUBJECTS)) { const s0 = el('select'); opt(s0, [['', tx('Pusty fotel', 'Empty chair')], ...CHARACTER_LIST.map((c) => [c.id, tx(c.namePl, c.name)])]); s0.value = F.P.world.studio[who]; s0.onchange = () => { F.P.world.studio[who] = s0.value; applyWorld(); changedProject(false); buildTimeline(); }; kids.push(row(label, s0)); }
    kids.push(el('p', { className: 'note', textContent: tx('A — lewy fotel, B — prawy. Głos należy do postaci. Postacie: laboratorium stworów, opis docs/models/characters.md.', 'A — the left chair, B — the right. The voice belongs to the character. Characters: the creature lab, described in docs/models/characters.md.') }));
    $('castBox').replaceChildren(...kids); return;
  }
  for (const role of Object.keys(ROLES)) {
    const A = () => F.P.world.actors[role], a = A(), up = () => { applyWorld(); changedProject(false); };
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
  const enter = el('input', { type: 'number', min: 0, max: 36000, step: 0.1, value: F.P.world.enter ?? '', placeholder: tx('siedzi od początku', 'seated from the start') });
  enter.onchange = () => { F.P.world.enter = enter.value === '' ? null : +enter.value; applyWorld(); changedProject(false); };
  kids.push(el('h3', { textContent: tx('Wsiadanie kierowcy', 'The driver gets in') }), row(tx('W chwili akcji', 'At action time'), enter, el('output', { textContent: 's' })),
    el('p', { className: 'note', textContent: tx('Wsiadanie trwa 3,2 s: drzwi, tyłem do fotela, schylenie, obrót i nogi do środka, drzwi, ręce na kierownicę. Auto powinno wtedy stać (prędkość 0 w oknie Akcja). Ludzie z LifeKit (Człowiek II) w kombinezonach — innych ubrań LifeKit jeszcze nie ma.', 'Getting in takes 3.2 s: the door, back to the seat, bending, turning and legs inside, the door, hands on the wheel. The car should stand still then (speed 0 in the Action window). People from LifeKit (Human II) in overalls — LifeKit has no other clothes yet.') }));
  $('castBox').replaceChildren(...kids);
}
// okno Dialog: kwestie w czasie akcji — kto, kiedy, tekst, nastrój, napis
export function showLines() {
  if (F.selLine >= F.P.lines.length) F.selLine = -1;
  const list = () => F.P.lines.map((l, i) => { const b = el('button', { type: 'button', className: i === F.selLine ? 'on' : '', textContent: `${l.at.toFixed(1)} s · ${inStudio() ? roleMark(l.who) : roleName(l.who)}: ${l.text.slice(0, 26)}` });
    b.onclick = () => { F.selLine = i; const f = filmOf(l.at); if (f != null) { F.T = f; F.playing = false; F.dirty = true; } showLines(); buildTimeline(); }; return b; }), listBox = el('div', { className: 'tlList' }, ...list());
  const add = el('button', { type: 'button', textContent: tx('+ Kwestia', '+ Line') });
  add.onclick = () => { const l = normalizeLine({ who: Object.keys(rolesOf(F.P.world.set))[0], at: snap(worldNow()), text: 'Nowa kwestia.', mood: 'none', sub: true }, F.P.world.set); F.P.lines.push(l); F.P.lines.sort((a, b) => a.at - b.at); F.selLine = F.P.lines.indexOf(l); applyWorld(); changedProject(false); showLines(); };
  const kids = [listBox, el('div', { className: 'btns' }, add)];
  if (F.selLine >= 0) {
    const cur = () => F.P.lines[F.selLine], l = cur(), up = () => { applyWorld(); changedProject(false); buildTimeline(); listBox.replaceChildren(...list()); if (cur()) { atI.value = cur().at; info.textContent = said(); } };
    const said = () => { const ln = F.set.lines[F.selLine]; return ln ? tx(`Wypowiedź: ${ln.plan.end.toFixed(2)} s, ${ln.plan.ev.filter((e) => e.k === 'v').length} sylab.`, `Utterance: ${ln.plan.end.toFixed(2)} s, ${ln.plan.ev.filter((e) => e.k === 'v').length} syllables.`) : ''; };
    const info = el('p', { className: 'note', textContent: said() });
    const who = el('select'); opt(who, Object.entries(rolesOf(F.P.world.set))); who.value = l.who; who.onchange = () => { cur().who = who.value; up(); };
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
    const del = el('button', { type: 'button', textContent: tx('Usuń kwestię', 'Remove the line') }); del.onclick = () => { F.P.lines.splice(F.selLine, 1); F.selLine = -1; up(); showLines(); };
    kids.push(el('h3', { textContent: tx('Kwestia', 'Line') }), row(tx('Kto', 'Who'), who), row(tx('Akcja (s)', 'Action (s)'), atI), text, row(tx('Wymowa', 'Pronunciation'), say), ...manner, el('label', { className: 'chk' }, sub, document.createTextNode(' ' + tx('Napis na dole', 'Subtitle at the bottom'))),
      info, el('div', { className: 'btns' }, del));
  }
  $('linesBox').replaceChildren(...kids);
}
