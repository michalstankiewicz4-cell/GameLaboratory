// ForgeKit — kęs: ciepło i przemiany stali w kolumnach (billet.step)

import { cpSteel, kSteel, EMISSIVITY, SIGMA, RHO, austeniteEq, martensiteShare, kmFraction, hjParam, hjHours, kpScale, steelLoss, filmGrowth } from '../steel.js';

export function billetHeat({ NC, NX, NY, col, B, geo, comp, cr }) {
  /* ---------------- ciepło i struktura ---------------- */
  const Tn = new Float64Array(NC);
  B.step = function (dt, env) {
    if (!(dt > 0)) return;
    const T = col.T;
    // współczynniki: pojemność, wymiana z otoczeniem (promieniowanie zlinearyzowane wokół bieżącej temperatury)
    const Cc = new Float64Array(NC), Ah = new Float64Array(NC), AhT = new Float64Array(NC);
    for (let c = 0; c < NC; c++) {
      const e = env(c, geo), i = c % NX, j = (c / NX) | 0, Tk = T[c] + 273.15, Tr = e.Trad + 273.15;
      Cc[c] = RHO * geo.V[c] * cpSteel(T[c]);
      let side = 0; if (j === 0 || j === NY - 1) side += geo.dx[c] * geo.H[c]; if (i === 0 || i === NX - 1) side += geo.dy[c] * geo.H[c];
      const Aout = geo.A[c] * 2 + side, hr = EMISSIVITY * SIGMA * (Tr * Tr + Tk * Tk) * (Tr + Tk);
      Ah[c] = Aout * (hr + e.h); AhT[c] = Aout * (hr * e.Trad + e.h * e.Tg);
      if (e.contact) { Ah[c] += geo.A[c] * e.contact; AhT[c] += geo.A[c] * e.contact * (e.Tc ?? 20); }
    }
    // przewodzenie między sąsiednimi kolumnami: G = k·(H·krawędź)/odległość. Schemat niejawny (Euler wstecz) — układ
    // symetryczny dodatnio określony, rozwiązywany gradientami sprzężonymi z warunkiem wstępnym Jacobiego (przewodzenie
    // jest „sztywne”: stała czasowa między kolumnami ~0,1 s, a krok bywa sekundami)
    const Gx = new Float64Array(NC), Gy = new Float64Array(NC), Dg = new Float64Array(NC), rhs = new Float64Array(NC);
    const gg = (c, q, edge) => { const dd = Math.hypot(geo.cx[c] - geo.cx[q], geo.cy[c] - geo.cy[q], geo.cz[c] - geo.cz[q]) || 1e-4; return kSteel((T[c] + T[q]) / 2) * (geo.H[c] + geo.H[q]) / 2 * edge / dd; };
    for (let c = 0; c < NC; c++) { const i = c % NX, j = (c / NX) | 0; if (i < NX - 1) Gx[c] = gg(c, c + 1, (geo.dy[c] + geo.dy[c + 1]) / 2); if (j < NY - 1) Gy[c] = gg(c, c + NX, (geo.dx[c] + geo.dx[c + NX]) / 2); }
    for (let c = 0; c < NC; c++) { const i = c % NX, j = (c / NX) | 0; Dg[c] = Cc[c] / dt + Ah[c] + Gx[c] + Gy[c] + (i > 0 ? Gx[c - 1] : 0) + (j > 0 ? Gy[c - NX] : 0); rhs[c] = Cc[c] / dt * T[c] + AhT[c]; }
    const mulA = (x, out) => { for (let c = 0; c < NC; c++) { const i = c % NX, j = (c / NX) | 0; let v = Dg[c] * x[c]; if (i < NX - 1) v -= Gx[c] * x[c + 1]; if (i > 0) v -= Gx[c - 1] * x[c - 1]; if (j < NY - 1) v -= Gy[c] * x[c + NX]; if (j > 0) v -= Gy[c - NX] * x[c - NX]; out[c] = v; } };
    Tn.set(T);
    const r = new Float64Array(NC), z = new Float64Array(NC), pp = new Float64Array(NC), Ap = new Float64Array(NC);
    mulA(Tn, Ap); let rz = 0, r0 = 0;
    for (let c = 0; c < NC; c++) { r[c] = rhs[c] - Ap[c]; z[c] = r[c] / Dg[c]; pp[c] = z[c]; rz += r[c] * z[c]; r0 += rhs[c] * rhs[c] / (Dg[c] * Dg[c]); }
    for (let it = 0; it < 300 && rz > 1e-16 * r0; it++) {
      mulA(pp, Ap); let pAp = 0; for (let c = 0; c < NC; c++) pAp += pp[c] * Ap[c];
      const al = rz / pAp; let rz2 = 0;
      for (let c = 0; c < NC; c++) { Tn[c] += al * pp[c]; r[c] -= al * Ap[c]; z[c] = r[c] / Dg[c]; rz2 += r[c] * z[c]; }
      const be = rz2 / rz; rz = rz2; for (let c = 0; c < NC; c++) pp[c] = z[c] + be * pp[c];
    }
    const t0 = B.time; B.time += dt;
    for (let c = 0; c < NC; c++) structure(c, T[c], Tn[c], t0, dt);
    T.set(Tn);
  };

  // przemiany w kolumnie przy zmianie temperatury Ta → Tb w czasie dt
  function structure(c, Ta, Tb, t0, dt) {
    const Tm = (Ta + Tb) / 2;
    // austenityzacja: osnowa przechodzi w austenit powyżej Ac1 (τ = 3 s — założenie: drobny perlit rozpuszcza się szybko)
    if (Tb > cr.Ac1) {
      const eq = austeniteEq(cr, Tb), a = col.a[c];
      if (eq > a) { const da = (eq - a) * (1 - Math.exp(-dt / 3)), from = col.p[c] + col.m[c]; if (from > 0) { const f = da / from; col.p[c] -= col.p[c] * Math.min(1, f); col.m[c] -= col.m[c] * Math.min(1, f); } col.a[c] += da; }
      if (col.a[c] > 0.98) { col.P[c] = 0; col.aM[c] = 0; col.Tmin[c] = 1e9; col.rateQ[c] = 0; col.eps[c] *= Math.exp(-dt / 5); }   // rekrystalizacja: umocnienie znika
    }
    const free = col.a[c] - col.aM[c];   // austenit, który jeszcze może przejść w perlit
    // chłodzenie przez 700 → 500 °C: szybkość decyduje, ile austenitu przejdzie w perlit, a ile zostanie do Ms (Ueno–Itoh)
    if (free > 1e-4) {
      if (Ta >= 700 && Tb < 700) col.t700[c] = t0 + dt * (Ta - 700) / Math.max(1e-6, Ta - Tb);
      if (Tb > 700) col.t700[c] = -1;
      if (Ta >= 500 && Tb < 500) {
        const tc = t0 + dt * (Ta - 500) / Math.max(1e-6, Ta - Tb), t7 = col.t700[c] >= 0 ? col.t700[c] : tc - 1e-3;
        const rate = 200 / Math.max(1e-3, tc - t7), fm = martensiteShare(rate, cr);
        col.p[c] += free * (1 - fm); col.aM[c] += free * fm; col.a[c] -= free * (1 - fm);
        col.rateP[c] = rate; col.rateQ[c] = rate; col.t700[c] = -1;
      } else if (Tb < 500 && col.t700[c] < 0 && Ta < 500) {
        // austenit poniżej 500 °C bez zapisu przejścia (np. stan początkowy) — traktowany jak bardzo szybkie chłodzenie
        col.aM[c] += free;
      }
    }
    // poniżej Ms: martenzyt z austenitu „za szybkiego” (Koistinen–Marburger od najniższej osiągniętej temperatury)
    if (col.aM[c] > 1e-4 && Tb < cr.Ms) {
      const Tmin = Math.min(col.Tmin[c], Tb); col.Tmin[c] = Tmin;
      // pula tego hartowania = już przemienione (mPool) + jeszcze czekające (aM); przemienia się jej część KM(Tmin)
      const formed = col.mPool[c], target = (formed + col.aM[c]) * kmFraction(cr.Ms, Tmin);
      if (target > formed) { const d = Math.min(col.aM[c], target - formed); col.aM[c] -= d; col.a[c] -= d; col.m[c] += d; col.mPool[c] = formed + d; }
    }
    if (Tb > cr.Ac1) col.mPool[c] = 0;
    // odpuszczanie martenzytu (Hollomon–Jaffe): tylko gdy temperatura daje parametr większy niż dotychczasowy
    if (col.m[c] > 1e-3 && Tm > 100 && Tm < cr.Ac1) {
      const C = comp.C, Pp = col.P[c], th = (Pp > 0 ? hjHours(C, Tm, Pp) : 0) + dt / 3600, Pn = hjParam(C, Tm, th);
      if (Pn > Pp) col.P[c] = Pn;
    }
    // zgorzelina (paraboliczna) i jej ubytek stali
    const kp = kpScale(Tm);
    if (kp > 0) { const m0 = col.mO[c], m1 = Math.sqrt(m0 * m0 + kp * dt); col.loss[c] += steelLoss(m1 - m0) * 2; col.mO[c] = m1; col.film[c] = 0; }
    // barwy nalotowe na szlifie (cienka warstwa, gdy zgorzeliny jeszcze nie ma)
    if (col.ground[c] && Tm > 150 && Tm < 570 && col.mO[c] < 2e-5) col.film[c] = filmGrowth(col.film[c], Tm, dt);
    // przepalenie: powyżej temperatury przepalenia granice ziaren topią się i utleniają (iskry); nieodwracalne
    if (Tm > cr.burn) { col.burnt[c] = Math.min(1, col.burnt[c] + dt * (Tm - cr.burn) / 200); B.events.push({ type: 'spark', c }); }
  }
}
