// Służby na co dzień (właściciel, 2026-12-31): kto z obsługi gasi mały ogień i dzwoni po straż, kto pomaga nieprzytomnym, kto rozdziela bijących się i co robi
// policjant, który coś zobaczył. Zadanie dostaje osoba z właściwej grupy, a gdy jej nie ma, następna według stopnia (grupy.js).
import { hyp } from './rdzen.js';
import { S, A, JA, by, busy, cel, setT, widzi, rel, nastroj, wolne } from './ludnosc.js';
import { P, G } from './stan.js';
import { H, levelOf } from './plan.js';
import { fires } from './zniszczenia.js';
import { grupa, dyzurny } from './grupy.js';
import { przerwie } from './priorytety.js';
import { gasTu } from './straz.js';
import { zuzycie } from './rece.js';
import * as K from './sledztwo.js';
import * as D from './dzwiek.js';
export const on = { mandat: () => {}, bojkaJa: () => {} };
const DUZY = 5, odl = (a, o) => hyp(a.p.x - o.x, a.p.z - o.z) + Math.abs(a.p.y - o.y) * 4, wolna = (a, k) => !a.pol && !a.jail && a.id !== S.zly && !(a.held > 0) && przerwie(a, k), pietro = (y) => Math.round(y / H) * H;
const skoncz = (a, zm = null) => { a.cel = a.steps = a.step = a.path = null; a.p.pose = 'stoi'; a.p.prop = null; a.zm = zm; };
/** miejsce o krok od punktu, od strony osoby, która tam idzie */
function obok(a, o, d = 1.1) { const l = levelOf(o.y + .1), g0 = Math.atan2(a.p.x - o.x, a.p.z - o.z); for (let i = 0; i < 12; i++) { const g = g0 + (i % 2 ? -1 : 1) * Math.ceil(i / 2) * .52, x = o.x + Math.sin(g) * d, z = o.z + Math.cos(g) * d; if (wolne(l, x, z)) return [x, z]; } return [o.x, o.z]; }

/* ---------- pożar ---------- */
const odloz = (a) => { const s = a.gasnica.s; s.gaz = a.gasnica.gaz; s.jest = true; s.m.visible = true; a.gasnica = null; if (a.p.prop === 'gasnica') a.p.prop = null; };
function poGasnice(a, s) { cel(a, 'gasi', ['biegnie po gaśnicę', 'is running for an extinguisher'], [{ x: s.x, z: s.z + .62, y: pietro(s.y - 1), v: 3, pose: 'stoi', dur: 1, f: (b) => { if (!s.jest) return; s.jest = false; s.m.visible = false; b.gasnica = { s, gaz: s.gaz }; b.p.prop = 'gasnica'; D.play('klik', s.x, s.y, s.z); } }, { dur: 1e9 }]); }
function wycofaj(a, x) { a.gasi = a.stan = null; a.bylG = S.alarmT || S.t; S.say(a, x, 2.4, 1); skoncz(a, ['ogień jest za duży', 'the fire is too big']); }
/** kto trzyma gaśnicę, ten gasi co klatkę; wycofuje się, gdy ogień urośnie albo skończy się proszek */
function gaszenie(dt) {
  for (const a of A) { const g = a.gasnica; if (!g) continue; if (a.dead || a.away) { odloz(a); continue; } if (a.cel?.k !== 'gasi' || busy(a) || a.cel.odnosi || a.path && !a.gasi) continue;
    if (!fires.length) { S.say(a, ['Ugaszone!', 'It’s out!'], 2, 1); nastroj(a, { r: .3, s: -.3 }); a.gasi = a.stan = null; skoncz(a); continue; }
    if (g.gaz <= 0) { wycofaj(a, ['Gaśnica pusta! Wychodzę!', 'It’s empty! I’m getting out!']); continue; } if (fires.length > DUZY || fires.some((f) => f !== a.gasi && odl(a, f) < 1.1)) { wycofaj(a, ['Za duży ogień! Wychodzimy!', 'It’s too big! We’re leaving!']); continue; }
    const n = gasTu(a, dt); if (n !== null) g.gaz = Math.max(0, g.gaz - zuzycie(n, dt)); if (!a.gasi && (a.bezM = (a.bezM || 0) + dt) > 12) { a.bezM = 0; wycofaj(a, ['Nie dojdę do ognia. Wychodzę!', 'I can’t get to it. I’m leaving!']); } else if (a.gasi) a.bezM = 0; }
}
function pozar() {
  if (!fires.length) { S.tel998 = false; if (!(S.alarm > 0)) for (const a of A) { const g = a.gasnica; if (!g || a.cel?.odnosi || busy(a) || !przerwie(a, 'praca') && a.cel?.k !== 'gasi') continue; const s = g.s; cel(a, 'gasi', ['odnosi gaśnicę na miejsce', 'is putting the extinguisher back'], [{ x: s.x, z: s.z + .62, y: pietro(s.y - 1), dur: 1, f: (b) => { if (b.gasnica) odloz(b); } }], { odnosi: true }); a.p.prop = 'gasnica'; } return; }
  if (!(S.alarm > 0)) return;
  if (!S.tel998) { const d = dyzurny((a) => a.cel?.k !== 'gasi' && wolna(a, 'gasi')); if (d) { S.tel998 = true; cel(d, 'zglasza', ['dzwoni po straż pożarną', 'is calling the fire brigade'], [{ dur: 14, pose: 'telStoi', prop: 'telefon' }], { pr: 90 }); S.say(d, ['Straż pożarna? Pali się na wydziale. Tak, ewakuujemy.', 'Fire brigade? There’s a fire in the faculty. Yes, we’re evacuating.'], 3, 1); } }
  if (fires.length > DUZY - 1) return; const G0 = A.filter((a) => a.cel?.k === 'gasi' && !a.straz); if (G0.length > 1) return; const L = (S.miejsca || []).filter((s) => s.k === 'gasnica' && s.jest && s.gaz > .15 && !A.some((b) => b.cel?.k === 'gasi' && b.cel.s === s)); if (!L.length) return; const f = fires[0]; let n = null;
  for (const a of A) { if (grupa(a) !== 'obsluga' || a.role === 'pielegniarka' || a.role === 'portier' || a.bylG === S.alarmT || a.gasnica || !wolna(a, 'gasi')) continue; for (const s of L) { const w = odl(a, s) + odl({ p: f }, s); if (w < 110 && (!n || w < n[0])) n = [w, a, s]; } } if (n) { poGasnice(n[1], n[2]); if (n[1].cel) n[1].cel.s = n[2]; }
}

