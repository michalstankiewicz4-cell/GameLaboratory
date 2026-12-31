// Zapisane ustawienia laboratorium (localStorage) — wczytywane ostrożnie: przyjęte są tylko klucze stanu domyślnego,
// o tym samym typie (liczby skończone), a gdzie podano dopuszczalne wartości — z tej listy (albo spełniające warunek).
// Wartość usunięta z programu (scena, nawierzchnia, typ budynku…) albo zepsuta nie wykłada strony: zostaje domyślna.
//   loadState(KEY, DEFAULTS, { klucz: [wartości] | (v) => bool }) → stan
//   pick(stan, DEFAULTS, zmiany, choices) — to samo dla zmian z API (StreetsApi.set…): tylko poprawne pola
//   rangeChoices(klucze, id = k => k) → { klucz: (v) => min ≤ v ≤ max } — zakresy z suwaków i pól liczbowych strony
//     (te same granice co w oknie; klucz bez pola na stronie — bez warunku)
// wybór z tabeli: napis będący własnym kluczem (nie „__proto__” ani „constructor” z prototypu)
//   ownKey(TABELA) → (v) => bool
export const ownKey = (map) => (v) => typeof v === 'string' && Object.hasOwn(map, v);
export function valid(d, v, c) {
  let ok = typeof d === 'number' ? typeof v === 'number' && Number.isFinite(v) : typeof d === typeof v && v !== null && Array.isArray(d) === Array.isArray(v);   // a list stays a list, an object an object
  if (ok && c) ok = typeof c === 'function' ? c(v) : c.includes(v);
  return ok;
}
export function pick(S, defaults, o, choices = {}) {
  const bad = [];
  if (o && typeof o === 'object') for (const k of Object.keys(o)) {
    if (!Object.hasOwn(defaults, k)) { bad.push(k); continue; }   // własny klucz (nie „constructor” z prototypu)
    if (valid(defaults[k], o[k], choices[k])) S[k] = o[k]; else bad.push(k);
  }
  return bad;
}
// zapis zagnieżdżony (np. ustawienia cieczy i gazu): kształt i typy z wartości domyślnych, rekurencyjnie; liczby
// skończone, a gdy podano lim(klucz, v) → false — wartość domyślna
//   mergeKnown(DEFAULTS, zapis, lim?) → nowy obiekt
export function mergeKnown(def, v, lim = null, path = '') {
  if (def && typeof def === 'object' && !Array.isArray(def)) {
    const out = {}, src = v && typeof v === 'object' && !Array.isArray(v) ? v : {};
    for (const k of Object.keys(def)) out[k] = mergeKnown(def[k], src[k], lim, path ? path + '.' + k : k);
    return out;
  }
  if (!valid(def, v)) return Array.isArray(def) ? def.slice() : def;
  if (lim && !lim(path, v)) return def;
  return Array.isArray(v) ? v.slice() : v;
}
// granice z kontrolek strony dla mergeKnown: pole o id równym ostatniemu kluczowi ścieżki — suwak / liczba: min–max,
// lista: jedna z opcji; bez pola na stronie — bez warunku (sam typ)
//   domLimit(ścieżka, v) → bool
export function domLimit(path, v) {
  const e = typeof document !== 'undefined' && document.getElementById(String(path).split('.').pop());
  if (!e) return true;
  if ((e.type === 'range' || e.type === 'number') && e.min !== '' && e.max !== '') return typeof v === 'number' && v >= +e.min && v <= +e.max;
  if (e.tagName === 'SELECT' && e.options.length) return [...e.options].some((o) => o.value === String(v));
  return true;
}
// liczba całkowita z pola strony w jego granicach (min, max); pole pokazuje potem przyjętą wartość — nie wpisaną poza zakresem
//   wholeOf(pole, dotychczasowa) → liczba
export function wholeOf(e, was) {
  const x = e.value.trim() === '' ? NaN : Math.round(+e.value), lo = e.min === '' ? -Number.MAX_SAFE_INTEGER : +e.min, hi = e.max === '' ? 2147483647 : +e.max;
  const v = Number.isFinite(x) ? Math.max(lo, Math.min(hi, x)) : was; e.value = v; return v;
}
export function rangeChoices(keys, id = (k) => k) {
  const out = {};
  for (const k of keys) {
    const e = typeof document !== 'undefined' && document.getElementById(id(k));
    if (!e || (e.type !== 'range' && e.type !== 'number') || e.min === '' || e.max === '') continue;
    const lo = +e.min, hi = +e.max; out[k] = (v) => v >= lo && v <= hi;
  }
  return out;
}
export function loadState(key, defaults, choices = {}) {
  let saved = null; try { saved = JSON.parse(localStorage.getItem(key) || 'null'); } catch { saved = null; }
  const S = { ...defaults };
  pick(S, defaults, saved, choices);
  return S;
}
