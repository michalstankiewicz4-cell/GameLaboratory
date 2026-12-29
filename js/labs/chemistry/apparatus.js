// Laboratorium chemiczne — lejek z sączkiem, chłodnica, gaz nad cieczą i skraplanie, szkiełko, łuczywko.
// Część laboratorium (chemistry.js): kontekst C (context.js) — nazwy innych części rozpakowane na początku,
// a te, które powstają później albo się zmieniają, jako C.nazwa; swoje udostępnia przez share.
import * as THREE from '../../../vendor/three/three.module.js';
import { watchGlass } from '../../models/chem/glassware.js';
import { fogMaterial } from '../../render/chem/vessel-liquid.js';
import { ENV } from '../../behaviors/land/chem/env.js';
import { createCondense, stepCondense, fogOf } from '../../behaviors/land/chem/condense.js';
import { SOLIDS, ETOH, VOLATILE, ORG, gasVolume } from '../../behaviors/land/chem/chem.js';
import { createColumn } from '../../behaviors/land/chem/column.js';
import { splint as makeSplint, buildDistill } from '../../models/chem/distill.js';
import { T } from '../building-materials/lang.js';
import { share } from './context.js';

export function createApparatus(C) {
  const { $, BURNER_POS, TOP, byId, ease, el, emit, falling, flight, glassOf, lit, opt, rigs, scene, statRows, status,
    steam, vessels } = C;
  share(C, { receiverUnder: () => receiverUnder, setCondenser: () => setCondenser, setCover: () => setCover,
    splAnim: () => splAnim, splBoost: () => splBoost, splState: () => splState, splint: () => splint,
    splintBlow: () => splintBlow, splintLight: () => splintLight, splintTest: () => splintTest,
    splintUI: () => splintUI, stepCondenser: () => stepCondenser, stepFunnel: () => stepFunnel,
    stepHead: () => stepHead, stepWet: () => stepWet },
    { splAnim: (v) => { splAnim = v; }, splBoost: (v) => { splBoost = v; }, splState: (v) => { splState = v; } });

  /* ---------------- lejek z sączkiem ---------------- */
  // cząstki stałe zostają na bibule (placek), ciecz przecieka: wydatek rośnie z wysokością cieczy w lejku i maleje z grubością
  // placka (galaretowate osady zatykają sączek mocniej)
  function underTip(tip, self) { return vessels.find((o) => o !== self && !o.reagent && !o.burette && o.g.def.kind !== 'funnel' && Math.hypot(o.pos.x - tip.x, o.pos.z - tip.z) < o.g.rim.r * 0.95 && tip.y > o.pos.y && tip.y < o.pos.y + o.g.rim.y + 0.06); }
  function stepFunnel(v, dt, cdt) {
    // lejek wstawiony w naczynie podąża za nim
    if (v.onV && !v.anim && !v.heldBy) { const o = byId(v.onV); if (o && !o.anim) { v.pos.copy(o.pos).add(new THREE.Vector3(0, o.g.rim.y - 0.04, 0)); v.quat.identity(); v.home.copy(v.pos); } else if (!o) v.onV = null; }
    // wolny lejek leży na blacie na boku
    v.lying = !v.onV && !v.heldBy && !v.anim; if (v.lying) { v.pos.y = TOP + 0.05; v.quat.setFromAxisAngle(new THREE.Vector3(0, 0, 1), Math.PI / 2 - 0.52); v.mix.empty(); }
    for (const z of v.mix.zones) for (const o of [z.s, z.sed]) for (const k in o) { if (k === 'Mg') continue; v.cake[k] = (v.cake[k] || 0) + o[k]; delete o[k]; }
    let res = 0, cv = 0; const col = [0, 0, 0];
    for (const k in v.cake) { const S = SOLIDS[k], vol = v.cake[k] * S.M / 1000 / S.rho / 0.35 * (S.gel ? 4 : 1); cv += vol; res += vol * 1e6 * (S.gel ? 0.9 : 0.25); for (let i = 0; i < 3; i++) col[i] += S.col[i] * vol; }
    const V = v.mix.V / 1000, Q = V > 1e-8 ? 6e-6 * Math.min(1.5, V / 60e-6 + 0.1) / (1 + res) : 0;
    const tip = new THREE.Vector3(0, 0, 0).applyQuaternion(v.quat).add(v.pos), dst = underTip(tip, v);
    if (Q > 0 && !v.anim) {
      const parcel = v.mix.take(Math.min(V, Q * cdt) * 1000); if (dst && parcel) { dst.mix.pourIn(parcel); dst.stir = Math.max(dst.stir, 0.1); }
      v.dripAcc = (v.dripAcc || 0) + Q * dt / 5e-8; const lk = v.mix.look(v.mix.main);
      while (v.dripAcc > 1) { v.dripAcc -= 1; if (Math.random() < 0.6) falling.add(tip.clone().add(new THREE.Vector3(0, -0.002, 0)), 0.0018, lk.T.map((x) => 0.5 + 0.5 * x), dst ? (dst.surfW ?? dst.pos.y + dst.g.y0) : TOP); }
    }
    v.filterQ = Q; v.filterTo = dst ? dst.id : null;
    // placek: stożek na dnie sączka, h = ∛(9V/π) dla stożka o połowie kąta 30°
    const h = cv > 1e-9 ? Math.min(0.07, Math.cbrt(9 * cv / Math.PI)) : 0;
    if (Math.abs(h - v.cakeH) > 0.0004) { v.cakeH = h; v.cakeMesh.visible = h > 0.0006; if (v.cakeMesh.visible) { const r = h * Math.tan(Math.PI / 6) * 0.96, pts = [new THREE.Vector2(1e-4, 0), new THREE.Vector2(r, h), new THREE.Vector2(r * 0.9, h + 0.0008), new THREE.Vector2(1e-4, h + 0.0012)]; v.cakeMesh.geometry.dispose(); v.cakeMesh.geometry = new THREE.LatheGeometry(pts, 40); } }
    if (cv > 0) v.cakeMesh.material.color.setRGB(...col.map((c) => c / cv));
  }

  /* ---------------- kolba z chłodnicą ---------------- */
  // destylacja: para z wrzącej cieczy skrapla się w chłodnicy i skapuje do odbieralnika (czysta woda — sole i barwniki
  // zostają w kolbie); chłodnica zwrotna: skropliny wracają do kolby; bez wody chłodzącej para uchodzi
  function setCondenser(v, mode, to = null) {
    if (v.cond) { if (v.cond.obj) { scene.remove(v.cond.obj.group); v.cond.obj.dispose(); } v.cond = null; }
    if (!mode) return;
    if (v.stopper) rigs.setStopper(v, null);
    if (v.cover) setCover(v, false);
    v.cond = { mode, to, water: true, obj: null, key: '' };
  }
  function condFrame(v) {
    const neck = new THREE.Vector3(0, v.g.rim.y, 0).applyQuaternion(v.quat).add(v.pos), dst = v.cond.to ? byId(v.cond.to) : null;
    const dir = dst ? new THREE.Vector3(dst.pos.x - neck.x, 0, dst.pos.z - neck.z) : new THREE.Vector3(1, 0, 0.3); if (dir.lengthSq() < 1e-6) dir.set(1, 0, 0);
    return { neck, dir: dir.normalize() };
  }
  function stepCondenser(v, dt, cdt) {
    const c = v.cond, f = condFrame(v), key = `${f.neck.toArray().map((x) => x.toFixed(3))}|${f.dir.x.toFixed(2)},${f.dir.z.toFixed(2)}|${c.mode}|${c.water}`;
    if (key !== c.key) { c.key = key; if (c.obj) { scene.remove(c.obj.group); c.obj.dispose(); } c.obj = buildDistill({ neck: f.neck, dir: f.dir, mode: c.mode, water: c.water }); scene.add(c.obj.group); }
    // cała odparowana masa: woda, etanol i lotne substancje rozpuszczone (HCl, NH₃, kwas octowy, jod)
    let vw = (v.ev && v.ev.vapW || 0) * cdt, ve = (v.ev && v.ev.vapE || 0) * cdt, vs = {}, vo = {};
    if (v.ev && v.ev.vapS) for (const k in v.ev.vapS) vs[k] = v.ev.vapS[k] * cdt;
    if (v.ev && v.ev.vapO) for (const k in v.ev.vapO) vo[k] = v.ev.vapO[k] * cdt;
    const vsKg = () => VOLATILE.reduce((a, X) => a + (vs[X.k] || 0) * X.M, 0) + Object.entries(vo).reduce((a, [k, n]) => a + n * ORG[k].M, 0);
    const orgParcel = () => { const n = {}; let V = 0; for (const k in vo) if (vo[k] > 0) { n[k] = vo[k]; V += vo[k] / ORG[k].molL; } return V > 0 ? [{ V, n }] : []; };
    let vap = (vw + ve * ETOH.M + vsKg()) / Math.max(1e-9, cdt);
    // kolumna frakcyjna: para przechodzi przez półki; orosienie wraca do kolby, z góry idzie para wzbogacona w etanol;
    // termometr w nasadce nagrzewa się parą (bez przepływu par stygnie)
    if (c.mode === 'column') {
      c.col = c.col || createColumn();
      const nIn = vw / 0.018015 + ve, r = c.col.step(cdt, { nW: vw / 0.018015, nE: ve }, 20), flow = (r.top.nW + r.top.nE) / Math.max(1e-9, cdt);
      // lotne substancje rozpuszczone idą przez kolumnę razem z parą: na górę w stosunku przepływu pary, reszta z orosieniem
      const fTop = nIn > 0 ? Math.min(1, (r.top.nW + r.top.nE) / nIn) : Object.keys(vo).length ? 1 : 0, back = {}, backO = {}; for (const k in vs) { back[k] = vs[k] * (1 - fTop); vs[k] *= fTop; } for (const k in vo) { backO[k] = vo[k] * (1 - fTop); vo[k] *= fTop; }
      const bO = Object.entries(backO).filter(([, n]) => n > 0), bOrg = bO.length ? [{ V: bO.reduce((a, [k, n]) => a + n / ORG[k].molL, 0), n: Object.fromEntries(bO) }] : [];
      if (r.reflux.nW + r.reflux.nE > 0 || Object.keys(back).length || bOrg.length) v.mix.pourIn({ V: r.reflux.nW * 0.018015 + r.reflux.nE / ETOH.molL, n: { ...(r.reflux.nE > 0 ? { EtOH: r.reflux.nE } : {}), ...back }, orgs: bOrg, s: {}, sed: {}, T: c.col.plates[0].T });
      c.Tth = c.Tth ?? ENV.T; c.Tth += ((r.Ttop != null && flow > 2e-5 ? r.Ttop : ENV.T) - c.Tth) * Math.min(1, cdt * (flow > 2e-5 ? 0.5 : 0.01));
      vw = r.top.nW * 0.018015; ve = r.top.nE; vap = (vw + ve * ETOH.M + vsKg()) / Math.max(1e-9, cdt);
      if (vw + ve > 0) { c.dE = (c.dE || 0) + ve; c.dW = (c.dW || 0) + vw / 0.018015; }
    }
    c.rate = vap;   // kg/s
    if (vap <= 0) return;
    const kg = vap * cdt, parcel = (T0) => ({ V: vw + ve / ETOH.molL, n: { ...(ve > 0 ? { EtOH: ve } : {}), ...vs }, orgs: orgParcel(), s: {}, sed: {}, T: T0 });   // destylat: woda, etanol, lotne substancje i ciecze organiczne z par
    // bez wody chłodzącej pary uchodzą z chłodnicy do powietrza pracowni
    if (!c.water) { steam.emit(c.obj.end, 0.004, 30 + vap * 3e5, dt); c.lost = (c.lost || 0) + kg; if (ve > 0) emit(v, 'EtOH', ve); for (const X of VOLATILE) if (vs[X.k]) emit(v, X.air, vs[X.k]); for (const k in vo) if (ORG[k].air) emit(v, ORG[k].air, vo[k]); return; }
    if (c.mode === 'reflux') { v.mix.pourIn(parcel(70)); return; }
    const dst = c.to ? byId(c.to) : null, E = c.obj.end, hit = dst && Math.hypot(dst.pos.x - E.x, dst.pos.z - E.z) < dst.g.rim.r && E.y > dst.pos.y + dst.g.y0;
    const pv = parcel(28).V + orgParcel().reduce((a, b) => a + b.V, 0); if (hit) dst.mix.pourIn(parcel(28)); else c.lost = (c.lost || 0) + pv;
    c.dist = (c.dist || 0) + (hit ? pv : 0);
    c.acc = (c.acc || 0) + kg / 5e-5; while (c.acc > 1) { c.acc -= 1; falling.add(E.clone(), 0.0019, [0.85, 0.92, 1], hit ? (dst.surfW ?? dst.pos.y + dst.g.y0) : TOP); }
  }
  // ustawia odbieralnik pod wylotem chłodnicy
  function receiverUnder(v) { const c = v.cond, dst = c && c.to && byId(c.to); if (!dst || dst.anim || dst.heldBy) return; const f = condFrame(v); c.key = ''; stepCondenser(v, 0, 0); const E = c.obj.end; flight(dst, new THREE.Vector3(E.x, TOP, E.z), null, 1.0); }

  /* ---------------- gaz nad cieczą i łuczywko ---------------- */
  // skład gazu w naczyniu (ułamki objętości): wydzielany gaz wypiera powietrze, otwarte naczynie wymienia się z powietrzem
  // (τ ≈ 20 s, w wąskiej szyjce dłużej), zamknięte — nie
  // skraplanie pary wodnej (condense.js): ścianka nad cieczą, przykrycie (szkiełko, korek), zewnętrzne dno nad płomieniem
  function stepWet(v, cdt, hw) {
    const c = v.wet || (v.wet = createCondense(ENV.T)), Vl = v.mix.Vtot / 1000, yl = Vl > 0 ? v.g.yAt(Vl) : 0, H = v.g.H, N = 8;
    let Aw = 0; for (let i = 0; i < N; i++) Aw += 2 * Math.PI * v.g.rAt(yl + (H - yl) * (i + 0.5) / N) * (H - yl) / N;
    const rr = v.g.rim.r, seal = v.stopper ? (v.stopper.kind === 'plug' ? 1 : 0.1) : v.cover ? 0.1 : 0;
    const cover = v.cover ? { A: Math.PI * rr * rr, kg: v.cover.userData.kg, cp: 840 } : v.stopper ? { A: Math.PI * rr * rr, kg: 0.01, cp: 1700 } : null;
    const tau = 20 * Math.max(1, (0.02 / Math.max(0.005, rr)) ** 2 * 0.5) / (1 + Math.max(0, v.mix.T - 40) / 60), rB = v.g.rAt(0.001) + v.g.def.t;
    const flue = hw > 0 && lit() ? { A: Math.PI * rB * rB, T: v.mix.T } : null;
    const r = stepCondense(c, { Tl: v.mix.T, Tair: ENV.T, As: Vl > 0 ? v.mix.area0 || 0 : 0, Vh: v.g.volMax - Vl, Aw, Hw: H - yl, per: 2 * Math.PI * v.g.rAt(Math.min(H, yl + 0.002)), t: v.g.def.t, tau, seal, cover, evap: { w: v.ev ? (v.ev.vapW || 0) / 0.018015 : 0, e: v.ev ? v.ev.vapE || 0 : 0 }, flue }, cdt);
    if (r.back.w > 0 || r.back.e > 0 || r.Q) { v.mix.addWater(r.back.w, (c.Tw + v.mix.T) / 2, r.Q); v.mix.addEthanol(r.back.e, (c.Tw + v.mix.T) / 2); v.mix.total.vaporW = Math.max(0, (v.mix.total.vaporW || 0) - r.back.w); v.mix.total.vaporE = Math.max(0, (v.mix.total.vaporE || 0) - r.back.e); }
    v.wetOutE = (v.wetOutE || 0) + r.out.e;   // etanol, który wyszedł do pracowni (powietrze)
    v.fog = { wall: fogOf(c.mW, Aw), bottom: fogOf(c.mO, Math.PI * rB * rB), y0: yl, rB };
    if (v.cover) { const fd = v.cover.userData.fog; fd.material.opacity = 0.8 * fogOf(c.mC, cover.A); fd.visible = fd.material.opacity > 0.015; }
  }
  // szkiełko zegarkowe na brzegu naczynia (przykrycie: para skrapla się na nim, płomień gaśnie)
  function setCover(v, on) {
    if (v.cover) { v.g.group.remove(v.cover); v.cover = null; }
    if (!on || v.stopper || v.cond || v.g.def.kind === 'funnel' || v.burette) return;
    const w = watchGlass(2 * v.g.rim.r + 0.012), fd = new THREE.Mesh(new THREE.CircleGeometry(v.g.rim.r * 0.95, 32).rotateX(Math.PI / 2), fogMaterial());
    fd.position.y = -w.userData.sag * 0.3 - 0.0005; fd.renderOrder = 13; fd.visible = false; w.add(fd); w.userData.fog = fd;
    w.position.y = v.g.rim.y + 0.001 + w.userData.sag * 0.9; w.traverse((o) => { if (o.isMesh) o.userData.vid = v.id; });
    v.g.group.add(w); v.cover = w;
  }
  function stepHead(v, cdt) {
    const H = v.head || (v.head = { O2: 0.21, H2: 0, CO2: 0.0004 }), Vh = Math.max(2e-6, v.g.volMax - v.mix.Vtot / 1000 - v.foamV * 0.5), ev = v.ev;
    const Vm = gasVolume(1, Math.min(400, v.mix.T)), open = !v.stopper && !v.cond, out = (k, vol) => { if (open && vol > 0) emit(v, k, (H[k] || 0) * vol / Vm); };
    if (ev && ev.gasMol) { let dVt = 0; const dV = {}; for (const k of ['O2', 'H2', 'CO2', 'SO2', 'Cl2']) { dV[k] = gasVolume((ev.gasMol[k] || 0) * cdt, v.mix.T); dVt += dV[k]; }
      if (dVt > 0) { for (const k of ['CO2', 'SO2', 'Cl2']) out(k, dVt);   // wypierany gaz uchodzi z naczynia
        const f = dVt / (Vh + dVt); for (const k of ['O2', 'H2', 'CO2', 'SO2', 'Cl2']) H[k] = (H[k] || 0) * (1 - f) + (dV[k] / dVt) * f; } }
    // gorące naczynie wymienia gaz szybciej (unoszenie ciepłego powietrza z otworu)
    if (!v.stopper && !v.cond) { const tau = 20 * Math.max(1, (0.02 / Math.max(0.005, v.g.rim.r)) ** 2 * 0.5) / (1 + Math.max(0, v.mix.T - 40) / 60), k = Math.min(1, cdt / tau); for (const g of ['CO2', 'SO2', 'Cl2']) out(g, Vh * k); H.O2 += (0.21 - H.O2) * k; H.H2 += (0 - H.H2) * k; H.CO2 += (0.0004 - H.CO2) * k; H.SO2 = (H.SO2 || 0) * (1 - k); H.Cl2 = (H.Cl2 || 0) * (1 - k); }
  }
  const splint = makeSplint(), SPL_REST = new THREE.Vector3(0.78, TOP + 0.0018, 0.28);
  splint.group.position.copy(SPL_REST); splint.group.rotation.set(0, 0.3, Math.PI / 2); scene.add(splint.group);
  let splState = 'cold', splAnim = null, splBoost = 1;
  function splintPath(points, then) {
    let i = 0, t = 0, from = splint.group.position.clone(), fq = splint.group.quaternion.clone();
    splAnim = (dt) => { const [to, q, dur] = points[i]; t += dt; const f = Math.min(1, t / dur), e = ease(f); splint.group.position.lerpVectors(from, to, e); splint.group.quaternion.slerpQuaternions(fq, q, e); if (f >= 1) { from = to.clone(); fq = q.clone(); i++; t = 0; if (i >= points.length) { splAnim = null; if (then) then(); } } };
  }
  const qHold = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, 2.6)), qRest = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0.3, Math.PI / 2));
  function splintLight(then) {
    if (splAnim) return; if (!C.burnerOn) return status(T('Zapal najpierw palnik.', 'Light the burner first.'));
    const f = BURNER_POS.clone().add(new THREE.Vector3(-0.005, 0.19, 0));
    splintPath([[f.clone().add(new THREE.Vector3(-0.04, 0.12, 0)), qHold, 0.8], [f, qHold, 0.5]], () => { splState = 'burning'; splintPath([[f.clone().add(new THREE.Vector3(-0.08, 0.1, 0.05)), qHold, 0.6]], () => { splintUI(); if (then) then(); }); });
  }
  function splintBlow() { if (splState === 'burning') { splState = 'glowing'; status(T('Łuczywko się tli.', 'The splint is glowing.')); splintUI(); } }
  function splintTest(v) {
    if (splAnim || !v) return; if (splState === 'cold') return status(T('Łuczywko trzeba zapalić (albo zapalić i zdmuchnąć, żeby się tliło).', 'Light the splint first (or light it and blow it out so it glows).'));
    if (v.stopper || v.cond) return status(T('Naczynie jest zamknięte.', 'The vessel is closed.'));
    if (v.cover) setCover(v, false);
    const mouth = new THREE.Vector3(0, v.g.rim.y, 0).add(v.pos), above = mouth.clone().add(new THREE.Vector3(-0.02, 0.1, 0)), inside = mouth.clone().add(new THREE.Vector3(-0.006, -0.012, 0));
    splintPath([[above, qHold, 0.9], [inside, qHold, 0.5]], () => {
      const H = v.head || { O2: 0.21, H2: 0, CO2: 0 }; let msg;
      if (splState === 'burning' && C.ignite(v, T('płonące łuczywko', 'the burning splint'))) msg = $('status').textContent;
      else if (H.H2 > 0.04 && splState === 'burning') { splint.pop(); H.H2 = 0; msg = T('Pyk! Wodór spala się z tlenem z powietrza (2 H₂ + O₂ → 2 H₂O).', 'Pop! Hydrogen burns with oxygen from the air (2 H₂ + O₂ → 2 H₂O).'); }
      else if (H.CO2 > 0.25) { splState = 'cold'; msg = T('Łuczywko zgasło — dwutlenek węgla nie podtrzymuje spalania.', 'The splint went out — carbon dioxide does not support burning.'); }
      else if (H.CO2 + (H.SO2 || 0) > 0.25) { splState = 'cold'; msg = T('Łuczywko zgasło — dwutlenek węgla i dwutlenek siarki nie podtrzymują spalania.', 'The splint went out — carbon dioxide and sulfur dioxide do not support burning.'); }
      else if (H.O2 > 0.4) { splState = 'burning'; splBoost = 1.8; msg = T(`Tlące się łuczywko rozbłysło — tlen (${Math.round(H.O2 * 100)} % w naczyniu)!`, `The glowing splint burst into flame — oxygen (${Math.round(H.O2 * 100)} % in the vessel)!`); }
      else msg = T(`Bez zmian — w naczyniu jest powietrze (O₂ ${Math.round(H.O2 * 100)} %, CO₂ ${Math.round(H.CO2 * 100)} %, H₂ ${Math.round(H.H2 * 100)} %).`, `No change — the vessel holds air (O₂ ${Math.round(H.O2 * 100)} %, CO₂ ${Math.round(H.CO2 * 100)} %, H₂ ${Math.round(H.H2 * 100)} %).`);
      status(msg); splintUI();
      splintPath([[inside, qHold, 1.4], [above, qHold, 0.5], [SPL_REST.clone().add(new THREE.Vector3(0, 0.12, 0)), qHold, 0.8]], () => { splBoost = 1; splintUI(); });
    });
  }
  function splintUI() {
    const box = $('splintBox'); if (!box) return;
    const st = { cold: T('zgaszone', 'out'), burning: T('płonie', 'burning'), glowing: T('tli się', 'glowing') }[splState];
    const l = el('button', { type: 'button', textContent: T('Zapal w płomieniu palnika', 'Light it in the burner flame') });
    const b = el('button', { type: 'button', textContent: T('Zdmuchnij — niech się tli', 'Blow it out — let it glow') }); b.onclick = splintBlow;
    const vs = el('select', {}); vs.append(...glassOf().filter((o) => !o.burette && o.g.def.kind !== 'funnel').map((o) => opt(o.id, `${o.name} #${o.id}`))); if (C.selected && !C.selected.reagent) vs.value = String(C.selected.id);
    const go = el('button', { type: 'button', textContent: T('Włóż do naczynia', 'Put into the vessel') }); go.onclick = () => splintTest(byId(+vs.value));
    l.onclick = () => splintLight();
    box.replaceChildren(statRows([[T('Łuczywko', 'Splint'), st]]), el('div', { className: 'btns' }, l, b), el('div', { className: 'chemRow' }, vs, go),
      el('p', { className: 'note', textContent: T('Tlące się łuczywko zapala się w tlenie. Płonące daje „pyknięcie” w wodorze zmieszanym z powietrzem, a gaśnie w dwutlenku węgla.', 'A glowing splint relights in oxygen. A burning one gives a “pop” in hydrogen mixed with air and goes out in carbon dioxide.') }));
  }
}
