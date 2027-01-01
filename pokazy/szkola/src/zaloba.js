// Skutki śmierci (właściciel, 2026-12-30): na zajęciach grupy zostaje puste miejsce w ławce, a na pulpicie pali się znicz; koledzy z grupy mają gorszy
// nastrój przez kilka dni, najbliżsi najdłużej.
import { THREE } from './rdzen.js';
import { ZAJ } from './obsada.js';
import { S, A, by, busy, nastroj } from './ludnosc.js';
import { sprawy } from './sledztwo.js';
import { wieO } from './lacznosc.js';
import { M } from './budynek.js';
import { Geo } from './bryly.js';
export const group = new THREE.Group(); export const znicze = []; const MIEJSCE = { znicz: true }, kiedy = {}, pula = []; let zT = 0;
/** osoby, o których śmierci wydział już wie */
const zmarli = () => A.filter((a) => a.dead && (a.zabrany || a.away || sprawy.some((s) => s.ofiara === a.id && s.odkryta)));
/** ile dni żałoby: siła spada co dzień */
const sila = (id) => Math.max(0, 1 - (S.dzien - (kiedy[id] ?? S.dzien)) * .28);
function model() { const g = new THREE.Group(), s = new Geo().col('#8f1a16').tube([0, 0, 0], [0, .105, 0], .036, 22, .043), z = new Geo().col('#c9a04a').tube([0, .105, 0], [0, .122, 0], .045, 22, .04).tube([0, .122, 0], [0, .15, 0], .036, 22, .012).tube([0, -.001, 0], [0, .01, 0], .04, 22); const szk = new THREE.Mesh(s.geo(), new THREE.MeshBasicMaterial({ color: '#ff5a2a' })), met = new THREE.Mesh(z.geo(), M.brass); met.castShadow = true;
  const b = document.createElement('canvas'); b.width = b.height = 64; const c = b.getContext('2d'), r = c.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,190,110,1)'); r.addColorStop(.3, 'rgba(255,110,40,.35)'); r.addColorStop(1, 'rgba(255,60,10,0)'); c.fillStyle = r; c.fillRect(0, 0, 64, 64); const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(b), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true })); sp.position.y = .07; sp.scale.setScalar(.34); g.add(szk, met, sp); g.visible = false; group.add(g); return { g, szk, sp, f: Math.random() * 9 }; }
export function init() { for (let i = 0; i < 10; i++) pula.push(model()); }
/** wysokość pulpitu i odległość znicza od osoby na tym miejscu */
const PULPIT = { klasa: [.78, .44], aula: [.76, .5], lab: [.9, .45] };
function zapal(z, a) { const r = z.r, [h, d] = PULPIT[r.kind] || [.78, .45], n = [...a.id].reduce((k, c) => k * 31 + c.charCodeAt(0) & 1023, 7), L = r.seats.filter((s) => !s.who && s !== z.moje && !s.mine), s = L[n % L.length], m = pula.find((p) => !p.g.visible); if (!s || !m) return; s.who = MIEJSCE; m.g.visible = true; m.g.position.set(s.x + Math.sin(s.yaw) * d, (r.lv || 0) * 4.2 + h, s.z + Math.cos(s.yaw) * d); znicze.push({ z, a, s, m }); }
export const zgas = (o) => { const i = znicze.indexOf(o); if (i < 0) return; znicze.splice(i, 1); o.m.g.visible = false; if (o.s.who === MIEJSCE) o.s.who = null; };
/** dni, w których wydział dowiedział się o śmierci: do zapisu gry i z powrotem; wczytana wiadomość nie jest już nowa */
export const zapisz = () => ({ ...kiedy });
export function wczytaj(o) { if (!o || typeof o !== 'object') return; for (const [id, d] of Object.entries(o)) if (Object.hasOwn(by, id) && by[id].dead && Number.isInteger(d) && d >= 0 && d < 5) { kiedy[id] = d; by[id].wiadomo = true; } }
/** pierwsza wiadomość o śmierci: nastrój grupy spada od razu */
function wiadomosc(o) { kiedy[o.id] ??= sprawy.find((s) => s.ofiara === o.id)?.dzien ?? S.dzien - 1; /* smutek przychodzi z wiadomością (smutek); tu tylko zapisuje się dzień */ }
export const dzienSmierci = (id) => kiedy[id];
/** osoba a właśnie się dowiedziała */
export function smutek(a, o) { if (!o || a.dead || a.pol || a.med || a === o) return; const w = bliskosc(a, o); if (w > .1) nastroj(a, { r: -w * .7, n: w * .2 }); }
const bliskosc = (a, o) => (a.rel[o.id] || 0) > 40 ? .75 : o.gr && a.gr === o.gr ? .5 : (a.rel[o.id] || 0) < -45 ? 0 : .12;
export function krok(dt, t) {
  for (const o of znicze) { const k = .8 + .2 * Math.sin(t * 11 + o.m.f) * Math.sin(t * 7.3 + o.m.f * 2); o.m.szk.material.color.setRGB(2.6 * k, .55 * k, .16 * k); o.m.sp.material.opacity = .55 * k; }
  if ((zT -= dt) > 0) return; zT = 1; const Z = zmarli(); for (const o of Z) if (!o.wiadomo) { o.wiadomo = true; wiadomosc(o); } for (const o of [...znicze]) if (o.z.st === 'koniec' || !Object.values(S.zajecia).includes(o.z)) zgas(o);
  // znicz stoi od chwili, gdy grupa zaczyna się schodzić, do końca zajęć
  for (const z of Object.values(S.zajecia)) { if (z.wf || z.st === 'koniec' || !z.r?.seats?.length) continue; for (const o of Z) if (o.gr && ZAJ[o.gr]?.[z.i]?.[0] === z.r.id && ((kiedy[o.id] ?? S.dzien) < S.dzien || [...z.kto].some((b) => wieO(b, 'smierc', o.id))) && !znicze.some((x) => x.z === z && x.a === o)) zapal(z, o); }
  // smutek: przesuwa równowagę nastroju w dół
  for (const a of A) { if (a.dead || busy(a)) continue; let w = 0; for (const o of Z) if ((kiedy[o.id] ?? S.dzien) < S.dzien || wieO(a, 'smierc', o.id)) w = Math.max(w, bliskosc(a, o) * sila(o.id)); a.zal = w; }
}
export function rano() { for (const o of [...znicze]) zgas(o); }
