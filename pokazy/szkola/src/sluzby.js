// Służby na co dzień (właściciel, 2026-12-31): kto z obsługi gasi mały ogień i dzwoni po straż, kto pomaga nieprzytomnym, kto rozdziela bijących się i co robi
// policjant, który coś zobaczył. Zadanie dostaje osoba z właściwej grupy, a gdy jej nie ma, następna według stopnia (grupy.js).
import { hyp } from './rdzen.js';
import { S, A, JA, by, busy, cel, setT, widzi, rel, nastroj, wolne, zdarzenie, maPlan, RATE } from './ludnosc.js';
import { zadzwon } from './lacznosc.js';
import { doDziekana } from './wydzial.js';
import { P } from './stan.js';
import { H, ROOMS, BY, levelOf } from './plan.js';
import { fires, ogien, wywazDrzwi } from './zniszczenia.js';
import { grupa, dyzurny } from './grupy.js';
import { przerwie } from './priorytety.js';
import { gasTu, straz, wezwijStraz } from './straz.js';
import { zaciete, uwieziona, strona, przy } from './zamki.js';
import { przezyl, wspomnij, slyszalWolanie } from './pamiec.js';
import { zuzycie } from './rece.js';
import * as K from './sledztwo.js';
import * as D from './dzwiek.js';
export const on = { mandat: () => {}, bojkaJa: () => {} };
const DUZY = 5, odl = (a, o) => hyp(a.p.x - o.x, a.p.z - o.z) + Math.abs(a.p.y - o.y) * 4, wolna = (a, k) => !a.pol && !a.jail && !maPlan(a) && !(a.held > 0) && przerwie(a, k), pietro = (y) => Math.round(y / H) * H;
const skoncz = (a, zm = null) => { a.cel = a.steps = a.step = a.path = null; a.p.pose = 'stoi'; a.p.prop = null; a.zm = zm; };
/** miejsce o krok od punktu, od strony osoby, która tam idzie */
export function obok(a, o, d = 1.1) { const l = levelOf(o.y + .1), g0 = Math.atan2(a.p.x - o.x, a.p.z - o.z); for (let i = 0; i < 12; i++) { const g = g0 + (i % 2 ? -1 : 1) * Math.ceil(i / 2) * .52, x = o.x + Math.sin(g) * d, z = o.z + Math.cos(g) * d; if (wolne(l, x, z)) return [x, z]; } return [o.x, o.z]; }

