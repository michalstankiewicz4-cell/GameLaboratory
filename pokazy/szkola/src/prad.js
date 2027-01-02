// Prąd na wydziale: rozdzielnia na każdym piętrze, główna w warsztacie, kable po ścianach. Lampy i ekrany świecą tylko wtedy, gdy cała droga od głównej rozdzielni jest cała:
// główny bezpiecznik → kabel zasilający piętro → bezpiecznik obwodu → kabel obwodu. Kable da się przeciąć nożem; pod napięciem robi się zwarcie.
import { THREE, PI, t } from './rdzen.js';
import { BY, H, ZN, NL } from './plan.js';
import { lit } from './swiatlo.js';
import { Geo } from './bryly.js';
const N = ZN + .1, TRASA = 3.45, CIECIE = 2.0;
/* odcinki korytarza: po cztery lampy; x — gdzie kabel schodzi po ścianie do puszki */
const ODC = [['A', 9.6, ['Korytarz: część zachodnia', 'Corridor: west']], ['B', 23.35, ['Korytarz: środek', 'Corridor: middle']], ['C', 35.4, ['Korytarz: część wschodnia', 'Corridor: east']]], TAB_X = [43.95, 43.02, 43.02];
/** obwody: wl — bezpiecznik włączony, ciety — kabel przecięty */
export const OB = {}, TABLICE = [], KABLE = []; const ob = (id, n) => { OB[id] = { id, n, wl: true, ciety: false }; return id; };
for (let k = 0; k < NL; k++) { const L = ODC.map(([a, , n]) => ob(k + a, n)); L.push(ob(k + 'S', ['Sale od południa', 'Rooms, south side']), ob(k + 'N', ['Sale od północy i schody', 'Rooms, north side, and stairs']), ob(k + 'G', ['Gniazdka i komputery', 'Sockets and computers'])); ob('z' + k, ['Kabel zasilający piętro', 'Floor supply cable']); TABLICE.push({ id: 't' + k, n: [['Rozdzielnia, parter', 'Fuse box, ground floor'], ['Rozdzielnia, 1. piętro', 'Fuse box, 1st floor'], ['Rozdzielnia, 2. piętro', 'Fuse box, 2nd floor']][k], x: TAB_X[k], y: k * H + 1.6, z: N, s: 1, r: BY['kor' + k], L }); for (const [a, x] of ODC) KABLE.push({ id: k + a, x, y: k * H + CIECIE, z: N + .02, r: BY['kor' + k] }); KABLE.push({ id: 'z' + k, x: TAB_X[k] + .12, y: k * H + 2.12, z: N + .03, r: BY['kor' + k], gr: 1.9 }); }
TABLICE.push({ id: 'tg', n: ['Rozdzielnia główna', 'Main fuse box'], x: 13.9, y: 1.6, z: ZN - .1, s: -1, r: BY.warsztat, L: [ob('m0', ['Parter', 'Ground floor']), ob('m1', ['1. piętro', '1st floor']), ob('m2', ['2. piętro', '2nd floor']), ob('mg', ['Sala gimnastyczna i siłownia', 'Gym and weights room']), ob('mb', ['Basen, natryski i przebieralnie', 'Pool, showers and changing rooms'])] });
const ok = (id) => OB[id].wl && !OB[id].ciety;
/** czy obwód ma prąd; bez — pomija sam kabel obwodu (czy da się porazić) */
export const jest = (id) => id[0] === 'm' ? ok(id) : ok('m' + id[0]) && ok('z' + id[0]) && ok(id);
const napiecie = (id) => id[0] === 'z' ? ok('m' + id[1]) && !OB[id].ciety : ok('m' + id[0]) && ok('z' + id[0]) && OB[id].wl && !OB[id].ciety;
/** obwody światła w pomieszczeniu */
const obwody = (r) => r.kind === 'kor' ? ODC.map(([a]) => r.lv + a) : ['gim', 'silownia'].includes(r.kind) ? ['mg'] : ['basen', 'natr', 'przeb'].includes(r.kind) ? ['mb'] : r.out && !r.roof ? [] : [Math.min(r.lv, NL - 1) + (r.side === 'S' ? 'S' : 'N')];
export const swieci = (r) => { const L = obwody(r); return !L.length || L.some(jest); }, lampa = (r, x) => r.kind !== 'kor' || jest(r.lv + 'ABC'[Math.min(2, Math.max(0, Math.floor(x / 16)))]), gniazdka = (r) => r.lv < NL && (r.side || r.kind === 'kor') ? jest(r.lv + 'G') : swieci(r);
/** do shadera: trzy odcinki korytarza i gniazdka */
export const doShadera = (r) => r.kind === 'kor' ? [...ODC.map(([a]) => jest(r.lv + a) ? 1 : 0), gniazdka(r) ? 1 : 0] : [1, 1, 1, gniazdka(r) ? 1 : 0];
export const klucz = () => Object.values(OB).map((o) => o.wl && !o.ciety ? 1 : 0).join('');
/** co naprawić, żeby w pomieszczeniu znów był prąd: od głównej rozdzielni w dół */
export function usterki(r, swiatlo = true, komputery = false) { const L = [], dod = (id, tab) => { const o = OB[id], k = KABLE.find((q) => q.id === id), T = tab && TABLICE.find((q) => q.id === tab); if (o.ciety) L.push({ id, co: 'kabel', x: k.x, y: k.r.y, z: k.z + .1, r: k.r }); if (T && !o.wl) L.push({ id, co: 'bezp', x: T.x, y: T.r.y, z: T.z + T.s * .1, r: T.r }); }; for (const id of [...(swiatlo ? obwody(r) : []), ...(komputery && r.lv < NL && r.side ? [r.lv + 'G'] : [])]) { if (id[0] === 'm') { dod(id, 'tg'); continue; } dod('m' + id[0], 'tg'); dod('z' + id[0], null); dod(id, 't' + id[0]); } return L.filter((a, i) => L.findIndex((b) => b.id === a.id && b.co === a.co) === i); }
export const on = { zmiana: () => {} };
export const wlacz = (id, v) => { if (OB[id].wl === v) return; OB[id].wl = v; on.zmiana(); }, napraw = (id) => { OB[id].ciety = false; obraz(); on.zmiana(); };
/** przecięcie kabla; zwraca true, gdy był pod napięciem: wtedy zwarcie wybija bezpiecznik przed nim */
export function przetnij(id) { const o = OB[id], zywy = napiecie(id); o.ciety = true; if (zywy) OB[id[0] === 'z' ? 'm' + id[1] : id].wl = false; obraz(); on.zmiana(); return zywy; }
export const zapisz = () => ({ wyl: Object.values(OB).filter((o) => !o.wl).map((o) => o.id), uciete: Object.values(OB).filter((o) => o.ciety).map((o) => o.id) });
export function wczytaj(o) { const L = (x) => Array.isArray(x) ? x : []; for (const q of Object.values(OB)) { q.wl = !L(o?.wyl).includes(q.id); q.ciety = L(o?.uciete).includes(q.id) && KABLE.some((k) => k.id === q.id); } obraz(); on.zmiana(); }

