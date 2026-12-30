// Wspólny ruch postaci prowadzących: ręka z dwóch członów do nadgarstka, chód z przebytej drogi, średnia dwóch ustawień,
// głośność i akcenty z planu wypowiedzi. Same obliczenia na stawach, bez modeli. Opis: docs/models/characters.md.
import * as THREE from '../../../vendor/three/three.module.js';
import { mouthAt } from '../../scripts/lipsync.js';

const PI = Math.PI, TAU = PI * 2;
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), fin = (v, d) => (Number.isFinite(v) ? v : d), mix = (a, b, k) => a + (b - a) * k, sm = (x) => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };

// średnia dwóch ustawień (liczby i listy liczb; pola tylko w jednym — z drugiej strony spoczynek 0)
export const between = (a, b, k) => { const r = {}; for (const f of new Set([...Object.keys(a), ...Object.keys(b)])) { const x = a[f], y = b[f]; r[f] = Array.isArray(x) || Array.isArray(y) ? (x || y).map((_, i) => mix(x ? x[i] : 0, y ? y[i] : 0, k)) : typeof (x ?? y) === 'number' ? mix(x ?? 0, y ?? 0, k) : x && y && x.p && y.p ? between(x, y, k) : y ?? x; } return r; };

// dłoń z zewnątrz: brakujące albo złe pola z ustawienia domyślnego d
export const handOf = (h, d) => { const o = h && typeof h === 'object' ? h : {}, vec = (a, b) => (Array.isArray(a) && a.length === 3 && a.every(Number.isFinite) ? a : b); return { p: vec(o.p, d.p), r: vec(o.r, d.r), curl: fin(o.curl, d.curl) }; };

const S = new THREE.Vector3(), W = new THREE.Vector3(), E = new THREE.Vector3(), u = new THREE.Vector3(), v = new THREE.Vector3(), n = new THREE.Vector3(), X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), qh = new THREE.Quaternion(), inv = new THREE.Quaternion(), eu = new THREE.Euler();
// ręka: dwa człony do nadgarstka (układ bioder), łokieć w dół, na zewnątrz i do tyłu; poza zasięgiem — ręka wyprostowana.
// H: { s: ±1, sh, el, wr — stawy, F: [[palec, człon, siła zgięcia], …] }, D: { arm, fore }, h: { p, r, curl } z handOf
export function solveArm(H, D, spine, h) {
  const s = H.s; spine.updateMatrix(); m4.copy(spine.matrix).invert(); inv.copy(spine.quaternion).invert();
  W.fromArray(h.p).applyMatrix4(m4); S.copy(H.sh.userData.base); u.subVectors(W, S); const L = clamp(u.length(), 0.06, D.arm + D.fore - 0.002); u.normalize(); W.copy(S).addScaledVector(u, L);
  const c = (L * L + D.arm ** 2 - D.fore ** 2) / (2 * L), e = Math.sqrt(Math.max(0, D.arm ** 2 - c * c));
  v.set(s * 0.55, -0.8, -0.45); v.addScaledVector(u, -v.dot(u)); if (v.lengthSq() < 1e-6) v.set(0, 0, -1).addScaledVector(u, u.z); v.normalize(); E.copy(S).addScaledVector(u, c).addScaledVector(v, e);
  Y.subVectors(S, E).normalize(); n.subVectors(W, E); X.crossVectors(n, Y).negate(); if (X.lengthSq() < 1e-9) X.set(1, 0, 0); X.normalize(); Z.crossVectors(X, Y); H.sh.quaternion.setFromRotationMatrix(m4.makeBasis(X, Y, Z));
  n.normalize().applyQuaternion(q.copy(H.sh.quaternion).invert()); H.el.rotation.set(Math.atan2(-n.z, -n.y), 0, 0);
  // dłoń ustawiana w układzie bioder, nie przedramienia (leży płasko na stole przy każdym ugięciu)
  qh.setFromEuler(eu.set(h.r[0], h.r[1], h.r[2], 'YXZ')); H.wr.quaternion.copy(H.el.quaternion).invert().multiply(q).multiply(inv).multiply(qh);
  const cu = clamp(h.curl, 0, 1); for (const [f1, f2, w] of H.F) { f1.rotation.x = cu * 1.15 * w; f2.rotation.x = cu * 1.35 * w + 0.12; }
}

// chód: podparcie DUTY cyklu; kąty z położenia stopy (dwie kości), biodra niżej i kołyszą się dwa razy na cykl.
// D: { thigh, shin, ankle }, stand — wysokość bioder na stojąco, s — droga (m), k — siła chodu 0…1, step — krok (m), lift — podniesienie
// stopy, sink i sway — obniżenie i kołysanie bioder. → { hips — wysokość bioder, apron — największe wychylenie uda }
export function stepLegs(legs, D, { stand, s, k, step, lift, sink, sway }) {
  const DUTY = 0.62, ph = s / (2 * step), a = DUTY * step, hips = stand - k * (sink + sway * Math.cos(ph * TAU * 2)); let apron = 0;
  legs.forEach((L, i) => {
    const c = (((ph + i * 0.5) % 1) + 1) % 1, st = c < DUTY, w = st ? c / DUTY : sm((c - DUTY) / (1 - DUTY)), z = k * a * (st ? 1 - 2 * w : 2 * w - 1), y = st ? 0 : k * lift * Math.sin(PI * (c - DUTY) / (1 - DUTY)), dy = hips - D.ankle - y;
    const d = clamp(Math.hypot(z, dy), 0.2 * (D.thigh + D.shin) / 0.78, D.thigh + D.shin - 0.001), al = Math.acos(clamp((D.thigh ** 2 + d * d - D.shin ** 2) / (2 * D.thigh * d), -1, 1)), kn = PI - Math.acos(clamp((D.thigh ** 2 + D.shin ** 2 - d * d) / (2 * D.thigh * D.shin), -1, 1)), th = Math.atan2(z, dy) + al;
    L.th.rotation.x = -th; L.kn.rotation.x = kn; L.an.rotation.x = th - kn; apron = Math.max(apron, th);
  });
  return { hips, apron };
}

export const okPlan = (pl) => !!pl && Array.isArray(pl.ev) && Number.isFinite(pl.end);
// wygładzona głośność z planu ust: średnia otwarcia szczęki w oknie ±w (film pyta o dowolną chwilę — bez pamięci)
export const loudAt = (plan, at, w) => { let s = 0; for (let i = -3; i <= 3; i++) s += mouthAt(plan, at + i / 3 * w).jawOpen; return s / 7 / 0.4; };
// chwile sylab akcentowanych w wypowiedzi (samogłoski z polem a — SpeechKit i nagrania od 0.222.0); w starszych planach — samogłoski
// dłuższe od sąsiednich, bo sylaba akcentowana jest dłuższa
const ACCENTS = new WeakMap();
export function accentsOf(plan) {
  if (ACCENTS.has(plan)) return ACCENTS.get(plan);
  const V = plan.ev.filter((e) => e.k === 'v'), marked = V.filter((e) => e.a), r = (marked.length ? marked : V.filter((e, i) => (!V[i - 1] || e.len >= V[i - 1].len) && (!V[i + 1] || e.len > V[i + 1].len))).map((e) => e.t);
  ACCENTS.set(plan, r); return r;
}
