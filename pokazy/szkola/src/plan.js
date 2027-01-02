// Plan wydziału (metry; x na wschód, z na południe, y w górę): pomieszczenia, drzwi, okna, miejsca i siatka przejść.
// Trzy kondygnacje po 4,2 m, korytarz przez środek, sale od południa (S) i od północy (N).
import { clamp, hyp } from './rdzen.js';
export const H = 4.2, CLEAR = 3.85, LX = 48, ZN = 6.5, ZS = 10, ZE = 16.5, NL = 3, NF = 4, GATE = { x: 24, z: 40 }, YARD = { x0: -34, x1: 62, z0: -12, z1: 42 }, GYM = { x0: -28, x1: 0, z0: -1, z1: 17, h: 7.6 }, COURT = { x0: -30, x1: -4, z0: 22.5, z1: 38.5 },
  /* basen: hala, a w niej niecka 12,5 × 6 m; dno i lustro wody w metrach względem posadzki */ BASEN = { x0: -31, x1: -14, z0: -11.6, z1: -1, h: 3.9 }, NIECKA = { x0: -29.2, x1: -16.7, z0: -9.4, z1: -3.4, dno: -1.3, woda: -.13 },
  /* siłownia: dobudówka od południa, wejście z sali gimnastycznej */ SILOWNIA = { x0: -27.6, x1: -15.6, z0: GYM.z1, z1: 21.6, h: 3.1 };

