// Chemia roztworów (chem.js) — krok całego naczynia: mieszanie stref, warstwy organiczne, parowanie, zamarzanie i wrzenie. M — naczynie (Mixture),
// St — krok (jak w zone-step.js) i zm — główna strefa, Lyr — warstwy na początku kroku, C — pojemność cieplna (J/K).
import { ENV } from './env.js';
import { K as Kdb } from './substances.js';
import { RG, P0, SPECIES } from './species.js';
import { ETOH, solV, ORG, orgMolV, orgRho, orgKD, orgX, orgP, FUELS, LV_W, psW, psAnt, psE, gammas } from './solvents.js';
import { SAPONIFY, QH } from './reactions.js';
import { zone, addN, mergeInto, solveH, inventory } from './equilibrium.js';

// mieszanie stref
export function mixZones(M, St) {
  const { h, stir, T, bubbling } = St;
  if (M.fresh) {
    M.mixAge += h;
    const tau = 5 / (1 + stir * 12 + bubbling * 6), f = M.fresh, m = M.main, k = Math.min(1, h / tau);
    if (f.V < 0.02 * M.V || M.mixAge > 4 * tau || m.V < 1e-7) { const b = { A: m.inv ? m.inv.A : 0, B: m.inv ? m.inv.B : 0 }, b2 = f.inv || inventory(f); mergeInto(m, f); M.zones.length = 1; solveH(m, T); const a = inventory(m); M.heatJ(Math.max(0, (b.A + b.B + b2.A + b2.B - a.A - a.B) / 2) * QH.NEUT); m.inv = a; }
    else {
      // wymiana: z każdej strefy ułamek k·min(V)/V przechodzi do drugiej
      const dv = k * Math.min(f.V, m.V), fm = dv / m.V, ff = dv / f.V;
      const ib = [m.inv || inventory(m), f.inv || inventory(f)];
      const pm = { ...zone(), V: m.V * fm, n: {}, s: {} }, pf = { ...zone(), V: f.V * ff, n: {}, s: {} };
      for (const q of [[m, pm, fm], [f, pf, ff]]) { const [z, p, x] = q; for (const kk in z.n) { p.n[kk] = z.n[kk] * x; z.n[kk] *= 1 - x; } for (const kk in z.s) { p.s[kk] = z.s[kk] * x; z.s[kk] *= 1 - x; } z.V -= p.V; }
      mergeInto(m, pf); mergeInto(f, pm);
      solveH(m, T); solveH(f, T); const ia = [inventory(m), inventory(f)];
      const w = Math.max(0, (ib[0].A + ib[0].B + ib[1].A + ib[1].B - ia[0].A - ia[0].B - ia[1].A - ia[1].B) / 2);
      M.heatJ(w * QH.NEUT); m.inv = ia[0]; f.inv = ia[1];
    }
  }
}

// warstwy organiczne: podział jodu (K_D) przez granicę faz — szybko w emulsji po wstrząśnięciu, powoli przez
// spokojną granicę; kryształy jodu rozpuszczają się w warstwie (do K_D × rozpuszczalność w wodzie). Emulsja
// rozwarstwia się tym wolniej, im mniejsza różnica gęstości (prędkość wypływania kropel z prawa Stokesa; dla heksanu
// w wodzie kilka–kilkanaście sekund)
export function iodineBetweenLayers(M, St) {
  const { h, stir, T, zm } = St;
  if (M.orgs.length) {
    const ra = M.rhoAq(), drho = Math.max(0.02, Math.min(...M.orgs.map((b) => Math.abs(orgRho(b) - ra))));
    M.emul = Math.max(0, M.emul - h / 8 * drho / 0.345);
    for (const O of M.orgs) {
      const KD = orgKD(O); if (KD <= 0) continue;
      if (zm.V > 1e-8) {
        const tot = (zm.n.I2 || 0) + (O.n.I2 || 0), aq = tot / (1 + KD * O.V / zm.V), k = Math.min(1, (0.004 + 3 * M.emul + stir * 0.05) * h);
        const d = ((zm.n.I2 || 0) - aq) * k; if (Math.abs(d) > 1e-16) { addN(zm.n, 'I2', -d); addN(O.n, 'I2', d); M.ev.react.I2part = (M.ev.react.I2part || 0) + d; }
      }
      const sI = (zm.s.I2 || 0) + (zm.sed.I2 || 0), cap = KD * Kdb('I2(s) -> I2(aq)', T) * O.V - (O.n.I2 || 0);
      if (sI > 0 && cap > 0) { const d = Math.min(sI, cap, sI * Math.min(1, h * (0.05 + 2 * M.emul + stir))); const fs = (zm.s.I2 || 0) / sI; addN(zm.s, 'I2', -d * fs); addN(zm.sed, 'I2', -d * (1 - fs)); addN(O.n, 'I2', d); }
    }
  }
}

