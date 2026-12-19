// Wychwyt kotwicowy szwajcarski z balansem i sprężyną włosową — fizyka w płaszczyźnie mechanizmu (środowisko ląd).
// Trzy ciała na stałych osiach: koło wychwytowe (kąt θ wokół E, z całą przekładnią zredukowaną na jego oś i momentem
// sprężyny napędowej), kotwica (kąt φ wokół A) i balans (kąt β wokół B, moment sprężyny włosowej −k·β, tłumienie z dobroci Q).
// Kontakty — prawdziwe kształty jako wielokąty wypukłe: zęby koła z paletami z rubinu (płaszczyzna spoczynkowa z kątem
// przyciągania, płaszczyzna impulsowa), kołek impulsowy balansu z rogami widełek kotwicy, kotwica z kołkami
// ograniczającymi. Wiązania jednostronne: impulsy sekwencyjne (kilka przebiegów na podkrok — kotwica jest lekka między
// ciężkim kołem a ciężkim balansem), uderzenie niesprężyste, tarcie Coulomba, rzut położeń z głębokości po kroku.
// Spoczynek: gdy koło stoi na palecie, kotwica leży na kołku, a kołek balansu jest daleko od widełek, liczy się sam balans
// (jak usypianie brył w silnikach fizyki) — budzi się, gdy kołek wraca do widełek.
// Nic nie jest ustawiane warunkiem: kotwica stoi, bo ząb opiera się o paletę, a przyciąganie dociska ją do kołka;
// balans dostaje impuls, bo ząb pcha pochylnię palety, a widełki pchają kołek.
// Uproszczenia (docs/models/watch.md): zęby ostre (wychwyt angielski — całe podniesienie na paletach; 6497 ma zęby
// klubowe), bez noska bezpieczeństwa i tarczki bezpieczeństwa, ruch tylko w płaszczyźnie.
//   const G = leverGeometry({ Re, EB })       układ kanoniczny: E = (0, 0), A = (0, d), B = (0, EB); metry, radiany
//   const esc = createLeverEscapement(G, { Je, Jp, Jb, k, Q, mu })
//   esc.step(dt, Te)  → state { theta, w, phi, wp, beta, wb, ampl, beats, contact, sleep }  Te — moment na osi koła (< 0)
//   esc.period()      → okres balansu ze średniej ostatnich półwahnięć (s) albo null
export const ENV = ['land'];
const D2R = Math.PI / 180, TAU = Math.PI * 2;
const rot = ([x, y], a) => { const c = Math.cos(a), s = Math.sin(a); return [x * c - y * s, x * s + y * c]; };
const cross = (ax, ay, bx, by) => ax * by - ay * bx;
const ccw = (P) => { let s = 0; for (let i = 0; i < P.length; i++) { const p = P[i], q = P[(i + 1) % P.length]; s += p[0] * q[1] - q[0] * p[1]; } return s > 0 ? P : P.slice().reverse(); };
const circlePoly = (cx, cy, r, n = 14) => Array.from({ length: n }, (_, i) => [cx + r * Math.cos(i * TAU / n), cy + r * Math.sin(i * TAU / n)]);

