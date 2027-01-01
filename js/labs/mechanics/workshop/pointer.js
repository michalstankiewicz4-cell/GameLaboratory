// Warsztat — mysz i klawisze

import * as THREE from '../../../../vendor/three/three.module.js';
import { axisPt, setAxisPt } from '../../../models/mech/workshop/parts.js';
import { T } from '../lang.js';
import { snap } from './grid.js';

export function workshopPointer({
  camera, dom, ray, ndc, parts, shop, TOP, links, plane, hit, dist, isSoft, mechLinked, link, save, buildUI, remove, dropPlace, SIM, setRot, name,
}) {
  /* ---------------- wskazywanie i klawisze ---------------- */
  function pointerRay(e) { const r = dom.getBoundingClientRect(); ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); ray.setFromCamera(ndc, camera); }
  const pickPart = () => { const h = ray.intersectObjects(parts.map((p) => p.pivot), true)[0]; return h ? h.object.userData.wsPart : null; };
  function onPointer(kind, e) {
    pointerRay(e);
    if (shop.place) {
      if (ray.ray.intersectPlane(plane, hit)) {
        const x = snap(hit.x), z = snap(hit.z), rad = shop.place.b.rp || shop.place.b.R || (shop.place.b.d || 0) / 2 || 0.03;
        if (dist(shop.place)) shop.place.pivot.position.set(x, TOP, z); else setAxisPt(shop.place, new THREE.Vector3(x, TOP + Math.max(0.09, rad + 0.02), z));   // silnik i łożysko na blacie, reszta na wysokości osi
      }
      if (kind === 'down' && e.button === 0) { parts.push(shop.place); shop.sel = shop.place; shop.place = null; shop.msg = T('Wstawiono. Kliknij „Połącz z…”, potem drugą część.', 'Inserted. Click “Connect to…”, then another part.'); shop.dirty = true; save(); buildUI(); }
      return true;
    }
    if (kind === 'down' && e.button === 0) {
      const pt = pickPart();
      if (shop.linkFrom && pt) { shop.msg = link(shop.linkFrom, pt); shop.sel = shop.linkFrom; shop.linkFrom = null; save(); buildUI(); return true; }
      if (pt) {
        shop.sel = pt;
        if (links.some((l) => (l.a === pt || l.b === pt) && isSoft(l)) && pressDev(pt, true)) { buildUI(); return true; }   // podłączone urządzenie: klik obsługuje (przycisk, wyłącznik)
        buildUI(); if (!mechLinked(pt)) shop.dragging = { pt, y: axisPt(pt).y }; return true;   // część bez połączeń mechanicznych można przeciągać (kable idą za nią)
      }
      return false;
    }
    if (kind === 'move' && shop.dragging) { if (ray.ray.intersectPlane(plane, hit)) { const P = axisPt(shop.dragging.pt); setAxisPt(shop.dragging.pt, new THREE.Vector3(snap(hit.x), shop.dragging.y, snap(hit.z))); if (P.distanceTo(axisPt(shop.dragging.pt)) > 0) shop.dirty = true; } return true; }
    if (kind === 'up' && shop.pressing) { pressDev(shop.pressing, false); return true; }
    if (kind === 'up' && shop.dragging) { shop.dragging = null; save(); return true; }
    return false;
  }
  // przerwany gest (anulowanie, utrata przechwycenia, okno w tle): przycisk puszczony, przeciąganie zakończone
  function cancelPointer() { if (shop.pressing) pressDev(shop.pressing, false); shop.pressing = null; if (shop.dragging) { shop.dragging = null; save(); } }
  function onKey(e) {
    if (e.code === 'Escape') { dropPlace(); shop.linkFrom = null; shop.msg = ''; buildUI(); return true; }
    if (!shop.sel) return false;
    if (e.code === 'KeyR') { rotateSel(); return true; }
    if (e.code === 'KeyL') { startLink(); return true; }
    if (e.code === 'Delete' || e.code === 'Backspace') { remove(shop.sel); save(); buildUI(); return true; }
    return false;
  }
  // obsługa urządzenia: przycisk — wciśnięty, dopóki trzymany; grzybek — zatrzask / odblokowanie; zasilanie — wyłącznik WŁ / WYŁ
  shop.pressing = null;
  function pressDev(pt, down) {   // machine.js; tu — zapis zaworu i trzymany przycisk
    if (!SIM.press(pt, down)) return false;
    if (pt.b.fl === 'valve' && down) save();
    if (pt.b.el === 'btn') shop.pressing = down ? pt : null;
    return true;
  }
  function rotateSel() { if (!shop.sel) return; if (mechLinked(shop.sel)) { shop.msg = T('Połączonej części nie da się obrócić — najpierw ją rozłącz.', 'A connected part cannot be rotated — disconnect it first.'); } else { setRot(shop.sel, shop.sel.rot + 1); shop.dirty = true; save(); } buildUI(); }
  function startLink() { if (!shop.sel) return; shop.linkFrom = shop.sel; shop.msg = T(`Kliknij część, do której dopasować ${name(shop.sel)}.`, `Click the part to fit ${name(shop.sel)} to.`); buildUI(); }

  return { pressDev, rotateSel, startLink, onPointer, cancelPointer, onKey };
}
