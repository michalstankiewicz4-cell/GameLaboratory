// Warsztat — połączenia części: ustawianie, przesuwanie razem i wygląd

import * as THREE from '../../../../vendor/three/three.module.js';
import * as MK from '../../../models/mech/mechkit.js';
import { axisDir, axisPt, setAxisPt, linkVisual } from '../../../models/mech/workshop/parts.js';
import { cableKind, ELEC_KINDS } from '../../../behaviors/land/mech/workshop/electric.js';
import { FLUID_KINDS } from '../../../behaviors/land/mech/workshop/fluid.js';
import { T, tr } from '../lang.js';
import { disposeObject } from '../../../render/dispose.js';
import { dropVisual } from '../../../models/mech/workshop/links.js';
import { X, Y } from './grid.js';

export function workshopLinks({ shop, TOP, dist, links, role, group, parts, span, setRot, name, FLU, OPT, setYawPt }) {
  // przebudowa części z nowym parametrem (wysokość oprawy, wspornika suwaka, wózka nakrętki) — spód zostaje na blacie
  function rebuild(pt, key, v) {
    if (Math.abs(v - pt.params[key]) < 1e-4) return;
    const P = axisPt(pt); pt.pivot.remove(pt.b.group); disposeObject(pt.b.group, { materials: false }); pt.params[key] = v; pt.b = pt.def.build(pt.params); pt.pivot.add(pt.b.group); pt.pivot.traverse((o) => { o.userData.wsPart = pt; });
    setAxisPt(pt, P); if (dist(pt)) pt.pivot.position.y = TOP;   // stojące — spód na blacie; wały i piasty — oś zostaje
    shop.dirty = true;
  }
  const rebuildBearing = (pt, h) => { rebuild(pt, 'h', Math.max(0.06, h)); return true; };
  // składowa sztywna: części osadzone na sobie (piasty, wały, łożyska) — przesuwane razem
  function component(pt) { const out = new Set([pt]), q = [pt]; while (q.length) { const a = q.pop(); for (const l of links) if (l.kind === 'mount' || l.kind === 'support') { const o = l.a === a ? l.b : l.b === a ? l.a : null; if (o && !out.has(o)) { out.add(o); q.push(o); } } } return [...out]; }
  function moveComp(pt, delta) {
    const comp = component(pt);
    if (comp.some((c) => role(c) === 'motor') && delta.lengthSq() > 1e-12) return T('Nie da się przesunąć silnika połączeniem — przesuń drugą część.', 'The motor cannot be moved by a connection — move the other part.');
    for (const c of comp) c.pivot.position.add(delta);
    // łożyska zostają na blacie: wysokość oprawy z osi wału
    for (const c of comp) if (role(c) === 'support') rebuildBearing(c, axisPt(c).y - TOP);
    // połączenia zębate, łańcuchowe i pasowe do części spoza składowej przestają pasować — usunięte
    const set = new Set(comp), broken = links.filter((l) => !['mount', 'support', ...ELEC_KINDS, ...FLUID_KINDS].includes(l.kind) && set.has(l.a) !== set.has(l.b));   // kable idą za częściami
    broken.forEach(dropLink);
    return broken.length ? T(`Rozłączono ${broken.length} połączeń zębatych / łańcuchowych z innymi częściami.`, `Disconnected ${broken.length} gear / chain links to other parts.`) : '';
  }
  function dropLink(l) { const i = links.indexOf(l); if (i >= 0) links.splice(i, 1); dropVisual(l.visual); l.visual = null; shop.dirty = true; }
  function remove(pt) { links.filter((l) => l.a === pt || l.b === pt).forEach(dropLink); group.remove(pt.pivot); disposeObject(pt.pivot, { materials: false }); parts.splice(parts.indexOf(pt), 1); if (shop.sel === pt) shop.sel = null; forget(pt); shop.dirty = true; }
  // część znika ze stołu (bez argumentu — wszystkie): łączenie, przeciąganie i trzymany przycisk o niej nie pamiętają
  function forget(pt) { if (!pt || shop.linkFrom === pt) shop.linkFrom = null; if (!pt || (shop.dragging && shop.dragging.pt === pt)) shop.dragging = null; if (!pt || shop.pressing === pt) shop.pressing = null; }

  /* ---------------- łączenie (część s dopasowana do t) ---------------- */
  const parallel = (a, b) => a.rot % 2 === b.rot % 2;
  const hubHalf = (pt) => { const [a, b] = span(pt); return Math.max(-a, b); };
  function link(s, t) {
    if (s === t) return T('Wybierz inną część.', 'Choose another part.');
    if (links.some((l) => (l.a === s && l.b === t) || (l.a === t && l.b === s))) return T('Te części są już połączone.', 'These parts are already connected.');
    const rs = role(s), rt = role(t), ds = s.def.type, dt = t.def.type;
    if (rs === 'elec' || rt === 'elec') {   // kabel: części zostają na miejscu, żyły z rodzajów urządzeń (electric.js)
      const ck = cableKind(s, t, links); if (!ck) return T('Tych części nie da się tak połączyć.', 'These parts cannot be connected this way.'); if (typeof ck === 'string') return ck;
      links.push({ a: t, b: s, kind: ck.kind }); shop.dirty = true;
      return T(`Połączono kablem: ${tr(shop.KIND[ck.kind])}.`, `Connected with a cable: ${tr(shop.KIND[ck.kind])}.`);
    }
    if (rs === 'optic' || rt === 'optic') {   // ustawienie na wiązce (optics.js) — bez połączenia, część zostaje swobodna
      OPT.build(parts); const r = OPT.align(s, t, { setYaw: setYawPt }); shop.dirty = true; return r;
    }
    if (rs === 'fluid' && rt === 'fluid') {   // wąż między przyłączami albo dysza nad wiadrem (fluid.js)
      const r = FLU.link(s, t, links); if (typeof r === 'string') return r;
      const l = { a: r.a, b: r.b, kind: r.kind, up: r.up, dn: r.dn }; links.push(l); shop.dirty = true;
      if (r.kind === 'pour') { FLU.fitPour(l, (pt, P) => { pt.pivot.position.copy(P); }); return T(`${name(r.b)} ustawiona wylotem nad środkiem wiadra.`, `${name(r.b)} placed with its outlet over the bucket centre.`); }
      return T('Połączono wężem przezroczystym 12 × 3.', 'Connected with a 12 × 3 clear hose.');
    }
    const align = (pt, ref) => { if (!parallel(pt, ref)) { if (component(pt).length > 1) return false; setRot(pt, ref.rot); } return true; };
    const onAxis = (ref, sAlong) => axisPt(ref).addScaledVector(axisDir(ref), sAlong);
    const along = (ref, P) => P.clone().sub(axisPt(ref)).dot(axisDir(ref));
    let kind = 'mount', note = '';
    if (rs === 'hub' && rt === 'shaft') {   // piasta na wale
      if (!align(s, t)) return T('Najpierw ustaw części równolegle (obróć).', 'Make the parts parallel first (rotate).');
      const h = hubHalf(s), x = Math.min(t.b.len - h, Math.max(h, along(t, axisPt(s))));
      note = moveComp(s, onAxis(t, x).sub(axisPt(s)));
    } else if (rs === 'shaft' && rt === 'hub') {   // wał przez piastę albo w wolną piastę sprzęgła
      if (!align(s, t)) return T('Najpierw ustaw części równolegle (obróć).', 'Make the parts parallel first (rotate).');
      if (t.b.coupling) {
        const used = links.find((l) => l.kind === 'mount' && (l.a === t || l.b === t)), other = used && (used.a === t ? used.b : used.a);
        const refP = other ? (role(other) === 'motor' ? axisPt(other) : axisPt(other).addScaledVector(axisDir(other), (other.b.len || 0) / 2)) : null;   // strona zajęta: korpus silnika albo środek drugiego wału
        const sideSign = refP ? -Math.sign(along(t, refP)) || 1 : 1;
        if (Math.sign(axisDir(s).dot(axisDir(t))) !== sideSign) { if (component(s).length > 1) return T('Obróć wał przed połączeniem.', 'Rotate the shaft before connecting.'); setRot(s, s.rot + 2); }
        note = moveComp(s, onAxis(t, sideSign * 0.004).sub(axisPt(s)));
      } else {
        const x0 = along(t, axisPt(s)), sgn = Math.sign(axisDir(s).dot(axisDir(t))) || 1, h = hubHalf(t);
        let a = x0; if (sgn * (0 - a) < h || sgn * (0 - a) > s.b.len - h) a = -sgn * s.b.len / 2;   // piasta poza wałem — środek wału na piaście
        note = moveComp(s, onAxis(t, a).sub(axisPt(s)));
      }
    } else if (rs === 'hub' && rt === 'motor') {   // sprzęgło albo koło na czopie silnika
      if (!align(s, t)) return T('Najpierw ustaw części równolegle (obróć).', 'Make the parts parallel first (rotate).');
      const x = s.b.coupling ? t.b.shaftEnd : t.b.shaftEnd - hubHalf(s);
      note = moveComp(s, onAxis(t, x).sub(axisPt(s)));
    } else if (rs === 'motor' && rt === 'hub' && t.b.coupling) {   // silnik do sprzęgła: czop w wolnej piaście, wysokość osi z podkładki pod łapy
      if (component(s).length > 1) return T('Silnik jest już połączony.', 'The motor is already connected.');
      if (!parallel(s, t)) setRot(s, t.rot);
      const used = links.find((l) => l.kind === 'mount' && (l.a === t || l.b === t)), other = used && (used.a === t ? used.b : used.a);
      const refP = other ? axisPt(other).addScaledVector(axisDir(other), (other.b.len || 0) / 2) : axisPt(s), side = -Math.sign(along(t, refP)) || -1;   // korpus silnika po stronie wolnej
      if (Math.sign(axisDir(s).dot(axisDir(t))) !== -side) setRot(s, s.rot + 2);
      const H0 = s.b.axisY - (s.params.riser || 0), riser = axisPt(t).y - TOP - H0;
      if (riser < -1e-4) return T(`Oś sprzęgła za nisko dla tego silnika (wysokość osi ${Math.round(H0 * 1000)} mm) — podnieś wał albo wybierz mniejszy silnik.`, `The coupling axis is too low for this motor (axis height ${Math.round(H0 * 1000)} mm) — raise the shaft or choose a smaller motor.`);
      rebuild(s, 'riser', Math.max(0, riser)); setAxisPt(s, axisPt(t).addScaledVector(axisDir(s), -s.b.shaftEnd)); kind = 'mount';
    } else if (rs === 'shaft' && rt === 'motor') return T('Wał łączy się z silnikiem przez sprzęgło: połącz sprzęgło z silnikiem, potem wał ze sprzęgłem.', 'A shaft joins the motor through a coupling: connect the coupling to the motor, then the shaft to the coupling.');
    else if (rs === 'support' && rt === 'shaft') {   // łożysko pod wałem
      if (!parallel(s, t)) setRot(s, t.rot);
      const h = axisPt(t).y - TOP; if (h < 0.06) return T('Wał leży za nisko na oprawę UCP (oś poniżej 60 mm).', 'The shaft is too low for a UCP block (axis below 60 mm).');
      const x = Math.min(t.b.len - 0.03, Math.max(0.03, along(t, axisPt(s)))), P = onAxis(t, x);
      rebuildBearing(s, h); setAxisPt(s, P); kind = 'support';
    } else if (rs === 'shaft' && rt === 'support') {
      if (!align(s, t)) return T('Najpierw ustaw części równolegle (obróć).', 'Make the parts parallel first (rotate).');
      const sgn = Math.sign(axisDir(s).dot(axisDir(t))) || 1; let a = along(t, axisPt(s)); if (sgn * (0 - a) < 0.03 || sgn * (0 - a) > s.b.len - 0.03) a = -sgn * s.b.len / 2;
      note = moveComp(s, onAxis(t, a).sub(axisPt(s))); kind = 'support';
    } else if (ds === 'gear' && dt === 'gear') {   // zazębienie
      if (Math.abs(s.b.m - t.b.m) > 1e-9) return T(`Różne moduły (${s.b.m * 1000} i ${t.b.m * 1000} mm) — koła nie zazębią się.`, `Different modules (${s.b.m * 1000} and ${t.b.m * 1000} mm) — the gears will not mesh.`);
      if (!align(s, t)) return T('Najpierw ustaw koła równolegle (obróć).', 'Make the gears parallel first (rotate).');
      const a = s.b.m * (s.b.z + t.b.z) / 2, Pt = axisPt(t), d = axisPt(s).sub(Pt); d.addScaledVector(axisDir(t), -d.dot(axisDir(t))); if (d.lengthSq() < 1e-8) d.set(0, 1, 0).cross(axisDir(t)); d.normalize();
      note = moveComp(s, Pt.clone().addScaledVector(d, a).sub(axisPt(s))); kind = 'mesh';
    } else if ((ds === 'sprocket' && dt === 'sprocket') || (ds === 'pulley' && dt === 'pulley')) {   // łańcuch / pas
      if (!align(s, t)) return T('Najpierw ustaw koła równolegle (obróć).', 'Make the wheels parallel first (rotate).');
      const Pt = axisPt(t), d = axisPt(s).sub(Pt); d.addScaledVector(axisDir(t), -d.dot(axisDir(t))); let L = d.length(); if (L < 1e-6) { d.set(0, 1, 0).cross(axisDir(t)); L = 0.3; } d.normalize();
      if (ds === 'sprocket') { const ch = MK.chainDistance(t.b.z, s.b.z, 0.0127, Math.max(L, (t.b.R + s.b.R) * 1.4)); L = ch.D; kind = 'chain'; }
      else { L = Math.max(L, (t.b.d + s.b.d) / 2 + 0.06); kind = 'belt'; }
      note = moveComp(s, Pt.clone().addScaledVector(d, L).sub(axisPt(s)));
    } else if (ds === 'gear' && dt === 'rack') {   // zębnik nad listwą: oś koła poprzecznie do ruchu, na linii podziałowej + r_p
      if (Math.abs(s.b.m - t.b.m) > 1e-9) return T(`Różne moduły (${s.b.m * 1000} i ${t.b.m * 1000} mm) — koło nie zazębi się z listwą.`, `Different modules (${s.b.m * 1000} and ${t.b.m * 1000} mm) — the gear will not mesh with the rack.`);
      if (parallel(s, t)) { if (component(s).length > 1) return T('Obróć koło w poprzek listwy przed połączeniem.', 'Rotate the gear across the rack before connecting.'); setRot(s, t.rot + 1); }
      const R0 = axisPt(t), u = axisDir(t), a = Math.max(-t.b.len / 2 + s.b.rp, Math.min(t.b.len / 2 - s.b.rp, axisPt(s).sub(R0).dot(u)));
      note = moveComp(s, R0.clone().addScaledVector(u, a).add(new THREE.Vector3(0, s.b.rp, 0)).sub(axisPt(s))); kind = 'rack';
    } else if (ds === 'rack' && dt === 'gear') return link(t, s);   // listwa stoi na blacie — dopasowuje się koło
    else if (ds === 'nut' && dt === 'screw') {   // nakrętka na śrubie: wysokość wózka z osi, położenie w zasięgu gwintu
      if (Math.abs(s.b.lead - t.b.lead) > 1e-9) return T(`Różne skoki gwintu (${s.b.lead * 1000} i ${t.b.lead * 1000} mm).`, `Different thread leads (${s.b.lead * 1000} and ${t.b.lead * 1000} mm).`);
      if (!parallel(s, t)) setRot(s, t.rot);
      const hc = axisPt(t).y - TOP; if (hc < 0.04) return T('Śruba leży za nisko na wózek (oś poniżej 40 mm).', 'The screw is too low for the carriage (axis below 40 mm).');
      rebuild(s, 'hc', hc); const tr = s.b.travel / 2 + 0.03, x = Math.min(t.b.len - tr, Math.max(tr, axisPt(s).sub(axisPt(t)).dot(axisDir(t))));
      setAxisPt(s, axisPt(t).addScaledVector(axisDir(t), x)); kind = 'screw';
    } else if (ds === 'screw' && dt === 'nut') return link(t, s);
    else if (ds === 'slider' && dt === 'crank') {   // suwak w płaszczyźnie sworznia korby, oś na wysokości osi korby, odległość ≈ korbowód
      if (parallel(s, t)) setRot(s, t.rot + 1);
      rebuild(s, 'ped', axisPt(t).y - TOP);
      const C = axisPt(t), ax = axisDir(t), u = axisDir(s), side = Math.sign(axisPt(s).sub(C).dot(u)) || 1;
      if (side < 0) setRot(s, s.rot + 2);
      const lat = X.clone().applyAxisAngle(Y, (s.rot + 1) * Math.PI / 2).multiplyScalar(-1), pinPlane = C.clone().addScaledVector(ax, t.b.pinX);   // kierunek boczny suwaka (lokalne z modelu → świat)
      const d0 = Math.sqrt(t.b.l * t.b.l - t.b.r * t.b.r), Pin = pinPlane.clone().addScaledVector(axisDir(s), d0);
      const latV = new THREE.Vector3(0, 0, 1).applyAxisAngle(Y, s.rot * Math.PI / 2);   // lokalne z części (po obrocie) — tam siedzi sworzeń suwaka
      setAxisPt(s, Pin.clone().addScaledVector(latV, -s.b.pinLat)); void lat; kind = 'crank';
    } else if (ds === 'crank' && dt === 'slider') return link(t, s);
    else return T('Tych części nie da się tak połączyć.', 'These parts cannot be connected this way.');
    const l = { a: t, b: s, kind }; links.push(l); buildVisual(l); shop.dirty = true;
    return note || T('Połączono.', 'Connected.');
  }
  // obrys połączenia (łańcuch, pas, korbowód — parts.js); kable elektryczne układa electric.js przy przeliczeniu
  function buildVisual(l) {
    if (l.kind !== 'crank' && l.kind !== 'chain' && l.kind !== 'belt') return;
    dropVisual(l.visual);
    const v = linkVisual(l); l.visual = v.visual; l.rod = v.rod; l.phaseK = v.phaseK; if (v.visual) group.add(v.visual);
  }

  return { buildVisual, dropLink, forget, rebuild, link, remove };
}
