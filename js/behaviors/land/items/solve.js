// Przedmioty na lądzie — prędkości w styku, impulsy i tarcie

import * as THREE from '../../../../vendor/three/three.module.js';
import { V } from './hulls.js';

export function itemSolve({ dyn, invIw }) {
  const up = new THREE.Vector3(0, 1, 0), va = V(), vb = V(), t1 = V(), t2 = V(), tmp = V(), tmp2 = V();
  // kontakt w kroku: ramiona (punkt minus środek bryły) i to, czy bryły są ruchome, liczone raz przed impulsami (w trakcie
  // impulsów się nie zmieniają — położenia ruszają się dopiero po nich)
  function prepare(c) { c.rbv.subVectors(c.p, c.b.p); if (c.a) c.rav.subVectors(c.p, c.a.p); c.db = dyn(c.b); c.da = dyn(c.a); }
  function relVel(c) {
    vb.copy(c.b.v).add(tmp.crossVectors(c.b.w, c.rbv));
    if (c.a) va.copy(c.a.v).add(tmp.crossVectors(c.a.w, c.rav)); else va.copy(c.vA || tmp.set(0, 0, 0));
    return vb.sub(va);
  }
  const Jc = V(), kT = V(), fV = V(), qT = new THREE.Quaternion();
  function applyImpulse(c, J0) {
    const J = Jc.copy(J0);
    if (c.obb && c.obb.J) { c.obb.J.sub(J); c.obb.T.sub(tmp.copy(c.p).sub(c.obb.c).cross(J)); }   // odrzut bryły ruchomej
    if (c.db) { c.b.v.addScaledVector(J, 1 / c.b.mass); c.b.w.add(invIw(c.b, tmp.crossVectors(c.rbv, J), tmp2)); }
    if (c.da) { c.a.v.addScaledVector(J, -1 / c.a.mass); c.a.w.sub(invIw(c.a, tmp.crossVectors(c.rav, J), tmp2)); }
  }
  function kEff(c, d) {   // masa efektywna w kierunku d
    let k = 0;
    if (c.db) k += 1 / c.b.mass + d.dot(tmp.crossVectors(invIw(c.b, tmp2.crossVectors(c.rbv, d), kT), c.rbv));
    if (c.da) k += 1 / c.a.mass + d.dot(tmp.crossVectors(invIw(c.a, tmp2.crossVectors(c.rav, d), kT), c.rav));
    return k;
  }

  // tarcie w płaszczyźnie styku (obie styczne razem): długość impulsu najwyżej μ·jn — tak samo w każdym kierunku
  function friction(c) {
    if (!(c.k1 > 0 && c.k2 > 0) || (c.jn === 0 && c.jt[0] === 0 && c.jt[1] === 0)) return;   // bez nacisku i bez dotychczasowego tarcia: impuls byłby zerem
    const vr = relVel(c), max = c.mu * c.jn, a0 = c.jt[0], b0 = c.jt[1];
    let a = a0 - vr.dot(c.t1) / c.k1, b = b0 - vr.dot(c.t2) / c.k2; const l = Math.hypot(a, b); if (l > max) { a *= max / l; b *= max / l; }
    c.jt[0] = a; c.jt[1] = b;
    applyImpulse(c, fV.copy(c.t1).multiplyScalar(a - a0).addScaledVector(c.t2, b - b0));
  }

  return { up, va, vb, t1, t2, tmp, tmp2, prepare, relVel, Jc, qT, applyImpulse, kEff, friction };
}
