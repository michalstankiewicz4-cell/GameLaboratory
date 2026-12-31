// Reakcje, które widać (właściciel, 2026-12-30): radość i śmiech, panika i strach, złość. Każda ma animację, zmienia nastrój, a czasem także stosunek
// do osoby, która ją wywołała. Animacja nakłada się na to, co osoba robi (ludzie.js, p.emo), i nie przerywa jej zajęcia; ucieczka to już osobny cel.
import { S, A, by, busy, rel, nastroj, setT, widzi, q } from './ludnosc.js';
import { hyp } from './rdzen.js';
import { play } from './dzwiek.js';
import { waznosc, PRIO } from './priorytety.js';
/** rodzaj: animacja, czas, nastrój, jak często i o ile zmienia się stosunek do sprawcy, co osoba mówi */
const ROD = {
  smiech: { T: [2.4, 1.6], n: { r: .22, n: -.12, z: -.08 }, sz: .35, d: 4, usta: true, s: [['Ha, ha, ha!', 'Ha ha ha!'], ['Hi, hi! Nie mogę!', 'Hee hee! I can’t!'], ['Ha, ha! Widzieliście to?', 'Haha! Did you see that?']] },
  radosc: { T: [1.8, 1], n: { r: .25, n: -.1, s: -.05 }, sz: .45, d: 5, s: [['Super!', 'Great!'], ['No i świetnie!', 'Brilliant!'], ['Tak jest!', 'Yes!']] },
  panika: { T: [1.5, .8], n: { s: .25, n: .2, r: -.1 }, sz: .4, d: -8, s: [['O nie!', 'Oh no!'], ['Uciekajmy stąd!', 'Let’s get out of here!'], ['Co tu się dzieje?!', 'What is going on?!']] },
  zlosc: { T: [2, 1], n: { z: .25, r: -.15 }, sz: .4, d: -6, s: [['No nie, tego już za wiele!', 'That’s it, this is too much!'], ['Co za bezczelność!', 'What a nerve!'], ['Zaraz mnie coś trafi!', 'I’m going to lose it!']] },
};
export const NAZWA = { smiech: ['śmieje się', 'laughing'], radosc: ['cieszy się', 'delighted'], panika: ['w panice', 'panicking'], zlosc: ['zły', 'angry'] };
/* nikt nie śmieje się ani nie cieszy w alarmie, w ucieczce, w bójce, przy ratowaniu ani w silnym strachu */
const WESOLE = ['smiech', 'radosc'], zle = (a) => S.alarm > 0 || waznosc(a) >= PRIO.zeznaje || nastroj(a).s > .6;
/** kto przestaje się śmiać, zamyka usta, chyba że akurat mówi */
const zamknij = (a) => { if (a.p.emo && ROD[a.p.emo.k].usta && !(a.mowi > 0) && !a.cel?.zaj) a.p.mouth = 0; };
/** reakcja osoby a; kto — sprawca ('ja', id albo osoba), cicho — bez słów, pewna — także wtedy, gdy dopiero co reagowała */
export function reaguj(a, k, { kto = null, cicho = false, pewna = false } = {}) {
  const R = Object.hasOwn(ROD, k) ? ROD[k] : null; if (!R || busy(a) || a.med || a.pol || a.p.emo && !pewna || !pewna && a.emoT > S.t || WESOLE.includes(k) && zle(a)) return false; a.emoT = S.t + 20 + q() * 15; zamknij(a);
  a.p.emo = { k, t: 0, T: R.T[0] + q() * R.T[1] }; nastroj(a, R.n); const id = kto?.id || kto; if (id && id !== a.id && q() < R.sz) rel(a, id, R.d * (.6 + q() * .8));
  if (!cicho && q() < .7) S.say(a, q.pick(R.s), 1.4); else if (k === 'smiech') play(a.fem ? 'smiechK' : 'smiechM', a.p.x, a.p.y + 1.5, a.p.z); return true;
}
/** reakcja na to, co osoba zobaczyła: wa — waga zdarzenia w jej oczach (wagi.js) */
export function naZdarzenie(a, o, wa, zna) {
  if (!wa) return;
  if (o.ofiara === a.id && wa > -6) { if (o.typ !== 'klotnia') reaguj(a, wa > 0 ? 'radosc' : 'zlosc', { kto: zna ? o.kto : null, cicho: true }); return; } if (a.cel?.zaj && o.room !== a.room) return; const kto = zna ? o.kto : null;
  if (o.typ === 'poslizg') { const r = a.rel[o.ofiara] || 0; if (r < 45 && q() < .3 + (r < -20 ? .35 : 0) + a.plot * .25 && reaguj(a, 'smiech', { cicho: q() < .5 })) { const w = by[o.ofiara]; if (w) (w.smieli ||= []).push(a.id); } return; }
  if (wa <= -6) { if (q() < .75) reaguj(a, 'panika', { kto, cicho: true }); return; }
  if (wa <= -2.5) { const obch = a.role !== 'student' || (a.rel[o.ofiara] || 0) > 25; if (q() < (obch ? .7 : .2) + a.agr * .25) reaguj(a, 'zlosc', { kto, cicho: true }); return; }
  if (wa >= 1 && q() < .25 + wa * .09) reaguj(a, 'radosc', { kto, cicho: q() < .5 });
}
/** kto wstał po poślizgnięciu, ma pretensje do tych, którzy się śmiali */
export function wstal(a) { const L = a.smieli; if (!L) return; a.smieli = null; const b = by[q.pick(L)]; if (!b || busy(b)) return; setT(2.6, () => { if (busy(a)) return; for (const id of L) if (q() < .5) rel(a, id, -7); const cel = a.p.look = { x: b.p.x, y: b.p.y + 1.6, z: b.p.z }; reaguj(a, 'zlosc', { cicho: true, pewna: true }); S.say(a, ['Bardzo śmieszne.', 'Very funny.'], 2); setT(2.5, () => { if (a.p.look === cel) a.p.look = null; }); }); }
/** śmiech bywa zaraźliwy: najbliżsi, którzy to widzą, czasem też się śmieją */
export function zarazliwy(a) { for (const b of A) if (b !== a && !busy(b) && hyp(b.p.x - a.p.x, b.p.z - a.p.z) < 2.6 && Math.abs(b.p.y - a.p.y) < 1 && q() < .4 && widzi(b, a.p.x, a.p.z, a.p.y)) setT(.4 + q(), () => { if (!busy(a) && a.p.emo?.k === 'smiech' && Math.abs(b.p.y - a.p.y) < 1 && hyp(b.p.x - a.p.x, b.p.z - a.p.z) < 3.2 && widzi(b, a.p.x, a.p.z, a.p.y)) reaguj(b, 'smiech', { kto: a, cicho: true }); }); }
export function krok(dt) { for (const a of A) { const e = a.p.emo; if (!e) continue; e.t += dt; if (e.t > e.T || busy(a)) { zamknij(a); a.p.emo = null; } else if (ROD[e.k].usta) a.p.mouth = 1; } }
