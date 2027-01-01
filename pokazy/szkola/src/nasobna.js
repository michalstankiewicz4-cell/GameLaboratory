// Kamera nasobna: ruch ciała, które ją niesie (krok, przechył, oddech, drżenie, bezwładność za myszką). Wzory ze „Skraju lasu” (player.js), słabiej, bo w szkole się czyta i celuje.
// Pozostałe cztery części (rozmycie, obiektyw, matryca, barwy) są w obraz.js; przełączniki w kam, menu pod Esc w telefon.js.
import { PI, clamp, lerp, load, save, angle } from './rdzen.js';
import { kam } from './obraz.js';
export const NAZWY = [['ruch', ['Ruch kamery', 'Camera movement']], ['rozm', ['Rozmycie w ruchu', 'Motion blur']], ['obiek', ['Obiektyw', 'Lens']], ['matr', ['Matryca', 'Sensor']], ['barwy', ['Barwy', 'Colours']]];
{ const o = load('kamera'); if (o && typeof o === 'object') for (const [k] of NAZWY) { if (typeof o[k] === 'boolean') kam[k] = o[k]; } else if (matchMedia('(prefers-reduced-motion:reduce)').matches) kam.ruch = kam.rozm = false; }
export const przelacz = (k) => { if (!Object.hasOwn(kam, k)) return; kam[k] = !kam[k]; save('kamera', kam); };
const s = { ph: 0, j: 0, jv: 0, r: 0, rv: 0, cy: null, cp: 0, vy: 0, od: 0, t: 0, m: 0, sila: 0 }, hs = (i) => { const x = Math.sin(i * 127.1) * 43758.5453; return x - Math.floor(x); }, n = (a, b) => { const x = s.t * a + b * 17.3, i = Math.floor(x), f = x - i; return lerp(hs(i), hs(i + 1), f * f * (3 - 2 * f)) - .5; };
/** stopa dotknęła podłogi: k — jak mocno, 0…1 */
export function stopa(k) { if (!kam.ruch) return; const i = Math.round(s.ph / PI); s.ph = lerp(s.ph, i * PI, .5); s.jv -= (.32 * k + .05) * .7; s.rv += (i & 1 ? 1 : -1) * .12 * k * .7; }
/** przesunięcie i obrót kamery; yaw, pit — dokąd patrzy gracz, sp — prędkość, spokoj 0…1 wycisza (celowanie, aparat) */
export function krok(dt, yaw, pit, sp, bieg, spokoj) {
  s.sila = lerp(s.sila, kam.ruch ? 1 - .85 * spokoj : 0, 1 - Math.exp(-dt * 6)); if (!kam.ruch && s.sila < .01) { s.cy = null; return null; }
  const d = s.cy === null ? 9 : angle(s.cy, yaw); if (Math.abs(d) > 1.3) { s.cy = yaw; s.cp = pit; s.vy = 0; } else if (dt > 0) { const o = d * (1 - Math.exp(-dt * 20)); s.cy += o; s.cp += (pit - s.cp) * (1 - Math.exp(-dt * 20)); s.vy = lerp(s.vy, o / Math.max(dt, .001), .4); }
  if (dt > 0) { const h = Math.min(dt, .033); s.t += dt; s.ph += sp * dt * PI / (bieg ? 1.3 : .76); s.od = lerp(s.od, bieg && sp > 2.6 ? 1 : 0, 1 - Math.exp(-dt * .35)); s.m = lerp(s.m, clamp(sp / 1.65, 0, 1.9), 1 - Math.exp(-dt * 9)); s.jv += (-s.j * 190 - s.jv * 15) * h; s.j += s.jv * h; s.rv += (-s.r * 110 - s.rv * 11) * h; s.r += s.rv * h; }
  const k = .7 * s.sila, m = s.m, ph = s.ph, br = Math.sin(s.t * (1.5 + s.od * 2.6)) * (.0035 + s.od * .011);
  return { x: Math.cos(ph) * .022 * m * k, y: (-Math.abs(Math.cos(ph)) * .03 * m + br) * k + s.j * 1.3 * s.sila, yaw: lerp(0, angle(yaw, s.cy), s.sila) + (Math.cos(ph + .4) * .013 * m + n(.55, 21) * .022 + n(6, 31) * .004 * (1 + m)) * k, pit: lerp(0, s.cp - pit, s.sila) + s.j * .55 * s.sila + (Math.sin(ph * 2 + .6) * .0075 * m + n(.7, 3) * .018 + n(5, 8) * .004 * (1 + m) + br * .8) * k, rol: s.r * .85 * s.sila + (Math.sin(ph) * .011 * m + clamp(s.vy * -.018, -.07, .07) + n(.45, 41) * .018) * k };
}
