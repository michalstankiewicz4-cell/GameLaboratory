// Naprawy (właściciel, 2027-01-01): ktoś musi posprzątać po zniszczeniach. Pan Henryk podnosi przewrócone meble, przynosi nowe w miejsce zniszczonych, wstawia
// szyby i drzwi, muruje dziury, wiesza plakaty, wymienia spalone dywany i zasypuje dołki. Pani Danuta zamiata gruz, odstawia krzesła i wietrzy po pożarze.
// Wiedzą tylko o salach, w których sami byli albo o których ktoś im powiedział: nauczyciel i obsługa dzwonią, a student mówi komuś z kadry. Gdy jednego z nich nie ma, drugie robi wszystko.
import { hyp } from './rdzen.js';
import { S, A, by, busy, zajeta, cel, wolnoStac } from './ludnosc.js';
import * as STY from './styk.js';
import { P } from './stan.js';
import { ROOMS, BY, H, DOORS, roomAt, levelOf, freeSpot } from './plan.js';
import { ITEMS, PANES, WALLS, SIGNS, DYWANY, otworzOkno } from './budynek.js';
import { grupa } from './grupy.js';
import { waznosc, przerwie } from './priorytety.js';
import { zadzwon } from './lacznosc.js';
import { obok } from './sluzby.js';
import * as K from './sledztwo.js';
import * as Z from './zniszczenia.js';
import * as SK from './szkody.js';
import * as DM from './dym.js';
import * as DV from './dywany.js';
import * as D from './dzwiek.js';
import * as SP from './spray.js';
import * as PR from './prad.js';
const NAZWY = { desk: ['ławkę', 'a desk'], chair: ['krzesło', 'a chair'], table: ['stół', 'a table'], stool: ['stołek', 'a stool'], pc: ['komputer', 'a computer'], locker: ['szafkę', 'a locker'], shelf: ['regał', 'a bookcase'], cabinet: ['szafę', 'a cabinet'], tdesk: ['biurko', 'a desk'], bench: ['ławkę', 'a bench'], pot: ['kwiat w doniczce', 'a potted plant'], toilet: ['muszlę', 'a toilet'], sink: ['umywalkę', 'a washbasin'], hanger: ['wieszak', 'a coat rack'], kosz: ['kosz', 'a bin'], regal: ['regał', 'a bookcase'], sofa: ['kanapę', 'a sofa'], arm: ['fotel', 'an armchair'], stolik: ['stolik', 'a coffee table'], lampka: ['lampkę', 'a lamp'] };
/* czas w sekundach gry */
const CZAS = { podnosi: 40, nowy: 30, maly: 8, farba: 1.6, bezp: 7, kabel: 75, szyba: 90, drzwi: 120, mur: 60, szyld: 15, dywan: 60, gruz: 9, dolek: 40, okno: 4, poNowe: 14 };
const pokojMebla = new Map(), pokoj = (o) => { let r = pokojMebla.get(o); if (!r) { const s = SK.poczatek(o) || o; r = roomAt(s.x, s.z, s.y + .3); pokojMebla.set(o, r); } return r; };
const wietrzone = new Map(), znane = new Set(), powiedziane = new Map();
const stoiKtos = (b, lv) => [P, ...A.filter((a) => !a.away).map((a) => a.p)].some((p) => levelOf(p.y) === lv && p.x > b[0] - .3 && p.x < b[3] + .3 && p.z > b[2] - .3 && p.z < b[5] + .3);

