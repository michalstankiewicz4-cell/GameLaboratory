// WF: szereg, okrążenia, pajacyki, przysiady, rzuty do kosza i mecz, w sali gimnastycznej albo na boisku. Do tego piłka na boisku w okienku.
import { PI, TAU, clamp, rng, hyp } from './rdzen.js';
import { BY, GYM, COURT } from './plan.js';
import { live } from './budynek.js';
import * as PL from './plywanie.js';
import { propAt } from './ludzie.js';
import { S, A, by, idz, busy, cel } from './ludnosc.js';
import * as D from './dzwiek.js';
const q = rng(Date.now() & 0xffffff);
/** pole gry: sala albo boisko; oba mają te same rzeczy */
const SALA = { x0: GYM.x0 + 1.4, x1: GYM.x1 - 1.4, z0: 1, z1: 15, lap: [[-26, 3], [-3, 3], [-3, 13.6], [-26, 13.6]], sr: [-14, 8] };
export const POLE = { x0: COURT.x0 + .6, x1: COURT.x1 - .6, z0: COURT.z0 + .6, z1: COURT.z1 - .6, lap: [[COURT.x0 + 1.5, COURT.z0 + 1], [COURT.x1 - 1.5, COURT.z0 + 1], [COURT.x1 - 1.5, COURT.z1 - 1], [COURT.x0 + 1.5, COURT.z1 - 1]], sr: [(COURT.x0 + COURT.x1) / 2, (COURT.z0 + COURT.z1) / 2], speak: [(COURT.x0 + COURT.x1) / 2, COURT.z0 + 4.2, 0] };
export const teren = (z) => z.pole ? POLE : SALA, przeb = (a) => a.fem ? BY.przebK : BY.przebM;
export const szereg = (z, i) => { if (z.bas) return PL.szereg(i); const T = teren(z); return [T.sr[0] - 7.6 + (i % 16) * 1.0, T.sr[1] + (z.pole ? -.2 : 1.4) + (i >> 4) * 1.1]; };
/** czy gracz jest tam, gdzie trwa WF */
/** pomieszczenie, w którym naprawdę są te zajęcia: WF w planie jest „w sali”, a bywa na basenie */
export const sala = (z) => z.bas ? BY.basen : z.r, strojNa = (z) => z.bas ? 'basen' : 'wf', wStroju = (a) => a.p.wear === 'wf' || a.p.wear === 'basen';
export const naTerenie = (z, P) => z.pole ? P.room?.out && P.y < 1 && P.x > COURT.x0 - 3 && P.x < COURT.x1 + 3 && P.z > COURT.z0 - 3 && P.z < COURT.z1 + 1.4 : P.room === sala(z);
export const wolneBoisko = () => !Object.values(S.zajecia).some((z) => z.pole && z.st !== 'koniec') && S.alarm <= 0, naBoisku = () => [POLE.x0 + 3 + q() * (POLE.x1 - POLE.x0 - 6), POLE.z0 + 2 + q() * (POLE.z1 - POLE.z0 - 4)];
/** [od startu w sekundach gry, ćwiczenie, polecenie] */
export const PLAN = [[0, 'linia', ['W szeregu zbiórka! Kto bez stroju, ten sędziuje.', 'Line up! No kit, you’re the referee.']], [240, 'bieg', ['Trzy okrążenia, spokojnym tempem. Ruszamy!', 'Three laps at an easy pace. Off you go!']], [900, 'pajace', ['Pajacyki, dwadzieścia. Ręce wysoko!', 'Twenty star jumps. Arms up!']], [1200, 'przysiady', ['Przysiady, piętnaście. Plecy prosto.', 'Fifteen squats. Backs straight.']], [1500, 'rzuty', ['Piłki w ręce. Rzuty do kosza, po pięć celnych.', 'Grab a ball. Shoot until you’ve scored five.']], [2250, 'mecz', ['Dwie drużyny, gramy do gwizdka!', 'Two teams, play to the whistle!']], [3080, 'linia', ['Koniec! Zbiórka. Dobra robota, do szatni.', 'Time! Line up. Good work, off to change.']]];
const balls = [], kosze = (z) => { const L = live.hoops || [], g = z.pole ? L.filter((h) => h.z > 18) : L.filter((h) => h.z < 18); return g.length ? g : L; };
const gwizd = (T) => D.note(2350, 0, .28, T.p.x, 1.7, T.p.z, .5), jest = (z, a) => a.cel?.zaj === z && a.step?.jest && !busy(a);
function ruszaj(a, x, zz, v) { a.p.pose = 'stoi'; a.p.prop = null; a.bieg = v; if (!idz(a, x, zz, 0, { v })) a.bieg = 0; }
/** ustawia wszystkich do ćwiczenia */
function start(z, c) { const T = teren(z); let i = 0; for (const a of z.kto) { if (!jest(z, a)) continue; const n = i++; a.wn = n; a.wnz = z; z.ile = i; a.stal = false; a.okr = 0; a.shoot = null; a.face = undefined; if (c === 'linia') { const [x, y] = szereg(z, n); ruszaj(a, x, y, 1.7); a.face = PI; } else if (c === 'bieg') { a.okr = n % 4; } else if (c === 'pajace' || c === 'przysiady') { ruszaj(a, T.sr[0] - 7.5 + (n % 8) * 2.1, T.sr[1] - 1 + (n >> 3) * 2.2, 1.8); a.face = PI; } } }
export function krok(z, dt) { if (z.bas) { PL.krok(z, dt); return; }
  const T = by[z.w], t = S.t - z.t0, U = teren(z); let j = -1; PLAN.forEach((s, k) => { if (t >= s[0]) j = k; }); if (z.wj !== j && j >= 0) { z.wj = j; z.cw = PLAN[j][1]; gwizd(T); S.say(T, PLAN[j][2], 2.5, z); start(z, z.cw); }
  const c = z.cw; if (!c) return; if (!T.path && T.step?.jest && (T.wft = (T.wft || 0) - dt) < 0 && c !== 'linia') { T.wft = 7 + q() * 6; T.bieg = 1.2; idz(T, U.sr[0] + (q() - .5) * 12, U.sr[1] - 5.2 + q() * 2, 0, { v: 1.2 }); } if (!T.path) T.face = 0;
  for (const a of z.kto) { if (!jest(z, a)) continue; if (a.wnz !== z) { a.wnz = z; a.wn = (z.ile = (z.ile || 0) + 1) - 1; a.okr = a.wn % 4; a.stal = false; } const p = a.p; if (a.path) { if (c === 'bieg' || c === 'mecz') { p.prop = null; } continue; }
    if (c === 'linia') p.pose = 'stoi'; else if (c === 'bieg') { a.okr++; if (a.okr > 13 + a.wn % 4) { p.pose = 'gada'; continue; } const [x, y] = U.lap[a.okr % 4], o = (a.wn % 5) * .45; ruszaj(a, x + (x < U.sr[0] ? o : -o), y + (y < U.sr[1] ? o : -o), 2.9 + (a.wn % 7) * .12); }
    else if (c === 'pajace') p.pose = 'pajacyki'; else if (c === 'przysiady') p.pose = 'przysiady';
    else if (c === 'rzuty') rzut(z, a, dt); else if (c === 'mecz') { a.czek = (a.czek || 0) - dt; if (a.czek < 0) { a.czek = .4 + q() * 1.6; const b = z.pilka || { x: U.sr[0], z: U.sr[1] }, s = a.wn % 2 ? 1 : -1; ruszaj(a, clamp(b.x + s * 1.5 + (q() - .5) * 9, U.x0 + .6, U.x1 - .6), clamp(b.z + (q() - .5) * 9, U.z0 + .5, U.z1 - .5), 2.4 + q() * 1.3); } } }
  if (c === 'mecz') { z.pilka ||= { x: U.sr[0], y: 1, z: U.sr[1], vx: 2, vz: 1, vy: 3, n: 1 }; pilka(z.pilka, dt, U, [...z.kto].filter((a) => jest(z, a))); } else z.pilka = null;
}
function rzut(z, a, dt) { const p = a.p, H = kosze(z), h = H[a.wn % H.length]; if (!h) return; const s = a.shoot; if (s) { s.u += dt * 1.5; p.pose = 'rzut'; p.act = s.u; p.prop = s.u < .6 ? 'pilka' : null; if (s.u >= .6 && !s.f) { s.f = true; const T = .95, e = q() < .45 ? 0 : .4, y = p.y + 2.05 * p.sc; balls.push({ x: p.x, y, z: p.z, vx: (h.x + (q() - .5) * e - p.x) / T, vz: (h.z + (q() - .5) * e - p.z) / T, vy: (h.y + .08 - y) / T + 4.905 * T, t: 0, h }); } if (s.u > 1.6) { a.shoot = null; a.stal = false; p.act = 0; } return; }
  if (!a.stal) { const k = h.x < teren(z).sr[0] ? 1 : -1, g = ((a.wn >> 1) % 7 - 3) * .34, d = 2.9 + (a.wn % 3) * .95; a.stal = true; a.ile = 1.5 + q() * 4; ruszaj(a, h.x + k * Math.cos(g) * d, h.z + Math.sin(g) * d, 1.8); return; } a.face = Math.atan2(h.x - p.x, h.z - p.z); p.pose = 'kozluje'; p.prop = 'pilka'; p.act = ((p.act || 0) + dt * 1.7) % 1; if ((a.ile -= dt) < 0) a.shoot = { u: 0 }; }
