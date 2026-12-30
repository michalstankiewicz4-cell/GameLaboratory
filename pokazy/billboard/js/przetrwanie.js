/* PRZETRWANIE: głód, pragnienie, zimno, paliwo i prąd.  Liczby wzięte z filmu, gdzie się dało:
   620 puszek na 310 dni = 2 puszki dziennie; ogrzewacz pali szklankę oleju na godzinę; pokój bez grzania ma ok. −20°C przy −49°C na dworze */
import { clamp } from './rdzen.js';
export const START = { syt: 80, woda: 80, garH: 0, garP: 0, cieplo: 100, zdrowie: 100, pokoj: -30, bak: 0, prad: 0, lat: 100, ryzP: 0 };
export const L_KANISTER = 10, L_H = .24, AKU_H = 90, PORCJA = 35, GLOD_H = 70 / 24, LAT_H = 100 / 14, RYZ = 10;
/* ok. 2 litry dziennie; śnieg z garnka: 2 h topnienia przy ogrzewaczu, potem 6 h stania, aż pył opadnie na dno */
export const PRAG_H = 80 / 24, LYK = 60, GAR_H = 8, GAR_STOI = 6, GAR_P = 4;
/* butelki: 8 h przy włączonym ogrzewaczu i lód jest wodą; w zimnym pokoju postęp się cofa, a płynna woda znów zamarza */
export const ROZM_H = 8, ZAM_TORBA = 4, ZAM_LAD = 2, ZAM_POKOJ = 6;
const zamroz = (o) => { if (!o.wodap) return 0; o.woda = (o.woda || 0) + o.wodap; delete o.wodap; return 1; };
export function butelki(S, h, T, w, grz, maxP) { const Z = S.z, o = []; let gotowe = 0; S.rozm = S.rozm.map((v) => grz ? Math.max(0, v - h) : Z.pokoj < 0 ? Math.min(ROZM_H, v + h * .5) : v).filter((v) => { if (v > 0 || (S.sklad.wodap || 0) >= maxP) return true; S.sklad.wodap = (S.sklad.wodap || 0) + 1; gotowe++; return false; }); if (gotowe) { o.push('Woda w butelce rozmarzła'); o.zmiana = 1; }
	const m = Math.max(0, -T / 45), licz = (k, jest, tempo, prog, f) => { Z[k] = jest ? Math.max(0, (Z[k] || 0) + tempo * h) : 0; if (Z[k] >= prog) { Z[k] = 0; return f(); } return 0; };
	if (licz('zT', S.torba.wodap, w ? -2 : m, ZAM_TORBA, () => zamroz(S.torba))) o.push('Woda w plecaku zamarzła'); const l = S.san.lad, p = S.pom; licz('zL', l.wodap || p.wodap, m, ZAM_LAD, () => zamroz(l) + zamroz(p)); if (licz('zP', S.sklad.wodap, grz || Z.pokoj > -1 ? -2 : Math.min(1.5, -Z.pokoj / 20), ZAM_POKOJ, () => zamroz(S.sklad))) { o.push('Woda w pokoju zamarzła'); o.zmiana = 1; } return o; }