/* ---------- pożar ---------- */
const odloz = (a) => { const s = a.gasnica.s; s.gaz = a.gasnica.gaz; s.jest = true; s.m.visible = true; a.gasnica = null; if (a.p.prop === 'gasnica') a.p.prop = null; };
function poGasnice(a, s) { cel(a, 'gasi', ['biegnie po gaśnicę', 'is running for an extinguisher'], [{ x: s.x, z: s.z + .62, y: pietro(s.y - 1), v: 3, pose: 'stoi', dur: 1, f: (b) => { if (!s.jest) return; s.jest = false; s.m.visible = false; b.gasnica = { s, gaz: s.gaz }; b.p.prop = 'gasnica'; D.play('klik', s.x, s.y, s.z); } }, { dur: 1e9 }]); }
function wycofaj(a, x) { a.gasi = a.stan = null; a.bylG = S.alarmT || S.t; S.say(a, x, 2.4, 1); skoncz(a, ['ogień jest za duży', 'the fire is too big']); }
/** kto trzyma gaśnicę, ten gasi co klatkę; wycofuje się, gdy ogień urośnie albo skończy się proszek */
function gaszenie(dt) {
  for (const a of A) { const g = a.gasnica; if (!g) continue; if (a.dead || a.away) { odloz(a); continue; } if (a.cel?.k !== 'gasi' || busy(a) || a.cel.odnosi || a.path && !a.gasi) continue;
    if (!fires.length) { nastroj(a, { r: .3, s: -.3 }); if (g.byl) { S.say(a, ['Ugaszone!', 'It’s out!'], 2, 1); przezyl(a, 'gasi', { kto: a.id }); zdarzenie({ typ: 'gasi', kto: a.id, x: a.p.x, y: a.p.y, z: a.p.z }); } a.gasi = a.stan = null; skoncz(a); continue; }
    if (g.gaz <= 0) { wycofaj(a, ['Gaśnica pusta! Wychodzę!', 'It’s empty! I’m getting out!']); continue; } if (ogien() > DUZY || fires.some((f) => f !== a.gasi && odl(a, f) < 1.1)) { wycofaj(a, ['Za duży ogień! Wychodzimy!', 'It’s too big! We’re leaving!']); continue; }
    const n = gasTu(a, dt); if (n !== null) { g.gaz = Math.max(0, g.gaz - zuzycie(n, dt)); if (n > 0) g.byl = true; } if (!a.gasi && (a.bezM = (a.bezM || 0) + dt) > 12) { a.bezM = 0; wycofaj(a, ['Nie dojdę do ognia. Wychodzę!', 'I can’t get to it. I’m leaving!']); } else if (a.gasi) a.bezM = 0; }
}
function pozar() {
  if (!fires.length) { S.tel998 = false; if (!(S.alarm > 0)) for (const a of A) { const g = a.gasnica; if (!g || a.cel?.odnosi || busy(a) || !przerwie(a, 'praca') && a.cel?.k !== 'gasi') continue; const s = g.s; cel(a, 'gasi', ['odnosi gaśnicę na miejsce', 'is putting the extinguisher back'], [{ x: s.x, z: s.z + .62, y: pietro(s.y - 1), dur: 1, f: (b) => { if (b.gasnica) odloz(b); } }], { odnosi: true }); a.p.prop = 'gasnica'; } return; }
  if (!(S.alarm > 0)) return;
  if (!S.tel998) { /* dzwoni dyżurny, a gdy nie ma nikogo z kadry, ktoś ze studentów */ const d = dyzurny((a) => a.cel?.k !== 'gasi' && wolna(a, 'gasi')) || A.filter((a) => a.gr && a.cel?.k === 'alarm' && a.room?.out && !busy(a)).sort((x, y) => y.odw - x.odw)[0]; if (d) { S.tel998 = true; setT(10, () => { if (busy(d)) S.tel998 = false; else wezwijStraz(); }); cel(d, 'zglasza', ['dzwoni po straż pożarną', 'is calling the fire brigade'], [{ dur: 14, pose: 'telStoi', prop: 'telefon' }], { pr: 90 }); S.say(d, ['Straż pożarna? Pali się na wydziale. Tak, ewakuujemy.', 'Fire brigade? There’s a fire in the faculty. Yes, we’re evacuating.'], 3, 1); } }
  if (ogien() > DUZY - 1) return; const G0 = A.filter((a) => a.cel?.k === 'gasi' && !a.straz); if (G0.length > 1) return; const L = (S.miejsca || []).filter((s) => s.k === 'gasnica' && s.jest && s.gaz > .15 && !A.some((b) => b.cel?.k === 'gasi' && b.cel.s === s)); if (!L.length) return; const f = fires[0]; let n = null;
  for (const a of A) { if (grupa(a) !== 'obsluga' || a.role === 'pielegniarka' || a.role === 'portier' || a.bylG === S.alarmT || a.gasnica || !wolna(a, 'gasi')) continue; for (const s of L) { const w = odl(a, s) + odl({ p: f }, s); if (w < 110 && (!n || w < n[0])) n = [w, a, s]; } } if (n) { poGasnice(n[1], n[2]); if (n[1].cel) n[1].cel.s = n[2]; }
}

