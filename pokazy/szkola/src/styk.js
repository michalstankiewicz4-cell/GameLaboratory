// Styk ciała z otoczeniem: ściany, szafy i skrzydła drzwi blisko osoby oraz klamki, których się chwyta. Zna świat w metrach; kości poprawia ludzie.js (dopasuj).
import { THREE, hyp } from './rdzen.js';
import { DOORS, WINDOWS, levelOf } from './plan.js';
import { solids, macierzOkna, klamkaOkna } from './budynek.js';
const V = new THREE.Vector3();
/* okno w murze: nad parapetem mur cofa się aż do szyby, więc dłoń sięga w głąb ościeża */
let wneki = null; const zrobWneki = () => { wneki = new Map(); for (const w of WINDOWS) { const X = w.side === 'S' || w.side === 'N', s = w.side === 'S' || w.side === 'E' ? 1 : -1, c = (X ? s > 0 ? w.r.z1 : w.r.z0 : s > 0 ? w.r.x1 : w.r.x0) + s * .03; for (const q of solids[w.r.lv]) if (q.mur && Math.abs((X ? q.x0 : q.z0) - w.a0) < .02 && Math.abs((X ? q.x1 : q.z1) - w.a1) < .02 && (X ? q.z0 - .1 < c && q.z1 + .1 > c : q.x0 - .1 < c && q.x1 + .1 > c)) wneki.set(q, { X, s, c, y0: w.r.y + w.b0, y1: w.r.y + w.b1 }); } };
/** skrzydło drzwi: zawias, kierunek od zawiasu (ux, uz) i szerokość */
const skrzydlo = (d, l) => ({ x: l.position.x, z: l.position.z, ux: Math.cos(l.rotation.y), uz: -Math.sin(l.rotation.y), w: d.w / d.leaves.length - .012, y0: d.y, y1: d.y + d.h });
/* mury i wysokie meble w kratkach 2 m, odświeżane co sekundę: mebel można przestawić, a mur przebić */
let krat = new Map(), krT = -1; const KR = 2, R0 = .85, kratka = (l, x, z) => { const t = performance.now(); if (t - krT > 1000) { krT = t; krat = new Map(); } const i = Math.floor(x / KR), j = Math.floor(z / KR), k = l * 1e6 + (i + 400) * 1000 + j + 400; let L = krat.get(k); if (!L) { L = solids[l].filter((s) => !s.door && !s.low && s.wz === undefined && !s.basen && s.x1 > i * KR - R0 && s.x0 < i * KR + KR + R0 && s.z1 > j * KR - R0 && s.z0 < j * KR + KR + R0); L.dz = DOORS.filter((d) => d.leaves && d.lv === l && Math.abs(d.x - (i + .5) * KR) < KR / 2 + d.w + R0 && Math.abs(d.z - (j + .5) * KR) < KR / 2 + d.w + R0); krat.set(k, L); } return L; };
/** co jest tak blisko osoby, że może w to wejść ręką albo barkiem */
export function przeszkody(p) {
  if (!wneki) zrobWneki(); const B = [], D = [], r = R0, L = kratka(levelOf(p.y + .1), p.x, p.z);
  for (const s of L) { if (p.x < s.x0 - r || p.x > s.x1 + r || p.z < s.z0 - r || p.z > s.z1 + r) continue; if (p.x > s.x0 && p.x < s.x1 && p.z > s.z0 && p.z < s.z1) continue; B.push(s); }
  for (const d of L.dz) { if (d.broken || Math.abs(d.y - p.y) > 1.2 || Math.abs(d.x - p.x) > d.w + r || Math.abs(d.z - p.z) > d.w + r) continue; for (const k of d.leaves) D.push(skrzydlo(d, k)); }
  return B.length || D.length ? { B, D } : null;
}
/** o ile metrów odsunąć punkt (promień r), żeby nie wchodził w przeszkodę: na tę stronę, po której stoi osoba */
export function wypchnij(K, p, x, y, z, r, o) {
  o.x = o.z = 0; if (!K) return o;
  for (let n = 0; n < 2; n++) {
    for (const s of K.B) { let { x0, x1, z0, z1 } = s; const w = wneki.get(s); if (w && y > w.y0 + .03 && y < w.y1) { if (w.X) w.s > 0 ? z0 = w.c : z1 = w.c; else w.s > 0 ? x0 = w.c : x1 = w.c; } const a = x + o.x, b = z + o.z; if (a <= x0 - r || a >= x1 + r || b <= z0 - r || b >= z1 + r) continue; let m = 9, dx = 0, dz = 0; const c = (d, u, v) => { if (Math.abs(d) < m) { m = Math.abs(d); dx = u; dz = v; } }; if (p.x < x0) c(x0 - r - a, x0 - r - a, 0); if (p.x > x1) c(x1 + r - a, x1 + r - a, 0); if (p.z < z0) c(z0 - r - b, 0, z0 - r - b); if (p.z > z1) c(z1 + r - b, 0, z1 + r - b); if (m < .6) { o.x += dx; o.z += dz; } }
    for (const d of K.D) { if (y > d.y1) continue; const a = x + o.x - d.x, b = z + o.z - d.z, u = a * d.ux + b * d.uz, v = -a * d.uz + b * d.ux, st = -(p.x - d.x) * d.uz + (p.z - d.z) * d.ux > 0 ? 1 : -1, g = .024 + r; if (u < -.02 || u > d.w + .02 || v * st > g || v * st < -.35) continue; const e = st * g - v; o.x += -d.uz * e; o.z += d.ux * e; }
  }
  return o;
}
/* ---------- klamki ---------- */
/** miejsce klamki w świecie, po stronie, z której stoi osoba */
export function klamka(c, p, o) {
  if (c.okno) { const q = c.okno, a = q.w / 2 + .01; return o.set(-q.zaw * (a - .07), klamkaOkna(q.h) - .01, q.wn * .06).applyMatrix4(macierzOkna(q)); }
  const s = skrzydlo(c.drzwi, c.skrz), st = -(p.x - s.x) * s.uz + (p.z - s.z) * s.ux > 0 ? 1 : -1, u = s.w - .13; return o.set(s.x + s.ux * u - s.uz * st * .07, c.drzwi.y + 1.05, s.z + s.uz * u + s.ux * st * .07);
}
/** osoba sięga do klamki; puszcza ją sama, gdy minie czas albo ręka już nie dostaje */
export const chwycDrzwi = (p, d) => { if (!d.leaves?.length) return; let l = d.leaves[0], m = 9; for (const k of d.leaves) { klamka({ drzwi: d, skrz: k }, p, V); const r = hyp(V.x - p.x, V.z - p.z); if (r < m) { m = r; l = k; } } p.chwyt = { drzwi: d, skrz: l, t: 2 }; };
export const chwycOkno = (p, q, t = 4) => { p.chwyt = { okno: q, t }; };
/* ---------- drzwi zatrzymują się na człowieku ---------- */
/** czy skrzydła drzwi d, obrócone tak, jak stoją, wchodzą w którąś z osób; zwraca ją */
export function ktoWDrzwiach(d, L, w) { const e = d.flip === undefined || !d.flip ? -1 : 1; for (const p of L) { if (Math.abs(p.y - d.y) > 1.2 || Math.abs(p.x - d.x) > d.w + .4 || Math.abs(p.z - d.z) > d.w + .4) continue; for (const k of d.leaves) { const s = skrzydlo(d, k), a = p.x - s.x, b = p.z - s.z, u = Math.max(0, Math.min(s.w, a * s.ux + b * s.uz)), nx = a - s.ux * u, nz = b - s.uz * u, kier = k.userData.dir * e * (w ? 1 : -1); if (hyp(nx, nz) < .19 && (nx * s.uz - nz * s.ux) * kier > 0) return p; } } return null; }
/** skrzydło ruszające na kogoś: czeka, a stojącego delikatnie odsuwa, jeśli ma dokąd */
export function pilnujDrzwi(d, w, A, J, wolno) { const p = ktoWDrzwiach(d, [...A.filter((a) => !a.away && !a.p.rag && hyp(a.p.x - d.x, a.p.z - d.z) < d.w + .6).map((a) => a.p), J], w); if (!p) return false; if (p !== J && w) { const ax = d.ax === 'x', s = ax ? Math.sign(p.z - d.z) || 1 : Math.sign(p.x - d.x) || 1, x = p.x + (ax ? 0 : s * .04), z = p.z + (ax ? s * .04 : 0); if (wolno(x, z, levelOf(p.y + .1))) { p.x = x; p.z = z; } } return true; }
/** miejsce, z którego wygodnie otworzyć okno: przy klamce, poza łukiem skrzydła */
export const przyOknie = (q, r) => { const e = -q.zaw * (q.w / 2 + .2), k = q.wn * .64; return q.ax === 'x' ? { x: q.x + e, z: q.z + k, yaw: q.wn > 0 ? Math.PI : 0 } : { x: q.x + k, z: q.z - e, yaw: q.wn > 0 ? -Math.PI / 2 : Math.PI / 2 }; };
