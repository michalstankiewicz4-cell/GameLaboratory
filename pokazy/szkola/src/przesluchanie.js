// Przesłuchania (właściciel, 2026-12-30): policjant zajmuje pokój i pyta po jednej osobie, a wezwani czekają na korytarzu. Wezwanie dostaje, kto zgłosi się
// jako świadek albo kogo wskażą inni, także dopiero w trakcie. Wynik jest po przesłuchaniu wszystkich. Każdy odpowiada z własnej pamięci i nie kłamie
// (złoczyńca odmawia odpowiedzi); kłamać może tylko gracz, więc jego alibi policjant sprawdza u osób, które mogły go widzieć.
import { hyp, PI, clamp } from './rdzen.js';
import { BY, H, DOORS, ZN, ZS, freeSpot } from './plan.js';
import * as L from './ludnosc.js';
import { P, G } from './stan.js';
import { przerwie } from './priorytety.js';
import { zeznanie, pol, on, hhmm } from './sledztwo.js';
import * as DW from './dowody.js';
const { S, A, by, q, cel, busy } = L, MAX = 18, OKNO = 420, POKOJ = 'dokt', kto = (id) => id === 'ja' ? { id: 'ja', name: P.name, first: P.name, fem: P.fem } : by[id], pan = (x, m, k) => x.fem ? k : m, Pan = (x) => pan(x, 'pan', 'pani');
/** gdzie kto był: co 10 s symulacji wpis [czas, pomieszczenie, x, z], tylko gdy coś się zmieniło; to samo dla gracza jest w G.gdzie */
let logT = 0; export function pamietajMiejsca(dt) { if ((logT -= dt) > 0) return; logT = 10; for (const a of A) { if (a.away || a.dead || a.pol || a.med) continue; const g = a.gdz ||= [], o = g.at(-1), p = a.p; if (!o || o[1] !== a.room?.id || hyp(o[2] - p.x, o[3] - p.z) > 3) { g.push([S.t, a.room?.id || 'dwor', p.x, p.z]); if (g.length > 900) g.shift(); } } }
const wtedy = (g, t) => { let o = null; for (const w of g || []) { if (w[0] > t) break; o = w; } return o; };
export const gdzieByl = (id, t) => id === 'ja' ? wtedy(G.gdzie, t) : wtedy(by[id]?.gdz, t);
/** czy x pamięta osobę id z okolic chwili t: 'tu' — w miejscu r, id pomieszczenia — gdzie indziej, null — nie widział */
export function pamieta(x, id, t, r) {
  if (id === 'ja') { const W = (x.widJa || []).filter((w) => Math.abs(w[0] - t) < OKNO); if (!W.length) return null; if (W.some((w) => w[1] === r)) return 'tu'; return W.sort((a, b) => Math.abs(a[0] - t) - Math.abs(b[0] - t))[0][1]; }
  const a = gdzieByl(x.id, t), b = gdzieByl(id, t); return a && b && a[1] === b[1] && hyp(a[2] - b[2], a[3] - b[3]) < 14 ? b[1] === r ? 'tu' : b[1] : null;
}
/** kogo x widział na miejscu zdarzenia o tej porze */
const naMiejscu = (x, s) => { const g = gdzieByl(x.id, s.t), R = []; if (!g || g[1] !== s.room.id || hyp(g[2] - s.x, g[3] - s.z) > 14) return R; for (const b of A) { if (b === x || b.id === s.ofiara || b.pol || b.med || b.dead) continue; const w = gdzieByl(b.id, s.t); if (w && w[1] === s.room.id && hyp(w[2] - s.x, w[3] - s.z) < 9 && hyp(w[2] - g[2], w[3] - g[3]) < 10) R.push([hyp(w[2] - s.x, w[3] - s.z), b.id]); } if ((x.widJa || []).some((w) => Math.abs(w[0] - s.t) < 200 && w[1] === s.room.id && (w[2] === undefined || hyp(w[2] - s.x, w[3] - s.z) < 9))) R.push([0, 'ja']); return R.sort((a, b) => a[0] - b[0]).map((o) => o[1]).slice(0, 3); };