function pilka(b, dt, U, L) { b.vy -= 9.81 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; if (b.y < .12) { b.y = .12; if (b.vy < -1.2) D.play('pilka', b.x, b.y, b.z, .5); b.vy = Math.abs(b.vy) * .66; b.vx *= .93; b.vz *= .93; } if (b.x < U.x0 && b.vx < 0 || b.x > U.x1 && b.vx > 0) b.vx *= -.8; if (b.z < U.z0 && b.vz < 0 || b.z > U.z1 && b.vz > 0) b.vz *= -.8; b.x = clamp(b.x, U.x0, U.x1); b.z = clamp(b.z, U.z0, U.z1); if ((b.n -= dt) < 0) { const a = L.find((x) => hyp(x.p.x - b.x, x.p.z - b.z) < 1.1); if (a) { const g = L[Math.floor(q() * L.length)], d = Math.max(2, hyp(g.p.x - b.x, g.p.z - b.z)), v = 4 + d * .55; b.n = .7; b.vx = (g.p.x - b.x) / d * v; b.vz = (g.p.z - b.z) / d * v; b.vy = 2.2 + q() * 1.6; D.play('pilka', b.x, b.y, b.z, .7); } } }
/* ---------- boisko w okienku ---------- */
let pod = null; export function podworko(dt) { for (let i = balls.length - 1; i >= 0; i--) { const b = balls[i]; b.t += dt; b.vy -= 9.81 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; const h = b.h; if (!b.in && b.vy < 0 && Math.abs(b.y - h.y) < .15 && hyp(b.x - h.x, b.z - h.z) < .2) { b.in = true; b.vx *= .1; b.vz *= .1; D.play('kosz', b.x, b.y, b.z, .6); } if (b.y < .12) { b.y = .12; if (b.vy < -1.5) D.play('pilka', b.x, b.y, b.z, .4); b.vy = Math.abs(b.vy) * .6; b.vx *= .9; b.vz *= .9; } if (b.t > 3.4) balls.splice(i, 1); }
  if (S.graja < 2) { pod = null; return; } const L = A.filter((a) => a.cel?.k === 'gra' && a.step?.jest && !busy(a)); if (L.length < 2) { pod = null; return; } pod ||= { x: POLE.sr[0], y: .5, z: POLE.sr[1], vx: 1, vz: 1, vy: 2, n: 1 }; pilka(pod, dt, POLE, L); for (const a of L) { if (a.path) continue; a.czek = (a.czek || 0) - dt; if (a.czek < 0) { a.czek = .5 + q() * 2; a.bieg = 2.2 + q(); idz(a, clamp(pod.x + (q() - .5) * 7, POLE.x0 + 1, POLE.x1 - 1), clamp(pod.z + (q() - .5) * 7, POLE.z0 + 1, POLE.z1 - 1), 0, { v: a.bieg }); } } }
/** piłki do narysowania w tej klatce */
export function rysuj() { for (const b of balls) propAt('pilka', b.x, b.y, b.z, b.t * 3, b.t * 5); for (const k in S.zajecia) { const b = S.zajecia[k].pilka; if (b) propAt('pilka', b.x, b.y, b.z, b.x, b.z); } if (pod) propAt('pilka', pod.x, pod.y, pod.z, pod.x, pod.z); }
void TAU; void cel;