// geometria (wartości domyślne: proporcje wychwytu szwajcarskiego — palety obejmują 2½ podziałki, styczne zablokowanie,
// spoczynek 1,5° kotwicy, przyciąganie 12°, spadek 1,5° koła, kąt kotwicy ±5,5° do kołków)
export function leverGeometry({ z = 15, Re = 3.17e-3, alphaDeg = 30, dropDeg = 1.5, bankDeg = 5.5, slideDeg = 1, lockDepth = 0.05e-3,
  drawDeg = 12, toothH = 0.85e-3, undercutDeg = 24, stoneLen = 0.75e-3, EB = 8.4e-3, rOverR = 0.25, pinR = 0.15e-3, slotClear = 0.02e-3,
  prongW = 0.25e-3, armW = 0.5e-3, liftDeg = 44 } = {}) {
  const p = TAU / z, alpha = alphaDeg * D2R, d = Re / Math.cos(alpha), A = [0, d], B = [0, EB];
  const bank = bankDeg * D2R, slide = slideDeg * D2R, draw = drawDeg * D2R, drop = dropDeg * D2R;
  const w = Re * (p / 2 - drop);                                    // szerokość palety (styczna) — podniesienie koła + spadek = ½ podziałki
  // ząb 0 (ostry, pochylony do przodu — obrót zgodnie z zegarem, przód po stronie mniejszych kątów): wierzchołek na π/2
  const uc = toothH * Math.tan(undercutDeg * D2R) / Re;
  const tooth = ccw([[0, Re], rot([0, Re - toothH], uc), rot([0, Re - toothH], 0.42 * p)].map(([x, y]) => [x, y]));
  // paleta: równoległobok od narożnika spoczynkowego Lc (najgłębszy) i narożnika końca pochylni Fc, na zewnątrz wzdłuż
  // płaszczyzny spoczynkowej odchylonej o kąt przyciągania; promienie narożników z warunków: spoczynek na kołku (Lc na
  // Re − lockDepth) i koniec impulsu (Fc na Re przy kącie kotwicy końca impulsu)
  function stone(side) {
    const s = side === 'entry' ? 1 : -1, aC = Math.PI / 2 + s * alpha, aL = aC + w / (2 * Re), aF = aC - w / (2 * Re);
    const phiLock = s * bank, phiEnd = -s * (bank - slide);
    const radAt = (a, r, ph) => { const P = [r * Math.cos(a), r * Math.sin(a)], q = rot([P[0] - A[0], P[1] - A[1]], ph); return Math.hypot(q[0] + A[0], q[1] + A[1]); };
    const solve = (a, ph, target) => { let lo = Re - 1.5e-3, hi = Re + 0.5e-3; for (let i = 0; i < 60; i++) { const m = (lo + hi) / 2; if (radAt(a, m, ph) < target) lo = m; else hi = m; } return (lo + hi) / 2; };
    const rL = solve(aL, phiLock, Re - lockDepth), rF = solve(aF, phiEnd, Re);
    const Lc = [rL * Math.cos(aL), rL * Math.sin(aL)], Fc = [rF * Math.cos(aF), rF * Math.sin(aF)];
    // kierunek płaszczyzny spoczynkowej: promień przez Lc odchylony o ±draw — znak, przy którym nacisk zęba dociąga paletę
    // w głąb (moment wokół A: wejściowa +, wyjściowa −)
    let best = null;
    for (const sg of [1, -1]) {
      const u = rot([Math.cos(aL), Math.sin(aL)], sg * draw), n = [-u[1], u[0]];   // normalna płaszczyzny (jedna ze stron)
      const nOut = n[0] * -Math.sin(aL) + n[1] * Math.cos(aL) > 0 ? n : [-n[0], -n[1]];   // na zewnątrz palety — ku nadchodzącym zębom (większe kąty)
      const tq = cross(Lc[0] - A[0], Lc[1] - A[1], -nOut[0], -nOut[1]);
      if (Math.sign(tq) === s && (!best || Math.abs(tq) > Math.abs(best.tq))) best = { u, tq };
    }
    const u = best.u, poly = ccw([Lc, Fc, [Fc[0] + stoneLen * u[0], Fc[1] + stoneLen * u[1]], [Lc[0] + stoneLen * u[0], Lc[1] + stoneLen * u[1]]]);
    return { poly: poly.map(([x, y]) => [x - A[0], y - A[1]]), Lc, Fc, u, aL, aF, phiLock, phiEnd };
  }
  const entry = stone('entry'), exit = stone('exit');
  // widełki: długość R od osi kotwicy do kołka, kołek na promieniu r od osi balansu (R + r = |AB|, r/R ≈ kąt kotwicy / kąt podniesienia)
  // rogi widełek: wewnętrzna ściana szczeliny do wysokości y1, dalej skos na zewnątrz (jak zaokrąglone rogi prawdziwych
  // widełek) — kołek, który po końcu podniesienia idzie po okręgu wokół B, nie może zahaczyć rogu, gdy kotwica leży
  // przy kołku ograniczającym albo jeszcze dojeżdża do niego (ostatni stopień „slide”)
  const AB = EB - d, R = AB / (1 + rOverR), r = AB - R, slotHalf = pinR + slotClear / 2, ch = prongW * 0.9;
  const prongAt = (y1) => [-1, 1].map((sx) => ccw([[sx * slotHalf, R - 0.55e-3], [sx * (slotHalf + prongW), R - 0.55e-3], [sx * (slotHalf + prongW), y1 + ch],
    [sx * (slotHalf + ch), y1 + ch], [sx * slotHalf, y1]]));
  const pinAt = (b) => circlePoly(0, -r, pinR * 1.05, 16).map((q) => { const w2 = rot(q, b); return [w2[0], EB + w2[1] - d]; });   // kołek w układzie osi A
  const clear = (y1) => {
    const P = prongAt(y1), tmp = [];
    for (const sg of [1, -1]) for (const f of [0, 0.5, 1]) {
      const ph = -sg * (bank - f * slide), Pw = P.map((poly) => poly.map((q) => rot(q, ph)));
      for (let b = liftDeg / 2 + 1; b <= 150; b += 1) {
        const pin = pinAt(sg * b * D2R);
        for (const poly of Pw) { tmp.length = 0; contacts(pin, poly, tmp); if (tmp.length) return false; }
      }
    }
    return true;
  };
  let y1 = R + 0.12e-3;
  while (!clear(y1) && y1 > R - 0.3e-3) y1 -= 0.002e-3;
  const tipY = y1 + ch, prongs = prongAt(y1);
  const arm = ccw([[-armW / 2, 0.35e-3], [armW / 2, 0.35e-3], [armW / 2, R - 0.55e-3], [-armW / 2, R - 0.55e-3]]);
  const pin = circlePoly(0, -r, pinR, 12);
  // kołki ograniczające: przy ramieniu kotwicy na promieniu ρ od A, styczne do boku ramienia przy φ = ±bank
  const rho = Math.min(1.6e-3, R * 0.45), pinBR = 0.12e-3, banking = [-1, 1].map((sg) => {
    const ax = rot([0, rho], sg * bank), nn = rot([sg * -1, 0], sg * bank), off = armW / 2 + pinBR;
    return circlePoly(A[0] + ax[0] + nn[0] * off, A[1] + ax[1] + nn[1] * off, pinBR, 10);
  });
  return { tipY, slotY: y1, z, p, Re, d, A, B, w, bank, slide, draw, drop, alpha, tooth, entry, exit, prongs, arm, pin, R, r, pinR, banking, rho, toothH, stoneLen, armW, prongW, lockDepth };
}

