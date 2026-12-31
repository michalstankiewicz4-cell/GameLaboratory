// Porządek na uczelni: kto widzi, że coś jest nie tak, zwraca uwagę; kolejna ta sama rzecz tego dnia kosztuje więcej, a trzecia kończy się u dziekana.
// Powód słychać od razu i wraca w rozmowie u dziekana. Osobno: światło zgaszone na zajęciach.
import { clamp, hyp, PI, angle } from './rdzen.js';
import { P, G } from './stan.js';
import { S, A, by, JA, rel, widno, busy, pl, idz, BRAK, oczy as oczyA } from './ludnosc.js';
import { levelOf } from './plan.js';
import * as WF from './wf.js';
import * as D from './dzwiek.js';
export const ui = { info: () => {}, rece: () => {}, zamknij: () => {}, lampy: () => {} };
/** punkty za kolejne razy, nazwa do notatki i to, co mówi osoba, która zauważyła */
const U = {
  telefon: { p: [2, 4, 8], n: ['Telefon na zajęciach', 'Phone in class'], s: [['Proszę schować telefon.', 'Put the phone away, please.'], ['Drugi raz ten telefon. Do plecaka.', 'That phone again. In your bag.'], ['Telefon na moje biurko.', 'Phone on my desk.']] },
  je: { p: [1, 3, 6], n: ['Jedzenie na zajęciach', 'Eating in class'], s: [['Przerwa na jedzenie była przed chwilą.', 'You just had a whole break to eat.'], ['Proszę to odłożyć.', 'Put that food away.'], ['To nie jest bufet.', 'This is not the canteen.']] },
  stoi: { p: [1, 3, 8], n: ['Chodzenie po sali', 'Wandering around the room'], s: [['Proszę usiąść.', 'Sit down, please.'], ['Czy coś się stało? Proszę zająć miejsce.', 'Is something wrong? Take a seat.'], ['Trzeci raz proszę o zajęcie miejsca.', 'I’ve asked you three times to take a seat.']] },
  gada: { p: [1, 2, 5], n: ['Rozmowy na zajęciach', 'Talking in class'], s: [['Ciszej proszę.', 'Quieter, please.'], ['Może powie to pan całej sali?', 'Would you like to share it with everyone?'], ['Dość tych rozmów.', 'That’s enough talking.']] },
  spi: { p: [2, 3, 6], n: ['Spanie na zajęciach', 'Sleeping in class'], s: [['Dzień dobry. Wyspany?', 'Good morning. Slept well?'], ['Tu się nie śpi.', 'No sleeping here.'], ['Proszę iść do domu się wyspać.', 'Go home and sleep.']] },
  wagary: { p: [2, 4, 8], n: ['Zajęcia trwają, a ciebie na nich nie ma', 'Skipping class'], s: [['Nie ma pan teraz zajęć?', 'Don’t you have a class now?'], ['Znowu na korytarzu? Zajęcia trwają.', 'In the corridor again? Class is on.'], ['Trzeci raz widzę tu pana w czasie zajęć.', 'That’s the third time I’ve seen you here during class.']] },
  biega: { p: [1, 2, 5], n: ['Bieganie po korytarzu', 'Running in the corridor'], s: [['Proszę nie biegać!', 'No running!'], ['Mówię przecież: nie biegać po korytarzu.', 'I said no running in the corridor.'], ['Zaraz ktoś przez pana wyląduje na schodach.', 'Someone will end up down the stairs because of you.']] },
  sciaga: { p: [6, 10, 15], n: ['Ściąganie', 'Cheating'], s: [['Proszę oddać kartkę.', 'Hand in your paper.'], ['Znowu? Kartka do mnie.', 'Again? Your paper, please.'], ['To już sprawa dla dziekana.', 'This is one for the dean.']] },
  rzuca: { p: [3, 8, 14], n: ['Rzucanie rzeczami', 'Throwing things'], s: [['Proszę nie rzucać!', 'No throwing!'], ['Czy pan ma pięć lat?', 'Are you five?'], ['Dość tego.', 'That’s enough.']] },
  kreda: { p: [1, 2, 4], n: ['Pisanie po tablicy bez pozwolenia', 'Writing on the board without permission'], s: [['Proszę zostawić tablicę.', 'Leave the board alone.'], ['Tablica jest dla prowadzących.', 'The board is for lecturers.'], ['Ile razy mam prosić?', 'How many times must I ask?']] },
  alarm: { p: [10, 15, 20], n: ['Fałszywy alarm', 'False alarm'], s: [['To pan włączył alarm? Bez powodu?', 'You set off the alarm? For no reason?'], ['Znowu alarm?!', 'The alarm again?!'], ['Koniec żartów.', 'The joke’s over.']] },
  niszczy: { p: [4, 8, 14], n: ['Niszczenie wydziału', 'Damaging the building'], s: [['Co pan wyprawia?!', 'What do you think you’re doing?!'], ['Znowu coś pan psuje?', 'Breaking things again?'], ['Tego już za wiele.', 'That’s the last straw.']] },
  halas: { p: [2, 4, 7], n: ['Hałas', 'Making noise'], s: [['To pan tak hałasuje?', 'Is that you making all that noise?'], ['Drugi raz tu przychodzę przez ten hałas.', 'That’s the second time I’ve come about the noise.'], ['Słychać pana na trzech piętrach.', 'You can be heard on three floors.']] },
  pianino: { p: [1, 2, 4], n: ['Gra na pianinie podczas zajęć', 'Playing the piano during classes'], s: [['Obok trwają zajęcia.', 'There’s a class next door.'], ['Pięknie, ale nie teraz.', 'Lovely, but not now.'], ['Zamykam to pianino.', 'I’m locking that piano.']] },
  lista: { p: [6, 8, 10], n: ['Brak odpowiedzi przy sprawdzaniu listy', 'Not answering the register'], s: [['', ''], ['', ''], ['', '']] },
  swiatlo: { p: [3, 5, 8], n: ['Zgaszenie światła na zajęciach', 'Switching the lights off in class'], s: [['', ''], ['', ''], ['', '']] },
};
const plec = (x) => P.fem ? [x[0].replaceAll('pan ', 'pani ').replaceAll('Pan ', 'Pani ').replace('Słychać pana', 'Słychać panią').replace('Wyspany', 'Wyspana').replace('widzę tu pana', 'widzę tu panią').replace('przez pana', 'przez panią'), x[1]] : x;
let cd = {};
/** punkty zachowania (100 na start tygodnia) i wpis w notatniku */
export function punkty(n, x = null) { G.pkt = clamp(G.pkt + n, 0, 150); if (x) { G.uwagi.push([S.dzien, S.t, x]); if (G.uwagi.length > 60) G.uwagi.shift(); ui.info([`${n > 0 ? '+' : '−'}${Math.abs(n)}: ${x[0]}`, `${n > 0 ? '+' : '−'}${Math.abs(n)}: ${x[1]}`], n < 0); D.play(n < 0 ? 'minus' : 'plus'); } }
const patrzNa = (a, s = 4) => { a.p.look = P.eye; a.patrz = s; if (!a.path) a.face = Math.atan2(P.x - a.p.x, P.z - a.p.z); };
export function dziekan(a, x, od = 1.6) { if (G.doDziekana) return; G.doDziekana = { why: x, t: S.t + 60 * 45 }; BRAK.setT(od, () => { const z = [`Proszę do dziekana. Powód: ${x[0].toLowerCase()}.`, `Go to the dean. Reason: ${x[1].toLowerCase()}.`]; if (a && !busy(a)) S.say(a, z, 3.5, 1); ui.info(z, true); }); }
/** osoba a zauważa czyn k */
export function uwaga(k, a) { const u = U[k]; if (!u || (cd[k] || 0) > S.t) return; cd[k] = S.t + ({ stoi: 45, wagary: 120, biega: 15 }[k] || 20); const o = G.razy[k] = (G.razy[k] || 0) + 1, n = Math.min(3, o) - 1; if (a) { patrzNa(a); S.say(a, plec(u.s[n]), 2.8, 1); rel(a, JA, -2 - n * 2); } punkty(-u.p[n], u.n); if (k === 'telefon' || k === 'je' || k === 'spi' || k === 'gada') { G.act = null; ui.rece(k); } if (n >= 2) dziekan(a, u.n); }
const oczy = (a) => a.role === 'wykladowca' || a.role === 'dziekan' || a.role === 'portier' ? 1 : a.role === 'dziekanat' || a.role === 'bibliotekarka' || a.role === 'doktorant' ? .5 : 0;
/** jak dobrze a widzi gracza, 0…1 */
export function widzi(a, far = 17) { const p = a.p; if (busy(a) || Math.abs(p.y - P.y) > 1.6 || p.pose === 'tablica' && !a.path) return 0; const dx = P.x - p.x, dz = P.z - p.z, d = hyp(dx, dz); if (d > far) return 0; const an = Math.abs(angle(p.yaw + (p.hy || 0), Math.atan2(dx, dz))), w = p.pose === 'dziennik' ? .45 : .96; if (an > w + (d < 1.6 ? .4 : 0) || !widno(levelOf(p.y), p.x, p.z, P.x, P.z, oczyA(a), P.eye.y - .1)) return 0; return (1 - an / (w + .7)) * (1 - d / far * .55) * (P.crouch > .5 ? .55 : 1); }
/** co gracz właśnie robi nie tak, i czy ktoś to widzi; podejrzliwość rośnie, zanim padnie uwaga */
export function pilnuj(dt, zaj) {
  if (S.alarm > 0) { G.podejrz = Math.max(0, G.podejrz - dt); return; } const L = [], tu = zaj && (zaj.wf ? WF.naTerenie(zaj, P) : P.room === zaj.r) && zaj.st === 'trwa', wolno = G.wolno > S.t || G.doDziekana;
  if (tu && !zaj.wf) { if (G.win === 'telefon' || G.foto) L.push(['telefon', 1]); if (G.act === 'je') L.push(['je', .8]); if (G.act === 'gada') L.push(['gada', .6]); if (G.act === 'spi') L.push(['spi', .5]); if (G.zerka > 0) L.push(['sciaga', 1.4]); if (!P.seat && !wolno && !gasi && S.t > (G.wszedl || 0) + 40 && !zaj.praca && !zaj.lista && zaj.r.kind !== 'lab') L.push(['stoi', .8]); }
  if (zaj && zaj.st === 'trwa' && !tu && !wolno && S.t > zaj.a + 420 && P.room && !P.room.out && !['wc', 'gab', 'piel', 'przeb'].includes(P.room.kind)) L.push(['wagary', .5]); if (P.run && P.sp > 3 && P.room?.kind === 'kor' && !(S.alarm > 0)) L.push(['biega', .8]);
  let b = 0, kto = null, co = null; if (L.length) for (const a of A) { const o = oczy(a); if (!o || a.away || hyp(a.p.x - P.x, a.p.z - P.z) > 18) continue; const s = widzi(a) * o; if (!s) continue; for (const [k, w] of L) if ((cd[k] || 0) < S.t && s * w > b) { b = s * w; kto = a; co = k; } }
  if (b > .02) { G.podejrz = Math.min(1, G.podejrz + dt * b * .85); if (G.podejrz >= 1) { G.podejrz = .2; uwaga(co, kto); } } else G.podejrz = Math.max(0, G.podejrz - dt * .3);
}
export const nowyDzien = () => { cd = {}; G.razy = {}; G.podejrz = 0; G.doDziekana = null; gasi = null; G.wolno = 0; };

