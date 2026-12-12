// Warsztat — maszyna w ruchu (zachowanie, środowisko ląd): napęd, prąd, płyn i światło jednej maszyny ze stołu, liczone
// co klatkę. Wspólne dla Warsztatu laboratorium mechaniki (js/labs/mechanics/workshop/workshop.js — tam edycja, okno,
// ostrzeżenia na liście) i maszyny w scenie (js/scene/workshop.js — ▶ Graj). Części i połączenia — model
// (js/models/mech/workshop/parts.js); tu tylko to, co się dzieje, gdy maszyna działa.
//   Napęd (drive.js): graf od silnika po połączeniach (mount, mesh, chain, belt, rack, screw, crank), przełożenia, bezwładność
//   zredukowana, moment silnika z poślizgu, hamulec na wyjściu; krańcówki części przesuwnych. Prąd (electric.js), płyn
//   (fluid.js), światło (optics.js) — jak w Warsztacie.
// createWorkshopSim({ group, TOP, C0, parts, links, name, fx, topWorld }) → { ELC, FLU, OPT, rebuild(), step(dt, ctl), press(pt, down), drive, solved }
//   group     grupa maszyny (części, połączenia); TOP — wysokość blatu w jej układzie; C0 — środek stołu
//   fx        grupa na to, co rysowane we współrzędnych świata (wiązki światła, strumień z dyszy); domyślnie group
//             (w laboratorium stół stoi w zerze świata); w scenie — grupa, która cofa położenie obiektu
//   topWorld  wysokość blatu w świecie (poziom wody w zbiorniku liczony w świecie); domyślnie TOP
//   rebuild() przeliczenie po zmianie części lub połączeń → solved { ok, motor, brakeP, warn }
//   step(dt, ctl)   ctl = { running, rpm, brake } (umowne „Uruchom”, obroty zadane, moment hamulca [N·m]); obwód może
//                   zatrzymać silnik (ctl.running = false) — zwraca komunikat albo ''
//   press(pt, down) obsługa części: przycisk (wciśnięty, dopóki trzymany), wyłącznik zasilania, dźwignia zaworu → true / false
//   save() / load(stan)  zapis gry: napęd, obwód, płyn, światło, zawory
//   signals()       stan dla reguł gry: powered (silnik pod napięciem), running (napęd się kręci), pumping (pompa tłoczy),
//                   full (wiadro pełne w 95 %), lit (fotodioda oświetlona), limit (część przesuwna na krańcówce)
import * as THREE from '../../../../../vendor/three/three.module.js';
import { T } from '../../../../models/mech/common.js';
import { axisDir, axisPt, sliderPin, poseCrank } from '../../../../models/mech/workshop/parts.js';
import { createDrive } from '../drive.js';
import { createElectrics } from './electric.js';
import { createFluids } from './fluid.js';
import { createOptics } from './optics.js';

const Y = new THREE.Vector3(0, 1, 0);
const role = (pt) => pt.def.role;