// zmydlanie (SAPONIFY): ester z warstwy organicznej z OH⁻ z wody
export function saponify(M, St) {
  const { h, stir, T, TK, react, zm } = St;
  if (M.orgs.length && zm.V > 1e-7 && (zm.oh || 0) > 1e-4) {
    for (const O of M.orgs) for (const [ek, X] of Object.entries(SAPONIFY)) {
      const ne = O.n[ek] || 0; if (ne <= 1e-12) continue;
      const Vt = zm.V + O.V, flat = (M.area0 || 0.003) * 1e-4 / (6 * O.V / 1000), contact = Math.min(1, Math.max(M.emul, stir) + flat);
      const k = X.k60 * Math.exp(-X.Ea / RG * (1 / TK - 1 / 333.15)), r = Math.min(ne, zm.oh * zm.V / X.n * 0.5, k * (ne / Vt) * zm.oh * Vt * contact * h);
      if (r <= 1e-15) continue;
      M.removeOrg(O, ek, r); for (const [pk, f] of Object.entries(X.out)) addN(zm.n, pk, r * f);
      zm.V += r * solV(X.out); St.Qr -= r * X.dH; react(X.key, r); solveH(zm, T);
    }
  }
}

// kwas oleinowy: niezdysocjowany (z mydła i kwasu) wydziela się z wody jako oleista warstwa (szybko — szacunek 1 s);
// kwas oleinowy z warstwy w kontakcie z ługiem przechodzi w mydło (wymiana przez granicę faz jak przy jodzie)
export function oleicAcid(M, St) {
  const { h, stir, T, react, zm } = St;
  if (zm.V > 1e-8) {
    for (const z of M.zones) { const d = (z.hole || 0) * z.V * Math.min(1, h); if (d > 1e-14) { addN(z.n, 'Ole-', -d); M.addOrg('HOle', d); react('oleic', d); solveH(z, T); } }
    for (const O of M.orgs) { const n = O.n.HOle || 0; if (n <= 1e-14 || (zm.oh || 0) < 1e-5) continue; const d = Math.min(n, zm.oh * zm.V * 0.5) * Math.min(1, (0.004 + 3 * M.emul + stir * 0.05) * h); if (d > 1e-15) { M.removeOrg(O, 'HOle', d); addN(zm.n, 'Ole-', d); zm.V += d * SPECIES['Ole-'].vol; solveH(zm, T); } }
  }
}