// zderzenie wielokątów wypukłych: wierzchołki jednego w drugim (obie strony) → [{ p, n, depth }] — n: kierunek wypychania a z b.
// Ściana: ta, przez którą wierzchołek wszedł (krok wcześniej był po jej zewnętrznej stronie), a z kilku takich najpłytsza;
// sama najpłytsza myli się przy narożniku (ząb schodzący z krawędzi palety), gdzie bywa nią sąsiednia ściana, przez którą
// wierzchołek wcale nie wszedł. ma, mb = { c, w, h } — oś, prędkość kątowa ciała i krok (do położenia sprzed kroku);
// bez nich — sama głębokość
const velAt = (m, x, y) => (m ? [-(y - m.c[1]) * m.w, (x - m.c[0]) * m.w] : [0, 0]);
function contacts(a, b, out, ma, mb) {
  const hh = (ma && ma.h) || (mb && mb.h) || 0;
  const one = (P, Q, sign, mP, mQ) => {
    for (const v of P) {
      let best = Infinity, bn = null, bestX = Infinity, bnX = null, inside = true;
      const vp = velAt(mP, v[0], v[1]), vq = velAt(mQ, v[0], v[1]), px = v[0] - (vp[0] - vq[0]) * hh, py = v[1] - (vp[1] - vq[1]) * hh;
      for (let i = 0; i < Q.length; i++) {
        const q0 = Q[i], q1 = Q[(i + 1) % Q.length], ex = q1[0] - q0[0], ey = q1[1] - q0[1], L = Math.hypot(ex, ey);
        const nx = ey / L, ny = -ex / L, dd = -((v[0] - q0[0]) * nx + (v[1] - q0[1]) * ny);   // normalna zewnętrzna (wielokąt CCW); dd > 0 — w środku
        if (dd <= 0) { inside = false; break; }
        if (dd < best) { best = dd; bn = [nx, ny]; }
        if (hh && -((px - q0[0]) * nx + (py - q0[1]) * ny) <= 0 && dd < bestX) { bestX = dd; bnX = [nx, ny]; }
      }
      if (!inside) continue;
      if (bnX) { best = bestX; bn = bnX; }
      out.push({ p: v, n: [sign * bn[0], sign * bn[1]], depth: best });
    }
  };
  one(a, b, 1, ma, mb); one(b, a, -1, mb, ma);
  return out;
}
const toWorld = (poly, c, ang) => { const cs = Math.cos(ang), sn = Math.sin(ang); return poly.map(([x, y]) => [c[0] + x * cs - y * sn, c[1] + x * sn + y * cs]); };