const L = [ // id, piętro, strona, od, do, rodzaj, nazwa, numer
  ['aula', 0, 'S', 0, 13.5, 'aula', ['Aula', 'Lecture hall']], ['szatnia', 0, 'S', 13.5, 19.5, 'szatnia', ['Szatnia', 'Cloakroom']], ['hol', 0, 'S', 19.5, 28.5, 'hol', ['Hol', 'Entrance hall']], ['portier', 0, 'S', 28.5, 32, 'portier', ['Portiernia', 'Porter’s lodge']], ['bufet', 0, 'S', 32, 43.5, 'bufet', ['Bufet', 'Canteen']], ['kuchnia', 0, 'S', 43.5, 48, 'kuchnia', ['Kuchnia', 'Kitchen']],
  ['klub', 0, 'N', 0, 9, 'klub', ['Klub „Zerówka”', '“Resit” student club']], ['warsztat', 0, 'N', 9, 15, 'warsztat', ['Warsztat', 'Workshop']], ['stA', 0, 'N', 15, 19.5, 'schody', ['Schody', 'Stairs']], ['wcM0', 0, 'N', 19.5, 24, 'wc', ['Toaleta męska', 'Men’s toilet']], ['wcK0', 0, 'N', 24, 28.5, 'wc', ['Toaleta damska', 'Women’s toilet']], ['ksero', 0, 'N', 28.5, 36, 'ksero', ['Ksero', 'Copy shop']], ['stB', 0, 'N', 36, 40.5, 'schody', ['Schody', 'Stairs']], ['schowek', 0, 'N', 40.5, 43.5, 'schowek', ['Magazynek', 'Storeroom']], ['kotl', 0, 'N', 43.5, 48, 'mag', ['Kotłownia', 'Boiler room']],
  ['dziek', 1, 'S', 0, 7.5, 'biuro', ['Dziekanat', 'Dean’s office']], ['dziekan', 1, 'S', 7.5, 13.5, 'gab', ['Dziekan', 'The dean']], ['prof', 1, 'S', 13.5, 19.5, 'gab', ['Prof. Żabicki', 'Prof. Żabicki']], ['sem1', 1, 'S', 19.5, 28.5, 'klasa', ['Sala seminaryjna', 'Seminar room'], 101], ['sem2', 1, 'S', 28.5, 37.5, 'klasa', ['Sala seminaryjna', 'Seminar room'], 102], ['kolo', 1, 'S', 37.5, 48, 'kolo', ['Koło naukowe i AZS', 'Student society']],
  ['czyt', 1, 'N', 0, 15, 'czyt', ['Czytelnia', 'Reading room']], ['stA1', 1, 'N', 15, 19.5, 'schody', ['Schody', 'Stairs']], ['wcM1', 1, 'N', 19.5, 24, 'wc', ['Toaleta męska', 'Men’s toilet']], ['wcK1', 1, 'N', 24, 28.5, 'wc', ['Toaleta damska', 'Women’s toilet']], ['dokt', 1, 'N', 28.5, 36, 'dokt', ['Pokój doktorantów', 'PhD room']], ['stB1', 1, 'N', 36, 40.5, 'schody', ['Schody', 'Stairs']], ['piel', 1, 'N', 40.5, 48, 'piel', ['Gabinet pielęgniarki', 'Nurse’s office']],
  ['chem', 2, 'S', 0, 10.5, 'lab', ['Laboratorium chemii', 'Chemistry lab'], 201], ['inf', 2, 'S', 10.5, 19.5, 'klasa', ['Pracownia komputerowa', 'Computer room'], 202], ['sem3', 2, 'S', 19.5, 28.5, 'klasa', ['Sala seminaryjna', 'Seminar room'], 203], ['sem4', 2, 'S', 28.5, 37.5, 'klasa', ['Sala seminaryjna', 'Seminar room'], 204], ['arch', 2, 'S', 37.5, 48, 'arch', ['Archiwum prac', 'Thesis archive']],
  ['taras', 2, 'N', 0, 15, 'palarnia', ['Świetlica', 'Common room']], ['stA2', 2, 'N', 15, 19.5, 'schody', ['Schody', 'Stairs']], ['wcM2', 2, 'N', 19.5, 24, 'wc', ['Toaleta męska', 'Men’s toilet']], ['wcK2', 2, 'N', 24, 28.5, 'wc', ['Toaleta damska', 'Women’s toilet']], ['radio', 2, 'N', 28.5, 36, 'dokt', ['Radio studenckie', 'Student radio']], ['stB2', 2, 'N', 36, 40.5, 'schody', ['Schody', 'Stairs']], ['mag2', 2, 'N', 40.5, 48, 'mag', ['Strych', 'Attic store']],
];
export const ROOMS = L.map(([id, lv, side, x0, x1, kind, name, no]) => ({ id, lv, side, x0, x1, z0: side === 'S' ? ZS : 0, z1: side === 'S' ? ZE : ZN, y: lv * H, h: CLEAR, kind, name, no, doors: [], win: [] }));
export const BY = Object.fromEntries(ROOMS.map((r) => [r.id, r]));
const extra = (id, o) => { const r = { id, side: '', doors: [], win: [], h: CLEAR, ...o, y: o.lv * H }; ROOMS.push(r); BY[id] = r; };
const KOR = [['Korytarz, parter', 'Corridor, ground floor'], ['Korytarz, 1. piętro', 'Corridor, 1st floor'], ['Korytarz, 2. piętro', 'Corridor, 2nd floor']];
for (let k = 0; k < NL; k++) extra('kor' + k, { lv: k, x0: 0, x1: LX, z0: ZN, z1: ZS, kind: 'kor', name: KOR[k] });
extra('dach', { lv: 3, x0: 0, x1: LX, z0: 0, z1: ZE, kind: 'dach', name: ['Dach', 'Roof'], out: true, roof: true }); extra('stB3', { lv: 3, x0: 36, x1: 40.5, z0: 0, z1: ZN, kind: 'schody', name: ['Wyjście na dach', 'Roof exit'], roof: true });
extra('gim', { lv: 0, x0: GYM.x0, x1: GYM.x1, z0: GYM.z0, z1: GYM.z1, h: GYM.h, kind: 'gim', name: ['Sala gimnastyczna', 'Gym'] });
extra('przebM', { lv: 0, x0: -14, x1: -7, z0: -6.5, z1: -1, h: 3, kind: 'przeb', name: ['Przebieralnia męska', 'Men’s changing room'] }); extra('przebK', { lv: 0, x0: -7, x1: 0, z0: -6.5, z1: -1, h: 3, kind: 'przeb', name: ['Przebieralnia damska', 'Women’s changing room'] });
extra('natr', { lv: 0, x0: -14, x1: 0, z0: -9, z1: -6.5, h: 3, kind: 'natr', name: ['Natryski', 'Showers'] }); extra('basen', { lv: 0, x0: BASEN.x0, x1: BASEN.x1, z0: BASEN.z0, z1: BASEN.z1, h: BASEN.h, kind: 'basen', name: ['Basen', 'Swimming pool'] });
extra('silownia', { lv: 0, ...SILOWNIA, kind: 'silownia', name: ['Siłownia', 'Weights room'] });
extra('dwor', { lv: 0, x0: -80, x1: 130, z0: -80, z1: 90, kind: 'dwor', name: ['Dziedziniec', 'Courtyard'], out: true });

