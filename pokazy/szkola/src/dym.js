// Dym z pożaru: każda strefa ma swoją ilość dymu, która zbiera się pod sufitem i schodzi coraz niżej. Przez zamknięte drzwi sączy się tylko szparami,
// a całkiem znika dopiero po wywietrzeniu (otwarte okno, wybita szyba, dziura w murze albo otwarte drzwi na dwór). Obraz: przebieg „dym” w obraz.js.
import { clamp } from './rdzen.js';
import { ROOMS, DOORS, BY, roomAt } from './plan.js';
import { PANES, WALLS } from './budynek.js';
import { zadym, dymi } from './swiatlo.js';
import { fires, DIM, puff } from './zniszczenia.js';
/* s — grubość warstwy gęstego dymu (m, licząc po podłodze), szczyt — najwięcej od ostatniego wietrzenia */
const ST = new Map(ROOMS.filter((r) => !r.out).map((r) => [r, { s: 0, szczyt: 0, pole: (r.x1 - r.x0) * (r.z1 - r.z0) }]));
const NAJW = 6, ZRODLO = .3, SZPARA = .03, DRZWI = .8, OKNO = .3, RESZTA = .22, KOMIN = 5;
export const ile = (r) => ST.get(r)?.s || 0, gesty = (r) => ile(r) > .5;
/** ile metrów kwadratowych strefy jest otwarte na dwór */
const naDwor = (r) => PANES.reduce((k, p) => k + (p.r === r ? p.hp <= 0 ? p.w * p.h : p.w * p.h * (p.o || 0) : 0), 0);
export const wietrzy = (r) => naDwor(r) > .1;
function przeplyw(a, b, g, prog, dt, szpara) {
  const A = ST.get(a), B = b && ST.get(b); if (!A && !B) return; const pcha = (x, r) => !x ? 0 : szpara ? Math.max(0, x.s - RESZTA * x.szczyt) : Math.max(.12 * x.s, x.s - Math.max(0, r.h - prog));
  const q = g * (pcha(A, a) - pcha(B, b)), [z, c] = q > 0 ? [A, B] : [B, A]; if (!z || !q) return; const m = Math.min(Math.abs(q) * dt, z.s * z.pole * .4); if (szpara && c && c.s >= z.s) return; z.s -= m / z.pole; if (c) c.s += m / c.pole; if (!szpara) z.wiew = true;
}
const otwarcie = (d) => d.free || d.broken ? 1 : d.open;
function tik(dt) {
  for (const f of fires) { const r = roomAt(f.x, f.z, f.y + .5), x = ST.get(r); if (!x) continue; const [w, , d] = DIM[f.kind]; x.s = Math.min(NAJW, x.s + ZRODLO * f.fire * clamp(w * d * 1.4, .25, 1.2) * (f.kind === 'dywan' ? .5 : 1) * dt / x.pole); }
  for (const x of ST.values()) x.wiew = false; if (![...ST.values()].some((x) => x.s > 0)) return false;
  for (const d of DOORS) { const o = otwarcie(d); if (o > .03) przeplyw(d.a, d.b, DRZWI * d.w * d.h * o, d.h, dt, false); else przeplyw(d.a, d.b, SZPARA * (d.w + d.h), 0, dt, true); }
  for (const k of [['stA', 'stA1', 'stA2'], ['stB', 'stB1', 'stB2', 'stB3']]) for (let i = 0; i + 1 < k.length; i++) { const A = ST.get(BY[k[i]]), B = ST.get(BY[k[i + 1]]); if (!A || !B) continue; const m = Math.min(KOMIN * Math.max(0, A.s - .15 * B.s) * dt, A.s * A.pole * .4); A.s -= m / A.pole; B.s += m / B.pole; } /* klatka schodowa ciągnie jak komin */
  for (const [r, x] of ST) if (x.s > 0) { const o = naDwor(r); if (o > .1) { x.s -= Math.min(x.s * .5, OKNO * o * x.s * dt / x.pole); x.wiew = true; } }
  for (const w of WALLS) if (w.dziura > .04) { const a = w.ra, b = w.rb; przeplyw(a && !a.out ? a : null, b && !b.out ? b : null, DRZWI * w.dziura, 1, dt, false); }
  for (const x of ST.values()) { if (x.wiew) { x.szczyt = Math.min(x.szczyt, x.s / RESZTA); x.s = Math.max(0, x.s - 4e-4 * dt); } x.szczyt = Math.max(x.szczyt, x.s); } return true;
}
/** na kartę: gęstość warstwy i wysokość, na której się kończy */
function obraz() { for (const [r, x] of ST) { const d = Math.min(r.h + .5, x.s * 1.1 + .25 * clamp(x.s * 20)); zadym(r.q, x.s > .003 ? 1.15 * x.s / Math.max(d, .3) : 0, r.y + r.h - d); } }
let t = 0, byl = false;
export function krok(dt, oko) {
  if (!(dt > 0)) return; t += dt; if (t < .2) return; let d = Math.min(t, 6); t = 0; let jest = false; while (d > 0) { jest = tik(Math.min(d, .5)) || jest; d -= .5; } if (jest || byl) obraz(); byl = jest; dymi.jest = jest; { const r = roomAt(oko.x, oko.z, oko.y - 1), x = ST.get(r), g = x ? clamp(x.s * .45) * clamp((oko.y - (r.y + r.h - x.s * 1.1) + .5) * 2) : 0; dymi.tu += (g - dymi.tu) * .3; }
  /* smużki ze szpar: u góry zamkniętych drzwi, po stronie, gdzie dymu jest mniej */
  if (jest) for (const e of DOORS) { if (otwarcie(e) > .03 || Math.hypot(e.x - oko.x, e.z - oko.z) > 14 || Math.abs(e.y - oko.y) > 4) continue; const a = ile(e.a), b = ile(e.b), r = Math.abs(a - b); if (r < .25 || Math.random() > .5 + r * .3) continue; const s = a > b ? 1 : -1, n = (Math.random() - .5) * e.w * .92, dol = Math.random() < .2 && Math.max(a, b) > 2.5, [A, B] = e.ax === 'x' ? [0, 1] : [1, 0], zn = (e.ax === 'x' ? (e.b.z0 + e.b.z1) / 2 - e.z : (e.b.x0 + e.b.x1) / 2 - e.x) > 0 ? s : -s; puff('szpara', e.x + B * n + A * zn * .14, e.y + (dol ? .03 : e.h - .02), e.z + A * n + B * zn * .14, 2, .05, [.05, .047, .044], [A * zn * .25, dol ? .02 : .3, B * zn * .25]); }
}
export const zapisz = () => ROOMS.flatMap((r, i) => ile(r) > .01 ? [[i, Math.round(ile(r) * 100) / 100, Math.round(ST.get(r).szczyt * 100) / 100]] : []);
export function wczytaj(L) { for (const x of ST.values()) x.s = x.szczyt = 0; for (const e of Array.isArray(L) ? L : []) { const x = Array.isArray(e) && ST.get(ROOMS[e[0]]); if (x && e.slice(1, 3).every(Number.isFinite)) { x.s = clamp(e[1], 0, NAJW); x.szczyt = clamp(e[2], x.s, NAJW); } } byl = true; obraz(); dymi.jest = [...ST.values()].some((x) => x.s > 0); }
