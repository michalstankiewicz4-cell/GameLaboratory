// ForgeKit — kęs: zginanie wokół rogu kowadła (billet.bend)

import { flowStress, cpSteel, RHO } from '../steel.js';

export function billetBend({ NX, NY, NZ, comp, cr, NC, P, id, cid, col, B, geo, measure }) {
  /* ---------------- gięcie na rogu ---------------- */
  // hit: { x — miejsce uderzenia (oś kęsa), xc — przekrój leżący na szczycie rogu, R — promień rogu w tym miejscu,
  //        p, cp — te miejsca jako punkty [x, y, z] układu kęsa (dla kęsa już zgiętego), axis — oś rogu w układzie kęsa,
  //        up — jak w blow, v, m, anvilM }
  // Uderzenie w część wystającą poza róg zgina ją wokół rogu. Przegub plastyczny (teoria nośności granicznej, przekrój
  // prostokątny): moment Mp = σ·b·h²/4, praca zgięcia o kąt Δθ: W = Mp·Δθ; Δθ = ηE/Mp (η jak w blow). σ ze Shidy dla
  // temperatury przekroju, ε̇ ≈ v/2h (jak w blow — szacunek). Zgięcie owija materiał wokół rogu: oś obojętna (środek
  // grubości) na łuku o promieniu ρ = R + h/2 (nie ciaśniej niż róg), długość łuku ℓ = ρ·Δθ; włókna oddalone o z od osi
  // obojętnej — na promieniu ρ + z (przekroje płaskie zostają płaskie). Długość osi obojętnej się nie zmienia, więc
  // objętość też (reguła Pappusa). Część za łukiem obraca się w całości. Kęs na płask — zgięcie w grubości (hak),
  // na krawędzi (obrót R) — zgięcie w płaszczyźnie głowni (łuk maczety).
  B.bend = function (hit) {
    const up = hit.up | 0, v = hit.v || 5, mh = hit.m || 1, M = hit.anvilM || 50, R = Math.max(0.002, hit.R || 0.02);
    const eta = M / (M + mh) * (1 - 0.3 * 0.3), E = 0.5 * mh * v * v * eta;
    const U = [[0, 0, 1], [0, 1, 0], [0, 0, -1], [0, -1, 0]][up], Lt = [[0, 1, 0], [0, 0, -1], [0, -1, 0], [0, 0, 1]][up];
    // przekrój na rogu i przekrój uderzony: najbliższe środkiem (punkty w układzie kęsa: hit.cp, hit.p; bez nich — po x)
    const near = (p3, x) => { let ib = 0, bd = Infinity; for (let i = 0; i < NX; i++) { const d = p3 ? Math.hypot(geo.sc[i * 3] - p3[0], geo.sc[i * 3 + 1] - p3[1], geo.sc[i * 3 + 2] - p3[2]) : Math.abs(geo.sc[i * 3] - x); if (d < bd) { bd = d; ib = i; } } return ib; };
    const ic = near(hit.cp, hit.xc), ih = near(hit.p, hit.x), s = Math.sign(ih - ic) || Math.sign(hit.x - hit.xc) || 1;
    const C3 = (i) => [geo.sc[i * 3], geo.sc[i * 3 + 1], geo.sc[i * 3 + 2]];
    const sub = (p, q) => [p[0] - q[0], p[1] - q[1], p[2] - q[2]], len = (p) => Math.hypot(p[0], p[1], p[2]), dot = (p, q) => p[0] * q[0] + p[1] * q[1] + p[2] * q[2];
    const cross = (p, q) => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]];
    // przekroje od rogu na zewnątrz (po indeksie — kolejność w materiale, nie po położeniu)
    const idx = []; for (let i = ic; i >= 0 && i < NX; i += s) idx.push(i);
    if (idx.length < 3) return { ok: false, why: 'end' };
    // oś gięcia: oś rogu (hit.axis w układzie kęsa; bez niej — poprzeczna Lt), zwrot taki, żeby część wystająca szła w dół
    const t0 = sub(C3(idx[1]), C3(idx[0])); let ax = hit.axis ? hit.axis.slice() : Lt.slice(); { const al = len(ax) || 1; ax = ax.map((v2) => v2 / al); }
    { const sgx = Math.sign(dot(cross(t0, [-U[0], -U[1], -U[2]]), ax)) || 1; ax = ax.map((v2) => v2 * sgx); }
    // wymiary przekroju na rogu w jego własnym układzie: h — w płaszczyźnie gięcia (prostopadle do stycznej i osi),
    // b — wzdłuż osi gięcia
    const tl = len(t0) || 1, tt = t0.map((v2) => v2 / tl), nn = cross(ax, tt);
    let hmin = Infinity, hmax = -Infinity, lmin = Infinity, lmax = -Infinity, Tsum = 0, esum = 0;
    for (let j = 0; j < NY; j++) { for (let k = 0; k < NZ; k++) { const n = id(ic, j, k), q = [P[n * 3], P[n * 3 + 1], P[n * 3 + 2]], hh = dot(q, nn), l = dot(q, ax); hmin = Math.min(hmin, hh); hmax = Math.max(hmax, hh); lmin = Math.min(lmin, l); lmax = Math.max(lmax, l); } Tsum += col.T[cid(ic, j)]; esum += col.eps[cid(ic, j)]; }
    const h = Math.max(2e-4, hmax - hmin), b = Math.max(2e-4, lmax - lmin), Tc = Tsum / NY, C = comp.C;
    const sigma = flowStress(C, Tc, esum / NY + 0.05, v / (2 * h)), Mp = sigma * 1e6 * b * h * h / 4;
    const dth = Math.min(0.5, E / Mp);   // najwyżej ok. 30° na uderzenie (resztę energii przejmuje ręka z kleszczami — założenie)
    const rho = R + h / 2;
    const zone = new Uint8Array(NC); let bent = 0;
    {
      // dotychczasowe zgięcie (w dół) w każdym przegubie: krzywizna κ = kąt między odcinkami / średni odcinek
      const kap = new Float64Array(idx.length), sgl = new Float64Array(idx.length);
      for (let q = 1; q < idx.length - 1; q++) {
        const A = sub(C3(idx[q]), C3(idx[q - 1])), Bv = sub(C3(idx[q + 1]), C3(idx[q])), la = len(A), lb = len(Bv);
        kap[q] = Math.atan2(dot(cross(A, Bv), ax) / (la * lb), dot(A, Bv) / (la * lb)) / ((la + lb) / 2); sgl[q] = (la + lb) / 2;
      }
      // przegub plastyczny ma długość ok. wysokości przekroju lp ≈ h (założenie — typowe przybliżenie długości przegubu
      // 0,5–1·h), zgięcie Δθ rozkłada się na lp: przyrost krzywizny Δκ = Δθ/max(lp, ρΔθ). Krzywizna nie przekracza 1/ρ
      // (materiał leży wtedy na rogu) — reszta zgięcia przechodzi na następne przekroje (kęs odchodzi od rogu dalej).
      // Kolejne uderzenia w to samo miejsce zginają coraz mocniej; przesuwając kęs, kowal rozkłada łuk.
      let left = dth; const dk = dth / Math.max(h, rho * dth);
      const rot = (q, ang) => {
        const c = C3(idx[q]), cs = Math.cos(ang), sn = Math.sin(ang);
        for (let r = q + 1; r < idx.length; r++) for (let j = 0; j < NY; j++) for (let k = 0; k < NZ; k++) {
          const n = id(idx[r], j, k), v0 = [P[n * 3] - c[0], P[n * 3 + 1] - c[1], P[n * 3 + 2] - c[2]], kd = dot(ax, v0), kx = cross(ax, v0);
          for (let a2 = 0; a2 < 3; a2++) P[n * 3 + a2] = c[a2] + v0[a2] * cs + kx[a2] * sn + ax[a2] * kd * (1 - cs);
        }
        // środki przekrojów za przegubem (do następnych przegubów) — obrót tych samych punktów
        for (let r = q + 1; r < idx.length; r++) { const i = idx[r], v0 = [geo.sc[i * 3] - c[0], geo.sc[i * 3 + 1] - c[1], geo.sc[i * 3 + 2] - c[2]], kd = dot(ax, v0), kx = cross(ax, v0); for (let a2 = 0; a2 < 3; a2++) geo.sc[i * 3 + a2] = c[a2] + v0[a2] * cs + kx[a2] * sn + ax[a2] * kd * (1 - cs); }
      };
      for (let q = 1; q < idx.length - 1 && left > 1e-9; q++) {
        const room = Math.max(0, 1 / rho - kap[q]) * sgl[q], d = Math.min(left, dk * sgl[q], room);
        if (d <= 1e-12) continue;
        rot(q, d); left -= d; for (let j = 0; j < NY; j++) zone[cid(idx[q], j)] = 1;
      }
      bent = dth - left;
    }
    // stan w strefie zgięcia: odkształcenie włókien skrajnych (h/2)/ρ, ciepło z pracy Mp·Δθ, pęknięcia na zimno
    const epsF = h / 2 * Math.min(1 / rho, dth / Math.max(h, rho * dth)); let Vz = 0; for (let c = 0; c < NC; c++) if (zone[c]) Vz += geo.V[c];
    const warn = [], cold = Tc < 600 || (C >= 0.5 && Tc < cr.Ac1 - 50);
    for (let c = 0; c < NC; c++) {
      if (!zone[c]) continue;
      if (Vz > 0) col.T[c] += Mp * bent / (RHO * Vz * cpSteel(col.T[c]));
      col.eps[c] += epsF;
      if (cold) col.crack[c] = Math.min(1, col.crack[c] + epsF / 0.15);
    }
    if (cold) warn.push('cold');
    measure(); B.rev++;
    return { ok: true, type: 'bend', E, Mp, sigma, T: Tc, angle: bent * 180 / Math.PI, rho, h, b, eps: epsF, warn };
  };
}
