// Szatnia: każdy ma numerek i swoją kurtkę. Kurtka wisi, gdy właściciel jest w budynku. Można przeszukać kieszenie, zabrać kurtkę, coś podrzucić
// albo ją zniszczyć; właściciel zauważy to, gdy po nią przyjdzie, a policja przy sprawie zagląda do kieszeni.
import { THREE } from './rdzen.js';
import { G } from './stan.js';
import { S, A, by, JA, rel, nastroj, plotka } from './ludnosc.js';
import * as D from './dzwiek.js';
export const kurtki = [], KL = {}; const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), v3 = new THREE.Vector3(), s3 = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0);
const rysuj = (k) => { const o = k.item, w = k.jest && !o.held && !o.fly && !o.dead; if (o.held || o.fly) return; const z = k.stan === 'pocieta'; m4.compose(v3.set(o.x, o.y, o.z), q4.setFromAxisAngle(Y, o.ry + (z ? .5 : 0)), w ? s3.set(z ? .72 : 1, z ? .97 : 1, z ? 1.5 : 1) : s3.set(0, 0, 0)); for (const I of o.parts) { I.setMatrixAt(o.i, m4); I.instanceMatrix.needsUpdate = true; } };
/** numerki: kolejne osoby z listy, ostatni używany dostaje gracz */
export function przypisz(items) { kurtki.length = 0; for (const id in KL) delete KL[id]; const L = items.filter((i) => i.kind === 'coat'); const ids = [...A.filter((a) => !a.pol).map((a) => a.id), 'ja']; ids.forEach((id, n) => { const o = L[n]; if (!o) return; const k = { nr: n + 1, id, item: o, x: o.x, z: o.z, y: o.y, ry: o.ry, lv: o.lv, box: [...o.box], jest: false, kieszen: [], kasa: 0, zab: false, stan: 'ok' }; kurtki.push(k); KL[id] = k; }); for (const o of L.slice(ids.length)) { o.dead = true; rysuj({ item: o, jest: false }); } }
/** poranek: haczyki puste, kieszenie świeże */
export function rano() { for (const k of kurtki) { const o = k.item; Object.assign(o, { x: k.x, y: k.y, z: k.z, ry: k.ry, lv: k.lv, box: [...k.box], held: false, fly: false, dead: false }); k.kieszen = []; k.brak = []; k.zab = false; k.stan = 'ok'; k.kasa = 3 + Math.floor(Math.random() * 16); k.jest = false; k.wie = null; rysuj(k); } }
export const zawies = (id) => { const k = KL[id]; if (k && !k.jest) { k.jest = true; rysuj(k); } };
export const wisi = (k) => k.jest && !k.item.held && !k.item.fly && !k.item.dead && k.item.lv === k.lv && Math.hypot(k.item.x - k.x, k.item.z - k.z) < .4 && Math.abs(k.item.y - k.y) < .5;
/** miejsce, w którym staje się przed kurtką */
export const przed = (id) => { const k = KL[id]; return k ? { x: k.x, z: k.z - .52, y: k.y, yaw: 0 } : null; };
export const zniszcz = (k, jak) => { k.stan = jak; rysuj(k); };
/** właściciel przychodzi po kurtkę i widzi, co się z nią stało */
export function odbierz(a) {
  const k = KL[a.id]; if (!k || !k.jest) return; const W = [...a.mem].reverse().find((m) => ['kradziez', 'psucie', 'podrzut'].includes(m.typ) && m.kto && m.ofiara === a.id && m.dzien === S.dzien), kto = k.wie || W?.kto || null, wini = (w) => { if (!kto) return; rel(a, kto === 'ja' ? JA : by[kto], w); plotka(a, kto, kto === 'ja' ? ['Wiesz, kto grzebie ludziom w kurtkach? Lepiej pilnuj numerka.', 'Know who goes through people’s coats? Mind your cloakroom number.'] : [`${by[kto].name} grzebie ludziom w kurtkach.`, `${by[kto].name} goes through people’s coats.`], -12); };
  if (!wisi(k)) { S.say(a, kto === 'ja' ? ['Oddawaj moją kurtkę!', 'Give me my coat back!'] : ['Gdzie jest moja kurtka?!', 'Where is my coat?!'], 3, 1); nastroj(a, { z: .6, r: -.5, n: .3 }); wini(-45); }
  else if (k.stan === 'pocieta') { S.say(a, ['Kto mi pociął kurtkę?!', 'Who slashed my coat?!'], 3, 1); nastroj(a, { z: .6, r: -.5, s: .15 }); wini(-45); }
  else if (k.stan === 'guma') { S.say(a, ['Guma. W kieszeni. Serio?', 'Gum. In my pocket. Seriously?'], 3, 1); nastroj(a, { z: .35, r: -.3 }); wini(-25); }
  else if (k.kieszen.length) { S.say(a, ['Skąd to się wzięło w mojej kieszeni?', 'How did this get into my pocket?'], 3, 1); nastroj(a, { s: .35, n: .3 }); k.kieszen = []; wini(-20); }
  else if (k.zab) { S.say(a, ['Miałem tu pieniądze!'.replace('Miałem', a.fem ? 'Miałam' : 'Miałem'), 'I had money in here!'], 3, 1); nastroj(a, { z: .4, r: -.3 }); wini(-35); }
  else if (k.brak?.length) { S.say(a, k.brak.includes('karta') ? ['Gdzie moja karta biblioteczna?', 'Where’s my library card?'] : ['Ktoś mi urwał guzik.', 'Someone tore off a button.'], 3, 1); nastroj(a, { z: .15, n: .1 }); wini(-15); }
  k.jest = false; rysuj(k); D.play('papier', k.x, k.y + 1.2, k.z, .5);
}
/** co policja znajdzie w kieszeniach: narzędzie albo fiolka pasująca do sprawy */
export const dowody = (s) => kurtki.filter((k) => k.jest && k.kieszen.some((x) => x === s.narz || s.typ === 'trucizna' && x === 'fiolka:smierc')).map((k) => k.id);
void G;