/* ---------- protokół ---------- */
export const wpis = (k, a, b) => { pol.prot.push({ t: S.t, k, a, b }); if (pol.prot.length > 400) pol.prot.shift(); };
/** treść okienka w menu deweloperskim */
export function protokol() { const s = pol.sprawa, st = { jedzie: ['Policja jedzie.', 'The police are on the way.'], idzie: ['Policja idzie na miejsce.', 'The police are walking to the scene.'], ogledziny: ['Oględziny miejsca.', 'Examining the scene.'], pyta: ['Trwają przesłuchania.', 'Questioning in progress.'], werdykt: ['Policjant podejmuje decyzję.', 'The officer is deciding.'], odjazd: ['Sprawa zakończona.', 'The case is closed.'] }[pol.st] || ['Nie ma teraz śledztwa.', 'No investigation right now.']; if (!s) return { opis: [st], w: [] };
  const im = (z) => kto(z.id)?.name || '?', cz = pol.kol.filter((z) => z !== pol.cur).map(im), O = Object.entries(obciaz()).sort((a, b) => b[1].w - a[1].w).slice(0, 4).map(([k, o]) => `${kto(k)?.name}: ${o.w.toFixed(2)} (${o.sw.size})`);
  return { opis: [st, [`Ofiara: ${kto(s.ofiara)?.name}, ${hhmm(s.t)}, ${s.room.name[0]}`, `Victim: ${kto(s.ofiara)?.name}, ${hhmm(s.t)}, ${s.room.name[1]}`], ...(pol.pok ? [[`Pokój: ${pol.pok.name[0]}. Teraz: ${pol.cur ? im(pol.cur) : 'nikt'}`, `Room: ${pol.pok.name[1]}. Now: ${pol.cur ? im(pol.cur) : 'nobody'}`], [`Czekają: ${cz.join(', ') || 'nikt'}`, `Waiting: ${cz.join(', ') || 'nobody'}`]] : []), ...(O.length ? [[`Obciążenie (świadków): ${O.join('; ')}`, `Suspicion (witnesses): ${O.join('; ')}`]] : [])], w: pol.prot.map((x) => ({ t: hhmm(x.t), k: x.k, a: x.a, b: x.b })) }; }

/* ---------- wezwania ---------- */
const SKAD = { zglosil: ['zgłasza się jako świadek', 'volunteers as a witness'], znalazl: ['znalezienie ciała', 'found the body'], wskazany: ['wskazanie przez świadka', 'named by a witness'], alibi: ['sprawdzenie alibi', 'checking an alibi'], policja: ['wezwanie policji', 'summoned by the police'], zdjecie: ['zdjęcie z miejsca zdarzenia', 'a photo from the scene'], slad: ['rzecz znaleziona na miejscu', 'belongings found at the scene'] };
/** wzywa osobę; ta sama drugi raz tylko wtedy, gdy jest nowe pytanie (alibi) */
export function wezwij(id, skad, od = null) {
  const x = kto(id), w = pol.kol.find((z) => z.id === id) || (pol.cur?.id === id ? pol.cur : null); if (!x || id === pol.sprawa?.ofiara || x.dead || x.jail || x.pol || x.med) return false; if (w) return true; if (pol.byli.has(id) && skad !== 'alibi') return false; if (pol.ile >= MAX && id !== 'ja' && skad !== 'alibi' || pol.ile > MAX + 6) return false;
  if (id !== 'ja' && x.away) { wpis('info', [`${x.name}: ${pan(x, 'nieobecny', 'nieobecna')} w budynku`, `${x.name}: not in the building`]); return false; }
  const z = { id, skad, od, t: 0, prob: 0, drugi: pol.byli.has(id) }; pol.kol.push(z); pol.ile++; wpis('wezwanie', [`Wezwanie: ${x.name}. Powód: ${SKAD[skad][0]}${od ? ` (${kto(od)?.name})` : ''}${z.drugi ? ', ponownie' : ''}.`, `Summoned: ${x.name}. Reason: ${SKAD[skad][1]}${od ? ` (${kto(od)?.name})` : ''}${z.drugi ? ', again' : ''}.`]);
  if (id === 'ja') { on.policja(skad === 'zglosil' ? 'zgloszony' : 'wezwanyJa', od && kto(od), pol.pok); pol.szuk = skad === 'zglosil' ? 40 : 0; } return true;
}
/** kolejka na korytarzu: miejsca wzdłuż ścian, od drzwi pokoju, nie przed cudzymi drzwiami */
function miejsca(r) { const d = r.doors[0], R = [], y = r.lv * H; for (let i = 1; i < 26; i++) for (const s of [-1, 1]) for (const [z, yaw] of [[ZN + .62, 0], [ZS - .62, PI]]) { const x = d.x + s * (.5 + i * .82); if (x < 1 || x > 47 || !L.wolne(r.lv, x, z)) continue; if (DOORS.some((e) => Math.abs(e.y - y) < 1 && e.ax === 'x' && Math.abs(e.x - x) < e.w / 2 + .45 && Math.abs(e.z - z) < 1.2)) continue; R.push({ x, z, y, yaw }); } return R; }
const CZEKA = ['czeka na przesłuchanie', 'is waiting to be questioned'];
function naKorytarz(x) { const n = pol.miejsca.find((m) => !m.kto || m.kto === x.id || !pol.kol.some((z) => z.id === m.kto)); if (!n) return; n.kto = x.id; const u = q(); cel(x, 'zeznaje', CZEKA, [{ x: n.x, z: n.z, y: n.y, yaw: n.yaw, v: 1.7, pose: u < .5 ? 'telStoi' : 'gada', prop: u < .5 ? 'telefon' : null, dur: 1e9 }]); }
const przyDrzwiach = (p) => { const d = pol.pok.doors[0]; return Math.abs(p.y - pol.pok.lv * H) < 1.3 && hyp(p.x - d.x, p.z - d.z) < 13; };

