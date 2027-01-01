// Alarm pożarowy i ewakuacja: szybka przy gaśnicy, ogień albo próbny alarm. Każda grupa zajęciowa zbiera się na boisku w swoim miejscu (właściciel, 2026-12-31).
// Prowadzący wychodzi z sali ostatni i liczy grupę; bez niego robi to starosta. Kogo brakuje, tego szuka obsługa (sluzby.js, zamki.js). Potem wszyscy wracają.
import { rng, hyp } from './rdzen.js';
import { S, A, by, busy, cel, setT, fires } from './ludnosc.js';
import { COURT } from './plan.js';
import { GRUPY } from './obsada.js';
import { sala } from './wf.js';
import { prowadzi, dyzurny } from './grupy.js';
import { przerwie, waznosc, PRIO } from './priorytety.js';
import { uwieziona } from './zamki.js';
import { sprawy } from './sledztwo.js';
import * as D from './dzwiek.js';
const q = rng(Date.now() & 0xffffff), GDZIE = [COURT.x0 + 1.6, COURT.z0 + 2.4]; export const on = { start: () => {}, koniec: () => {} };
/** róg miejsca zbiórki grupy: cztery grupy w rzędzie, dwa rzędy */
const rog = (gr) => { const i = GRUPY.indexOf(gr); return [GDZIE[0] + (i % 4) * 6.1, GDZIE[1] + Math.floor(i / 4) * 6]; };
/** miejsce osoby: student stoi w swojej grupie, pozostali w rzędzie z tyłu */
function miejsce(a) { if (a.gr) { const [x, z] = rog(a.gr), i = A.filter((b) => b.gr === a.gr).indexOf(a); return [x + (i % 4) * 1.05, z + 1 + Math.floor(i / 4) * .95]; } const i = A.filter((b) => !b.gr && !b.pol).indexOf(a); return [COURT.x0 + 1.4 + (i % 17) * 1.4, COURT.z1 - 2.2 + Math.floor(i / 17) * 1.1]; }
const naZbiorke = (a) => { const [x, z] = miejsce(a); return { x, z, y: 0, yaw: Math.PI, pose: 'gada', dur: 1e9 }; };
/** osoba idzie na zbiórkę; kto nie ma drogi, chwilę jej szuka (zamki.js zauważy, że utknął) */
function idzie(a) { a.held = 0; if (a.cel?.zaj) a.cel.zaj.przerwa = true; cel(a, 'alarm', ['wychodzi, bo jest alarm', 'is leaving because of the alarm'], [naZbiorke(a)], { do: S.t + 240 }); if (!a.cel) cel(a, 'czekaj', ['szuka wyjścia', 'is looking for a way out'], [{ dur: 3, pose: 'stoi' }]); }
/** próbuje wyprowadzić osobę; kto dłubie w zamku, a może wyjść inną drogą, też przerywa */
function wyprowadz(a) { if (busy(a) || a.pol || a.jail) return; if (przerwie(a, 'alarm') || a.cel?.k === 'zamek' && !uwieziona(a)) idzie(a); }
/** prowadzący czeka w sali, aż wyjdą studenci, a potem staje przed swoją grupą */
function prowadzacy(T, z) { T.held = 0; cel(T, 'wyprowadza', ['wyprowadza grupę z sali', 'is leading the group out'], [{ dur: 1e9, pose: 'gada' }], { zbiorka: z, od2: S.alarm, grupy: [...new Set([...z.kto].map((a) => a.gr).filter(Boolean))] }); S.say(T, ['Alarm! Wychodzimy spokojnie, zbiórka na boisku.', 'Alarm! We’re leaving calmly, assembly on the court.'], 2.5, 1); }
/** jak: 'ogien', 'szybka' albo 'proba' */
export function start(jak) {
  if (S.alarm > 0) return; S.alarm = 1; S.zbiorka = undefined; S.brakuje = new Set(); S.liczone = {}; S.alarmJak = jak; S.alarmT = S.t; D.alarm(true);
  const Z = Object.values(S.zajecia).filter((z) => z.st === 'trwa');
  for (const z of Z) { const T = by[z.w]; if (!busy(T) && (z.pole || T.room === sala(z)) && przerwie(T, 'wyprowadza')) prowadzacy(T, z); }
  for (const a of A) { if (busy(a) || a.pol || a.cel?.k === 'wyprowadza') continue; setT(1 + q() * (a.role === 'student' ? 6 : 3), () => { if (S.alarm > 0) wyprowadz(a); }); }
  on.start(jak);
}
/** kto podczas alarmu nie ma nic ważniejszego do zrobienia, dołącza do zbiórki; wołane z decyduj() */
S.on.ewakuacja = (a) => { if (a.jail) return false; if (!a.gr && a.grupyZb?.t === S.alarmT) { przedGrupe(a, a.grupyZb.g); return true; } idzie(a); return true; };
function przedGrupe(T, g) { T.grupyZb = { t: S.alarmT, g }; const [x, z] = rog(g[0] || 'A'); cel(T, 'wyprowadza', ['liczy grupę na zbiórce', 'is counting the group at the assembly point'], [{ x: x + 1.6, z: z - .1, y: 0, yaw: 0, pose: 'dziennikS', prop: 'dziennik', dur: 1e9 }], { do: S.t + 240, grupy: g, liczy: true }); }
/* czyja śmierć jest już znana, tego się nie szuka */
const wiadomo = (a) => a.dead && (a.zabrany || sprawy.some((s) => s.ofiara === a.id && s.odkryta)), naMiejscu = (a) => a.step?.jest && ['alarm', 'wyprowadza'].includes(a.cel?.k) && a.p.y < 1;
/** lista obecności: gdy grupa stoi albo minęła minuta od przyjścia liczącego, wiadomo, kogo brakuje */
function licz() {
  /* gdy z grupy nie przyszedł nikt, kto mógłby policzyć, po dwóch minutach zgłasza to najwyższy stopniem na zbiórce */
  if (S.alarm > 120) for (const gr of GRUPY) { const L = S.liczone[gr] ||= { od: 0, ok: false, bylo: '' }, W = A.filter((a) => a.gr === gr && !a.away && !a.jail && !wiadomo(a)); if (L.nikt || L.od || !W.length || W.some(naMiejscu)) continue; L.nikt = true; for (const a of W) S.brakuje.add(a.id); const d = dyzurny((a) => naMiejscu(a) && !a.cel.liczy); if (d) S.say(d, [`Nie ma całej grupy ${gr}! Trzeba ich poszukać.`, `The whole of group ${gr} is missing! We need to look for them.`], 2.5, 1); }
  for (const gr of GRUPY) { const L = S.liczone[gr] ||= { od: 0, ok: false, bylo: '' }; if (L.ok) continue; const kto = A.find((a) => a.cel?.liczy && a.cel.grupy.includes(gr) && !busy(a)) || prowadzi(gr, naMiejscu); if (!kto || !naMiejscu(kto)) continue; L.od ||= S.alarm;
    const brak = A.filter((a) => a.gr === gr && !a.away && !a.jail && !wiadomo(a) && !naMiejscu(a)); if (brak.length && S.alarm - L.od < 45) continue; for (const a of A) if (a.gr === gr) S.brakuje.delete(a.id); for (const a of brak) S.brakuje.add(a.id);
    const kl = brak.map((a) => a.id).join(); if (brak.length && (kl === L.bylo || S.alarm - (L.mow ?? -99) < 20)) continue; L.bylo = kl; L.mow = S.alarm; L.ok = !brak.length; const im = brak.slice(0, 3).map((a) => a.name).join(', '), wie = brak.length > 3 ? [` i jeszcze ${brak.length - 3}`, ` and ${brak.length - 3} more`] : ['', ''];
    setT(q() * 3, () => { if (S.alarm > 0 && !busy(kto)) S.say(kto, L.ok ? [`Grupa ${gr}: są wszyscy.`, `Group ${gr}: everyone is here.`] : [`Grupa ${gr}. Brakuje: ${im}${wie[0]}!`, `Group ${gr}. Missing: ${im}${wie[1]}!`], 2.5, 1); }); }
}
let lT = 0;
/** kończy się, gdy nic się nie pali i minęło dość czasu */
export function krok(dt, pali) {
  if (!(S.alarm > 0)) return; S.alarm += dt;
  if ((lT -= dt) < 0) { lT = 1; for (const a of A) { if (busy(a) || a.pol) continue; const c = a.cel; if (c?.k === 'wyprowadza' && !c.liczy) { const z = c.zbiorka, r = sala(z), blisko = fires.some((f) => Math.abs(f.y - a.p.y) < 2 && hyp(f.x - a.p.x, f.z - a.p.z) < 5), sa = !z.pole && [...z.kto].some((b) => !busy(b) && b.room === r && b.cel?.k !== 'wola'); if (!sa && S.alarm - c.od2 > 3 || S.alarm - c.od2 > (blisko ? 6 : 45)) przedGrupe(a, c.grupy); }
      /* kto dobiegł w bezpieczne miejsce, idzie na zbiórkę; kto dostał zajęcie mniej ważne niż alarm, też */
      else if (c?.k === 'ucieka' ? a.step?.jest : waznosc(a) < PRIO.alarm && c?.k !== 'alarm' && S.alarm > 8 && c?.why[0] !== 'szuka wyjścia') { if (c?.k === 'ucieka') idzie(a); else wyprowadz(a); } }
    if (S.alarm > 15) licz(); }
  const L = A.filter((a) => ['alarm', 'wyprowadza'].includes(a.cel?.k)), na = L.filter(naMiejscu).length; if (pali || S.alarm < 25 || S.alarm < 170 && na < L.length * .88) { S.zbiorka = undefined; return; }
  /* póki kogoś brakuje, nikt nie wraca, najdłużej przez cztery minuty */
  for (const id of S.brakuje) if (naMiejscu(by[id]) || by[id].away || wiadomo(by[id])) S.brakuje.delete(id); if (S.brakuje.size && S.alarm < 240) { S.zbiorka = undefined; return; }
  if ((S.zbiorka ??= S.alarm) + 12 > S.alarm) return; S.zbiorka = undefined; S.alarm = 0; S.brakuje = null; D.alarm(false);
  for (const a of A) { a.grupyZb = null; if (['alarm', 'wyprowadza'].includes(a.cel?.k)) { a.cel = null; a.steps = null; a.step = null; a.path = null; a.p.prop = null; a.opoz = q() * 7; a.zm = ['alarm odwołany', 'the alarm is over']; } } on.koniec();
}
