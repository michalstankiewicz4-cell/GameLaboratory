// Zapis laboratorium wody i lądu czytany także przez inne laboratoria (pojazdy wodne i lądowe): jedno sprawdzanie dla
// właściciela zapisu, nazwanych zasobów i czytających. Złe pole — wartość domyślna; granice jak suwaki obu laboratoriów
// (nie z kontrolek strony, bo inne laboratoria ich nie mają, a listy bywają wypełniane dopiero po wczytaniu zapisu).
//   seaVariant(zapis, DOMYŚLNE) → pełny wariant morza (gameLab.water.v1 → A / B, zasób „sea”)
//   landSave(zapis) → { map, water, sky, ground (stan środowiska), volcano (erupcja), sail, cam } (gameLab.land.v1); landMap(map), landWater(water) — części (zasób „land”)
//   readSave(klucz) → obiekt z localStorage albo null
import { mergeKnown, ownKey } from './saved.js';
import { cleanVolcano } from '../../envs/land/lava.js';
import { SEAS, LOOKS, WATER_BODIES } from '../../envs/water/waterkit.js';
import { TERRAIN_DEFAULTS, SHAPES } from '../../envs/land/landkit.js';
import { WORLD_DEFAULTS, LAYOUTS, BODY_ORDER, BIOMES } from '../../envs/land/regionkit.js';
import { PLANETS } from '../../envs/land/planet.js';
import { WEATHER } from '../../envs/sky/skykit.js';
import { cleanConditions } from '../../envs/conditions.js';

export function readSave(key) { try { const o = JSON.parse(localStorage.getItem(key) || 'null'); return o && typeof o === 'object' && !Array.isArray(o) ? o : null; } catch { return null; } }
const col = (v) => /^#[0-9a-f]{6}$/i.test(v), orCustom = (T) => { const own = ownKey(T); return (v) => v === 'custom' || own(v); };
const within = (T) => (path, v) => { const c = T[path.split('.').pop()]; return !c || (Array.isArray(c) ? typeof v === 'number' && v >= c[0] && v <= c[1] : c(v)); };

const SEA = within({ body: ownKey(WATER_BODIES), sea: orCustom(SEAS), look: orCustom(LOOKS), deep: col, scatter: col,
  width: [80, 3000], wall: [5, 1200], steep: [0.05, 5], depth: [1, 1000], meander: [0, 1], current: [0, 4], oil: [0, 1], lava: [0, 1], iceCover: [0, 1], floe: [3, 80], freeboard: [0.05, 1.5],
  Hs: [0, 9], Lp: [2, 260], chop: [0, 1], spread: [0, 90], n: [4, 16], dir: [-180, 180], shine: [100, 2400], ripples: [0, 1.5], crest: [0, 1], reflect: [0, 1.5], kn: [0, 39] });
export const seaVariant = (saved, def) => mergeKnown(def, saved, SEA);

const MAP = within({ seed: (v) => Number.isInteger(v) && v >= 0 && v <= 999999, res: (v) => [256, 512, 1024].includes(v), size: (v) => [4000, 8000, 16000, 32000, 51200, 102400].includes(v), shape: ownKey(SHAPES), land: [0, 1], relief: [20, 1500], depth: [8, 250],
  rough: [0, 1], erosion: [0, 1], barrier: (v) => ['buoys', 'mountains', 'wall'].includes(v), planet: (v) => v === '' || PLANETS.some((p) => p.ref === v) });
const WATER = within({ layout: ownKey(LAYOUTS), body: (v) => BODY_ORDER.includes(v), blend: [60, 1600], rivers: (v) => Number.isInteger(v) && v >= 0 && v <= 6, ice: [0, 1], biome: ownKey(BIOMES), biomeBlend: [200, 4000] });
const SKY = within({ weather: ownKey(WEATHER), sunEl: [-10, 70], sunAz: [0, 360] });
export const landMap = (m) => mergeKnown({ ...TERRAIN_DEFAULTS, fine: false, planet: '' }, m, MAP);
export const landWater = (w) => mergeKnown(WORLD_DEFAULTS, w, WATER);
export function landSave(o) {
  const s = o && typeof o === 'object' ? o : {};
  return { map: landMap(s.map), water: landWater({ streams: true, ...(s.water && typeof s.water === 'object' ? s.water : {}) }), sky: mergeKnown({ weather: 'fair', sunEl: 24, sunAz: 210 }, s.sky, SKY), ground: cleanConditions(s.ground), volcano: cleanVolcano({ on: true, ...(s.volcano && typeof s.volcano === 'object' ? s.volcano : {}) }), ...mergeKnown({ sail: true, cam: 'Chase' }, s) };
}
