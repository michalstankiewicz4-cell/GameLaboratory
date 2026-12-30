// Wspólny stan gracza i gry.
import { THREE, clamp, load, save } from './rdzen.js';
export const P = { x: 24, y: 0, z: 37, vy: 0, yaw: Math.PI, pit: 0, h: 1.68, eye: new THREE.Vector3(), room: null, seat: null, run: false, crouch: 0, air: false, bob: 0, slip: 0, name: '', fem: false, sp: 0, shake: 0, hp: 100, bluza: 0, rek: false, block: false, kick: [0, 0] };
export const G = { play: false, tempo: 1, need: { glod: .3, picie: .25, wc: .1, sen: .2 }, money: 60, bag: {}, tools: [], tool: null, hand: null, win: null, msgs: [], fiolki: {}, tropy: [], notatki: [], kamien: 0, srut: 0, ach: {}, dmg: 0, dzien: 0, gdzie: [], ended: false, klucz: false, zeznania: [], pokoj: 0, ofiary: [], zlapany: false };
export const need = (k, d) => { G.need[k] = clamp(G.need[k] + d); };
const FLD = ['need', 'money', 'fiolki', 'tropy', 'notatki', 'tools', 'kamien', 'srut', 'ach', 'dmg', 'dzien', 'klucz', 'pokoj', 'ofiary', 'zlapany'];
/** zapis na początku dnia: kto żyje, relacje, notatki */
export const keep = (swiat) => { const o = { v: 1, name: P.name, fem: P.fem, swiat }; for (const k of FLD) o[k] = G[k]; save('gra', o); };
export const saved = () => { const o = load('gra'); return o && o.v === 1 && Number.isInteger(o.dzien) && o.dzien > 0 && o.dzien < 5 && o.need && typeof o.need === 'object' && Array.isArray(o.tools) && o.swiat && typeof o.swiat === 'object' && Array.isArray(o.swiat.martwi) && typeof o.swiat.zly === 'string' ? o : null; };
export const restore = (o) => { for (const k of FLD) if (k in o && typeof o[k] === typeof G[k] && Array.isArray(o[k]) === Array.isArray(G[k])) G[k] = o[k]; for (const k of ['glod', 'picie', 'wc', 'sen']) G.need[k] = clamp(Number(G.need[k]) || 0); G.money = Number(G.money) || 0; };
