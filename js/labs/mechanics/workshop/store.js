// Warsztat — zapis i wczytanie maszyny

import { cleanMachine } from '../../../models/mech/workshop/parts.js';
import { T } from '../lang.js';
import { getAsset, saveAsset } from '../../../scene/assets.js';
import { disposeObject } from '../../../render/dispose.js';
import { KEY } from './grid.js';

export function workshopStore({ shop, parts, links, make, buildVisual, buildUI, group, ELC, FLU, OPT, dropLink, forget }) {
  /* ---------------- zapis ---------------- */
  // maszyna jako dane (zapis w przeglądarce i zasób „machine” — parts.js buildMachine buduje z nich model w scenie)
  const dataOf = () => ({ parts: parts.map((p) => ({ n: p.n, type: p.type, params: p.params, pos: p.pivot.position.toArray(), rot: p.rot })), links: links.map((l) => ({ a: l.a.n, b: l.b.n, kind: l.kind, ...(l.up ? { up: [l.up[0].n, l.up[1]], dn: [l.dn[0].n, l.dn[1]] } : {}) })), rpm: shop.rpm, brake: shop.brake });
  function save() { try { localStorage.setItem(KEY, JSON.stringify(dataOf())); } catch (e) { /* bez zapisu */ } }
  // pod nazwą: zasób „machine” (prefabrykat mech/workshop w edytorze sceny)
  function saveAs(n) {
    if (n != null && typeof n !== 'string') throw new Error(T('nazwa maszyny — tekst', 'the machine name is a text'));
    n = String(n || '').trim(); if (!n) throw new Error(T('podaj nazwę maszyny', 'give the machine a name'));
    if (!parts.length) throw new Error(T('na stole nic nie ma', 'there is nothing on the table'));
    if (!saveAsset('machine', n, dataOf())) throw new Error(T('przeglądarka nie pozwoliła zapisać', 'the browser did not let me save'));
    shop.savedName = n; return n;
  }
  function loadAs(n) {
    if (typeof n !== 'string') throw new Error(T('nazwa maszyny — tekst', 'the machine name is a text'));
    const a = getAsset('machine', n); if (!a) throw new Error(T(`nie ma zapisanej maszyny „${n}”`, `no saved machine "${n}"`));
    load(a); save(); shop.savedName = n; return parts.length;
  }
  shop.savedName = '';
  function load(data0) {
    const data = cleanMachine(data0);   // zły zapis — błąd przed wyczyszczeniem stołu (maszyna zostaje)
    clear(false);
    for (const q of data.parts) { const p = make(q.type, q.params, q.n); p.rot = q.rot || 0; p.pivot.rotation.y = p.rot * Math.PI / 2; p.pivot.position.fromArray(q.pos); parts.push(p); }
    for (const q of data.links) { const a = parts.find((p) => p.n === q.a), b = parts.find((p) => p.n === q.b); if (a && b) { const l = { a, b, kind: q.kind }; if (q.up) { const P = (r) => [parts.find((p) => p.n === r[0]), r[1]], has = ([pt, k]) => pt && pt.b.ports && Object.hasOwn(pt.b.ports, k); l.up = P(q.up); l.dn = P(q.dn); if (!has(l.up) || !has(l.dn)) { console.warn(`Workshop: hose ${q.a}–${q.b} names a port the part does not have — skipped`); continue; } } links.push(l); buildVisual(l); } }
    shop.rpm = data.rpm ?? shop.rpm; shop.brake = data.brake ?? shop.brake; shop.dirty = true; buildUI();
  }
  // część wstawiana, jeszcze nie na stole: zdjęta i zwolniona (Esc, nowe wstawianie, wyczyszczenie stołu, przykład)
  function dropPlace() { if (!shop.place) return; group.remove(shop.place.pivot); disposeObject(shop.place.pivot, { materials: false }); shop.place = null; }
  function clear(doSave = true) { dropPlace(); for (const l of [...links]) dropLink(l); ELC.clear(); FLU.clear(); OPT.clear(); for (const p of [...parts]) { group.remove(p.pivot); disposeObject(p.pivot, { materials: false }); } parts.length = 0; shop.sel = null; forget(); shop.nextId = 1; shop.running = false; shop.dirty = true; if (doSave) { save(); buildUI(); } }

  return { save, clear, dropPlace, saveAs, loadAs, load, dataOf };
}