export function garnek(S, h, grz) { const Z = S.z; if (!(Z.garH > 0) || Z.garH > GAR_STOI && !grz) return null; Z.garH -= h; if (Z.garH > 0) return null; Z.garH = 0; Z.garP = GAR_P; return 'Woda ze śniegu jest gotowa'; }
export const izolacja = (s) => Math.min(s.pianka || 0, 12) / 12;
export const okrycie = (s) => (s.spiwor ? 10 : 0) + Math.min(s.koc || 0, 3) * 3;
/* temperatura, do której dąży pokój */
export const celPokoju = (T, S, grzeje) => T + 15 + 14 * izolacja(S.sklad) + (grzeje ? 40 : 0) - (S.drzwi ? 22 : 0) * (grzeje ? 1 : .6);
/* zużycie zapasów przez h godzin; zwraca komunikaty */
export function zapasy(S, h, grz, lampa) { const Z = S.z, o = [];
	if (grz) { Z.bak -= L_H * h; while (Z.bak <= 0) { if (!S.sklad.ropa) { Z.bak = 0; S.piec = 0; o.push('Skończył się olej. Ogrzewacz zgasł'); break; } S.sklad.ropa--; if (!S.sklad.ropa) delete S.sklad.ropa; Z.bak += L_KANISTER; o.zmiana = 1; } }
	if (lampa) { Z.prad -= 100 / AKU_H * h; while (Z.prad <= 0) { /* pusty akumulator znika z półki, następny jest pełny */ if (Z.pod) { S.sklad.akumulator--; if (!S.sklad.akumulator) delete S.sklad.akumulator; Z.pod = 0; o.zmiana = 1; } if (!S.sklad.akumulator) { Z.prad = 0; o.push('Akumulatory są puste. Żarówka zgasła'); break; } Z.pod = 1; Z.prad += 100; } }
	return o; }
/* h: ile godzin minęło; T: na dworze; wiatr; w: czy w pokoju; bieg */
export function krok(S, h, T, wiatr, w, grz, bieg) { const Z = S.z; Z.pokoj += (celPokoju(T, S, grz) - Z.pokoj) * (1 - Math.exp(-h / (S.drzwi ? .5 : 1.4))); Z.syt = clamp(Z.syt - GLOD_H * h * (bieg ? 1.6 : 1), 0, 100);
	Z.woda = clamp(Z.woda - PRAG_H * h * (bieg ? 1.6 : 1), 0, 100);
	const dc = w ? clamp((Z.pokoj + 9 + okrycie(S.sklad)) * .7, -9, 20) : -Math.max(0, -(T + 5) / 44) * (1 + .22 * Math.max(0, wiatr - 1)) * 12.5 * (bieg ? .75 : 1); Z.cieplo = clamp(Z.cieplo + dc * h, 0, 100);
	let dz = 0; if (Z.syt <= 0) dz -= 1.4; if (Z.woda <= 0) dz -= 3; if (Z.cieplo <= 0) dz -= 14; if (!dz && Z.syt > 35 && Z.woda > 35 && Z.cieplo > 35) dz = 1; Z.zdrowie = clamp(Z.zdrowie + dz * h, 0, 100); return dc; }
/* przeskok czasu (narzędzie tymczasowe): zapasy schodzą, ale przeskok nigdy nie zabija */
export function przeskok(S, h, T, grz, lampa) { const Z = S.z; const g = grz ? h * 8 / 24 + Math.min(h, 2) * .3 : 0, o = zapasy(S, 0, false, false); const a = zapasy(S, g, grz && g > 0, false), b = zapasy(S, lampa ? h / 3 : 0, false, lampa); let glod = GLOD_H * h; Z.syt -= glod; while (Z.syt < 55 && S.sklad.puszka) { S.sklad.puszka--; if (!S.sklad.puszka) delete S.sklad.puszka; S.stat.zjedz++; Z.syt += PORCJA; } Z.syt = clamp(Z.syt, 12, 100); Z.woda -= PRAG_H * h; /* zamarznięte butelki liczą się tylko przy działającym ogrzewaczu */ while (Z.woda < 40) { const k = S.sklad.wodap ? 'wodap' : grz && S.sklad.woda ? 'woda' : null; if (!k) break; if (!--S.sklad[k]) delete S.sklad[k]; Z.woda += LYK; } if (grz) S.rozm = S.rozm.map((v) => Math.max(0, v - h)); else if (Z.pokoj < 0) zamroz(S.sklad); Z.woda = clamp(Z.woda, 12, 100); garnek(S, h, grz); if (h > 3) { Z.pokoj = celPokoju(T, S, grz && S.piec); Z.cieplo = clamp(Z.pokoj + 9 + okrycie(S.sklad) > 0 ? 100 : Z.cieplo - h * 2, 40, 100); } Z.zdrowie = Math.max(Z.zdrowie, 30); o.push(...a, ...b); return o; }
