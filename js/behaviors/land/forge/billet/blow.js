// ForgeKit — kęs: uderzenie młotem na kowadle i na rogu (billet.blow)

import { flowStress, cpSteel, RHO } from '../steel.js';
import { clamp, smooth } from './math.js';

export function billetBlow({ NX, NY, NZ, comp, cr, N, NC, P, id, col, B, geo, measure }) {
  /* ---------------- uderzenie młotem ---------------- */
  // hit: { x, l, up: 0…3 (obrót kęsa o 90° wokół osi x: 0 — +z do góry, 1 — +y, 2 — −z, 3 — −y), face: 'flat' | 'peen' | 'peenAlong',
  //        v [m/s], m [kg], R (promień obucha), anvilM [kg] }
  // Energia uderzenia ½mv² trafia w pracę odkształcenia: η = M/(m + M)·(1 − e²) (zderzenie z kowadłem o masie M;
  // współczynnik odbicia e = 0,3 dla gorącej stali — założenie). Praca w kolumnie pod obuchem: W = Q·σ̄·V·ln(H₀/H₁)
  // (Q = 1,15 — stan płaskiego odkształcenia), σ̄ ze Shidy dla temperatury kolumny i ε̇ ≈ v/(2H). Płaski obuch: kolumny
  // wyższe od położenia obucha zostają ściśnięte do niego, położenie obucha — takie, żeby suma prac = ηE (bisekcja).
  // Płynięcie na boki: objętość stała; materiał płynie bardziej w kierunku krótszego wymiaru styku (obuch płaski),
  // pod klinem (peen) — poprzecznie do klina (85 %, założenie).
  // Pole przemieszczeń liczone w przegródkach przestrzeni (x wzdłuż kęsa × l w poprzek), nie w kolumnach siatki: działa
  // tak samo dla kęsa prostego, obróconego na krawędź i skręconego (siatka materiału ma wtedy pochylone kolumny).
  // Przegródka: najwyższy i najniższy węzeł, temperatura i umocnienie kolumn, z których są węzły. Węzeł ściskany jest
  // do kowadła o ściśnięcie swojej przegródki; poszerzenie i wydłużenie — przemieszczenia narastające od miejsca
  // uderzenia (odwzorowanie monotoniczne — materiał się nie przenika).
  // Róg kowadła (hit.support = { h, x, R }): kęs leży w poprzek rogu; spód ściskany jest do walca rogu o promieniu R
  // (oś rogu poprzecznie do kęsa, szczyt w miejscu x na wysokości h w układzie uderzenia). Kolumna pod obuchem: wierzch
  // do obucha, spód — tam, gdzie jest róg (B' = max(róg, wierzch − wysokość)): gdzie róg jest pod spodem, kolumna jest
  // ściskana między obuchem a rogiem, gdzie róg opada — kolumna jest tylko dociskana w dół (owija się wokół rogu).
  // Styk wzdłuż kęsa jest krótki, więc materiał płynie głównie wzdłuż (ta sama reguła krótszego wymiaru styku).
  B.blow = function (hit) {
    const sup = hit.support && hit.support.R > 0 && Number.isFinite(hit.support.R) ? { ...hit.support } : null;
    const up = hit.up | 0, v = hit.v || 5, mh = hit.m || 1, R = hit.R || 0.019, M = hit.anvilM || 50;
    const eta = M / (M + mh) * (1 - 0.3 * 0.3), E = 0.5 * mh * v * v * eta;
    // osie: U — do góry (w układzie kęsa), Lt — druga oś pozioma (poprzeczna)
    const U = [[0, 0, 1], [0, 1, 0], [0, 0, -1], [0, -1, 0]][up], Lt = [[0, 1, 0], [0, 0, -1], [0, -1, 0], [0, 0, 1]][up];
    const hOf = (n) => P[n * 3] * U[0] + P[n * 3 + 1] * U[1] + P[n * 3 + 2] * U[2], lOf = (n) => P[n * 3] * Lt[0] + P[n * 3 + 1] * Lt[1] + P[n * 3 + 2] * Lt[2];
    const colOf = (n) => n % NC;   // id = (k·NY + j)·NX + i → kolumna cieplna (i, j)
    const reach = R + 0.03, x0 = hit.x - reach;
    // przegródki: rozstaw jak rozstaw węzłów (wzdłuż i w poprzek)
    let xmin = Infinity, xmax = -Infinity; for (let i = 0; i < NX; i++) { const x = P[id(i, 0, 0) * 3]; xmin = Math.min(xmin, x); xmax = Math.max(xmax, x); }
    const reg = []; let lmin = Infinity, lmax = -Infinity, anvil = Infinity;
    for (let n = 0; n < N; n++) { const x = P[n * 3]; if (Math.abs(x - hit.x) > reach) continue; reg.push(n); const l = lOf(n), h = hOf(n); lmin = Math.min(lmin, l); lmax = Math.max(lmax, l); anvil = Math.min(anvil, h); }
    if (!reg.length) return { ok: false, why: 'miss' };
    // szczyt rogu bez podanej wysokości: spód kęsa w miejscu styku (kęs leży na rogu)
    if (sup && !Number.isFinite(sup.h)) { let m = Infinity; for (const n of reg) if (Math.abs(P[n * 3] - sup.x) < 0.003) m = Math.min(m, hOf(n)); sup.h = Number.isFinite(m) ? m : anvil; }
    const xb = Math.max(5e-4, (xmax - xmin) / (NX - 1)), lb = Math.max(1e-3, (lmax - lmin) / ((up % 2 === 0 ? NY : NZ) - 1));
    const NXB = Math.ceil(2 * reach / xb) + 1, NLB = Math.max(1, Math.ceil((lmax - lmin) / lb) + 1), l0 = lmin - lb / 2;
    const NB = NXB * NLB, top = new Float64Array(NB).fill(-Infinity), bot = new Float64Array(NB).fill(Infinity), Ts = new Float64Array(NB), Es = new Float64Array(NB), cnt = new Int32Array(NB);
    const binOf = new Int32Array(reg.length);
    reg.forEach((n, q) => {
      const bx = clamp(Math.floor((P[n * 3] - x0) / xb), 0, NXB - 1), bl = clamp(Math.floor((lOf(n) - l0) / lb), 0, NLB - 1), b = bx * NLB + bl, h = hOf(n), c = colOf(n);
      binOf[q] = b; top[b] = Math.max(top[b], h); bot[b] = Math.min(bot[b], h); Ts[b] += col.T[c]; Es[b] += col.eps[c]; cnt[b]++;
    });
    let V0 = 0; for (let c = 0; c < NC; c++) V0 += geo.V[c];
    const C = comp.C, span = Math.min(hit.face === 'flat' ? 2 * R * 0.6 : 0.006, sup ? sup.R : 1);   // wymiar styku w kierunku płynięcia (obuch wypukły: część średnicy; na rogu nie więcej niż promień rogu — szacunek)
    const cand = [];
    for (let b = 0; b < NB; b++) {
      if (!cnt[b]) continue;
      const bx = (b / NLB) | 0, bl = b % NLB, xc = x0 + (bx + 0.5) * xb, lc = l0 + (bl + 0.5) * lb, dx = xc - hit.x, dl = lc - hit.l;
      let wt;
      if (hit.face === 'peen') wt = (1 - smooth(0.003, 0.0045, Math.abs(dx))) * (1 - smooth(0.025, 0.03, Math.abs(dl)));
      else if (hit.face === 'peenAlong') wt = (1 - smooth(0.025, 0.03, Math.abs(dx))) * (1 - smooth(0.003, 0.0045, Math.abs(dl)));
      else wt = 1 - smooth(R - 0.002, R + 0.001, Math.hypot(dx, dl));
      // obuch lekko wypukły (promień krzywizny ok. 12 cm — założenie: obuch jest zaokrąglony, żeby nie zostawiał krawędzi),
      // klin (peen) zaokrąglony promieniem ok. 4 mm: miejsce dalej od środka styka się później
      const off = hit.face === 'peen' ? dx * dx / 0.008 : hit.face === 'peenAlong' ? dl * dl / 0.008 : (dx * dx + dl * dl) / 0.24;
      let Bd = -Infinity; if (sup) { const d = xc - sup.x; if (Math.abs(d) < sup.R) Bd = sup.h - (sup.R - Math.sqrt(sup.R * sup.R - d * d)); }
      if (wt > 0.01) cand.push({ b, wt, off, top: top[b], H: top[b] - anvil, Hm: Math.max(1e-4, top[b] - bot[b]), T: Ts[b] / cnt[b], eps0: Es[b] / cnt[b], Bd, B: bot[b] });
    }
    if (!cand.length) return { ok: false, why: 'miss' };
    // praca: nacisk = Q·σ — 1,15 (płaski stan odkształcenia) × (1 + μ·b/2H) (tarcie, model warstwowy Sachsa, μ = 0,3 —
    // gorąca stal ze zgorzeliną, szacunek); σ ze Shidy dla temperatury przegródki i ε̇ ≈ v/2H
    const work = (hf, apply) => {
      let Wsum = 0;
      if (sup) {
        for (const q of cand) {
          const Td = hf + q.off; if (apply) { q.e = 0; q.sh = 0; }
          if (q.top <= Td) continue;
          const B1 = Math.max(q.Bd, Td - q.Hm), H1 = Math.max(2e-4, Td - B1);
          if (apply) q.sh = (B1 - q.B) * q.wt;
          if (H1 >= q.Hm) continue;
          const e = Math.log(q.Hm / H1) * q.wt, rate = v / (2 * q.Hm), Qf = 1.15 * (1 + 0.3 * span / (2 * H1)), sg = Qf * flowStress(C, q.T, q.eps0 + e / 2, rate);
          Wsum += sg * 1e6 * xb * lb * q.Hm * e; if (apply) { q.e = e; q.s = sg; }
        }
        return Wsum;
      }
      for (const q of cand) {
        const H1 = Math.max(2e-4, hf + q.off - anvil); if (q.H <= H1) { if (apply) q.e = 0; continue; }
        const e = Math.log(q.H / H1) * q.wt, rate = v / (2 * q.H), Qf = 1.15 * (1 + 0.3 * span / (2 * H1)), sg = Qf * flowStress(C, q.T, q.eps0 + e / 2, rate);
        Wsum += sg * 1e6 * xb * lb * q.Hm * e; if (apply) { q.e = e; q.s = sg; }
      }
      return Wsum;
    };
    let lo = sup ? Math.min(...cand.map((q) => (Number.isFinite(q.Bd) ? q.Bd : q.B) - q.off)) + 2e-4 : anvil + 2e-4, hi = Math.max(...cand.map((q) => q.top - q.off));
    if (work(lo) < E) hi = lo; else for (let it = 0; it < 40; it++) { const mid = (lo + hi) / 2; if (work(mid) > E) lo = mid; else hi = mid; }
    const hf = hi, Wdone = work(hf, true);
    const used = cand.filter((q) => q.e > 1e-5);
    if (!used.length) return { ok: true, E, W: 0, eps: 0, sigma: flowStress(C, cand[0].T, 0.2, v / 0.04), T: cand[0].T, hFace: hf - anvil, warn: [], cols: 0 };
    // podział płynięcia: obuch — w kierunku krótszego wymiaru styku; klin — 85 % w poprzek klina (założenie)
    const a1 = (() => {
      if (hit.face === 'peen') return 0.85; if (hit.face === 'peenAlong') return 0.15;
      const bxs = used.map((q) => (q.b / NLB) | 0), bls = used.map((q) => q.b % NLB);
      const ax = (Math.max(...bxs) - Math.min(...bxs) + 1) * xb, bl = (Math.max(...bls) - Math.min(...bls) + 1) * lb;
      return bl / (ax + bl);
    })(), a2 = 1 - a1;
    const eB = new Float64Array(NB), shB = new Float64Array(NB); for (const q of used) eB[q.b] = q.e; if (sup) for (const q of cand) shB[q.b] = q.sh || 0;
    // poszerzenie w każdym rzędzie x: przemieszczenie w poprzek narasta od środka materiału w rzędzie
    const Dl = new Float64Array(NB);
    for (let bx = 0; bx < NXB; bx++) {
      let lsum = 0, nn = 0; for (let bl = 0; bl < NLB; bl++) { const b = bx * NLB + bl; if (cnt[b]) { lsum += bl * cnt[b]; nn += cnt[b]; } }
      if (!nn) continue;
      const bc = Math.round(lsum / nn), g = (bl) => (Math.exp(a2 * eB[bx * NLB + bl]) - 1) * lb;
      for (let bl = bc + 1; bl < NLB; bl++) Dl[bx * NLB + bl] = Dl[bx * NLB + bl - 1] + (g(bl - 1) + g(bl)) / 2;
      for (let bl = bc - 1; bl >= 0; bl--) Dl[bx * NLB + bl] = Dl[bx * NLB + bl + 1] - (g(bl + 1) + g(bl)) / 2;
    }
    // wydłużenie: przyrost długości rzędu = średnie (po polu przekroju, także nieuderzonym) wydłużenie a1·e
    const Gx = new Float64Array(NXB);
    for (let bx = 0; bx < NXB; bx++) { let A = 0, Ae = 0; for (let bl = 0; bl < NLB; bl++) { const b = bx * NLB + bl; if (!cnt[b]) continue; const Hm = Math.max(1e-4, top[b] - bot[b]); A += Hm; Ae += Hm * a1 * eB[b]; } Gx[bx] = A > 0 ? (Math.exp(Ae / A) - 1) * xb : 0; }
    const bc = clamp(Math.floor((hit.x - x0) / xb), 0, NXB - 1), Dx = new Float64Array(NXB);
    for (let bx = bc + 1; bx < NXB; bx++) Dx[bx] = Dx[bx - 1] + (Gx[bx - 1] + Gx[bx]) / 2;
    for (let bx = bc - 1; bx >= 0; bx--) Dx[bx] = Dx[bx + 1] - (Gx[bx + 1] + Gx[bx]) / 2;
    const dxAt = (x) => { const u = (x - x0) / xb - 0.5; if (u <= 0) return Dx[0]; if (u >= NXB - 1) return Dx[NXB - 1]; const i0 = Math.floor(u), t = u - i0; return Dx[i0] * (1 - t) + Dx[i0 + 1] * t; };
    // Wygięcie z nierównego wydłużenia (właściciel, 2026-12-21: łuk z kucia ostrza). Teoria belek z odkształceniem
    // własnym: przekrój zostaje płaski, więc wydłużenie a1·e, różne w poprzek (l), dzieli się na średnie (Gx) i krzywiznę
    // κ = Σ A·ε·(l − l̄) / Σ A·(l − l̄)² (A — wysokość materiału w przegródce, l̄ — środek pola rzędu). Strona wydłużona
    // bardziej staje się wypukła (kucie skosu przy krawędzi wygina głownię w stronę grzbietu). Ugięcie osi v (w kierunku
    // l): v'' = −κ, od miejsca uderzenia na zewnątrz; przekrój obraca się: Δx = −(l − l̄)·v'. Za strefą uderzenia
    // kęs obraca się w całości (v liniowo). Małe kąty — przyrost na jedno uderzenie jest mały.
    const Kx = new Float64Array(NXB), lbar = new Float64Array(NXB);
    for (let bx = 0; bx < NXB; bx++) {
      let A = 0, Al = 0; for (let bl = 0; bl < NLB; bl++) { const b = bx * NLB + bl; if (!cnt[b]) continue; const Hm = Math.max(1e-4, top[b] - bot[b]), l = l0 + (bl + 0.5) * lb; A += Hm; Al += Hm * l; }
      if (!(A > 0)) continue; const lm = Al / A; lbar[bx] = lm;
      let num = 0, den = 0; for (let bl = 0; bl < NLB; bl++) { const b = bx * NLB + bl; if (!cnt[b]) continue; const Hm = Math.max(1e-4, top[b] - bot[b]), d = l0 + (bl + 0.5) * lb - lm; num += Hm * a1 * eB[b] * d; den += Hm * d * d; }
      Kx[bx] = den > 0 ? num / den : 0;
    }
    const Ph = new Float64Array(NXB), Vv = new Float64Array(NXB);
    for (let bx = bc + 1; bx < NXB; bx++) { Ph[bx] = Ph[bx - 1] - (Kx[bx - 1] + Kx[bx]) / 2 * xb; Vv[bx] = Vv[bx - 1] + (Ph[bx - 1] + Ph[bx]) / 2 * xb; }
    for (let bx = bc - 1; bx >= 0; bx--) { Ph[bx] = Ph[bx + 1] + (Kx[bx + 1] + Kx[bx]) / 2 * xb; Vv[bx] = Vv[bx + 1] - (Ph[bx + 1] + Ph[bx]) / 2 * xb; }
    const lin = (arr, x) => { const u = (x - x0) / xb - 0.5; if (u <= 0) return arr[0]; if (u >= NXB - 1) return arr[NXB - 1]; const i0 = Math.floor(u), t = u - i0; return arr[i0] * (1 - t) + arr[i0 + 1] * t; };
    const xE = x0 + (NXB - 0.5) * xb, xB = x0 + 0.5 * xb;
    let lAll = 0, nA = 0; for (let bx = 0; bx < NXB; bx++) if (lbar[bx]) { lAll += lbar[bx]; nA++; } lAll = nA ? lAll / nA : 0;
    const bendAt = (x, l) => {   // [Δl, Δx] z wygięcia
      if (x > xE) { const ph = Ph[NXB - 1]; return [Vv[NXB - 1] + ph * (x - xE), -(l - lAll) * ph]; }
      if (x < xB) { const ph = Ph[0]; return [Vv[0] + ph * (x - xB), -(l - lAll) * ph]; }
      const ph = lin(Ph, x); return [lin(Vv, x), -(l - (lin(lbar, x) || lAll)) * ph];
    };
    const dlAt = (bx, l) => { const u = (l - l0) / lb - 0.5, row = bx * NLB; if (u <= 0) return Dl[row]; if (u >= NLB - 1) return Dl[row + NLB - 1]; const i0 = Math.floor(u), t = u - i0; return Dl[row + i0] * (1 - t) + Dl[row + i0 + 1] * t; };
    // węzły: ściskanie (przegródka węzła), poszerzenie, wydłużenie; reszta kęsa przesuwa się o wydłużenie na końcu
    const eCol = new Float64Array(NC), inReg = new Uint8Array(N);
    reg.forEach((n, q) => {
      inReg[n] = 1;
      const b = binOf[q], bx = (b / NLB) | 0, e = eB[b], h = hOf(n), x = P[n * 3];
      const dh = sup ? (bot[b] + shB[b]) + (h - bot[b]) * Math.exp(-e) - h : e > 0 ? (anvil + (h - anvil) * Math.exp(-e)) - h : 0;
      const ux = (x - x0) / xb - 0.5, t = clamp(ux - Math.floor(ux), 0, 1), bx0 = clamp(Math.floor(ux), 0, NXB - 1), bx1 = clamp(bx0 + 1, 0, NXB - 1);
      const dl = dlAt(bx0, lOf(n)) * (1 - t) + dlAt(bx1, lOf(n)) * t; void bx;
      const ddx = dxAt(x), bd = bendAt(x, lOf(n));
      for (let ax = 0; ax < 3; ax++) P[n * 3 + ax] += U[ax] * dh + Lt[ax] * (dl + bd[0]);
      P[n * 3] += ddx + bd[1];
      const c = colOf(n); if (e > eCol[c]) eCol[c] = e;
    });
    const dEnd = Dx[NXB - 1], dBeg = Dx[0];
    for (let n = 0; n < N; n++) if (!inReg[n]) { const bd = bendAt(P[n * 3], lOf(n)); for (let ax = 0; ax < 3; ax++) P[n * 3 + ax] += Lt[ax] * bd[0]; P[n * 3] += (P[n * 3] > hit.x ? dEnd : dBeg) + bd[1]; }
    // stan kolumn: ciepło z pracy (adiabatycznie), umocnienie, zgorzelina odpada, zgrzewanie, pęknięcia
    const sAvg = used.reduce((s2, q) => s2 + q.s, 0) / used.length, Tavg = used.reduce((s2, q) => s2 + q.T, 0) / used.length;
    for (let c = 0; c < NC; c++) {
      const e = eCol[c]; if (!(e > 1e-5)) continue;
      col.T[c] += sAvg * 1e6 * e / (RHO * cpSteel(col.T[c]));
      col.eps[c] += e;
      if (col.T[c] > 600) col.mO[c] = Math.max(1e-5, col.mO[c] * 0.25);
      // zgrzewanie styków: w oknie zgrzewania, przy ok. 20 % zgniotu (praktyka: „osadzić zgrzeinę lekkimi uderzeniami,
      // potem zgnieść o 20–30 %”); bez topnika (boraks) zgorzelina na stykach — 4 razy wolniej
      if (col.T[c] >= cr.weld[0] && col.T[c] <= cr.weld[1] + 30) col.weld[c] = Math.min(1, col.weld[c] + e / 0.2 * (B.fluxOn ? 1 : 0.25));
      // kucie za zimno: stal wysokowęglowa poniżej Ac1 − 50 °C (albo każda poniżej 600 °C) pęka
      if (col.T[c] < 600 || (C >= 0.5 && col.T[c] < cr.Ac1 - 50)) col.crack[c] = Math.min(1, col.crack[c] + e / 0.15);
    }
    measure();
    // przegródki przybliżają pole przekroju — resztę różnicy objętości (ułamki promila na uderzenie) oddaje długość
    let V1 = 0; for (let c = 0; c < NC; c++) V1 += geo.V[c];
    if (V1 > 0 && Math.abs(V1 / V0 - 1) > 1e-7) { const k = V0 / V1; for (let n = 0; n < N; n++) P[n * 3] = hit.x + (P[n * 3] - hit.x) * k; measure(); }
    B.rev++;
    const eMax = Math.max(...used.map((q) => q.e)), warn = [];
    if (Tavg < 600 || (C >= 0.5 && Tavg < cr.Ac1 - 50)) warn.push('cold');
    if (Tavg >= cr.weld[0] && col.weld.some((w, c) => eCol[c] > 0 && w < 1)) warn.push('welding');
    if (Tavg > cr.burn) warn.push('burn');
    return { ok: true, E, W: Wdone, eps: eMax, sigma: sAvg, T: Tavg, hFace: hf - anvil, warn, cols: used.length };
  };
}