/* ---------- początek: pokój i pierwsi świadkowie ---------- */
export function zacznij() {
  const s = pol.sprawa, [a] = pol.L, r = pol.pok = BY[POKOJ]; S.zajety = r.id; pol.st = 'pyta'; pol.cur = null; pol.kol = []; pol.byli = new Set(); pol.ile = 0; pol.alibi = []; pol.miejsca = miejsca(r); pol.zwrot = []; pol.czas = 0; pol.szuk = 0;
  const y = r.lv * H, w = [r.x0 + 2.1, r.z0 + 3.4], o = [w, [w[0] + 1.35, w[1]]].map(([x, z]) => L.wolne(r.lv, x, z) ? [x, z] : freeSpot(r.lv, x, z)); pol.m = o; for (const x of A) if (x.room === r && !x.pol && !busy(x) && !x.ster) { x.cel = null; x.steps = null; x.step = null; x.path = null; if (x.seat) { x.seat.who = null; x.seat = null; } x.zm = ['policja zajęła pokój', 'the police have taken the room']; }
  cel(a, 'praca', ['prowadzi przesłuchania', 'is questioning witnesses'], [{ x: o[0][0], z: o[0][1], y, yaw: PI / 2, pose: 'dziennikS', prop: 'dziennik', dur: 1e9 }]); wpis('info', [`Przesłuchania: ${r.name[0].toLowerCase()}.`, `Questioning takes place in: ${r.name[1]}.`]); on.policja('pokoj', null, r);
  if (s.znalazl && by[s.znalazl]) wezwij(s.znalazl, 'znalazl'); DW.wezwania();
  const K = A.filter((x) => !x.pol && !x.med && !x.dead && !x.away && !busy(x)).map((x) => { const M = x.mem.filter((m) => m.dzien === s.dzien && Math.abs(m.t - s.t) < 2400 && m.typ !== 'klotnia' && !(m.typ === 'cialo' && m.t > s.t + 900 && !m.kto)), kogo = M.find((m) => m.kto), w = M.reduce((n, m) => Math.max(n, m.kto ? 3 : m.w ? 2.4 : m.typ === 'halas' ? .5 : 1), 0); return { x, w, lubi: kogo ? x.rel[kogo.kto] || 0 : 0 }; }).filter((o) => o.w > 0 && o.x.id !== S.zly && o.x.id !== s.kto).sort((u, v) => v.w - u.w); let n = 0;
  for (const o of K) { if (n >= 7) break; if (q() < clamp(o.w / 3 + .1 - (o.lubi > 40 ? .7 : 0) + o.x.odw * .15) && wezwij(o.x.id, 'zglosil')) n++; } if (!pol.kol.length) for (const o of K.slice(0, 2)) wezwij(o.x.id, 'policja');
}
/** gracz sam zgłasza się na świadka */
export const zglosJa = () => pol.st === 'pyta' ? wezwij('ja', 'zglosil') : (pol.jaChce = true); export const mozeZglosic = () => ['jedzie', 'idzie', 'ogledziny', 'pyta'].includes(pol.st) && !pol.jaChce && !pol.byli?.has('ja') && !pol.kol?.some((z) => z.id === 'ja');
export const czekamJa = () => pol.st === 'pyta' && (pol.cur?.id === 'ja' ? 'teraz' : pol.kol.some((z) => z.id === 'ja') ? 'kolejka' : null);