/* ---------- straż i zamknięte drzwi ---------- */
/* o uwięzionych strażacy wiedzą tylko to, co sami usłyszeli albo co pamięta i powie im ktoś z zewnątrz; wtedy dwoje z nich wyważa drzwi */
const PROBY = 3; function wywaza(a, d, r) {
  const w = A.find((b) => b.cel?.k === 'wola' && b.cel.d === d); if (!w) return; const s = -strona(d, w.p.x, w.p.z), i = A.some((b) => b.straz && b !== a && b.cel?.d === d) ? 1 : -1, [x, z] = przy(d, s, .72, i * .28); a.gasi = a.stan = null; a.jest = false; d.probT = S.t;
  cel(a, 'ratuje', [`wyważa drzwi: ${r.name[0].toLowerCase()}`, `is breaking down a door: ${r.name[1]}`], [{ x, z, y: d.y, v: 3.2, yaw: Math.atan2(d.ax === 'x' ? 0 : -s, d.ax === 'x' ? -s : 0), pose: 'pcha', dur: 60, f: (b) => { b.p.prop = null; if (i > 0) return; S.say(b, ['Odsunąć się od drzwi! Wyważamy!', 'Stand clear of the door! We’re breaking it down!'], 2.4, 1); for (let n = 1; n < 6; n++) setT(1 + n * 1.5, () => { if (busy(b) || b.cel?.d !== d || !zaciete(d)) return; D.play('uderzenie', d.x, d.y + 1.1, d.z, 1.2); if (n < 5) return; wywazDrzwi(d, d.ax === 'x' ? { x: 0, z: -s } : { x: -s, z: 0 }); d.wybawca = b.id; zdarzenie({ typ: 'wywaza', kto: b.id, x: b.p.x, y: b.p.y, z: b.p.z, glos: 20 }); }); } }], { d });
}
function wolajacy() {
  const L = straz.L.filter((a) => !a.away), T = [...new Set(A.filter((a) => a.cel?.k === 'wola').map((a) => a.cel.d))].filter((d) => zaciete(d) && !(d.prob > PROBY));
  for (const a of A) if (a.cel?.d && ['ratuje', 'zamek'].includes(a.cel.k) && a.cel.d.broken) skoncz(a, ['drzwi są już wyważone', 'the door has been broken down']);
  S.doWywazenia = 0; if (!L.length || !['gasi', 'zbiera'].includes(straz.st)) return;
  for (const d of T) { const r = A.find((a) => a.cel?.k === 'wola' && a.cel.d === d)?.room; if (!r) continue;
    if (!d.wieStraz) { if (L.some((a) => slyszalWolanie(a, r))) d.wieStraz = S.t; else if (d.powie && A.some((x) => x.id === d.powie && x.cel?.k === 'zawiadamia' && !busy(x))) continue; else { const b = A.filter((x) => !x.pol && !busy(x) && !uwieziona(x) && x.room !== r && slyszalWolanie(x, r)).sort((x, y) => odl(x, L[0].p) - odl(y, L[0].p))[0] || (S.brakuje && A.some((a) => a.room === r && S.brakuje.has(a.id)) ? dyzurny((x) => !uwieziona(x)) : null); if (!b) continue; const F = L.filter((a) => !busy(a)).sort((x, y) => odl(x, b.p) - odl(y, b.p))[0]; if (!F) continue; const powiedz = () => { S.say(b, [`Tam są ludzie! ${r.name[0]}, drzwi się nie otwierają!`, `There are people in there! ${r.name[1]}, the door won’t open!`], 3, 1); d.wieStraz = S.t + 3; d.powie = null; }; if (odl(b, F.p) < 7) powiedz(); else if (!b.ster && !busy(b)) { /* strażacy nie usłyszą tego z daleka: trzeba do nich podbiec */ const [x, z] = obok(b, F.p, 1.3); d.powie = b.id; cel(b, 'zawiadamia', ['biegnie powiedzieć strażakom o uwięzionych', 'is running to tell the firefighters about the trapped people'], [{ x, z, y: pietro(F.p.y), v: 3.2, pose: 'gada', dur: 5, f: () => { if (F.away || odl(b, F.p) > 9) { d.powie = null; return; } powiedz(); } }], { pr: 84 }); } continue; } }
    if (S.t < d.wieStraz) continue; S.doWywazenia++; const przyD = L.filter((a) => a.cel?.k === 'ratuje' && a.cel.d === d); if (przyD.length > 1) continue; const wolni = L.filter((a) => !busy(a) && !a.ster && a.cel?.k !== 'ratuje').sort((x, y) => odl(x, d) - odl(y, d)); if (!wolni.length || fires.length && L.length - wolni.length > 1 && !przyD.length) continue; if (!przyD.length && d.probT !== undefined) { d.prob = (d.prob || 0) + 1; if (d.prob > PROBY) continue; } wywaza(wolni[0], d, r); }
}

