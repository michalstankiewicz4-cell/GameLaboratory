// Laboratorium chemiczne — okna: Sprzęt, statywy, Naczynie, mieszadło, palnik, próba płomieniowa, termostat.
// Część laboratorium (chemistry.js): kontekst C (context.js) — nazwy innych części rozpakowane na początku,
// a te, które powstają później albo się zmieniają, jako C.nazwa; swoje udostępnia przez share.
import * as THREE from '../../../vendor/three/three.module.js';
import { GLASS } from '../../models/chem/glassware.js';
import { ENV } from '../../behaviors/land/chem/env.js';
import { massOf, FLUE_H2O } from '../../behaviors/land/chem/condense.js';
import { REAGENT_CATS, REAGENTS, reagentCat, VOLATILE, ETOH, SOLIDS, ORG, SPECIES, gasVolume, FESCN, EQUATIONS, REDOX_EQ, FLAME_SALTS } from '../../behaviors/land/chem/chem.js';
import { METALS, nice, ashMass, METAL_EQ } from '../../behaviors/land/chem/metals.js';
import { AIR_LIMITS } from '../../behaviors/land/chem/air.js';
import { STIRRER } from '../../models/chem/instruments.js';
import { ATTACH } from '../../models/chem/stand.js';
import { BENCH_MAX } from '../../scene/chemistry.js';
import { T, num } from '../building-materials/lang.js';
import { share } from './context.js';