/* ---------- jedno przesłuchanie: kwestie po kolei ---------- */
const nr = (r) => r.name[0].toLowerCase(), nazwy = (I, i) => { const N = I.map((id) => kto(id).name), o = N.pop(); return N.length ? `${N.join(', ')}${i ? ' and ' : ' i '}${o}` : o; };
function scenariusz(x) {
  const s = pol.sprawa, a = pol.L[0], R = [], T = hhmm(s.t), mow = (u, txt, f) => R.push({ u, txt, f }), pyt = (p, o, f) => { mow(a, p); mow(x, o, () => { wpis('pytanie', p, o); f?.(); }); }, z1 = pol.cur, winny = s.kto === x.id || x.id === S.zly && S.zly === s.kto;
  if (!z1.drugi) { const z = zeznanie(x, s); pyt([`${x.name}, tak? Co ${Pan(x)} ${pan(x, 'widział', 'widziała')} około ${T}?`, `${x.name}, right? What did you see around ${T}?`], z.txt, () => { pol.zez.push({ kto: x.id, z }); G.zeznania.push({ dzien: S.dzien, kto: x.name, txt: z.txt }); on.policja('zeznanie', x, z); if (z.kto) wezwij(z.kto, 'wskazany', x.id); });
    if (!z.uchyl) { const M = naMiejscu(x, s); if (M.length) pyt(['Kto jeszcze tam był?', 'Who else was there?'], [`${pan(x, 'Widziałem', 'Widziałam')} tam: ${nazwy(M, 0)}.`, `I saw ${nazwy(M, 1)} there.`], () => { for (const id of M) { pol.obecni.push({ kto: id, sw: x.id }); wezwij(id, 'wskazany', x.id); } }); }
    for (const o of pol.slady) if (o.id === x.id && !o.pyt) { o.pyt = true; const g = DW.ktoGrzebal(x), c = DW.FANT[o.co].co(x); pyt([`Na miejscu leży ${c[0]}. Jak to się tam znalazło?`, `At the scene we found ${c[1]}. How did it get there?`], g ? [`Nie wiem, ale ${pan(x, 'widziałem', 'widziałam')}, kto grzebał w mojej kurtce: ${kto(g).name}.`, `I don’t know, but I saw who was going through my coat: ${kto(g).name}.`] : winny ? ['Wolę nie odpowiadać na to pytanie.', 'I’d rather not answer that.'] : [`Nie wiem. ${pan(x, 'Zostawiłem', 'Zostawiłam')} to w szatni.`, 'I don’t know. I left it in the cloakroom.'], () => { if (g) { pol.zwrot.push({ id: x.id, kto: g }); wezwij(g, 'wskazany', x.id); } }); }
    if (['wskazany', 'policja', 'zdjecie', 'slad'].includes(z1.skad) || winny) { const g = gdzieByl(x.id, s.t), r = g && BY[g[1]]; if (winny) pyt([`Gdzie ${Pan(x)} ${pan(x, 'był', 'była')} około ${T}?`, `Where were you around ${T}?`], ['Wolę nie odpowiadać na to pytanie.', 'I’d rather not answer that.'], () => { pol.odmowa.push(x.id); }); else if (r) { const K = A.filter((b) => b !== x && !b.dead && !b.away && !b.pol && !b.med && pamieta(b, x.id, s.t, r.id) === 'tu').sort((u, v) => (v.post === r.id) - (u.post === r.id))[0]; pyt([`Gdzie ${Pan(x)} ${pan(x, 'był', 'była')} około ${T}? Kto to potwierdzi?`, `Where were you around ${T}? Who can confirm it?`], K ? [`Miejsce: ${nr(r)}. ${pan(K, 'Widział', 'Widziała')} mnie ${K.name}.`, `${r.name[1]}. ${K.name} saw me.`] : [`Miejsce: ${nr(r)}. Nikogo tam nie było.`, `${r.name[1]}. There was nobody else.`], () => { if (r !== s.room) { pol.alibi.push({ kto: x.id, r: r.id, t: s.t, u: K ? [K.id] : [], odp: {} }); if (K) wezwij(K.id, 'alibi', x.id); } }); } } }
  for (const al of pol.alibi) if (al.u.includes(x.id) && !al.odp[x.id]) { const o = kto(al.kto), r = BY[al.r], w = pamieta(x, al.kto, al.t, al.r), tam = gdzieByl(x.id, al.t)?.[1] === al.r, r2 = w && w !== 'tu' ? BY[w] : null, odp = w === 'tu' ? [`Tak, ${pan(x, 'widziałem', 'widziałam')}. ${o.name}, zgadza się.`, `Yes, I saw them there. ${o.name}, that’s right.`] : r2 ? [`Nie. ${o.name}, o tej porze: ${nr(r2)}. Tam ${pan(x, 'widziałem', 'widziałam')} tę osobę.`, `No. At that time I saw ${o.name} somewhere else: ${r2.name[1]}.`] : tam ? [`${pan(x, 'Byłem', 'Byłam')} tam cały czas i nie ${pan(x, 'widziałem', 'widziałam')} tej osoby.`, 'I was there the whole time and I did not see them.'] : ['Nie wiem, wtedy mnie tam nie było.', 'I don’t know, I wasn’t there then.'];
    pyt([`${o.name} mówi, że około ${hhmm(al.t)} to było miejsce: ${nr(r)}. Czy to prawda?`, `${o.name} claims to have been in: ${r.name[1]}, around ${hhmm(al.t)}. Is that true?`], odp, () => { al.odp[x.id] = w === 'tu' ? 'tak' : r2 ? 'nie' : tam ? 'brak' : 'niewiem'; if (r2 && r2 === s.room) pol.obecni.push({ kto: al.kto, sw: x.id }); }); }
  if (!R.length) pyt(['Czy coś się jeszcze przypomniało?', 'Has anything else come back to you?'], ['Nie, to wszystko.', 'No, that’s all.']); mow(a, ['Dziękuję. Następna osoba, proszę.', 'Thank you. Next, please.']); return R;
}
const pusty = (id) => { for (const m of pol.miejsca) if (m.kto === id) m.kto = null; };
function koniecOsoby() { const z = pol.cur; pol.cur = null; pol.scen = null; if (!z) return; pol.byli.add(z.id); const x = by[z.id]; if (x && x.cel?.k === 'zeznaje') { x.cel = null; x.steps = null; x.step = null; x.zm = ['jest po przesłuchaniu', 'has been questioned']; } }
/** alibi gracza: policjant sprawdza je u wskazanych osób i u tego, kto w tym miejscu pracuje */
export function alibiJa(rid, kogo) { const s = pol.sprawa; if (rid === s.room.id) { pol.obecni.push({ kto: 'ja', sw: 'ja' }); return; } const prac = A.filter((b) => b.post === rid && !b.dead && !b.away && b.role !== 'sprzataczka').map((b) => b.id), u = [...new Set([...kogo, ...prac.slice(0, 1)])]; pol.alibi.push({ kto: 'ja', r: rid, t: s.t, u, odp: {} }); for (const id of u) wezwij(id, 'alibi', 'ja'); }
export const zapiszJa = (p, o) => wpis('pytanie', [`${P.name}: ${p[0]}`, `${P.name}: ${p[1]}`], o);
export const koniecJa = () => { koniecOsoby(); };

