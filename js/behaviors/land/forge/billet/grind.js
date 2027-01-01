// ForgeKit — kęs: szlifierka (billet.grind i szlify boków, ostrza, końców)

import { clamp } from './math.js';

export function billetGrind({ NX, NY, NZ, id, pt, NC, geo, B, N, P, measure, regrid, Wm, cid, col, GB }) {
  /* ---------------- szlif, trawienie, topnik ---------------- */
  // Szlifierka taśmowa: płaska podpora (platen) albo kółko kontaktowe, kęs zimny. Każdy szlif to płaszczyzna (albo kilka)
  // w układzie przekroju: materiał po drugiej stronie znika, siatka przekrojów przebudowana (regrid). Zgorzelina i barwy
  // nalotowe znikają tylko na szlifowanych ścianach.
  const NONE = { kept: 0, cut: 0 };
  const median = (arr) => { const a = arr.slice().sort((p, q) => p - q); return a[a.length >> 1]; };
  const secV = () => { const top = [], bot = []; for (let i = 0; i < NX; i++) { let a = -Infinity, b = Infinity; for (let j = 0; j < NY; j++) { a = Math.max(a, pt(id(i, j, NZ - 1), 2)); b = Math.min(b, pt(id(i, j, 0), 2)); } top.push(a); bot.push(b); } return { top, bot }; };
  // wynik szlifu: done — 'full' | 'partial' (kept przekrojów zostało, bo szlif zabrałby je całe) | 'none' (kęs bez zmian), removed — ubytek objętości [m³]
  const volume = () => { let v = 0; for (let c = 0; c < NC; c++) v += geo.V[c]; return v; };
  const after = (r, { kept, cut }, v0) => { if (cut) { B.twisted = false; B.etchMin = 0; } return { ...r, kept, cut, done: !cut ? 'none' : kept ? 'partial' : 'full', removed: cut ? Math.max(0, v0 - volume()) : 0 }; };
  // obie strony płasko do grubości t; środek pasa: mediana środków kolumn (grube, nieprzekute końce nie przesuwają go)
  B.grind = function (t) {
    const mids = [], hs = []; for (let c = 0; c < NC; c++) { mids.push((geo.zb[c] + geo.zt[c]) / 2); hs.push(geo.H[c]); }
    const zc = median(mids), tt = Math.max(5e-4, Math.min(t, Math.max(...hs))), v0 = volume();
    const r = regrid(() => [[0, 1, zc + tt / 2], [0, -1, -(zc - tt / 2)]]);
    if (r.cut) { let z0 = Infinity; for (let n = 0; n < N; n++) z0 = Math.min(z0, pt(n, 2)); for (let n = 0; n < N; n++) P[n * 3 + 2] -= z0; measure(); B.rev++; }
    return after({ t: tt }, r, v0);
  };
  // jedna strona płasko: zdejmij d z wierzchu albo spodu. Płaszczyzna podpory równoległa do głowni, d od typowego
  // poziomu ściany (mediana przekrojów — szacunek: kęs dociśnięty do podpory całą głownią); wyższe miejsca szlifują się
  // bardziej, wgłębienia mniej albo wcale.
  B.grindFace = function (side, d) {
    const v0 = volume(), v = secV(), r = !(d > 0) ? NONE : side === 'bottom' ? regrid(() => [[0, -1, -(median(v.bot) + d)]]) : regrid(() => [[0, 1, median(v.top) - d]]);
    return after({ d }, r, v0);
  };
  // bok (krawędź głowni): zdejmij d z boku +u (side > 0, ściana j = NY − 1) albo −u; na kółku kontaktowym — szlif idzie
  // po łuku profilu (płaszczyzna liczona w każdym przekroju od jego krawędzi)
  B.grindSide = function (side, d) {
    const v0 = volume(), r = !(d > 0) ? NONE : regrid((s) => (side > 0 ? [[1, 0, s.umax - d]] : [[-1, 0, -(s.umin + d)]]));
    return after({ d }, r, v0);
  };
  // ostrze (skos) w przyrządzie kątowym: kąt α na stronę względem płaszczyzny środkowej głowni, grubość krawędzi te.
  // W każdym przekroju: wierzch v − vc ≤ te/2 + (uE − u)·tg α, spód vc − v ≤ te/2 + (uE − u)·tg α (u liczone w stronę
  // krawędzi side), vc — środek grubości przekroju, uE — krawędź przekroju. Wysokość skosu wynika z grubości:
  // (g − te)/(2·tg α); kąt zawarty 2α. faces: 'both' | 'top' | 'bottom' (szlif jednostronny).
  B.grindBevel = function ({ side = 1, angle = 20, te = 5e-4, faces = 'both' } = {}) {
    const ta = Math.tan(clamp(angle, 3, 45) * Math.PI / 180), sg = side > 0 ? 1 : -1; let hsum = 0, nh = 0; const v0 = volume();
    const r = regrid((s) => {
      const uE = sg > 0 ? s.umax : -s.umin, vc = (s.vmin + s.vmax) / 2, hp = [];
      if (faces !== 'bottom') hp.push([sg * ta, 1, vc + te / 2 + uE * ta]);
      if (faces !== 'top') hp.push([sg * ta, -1, -vc + te / 2 + uE * ta]);
      const g = faces === 'both' ? (s.vmax - s.vmin - te) / 2 : (s.vmax - s.vmin - te); hsum += Math.min(s.umax - s.umin, Math.max(0, g) / ta); nh++;
      return hp;
    });
    return after({ angle, te, faces, height: nh ? hsum / nh : 0 }, r, v0);
  };
  // koniec: zdejmij d z końca (end > 0 — koniec i = NX − 1, czyli sztych; end < 0 — koniec przy kleszczach) prostopadle
  // do osi; przekroje rozłożone na nowo równo po długości osi (środki przekrojów)
  B.grindEnd = function (end, d) {
    const S = [0]; for (let i = 1; i < NX; i++) S.push(S[i - 1] + Math.hypot(geo.sc[i * 3] - geo.sc[i * 3 - 3], geo.sc[i * 3 + 1] - geo.sc[i * 3 - 2], geo.sc[i * 3 + 2] - geo.sc[i * 3 - 1]));
    const Lt = S[NX - 1], dd = clamp(d, 0, Math.max(0, Lt - 0.02)), v0 = volume(); if (!(dd > 0)) return after({ d: 0 }, NONE, v0);   // krótszego niż 20 mm nie ma już z czego szlifować
    const a = end > 0 ? 0 : dd, b = end > 0 ? Lt - dd : Lt;
    const P2 = new Float64Array(N * 3), W2 = new Float32Array(N), near = new Int32Array(NX);
    for (let i = 0; i < NX; i++) {
      const sx = a + (b - a) * i / (NX - 1); let q = 0; while (q < NX - 2 && S[q + 1] < sx) q++;
      const f = clamp((sx - S[q]) / Math.max(1e-12, S[q + 1] - S[q]), 0, 1); near[i] = f < 0.5 ? q : q + 1;
      for (let j = 0; j < NY; j++) for (let k = 0; k < NZ; k++) {
        const n = id(i, j, k), n0 = id(q, j, k), n1 = id(q + 1, j, k);
        for (let ax = 0; ax < 3; ax++) P2[n * 3 + ax] = pt(n0, ax) * (1 - f) + pt(n1, ax) * f;
        W2[n] = Wm[n0] * (1 - f) + Wm[n1] * f;
      }
    }
    for (const k of Object.keys(col)) { const o = col[k].slice(); for (let i = 0; i < NX; i++) for (let j = 0; j < NY; j++) col[k][cid(i, j)] = o[cid(near[i], j)]; }
    const ie = end > 0 ? NX - 1 : 0; for (let j = 0; j < NY; j++) { const c = cid(ie, j); col.ground[c] |= end > 0 ? GB.end1 : GB.end0; col.mO[c] = 1e-5; col.film[c] = 0; }
    P.set(P2); Wm.set(W2); measure(); B.rev++;
    return after({ d: dd }, { kept: 0, cut: NX }, v0);
  };

  return { median };
}
