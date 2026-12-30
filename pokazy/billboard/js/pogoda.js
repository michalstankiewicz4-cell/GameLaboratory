/* POGODA, DOBA I KALENDARZ.  Wszystko jest funkcją czasu t (godziny od północy dnia 1), więc przeskok o dowolną liczbę dni daje dokładnie ten sam świat.
   Stany pogody (zachmurzenie, spód i wierzch chmur, zamglenie, wiatr) są z krainy wulkanu; tu tylko zimowe. */
import { clamp, lerp, ss, mod, los, TAU, RAD, PI, mul, nrm } from './rdzen.js';
export const START = 14.5, DOBA = 900; // godzina rozpoczęcia dnia 1; sekund na dobę
const DOY0 = 8, LA = 45 * RAD, EPS = 23.44 * RAD, ROK = 365.24;
const Z = { cx: 0, cy: 1, zb: 1600, zt: 3200, ov: 0, od: 1, sn: 0, a: 1 / 30000, ah: 1500, m: 0, mh: 60, wi: 1, ci: .8, ha: 0, zo: 0, na: 0 };
export const STANY = {
	bezchmurnie: { n: 'Bezchmurnie', ...Z, ci: .25 }, pogodnie: { n: 'Pogodnie', ...Z, cx: .43, zb: 1700, zt: 3300 },
	welon: { n: 'Welon chmur, halo', ...Z, cx: .16, zb: 1800, zt: 2900, ci: .7, ha: 1, wi: .7 }, pierzaste: { n: 'Chmury pierzaste', ...Z, ci: 1.2 },
	pochmurno: { n: 'Pochmurno', ...Z, cx: .96, zb: 1200, zt: 2800, ov: .85, od: .78, a: 1 / 14000, wi: 1.25, ci: 0, na: .05 },
	snieg: { n: 'Śnieżyca', ...Z, cx: 1.1, zb: 900, zt: 3000, ov: 1, od: .82, sn: 1, a: 1 / 750, ah: 1200, wi: 1.6, ci: 0, na: .22 },
	proszy: { n: 'Lekki śnieg', ...Z, cx: 1.0, zb: 1000, zt: 2800, ov: .92, od: .88, sn: .38, a: 1 / 2600, ah: 1200, wi: .8, ci: 0, na: .03 },
	zamiec: { n: 'Zamieć', ...Z, cx: .62, cy: 1.1, zb: 1500, zt: 2800, ov: .42, od: .92, sn: .30, a: 1 / 5000, ah: 900, wi: 2.8, ci: .4, na: 1 },
	wichura: { n: 'Wichura śnieżna', ...Z, cx: 1.1, cy: 1.4, zb: 800, zt: 3600, ov: 1, od: .55, sn: 1, a: 1 / 260, ah: 900, wi: 4.4, ci: 0, na: 1.5 },
	mgla: { n: 'Mgła', ...Z, cx: .18, ov: .1, m: 1 / 170, mh: 34, wi: .25 }, zorza: { n: 'Zorza polarna', ...Z, ci: 0, zo: 1, wi: .5 } };
