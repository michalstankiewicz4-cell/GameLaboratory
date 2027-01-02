// Rzeczy i to, co ludzie o nich pamiętają (właściciel, 2027-01-01). Każda rzecz ma tagi, a reakcja patrzy na tag, osobę i miejsce, nie na nazwę. Do tego drobne
// wspomnienia: kto co podniósł, trzymał albo odłożył i kto biegł. Na przesłuchaniu świadek mówi o nich tylko to, co sam widział.
import { hyp } from './rdzen.js';
import { P, G } from './stan.js';
import * as L from './ludnosc.js';
import { grupa } from './grupy.js';
import { przerwie } from './priorytety.js';
const { S, A, JA, by, busy, widzi, rel, setT, q } = L;
export const on = { info: () => {}, dziekan: () => {}, rewizja: () => {}, punkty: () => {} };
/** tagi: ostre, bron, ciezkie, ogien, wlamanie, trucizna, narzedzie, jedzenie, szkolne */
export const TAGI = { noz: ['ostre', 'bron'], wiatrowka: ['bron'], proca: ['bron'], mlotek: ['ciezkie', 'narzedzie'], lopata: ['ciezkie', 'narzedzie'], gasnica: ['ciezkie', 'gaszenie'], zapalki: ['ogien'], wytrych: ['wlamanie'], guma: ['zart'], cegla: ['ciezkie'], mebel: ['ciezkie', 'mebel'], kreda: ['szkolne'], gabka: ['szkolne'], papier: ['szkolne'], pilka: ['sport'], samolot: ['szkolne'], kulka: ['szkolne'], taca: ['jedzenie'], kanapka: ['jedzenie'], butelka: ['jedzenie'], jablko: ['jedzenie'], drozdzowka: ['jedzenie'], zelki: ['jedzenie'], fiolka: ['trucizna'], spray: ['farba'] };
export const tagi = (k) => TAGI[String(k).split(/[_:]/)[0]] || [], ma = (k, t) => tagi(k).includes(t);
/** nazwa w bierniku: „podniósł nóż” */
const CO = { noz: ['nóż', 'a knife'], wiatrowka: ['wiatrówkę', 'an air rifle'], proca: ['procę', 'a slingshot'], mlotek: ['młotek', 'a hammer'], lopata: ['łopatę', 'a spade'], gasnica: ['gaśnicę', 'a fire extinguisher'], zapalki: ['zapałki', 'matches'], wytrych: ['wytrych', 'a lockpick'], cegla: ['cegłę', 'a brick'], mebel: ['mebel', 'a piece of furniture'], fiolka: ['fiolkę', 'a vial'], spray: ['farbę w sprayu', 'a spray can'] };
export const nazwa = (k) => CO[String(k).split(/[_:]/)[0]] || ['coś', 'something'];
/** czy rzecz w ręku tej osoby zwraca uwagę: broń zawsze, a narzędzia tylko u kogoś, kto nimi nie pracuje */
export const razi = (k, a = null) => { const T = tagi(k); if (T.includes('bron') || T.includes('trucizna')) return true; if (a && ['dozorca', 'strazak', 'policja'].includes(a.role)) return false; return !(T.includes('gaszenie') && (S.alarm > 0)) && ['ciezkie', 'ogien', 'wlamanie'].some((t) => T.includes(t)) && !T.includes('mebel'); };

