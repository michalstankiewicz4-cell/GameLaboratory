// ForgeKit — kęs (pakiet warstw stali): siatka węzłów materiału (opis Lagrange'a), ciepło, kucie młotem, zgrzewanie,
// cięcie i składanie, skręcanie, szlif, hartowanie, odpuszczanie. Bez Three.js i bez DOM.
//
// Siatka NX × NY × NZ węzłów; węzeł (i, j, k): x — wzdłuż kęsa, y — szerokość, z — grubość (układ kęsa). Każdy węzeł
// niesie położenie i współrzędną materiału w ∈ [0, 1) — miejsce w stosie warstw (po złożeniach: zob. decodeW). Wzór
// damastu to warstwice w: kucie, skręcanie i szlif zmieniają tylko położenia, nie w.
// Ciepło i struktura — na kolumnę (i, j) przez grubość (liczba Biota mała: Bi = h·g/2/k ≈ 0,1 w ogniu i na powietrzu).
//
//   createBillet({ steels, stack, L, W, NX, NY, NZ, T0 }) → billet
//     steels — [{ comp, name }], stack — [{ s: indeks stali, t: grubość [m] }] od dołu
//   billet.step(dt, env)  — env(col) → { Tg, h, Trad, contact } (gaz, współczynnik przejmowania, temperatura promieniowania,
//                            styk spodu z kowadłem [W/(m²K)])
//   billet.blow(hit)       — uderzenie młotem (opis: billet/blow.js) → raport
//   billet.stackCut(k)     — przetnij na k części i złóż jedna na drugiej
//   billet.twist(x0, x1, turns), billet.grind(t), billet.etch(minutes), billet.flux()
//   billet.stats()         — wymiary, masa, temperatury, struktura, twardość
// Czynności są w częściach billet/ (każda dokłada swoje do billet): heat.js — ciepło i przemiany, blow.js — młot, bend.js — gięcie,
// fold.js — skręcanie i składanie, section.js — przebudowa przekrojów, grind.js — szlif, inspect.js — ocena wyrobu.
import { critical, RHO, hrcMartensite, hvPearlite, HV_AUSTENITE, hrc2hv, hv2hrc, temperDropP, scaleThick, fullComp, ALLOY } from './steel.js';
import { billetHeat } from './billet/heat.js';
import { billetBlow } from './billet/blow.js';
import { billetBend } from './billet/bend.js';
import { billetSection } from './billet/section.js';
import { billetFold } from './billet/fold.js';
import { billetGrind } from './billet/grind.js';
import { billetInspect } from './billet/inspect.js';
import { clamp } from './billet/math.js';

// Odczyt miejsca w pierwotnym stosie: każde złożenie z k części zapisuje w_new = (część + w_old)/k, więc od ostatniego
// złożenia wstecz: część = floor(w·k), w_old = w·k − część. To samo robi shader (js/render/forge/billet-mesh.js).
export function decodeW(w, ops) {
  let s = clamp(w, 0, 0.999999);
  for (let o = ops.length - 1; o >= 1; o--) { const k = ops[o].k; const p = Math.floor(s * k); s = s * k - p; }
  return s;
}

