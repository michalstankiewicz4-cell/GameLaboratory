// Nauczyciel na lekcji: ściera tablicę, pisze temat i wzory znak po znaku, a potem chodzi po sali i zagląda ludziom do zeszytów.
// Napis powstaje tam, gdzie jest kreda, więc ręka i tekst zgadzają się co do centymetra.
import { t, rng, clamp, hyp, ss } from './rdzen.js';
import { by, busy, idz, pl, rel } from './ludnosc.js';
import { at, faceBoard, freeSpot } from './plan.js';
import { boards, live, blankBoard } from './budynek.js';
import { P } from './stan.js';
import * as D from './dzwiek.js';
const q = Math.random, KOLOR = 'rgba(240,243,232,.9)', FONT = (k) => `${k}px "Alegreya", Georgia, serif`;
/** miejsce wiersza na tablicy w pikselach płótna: 0 — temat, dalej wzory */
const WIERSZ = (i) => i ? { x: 80, y: 220 + (i - 1) * 84, k: 62 } : { x: 60, y: 110, k: 76 };
/* napis powstaje na oczach gracza tylko w pobliżu; w innych salach tablica rysuje się raz, na końcu czynności */
const widac = (z) => Math.abs(P.y - z.r.y) < 2.5 && P.x > z.r.x0 - 9 && P.x < z.r.x1 + 9 && P.z > z.r.z0 - 9 && P.z < z.r.z1 + 9;
const plotno = (z) => boards[z.r.id], zmiana = (b) => { b.tex.needsUpdate = true; };
/** punkt płótna w świecie (metry) */
function wSwiecie(T, b, X, Y) { const u = (X / b.c.width - .5) * T.w, y = T.y + (.5 - Y / b.c.height) * T.h; return { x: T.x, y, z: T.S ? T.z - u : T.z + u }; }
/** początek zajęć: co ma być napisane; stary napis zostaje, aż ktoś go zetrze */
export function zacznij(z, temat, wzory) { z.tab = { L: [temat, ...wzory], i: -1, akcja: null, kolej: [], obch: 0 }; }
/** po każdym zdaniu wykładu i w trakcie zadań: najpierw tablica, a gdy wszystko napisane, czasem spacer po sali */
export function dalej(z, cwicz) {
  const B = z.tab; if (!B || B.akcja || B.kolej.length || z.subj === 'muz') return;
  if (live.tab[z.r.id] && !z.kolok) { if (B.i < 0) { B.kolej.push('sciera', 'pisze'); return; } if (B.i < B.L.length - 1 && ++B.co % 2 === 0) { B.kolej.push('pisze'); return; } }
  if (q() < (cwicz ? .75 : .3)) B.kolej.push('chodzi');
}
const przodem = (z) => faceBoard(z.r) + Math.PI;
/* ---------- czynności: każda to funkcja kroku, która zwraca true, gdy się skończyła ---------- */
const CZYN = {
  sciera(z, T, B) { const b = plotno(z), X = live.tab[z.r.id], S = stan(z, T, X, b, b.c.width * .1); let u = 0, zrob = 0; return (dt) => { if (!S.stoi(dt)) return false; u = Math.min(1, u + dt / 4.2); const w = b.c.width, h = b.c.height, pas = Math.sin(u * 46) * .5 + .5, px = w * (.06 + .9 * u), py = h * (.14 + .72 * pas), c = b.c.getContext('2d'); S.bok(px, dt); T.p.pisze = wSwiecie(X, b, px, py); T.p.prop = 'gabka'; if (u === 1 || (S.n = (S.n || 0) + dt) > .1 && widac(z)) { const k = u === 1 ? w : Math.min(w, Math.ceil(px + 40)); S.n = 0; if (u === 1) blankBoard(c, w, h); else { /* mokry ślad gąbki, trochę ciemniejszy od suchej tablicy */ c.fillStyle = 'rgba(30,47,39,.97)'; c.fillRect(zrob, 0, k - zrob, h); } zrob = k; zmiana(b); } if (u < 1) return false; live.temat[z.r.id] = [['', ''], []]; S.koniec(); return true; }; },
  pisze(z, T, B) { B.i++; B.co = 0; const i = B.i, W = WIERSZ(i), b = plotno(z), X = live.tab[z.r.id], c = b.c.getContext('2d'), s = i ? B.L[i] : t(B.L[0]), S = stan(z, T, X, b, W.x); c.font = FONT(W.k); const xs = [...s].map((_, j, L) => W.x + c.measureText(L.slice(0, j).join('')).width); xs.push(W.x + c.measureText(s).width); let n = 0, zost = .25, linia = i ? 1 : 0;
    return (dt) => { if (!S.stoi(dt)) return false; zost += dt * 4.6; T.p.prop = 'kreda'; const L = [...s]; let nowe = false; c.fillStyle = KOLOR; c.font = FONT(W.k); while (n < L.length && zost > 1) { c.fillText(L[n], xs[n], W.y); if (L[n] !== ' ') nowe = true; n++; zost--; } if (nowe && (widac(z) || n === L.length)) { zmiana(b); if (q() < .5) D.play('kreda', X.x, X.y, T.p.z, .35); }
      if (n < L.length) { const u = clamp(zost), x = xs[n] + (xs[n + 1] - xs[n]) * u; S.bok(x, dt); T.p.pisze = wSwiecie(X, b, x, W.y - W.k * (.22 + .2 * Math.sin(zost * 9.4 + n * 2.1))); return false; }
      if (linia < 1) { /* podkreślenie tematu */ const a = linia; linia = Math.min(1, linia + dt / .9); c.fillRect(60 + 700 * a, 132, 700 * (linia - a), 4); zmiana(b); S.bok(60 + 700 * linia, dt); T.p.pisze = wSwiecie(X, b, 60 + 700 * linia, 134); return false; }
      const R = live.temat[z.r.id] = live.temat[z.r.id]?.[0]?.[0] && i ? live.temat[z.r.id] : [B.L[0], []]; if (i) R[1] = B.L.slice(1, i + 1); S.koniec(); return true; }; },
  /* spacer: do jednej albo dwóch osób, przy każdej chwila; kto ma w ręku telefon, chowa go */
  chodzi(z, T, B) { const ile = q() < .5 ? 1 : 2, P = []; let k = 0, faza = '', c = 0, a = null; const l = z.r.lv, dokad = () => { const U = [...z.kto].filter((x) => x.seat && !x.path && !busy(x) && x.cel?.zaj === z && !P.includes(x)); if (k++ >= ile || !U.length) return null; const tel = U.filter((x) => x.p.pose === 'telSiedzi'); a = tel.length && q() < .7 ? tel[q() * tel.length | 0] : U[q() * U.length | 0]; P.push(a); const g = a.seat.yaw, s = q() < .5 ? 1 : -1; for (const [f, b] of [[.1, .75], [.1, -.75], [-.75, .2], [.6, .8]]) { const m = freeSpot(l, a.p.x + Math.sin(g) * f + Math.cos(g) * b * s, a.p.z + Math.cos(g) * f - Math.sin(g) * b * s); if (hyp(m[0] - a.p.x, m[1] - a.p.z) < 1.5) return m; } return null; };
    const nast = () => { const m = dokad(); T.face = undefined; T.p.pose = 'gada'; if (m && idz(T, m[0], m[1], pl(z.r), { v: T.v * .78 })) { faza = 'idzie'; c = 18; } else { const s = z.r.speak; faza = 'wraca'; c = 20; a = null; if (!idz(T, s[0], s[1], pl(z.r), { v: T.v * .85 })) faza = 'koniec'; } }; nast();
    return (dt) => { c -= dt; if (faza === 'idzie') { if (T.path && c > 0) return false; T.path = null; faza = 'stoi'; c = 3.5 + q() * 3.5; T.face = Math.atan2(a.p.x - T.p.x, a.p.z - T.p.z); T.p.look = { x: a.p.x + Math.sin(a.p.yaw) * .4, y: a.p.y + .8, z: a.p.z + Math.cos(a.p.yaw) * .4 }; B.patrzy = T.p.look; if (a.p.pose === 'telSiedzi') { B.mow?.(T, ['Proszę schować telefon.', 'Put the phone away, please.'], 1.6, z); a.p.pose = 'slucha'; a.p.prop = null; rel(a, T, -1); } return false; }
      if (faza === 'stoi') { if (c > 0) return false; if (T.p.look === B.patrzy) T.p.look = null; nast(); return false; }
      if (faza === 'wraca' && T.path && c > 0) return false; T.path = null; T.face = przodem(z); return true; }; },
};
/** ustawia się przy tablicy i przesuwa krok za krokiem za tym, co pisze */
function stan(z, T, X, b, px) {
  const p = T.p, s = X.S ? 1 : -1, od = .47, cel = (x) => { const m = wSwiecie(X, b, clamp(x, 150, b.c.width - 60), 0); /* ciało stoi trochę na lewo od kredy, która jest w prawej ręce */ return [X.x + s * od, m.z + s * .24]; }; let ok = false, c = 9; const [x0, z0] = cel(px); T.face = undefined; p.pose = 'gada'; const idzie = idz(T, x0, z0, pl(z.r), { v: T.v }); let krok = null; p.krokB = 0;
  return {
    stoi(dt) { if (ok) return true; c -= dt; if (idzie && T.path && c > 0 && hyp(p.x - x0, p.z - z0) > .1) return false; T.path = null; T.face = faceBoard(z.r); const d = hyp(x0 - p.x, z0 - p.z), m = Math.min(d, dt * .9); if (d > .01) { p.x += (x0 - p.x) / d * m; p.z += (z0 - p.z) / d * m; } const g = Math.abs(Math.atan2(Math.sin(T.face - p.yaw), Math.cos(T.face - p.yaw))); if (g > .12 || d > .05) return false; p.pose = 'tablica'; ok = true; return true; },
    bok(x, dt) { const [, zc] = cel(x); if (!krok && Math.abs(zc - p.z) > .2) { krok = { z0: p.z, d: clamp(zc - p.z + Math.sign(zc - p.z) * .1, -.4, .4), u: 0 }; } if (krok) { krok.u = Math.min(1, krok.u + dt / .62); const e = ss(.1, .9, krok.u); p.z = krok.z0 + krok.d * e; p.krokB = krok.u; /* lokalna oś x osoby zwróconej do tablicy */ p.krokD = krok.d * -Math.sin(p.yaw); p.krokE = e; if (krok.u >= 1) { krok = null; p.krokB = 0; } } },
    koniec() { p.krokB = 0; p.pisze = null; p.prop = null; p.pose = 'gada'; T.face = przodem(z); const s0 = z.r.speak; if (!z.tab.kolej.length) idz(T, s0[0], s0[1], pl(z.r), { v: T.v }); } };
}
const sprzatnij = (T, B) => { const p = T.p; p.pisze = null; p.krokB = 0; if (p.prop === 'kreda' || p.prop === 'gabka') p.prop = null; if (p.pose === 'tablica') p.pose = 'gada'; if (B?.patrzy && p.look === B.patrzy) p.look = null; };
/** krok zajęć; wołany tylko wtedy, gdy prowadzący naprawdę uczy */
export function krok(z, dt, mow) { const B = z.tab, T = by[z.w]; if (!B) return; B.mow = mow; B.T = T; if (!B.akcja && B.kolej.length && !T.path) { const k = B.kolej.shift(); B.akcja = CZYN[k](z, T, B); B.nazwa = k; } if (B.akcja && B.akcja(dt)) { B.akcja = null; if (!B.kolej.length) { T.face = przodem(z); } } }
/** zajęcia przerwane albo skończone: kreda znika z ręki, a niedokończony napis zostaje na tablicy */
export function przerwij(z) { const B = z.tab; if (!B) return; if (B.akcja) { sprzatnij(B.T || by[z.w], B); B.akcja = null; if (B.nazwa === 'pisze') live.temat[z.r.id] = [B.L[0], B.L.slice(1, B.i + 1)]; } B.kolej.length = 0; }