const LOS = [['pogodnie', 3], ['pierzaste', 1], ['bezchmurnie', 1.7], ['pochmurno', 2], ['snieg', 2.4], ['proszy', 1.4], ['zamiec', 1.3], ['mgla', 1], ['welon', 1.4], ['zorza', .8]], SUMA = LOS.reduce((s, x) => s + x[1], 0);
const g = (d, h = 0) => (d - 1) * 24 + h; // dzień i godzina na godziny od początku
/* zdarzenia pogodowe z filmu: [od, do, stan] */
const NARZ = [[g(1), g(1, 20), 'pierzaste'], [g(1, 20), g(2, 6), 'bezchmurnie'], [g(2, 6), g(3, 12), 'pogodnie'], [g(9, 0), g(9, 18), 'pochmurno'], [g(9, 18), g(10, 6), 'snieg'], [g(10, 6), g(10, 20), 'pogodnie'], [g(22, 18), g(23, 6), 'bezchmurnie'], [g(23, 6), g(23, 14), 'snieg'], [g(25, 18), g(26, 6), 'snieg'], [g(158, 0), g(158, 8), 'proszy'], [g(171, 0), g(171, 11), 'zamiec'], [g(171, 11), g(172, 6), 'wichura'], [g(172, 6), g(172, 20), 'pogodnie'], [g(290, 6), g(290, 18), 'pogodnie'], [g(364, 18), g(366, 0), 'bezchmurnie']];
const SUCHE = { snieg: 1, proszy: 1, zamiec: 1, wichura: 1 };
export function stan(t) { for (const n of NARZ) if (t >= n[0] && t < n[1]) return n[2]; const k = Math.floor(t / 6); let r = los(k, 77) * SUMA, s = 'pogodnie'; for (const [q, w] of LOS) { r -= w; if (r <= 0) { s = q; break; } } if (t < g(9) && SUCHE[s]) s = r > -.7 ? 'pogodnie' : 'welon'; if (s === 'zorza') { const h = mod(t, 24); if (h > 6 && h < 18) s = 'bezchmurnie'; } return s; }
/* stan pogody płynnie: przez pierwszą godzinę bloku przechodzi z poprzedniego */
export function pogoda(t) { const a = STANY[stan(t)]; let p = null, d = 1; for (let k = 1; k <= 6; k++) { const b = stan(t - k * .2); if (STANY[b] !== a) { p = STANY[b]; d = k * .2 - mod(t, .2) * 0; break; } } if (!p) return { ...a }; let lo = Math.floor(t * 5) / 5; for (let x = t; x > t - 1.3; x -= .02) if (STANY[stan(x)] !== a) { lo = x; break; } const w = ss(0, 1.2, t - lo), o = { n: a.n }; for (const q in Z) o[q] = lerp(p[q], a[q], w); return o; }
/* ile śniegu spadło od początku razem (także nawianego): po tym zasypują się ślady */
export const DNI = 366, GODZ = DNI * 24;
/* śnieg godzina po godzinie: świeży puch osiada w ciągu dób, zbity zostaje; twarz billboardu bieleje w śnieżycy, wiatr powoli ją otrzepuje */
const D = new Float32Array(GODZ + 2), T = new Float32Array(GODZ + 2), SU = new Float32Array(GODZ + 2), NW = new Float32Array(GODZ + 2); { let su = 0, nw = 0, sw = 0, zb = .075, tw = 0; for (let h = 0; h <= GODZ + 1; h++) { D[h] = sw + zb; T[h] = tw; SU[h] = su; const w = STANY[stan(h + .5)]; su += w.sn * .0095 + w.na * .006; NW[h] = nw; if (w.na > .15) nw += w.na * .16 * Math.max(0, 1 - nw); nw -= nw * .024; sw += w.sn * .0095; const o = sw * .034; sw -= o; zb += o * .155; zb -= zb * .00030; tw = clamp(tw + (w.sn > .2 ? w.sn * .20 : 0) - (w.wi > 2 && w.sn < .5 ? .02 : .0035)); } }
const tab = (A, t) => { const x = clamp(t, 0, GODZ), i = Math.floor(x); return lerp(A[i], A[i + 1], x - i); };
export const snieg = (t) => tab(D, t), twarz = (t) => tab(T, t), opad = (t) => tab(SU, t), nawiew = (t) => tab(NW, t);
const TEMP = [[1, -49], [5, -45], [9, -46], [19, -50], [23, -58], [26, -48], [46, -52], [95, -49], [158, -47], [171, -51], [193, -50], [212, -53], [240, -50], [266, -50], [290, -30], [310, -29], [330, -26], [365, -18], [367, -17]];
export function temp(t) { const d = t / 24 + 1; let v = TEMP[0][1]; for (let i = 0; i + 1 < TEMP.length; i++) if (d >= TEMP[i][0]) v = lerp(TEMP[i][1], TEMP[i + 1][1], clamp((d - TEMP[i][0]) / (TEMP[i + 1][0] - TEMP[i][0]))); const w = STANY[stan(t)]; return v + (4 - 2.5 * w.ov) * Math.cos(TAU * (mod(t, 24) - 14.5) / 24) + 2 * w.ov; }
/* pył w stratosferze: do dnia 290 pełny, potem opada; w dniu 365 niebo jest czyste */
export const pyl = (t) => { const d = t / 24 + 1; return 1 - .35 * ss(285, 295, d) - .60 * ss(300, 364.5, d); };
/* prąd w mieście: gaśnie dzielnica po dzielnicy między 23:30 a północą pierwszego dnia */
export const miasto = (t) => 1 - clamp((t - 23.5) / .5);
/* Słońce i Księżyc: deklinacja, kąt godzinny, faza 29,53 dnia (wzór z krainy wulkanu, szerokość 45°) */
const kier = (de, H) => [-Math.cos(de) * Math.sin(H), Math.sin(de) * Math.cos(LA) - Math.cos(de) * Math.sin(LA) * Math.cos(H), Math.sin(de) * Math.sin(LA) + Math.cos(de) * Math.cos(LA) * Math.cos(H)], rown = (l, b) => [Math.atan2(Math.sin(l) * Math.cos(EPS) - Math.tan(b) * Math.sin(EPS), Math.cos(l)), Math.asin(Math.sin(b) * Math.cos(EPS) + Math.cos(b) * Math.sin(EPS) * Math.sin(l))];
/* droga biegnie ze wschodu na zachód, miasto leży na zachodzie: oś Y gry to zachód, X to północ */
const obr = (v) => [v[1], -v[0], v[2]];
export function niebo(t) { const T = DOY0 + t / 24, h = mod(t, 24), ls = TAU * (T - 80) / ROK, f = mod((T - 10) / 29.53 + .5, 1), lm = ls + f * TAU, [as, ds] = rown(ls, 0), [am, dm] = rown(lm, 5.1 * RAD * Math.sin(lm * 1.08)), H = (h - 12) * 15 * RAD; const sun = obr(kier(ds, H)), moon = obr(kier(dm, H - (am - as))), k = pyl(t), ks = sun[2] < -.035, jas = Math.pow((1 - Math.cos(f * TAU)) / 2, 1.3) * ss(-.02, .10, moon[2]) * ss(-.035, -.11, sun[2]); const s = 1 - .38 * k, kc = ks ? mul([.80, .93, 1.12], .021 * jas * (1 - .2 * k)) : mul([.97, 1 + .01 * k, 1.06 + .05 * k], s * ss(-.035, -.01, sun[2]));
	const st = H + as, c = Math.cos(st), q = Math.sin(st), cl = Math.cos(LA), sl = Math.sin(LA); /* z nieba do układu gwiazd */ return { sun, moon, f, key: ks ? moon : sun, kc, mo: ks ? mul([.80, .93, 1.12], .021 * jas) : [0, 0, 0], noc: ss(-.02, -.16, sun[2]), pyl: k, gw: new Float32Array([-c * sl, -q * sl, cl, q, -c, 0, c * cl, q * cl, sl]) }; }