/* ---------- drobne wspomnienia ---------- */
const ILE = 40, kto = (id) => id === 'ja' ? { id: 'ja', name: P.name, fem: P.fem, p: P } : by[id];
/** kto to widzi, ten zapamiętuje: { co: 'podniosl' | 'trzyma' | 'odlozyl' | 'biegl', kto, rzecz, t, do, room }; zwraca świadków */
export function zauwaz(id, co, rzecz = null, r = co === 'biegl' ? 9 : 12) {
  const o = kto(id), p = o.p, room = id === 'ja' ? P.room : by[id].room, W = []; if (!room) return W;
  for (const a of A) { if (a.id === id || busy(a) || a.pol && co === 'biegl' || Math.abs(a.p.y - p.y) > 1.7 || hyp(a.p.x - p.x, a.p.z - p.z) > r || !widzi(a, p.x, p.z, p.y)) continue; W.push(a); const D = a.drob ||= [], m = D.findLast((w) => w.kto === id && w.co === co && w.rzecz === rzecz && w.dzien === S.dzien); if (m && S.t - m.do < 120 && m.room === room) { m.do = S.t; continue; } D.push({ co, kto: id, rzecz, t: S.t, do: S.t, dzien: S.dzien, room }); if (D.length > ILE) D.shift(); }
  return W;
}
const pan = (o, m, f) => o.fem ? f : m, hhmm = (s) => `${Math.floor(s / 3600)}:${String(Math.floor(s / 60) % 60).padStart(2, '0')}`;
export function zdanie(m) { const o = kto(m.kto), g = hhmm(m.t), r = m.room.name, x = m.rzecz && nazwa(m.rzecz); return { podniosl: () => [`O ${g} ${o.name} ${pan(o, 'podniósł', 'podniosła')} ${x[0]}. Miejsce: ${r[0].toLowerCase()}.`, `At ${g} ${o.name} picked up ${x[1]}. Place: ${r[1]}.`], trzyma: () => [`O ${g} ${o.name} ${pan(o, 'miał', 'miała')} w ręku ${x[0]}. Miejsce: ${r[0].toLowerCase()}.`, `At ${g} ${o.name} was holding ${x[1]}. Place: ${r[1]}.`], odlozyl: () => [`O ${g} ${o.name} ${pan(o, 'odłożył', 'odłożyła')} ${x[0]}. Miejsce: ${r[0].toLowerCase()}.`, `At ${g} ${o.name} put down ${x[1]}. Place: ${r[1]}.`], biegl: () => [`O ${g} ${o.name} ${pan(o, 'biegł', 'biegła')}. Miejsce: ${r[0].toLowerCase()}.`, `At ${g} ${o.name} was running. Place: ${r[1]}.`] }[m.co](); }
/** co z drobnych wspomnień osoby a pasuje do sprawy s: [{ m, w }], najważniejsze najpierw */
export function doSprawy(a, s) { const R = []; for (const m of a.drob || []) { if (m.dzien !== s.dzien || m.kto === s.ofiara || m.kto === a.id) continue; const dt = m.do < s.t ? s.t - m.do : m.t - s.t; if (m.co === 'biegl') { if (dt > 260 || Math.abs(m.room.lv - s.room.lv) > 1) continue; R.push({ m, w: m.t >= s.t - 20 && m.room === s.room ? .2 : .12 }); continue; } if (dt > 2400) continue; const ta = s.narz && m.rzecz === s.narz, pod = ta || s.typ === 'trucizna' && ma(m.rzecz, 'trucizna') || s.narz && ['ostre', 'ciezkie'].some((t) => ma(m.rzecz, t) && ma(s.narz, t)); if (!pod) continue; R.push({ m, w: (ta || s.typ === 'trucizna' ? .5 : .2) * (m.co === 'odlozyl' ? .8 : 1) }); } return R.sort((x, y) => y.w - x.w); }

