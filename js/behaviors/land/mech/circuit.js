// Obwód elektryczny (środowisko ląd — tryb „Fizyka” laboratorium mechaniki). Lista połączeń jak na schemacie:
// zaciski urządzeń („Q1:2”, „K1:A1”), żyły przewodów (zawsze zamknięte, rezystancja z długości i przekroju), styki
// (zamknięte / otwarte — stan z modelu: przycisk, grzybek, wyłącznik, stycznik), źródła (fazory napięć zacisków)
// i odbiorniki (cewka, lampka, falownik — napięcie znamionowe, moc).
//
// Rozwiązanie co klatkę (analiza węzłowa na fazorach):
//   1. węzły — zaciski połączone zamkniętymi połączeniami bez rezystancji (styki, mostki: union-find);
//   2. napięcie węzła ze źródłem — jego fazor; dwa różne fazory połączone samymi przewodami i stykami (także żyłami
//      z rezystancją) = zwarcie (wynik `shorts`; ta sieć bez napięcia — zabezpieczenie wyłącza);
//   3. żyły z rezystancją R > 0 i odbiorniki z mocą to admitancje między węzłami; napięcia pozostałych węzłów —
//      z układu równań Y·V = I (eliminacja Gaussa na liczbach zespolonych). Węzeł bez drogi do źródła — brak napięcia.
//      Odbiornik bez mocy (P) nie pobiera prądu (woltomierz, jak wejście cyfrowe);
//   4. odbiornik z mocą P (W, liczba albo funkcja) i cos φ (pf, indukcyjny): odbiór stałej mocy — admitancja
//      P / U² z napięcia poprzedniego rozwiązania (pierwsze — Un), trójfazowy: trójkąt trzech admitancji P / (3·U²);
//   5. odbiornik dwuzaciskowy: U = |V_a − V_b|; trójfazowy: najmniejsze z napięć międzyprzewodowych; I — prąd
//      (trójfazowy: największy prąd przewodu), Pw — moc czynna pobrana.
// Spadek napięcia na długiej albo cienkiej żyle wynika z rozwiązania (prąd odbiorników × R żył).
//
//   const c = createCircuit();
//   c.source('X0', { L1: [230, 0], L2: [230, -120], …, N: [0, 0] }, () => włączone)   // fazor [moduł V, kąt °]
//   c.wire('X0:L1', 'Q1:1', { R, name })        // żyła (R w Ω; 0 — połączenie idealne)
//   c.contact('Q1:1', 'Q1:2', () => zamknięty, 'Q1')
//   c.load('K1', ['K1:A1', 'K1:A2'], { Un: 230, P: 8 })   // P — W (albo () => W), pf — cos φ (domyślnie 1)
//   const r = c.solve() → { V(term) → [re, im] | null, U(odbiornik) → V, I(odbiornik) → A, Pw(odbiornik) → W,
//                           net(term), shorts, nets }