export const WIATR = [.55, -.835]; // skąd-dokąd: skośnie wzdłuż drogi
/* kalendarz zdarzeń pogody i środowiska z filmu */
export const ZDARZENIA = [
	{ t: g(1, START), n: 'Dzień pierwszy', o: 'Pył rozpylony w stratosferze przygasił Słońce. Autostrada stoi, billboard jest nad tobą.' },
	{ t: g(1, 23.5), n: 'Miasto gaśnie', o: 'Sieć nie wytrzymała mrozu. Światła znikają dzielnica po dzielnicy, o północy gaśnie ostatnie.' },
	{ t: g(3, 7), n: 'Autostrada pusta', o: 'Akumulatory zamarzły. Żadne z tych aut już nie ruszy.' },
	{ t: g(9, 18), n: 'Pierwszy śnieg', o: 'Zaczyna padać i będzie padać całą noc.' },
	{ t: g(10, 7.7), n: 'Białe billboardy', o: 'Śnieg oblepił wszystkie tablice przy drodze. Na zimnym ekranie trzyma się tak samo jak na dachu auta.' },
	{ t: g(23, 2), n: 'Najzimniejsza noc', o: 'Minus 58 stopni. O świcie zacznie padać.' },
	{ t: g(26, 0), n: 'Nocna śnieżyca', o: 'Kolejna warstwa śniegu na drodze.' },
	{ t: g(46, 2), n: 'Minus 52', o: 'Mróz trzyma, a śnieg zakrywa już koła aut.' },
	{ t: g(158, 0), n: 'Lekki śnieg', o: 'Prószy od północy.' },
	{ t: g(171, 12), n: 'Wichura', o: 'Wiatr niemal 100 km/h. Billboard działa jak żagiel i cały się kołysze.' },
	{ t: g(171, 23), n: 'Plakat zerwany', o: 'Wichura zerwała stary plakat z drugiej strony twojego billboardu.' },
	{ t: g(172, 8), n: 'Po burzy', o: 'Niebo się przeciera. Z aut wystają już tylko dachy i szyby.' },
	{ t: g(266, 0), n: 'Minus 50', o: 'Trzecia część roku, a mróz nie odpuszcza.' },
	{ t: g(290, 12), n: 'Pył opada', o: 'W południe Słońce świeci odrobinę mocniej. Jest minus 30.' },
	{ t: g(365, 8), n: 'Dzień 365', o: 'Słońce znów oślepia. Od wschodu poboczem jedzie kolumna: pługi i ciężarówki wojskowe.' } ];
export const KONWOJ = g(365, 8);
export const ZERWANY = g(171, 23);