/* ---------- wynik ---------- */
/** obciążenie podejrzanych: { waga, powody, świadkowie } — zeznania, obecność na miejscu, alibi, ślady i kłamstwa gracza */
export function obciaz(dowody = null) {
  const O = {}, s = pol.sprawa, add = (k, w, why, sw) => { const o = O[k] ||= { w: 0, why: [], sw: new Set() }; o.w += w; if (w > 0 && !o.why.some((y) => y[0] === why[0])) o.why.push(why); if (sw && sw !== 'ja') o.sw.add(sw); };
  for (const z of pol.zez) if (z.z.kto) add(z.z.kto, z.z.w / 9, ['wskazanie świadka', 'named by a witness'], z.kto);
  const ob = {}; for (const o of pol.obecni) { const k = ob[o.kto] ||= new Set(); if (k.has(o.sw)) continue; k.add(o.sw); add(o.kto, k.size > 3 ? 0 : k.size > 1 ? .1 : .2, ['obecność na miejscu zdarzenia', 'seen at the scene'], o.sw); }
  for (const al of pol.alibi) { const V = Object.entries(al.odp); for (const [id, o] of V) if (o === 'nie') add(al.kto, .5, ['świadek przeczy alibi', 'a witness contradicts the alibi'], id); else if (o === 'brak' && !V.some((v) => v[1] === 'tak')) add(al.kto, .25, ['nikt nie potwierdza alibi', 'nobody confirms the alibi'], id); if (V.some((v) => v[1] === 'tak') && !V.some((v) => v[1] === 'nie')) add(al.kto, -.4, ['potwierdzone alibi', 'confirmed alibi']); }
  for (const id of pol.odmowa) add(id, .3, ['odmowa odpowiedzi', 'refused to answer']); DW.waga(add); dowody?.(add); void s; return O;
}
/** kto odpowiada: gracza można zatrzymać dopiero wtedy, gdy obciąża go więcej niż jeden świadek */
export const winny = (O) => Object.entries(O).filter(([k, o]) => o.w >= .95 && (k === 'ja' ? o.sw.size >= 2 : by[k] && !by[k].dead && !by[k].jail)).sort((x, y) => y[1].w - x[1].w)[0] || null;

