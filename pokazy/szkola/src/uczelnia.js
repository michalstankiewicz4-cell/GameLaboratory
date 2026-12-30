// Życie na uczelni po stronie gracza: punkty użycia (światło, alarm, piłki, przebieralnia, kreda, pianino, pielęgniarka, szatnia), rozmowa u dziekana,
// zajęcia od strony ławki i alarm. gra.js woła stąd przygotuj(), krok(), klawisz() i nowyDzien().
import { t, hyp, clamp } from './rdzen.js';
import { P, G, need } from './stan.js';
import { BY, ROOMS, COURT, stair, levelOf, H as LH } from './plan.js';
import { PRZEDM, BLOK, ZAJ } from './obsada.js';
import { WYK } from './wyklady.js';
import * as B from './budynek.js';
import * as R from './ludnosc.js';
import * as F from './ludzie.js';
import * as Z from './zniszczenia.js';
import * as H from './rece.js';
import * as U from './okna.js';
import * as D from './dzwiek.js';
import * as SZ from './szatnia.js';
import * as Y from './dyscyplina.js';
import * as TEL from './telefon.js';
import * as ZJ from './zajecia.js';
import * as AL from './alarm.js';
import * as KARY from './kary.js';
import * as WF from './wf.js';
import * as K from './sledztwo.js';
import * as AP from './aparat.js';
import * as ZE from './zeszyt.js';
const { S, A, by, JA, rel, zdarzenie, q } = R, info = U.info, ja = () => ({ kto: 'ja', x: P.x, y: P.y, z: P.z, wyglad: P.rys }); let lampyTeraz = () => {}, ogT = 0;
export { AP, SZ, Y, TEL, ZJ, AL, KARY, WF };
/* ---------- światło ---------- */
const zawsze = ['kor', 'schody', 'hol', 'portier', 'szatnia', 'aula', 'czyt', 'arch', 'gab', 'klub', 'bufet', 'wc', 'warsztat'], uzywane = new Set();
export const lampOn = (r) => r.kind !== 'mag' && !G.ciemno.has(r.id) && (G.jasno.has(r.id) || zawsze.includes(r.kind) || S.t < 8.6 * 3600 || r.lv === 0 && r.side === 'N' || uzywane.has(r.id));
export function swieci() { uzywane.clear(); for (const k in S.zajecia) { const z = S.zajecia[k]; if (z.st !== 'koniec' && S.t > z.a - 900 && !z.pole) uzywane.add(z.r.id); } for (const a of A) if (!a.away && a.room && ['gim', 'przeb', 'piel', 'dokt', 'biuro', 'palarnia', 'kolo'].includes(a.room.kind)) uzywane.add(a.room.id); if (P.room) uzywane.add(P.room.id); }
const przelacz = (r, on) => { (on ? G.jasno : G.ciemno).add(r.id); (on ? G.ciemno : G.jasno).delete(r.id); lampyTeraz(); };
/* ---------- punkty użycia ---------- */
export function przygotuj(hot, lampy) {
  lampyTeraz = lampy; SZ.przypisz(B.ITEMS); Y.ui.info = info; Y.ui.rece = (k) => { if (k === 'telefon') { AP.wylacz(); if (G.win === 'telefon') U.close(); } if (k === 'je' && G.hand && ZJ.JEDZ.includes(G.hand.k)) H.zjedz(); };
  for (const r of ROOMS) { const w = r.wlacznik; if (w && r.kind !== 'mag') hot({ x: w.x + w.dx * .04, y: r.y + 1.22, z: w.z + w.dz * .04, r: 1.35, L: () => [['E', lampOn(r) ? ['Zgaś światło', 'Lights off'] : ['Zapal światło', 'Lights on']]], E: () => { const on = !lampOn(r); przelacz(r, on); D.play('klik', w.x, r.y + 1.2, w.z); if (!on) Y.zgaszone(r); } }); const T = B.live.tab[r.id]; if (T) hot({ x: T.x + (T.S ? .1 : -.1), y: r.y + 1, z: T.z + 1.1, r: 1.5, on: () => !H.has('kreda'), L: () => [['E', ['Weź kredę', 'Take the chalk']]], E: () => { H.give('kreda'); info(['Kreda: przytrzymaj lewy przycisk i pisz po tablicy.', 'Chalk: hold the left button and write on the board.']); } }); }
  for (const h of B.hot) {
    if (h.id === 'alarm') hot({ ...h, on: () => !(S.alarm > 0), L: () => [['E', ['Alarm pożarowy: zbij szybkę', 'Fire alarm: break the glass']]], E: () => { D.play('szyba', h.x, h.y, h.z); const pali = Z.fires.length > 0; AL.start(pali ? 'ogien' : 'szybka'); if (!pali) zdarzenie({ typ: 'alarm', ...ja(), glos: 0 }); else Y.punkty(5, ['Alarm w porę', 'Raised the alarm in time']); } });
    if (h.id === 'pianino') hot({ ...h, L: () => [['E', ['Zagraj na pianinie', 'Play the piano']]], E: () => { TEL.pianino(() => { G.ach.oda = 1; info(['Pierwszy wers „Ody do radości” bez pomyłki.', 'The first line of the “Ode to Joy”, note perfect.']); for (const a of A) if (a.room === P.room && !R.busy(a)) { rel(a, JA, 6); R.nastroj(a, { r: .3 }); } }); zdarzenie({ typ: 'gra', ...ja(), glos: 14 }); } });
    if (h.id === 'lezanka') hot({ ...h, L: () => [['E', ['Poproś o pomoc', 'Ask for help']]], E: pielegniarka });
  }
  hot({ x: -1.1, y: .5, z: 13.2, r: 2, on: () => !G.hand, L: () => [['E', ['Weź piłkę', 'Take a ball']]], E: () => H.take('pilka') });
  for (const r of [BY.przebM, BY.przebK]) hot({ x: r.x0 + 2.2, y: 1.2, z: r.z0 + .7, r: 1.9, L: () => [['E', P.stroj ? ['Przebierz się z powrotem', 'Change back'] : ['Załóż strój na WF', 'Put on your PE kit']]], E: () => { if ((r === BY.przebK) !== P.fem) { info(['To nie twoja przebieralnia.', 'This isn’t your changing room.'], true); for (const a of A) if (a.room === r && !R.busy(a)) { rel(a, JA, -15); R.setT(.3 + q(), () => U.say(a, ['Hej! Wyjdź stąd!', 'Hey! Get out!'], 1.5, 1)); break; } return; } if (!P.stroj && !(G.bag.stroj > 0)) { info(['Strój został w domu.', 'You left your kit at home.'], true); return; } P.stroj = !P.stroj; D.play('papier'); info(P.stroj ? ['Biała koszulka, spodenki, trampki.', 'White T-shirt, shorts, trainers.'] : ['Z powrotem w swoim ubraniu.', 'Back in your own clothes.']); } });
}
function pielegniarka() { const a = by.lania; if (a.away || a.room !== BY.piel || R.busy(a)) { info(['Gabinet jest pusty. Bandaż bierzesz z szafki.', 'Nobody here. You take a bandage from the cabinet.']); P.hp = Math.min(100, P.hp + 20); return; } a.held = 40; const kon = (x) => { a.held = 2; U.say(a, x, 2.4, 1); }; U.dialog(a.name, P.hp < 60 ? ['Kto to pana tak urządził? Proszę siadać.'.replace('pana', P.fem ? 'panią' : 'pana'), 'Who did this to you? Have a seat.'] : ['Co dolega?', 'What’s the matter?'], [
  [['Opatrz mnie', 'Patch me up'], () => { P.hp = 100; S.t += 300; D.play('papier'); kon(['Gotowe. I proszę na siebie uważać.', 'All done. And do be careful.']); }, P.hp > 97],
  [['Chcę się położyć na kwadrans', 'I need to lie down for a while'], () => { if (G.need.sen < .3) { kon(['Wygląda na zdrową osobę. Na zajęcia.', 'You look perfectly healthy. Off to class.']); return; } G.wolno = S.t + 1500; G.need.sen = Math.max(0, G.need.sen - .5); S.t += 900; kon(['Wypisałam zwolnienie na te zajęcia.', 'I’ve written you a note for this class.']); }],
  [['Zwolnienie na resztę dnia (50 zł)', 'A sick note for the rest of the day (50 zł)'], () => { G.money -= 50; G.wolno = 24 * 3600; a.znane = a.jawne = true; kon(['Nie było pana tutaj. Zdrowia życzę.'.replace('pana', P.fem ? 'pani' : 'pana'), 'You were never here. Get well soon.']); }, G.money < 50 || (a.rel.ja || 0) < -10], [['Nic, dziękuję', 'Nothing, thanks'], () => { a.held = .5; }]]); }