/* sale z komputerami: tam brak prądu w gniazdkach widać od razu */
let zPc = null; const komputery = () => zPc ||= new Set(ITEMS.filter((o) => o.kind === 'pc').map((o) => roomAt(o.x, o.z, o.y + 1)));
/** co jest do zrobienia i gdzie: [{ r, h — dla kogo ('H' albo 'D'), w — kolejność, x, y, z, why, nowe, dur, pose, prop, f(część 0…1), ile — na ile części }] */
function lista() {
  const L = [], dodaj = (r, o) => { if (r) L.push({ r, ile: 1, pose: 'pcha', w: 5, ...o }); }, wnetrze = (...R) => R.find((r) => r && !r.out);
  for (const o of ITEMS) { if (!SK.mebel(o) || o.lot || o.fire) continue; const s = SK.poczatek(o), n = NAZWY[o.kind]; if (!s || !n) continue; const baza = { x: s.x, y: s.y, z: s.z, box: s.box, lv: s.lv, dz: ['deska', .6], f: () => SK.postaw(o) };
    if (o.dead) dodaj(pokoj(o), { ...baza, h: 'H', w: 6, nowe: true, dur: CZAS.nowy, why: [`wstawia ${n[0]} w miejsce rozbitego mebla`, `is putting in ${n[1]} to replace a broken one`] }); else if (o.lezy) dodaj(pokoj(o), { ...baza, x: o.x, z: o.z, h: 'H', w: 2, dur: CZAS.podnosi, why: [`podnosi ${n[0]}`, `is lifting up ${n[1]}`] }); else if (SK.przypalony(o)) dodaj(pokoj(o), { ...baza, h: 'H', w: 8, nowe: true, dur: CZAS.nowy, why: [`wymienia nadpalony mebel na ${n[0]}`, `is replacing scorched furniture with ${n[1]}`] }); else if (SK.ruszony(o)) dodaj(pokoj(o), { ...baza, h: 'D', w: 7, dur: CZAS.maly, why: [`odstawia ${n[0]} na miejsce`, `is putting ${n[1]} back`] }); }
  /* gruz: kupkami po ok. 2 m */
  { const M = new Map(); for (const o of Z.odlamki()) { const r = roomAt(o.x, o.z, o.y); if (r.out && !r.roof) continue; const k = `${r.id}|${Math.floor(o.x / 2)}|${Math.floor(o.z / 2)}|${levelOf(o.y)}`; if (!M.has(k)) M.set(k, { r, L: [] }); M.get(k).L.push(o); }
    for (const { r, L: G } of M.values()) { const x = G.reduce((s, o) => s + o.x, 0) / G.length, z = G.reduce((s, o) => s + o.z, 0) / G.length, ile = Math.min(5, Math.ceil(G.length / 8)); dodaj(r, { h: 'D', w: 3, x, y: r.y, z, pose: 'mop', prop: 'mop', dur: CZAS.gruz * ile, ile, dz: ['papier', .4], f: (k) => Z.zamiec(G.slice(0, Math.ceil(G.length * k))), why: ['zamiata gruz i odłamki', 'is sweeping up debris'] }); } }
  /* prąd: kto siedzi po ciemku, ten to zgłasza, a praca jest przy rozdzielni albo przy kablu */
  for (const r of ROOMS) if (!r.out) for (const u of PR.usterki(r, S.on.chceSwiatla?.(r), komputery().has(r))) dodaj(r, { h: 'H', x: u.x, y: u.y, z: u.z, gdzie: u.r, pose: 'tablica', ...(u.co === 'kabel' ? { w: 1, nowe: true, dur: CZAS.kabel, dz: ['klik', .6], f: () => PR.napraw(u.id), why: ['naprawia przecięty kabel', 'is repairing a cut cable'] } : { w: 2, dur: CZAS.bezp, dz: ['klik', .8], f: () => PR.wlacz(u.id, true), why: ['włącza bezpiecznik', 'is resetting a breaker'] }) });
  /* farba ze sprayu: po kawałku ściany, mebla albo podłogi szerokim na ok. 1,2 m */
  { const M = new Map(); for (const p of SP.plamy) { const r = roomAt(p.x + p.n[0] * .3, p.z + p.n[2] * .3, p.y + .05), s = Math.abs(p.n[1]) > .7 ? 'y' : Math.abs(p.n[0]) > Math.abs(p.n[2]) ? 'x' + Math.sign(p.n[0]) : 'z' + Math.sign(p.n[2]), k = `${r?.id}|${s}|${Math.floor(p.x / 1.2)}|${Math.floor(p.z / 1.2)}|${levelOf(p.y)}`; if (!M.has(k)) M.set(k, { r, s, L: [] }); M.get(k).L.push(p); }
    for (const { r, s, L: G } of M.values()) { const sr = (k) => G.reduce((a, p) => a + p[k], 0) / G.length, podl = s === 'y' && sr('y') < (r?.y || 0) + .2, ile = Math.min(4, Math.ceil(G.length / 12)); dodaj(r, { h: 'D', w: 4, x: sr('x'), y: r?.y, z: sr('z'), pose: podl ? 'mop' : 'tablica', ...(podl && { prop: 'mop' }), dur: Math.min(70, 6 + G.length * CZAS.farba), ile, dz: ['papier', .4], f: (k) => SP.zmyj(G.slice(0, Math.ceil(G.length * k))), why: ['zmywa farbę ze sprayu', 'is scrubbing off spray paint'] }); } }
  for (const p of PANES) if (p.hp <= 0) dodaj(p.r, { h: 'H', w: 4, x: p.x, y: p.r.y, z: p.z, pose: 'tablica', nowe: true, dur: CZAS.szyba, dz: ['szyba', .15], f: () => Z.wstawSzybe(p), why: ['wstawia szybę', 'is fitting a new window pane'] });
  for (const d of DOORS) if (d.broken) dodaj(wnetrze(d.b, d.a), { h: 'H', w: 4, x: d.x, y: d.y, z: d.z, nowe: true, dur: CZAS.drzwi, dz: ['deska', .6], box: [d.x - .5, d.y, d.z - .5, d.x + .5, d.y + 2, d.z + .5], lv: d.lv, f: () => Z.wstawDrzwi(d), why: ['wstawia nowe drzwi', 'is hanging a new door'] });
  for (const s of SIGNS) if (s.dead) dodaj(roomAt(s.x + Math.sin(s.ry) * .3, s.z + Math.cos(s.ry) * .3, s.y - 1), { h: 'H', w: 9, x: s.x, y: s.y - 1.5, z: s.z, pose: 'tablica', dur: CZAS.szyld, dz: ['papier', .5], f: () => Z.powies(s), why: ['wiesza nową tablicę', 'is putting up a new sign'] });
  for (const w of WALLS) { if (!w.cells) continue; const G = w.cells.filter((c) => c.s === 2 || c.f[0] || c.f[1]); if (!G.length) continue; const a = G.reduce((s, c) => s + (w.A[c.i] + w.A[c.i + 1]) / 2, 0) / G.length, X = w.ax === 'x', r = wnetrze(w.ra, w.rb), s = r === w.ra ? -1 : 1; dodaj(r, { h: 'H', w: 7, x: X ? a : w.c + s * .5, y: r?.y, z: X ? w.c + s * .5 : a, pose: 'tablica', nowe: true, dur: CZAS.mur * Math.min(4, 1 + Math.floor(G.length / 40)), ile: 4, dz: ['gruz', .4], f: (k) => Z.zamuruj(w, k), why: w.dziura > .01 ? ['zamurowuje dziurę w ścianie', 'is bricking up a hole in the wall'] : ['kładzie nowy tynk', 'is replastering the wall'] }); }
  for (const d of DYWANY) if (DV.spalony(d) > .02 && !d.pola.some((p) => p.fire)) { const x = (d.x0 + d.x1) / 2, z = (d.z0 + d.z1) / 2; dodaj(roomAt(x, z, d.y + .3), { h: 'H', w: 8, x: d.x0 - .2, y: d.y, z, pose: 'brzuch', nowe: true, dur: CZAS.dywan, dz: ['papier', .6], f: () => DV.nowy(d), why: ['kładzie nowy dywan', 'is laying a new carpet'] }); }
  { const T = Z.dolki(); if (T.length) { const [x, z] = Z.dolek(T[0][0]); dodaj(BY.dwor, { h: 'H', w: 9, x, y: 0, z, pose: 'mop', prop: 'mop', dur: CZAS.dolek, dz: ['gruz', .6], f: () => Z.zasyp(x, z, 1.1), why: ['zasypuje dołek w trawniku', 'is filling in a hole in the lawn'] }); } }
  for (const r of new Set(PANES.map((p) => p.r))) { const okna = PANES.filter((p) => p.r === r && p.low && p.hp > 0), m = wietrzone.get(r); if (DM.ile(r) > .3 && !okna.some((p) => p.otw) && !DM.wietrzy(r)) for (const p of okna.slice(0, 3)) dodaj(r, { h: 'D', w: 1, x: p.x, y: r.y, z: p.z, okno: p, pose: 'stoi', dur: CZAS.okno, dz: ['drzwi', .5], f: () => { if (!p.otw) otworzOkno(p, true); if (!wietrzone.has(r)) wietrzone.set(r, new Set()); wietrzone.get(r).add(p); }, why: ['otwiera okna, bo jest pełno dymu', 'is opening the windows to let the smoke out'] });
    else if (m && DM.ile(r) < .03) for (const p of m) { if (!p.otw) { m.delete(p); continue; } dodaj(r, { h: 'D', w: 8, x: p.x, y: r.y, z: p.z, okno: p, pose: 'stoi', dur: CZAS.okno, dz: ['drzwi', .5], f: () => { if (p.otw) otworzOkno(p, false); m.delete(p); }, why: ['zamyka okna po wietrzeniu', 'is closing the windows after airing the room'] }); } }
  return L;
}
/** w tej sali na razie nic się nie rusza: pali się, leży ktoś, pracuje policja albo za chwilę są zajęcia */
const niedostepna = (r, ile = 240) => S.alarm > 0 || Z.fires.some((f) => roomAt(f.x, f.z, f.y + .5) === r) || A.some((a) => a.room === r && !a.away && (a.dead || a.ranny)) || K.pol.st && K.sprawy.some((s) => s.room === r) || zajeta(r, S.t, S.t + ile);
const wolnyPracownik = (a) => a && !a.dead && !a.jail && !a.away && !a.ranny && !(a.ko > 0), H_ = () => by.henryk, D_ = () => by.danuta;
const moje = (a, j) => { const ja = a === H_() ? 'H' : 'D', drugi = ja === 'H' ? D_() : H_(); return j.h === ja || !wolnyPracownik(drugi); };
/** do trzech napraw z rzędu, w jednej sali, w której już wie o szkodach */
S.on.naprawa = (a) => {
  if (!znane.size) return null; const L = lista().filter((j) => znane.has(j.r) && moje(a, j)); for (const r of znane) if (!L.some((j) => j.r === r) && !aktualne.has(r)) znane.delete(r); const Q = L.filter((j) => !niedostepna(j.gdzie || j.r)); if (!Q.length) return null;
  Q.sort((x, y) => x.w - y.w || hyp(x.x - a.p.x, x.z - a.p.z) - hyp(y.x - a.p.x, y.z - a.p.z)); const r = Q[0].r, R = Q.filter((j) => j.r === r).slice(0, 3), steps = []; let po = false;
  for (const j of R) {
    if (j.nowe && !po) { po = true; const [x, z] = freeSpot(0, a === H_() ? 12 : 42, 3); steps.push({ x, z, y: 0, pose: 'rece', dur: CZAS.poNowe, f: (b) => D.play('deska', b.p.x, b.p.y, b.p.z, .4) }); }
    const [x, z] = obok(a, j, j.box ? Math.max(.75, hyp(j.box[3] - j.box[0], j.box[5] - j.box[2]) / 2 + .35) : .8), yaw = Math.atan2(j.x - x, j.z - z); let prob = 0;
    const rob = (k) => (b) => { if (k === 1 && j.box && stoiKtos(j.box, j.lv) && prob++ < 12) { b.steps.unshift({ dur: 5, pose: 'stoi' }, { f: rob(k) }); return; } j.f(k); D.play(j.dz[0], j.x, j.y + .8, j.z, j.dz[1]); };
    if (j.okno) { /* staje przy klamce, chwyta ją i dopiero wtedy rusza skrzydło */ const o = STY.przyOknie(j.okno), ok = wolnoStac(o.x, o.z, r.lv); steps.push({ ...(ok ? { x: o.x, z: o.z, yaw: o.yaw } : { x, z, yaw }), y: Math.round(j.y / H) * H, pose: 'stoi', dur: 1.1, f: (b) => STY.chwycOkno(b.p, j.okno, 3) }, { f: rob(1) }, { dur: CZAS.okno - 1.1, pose: 'stoi' }); continue; }
    for (let i = 1; i <= j.ile; i++) steps.push({ ...(i === 1 ? { x, z, y: Math.round(j.y / H) * H } : {}), yaw, pose: j.pose, prop: j.prop, keep: !!j.prop, dur: j.dur / j.ile }, { f: rob(i / j.ile) });
  }
  return { r, why: R[0].why, steps };
};
let aktualne = new Set(), t = 0; const palilo = new Set();
/** co trzy sekundy: kto stoi przy szkodzie, ten o niej wie; nauczyciele i obsługa dzwonią do pana Henryka */
export function krok(dt) {
  if ((t -= dt) > 0) return; t = 3; aktualne = new Set(lista().map((j) => j.r)); for (const f of Z.fires) palilo.add(roomAt(f.x, f.z, f.y + .5)); if (palilo.size && !Z.fires.length && !(S.alarm > 0)) { for (const r of palilo) if (aktualne.has(r)) znane.add(r); palilo.clear(); } /* po pożarze strażacy mówią, gdzie się paliło */ if (!aktualne.size) { znane.clear(); return; }
  /* wyłamane drzwi widać też z korytarza */
  const drzwi = DOORS.filter((d) => d.broken), widoczne = (a) => { const r = a.room, d = drzwi.find((e) => e.a === r && hyp(e.x - a.p.x, e.z - a.p.z) < 7); return aktualne.has(r) && (!r.out || r.roof) ? r : d && aktualne.has(d.b) ? d.b : null; };
  const L = [H_(), D_()]; for (const a of L) { if (!wolnyPracownik(a)) continue; const r = widoczne(a); if (r) znane.add(r); if (!busy(a) && !a.path?.length && a.cel?.k !== 'naprawa' && przerwie(a, 'naprawa')) { const x = S.on.naprawa(a); if (x) cel(a, 'naprawa', x.why, x.steps, { pokoj: x.r }); } }
  if (S.alarm > 0) return; const n = L.find((a) => wolnyPracownik(a) && !busy(a)); let dzwoni = !n;
  for (const a of A) {
    if (a.away || a.pol || a.straz || a.med || busy(a) || L.includes(a)) continue; const r = widoczne(a); if (r && !znane.has(r)) a.szkoda = r; const o = a.szkoda; if (!o) continue; if (znane.has(o) || !aktualne.has(o)) { a.szkoda = null; continue; } const nz = nazwa(o);
    if (grupa(a) === 'student') { /* student nie ma numeru do obsługi, więc mówi temu z kadry, kogo spotka */ const b = A.find((b) => b !== a && !busy(b) && !b.away && !b.pol && !b.szkoda && ['obsluga', 'nauczyciel'].includes(grupa(b)) && Math.abs(b.p.y - a.p.y) < 1.5 && hyp(b.p.x - a.p.x, b.p.z - a.p.z) < 3.5); if (!b || waznosc(a) > 58) continue; S.say(a, [`Proszę ${b.fem ? 'pani' : 'pana'}, ${nz[0]}: tam jest coś zniszczone.`, `Excuse me, something’s broken: ${nz[1]}.`], 2.2, 1); a.szkoda = null; if (L.includes(b)) znane.add(o); else b.szkoda = o; continue; }
    if (dzwoni || (powiedziane.get(o) || -999) > S.t - 300 || waznosc(a) > 50 || !przerwie(a, 48)) continue;
    if (zadzwon(a, n, { pr: 48, why: ['dzwoni do dozorcy w sprawie szkody', 'is phoning the caretaker about some damage'], x: [`Trzeba tu posprzątać i coś naprawić: ${nz[0]}.`, `This needs clearing up and fixing: ${nz[1]}.`], odp: ['Dobrze, zajmę się tym.', 'Right, I’ll see to it.'], f: () => { znane.add(o); a.szkoda = null; } })) { powiedziane.set(o, S.t); dzwoni = true; }
  }
}
const nazwa = (r) => r.no ? [`sala ${r.no}`, `room ${r.no}`] : [r.name[0].toLowerCase(), r.name[1].toLowerCase()];
S.on.obejrzal = ((stare) => (a, r) => { stare?.(a, r); if ((a === H_() || a === D_()) && lista().some((j) => j.r === r)) znane.add(r); })(S.on.obejrzal);
export function rano() { znane.clear(); powiedziane.clear(); palilo.clear(); t = 0; for (const a of A) a.szkoda = null; }
export { lista, znane };