export function createCircuit() {
  const idx = new Map(), names = [];
  const T = (n) => { if (!idx.has(n)) { idx.set(n, names.length); names.push(n); } return idx.get(n); };
  const links = [], sources = [], loads = new Map();
  const ph = ([m, deg]) => [m * Math.cos(deg * Math.PI / 180), m * Math.sin(deg * Math.PI / 180)];
  const api = {
    source(name, terms, on = () => true) { sources.push({ name, on, terms: Object.entries(terms).map(([t, v]) => ({ t: T(`${name}:${t}`), v: ph(v) })) }); return api; },
    wire(a, b, { R = 0, name = '' } = {}) { links.push({ a: T(a), b: T(b), R, name, closed: null, kind: 'wire' }); return api; },
    contact(a, b, closed, name = '') { links.push({ a: T(a), b: T(b), R: 0, name, closed, kind: 'contact' }); return api; },
    load(name, terms, opts = {}) { loads.set(name, { name, t: terms.map(T), ...opts }); return api; },
    get terms() { return names.slice(); },
    solve,
  };
  const RMIN = 1e-9;   // poniżej — połączenie idealne (ten sam węzeł)
  const cmul = (a, b) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]];
  const csub = (a, b) => [a[0] - b[0], a[1] - b[1]];
  const cabs = (a) => Math.hypot(a[0], a[1]);
  // admitancja odbiornika [G, B] z mocy (stała moc: napięcie z poprzedniego rozwiązania) i cos φ
  function admittance(l) {
    const P = typeof l.P === 'function' ? l.P() : l.P;
    if (!(Number.isFinite(P) && P > 0) || !(l.Un > 0)) return null;
    const U = l.uLast > 0.5 * l.Un ? l.uLast : l.Un, pf = Number.isFinite(l.pf) && l.pf > 0 && l.pf <= 1 ? l.pf : 1;
    const G = (l.t.length === 3 ? P / 3 : P) / (U * U);
    return [G, -G * Math.tan(Math.acos(pf))];   // indukcyjny: część urojona ujemna
  }
  function solve() {
    const n = names.length, par = Int32Array.from({ length: n }, (_, i) => i);
    const find = (i) => { while (par[i] !== i) { par[i] = par[par[i]]; i = par[i]; } return i; };
    const closed = (l) => !l.closed || l.closed();
    for (const l of links) if (closed(l) && !(l.R > RMIN)) { const a = find(l.a), b = find(l.b); if (a !== b) par[a] = b; }
    // zwarcie: dwa różne fazory połączone samymi przewodami i stykami (rezystancja żył nie jest odbiornikiem) —
    // cała ta sieć przewodów bez napięcia (zabezpieczenie wyłącza), jak przy połączeniu idealnym
    const wpar = Int32Array.from({ length: n }, (_, i) => i);
    const wfind = (i) => { while (wpar[i] !== i) { wpar[i] = wpar[wpar[i]]; i = wpar[i]; } return i; };
    for (const l of links) if (closed(l)) { const a = wfind(l.a), b = wfind(l.b); if (a !== b) wpar[a] = b; }
    const wv = new Map(), shorted = new Set(), shorts = [];
    for (const s of sources) {
      if (!s.on()) continue;
      for (const { t, v } of s.terms) {
        const w = wfind(t), cur = wv.get(w);
        if (cur === undefined) wv.set(w, v);
        else if (Math.hypot(cur[0] - v[0], cur[1] - v[1]) > 1e-6) { if (!shorted.has(w) || shorts.length < 20) shorts.push(`${names[t]} (${s.name})`); shorted.add(w); }
      }
    }
    const dead = (r) => shorted.has(wfind(r));
    // węzły ze źródłem (null — w zwartej sieci)
    const fixed = new Map();
    for (const s of sources) {
      if (!s.on()) continue;
      for (const { t, v } of s.terms) { const r = find(t); fixed.set(r, dead(r) ? null : v); }
    }
    // gałęzie: żyły z rezystancją, odbiorniki z mocą (trójfazowy — trójkąt)
    const edges = [];
    for (const l of links) if (closed(l) && l.R > RMIN) { const a = find(l.a), b = find(l.b); if (a !== b) edges.push({ a, b, y: [1 / l.R, 0] }); }
    const ly = new Map();
    for (const l of loads.values()) {
      const y = admittance(l); ly.set(l.name, y); if (!y) continue;
      const pairs = l.t.length === 2 ? [[0, 1]] : [[0, 1], [1, 2], [2, 0]];
      for (const [i, k] of pairs) { const a = find(l.t[i]), b = find(l.t[k]); if (a !== b) edges.push({ a, b, y }); }
    }
    // węzły do policzenia: osiągalne ze źródła po gałęziach (zwarty węzeł nie przewodzi — zabezpieczenie)
    const adj = new Map(); const nb = (x) => { let a = adj.get(x); if (!a) adj.set(x, (a = [])); return a; };
    for (const e of edges) { nb(e.a).push(e.b); nb(e.b).push(e.a); }
    const live = new Set(), stack = [];
    for (const [r, v] of fixed) if (v) stack.push(r);
    while (stack.length) { const x = stack.pop(); for (const y of adj.get(x) || []) if (!fixed.has(y) && !live.has(y) && !dead(y)) { live.add(y); stack.push(y); } }
    const unk = [...live], col = new Map(unk.map((r, i) => [r, i])), m = unk.length;
    const netV = new Map(); for (const [r, v] of fixed) netV.set(r, v);
    if (m) {
      // Y·V = I: macierz zespolona m × m (re, im osobno), prawa strona z węzłów ze źródłem
      const Ar = new Float64Array(m * m), Ai = new Float64Array(m * m), br = new Float64Array(m), bi = new Float64Array(m);
      const addA = (i, k, y, sg) => { Ar[i * m + k] += sg * y[0]; Ai[i * m + k] += sg * y[1]; };
      for (const e of edges) {
        const ia = col.get(e.a), ib = col.get(e.b), va = fixed.get(e.a), vb = fixed.get(e.b);
        if ((ia === undefined && !va) || (ib === undefined && !vb)) continue;   // koniec w zwartym albo martwym węźle
        if (ia !== undefined) { addA(ia, ia, e.y, 1); if (ib !== undefined) addA(ia, ib, e.y, -1); else { const c = cmul(e.y, vb); br[ia] += c[0]; bi[ia] += c[1]; } }
        if (ib !== undefined) { addA(ib, ib, e.y, 1); if (ia !== undefined) addA(ib, ia, e.y, -1); else { const c = cmul(e.y, va); br[ib] += c[0]; bi[ib] += c[1]; } }
      }
      // eliminacja Gaussa z wyborem elementu głównego (moduł)
      for (let c = 0; c < m; c++) {
        let p = c, best = 0;
        for (let r = c; r < m; r++) { const a = Math.hypot(Ar[r * m + c], Ai[r * m + c]); if (a > best) { best = a; p = r; } }
        if (best < 1e-15) continue;   // węzeł bez przewodzenia (nie powinno się zdarzyć dla osiągalnych)
        if (p !== c) {
          for (let k = 0; k < m; k++) { let t = Ar[c * m + k]; Ar[c * m + k] = Ar[p * m + k]; Ar[p * m + k] = t; t = Ai[c * m + k]; Ai[c * m + k] = Ai[p * m + k]; Ai[p * m + k] = t; }
          let t = br[c]; br[c] = br[p]; br[p] = t; t = bi[c]; bi[c] = bi[p]; bi[p] = t;
        }
        const pr = Ar[c * m + c], pi = Ai[c * m + c], d = pr * pr + pi * pi;
        for (let r = c + 1; r < m; r++) {
          const xr = Ar[r * m + c], xi = Ai[r * m + c]; if (!xr && !xi) continue;
          const fr = (xr * pr + xi * pi) / d, fi = (xi * pr - xr * pi) / d;   // f = x / pivot
          for (let k = c; k < m; k++) { const ar = Ar[c * m + k], ai = Ai[c * m + k]; Ar[r * m + k] -= fr * ar - fi * ai; Ai[r * m + k] -= fr * ai + fi * ar; }
          br[r] -= fr * br[c] - fi * bi[c]; bi[r] -= fr * bi[c] + fi * br[c];
        }
      }
      const xr = new Float64Array(m), xi = new Float64Array(m);
      for (let r = m - 1; r >= 0; r--) {
        let sr = br[r], si = bi[r];
        for (let k = r + 1; k < m; k++) { const ar = Ar[r * m + k], ai = Ai[r * m + k]; sr -= ar * xr[k] - ai * xi[k]; si -= ar * xi[k] + ai * xr[k]; }
        const pr = Ar[r * m + r], pi = Ai[r * m + r], d = pr * pr + pi * pi;
        if (d < 1e-30) { xr[r] = NaN; xi[r] = NaN; continue; }
        xr[r] = (sr * pr + si * pi) / d; xi[r] = (si * pr - sr * pi) / d;
      }
      for (let i = 0; i < m; i++) if (Number.isFinite(xr[i]) && Number.isFinite(xi[i])) netV.set(unk[i], [xr[i], xi[i]]);
    }
    const nodeV = (i) => netV.get(find(i)) || null;
    const V = (term) => { const i = idx.get(term); return i === undefined ? null : nodeV(i); };
    const dV = (a, b) => { const va = nodeV(a), vb = nodeV(b); return va && vb ? csub(va, vb) : null; };
    const dU = (a, b) => { const d = dV(a, b); return d ? cabs(d) : 0; };
    const U = (name) => {
      const l = loads.get(name); if (!l) return 0;
      if (l.t.length === 2) return dU(l.t[0], l.t[1]);
      return Math.min(dU(l.t[0], l.t[1]), dU(l.t[1], l.t[2]), dU(l.t[2], l.t[0]));   // trójfazowy: najsłabsze napięcie międzyprzewodowe
    };
    // prądy i moc odbiornika z admitancji tego rozwiązania
    const flows = (name) => {
      const l = loads.get(name), y = l && ly.get(name); if (!y) return null;
      if (l.t.length === 2) { const d = dV(l.t[0], l.t[1]); if (!d) return null; const i = cmul(y, d); return { I: cabs(i), P: d[0] * i[0] + d[1] * i[1] }; }
      const d = [dV(l.t[0], l.t[1]), dV(l.t[1], l.t[2]), dV(l.t[2], l.t[0])]; if (d.some((x) => !x)) return null;
      const ib = d.map((x) => cmul(y, x));                                         // prądy gałęzi trójkąta
      const line = [csub(ib[0], ib[2]), csub(ib[1], ib[0]), csub(ib[2], ib[1])];   // prądy przewodów
      return { I: Math.max(...line.map(cabs)), P: d.reduce((s, x, k) => s + x[0] * ib[k][0] + x[1] * ib[k][1], 0) };
    };
    for (const l of loads.values()) l.uLast = U(l.name);   // następne rozwiązanie: admitancja stałej mocy z tego napięcia
    return {
      V, U, shorts, links, nets: new Set(Array.from({ length: n }, (_, i) => find(i))).size,
      I: (name) => { const f = flows(name); return f ? f.I : 0; },
      Pw: (name) => { const f = flows(name); return f ? f.P : 0; },
      net: (term) => (idx.has(term) ? find(idx.get(term)) : -1),
    };
  }
  return api;
}