/* ---------- szatnia: kurtka każdego ma numerek ---------- */
const kto = (k) => k.id === 'ja' ? ['twój', 'yours'] : [by[k.id].name, by[k.id].name];
/** najbliższa kurtka w środku kadru, do użycia klawiszem E */
export function kurtka(e, dir) { if (P.room?.id !== 'szatnia') return null; const wR = G.hand?.k === 'mebel' && G.hand.ref?.kind === 'coat' ? SZ.kurtki.find((k) => k.item === G.hand.ref) : null; let b = null, bd = .93; for (const k of SZ.kurtki) { if (wR ? k !== wR : !SZ.wisi(k)) continue; const x = k.x - e.x, y = k.y + 1.25 - e.y, z = k.z - e.z, m = hyp(x, y, z); if (m > 1.9 || Math.abs(k.x - P.x) > 1.4) continue; const c = (x * dir.x + clamp(y, -.35, .35) * dir.y + z * dir.z) / m; if (c > bd) { bd = c; b = k; } } if (!b) return null;
  if (wR) return { L: () => [['E', [`Odwieś na numerek ${b.nr}`, `Hang back on number ${b.nr}`]]], E: () => { const o = b.item; G.hand = null; Object.assign(o, { x: b.x, y: b.y, z: b.z, ry: b.ry, lv: b.lv, box: [...b.box], held: false, fly: false }); H.zjedz(); b.jest = false; SZ.zawies(b.id); D.play('papier'); zdarzenie({ typ: 'zwrot', ofiara: b.id, ...ja() }); } }; return { L: () => [['E', [`Numerek ${b.nr}: ${kto(b)[0]}`, `Number ${b.nr}: ${kto(b)[1]}`]]], E: () => przeszukaj(b) }; }
