// Stan jako zwykłe dane (JSON) i z powrotem — dla zapisu gry (js/scene/save.js, js/engine/game-save.js) i zachowań, które
// zapisują swój stan. Bez Three.js i DOM.
//   plain(v) → zwykły JSON z danych (wektory, kwaterniony, kolory — tablice; tablice liczb typowanych — tablice; bez funkcji,
//     obiektów 3D, map i zbiorów; liczby zaokrąglone do 6 miejsc)
//   assignInto(cel, dane) — odtworzenie w miejscu: wektory przez fromArray, tablice typowane przez set, obiekty rekurencyjnie
//   pick(obiekt, [pola]) → plain z wybranych pól; put(obiekt, dane) — assignInto
const round = (x) => (!Number.isFinite(x) ? null : Math.abs(x) < 1e9 ? Math.round(x * 1e6) / 1e6 : x);   // większe i tak nie mają szóstego miejsca, a mnożenie największych dałoby nieskończoność
export function plain(v, seen = new WeakSet()) {
  if (v == null) return v ?? null;
  const t = typeof v;
  if (t === 'number') return round(v);
  if (t === 'string' || t === 'boolean') return v;
  if (t !== 'object') return undefined;
  if (v.isVector2 || v.isVector3 || v.isVector4 || v.isQuaternion || v.isEuler || v.isColor) return v.toArray().map((x) => (typeof x === 'number' ? round(x) : x));
  if (ArrayBuffer.isView(v)) return Array.from(v, round);
  if (v.isObject3D || v.isMaterial || v.isBufferGeometry || v.isTexture || v instanceof Map || v instanceof Set) return undefined;
  // seen — obiekty na bieżącej ścieżce (cykl); ten sam obiekt w dwóch polach to nie cykl — zapisany w obu
  if (seen.has(v)) return undefined;
  if (Array.isArray(v)) { seen.add(v); const a = v.map((x) => { const p = plain(x, seen); return p === undefined ? null : p; }); seen.delete(v); return a; }
  const proto = Object.getPrototypeOf(v); if (proto !== Object.prototype && proto !== null) return undefined;   // instancje klas — tylko przez pick()
  seen.add(v);
  const o = {};
  for (const [k, x] of Object.entries(v)) { const p = plain(x, seen); if (p !== undefined) o[k] = p; }
  seen.delete(v);
  return o;
}
// klucze, które w obiekcie JS nie są zwykłymi polami: przypisanie zmieniłoby prototyp (__proto__ — także globalny
// Object.prototype przez rekurencję) — zapis z pliku ich nie ustawia
const UNSAFE_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
export function assignInto(t, d) {
  if (!t || !d || typeof d !== 'object') return t;
  for (const [k, v] of Object.entries(d)) {
    if (UNSAFE_KEYS.has(k) || v === undefined) continue;   // brak wartości (put z pominiętym polem) — zostaje wartość z gry
    const cur = t[k];
    if (typeof cur === 'function') continue;
    if (v === null && typeof cur === 'number') continue;   // Infinity i NaN zapisane jako null — zostaje wartość z gry
    if (cur && typeof cur.fromArray === 'function' && Array.isArray(v)) { cur.fromArray(v); continue; }
    if (ArrayBuffer.isView(cur) && Array.isArray(v)) { cur.set(v.slice(0, cur.length)); continue; }
    if (Array.isArray(cur) && Array.isArray(v)) {
      if (cur.length === v.length && cur.some((x) => x && typeof x === 'object')) { cur.forEach((x, i) => { if (x && typeof x === 'object' && v[i] && typeof v[i] === 'object') assignInto(x, v[i]); else cur[i] = v[i]; }); }
      else { cur.length = 0; for (const x of v) cur.push(x);   // po jednym: bardzo długa lista nie mieści się w argumentach jednego wywołania
      }
      continue;
    }
    if (cur && typeof cur === 'object' && v && typeof v === 'object' && !Array.isArray(v)) { assignInto(cur, v); continue; }
    t[k] = v;
  }
  return t;
}
export function pick(o, keys) { const out = {}; for (const k of keys) { const p = plain(o[k]); if (p !== undefined) out[k] = p; } return out; }
export const put = (o, d) => assignInto(o, d);
