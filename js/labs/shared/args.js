// Argumenty okien …Api laboratoriów (dla AI i testów): zły argument — błąd z opisem (Error), zanim cokolwiek się
// zmieni. Bez tego obiekt bez toString, Infinity jako numer naczynia albo '__proto__' jako nazwa kończyły się TypeError
// we wnętrzu laboratorium (kontrola jakości: api/internal-error).
//
//   import { num, text, oneOf, own, found, vec } from '../shared/args.js';
//   num(x, 'speed', 0, 1)          // liczba (albo tekst z liczbą) w zakresie → liczba
//   text(n, 'name')                // niepusty tekst (do 200 znaków) → tekst bez spacji na brzegach
//   oneOf(v, ['a', 'b'], 'mode')   // jedna z wartości
//   own(TABLE, k, 'reagent')       // własny klucz tablicy (nie '__proto__', nie 'constructor') → TABLE[k]
//   found(x, 'vessel "3"')         // wynik wyszukiwania: brak — błąd → x
//   vec(a, 3, 'target')            // lista n skończonych liczb → kopia
//   bool(v, 'pause')               // true albo false
//   fields(S, DEF, o, CH, 'set')   // zmiana pól stanu S (jak pick z saved.js), ale nieznane albo złe pole — błąd, a stan bez zmian

import { pick } from './saved.js';

// liczba z liczby albo tekstu z liczbą; inny typ (obiekt, null, tablica) — NaN, bez wołania jego toString / valueOf
export const toNum = (v) => (typeof v === 'number' ? v : typeof v === 'string' && v.trim() !== '' ? Number(v) : NaN);

export function num(v, what, lo = -Infinity, hi = Infinity) {
  const x = toNum(v);
  if (!(Number.isFinite(x) && x >= lo && x <= hi)) throw new Error(`${what}: a number${Number.isFinite(lo) || Number.isFinite(hi) ? ` ${lo}–${hi}` : ''}`);
  return x;
}
export function int(v, what, lo = -Infinity, hi = Infinity) {
  const x = num(v, what, lo, hi); if (!Number.isInteger(x)) throw new Error(`${what}: a whole number ${lo}–${hi}`); return x;
}
export function text(v, what, max = 200) {
  if (typeof v !== 'string' || !v.trim() || v.length > max) throw new Error(`${what}: a non-empty text up to ${max} characters`);
  return v.trim();
}
export function oneOf(v, list, what) {
  if (!list.includes(v)) throw new Error(`${what}: one of ${list.map((x) => JSON.stringify(x)).join(', ')}`);
  return v;
}
export function own(table, k, what) {
  if ((typeof k !== 'string' && typeof k !== 'number') || !table || !Object.hasOwn(table, k)) throw new Error(`${what}: unknown "${typeof k === 'string' || typeof k === 'number' ? k : typeof k}" (${Object.keys(table || {}).slice(0, 12).join(', ')}${Object.keys(table || {}).length > 12 ? ', …' : ''})`);
  return table[k];
}
export function found(x, what) { if (x == null) throw new Error(`${what}: not found`); return x; }
export function vec(a, n, what) {   // Array.from: luka w tablicy to też błąd (every ją pomija)
  if (!Array.isArray(a) || a.length !== n || !Array.from(a).every((x) => typeof x === 'number' && Number.isFinite(x))) throw new Error(`${what}: a list of ${n} finite numbers`);
  return a.slice();
}
export const isObj = (o) => !!o && typeof o === 'object' && !Array.isArray(o);
export function bool(v, what) { if (typeof v !== 'boolean') throw new Error(`${what}: true or false`); return v; }
export function fields(S, defaults, o, choices, what) {
  if (!isObj(o)) throw new Error(`${what}: an object with fields to change`);
  const next = { ...S }, bad = pick(next, defaults, o, choices);
  if (bad.length) throw new Error(`${what}: unknown field or value out of range — ${bad.join(', ')}`);
  return Object.assign(S, next);
}
