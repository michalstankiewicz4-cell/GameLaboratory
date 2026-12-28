// AnimKit — klatki kluczowe: ścieżka wartości liczbowej w czasie { keys: [{ t, v }], ease }. Między kluczami:
// linear — prosto, smooth — łagodny start i koniec (każdy klucz to przystanek), spline — krzywa przez klucze
// (Catmulla–Roma: ruch płynny przez klucze bez zatrzymań), step — skok w kluczu. Przed pierwszym i po ostatnim
// kluczu — ich wartość. Całka (np. droga z prędkości) liczona tablicą (Simpson co 1/120 s; skokowa — dokładnie, prostokątami
// między kluczami), z czasu — bez pamięci między klatkami, więc każda podklatka ma dokładną wartość.
// Czas klucza to pełne milisekundy: dwa klucze są w tej samej chwili tylko wtedy, gdy mają tę samą milisekundę.
// normalizeTrack(tr, lo, hi) → ścieżka z poprawnymi kluczami albo null; sample(tr, t, lo, hi) — krzywa przez klucze potrafi je
// przestrzelić, więc parametr z zakresem podaje go tutaj; setKey(tr, t, v); integral(tr, scale, lo, hi); travel(…) — droga z końcami
export const EASES = { smooth: 'Łagodnie (przystanki)', spline: 'Płynnie przez klucze', linear: 'Liniowo', step: 'Skokowo' };

const ms = (t) => Math.round(t * 1000);
export function normalizeTrack(tr, lo = -Infinity, hi = Infinity) {
  if (!tr || typeof tr !== 'object' || !Array.isArray(tr.keys)) return null;
  const keys = tr.keys.filter((k) => k && Number.isFinite(k.t) && k.t >= 0 && k.t <= 36000 && Number.isFinite(k.v))
    .map((k) => ({ t: ms(k.t) / 1000, v: Math.max(lo, Math.min(hi, k.v)) })).sort((a, b) => a.t - b.t).slice(0, 500);
  // dwa klucze w tej samej chwili — zostaje późniejszy
  const out = []; for (const k of keys) { if (out.length && ms(out[out.length - 1].t) === ms(k.t)) out[out.length - 1] = k; else out.push(k); }
  if (!out.length) return null;
  return { keys: out, ease: typeof tr.ease === 'string' && Object.hasOwn(EASES, tr.ease) ? tr.ease : 'smooth' };
}
export const sample = (tr, t, lo = -Infinity, hi = Infinity) => Math.max(lo, Math.min(hi, curve(tr, t)));
function curve(tr, t) {
  const K = tr.keys, n = K.length;
  if (t <= K[0].t || n === 1) return K[0].v;
  if (t >= K[n - 1].t) return K[n - 1].v;
  let i = 0; while (i < n - 2 && t >= K[i + 1].t) i++;
  const a = K[i], b = K[i + 1], u = (t - a.t) / (b.t - a.t);
  switch (tr.ease) {
    case 'step': return a.v;
    case 'linear': return a.v + (b.v - a.v) * u;
    case 'spline': {   // Hermite z nachyleniami Catmulla–Roma (na końcach — nachylenie odcinka)
      const p = K[i - 1] || a, q = K[i + 2] || b, h = b.t - a.t;
      const m0 = p === a ? (b.v - a.v) : (b.v - p.v) / (b.t - p.t) * h, m1 = q === b ? (b.v - a.v) : (q.v - a.v) / (q.t - a.t) * h;
      const u2 = u * u, u3 = u2 * u;
      return (2 * u3 - 3 * u2 + 1) * a.v + (u3 - 2 * u2 + u) * m0 + (-2 * u3 + 3 * u2) * b.v + (u3 - u2) * m1;
    }
    default: { const s = u * u * (3 - 2 * u); return a.v + (b.v - a.v) * s; }
  }
}
// klucz w chwili t (zastępuje klucz w tej samej chwili); zwraca nową ścieżkę
export function setKey(tr, t, v) {
  const keys = tr ? tr.keys.filter((k) => ms(k.t) !== ms(t)) : [];
  keys.push({ t: ms(t) / 1000, v }); keys.sort((a, b) => a.t - b.t);
  return { keys, ease: tr ? tr.ease : 'smooth' };
}
export const keyAt = (tr, t) => (tr ? tr.keys.findIndex((k) => ms(k.t) === ms(t)) : -1);
// całka wartości ścieżki (w zakresie lo…hi) od 0 do t, razy scale; tablica co h, dopisywana w miarę potrzeby
export function integral(tr, scale = 1, lo = -Infinity, hi = Infinity, h = 1 / 120) {
  const f = (t) => sample(tr, t, lo, hi) * scale;
  if (tr.ease === 'step') {   // wartość stała między kluczami: suma prostokątów, bez udziału wartości zza skoku
    const K = tr.keys;
    return (t) => {
      if (t <= 0) return t * f(0);
      let s = f(0) * Math.min(t, Math.max(0, K[0].t));
      K.forEach((k, i) => { const a = Math.max(0, k.t), b = Math.min(t, i + 1 < K.length ? K[i + 1].t : Infinity); if (b > a) s += f(k.t) * (b - a); });
      return s;
    };
  }
  const cum = [0];
  return (t) => {
    if (t <= 0) return t * f(0);
    const need = Math.ceil(t / h);
    for (let i = cum.length; i <= need && i < 36000 * 120; i++) { const a = (i - 1) * h; cum.push(cum[i - 1] + h / 6 * (f(a) + 4 * f(a + h / 2) + f(a + h))); }
    const i = Math.min(cum.length - 1, Math.floor(t / h)), a = i * h, d = t - a;
    return cum[i] + d / 6 * (f(a) + 4 * f(a + d / 2) + f(a + d));
  };
}
// miejsce na drodze o końcach 0 i length: start w from, dalej droga dist(t) (całka prędkości); na końcu drogi staje i nie zbiera
// nadmiaru — zmiana kierunku od razu rusza z miejsca. Tablica co h, z samego czasu (jak integral)
export function travel(dist, from, length, h = 1 / 120) {
  const clamp = (x) => Math.max(0, Math.min(length, x)), pos = [clamp(from)];
  return (t) => {
    if (t <= 0) return clamp(pos[0] + dist(t));
    const need = Math.floor(t / h);
    for (let i = pos.length; i <= need && i < 36000 * 120; i++) pos.push(clamp(pos[i - 1] + dist(i * h) - dist((i - 1) * h)));
    const i = Math.min(pos.length - 1, need); return clamp(pos[i] + dist(t) - dist(i * h));
  };
}