export function createWorkshopSim({ group, TOP, C0, parts, links, name, fx = group, topWorld = TOP }) {
  const ELC = createElectrics({ group, TOP, name }), FLU = createFluids({ group, TOP: topWorld, name, fx }), OPT = createOptics({ group, TOP, C0, name, fx });
  let drive = null, solved = null, lastE = null, onLimit = false;

  /* ---------------- napęd z grafu połączeń ---------------- */
  function rebuild() {
    drive = createDrive(); solved = null;
    const els = new Map();
    const ew = ELC.build(parts, links);
    const fw = FLU.build(parts, links); ew.push(...fw, ...OPT.build(parts));
    for (const pt of parts) if (role(pt) !== 'support' && role(pt) !== 'elec' && role(pt) !== 'fluid' && role(pt) !== 'optic') els.set(pt, drive.add({ id: pt.id, name: name(pt), type: pt.type, J: pt.b.J || 0, spin: pt.b.spin, slide: pt.b.slide, slideAxis: pt.b.slideAxis, dof: pt.b.dof || 'rot', group: pt.b.group, frame: { o: role(pt) === 'lin' ? sliderPin(pt) : axisPt(pt), axis: axisDir(pt), ref: Y.clone() } }));
    const motor = parts.find((p) => role(p) === 'motor'), warn = [];
    if (!motor) { solved = { warn: [...(els.size ? [T('Wstaw silnik — od niego liczy się ruch.', 'Insert a motor — motion is computed from it.')] : []), ...ew] }; return solved; }   // bez części napędu (sam prąd, sam płyn) — bez tej uwagi
    const adj = new Map(); for (const pt of els.keys()) adj.set(pt, []);
    for (const l of links) if (l.kind !== 'support' && els.has(l.a) && els.has(l.b)) { adj.get(l.a).push([l.b, l]); adj.get(l.b).push([l.a, l]); }
    const seen = new Set([motor]), q = [motor];
    while (q.length) {
      const a = q.shift();
      for (const [b, l] of adj.get(a)) {
        if (seen.has(b)) { if (!l.done) { l.done = true; edge(a, b, l); } continue; }
        seen.add(b); q.push(b); l.done = true; edge(a, b, l);
      }
    }
    links.forEach((l) => { delete l.done; });
    function edge(a, b, l) {
      const type = ['mesh', 'chain', 'belt', 'rack', 'screw', 'crank'].includes(l.kind) ? l.kind : a.b.coupling || b.b.coupling ? 'coupling' : 'shaft';
      const G = a.b.dof === 'lin' ? b : a, L = a.b.dof === 'lin' ? a : b;
      const o = type === 'mesh' || type === 'chain' ? { za: a.b.z, zb: b.b.z } : type === 'belt' ? { za: a.b.d, zb: b.b.d } : type === 'rack' ? { m: L.b.m, z: G.b.z, y0: L.b.rack.y0, origin: axisPt(L) } : type === 'screw' ? { lead: L.b.lead } : type === 'crank' ? { r: G.b.r, l: G.b.l, a0: 0 } : {};
      drive.connect(a.id, 'a', b.id, 'b', type, o);
    }
    const brakeP = parts.find((p) => p.b.brake), r = drive.solve(motor.id, brakeP ? brakeP.id : undefined);
    for (const pt of els.keys()) if (!seen.has(pt)) warn.push(T(`${name(pt)} — niepołączone z silnikiem (stoi).`, `${name(pt)} — not connected to the motor (stands still).`));
    if (!r.ok) warn.push(T('Mechanizm zakleszczony: ta sama część napędzana dwiema drogami o różnych przełożeniach.', 'Mechanism jammed: the same part is driven by two paths with different ratios.'));
    for (const pt of parts) if (role(pt) === 'shaft') {
      const sup = links.filter((l) => (l.a === pt || l.b === pt) && (l.kind === 'support' || (l.kind === 'mount' && ((l.a === pt ? l.b : l.a).b.coupling)))).length;
      if (sup < 2) warn.push(T(`${name(pt)} ma ${sup} ${sup === 1 ? 'podporę' : 'podpór'} — potrzebne co najmniej 2 (łożyska albo sprzęgło przy silniku i łożysko).`, `${name(pt)} has ${sup} support${sup === 1 ? '' : 's'} — at least 2 needed (bearings, or a coupling at the motor plus a bearing).`));
    }
    for (const pt of parts) if (role(pt) === 'hub') { const r = pt.b.rp ? pt.b.rp + pt.b.m : pt.b.R ? pt.b.R + 0.006 : pt.b.d ? pt.b.d / 2 + 0.004 : 0.04; if (axisPt(pt).y - TOP < r + 0.002) warn.push(T(`${name(pt)} zahacza o blat (promień ${Math.round(r * 1000)} mm, oś ${Math.round((axisPt(pt).y - TOP) * 1000)} mm nad blatem) — użyj mniejszego koła albo wyżej osadzonego wału.`, `${name(pt)} hits the table top (radius ${Math.round(r * 1000)} mm, axis ${Math.round((axisPt(pt).y - TOP) * 1000)} mm above it) — use a smaller wheel or a higher shaft.`)); }
    for (const pt of parts) if (role(pt) === 'hub' && !pt.b.coupling && !links.some((l) => l.kind === 'mount' && (l.a === pt || l.b === pt))) warn.push(T(`${name(pt)} nie siedzi na wale — w prawdziwej maszynie by spadło.`, `${name(pt)} is not on a shaft — in a real machine it would fall off.`));
    if (!brakeP) warn.push(T('Bez hamulca maszyna kręci się bez obciążenia (tylko bezwładność i opory łożysk).', 'Without a brake the machine runs unloaded (only inertia and bearing friction).'));
    solved = { ...r, warn: [...warn, ...ew], motor, brakeP };
    return solved;
  }

  /* ---------------- klatka ---------------- */
  function step(dt, ctl) {
    let msg = '';
    const E = lastE = ELC.tick(dt, { running: ctl.running, rpm: ctl.rpm, Pm: drive ? drive.state.Tm * drive.state.omega : 0 });   // obwód: styczniki, falowniki, zasilanie silnika (także bez silnika)
    if (E.stop) { ctl.running = false; msg = E.msg; }
    FLU.tick(dt, ELC.supply);   // pompy z zasilania, punkt pracy, poziomy, strumień
    OPT.tick(dt);   // promienie ze źródeł przez elementy, fotodiody
    if (drive && solved && solved.motor) {
      const m = solved.motor.b, brake = solved.brakeP ? ctl.brake : 0;
      const th0 = drive.state.theta;
      if (E.wired || ctl.running) {
        if (Math.abs(drive.state.omega) > 0.5) onLimit = false;   // znowu w ruchu — zszedł z krańcówki
        drive.step(dt, E.wired ? { rpm: E.rpm, brake, Tmax: E.on ? 2.5 * m.Trated : 0, rated: m.rated } : { rpm: ctl.rpm, brake, Tmax: 2.5 * m.Trated, rated: m.rated });
        // krańcówki części przesuwnych: wyjście poza skok — silnik stop (umownie: „Uruchom” zwolnione; z obwodu: stycznik odpada, falownik STOP)
        for (const pt of parts) if (role(pt) === 'lin' && pt.b.travel) { const e = drive.els.get(pt.id); if (e && Math.abs(e.theta) > pt.b.travel / 2) { onLimit = true; drive.pose(th0); drive.state.omega = 0; ctl.running = false; const cut = E.wired ? ELC.trip() : true;
          // silnik wprost z zasilania (bez stycznika): krańcówka go nie odetnie — część stoi na ograniczniku, silnik pracuje dalej (utyk)
          msg = cut ? T(`${name(pt)} na krańcówce (± ${Math.round(pt.b.travel * 500)} mm) — silnik zatrzymany. Zmień kierunek falownika.`, `${name(pt)} hit its limit switch (± ${Math.round(pt.b.travel * 500)} mm) — motor stopped. Reverse the inverter.`)
            : T(`${name(pt)} na ograniczniku (± ${Math.round(pt.b.travel * 500)} mm) — silnik podłączony wprost do zasilania, krańcówka go nie wyłączy: pracuje na zatrzymanej części. Wyłącz zasilanie albo dodaj stycznik.`, `${name(pt)} is at its stop (± ${Math.round(pt.b.travel * 500)} mm) — the motor is wired straight to the supply, the limit switch can't switch it off: it pushes against the stopped part. Switch the supply off or add a contactor.`); break; } }
      } else { drive.state.omega *= Math.max(0, 1 - dt * 3); drive.pose(drive.state.theta + drive.state.omega * dt); }
      for (const e of drive.els.values()) if (e.dof === 'lin' && e.slide) e.slide.position[e.slideAxis] = e.theta; else if (e.spin) e.spin.rotation.x = e.theta;
      for (const l of links) if (l.rod) { const c = drive.els.get(l.a.id), sl = drive.els.get(l.b.id); if (c && sl) poseCrank(l, c.theta, sl.theta); }
      for (const l of links) if (l.visual && l.phaseK) { const e = drive.els.get(l.a.id); if (e) l.visual.children[0].userData.update(e.theta * l.phaseK); }
    }
    return msg;
  }

  // obsługa urządzenia: przycisk — wciśnięty, dopóki trzymany; grzybek — zatrzask / odblokowanie; zasilanie — wyłącznik WŁ / WYŁ;
  // zawór — dźwignia: otwarty ↔ zamknięty
  function press(pt, down) {
    if (pt.b.fl === 'valve') { if (down) { pt.params.open = pt.params.open > 0.5 ? 0 : 1; pt.b.set(pt.params.open); } return true; }
    const a = pt.b.api; if (!a) return false;
    if (pt.b.el === 'btn') { if (down) a.press(pt.b.ctrl); else a.release(pt.b.ctrl); return true; }
    if (pt.b.el === 'src') { if (down) a.press('power'); return true; }
    return false;
  }

  // zapis gry (js/scene/save.js): napęd (kąt i prędkość silnika — reszta z przełożeń), obwód, płyn, światło, zawory
  function save() {
    return { drive: drive && solved && solved.motor ? { theta: drive.state.theta, omega: drive.state.omega } : null, limit: onLimit,
      E: ELC.save(), F: FLU.save(), O: OPT.save(), valves: Object.fromEntries(parts.filter((p) => p.b.fl === 'valve').map((p) => [p.id, p.params.open])) };
  }
  function load(d) {
    ELC.load(d.E || {}); FLU.load(d.F || {}, parts); OPT.load(d.O || {});
    for (const p of parts) if (p.b.fl === 'valve' && d.valves && d.valves[p.id] != null) { p.params.open = +d.valves[p.id]; p.b.set(p.params.open); }
    if (drive && solved && solved.motor && d.drive) { drive.pose(+d.drive.theta || 0); drive.state.omega = +d.drive.omega || 0; }
    onLimit = !!d.limit;
  }
  const signals = () => ({ powered: !!(lastE && lastE.on), running: !!(drive && solved && solved.motor && Math.abs(drive.state.omega) > 1),
    pumping: !!(FLU.flow && FLU.flow.Q > 1e-7), full: FLU.fill() >= 0.95, lit: OPT.lit(), limit: onLimit });
  return { ELC, FLU, OPT, rebuild, step, press, signals, save, load, get drive() { return drive; }, get solved() { return solved; } };
}