/* ---------- nieprzytomni ---------- */
/* Pomaga ten, kto o tym wie: sam zobaczył, usłyszał wołanie, odebrał telefon albo ktoś do niego przybiegł */
const LANIA = () => by.lania && wolna(by.lania, 'pomaga') && !by.lania.away ? by.lania : null;
const wiePomoc = (a, kto, t = 0) => { a.wezw = S.t + t; a.kto = kto; };
function zawolaj(w, a) {
  S.say(w, [`Pomocy! ${a.first} leży i się nie rusza!`, `Help! ${a.first} is on the floor, not moving!`], 2.4, 1); a.zgl = S.t + 25; const L = A.filter((b) => b !== a && ['obsluga', 'nauczyciel'].includes(grupa(b)) && wolna(b, 'pomaga') && (!b.cel?.zaj || b.room === a.room) && Math.abs(b.p.y - w.p.y) < 1.7 && odl(b, w.p) < 13).sort((x, y) => (y === by.lania) - (x === by.lania) || odl(x, a.p) - odl(y, a.p)); if (L[0]) { wiePomoc(a, L[0].id, 3); return; }
  const n = LANIA(); if (grupa(w) !== 'student') { if (n && przerwie(w, 'zglasza')) zadzwon(w, n, { why: ['dzwoni po pielęgniarkę', 'is phoning the nurse'], x: [`Pani Aniu, ${a.first} jest bez przytomności! Proszę przyjść.`, `Anna, ${a.first} is unconscious! Please come.`], odp: ['Już biegnę.', 'I’m on my way.'], f: () => wiePomoc(a, n.id) }); return; }
  /* student nie ma numeru do kadry, więc biegnie: do gabinetu pielęgniarki albo na portiernię */
  if (!przerwie(w, 'zglasza')) return; const C = [by.lania, by.zdzislaw].filter((b) => b && !busy(b) && !b.jail && b.room === BY[b.post]).sort((x, y) => odl(w, x.p) - odl(w, y.p)), c = C[0]; if (!c) return; const [x, z] = obok(w, c.p, 1.4); a.zgl = S.t + 120;
  cel(w, 'zglasza', ['biegnie po pomoc', 'is running for help'], [{ x, z, y: pietro(c.p.y), bieg: true, pose: 'gada', dur: 7, f: () => { if (busy(c) || odl(c, w.p) > 6) { a.zgl = 0; return; } S.say(w, [`Proszę pomóc! ${a.first} leży bez przytomności!`, `Please help! ${a.first} is unconscious!`], 2.4, 1); if (c === by.lania) { wiePomoc(a, c.id, 2); return; } const m = LANIA(); setT(3, () => { if (!busy(c) && m && przerwie(c, 'zglasza')) zadzwon(c, m, { why: ['dzwoni po pielęgniarkę', 'is phoning the nurse'], x: ['Pani Aniu, proszę szybko przyjść, ktoś zemdlał.', 'Anna, come quickly, someone has passed out.'], odp: ['Już biegnę.', 'I’m on my way.'], f: () => wiePomoc(a, m.id) }); else if (!busy(c)) wiePomoc(a, c.id, 1); }); } }], { bieg: true });
}
function nieprzytomni() {
  for (const b of A) { const c = b.cel; if (c?.k !== 'pomaga' || !c.sl) continue; if (c.rn ? !c.o.ranny : !b.step?.jest && !(c.o.ko > 0)) skoncz(b, c.rn ? ['karetka zabrała ranną osobę', 'the ambulance has taken the injured person'] : ['już nie trzeba pomagać', 'help is no longer needed']); }
  for (const a of A) { if (!(a.ko > 6) || a.dead || a.away || a.spi) { if (!(a.ko > 0) && (a.wezw || a.zgl)) a.wezw = a.zgl = 0; continue; } if (A.some((b) => b.cel?.k === 'pomaga' && b.cel.o === a && b.cel.sl)) continue;
    if (!a.wezw) { if (a.zgl > S.t) continue; const w = A.find((b) => b !== a && !busy(b) && !b.p.rag && !b.med && odl(b, a.p) < 12 && widzi(b, a.p.x, a.p.z, a.p.y, false, .35)); if (w) zawolaj(w, a); else if (S.brakuje?.has(a.id)) { const n = LANIA() || dyzurny((b) => wolna(b, 'pomaga')); if (n) wiePomoc(a, n.id, 1); } continue; }
    if (S.t < a.wezw) continue; const n = by[a.kto]; if (!n || !wolna(n, 'pomaga')) { a.wezw = 0; a.zgl = S.t + 8; continue; }
    const [x, z] = obok(n, a.p, .7), rn = !!a.ranny; cel(n, 'pomaga', [`biegnie pomóc: ${a.name}`, `is running to help ${a.name}`], [{ x, z, y: a.p.y < 1 ? 0 : pietro(a.p.y), v: 3.1, pose: 'brzuch', dur: rn ? 1e9 : 9, f: (b) => { S.say(b, rn ? ['Oddycha. Nie ruszać, potrzebna karetka.', 'Breathing. Don’t move them, we need an ambulance.'] : ['Proszę się nie ruszać. Już jestem.', 'Don’t move. I’m here.'], 2.2, 1); if (rn) { K.numerAlarmowy(K.sprawy.find((s) => s.ofiara === a.id)); return; } setT(6, () => { if (busy(b) || b.cel?.o !== a || a.dead || a.ranny) return; if (a.ko > 1) a.ko = 1; a.hp = Math.max(a.hp, 60); rel(a, b, 20); przezyl(a, 'pomoc', { kto: b.id, ofiara: a.id }); zdarzenie({ typ: 'pomoc', kto: b.id, ofiara: a.id, x: b.p.x, y: b.p.y, z: b.p.z }); }); } }], { o: a, sl: true, rn }); if (!n.cel) a.wezw = S.t + 8; }
}

