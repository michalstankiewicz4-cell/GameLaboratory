// Maszyna z Warsztatu laboratorium mechaniki w scenie (prefabrykat mech/workshop, zasób „machine”): stół warsztatowy
// z częściami MechKit, łańcuchami, pasami, korbowodami, kablami i wężami — budowa z zapisu Warsztatu bez interfejsu
// laboratorium (js/labs/mechanics/workshop/parts.js, ten sam kod co w Warsztacie). Model — stoi; napęd, obwód i płyny
// w grze to następny krok. Stół przesunięty tak, że jego środek jest w punkcie obiektu (w laboratorium stoi w C0).
//   buildWorkshopScene(data) → { group, parts, links }    bez zapisu — pusty stół
import { buildMachine, WS } from '../labs/mechanics/workshop/parts.js';

export function buildWorkshopScene(data) {
  const m = buildMachine(data, { table: true });
  m.group.position.set(-WS.C0.x, 0, -WS.C0.z);
  return m;
}