/* ---------- nieprzytomni ---------- */
function nieprzytomni() {
  for (const b of A) if (b.cel?.k === 'pomaga' && b.cel.sl && !b.step?.jest && !(b.cel.o.ko > 0)) skoncz(b, ['już nie trzeba pomagać', 'help is no longer needed']);
  for (const a of A) { if (!(a.ko > 6) || a.dead || a.away || a.spi) { if (a.wezw && !(a.ko > 0)) a.wezw = 0; continue; }
    if (!a.wezw) { const w = A.find((b) => b !== a && !busy(b) && !b.p.rag && !b.med && odl(b, a.p) < 12 && widzi(b, a.p.x, a.p.z, a.p.y)); if (w) { S.say(w, [`Pomocy! ${a.first} leży i się nie rusza!`, `Help! ${a.first} is on the floor, not moving!`], 2.4, 1); a.wezw = S.t + 5; } else if (S.brakuje?.has(a.id)) a.wezw = S.t + 1; continue; }
    if (S.t < a.wezw || A.some((b) => b.cel?.k === 'pomaga' && b.cel.o === a && b.cel.sl)) continue; const n = by.lania && wolna(by.lania, 'pomaga') ? by.lania : A.filter((b) => ['obsluga', 'nauczyciel'].includes(grupa(b)) && !b.cel?.zaj && wolna(b, 'pomaga') && odl(b, a.p) < 45).sort((x, y) => odl(x, a.p) - odl(y, a.p))[0]; if (!n) continue;
    const [x, z] = obok(n, a.p, .7); cel(n, 'pomaga', [`biegnie pomóc: ${a.name}`, `is running to help ${a.name}`], [{ x, z, y: a.p.y, v: 3.1, pose: 'brzuch', dur: 9, f: (b) => { S.say(b, ['Proszę się nie ruszać. Już jestem.', 'Don’t move. I’m here.'], 2.2, 1); setT(6, () => { if (busy(b) || b.cel?.o !== a || a.dead) return; if (a.ko > 1) a.ko = 1; a.hp = Math.max(a.hp, 60); rel(a, b, 20); }); } }], { o: a, sl: true }); if (!n.cel) a.wezw = S.t + 8; }
}