export function createLeverEscapement(G, { Je, Jp, Jb, k, Q = 300, mu = 0.15, cE = 0, h = 2e-5, beta0, theta0 } = {}) {
  const w0 = Math.sqrt(k / Jb), cB = Jb * w0 / Q;
  const E = [0, 0];
  const bodies = { E: { c: E, J: Je }, P: { c: G.A, J: Jp }, B: { c: G.B, J: Jb }, F: { c: [0, 0], J: Infinity } };
  // stan początkowy: kotwica na kołku po stronie palety wejściowej, ząb tuż przed płaszczyzną spoczynkową, balans ze sprężyną
  // tam, gdzie kołek leży w widełkach (zegarek „w takcie” rusza sam po nakręceniu)
  const st = { theta: 0, w: 0, phi: G.bank, wp: 0, beta: 0, wb: 0, ampl: 0, beats: 0, lastSide: 'entry', contact: null, sleep: false, sleepSide: null, t: 0, peak: 0, lastSign: 0, halfT: [], E: 0 };
  if (theta0 != null) st.theta = theta0;
  else {
    const Lw = rot([G.entry.Lc[0] - G.A[0], G.entry.Lc[1] - G.A[1]], G.bank), a = Math.atan2(Lw[1] + G.A[1], Lw[0] + G.A[0]);
    st.theta = a + 0.004 - Math.PI / 2;                        // ząb 0 tuż za narożnikiem spoczynkowym (od strony nadchodzących zębów)
  }
  st.beta = beta0 != null ? beta0 : -Math.asin(Math.max(-1, Math.min(1, G.R * Math.sin(G.bank) / G.r)));
  const ang = { E: () => st.theta, P: () => st.phi, B: () => st.beta, F: () => 0 };
  const W = { E: 'w', P: 'wp', B: 'wb' }, A_ = { E: 'theta', P: 'phi', B: 'beta' };
  // kontakty jednego podkroku: zebrane raz z położeń, potem kilka przebiegów impulsów prędkości (kotwica jest bardzo lekka
  // między ciężkim kołem a ciężkim balansem — jeden przebieg gubiłby pęd w ciągu zderzeń), na końcu rzut położeń
  const list = [];
  function addContact(a, b, c) {
    const A = bodies[a], Bd = bodies[b], ra = [c.p[0] - A.c[0], c.p[1] - A.c[1]], rb = [c.p[0] - Bd.c[0], c.p[1] - Bd.c[1]], n = c.n, t = [-n[1], n[0]];
    const ia = a === 'F' ? 0 : 1 / A.J, ib = b === 'F' ? 0 : 1 / Bd.J;
    const Ja = cross(ra[0], ra[1], n[0], n[1]), Jb_ = -cross(rb[0], rb[1], n[0], n[1]), ws = Ja * Ja * ia + Jb_ * Jb_ * ib;
    const Jta = cross(ra[0], ra[1], t[0], t[1]), Jtb = -cross(rb[0], rb[1], t[0], t[1]), wt = Jta * Jta * ia + Jtb * Jtb * ib;
    if (ws > 1e-30) list.push({ a, b, ia, ib, Ja, Jb: Jb_, ws, Jta, Jtb, wt, depth: c.depth, Pn: 0, Pt: 0, tag: c.tag });
  }
  const vel = (x) => (x === 'F' ? 0 : st[W[x]]);
  const push = (x, j, P, i) => { if (x !== 'F') st[W[x]] += j * P * i; };
  function solve(hh) {
    for (let it = 0; it < 12; it++) {
      for (const c of list) {
        const vn = c.Ja * vel(c.a) + c.Jb * vel(c.b);
        let dP = -vn / c.ws; const P0 = c.Pn; c.Pn = Math.max(0, P0 + dP); dP = c.Pn - P0;
        push(c.a, c.Ja, dP, c.ia); push(c.b, c.Jb, dP, c.ib);
        if (c.wt > 1e-30) {
          const vt = c.Jta * vel(c.a) + c.Jtb * vel(c.b), lim = mu * c.Pn;
          let dT = -vt / c.wt; const T0 = c.Pt; c.Pt = Math.max(-lim, Math.min(lim, T0 + dT)); dT = c.Pt - T0;
          push(c.a, c.Jta, dT, c.ia); push(c.b, c.Jtb, dT, c.ib);
        }
      }
    }
    void hh;
  }
  function project() {
    for (const c of list) { const lam = c.depth / c.ws; if (c.a !== 'F') st[A_[c.a]] += c.Ja * lam * c.ia; if (c.b !== 'F') st[A_[c.b]] += c.Jb * lam * c.ib; }
  }
  const buf = [];
  function collect() {
    list.length = 0; let side = null;
    // zęby tylko przy paletach: dla każdej palety zęby, których wierzchołek leży w kącie ±¾ podziałki od jej środka
    for (const sd of ['entry', 'exit']) {
      const S = G[sd], poly = toWorld(S.poly, G.A, st.phi), aS = (S.aL + S.aF) / 2;
      const k0 = Math.round((aS - Math.PI / 2 - st.theta) / G.p);   // ząb kk ma wierzchołek na kącie θ + kk·p + π/2
      for (let dk = -1; dk <= 1; dk++) {
        const kk = k0 + dk, a = st.theta + kk * G.p;
        if (Math.abs(a + Math.PI / 2 - aS) > 0.75 * G.p) continue;
        buf.length = 0; contacts(toWorld(G.tooth, E, a), poly, buf, { c: E, w: st.w, h }, { c: G.A, w: st.wp, h });
        for (const c of buf) { c.tag = sd; addContact('E', 'P', c); side = sd; }
      }
    }
    // kołek impulsowy z widełkami (tylko gdy kołek jest blisko szczeliny), kotwica z kołkami ograniczającymi
    if (pinGap() < NEAR) {
      const pin = toWorld(G.pin, G.B, st.beta);
      for (const pr of G.prongs) { buf.length = 0; contacts(pin, toWorld(pr, G.A, st.phi), buf, { c: G.B, w: st.wb, h }, { c: G.A, w: st.wp, h }); for (const c of buf) { c.tag = 'pin'; addContact('B', 'P', c); } }
    }
    const arm = toWorld(G.arm, G.A, st.phi);
    for (const bp of G.banking) { buf.length = 0; contacts(arm, bp, buf, { c: G.A, w: st.wp, h }, null); for (const c of buf) { c.tag = 'bank'; addContact('P', 'F', c); } }
    return side;
  }
  // odległość kołka impulsowego od środka szczeliny widełek; bliżej niż NEAR — kołek może dotknąć widełek
  const NEAR = 0.9e-3, WAKE = 1.0e-3;   // widełki sięgają 0,69 mm od środka szczeliny, kołek ma 0,15 mm
  function pinGap() {
    const pc = rot([0, -G.r], st.beta), sc = rot([0, G.R], st.phi);
    return Math.hypot(G.B[0] + pc[0] - G.A[0] - sc[0], G.B[1] + pc[1] - G.A[1] - sc[1]);
  }
  function substep(hh, Te) {
    // siły: sprężyna włosowa i tłumienie balansu, moment przekładni na kole
    st.wb += hh * (-k * st.beta - cB * st.wb) / Jb;
    // spoczynek (jak uśpienie brył w silnikach fizyki): koło stoi na płaszczyźnie spoczynkowej palety, kotwica leży na kołku
    // ograniczającym, a kołek balansu jest daleko od widełek — siły w równowadze, nic się nie rusza, więc liczy się tylko
    // balans; budzi się, gdy kołek wraca w pobliże widełek
    if (st.sleep) {
      if (pinGap() > WAKE) { st.beta += hh * st.wb; return st.sleepSide; }
      st.sleep = false;
    }
    st.w += hh * (Te - cE * st.w) / Je;
    const side = collect();
    solve(hh);
    st.theta += hh * st.w; st.phi += hh * st.wp; st.beta += hh * st.wb;
    // rzut położeń z nowego położenia (świeże głębokości, nie te sprzed kroku) — inaczej ząb sunący po palecie siedzi w niej
    // stale o mikrometr i przy narożniku palety trafia ją czołem zamiast zejść z krawędzi
    collect(); project();
    if (side && pinGap() > WAKE && Math.abs(st.w) < 2 && Math.abs(st.wp) < 2 && list.some((c) => c.tag === 'bank') && list.some((c) => c.tag === side)) {
      st.sleep = true; st.sleepSide = side; st.w = 0; st.wp = 0;
    }
    return side;
  }
  function step(dt, Te) {
    const n = Math.max(1, Math.ceil(dt / h)), hh = dt / n;
    let side = null;
    for (let s = 0; s < n; s++) {
      const sd = substep(hh, Te); if (sd) side = sd;
      st.t += hh;
      // amplituda: największe |β| w każdym półwahnięciu; półokres — od przejścia przez zero
      const sg = Math.sign(st.beta);
      if (Math.abs(st.beta) > st.peak) st.peak = Math.abs(st.beta);
      if (sg !== 0 && sg !== st.lastSign) { if (st.lastSign !== 0) { st.ampl = st.peak; st.halfT.push(st.t); if (st.halfT.length > 21) st.halfT.shift(); st.beats++; } st.peak = 0; st.lastSign = sg; }
    }
    st.contact = side;
    st.E = 0.5 * Jb * st.wb * st.wb + 0.5 * k * st.beta * st.beta;
    return st;
  }
  // okres balansu ze średniej z ostatnich półwahnięć (s) — do odchyłki chodu
  const period = () => (st.halfT.length < 3 ? null : 2 * (st.halfT[st.halfT.length - 1] - st.halfT[0]) / (st.halfT.length - 1));
  return { step, state: st, geometry: G, w0, cB, period, bodies };
}