/* ---------- reakcja na to, co ktoś trzyma ---------- */
const PO_CO = { ostre: [['Po co ci ten nóż? Odłóż go.', 'Why do you have that knife? Put it down.'], ['Odsuń się z tym nożem!', 'Get away from me with that knife!']], bron: [['Czy to jest broń? Odłóż to, proszę.', 'Is that a weapon? Put it down, please.'], ['Nie celuj w ludzi!', 'Don’t point that at people!']], ciezkie: [['Na co ci to? Remont robisz?', 'What’s that for? Doing some renovation?'], ['Tylko nikomu tym nie zrób krzywdy.', 'Just don’t hurt anyone with that.']], ogien: [['Tu nie wolno palić.', 'No smoking in here.'], ['Schowaj te zapałki.', 'Put those matches away.']], wlamanie: [['To jest wytrych?', 'Is that a lockpick?'], ['Zgubiłeś klucze?', 'Lost your keys?']] };
const ODLOZ = { ostre: ['Proszę natychmiast oddać ten nóż.', 'Hand over that knife immediately.'], bron: ['Proszę natychmiast oddać tę broń.', 'Hand over that weapon immediately.'], ciezkie: ['To jest sprzęt dozorcy. Proszę to odłożyć na miejsce.', 'That belongs to the caretaker. Put it back where it was.'], ogien: ['Zapałki proszę oddać.', 'Give me the matches.'], wlamanie: ['A to co? Wytrych? Proszę oddać.', 'What’s this? A lockpick? Hand it over.'] };
const glowny = (k) => ['ostre', 'bron', 'ciezkie', 'ogien', 'wlamanie'].find((t) => ma(k, t)), plec = (x) => P.fem ? [x[0].replace('Zgubiłeś', 'Zgubiłaś'), x[1]] : x;
let prosi = null; // pracownik, który każe oddać rzecz: { a, k, t }
function trzymaJa(k) {
  const W = zauwaz('ja', 'trzyma', k), g = glowny(k), blisko = W.filter((a) => hyp(a.p.x - P.x, a.p.z - P.z) < 5 && !a.cel?.zaj);
  for (const a of blisko) { const r = a.reakT ||= {}; if (r[g] > S.t) continue; r[g] = S.t + 240; if (grupa(a) !== 'student') { if (prosi || a.pol) continue; prosi = { a: a.id, k, t: S.t }; S.say(a, ODLOZ[g], 2.8, 1); a.face = a.path ? a.face : Math.atan2(P.x - a.p.x, P.z - a.p.z); on.info([`${a.name} każe ci oddać: ${nazwa(k)[0]}. Odłóż to [R] albo odejdź.`, `${a.name} tells you to hand over ${nazwa(k)[1]}. Put it down [R] or walk away.`], true); continue; }
    if (['ostre', 'bron'].includes(g) && (a.odw < .4 || P.sp > 3) && przerwie(a, 'ucieka')) { S.say(a, PO_CO[g][1], 2, 1); S.on.ucieczka?.(a, { x: P.x, y: P.y, z: P.z, typ: 'bron' }, ['{odsunął|odsunęła} się od kogoś z bronią', 'backed away from someone armed']); rel(a, JA, -10); } else if (q() < .6) { S.say(a, plec(PO_CO[g][0]), 2, 1); rel(a, JA, g === 'ciezkie' ? -1 : -5); } }
}
/** pracownik czeka kilkanaście sekund; gdy gracz odłoży, sprawa się kończy, a gdy dalej trzyma — dziekan, przy broni od razu */
function oddaj(k) { const o = prosi, a = by[o.a]; if (!a || busy(a)) { prosi = null; return; } if (k !== o.k) { prosi = null; S.say(a, ['Dziękuję.', 'Thank you.'], 1.6, 1); return; } if (S.t - o.t < 14) return; prosi = null; if (!widzi(a, P.x, P.z, P.y, true)) { (a.chowa ||= {})[k] = S.dzien; return; } on.dziekan(a, ma(k, 'bron') ? ['Chodzenie z bronią', 'Carrying a weapon'] : ['Zabieranie cudzego sprzętu', 'Taking equipment that isn’t yours']); }
/** kto z kadry widział, jak gracz coś zabiera, a teraz spotyka go z pustymi rękami, ten prosi o pokazanie plecaka: raz na rzecz */
function plecak() { for (const a of A) { if (busy(a) || a.pol || grupa(a) === 'student' || a.cel?.zaj || a.path && q() < .5 || Math.abs(a.p.y - P.y) > 1 || hyp(a.p.x - P.x, a.p.z - P.z) > 3.2 || !a.drob?.length) continue; const m = a.drob.findLast((w) => w.kto === 'ja' && w.dzien === S.dzien && ['podniosl', 'trzyma'].includes(w.co) && razi(w.rzecz) && G.tools.includes(w.rzecz) && S.t - w.do > 20 && !(a.pytal ||= new Set()).has(w.rzecz)); if (!m || !widzi(a, P.x, P.z, P.y)) continue; a.pytal.add(m.rzecz); on.rewizja(a, m.rzecz); return; } }

let t1 = 0, t2 = 0, byl = null;
export function krok(dt) {
  if ((t1 -= dt) > 0) return; t1 = .5; const k = G.hand?.k || G.tool; if (prosi) oddaj(k);
  /* podniesienie i odłożenie widać w chwili, gdy się dzieje */ if (k !== byl) { if (byl && !G.tools.includes(byl) && razi(byl)) zauwaz('ja', 'odlozyl', byl); if (k && razi(k)) zauwaz('ja', wzial === k ? 'podniosl' : 'trzyma', k); byl = k; wzial = null; }
  if ((t2 -= .5) > 0) return; t2 = 1.5; if (k && razi(k) && !G.win) trzymaJa(k); if (!k && !G.win && !G.doDziekana) plecak();
  if (S.alarm > 0) return; if (P.sp > 3 && P.room && !P.room.out && !['gim', 'silownia', 'basen'].includes(P.room.kind)) zauwaz('ja', 'biegl'); for (const a of A) if (!a.away && !busy(a) && !a.pol && !a.med && a.p.sp > 2.5 && a.room && !a.room.out && !['gim', 'silownia', 'basen'].includes(a.room.kind)) zauwaz(a.id, 'biegl');
}
let wzial = null; /** gracz właśnie wziął rzecz z jej miejsca */ export const wziete = (k) => { wzial = k; byl = null; };
export function rano() { prosi = null; byl = wzial = null; for (const a of A) { a.drob = null; a.reakT = null; a.pytal = null; a.chowa = null; } }
void setT;