/** gracz mimo wezwań nie przychodzi: śledztwo toczy się dalej, a to też jest poszlaka */
function nieStawil(z) { pol.kol.splice(pol.kol.indexOf(z), 1); pol.byli.add('ja'); G.klam.push(.3); wpis('info', [`${P.name}: nie stawia się na przesłuchanie.`, `${P.name}: fails to appear.`]); }

/* ---------- krok ---------- */
export function krok(dt) {
  const [a, b] = pol.L, r = pol.pok, d = r.doors[0], s = pol.sprawa, y = r.lv * H; pol.czas += dt; if (pol.jaChce) { pol.jaChce = false; wezwij('ja', 'zglosil'); }
  // przesłuchujący nie odchodzi od stołu
  if (!busy(a) && !a.ster && !a.path && hyp(a.p.x - pol.m[0][0], a.p.z - pol.m[0][1]) > .8 && a.cel?.why[0] === 'prowadzi przesłuchania') a.cel = null; if (!a.cel && !busy(a)) cel(a, 'praca', ['prowadzi przesłuchania', 'is questioning witnesses'], [{ x: pol.m[0][0], z: pol.m[0][1], y, yaw: PI / 2, pose: 'dziennikS', prop: 'dziennik', dur: 1e9 }]);
  const gotowy = a.step?.jest && a.room === r;
  // wezwani idą na korytarz; kto uciekł albo ewakuował się, wraca, gdy może
  if ((pol.wT = (pol.wT || 0) - dt) < 0) { pol.wT = 1; for (const z of [...pol.kol]) { if (z === pol.cur || z.id === 'ja') continue; const x = by[z.id]; if (x.dead || x.jail || x.away) { pol.kol.splice(pol.kol.indexOf(z), 1); pusty(z.id); continue; } if (x.cel?.k !== 'zeznaje' && przerwie(x, 'zeznaje') && !(x.cel?.zaj && x.role === 'wykladowca') && !(x.held > 0)) naKorytarz(x); } }
  // drugi policjant: po graczu tylko wtedy, gdy ktoś go wskazał albo sam się zgłosił i nie przychodzi
  const ja = pol.kol.find((z) => z.id === 'ja'); if (!busy(b) && !b.ster) { if (ja && !przyDrzwiach(P) && !(P.ko > 0) && P.room !== r) { if ((pol.szuk -= dt) < 0) { const dl = hyp(P.x - b.p.x, P.z - b.p.z); if (dl < 2 && Math.abs(P.y - b.p.y) < 1.2) { ja.prob++; pol.szuk = 45; b.path = null; b.face = Math.atan2(P.x - b.p.x, P.z - b.p.z); S.say(b, [`${pan(P, 'Proszę pana', 'Proszę pani')}, proszę na przesłuchanie. ${r.name[0]}, pierwsze piętro.`, `You’re wanted for questioning. ${r.name[1]}, first floor.`], 3, 1); on.policja('proszeJa', null, r); wpis('info', [`${P.name}: wezwanie doręczone (${ja.prob}).`, `${P.name}: summons delivered (${ja.prob}).`]); if (ja.prob > 3) nieStawil(ja); } else { pol.szuk = 2.5; const g = Math.atan2(b.p.x - P.x, b.p.z - P.z); cel(b, 'praca', ['szuka cię, bo masz wezwanie', 'is looking for you, you’ve been summoned'], [{ x: P.x + Math.sin(g) * 1.1, z: P.z + Math.cos(g) * 1.1, y: P.y, v: 2, dur: 60, pose: 'gada' }]); } } } else if (b.cel?.why[0] !== 'pilnuje kolejki') { cel(b, 'praca', ['pilnuje kolejki', 'is watching the queue'], [{ x: d.x + 1.05, z: ZN + .75, y, yaw: 0, pose: 'gada', dur: 1e9 }]); } }
  if (!gotowy) return;
  if (!pol.cur) { const T = pol.kol; if (!T.length || S.t > 17.35 * 3600) { pol.st = 'werdykt'; pol.t = 6; S.say(a, ['To wszyscy. Proszę chwilę poczekać.', 'That’s everyone. Please wait a moment.'], 2, 1); wpis('info', ['Wszyscy przesłuchani.', 'Everyone has been questioned.']); return; } const naMiejsc = (z) => z.id === 'ja' ? przyDrzwiach(P) || P.room === r : by[z.id].cel?.k === 'zeznaje' && by[z.id].step?.jest && !busy(by[z.id]), z = T.find(naMiejsc); for (const x of T) x.t += dt; if (!z) { const o = T[0]; if (o.id !== 'ja' && o.t > 90) { T.shift(); pusty(o.id); wpis('info', [`${kto(o.id).name}: nie przychodzi.`, `${kto(o.id).name}: does not turn up.`]); } return; }
    T.splice(T.indexOf(z), 1); pusty(z.id); pol.cur = z; pol.t = 60; pol.scen = null; if (z.id === 'ja') { on.policja('twojaKolej', null, r); pol.t = 75; } else { const x = by[z.id]; cel(x, 'zeznaje', ['zeznaje', 'is giving a statement'], [{ x: pol.m[1][0], z: pol.m[1][1], y, yaw: -PI / 2, v: 1.8, pose: 'gada', dur: 1e9 }]); } return; }
  const z = pol.cur; pol.t -= dt;
  if (z.id === 'ja') { if (z.rozm || G.win || P.ko > 0) return; if (P.room === r && hyp(P.x - a.p.x, P.z - a.p.z) < 2.6) { z.rozm = true; a.face = Math.atan2(P.x - a.p.x, P.z - a.p.z); on.pytaj(s); } else if (pol.t < 0) { pol.cur = null; pol.kol.push(z); z.t = 0; z.prob++; wpis('info', [`${P.name}: nie wchodzi, kolej na następnych.`, `${P.name}: does not come in, moving on.`]); if (z.prob > 3) nieStawil(z); } return; }
  const x = by[z.id]; if (busy(x) || x.cel?.k !== 'zeznaje') { pol.cur = null; if (!x.dead) { z.t = 0; pol.kol.push(z); } return; } if (!pol.scen) { if (!x.step?.jest) { if (pol.t < 0) koniecOsoby(); return; } pol.scen = scenariusz(x); pol.kt = .6; pol.ki = 0; }
  if ((pol.kt -= dt) > 0) return; const k = pol.scen[pol.ki++]; if (!k) { koniecOsoby(); return; } const blisko = Math.abs(P.y - y) < 1.5 && hyp(P.x - d.x, P.z - d.z) < 9; S.say(k.u, k.txt, 2, 1); k.f?.(); pol.kt = (1.4 + k.txt[0].length * .08) * (blisko ? 1 : .55);
}
/** sprzątanie po śledztwie i na koniec dnia */
export function zakoncz() { S.zajety = null; pol.kol = []; pol.cur = null; pol.scen = null; pol.pok = null; pol.jaChce = false; for (const x of A) if (x.cel?.k === 'zeznaje') { x.cel = null; x.steps = null; x.step = null; x.zm = ['policja skończyła', 'the police have finished']; } }
