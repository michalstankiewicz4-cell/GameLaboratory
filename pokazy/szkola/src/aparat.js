// Aparat w telefonie: kadr na ekranie, zdjęcie prosto z obrazu gry, galeria z podpisem (kto, gdzie, kiedy). Zdjęcia zostają w tej przeglądarce.
import { $, t, clamp, hyp, load, save } from './rdzen.js';
import { P, G } from './stan.js';
import { S, A, JA, rel, zdarzenie, busy } from './ludnosc.js';
import { DNI, data } from './obsada.js';
import * as DW from './dowody.js';
import { camera, obiektyw } from './obraz.js';
import { THREE } from './rdzen.js';
import * as U from './okna.js';
import * as D from './dzwiek.js';
import { rama } from './smartfon.js';
const ILE = 18, v = new THREE.Vector3(), ok = (x) => x && typeof x === 'object' && typeof x.img === 'string' && x.img.startsWith('data:image/jpeg') && Array.isArray(x.kto) && Array.isArray(x.gdzie) && Number.isFinite(x.t) && DNI[x.d];
/** czy mur, strop albo zamknięte drzwi zasłaniają odcinek; okna nie zasłaniają (podaje gra.js) */
export const on = { mur: () => false };
let zdj = null, zoom = 1, strzal = false, zap = 0; const lista = () => { if (!zdj) { zdj = (Array.isArray(load('zdjecia')) ? load('zdjecia') : []).filter(ok).slice(-ILE); zap = zdj.length; } return zdj; };
/** zapisuje, ile się zmieści, od najnowszych; zap — tyle ostatnich zdjęć przetrwa zamknięcie strony */
const zapisz = () => { for (let n = lista().length; n > 0; n = Math.floor(n / 2)) { try { localStorage.setItem('gameLab.pokazy.studia.zdjecia', JSON.stringify(zdj.slice(-n))); zap = n; return; } catch { /* mniej zdjęć, gdy brakuje miejsca */ } } zap = save('zdjecia', zdj.slice(-1)) ? Math.min(1, zdj.length) : 0; };
/** czy to zdjęcie jest tylko w pamięci, bo w przeglądarce zabrakło miejsca */
const ulotne = (i) => i < zdj.length - zap;
export const pole = () => zoom; const ramka = () => { const e = $('aparat'); e.hidden = !G.foto; if (G.foto) $('apz').textContent = `${zoom.toFixed(1).replace('.', ',')}×`; };
export function wlacz() { if (G.win) U.close(); G.foto = true; zoom = 1; ramka(); $('apt').textContent = t(['Lewy przycisk: zdjęcie. Kółko: przybliżenie. Prawy albo P: schowaj.', 'Left button: take a photo. Wheel: zoom. Right button or P: put away.']); D.play('klik'); }
export function wylacz() { if (!G.foto) return; G.foto = strzal = false; ramka(); }
export const kolko = (dy) => { zoom = clamp(zoom * (dy < 0 ? 1.18 : 1 / 1.18), 1, 4); ramka(); };
export const pstryk = () => { if (G.foto) strzal = true; };
/** osoby, które naprawdę widać w kadrze, od najbliższej */
function wKadrze(r, W, H) { const L = []; for (const a of A) { if (a.away || a.poza || Math.abs(a.p.y - P.y) > 3) continue; const d = hyp(a.p.x - P.x, a.p.z - P.z); if (d > 15 * zoom || d < .3) continue; v.set(a.p.x + (a.p.hx || 0) * .5, a.p.y + (a.p.rag ? .3 : 1.35), a.p.z + (a.p.hz || 0) * .5).project(camera); obiektyw(v); const x = (v.x + 1) / 2 * W, y = (1 - v.y) / 2 * H; if (v.z > 1 || v.z < -1 || x < r.left || x > r.right || y < r.top || y > r.bottom || on.mur(P.x, P.z, P.eye.y, a.p.x, a.p.z, a.p.y + (a.p.rag ? .3 : 1.35))) continue; L.push([d, a]); } return L.sort((x, y) => x[0] - y[0]).map((x) => x[1]); }
/** wołane zaraz po narysowaniu klatki, gdy obraz jest jeszcze w płótnie */
export function poKlatce() {
  if (!strzal || !G.foto) return; strzal = false; const c = $('c'), r = $('apr').getBoundingClientRect(), b = c.getBoundingClientRect(), kx = c.width / b.width, ky = c.height / b.height, o = document.createElement('canvas'); o.width = 640; o.height = 480; o.getContext('2d').drawImage(c, (r.left - b.left) * kx, (r.top - b.top) * ky, r.width * kx, r.height * ky, 0, 0, 640, 480);
  const L = wKadrze(r, innerWidth, innerHeight), z = { img: o.toDataURL('image/jpeg', .82), d: S.dzien, t: S.t, gdzie: [...(P.room?.name || ['Dziedziniec', 'Courtyard'])], kto: L.slice(0, 6).map((a) => a.name), trup: L.some((a) => a.dead), ...DW.opis(L) }; lista().push(z); if (zdj.length > ILE) zdj.shift(); zapisz(); const f = $('apb'); f.classList.remove('b'); void f.offsetWidth; f.classList.add('b'); D.play('klik'); D.play('strona');
  U.info(z.kto.length ? [`Zdjęcie: ${z.kto.slice(0, 3).join(', ')}${z.kto.length > 3 ? '…' : ''}`, `Photo: ${z.kto.slice(0, 3).join(', ')}${z.kto.length > 3 ? '…' : ''}`] : ['Zdjęcie zapisane w telefonie.', 'Photo saved to the phone.']); if (zap < zdj.length) U.info([`W przeglądarce brakuje miejsca. Po zamknięciu strony zostanie zdjęć: ${zap} z ${zdj.length}.`, `The browser is short of space. After you close the page, ${zap} of ${zdj.length} photos will remain.`], true); const m = L.find((a) => !busy(a) && !a.pol); zdarzenie({ typ: 'zdjecie', kto: 'ja', ofiara: m?.id, x: P.x, y: P.y, z: P.z, wyglad: P.rys }); if (m && L.length < 4 && hyp(m.p.x - P.x, m.p.z - P.z) < 5 && !m.cel?.zaj && Math.random() < .5) { const lubi = (m.rel.ja || 0) > 15; U.say(m, lubi ? ['Czekaj, uczeszę się!', 'Wait, let me fix my hair!'] : ['Skasuj to, proszę.', 'Delete that, please.'], 1.6, 1); rel(m, JA, lubi ? 2 : -2); }
}
/** galeria w telefonie: treść zakładki i podpięcie przycisków */
export const wszystkie = () => lista(); const godz = (z) => `${Math.floor(z.t / 3600)}:${String(Math.floor(z.t / 60) % 60).padStart(2, '0')}`, ludzie = (z) => z.kto.length ? z.kto.join(', ') : t(['nikogo nie ma', 'nobody']);
/** podpis pod zdjęciem: data i godzina, miejsce, ludzie */
const podpis = (z, i) => `<span class="pod"><b>${U.esc(t(data(z.d)))}, ${godz(z)}</b>${U.esc(t(z.gdzie))}<i>${U.esc(ludzie(z))}</i>${ulotne(i) ? `<i>${t(['Tylko do zamknięcia strony', 'Only until you close the page'])}</i>` : ''}</span>`;
export const galeria = (f = () => true) => lista().some(f) ? `<div class="gal">${zdj.map((z, i) => !f(z) ? '' : `<button data-f="${i}"><img src="${z.img}" alt="">${podpis(z, i)}</button>`).reverse().join('')}</div>` : `<p>${t(['Nie masz jeszcze zdjęć.', 'No photos yet.'])}</p>`;
export function pokaz(i, wroc) { const z = lista()[i]; if (!z) { wroc(); return; } const h = godz(z); U.open('telefon', rama(z.gdzie, `<img class="duze" src="${z.img}" alt=""><p><b>${U.esc(t(data(z.d)))}, ${h}</b><br>${t(['Na zdjęciu', 'In the photo'])}: ${U.esc(ludzie(z))}${ulotne(i) ? `<br>${t(['Brakuje miejsca w przeglądarce: to zdjęcie zniknie po zamknięciu strony.', 'The browser is short of space: this photo will be gone once you close the page.'])}` : ''}</p><div class="stopka"><a class="gz" download="ostatni-termin-${z.d + 1}-${h.replace(':', '')}.jpg" href="${z.img}">${t(['Zapisz na dysku', 'Save to disk'])}</a><button id="gus">${t(['Usuń', 'Delete'])}</button></div>`, 'zdjecia'), (e) => { if (e.code === 'KeyP') { U.close(); return true; } return false; }); U.fn.redr(() => pokaz(i, wroc)); U.okno().querySelectorAll('[data-z]').forEach((b) => { b.onclick = () => wroc(b.dataset.z); }); $('gus').onclick = () => { zdj.splice(i, 1); zapisz(); wroc(); }; }
