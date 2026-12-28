// Laboratorium chemiczne — zapis stołu, czyszczenie, warunki pracowni, stanowisko pod nazwą, zaznaczenie.
// Część laboratorium (chemistry.js): kontekst C (context.js) — nazwy innych części rozpakowane na początku,
// a te, które powstają później albo się zmieniają, jako C.nazwa; swoje udostępnia przez share.
import * as THREE from '../../../vendor/three/three.module.js';
import { ENV } from '../../behaviors/land/chem/env.js';
import { bubble } from '../../behaviors/land/chem/chem.js';
import { restorePiece, METALS } from '../../behaviors/land/chem/metals.js';
import { cleanBench, restoreMix, benchLost, BENCH_MAX } from '../../scene/chemistry.js';
import { T, num } from '../building-materials/lang.js';
import { listAssets, saveAsset, getAsset, removeAsset } from '../../scene/assets.js';
import { share } from './context.js';

export function createBenchSave(C) {
  const { $, CAMS, DEMOS, HOOD, KEY, S, addRack, addStirrer, air, burnerUI, busy, byId, el, falling, foam, glassOf,
    hoodUI, makeVessel, opt, putInRack, racks, refill, removeRack, removeStirrer, rigs, ring, save, scene, setCam,
    shelfV, standUI, status, steam, stirUI, stirrers, vesselUI, vessels, world } = C;
  share(C, { P_MAX: () => P_MAX, P_MIN: () => P_MIN, SAVE: () => SAVE, clearAll: () => clearAll,
    clearBench: () => clearBench, demoUI: () => demoUI, loadSetup: () => loadSetup, persist: () => persist,
    prepDemo: () => prepDemo, restore: () => restore, saveSetup: () => saveSetup, saveT: () => saveT,
    select: () => select, setEnv: () => setEnv },
    { saveT: (v) => { saveT = v; } });

  /* ---------------- zapis stołu ---------------- */
  // naczynia (rodzaj, miejsce, zawartość ze strefami i osadami, temperatura, korek, kurek biurety), statywy z uchwytami
  // i tym, co trzymają, termometry, palnik — w przeglądarce; odtwarzane przy następnym otwarciu
  const SAVE = KEY + '.bench';
  function snapshot() {
    const G = glassOf(), ix = (v) => G.indexOf(v);
    return {
      v: G.map((v) => ({ gid: v.gid, pos: (v.anim && v.anim.dest || v.pos).toArray().map((x) => +x.toFixed(4)), onBurner: v.onBurner, T: +v.mix.T.toFixed(2), zones: v.mix.zones.map((z) => ({ V: z.V, n: z.n, s: z.s, sed: z.sed })), total: v.mix.total, orgs: v.mix.orgs.map((b) => ({ V: b.V, n: b.n })), cover: !!v.cover, mgN0: v.mix.mgN0, foamV: v.foamV,
        stopper: v.stopper ? { kind: v.stopper.kind, to: v.stopper.to ? ix(byId(v.stopper.to)) : -1, n: v.stopper.nHead } : null, open: v.burette ? v.burette.open : 0, cake: v.cake || null, onV: v.onV ? ix(byId(v.onV)) : -1, cond: v.cond ? { mode: v.cond.mode, to: v.cond.to ? ix(byId(v.cond.to)) : -1, water: v.cond.water } : null, head: v.head || null,
        metals: v.metals.map((p) => ({ sym: p.sym, m: p.m, mi: p.mi, T: +p.T.toFixed(2), liq: p.liq, nuc: p.nuc, ox: p.ox, x: p.x, z: p.z, form: p.form, am: p.am, tree: p.tree, treeK: p.treeK, coat: p.coat, coatCol: p.coatCol })), ash: v.ash, hgVap: v.hgVap || 0 })),
      st: rigs.stands.map((st) => ({ pos: st.pos.toArray(), yaw: st.yaw, atts: st.atts.map((a) => ({ kind: a.kind, h: a.h, yaw: a.yaw, holds: a.holds ? ix(byId(a.holds)) : -1 })) })),
      th: rigs.thermos.map((th) => ({ in: th.in ? ix(byId(th.in)) : -1, pos: th.pos.toArray(), T: th.T })),
      burner: C.burnerOn, demo: S.demo, stir: stirrers.map((m) => ({ pos: m.pos.toArray(), speed: m.speed, heat: m.heat })),
      racks: racks.map((r) => ({ pos: r.pos.toArray(), tubes: [...r.tubes].map(([i, vid]) => [i, ix(byId(vid))]) })),
    };
  }
  let saveT = 0;
  function persist(force) { if (!force && (busy() || falling.busy)) return; try { localStorage.setItem(SAVE, JSON.stringify(snapshot())); } catch { /* bez zapisu */ } }
  function restore(D0) {   // D0: stanowisko (zasób „chemistry”); bez niego — ostatni stan z przeglądarki
    let D = D0 || null; if (!D) { try { D = JSON.parse(localStorage.getItem(SAVE) || 'null'); } catch { D = null; } }
    D = cleanBench(D); if (!D) return false;   // zapis sprawdzony (js/scene/chemistry.js): zła pozycja pominięta, liczby poprawne
    const V = [];
    for (const q of D.v) {
      if (!q) { V.push(null); continue; }
      const v = makeVessel(q.gid, { pos: new THREE.Vector3(...q.pos) }); V.push(v);
      restoreMix(v.mix, q); v.foamV = q.foamV; v.onBurner = q.onBurner;
      if (v.burette) v.burette.open = q.open;
      if (q.cover) C.setCover(v, true);
      v.metals = q.metals.map(restorePiece); v.ash = { ...q.ash }; v.hgVap = q.hgVap;
    }
    D.v.forEach((q, i) => { const v = V[i]; if (!v) return; if (q.cake && v.cake) v.cake = { ...q.cake }; if (q.onV >= 0 && V[q.onV]) v.onV = V[q.onV].id; if (q.cond) { C.setCondenser(v, q.cond.mode, q.cond.to >= 0 && V[q.cond.to] ? V[q.cond.to].id : null); v.cond.water = q.cond.water !== false; } if (q.head) v.head = { ...q.head }; });
    D.v.forEach((q, i) => { const v = V[i]; if (v && q.stopper) { rigs.setStopper(v, q.stopper.kind, q.stopper.to >= 0 && V[q.stopper.to] ? V[q.stopper.to].id : null); if (q.stopper.n) v.stopper.nHead = q.stopper.n; } });
    for (const s0 of D.st || []) { const st = rigs.addStand(new THREE.Vector3(...s0.pos), s0.yaw || 0); for (const a0 of s0.atts || []) { const a = rigs.addAtt(st, a0.kind, { h: a0.h, yaw: a0.yaw }); if (a0.holds >= 0 && V[a0.holds]) rigs.hold(st, a, V[a0.holds]); } }
    for (const t0 of D.th || []) { const th = rigs.addThermo(new THREE.Vector3(...t0.pos)); th.T = t0.T; if (t0.in >= 0 && V[t0.in]) rigs.insert(th, V[t0.in]); }
    for (const r0 of D.racks || []) { const r = addRack(new THREE.Vector3(...r0.pos)); for (const [i, k] of r0.tubes) if (V[k] && i < r.obj.slots.length && !r.tubes.has(i)) putInRack(V[k], r, i); }
    for (const m0 of D.stir || []) { const m = addStirrer(new THREE.Vector3(...m0.pos)); m.speed = m0.speed; m.heat = m0.heat; } stirUI();
    C.burnerOn = D.burner; burnerUI(); if (D.demo && DEMOS[D.demo]) { S.demo = D.demo; $('demo').value = D.demo; }
    noDemo(); select(V.find(Boolean) || null);
    return true;
  }
  // pokaz odłożony: jego naczyń już nie ma, więc i zrobione kroki się nie liczą
  function noDemo() { C.demoObj = null; C.demoDone = new Set(); demoUI(); }
  function clearBench() { C.stopWork(); C.clearCell(); C.elecUI(); for (const r of [...racks]) removeRack(r); for (const v of glassOf()) { rigs.setStopper(v, null); C.setCondenser(v, null); } rigs.clear(); for (const v of glassOf()) C.dropGlass(v); for (const m of [...stirrers]) removeStirrer(m); C.selStand = null; standUI(); select(null); foam.clear(); steam.clear(); C.burnerOn = false; burnerUI(); }
  function prepDemo(id) { if (busy()) return; const D = typeof id === 'string' && Object.hasOwn(DEMOS, id) ? DEMOS[id] : null; if (!D) return; clearBench(); S.demo = id; $('demo').value = id; save(); C.demoObj = D.setup(); C.demoDone = new Set(); S.speed = 1; $('speed').value = '1'; demoUI(); setCam(CAMS[Object.keys(CAMS)[0]]); }
  function demoUI() {
    const D = DEMOS[S.demo]; if (!D) { $('demoBox').replaceChildren(); return; }
    const kids = [el('h3', { className: 'chemH', textContent: T(D.name, D.nameEn) }), el('p', { className: 'note', textContent: T(D.text[0], D.text[1]) })];
    const st = el('div', { className: 'chemSteps' });
    D.steps.forEach(([t, fn], i) => { const b = el('button', { type: 'button', textContent: `${i + 1}. ${t}`, className: C.demoDone.has(i) ? 'done' : '' }); b.onclick = () => { if (!C.demoObj) prepDemo(S.demo); if (busy()) return status(T('Poczekaj, aż skończy się poprzednia czynność.', 'Wait until the previous action finishes.')); fn(C.demoObj); C.demoDone.add(i); demoUI(); }; st.append(b); });
    kids.push(st); $('demoBox').replaceChildren(...kids);
  }
  $('demo').replaceChildren(...Object.entries(DEMOS).map(([k, D]) => opt(k, T(D.name, D.nameEn)))); $('demo').value = S.demo;
  $('demo').onchange = () => { S.demo = $('demo').value; save(); noDemo(); };
  $('prep').onclick = () => prepDemo($('demo').value);
  $('speed').value = String(S.speed); $('speed').onchange = () => { S.speed = +$('speed').value; save(); };
  $('clear').onclick = () => { if (!busy()) { clearBench(); noDemo(); } };
  // wyczyść wszystko: stół (jak wyżej), a do tego pełne butelki i słoiki, powietrze pracowni, ogień, rozprysk oleju,
  // łuczywko, lampa UV i termowizja wyłączone, czas × 1 od zera, dygestorium i szafa jak na początku
  function clearAll() {
    clearBench(); noDemo();
    for (const v of shelfV) { if (v.reagent) refill(v); else if (v.metalJar) v.stockG = METALS[v.metalJar].stock; v.pos.copy(v.home); v.quat.identity(); }
    for (const f of C.fires.values()) { scene.remove(f.a, f.b, f.light); f.a.material.dispose(); f.b.material.dispose(); } C.fires.clear();
    C.oilSpray.life.fill(0); for (const k in air.c) air.c[k] = 0;
    C.splState = 'cold'; C.splintUI && C.splintUI(); if (C.scope) C.scope.api.reset();
    C.setUV(0); if ($('thermo').value) { $('thermo').value = ''; $('thermo').onchange(); }
    S.speed = 1; $('speed').value = '1'; C.simT = 0;
    C.hoodFan = true; S.hoodFan = true; HOOD.setSash(0.45); S.sash = 0.45; S.cabOpen = false; hoodUI();
    save(); status(T('Pracownia wyczyszczona — wszystko jak na początku.', 'The lab is cleared — everything as at the start.'));
  }
  $('clearAll').onclick = () => clearAll();
  // suwaki warunków: temperatura −50…100 °C, ciśnienie 0,05…10 atm (skala logarytmiczna)
  const P_MIN = 0.05, P_MAX = 10, pOfX = (x) => P_MIN * (P_MAX / P_MIN) ** (x / 100), xOfP = (p) => 100 * Math.log(p / P_MIN) / Math.log(P_MAX / P_MIN);
  function envUI() {
    $('envT').value = String(ENV.T); $('envTo').textContent = `${num(ENV.T, 0)} °C`;
    $('envP').value = String(xOfP(ENV.P)); $('envPo').textContent = `${num(ENV.P, ENV.P < 1 ? 2 : 1)} atm · ${T('woda wrze w', 'water boils at')} ${num(bubble(0, 0).T, 0)} °C`;
  }
  function setEnv(Tc, P) {
    if (Tc != null) ENV.T = Math.round(Math.max(-50, Math.min(100, Tc))); if (P != null) ENV.P = Math.max(P_MIN, Math.min(P_MAX, P));
    S.envT = ENV.T; S.envP = ENV.P; save();
    // zakorkowane butelki na półkach od dawna mają temperaturę pracowni; reszta (naczynia, termometry, płyty) dochodzi do niej sama
    for (const v of shelfV) if (v.reagent) { refill(v); v.calm = 1e9; }   // świeży zapas w temperaturze pracowni (bez kroku chemii)
    envUI();
  }
  $('envT').oninput = () => setEnv(+$('envT').value, null);
  $('envP').oninput = () => setEnv(null, +pOfX(+$('envP').value).toPrecision(2));
  envUI();

  /* ---------------- stanowisko pod nazwą: zasób „chemistry” (prefabrykat chem/setup w edytorze sceny) ---------------- */
  function fillSaved(cur = '') {
    const names = listAssets('chemistry');
    $('savedSel').replaceChildren(el('option', { value: '', textContent: names.length ? '—' : T('jeszcze brak', 'none yet') }), ...names.map((n) => el('option', { value: n, textContent: n })));
    $('savedSel').value = names.includes(cur) ? cur : '';
  }
  function saveSetup(n) {
    n = String(n || '').trim(); if (!n) throw new Error(T('podaj nazwę stanowiska', 'give the setup a name'));
    if (busy()) throw new Error(T('poczekaj, aż skończy się poprzednia czynność', 'wait until the previous action finishes'));
    const D = snapshot(); if (benchLost(D)) throw new Error(T(`za dużo sprzętu, żeby zapisać całość: najwyżej ${BENCH_MAX.vessels} naczyń, ${BENCH_MAX.stands} statywów po ${BENCH_MAX.holders} uchwytów, ${BENCH_MAX.thermos} termometrów, ${BENCH_MAX.stirrers} mieszadeł i ${BENCH_MAX.racks} stojaków`, `too much equipment to save it all: at most ${BENCH_MAX.vessels} vessels, ${BENCH_MAX.stands} stands with ${BENCH_MAX.holders} holders each, ${BENCH_MAX.thermos} thermometers, ${BENCH_MAX.stirrers} stirrers and ${BENCH_MAX.racks} racks`));
    if (!saveAsset('chemistry', n, D)) throw new Error(T('przeglądarka nie pozwoliła zapisać', 'the browser did not let me save'));
    fillSaved(n); return n;
  }
  let lost = 0;   // ile sprzętu z ostatnio wczytanego zapisu pominięto (zły wpis albo ponad limit)
  function loadSetup(n) {
    const a = getAsset('chemistry', n); if (!a) throw new Error(T(`nie ma zapisanego stanowiska „${n}”`, `no saved setup "${n}"`));
    if (busy()) throw new Error(T('poczekaj, aż skończy się poprzednia czynność', 'wait until the previous action finishes'));
    // najpierw sprawdzony zapis, potem stół: zły zasób nie kasuje bieżącej pracy, a przerwane odtwarzanie ją przywraca
    const D = cleanBench(a); if (!D) throw new Error(T(`stanowisko „${n}” jest uszkodzone — stół zostaje bez zmian`, `the setup "${n}" is damaged — the bench stays as it is`));
    const before = snapshot(); clearBench(); noDemo();
    try { restore(D); } catch (e) { clearBench(); restore(before); throw new Error(T(`nie udało się odtworzyć stanowiska „${n}” (${e.message}) — wróciło poprzednie`, `the setup "${n}" could not be rebuilt (${e.message}) — the previous one is back`)); }
    lost = benchLost(a, D); persist(true); $('saveName').value = n; return glassOf().length;
  }
  fillSaved();
  $('saveSetup').onclick = () => { try { const n = saveSetup($('saveName').value); status(T(`Zapisano „${n}”.`, `Saved "${n}".`)); } catch (e) { status(e.message); } };
  $('savedSel').onchange = () => { const n = $('savedSel').value; if (!n) return; try { loadSetup(n); status(T(`Wczytano „${n}”.`, `Loaded "${n}".`) + (lost ? T(` Pominięte: ${lost} (uszkodzone albo ponad limit).`, ` Left out: ${lost} (damaged or over the limit).`) : '')); } catch (e) { status(e.message); } };
  $('delSetup').onclick = () => { const n = $('savedSel').value || $('saveName').value.trim(); if (!n) return; if (!removeAsset('chemistry', n)) { status(T('Nie usunięto: przeglądarka nie pozwoliła zapisać (pamięć pełna albo zablokowana).', 'Not deleted: the browser did not let me save (storage full or blocked).')); return; } fillSaved(); status(T(`Usunięto „${n}”.`, `Deleted "${n}".`)); };

  function select(v) {
    C.selected = v; ring.visible = !!v && !v.reagent && !v.heldBy && !v.burette; C.elemSel.dst = null; vesselUI(); C.elemUI();
  }
}
