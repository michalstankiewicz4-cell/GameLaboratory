// Warsztat — gotowe maszyny

import { T } from '../lang.js';

export function workshopExamples({ shop, C0, TOP, parts, make, setRot, rebuild, link, save, clear, buildUI }) {
  // przykład przesuwu: silnik → sprzęgło → wał na łożyskach → tarcza korbowa → korbowód → suwak; obok zębnik z listwą na drugim wale (pas 1 : 2)
  function exampleLin() {
    clear(false);
    const add = (type, params, x, z, rot = 0) => { const p = make(type, params); setRot(p, rot); p.pivot.position.set(C0.x + x, TOP, C0.z + z); parts.push(p); return p; };
    const lift = (p, y) => { p.pivot.position.y = y; return p; };
    const m = add('motor', { kW: 0.37 }, -0.95, -0.15), ax = TOP + m.b.axisY + 0.02;
    rebuild(m, 'riser', 0.02);
    const c = lift(add('jaw', {}, -0.75, -0.15), ax); link(c, m);
    const s1 = lift(add('shaft', { len: 0.6 }, -0.7, -0.15), ax); link(s1, c);
    const b1 = add('bearing', {}, -0.6, -0.15); link(b1, s1); const b2 = add('bearing', {}, -0.25, -0.15); link(b2, s1);
    const k = lift(add('crank', { r: 0.035, l: 0.16 }, -0.15, -0.15), ax); link(k, s1);
    const sl = add('slider', { travel: 0.1 }, -0.15, 0.1, 1); link(sl, k);
    const p1 = lift(add('pulley', { d: 0.08 }, -0.4, -0.15), ax); link(p1, s1);
    const rk = add('rack', { m: 0.002, n: 60 }, 0.45, 0.2); const g = lift(add('gear', { z: 20, m: 0.002 }, 0.45, 0.2, 1), ax); link(g, rk);
    const s2 = lift(add('shaft', { len: 0.5 }, 0.45, 0.0, 1), ax); link(s2, g);
    const b3 = add('bearing', {}, 0.45, 0.05, 1); link(b3, s2); const b4 = add('bearing', {}, 0.45, 0.35, 1); link(b4, s2);
    shop.msg = T('Przykład przesuwu: korba ze suwakiem (ruch tam i z powrotem). Zębnik z listwą na drugim wale — połącz go z pierwszym (np. łańcuchem albo pasem) i patrz na krańcówki.', 'Linear example: crank with a slider (back and forth). Pinion and rack on a second shaft — connect it to the first one (e.g. chain or belt) and watch the limit switches.');
    shop.dirty = true; save(); buildUI();
  }
  // przykład prądu: zasilanie → STOP → START → cewka stycznika (podtrzymanie 13-14); zasilanie → stycznik → falownik → silnik →
  // sprzęgło → wał na łożyskach → hamulec. Kolejność obsługi: wyłącznik zasilania, START (stycznik zasila falownik), „Uruchom”.
  function exampleElec() {
    clear(false);
    const add = (type, params, x, z, rot = 0) => { const p = make(type, params); setRot(p, rot); p.pivot.position.set(C0.x + x, TOP, C0.z + z); parts.push(p); return p; };
    const lift = (p, y) => { p.pivot.position.y = y; return p; };
    const m = add('motor', { kW: 0.75 }, -0.55, -0.2), ax = TOP + m.b.axisY;
    const c = lift(add('jaw', {}, -0.35, -0.2), ax); link(c, m);
    const s1 = lift(add('shaft', { len: 0.5 }, -0.25, -0.2), ax); link(s1, c);
    const b1 = add('bearing', {}, -0.2, -0.2); link(b1, s1); const b2 = add('bearing', {}, 0.15, -0.2); link(b2, s1);
    const br = lift(add('brake', { d: 0.2 }, 0.05, -0.2), ax); link(br, s1);
    const X0 = add('source', {}, -1.0, 0.25), S1 = add('button', { kind: 'stop' }, -0.78, 0.3), S2 = add('button', { kind: 'start' }, -0.66, 0.3);
    const K1 = add('contactor', {}, -0.42, 0.25), U1 = add('inverter', { kW: 0.75 }, -0.15, 0.22);
    link(S1, X0); link(S2, S1); link(K1, S2); link(K1, X0); link(U1, K1); link(m, U1);
    shop.msg = T('Przykład prądu: włącz wyłącznik na zasilaniu, naciśnij START (stycznik zasila falownik), potem „Uruchom”. STOP rozłącza stycznik — falownik traci zasilanie, silnik wybiega.', 'Electrical example: switch the supply on, press START (the contactor feeds the inverter), then “Run”. STOP opens the contactor — the inverter loses its supply and the motor coasts.');
    shop.rpm = 1000; shop.brake = 2; shop.dirty = true; save(); buildUI();
  }
  // przykład światła: laser → soczewka → lustro → fotodioda; białe LED → pryzmat (najmniejsze odchylenie) → ekran z widmem.
  // Części stawiane w przybliżeniu, potem „Połącz z…” ustawia każdą na wiązce poprzedniej.
  function exampleLight() {
    clear(false);
    const add = (type, params, x, z, rot = 0) => { const p = make(type, params); setRot(p, rot); p.pivot.position.set(C0.x + x, TOP, C0.z + z); parts.push(p); return p; };
    const la = add('laser', { nm: 650 }, -0.9, 0.15), le = add('lens', { f: 0.1 }, -0.7, 0.15), mi = add('mirror', {}, -0.45, 0.15), pd = add('photodiode', {}, -0.45, -0.15);
    const lines = [link(le, la), link(mi, le), link(pd, mi)];
    const led = add('led', { color: 'white' }, 0.05, 0.25), pr = add('prism', { glass: 'f2' }, 0.2, 0.25), sc = add('screen', {}, 0.4, 0.35);
    lines.push(link(pr, led), link(sc, pr));
    shop.msg = T(`Przykład światła: laser → soczewka → lustro → fotodioda; białe LED → pryzmat → ekran z widmem. ${lines[1]} ${lines[3]}`, `Light example: laser → lens → mirror → photodiode; white LED → prism → screen with the spectrum. ${lines[1]} ${lines[3]}`);
    shop.dirty = true; save(); buildUI();
  }
  // przykład płynu: zasilanie → STOP → START → stycznik → pompa blokowa; zbiornik → pompa → zawór → dysza nad wiadrem
  function exampleFluid() {
    clear(false);
    const add = (type, params, x, z, rot = 0) => { const p = make(type, params); setRot(p, rot); p.pivot.position.set(C0.x + x, TOP, C0.z + z); parts.push(p); return p; };
    const tk = add('tank', {}, -0.78, -0.15), pu = add('pump', {}, -0.3, -0.15, 2), va = add('valve', {}, 0.2, -0.15), nz = add('nozzle', {}, 0.35, -0.3), bk = add('bucket', {}, 0.65, -0.15);   // pompa ssaniem do zbiornika
    link(pu, tk); link(va, pu); link(nz, va); link(nz, bk);
    const X0 = add('source', {}, -1.0, 0.3), S1 = add('button', { kind: 'stop' }, -0.78, 0.33), S2 = add('button', { kind: 'start' }, -0.66, 0.33), K1 = add('contactor', {}, -0.42, 0.3);
    link(S1, X0); link(S2, S1); link(K1, S2); link(K1, X0); link(pu, K1);
    shop.msg = T('Przykład płynu: włącz zasilanie i naciśnij START — pompa tłoczy wodę ze zbiornika przez zawór do dyszy nad wiadrem. Zawór i dyszę można zmieniać; wiadro wylewa się z powrotem do zbiornika.', 'Fluid example: switch the supply on and press START — the pump delivers water from the tank through the valve to the nozzle over the bucket. Change the valve and nozzle; the bucket can be poured back into the tank.');
    shop.dirty = true; save(); buildUI();
  }
  // przykład: silnik → sprzęgło → wał na dwóch łożyskach → para kół 18 : 40 → wał → łańcuch 15 : 30 → wał z hamulcem
  function example() {
    clear(false);
    const add = (type, params, x, z, rot = 0) => { const p = make(type, params); setRot(p, rot); p.pivot.position.set(C0.x + x, TOP, C0.z + z); parts.push(p); return p; };
    const lift = (p, y) => { p.pivot.position.y = y; return p; };
    const m = add('motor', { kW: 0.75 }, -0.9, -0.2), ax = TOP + m.b.axisY;
    const c = lift(add('jaw', {}, -0.7, -0.2), ax); link(c, m);
    const s1 = lift(add('shaft', { len: 0.5 }, -0.6, -0.2), ax); link(s1, c);
    const b1 = add('bearing', {}, -0.55, -0.2); link(b1, s1); const b2 = add('bearing', {}, -0.25, -0.2); link(b2, s1);
    const g1 = lift(add('gear', { z: 18, m: 0.003 }, -0.18, -0.2), ax); link(g1, s1);
    const g2 = lift(add('gear', { z: 40, m: 0.003, mat: 'brass' }, -0.18, 0), ax); link(g2, g1);
    const s2 = lift(add('shaft', { len: 0.7 }, -0.3, 0.1), ax); link(s2, g2);
    const b3 = add('bearing', {}, -0.25, 0.1); link(b3, s2); const b4 = add('bearing', {}, 0.3, 0.1); link(b4, s2);
    const k1 = lift(add('sprocket', { z: 15 }, 0.35, 0.1), ax); link(k1, s2);
    const k2 = lift(add('sprocket', { z: 30 }, 0.35, 0.35), ax); link(k2, k1);
    const s3 = lift(add('shaft', { len: 0.6 }, 0.2, 0.4), ax); link(s3, k2);
    const b5 = add('bearing', {}, 0.25, 0.4); link(b5, s3); const b6 = add('bearing', {}, 0.65, 0.4); link(b6, s3);
    const br = lift(add('brake', { d: 0.2 }, 0.72, 0.4), ax); link(br, s3);
    shop.msg = T('Przykład: silnik 0,75 kW → sprzęgło → koła 18 : 40 → łańcuch 15 : 30 → hamulec (przełożenie 1 : 4,44).', 'Example: 0.75 kW motor → coupling → gears 18 : 40 → chain 15 : 30 → brake (ratio 1 : 4.44).');
    shop.dirty = true; save(); buildUI();
  }

  return { exampleLin, exampleElec, exampleLight, exampleFluid, example };
}