function przeszukaj(k) { const a = by[k.id], slad = (typ) => zdarzenie({ typ, ofiara: k.id, ...ja() }), nikt = (e, x) => { if (!e.widz.length) info(x); }, fi = Object.keys(G.fiolki).filter((f) => G.fiolki[f] > 0), NZ = { noz: ['nóż', 'the knife'], mlotek: ['młotek', 'the hammer'], wytrych: ['wytrych', 'the lockpick'], proca: ['procę', 'the slingshot'], zapalki: ['zapałki', 'the matches'] };
  U.dialog(t([`Numerek ${k.nr}`, `Number ${k.nr}`]) + (a ? ` · ${a.name}` : ''), k.kieszen.length ? ['W kieszeni jest coś twardego.', 'There’s something hard in the pocket.'] : ['Kurtka jak kurtka. Pachnie deszczem.', 'A coat like any other. It smells of rain.'], [
    [['Przeszukaj kieszenie', 'Search the pockets'], () => { const e = slad('kradziez'); D.play('papier'); if (k.kieszen.length) { const x = k.kieszen.pop(); if (x.startsWith('fiolka:')) { const f = x.slice(7); G.fiolki[f] = (G.fiolki[f] || 0) + 1; info([`W kieszeni: ${K.FIOLKI[f].n[0]}.`, `In the pocket: ${K.FIOLKI[f].n[1]}.`]); } else { H.give(x); info([`W kieszeni: ${(NZ[x] || H.NAMES[x])[0]}.`, `In the pocket: ${(NZ[x] || H.NAMES[x])[1]}.`]); } return; } if (k.zab) { info(['Kieszenie są już puste.', 'The pockets are already empty.']); return; } k.zab = true; G.money += k.kasa; const n = a?.sek && q() < .3; if (n) { a.znane = a.jawne = true; } info(n ? [`${k.kasa} zł i zmięta kartka: ${a.sek[0]}`, `${k.kasa} zł and a crumpled note: ${a.sek[1]}`] : [`${k.kasa} zł, bilet i chusteczki.`, `${k.kasa} zł, a ticket and some tissues.`]); void e; }],
    [['Zabierz kurtkę', 'Take the coat'], () => { k.item.held = true; H.take('mebel', k.item); D.play('papier'); nikt(slad('kradziez'), ['Nikt nie patrzył.', 'Nobody was looking.']); }],
    ...Object.keys(NZ).filter((x) => H.has(x)).map((x) => [[`Podrzuć do kieszeni: ${NZ[x][0]}`, `Plant in the pocket: ${NZ[x][1]}`], () => { H.oddaj(x); k.kieszen.push(x); D.play('papier'); nikt(slad('podrzut'), ['Podrzucone. Nikt nie widział.', 'Planted. Nobody saw.']); }]),
    ...fi.map((f) => [[`Podrzuć fiolkę: ${K.FIOLKI[f].n[0]}`, `Plant a vial: ${K.FIOLKI[f].n[1]}`], () => { G.fiolki[f]--; k.kieszen.push('fiolka:' + f); D.play('papier'); nikt(slad('podrzut'), ['Podrzucone. Nikt nie widział.', 'Planted. Nobody saw.']); }]),
    ...(H.has('noz') && k.stan !== 'pocieta' ? [[['Potnij kurtkę nożem', 'Slash the coat with the knife'], () => { SZ.zniszcz(k, 'pocieta'); D.play('papier', undefined, undefined, undefined, 1); slad('psucie'); }]] : []), ...(G.guma > 0 && k.stan === 'ok' ? [[['Wklej gumę do kieszeni', 'Stick gum in the pocket'], () => { G.guma--; SZ.zniszcz(k, 'guma'); D.play('fuj', undefined, undefined, undefined, .3); slad('psucie'); }]] : []),
    [['Zostaw', 'Leave it'], () => {}]].slice(0, 9), 'rozmowa'); }
