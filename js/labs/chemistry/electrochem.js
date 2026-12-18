// Laboratorium chemiczne — elektrochemia: ogniwo i elektroliza.
// Część laboratorium (chemistry.js): kontekst C (context.js) — nazwy innych części rozpakowane na początku,
// a te, które powstają później albo się zmieniają, jako C.nazwa; swoje udostępnia przez share.
import * as THREE from '../../../vendor/three/three.module.js';
import { METALS } from '../../behaviors/land/chem/metals.js';
import { electrode as makeElectrode, meter as makeMeter, supply as makeSupply, wire as makeWire, bridge as makeBridge } from '../../models/chem/electro.js';
import { electrodeMass0, stepCell, ELECTRODES } from '../../behaviors/land/chem/electro.js';
import { SUBST } from '../../behaviors/land/chem/substances.js';
import { T, num } from '../building-materials/lang.js';
import { share } from './context.js';

export function createElectrochem(C) {
  const { $, TOP, byId, el, glassOf, opt, radiusOf, scene, statRows, status } = C;
  share(C, { buildCell: () => buildCell, cell: () => cell, cellEls: () => cellEls, clearCell: () => clearCell,
    ecfg: () => ecfg, elecStats: () => elecStats, elecUI: () => elecUI, stepElectro: () => stepElectro },
    { cell: (v) => { cell = v; } });

  /* ---------------- elektrochemia ---------------- */
  // ogniwo (dwa naczynia, klucz elektrolityczny, multimetr, przełącznik obwodu z opornikiem 10 Ω) albo elektroliza
  // (zasilacz, dwie elektrody w jednym naczyniu); jedno stanowisko naraz
  let cell = null;
  const ecfg = { mode: 'galvanic', a: null, b: null, ka: 'Zn', kb: 'Cu', v: null, kc: 'C', kn: 'C', U: 6, closed: false };
  const elecRoot = new THREE.Group(); scene.add(elecRoot);
  function elecTake(o) { elecRoot.add(o); return o; }
  function buildCell() {
    clearCell(); const E = (kind, vid) => ({ kind, vid, mass: electrodeMass0(kind), mass0: electrodeMass0(kind), area: 0.001, deposit: {}, obj: makeElectrode(kind, kind === 'C' ? null : METALS[kind].col) });
    if (ecfg.mode === 'galvanic') {
      const va = byId(ecfg.a), vb = byId(ecfg.b); if (!va || !vb || va === vb) return status(T('Wybierz dwa różne naczynia.', 'Choose two different vessels.'));
      cell = { mode: 'galvanic', a: E(ecfg.ka, va.id), b: E(ecfg.kb, vb.id), R: ecfg.closed ? 10 : Infinity, Q: 0, dev: makeMeter(), wires: [], key: '' };
    } else {
      const v = byId(ecfg.v); if (!v) return status(T('Wybierz naczynie.', 'Choose a vessel.'));
      cell = { mode: 'electrolysis', cat: E(ecfg.kc, v.id), an: E(ecfg.kn, v.id), U: ecfg.U, Q: 0, dev: makeSupply(), wires: [], key: '' };
    }
    for (const el of cellEls()) elecTake(el.obj.group); elecTake(cell.dev.group); cell.gas0 = {}; elecUI();
  }
  function clearCell() { if (!cell) return; elecRoot.clear(); cell = null; }
  const cellEls = () => (!cell ? [] : cell.mode === 'galvanic' ? [cell.a, cell.b] : [cell.cat, cell.an]);
  // położenie elektrody w naczyniu (lokalnie, x — w poprzek), pole zanurzone, punkt zacisku w świecie
  function elPlace(el, v, dx) {
    const r = v.g.rAt(0.02), x = dx * r, d = v.surfW !== undefined ? v.surfW - (v.pos.y + v.g.y0) : 0;
    el.obj.group.position.set(v.pos.x + x, v.pos.y + v.g.y0 + 0.003, v.pos.z); el.local = { x, y0: 0.003, depth: Math.max(0, Math.min(el.obj.height, d - 0.003)) };
    el.area = Math.max(1e-6, el.local.depth * (el.kind === 'C' ? Math.PI * 0.006 : 0.024));
    return el.obj.group.position.clone().add(el.obj.clip);
  }
  function stepElectro(cdt, dt) {
    if (!cell) return;
    const els = cellEls(), vs = els.map((e) => byId(e.vid)); if (vs.some((v) => !v)) { clearCell(); elecUI(); return; }
    const tips = cell.mode === 'galvanic' ? [elPlace(cell.a, vs[0], -0.3), elPlace(cell.b, vs[1], -0.3)] : [elPlace(cell.cat, vs[0], -0.5), elPlace(cell.an, vs[0], 0.5)];
    // urządzenie przed naczyniami, przewody, klucz elektrolityczny
    // urządzenie z boku, za naczyniami (nie zasłania widoku)
    const xR = Math.max(...vs.map((v) => v.pos.x + radiusOf(v))), zC = vs.reduce((s, v) => s + v.pos.z, 0) / vs.length, devPos = new THREE.Vector3(xR + (cell.mode === 'galvanic' ? 0.08 : 0.1), TOP, zC - 0.05);
    const key = `${tips.map((p) => p.toArray().map((x) => x.toFixed(3)).join(',')).join('|')}|${devPos.x.toFixed(3)}|${vs.map((v) => (v.surfW || 0).toFixed(3)).join(',')}`;
    if (key !== cell.key) {
      cell.key = key; cell.dev.group.position.copy(devPos); for (const w of cell.wires) { elecRoot.remove(w); w.geometry.dispose(); } cell.wires = [];
      const P = (p) => p.clone().add(devPos), sock = [cell.dev.minus, cell.dev.plus];
      tips.forEach((t, i) => cell.wires.push(elecTake(makeWire([t, P(sock[i])], i ? 0xc0201a : 0x1a1a1a, TOP))));
      if (cell.mode === 'galvanic') { const ends = vs.map((v) => v.pos.clone().add(new THREE.Vector3(0.3 * v.g.rAt(0.02), v.g.rim.y, 0))); cell.wires.push(elecTake(makeBridge(ends[0], ends[1], Math.min(vs[0].g.rim.y, vs[1].g.rim.y) * 0.7))); }
    }
    cell.R = cell.mode === 'galvanic' ? (ecfg.closed ? 10 : Infinity) : cell.R; if (cell.mode !== 'galvanic') cell.U = ecfg.U;
    const o = stepCell(cell, cdt, { vessel: (id) => byId(id) }); cell.last = o;
    // produkty gazowe do naczyń (bąble przy elektrodzie, gaz nad cieczą)
    for (const v of vs) v.elecBub = [];
    for (const [el, mol] of o.bub) {
      const v = byId(el.vid); if (!v) continue; const g = el === (o.cath && o.cath.el) ? o.cath.r.gas : o.anode.r.gas;
      (v.extGasMol = v.extGasMol || {})[g] = (v.extGasMol[g] || 0) + mol;
      if (el.local && el.local.depth > 0.002) v.elecBub.push({ x: el.local.x, y: el.local.y0 + el.local.depth * 0.5, z: 0, r: el.local.depth * 0.5, w: mol });
    }
    // wygląd: nalot osadzonego metalu, ubytek anody
    for (const el of els) {
      const dep = Object.entries(el.deposit || {}).sort((a, b) => b[1] - a[1])[0], k = dep ? Math.min(1, dep[1] / (el.area * 0.004 + 1e-9)) : 0;
      if (el.kind !== 'C' || dep) { const base = el.kind === 'C' ? [0.06, 0.06, 0.065] : METALS[el.kind].col, dc = dep && SUBST[dep[0] + '(s)'] ? SUBST[dep[0] + '(s)'].col : base; el.obj.setColor(base.map((x, i) => x + (dc[i] - x) * k), 0.3 + 0.5 * k, 1 - 0.4 * k); }
      if (el.kind !== 'C') el.obj.body.scale.z = Math.max(0.3, el.mass / el.mass0);
    }
    cell.dev.setText(...(cell.mode === 'galvanic' ? [o.U.toFixed(3), 'V'] : [cell.U.toFixed(1), o.I.toFixed(2)]));
  }
  function elecUI() {
    const box = $('elecBox'); if (!box) return;
    const kids = [], VS = glassOf().filter((v) => !v.burette && v.g.def.kind !== 'funnel');
    const ms = el('select', {}); ms.append(opt('galvanic', T('Ogniwo galwaniczne (dwa naczynia, klucz elektrolityczny)', 'Galvanic cell (two vessels, salt bridge)')), opt('electrolysis', T('Elektroliza (zasilacz, jedno naczynie)', 'Electrolysis (power supply, one vessel)'))); ms.value = ecfg.mode; ms.onchange = () => { ecfg.mode = ms.value; elecUI(); };
    kids.push(el('div', { className: 'chemRow' }, ms));
    const vsel = (key) => { const s = el('select', {}); s.append(opt('', T('— naczynie —', '— vessel —')), ...VS.map((v) => opt(v.id, `${v.name} #${v.id}`))); s.value = ecfg[key] ? String(ecfg[key]) : ''; s.onchange = () => { ecfg[key] = s.value ? +s.value : null; }; return s; };
    const esel = (key) => { const s = el('select', {}); s.append(...ELECTRODES.map((k) => opt(k, k === 'C' ? T('grafit', 'graphite') : `${k} — ${T(METALS[k].name, METALS[k].nameEn)}`))); s.value = ecfg[key]; s.onchange = () => { ecfg[key] = s.value; }; return s; };
    if (ecfg.mode === 'galvanic') {
      kids.push(el('div', { className: 'chemRow' }, el('span', { textContent: 'A' }), vsel('a'), esel('ka')), el('div', { className: 'chemRow' }, el('span', { textContent: 'B' }), vsel('b'), esel('kb')));
      const cb = el('button', { type: 'button', textContent: ecfg.closed ? T('Otwórz obwód (sam woltomierz)', 'Open the circuit (voltmeter only)') : T('Zamknij obwód przez opornik 10 Ω', 'Close the circuit through a 10 Ω resistor') }); cb.onclick = () => { ecfg.closed = !ecfg.closed; elecUI(); };
      kids.push(el('div', { className: 'btns' }, cb));
    } else {
      kids.push(el('div', { className: 'chemRow' }, vsel('v')), el('div', { className: 'chemRow' }, el('span', { textContent: T('Katoda (−)', 'Cathode (−)') }), esel('kc')), el('div', { className: 'chemRow' }, el('span', { textContent: T('Anoda (+)', 'Anode (+)') }), esel('kn')));
      const us = el('input', { type: 'range', min: 0, max: 12, step: 0.1, value: ecfg.U }), uo = el('output', { textContent: `${num(ecfg.U, 1)} V` }); us.oninput = () => { ecfg.U = +us.value; uo.textContent = `${num(ecfg.U, 1)} V`; };
      kids.push(el('div', { className: 'chemRow' }, el('span', { textContent: T('Napięcie', 'Voltage') }), us, uo));
    }
    const bb = el('button', { type: 'button', textContent: cell ? T('Złóż od nowa', 'Rebuild') : T('Złóż stanowisko', 'Set up') }); bb.onclick = () => buildCell();
    const rb = el('button', { type: 'button', textContent: T('Rozbierz', 'Take apart') }); rb.onclick = () => { clearCell(); elecUI(); };
    kids.push(el('div', { className: 'btns' }, bb, ...(cell ? [rb] : [])));
    kids.push(el('div', { id: 'elecStats' })); box.replaceChildren(...kids); elecStats();
  }
  function elecStats() {
    const box = $('elecStats'); if (!box) return; if (!cell || !cell.last) { box.replaceChildren(el('p', { className: 'note', textContent: T('Do naczyń nalej roztwory (np. ZnSO₄ i CuSO₄ do ogniwa Daniella, Na₂SO₄, NaCl albo CuSO₄ do elektrolizy), wybierz elektrody i złóż stanowisko.', 'Pour solutions into the vessels (e.g. ZnSO₄ and CuSO₄ for a Daniell cell, Na₂SO₄, NaCl or CuSO₄ for electrolysis), choose the electrodes and set up.') })); return; }
    const depM = (el) => Object.entries(el.deposit || {}).reduce((s, [k, n]) => s + n * (METALS[k] ? METALS[k].M : k === 'Ag' ? 0.10787 : 0.2072), 0);
    const o = cell.last, g = (el) => { const m = el.mass + depM(el), d = m - el.mass0; return `${num(m * 1000, 4)} g (${d >= 0 ? '+' : '−'}${num(Math.abs(d) * 1e6, 1)} mg)`; };
    const rows = cell.mode === 'galvanic' ? [[T('SEM (bez prądu)', 'EMF (no current)'), `${num(o.emf, 3)} V`], [T('Woltomierz', 'Voltmeter'), `${num(o.U, 3)} V`], [T('Prąd', 'Current'), `${num(o.I * 1000, 2)} mA`]] : [[T('Napięcie rozkładu', 'Decomposition voltage'), `${num(o.emf, 2)} V`], [T('Prąd', 'Current'), `${num(o.I, 3)} A`]];
    rows.push([T('Ładunek', 'Charge'), `${num(cell.Q, 1)} C`]);
    if (o.cath && o.cath.r) rows.push([T('Katoda (redukcja)', 'Cathode (reduction)'), o.cath.r.label]);
    if (o.anode && o.anode.r) rows.push([T('Anoda (utlenianie)', 'Anode (oxidation)'), o.anode.r.label]);
    for (const e of cellEls()) rows.push([`${T('Elektroda', 'Electrode')} ${e.kind === 'C' ? T('grafit', 'graphite') : e.kind}`, g(e)]);
    box.replaceChildren(statRows(rows), el('p', { className: 'note', textContent: T('Potencjały z tablicy pierwiastków i równania Nernsta, nadnapięcia wydzielania wodoru, tlenu i chloru, prąd z przewodnictwa roztworu, ilości z prawa Faradaya. Gazy wydzielają się bąblami przy elektrodach.', 'Potentials from the periodic table and the Nernst equation, overpotentials for hydrogen, oxygen and chlorine, current from the solution conductivity, amounts from Faraday’s law. Gases bubble out at the electrodes.') }));
  }
}
