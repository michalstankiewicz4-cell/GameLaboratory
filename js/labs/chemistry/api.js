// Laboratorium chemiczne — ChemApi — dla AI i testów.
// Część laboratorium (chemistry.js): kontekst C (context.js) — nazwy innych części rozpakowane na początku,
// a te, które powstają później albo się zmieniają, jako C.nazwa; swoje udostępnia przez share.
import { toNum, found, text, own, num as argNum, isObj, vec } from '../shared/args.js';
import * as THREE from '../../../vendor/three/three.module.js';
import { GLASS } from '../../models/chem/glassware.js';
import { UV_LAMPS, fluoOf } from '../../behaviors/land/chem/fluo.js';
import { ENV } from '../../behaviors/land/chem/env.js';
import { massOf } from '../../behaviors/land/chem/condense.js';
import { REAGENTS, FLAME_SALTS, bubble } from '../../behaviors/land/chem/chem.js';
import { METALS } from '../../behaviors/land/chem/metals.js';
import { ELECTRODES } from '../../behaviors/land/chem/electro.js';
import { STIRRER } from '../../models/chem/instruments.js';
import { ATTACH } from '../../models/chem/stand.js';
import { BENCH_MAX } from '../../scene/chemistry.js';
import { listAssets } from '../../scene/assets.js';

