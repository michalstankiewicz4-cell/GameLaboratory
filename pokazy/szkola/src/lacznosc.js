// Łączność (właściciel, 2027-01-01): każdy ma telefon, ale żadna wiadomość nie rozchodzi się sama. Kto coś wie, musi to powiedzieć, napisać albo przeczytać.
// Kadra dzwoni do kadry. Studenci i kadra nie mają do siebie numerów, więc rozmawiają tylko osobiście. Studenci piszą do siebie dopiero wtedy, gdy obie strony się
// lubią (PROG). Na numer alarmowy może zadzwonić każdy, a służby mogą zadzwonić do każdego.
import { S, A, by, busy, cel, setT, q, RATE, JA } from './ludnosc.js';
import { grupa } from './grupy.js';
import { waznosc, przerwie } from './priorytety.js';
/** od jakiego stosunku (w obie strony) studenci mają swoje numery */
export const PROG = 20;
const lubi = (a, b) => Math.min(a.rel[b.id] || 0, b.rel[a.id] || 0);
/** czy a może zadzwonić albo napisać do b */
export function moze(a, b) { if (a === b || b.dead || b.jail) return false; const x = grupa(a), y = grupa(b); if (x === 'funkcjonariusz' || y === 'funkcjonariusz') return true; if ((x === 'student') !== (y === 'student')) return false; return x !== 'student' || lubi(a, b) >= PROG; }
/** czy osoba odbierze teraz telefon: nie w trakcie prowadzenia zajęć, nie nieprzytomna i nie w czymś ważniejszym niż rozmowa */
export const odbierze = (b) => !busy(b) && !b.p.rag && !b.cel?.zaj && waznosc(b) < 70;
/** a dzwoni do b i mówi x; po odebraniu b odpowiada odp, a wtedy dzieje się f. false, gdy nie ma numeru albo nikt nie odbierze */
export function zadzwon(a, b, { k = 'zglasza', why, x, odp, f, dur = 8, pr }) {
  if (!moze(a, b) || !odbierze(b)) return false; cel(a, k, why, [{ dur, pose: 'telStoi', prop: 'telefon', f: (o) => S.say(o, x, 2.2, 1) }], pr ? { pr } : {}); b.held = Math.max(b.held || 0, 0);
  setT(Math.max(1, dur - 3) / RATE, () => { if (busy(b) || b.p.rag || busy(a)) return; if (odp) S.say(b, odp, 1.6, 1); f?.(b); }); return true;
}

/* ---------- wiadomości: kto co wie ---------- */
/** dzisiejsze wiadomości { id, typ, o, txt, t, sal } — typ: smierc, wypadek, areszt, odwolane */
export const wiesci = []; let nr = 0; export const on = { wie: () => {}, ja: () => {}, jaZna: () => true };
/** nowa wiadomość; ta sama (typ i osoba) powstaje raz */
export function wiesc(typ, o, txt, x = {}) { let n = wiesci.find((w) => w.typ === typ && w.o === o); if (!n) { n = { id: ++nr, typ, o, txt, t: S.t, sal: new Set(), ...x }; wiesci.push(n); } return n; }
export const zna = (a, n) => !!a.zn?.has(n.id);
/** osoba dowiaduje się: od tej chwili o tym wie i może powiedzieć dalej */
export function dowiedz(a, n, jak = 'na miejscu') { if (!n || a.dead || a.med || zna(a, n)) return false; (a.zn ||= new Set()).add(n.id); (n.drogi ||= []).push([a.id, jak, Math.round(S.t)]); a.smsT = Math.max(a.smsT || 0, S.t + 15 + q() * 60); on.wie(a, n); return true; }
/** wszyscy, którzy to słyszą: w tym samym pomieszczeniu albo do r metrów na tym piętrze */
export function slysza(p, room, n, r = 10) { for (const b of A) if (!busy(b) && Math.abs(b.p.y - p.y) < 1.7 && (b.room === room && !['kor', 'dwor', 'hol'].includes(room?.kind) || Math.hypot(b.p.x - p.x, b.p.z - p.z) < (b.room === room ? r : r * .35))) dowiedz(b, n, 'słyszy'); }
/** czy osoba a wie o kimś wiadomość danego typu */
export const wieO = (a, typ, o) => { const n = wiesci.find((w) => w.typ === typ && w.o === o); return !!n && zna(a, n); };
/** w rozmowie najpierw padają wiadomości, których rozmówca nie zna */
S.on.wiesc = (a, b) => { const n = wiesci.findLast((w) => zna(a, w) && !zna(b, w)); if (!n) return false; S.say(a, n.txt, 3); dowiedz(b, n, `rozmowa: ${a.id}`); return true; };
/** do kogo napisać: pracownik najpierw do dziekanatu, student do tych, których najbardziej lubi */
function adresat(a, n) { const st = grupa(a) === 'student'; if (!st) { const d = ['borsuk', 'grazyna', 'ela', 'zdzislaw'].map((id) => by[id]).find((b) => b && b !== a && moze(a, b) && !zna(b, n) && !busy(b)); if (d) return d; } const L = A.filter((b) => !b.pol && moze(a, b) && !zna(b, n) && !(b.ko > 0)).sort((x, y) => lubi(a, y) - lubi(a, x)); if (st && (a.rel.ja || 0) >= PROG && !on.jaZna(n) && (!L.length || q() < .4)) return JA; return L[Math.floor(q() * Math.min(3, L.length))] || null; }
let zT = 0;
export function krok(dt) {
  if ((zT -= dt) > 0) return; zT = 1; if (!wiesci.length) return;
  for (const n of wiesci) {
    // prowadzący mówi całej sali
    for (const k in S.zajecia) { const z = S.zajecia[k], T = by[z.w]; if (z.st !== 'trwa' || n.sal.has(z) || z.lista || z.kolok || !zna(T, n) || busy(T) || T.cel?.zaj !== z || T.path) continue; n.sal.add(z); S.say(T, n.txt, 2.6, z); z.nast = Math.max(z.nast || 0, 7); for (const b of z.kto) if (b.cel?.zaj === z && b.step?.jest) dowiedz(b, n, `na zajęciach: ${T.id}`); on.ja(n, T, z); }
  }
  // kto ma chwilę, pisze do jednej osoby naraz; w trakcie zajęć piszą studenci, prowadzący nie
  for (const a of A) { if (!a.zn?.size || a.smsT > S.t || busy(a) || a.pol || a.p.rag || a.cel?.zaj && !a.gr || waznosc(a) >= 60) continue; const n = wiesci.findLast((w) => zna(a, w) && !(a.pisal?.has(w.id) && a.pisal.get(w.id) >= 4)); if (!n) continue; const b = adresat(a, n); a.smsT = S.t + 80 + q() * 160; if (!b) { (a.pisal ||= new Map()).set(n.id, 4); continue; } (a.pisal ||= new Map()).set(n.id, (a.pisal.get(n.id) || 0) + 1); if (!a.path && !a.seat && !a.cel?.zaj && a.p.pose === 'stoi') { a.p.pose = 'telStoi'; a.p.prop = 'telefon'; } setT((8 + q() * 40) / RATE, () => b === JA ? on.ja(n, a) : !b.dead && !(b.ko > 0) && dowiedz(b, n, `SMS: ${a.id}`)); }
}
/** do rana wszyscy już wszystko wiedzą, a nowy dzień zaczyna się bez wiadomości w obiegu */
export function rano() { wiesci.length = 0; for (const a of A) { a.zn = null; a.pisal = null; a.smsT = 0; } }
export { przerwie };
