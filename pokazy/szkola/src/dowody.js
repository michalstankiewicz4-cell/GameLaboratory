// Dowody, które przynosi gracz (właściciel, 2026-12-30): zdjęcia z telefonu pokazane policji i fałszywe tropy — guzik albo karta biblioteczna z cudzej kurtki,
// podłożone na miejscu zdarzenia. Policja traktuje je jak prawdziwe: wzywa osoby ze zdjęcia i właściciela rzeczy, a potem sprawdza, co mówią świadkowie.
import { hyp } from './rdzen.js';
import { levelOf } from './plan.js';
import { S, by, zdarzenie } from './ludnosc.js';
import { P, G } from './stan.js';
import { pol, hhmm } from './sledztwo.js';
import * as PR from './przesluchanie.js';
/* ---------- zdjęcie jako dowód ---------- */
const PRZED = 420, PO = 60, OBOK = 150, CZYNY = ['zabojstwo', 'pchniecie', 'wsyp', 'cios', 'strzal', 'ciecie'];
/** co dopisać do zdjęcia w chwili zrobienia: kto na nim jest, gdzie i czy ktoś właśnie coś robi ofierze */
export const opis = (L) => ({ nr: G.nr, r: P.room?.id || 'dwor', id: L.slice(0, 6).map((a) => a.id), cz: L.filter((a) => S.zdarzenia.some((o) => o.kto === a.id && CZYNY.includes(o.typ) && S.t - o.t < 12)).map((a) => a.id) });
/** policjant ogląda zdjęcie; zwraca, co mówi */
export function pokaz(z) {
  const s = pol.sprawa, obce = ['To nie ma związku ze sprawą.', 'That has nothing to do with this case.']; if (!s || z.nr !== G.nr || !Array.isArray(z.id) || z.d !== s.dzien || z.t > S.t) return obce;
  if (pol.foto.some((f) => f.t === z.t && f.d === z.d)) return ['To zdjęcie już mamy.', 'We already have that photo.']; const L = z.id.filter((id) => by[id] && id !== s.ofiara && !by[id].pol && !by[id].med), n = L.map((id) => by[id].name).join(', '), dt = z.t - s.t, tam = z.r === s.room.id, f = { t: z.t, d: z.d, typ: null, id: L, cz: [] };
  if (tam && dt > -PRZED && dt < PO) { pol.obecni.push({ kto: 'ja', sw: 'ja' }); if (!L.length) return ['Tu nikogo nie widać. Ale zapamiętam, kto robił to zdjęcie.', 'There’s nobody in it. But I’ll remember who took it.']; f.typ = 'miejsce'; f.cz = (z.cz || []).filter((id) => L.includes(id)); } else if (!tam && Math.abs(dt) < OBOK && L.length) f.typ = 'alibi'; else return obce;
  pol.foto.push(f); PR.wpis('zdjecie', [`Zdjęcie z ${hhmm(z.t)}, ${z.gdzie[0]}: ${n}.`, `Photo from ${hhmm(z.t)}, ${z.gdzie[1]}: ${n}.`]); if (f.typ === 'alibi') return [`O tej porze nie było ich na miejscu. To potwierdza alibi: ${n}.`, `They weren’t at the scene then. That confirms an alibi: ${n}.`]; for (const id of L) if (pol.st === 'pyta') PR.wezwij(id, 'zdjecie'); return f.cz.length ? [`To jest dowód. ${f.cz.map((id) => by[id].name).join(', ')}.`, `Now that is evidence. ${f.cz.map((id) => by[id].name).join(', ')}.`] : [`Miejsce się zgadza i godzina też. Wezwę: ${n}.`, `The place fits, and so does the time. I’ll call in ${n}.`];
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
  for (const id of new Set(pol.foto.filter((f) => f.typ === 'miejsce').flatMap((f) => f.id))) { const cz = pol.foto.some((f) => f.cz.includes(id)); add(id, cz ? 1.1 : .4, cz ? ['zdjęcie z chwili zdarzenia', 'a photo of the act itself'] : ['zdjęcie z miejsca zdarzenia', 'a photo from the scene']); } for (const id of new Set(pol.foto.filter((f) => f.typ === 'alibi').flatMap((f) => f.id))) add(id, -.6, ['alibi ze zdjęcia', 'a photo alibi']);
}
export const rano = () => { lezy.length = 0; };