export function createApi(C) {
  const { $, DEMOS, HOOD, HOOD_X, MERGED, P_MAX, P_MIN, S, SAVE, TOP, addGlass, addRack, addReagent, addStirrer, air,
    buildCell, burnerUI, busy, byId, camera, cellEls, clearAll, clearBench, cv, demoUI, doFlameTest, ecfg, faceV,
    falling, foam, freeSpot, glassOf, heatW, loadSetup, metalJar, moveMetal, newBuretteStand, newSepStand, newStand,
    orbit, persist, pour, prepDemo, receiverUnder, rigs, saveSetup, select, setCondenser, setCover, setEnv, setUV,
    shadow, shakeSep, shelfV, simStep, splintBlow, splintLight, splintTest, sprinkleFilings, standUI, stir, stirUI,
    stirrers, thermal, thermoProbe, toBurner, uv, vesselUI, vessels } = C;

  // punkt na stole z API: skończone x, z w granicach ±2 m (inaczej błąd — nie NaN w położeniu)
  function benchPos(x, z) { x = toNum(x); z = toNum(z); if (!(Number.isFinite(x) && Number.isFinite(z) && Math.abs(x) <= 2 && Math.abs(z) <= 2)) throw new Error('position: x, z — numbers within ±2 m'); return new THREE.Vector3(x, TOP, z); }
  // ChemApi — dla AI i testów; zły argument (nieznane naczynie, statyw, liczba spoza zakresu) — błąd z opisem przed zmianą
  const vOf = (id) => found(byId(id), `vessel "${typeof id === 'number' || typeof id === 'string' ? id : typeof id}"`);
  const standOf = (id) => found(rigs.stands.find((s) => s.id === id), `stand "${typeof id === 'number' || typeof id === 'string' ? id : typeof id}"`);
  const stirrerOf = (id) => found(stirrers.find((x) => x.id === id), `stirrer "${typeof id === 'number' || typeof id === 'string' ? id : typeof id}"`);
  const api = window.ChemApi = {
    demo: (id) => { prepDemo(id); return glassOf().map((v) => v.id); },
    saved: () => listAssets('chemistry'), saveAs: (n) => saveSetup(text(n, 'saveAs: name', 40)), load: (n) => loadSetup(text(n, 'load: name', 40)),   // stanowisko pod nazwą (zasób „chemistry”)
    step: (i) => { const D = DEMOS[S.demo]; i = toNum(i); if (!C.demoObj || !D || !Number.isInteger(i) || !D.steps[i] || busy()) return false; D.steps[i][1](C.demoObj); C.demoDone.add(i); demoUI(); return true; },
    add: (gid, x, z) => { own(GLASS, gid, 'add: glassware'); return addGlass(gid, x !== undefined ? benchPos(x, z) : undefined).id; },
    list: () => vessels.filter((v) => !v.reagent).map((v) => ({ id: v.id, name: v.name, pos: v.pos.toArray().map((x) => +x.toFixed(3)), ml: +(v.mix.V * 1000).toFixed(2), T: +v.mix.T.toFixed(1), pH: v.mix.pH(), onBurner: v.onBurner })),
    select: (id) => { select(byId(id)); return !!C.selected; },
    // złe naczynie, odczynnik albo ilość — false (bez zmiany); true — odczynnik idzie do naczynia
    reagent: (id, key, amount) => { const v = byId(id); if (!v || !Object.hasOwn(REAGENTS, key) || !shelfV.some((x) => x.reagent === key) || !(Number.isFinite(+amount) && +amount > 0 && +amount <= 1000) || v.lying || v.stopper) return false; addReagent(v, key, +amount); return true; },
    fill: (id, key, ml) => { const v = byId(id); if (!v || !Object.hasOwn(REAGENTS, key) || !(Number.isFinite(+ml) && +ml > 0 && +ml <= 5000)) return null; v.mix.add(key, ml / 1000); return v.mix.V * 1000; },   // złe naczynie, odczynnik, ilość → null
    pour: (a, b, ml = Infinity) => { const va = byId(a), vb = byId(b); if (!va || !vb || va === vb) return false; pour(va, vb, ml); return true; },
    heat: (id, on = true) => { toBurner(vOf(id), !!on); return true; },
    burner: (o = {}) => {   // gaz 0,1–1, powietrze 0–1 (jak suwaki); zła wartość — błąd, bez zmiany
      o = o && typeof o === 'object' ? o : {};
      const num = (k, lo, hi) => { if (!Object.hasOwn(o, k)) return undefined; const v = +o[k]; if (!(Number.isFinite(v) && v >= lo && v <= hi)) throw new Error(`burner ${k}: a number ${lo}–${hi}`); return v; };
      const gas = num('gas', 0.1, 1), air = num('air', 0, 1);
      if (Object.hasOwn(o, 'on')) C.burnerOn = !!o.on; if (gas !== undefined) S.gas = gas; if (air !== undefined) S.air = air; burnerUI(); return { on: C.burnerOn, W: heatW() };
    },
    flameTest: (k) => { own(FLAME_SALTS, k, 'flameTest: salt'); doFlameTest(k); return true; },
    stir: (id) => { stir(vOf(id)); return true; },
    speed: (x) => { x = toNum(x); if (![1, 5, 20, 60].includes(x)) throw new Error('speed: 1, 5, 20 or 60 (like the list)'); S.speed = x; $('speed').value = String(x); return x; },
    busy: () => busy() || falling.busy,
    // sec 0–3600, dt 1/240–1 s, najwyżej 100 000 kroków (pętla bez końca nie przejdzie)
    wait(sec, dt = 1 / 30) {
      sec = toNum(sec); dt = toNum(dt);
      if (!(Number.isFinite(sec) && sec >= 0 && sec <= 3600)) throw new Error('wait: seconds 0–3600');
      if (!(Number.isFinite(dt) && dt >= 1 / 240 && dt <= 1)) throw new Error('wait: dt 1/240–1 s');
      const n = Math.ceil(sec / dt - 1e-9); if (n > 1e5) throw new Error('wait: too many steps (sec / dt over 100 000)');
      for (let i = 0; i < n; i++) simStep(i < n - 1 ? dt : sec - dt * (n - 1));   // ostatni krok — tyle, ile zostało
      vesselUI(); return C.simT;
    },
    state: (id) => { const v = byId(id); if (!v) return null; const r = v.mix.report(); return { ...r, foamV: v.foamV, foam: foam.count, total: v.mix.total, look: v.mix.look(v.mix.main), zones: v.mix.zones.length, onBurner: v.onBurner }; },
    _v: (id) => byId(id),
    sel: () => (C.selected ? C.selected.id : null),
    screen: (vid, dy = 0.03) => { const v = vOf(vid), p = v.pos.clone().add(new THREE.Vector3(0, argNum(dy, 'screen: dy', -1, 1), 0)).project(camera), r = cv.getBoundingClientRect(); return [r.left + (p.x + 1) / 2 * r.width, r.top + (1 - p.y) / 2 * r.height]; },
    stand: (x, z, atts = []) => { const p = benchPos(x, z); if (!Array.isArray(atts)) throw new Error('stand: atts — a list'); if (atts.length > BENCH_MAX.holders) throw new Error(`stand: at most ${BENCH_MAX.holders} holders`); const st = newStand(atts.map((a) => { own(ATTACH, a && a.kind, 'stand: holder kind'); return [a.kind, a.h === undefined ? 0.3 : argNum(a.h, 'stand: h', 0.03, 0.58), a.yaw === undefined ? 0 : argNum(a.yaw, 'stand: yaw', -100, 100)]; }), p.setZ(p.z + 0.05)); return st.id; },
    burette: (x, z) => { const o = newBuretteStand(benchPos(x, z)); return { stand: o.st.id, burette: o.b.id }; },
    hold: (standId, i, vid) => { const st = standOf(standId), a = found(Number.isInteger(i) ? st.atts[i] : null, `hold: holder ${i} of the stand`), ok = rigs.hold(st, a, vOf(vid)); standUI(); vesselUI(); return ok; },
    att: (standId, i, o = {}) => {   // wysokość i obrót uchwytu: skończone liczby (inne pola nie wchodzą)
      const st = rigs.stands.find((s) => s.id === standId), a = st && Number.isInteger(i) ? st.atts[i] : null; if (!a) return null;
      // obie wartości sprawdzone przed zmianą; wysokość w granicach pręta, jak suwak
      const has = (k) => isObj(o) && Object.hasOwn(o, k), h = has('h') ? argNum(o.h, 'att h', 0.03, 0.58) : a.h, yaw = has('yaw') ? argNum(o.yaw, 'att yaw', -100, 100) : a.yaw; a.h = h; a.yaw = yaw;
      return { h: a.h, yaw: a.yaw };
    },
    thermo: (vid) => { vOf(vid); const th = rigs.thermos.find((o) => !o.in) || rigs.addThermo(freeSpot(0.03)); rigs.insert(th, byId(vid)); return th.id; },
    reading: (vid) => { const v = vOf(vid), th = rigs.thermoIn(v); return { thermo: th ? th.T : null, burette: v.burette ? rigs.buretteReading(v) : null, P: v.stopper ? v.stopper.P : null }; },
    stopper: (vid, kind, to = null) => { const v = vOf(vid); rigs.setStopper(v, kind, to); return !!v.stopper; },
    tap: (vid, open) => { const b = found(vOf(vid).burette, 'tap: a burette in this vessel'); b.open = typeof open === 'boolean' ? +open : argNum(open, 'tap: open', 0, 1); return b.open; },   // true / false albo stopień otwarcia 0–1
    save: () => { persist(true); return localStorage.getItem(SAVE).length; },
    clear: () => { clearBench(); return true; },   // także w trakcie przelewania: praca przerwana, struga wolna
    condenser: (vid, mode, to = null) => { setCondenser(vOf(vid), mode, to); return true; },
    receiver: (vid) => { receiverUnder(vOf(vid)); return true; },
    funnelIn: (fid, vid) => { const f = vOf(fid); vOf(vid); rigs.release(f); f.onV = vid; return true; },
    splint: (act, vid) => { if (act === 'light') splintLight(); else if (act === 'blow') splintBlow(); else splintTest(byId(vid)); return C.splState; },
    head: (vid) => vOf(vid).head,
    info: (vid) => { const v = vOf(vid); return { cake: v.cake, filterQ: v.filterQ, cond: v.cond ? { rate: v.cond.rate, dist: v.cond.dist, lost: v.cond.lost } : null }; },
    stirrer: (x, z, speed = 0, heat = 0) => {   // położenie na stole (skończone, ±2 m), obroty i grzanie 0–1 (jak suwaki)
      const f = (v, lo, hi, what) => { v = toNum(v); if (!(Number.isFinite(v) && v >= lo && v <= hi)) throw new Error(`stirrer ${what}: ${lo}–${hi}`); return v; };
      x = f(x, -2, 2, 'x'); z = f(z, -2, 2, 'z'); speed = f(speed, 0, 1, 'speed'); heat = f(heat, 0, 1, 'heat');
      const m = addStirrer(new THREE.Vector3(x, TOP, z)); m.speed = speed; m.heat = heat; stirUI(); return m.id;
    },
    // obroty i grzanie 0–1 (jak suwaki); inne pola nie wchodzą
    setStirrer: (id, o) => { const m = stirrerOf(id); if (!isObj(o)) throw new Error('setStirrer: { speed, heat } — numbers 0–1'); const sp = Object.hasOwn(o, 'speed') ? argNum(o.speed, 'setStirrer speed', 0, 1) : m.speed, ht = Object.hasOwn(o, 'heat') ? argNum(o.heat, 'setStirrer heat', 0, 1) : m.heat; m.speed = sp; m.heat = ht; stirUI(); return { T: m.T }; },
    place: (vid, x, y, z) => { const v = vOf(vid); x = argNum(x, 'place x', -2, 2); y = argNum(y, 'place y', TOP - 0.5, TOP + 2); z = argNum(z, 'place z', -2, 2); v.pos.set(x, y, z); v.home.copy(v.pos); return true; },
    stirTop: (id) => { const m = stirrerOf(id); return [m.pos.x, m.pos.y + STIRRER.top, m.pos.z]; },
    // rozdzielacz: nowy na statywie, wstrząśnięcie, spuszczanie (aqOnly — tylko dolna warstwa)
    sep: () => newSepStand().v.id,
    shake: (id) => { const v = vOf(id); if (!v.sep) throw new Error('shake: a separating funnel'); shakeSep(v); return true; },
    drain: (id, aqOnly = true) => { const v = vOf(id), b = found(v.burette, 'drain: a tap (separating funnel or burette)'); b.open = 1; v.drainAq = !!aqOnly; v.drainBot = !!aqOnly && !!v.mix.layers().bot; return true; },
    thermostat: (on = true, Tset = 80) => { Tset = argNum(Tset, 'thermostat: T °C', 0, 500); S.tsOn = !!on; S.tsT = Tset; if (!S.tsOn) C.thermoCut = false; burnerUI(); return { on: S.tsOn, T: S.tsT, cut: C.thermoCut, probe: thermoProbe() && thermoProbe().T }; },
    filings: (g = 0.3) => { sprinkleFilings(argNum(g, 'filings: grams', 0.01, 5)); return true; },
    sparks: () => S.sparks || null,
    // lampa UV: 0 — zgaszona, albo długość fali z UV_LAMPS; x, y — punkt świecenia w ekranie (−1…1)
    uv: (lam = 365, x, y) => {
      lam = toNum(lam); if (lam !== 0) own(UV_LAMPS, lam, 'uv: lamp (nm, 0 — off)');
      const p = x != null ? [argNum(x, 'uv: x', -1, 1), argNum(y, 'uv: y', -1, 1)] : null;
      setUV(lam); if (p) uv.ndc.set(...p); return uv.lam;
    },
    fluo: (id, lam = 365) => { const v = vOf(id); lam = toNum(lam); own(UV_LAMPS, lam, 'fluo: lamp (nm)'); return fluoOf(v.mix, lam); },
    shadows: () => shadow.n,   // ile razy liczono mapy cieni (test)
    merged: () => MERGED,
    cam: (x, y, z, dist, yaw, pitch) => {
      const t = vec([toNum(x), toNum(y), toNum(z)], 3, 'cam: x, y, z');
      dist = dist == null ? null : argNum(dist, 'cam: dist', 0.05, 50); yaw = yaw == null ? null : argNum(yaw, 'cam: yaw'); pitch = pitch == null ? null : argNum(pitch, 'cam: pitch', -1.6, 1.6);
      orbit.target.set(...t); if (dist != null) orbit.dist = dist; if (yaw != null) orbit.yaw = yaw; if (pitch != null) orbit.pitch = pitch; return true;
    },
    cover: (vid, on = true) => { const v = vOf(vid); setCover(v, !!on); return !!v.cover; },
    wet: (vid) => { const v = vOf(vid), c = v.wet; return c ? { Tw: c.Tw, Tc: c.Tc, wallG: massOf(c.mW) * 1000, wallE: c.mW.e * 1000, coverG: massOf(c.mC) * 1000, bottomG: c.mO * 1000, pv: c.nv, fog: v.fog } : null; },
    clearAll: () => { clearAll(); return true; },
    get scope() { return C.scope && C.scope.api; },
    // warunki w pracowni: temperatura −50…100 °C, ciśnienie (atm) jak suwak; null — bez zmiany
    env: (Tc, P) => { Tc = Tc == null ? null : argNum(Tc, 'env: T °C', -50, 100); P = P == null ? null : argNum(P, 'env: P (atm)', P_MIN, P_MAX); setEnv(Tc, P); return { T: ENV.T, P: ENV.P, tbWater: bubble(0, 0).T }; },
    air: () => air.rows().map((q) => ({ k: q.k, mg: q.c, nds: q.nds })),
    // dygestorium: wentylator (tak / nie), otwarcie szyby 0–0,75 m
    hood: (o = {}) => {
      if (!isObj(o)) throw new Error('hood: { fan, sash }');
      const sash = Object.hasOwn(o, 'sash') ? argNum(o.sash, 'hood: sash (m)', 0, 0.75) : undefined;
      if (Object.hasOwn(o, 'fan')) C.hoodFan = !!o.fan; if (sash !== undefined) HOOD.setSash(sash);
      return { fan: C.hoodFan, sash: HOOD.sash, vFace: faceV(), x: HOOD_X, work: HOOD.work };
    },
    rack: (x, z, n = 0) => { const p = benchPos(x, z); n = argNum(n, 'rack: tubes', 0, 12); if (!Number.isInteger(n)) throw new Error('rack: tubes — a whole number 0–12'); const r = addRack(p, n); return [...r.tubes.values()]; },
    // metale: przełożenie (z półki albo z naczynia from), stan kawałków
    metal: (vid, sym, grams, from = null) => {
      const dst = vOf(vid); own(METALS, sym, 'metal: element'); grams = argNum(grams, 'metal: grams', 0.001, 100);
      const src = from != null ? vOf(from) : found(metalJar(sym), `metal: a jar of ${sym}`); return moveMetal(src, dst, sym, grams);
    },
    metals: (vid) => { const v = vOf(vid); if (!v.metals) throw new Error('metals: a vessel from the bench'); return { pieces: v.metals.map((p) => ({ sym: p.sym, g: +(p.m * 1000).toFixed(4), T: +p.T.toFixed(1), liq: +p.liq.toFixed(2), state: p.state, burn: p.burn, gas: p.gas, ox: +p.ox.toFixed(2), y: p.y, coat: p.coat, tree: p.tree })), ash: v.ash, hgVap: v.hgVap || 0, head: v.head }; },
    // ogniwo: mode, naczynia a, b (ogniwo) albo v (elektroliza), elektrody ka, kb, kc, kn, napięcie U 0–12 V, closed; inne pola nie wchodzą
    electro: (o = {}) => {
      if (!isObj(o)) throw new Error('electro: { mode, a, b, v, ka, kb, kc, kn, U, closed }');
      const c = {};
      if (Object.hasOwn(o, 'mode')) { if (o.mode !== 'galvanic' && o.mode !== 'electrolysis') throw new Error('electro mode: "galvanic" or "electrolysis"'); c.mode = o.mode; }
      for (const k of ['a', 'b', 'v']) if (Object.hasOwn(o, k)) c[k] = o[k] == null ? null : vOf(o[k]).id;
      for (const k of ['ka', 'kb', 'kc', 'kn']) if (Object.hasOwn(o, k)) { if (!ELECTRODES.includes(o[k])) throw new Error(`electro ${k}: one of ${ELECTRODES.join(', ')}`); c[k] = o[k]; }
      if (Object.hasOwn(o, 'U')) c.U = argNum(o.U, 'electro U (V)', 0, 12);
      if (Object.hasOwn(o, 'closed')) c.closed = !!o.closed;
      Object.assign(ecfg, c); buildCell(); return !!C.cell;
    },
    cell: () => (C.cell && C.cell.last ? { I: C.cell.last.I, U: C.cell.last.U, emf: C.cell.last.emf, Q: C.cell.Q, cath: C.cell.last.cath && C.cell.last.cath.r.label, anode: C.cell.last.anode && C.cell.last.anode.r.label, els: cellEls().map((e) => ({ kind: e.kind, mass: e.mass, dep: e.deposit })) } : null),
    // kamera termowizyjna: null — wyłączona, albo zakres [od, do] z listy okna
    thermal: (r = null) => {
      const val = r == null ? '' : Array.isArray(r) ? r.join(',') : null, ok = [...$('thermo').options].map((op) => op.value);
      if (!ok.includes(val)) throw new Error(`thermal: null or one of ${ok.filter(Boolean).map((x) => `[${x}]`).join(', ')}`);
      $('thermo').value = val; $('thermo').onchange(); return thermal.on;
    },
    view(target = [0.1, TOP + 0.12, 0.05], dist = 1.15, yaw = 0.18, pitch = 0.3) { target = vec(target, 3, 'view: target'); dist = argNum(dist, 'view: dist', 0.05, 50); yaw = argNum(yaw, 'view: yaw'); pitch = argNum(pitch, 'view: pitch', -1.6, 1.6); orbit.target.set(...target); Object.assign(orbit, { dist, yaw, pitch }); },
  };
  void api;
}