// rozpuszczalność cieczy organicznych w wodzie (ORG.sw): woda nasyca się do sw·x (x — udział molowy w warstwie);
// nadmiar ponad rozpuszczalność wydziela się jako kropelki (nowa warstwa)
export function dissolveOrganics(M, St) {
  const { h, stir, zm } = St;
  for (const [k, o] of Object.entries(ORG)) {
    if (!o.sw || zm.V <= 1e-8) continue;
    const kk = Math.min(1, (0.004 + 3 * M.emul + stir * 0.05) * h);
    for (const O of M.orgs) { const n = O.n[k] || 0; if (n <= 0) continue; const ceq = o.sw * n / Math.max(1e-12, orgX(O)), d = (ceq - (zm.n[o.aq] || 0) / zm.V) * zm.V * kk; if (d > 0) { const dd = Math.min(d, n); M.removeOrg(O, k, dd); addN(zm.n, o.aq, dd); zm.V += dd * SPECIES[o.aq].vol; } else if (d < 0) { addN(zm.n, o.aq, d); zm.V += d * SPECIES[o.aq].vol; addN(O.n, k, -d); O.V = orgMolV(O); } }
    for (const z of M.zones) { const ex = (z.n[o.aq] || 0) - o.sw * Math.max(0, z.V); if (ex > 1e-12 && !M.orgs.some((O) => O.n[k] > 0)) { const d = ex * Math.min(1, h); addN(z.n, o.aq, -d); z.V -= d * SPECIES[o.aq].vol; M.addOrg(k, d); } }
  }
}

// ciepło: palnik, reakcje, straty (konwekcja), parowanie i wrzenie
export function evaporate(M, St) {
  const { h, heatW, tAir, ev, Lyr } = St;
  const C = M.heatCap(); let Q = heatW * h + St.Qr - 10 * M.area * (M.T - tAir) * h;
  // parowanie z powierzchni: paruje tylko warstwa na wierzchu. Strumień molowy na jednostkę prężności jak dla pary wodnej
  // (1,2·10⁻³ kg/(m²·s·atm)), przeliczony przez (D/D_wody)^(2/3) — dyfuzja par w powietrzu; warstwa organiczna:
  // prężności składników z prawa Raoulta. Woda pod warstwą organiczną nie paruje, a ciecz pod wodą — też nie
  const KW = 1.2e-3 / 0.018015, topO = Lyr.top || (M.V < 1e-7 ? M.orgs[0] : null), covered = !!topO;
  if (topO && M.area0) {
    const P = orgP(topO, M.T);
    for (const k in P) {
      const o = ORG[k], mol = Math.min((topO.n[k] || 0) * 0.9, M.area0 * KW * (o.D / 0.25) ** (2 / 3) * Math.min(1.2 * ENV.P, P[k]) / ENV.P * h);   // dyfuzja par w powietrzu ∝ 1/p
      if (mol > 0) { Q -= mol * o.Lv; M.removeOrg(topO, k, mol); ev.vapor += mol * o.M * 0.3; ev.vapO[k] = (ev.vapO[k] || 0) + mol; M.total['vO' + k] = (M.total['vO' + k] || 0) + mol; }
    }
  }
  const sv = M.solvent(), g = gammas(sv.xe), ps = Math.min(ENV.P, psAnt(M.T)) / ENV.P * (1 - sv.xe) * g.w * (1 - sv.xs);   // strumień ∝ p_s/p (dyfuzja w powietrzu)
  // ev.vapW, vapE, vapO, vapS — cała odparowana masa (do chłodnicy i powietrza); ev.vapor — tylko do obrazu pary
  const evap = covered ? 0 : Math.min(sv.Vw * 0.9, M.area0 ? M.area0 * 1.2e-3 * ps * h : 0); if (evap > 0) { Q -= evap * 2.257e6; M.removeWater(evap); ev.vapor += evap * 0.3; ev.vapW += evap; M.total.vaporW = (M.total.vaporW || 0) + evap; }
  if (sv.nE > 0 && M.area0 && !covered) { const kgE = Math.min(sv.nE * ETOH.M * 0.9, M.area0 * 1.2e-3 * 1.23 * Math.min(1.2 * ENV.P, psE(M.T)) / ENV.P * sv.xe * g.e * (1 - sv.xs) * h), mol = kgE / ETOH.M; if (mol > 0) { Q -= mol * ETOH.Lv; M.removeEtOH(mol); ev.vapor += kgE * 0.3; ev.vapE += mol; M.total.vaporE = (M.total.vaporE || 0) + mol; } }
  // lotne substancje rozpuszczone z powierzchni: ten sam współczynnik wymiany (mol/(s·atm)) co para wodna
  if (!covered && M.area0) Q -= M.volatilize(M.area0 * KW * h / ENV.P, 0, ev);
  M.T += Q / Math.max(1e-6, C); ev.heat += St.Qr;
  St.C = C;
}

