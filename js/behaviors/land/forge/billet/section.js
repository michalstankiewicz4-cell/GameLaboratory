// ForgeKit — kęs: przebudowa siatki przekrojów (szlif, cięcie skręconego kęsa)

import { clamp } from './math.js';

export function billetSection({ B, geo, NY, NZ, Wm, id, pt, NX, N, NC, P, cid, col, measure }) {
  /* ---------------- przekroje: przebudowa siatki (po skręceniu i przy szlifie) ---------------- */
  // Każdy przekrój i dostaje nową siatkę NY × NZ w swoim układzie: v — wysokość (z kęsa, kęs leży na płask), u — w poprzek
  // (poziomo, prostopadle do stycznej przekroju), t — wzdłuż stycznej. Brzeg przekroju (wielokąt w u, v) przycinany jest
  // półpłaszczyznami a·u + b·v ≤ c (płaszczyzny szlifu — clip(info, i) daje ich listę dla przekroju). Nowa siatka
  // zachowuje cały brzeg przyciętego wielokąta: jego cztery boki (narożniki — punkty najdalej w kierunkach przekątnych)
  // stają się bokami siatki, węzły rozłożone po długości boku, ostre załamania (krawędź skosu, czubek ostrza) dostają
  // własny węzeł; środek — płat Coonsa z czterech boków. Płaszczyzny szlifu są więc odwzorowane dokładnie, a nieszlifowane
  // ściany (ślady młota, wgłębienia) zostają. cols: true — pionowe kolumny (przed złożeniem skręconego kęsa: części
  // układa się kolumnami w z); rows: true — wiersze poziome.
  // w i przesunięcie wzdłuż stycznej — z odwróconej interpolacji dwuliniowej w starym przekroju (to samo miejsce materiału).
  // Węzły brzegu, które leżą na płaszczyźnie szlifu, oznaczają swoją ścianę kolumny jako szlif (bity w col.ground:
  // 1 wierzch, 2 spód, 4 bok j = 0, 8 bok j = NY − 1, 16 koniec i = 0, 32 koniec i = NX − 1).
  const GB = { top: 1, bottom: 2, side0: 4, side1: 8, end0: 16, end1: 32 };
  B.GB = GB;
  function frame(i) {
    let tx = geo.st[i * 3], ty = geo.st[i * 3 + 1]; const tl = Math.hypot(tx, ty); if (tl < 1e-9) { tx = 1; ty = 0; } else { tx /= tl; ty /= tl; }
    return { cx: geo.sc[i * 3], cy: geo.sc[i * 3 + 1], tx, ty, ux: -ty, uy: tx };
  }
  B.frame = frame; B._regrid = (o) => regrid(null, o);   // przebudowa bez szlifu (testy w node)
  function clipPoly(poly, hp) {
    let out = poly;
    for (const [a, b, c] of hp) {
      const inp = out; out = []; if (!inp.length) break;
      for (let q = 0; q < inp.length; q++) {
        const A = inp[q], Bp = inp[(q + 1) % inp.length], fa = a * A[0] + b * A[1] - c, fb = a * Bp[0] + b * Bp[1] - c;
        if (fa <= 0) out.push(A);
        if ((fa <= 0) !== (fb <= 0)) { const t = fa / (fa - fb); out.push([A[0] + (Bp[0] - A[0]) * t, A[1] + (Bp[1] - A[1]) * t]); }
      }
    }
    return out;
  }
  const polyArea = (p) => { let a = 0; for (let q = 0; q < p.length; q++) { const A = p[q], Bp = p[(q + 1) % p.length]; a += A[0] * Bp[1] - Bp[0] * A[1]; } return Math.abs(a) / 2; };
  // stary przekrój i w układzie przekroju: u, v, t każdego węzła (j, k)
  function sectionLocal(i, F) {
    const Uu = new Float64Array(NY * NZ), Vv = new Float64Array(NY * NZ), Tt = new Float64Array(NY * NZ), Ww = new Float64Array(NY * NZ);
    for (let j = 0; j < NY; j++) for (let k = 0; k < NZ; k++) {
      const n = id(i, j, k), dx = pt(n, 0) - F.cx, dy = pt(n, 1) - F.cy, q = k * NY + j;
      Uu[q] = dx * F.ux + dy * F.uy; Vv[q] = pt(n, 2); Tt[q] = dx * F.tx + dy * F.ty; Ww[q] = Wm[n];
    }
    return { Uu, Vv, Tt, W: Ww };
  }
  // boki wielokąta (przeciwnie do wskazówek zegara, od dołu): narożniki najdalej w kierunkach przekątnych (u/W ± v/H)
  function polySides(cp0) {
    let sa = 0; for (let q = 0; q < cp0.length; q++) { const A = cp0[q], Bp = cp0[(q + 1) % cp0.length]; sa += A[0] * Bp[1] - Bp[0] * A[1]; }
    const cp = sa < 0 ? cp0.slice().reverse() : cp0;   // przeciwnie do wskazówek zegara
    let umin = Infinity, umax = -Infinity, vmin = Infinity, vmax = -Infinity;
    for (const [u, v] of cp) { umin = Math.min(umin, u); umax = Math.max(umax, u); vmin = Math.min(vmin, v); vmax = Math.max(vmax, v); }
    const W = Math.max(1e-9, umax - umin), H = Math.max(1e-9, vmax - vmin);
    const arg = (fu, fv) => { let b = 0, bs = -Infinity; cp.forEach(([u, v], q) => { const sc = fu * (u - umin) / W + fv * (v - vmin) / H; if (sc > bs + 1e-12) { bs = sc; b = q; } }); return b; };
    const c00 = arg(-1, -1), c10 = arg(1, -1), c11 = arg(1, 1), c01 = arg(-1, 1), n = cp.length;
    const walk = (a, b) => { const out = [cp[a]]; for (let q = a; q !== b;) { q = (q + 1) % n; out.push(cp[q]); } return out; };
    const d = (a, b) => (b - a + n) % n;
    // kolejność narożników wokół wielokąta musi być 00 → 10 → 11 → 01
    if (new Set([c00, c10, c11, c01]).size < 4 || d(c00, c10) + d(c10, c11) + d(c11, c01) + d(c01, c00) !== n) return null;
    return { b: walk(c00, c10), r: walk(c10, c11), t: walk(c11, c01).reverse(), l: walk(c01, c00).reverse() };
  }
  // n punktów na łamanej: równo po długości, ostre załamania (> 8°) — na węzłach
  function distribute(pl, n) {
    const S = [0]; for (let q = 1; q < pl.length; q++) S.push(S[q - 1] + Math.hypot(pl[q][0] - pl[q - 1][0], pl[q][1] - pl[q - 1][1]));
    const L = S[S.length - 1], s = []; for (let m = 0; m < n; m++) s.push(L * m / (n - 1));
    if (L > 0) {
      const sharp = [];
      for (let q = 1; q < pl.length - 1; q++) {
        const ax = pl[q][0] - pl[q - 1][0], ay = pl[q][1] - pl[q - 1][1], bx = pl[q + 1][0] - pl[q][0], by = pl[q + 1][1] - pl[q][1];
        const la = Math.hypot(ax, ay), lb = Math.hypot(bx, by); if (la < 1e-9 || lb < 1e-9) continue;
        const ang = Math.acos(clamp((ax * bx + ay * by) / (la * lb), -1, 1)); if (ang > 8 * Math.PI / 180) sharp.push({ s: S[q], ang });
      }
      sharp.sort((p, q) => q.ang - p.ang);
      const fixed = new Uint8Array(n); fixed[0] = fixed[n - 1] = 1;
      for (const v of sharp) {
        let best = -1, bd = Infinity; for (let m = 1; m < n - 1; m++) { if (fixed[m]) continue; const d = Math.abs(s[m] - v.s); if (d < bd) { bd = d; best = m; } }
        if (best < 0) break;
        // kolejność: między sąsiednimi stałymi węzłami
        let lo = best - 1; while (!fixed[lo]) lo--; let hi = best + 1; while (!fixed[hi]) hi++;
        if (!(v.s > s[lo] && v.s < s[hi])) continue;
        s[best] = v.s; fixed[best] = 1;
        for (const [a, b] of [[lo, best], [best, hi]]) for (let m = a + 1; m < b; m++) s[m] = s[a] + (s[b] - s[a]) * (m - a) / (b - a);
      }
    }
    return s.map((x) => { let q = 1; while (q < pl.length - 1 && S[q] < x) q++; const t = clamp((x - S[q - 1]) / Math.max(1e-15, S[q] - S[q - 1]), 0, 1); return [pl[q - 1][0] + (pl[q][0] - pl[q - 1][0]) * t, pl[q - 1][1] + (pl[q][1] - pl[q - 1][1]) * t]; });
  }
  // płat Coonsa: siatka NY × NZ z czterech boków (b, t — po j; l, r — po k)
  function coons(sd) {
    const B2 = distribute(sd.b, NY), T2 = distribute(sd.t, NY), L2 = distribute(sd.l, NZ), R2 = distribute(sd.r, NZ), g = [];
    const P00 = B2[0], P10 = B2[NY - 1], P01 = T2[0], P11 = T2[NY - 1];
    for (let k = 0; k < NZ; k++) for (let j = 0; j < NY; j++) {
      const a = j / (NY - 1), b = k / (NZ - 1), q = [0, 0];
      if (k === 0) { g.push(B2[j]); continue; } if (k === NZ - 1) { g.push(T2[j]); continue; } if (j === 0) { g.push(L2[k]); continue; } if (j === NY - 1) { g.push(R2[k]); continue; }
      for (let c = 0; c < 2; c++) q[c] = (1 - b) * B2[j][c] + b * T2[j][c] + (1 - a) * L2[k][c] + a * R2[k][c] - ((1 - a) * (1 - b) * P00[c] + a * (1 - b) * P10[c] + (1 - a) * b * P01[c] + a * b * P11[c]);
      g.push(q);
    }
    return g;   // indeks k·NY + j
  }
  function regrid(clip, { rows = false, cols = false } = {}) {
    const P2 = new Float64Array(N * 3), W2 = new Float32Array(N), map = new Int32Array(NC), gnd = new Uint8Array(NC);
    let kept = 0, cut = 0;
    for (let i = 0; i < NX; i++) {
      const F = frame(i), L = sectionLocal(i, F), at = (j, k) => k * NY + j;
      // wielokąt brzegu przekroju (u, v)
      const poly = [];
      for (let j = 0; j < NY; j++) poly.push([L.Uu[at(j, 0)], L.Vv[at(j, 0)]]);
      for (let k = 1; k < NZ; k++) poly.push([L.Uu[at(NY - 1, k)], L.Vv[at(NY - 1, k)]]);
      for (let j = NY - 2; j >= 0; j--) poly.push([L.Uu[at(j, NZ - 1)], L.Vv[at(j, NZ - 1)]]);
      for (let k = NZ - 2; k >= 1; k--) poly.push([L.Uu[at(0, k)], L.Vv[at(0, k)]]);
      let umin = Infinity, umax = -Infinity, vmin = Infinity, vmax = -Infinity;
      for (const [u, v] of poly) { umin = Math.min(umin, u); umax = Math.max(umax, u); vmin = Math.min(vmin, v); vmax = Math.max(vmax, v); }
      const hp = clip ? clip({ umin, umax, vmin, vmax }, i) : [];
      let cp = hp.length ? clipPoly(poly, hp) : poly;
      if (cp.length < 3 || polyArea(cp) < 2e-8) { cp = poly; kept++; }   // płaszczyzna zabrałaby cały przekrój — przekrój zostaje (szlif go omija)
      const less = cp !== poly && polyArea(poly) - polyArea(cp) > 1e-12; if (less) cut++;   // płaszczyzna nie sięga materiału — ściana zostaje taka, jaka była
      const usedHp = less ? hp : [];
      let z0 = Infinity, z1 = -Infinity; for (const [, v] of cp) { z0 = Math.min(z0, v); z1 = Math.max(z1, v); }
      const span = (z) => {   // przecięcie poziomej prostej z wielokątem: najmniejsze i największe u
        let a = Infinity, b = -Infinity;
        for (let q = 0; q < cp.length; q++) {
          const A = cp[q], Bp = cp[(q + 1) % cp.length], za = A[1], zb = Bp[1];
          if (za === zb) { if (Math.abs(z - za) < 1e-12) { a = Math.min(a, A[0], Bp[0]); b = Math.max(b, A[0], Bp[0]); } continue; }
          if ((z - za) * (z - zb) > 0) continue;
          const u = A[0] + (Bp[0] - A[0]) * (z - za) / (zb - za); a = Math.min(a, u); b = Math.max(b, u);
        }
        return a <= b ? [a, b] : null;
      };
      // nowa siatka przekroju: płat Coonsa z boków przyciętego wielokąta albo (rows, albo gdy boków nie da się wyznaczyć)
      // wiersze poziome
      let grid = null;
      if (cols) {
        // pionowe kolumny: j równo w u między brzegami wielokąta, w kolumnie k równo między dołem a górą wielokąta
        let ua = Infinity, ub = -Infinity; for (const [u] of cp) { ua = Math.min(ua, u); ub = Math.max(ub, u); }
        const vspan = (u) => {
          let a = Infinity, b = -Infinity;
          for (let q = 0; q < cp.length; q++) {
            const A = cp[q], Bp = cp[(q + 1) % cp.length], xa = A[0], xb = Bp[0];
            if (xa === xb) { if (Math.abs(u - xa) < 1e-12) { a = Math.min(a, A[1], Bp[1]); b = Math.max(b, A[1], Bp[1]); } continue; }
            if ((u - xa) * (u - xb) > 0) continue;
            const v = A[1] + (Bp[1] - A[1]) * (u - xa) / (xb - xa); a = Math.min(a, v); b = Math.max(b, v);
          }
          return a <= b ? [a, b] : null;
        };
        // skrajne kolumny odsunięte od ostrych wierzchołków przekroju (obrócony prostokąt): kolumna ma co najmniej 20 %
        // największej wysokości — kolumny bez wysokości zapadały się w punkt i boki kęsa po złożeniu wywijały się do środka;
        // ścięte drzazgi wierzchołków wracają w objętości (skalowanie wysokości po przebudowie)
        { const hs = []; let hmax = 0; for (let q = 0; q <= 60; q++) { const u = ua + (ub - ua) * q / 60, sp = vspan(u); const h = sp ? sp[1] - sp[0] : 0; hs.push(h); hmax = Math.max(hmax, h); }
          let qa = 0; while (qa < 60 && hs[qa] < 0.2 * hmax) qa++; let qb = 60; while (qb > 0 && hs[qb] < 0.2 * hmax) qb--;
          if (qb > qa) { const a0 = ua + (ub - ua) * qa / 60, b0 = ua + (ub - ua) * qb / 60; ua = a0; ub = b0; } }
        // położenia kolumn: równo, ostre narożniki wielokąta (> 8°) — na kolumnach (inaczej cięciwy ścinają narożniki)
        const us = []; for (let j = 0; j < NY; j++) us.push(ua + (ub - ua) * j / (NY - 1));
        const fixed = new Uint8Array(NY); fixed[0] = fixed[NY - 1] = 1;
        const sharp = [];
        for (let q = 0; q < cp.length; q++) {
          const A = cp[(q - 1 + cp.length) % cp.length], Bq = cp[q], Cq = cp[(q + 1) % cp.length];
          const ax = Bq[0] - A[0], ay = Bq[1] - A[1], bx = Cq[0] - Bq[0], by = Cq[1] - Bq[1], la = Math.hypot(ax, ay), lb = Math.hypot(bx, by);
          if (la < 1e-9 || lb < 1e-9) continue;
          const ang = Math.acos(clamp((ax * bx + ay * by) / (la * lb), -1, 1)); if (ang > 8 * Math.PI / 180 && Bq[0] > ua + 1e-7 && Bq[0] < ub - 1e-7) sharp.push({ u: Bq[0], ang });
        }
        sharp.sort((p1, p2) => p2.ang - p1.ang);
        for (const v of sharp) {
          let best = -1, bd = Infinity; for (let j = 1; j < NY - 1; j++) { if (fixed[j]) continue; const d = Math.abs(us[j] - v.u); if (d < bd) { bd = d; best = j; } }
          if (best < 0) break;
          let lo = best - 1; while (!fixed[lo]) lo--; let hi = best + 1; while (!fixed[hi]) hi++;
          if (!(v.u > us[lo] && v.u < us[hi])) continue;
          us[best] = v.u; fixed[best] = 1;
          for (const [a, b] of [[lo, best], [best, hi]]) for (let m = a + 1; m < b; m++) us[m] = us[a] + (us[b] - us[a]) * (m - a) / (b - a);
        }
        grid = new Array(NY * NZ);
        for (let j = 0; j < NY; j++) {
          const u = clamp(us[j], ua + (ub - ua) * 1e-6, ub - (ub - ua) * 1e-6), sp = vspan(u) || vspan((ua + ub) / 2) || [z0, z1];
          for (let k = 0; k < NZ; k++) grid[k * NY + j] = [u, sp[0] + (sp[1] - sp[0]) * k / (NZ - 1)];
        }
      }
      if (!grid && !rows) { const sd = polySides(cp); if (sd && sd.b.length > 1 && sd.t.length > 1 && sd.l.length > 1 && sd.r.length > 1) grid = coons(sd); }
      if (!grid) {
        grid = [];
        for (let k = 0; k < NZ; k++) {
          const z = z0 + (z1 - z0) * k / (NZ - 1) * (1 - 2e-6) + (z1 - z0) * 1e-6, sp = span(z) || span((z0 + z1) / 2) || [-0.001, 0.001];
          for (let j = 0; j < NY; j++) grid.push([sp[0] + (sp[1] - sp[0]) * j / (NY - 1), z]);
        }
      }
      for (let k = 0; k < NZ; k++) for (let j = 0; j < NY; j++) {
        const [u, z] = grid[k * NY + j], n = id(i, j, k);
        const inv = invSection(L, u, z);
        P2[n * 3] = F.cx + F.ux * u + F.tx * inv.t; P2[n * 3 + 1] = F.cy + F.uy * u + F.ty * inv.t; P2[n * 3 + 2] = z; W2[n] = inv.w;
        if (k === ((NZ / 2) | 0)) map[cid(i, j)] = cid(i, inv.j);
        // ściana na płaszczyźnie szlifu
        const edge = k === 0 || k === NZ - 1 || j === 0 || j === NY - 1;
        if (edge && usedHp.length && usedHp.some(([a, b, c]) => Math.abs(a * u + b * z - c) < 2e-6 * Math.hypot(a, b))) {
          const c = cid(i, j); if (k === NZ - 1) gnd[c] |= GB.top; if (k === 0) gnd[c] |= GB.bottom; if (j === 0) gnd[c] |= GB.side0; if (j === NY - 1) gnd[c] |= GB.side1;
        }
      }
    }
    if (clip && !cut) return { kept, cut };   // nic nie ubyło (każdy przekrój ominięty albo szlif nie sięga) — kęs bez zmian
    // stan kolumn z najbliższej starej kolumny
    const remap = (arr) => { const o = arr.slice(); for (let c = 0; c < NC; c++) arr[c] = o[map[c]]; };
    for (const k of Object.keys(col)) remap(col[k]);
    for (let c = 0; c < NC; c++) if (gnd[c]) { col.ground[c] |= gnd[c]; col.mO[c] = 1e-5; col.film[c] = 0; }
    let Vb = 0; if (!clip) for (let c = 0; c < NC; c++) Vb += geo.V[c];
    P.set(P2); Wm.set(W2); measure();
    // bez szlifu (tylko przebudowa siatki) objętość zostaje: wysokości skalowane względem spodu jednym czynnikiem
    if (!clip) { let Va = 0, zb = Infinity; for (let c = 0; c < NC; c++) Va += geo.V[c]; for (let n = 0; n < N; n++) zb = Math.min(zb, P[n * 3 + 2]); if (Va > 0 && Math.abs(Vb / Va - 1) > 1e-6) { const f = Vb / Va; for (let n = 0; n < N; n++) P[n * 3 + 2] = zb + (P[n * 3 + 2] - zb) * f; measure(); } }
    B.rev++;
    return { kept, cut };
  }
  // odwrócona interpolacja dwuliniowa w przekroju (układ przekroju L): punkt (u, v) → w, przesunięcie t i najbliższe j
  function invSection(L, y, z) {
    const { Uu, Vv, Tt } = L, at = (j, k) => k * NY + j;
    let best = null, bd = Infinity;
    for (let j = 0; j < NY - 1; j++) for (let k = 0; k < NZ - 1; k++) {
      const q00 = at(j, k), q10 = at(j + 1, k), q01 = at(j, k + 1), q11 = at(j + 1, k + 1);
      // Newton dla (u, v) w komórce
      let u = 0.5, v = 0.5;
      for (let it = 0; it < 8; it++) {
        const py = (1 - u) * (1 - v) * Uu[q00] + u * (1 - v) * Uu[q10] + (1 - u) * v * Uu[q01] + u * v * Uu[q11];
        const pz = (1 - u) * (1 - v) * Vv[q00] + u * (1 - v) * Vv[q10] + (1 - u) * v * Vv[q01] + u * v * Vv[q11];
        const dyu = (1 - v) * (Uu[q10] - Uu[q00]) + v * (Uu[q11] - Uu[q01]), dyv = (1 - u) * (Uu[q01] - Uu[q00]) + u * (Uu[q11] - Uu[q10]);
        const dzu = (1 - v) * (Vv[q10] - Vv[q00]) + v * (Vv[q11] - Vv[q01]), dzv = (1 - u) * (Vv[q01] - Vv[q00]) + u * (Vv[q11] - Vv[q10]);
        const det = dyu * dzv - dyv * dzu; if (Math.abs(det) < 1e-14) break;
        const ey = y - py, ez = z - pz; u += (ey * dzv - ez * dyv) / det; v += (dyu * ez - dzu * ey) / det;
      }
      const d = Math.max(0, -u, u - 1) + Math.max(0, -v, v - 1);
      if (d < bd) { bd = d; best = { j: u < 0.5 ? j : j + 1, uu: clamp(u, 0, 1), vv: clamp(v, 0, 1), q: [q00, q10, q01, q11] }; }
      if (d === 0) break;
    }
    const [q00, q10, q01, q11] = best.q, u = best.uu, v = best.vv, w4 = [(1 - u) * (1 - v), u * (1 - v), (1 - u) * v, u * v];
    best.t = w4[0] * Tt[q00] + w4[1] * Tt[q10] + w4[2] * Tt[q01] + w4[3] * Tt[q11];
    best.w = clamp(w4[0] * L.W[q00] + w4[1] * L.W[q10] + w4[2] * L.W[q01] + w4[3] * L.W[q11], 0, 0.999999);
    return best;
  }

  return { regrid, GB, frame };
}
