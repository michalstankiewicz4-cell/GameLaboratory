// ForgeKit — kęs: skręcanie i składanie (billet.twist, billet.stackCut)

import { cpSteel } from '../steel.js';
import { clamp } from './math.js';

export function billetFold({ NX, NY, NZ, N, P, id, cid, col, B, geo, pt, measure, NC, Wm, regrid }) {
  /* ---------------- skręcanie ---------------- */
  // Odcinek od x0 do x1 skręcony o turns obrotów (kąt rośnie liniowo z x), dalej kęs obraca się w całości. Stal musi być
  // gorąca: poniżej 850 °C (założenie) stal wysokowęglowa pęka na krawędziach.
  // Odcinek musi mieć dodatnią długość (inaczej cały skręt szedłby skokowo między dwoma przekrojami). Skręt ponad granice
  // (niżej) jest zmniejszony do granicy (res.turns, res.limited).
  B.twist = function (x0, x1, turns) {
    const res = { cold: 0, turns, limited: false };
    if (!(x1 - x0 > 1e-3)) return { ...res, ok: false, why: 'short', turns: 0 };
    let dxs = Infinity, rmax = 0;
    for (let i = 1; i < NX; i++) dxs = Math.min(dxs, Math.abs(geo.sc[i * 3] - geo.sc[i * 3 - 3]) || dxs);
    for (let i = 0; i < NX; i++) { if (geo.sc[i * 3] < x0 || geo.sc[i * 3] > x1) continue; for (let j = 0; j < NY; j++) for (let k = 0; k < NZ; k++) { const n = id(i, j, k); rmax = Math.max(rmax, Math.hypot(pt(n, 1) - geo.sc[i * 3 + 1], pt(n, 2) - geo.sc[i * 3 + 2])); } }
    // granice: ≤ 30° między sąsiednimi przekrojami (siatka) i ścinanie na powierzchni γ = r·dθ/dx ≤ 10 (założenie: rząd
    // odkształceń do zerwania przy skręcaniu na gorąco; ciaśniej skręcony krótki, wysoki blok — po złożeniu bez
    // wyciągania — w rzeczywistości się rwie, a siatka wywija się do środka)
    const tmax = Math.min((x1 - x0) / Math.max(1e-6, dxs) * (30 / 360), 10 * (x1 - x0) / (2 * Math.PI * Math.max(1e-4, rmax)));
    if (Math.abs(turns) > tmax) { turns = Math.sign(turns) * Math.floor(tmax * 2) / 2; res.turns = turns; res.limited = true; }
    if (!turns) return { ...res, ok: false, why: 'tight' };
    for (let i = 0; i < NX; i++) {
      // oś obrotu przekroju: środek ciężkości jego pola (measure) — nie średnia węzłów, zależna od rozkładu węzłów
      const x = geo.sc[i * 3], cy = geo.sc[i * 3 + 1], cz = geo.sc[i * 3 + 2];
      const th = 2 * Math.PI * turns * clamp((x - x0) / Math.max(1e-6, x1 - x0), 0, 1); if (!th) continue;
      const cs = Math.cos(th), sn = Math.sin(th);
      for (let j = 0; j < NY; j++) for (let k = 0; k < NZ; k++) { const n = id(i, j, k), y = pt(n, 1) - cy, z = pt(n, 2) - cz; P[n * 3 + 1] = cy + y * cs - z * sn; P[n * 3 + 2] = cz + y * sn + z * cs; }
      if (x > x0 && x < x1) for (let j = 0; j < NY; j++) { const c = cid(i, j); if (col.T[c] < 850) { col.crack[c] = Math.min(1, col.crack[c] + Math.abs(turns) * 0.5); res.cold++; } }
    }
    // siatka zostaje skręcona razem z materiałem (opis Lagrange'a: dokładnie); spód kęsa na z = 0
    let zmin = Infinity; for (let n = 0; n < N; n++) zmin = Math.min(zmin, pt(n, 2)); for (let n = 0; n < N; n++) P[n * 3 + 2] -= zmin;
    B.twisted = true; measure(); B.rev++;
    return { ...res, ok: true };
  };

  /* ---------------- przetnij i złóż ---------------- */
  // k części równej długości, każda przeskalowana na siatkę NX, ułożone jedna na drugiej (dół następnej na górze
  // poprzedniej w każdej kolumnie), kolumna k·NZ węzłów przepróbkowana do NZ. w_new = (część + w)/k. Nowe styki
  // niezgrzane; stan kolumn — średnia z części (temperatura ważona pojemnością).
  B.stackCut = function (kk) {
    kk = clamp(kk | 0, 2, NZ - 1);   // każda część musi mieć w kolumnie co najmniej jeden przedział wierszy
    // części dłuższe niż połowa wysokości stosu (założenie: krótszych nie da się równo ułożyć i zgrzać — kęs najpierw się
    // wyciąga; bez tej granicy złożony wielokrotnie kęs był blokiem kilka razy wyższym niż długim i siatka się wywijała)
    { let L = 0, zmin = Infinity, zmax = -Infinity; for (let i = 1; i < NX; i++) L += Math.abs(geo.sc[i * 3] - geo.sc[i * 3 - 3]); for (let n = 0; n < N; n++) { zmin = Math.min(zmin, pt(n, 2)); zmax = Math.max(zmax, pt(n, 2)); }
      if (L / kk < 0.5 * kk * (zmax - zmin)) return { ok: false, why: 'short', layers: B.layers }; }
    // części układa się kolumnami w z — skręconą siatkę najpierw przebudować w pionowe kolumny (w wierszach kolumny szły
    // skosem po obrysie przekroju i po nałożeniu części krzyżowały się — ściany wywijały się do środka)
    if (B.twisted) { regrid(null, { cols: true }); B.twisted = false; }
    const xs = new Float64Array(NX); for (let i = 0; i < NX; i++) xs[i] = P[id(i, 0, 0) * 3];
    const x0 = xs[0], Lx = xs[NX - 1] - x0;
    // indeks ułamkowy dla zadanego x
    const fi = (x) => { let i = 0; while (i < NX - 2 && xs[i + 1] < x) i++; return i + clamp((x - xs[i]) / Math.max(1e-9, xs[i + 1] - xs[i]), 0, 1); };
    const at = (f, j, k, a) => { const i0 = Math.min(NX - 2, Math.floor(f)), t = f - i0; return pt(id(i0, j, k), a) * (1 - t) + pt(id(i0 + 1, j, k), a) * t; };
    const wAt = (f, j, k) => { const i0 = Math.min(NX - 2, Math.floor(f)), t = f - i0; return Wm[id(i0, j, k)] * (1 - t) + Wm[id(i0 + 1, j, k)] * t; };
    const P2 = new Float64Array(N * 3), W2 = new Float32Array(N), cols2 = {}; for (const key of Object.keys(col)) cols2[key] = new Float64Array(NC);
    const Lp = Lx / kk;
    // kowal układa części równo: środek szerokości każdej części (w miejscu f) na środku części najniższej — części ze
    // skręconego kęsa (obrócone przekroje) inaczej leżałyby przesunięte w bok
    const ymidAt = (f) => { let a = Infinity, b = -Infinity; for (let j = 0; j < NY; j++) for (let k = 0; k < NZ; k++) { const y = at(f, j, k, 1); a = Math.min(a, y); b = Math.max(b, y); } return (a + b) / 2; };
    const ymid = new Float64Array(NX); for (let i = 0; i < NX; i++) ymid[i] = ymidAt(fi(x0 + Lp * i / (NX - 1)));
    for (let i = 0; i < NX; i++) for (let j = 0; j < NY; j++) {
      // kolumna złożona z kk części; każda część ma w kolumnie ten sam przedział wierszy k (granice K_p równo), więc
      // wiersz k leży w tej samej części we wszystkich kolumnach — kolumny nie krzyżują się na stykach części
      const parts = [], caps = [];
      let ztop = null;
      for (let p = 0; p < kk; p++) {
        const f = fi(x0 + Lp * p + Lp * i / (NX - 1));
        const zoff = ztop === null ? 0 : ztop - at(f, j, 0, 2), yoff = ymid[i] - ymidAt(f), pl = [], wl = [];
        for (let k = 0; k < NZ; k++) { pl.push([x0 + Lp * i / (NX - 1), at(f, j, k, 1) + yoff, at(f, j, k, 2) + zoff]); wl.push((p + clamp(wAt(f, j, k), 0, 0.999999)) / kk); }
        if (ztop !== null) pl[0] = parts[p - 1].pl[NZ - 1].slice();   // dół części na górze poprzedniej — wspólny punkt
        ztop = pl[NZ - 1][2]; parts.push({ pl, wl });
        const cc = cid(Math.min(NX - 1, Math.round(f)), j);
        caps.push({ c: cc, C: geo.V[cc] * cpSteel(col.T[cc]) });
      }
      const K = (p) => Math.round(p * (NZ - 1) / kk);
      for (let p = 0; p < kk; p++) {
        // węzły części równo po wysokości (z) — boczny przeskok na styku części (inna szerokość przekroju części) nie
        // dostaje węzłów; kolumna bez wysokości (wierzchołek przekroju) — wszystkie węzły w punkcie styku
        const { pl, wl } = parts[p], ka = K(p), kb = K(p + 1), za = pl[0][2], zb = pl[pl.length - 1][2], flat = zb - za < 2e-4;
        const len = [0]; for (let q = 1; q < pl.length; q++) len.push(len[q - 1] + Math.max(0, pl[q][2] - pl[q - 1][2]));
        const Lc = len[len.length - 1];
        for (let k = ka; k <= kb; k++) {
          if (k === ka && p > 0) continue;   // wspólny węzeł już ustawiony przez część niżej
          const sl = kb > ka ? Lc * (k - ka) / (kb - ka) : 0; let q = 1; while (q < pl.length - 1 && len[q] < sl) q++;
          const t = clamp((sl - len[q - 1]) / Math.max(1e-12, len[q] - len[q - 1]), 0, 1), n = id(i, j, k);
          if (flat) { for (let a = 0; a < 3; a++) P2[n * 3 + a] = pl[0][a]; W2[n] = wl[0]; continue; }   // kolumna bez wysokości — w jednym punkcie (styku)
          for (let a = 0; a < 3; a++) P2[n * 3 + a] = pl[q - 1][a] + (pl[q][a] - pl[q - 1][a]) * t;
          W2[n] = wl[q - 1] + (wl[q] - wl[q - 1]) * t;
        }
      }
      // stan kolumny: średnia z części
      const c = cid(i, j), Csum = caps.reduce((s, q) => s + q.C, 0) || 1;
      for (const key of Object.keys(col)) {
        if (key === 'T') cols2.T[c] = caps.reduce((s, q) => s + q.C * col.T[q.c], 0) / Csum;
        else cols2[key][c] = caps.reduce((s, q) => s + col[key][q.c], 0) / caps.length;
      }
      cols2.weld[c] = 0; cols2.ground[c] = 0; cols2.film[c] = 0;
    }
    let Vbefore = 0; for (let c = 0; c < NC; c++) Vbefore += geo.V[c];
    // zgrzanie poprzednich styków zamrożone jako średnia
    const last = B.ops[B.ops.length - 1]; last.weld = col.weld.reduce((s, v) => s + v, 0) / NC;
    B.ops.push({ k: kk, weld: 0 });
    P.set(P2); Wm.set(W2); for (const key of Object.keys(col)) col[key].set(cols2[key]);
    // kęs od x = −L/2 do L/2 i spód na z = 0
    let xmin = Infinity, xmax = -Infinity, zmin = Infinity; for (let n = 0; n < N; n++) { xmin = Math.min(xmin, pt(n, 0)); xmax = Math.max(xmax, pt(n, 0)); zmin = Math.min(zmin, pt(n, 2)); }
    for (let n = 0; n < N; n++) { P[n * 3] -= (xmin + xmax) / 2; P[n * 3 + 2] -= zmin; }
    B.fluxOn = false; B.layers *= kk; measure();
    // objętość zostaje: na styku części kolumny o różnym rozstawie (części skręcone) dzielą węzeł, więc siatka zmienia
    // objętość przejścia — wysokości skalowane względem spodu (całość, jednym czynnikiem)
    let Vafter = 0; for (let c = 0; c < NC; c++) Vafter += geo.V[c];
    if (Vafter > 0 && Math.abs(Vbefore / Vafter - 1) > 1e-6) { const f = Vbefore / Vafter; for (let n = 0; n < N; n++) P[n * 3 + 2] *= f; measure(); }
    B.rev++;
    return { ok: true, layers: B.layers };
  };
}