// nielotna ciecz palna (olej) nie grzeje się ponad temperaturę samozapłonu: nadmiar ciepła rozkłada ją na gazy palne
// (ciepło zgazowania Lg ≈ 1,5 MJ/kg — szacunek dla ciężkich olejów); gazy idą nad ciecz (płomień, dym)
export function pyrolyse(M, St) {
  const { ev, C } = St;
  for (const O of M.orgs) for (const k in O.n) { const F = FUELS[ORG[k] && ORG[k].fuel]; if (!F || !F.Lg || M.T <= F.ait || O.n[k] <= 0) continue; const mol = Math.min(O.n[k], (M.T - F.ait) * C / (F.Lg * ORG[k].M)); M.T = F.ait; M.removeOrg(O, k, mol); ev.vapO[k] = (ev.vapO[k] || 0) + mol; M.total['vO' + k] = (M.total['vO' + k] || 0) + mol; }
}

// zamarzanie wody i topnienie lodu: temperatura krzepnięcia z aktywności wody (Schröder–van Laar: ln a_w =
// −ΔfusH/R·(1/T − 1/273,15), ΔfusH 6,01 kJ/mol) — sól i etanol ją obniżają; ciepło krzepnięcia 333,6 kJ/kg trzyma
// temperaturę na punkcie krzepnięcia, dopóki jest woda (zamarza, gdy ciepło ucieka przez ścianki); lód jest czystą
// wodą, więc roztwór pod nim się zatęża i krzepnie coraz niżej
export function freeze(M, St) {
  const { ev } = St;
  const tf = M.freezeT(), LF = 333600, sF = M.solvent();
  if (M.T < tf && sF.Vw > 2e-7) { const C2 = M.heatCap(), kg = Math.min(sF.Vw - 1e-7, (tf - M.T) * C2 / LF); if (kg > 0) { M.removeWater(kg); M.ice = (M.ice || 0) + kg; M.T += kg * LF / C2; ev.freeze = true; } }
  else if (M.ice > 0 && M.T > tf) { const C2 = M.heatCap(), kg = Math.min(M.ice, (M.T - tf) * C2 / LF); if (kg > 0) { M.ice -= kg; if (M.ice < 1e-9) M.ice = 0; M.T -= kg * LF / C2; M.main.V += kg; ev.melt = true; } }
}