/* ---------- drzwi: a, b — strefy; (x, z) środek; w szerokość; ax — kierunek ściany ---------- */
export const DOORS = [];
const door = (a, b, x, z, w, ax, o = {}) => {
  const d = { a: BY[a], b: BY[b], x, z, w, ax, lv: BY[b].lv, y: BY[b].y, h: 2.25, open: 0, want: 0, i: DOORS.length, ...o };
  DOORS.push(d); d.a.doors.push(d); d.b.doors.push(d); return d;
};
for (const r of ROOMS) {
  if (!r.side) continue; const k = 'kor' + r.lv, z = r.side === 'S' ? ZS : ZN, cx = (r.x0 + r.x1) / 2;
  if (r.kind === 'hol') { door(k, r.id, cx, z, 7.4, 'x', { h: 3.3, free: true }); continue; }
  if (r.kind === 'schody') { door(k, r.id, cx, z, 4.1, 'x', { h: 3.3, free: true }); continue; }
  if (r.roof) continue; const x = r.kind === 'klasa' || r.kind === 'aula' || r.kind === 'lab' ? r.x0 + 1.25 : r.kind === 'czyt' ? r.x1 - 2 : r.kind === 'bufet' ? r.x0 + 2.4 : cx;
  const wide = ['bufet', 'szatnia', 'aula', 'czyt', 'klub'].includes(r.kind);
  door(k, r.id, x, z, wide ? 1.7 : 1, 'x', { locked: r.kind === 'mag', free: r.kind === 'szatnia' });
}
door('hol', 'dwor', 24, ZE, 2.8, 'x', { h: 2.7, glass: true }); door('kor0', 'gim', 0, 8.25, 1.7, 'z'); door('gim', 'dwor', -14, GYM.z1, 1.7, 'x'); door('gim', 'przebM', -10.5, GYM.z0, 1, 'x'); door('gim', 'przebK', -3.5, GYM.z0, 1, 'x'); door('przebM', 'natr', -8.6, -6.5, 1, 'x'); door('przebK', 'natr', -1.6, -6.5, 1, 'x'); door('natr', 'basen', -14, -7.75, 1.3, 'z'); door('gim', 'silownia', -17.4, GYM.z1, 1.1, 'x'); door('dach', 'stB3', 39.4, ZN, 1.1, 'x'); door('bufet', 'kuchnia', 43.5, 15.2, 1, 'z'); door('dziek', 'dziekan', 7.5, 15.2, 1, 'z');

