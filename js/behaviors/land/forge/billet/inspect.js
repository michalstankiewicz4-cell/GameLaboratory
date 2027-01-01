// ForgeKit — kęs: pomiary wyrobu do oceny (billet.inspect)

import { hv2hrc } from '../steel.js';
import { clamp } from './math.js';

export function billetInspect({ NX, NY, NZ, NC, id, cid, col, B, geo, pt, measure, frame, median }) {
  /* ---------------- ocena wyrobu ---------------- */
  // Pomiary z geometrii siatki (głownia leży na płask: grubość w z kęsa). Progi oceny są w forge.js (jawne założenia,
  // opis w docs/labs/forge.md) — tu tylko liczby.
  //   outline — obrys w rzucie: grzbiet i krawędź podzielone na proste i łuki, odchyłki od nich, ząbki (outlineSide)
  //   flat  — płaskość: płaszczyzna dopasowana do środków przekrojów, największa odchyłka; skręt — rozrzut pochylenia
  //           przekroju (od grzbietu do krawędzi) wzdłuż głowni
  //   dents — miejscowe wgłębienia na obu stronach: powierzchnia kwadratowa dopasowana do sąsiadów w promieniu 8 mm
  //   blade — ostrze: kąt skosu każdej strony (brzeg przekroju od czubka, dopóki kierunek nie odchyli się o 2°), grubość
  //           krawędzi (odstęp obu prostych skosu w miejscu czubka), wzdłuż głowni bez 5 mm przy końcach
  function lsq(rows, nP) {   // rozwiązanie normalnych równań (Gauss z wyborem elementu)
    const A = Array.from({ length: nP }, () => new Float64Array(nP + 1));
    for (const [f, y] of rows) for (let a = 0; a < nP; a++) { for (let b = 0; b < nP; b++) A[a][b] += f[a] * f[b]; A[a][nP] += f[a] * y; }
    for (let c = 0; c < nP; c++) {
      let p = c; for (let r = c + 1; r < nP; r++) if (Math.abs(A[r][c]) > Math.abs(A[p][c])) p = r;
      [A[c], A[p]] = [A[p], A[c]]; if (Math.abs(A[c][c]) < 1e-30) return null;
      for (let r = 0; r < nP; r++) if (r !== c) { const k = A[r][c] / A[c][c]; for (let q = c; q <= nP; q++) A[r][q] -= k * A[c][q]; }
    }
    return A.map((r, c) => r[nP] / r[c]);
  }
  // Obrys w rzucie (właściciel, 2026-12-21: „obrys broni, potem odstępstwa od prostych i łuków”): linia boku (grzbiet albo
  // krawędź) dzielona na odcinki proste i łuki, każdy dopasowany (prosta — główna oś punktów, okrąg — metoda Kåsy),
  // nierówności = odległości punktów od dopasowanego odcinka. Współrzędna wzdłuż głowni: długość linii środkowej
  // (między grzbietem a krawędzią) — strome ścianki wcięć jej nie wydłużają. other — drugi bok (kierunek „w materiał”).
  //   podział: linia wygładzona (średnia ważona trójkątnie ±15 mm), kierunek θ z cięciwy ±5 mm co 5 mm, krzywizna
  //   κ = dθ/ds; próbka łukowa, gdy |κ| > 0,5 1/m (promień poniżej 2 m); ciągi krótsze niż 20 mm dołączone do sąsiada,
  //   łuki o kącie poniżej 5° — proste (pojedyncze wgniecenie zostaje nierównością prostej, nie staje się łukiem)
  //   łuk o zmiennej krzywiźnie (łuk maczety) — dzielony na kawałki co najmniej 30 mm, każdy z własnym okręgiem, dopóki
  //   odchyłka przekracza 0,1 mm; proste nie są dzielone
  //   ząbki: wcięcia w materiał względem linii wygładzonej ±15 mm głębsze niż 0,3 mm, co najmniej 3; głębokość — ubytek
  //   szerokości głowni względem największej w oknie ±15 mm
  // Progi — założenia (docs).
  function fitLine(P2) {
    let cx = 0, cy = 0; for (const p of P2) { cx += p[0]; cy += p[1]; } cx /= P2.length; cy /= P2.length;
    let sxx = 0, sxy = 0, syy = 0; for (const p of P2) { const x = p[0] - cx, y = p[1] - cy; sxx += x * x; sxy += x * y; syy += y * y; }
    const ang = 0.5 * Math.atan2(2 * sxy, sxx - syy), nx = -Math.sin(ang), ny = Math.cos(ang);
    return (p) => Math.abs((p[0] - cx) * nx + (p[1] - cy) * ny);
  }
  function fitCircle(P2) {
    let cx = 0, cy = 0; for (const p of P2) { cx += p[0]; cy += p[1]; } cx /= P2.length; cy /= P2.length;
    const c = lsq(P2.map((p) => { const x = p[0] - cx, y = p[1] - cy; return [[x, y, 1], -(x * x + y * y)]; }), 3);
    if (!c) return null;
    const ox = -c[0] / 2, oy = -c[1] / 2, R = Math.sqrt(Math.max(0, ox * ox + oy * oy - c[2]));
    return { R, dist: (p) => Math.abs(Math.hypot(p[0] - cx - ox, p[1] - cy - oy) - R) };
  }
  function outlineSide(pts, other) {
    const mid = pts.map((p, q) => [(p[0] + other[q][0]) / 2, (p[1] + other[q][1]) / 2]);
    const S = [0]; for (let q = 1; q < mid.length; q++) S.push(S[q - 1] + Math.hypot(mid[q][0] - mid[q - 1][0], mid[q][1] - mid[q - 1][1]));
    const L = S[S.length - 1], fromTip = (x) => L - x;
    const smooth = (w) => pts.map((_, q) => { let sx = 0, sy = 0, sw = 0; for (let r = 0; r < pts.length; r++) { const d = Math.abs(S[r] - S[q]); if (d > w) continue; const t = 1 - d / w; sx += pts[r][0] * t; sy += pts[r][1] * t; sw += t; } return [sx / sw, sy / sw]; });
    // ząbki
    const base = smooth(0.015), dev = pts.map((p, q) => { const nx = other[q][0] - p[0], ny = other[q][1] - p[1], nl = Math.hypot(nx, ny) || 1; return ((p[0] - base[q][0]) * nx + (p[1] - base[q][1]) * ny) / nl; });
    let teeth = 0, inRun = false;
    for (let q = 0; q < pts.length; q++) { if (dev[q] > 3e-4) { if (!inRun) teeth++; inRun = true; } else if (dev[q] < 1e-4) inRun = false; }
    if (teeth < 3) teeth = 0;
    const wid = pts.map((p, q) => Math.hypot(other[q][0] - p[0], other[q][1] - p[1]));
    let toothDepth = 0; if (teeth) for (let q = 0; q < pts.length; q++) { let m = wid[q]; for (let r = 0; r < pts.length; r++) if (Math.abs(S[r] - S[q]) <= 0.015) m = Math.max(m, wid[r]); toothDepth = Math.max(toothDepth, m - wid[q]); }
    // podział na proste i łuki
    const sm = smooth(0.015), at = (x) => { x = clamp(x, 0, L); let q = 1; while (q < sm.length - 1 && S[q] < x) q++; const t = (x - S[q - 1]) / Math.max(1e-12, S[q] - S[q - 1]); return [sm[q - 1][0] + (sm[q][0] - sm[q - 1][0]) * t, sm[q - 1][1] + (sm[q][1] - sm[q - 1][1]) * t]; };
    const step = 0.005, half = 0.005, th = [], xs = [];
    for (let x = half; x <= L - half + 1e-9; x += step) { const p0 = at(x - half), p1 = at(x + half); let t = Math.atan2(p1[1] - p0[1], p1[0] - p0[0]); if (th.length) { while (t - th[th.length - 1] > Math.PI) t -= 2 * Math.PI; while (t - th[th.length - 1] < -Math.PI) t += 2 * Math.PI; } th.push(t); xs.push(x); }
    let runs = [];
    for (let k = 0; k < th.length; k++) {
      const kap = k > 0 && k < th.length - 1 ? (th[k + 1] - th[k - 1]) / (2 * step) : 0, c = Math.abs(kap) > 0.5 ? Math.sign(kap) : 0;
      const last = runs[runs.length - 1];
      if (last && last.c === c) { last.k1 = k; last.turn += kap * step; } else runs.push({ c, k0: k, k1: k, turn: kap * step });
    }
    const merge = () => { const o = []; for (const r of runs) { const l = o[o.length - 1]; if (l && l.c === r.c) { l.k1 = r.k1; l.turn += r.turn; } else o.push({ ...r }); } runs = o; };
    // krótkie ciągi do dłuższego sąsiada, łuki poniżej 3° — proste
    for (let it = 0; it < 4; it++) {
      for (let q = 0; q < runs.length; q++) {
        const r = runs[q]; if ((r.k1 - r.k0 + 1) * step >= 0.02 || runs.length < 2) continue;
        const nb = q === 0 ? runs[1] : q === runs.length - 1 ? runs[q - 1] : (runs[q - 1].k1 - runs[q - 1].k0 > runs[q + 1].k1 - runs[q + 1].k0 ? runs[q - 1] : runs[q + 1]);
        r.c = nb.c;
      }
      merge();
      for (const r of runs) if (r.c && Math.abs(r.turn) < 5 * Math.PI / 180) r.c = 0;
      merge();
    }
    const segs = runs.map((r, q) => {
      const from = q === 0 ? 0 : (xs[r.k0] + xs[runs[q - 1].k1]) / 2, to = q === runs.length - 1 ? L : (xs[r.k1] + xs[runs[q + 1].k0]) / 2;
      const idx = []; for (let n = 0; n < pts.length; n++) if (S[n] >= from - 1e-9 && S[n] <= to + 1e-9) idx.push(n);
      // dopasowanie: prosta albo okrąg; łuk — dzielony w połowie, dopóki odchyłka > 0,1 mm i kawałki mają ≥ 30 mm
      const fit = (ids, arc) => {
        const P2 = ids.map((n) => pts[n]); let dist = null, R = Infinity;
        if (P2.length >= 3) { if (arc) { const f = fitCircle(P2); if (f) { dist = f.dist; R = f.R; } } if (!dist) dist = fitLine(P2); }
        let d = 0, dAt = 0; if (dist) ids.forEach((n) => { const v = dist(pts[n]); if (v > d) { d = v; dAt = fromTip(S[n]); } });
        const len = ids.length ? S[ids[ids.length - 1]] - S[ids[0]] : 0;
        if (arc && d > 1e-4 && len >= 0.06) { const m = ids.length >> 1, A = fit(ids.slice(0, m + 1), arc), Bf = fit(ids.slice(m), arc); return { d: Math.max(A.d, Bf.d), dAt: A.d >= Bf.d ? A.dAt : Bf.dAt, R: Math.min(A.R, Bf.R), pieces: A.pieces + Bf.pieces }; }
        return { d, dAt, R, pieces: 1 };
      };
      const ft = fit(idx, !!r.c), d = ft.d, dAt = ft.dAt, R = r.c ? (to - from) / Math.max(1e-9, Math.abs(r.turn)) : Infinity;
      return { type: r.c ? 'arc' : 'line', sign: r.c, len: to - from, turn: Math.abs(r.turn) * 180 / Math.PI, R, Rmin: ft.R, pieces: ft.pieces, dev: d, devAt: dAt, from: fromTip(to), to: fromTip(from) };
    });
    let devMax = 0, devAt = 0; if (!teeth) for (const g of segs) if (g.dev > devMax) { devMax = g.dev; devAt = g.devAt; }
    const arcs = teeth ? [] : segs.filter((g) => g.type === 'arc');
    const kind = teeth ? 'teeth' : arcs.length === 0 ? 'straight' : arcs.length === 1 ? 'arc' : arcs.length === 2 ? 'arcs2' : 'arcsN';
    return { kind, segs: teeth ? [] : segs, arcs, teeth, toothDepth, dev: devMax, devAt, length: L };
  }
  B.inspect = function () {
    measure();
    const km = NZ >> 1;
    // która strona jest krawędzią: cieńsza (średnia grubość skrajnych kolumn)
    let h0 = 0, h1 = 0; for (let i = 0; i < NX; i++) { h0 += geo.zt[cid(i, 0)] - geo.zb[cid(i, 0)]; h1 += geo.zt[cid(i, NY - 1)] - geo.zb[cid(i, NY - 1)]; }
    const edgeJ = h1 <= h0 ? NY - 1 : 0, spineJ = NY - 1 - edgeJ;
    const line = (j) => { const p = []; for (let i = 0; i < NX; i++) { const n = id(i, j, km); p.push([pt(n, 0), pt(n, 1)]); } return p; };
    // od sztychu (koniec i = NX − 1): odległość w mm po łuku
    const outline = { spine: outlineSide(line(spineJ), line(edgeJ)), edge: outlineSide(line(edgeJ), line(spineJ)) };
    // płaskość
    const rows = []; for (let i = 0; i < NX; i++) rows.push([[1, geo.sc[i * 3], geo.sc[i * 3 + 1]], geo.sc[i * 3 + 2]]);
    const pl = lsq(rows, 3) || [0, 0, 0]; let bow = 0, bowAt = 0, tmin = Infinity, tmax = -Infinity;
    for (let i = 0; i < NX; i++) {
      const d = Math.abs(geo.sc[i * 3 + 2] - (pl[0] + pl[1] * geo.sc[i * 3] + pl[2] * geo.sc[i * 3 + 1])); if (d > bow) { bow = d; bowAt = i; }
      const a = id(i, 0, km), b = id(i, NY - 1, km), tilt = Math.atan2(pt(b, 2) - pt(a, 2), Math.hypot(pt(b, 0) - pt(a, 0), pt(b, 1) - pt(a, 1))) * 180 / Math.PI;
      if (i > 3 && i < NX - 4) { tmin = Math.min(tmin, tilt); tmax = Math.max(tmax, tilt); }
    }
    const Sx = []; { let s = 0; Sx.push(0); for (let i = 1; i < NX; i++) { s += Math.hypot(geo.sc[i * 3] - geo.sc[i * 3 - 3], geo.sc[i * 3 + 1] - geo.sc[i * 3 - 2]); Sx.push(s); } }
    const fromTip = (i) => Sx[NX - 1] - Sx[i];
    // wgłębienia
    let dent = 0, dentAt = 0, dentFace = 'top';
    for (const [k, sgn, face] of [[NZ - 1, 1, 'top'], [0, -1, 'bottom']]) {
      const ns = []; for (let i = 0; i < NX; i++) for (let j = 0; j < NY; j++) ns.push([id(i, j, k), i]);
      for (const [n, i] of ns) {
        if (i < 2 || i > NX - 3) continue;
        const r6 = [];
        for (const [m] of ns) { if (m === n) continue; const dx = pt(m, 0) - pt(n, 0), dy = pt(m, 1) - pt(n, 1); if (dx * dx + dy * dy > 0.008 * 0.008) continue; r6.push([[1, dx, dy, dx * dx, dx * dy, dy * dy], pt(m, 2)]); }
        if (r6.length < 9) continue;
        const c = lsq(r6, 6); if (!c) continue;
        const d = (c[0] - pt(n, 2)) * sgn;   // dodatnie = materiał poniżej gładkiej powierzchni (wgłębienie)
        if (d > dent) { dent = d; dentAt = fromTip(i); dentFace = face; }
      }
    }
    // ostrze
    const aT = [], aB = [], te = []; let crack = 0, hv = 0, nh = 0;
    const s0 = Math.max(2, Math.round(0.005 / Math.max(1e-4, Sx[NX - 1] / (NX - 1))));
    for (let i = s0; i < NX - s0; i++) {
      // brzeg przekroju (u w stronę krawędzi, v); od czubka (największe u) w obie strony wzdłuż płaszczyzny skosu: punkty,
      // dopóki kierunek brzegu nie odchyli się o więcej niż 2° (koniec skosu); płaski czubek (grubość krawędzi) pominięty
      const F = frame(i), sg = edgeJ === NY - 1 ? 1 : -1, poly = [];
      const add = (j, k) => { const n = id(i, j, k), dx = pt(n, 0) - F.cx, dy = pt(n, 1) - F.cy; poly.push([sg * (dx * F.ux + dy * F.uy), pt(n, 2)]); };
      for (let j = 0; j < NY; j++) add(j, 0); for (let k = 1; k < NZ; k++) add(NY - 1, k); for (let j = NY - 2; j >= 0; j--) add(j, NZ - 1); for (let k = NZ - 2; k >= 1; k--) add(0, k);
      const np = poly.length; let ia = 0; for (let q = 1; q < np; q++) if (poly[q][0] > poly[ia][0] + 1e-9) ia = q;
      const umax = poly[ia][0], vmid = (Math.min(...poly.map((q) => q[1])) + Math.max(...poly.map((q) => q[1]))) / 2;
      const facet = (dir) => {
        const pts = []; let prev = null, sl0 = null;
        for (let st = 0; st < np; st++) {
          const P = poly[(ia + dir * st + np * 4) % np];
          if (umax - P[0] < 5e-5) { prev = P; continue; }   // płaski czubek
          if (!prev) { prev = P; continue; }
          const sl = Math.atan2(P[1] - prev[1], P[0] - prev[0]);
          if (sl0 === null) { sl0 = sl; pts.push(prev, P); prev = P; continue; }
          let dd = Math.abs(sl - sl0); if (dd > Math.PI) dd = 2 * Math.PI - dd; if (dd > 2 * Math.PI / 180) break;
          pts.push(P); prev = P;
        }
        return pts.length >= 2 ? pts : null;
      };
      const f1 = facet(1), f2 = facet(-1); if (!f1 || !f2) continue;
      // która ściana skosu jest górna
      const mv = (f) => f.reduce((p, q) => p + q[1], 0) / f.length, [ft, fb] = mv(f1) >= mv(f2) ? [f1, f2] : [f2, f1]; void vmid;
      const line = (f) => { const A = f[0], Bq = f[f.length - 1], du = A[0] - Bq[0], dv = A[1] - Bq[1]; return { ang: Math.atan2(Math.abs(dv), Math.abs(du)) * 180 / Math.PI, at: (u) => A[1] + (Math.abs(du) > 1e-12 ? dv / du * (u - A[0]) : 0) }; };
      const lt = line(ft), lb = line(fb);
      aT.push(lt.ang); aB.push(lb.ang); te.push(Math.abs(lt.at(umax) - lb.at(umax)));
      const c = cid(i, edgeJ); crack = Math.max(crack, col.crack[c]); hv += B.hardness(c); nh++;
    }
    const st3 = (a) => (a.length ? { mean: a.reduce((p, q) => p + q, 0) / a.length, min: Math.min(...a), max: Math.max(...a) } : null);
    return {
      length: Sx[NX - 1], edgeSide: edgeJ === NY - 1 ? 1 : -1,
      outline,
      flat: { bow, at: fromTip(bowAt), twist: tmax > tmin ? tmax - tmin : 0 },
      dents: { depth: dent, at: dentAt, face: dentFace },
      blade: { top: st3(aT), bottom: st3(aB), te: st3(te), crack, hrc: nh ? hv2hrc(hv / nh) : null, hv: nh ? hv / nh : null, thick: median(Array.from({ length: NC }, (_, c) => geo.H[c])) },
    };
  };
}