// wrzenie: ciecze niemieszające się wrzą, gdy suma prężności stykających się warstw osiągnie 1 atm (para nad granicą
// faz — heksan z wodą ok. 62 °C, dichlorometan z wodą ok. 38 °C); woda z etanolem — temperatura pęcherzyka.
// Nadmiar ciepła odparowuje ciecz o składzie pary (udziały = prężności cząstkowe)
export function boil(M, St) {
  const { h, ev, Lyr, C } = St;
  const sB = M.solvent(), aqOn = M.V > 2e-6, k0 = 1 - Math.min(0.999, Math.max(0, sB.xs)), gB = gammas(sB.xe);
  const pAq = (t) => (aqOn ? { w: k0 * (1 - sB.xe) * gB.w * psW(t), e: k0 * sB.xe * gB.e * psE(t) } : { w: 0, e: 0 });
  const sys = M.orgs.length ? [...M.orgs] : aqOn ? [null] : [];   // każda warstwa organiczna styka się z wodą (albo jest sama)
  let best = null;
  for (const O of sys) {
    const Pt = (t) => { const a = pAq(t); let P = a.w + a.e; if (O) { const po = orgP(O, t); for (const k in po) P += po[k]; } return P; };
    if (Pt(400) < ENV.P) continue; let lo = -60, hi = 400; for (let i = 0; i < 46; i++) { const m = (lo + hi) / 2; if (Pt(m) > ENV.P) hi = m; else lo = m; }   // wrze, gdy Σp = ciśnienie pracowni
    const Tb = (lo + hi) / 2; if (!best || Tb < best.Tb) best = { Tb, O };
  }
  if (best && M.T > best.Tb) {
    const ex = (M.T - best.Tb) * C; M.T = best.Tb;
    const a = pAq(best.Tb), po = best.O ? orgP(best.O, best.Tb) : {}; let Lm = a.w * LV_W + a.e * ETOH.Lv, Pt = a.w + a.e;
    for (const k in po) { Lm += po[k] * ORG[k].Lv; Pt += po[k]; }
    const nv = ex / Math.max(1, Lm / Pt), sv2 = M.solvent();
    const nE = Math.min(sv2.nE, nv * a.e / Pt), nW = Math.min(sv2.nW, nv * a.w / Pt), w = Math.min(Math.max(0, sv2.Vw - 1e-6), nW * 0.018015);
    if (nE > 0) { M.removeEtOH(nE); M.total.vaporE = (M.total.vaporE || 0) + nE; }
    if (w > 0) { M.removeWater(w); M.total.vapor += w; M.total.vaporW = (M.total.vaporW || 0) + w; }
    ev.vapor += w + nE * ETOH.M; ev.vapW += w; ev.vapE += nE; if (w > 0 || nE > 0) ev.boil = true;
    let used = w / 0.018015 * LV_W + nE * ETOH.Lv;
    for (const k in po) { const mol = Math.min(best.O.n[k] || 0, nv * po[k] / Pt); if (mol <= 0) continue; used += mol * ORG[k].Lv; M.removeOrg(best.O, k, mol); ev.vapor += mol * ORG[k].M; ev.vapO[k] = (ev.vapO[k] || 0) + mol; M.total['vO' + k] = (M.total['vO' + k] || 0) + mol; ev.boil = true; }
    // gdy zabrakło cieczy do odparowania (np. kropla wody w gorącym oleju), reszta ciepła zostaje w naczyniu
    if (ex - used > 1e-6) M.T += (ex - used) / Math.max(1e-6, M.heatCap());
    // z wrzącej wody lotne substancje uchodzą z parą: na mol pary rozpuszczalnika p_i / (1 atm − Σp_i)
    if (aqOn) { const Qv = M.volatilize(0, w / 0.018015 + nE, ev); if (Qv) M.T -= Qv / C; }
    if (M.V < 2e-6 && aqOn) ev.dried = true;
    // wyrzut (boil-over): woda wrząca pod warstwą organiczną — para musi przejść przez nią i tworzy pianę z cieczy
    // i pary. Pęcherze wypływają z prędkością ok. 0,25 m/s, więc w pianie jest para z czasu H_warstwy/0,25 s; co nie
    // mieści się w naczyniu (wolna objętość nad wodą), wylatuje razem z cieczą organiczną (geometria, bez dopasowania)
    const topB = Lyr.top; if (topB && aqOn && w > 0 && M.Vmax > 0) {
      const Vs = w / 0.018015 * RG * (best.Tb + 273.15) / (P0 * ENV.P) * 1000, Ht = topB.V / 1000 / Math.max(1e-6, M.area0 || 1e-3), held = Math.min(Vs, Vs / h * Ht / 0.25);   // L
      const free = M.Vmax - M.V - topB.V, over = topB.V + held - free;
      if (over > 0) { const f = Math.min(1, over / (topB.V + held)), out = { V: topB.V * f, n: {}, T: M.T }; for (const k in topB.n) { out.n[k] = topB.n[k] * f; topB.n[k] *= 1 - f; } topB.V *= 1 - f; M.orgs = M.orgs.filter((b) => b.V > 1e-9); ev.eject = ev.eject ? { ...ev.eject, V: ev.eject.V + out.V } : out; }
    }
  }
}