/* ---------- okna: strona, a0–a1 wzdłuż ściany, b0–b1 wysokość nad podłogą ---------- */
export const WINDOWS = [];
for (const r of ROOMS) {
  const add = (side, a0, a1, b0, b1, frost) => { const w = { r, side, a0, a1, b0, b1, frost }; r.win.push(w); WINDOWS.push(w); };
  if (r.side) {
    const w = r.x1 - r.x0, small = ['wc', 'mag', 'schowek'].includes(r.kind);
    if (r.kind === 'hol') { add('S', 19.95, 22.1, .35, 3.4); add('S', 25.9, 28.05, .35, 3.4); continue; }
    if (r.kind === 'schody') { add('N', r.x0 + .8, r.x1 - .8, r.lv ? .5 : 2.3, 3.5); continue; }
    const n = Math.max(1, Math.round(w / 3)), p = w / n;
    for (let i = 0; i < n; i++) { const c = r.x0 + (i + .5) * p, h = small ? Math.min(.7, p / 2 - .4) : Math.min(1.0, p / 2 - .45); add(r.side, c - h, c + h, small ? 2.2 : .85, 3.45, small); }
  } else if (r.kind === 'kor') { add('E', 7.1, 9.4, .5, 3.4); if (r.lv > 1) add('W', 7.1, 9.4, .5, 3.4); } else if (r.kind === 'gim') { for (let i = 0; i < 7; i++) { const c = GYM.x0 + 2.4 + i * 3.87; add('N', c - 1.3, c + 1.3, 4.3, 6.9); add('S', c - 1.3, c + 1.3, 4.3, 6.9); } }
  else if (r.kind === 'silownia') { for (let i = 0; i < 4; i++) { const c = -26.1 + i * 3; add('S', c - 1, c + 1, 1.25, 2.75); } }
  else if (r.kind === 'basen') { for (let i = 0; i < 5; i++) { const c = BASEN.x0 + 2 + i * 3.25; add('N', c - 1.15, c + 1.15, 1, 3.3); } for (let i = 0; i < 2; i++) { const c = -9.4 + i * 4.2; add('W', c - 1.3, c + 1.3, 1, 3.3); } }
}

/* ---------- sala: u — od tablicy, v — od okien ---------- */
export const at = (r, u, v) => r.side === 'S' ? [r.x0 + u, r.z1 - v] : [r.x1 - u, r.z0 + v];
export const faceBoard = (r) => r.side === 'S' ? -Math.PI / 2 : Math.PI / 2;
export const DESK = { v: [1.2, 3.15, 5.1], u: (i) => 2.95 + i * 1.42 };
for (const r of ROOMS) {
  r.seats = [];
  if (r.kind === 'klasa') {
    for (let i = 0; i < 4; i++) for (let c = 0; c < 3; c++) for (let s = 0; s < 2; s++) { const u = DESK.u(i) + .5, v = DESK.v[c] + (s ? .33 : -.33), [x, z] = at(r, u, v); r.seats.push({ r, x, z, yaw: faceBoard(r), who: null, desk: 1 }); }
    const [x, z] = at(r, .75, 1.5); r.chair = { r, x, z, yaw: faceBoard(r) + Math.PI, who: null }; r.speak = [...at(r, 1.95, 3.4), faceBoard(r) + Math.PI];
  }
  if (r.kind === 'aula') {
    for (let i = 0; i < 6; i++) for (let c = 0; c < 8; c++) { const z = 10.75 + c * .62 + (c > 3 ? .62 : 0); r.seats.push({ r, x: r.x0 + 5.2 + i * 1.35, z, yaw: -Math.PI / 2, who: null, desk: 1 }); }
    r.speak = [r.x0 + 2.3, 13.4, Math.PI / 2];
  }
  if (r.kind === 'bufet') {
    r.tables = []; for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) { const x = r.x0 + 2.1 + i * 2.75, z = 12.7 + j * 2.35; r.tables.push({ x, z }); for (let k = 0; k < 4; k++) { const s = k < 2 ? -1 : 1; r.seats.push({ r, x: x + s * .72, z: z - .32 + (k % 2) * .64, yaw: s < 0 ? Math.PI / 2 : -Math.PI / 2, who: null, food: 1 }); } }
  }
}