/* ---------- bójki ---------- */
const bijeSie = (a) => a.bij && !busy(a);
/** przerywa bójkę wokół osoby c; kto brał w niej udział, przez dwie minuty nie zaczyna nowej, a gdy c pamięta, że rozdziela go dziś drugi raz, ma spokój przez dwadzieścia minut */
export function rozdziel(c, r = 5) { let ja = false, znowu = null; for (const g of A) if (bijeSie(g) && Math.abs(g.p.y - c.p.y) < 1.5 && hyp(g.p.x - c.p.x, g.p.z - c.p.z) < r) { if (g.bij.b === JA) ja = true; K.koniecBojki(g, [`bójkę {przerwał|przerwała}: ${c.name}`.replace(/\{(.*?)\|(.*?)\}/, c.fem ? '$2' : '$1'), `${c.name} broke up the fight`]); const juz = wspomnij(c, (m) => m.wlasne && m.typ === 'bojka' && m.kto === g.id, { dzis: true }); if (juz) { znowu = g; if (!c.pol) doDziekana(g, ['Druga bójka tego samego dnia', 'A second fight on the same day']); } przezyl(c, 'bojka', { kto: g.id }); przezyl(g, 'rozdziela', { kto: c.id, ofiara: g.id }); g.spokojT = S.t + (juz ? 1200 : 120); g.opoz = 1.5; g.face = Math.atan2(c.p.x - g.p.x, c.p.z - g.p.z); nastroj(g, { z: -.25, n: .1 }); } if (znowu && !c.pol) setT(2.6, () => { if (!busy(c)) S.say(c, [`${znowu.first}, pamiętam. To już drugi raz dzisiaj!`, `${znowu.first}, I remember. That’s the second time today!`], 2.6, 1); }); return ja; }
function doBijacych(c, f) { const [x, z] = obok(c, f.p, 1.2); cel(c, 'rozdziela', ['biegnie rozdzielić bijących się', 'is running to break up a fight'], [{ x, z, y: f.p.y, v: 3.2, pose: 'rece', dur: 4 }], { o: f, x: f.p.x, z: f.p.z, od2: S.t }); }
/** pracownik zobaczył bójkę; true — zajął się nią (sam rozdziela albo dzwoni do portiera) */
export function widziBojke(a, o) {
  if (a.role === 'portier' || grupa(a) === 'nauczyciel') { const f = A.find((b) => bijeSie(b) && odl(b, o) < 6); if (!f) return false; if (!A.some((c) => c.cel?.k === 'rozdziela' && c.cel.o === f) && wolna(a, 'rozdziela')) doBijacych(a, f); return true; }
  const p = by.zdzislaw; if (S.bojTel > S.t || !p || !wolna(p, 'rozdziela') || !przerwie(a, 'zglasza')) return false; const f = A.find((b) => bijeSie(b) && odl(b, o) < 6); if (!f) return false; S.bojTel = S.t + 40;
  cel(a, 'zglasza', ['dzwoni do portiera, bo ktoś się bije', 'is phoning the porter about a fight'], [{ dur: 6, pose: 'telStoi', prop: 'telefon', f: (b) => S.say(b, ['Panie Zdzisławie, biją się! Szybko!', 'Mr Zdzisław, there’s a fight! Quick!'], 2, 1) }]); setT(4, () => { if (bijeSie(f) && wolna(p, 'rozdziela')) doBijacych(p, f); }); return true;
}
function bojki() {
  for (const c of A) { const k = c.cel; if (k?.k !== 'rozdziela' || c.interw || k.pm || k.int || busy(c)) continue; const f = k.o; if (k.po) continue; if (!bijeSie(f) && !A.some((g) => bijeSie(g) && odl(g, c.p) < 6) || S.t - k.od2 > 60) { skoncz(c, ['już po bójce', 'the fight is over']); continue; }
    if (hyp(f.p.x - c.p.x, f.p.z - c.p.z) < 3 && Math.abs(f.p.y - c.p.y) < 1.5) { S.say(c, ['Dość! Rozejść się, natychmiast!', 'Enough! Break it up, now!'], 2.4, 1); const ja = rozdziel(c); cel(c, 'rozdziela', ['uspokaja bijących się', 'is calming the fighters down'], [{ dur: 5, pose: 'rece' }], { o: f, od2: S.t, po: true }); c.face = Math.atan2(f.p.x - c.p.x, f.p.z - c.p.z); if (ja && S.zdarzenia.some((o) => o.typ === 'cios' && o.kto === 'ja' && o.dzien === S.dzien && S.t - o.t < 60)) on.bojkaJa(c); }
    else if (hyp(f.p.x - k.x, f.p.z - k.z) > 1.5 || !c.path) { const t = k.od2; doBijacych(c, f); if (c.cel) c.cel.od2 = t; } }
  // prowadzący w sali, w której się biją, i nauczyciele z bliska reagują także na samą bójkę, nie tylko na cios; portier słyszy ją ze swojego okienka
  const f = A.find(bijeSie); if (!f || A.some((c) => c.cel?.k === 'rozdziela' && (c.cel.o === f || odl(c, f.p) < 8))) return; const L = A.filter((c) => (c.role === 'portier' || grupa(c) === 'nauczyciel') && wolna(c, 'rozdziela') && (!c.cel?.zaj || c.room === f.room) && (odl(c, f.p) < 16 && widzi(c, f.p.x, f.p.z, f.p.y, true) || c.role === 'portier' && odl(c, f.p) < 14)).sort((x, y) => odl(x, f.p) - odl(y, f.p)); if (L[0]) doBijacych(L[0], f);
}

