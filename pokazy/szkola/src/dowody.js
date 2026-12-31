// Dowody, które przynosi gracz (właściciel, 2026-12-30): zdjęcia z telefonu pokazane policji i fałszywe tropy — guzik albo karta biblioteczna z cudzej kurtki,
// podłożone na miejscu zdarzenia. Policja traktuje je jak prawdziwe: wzywa osoby ze zdjęcia i właściciela rzeczy, a potem sprawdza, co mówią świadkowie.
import { hyp } from './rdzen.js';
import { H, levelOf } from './plan.js';
import { S, by, zdarzenie } from './ludnosc.js';
import { P, G } from './stan.js';
import { pol, hhmm } from './sledztwo.js';
import * as PR from './przesluchanie.js';
/* ---------- zdjęcie jako dowód ---------- */
const PRZED = 420, PO = 60, OBOK = 150, CZYNY = ['zabojstwo', 'pchniecie', 'wsyp', 'cios', 'strzal', 'ciecie'];
/** co dopisać do zdjęcia w chwili zrobienia: kto na nim jest, gdzie i czy ktoś właśnie coś robi ofierze */
export const opis = (L) => ({ nr: G.nr, r: P.room?.id || 'dwor', m: [P.x, P.y, P.z].map((v) => Math.round(v * 10) / 10), id: L.slice(0, 6).map((a) => a.id), cz: L.flatMap((a) => S.zdarzenia.filter((o) => o.kto === a.id && CZYNY.includes(o.typ) && o.dzien === S.dzien && S.t >= o.t && S.t - o.t < 3 && hyp(o.x - a.p.x, o.z - a.p.z) < 6 && Math.abs(o.y - a.p.y) < 3).map((o) => ({ id: a.id, typ: o.typ, of: o.ofiara || null, r: o.room.id, t: o.t }))) });
/** czy czyn ze zdjęcia należy do tej sprawy: ta sama ofiara, coś wsypanego przy otruciu albo to samo miejsce i chwila */
const tenCzyn = (c, s) => c.of ? c.of === s.ofiara : c.typ === 'wsyp' ? s.typ === 'trucizna' && s.t - c.t > -5 && s.t - c.t < 2400 : c.r === s.room.id && Math.abs(c.t - s.t) < 120;
/** ile sekund trzeba, żeby dobiec z miejsca zdjęcia na miejsce zdarzenia */
const dobieg = (m, s) => (hyp(m[0] - s.x, m[2] - s.z) * 1.25 + Math.abs(m[1] - s.y) / H * 13) / 3.6;
/** policja przyjmuje zdjęcia, dopóki trwają przesłuchania */
export const przyjmuje = () => !!pol.sprawa && ['jedzie', 'idzie', 'ogledziny', 'pyta'].includes(pol.st);
/** policjant ogląda zdjęcie; zwraca, co mówi */
export function pokaz(z) {
  const s = pol.sprawa, obce = ['To nie ma związku ze sprawą.', 'That has nothing to do with this case.']; if (s && !przyjmuje()) return ['Za późno. Przesłuchania się skończyły.', 'Too late. The questioning is over.']; if (!s || z.nr !== G.nr || !Array.isArray(z.id) || z.d !== s.dzien || z.t > S.t) return obce;
  if (pol.foto.some((f) => f.t === z.t && f.d === z.d)) return ['To zdjęcie już mamy.', 'We already have that photo.']; const L = z.id.filter((id) => by[id] && id !== s.ofiara && !by[id].pol && !by[id].med), n = L.map((id) => by[id].name).join(', '), dt = z.t - s.t, tam = z.r === s.room.id, cz = [...new Set((Array.isArray(z.cz) ? z.cz : []).filter((c) => c && L.includes(c.id) && tenCzyn(c, s)).map((c) => c.id))], f = { t: z.t, d: z.d, typ: null, id: L, cz, sila: 1 };
  if (cz.length || tam && dt > -PRZED && dt < PO) { pol.obecni.push({ kto: 'ja', sw: 'ja' }); if (!L.length) { f.typ = 'puste'; pol.foto.push(f); return ['Tu nikogo nie widać. Ale zapamiętam, kto robił to zdjęcie.', 'There’s nobody in it. But I’ll remember who took it.']; } f.typ = 'miejsce'; } else if (!tam && Math.abs(dt) < OBOK && L.length) { f.typ = 'alibi'; /* pewne tylko wtedy, gdy nie dało się zdążyć na miejsce; inaczej słabnie z czasem */ if (!Array.isArray(z.m) || Math.abs(dt) > dobieg(z.m, s)) f.sila = .35 * (1 - Math.abs(dt) / OBOK); } else return obce;
  pol.foto.push(f); PR.wpis('zdjecie', [`Zdjęcie z ${hhmm(z.t)}, ${z.gdzie[0]}: ${n}.`, `Photo from ${hhmm(z.t)}, ${z.gdzie[1]}: ${n}.`]); if (f.typ === 'alibi') return f.sila < 1 ? [`Zapisuję, gdzie to było o ${hhmm(z.t)}: ${n}. Dało się jednak stamtąd zdążyć na miejsce, więc to słabe alibi.`, `Noted, that’s where they were at ${hhmm(z.t)}: ${n}. They could still have reached the scene, so it’s a weak alibi.`] : [`O tej porze nie było ich na miejscu. To potwierdza alibi: ${n}.`, `They weren’t at the scene then. That confirms an alibi: ${n}.`]; for (const id of L) if (pol.st === 'pyta') PR.wezwij(id, 'zdjecie'); return f.cz.length ? [`To jest dowód. ${f.cz.map((id) => by[id].name).join(', ')}.`, `Now that is evidence. ${f.cz.map((id) => by[id].name).join(', ')}.`] : [`Miejsce się zgadza i godzina też. Wezwę: ${n}.`, `The place fits, and so does the time. I’ll call in ${n}.`];
}
/* ---------- fałszywy trop ---------- */
export const FANT = { guzik: { n: ['Guzik od kurtki', 'Coat button'], w: .45, co: (a) => [`guzik od kurtki, właściciel: ${a.name}`, `a button from ${a.name}’s coat`] }, karta: { n: ['Karta biblioteczna', 'Library card'], w: .55, co: (a) => [`karta biblioteczna: ${a.name}`, `${a.name}’s library card`] } };
export const lezy = []; // podłożone rzeczy { co, id, x, y, z }
/** wyjęte z cudzej kurtki */
export const wez = (co, k) => { (k.brak ||= []).push(co); G.fanty.push({ co, id: k.id }); };
/** kładzie rzecz pół metra przed graczem */
export function podloz(i) { const f = G.fanty.splice(i, 1)[0]; if (!f) return null; lezy.push({ ...f, x: P.x + Math.sin(P.yaw) * .5, y: P.y, z: P.z + Math.cos(P.yaw) * .5 }); return zdarzenie({ typ: 'falszywy', kto: 'ja', x: P.x, y: P.y, z: P.z, wyglad: P.rys }); }
export const podnies = (o) => { const i = lezy.indexOf(o); if (i >= 0) { lezy.splice(i, 1); G.fanty.push({ co: o.co, id: o.id }); } };
/** oględziny: policja zbiera to, co leży do 5 m od miejsca zdarzenia, i ustala właściciela */
export function ogledziny(s) { for (let i = lezy.length - 1; i >= 0; i--) { const o = lezy[i]; if (levelOf(o.y + .1) !== levelOf(s.y + .1) || hyp(o.x - s.x, o.z - s.z) > 5) continue; lezy.splice(i, 1); if (!by[o.id] || pol.slady.some((x) => x.co === o.co && x.id === o.id)) continue; pol.slady.push({ co: o.co, id: o.id }); const c = FANT[o.co].co(by[o.id]); PR.wpis('slad', [`Zabezpieczono: ${c[0]}.`, `Secured: ${c[1]}.`]); } }
/** wezwania z tego, co zebrano, zanim zaczęły się przesłuchania */
export function wezwania() { for (const o of pol.slady) PR.wezwij(o.id, 'slad'); for (const f of pol.foto) if (f.typ === 'miejsce') for (const id of f.id) PR.wezwij(id, 'zdjecie'); }
/** kto grzebał w kurtce tej osoby: tylko jeśli sama to widziała */
export const ktoGrzebal = (x) => [...x.mem].reverse().find((m) => ['kradziez', 'psucie', 'podrzut'].includes(m.typ) && m.ofiara === x.id && m.kto)?.kto || null;
/** dokładane do obciążenia */
export function waga(add) {
  for (const o of pol.slady) { const z = pol.zwrot.find((w) => w.id === o.id); if (z) add(z.kto, .45, ['podkładanie śladów', 'planting evidence'], z.id); else add(o.id, FANT[o.co].w, ['jego rzecz na miejscu zdarzenia'.replace('jego', by[o.id].fem ? 'jej' : 'jego'), 'their belongings at the scene']); }
  for (const id of new Set(pol.foto.filter((f) => f.typ === 'miejsce').flatMap((f) => f.id))) { const cz = pol.foto.some((f) => f.cz.includes(id)); add(id, cz ? 1.1 : .4, cz ? ['zdjęcie z chwili zdarzenia', 'a photo of the act itself'] : ['zdjęcie z miejsca zdarzenia', 'a photo from the scene']); } const AL = {}; for (const f of pol.foto) if (f.typ === 'alibi') for (const id of f.id) AL[id] = Math.max(AL[id] || 0, f.sila); for (const id in AL) if (!pol.foto.some((f) => f.cz.includes(id))) add(id, -.6 * AL[id], ['alibi ze zdjęcia', 'a photo alibi']); /* kto jest na zdjęciu samego czynu, temu inne zdjęcie nie pomoże */
}
export const rano = () => { lezy.length = 0; };