/* ---------- dziekan ---------- */
export function uDziekana(a) { const d = G.doDziekana, x = d.why; a.held = 90; const kon = (m, p) => { G.doDziekana = null; a.held = 2; if (p) Y.punkty(p); U.say(a, m, 3, 1); }, pan = P.fem ? 'pani' : 'pan';
  U.dialog(a.name, [`Podobno: ${x[0].toLowerCase()}. ${P.fem ? 'Co pani ma' : 'Co pan ma'} na swoje usprawiedliwienie?`, `I’m told: ${x[1].toLowerCase()}. What do you have to say for yourself?`], [
    [['Przepraszam, to się nie powtórzy', 'I’m sorry, it won’t happen again'], () => kon(G.pkt > 60 ? ['Mam nadzieję. Proszę wracać na zajęcia.', 'I hope so. Back to class.'] : ['Słyszałem to już. To ostatnie ostrzeżenie.', 'I’ve heard that before. This is your last warning.'], G.pkt > 60 ? 2 : -4)],
    [['To nieporozumienie, ktoś mnie z kimś pomylił', 'A mix-up. Someone took me for somebody else'], () => { const n = A.filter((b) => b.mem.some((m) => m.kto === 'ja' && m.dzien === S.dzien && S.t - m.t < 3000)).length; if (n > 2 || q() < .45) kon([`Świadkowie mówią co innego. Proszę mi ${pan === 'pani' ? 'pani' : 'pan'} tu nie opowiadać.`, 'Witnesses say otherwise. Spare me the stories.'], -8); else kon(['Hm. To wyjaśnię to z prowadzącym.', 'Hm. I’ll take it up with the lecturer.'], 0); }],
    [[`Czy da się to załatwić inaczej? (150 zł)`, 'Could we settle this some other way? (150 zł)'], () => { G.money -= 150; rel(a, JA, 6); G.ach.lapowka = 1; kon(['Łódka sama się nie wyremontuje. Nie było tej rozmowy.', 'The boat won’t fix itself. This conversation never happened.'], 0); }, G.money < 150],
    [['Milcz', 'Say nothing'], () => kon(['Aha. To też jest odpowiedź.', 'I see. That is an answer too.'], -5)]]); }
