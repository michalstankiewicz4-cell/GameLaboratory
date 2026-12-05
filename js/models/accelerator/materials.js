// AccelKit — materiały akceleratora (wspólne dla wszystkich części, tworzone raz): stal nierdzewna szczotkowana (rury
// próżniowe, kołnierze), stal polerowana (śruby), jarzma magnesów malowane proszkowo (czerwone — kwadrupole, niebieskie
// — dipole, zielone — korektory), miedź cewek (lakierowana), miedź wnęk w.cz., aluminium, ceramika izolatorów, szkło
// okien, guma i izolacja kabli, farba ostrzegawcza, beton podpór. Tekstury MatKit (UV w metrach — metricUV po budowie).
// Gniazda (scena może podmienić materiał — js/scene/materials.js): stainless, yokeQ, yokeD, copper, stand.
import * as THREE from '../../../vendor/three/three.module.js';
import { makeMaterial, PRESETS } from '../../render/materials/matkit.js';

let M = null;
export function materials() {
  if (M) return M;
  const mk = (def, name) => { const m = makeMaterial(def, { res: 512 }).material; m.name = name; return m; };
  const phys = (o, name) => { const m = new THREE.MeshPhysicalMaterial(o); m.name = name; return m; };
  M = {
    stainless: mk({ ...PRESETS.brushed, color: '#c3c7ca', tile: 0.6, roughness: 0.3, brushed: 0.35, wear: 0.06, dirt: 0.04 }, 'stainless'),
    stainlessDull: mk({ ...PRESETS.brushed, color: '#a9adb0', tile: 0.8, roughness: 0.42, brushed: 0.5, wear: 0.1, dirt: 0.1 }, 'stainless (bead-blasted)'),
    bolt: phys({ color: 0xd0d4d8, metalness: 1, roughness: 0.22, clearcoat: 0.2 }, 'stainless bolts'),
    yokeQ: mk({ ...PRESETS.hull, color: '#b2302a', color2: '#7a1e1a', tile: 1.2, roughness: 0.42, metalness: 0.15, wear: 0.06, dirt: 0.08, rust: 0 }, 'quadrupole yoke (red paint)'),
    yokeD: mk({ ...PRESETS.hull, color: '#2c5b9e', color2: '#1b3b6a', tile: 1.2, roughness: 0.42, metalness: 0.15, wear: 0.06, dirt: 0.08, rust: 0 }, 'dipole yoke (blue paint)'),
    yokeS: mk({ ...PRESETS.hull, color: '#3f7f4a', color2: '#27532f', tile: 1.2, roughness: 0.45, metalness: 0.15, wear: 0.06, dirt: 0.08, rust: 0 }, 'corrector yoke (green paint)'),
    laminations: phys({ color: 0x3a3d41, metalness: 0.85, roughness: 0.45 }, 'iron laminations'),
    copper: phys({ color: 0xb4602f, metalness: 1, roughness: 0.38 }, 'copper (varnished)'),
    copperRF: mk({ ...PRESETS.copper, color: '#cf8a5a', tile: 0.8, roughness: 0.22, brushed: 0.35, wear: 0.05, dirt: 0.05 }, 'copper-plated steel'),
    coilWrap: phys({ color: 0x8a6a2a, metalness: 0, roughness: 0.55, clearcoat: 0.4 }, 'coil insulation (glass-fibre tape)'),
    alu: mk({ ...PRESETS.aluminium, tile: 0.8, roughness: 0.35 }, 'aluminium'),
    ceramic: phys({ color: 0xf2efe8, metalness: 0, roughness: 0.18, clearcoat: 0.9, clearcoatRoughness: 0.05 }, 'alumina ceramic'),
    glass: phys({ color: 0xdfeaf0, metalness: 0, roughness: 0.04, transparent: true, opacity: 0.22, depthWrite: false, clearcoat: 1, clearcoatRoughness: 0.03 }, 'viewport glass'),   // bez transmission: błysk w komorze (przezroczysty) musi być widać przez okno
    rubber: phys({ color: 0x1a1b1c, metalness: 0, roughness: 0.75 }, 'rubber'),
    cable: phys({ color: 0x202224, metalness: 0, roughness: 0.6, clearcoat: 0.1 }, 'cable sheath'),
    cableRed: phys({ color: 0x8c1d18, metalness: 0, roughness: 0.55 }, 'cable sheath (red)'),
    cableOrange: phys({ color: 0xd9661f, metalness: 0, roughness: 0.55 }, 'cable sheath (orange)'),
    hoseBlue: phys({ color: 0x2b5fae, metalness: 0, roughness: 0.5 }, 'cooling hose (blue)'),
    hoseRed: phys({ color: 0xb4282a, metalness: 0, roughness: 0.5 }, 'cooling hose (red)'),
    warn: mk({ ...PRESETS.hull, color: '#e8b81f', color2: '#a07a10', tile: 1, roughness: 0.5, metalness: 0.1, wear: 0.2, dirt: 0.2, rust: 0 }, 'warning yellow'),
    black: phys({ color: 0x16171a, metalness: 0.3, roughness: 0.5 }, 'black powder coat'),
    grey: mk({ ...PRESETS.hull, color: '#8f9498', color2: '#5e6366', tile: 1.5, roughness: 0.5, metalness: 0.25, wear: 0.12, dirt: 0.15, rust: 0.02 }, 'grey paint'),
    stand: mk({ ...PRESETS.hull, color: '#5d6e7d', color2: '#3b4752', tile: 1.5, roughness: 0.5, metalness: 0.3, wear: 0.18, dirt: 0.2, rust: 0.04 }, 'stand steel (painted)'),
  };
  return M;
}
const LEDS = new Map();
// dioda świecąca danej barwy (wspólna dla wszystkich części)
export function led(c) {
  if (!LEDS.has(c)) { const m = new THREE.MeshPhysicalMaterial({ color: 0x111111, emissive: new THREE.Color(c), emissiveIntensity: 2.5, roughness: 0.3 }); m.name = 'LED'; LEDS.set(c, m); }
  return LEDS.get(c);
}