/* ---------- światło zgaszone na zajęciach: prośba o zapalenie, a bez skutku prowadzący zapala sam i wysyła do dziekana ---------- */
let gasi = null; export const gasiTeraz = () => gasi; const POW = U.swiatlo.n;
export function zgaszone(r) { const z = Object.values(S.zajecia).find((x) => x.r === r && x.st === 'trwa'), T = z && by[z.w]; if (!z || busy(T) || T.room !== r || S.alarm > 0) return; z.swiatlo = (z.swiatlo || 0) + 1; if (!gasi) gasi = { z, r, T, st: 'slowa', t: 1 }; }
export function swiatlo(dt, pali, zapal) {
  if (!gasi) return; const g = gasi, { z, r, T } = g, on = pali(r); g.t -= dt; if (z.st !== 'trwa' || busy(T) || S.alarm > 0) { z.stop = false; gasi = null; return; } const mow = (x, s = 3) => { patrzNa(T); S.say(T, x, s, 1); }, wroc = (x) => { mow(x, 3.5); idz(T, r.speak[0], r.speak[1], pl(r)); g.st = 'wraca'; g.t = 14; };
  if (g.st === 'slowa' && g.t < 0) { if (on) { gasi = null; return; } z.stop = true; T.p.pose = 'gada'; if (z.swiatlo > 1) { mow(T.fem ? ['Drugi raz? Sama zapalę.', 'Again? I’ll do it myself.'] : ['Drugi raz? Sam zapalę.', 'Again? I’ll do it myself.'], 2.5); g.st = 'rusza'; g.t = 1.4; } else { mow(['Proszę natychmiast zapalić światło.', 'Turn the lights back on, right now.']); punkty(-U.swiatlo.p[0], POW); g.st = 'czeka'; g.t = 11; } }
  else if (g.st === 'czeka') { if (on) { wroc(['Dziękuję. Proszę usiąść.', 'Thank you. Sit down, please.']); G.wszedl = S.t; } else if (g.t < 0) { mow(T.fem ? ['Dobrze. Sama zapalę.', 'Fine. I’ll do it myself.'] : ['Dobrze. Sam zapalę.', 'Fine. I’ll do it myself.'], 2.5); g.st = 'rusza'; g.t = 1.2; } }
  else if (g.st === 'rusza' && g.t < 0) { const w = r.wlacznik; idz(T, w.x + (w.dx || 0) * .55, w.z + (w.dz || 0) * .55, pl(r), { v: 1.7 }); g.st = 'idzie'; g.t = 22; }
  else if (g.st === 'idzie' && (!T.path || g.t < 0)) { T.face = Math.atan2(-(r.wlacznik.dx || 0), -(r.wlacznik.dz || 0)); zapal(r); D.play('klik', T.p.x, T.p.y + 1.2, T.p.z); if (P.room === r) { dziekan(T, POW, 0); punkty(-U.swiatlo.p[1], null); wroc([`Proszę do dziekana. Powód: ${POW[0].toLowerCase()}.`, `Go to the dean. Reason: ${POW[1].toLowerCase()}.`]); } else wroc(['No. Wracamy do tematu.', 'Right. Back to the topic.']); }
  else if (g.st === 'wraca' && (!T.path || g.t < 0)) { T.path = null; T.face = r.speak[2]; T.p.pose = 'gada'; z.stop = false; z.nast = 1.5; gasi = null; }
}
void PI;