/* ---------- wygląd ---------- */
const CZ = '#25282b', uchwyt = (g, x, y, z) => g('steel').col('#8f969a').box(x - .02, y - .006, z - .004, x + .02, y + .006, z + .014);
/** szafki, puszki i kable w murach; woła budynek.js */
export function mury({ g, sign, FONT }) {
  for (const T of TABLICE) { const { x, y, z, s } = T, Z0 = (a, b) => s > 0 ? [z + a, z + b] : [z - b, z - a], b = (m, kol, x0, y0, a, x1, y1, c) => { const [p, q] = Z0(a, c); g(m).col(kol).box(x + x0, y + y0, p, x + x1, y + y1, q); };
    b('paint', '#8d9698', -.25, -.32, 0, .25, .32, .11); b('paint', '#a3acad', -.235, -.305, .11, .235, .305, .122); for (const u of [-.2, .2]) b('steel', '#6d7579', -.243, u - .03, .1, -.228, u + .03, .13); b('steel', '#3c4246', .18, -.03, .122, .205, .03, .13); b('matt', '#15181a', .188, -.008, .13, .197, .008, .132); for (let i = 0; i < 5; i++) b('matt', '#5d6669', -.1, -.25 + i * .018, .122, .1, -.243 + i * .018, .1235);
    sign(.17, .15, 340, 300, x, y + .14, z + s * .1235, s > 0 ? 0 : PI, (c, W, Hh) => { c.fillStyle = '#a3acad'; c.fillRect(0, 0, W, Hh); c.fillStyle = '#f2c21a'; c.strokeStyle = '#15181a'; c.lineWidth = 16; c.lineJoin = 'round'; c.beginPath(); c.moveTo(170, 22); c.lineTo(322, 280); c.lineTo(18, 280); c.closePath(); c.fill(); c.stroke(); c.fillStyle = '#15181a'; c.beginPath(); for (const [i, [a, b2]] of [[190, 92], [128, 188], [166, 188], [146, 262], [214, 160], [174, 160]].entries()) i ? c.lineTo(a, b2) : c.moveTo(a, b2); c.closePath(); c.fill(); }, { rough: .4 });
    sign(.3, .05, 600, 100, x, y + .03, z + s * .1235, s > 0 ? 0 : PI, (c, W, Hh) => { c.fillStyle = '#eceee9'; c.fillRect(0, 0, W, Hh); c.fillStyle = '#1b1e20'; c.font = FONT(50); c.fillText(t(T.n), 20, 68, W - 40); }, { rough: .4 });
    /* kable z szafki w górę; w warsztacie pięć grubych do sufitu */ if (s < 0) for (let i = 0; i < 5; i++) { const u = x - .16 + i * .08; g('matt').col(CZ).tube([u, y + .32, z - .05], [u, 3.85, z - .05], .012, 8); for (const h of [2.5, 3.3]) uchwyt(g, u, h, z - .05 - .01); } }
  for (let k = 0; k < NL; k++) { const y0 = k * H, xt = TAB_X[k];
    /* zasilanie piętra: gruby kabel od sufitu, z przerwą na odcinek, który da się przeciąć */ { const x = xt + .12; g('matt').col(CZ).tube([x, y0 + 1.9, N + .03], [x, y0 + 2.04, N + .03], .0155, 10).tube([x, y0 + 2.2, N + .03], [x, y0 + 3.85, N + .03], .0155, 10); for (const h of [2.5, 3.1, 3.7]) uchwyt(g, x, y0 + h, N + .02); }
    ODC.forEach(([, x], i) => { const yt = y0 + TRASA + i * .03, xs = xt - .17 + i * .055, m = g('matt').col(CZ), zk = N + .012; m.tube([xs, y0 + 1.9, zk], [xs, yt, zk], .0075, 8).tube([xs, yt, zk], [x, yt, zk], .0075, 8).ball(xs, yt, zk, .0078, 8).ball(x, yt, zk, .0078, 8).tube([x, yt, zk], [x, y0 + CIECIE + .08, N + .02], .0075, 8).tube([x, y0 + CIECIE - .08, N + .02], [x, y0 + 1.84, N + .02], .0075, 8); /* z puszki wraca do lamp */ m.tube([x + .045, y0 + 1.84, N + .02], [x + .045, y0 + 3.85, N + .012], .0075, 8);
      for (let u = Math.min(x, xs) + .5; u < Math.max(x, xs); u += 1.1) if (i === 1 || i === 0 && u < 23 || i === 2 && u > 35) uchwyt(g, u, y0 + TRASA + .03, N); for (const h of [2.35, 2.9]) { uchwyt(g, x, y0 + h, N + .008); uchwyt(g, x + .045, y0 + h, N + .008); }
      g('paint').col('#d9d6c9').box(x - .045, y0 + 1.72, N, x + .09, y0 + 1.845, N + .045).box(x - .04, y0 + 1.725, N + .045, x + .085, y0 + 1.84, N + .049); for (const [a, b] of [[-.032, 1.733], [.077, 1.733], [-.032, 1.832], [.077, 1.832]]) g('steel').col('#9aa1a4').box(x + a - .004, y0 + b - .004, N + .049, x + a + .004, y0 + b + .004, N + .051); }); }
}
export const group = new THREE.Group(); let CALE = null, UCIETE = null; const m4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), ZERO = new THREE.Matrix4().makeScale(0, 0, 0), kopia = new THREE.Vector3(), skala = new THREE.Vector3();
export function init() {
  const a = new Geo().col(CZ).tube([0, -.085, 0], [0, .085, 0], .0076, 8), b = new Geo(); for (const s of [-1, 1]) { b.col(CZ).tube([0, s * .085, 0], [0, s * .045, .002], .0076, 8).tube([0, s * .045, .002], [s * .008, s * .018, .016], .0072, 8); for (const [i, kol] of ['#7a4a24', '#2f62b8', '#c9b32c'].entries()) { const d = (i - 1) * .006, p = [s * .008 + d * .4, s * .018, .016], q = [s * .014 + d * 1.6, -s * .002, .026 + i * .003], e = [s * .015 + d * 2, -s * .01, .03 + i * .003]; b.col(kol).tube(p, q, .0022, 6).col('#c9743a').tube(q, e, .0013, 6); } }
  const mat = lit(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .55 }), { key: 'kabel' }); CALE = new THREE.InstancedMesh(a.geo(), mat, KABLE.length); UCIETE = new THREE.InstancedMesh(b.geo(), mat, KABLE.length); for (const I of [CALE, UCIETE]) { I.frustumCulled = false; I.receiveShadow = true; I.userData.pomin = true; group.add(I); } obraz();
}
function obraz() { if (!CALE) return; KABLE.forEach((k, i) => { const g = k.gr || 1; m4.compose(kopia.set(k.x, k.y, k.z), Q, skala.set(g, 1, g)); CALE.setMatrixAt(i, OB[k.id].ciety ? ZERO : m4); UCIETE.setMatrixAt(i, OB[k.id].ciety ? m4 : ZERO); }); CALE.instanceMatrix.needsUpdate = UCIETE.instanceMatrix.needsUpdate = true; }