export function createWindows(C) {
  const { $, BURNER_POS, S, TOP, addGlass, addRack, addReagent, addStirrer, byId, el, flight, freeSpot, fromCupboard,
    glassOf, hooks, lit, makeVessel, onStirrer, pour, radiusOf, removeStirrer, removeVessel, rigs, save, scene,
    sprinkleFilings, status, stir, stirrers, toBurner, vessels } = C;
  share(C, { reagentGroups: () => reagentGroups, FLAME_Y: () => FLAME_Y, burnerUI: () => burnerUI, doFlameTest: () => doFlameTest, glassUI: () => glassUI,
    heatFor: () => heatFor, heatW: () => heatW, loop: () => loop, newBuretteStand: () => newBuretteStand,
    newSepStand: () => newSepStand, newStand: () => newStand, opt: () => opt, selectStand: () => selectStand,
    shakeSep: () => shakeSep, standUI: () => standUI, statRows: () => statRows, stepThermostat: () => stepThermostat,
    stirUI: () => stirUI, swatch: () => swatch, thermoNote: () => thermoNote, thermoProbe: () => thermoProbe,
    uiInUse: () => uiInUse, vesselNumbers: () => vesselNumbers, vesselUI: () => vesselUI });

  /* ---------------- okna ---------------- */
  const opt = (v, t) => el('option', { value: String(v), textContent: t });
  const statRows = (rows) => el('div', { className: 'stats' }, ...rows.flatMap(([a, b]) => [el('span', { textContent: a }), typeof b === 'string' ? el('b', { textContent: b }) : b]));
  function glassUI() {
    const ids = ['beaker100', 'beaker250', 'beaker600', 'flask250', 'flask500', 'rbf250', 'cylinder100', 'funnel', 'tube'];
    const btn = (t, fn) => { const b = el('button', { type: 'button', textContent: t }); b.onclick = () => { try { fn(); } catch (e) { status(e.message); } }; return b; };
    $('glassCat').replaceChildren(
      el('h3', { className: 'chemH', textContent: T('Szkło', 'Glassware') }),
      el('div', { className: 'chemGrid' }, ...ids.map((k) => btn(T(GLASS[k].name, GLASS[k].nameEn), () => { const spot = freeSpot(GLASS[k].D / 2), v = addGlass(k, spot); if (hooks.placed) hooks.placed(v); else fromCupboard(v, spot); }))),
      el('h3', { className: 'chemH', textContent: T('Stojaki na probówki', 'Test-tube racks') }),
      el('div', { className: 'chemGrid' }, btn(T('Stojak na probówki (2 × 6)', 'Test-tube rack (2 × 6)'), () => addRack(freeSpot(0.1))), btn(T('Stojak z 6 probówkami', 'Rack with 6 test tubes'), () => addRack(freeSpot(0.1), 6))),
      el('h3', { className: 'chemH', textContent: T('Statywy i uchwyty', 'Stands and clamps') }),
      el('div', { className: 'chemGrid' },
        btn(T('Statyw (sam pręt)', 'Stand (rod only)'), () => newStand([])),
        btn(T('Statyw z łapą', 'Stand with a clamp'), () => newStand([['clamp', 0.25]])),
        btn(T('Statyw z pierścieniem', 'Stand with a ring'), () => newStand([['ring', 0.2]])),
        btn(T('Statyw z biuretą 50 ml', 'Stand with a 50 ml burette'), () => newBuretteStand()),
        btn(T('Statyw z rozdzielaczem 250 ml', 'Stand with a 250 ml separatory funnel'), () => newSepStand())),
      el('h3', { className: 'chemH', textContent: T('Przyrządy', 'Instruments') }),
      el('div', { className: 'chemGrid' }, btn(T('Mieszadło magnetyczne z grzaniem', 'Magnetic stirrer with hotplate'), () => { addStirrer(freeSpot(0.15)); if (window.LabWindows) window.LabWindows.show('stirrer', true); }), btn(T('Termometr −10…110 °C', 'Thermometer −10…110 °C'), () => { const th = rigs.addThermo(freeSpot(0.03)); if (C.selected && !C.selected.reagent && !C.selected.burette) rigs.insert(th, C.selected); vesselUI(); })),
      el('p', { className: 'note', textContent: T('Naczynie przeciągnięte nad wolny uchwyt statywu zostaje w nim chwycone. Statyw też da się przeciągać; uchwyty dodaje się i ustawia (wysokość, obrót) w oknie Statyw.', 'A vessel dragged over a free stand clamp is gripped by it. Stands can be dragged too; clamps are added and set (height, turn) in the Stand window.') }));
  }
  // odczynniki w listach wyboru pogrupowane według kategorii (REAGENT_CATS)
  function reagentGroups(filter = () => true) {
    const out = [];
    for (const [c, pl, en] of REAGENT_CATS) {
      const items = Object.entries(REAGENTS).filter((e) => reagentCat(e[0]) === c && filter(e)); if (!items.length) continue;
      const g = el('optgroup', { label: T(pl, en) }); g.append(...items.map(([k, R]) => opt(k, T(R.name, R.nameEn)))); out.push(g);
    }
    return out;
  }
  function newStand(atts, pos) {
    const p = pos || freeSpot(0.1), st = rigs.addStand(p.clone().add(new THREE.Vector3(0, 0, -0.05)));
    for (const [k, h, yaw] of atts) rigs.addAtt(st, k, { h, yaw: yaw || 0 });
    selectStand(st); return st;
  }
  function newBuretteStand(pos) {
    const st = newStand([['burette', 0.56]], pos), b = makeVessel('burette', { pos: st.pos.clone() });
    rigs.hold(st, st.atts[0], b); C.select(b); standUI(); return { st, b };
  }
  // rozdzielacz w łapie statywu i zlewka pod wylotem kurka
  function newSepStand(pos) {
    const st = newStand([['clamp', 0.42]], pos), v = makeVessel('sep250', { pos: st.pos.clone() });
    rigs.hold(st, st.atts[0], v); C.select(v); standUI(); return { st, v };
  }
  // wstrząśnięcie zamkniętym rozdzielaczem: emulsja (krople jednej cieczy w drugiej) — duża powierzchnia granicy faz
  function shakeSep(v) { v.mix.emul = 1; v.stir = 1; v.stirT = 1.5; status(T('Wstrząśnięty — warstwy rozdzielą się za kilkanaście sekund.', 'Shaken — the layers will separate in some seconds.')); }
  function selectStand(st) { C.selStand = st; standUI(); if (window.LabWindows) window.LabWindows.show('stand', true); }
  function standUI() {
    const box = $('standBox'), st = C.selStand && rigs.stands.includes(C.selStand) ? C.selStand : null;
    if (!st) { box.replaceChildren(el('p', { className: 'note', textContent: T('Kliknij statyw na stole albo dodaj go w oknie Sprzęt.', 'Click a stand on the bench or add one in the Equipment window.') })); return; }
    const kids = [el('h3', { className: 'chemH', textContent: `${T('Statyw', 'Stand')} #${st.id}` })];
    const yw = el('input', { type: 'range', min: 0, max: 360, step: 5, value: Math.round(st.yaw * 180 / Math.PI) }), yo = el('output', { textContent: `${Math.round(st.yaw * 180 / Math.PI)}°` }); yw.oninput = () => { st.yaw = +yw.value * Math.PI / 180; yo.textContent = `${yw.value}°`; };
    kids.push(el('div', { className: 'chemRow' }, el('span', { textContent: T('Obrót podstawy', 'Base turn') }), yw, yo));
    for (const a of st.atts) {
      kids.push(el('h3', { className: 'chemH', textContent: T(ATTACH[a.kind].name, ATTACH[a.kind].nameEn) }));
      const hh = el('input', { type: 'range', min: 0.03, max: 0.58, step: 0.005, value: a.h }), ho = el('output', { textContent: `${num(a.h * 100, 1)} cm` }); hh.oninput = () => { a.h = +hh.value; ho.textContent = `${num(a.h * 100, 1)} cm`; const v = a.holds && byId(a.holds), p = v && rigs.heldPose(v); if (p && p.y < TOP + 0.001) { a.h += TOP + 0.001 - p.y; } };
      const ay = el('input', { type: 'range', min: -180, max: 180, step: 5, value: Math.round(a.yaw * 180 / Math.PI) }), ao = el('output', { textContent: `${Math.round(a.yaw * 180 / Math.PI)}°` }); ay.oninput = () => { a.yaw = +ay.value * Math.PI / 180; ao.textContent = `${ay.value}°`; };
      const hs = el('select', {}); hs.append(opt('', T('— pusty —', '— empty —')), ...vessels.filter((v) => !v.reagent && ((a.kind === 'burette') === !!v.burette) && (!v.heldBy || v.id === a.holds)).map((v) => opt(v.id, `${v.name} #${v.id}`))); hs.value = a.holds ? String(a.holds) : '';
      hs.onchange = () => { if (!hs.value) { const v = byId(a.holds); rigs.release(v); if (v && !v.burette) { const p = freeSpot(radiusOf(v)); flight(v, p, new THREE.Quaternion(), 0.9); } } else { const v = byId(+hs.value); if (v && !v.anim) { rigs.hold(st, a, v); } } standUI(); vesselUI(); };
      const del = el('button', { type: 'button', textContent: T('Zdejmij uchwyt', 'Remove clamp') }); del.onclick = () => { const v = a.holds && byId(a.holds); rigs.removeAtt(st, a); if (v && v.burette) removeVessel(v); standUI(); };
      kids.push(el('div', { className: 'chemRow' }, el('span', { textContent: T('Wysokość', 'Height') }), hh, ho), el('div', { className: 'chemRow' }, el('span', { textContent: T('Obrót', 'Turn') }), ay, ao), el('div', { className: 'chemRow' }, el('span', { textContent: T('Trzyma', 'Holds') }), hs), el('div', { className: 'btns' }, del));
    }
    const add = (k) => { const b = el('button', { type: 'button', textContent: `+ ${T(ATTACH[k].name, ATTACH[k].nameEn)}`, disabled: st.atts.length >= BENCH_MAX.holders }); b.onclick = () => { const top = st.atts.reduce((m, a) => Math.max(m, a.h), 0.1); rigs.addAtt(st, k, { h: Math.min(0.55, top + 0.12) }); standUI(); }; return b; };
    const rm = el('button', { type: 'button', textContent: T('Zabierz statyw', 'Take the stand away') }); rm.onclick = () => { for (const a of st.atts) { const v = a.holds && byId(a.holds); if (v && v.burette) removeVessel(v); } rigs.removeStand(st); C.selStand = null; standUI(); vesselUI(); };
    kids.push(el('div', { className: 'btns' }, add('clamp'), add('burette'), add('ring')), el('div', { className: 'btns' }, rm));
    kids.push(el('p', { className: 'note', textContent: T('Łącznik krzyżowy przesuwa się po pręcie (wysokość) i obraca wokół niego. Łapa chwyta kolbę za szyjkę, zlewkę i probówkę za ściankę; pierścień z siatką nad palnikiem grzeje jak trójnóg; w łapie do biuret — biureta.', 'The boss head slides along the rod (height) and turns around it. The clamp grips a flask by the neck, a beaker or a tube by the wall; a ring with gauze over the burner heats like the tripod; the burette clamp holds a burette.') }));
    box.replaceChildren(...kids);
  }
  const fmtC = (c) => (c >= 0.1 ? `${num(c, 2)} M` : c >= 1e-3 ? `${num(c * 1000, 1)} mM` : `${num(c * 1e6, 0)} µM`);
  const swatch = (rgb) => { const s = el('span', { className: 'chemSwatch' }); s.style.background = `rgb(${rgb.map((v) => Math.round(255 * Math.min(1, v) ** (1 / 2.2))).join(',')})`; return s; };
  let uiT = 0;
  // okno odświeżane co 0,4 s nie przebudowuje się, gdy użytkownik obsługuje w nim listę albo suwak (inaczej rozwinięta
  // lista zamyka się przy przebudowie); po wyborze z listy fokus wraca do strony i odświeżanie rusza
  let uiPress = null;
  addEventListener('pointerdown', (e) => { uiPress = e.target.closest && e.target.closest('aside') ? e.target.closest('aside') : null; }, true);
  addEventListener('pointerup', () => { uiPress = null; }, true);
  const uiInUse = (sel) => { const box = $(sel.slice(1)), a = document.activeElement; return !!box && ((a && box.contains(a) && /^(SELECT|INPUT|TEXTAREA)$/.test(a.tagName)) || (uiPress && uiPress.contains(box))); };
  addEventListener('change', (e) => { const t = e.target; if (t && (t.tagName === 'SELECT' || t.type === 'range') && t.closest('aside')) t.blur(); }, true);
  // okno Naczynie; full: z kontrolkami (listy, suwaki, przyciski); into: zbuduj w podanym elemencie zamiast w oknie
  function vesselUI(full = true, into = null) {
    const box = into || $('vessel'), v = C.selected;
    if (!v) { box.replaceChildren(el('p', { className: 'note', textContent: T('Kliknij naczynie na stole albo dodaj nowe w oknie Szkło.', 'Click a vessel on the bench or add one in the Glassware window.') })); return; }
    const rep = v.mix.report(), ml = (rep.V + rep.orgs.reduce((a, o) => a + o.V, 0)) * 1000, look = v.mix.look(v.mix.main);
    const kids = [el('h3', { className: 'chemH', textContent: v.name })];
    const ph = rep.pH;
    kids.push(statRows([[T('Objętość', 'Volume'), `${num(ml, ml < 10 ? 1 : 0)} ml${v.g.cap ? ` / ${v.g.cap} ml` : ''}`], [T('Temperatura', 'Temperature'), `${num(rep.T, 1)} °C`], ...(rep.ice > 1e-6 || (rep.tf != null && rep.T < 4) ? [[T('Lód / krzepnie w', 'Ice / freezes at'), `${num(rep.ice * 1000, 1)} g · ${num(rep.tf ?? 0, 1)} °C`]] : []), [T('pH', 'pH'), ph === null ? '—' : num(ph, 2) + (rep.phiE > 0.5 ? T(' (w etanolu — orientacyjnie)', ' (in ethanol — approximate)') : '')], ...(rep.phiE > 0.01 ? [[T('Etanol / wrzenie', 'Ethanol / boils at'), `${num(rep.phiE * 100, 0)} ${T("% obj.", "% vol")} · ${num(rep.tb, 1)} °C`]] : []), [T('Barwa', 'Colour'), el('b', {}, swatch(look.turb > 0.2 ? look.tcol : look.T), document.createTextNode(look.turb > 0.3 ? T('mętny', 'cloudy') : look.T.every((x) => x > 0.9) ? T('bezbarwny', 'colourless') : T('klarowny', 'clear')))], ...(heatFor(v) > 0 ? [[T('Grzanie z palnika', 'Burner heating'), `${num(heatFor(v), 0)} W`]] : []), ...(onStirrer(v) ? [[T('Na mieszadle', 'On the stirrer'), `${Math.round(onStirrer(v).speed * STIRRER.rpmMax)} ${T('obr./min', 'rpm')} · ${T('płyta', 'plate')} ${num(onStirrer(v).T, 0)} °C`]] : []), ...(rigs.thermoIn(v) ? [[T('Termometr', 'Thermometer'), `${num(rigs.thermoIn(v).T, 1)} °C`]] : []), ...(v.stopper ? [[T('Ciśnienie nad cieczą', 'Pressure above the liquid'), `${num(v.stopper.P / 1e5, 3)} bar`]] : [])]));
    // gaz nad cieczą (gdy inny niż powietrze)
    if (v.head && (v.head.O2 > 0.3 || v.head.H2 > 0.02 || v.head.CO2 > 0.05 || v.head.SO2 > 0.01 || v.head.Cl2 > 0.01)) kids.push(statRows([[T('Gaz nad cieczą', 'Gas above the liquid'), `O₂ ${Math.round(v.head.O2 * 100)} % · H₂ ${Math.round(v.head.H2 * 100)} % · CO₂ ${Math.round(v.head.CO2 * 100)} %${v.head.SO2 > 0.005 ? ` · SO₂ ${Math.round(v.head.SO2 * 100)} % (${T('duszący, trujący', 'choking, toxic')})` : ''}${v.head.Cl2 > 0.005 ? ` · Cl₂ ${Math.round(v.head.Cl2 * 100)} % (${T('żółtozielony, trujący', 'yellow-green, toxic')})` : ''}`]]));
    // lejek: sączenie
    if (v.cake) {
      const cg = Object.entries(v.cake).reduce((a, [k, n]) => a + n * SOLIDS[k].M, 0);
      kids.push(el('h3', { className: 'chemH', textContent: T('Sączenie', 'Filtration') }));
      kids.push(statRows([[T('Na sączku', 'On the filter'), cg > 1e-4 ? Object.entries(v.cake).filter(([, n]) => n > 1e-7).map(([k, n]) => `${SOLIDS[k].f} ${num(n * SOLIDS[k].M, 3)} g`).join(', ') : T('czysty', 'clean')], [T('Przesącz', 'Filtrate'), v.filterQ ? `${num(v.filterQ * 1e6, 2)} ml/s → ${v.filterTo ? `${byId(v.filterTo).name} #${v.filterTo}` : T('zlew', 'waste')}` : T('nie kapie', 'not dripping')]]));
      if (full) {
        const os = el('select', {}); os.append(opt('', T('— nie stoi w naczyniu —', '— not in a vessel —')), ...glassOf().filter((o) => o !== v && !o.burette && o.g.def.kind !== 'funnel').map((o) => opt(o.id, `${o.name} #${o.id}`))); os.value = v.onV ? String(v.onV) : '';
        os.onchange = () => { rigs.release(v); v.onV = os.value ? +os.value : null; if (!v.onV) flight(v, freeSpot(radiusOf(v)), null, 0.8); vesselUI(); };
        const nc = el('button', { type: 'button', textContent: T('Nowy sączek', 'New filter paper') }); nc.onclick = () => { v.cake = {}; v.cakeH = -1; vesselUI(); };
        kids.push(el('div', { className: 'chemRow' }, el('span', { textContent: T('Lejek w', 'Funnel in') }), os), el('div', { className: 'btns' }, nc));
      }
    }
    // chłodnica (kolby)
    if (full && (v.g.def.kind === 'round' || v.g.def.kind === 'flask')) {
      kids.push(el('h3', { className: 'chemH', textContent: T('Chłodnica', 'Condenser') }));
      const cm = el('select', {}); cm.append(opt('', T('bez chłodnicy', 'no condenser')), opt('distill', T('destylacja (nasadka + chłodnica Liebiga)', 'distillation (still head + Liebig condenser)')), opt('reflux', T('chłodnica zwrotna (pionowo)', 'reflux condenser (upright)')), opt('column', T('destylacja frakcyjna (kolumna Vigreux 25 cm + nasadka + chłodnica)', 'fractional distillation (25 cm Vigreux column + still head + condenser)'))); cm.value = v.cond ? v.cond.mode : '';
      const ct = el('select', {}); ct.append(opt('', T('— odbieralnik —', '— receiver —')), ...glassOf().filter((o) => o !== v && !o.burette && o.g.def.kind !== 'funnel').map((o) => opt(o.id, `${o.name} #${o.id}`))); ct.value = v.cond ? (v.cond.to ? String(v.cond.to) : '') : v.condTo ? String(v.condTo) : '';
      cm.onchange = () => { C.setCondenser(v, cm.value || null, ct.value ? +ct.value : null); vesselUI(); };
      ct.onchange = () => { v.condTo = ct.value ? +ct.value : null; if (v.cond) { v.cond.to = ct.value ? +ct.value : null; v.cond.key = ''; } };
      kids.push(el('div', { className: 'chemRow' }, cm));
      if (v.cond && v.cond.mode === 'column' && v.cond.col) {
        const P = v.cond.col.plates, wt = (nE, nW) => (nE + nW > 1e-12 ? nE * 46.07 / (nE * 46.07 + nW * 18.015) * 100 : 0);
        kids.push(statRows([[T('Termometr w nasadce', 'Still-head thermometer'), `${num(v.cond.Tth ?? 20, 1)} °C`], [T('Półki (od dołu): etanol w cieczy', 'Plates (from the bottom): ethanol in the liquid'), P.map((p) => `${num(wt(p.nE, p.nW), 0)} %`).join(' · ')],
          [T('Destylat: etanol (masowo)', 'Distillate: ethanol (by mass)'), `${num(wt(v.cond.dE || 0, v.cond.dW || 0), 1)} %`]]),
          el('p', { className: 'note', textContent: T('Kolumna Vigreux ≈ 4 półki teoretyczne w równowadze ciecz–para; kolumna traci ciepło, więc część par skrapla się i spływa (orosienie). Im wolniej się destyluje, tym większe orosienie i czystszy destylat — najwyżej azeotrop (ok. 95,6 % masowo etanolu, 78,2 °C). Gdy etanol się skończy, temperatura na górze rośnie do 100 °C.', 'The Vigreux column ≈ 4 theoretical plates in vapour–liquid equilibrium; the column loses heat, so part of the vapour condenses and runs back (reflux). The slower the distillation, the larger the reflux and the purer the distillate — at most the azeotrope (about 95.6 % ethanol by mass, 78.2 °C). When the ethanol runs out, the head temperature rises to 100 °C.') }));
      }
      if (v.cond) {
        const wb = el('button', { type: 'button', textContent: v.cond.water ? T('Zakręć wodę chłodzącą', 'Turn the cooling water off') : T('Odkręć wodę chłodzącą', 'Turn the cooling water on') }); wb.onclick = () => { v.cond.water = !v.cond.water; v.cond.key = ''; vesselUI(); };
        const rb2 = el('button', { type: 'button', textContent: T('Podstaw odbieralnik pod chłodnicę', 'Put the receiver under the condenser') }); rb2.onclick = () => C.receiverUnder(v);
        if (v.cond.mode === 'distill') kids.push(el('div', { className: 'chemRow' }, el('span', { textContent: T('Do', 'Into') }), ct));
        kids.push(el('div', { className: 'btns' }, wb, ...(v.cond.mode === 'distill' ? [rb2] : [])));
        kids.push(statRows([[T('Skraplanie', 'Condensing'), v.cond.rate ? `${num(v.cond.rate * 3.6e6 / 60, 2)} ml/min` : T('brak par', 'no vapour')], [T('Destylat', 'Distillate'), `${num((v.cond.dist || 0) * 1000, 1)} ml`], ...(v.cond.lost ? [[T('Uciekło (para / obok)', 'Lost (vapour / missed)'), `${num(v.cond.lost * 1000, 1)} ml`]] : [])]));
      }
    }
    // skropliny pary wodnej: na ściankach nad cieczą, na przykryciu, na zewnętrznym dnie nad płomieniem
    if (v.wet && massOf(v.wet.mW) + massOf(v.wet.mC) + v.wet.mO > 2e-6) { const c = v.wet, g0 = (m) => (m < 1e-3 ? `${num(m * 1e6, 0)} mg` : `${num(m * 1000, 2)} g`), g = (m) => (typeof m === 'number' ? g0(m) : g0(massOf(m)) + (m.e > 1e-7 ? T(` (etanol ${num(m.e / massOf(m) * 100, 0)} %)`, ` (ethanol ${num(m.e / massOf(m) * 100, 0)} %)`) : ''));
      kids.push(el('h3', { className: 'chemH', textContent: T('Skropliny', 'Condensation') }), statRows([...(massOf(c.mW) > 1e-6 ? [[T('Na ściankach nad cieczą', 'On the walls above the liquid'), `${g(c.mW)} · ${num(c.Tw, 1)} °C`]] : []), ...(massOf(c.mC) > 1e-6 ? [[v.cover ? T('Na szkiełku zegarkowym', 'On the watch glass') : T('Na korku', 'On the stopper'), `${g(c.mC)} · ${num(c.Tc, 1)} °C`]] : []), ...(c.mO > 1e-6 ? [[T('Na dnie od spodu (para ze spalin)', 'Under the bottom (water from the flame)'), g(c.mO)]] : [])]),
        el('p', { className: 'note', textContent: T(`Para wodna osiada na powierzchniach chłodniejszych od punktu rosy, ciepło skraplania je ogrzewa, a nadmiar kropel spływa do cieczy. Spaliny gazu ziemnego zawierają ok. ${num(FLUE_H2O * 100, 0)} % pary wodnej — zimne dno nad płomieniem zachodzi mgłą, aż się ogrzeje.`, `Water vapour settles on surfaces colder than the dew point, the heat of condensation warms them, and excess drops run back into the liquid. Natural-gas flue gas holds about ${num(FLUE_H2O * 100, 0)} % water vapour — a cold bottom over the flame fogs up until it warms.`) })); }
    // warstwy cieczy niemieszających się z wodą: nad wodą i pod nią (skład, gęstość, jod)
    for (const o of [...rep.orgs].sort((x, y) => (x.pos === 'top' ? -1 : 1) - (y.pos === 'top' ? -1 : 1))) {
      const tot = Object.values(o.comp).reduce((a, x) => a + x, 0), comp = Object.entries(o.comp).map(([k, n]) => [T(ORG[k].name, ORG[k].nameEn), `${num(n / ORG[k].molL * 1000, 1)} ml`, n / Math.max(1e-12, tot)]);
      kids.push(el('h3', { className: 'chemH', textContent: o.pos === 'top' ? T('Warstwa górna (nad wodą)', 'Top layer (above water)') : rep.V > 1e-7 ? T('Warstwa dolna (pod wodą)', 'Bottom layer (below water)') : T('Ciecz organiczna', 'Organic liquid') }),
        statRows([...comp.map(([n, ml2]) => [n, ml2]), [T('Gęstość', 'Density'), `${num(o.rho, 3)} g/cm³`], ...(o.KD > 0 ? [[T('Jod w warstwie', 'Iodine in the layer'), fmtC(o.I2 / o.V)], [T('Współczynnik podziału jodu', 'Iodine partition coefficient'), num(o.KD, 0)]] : o.I2 > 1e-9 ? [[T('Jod w warstwie', 'Iodine in the layer'), fmtC(o.I2 / o.V)]] : [])]));
    }
    if (rep.orgs.length) kids.push(statRows([[T('Woda', 'Water'), `${num(rep.V * 1000, 1)} ml`], [T('Jod w wodzie (I₂)', 'Iodine in water (I₂)'), fmtC((v.mix.main.n.I2 || 0) / Math.max(1e-9, rep.V))], ...(v.mix.emul > 0.02 ? [[T('Emulsja', 'Emulsion'), T('rozwarstwia się…', 'separating…')]] : [])]),
      el('p', { className: 'note', textContent: T('Ciecze organiczne nie mieszają się z wodą, ale mieszają się ze sobą: warstwa lżejsza od wody pływa, cięższa opada na dno. Stykające się warstwy organiczne zlewają się w jedną — po wstrząśnięciu wszystkie, a gęstość mieszaniny decyduje, czy będzie nad wodą, czy pod nią. Jod przechodzi do warstwy aż do stosunku stężeń K_D.', 'Organic liquids do not mix with water but mix with each other: a layer lighter than water floats, a heavier one sinks. Organic layers in contact merge into one — after shaking, all of them, and the density of the mixture decides whether it ends up above or below the water. Iodine moves into the layer until the concentration ratio reaches K_D.') }));
    // rozdzielacz: kurek (dnem wypływa najpierw dolna warstwa), wstrząsanie
    if (v.sep) {
      const b = v.burette;
      kids.push(el('h3', { className: 'chemH', textContent: T('Rozdzielacz', 'Separatory funnel') }), statRows([[T('Wypływ', 'Flow'), b.flow ? `${num(b.flow * 1e6, 2)} ml/s ${rep.V > 1e-6 ? T('(woda)', '(water)') : T('(heksan)', '(hexane)')}` : T('kurek zamknięty', 'stopcock closed')], [T('Pod wylotem', 'Below the outlet'), b.target ? `${byId(b.target).name} #${b.target}` : T('nic — ciecz na stół', 'nothing — onto the bench')]]));
      const quick = (t, f) => { const q = el('button', { type: 'button', textContent: t }); q.onclick = () => { f(); vesselUI(); }; return q; };
      kids.push(el('div', { className: 'btns' }, quick(T('Wstrząśnij (z korkiem)', 'Shake (stoppered)'), () => shakeSep(v)), quick(T('Spuść dolną warstwę', 'Drain the bottom layer'), () => { b.open = 1; v.drainAq = true; v.drainBot = !!v.mix.layers().bot; }), quick(T('Otwórz kurek', 'Open'), () => { b.open = 1; v.drainAq = false; }), quick(T('Zamknij', 'Close'), () => { b.open = 0; v.drainAq = false; })));
    }
    // biureta: kurek, odczyt, wypływ
    if (v.burette && !v.sep) {
      const b = v.burette, rd = rigs.buretteReading(v);
      kids.push(el('h3', { className: 'chemH', textContent: T('Biureta', 'Burette') }));
      kids.push(statRows([[T('Odczyt (od zera)', 'Reading (from zero)'), `${num(rd, 2)} ml`], [T('Wypływ', 'Flow'), b.flow ? (b.flow < 3e-7 ? `${num(b.flow / 5e-8, 1)} ${T('kropli/s', 'drops/s')}` : `${num(b.flow * 1e6, 2)} ml/s`) : T('kurek zamknięty', 'stopcock closed')], [T('Pod wylotem', 'Below the tip'), b.target ? `${byId(b.target).name} #${b.target}` : T('nic — zlew', 'nothing — waste')]]));
      if (full) {
        const oc = el('input', { type: 'range', min: 0, max: 1, step: 0.01, value: b.open }), oo = el('output', { textContent: `${Math.round(b.open * 90)}°` }); oc.oninput = () => { b.open = +oc.value; oo.textContent = `${Math.round(b.open * 90)}°`; };
        kids.push(el('div', { className: 'chemRow' }, el('span', { textContent: T('Kurek', 'Stopcock') }), oc, oo));
        const quick = (t, x) => { const q = el('button', { type: 'button', textContent: t }); q.onclick = () => { b.open = x; vesselUI(); }; return q; };
        kids.push(el('div', { className: 'btns' }, quick(T('Zamknij', 'Close'), 0), quick(T('Kroplami', 'Drops'), 0.3), quick(T('Strugą', 'Stream'), 1)));
        const rs = el('select', {}); rs.append(...reagentGroups(([, R]) => !R.solid && !R.drops)); rs.value = v.lastR || 'HCl';
        const fb = el('button', { type: 'button', textContent: T('Napełnij do zera', 'Fill to zero') }); fb.onclick = () => { v.lastR = rs.value; const ml = rigs.fillToZero(v); if (ml > 0.05) addReagent(v, rs.value, ml); };
        kids.push(el('div', { className: 'chemRow' }, rs, fb));
      }
    }
    // skład
    if (rep.ions.length) { kids.push(el('h3', { className: 'chemH', textContent: T('Skład roztworu', 'Solution') })); kids.push(statRows(rep.ions.sort((a, b) => b.c - a.c).slice(0, 10).map((q) => [SPECIES[q.k] ? SPECIES[q.k].f : q.k, fmtC(q.c)]))); }
    if (rep.solids.length) { kids.push(el('h3', { className: 'chemH', textContent: T('Osady i ciała stałe', 'Precipitates and solids') })); kids.push(statRows(rep.solids.map((q) => [T(SOLIDS[q.k].name, SOLIDS[q.k].nameEn), `${num(q.g, q.g < 0.1 ? 3 : 2)} g`]))); }
    const tot = v.mix.total, gas = [['CO2', 'CO₂'], ['O2', 'O₂'], ['H2', 'H₂'], ['SO2', 'SO₂'], ['Cl2', 'Cl₂']].filter(([k]) => tot[k] > 1e-6);
    // odparowane: woda (parowanie i wrzenie), etanol, lotne substancje rozpuszczone (mg)
    const vW = tot.vaporW || tot.vapor || 0, volRows = VOLATILE.filter((X) => (tot['v' + X.air] || 0) * X.M > 1e-6).map((X) => { const L = AIR_LIMITS[X.air], mg = tot['v' + X.air] * X.M * 1e6; return [T(`Uleciało ${L.f}`, `${L.f} given off`), mg < 1000 ? `${num(mg, 1)} mg` : `${num(mg / 1000, 2)} g`]; });
    if (gas.length || vW > 1e-5 || tot.vaporE > 1e-4 || volRows.length) kids.push(statRows([...gas.map(([k, f]) => [T(`Wydzielony ${f}`, `${f} given off`), gasVolume(tot[k], 20) < 1e-4 ? `${num(gasVolume(tot[k], 20) * 1e6, 1)} ml` : `${num(gasVolume(tot[k], 20) * 1000, 2)} l`]), ...(vW > 1e-5 ? [[T('Odparowana woda', 'Water evaporated'), `${num(vW * 1000, 1)} ml`]] : []), ...(tot.vaporE > 1e-4 ? [[T('Odparowany etanol', 'Ethanol evaporated'), `${num(tot.vaporE / ETOH.molL * 1000, 1)} ml`]] : []), ...volRows]));
    // metale w naczyniu
    if (v.metals && (v.metals.length || Object.keys(v.ash).length || v.hgVap)) {
      kids.push(el('h3', { className: 'chemH', textContent: T('Metale', 'Metals') }));
      const st = (p) => { const D = METALS[p.sym]; return [p.liq > 0.5 ? (D.super && p.T < D.mp ? T('ciekły, przechłodzony', 'liquid, supercooled') : T('ciekły', 'liquid')) : p.liq > 0.02 ? T(`topi się (${Math.round(p.liq * 100)} %)`, `melting (${Math.round(p.liq * 100)} %)`) : T('stały', 'solid'), { float: T('pływa', 'floats'), sunk: T('na dnie', 'on the bottom'), swim: p.gas > 0 ? T('unoszą go bąble', 'lifted by bubbles') : T('opada', 'sinking'), dry: T('na sucho', 'dry'), new: '' }[p.state] || '', ...(p.burn ? [T('płonie', 'burning')] : []), ...(p.gas > 1e-7 ? [T('wydziela H₂', 'gives off H₂')] : []), ...(D.alkali && p.ox > 0.5 && !p.burn ? [T('zmatowiał', 'tarnished')] : [])].filter(Boolean).join(', '); };
      kids.push(statRows(v.metals.map((p) => [`${p.sym} ${num(p.m * 1000, p.m < 1e-3 ? 3 : 2)} g`, `${num(p.T, 0)} °C · ${st(p)}`])));
      const ashR = Object.entries(v.ash).filter(([, n]) => n > 1e-7).map(([k, n]) => [T(`Nalot ${nice(METALS[k].ox.k)}`, `${nice(METALS[k].ox.k)} crust`), `${num(ashMass(k, n), 3)} g`]);
      if (ashR.length) kids.push(statRows(ashR));
      if (v.hgVap > 1e-9) kids.push(statRows([[T('Opary rtęci', 'Mercury vapour'), `${num(v.hgVap * 200.59 * 1000, v.hgVap * 2e5 < 1 ? 3 : 1)} mg — ${T('trujące!', 'toxic!')}`]]));
    }
    // reakcje w toku
    const ev = v.ev, rx = ev ? Object.entries(ev.react).filter(([, r]) => Math.abs(r) > 1e-7).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1])) : [];
    const fe = (rep.ions.find((q) => q.k === 'FeSCN2+') || {}).c > 1e-5;
    if (rx.length || fe) {
      kids.push(el('h3', { className: 'chemH', textContent: T('Reakcje', 'Reactions') }));
      for (const [k, r] of rx.slice(0, 4)) { const E = EQUATIONS[k] || METAL_EQ[k] || REDOX_EQ[k]; if (!E) continue; kids.push(el('div', { className: 'chemEq', textContent: r < 0 && !['H2O2', 'Mg', 'CO2', 'CuO'].includes(k) ? E.eq.replace('→', '←').replace('↓', '') + T(' (rozpuszczanie)', ' (dissolving)') : E.eq }, el('small', { textContent: `${T(E.name, E.nameEn)} · ${num(Math.abs(r) * 1000, 3)} mmol/s${E.dH ? ` · ΔH ${E.dH > 0 ? '+' : ''}${num(E.dH, 1)} kJ/mol` : ''}` }))); }
      if (fe) kids.push(el('div', { className: 'chemEq', textContent: FESCN.eq }, el('small', { textContent: T(FESCN.name, FESCN.nameEn) })));
    }
    // wykres temperatury i pH
    const cvs = el('canvas', { className: 'chemChart', width: 560, height: 200 }); kids.push(cvs); drawChart(cvs, v);
    if (full && !v.reagent && (!v.burette || v.sep)) {
      // dolewanie
      kids.push(el('h3', { className: 'chemH', textContent: T('Dolej z półki', 'Add from the shelf') }));
      const rs = el('select', {}); rs.append(...reagentGroups()); rs.value = v.lastR || 'water';
      const am = el('input', { type: 'range' }), ao = el('output');
      const setR = () => { const R = REAGENTS[rs.value]; v.lastR = rs.value; if (R.solid) Object.assign(am, { min: R.solid === 'Mg' ? 0.02 : 1, max: R.solid === 'Mg' ? 0.3 : (R.max || 20), step: R.solid === 'Mg' ? 0.01 : 0.5 }); else if (R.drops) Object.assign(am, { min: 1, max: 20, step: 1 }); else Object.assign(am, { min: 1, max: Math.max(5, Math.floor((v.g.volMax * 1e6 - ml) * 0.95)), step: 1 }); am.value = String(v.lastA && v.lastA[rs.value] || (R.solid ? (R.solid === 'Mg' ? 0.1 : 10) : R.drops ? 3 : Math.min(50, Number(am.max)))); out(); };
      const out = () => { const R = REAGENTS[rs.value]; ao.textContent = R.solid ? `${num(+am.value, R.solid === 'Mg' ? 2 : 1)} g` : R.drops ? `${am.value} ${T('kr.', 'dr.')}` : `${am.value} ml`; (v.lastA = v.lastA || {})[rs.value] = +am.value; };
      rs.onchange = setR; am.oninput = out; setR();
      const go = el('button', { type: 'button', textContent: T('Dolej', 'Add') }); go.onclick = () => { const R = REAGENTS[rs.value]; addReagent(v, rs.value, R.solid || R.drops ? +am.value : +am.value); };
      kids.push(el('div', { className: 'chemRow' }, rs), el('div', { className: 'chemRow' }, am, ao, go));
      // przelewanie
      const others = glassOf().filter((o) => o !== v);
      if (others.length && ml > 0.5) {
        kids.push(el('h3', { className: 'chemH', textContent: T('Przelej do', 'Pour into') }));
        // wybór celu i ilości pamiętany w naczyniu (okno odświeża się co chwilę)
        const ts = el('select', {}); ts.append(...others.map((o) => opt(o.id, `${o.name} #${o.id}`))); if (others.some((o) => o.id === v.pourTo)) ts.value = String(v.pourTo); ts.onchange = () => { v.pourTo = +ts.value; };
        const pv = Math.min(Math.ceil(ml), v.pourMl || Math.ceil(ml)), pa = el('input', { type: 'range', min: 1, max: Math.max(1, Math.ceil(ml)), step: 1, value: pv }), po = el('output', { textContent: pv >= Math.ceil(ml) ? T('wszystko', 'all') : `${pv} ml` }); pa.oninput = () => { v.pourMl = +pa.value >= Math.ceil(ml) ? 0 : +pa.value; po.textContent = +pa.value >= Math.ceil(ml) ? T('wszystko', 'all') : `${pa.value} ml`; };
        const pb = el('button', { type: 'button', textContent: T('Przelej', 'Pour') }); pb.onclick = () => pour(v, byId(+ts.value), +pa.value >= Math.ceil(ml) ? Infinity : +pa.value);
        kids.push(el('div', { className: 'chemRow' }, ts), el('div', { className: 'chemRow' }, pa, po, pb));
      }
      if (C.scope) kids.push(...C.scope.pipetteRow(v));
      // sprzęt: termometr, korek, statyw
      kids.push(el('h3', { className: 'chemH', textContent: T('Termometr, korek, statyw', 'Thermometer, stopper, stand') }));
      const th = rigs.thermoIn(v), tb = el('button', { type: 'button', textContent: th ? T('Wyjmij termometr', 'Take the thermometer out') : T('Włóż termometr', 'Put a thermometer in') });
      tb.onclick = () => { if (th) rigs.lay(th); else { const free = rigs.thermos.find((o) => !o.in) || rigs.addThermo(freeSpot(0.03)); rigs.insert(free, v); } vesselUI(); };
      const noStop = v.cond || v.g.def.kind === 'funnel';
      const sk = el('select', {}); sk.disabled = !!noStop; sk.append(opt('', T('bez korka', 'no stopper')), opt('plug', T('korek gumowy (szczelny)', 'rubber stopper (sealed)')), opt('tube', T('korek z rurką odprowadzającą', 'stopper with a delivery tube'))); sk.value = v.stopper ? v.stopper.kind : '';
      const tt = el('select', {}); tt.append(opt('', T('rurka do powietrza', 'tube to the air')), ...glassOf().filter((o) => o !== v && !o.burette).map((o) => opt(o.id, `→ ${o.name} #${o.id}`))); tt.value = v.stopper ? (v.stopper.to ? String(v.stopper.to) : '') : v.tubeTo ? String(v.tubeTo) : '';
      sk.onchange = () => { if (!v.anim) { if (sk.value) C.setCover(v, false); rigs.setStopper(v, sk.value || null, tt.value ? +tt.value : null); } vesselUI(); };
      tt.onchange = () => { v.tubeTo = tt.value ? +tt.value : null; if (v.stopper) { v.stopper.to = tt.value ? +tt.value : null; v.stopper.key = ''; } };
      const cvb = el('button', { type: 'button', textContent: v.cover ? T('Zdejmij szkiełko zegarkowe', 'Take the watch glass off') : T('Przykryj szkiełkiem zegarkowym', 'Cover with a watch glass') }); cvb.disabled = !v.cover && !!(v.stopper || noStop); cvb.onclick = () => { C.setCover(v, !v.cover); vesselUI(); };
      kids.push(el('div', { className: 'btns' }, tb, cvb), el('div', { className: 'chemRow' }, el('span', { textContent: T('Korek', 'Stopper') }), sk), el('div', { className: 'chemRow' }, el('span', { textContent: T('Rurka', 'Tube') }), tt));
      if (v.heldBy) { const hb = el('button', { type: 'button', textContent: T('Wyjmij z uchwytu statywu', 'Take out of the stand clamp') }); hb.onclick = () => { rigs.release(v); flight(v, freeSpot(radiusOf(v)), new THREE.Quaternion(), 0.9); vesselUI(); standUI(); }; kids.push(el('div', { className: 'btns' }, hb)); }
      // czynności
      const bb = el('button', { type: 'button', textContent: v.onBurner ? T('Zdejmij z palnika', 'Take off the burner') : T('Postaw na palniku', 'Put on the burner') }); bb.onclick = () => { toBurner(v, !v.onBurner); vesselUI(); };
      const sb = el('button', { type: 'button', textContent: T('Wymieszaj bagietką', 'Stir with a rod') }); sb.onclick = () => stir(v);
      const sp = el('button', { type: 'button', textContent: T('Wymieszaj szpatułką', 'Stir with a spatula') }); sp.onclick = () => stir(v, 4, 'spatula');
      const eb = el('button', { type: 'button', textContent: T('Wylej (zlew)', 'Empty (sink)') }); eb.onclick = () => { v.mix.empty(); v.foamV = 0; v.hist = []; if (v.metals.length) status(T('Ciecz wylana — metal został w naczyniu.', 'Liquid poured away — the metal stayed in the vessel.')); vesselUI(); };
      const rb = el('button', { type: 'button', textContent: T('Zabierz ze stołu', 'Take away') }); rb.onclick = () => removeVessel(v);
      kids.push(el('div', { className: 'btns' }, bb, sb, sp, eb, rb));
    }
    box.replaceChildren(...kids);
  }
  // gdy użytkownik pracuje w oknie Naczynie (suwak w ruchu, przycisk z fokusem): odświeżane tylko liczby i wykres —
  // kontrolki zostają (przebudowa zamykała otwartą listę, np. chłodnicy)
  // lista (select) w oknie: dopóki ma fokus, okno stoi w miejscu — każda zmiana układu pod otwartą listą ją zamyka;
  // po wyborze lista oddaje fokus, więc liczby wracają do odświeżania
  $('vessel').addEventListener('change', (e) => { if (e.target.tagName === 'SELECT') e.target.blur(); });
  function vesselNumbers() {
    const tmp = document.createElement('div'); vesselUI(true, tmp);
    const now = $('vessel').querySelectorAll('.stats, canvas.chemChart'), fresh = tmp.querySelectorAll('.stats, canvas.chemChart');
    if (now.length === fresh.length) now.forEach((e, i) => e.replaceWith(fresh[i]));
  }
  function drawChart(cvs, v) {
    const g = cvs.getContext('2d'), W = cvs.width, H = cvs.height, css = getComputedStyle(document.documentElement), col = (n, d) => (css.getPropertyValue(n).trim() || d);
    g.clearRect(0, 0, W, H); const L = v.hist; if (L.length < 2) { g.fillStyle = col('--dim', '#888'); g.font = '22px "Space Grotesk", sans-serif'; g.fillText(T('Wykres temperatury i pH pojawi się po chwili', 'The temperature and pH chart appears shortly'), 16, H / 2); return; }
    const t0 = L[0].t, t1 = L[L.length - 1].t, X = (t) => 40 + (W - 80) * (t - t0) / Math.max(1e-6, t1 - t0);
    g.strokeStyle = col('--line', '#444'); g.lineWidth = 1; for (let i = 0; i <= 4; i++) { const y = 10 + (H - 30) * i / 4; g.beginPath(); g.moveTo(40, y); g.lineTo(W - 40, y); g.stroke(); }
    const line = (key, lo, hi, c) => { g.strokeStyle = c; g.lineWidth = 3; g.beginPath(); L.forEach((p, i) => { if (p[key] === null) return; const y = 10 + (H - 30) * (1 - (p[key] - lo) / (hi - lo)); i ? g.lineTo(X(p.t), y) : g.moveTo(X(p.t), y); }); g.stroke(); };
    line('T', 0, 110, '#ff7a45'); line('pH', 0, 14, '#4aa8ff');
    g.font = '20px "IBM Plex Mono", monospace'; g.fillStyle = '#ff7a45'; g.fillText('T 0–110 °C', 44, H - 4); g.fillStyle = '#4aa8ff'; g.fillText('pH 0–14', W - 150, H - 4);
  }
  function stirUI() {
    const box = $('stirBox'); if (!box) return;
    if (!stirrers.length) { box.replaceChildren(el('p', { className: 'note', textContent: T('Dodaj mieszadło w oknie Sprzęt i przeciągnij na nie naczynie.', 'Add a stirrer in the Equipment window and drag a vessel onto it.') })); return; }
    const kids = [];
    for (const m of stirrers) {
      kids.push(el('h3', { className: 'chemH', textContent: `${T('Mieszadło', 'Stirrer')} #${m.id}` }));
      const sp = el('input', { type: 'range', min: 0, max: 1, step: 0.02, value: m.speed }), so = el('output', { textContent: `${Math.round(m.speed * STIRRER.rpmMax)} ${T('obr./min', 'rpm')}` }); sp.oninput = () => { m.speed = +sp.value; so.textContent = `${Math.round(m.speed * STIRRER.rpmMax)} ${T('obr./min', 'rpm')}`; };
      const hp = el('input', { type: 'range', min: 0, max: 1, step: 0.02, value: m.heat }), ho = el('output', { textContent: `${Math.round(ENV.T + m.heat * 320)} °C` }); hp.oninput = () => { m.heat = +hp.value; ho.textContent = `${Math.round(ENV.T + m.heat * 320)} °C`; };
      const rm = el('button', { type: 'button', textContent: T('Zabierz mieszadło', 'Take the stirrer away') }); rm.onclick = () => removeStirrer(m);
      kids.push(el('div', { className: 'chemRow' }, el('span', { textContent: T('Obroty', 'Speed') }), sp, so), el('div', { className: 'chemRow' }, el('span', { textContent: T('Płyta', 'Plate') }), hp, ho), el('div', { className: 'btns' }, rm));
    }
    kids.push(el('p', { className: 'note', textContent: T('Magnes pod płytą kręci mieszadełkiem z PTFE w naczyniu — na powierzchni powstaje lej. Płyta grzejna dochodzi do zadanej temperatury w ok. minutę; ciepło do naczynia płynie przez dno, tym szybciej, im większa różnica temperatur.', 'A magnet under the plate spins the PTFE stir bar in the vessel — a vortex forms on the surface. The hotplate reaches the set temperature in about a minute; heat flows into the vessel through the bottom, faster with a larger temperature difference.') }));
    box.replaceChildren(...kids);
  }
  function burnerUI() {
    const kids = [];
    const on = el('button', { type: 'button', textContent: C.burnerOn ? T('Zgaś palnik', 'Turn the burner off') : T('Zapal palnik', 'Light the burner') }); on.onclick = () => { C.burnerOn = !C.burnerOn; burnerUI(); vesselUI(); };
    kids.push(el('div', { className: 'btns' }, on));
    const gs = el('input', { type: 'range', min: 0.1, max: 1, step: 0.05, value: S.gas }), go = el('output', { textContent: `${Math.round(S.gas * 150)} l/h` }); gs.oninput = () => { S.gas = +gs.value; go.textContent = `${Math.round(S.gas * 150)} l/h`; save(); };
    const as = el('input', { type: 'range', min: 0, max: 1, step: 0.05, value: S.air }), ao = el('output', { textContent: `${Math.round(S.air * 100)} %` }); as.oninput = () => { S.air = +as.value; ao.textContent = `${Math.round(S.air * 100)} %`; save(); };
    kids.push(el('div', { className: 'chemRow' }, el('span', { textContent: T('Gaz', 'Gas') }), gs, go), el('div', { className: 'chemRow' }, el('span', { textContent: T('Powietrze', 'Air') }), as, ao));
    // termostat
    const tc = el('input', { type: 'checkbox', checked: S.tsOn }), ts = el('input', { type: 'range', min: 25, max: 400, step: 1, value: S.tsT }), to = el('output', { textContent: `${S.tsT} °C` });
    tc.onchange = () => { S.tsOn = tc.checked; if (!S.tsOn) C.thermoCut = false; save(); burnerUI(); }; ts.oninput = () => { S.tsT = +ts.value; to.textContent = `${S.tsT} °C`; save(); };
    kids.push(el('div', { className: 'chemRow' }, el('label', {}, tc, document.createTextNode(' ' + T('Termostat', 'Thermostat'))), ts, to));
    if (S.tsOn) kids.push(el('p', { className: 'note', id: 'tsNote', textContent: thermoNote() }));
    kids.push(el('p', { className: 'note', textContent: T('Gaz ziemny (metan) do 150 l/h — ok. 1,5 kW. Otwarte powietrze: płomień niebieski, gorący (ok. 1500 °C), stożek wewnętrzny; zamknięte: żółty, świecący od sadzy, chłodniejszy — do naczynia trafia mniej ciepła.', 'Natural gas (methane) up to 150 l/h — about 1.5 kW. Air open: a hot blue flame (about 1500 °C) with an inner cone; closed: yellow, luminous with soot, cooler — less heat reaches the vessel.') }));
    kids.push(el('h3', { className: 'chemH', textContent: T('Próba płomieniowa', 'Flame test') }));
    const ss = el('select', {}); ss.append(...Object.entries(FLAME_SALTS).map(([k, f]) => opt(k, `${T(f.name, f.nameEn)} (${f.nm} nm)`))); ss.value = S.salt; ss.onchange = () => { S.salt = ss.value; save(); };
    const ft = el('button', { type: 'button', textContent: T('Wprowadź do płomienia', 'Put into the flame') }); ft.onclick = () => doFlameTest(ss.value);
    kids.push(el('div', { className: 'chemRow' }, ss), el('div', { className: 'btns' }, ft));
    kids.push(el('p', { className: 'note', textContent: T('Druciki z niklochromu zwilżone kwasem solnym i zanurzone w soli: w płomieniu elektrony atomów metalu przechodzą na wyższe poziomy i wracając, świecą barwą charakterystyczną dla pierwiastka.', 'A nichrome wire loop moistened with hydrochloric acid and dipped in the salt: in the flame the metal atoms’ electrons jump to higher levels and, falling back, glow in the colour of the element.') }));
    kids.push(el('h3', { className: 'chemH', textContent: T('Opiłki żelaza', 'Iron filings') }));
    const fb = el('button', { type: 'button', textContent: T('Sypnij szczyptę w płomień', 'Sprinkle a pinch into the flame') }); fb.onclick = () => sprinkleFilings(0.3);
    kids.push(el('div', { className: 'btns' }, fb), el('p', { className: 'note', textContent: T('Ziarna (ok. 30–300 µm) nagrzewają się w gorącym gazie w setne części sekundy i powyżej ok. 700 °C zapalają: 3 Fe + 2 O₂ → Fe₃O₄. Drobne płoną krótko i gaz płomienia unosi je w górę, grube spadają. Smugi świecą barwą żaru (ok. 2000 °C). W chłodnym, świecącym płomieniu (zamknięte powietrze) zapala się ich mniej.', 'The grains (about 30–300 µm) heat up in the hot gas within hundredths of a second and ignite above about 700 °C: 3 Fe + 2 O₂ → Fe₃O₄. Fine grains burn briefly and are carried upwards by the flame gas, coarse ones fall. The streaks glow with the colour of the heat (about 2000 °C). In the cooler, luminous flame (air closed) fewer of them ignite.') }));
    kids.push(el('h3', { className: 'chemH', textContent: T('Łuczywko', 'Wooden splint') }), el('div', { id: 'splintBox' }));
    $('burnerBox').replaceChildren(...kids); C.splintUI();
  }
  // drucik z oczkiem wprowadzany w płomień
  const loop = (() => { const g = new THREE.Group(), wire = new THREE.MeshStandardMaterial({ color: 0x9a9a98, metalness: 1, roughness: 0.4 }); const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.0005, 0.0005, 0.12, 6).rotateZ(Math.PI / 2), wire); rod.position.x = -0.06; const eye = new THREE.Mesh(new THREE.TorusGeometry(0.002, 0.0005, 6, 16), wire); const hd = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.08, 12).rotateZ(Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x3a2a1a, roughness: 0.7 })); hd.position.x = -0.16; g.add(rod, eye, hd); g.visible = false; g.traverse((o) => { if (o.isMesh) o.userData.doctorOk = 'clash'; }); scene.add(g); return g; })();
  function doFlameTest(k) {
    if (!C.burnerOn) { C.burnerOn = true; burnerUI(); }
    const o = vessels.find((v) => v.onBurner); if (o) status(T('Na trójnogu stoi naczynie — próbę płomieniową lepiej robić bez niego (płomień jest pod siatką).', 'There is a vessel on the tripod — the flame test is better without it (the flame is under the gauze).'));
    C.flameSalt = FLAME_SALTS[k]; C.flameTest = 5;
  }
  function thermoProbe() {
    const v = glassOf().find((o) => o.onBurner); if (!v) return null;
    const th = rigs.thermoIn(v); return { v, T: th ? th.T : v.mix.T, th: !!th };
  }
  function thermoNote() {
    const p = thermoProbe(); if (!p) return T('Termostat: postaw naczynie na palniku (czujnik — termometr w naczyniu albo sonda w cieczy).', 'Thermostat: put a vessel on the burner (sensor — a thermometer in the vessel or a probe in the liquid).');
    return T(`Termostat: ${num(p.T, 1)} °C (${p.th ? 'termometr' : 'sonda w cieczy'}) → ${S.tsT} °C — ${!C.burnerOn ? 'palnik zgaszony' : C.thermoCut ? 'gaz zamknięty' : 'grzeje'}`, `Thermostat: ${num(p.T, 1)} °C (${p.th ? 'thermometer' : 'probe in the liquid'}) → ${S.tsT} °C — ${!C.burnerOn ? 'burner off' : C.thermoCut ? 'gas closed' : 'heating'}`);
  }
  function stepThermostat() {
    if (!S.tsOn || !C.burnerOn) { C.thermoCut = false; return; }
    const p = thermoProbe(); if (!p) { C.thermoCut = false; return; }
    if (!C.thermoCut && p.T >= S.tsT) C.thermoCut = true; else if (C.thermoCut && p.T <= S.tsT - 1) C.thermoCut = false;
  }
  const heatW = () => (lit() ? 1500 * S.gas * (0.18 + 0.27 * Math.min(1, S.air / 0.35)) : 0);
  // grzanie z położenia: dno naczynia nad wylotem palnika (trójnóg, pierścień ze statywu albo naczynie w łapie)
  const FLAME_Y = TOP + 0.1365;
  function heatFor(v) {
    if (!lit() || v.anim || v.reagent) return 0;
    const dx = Math.hypot(v.pos.x - BURNER_POS.x, v.pos.z - BURNER_POS.z), dy = v.pos.y - FLAME_Y;
    if (dx > 0.05 || dy < 0.01 || dy > 0.22) return 0;
    const reach = 0.06 + S.gas * 0.06, f = dy < reach + 0.02 ? 1 : Math.max(0.1, 1 - (dy - reach - 0.02) / 0.1);
    return heatW() * f * (1 - dx / 0.08);
  }
}
