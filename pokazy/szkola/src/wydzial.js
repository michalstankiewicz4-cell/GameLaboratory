// Jak wydział radzi sobie z kłopotami (właściciel, 2027-01-01): zastępstwa za nieobecnych prowadzących, odwołane zajęcia i kartki na drzwiach, zamknięty budynek
// w czasie śledztwa, rozmowy studentów z dziekanem i minuta ciszy. Dziekanat działa tylko na podstawie tego, o czym sam się dowiedział (lacznosc.js).
import { hyp } from './rdzen.js';
import { S, A, by, busy, cel, setT, rel, nastroj, nastepne, brak, uczy, widzi, q, RATE } from './ludnosc.js';
import { BY } from './plan.js';
import { ZAJ, BLOK, GRUPY } from './obsada.js';
import { przerwie } from './priorytety.js';
import { grupa } from './grupy.js';
import { pol, sprawy, hhmm } from './sledztwo.js';
import { P } from './stan.js';
import * as LA from './lacznosc.js';
import * as ZL from './zaloba.js';
export const on = { ja: () => {} };
const BIURO = ['grazyna', 'ela', 'borsuk'], imie = (a) => a.name;
/** wolna osoba z dziekanatu albo dziekan */
const urzednik = (f = () => true) => BIURO.map((id) => by[id]).find((a) => !busy(a) && !a.jail && !a.p.rag && przerwie(a, 'zglasza') && f(a)) || null;
/* ---------- zastępstwa ---------- */
/** czy dziekanat wie, że tej osoby dziś nie będzie: o wczorajszym wie od rana, o dzisiejszym tylko wtedy, gdy ktoś powiedział */
const wieOBraku = (u, T) => { if (!T.dead && !T.jail && !(T.szpital >= S.dzien)) return false; /* wyszedł do domu i nikomu nie powiedział */ const dzis = sprawy.some((s) => s.ofiara === T.id) || LA.wiesci.some((n) => n.o === T.id) || T.jailDzis === S.dzien; return !dzis || LA.wiesci.some((n) => n.o === T.id && LA.zna(u, n)); };
const ileMa = (id) => { const r = new Set(); for (const g of GRUPY) ZAJ[g].forEach((z, i) => z?.[1] === id && r.add(i + z[0])); return r.size; };
function przydziel(i, r, c, T) { const k = i + r; for (const g of GRUPY) if (ZAJ[g][i]?.[0] === r) ZAJ[g][i] = [r, c.id, ZAJ[g][i][2]]; (S.zast ||= {})[k] = T.name; const z = S.zajecia[k]; if (z) { z.w = c.id; z.zast = T.name; z.jest = false; } }
function zastepstwa() {
  for (let i = 0; i < 5; i++) { if (S.t < BLOK[i][0] - 3000 || S.t > BLOK[i][0] + 300) continue; const byly = new Set();
    for (const g of GRUPY) { const w = ZAJ[g][i]; if (!w || byly.has(w[0])) continue; byly.add(w[0]); const T = by[w[1]], k = i + w[0]; if (!brak(T) || S.zajecia[k]?.st === 'koniec') continue; const u = urzednik((a) => wieOBraku(a, T)); if (!u) continue;
      const K = w[2] === 'muz' ? [] : A.filter((c) => uczy(c) && !brak(c) && !c.away && LA.odbierze(c) && !GRUPY.some((h) => ZAJ[h][i]?.[1] === c.id) && !(c.odmowil?.has(k))).sort((x, y) => ileMa(x.id) - ileMa(y.id)), c = K[0];
      if (c) { (c.odmowil ||= new Set()).add(k); LA.zadzwon(u, c, { why: ['szuka zastępstwa za nieobecną osobę', 'is looking for a substitute'], dur: 12, x: [`Tu dziekanat. Potrzebne zastępstwo na ${hhmm(BLOK[i][0])}, sala: ${BY[w[0]].name[0].toLowerCase()} ${BY[w[0]].no || ''}.`, `Dean’s office here. We need a substitute at ${hhmm(BLOK[i][0])}, ${BY[w[0]].name[1]} ${BY[w[0]].no || ''}.`], odp: ['Dobrze, wezmę te zajęcia.', 'All right, I’ll take that class.'], f: (b) => przydziel(i, w[0], b, T) }); return; }
      if (S.t > BLOK[i][0] - 1200) { odwolanie(u, [k], null, ['Zajęcia są odwołane, nie ma zastępstwa.', 'The class is cancelled, there’s no substitute.']); return; } } }
}
/* ---------- odwołane zajęcia ---------- */
/** dziekanat pisze do kadry; studenci dowiadują się od prowadzących, od siebie nawzajem albo z kartki na drzwiach */
function odwolanie(u, klucze, gr, txt) {
  cel(u, 'zglasza', ['pisze do prowadzących o odwołanych zajęciach', 'is messaging lecturers about cancelled classes'], [{ dur: 20, pose: 'telStoi', prop: 'telefon' }]); const n = LA.wiesc('odwolane', klucze.join() + (gr || ''), txt, { keys: klucze, gr, kartka: S.t + 150 });
  for (const k of klucze) { const i = +k[0], r = BY[k.slice(1)], w = Object.values(ZAJ).map((L) => L[i]).find((z) => z?.[0] === r.id); if (!w) continue; const z = S.zajecia[k] ||= { i, r, w: w[1], subj: w[2], a: BLOK[i][0], b: BLOK[i][1], kto: new Set(), seg: -1 }; if (z.st === 'trwa' || z.st === 'koniec') continue; z.st = 'koniec'; z.odwolane = true; z.wiesc = n; }
  if (gr) (S.wolneGr ||= {})[gr] = true; LA.dowiedz(u, n); for (const b of A) if (grupa(b) !== 'student' && !b.pol && LA.moze(u, b)) setT((10 + q() * 70) / RATE, () => LA.dowiedz(b, n, `SMS: ${u.id}`));
}
/** po wiadomości o śmierci dziekanat odwołuje następne zajęcia, a grupie ofiary daje wolne do końca dnia */
function poSmierci() {
  for (const n of LA.wiesci) { if (n.typ !== 'smierc' || n.biuro) continue; const u = urzednik((a) => LA.zna(a, n)); if (!u) continue; n.biuro = true; const gr = by[n.o].gr || null, i = BLOK.findIndex((b) => b[0] > S.t + 240), K = new Set(); for (let j = 0; j < 5; j++) { if (BLOK[j][0] < S.t + 240) continue; for (const g of GRUPY) { const z = ZAJ[g][j]; if (!z) continue; if (j === i || g === gr && !GRUPY.some((h) => h !== gr && ZAJ[h][j]?.[0] === z[0])) K.add(j + z[0]); } } if (!K.size && !gr) continue;
    odwolanie(u, [...K], gr, i >= 0 ? [`Po tym, co się stało, zajęcia o ${hhmm(BLOK[i][0])} są odwołane.${gr ? ` Grupa ${gr} ma dziś wolne.` : ''}`, `After what has happened, classes at ${hhmm(BLOK[i][0])} are cancelled.${gr ? ` Group ${gr} is free for the rest of the day.` : ''}`] : [`Po tym, co się stało, grupa ${gr} ma dziś wolne.`, `After what has happened, group ${gr} is free for the rest of the day.`]); return; }
}
/** kto stanie pod drzwiami albo wejdzie do pustej sali, ten czyta kartkę i już wie */
function kartki() {
  for (const k in S.zajecia) { const z = S.zajecia[k]; if (!z.odwolane) continue; const n = z.wiesc, d = z.r.doors[0]; if (n && S.t < n.kartka) continue; if (S.t > z.b) continue;
    const czyta = (p) => Math.abs(p.y - d.y) < 1.4 && hyp(p.x - d.x, p.z - d.z) < 2.2; for (const a of A) { if (busy(a)) continue; const c = a.cel; if (!(c?.zaj === z && a.wieO?.has(k)) && (!(c?.zaj === z && (a.room === z.r || czyta(a.p)) || c?.k === 'czekaj' && czyta(a.p) && nastepne(a)?.r === z.r))) continue; (a.wieO ||= new Set()).add(k); if (n) LA.dowiedz(a, n, 'kartka na drzwiach'); if (a.seat) { a.seat.who = null; a.seat = null; } a.cel = a.steps = a.step = a.path = null; a.zm = n ? ['na drzwiach wisi kartka: zajęcia odwołane', 'a note on the door says the class is cancelled'] : ['w sali nikogo nie ma, zajęć nie będzie', 'the room is empty, there’s no class']; }
    if (!S.jaOdw?.has(k) && ZAJ.A[z.i]?.[0] === z.r.id && (P.room === z.r || czyta(P))) on.ja(k, n); }
}
LA.on.wie = (a, n) => { if (n.typ === 'smierc') ZL.smutek(a, by[n.o]); if (n.typ === 'wypadek') nastroj(a, { s: .12, n: .1, r: -.1 }); if (n.typ === 'odwolane') { a.wieO ||= new Set(); for (const k of n.keys) a.wieO.add(k); if (n.gr && a.gr === n.gr) a.wieO.add('wolne'); } };
/* ---------- minuta ciszy ---------- */
S.on.minuta = (z, T) => { if (z.wf || z.i > 1) return 0; const L = A.filter((a) => a.dead && ZL.dzienSmierci(a.id) === S.dzien - 1); if (!L.length) return 0; S.say(T, [`Zacznijmy od minuty ciszy. ${L.map(imie).join(', ')}.`, `Let’s begin with a minute’s silence. ${L.map(imie).join(', ')}.`], 3, z); for (const a of z.kto) if (a.seat && !a.path) { a.p.pose = 'slucha'; a.p.prop = null; } return 60; };
/* ---------- rozmowa studenta z dziekanem ---------- */
/** pracownik odsyła studenta do dziekana; zaw — po rozmowie student ma iść do domu */
export function doDziekana(b, why, zaw = false) { if (!b.gr || b.dead || b.zaw) return; if (b.dywanik) { b.dywanik.zaw ||= zaw; return; } b.dywanik = { why, zaw }; }
S.on.dywanik = (b, d, w) => { if (busy(d) || d.room !== b.room) return; const mow = (s, a, x, t = 2.4) => setT(s / RATE, () => { if (!busy(a) && !busy(b)) S.say(a, x, t, 1); }); S.say(d, [`${b.fem ? 'Pani' : 'Pan'} ${b.name}. Powód: ${w.why[0].toLowerCase()}. Słucham.`, `${b.name}. Reason: ${w.why[1].toLowerCase()}. Well?`], 2.6, 1); mow(8, b, ['Przepraszam. To się nie powtórzy.', 'I’m sorry. It won’t happen again.']); mow(16, d, w.zaw ? ['Dziś proszę już iść do domu. Wrócimy do tego jutro.', 'Go home for today. We’ll come back to this tomorrow.'] : ['To pierwsze ostrzeżenie. Następnym razem będzie nagana.', 'This is your first warning. Next time it’s a reprimand.'], 3); setT(20 / RATE, () => { if (busy(b)) return; nastroj(b, { r: -.3, n: .25, z: .1 }); rel(b, d, -8); if (w.zaw) b.zaw = true; }); };
/** uwaga dla studenta, którego teraz nie ma: pracownik powie mu dopiero, gdy go zobaczy (nie ma do niego numeru) */
const DO_POW = []; export function doPowiedzenia(a, b, why, f) { DO_POW.push({ a, b, why, f }); }
function powiedz() { for (let i = DO_POW.length - 1; i >= 0; i--) { const o = DO_POW[i], { a, b } = o; if (brak(a) || brak(b)) { DO_POW.splice(i, 1); continue; } if (busy(a) || busy(b) || a.cel?.zaj || Math.abs(a.p.y - b.p.y) > 1.4 || hyp(a.p.x - b.p.x, a.p.z - b.p.z) > 9 || !widzi(a, b.p.x, b.p.z, b.p.y)) continue; DO_POW.splice(i, 1); S.say(a, [`${b.first}. Porozmawiamy o tym u dziekana.`, `${b.first}. We’ll discuss this with the dean.`], 2.4, 1); doDziekana(b, o.why); o.f?.(); } }
/* ---------- krok ---------- */
let t1 = 0, t2 = 0; export function krok(dt) { S.zamkniete = ['idzie', 'ogledziny', 'pyta', 'werdykt'].includes(pol.st); LA.krok(dt); if ((t1 -= dt) < 0) { t1 = 1; kartki(); powiedz(); on.krok?.(); } if ((t2 -= dt * RATE) < 0) { t2 = 15; if (!(S.alarm > 0)) { poSmierci(); zastepstwa(); } } }
export function rano() { LA.rano(); S.zast = null; S.wolneGr = null; S.zamkniete = false; S.jaOdw = S.jaZn = null; DO_POW.length = 0; for (const a of A) { a.odmowil = a.obch = null; a.zaw = false; a.dywanik = null; } }
