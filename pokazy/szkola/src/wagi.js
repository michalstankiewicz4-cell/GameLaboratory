// Waga zdarzeń: skala od −10 (zabójstwo) przez 0 (obojętne) do +10 (coś bardzo dobrego), wspólna dla świadków, relacji, nastroju i pamięci (właściciel, 2026-12-30).
// Ta sama rzecz waży inaczej dla różnych osób: krzywda przyjaciela więcej, krzywda wroga mniej, a z daleka albo ze słuchu widać i pamięta się słabiej.
export const WAGI = {
  zabojstwo: -10, zamach: -9, ranny: -7, smierc: -10, cialo: -9, ogien: -8, pchniecie: -8, strzal: -7, wsyp: -7, ciecie: -6, cios: -5, bojka: -4, wlam: -4, kradziez: -4, psucie: -4, podrzut: -4, falszywy: -4,
  alarm: -3, runal: -3, zlew: -3, wandal: -3, bron: -2, zdjecie: -1, klotnia: -1, halas: -1, poslizg: -1, wolanie: -2, gra: 1, kawa: 3, zwrot: 4, pomoc: 5, gasi: 7, ratunek: 6, wywaza: 4, rozdziela: 2, obezwladnia: 3, uwiezienie: -5, pouczenie: -3, zatrzymanie: -3,
};
/** odmiany niszczenia: co zostało uszkodzone */
export const PSUJE = { sciana: -7, drzwi: -5, szyba: -4, niszczy: -3, mebel: -3, plakat: -2, farba: -3, prad: -2, kabel: -5, rzuca: -1 };
const z = (T, k, d) => Object.hasOwn(T, k) ? T[k] : d;
export const waga = (o) => o.typ === 'wandal' ? z(PSUJE, o.co, -3) : z(WAGI, o.typ, 0);
/** jak mocno odczuwa to osoba a: rel — jej stosunek do ofiary, d — odległość, slyszy — tylko ze słuchu */
export function odczucie(w, { rel = 0, d = 0, slyszy = false } = {}) { const kto = w < 0 ? rel > 40 ? 1.3 : rel < -45 ? .4 : 1 : rel < -45 ? .5 : 1, pew = slyszy ? .35 : d > 12 ? .7 : 1; return Math.max(-10, Math.min(10, w * kto * pew)); }
/** zmiana stosunku do sprawcy: mała przy drobiazgach, ogromna przy najcięższych */
export const naRelacje = (w) => Math.sign(w) * Math.round(w * w * .8);
/** wpływ na nastrój */
export const naNastroj = (w) => w < 0 ? { s: -w * .045, n: -w * .03, r: w * .035 } : { r: w * .05, n: -w * .02, s: -w * .02 };