/* ---------- bójki ---------- */
const bijeSie = (a) => a.bij && !busy(a);
/** przerywa bójkę wokół osoby c; kto brał w niej udział, przez dwie minuty nie zaczyna nowej */
export function rozdziel(c, r = 5) { let ja = false; for (const g of A) if (bijeSie(g) && Math.abs(g.p.y - c.p.y) < 1.5 && hyp(g.p.x - c.p.x, g.p.z - c.p.z) < r) { if (g.bij.b === JA) ja = true; K.koniecBojki(g, [`bójkę przerwał: ${c.name}`, `${c.name} broke up the fight`]); g.spokojT = S.t + 120; g.opoz = 1.5; g.face = Math.atan2(c.p.x - g.p.x, c.p.z - g.p.z); nastroj(g, { z: -.25, n: .1 }); } return ja; }
function doBijacych(c, f) { const [x, z] = obok(c, f.p, 1.2); cel(c, 'rozdziela', ['biegnie rozdzielić bijących się', 'is running to break up a fight'], [{ x, z, y: f.p.y, v: 3.2, pose: 'rece', dur: 4 }], { o: f, x: f.p.x, z: f.p.z, od2: S.t }); }
/** pracownik zobaczył bójkę; true — zajął się nią (sam rozdziela albo dzwoni do portiera) */
export function widziBojke(a, o) {
  if (a.role === 'portier' || grupa(a) === 'nauczyciel') { const f = A.find((b) => bijeSie(b) && odl(b, o) < 6); if (!f) return false; if (!A.some((c) => c.cel?.k === 'rozdziela' && c.cel.o === f) && wolna(a, 'rozdziela')) doBijacych(a, f); return true; }
  const p = by.zdzislaw; if (S.bojTel > S.t || !p || !wolna(p, 'rozdziela') || !przerwie(a, 'zglasza')) return false; const f = A.find((b) => bijeSie(b) && odl(b, o) < 6); if (!f) return false; S.bojTel = S.t + 40;
  cel(a, 'zglasza', ['dzwoni do portiera, bo ktoś się bije', 'is phoning the porter about a fight'], [{ dur: 6, pose: 'telStoi', prop: 'telefon', f: (b) => S.say(b, ['Panie Zdzisławie, biją się! Szybko!', 'Mr Zdzisław, there’s a fight! Quick!'], 2, 1) }]); setT(4, () => { if (bijeSie(f) && wolna(p, 'rozdziela')) doBijacych(p, f); }); return true;
}
function bojki() {
  for (const c of A) { const k = c.cel; if (k?.k !== 'rozdziela' || c.interw || busy(c)) continue; const f = k.o; if (k.po) continue; if (!bijeSie(f) && !A.some((g) => bijeSie(g) && odl(g, c.p) < 6) || S.t - k.od2 > 60) { skoncz(c, ['już po bójce', 'the fight is over']); continue; }
    if (hyp(f.p.x - c.p.x, f.p.z - c.p.z) < 3 && Math.abs(f.p.y - c.p.y) < 1.5) { S.say(c, ['Dość! Rozejść się, natychmiast!', 'Enough! Break it up, now!'], 2.4, 1); const ja = rozdziel(c); cel(c, 'rozdziela', ['uspokaja bijących się', 'is calming the fighters down'], [{ dur: 5, pose: 'rece' }], { o: f, od2: S.t, po: true }); c.face = Math.atan2(f.p.x - c.p.x, f.p.z - c.p.z); if (ja && S.zdarzenia.some((o) => o.typ === 'cios' && o.kto === 'ja' && o.dzien === S.dzien && S.t - o.t < 60)) on.bojkaJa(c); }
    else if (hyp(f.p.x - k.x, f.p.z - k.z) > 1.5 || !c.path) { const t = k.od2; doBijacych(c, f); if (c.cel) c.cel.od2 = t; } }
  // prowadzący w sali, w której się biją, i nauczyciele z bliska reagują także na samą bójkę, nie tylko na cios; portier słyszy ją ze swojego okienka
  const f = A.find(bijeSie); if (!f || A.some((c) => c.cel?.k === 'rozdziela' && (c.cel.o === f || odl(c, f.p) < 8))) return; const L = A.filter((c) => (c.role === 'portier' || grupa(c) === 'nauczyciel') && wolna(c, 'rozdziela') && (!c.cel?.zaj || c.room === f.room) && (odl(c, f.p) < 16 && widzi(c, f.p.x, f.p.z, f.p.y, true) || c.role === 'portier' && odl(c, f.p) < 14)).sort((x, y) => odl(x, f.p) - odl(y, f.p)); if (L[0]) doBijacych(L[0], f);
}