/* ---------- zajęcia i zdarzenia ---------- */
export function podepnij() {
  const w0 = S.on.widzial, s0 = S.on.slyszal, zd0 = S.on.zdanie; S.on.widzial = (a, o, zna, wa) => { w0(a, o, zna, wa); KARY.widzial(a, o, zna); if (o.typ === 'gra' && a.cel?.zaj) Y.uwaga('pianino', a); }; S.on.slyszal = (a, o, d) => { s0(a, o, d); if (['wandal', 'runal', 'psucie', 'ciecie', 'strzal'].includes(o.typ)) {}  if (o.typ === 'gra' && a.cel?.zaj && a.cel.zaj.st === 'trwa' && q() < .4 && a.role === 'wykladowca') Y.uwaga('pianino', null); };
  S.on.zdarzylo = (o) => KARY.huk(o);
  S.on.zdanie = (z, i) => { zd0?.(z, i); ZJ.zdanie(z, i); if (z.r === P.room && WYK[z.subj]) ZE.zdanie(WYK[z.subj].z[i], z.i, PRZEDM[z.subj]); }; S.on.lekcja = (z, k) => { if (k === 'start') { const w = WYK[z.subj]; if (w && !z.wf) B.temat(z.r.id, [[`${PRZEDM[z.subj][0]}: ${w.t[0]}`, `${PRZEDM[z.subj][1]}: ${w.t[1]}`], w.tab]); ZJ.lista(z); } if (k === 'koniec') ZJ.koniec(z); };
  AL.on.start = (jak) => { if (P.seat && G.win !== 'pytania') { if (G.win) U.close(); } for (const k in S.zajecia) { const z = S.zajecia[k]; if (z.st === 'trwa') { z.st = 'czeka'; z.jest = false; z.stop = false; z.lista = false; z.pilka = null; } z.kolok = false; } G.lista = G.pyt = null; info(jak === 'proba' ? ['Próbny alarm. Wszyscy wychodzą na boisko.', 'Fire drill. Everyone out to the sports court.'] : jak === 'ogien' ? ['Pali się! Wychodź na boisko albo bierz gaśnicę.', 'Fire! Get out to the court, or grab an extinguisher.'] : ['Alarm! Wszyscy wychodzą na boisko.', 'Alarm! Everyone out to the sports court.'], true); };
  AL.on.koniec = () => { const b = P.room?.out && P.x > COURT.x0 - 4 && P.x < COURT.x1 + 4 && P.z > COURT.z0 - 4; if (b) Y.punkty(2, ['Wyjście na zbiórkę', 'Went to the assembly point']); info(['Koniec alarmu. Wracamy na zajęcia.', 'All clear. Back to class.']); };
  H.ui.kreda = () => { const z = ZJ.naMiejscu(), T = z && by[z.w]; if (T && Y.widzi(T) > .05) Y.uwaga('kreda', T); };
}
export function nowyDzien() { Y.nowyDzien(); KARY.czysto(); G.notes = {}; G.act = null; AP.wylacz(); ZE.wyczysc(); G.wfOk = 0; G.razyStroj = 0; G.lista = G.pyt = G.wf = null; G.razyLista = 0; delete G.ach.wcT; P.stroj = false; ogT = 0; G.ciemno.clear(); G.jasno.clear(); G.bag = Object.fromEntries(Object.entries({ zeszyt: 1, stroj: 1, telefon: 1, legitymacja: 1, kanapka: 0, butelka: 0, jablko: 0, drozdzowka: 0, zelki: 0, ...G.bag }).map(([k, v]) => [k, clamp(Number(v) || 0, 0, 20)])); G.bag.kanapka = Math.max(1, G.bag.kanapka); G.bag.butelka = Math.max(1, G.bag.butelka); if (S.alarm > 0) { S.alarm = 0; D.alarm(false); } S.zbiorka = undefined; }
/** krok w trakcie gry; sd — sekundy symulacji */
export function krok(dt, sd) {
  ZE.krok(dt); if (!sd) return; ZJ.krok(sd, sd * R.RATE); Y.pilnuj(sd, ZJ.moje()); Y.swiatlo(sd, lampOn, (r) => przelacz(r, true)); AL.krok(sd, Z.fires.length > 0);
  if (Z.fires.length) { ogT += sd; if (ogT > 11 && !(S.alarm > 0)) AL.start('ogien'); } else { if (ogT > 11 && G.sprayed > 1) { Y.punkty(10, ['Pożar ugaszony', 'Fire put out']); G.ach.gasil = 1; } ogT = 0; G.sprayed = 0; }
  if (S.dzien === 1 && S.t > BLOK[2][0] + 1500 && S.t < BLOK[2][1] && G.ach.proba !== 1 && !K.pol.st && !Z.fires.length) { G.ach.proba = 1; AL.start('proba'); }
  if (G.doDziekana && S.t > G.doDziekana.t) { const d = by.borsuk; if (!R.busy(d) && !d.away && !d.jail) Y.punkty(-10, ['Dziekan się nie doczekał', 'Kept the dean waiting']); G.doDziekana = null; }
  if (G.act === 'pisze' || G.act === 'spi') P.pit += (((G.act === 'spi' ? -1.25 : -.74)) - P.pit) * Math.min(1, dt * (G.act === 'spi' ? 3 : 1.6));
  U.lawka(G.win ? [] : [...ZJ.pasek(), ...(!P.seat && G.hand && ZJ.JEDZ.includes(G.hand.k) && G.hand.k !== 'taca' ? [['3', ['Zjedz', 'Eat it']]] : [])]); U.oko(G.podejrz, G.podejrz > .6 ? ['Ktoś patrzy!', 'Someone’s watching!'] : ['Ktoś zerka', 'Someone’s glancing']);
}
/** dokąd prowadzi znacznik, gdy to nie zajęcia: { x, y, z, n } albo null */
export function cel() { const na = (r, x, z, n) => { const l = r.lv - levelOf(P.y); if (!l || r.out || stair(P.x, P.z)) return { x, y: (r.out ? 0 : r.lv * LH) + 1.7, z, n: t(n) }; return { x: Math.abs(P.x - 17) < Math.abs(P.x - 38) ? 17.2 : 38.2, y: P.y + 1.6, z: 6.4, n: r.lv ? t([`piętro ${r.lv}`, `floor ${r.lv}`]) : t(['parter', 'ground floor']) }; };
  if (S.alarm > 0) return hyp(P.x + 17, P.z - 30) < 8 ? null : na({ lv: 0, out: false }, (COURT.x0 + COURT.x1) / 2, COURT.z0 + 4, ['zbiórka', 'assembly']); if (K.PR.czekamJa()) { const r = K.pol.pok; return P.room === r ? null : na(r, r.doors[0].x, r.doors[0].z, K.PR.czekamJa() === 'teraz' ? ['wejdź', 'go in'] : ['przesłuchanie', 'questioning']); } if (G.doDziekana) { const r = BY.dziekan; return P.room === r ? null : na(r, r.doors[0].x, r.doors[0].z, ['dziekan', 'the dean']); } const m = U.moje(); if (m?.subj === 'wf' && S.t > m.a - 1500 && S.t < m.a + 600) { if (!P.stroj && G.bag.stroj > 0) { const r = P.fem ? BY.przebK : BY.przebM; if (P.room !== r) return na(r, r.doors[0].x, r.doors[0].z, ['przebieralnia', 'changing room']); return null; } const pole = m.i % 3 === 0; if (pole && !WF.naTerenie({ pole }, P)) return na({ lv: 0 }, WF.POLE.sr[0], WF.POLE.sr[1], ['WF, boisko', 'PE, court']); if (!pole && P.room !== BY.gim) return na(BY.gim, P.room?.out ? -14 : 0, P.room?.out ? 17 : 8.25, ['WF, sala', 'PE, gym']); return null; } return undefined; }
/** klawisze; true — obsłużony */
export function klawisz(e) { const n = /^Digit([1-6])$/.exec(e.code); if (n) { ZJ.cyfra(+n[1]); return true; } if (G.foto && (e.code === 'KeyP' || e.code === 'Escape')) { AP.wylacz(); return true; } if (G.foto && (e.code === 'Space' || e.code === 'Enter')) { AP.pstryk(); return true; } if (e.code === 'KeyP') { TEL.telefon(); return true; } if (e.code === 'Tab') { TEL.plecak(); return true; } if (e.code === 'KeyH') { ZJ.reka(); return true; } if (e.code === 'Space' && ZJ.cwicz()) return true; if (e.code === 'Escape') { TEL.menu(); return true; } return false; }
void F; void need; void ZAJ;
