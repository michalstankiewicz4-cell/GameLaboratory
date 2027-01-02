// WF na basenie: zbiórka na brzegu, wejście do wody, kraul i styl grzbietowy w trzech torach, wyjście. Kto jest w wodzie, tego prowadzi a.plynie, a nie trasa po podłodze.
import { faza } from './ludzie.js';
import { PI, clamp, lerp, ss, rng, hyp, turnTo } from './rdzen.js';
import { BY, NIECKA as N } from './plan.js';
import { S, by, idz, busy } from './ludnosc.js';
import { live } from './budynek.js';
import { krag, plusk } from './basen.js';
import { puff } from './zniszczenia.js';
import * as D from './dzwiek.js';
const q = rng(Date.now() & 0xfffff), TORY = [-4.4, -6.4, -8.4], BRZEG = N.z1 + .28;
export const MOWI = [-22.95, -10.35, 0], szereg = (i) => [-28.1 + (i % 16) * .72, -2.75 + (i >> 4) * .7];
/** [od startu w sekundach gry, ćwiczenie, polecenie] */
export const PLAN = [[0, 'linia', ['Zbiórka na brzegu! Kto bez stroju, ten siada na ławce.', 'Line up at the edge! No kit, you sit on the bench.']], [240, 'wejscie', ['Do wody, stopami w dół. Nikt nie skacze na głowę!', 'Into the water, feet first. Nobody dives!']], [420, 'kraul', ['Kraul do gwizdka, prawą stroną toru. Ruszamy!', 'Front crawl until the whistle, keep right in your lane. Go!']], [1620, 'stanie', ['Stop! Chwila przerwy, wyrównajcie oddech.', 'Stop! Take a moment and catch your breath.']], [1780, 'grzbiet', ['Teraz na plecach. Biodra wysoko, ręce proste.', 'Now on your backs. Hips up, arms straight.']], [2850, 'linia', ['Wychodzimy! Zbiórka na brzegu.', 'Everyone out! Line up at the edge.']], [3120, 'linia', ['Dobra robota. Prysznic i do szatni.', 'Good work. Shower and off to change.']]];
const MOKRE = ['wejscie', 'kraul', 'stanie', 'grzbiet'], jest = (z, a) => a.cel?.zaj === z && a.step?.jest && !busy(a), blisko = (p, r) => hyp(p.x - S.player.x, p.z - S.player.z) < r;
/** miejsce pod natryskiem i odkręcenie wody na s sekund */
export const natrysk = (i) => { const n = live.natryski[i % live.natryski.length]; return [n.x, n.z + .12]; }, odkrec = (i, s) => { const n = live.natryski[i % live.natryski.length]; n.t = s; };
export function krok(z, dt) {
  const T = by[z.w], t = S.t - z.t0; let j = -1; PLAN.forEach((s, k) => { if (t >= s[0]) j = k; }); if (j < 0) return; const c = z.cw = PLAN[j][1]; if (z.wj !== j) { z.wj = j; D.note(2350, 0, .28, T.p.x, 1.7, T.p.z, .5); S.say(T, PLAN[j][2], 2.5, z); let n = 0; for (const a of z.kto) if (jest(z, a)) a.wn = n++; }
  if (!T.path && T.step?.jest && (T.wft = (T.wft ?? 6) - dt) < 0) { T.wft = 9 + q() * 8; idz(T, c === 'linia' ? MOWI[0] : -28 + q() * 10, MOWI[1], 0, { v: 1 }); } if (!T.path) T.face = 0;
  let i = 0; for (const a of z.kto) { if (a.plynie || a.path || !jest(z, a)) continue; a.wn ??= i++; if (MOKRE.includes(c)) { if (a.p.wear === 'basen') wejdz(z, a); continue; } const [x, y] = szereg(a.wn); a.p.pose = 'gada'; a.face = PI; if (hyp(a.p.x - x, a.p.z - y) > .9) { a.p.pose = 'stoi'; idz(a, x, y, 0, { v: 1.2 }); } }
}
function wejdz(z, a) { const n = a.wn || 0; a.plyw = { z, st: 'brzeg', n, tor: TORY[n % 3], x: N.x0 + 1.5 + (n * .618034 % 1) * (N.x1 - N.x0 - 3), cz: (n % 9) * .45 + q() * .4, d: n % 2 ? 1 : -1, v: .8 + (n * .37 % 1) * .22, obr: 0, kr: 0, u: 0 }; a.path = null; a.plynie = plynie; }
const idzDo = (a, x, z, v, dt) => { const p = a.p, dx = x - p.x, dz = z - p.z, d = hyp(dx, dz); if (d < .06) { p.sp = 0; return true; } const s = Math.min(d, v * dt); p.x += dx / d * s; p.z += dz / d * s; p.yaw = turnTo(p.yaw, Math.atan2(dx, dz), dt * 6); p.sp = v; p.ph += faza(p, dt); return false; };
/* pod linami torów trzeba się schylić */
const dno = (p) => N.dno - .5 * Math.max(0, ...[-5.4, -7.4].map((z) => ss(.5, .12, Math.abs(p.z - z))));
function koniec(a) { const p = a.p; a.plynie = a.plyw = null; p.y = 0; p.sp = 0; p.pose = a.step?.jest && a.step.pose || 'stoi'; Object.assign(a.c, { x: p.x, z: p.z, spd: 0, head: p.yaw, stuck: 0 }); a.face = undefined; if (a.path && a.goal) idz(a, ...a.goal, { v: a.v0 }); }
function fala(a, dt, sila, co = .55) { const s = a.plyw; if ((s.kr -= dt) < 0) { s.kr = co; if (blisko(a.p, 18)) krag(a.p.x, a.p.z, sila); } }
function plynie(a, dt) {
  const s = a.plyw, p = a.p, z = s.z, c = z.cw, trwa = a.cel?.zaj === z && z.st === 'trwa' && MOKRE.includes(c) && !(S.alarm > 0), w = (k) => 1 - Math.exp(-dt * k); a.room = BY.basen; p.look = null; p.bag = false;
  if (s.st === 'brzeg') { if (!trwa) { koniec(a); return; } s.cz -= dt; p.pose = 'stoi'; if (idzDo(a, s.x, BRZEG, 1.2, dt)) { p.yaw = turnTo(p.yaw, PI, dt * 6); if (s.cz < 0 && Math.cos(p.yaw) < -.95) { s.st = 'skok'; s.u = 0; } } }
  else if (s.st === 'skok') { s.u += dt / .55; const u = Math.min(1, s.u); p.sp = 0; p.pose = 'skokWoda'; p.z = lerp(BRZEG, N.z1 - .75, u); p.y = u * (1 - u) * 1.3 - .45 * u * u; if (u === 1) { s.st = 'woda'; if (blisko(p, 30)) plusk(p.x, p.z, .9); } }
  else if (s.st === 'woda') { if (!trwa) { s.st = 'wychodzi'; s.u = 0; s.wx = clamp(p.x, N.x0 + 1.6, N.x1 - 1.6); return; }
    if (c === 'kraul' || c === 'grzbiet') { const b = p.x * s.d; p.sp = 0; if (s.obr > 0) s.obr -= dt; else if ((s.d > 0 ? N.x1 - p.x : p.x - N.x0) < 1.05) { s.d = -s.d; s.obr = .9; s.dl = (s.dl || 0) + 1; }
      let v = s.v * (c === 'grzbiet' ? .8 : 1) * (s.obr > 0 ? .15 : 1); for (const o of z.kto) if (o !== a && o.plyw?.tor === s.tor && o.plyw.d === s.d && o.plyw.st === 'woda') { const e = o.p.x * s.d - b; if (e > 0 && e < 2.1 && Math.abs(o.p.z - p.z) < .7 || e === 0 && o.plyw.n < s.n) v *= e < 1.5 ? .12 : .6; }
      p.x = clamp(p.x + s.d * v * dt, N.x0 + .9, N.x1 - .9); p.z = lerp(p.z, s.tor + s.d * .48, w(Math.abs(p.z - s.tor) > 1 ? .6 : 1.6)); p.yaw = turnTo(p.yaw, s.d * PI / 2, dt * 3.6); const k0 = s.fa || 0; s.fa = k0 + dt * (.35 + v * .62); p.act = s.fa; p.pose = s.obr > .2 ? 'wWodzie' : c; p.y = lerp(p.y, s.obr > .2 ? N.dno + .35 : N.woda - .05, w(4.5)); fala(a, dt, .45);
      if (Math.floor(s.fa * 2) !== Math.floor(k0 * 2) && s.obr <= 0 && blisko(p, 14)) { const e = Math.floor(s.fa * 2) % 2 ? 1 : -1; puff('kropla', p.x + s.d * 1.15, N.woda + .03, p.z + e * .25, 9, .16); if (blisko(p, 9)) D.play('chlup', p.x, 0, p.z, .16); } return; }
    const x = s.x, zz = s.tor + (s.n % 2 ? .4 : -.4); p.y = lerp(p.y, dno(p), w(5)); if (idzDo(a, x, zz, .7, dt)) { p.pose = 'wWodzie'; p.yaw = turnTo(p.yaw, PI, dt * 3); fala(a, dt, .12, 1.6); } else { p.pose = 'wWodzie'; fala(a, dt, .35); } }
  else if (s.st === 'wychodzi') { p.y = lerp(p.y, dno(p), w(5)); p.pose = 'wWodzie'; fala(a, dt, .4); if (idzDo(a, s.wx, N.z1 - .36, S.alarm > 0 ? 1.3 : .9, dt)) { p.yaw = turnTo(p.yaw, 0, dt * 5); if (Math.cos(p.yaw) > .97) { s.st = 'gora'; s.u = 0; } } }
  else { s.u += dt / 1.3; const u = Math.min(1, s.u); p.sp = 0; p.pose = 'wychodziZWody'; p.act = u; p.y = lerp(N.dno, 0, ss(.1, .75, u)); p.z = lerp(N.z1 - .36, N.z1 + .42, ss(.5, 1, u)); if (u > .3 && blisko(p, 12) && q() < dt * 14) puff('kropla', p.x, p.y + .9, p.z, 2, .3); if (u === 1) koniec(a); }
  a.c.x = p.x; a.c.z = p.z;
}