export function createBillet({ steels, stack, L = 0.1, W = 0.038, NX = 96, NY = 9, NZ = 7, T0 = 20 } = {}) {
  // --- stos warstw: granice w, skład średni (węgiel wyrównuje się dyfuzją w sekundy w temperaturze zgrzewania —
  //     Verhoeven i Clark 1998; nikiel, mangan, chrom zostają w swoich warstwach: z nich kontrast po trawieniu) ---
  const H0 = stack.reduce((s, l) => s + l.t, 0);
  const bounds = []; { let a = 0; for (const l of stack) { bounds.push({ s: l.s, w0: a / H0, w1: (a + l.t) / H0 }); a += l.t; } }
  const share = steels.map((_, si) => stack.filter((l) => l.s === si).reduce((s, l) => s + l.t, 0) / H0);
  const comp = {}; for (const k of ALLOY) comp[k] = steels.reduce((s, st, si) => s + share[si] * (fullComp(st.comp)[k] || 0), 0);
  const cr = critical(comp);
  const N = NX * NY * NZ, NC = NX * NY;
  const P = new Float64Array(N * 3), Wm = new Float32Array(N);
  const id = (i, j, k) => (k * NY + j) * NX + i, cid = (i, j) => j * NX + i;
  for (let k = 0; k < NZ; k++) for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) {
    const n = id(i, j, k); P[n * 3] = (i / (NX - 1) - 0.5) * L; P[n * 3 + 1] = (j / (NY - 1) - 0.5) * W; P[n * 3 + 2] = k / (NZ - 1) * H0; Wm[n] = k / (NZ - 1) * 0.999999;
  }
  // stan kolumn
  const col = {
    T: new Float64Array(NC).fill(T0),
    a: new Float32Array(NC), m: new Float32Array(NC), p: new Float32Array(NC).fill(1),   // austenit, martenzyt, perlit (z ferrytem lub cementytem)
    aM: new Float32Array(NC),          // część austenitu, która po przejściu przez 700→500 °C jest „za szybka” na perlit (zostanie martenzytem poniżej Ms)
    t700: new Float64Array(NC).fill(-1), rateP: new Float32Array(NC).fill(0.05), rateQ: new Float32Array(NC),
    Tmin: new Float32Array(NC).fill(1e9), P: new Float32Array(NC),   // najniższa temperatura od przejścia przez Ms; parametr odpuszczania martenzytu
    mO: new Float32Array(NC).fill(1e-5),   // zgorzelina: tlen [g/cm²]
    loss: new Float32Array(NC),          // ubytek stali na zgorzelinę [m grubości, obie strony]
    film: new Float32Array(NC),          // barwa nalotowa: grubość tlenku [nm] (na szlifie)
    weld: new Float32Array(NC),          // zgrzanie najnowszych styków warstw 0…1
    crack: new Float32Array(NC), burnt: new Float32Array(NC), ground: new Uint8Array(NC),
    eps: new Float32Array(NC),           // odkształcenie od ostatniego wyżarzenia (do krzywej umocnienia w Shidzie)
    mPool: new Float32Array(NC),         // martenzyt już powstały w tym hartowaniu (do Koistinena–Marburgera)
  };
  const B = {
    NX, NY, NZ, N, NC, P, W: Wm, col, comp, cr, steels, stack, bounds, ops: [{ k: 1, weld: 0 }], fluxOn: false, time: 0, etchMin: 0, rev: 0, layers: stack.length,
    id, cid, events: [],
  };

  /* ---------------- geometria kolumn ---------------- */
  const geo = { cx: new Float64Array(NC), cy: new Float64Array(NC), cz: new Float64Array(NC), zb: new Float64Array(NC), zt: new Float64Array(NC), H: new Float64Array(NC),
    dx: new Float64Array(NC), dy: new Float64Array(NC), A: new Float64Array(NC), V: new Float64Array(NC), As: new Float64Array(NC),
    sc: new Float64Array(NX * 3), st: new Float64Array(NX * 3) };   // środki i styczne przekrojów
  const pt = (n, a) => P[n * 3 + a];
  function measure() {
    for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) {
      const c = cid(i, j); let H = 0, sx = 0, sy = 0, sz = 0;
      for (let k = 0; k < NZ; k++) { const n = id(i, j, k); sx += pt(n, 0); sy += pt(n, 1); sz += pt(n, 2); if (k) { const q = id(i, j, k - 1); H += Math.hypot(pt(n, 0) - pt(q, 0), pt(n, 1) - pt(q, 1), pt(n, 2) - pt(q, 2)); } }
      geo.cx[c] = sx / NZ; geo.cy[c] = sy / NZ; geo.cz[c] = sz / NZ; geo.H[c] = Math.max(1e-4, H);
      geo.zb[c] = pt(id(i, j, 0), 2); geo.zt[c] = pt(id(i, j, NZ - 1), 2);
    }
    // szerokości komórek dualnych (połowa odległości do sąsiadów)
    for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) {
      const c = cid(i, j), d = (a, b) => Math.hypot(geo.cx[a] - geo.cx[b], geo.cy[a] - geo.cy[b], geo.cz[a] - geo.cz[b]);
      geo.dx[c] = ((i > 0 ? d(c, cid(i - 1, j)) : 0) + (i < NX - 1 ? d(c, cid(i + 1, j)) : 0)) / 2;
      geo.dy[c] = ((j > 0 ? d(c, cid(i, j - 1)) : 0) + (j < NY - 1 ? d(c, cid(i, j + 1)) : 0)) / 2;
      geo.A[c] = geo.dx[c] * geo.dy[c];
    }
    // objętość kolumny: pole jej części przekroju razy połowa odległości do sąsiednich przekrojów. Przekrój i: środek
    // (średnia węzłów), styczna (kierunek od przekroju i − 1 do i + 1); pole czworokąta siatki przekroju — rzut jego
    // wektora pola (½·przekątna × przekątna) na styczną. Poprawne dla kęsa prostego, skręconego (romb), po szlifie
    // i zgiętego (przekroje obrócone na łuku).
    // As — pole przekroju przypadające na kolumnę (rzut na styczną). Środek przekroju: środek ciężkości jego pola (nie średnia węzłów — ta zależy od rozkładu węzłów, który po przebudowie
    // przekroju jest w każdym przekroju inny, i oś kęsa zygzakowała). Dwa przebiegi: styczna ze średnich węzłów, pola
    // i ich środki, potem styczna ze środków pól.
    const sc = geo.sc, st = geo.st;
    for (let i = 0; i < NX; i++) { let x = 0, y = 0, z = 0; for (let j = 0; j < NY; j++) for (let k = 0; k < NZ; k++) { const n = id(i, j, k); x += pt(n, 0); y += pt(n, 1); z += pt(n, 2); } const q = NY * NZ; sc[i * 3] = x / q; sc[i * 3 + 1] = y / q; sc[i * 3 + 2] = z / q; }
    const tangents = () => {
      for (let i = 0; i < NX; i++) {
        const a = Math.max(0, i - 1), b = Math.min(NX - 1, i + 1);
        let tx = sc[b * 3] - sc[a * 3], ty = sc[b * 3 + 1] - sc[a * 3 + 1], tz = sc[b * 3 + 2] - sc[a * 3 + 2]; const tl = Math.hypot(tx, ty, tz) || 1;
        st[i * 3] = tx / tl; st[i * 3 + 1] = ty / tl; st[i * 3 + 2] = tz / tl;
      }
    };
    // pola czworokątów przekroju (rzut wektora pola na styczną) → As kolumn; środek ciężkości pola przekroju
    const areas = (setCentroid) => {
      for (let i = 0; i < NX; i++) {
        const tx = st[i * 3], ty = st[i * 3 + 1], tz = st[i * 3 + 2]; let A = 0, cx = 0, cy = 0, cz = 0;
        for (let j = 0; j < NY; j++) geo.As[cid(i, j)] = 0;
        for (let j = 0; j < NY - 1; j++) for (let k = 0; k < NZ - 1; k++) {
          const n0 = id(i, j, k), n1 = id(i, j + 1, k), n2 = id(i, j + 1, k + 1), n3 = id(i, j, k + 1);
          const p = [pt(n2, 0) - pt(n0, 0), pt(n2, 1) - pt(n0, 1), pt(n2, 2) - pt(n0, 2)], q = [pt(n3, 0) - pt(n1, 0), pt(n3, 1) - pt(n1, 1), pt(n3, 2) - pt(n1, 2)];
          const ar = Math.abs((p[1] * q[2] - p[2] * q[1]) * tx + (p[2] * q[0] - p[0] * q[2]) * ty + (p[0] * q[1] - p[1] * q[0]) * tz) / 2;
          geo.As[cid(i, j)] += ar / 2; geo.As[cid(i, j + 1)] += ar / 2;
          A += ar; for (const n of [n0, n1, n2, n3]) { cx += ar / 4 * pt(n, 0); cy += ar / 4 * pt(n, 1); cz += ar / 4 * pt(n, 2); }
        }
        if (setCentroid && A > 0) { sc[i * 3] = cx / A; sc[i * 3 + 1] = cy / A; sc[i * 3 + 2] = cz / A; }
      }
    };
    tangents(); areas(true); tangents(); areas(false);
    // objętość kolumn wprost z komórek siatki: każdy sześcian siatki na 6 czworościanów wokół przekątnej (0,0,0)–(1,1,1),
    // po ćwierci do czterech kolumn, które go dotykają — dokładne dla każdego kształtu (prosty, skręcony, zgięty, złożony)
    geo.V.fill(0);
    const OFF = [[0, 0, 0], [1, 0, 0], [1, 1, 0], [0, 1, 0], [0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]];
    const TETS = [[1, 2], [2, 3], [3, 7], [7, 4], [4, 5], [5, 1]];
    const c8 = new Array(8);
    for (let i = 0; i < NX - 1; i++) for (let j = 0; j < NY - 1; j++) {
      let Vij = 0;
      for (let k = 0; k < NZ - 1; k++) {
        for (let q = 0; q < 8; q++) c8[q] = id(i + OFF[q][0], j + OFF[q][1], k + OFF[q][2]);
        const a = c8[0], d = c8[6], ax = pt(a, 0), ay = pt(a, 1), az = pt(a, 2), dx = pt(d, 0) - ax, dy = pt(d, 1) - ay, dz = pt(d, 2) - az;
        for (const [m, n] of TETS) {
          const bx = pt(c8[m], 0) - ax, by = pt(c8[m], 1) - ay, bz = pt(c8[m], 2) - az, cx = pt(c8[n], 0) - ax, cy = pt(c8[n], 1) - ay, cz = pt(c8[n], 2) - az;
          Vij += (bx * (cy * dz - cz * dy) - by * (cx * dz - cz * dx) + bz * (cx * dy - cy * dx)) / 6;
        }
      }
      const v = Math.abs(Vij) / 4;
      geo.V[cid(i, j)] += v; geo.V[cid(i + 1, j)] += v; geo.V[cid(i, j + 1)] += v; geo.V[cid(i + 1, j + 1)] += v;
    }
  }
  measure();
  B.geo = geo; B.measure = measure;
  billetHeat({ NC, NX, NY, col, B, geo, comp, cr });
  billetBlow({ NX, NY, NZ, comp, cr, N, NC, P, id, col, B, geo, measure });
  billetBend({ NX, NY, NZ, comp, cr, NC, P, id, cid, col, B, geo, measure });
  const { regrid, GB, frame } = billetSection({ B, geo, NY, NZ, Wm, id, pt, NX, N, NC, P, cid, col, measure });
  billetFold({ NX, NY, NZ, N, P, id, cid, col, B, geo, pt, measure, NC, Wm, regrid });
  const { median } = billetGrind({ NX, NY, NZ, id, pt, NC, geo, B, N, P, measure, regrid, Wm, cid, col, GB });
  billetInspect({ NX, NY, NZ, NC, id, cid, col, B, geo, pt, measure, frame, median });
  B.etch = function (minutes) { B.etchMin += minutes; B.rev++; };
  B.flux = function () { B.fluxOn = true; };

  /* ---------------- statystyki ---------------- */
  B.hardness = function (c) {
    const hvM = hrc2hv(hrcMartensite(comp.C) - temperDropP(comp.C, col.P[c]));
    const hvP = hvPearlite(comp, col.rateP[c] || 0.05);
    // austenit szczątkowy po hartowaniu (poniżej Ms) liczy się razem z martenzytem: pułap 66 HRC już go uwzględnia
    const ra = col.Tmin[c] < cr.Ms ? col.aM[c] : 0, mEff = col.m[c] + ra, aSoft = col.a[c] - ra;
    const sum = mEff + col.p[c] + aSoft || 1;
    return (mEff * hvM + col.p[c] * hvP + aSoft * HV_AUSTENITE) / sum;
  };
  B.stats = function () {
    let xmin = Infinity, xmax = -Infinity, ymin = Infinity, ymax = -Infinity, zmin = Infinity, zmax = -Infinity;
    for (let n = 0; n < N; n++) { const x = pt(n, 0), y = pt(n, 1), z = pt(n, 2); if (x < xmin) xmin = x; if (x > xmax) xmax = x; if (y < ymin) ymin = y; if (y > ymax) ymax = y; if (z < zmin) zmin = z; if (z > zmax) zmax = z; }
    let V = 0, Tmin = Infinity, Tmax = -Infinity, Tsum = 0, a = 0, m = 0, p = 0, w = 0, crack = 0, burnt = 0, loss = 0, hv = 0, hvMin = Infinity, hvMax = 0, mO = 0;
    for (let c = 0; c < NC; c++) {
      const v = geo.V[c]; V += v; Tsum += col.T[c] * v; Tmin = Math.min(Tmin, col.T[c]); Tmax = Math.max(Tmax, col.T[c]);
      a += col.a[c] * v; m += col.m[c] * v; p += col.p[c] * v; w += col.weld[c] * v; crack = Math.max(crack, col.crack[c]); burnt = Math.max(burnt, col.burnt[c]); loss += col.loss[c] * geo.A[c] * RHO; mO += col.mO[c] * v;
      const h = B.hardness(c); hv += h * v; hvMin = Math.min(hvMin, h); hvMax = Math.max(hvMax, h);
    }
    const mass = V * RHO;
    const hs = []; for (let c = 0; c < NC; c++) hs.push(geo.H[c]); hs.sort((a, b) => a - b);   // długość kolumny (dodatnia także dla kęsa skręconego o pół obrotu)
    return { L: xmax - xmin, W: ymax - ymin, H: zmax - zmin, Hmed: hs[hs.length >> 1], V, mass, loss, Tavg: Tsum / V, Tmin, Tmax, a: a / V, m: m / V, p: p / V, weld: w / V, crack, burnt, layers: B.layers,
      hv: hv / V, hvMin, hvMax, hrc: hv2hrc(hv / V), hrcMax: hv2hrc(hvMax), hrcMin: hv2hrc(hvMin), scale: scaleThick(mO / V), ops: B.ops.map((o) => o.k), weldOld: B.ops.slice(0, -1).map((o) => o.weld) };
  };
  return B;
}
