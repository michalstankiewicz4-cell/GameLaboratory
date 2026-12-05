// Gotowa scena „Laboratorium akceleratora”: podziemne laboratorium (prefabrykat interiors/accelerator-lab) — sala
// pomiarowa z monitorami kineskopowymi i końcem linii wiązki, sklepiony tunel akceleratora z rurami, kablami i magnesami,
// krótki korytarz wykuty w skale. Podziemie bez jaskini (env.cave 'none'): światło dają lampy wnętrza. Gracz w pierwszej
// osobie (humans/player, zachowanie „chodzenie”) w sali, przodem do biurek.
import { emptyScene, makeObject } from '../../../js/scene/scene-data.js';

export const ACCEL_LOOK = 'Accelerator laboratory';
export const acceleratorAssets = [{ kind: 'look', name: ACCEL_LOOK, data: { exposure: 1.0, autoExposure: 0, tone: 1, contrast: 1.06, saturation: 1.0, vibrance: 0.05, temperature: -0.04, tint: 0, bloom: 0.55, vignette: 0.3, grain: 0.06, ca: 0, distortion: 0, droplets: 0, dirt: 0, glare: 0.15, sharpen: 0.1 } }];

export function accelerator(name) {
  const s = emptyScene(name);
  Object.assign(s.env, { surface: 'underground', cave: 'none', caveGlow: false, look: ACCEL_LOOK });
  s.objects.push(makeObject('interiors/accelerator-lab', 'Accelerator laboratory', [0, 0, 0]));
  const p = makeObject('humans/player', 'Player', [15.5, 0, 0.8]); p.behavior = 'walk'; p.rot = [0, 153, 0]; s.objects.push(p);
  return s;
}
