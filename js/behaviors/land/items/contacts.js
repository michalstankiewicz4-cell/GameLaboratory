// Przedmioty na lądzie — punkty styku dwóch brył i z gruntem

import * as THREE from '../../../../vendor/three/three.module.js';
import { REST, V, insideHull, projMax, satHull } from './hulls.js';

export function itemContacts({ contacts, pool, muOf, hullNow, hullOf }) {
  const dyn = (it) => it && !it.held && !it.fixed && !it.sleep2;   // śpiący: nieruchomy w kontakcie (stos stoi)

  // key: z czym styka się bryła b (przedmiot a, prostopadłościan, GROUND), f: cecha punktu (który wierzchołek której bryły) —
  // ten sam styk w kolejnym kroku ma te same key i f (pamięć impulsów między krokami)
  function addContact(a, b, p, n, depth, vA, obb, key, f) {   // a: przedmiot albo null (nieruchome / ruchome obb), b: przedmiot; n od a do b
    const mu = Math.sqrt(muOf(a) * muOf(b));
    let c = pool[contacts.length];
    if (!c) { c = { p: V(), n: V(), vAv: V(), t1: V(), t2: V(), jt: [0, 0], rbv: V(), rav: V(), db: false, da: false, key: null, f: 0 }; pool.push(c); }
    c.a = a; c.b = b; c.p.copy(p); c.n.copy(n); c.depth = depth; c.vA = vA ? c.vAv.copy(vA) : null; c.obb = obb; c.mu = mu;
    c.rest = Math.max(a ? a.rest ?? REST : REST, b.rest ?? REST); c.jn = 0; c.jt[0] = 0; c.jt[1] = 0; c.key = key; c.f = f;
    contacts.push(c);
  }
  // punkty styku jednej pary: kandydaci (wierzchołek z cechą), potem najwyżej 4 — najgłębszy, najdalszy od niego, największy
  // trójkąt, punkt najdalej poza trójkątem (największa powierzchnia podparcia); przy remisie (do 0,5 mm i 2 %) wygrywa punkt
  // wybrany w poprzednim kroku, żeby wybór nie skakał między równymi wierzchołkami (stojący walec: 16 jednakowo głębokich)
  const cand = []; let candN = 0;
  function candAdd(p, d, f) { let k = cand[candN]; if (!k) cand[candN] = k = { p: V(), d: 0, f: 0 }; k.p.copy(p); k.d = d; k.f = f; candN++; }
  function prevOf(b, key) { const m = b._mf; if (!m) return null; const e = m.get(key); return e && e.tick === b._last ? e : null; }
  function recOf(e, f) { if (e) for (let i = 0; i < e.n; i++) if (e.recs[i].f === f) return e.recs[i]; return null; }
  const sel = [0, 0, 0, 0], eA = V(), eB = V();
  function areaN(p, q, r, n) { return eA.subVectors(q, p).cross(eB.subVectors(r, p)).dot(n); }
  function flush(a, b, n, vA, obb, key) {
    let m = 0;
    if (candN <= 4) { for (let i = 0; i < candN; i++) sel[m++] = i; }
    else {
      const e = prevOf(b, key), was = (i) => (recOf(e, cand[i].f) ? 1 : 0);
      let i0 = 0, best = -Infinity;
      for (let i = 0; i < candN; i++) { const s = cand[i].d + was(i) * 5e-4; if (s > best) { best = s; i0 = i; } }
      const p0 = cand[i0].p; let i1 = -1; best = 1e-10;
      for (let i = 0; i < candN; i++) { const s = cand[i].p.distanceToSquared(p0) * (1 + 0.02 * was(i)); if (s > best) { best = s; i1 = i; } }
      sel[m++] = i0;
      if (i1 >= 0) {
        sel[m++] = i1; const p1 = cand[i1].p; let i2 = -1, a2 = 0; best = 1e-10;
        for (let i = 0; i < candN; i++) { const ar = areaN(p0, p1, cand[i].p, n), s = Math.abs(ar) * (1 + 0.02 * was(i)); if (s > best) { best = s; i2 = i; a2 = ar; } }
        if (i2 >= 0) {
          sel[m++] = i2; const p2 = cand[i2].p, sg = a2 > 0 ? 1 : -1; let i3 = -1; best = 1e-10;
          // poza trójkątem: ujemne pole z którąkolwiek krawędzią (trójkąt zorientowany dodatnio)
          for (let i = 0; i < candN; i++) {
            if (i === i0 || i === i1 || i === i2) continue;
            const q = cand[i].p, o = -Math.min(sg * areaN(p0, p1, q, n), sg * areaN(p1, p2, q, n), sg * areaN(p2, p0, q, n)), s = o * (1 + 0.02 * was(i));
            if (s > best) { best = s; i3 = i; }
          }
          if (i3 >= 0) sel[m++] = i3;
        }
      }
    }
    for (let k = 0; k < m; k++) { const q = cand[sel[k]]; addContact(a, b, q.p, n, q.d, vA, obb, key, q.f); }
    candN = 0;
  }
  const nT = V(), nnT = V(), tmpE = V(), GROUND = {};   // GROUND — klucz styków z gruntem
  // HA: bryła A (przedmiotu albo prostopadłościanu), Bit: przedmiot (jego it.hull już policzone)
  function collideHulls(HA, Bit, aIt, vA, obb) {
    const HB = Bit.hull, r = HA.r + HB.r;
    if (HA.c.distanceToSquared(HB.c) > r * r) return;   // szybki test kul
    hullNow(Bit); if (aIt) hullNow(aIt);
    let m = HB.sepMap; if (!m) m = HB.sepMap = new Map(); else if (m.size > 48) m.clear();   // osie rozdzielające par tej bryły
    let sep = m.get(HA); if (!sep) m.set(HA, sep = new THREE.Vector3());
    const d = satHull(HA, HB, nT, sep); if (d === null) return;
    // punkty kontaktu: wierzchołki B w A i wierzchołki A w B (głębokość wzdłuż n)
    // cechy: wierzchołek i bryły B — i, bryły A — 1000 + i, krawędź o krawędź — 2000
    const key = aIt || obb;
    const sA = projMax(HA, nT);
    for (let i = 0; i < HB.n; i++) { const p = HB.verts[i]; if (insideHull(HA, p, 0.004)) candAdd(p, Math.max(0, Math.min(d, sA - p.dot(nT))), i); }
    nnT.copy(nT).negate(); const sB = projMax(HB, nnT);
    for (let i = 0; i < HA.n; i++) { const p = HA.verts[i]; if (insideHull(HB, p, 0.004)) candAdd(p, Math.max(0, Math.min(d, sB - p.dot(nnT))), 1000 + i); }
    if (!candN) candAdd(tmpE.copy(HB.c).addScaledVector(nT, -(sB - nnT.dot(HB.c)) + d / 2), d, 2000);   // krawędź o krawędź
    flush(aIt, Bit, nT, vA, obb, key);
  }
  function collideObb(o, Bit, vA) {
    if (o.skip === Bit) return;
    // daleko: kula przedmiotu i kula opisana na prostopadłościanie (e0 + e1 + e2 ≥ pół przekątnej) rozłączne — bez SAT
    const r = Bit.hull.r + o.e[0] + o.e[1] + o.e[2]; if (Bit.p.distanceToSquared(o.c) > r * r) return;
    collideHulls(hullOf(o), Bit, null, vA, o);
  }

  return { dyn, candAdd, prevOf, recOf, flush, GROUND, collideHulls, collideObb };
}
