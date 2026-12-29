// Studio filmowe (film-studio.js) — wiersze okien: listy, suwaki i suwaki z klatkami kluczowymi (◆).
import { at, animPaths } from '../../render/film/edit.js';
import { sample, setKey, keyAt } from '../../render/film/anim.js';
import { T as tx, tk } from '../film-camera/lang.js';
import { el, F } from './state.js';
import { snap } from './timeline.js';
import { changedProject } from './project.js';

export const opt = (sel0, entries) => sel0.replaceChildren(...entries.map(([k, l]) => el('option', { value: k, textContent: tk(l) })));   // nazwy z kitów — po angielsku przez tk
const LOGF = [8, 600];
const fToS = (f) => Math.log(f / LOGF[0]) / Math.log(LOGF[1] / LOGF[0]) * 1000, sToF = (x) => Math.round(LOGF[0] * Math.pow(LOGF[1] / LOGF[0], x / 1000));
export function row(label, input, out) { return el('div', { className: 'row' }, el('span', { textContent: tk(label) }), input, out || el('output')); }
export function slider(lo, hi, step, val, fmt, on) { const o = el('output', { textContent: fmt(val) }), r = el('input', { type: 'range', min: lo, max: hi, step, value: val }); r.oninput = () => { o.textContent = fmt(+r.value); on(+r.value); }; return [r, o]; }
// czas lokalny zaznaczonego ujęcia w chwili głowicy (klucze ◆ trafiają w tę chwilę)
export const localNow = () => { const x = F.L[F.sel]; return Math.max(0, Math.min(x.shot.dur, snap(F.T - x.start))); };
export const worldNow = () => at(F.P, F.T, F.L).a.world;
// suwaki z kluczami: odświeżane przy przewijaniu (pokazują wartość z klatek kluczowych w chwili głowicy)
F.animated = [];
export function refreshAnimated() { for (const f of F.animated) f(); }
// ◆ przy suwaku: track() — ścieżka (albo null), put(tr) — zapis, now() — chwila, base() / setBase(v) — wartość bez kluczy
export function keyed({ label, lo, hi, step, fmt, now, track, put, base, setBase, range = [] }) {
  const o = el('output'), r = el('input', { type: 'range', min: lo, max: hi, step }), d = el('button', { type: 'button', className: 'key', title: tx('Klatka kluczowa w tej chwili (jeszcze raz — usuwa)', 'A keyframe at this moment (again — removes it)') });
  const val = () => { const tr = track(); return tr ? sample(tr, now(), ...range) : base(); };
  const show = () => { const v = val(); if (document.activeElement !== r) r.value = v; o.textContent = fmt(v); const tr = track(); d.classList.toggle('has', !!tr); d.classList.toggle('on', keyAt(tr, now()) >= 0); d.textContent = keyAt(tr, now()) >= 0 ? '◆' : '◇'; };
  r.oninput = () => { const v = +r.value, tr = track(); if (tr) put(setKey(tr, now(), v)); else setBase(v); o.textContent = fmt(v); };
  r.onchange = () => changedProject(false);
  d.onclick = () => { const tr = track(), k = keyAt(tr, now()); if (k >= 0) { tr.keys.splice(k, 1); put(tr.keys.length ? tr : null); } else put(setKey(tr, now(), val())); changedProject(false); show(); };
  F.animated.push(show); show();
  return el('div', { className: 'row keyed' }, el('span', { textContent: tk(label) }), r, o, d);
}
export function shotKeyed(path, label, lo, hi, step, fmt, base, setBase) {
  const d = animPaths(F.P.shots[F.sel]).find((x) => x[0] === path);
  return keyed({ label, lo, hi, step, fmt, now: localNow, base, setBase, range: d ? [d[2], d[3]] : [],
    track: () => F.P.shots[F.sel].anim[path] || null, put: (tr) => { if (tr) F.P.shots[F.sel].anim[path] = tr; else delete F.P.shots[F.sel].anim[path]; F.dirty = true; } });
}
