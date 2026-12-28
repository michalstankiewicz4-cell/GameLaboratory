// Okno „Upiększenia” (nasz dąb i nasz gołąb): przełącznik każdego upiększenia i „Wszystkie”, oraz to samo z API.
//   beautySwitches({ mount, parts: [[klucz, nazwa, name, opis, description]], state, change({ klucz: bool, … }), all — podpowiedź „Wszystkie” })
//     → { show() — zaznaczenia ze stanu, api(o, fail) — bez argumentu stan; true | false — wszystkie; { klucz: bool } — wybrane }
import { T } from '../building-materials/lang.js';

export function beautySwitches({ mount, parts, state, change, all }) {
  const boxes = new Map(), keys = parts.map(([k]) => k), every = (v) => Object.fromEntries(keys.map((k) => [k, v]));
  const row = (name, title, on) => { const l = document.createElement('label'), i = document.createElement('input'); l.className = 'chk'; l.title = title; i.type = 'checkbox'; i.onchange = () => on(i.checked); l.append(i, ' ' + name); mount.append(l); return i; };
  const allBox = row(T('Wszystkie', 'All'), all, (v) => change(every(v))); allBox.parentElement.classList.add('all');
  for (const [k, pl, en, d, de] of parts) boxes.set(k, row(T(pl, en), T(d, de), (v) => change({ [k]: v })));
  return {
    show() { for (const [k, b] of boxes) b.checked = state[k]; const n = keys.filter((k) => state[k]).length; allBox.checked = n === keys.length; allBox.indeterminate = n > 0 && n < keys.length; },
    api(o, fail) {
      if (typeof o === 'boolean') change(every(o));
      else if (o !== undefined) {
        if (!o || typeof o !== 'object' || Array.isArray(o)) fail('true, false or { part: true | false }');
        for (const k of Object.keys(o)) if (!keys.includes(k) || typeof o[k] !== 'boolean') fail(`${keys.join(', ')} — true or false`);
        change({ ...o });
      }
      return Object.fromEntries(keys.map((k) => [k, state[k]]));
    },
  };
}