/* ---------- policjant ---------- */
/** co robi funkcjonariusz, gdy coś zobaczy: straż i ratownicy pilnują swojej pracy, policja odsuwa ludzi od ognia i przerywa przemoc */
export function funkcjonariusz(a, o, zna) {
  if (a.role !== 'policja') return; if (o.typ === 'ogien') { if (a.krzT > S.t) return; a.krzT = S.t + 25; S.say(a, ['Proszę się odsunąć i wyjść z budynku!', 'Step back and leave the building!'], 2.4, 1); if (!(S.alarm > 0)) setT(2, () => S.on.alarmuj?.()); return; }
  if (['smierc', 'cialo', 'zabojstwo'].includes(o.typ)) { const s = K.sprawy.find((x) => x.ofiara === o.ofiara); if (s && !s.odkryta) { s.odkryta = true; s.znalazl = a.id; s.odkT = S.t; } }
  if (!['cios', 'pchniecie', 'zabojstwo', 'strzal'].includes(o.typ) || !o.kto || !zna || a.interw || by[o.kto]?.pol) return; const [x, y] = K.pol.L;
  /* przesłuchujący zostaje przy stole, dopóki drugi może się tym zająć */
  if (a === x && K.pol.st === 'pyta' && y && !busy(y) && odl(a, o) > 6) return; if (K.pol.L.some((b) => b.interw?.kto === o.kto)) return; a.interw = { kto: o.kto, t: S.t, typ: o.typ, od: -9 }; S.say(a, ['Policja! Proszę natychmiast przestać!', 'Police! Stop that right now!'], 2.2, 1);
}
function policjanci() {
  for (const a of K.pol.L) { const I = a.interw; if (!I) continue; const ja = I.kto === 'ja', x = ja ? P : by[I.kto]?.p; if (busy(a) || !x || !ja && (busy(by[I.kto]) || by[I.kto].jail) || S.t - I.t > 45) { a.interw = null; if (!busy(a) && a.cel?.k === 'rozdziela') skoncz(a); continue; }
    if (hyp(x.x - a.p.x, x.z - a.p.z) < 2.2 && Math.abs(x.y - a.p.y) < 1.4) { a.path = null; a.face = Math.atan2(x.x - a.p.x, x.z - a.p.z); rozdziel(a, 6); a.interw = null; cel(a, 'praca', ['przerwał bójkę', 'has stopped the fight'], [{ dur: 5, pose: 'gada' }]); const dzis = ja ? G.pouczony === S.dzien + 1 : by[I.kto].pouczony === S.dzien + 1, ciezkie = ['pchniecie', 'zabojstwo'].includes(I.typ);
      if (ciezkie || dzis) { S.say(a, ['Jest pan zatrzymany. Idziemy.'.replace('pan zatrzymany', (ja ? P.fem : by[I.kto].fem) ? 'pani zatrzymana' : 'pan zatrzymany'), 'You’re under arrest. Let’s go.'], 2.4, 1); if (ja) setT(2.5, () => K.on.koniec('aresztowany', [ciezkie ? ['atak na oczach policjanta', 'an attack in front of a police officer'] : ['druga bójka na oczach policjanta', 'a second fight in front of a police officer']])); else K.aresztuj(by[I.kto]); }
      else { S.say(a, ja ? ['Bójka przy policji? Mandat, 500 złotych. Następnym razem zatrzymanie.', 'Fighting in front of the police? That’s a 500 zł fine. Next time it’s an arrest.'] : ['To jest pouczenie. Następnym razem zatrzymanie.', 'This is a warning. Next time it’s an arrest.'], 3, 1); if (ja) { G.pouczony = S.dzien + 1; on.mandat(a, 500); } else by[I.kto].pouczony = S.dzien + 1; } continue; }
    if (S.t - I.od > 1.2 || !a.path) { I.od = S.t; const [u, v] = obok(a, x, 1.1); cel(a, 'rozdziela', ['biegnie przerwać bójkę', 'is running to stop the fight'], [{ x: u, z: v, y: pietro(x.y), v: 3.4, pose: 'gada', dur: 20 }], { o: ja ? JA : by[I.kto] }); } }
}
/** rano nikt nie gasi ani nie interweniuje, a gaśnice wiszą na swoich miejscach */
export function rano() { S.tel998 = false; S.bojTel = 0; S.brakuje = null; for (const a of A) { if (a.gasnica) odloz(a); a.interw = null; a.wezw = a.krzT = a.napT = a.bezM = a.spokojT = 0; a.bylG = null; } }
let sT = 0; export function krok(dt) { gaszenie(dt); if ((sT -= dt) > 0) return; sT = .5; pozar(); nieprzytomni(); bojki(); policjanci(); }