BY.gim.speak = [-14, 6.2, 0];
/* włącznik światła przy drzwiach, od środka: miejsce i kierunek do wnętrza */
for (const r of ROOMS) { if (r.out || r.roof || ['kor', 'schody', 'hol', 'dwor'].includes(r.kind)) continue; if (r.kind === 'gim') { r.wlacznik = { x: -.2, z: 9.75, dx: -1, dz: 0 }; continue; } if (r.kind === 'silownia') { r.wlacznik = { x: -18.4, z: r.z0 + .2, dx: 0, dz: 1 }; continue; } if (r.kind === 'basen') { r.wlacznik = { x: -14.15, z: -6.75, dx: -1, dz: 0 }; continue; } if (['przeb', 'natr'].includes(r.kind)) { const d = r.doors[0]; r.wlacznik = { x: d.x + .85, z: r.z1 - (r.kind === 'natr' ? .15 : .2), dx: 0, dz: -1 }; continue; } const d = r.doors.find((q) => q.a.kind === 'kor'); if (!d) continue; const s = r.side === 'S' ? 1 : -1, x = d.x + d.w / 2 + .3 < r.x1 - .2 ? d.x + d.w / 2 + .3 : d.x - d.w / 2 - .3; r.wlacznik = { x, z: d.z + s * .1, dx: 0, dz: s }; }

/* ---------- schody ---------- */
export const ST = { z0: 2.05, z1: 5.25, n: 13 };
/** klatka schodowa w tym miejscu; na dachu nad klatką A schodów już nie ma, jest zwykły dach */
export const stair = (x, z, y = 0) => z > 0 && z < ZN ? (x > 15 && x < 19.5 ? y > 3 * H - 1.1 ? null : BY.stA : x > 36 && x < 40.5 ? BY.stB : null) : null;
export function stairY(r, x, z, y) {
  const m = (r.x0 + r.x1) / 2, k = clamp((ST.z1 - z) / (ST.z1 - ST.z0)), c = [], NL = r === BY.stB ? NF : 3;
  for (let l = 0; l < NL; l++) {
    if (z > ST.z1) c.push(l * H); else if (z < ST.z0) { if (l < NL - 1) c.push(l * H + H / 2); } else if (x < m) { if (l < NL - 1) c.push(l * H + k * H / 2); } else if (l > 0) c.push(l * H - k * H / 2);
  }
  if (!c.length) return y; let b = c[0], q = 1e9; for (const v of c) { const d = Math.abs(v - y); if (d < q) { q = d; b = v; } } return b;
}
export const levelOf = (y) => clamp(Math.floor((y + 1.05) / H), 0, NF - 1);
export function roomAt(x, z, y) {
  const l = levelOf(y); if (l === 3) return x > -.4 && x < LX + .4 && z > -.4 && z < ZE + .4 ? x > 36 && x < 40.5 && z > 0 && z < ZN ? BY.stB3 : BY.dach : BY.dwor; if (x >= 0 && x < LX && z >= 0 && z < ZE) for (const r of ROOMS) if (r.lv === l && !r.out && x >= r.x0 && x < r.x1 && z >= r.z0 && z < r.z1) return r;
  if (l < 2 && x >= GYM.x0 && x < 0) { if (z >= GYM.z0 && z < GYM.z1) return BY.gim; if (z >= -6.5 && z < GYM.z0 && x >= -14 && y < 3) return x < -7 ? BY.przebM : BY.przebK; }
  if (!l && y < 3.2 && x >= SILOWNIA.x0 && x < SILOWNIA.x1 && z >= SILOWNIA.z0 && z < SILOWNIA.z1) return BY.silownia;
  if (!l && y < 3.6 && x >= BASEN.x0 && x < BASEN.x1 && z >= BASEN.z0 && z < BASEN.z1) return BY.basen; if (!l && y < 3 && x >= -14 && x < 0 && z >= -9 && z < -6.5) return BY.natr;
  return BY.dwor;
}
/** czy punkt jest nad wodą w niecce basenu; m — margines od brzegu */
export const wNiecce = (x, z, m = 0) => x > NIECKA.x0 + m && x < NIECKA.x1 - m && z > NIECKA.z0 + m && z < NIECKA.z1 - m;