/* ---------- policjant ---------- */
/** co robi funkcjonariusz, gdy coś zobaczy: straż i ratownicy pilnują swojej pracy, policja odsuwa ludzi od ognia i przerywa przemoc */
export function funkcjonariusz(a, o, zna) {
  if (a.role !== 'policja') return; if (o.typ === 'ogien') { if (a.krzT > S.t) return; a.krzT = S.t + 25; S.say(a, ['Proszę się odsunąć i wyjść z budynku!', 'Step back and leave the building!'], 2.4, 1); if (!(S.alarm > 0)) setT(2, () => S.on.alarmuj?.()); return; }
  if (['smierc', 'cialo', 'zabojstwo', 'ranny', 'zamach'].includes(o.typ)) { const s = K.sprawy.find((x) => x.ofiara === o.ofiara); if (s && !s.odkryta) K.odkryj(s, a.id); }
  if (!['cios', 'pchniecie', 'zamach', 'zabojstwo', 'strzal'].includes(o.typ) || !o.kto || !zna || a.interw || by[o.kto]?.pol) return; const [x, y] = K.pol.L;
  /* przesłuchujący zostaje przy stole, dopóki drugi może się tym zająć */
  if (a === x && K.pol.st === 'pyta' && y && !busy(y) && odl(a, o) > 6) return; if (K.pol.L.some((b) => b.interw?.kto === o.kto)) return; a.interw = { kto: o.kto, t: S.t, typ: o.typ, od: -9 }; S.say(a, ['Policja! Proszę natychmiast przestać!', 'Police! Stop that right now!'], 2.2, 1);
}
function policjanci() {
  for (const a of K.pol.L) { const I = a.interw; if (!I) continue; const ja = I.kto === 'ja', x = ja ? P : by[I.kto]?.p; if (busy(a) || !x || !ja && (busy(by[I.kto]) || by[I.kto].jail) || S.t - I.t > 45) { a.interw = null; if (!busy(a) && a.cel?.k === 'rozdziela') skoncz(a); continue; }
    if (hyp(x.x - a.p.x, x.z - a.p.z) < 2.2 && Math.abs(x.y - a.p.y) < 1.4) { a.path = null; a.face = Math.atan2(x.x - a.p.x, x.z - a.p.z); rozdziel(a, 6); a.interw = null; cel(a, 'praca', ['{przerwał|przerwała} bójkę', 'has stopped the fight'], [{ dur: 5, pose: 'gada' }]); /* policjanci pamiętają, kogo dziś pouczyli, i mówią to sobie nawzajem */ const dzis = !!wspomnij(a, (m) => m.typ === 'pouczenie' && m.ofiara === I.kto, { dzis: true }), ciezkie = ['pchniecie', 'zamach', 'zabojstwo'].includes(I.typ);
      if (ciezkie || dzis) { S.say(a, ['Jest pan zatrzymany. Idziemy.'.replace('pan zatrzymany', (ja ? P.fem : by[I.kto].fem) ? 'pani zatrzymana' : 'pan zatrzymany'), 'You’re under arrest. Let’s go.'], 2.4, 1); if (ja) setT(2.5, () => K.on.koniec('aresztowany', [ciezkie ? ['atak na oczach policjanta', 'an attack in front of a police officer'] : ['druga bójka na oczach policjanta', 'a second fight in front of a police officer']])); else K.aresztuj(by[I.kto]); }
      else { S.say(a, ja ? ['Bójka przy policji? Mandat, 500 złotych. Następnym razem zatrzymanie.', 'Fighting in front of the police? That’s a 500 zł fine. Next time it’s an arrest.'] : ['To jest pouczenie. Następnym razem zatrzymanie.', 'This is a warning. Next time it’s an arrest.'], 3, 1); for (const b of K.pol.L) przezyl(b, 'pouczenie', { kto: a.id, ofiara: I.kto }); if (ja) on.mandat(a, 500); else przezyl(by[I.kto], 'pouczenie', { kto: a.id, ofiara: I.kto }); } continue; }
    if (S.t - I.od > 1.2 || !a.path) { I.od = S.t; const [u, v] = obok(a, x, 1.1); cel(a, 'rozdziela', ['biegnie przerwać bójkę', 'is running to stop the fight'], [{ x: u, z: v, y: pietro(x.y), v: 3.4, pose: 'gada', dur: 20 }], { o: ja ? JA : by[I.kto] }); } }
}
/** rano nikt nie gasi ani nie interweniuje, a gaśnice wiszą na swoich miejscach */
export function rano() { S.tel998 = false; S.bojTel = 0; S.brakuje = null; for (const a of A) { if (a.gasnica) odloz(a); a.interw = null; a.zgl = 0; a.wezw = a.krzT = a.napT = a.bezM = a.spokojT = 0; a.bylG = null; } S.doWywazenia = 0; for (const r of ROOMS) for (const d of r.doors) { d.wieStraz = d.prob = 0; d.powie = null; d.probT = undefined; } }
let sT = 0; export function krok(dt) { gaszenie(dt); if ((sT -= dt) > 0) return; sT = .5; pozar(); wolajacy(); nieprzytomni(); bojki(); policjanci(); }
