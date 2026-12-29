// Chemia roztworów (chem.js) — Mixture — zawartość naczynia: strefy roztworu, warstwy organiczne, lód, temperatura; step(dt, { heatW, stir }) →
// zdarzenia.
import { ENV } from './env.js';
import { rxn, dGat } from './substances.js';
import { RG, SPECIES, SOLIDS } from './species.js';
import { ETOH, nEt, solV, H2SO4L, HEX, ORG, orgMolV, orgRho, orgKD, orgCap, orgX, orgP, FUELS, capOf, psAnt, psE, gammas, bubble } from './solvents.js';
import { REAGENTS } from './reagents.js';
import { QH, DECOMP } from './reactions.js';
import { zone, addN, mergeInto, solveH, inventory, VOLATILE, volP } from './equilibrium.js';
import { fluEps, phpEps, univEps } from './indicators.js';
import { reactZone } from './zone-step.js';
import { mixZones, iodineBetweenLayers, saponify, oleicAcid, dissolveOrganics, evaporate, pyrolyse, freeze, boil } from './vessel-step.js';

export class Mixture {
  constructor({ glassKg = 0.1, area = 0.02, path = 5 } = {}) {
    this.zones = [zone()]; this.ice = 0; this.T = ENV.T; this.glassKg = glassKg; this.area = area; this.path = path;   // path — droga światła (cm)
    this.mgN0 = 0; this.total = { CO2: 0, O2: 0, H2: 0, vapor: 0 }; this.ev = { gas: 0, vapor: 0, heat: 0, react: {} };
    this.stirT = 0; this.mixAge = 0;
    this.orgs = []; this.emul = 0;   // warstwy organiczne { V (L), n: { rozpuszczalniki, I2 } }; emul — emulsja po wstrząśnięciu (0–1)
  }
  get V() { return this.zones.reduce((s, z) => s + z.V, 0); }
  get main() { return this.zones[0]; }
  get fresh() { return this.zones[1] || null; }
  // wszystko razem (mol)
  totals() { const n = {}, s = {}, sed = {}; for (const z of this.zones) { for (const k in z.n) addN(n, k, z.n[k]); for (const k in z.s) addN(s, k, z.s[k]); for (const k in z.sed) addN(sed, k, z.sed[k]); } return { n, s, sed }; }
  // dolanie odczynnika: objętość w L albo masa ciała stałego w g; T — temperatura dolewanego
  add(key, amount, T = ENV.T) {
    const R = REAGENTS[key]; if (!R) return;
    if (R.solid) { const s = SOLIDS[R.solid], n = amount / s.M, z = this.main; addN(z.sed, R.solid, n); if (R.solid === 'Mg') this.mgN0 = Math.max(this.mgN0, (z.sed.Mg || 0)); this.T = (this.T * this.heatCap() + T * amount / 1000 * 900) / (this.heatCap() + amount / 1000 * 900); return; }
    const p = { V: R.org ? 0 : amount, n: {}, s: {}, sed: {}, T };
    for (const k in R.comp) p.n[k] = R.comp[k] * amount;
    if (R.org) { const b = { V: amount, n: {} }; for (const k in R.org) b.n[k] = R.org[k] * amount; p.orgs = [b]; }
    this.pourIn(p);
  }
  // porcja odlana z naczynia (do przelania): proporcjonalnie ze stref, z zawiesiną
  // bottom — wypływ dnem (kurek): najpierw woda, potem warstwa organiczna; przelewanie przez brzeg — odwrotnie
  take(dV, { bottom = false } = {}) {
    if (!this.orgs.length) return this.takeAq(dV);
    // kolejność warstw od strony wylotu: przez brzeg — od góry, kurkiem — od dołu
    const L = this.layers(), seq = bottom ? [L.bot, 'aq', L.top] : [L.top, 'aq', L.bot], p = { V: 0, n: {}, s: {}, sed: {}, T: this.T, orgs: [] };
    let left = dV;
    for (const x of seq) {
      if (left <= 1e-12 || !x) continue;
      if (x === 'aq') { if (this.V <= 1e-12) continue; const q = this.takeAq(Math.min(left, this.V)); if (q) { left -= q.V; p.V += q.V; for (const k in q.n) addN(p.n, k, q.n[k]); for (const k in q.s) addN(p.s, k, q.s[k]); } continue; }
      const f = Math.min(1, left / x.V), b = { V: x.V * f, n: {} }; for (const k in x.n) { b.n[k] = x.n[k] * f; x.n[k] *= 1 - f; } x.V *= 1 - f; left -= b.V; p.orgs.push(b);
    }
    this.orgs = this.orgs.filter((b) => b.V > 1e-9);
    return p;
  }
  takeAq(dV) {
    const V = this.V; if (V <= 0) return null; const f = Math.min(1, dV / V), p = { V: 0, n: {}, s: {}, sed: {}, T: this.T };
    for (const z of this.zones) { p.V += z.V * f; for (const k in z.n) { addN(p.n, k, z.n[k] * f); z.n[k] *= 1 - f; } for (const k in z.s) { addN(p.s, k, z.s[k] * f); z.s[k] *= 1 - f; } z.V *= 1 - f; }
    if (f >= 0.999) { for (const z of this.zones) for (const k in z.sed) addN(p.s, k, z.sed[k]); this.zones = [zone()]; }
    return p;
  }
  pourIn(p) {
    const po = p ? [...(p.orgs || []), ...(p.org ? [p.org] : [])].filter((b) => b && b.V > 0) : [];
    for (const b of po) { const C0 = this.heatCap(), C1 = orgCap(b); this.T = (this.T * C0 + p.T * C1) / Math.max(1e-9, C0 + C1); this.orgs.push({ V: b.V, n: { ...b.n } }); }
    if (po.length) this.normalize();
    if (!p || p.V <= 0 && !Object.keys(p.s || {}).length) return;
    const C0 = this.heatCap(), C1 = capOf(p.V, p.n || {});
    this.T = (this.T * C0 + p.T * C1) / Math.max(1e-9, C0 + C1);
    if (this.main.V < 1e-7 && !this.fresh) { mergeInto(this.main, { ...p, n: { ...p.n }, s: { ...p.s }, sed: {} }); solveH(this.main, this.T); this.main.inv = inventory(this.main); return; }
    if (!this.fresh) { this.zones.push(zone()); this.mixAge = 0; }
    const f = this.fresh, before = f.inv ? { A: f.inv.A, B: f.inv.B } : { A: 0, B: 0 };
    const pz = { ...zone(), V: p.V, n: { ...p.n }, s: { ...p.s } }; solveH(pz, p.T); const pi = inventory(pz);
    mergeInto(f, pz);
    solveH(f, this.T); const after = inventory(f), w = Math.max(0, (before.A + before.B + pi.A + pi.B - after.A - after.B) / 2);
    f.inv = after; this.heatJ(w * QH.NEUT);
    this.mixAge = Math.min(this.mixAge, 0.5);
  }
  empty() { this.zones = [zone()]; this.mgN0 = 0; this.ice = 0; this.T = ENV.T; this.orgs = []; this.emul = 0; }
  get orgV() { let V = 0; for (const b of this.orgs) V += b.V; return V; }
  get Vtot() { return this.V + this.orgV; }
  // temperatura krzepnięcia wody w roztworze (°C); a_w = (1 − x_rozp.)·(1 − x_EtOH)·γ_w
  freezeT() { if (this.V < 1e-8) return 0; const sv = this.solvent(), aw = Math.max(1e-3, (1 - sv.xs) * (1 - sv.xe) * gammas(sv.xe).w); return 1 / (1 / 273.15 - RG * Math.log(aw) / 6010) - 273.15; }
  get iceV() { return (this.ice || 0) / 917; }   // m³ lodu (gęstość 917 kg/m³ — pływa)
  // gęstość warstwy wodnej (kg/L): woda, etanol i substancje rozpuszczone
  rhoAq() { const V = this.V; if (V <= 1e-9) return 1; const sv = this.solvent(), t = this.totals().n; let m = sv.Vw * 0.998 + nEt(t) * ETOH.M + (t.H2SO4 || 0) * 0.09808; for (const k in t) if (k !== 'EtOH' && k !== 'EtO-' && k !== 'H2SO4' && SPECIES[k]) m += t[k] * SPECIES[k].M / 1000; return m / V; }
  // warstwy organiczne: stykające się zlewają się (bez wody — wszystkie, w emulsji — wszystkie); top — nad wodą, bot — pod nią
  normalize() {
    let B = this.orgs.filter((b) => b.V > 1e-9);
    for (const b of B) b.V = orgMolV(b);
    const merge = (arr) => { if (arr.length < 2) return arr; const m = { V: 0, n: {} }; for (const b of arr) { m.V += b.V; for (const k in b.n) addN(m.n, k, b.n[k]); } return [m]; };
    if (this.V < 1e-7 || this.emul > 0.05) B = merge(B);
    else { const ra = this.rhoAq(); B = [...merge(B.filter((b) => orgRho(b) < ra)), ...merge(B.filter((b) => orgRho(b) >= ra))]; }
    this.orgs = B;
  }
  layers() { if (!this.orgs.length) return { top: null, bot: null }; if (this.V < 1e-7) return { top: this.orgs[0], bot: null }; const ra = this.rhoAq(); let top = null, bot = null; for (const b of this.orgs) { if (orgRho(b) < ra) top = b; else bot = b; } return { top, bot }; }
  // etanol w naczyniu (mol), jego objętość (L) i ułamek molowy w cieczy
  etoh() { let n = 0; for (const z of this.zones) n += z.n.EtOH || 0; return n; }
  acid() { let n = 0; for (const z of this.zones) n += z.n.H2SO4 || 0; return n; }
  etVol() { let n = 0; for (const z of this.zones) n += nEt(z.n); return n / ETOH.molL; }   // L etanolu (z etanolanem)
  solvent() { const V = this.V, nE = this.etoh(), nS = this.acid(), Ve = Math.min(V, this.etVol()), Vw = Math.max(0, V - Ve - nS * H2SO4L.molV - solV(this.totals().n)), nW = Vw / 0.018015; let nX = 0; for (const z of this.zones) for (const k in z.n) if (k !== 'EtOH') nX += z.n[k];   // cząstki substancji rozpuszczonych
    return { V, Vw, Ve, nE, nW, xs: nW + nE + nX > 0 ? nX / (nW + nE + nX) : 0, xe: nE + nW > 0 ? nE / (nE + nW) : 0, phiE: V > 0 ? Ve / V : 0, rho: V > 0 ? (Vw * 0.998 + Ve * 0.789) / V : 1 }; }
  heatCap() { const t = this.totals().n; let c = capOf(this.V, t) + this.glassKg * 840 + (this.ice || 0) * 2100; for (const b of this.orgs) c += orgCap(b); return c; }   // J/K
  // jony i cząsteczki dodane wprost (produkty reakcji metali): do głównej strefy
  addSpecies(o) { const z = this.main; for (const k in o) addN(z.n, k, o[k]); if (z.V > 0) solveH(z, this.T); }
  addSolid(k, n) { addN(this.main.sed, k, n); }
  removeEtOH(mol) { const nE = this.etoh(); if (nE <= 0) return; const f = Math.min(1, mol / nE); for (const z of this.zones) { const d = (z.n.EtOH || 0) * f; if (!d) continue; addN(z.n, 'EtOH', -d); z.V = Math.max(0, z.V - d / ETOH.molL); } }
  // prężność pary wodnej nad cieczą (atm) — jak przy parowaniu z powierzchni; 0, gdy wodę przykrywa warstwa organiczna
  waterP() { if (this.V < 1e-7 || this.layers().top) return 0; const sv = this.solvent(), g = gammas(sv.xe); return Math.min(1.2, psAnt(this.T)) * (1 - sv.xe) * g.w * (1 - sv.xs); }
  // woda wracająca do cieczy (skropliny ze ścianek): do głównej strefy, w temperaturze T; Q — dodatkowe ciepło (J)
  addWater(kg, T, Q = 0) { if (kg <= 0 && !Q) return; const C0 = this.heatCap(); if (kg > 0) { this.main.V += kg; this.T = (this.T * C0 + T * kg * 4180) / (C0 + kg * 4180); } if (Q) this.heatJ(Q); }
  // etanol wracający do cieczy (skropliny): mol, w temperaturze T
  addEthanol(mol, T) { if (mol <= 0) return; const C0 = this.heatCap(), c1 = mol * 112; this.main.n.EtOH = (this.main.n.EtOH || 0) + mol; this.main.V += mol / ETOH.molL; this.T = (this.T * C0 + T * c1) / (C0 + c1); }
  // etanol → etanolan (metal z etanolem): ta sama objętość, cząsteczki przechodzą w aniony w głównej strefie
  ethoxideFrom(mol) { const z = this.main, d = Math.min(mol, z.n.EtOH || 0); if (d <= 0) return 0; addN(z.n, 'EtOH', -d); addN(z.n, 'EtO-', d); return d; }
  heatJ(Q) { const C = this.heatCap(); if (C > 0) this.T += Q / C; this.ev.heat += Q; }
  // pH całości — z bilansu ładunków składu wszystkich stref razem (nie średnia [H⁺] stref: świeżo wlana obojętna kropla
  // nie może „zakwasić” zasadowego roztworu w odczycie)
  pH() { const V = this.V; if (V <= 1e-7) return null; for (const z of this.zones) solveH(z, this.T); if (this.zones.length === 1) return this.main.pH; const all = { ...zone(), V, n: this.totals().n }; solveH(all, this.T); return all.pH; }
  // przepuszczalność T(R, G, B) strefy przez drogę path (cm) i mętność (0–1) z zawiesiny
  look(z) {
    const V = Math.max(z.V, 1e-9), A = [0, 0, 0], L = this.path;
    for (const k in z.n) { const s = SPECIES[k]; if (!s) continue; const c = z.n[k] / V; let e = s.eps; if (k === 'php') e = phpEps(z.pH); else if (k === 'univ') e = univEps(z.pH); else if (k === 'Flu') e = fluEps(z.pH); if (k === 'I3-' && z.n.starch) for (let i = 0; i < 3; i++) A[i] += [30000, 22000, 3500][i] * c * L; /* skrobia z jodem — granatowa */ if (e) for (let i = 0; i < 3; i++) A[i] += e[i] * c * L; }
    let turb = 0; const tc = [0, 0, 0];
    // mętność: ułamek objętości zawiesiny × droga (cm); duże kryształki (płytki) rozpraszają mniej
    for (const k in z.s) { const S = SOLIDS[k], vol = z.s[k] * S.M / S.rho / V, t = 1 - Math.exp(-vol * (S.gel ? 400 : S.glitter ? 40 : 160) * L); turb += t; for (let i = 0; i < 3; i++) tc[i] += S.col[i] * t; }
    if (turb > 0) for (let i = 0; i < 3; i++) tc[i] /= turb;
    return { T: A.map((a) => 10 ** -Math.min(a, 8)), turb: Math.min(1, turb), tcol: turb > 0 ? tc : [1, 1, 1] };
  }
  // krok czasu: heatW — moc grzania (W), stir — mieszanie bagietką (0–1); zwraca zdarzenia
  step(dt, { heatW = 0, stir = 0, tAir = ENV.T } = {}) {
    const ev = this.ev = { gas: 0, gasMol: { CO2: 0, O2: 0, H2: 0 }, vapor: 0, vapW: 0, vapE: 0, vapS: {}, vapO: {}, heat: 0, react: {}, boil: false, dried: false };
    if (!(dt > 0)) return ev;   // krok zerowy albo zły: nic się nie dzieje (strumienie gazu liczone dalej jako ilość / dt)
    // puste naczynie: szkło grzane palnikiem, oddaje ciepło konwekcją i promieniowaniem (ε ≈ 0,9) — w płomieniu dochodzi do
    // kilkuset °C
    if (this.V < 1e-7 && this.orgV < 1e-9 && !(this.ice > 0)) {
      const C = this.glassKg * 840 + 1e-3, n = Math.max(1, Math.ceil(dt / 0.2)), hh = dt / n, Ta = tAir + 273.15;
      for (let i = 0; i < n; i++) { const TK = this.T + 273.15, loss = 10 * this.area * (this.T - tAir) + 0.9 * 5.67e-8 * this.area * (TK ** 4 - Ta ** 4); this.T += (heatW - loss) * hh / C; this.decompose(hh, ev); }
      for (const k in ev.react) ev.react[k] /= dt; ev.gas /= dt; ev.vapor /= dt; for (const k in ev.gasMol) ev.gasMol[k] /= dt;
      return ev;
    }
    const nsub = Math.max(1, Math.ceil(dt / 0.025)), h = dt / nsub;
    for (let i = 0; i < nsub; i++) this.sub(h, heatW, stir, tAir);
    for (const k in ev.react) ev.react[k] /= dt;
    ev.gas /= dt; ev.vapor /= dt; ev.vapW /= dt; ev.vapE /= dt; for (const k in ev.gasMol) ev.gasMol[k] /= dt; for (const k in ev.vapS) ev.vapS[k] /= dt; for (const k in ev.vapO) ev.vapO[k] /= dt;
    return ev;
  }
  // pary palne przy powierzchni cieczy: ułamek molowy (prężność × aktywność) i dolna granica wybuchowości mieszaniny
  // par (reguła Le Chateliera); warstwa heksanu przykrywa wodę z etanolem
  fuelVapour() {
    const f = {}, top = this.layers().top || (this.V < 1e-7 ? this.orgs[0] : null);
    if (top) { const P = orgP(top, this.T); for (const k in P) if (ORG[k].fuel) f[ORG[k].fuel] = Math.min(1, P[k] / ENV.P); /* ułamek molowy par pod ciśnieniem pracowni */ for (const k in top.n) { const F = FUELS[ORG[k] && ORG[k].fuel]; if (F && F.fp != null && this.T >= F.fp && top.n[k] > 0) f[ORG[k].fuel] = F.lfl * (top.n[k] / Math.max(1e-12, orgX(top))); } }
    else { const sv = this.solvent(); if (sv.nE > 0 && sv.V > 1e-7) f.EtOH = Math.min(1, psE(this.T) * sv.xe * gammas(sv.xe).e * (1 - sv.xs) / ENV.P); }
    let x = 0, inv = 0; for (const k in f) x += f[k]; for (const k in f) inv += f[k] / x / FUELS[k].lfl;
    return { x, lfl: x > 0 ? 1 / inv : 1, f };
  }
  // płomień nad cieczą (h — krok, D — średnica powierzchni, m): spala pary paliwa z szybkością pożaru powierzchniowego;
  // ciepło wraca do cieczy na odparowanie paliwa (stan ustalony) i ok. 2 % mocy grzeje naczynie; null — płomień gaśnie
  // (za mało par: poniżej ok. 0,8 granicy wybuchowości, np. etanol rozcieńczony wodą)
  burn(h, D) {
    const fv = this.fuelVapour(); if (fv.x < 0.8 * fv.lfl || !this.area0) return null;
    // pali się paliwo o największym udziale w parach (w mieszaninie heksanu z naftą — heksan)
    const k = Object.keys(fv.f).sort((a, b) => fv.f[b] - fv.f[a])[0], F = FUELS[k], kg = F.m * (F.kb === Infinity ? 1 : 1 - Math.exp(-F.kb * D)) * this.area0 * h;
    const top = k === 'EtOH' ? null : this.layers().top || this.orgs[0], avail = top ? (top.n[k] || 0) : this.etoh(), mol = Math.min(avail, kg / F.M); if (mol <= 0) return null;
    if (top) this.removeOrg(top, k, mol); else this.removeEtOH(mol);
    const dHc = F.dHc || -rxn(F.rx).dH; this.heatJ(0.02 * mol * dHc);   // ciepło wracające do powierzchni idzie na odparowanie paliwa
    return { fuel: k, mol, kW: mol * dHc / h / 1000, o2: mol * F.o2, co2: mol * F.co2, x: fv.x, lfl: fv.lfl };
  }
  // warstwy organiczne: przepuszczalność (jod — fioletowy, barwa własna oleju) na drodze path (cm)
  lookLayer(b) {
    if (!b || b.V <= 1e-9) return null; const c = (b.n.I2 || 0) / b.V, A = [0, 0, 0];
    for (const k in b.n) { const o = ORG[k]; if (o && o.A) { const phi = b.n[k] / o.molL / b.V; for (let i = 0; i < 3; i++) A[i] += o.A[i] * phi; } }
    return { T: HEX.epsI2.map((e, i) => 10 ** -Math.min(8, (e * c + A[i]) * this.path)), V: b.V, rho: orgRho(b), emul: this.emul };
  }
  lookOrg() { const L = this.layers(); return { top: this.lookLayer(L.top), bot: this.lookLayer(L.bot) }; }
  // jeden podkrok: strefy, warstwy, ciepło (zone-step.js, vessel-step.js)
  sub(h, heatW, stir, tAir) {
    const ev = this.ev, T = this.T, St = { h, heatW, stir, tAir, ev, T, TK: T + 273.15, Qr: 0, bubbling: Math.min(1, ev.gasRate || 0), react: (k, r) => { ev.react[k] = (ev.react[k] || 0) + r; } };
    mixZones(this, St);
    for (const z of this.zones) reactZone(this, z, St);
    if (this.orgs.length) this.normalize();
    St.zm = this.main; St.Lyr = this.layers();
    iodineBetweenLayers(this, St); saponify(this, St); oleicAcid(this, St); dissolveOrganics(this, St);
    evaporate(this, St); pyrolyse(this, St); freeze(this, St); boil(this, St);
    ev.gasRate = (ev.gas + ev.vapor * 30) > 0 ? 1 : 0;
  }
  // lotne substancje (VOLATILE) z każdej strefy: kS — mol/atm z powierzchni w tym kroku, nB — mol pary rozpuszczalnika
  // z wrzenia; zwraca pobrane ciepło (J)
  volatilize(kS, nB, ev) {
    const V = this.V; if (V <= 1e-8 || (kS <= 0 && nB <= 0)) return 0; let Q = 0;
    const ps = this.zones.map((z) => VOLATILE.map((X) => (z.V > 1e-8 ? volP(X, z, this.T) : 0)));
    let sp = 0; this.zones.forEach((z, i) => ps[i].forEach((p) => { sp += p * z.V / V; }));
    const boilF = nB > 0 ? nB / Math.max(0.1 * ENV.P, ENV.P - sp) : 0;
    this.zones.forEach((z, i) => {
      if (z.V <= 1e-8) return; let ch = false;
      VOLATILE.forEach((X, j) => {
        const p = ps[i][j]; if (p <= 0) return;
        const dn = Math.min(0.5 * X.avail(z, z.V), p * (kS + boilF) * z.V / V); if (dn <= 1e-16) return;
        addN(z.n, X.k, -dn); ev.vapS[X.k] = (ev.vapS[X.k] || 0) + dn; ev.vapor += dn * X.M * 0.3; Q += dn * X.dHv; ch = true;
        this.total['v' + X.air] = (this.total['v' + X.air] || 0) + dn;
      });
      if (ch) solveH(z, this.T);
    });
    return Q;
  }
  // rozkład termiczny ciał stałych (DECOMP): ΔrG(T) < 0 z danych bazy; ciepło rozkładu pobierane z naczynia
  decompose(h, ev) {
    const T = this.T;
    for (const z of this.zones) for (const o of [z.sed, z.s]) for (const k in o) {
      const D = DECOMP[k]; if (!D) continue; const g = dGat(D.rx, T); if (g === null || g >= 0) continue;
      const r = rxn(D.rx), tsw = r.dH / r.dS - 273.15, kk = Math.min(2, 0.03 * Math.exp(Math.min(5, (T - tsw) / 20))), dn = o[k] * Math.min(1, kk * h), x = dn / D.per;
      addN(o, k, -dn); for (const [p, f] of Object.entries(D.out)) addN(z.sed, p, dn * f);
      if (D.gas.CO2) { ev.gasMol.CO2 += dn * D.gas.CO2; ev.gas += dn * D.gas.CO2; this.total.CO2 += dn * D.gas.CO2; }
      if (D.gas.H2O) ev.vapor += dn * D.gas.H2O * 0.018;
      ev.react[D.key] = (ev.react[D.key] || 0) + dn; this.heatJ(-x * r.dH);
    }
  }
  // gaz wprowadzony rurką pod powierzchnię: CO₂ częściowo się rozpuszcza (w zasadzie prawie całkowicie)
  absorb(kind, mol) {
    if (kind !== 'CO2' || this.V < 1e-6 || !(mol > 0) || !Number.isFinite(mol)) return 0;   // NaN i nieskończoność też odrzucone
    const z = this.main; solveH(z, this.T); const f = z.pH > 9 ? 0.9 : z.pH > 7 ? 0.5 : 0.12, d = mol * f; addN(z.n, 'C', d); return d;
  }
  // nowa ciecz organiczna (wydzielona z wody) — dołącza do stykającej się warstwy
  addOrg(k, mol) { if (mol <= 0) return; this.orgs.push({ V: mol / ORG[k].molL, n: { [k]: mol } }); this.normalize(); }
  // ubytek rozpuszczalnika z warstwy (parowanie, spalanie); pusta warstwa zostawia jod jako kryształy
  removeOrg(b, k, mol) { const n = b.n[k] || 0; if (n <= 0) return; const d = Math.min(n, mol); b.n[k] = n - d; if (b.n[k] < 1e-15) delete b.n[k]; b.V = orgMolV(b); if (b.V < 1e-9) { const I = b.n.I2 || 0; this.orgs = this.orgs.filter((x) => x !== b); if (I > 0) addN(this.main.sed, 'I2', I); } }
  removeWater(kg) { const V = this.V; if (V <= 0) return; const f = Math.min(1, kg / V); for (const z of this.zones) z.V *= 1 - f; }
  // podsumowanie do panelu: skład (mmol, mol/L), osady (g), pH, T
  report() {
    const { n, s, sed } = this.totals(), V = this.V;
    return {
      V, T: this.T, pH: this.pH(), orgs: (() => { const L = this.layers(); return this.orgs.map((b) => ({ pos: b === L.bot ? 'bot' : 'top', V: b.V, rho: orgRho(b), I2: b.n.I2 || 0, KD: orgKD(b), comp: Object.fromEntries(Object.entries(b.n).filter(([k]) => ORG[k])) })); })(), phiE: this.solvent().phiE, tb: this.V > 1e-7 ? bubble(this.solvent().xe, this.solvent().xs).T : null, ice: this.ice || 0, tf: this.V > 1e-7 ? this.freezeT() : null,
      ions: Object.entries(n).filter(([, v]) => v > 1e-7).map(([k, v]) => ({ k, mmol: v * 1000, c: V > 0 ? v / V : 0 })),
      solids: Object.keys({ ...s, ...sed }).map((k) => ({ k, g: ((s[k] || 0) + (sed[k] || 0)) * SOLIDS[k].M, susp: s[k] || 0, sed: sed[k] || 0 })).filter((q) => q.g > 1e-5),
    };
  }
}