/* ---------- przejścia: siatka 25 cm na piętro, A*, prostowanie trasy ---------- */
const S = .25, GX = -36, GZ = -12, GW = 392, GD = 230, N = GW * GD, G = [0, 1, 2, 3].map(() => new Uint8Array(N)); let solids = null;
export const bindNav = (s) => { solids = s; }; export const dirty = [true, true, true, true];
const gi = (x, z) => [Math.floor((x - GX) / S), Math.floor((z - GZ) / S)], ctr = (i, j) => [GX + (i + .5) * S, GZ + (j + .5) * S];
function build(l) {
  const g = G[l]; dirty[l] = false; g.fill(l ? 1 : 0);
  if (l) for (let j = Math.floor(-GZ / S); j < (ZE - GZ) / S; j++) for (let i = Math.floor(-GX / S); i < (LX - GX) / S; i++) g[j * GW + i] = 0;
  const fill = (s, r, v) => { const [a, b] = gi(s.x0 - r + S / 2, s.z0 - r + S / 2), [c, d] = gi(s.x1 + r - S / 2, s.z1 + r - S / 2); for (let j = Math.max(0, b); j <= Math.min(GD - 1, d); j++) for (let i = Math.max(0, a); i <= Math.min(GW - 1, c); i++) { const k = j * GW + i; if (v === 1 || !g[k]) g[k] = v; } };
  for (const s of solids[l]) if (!s.door) fill(s, .42, 2); for (const s of solids[l]) if (!s.door || s.door.locked && !s.door.opened && !s.door.broken) fill(s, .2, 1);
  for (const r of ROOMS) if (r.kind === 'schody' && r.lv === l) fill({ x0: r.x0, x1: r.x1, z0: r.z0, z1: ST.z1 - .1 }, 0, 1);
}
const cost = new Float32Array(N), from = new Int32Array(N), stamp = new Int32Array(N); let tick = 0;
const near = (g, i, j) => { i = clamp(i, 0, GW - 1); j = clamp(j, 0, GD - 1); if (g[j * GW + i] !== 1) return [i, j]; for (let r = 1; r < 9; r++) { let b = null, q = 1e9; for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) { const a = i + x, c = j + y; if (a < 0 || c < 0 || a >= GW || c >= GD || g[c * GW + a] === 1) continue; const d = x * x + y * y; if (d < q) { q = d; b = [a, c]; } } if (b) return b; } return null; };
/** gdy ktoś stoi tuż przy murze, zaczyna trasę po swojej stronie, a nie po drugiej */
const przezMur = (l, x0, z0, x1, z1) => solids[l].some((s) => { if (!s.mur && !s.wall) return false; let a = 0, b = 1; for (const [o, d, m, M] of [[x0, x1 - x0, s.x0, s.x1], [z0, z1 - z0, s.z0, s.z1]]) { if (Math.abs(d) < 1e-6) { if (o < m || o > M) return false; continue; } let u = (m - o) / d, v = (M - o) / d; if (u > v) [u, v] = [v, u]; a = Math.max(a, u); b = Math.min(b, v); if (a > b) return false; } return a > .001 && a < 1; });
const poczatek = (g, l, A) => { const [i, j] = gi(...A); if (i >= 0 && j >= 0 && i < GW && j < GD && g[j * GW + i] !== 1) return [i, j]; let b = null, q = 1e9; for (let y = -5; y <= 5; y++) for (let x = -5; x <= 5; x++) { const c = i + x, d = j + y; if (c < 0 || d < 0 || c >= GW || d >= GD || g[d * GW + c] === 1) continue; const m = x * x + y * y; if (m < q && !przezMur(l, ...A, ...ctr(c, d))) { q = m; b = [c, d]; } } return b || near(g, i, j); };
const clearLine = (g, a, b) => { const d = hyp(b[0] - a[0], b[1] - a[1]), n = Math.ceil(d / .12); for (let i = 1; i < n; i++) { const [x, z] = gi(a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n); if (g[z * GW + x] === 1 || g[z * GW + x] === 2 && i % 2) return false; } return true; };
/* cel w zamkniętej kieszeni (za zsuniętymi meblami): zalewamy od celu; gdy po paru komórkach nie ma gdzie iść, a startu tam nie ma, trasy nie będzie, więc nie przeszukujemy całego piętra */
const kV = new Int32Array(N), kQ = new Int32Array(1024); let kT = 0;
const kieszen = (g, s, e) => { let n = 1, c0 = 0; kT++; kV[e] = kT; kQ[0] = e; while (c0 < n) { const k = kQ[c0++]; if (k === s || n > 500) return false; const i = k % GW, j = (k - i) / GW; for (let r = 0; r < 4; r++) { const c = i + (r === 0) - (r === 1), d = j + (r === 2) - (r === 3), m = d * GW + c; if (c < 0 || d < 0 || c >= GW || d >= GD || g[m] === 1 || kV[m] === kT) continue; kV[m] = kT; kQ[n++] = m; } } return true; };
/* kolejka A* w stałych tablicach: rano sto osób szuka drogi w tej samej minucie, więc nic tu nie może śmiecić w pamięci */
const MH = 1 << 18, hF = new Float32Array(MH), hK = new Int32Array(MH); let hN = 0;
const push = (f, k) => { if (hN >= MH) return; let i = hN++; while (i) { const p = i - 1 >> 1; if (hF[p] <= f) break; hF[i] = hF[p]; hK[i] = hK[p]; i = p; } hF[i] = f; hK[i] = k; };
const pop = () => { const t = hK[0]; if (--hN > 0) { const f = hF[hN], k = hK[hN]; let i = 0; for (;;) { let c = 2 * i + 1; if (c >= hN) break; if (c + 1 < hN && hF[c + 1] < hF[c]) c++; if (hF[c] >= f) break; hF[i] = hF[c]; hK[i] = hK[c]; i = c; } hF[i] = f; hK[i] = k; } return t; };
function flat(l, A, B) {
  if (dirty[l]) build(l); const g = G[l], a = poczatek(g, l, A), b = near(g, ...gi(...B)); if (!a || !b || !(b[0] >= 0) || !(a[0] >= 0)) return null; tick++;
  const s = a[1] * GW + a[0], e = b[1] * GW + b[0], b0 = b[0], b1 = b[1]; if (kieszen(g, s, e)) return null; hN = 0; hF[0] = 0; hK[0] = s; hN = 1; cost[s] = 0; from[s] = -1; stamp[s] = tick;
  let ok = false; for (let n = 0; hN && n < 120000; n++) {
    const k = pop(); if (k === e) { ok = true; break; } const i = k % GW, j = (k - i) / GW, ck = cost[k];
    for (let y = -1; y <= 1; y++) for (let x = -1; x <= 1; x++) { if (!x && !y) continue; const c = i + x, d = j + y; if (c < 0 || d < 0 || c >= GW || d >= GD) continue; const m = d * GW + c; if (g[m] === 1 || x && y && (g[j * GW + c] === 1 || g[d * GW + i] === 1)) continue; const w = ck + (x && y ? 1.414 : 1) * (g[m] === 2 ? 2.2 : 1); if (stamp[m] !== tick || w < cost[m] - 1e-3) { stamp[m] = tick; cost[m] = w; from[m] = k; push(w + Math.sqrt((c - b0) * (c - b0) + (d - b1) * (d - b1)), m); } }
  }
  if (!ok) return null; const P = []; for (let k = e; k >= 0; k = from[k]) P.unshift(ctr(k % GW, Math.floor(k / GW)));
  const O = [P[0]]; let i = 0; while (i < P.length - 1) { let j = Math.min(P.length - 1, i + 48); while (j > i + 1 && !clearLine(g, P[i], P[j])) j -= j - i > 12 ? 4 : 1; O.push(P[j]); i = j; } return O;
}
/** zejście ze schodów, gdy ktoś jest w połowie biegu albo na podeście: punkty do najbliższego piętra w stronę celu; [punkty, piętro] */
function zeSchodow(r, A, ya, lb, lane) {
  const m = (r.x0 + r.x1) / 2, lx = m - 1.12 + lane * .4, rx = m + 1.12 + lane * .4, k = clamp((ST.z1 - A[1]) / (ST.z1 - ST.z0)), pod = A[1] < ST.z0, lewy = A[0] < m, l = Math.round((pod ? ya - H / 2 : lewy ? ya - k * H / 2 : ya + k * H / 2 - H) / H), h = l * H + H / 2, z = 1.15 - lane * .3;
  if (lb <= l) return [[...(pod || !lewy ? [...(pod ? [] : [[rx, ST.z0 - .1, h], [rx, z, h]]), [lx, z, h], [lx, ST.z0 - .1, h]] : []), [lx, ST.z1 + .4, l * H]], l];
  return [[...(pod || lewy ? [...(pod ? [] : [[lx, ST.z0 - .1, h], [lx, z, h]]), [rx, z, h], [rx, ST.z0 - .1, h]] : []), [rx, ST.z1 + .4, (l + 1) * H]], l + 1];
}
/** trasa [[x, z, y], …] z (x, z) na wysokości ya do (x, z) na wysokości yb; null — nie ma przejścia */
export function route(A, ya, B, yb, lane = 0) {
  const lb = levelOf(yb), out = [], sch = A[1] < ST.z1 - .05 ? stair(A[0], A[1], ya) : null; let la = levelOf(ya), p = A; if (sch) { const [Q, l] = zeSchodow(sch, A, ya, lb, lane); out.push(...Q); p = Q.at(-1).slice(0, 2); la = l; } const put = (l, q) => { const R = flat(l, p, q); if (!R) return false; for (const w of R.slice(1)) out.push([...w, null]); p = q; return true; };
  if (la !== lb) {
    const d = (r) => Math.abs((r.x0 + r.x1) / 2 - p[0]) + Math.abs((r.x0 + r.x1) / 2 - B[0]), r = la < 3 && lb < 3 && d(BY.stA) <= d(BY.stB) ? BY.stA : BY.stB, m = (r.x0 + r.x1) / 2, u = lb > la ? 1 : -1, lx = m - 1.12 + lane * .4, rx = m + 1.12 + lane * .4;
    if (!put(la, [u > 0 ? lx : rx, ST.z1 + .5])) return null;
    for (let l = la; l !== lb; l += u) { const y = l * H, a = u > 0 ? lx : rx, b = u > 0 ? rx : lx, h = y + u * H / 2; out.push([a, ST.z1 + .1, y], [a, ST.z0 - .1, h], [a, 1.15 - lane * .3, h], [b, 1.15 - lane * .3, h], [b, ST.z0 - .1, h], [b, ST.z1 + .4, y + u * H]); p = [b, ST.z1 + .4]; }
  }
  if (!put(lb, B)) return null; const k = freeSpot(lb, B[0], B[1]); if (hyp(k[0] - B[0], k[1] - B[1]) < .95) out.push([B[0], B[1], null]); return out.length ? out : [[A[0], A[1], null]]; // siedzenia stoją w meblach, więc ostatni krok do nich jest dozwolony; gdy wolne miejsce jest dalej, trasa kończy się na nim; kto już na nim stoi, zostaje
}
/** wolne miejsce w pomieszczeniu (najbliżej punktu) */
export const freeSpot = (l, x, z) => { if (dirty[l]) build(l); const q = near(G[l], ...gi(x, z)); return q ? ctr(...q) : [x, z]; };
export const isFree = (l, x, z) => { if (dirty[l]) build(l); const [i, j] = gi(x, z); return i >= 0 && j >= 0 && i < GW && j < GD && G[l][j * GW + i] !== 1; };
export const dist2 = (a, b) => hyp(a[0] - b[0], a[1] - b[1]);
